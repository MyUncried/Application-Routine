import { FEEDBACK_FEELINGS, type FeedbackFeeling } from "@/domain/feedback/ExecutionFeedbackRepository";
import type { ReplacedSlot } from "@/domain/planning/Routine";
import type { Program } from "@/domain/programs/Program";
import { DEFAULT_PHASE_THEME, isPhaseTheme } from "@/domain/programs/phaseThemes";
import { isProgramFormat } from "@/domain/programs/programFormats";
import type { ProgramCompletionAction, ProgramExecutionFeedback, ProgramPainReading, ProgramPlanView, ProgramRepository } from "@/domain/programs/ProgramRepository";
import { parseCalendarSetting, serializeCalendarSetting, type CalendarVersion } from "@/domain/programs/ProgramStructure";

import { LOCAL_USER_SINGLETON_KEY } from "../constants";
import type { Database } from "../Database";

type ProgramRow = {
  id: string;
  name: string;
  objective: string | null;
  start_date: string;
  end_date: string;
  /** Migration 050 (D-673). */
  end_fixed: number;
  pain_tracking: number;
  effort_tracking?: number | null;
  /** Migration 057 (D-694). */
  phase_theme: string;
  /** Migration 070. */
  duration_unit: string | null;
  /** Migration 076. */
  format: string | null;
  terminated_at: string | null;
  created_at: string;
  updated_at: string;
};

const COLUMNS = "id, name, objective, start_date, end_date, end_fixed, pain_tracking, effort_tracking, phase_theme, duration_unit, format, terminated_at, created_at, updated_at";

function toProgram(row: ProgramRow): Program {
  return {
    id: row.id,
    name: row.name,
    objective: row.objective,
    startDate: row.start_date,
    endDate: row.end_date,
    endFixed: row.end_fixed === 1,
    painTracking: row.pain_tracking === 1,
    effortTracking: row.effort_tracking === 1,
    phaseTheme: isPhaseTheme(row.phase_theme) ? row.phase_theme : DEFAULT_PHASE_THEME,
    durationUnit: row.duration_unit === "DAY" || row.duration_unit === "WEEK" || row.duration_unit === "MONTH" ? row.duration_unit : null,
    format: isProgramFormat(row.format) ? row.format : null,
    terminatedAt: row.terminated_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Programmes du propriétaire local (migration 035, PROG-CAT-01). */
export class SqliteProgramRepository implements ProgramRepository {
  constructor(private readonly database: Database) {}

  /**
   * Performance des listes (règle permanente, décision de Hermann du 27/12/2026 : « Lire une fois, passer en paramètre ») : l'utilisateur
   * local, créé une fois à la migration et jamais modifié, est lu une fois par dépôt. [Relu à chaque lecture et écriture — remplacé.]
   */
  private owner: string | null = null;

  private async ownerId(database: Database = this.database): Promise<string> {
    if (this.owner !== null) return this.owner;
    const row = await database.getFirstAsync<{ id: string }>("SELECT id FROM users WHERE singleton_key = ?", [LOCAL_USER_SINGLETON_KEY]);
    if (row === null) throw new Error("Utilisateur local introuvable.");
    this.owner = row.id;
    return row.id;
  }

  async list(): Promise<readonly Program[]> {
    const owner = await this.ownerId();
    const rows = await this.database.getAllAsync<ProgramRow>(`SELECT ${COLUMNS} FROM programs WHERE owner_id = ? ORDER BY start_date, name, id`, [owner]);
    return rows.map(toProgram);
  }

  async get(programId: string): Promise<Program | null> {
    const owner = await this.ownerId();
    const row = await this.database.getFirstAsync<ProgramRow>(`SELECT ${COLUMNS} FROM programs WHERE id = ? AND owner_id = ?`, [programId, owner]);
    return row === null ? null : toProgram(row);
  }

  async save(program: Program): Promise<void> {
    const owner = await this.ownerId();
    await this.database.runAsync(
      `INSERT INTO programs (id, owner_id, name, objective, start_date, end_date, end_fixed, pain_tracking, effort_tracking, phase_theme, duration_unit, format, terminated_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, objective = excluded.objective, start_date = excluded.start_date,
         end_date = excluded.end_date, end_fixed = excluded.end_fixed, pain_tracking = excluded.pain_tracking, effort_tracking = excluded.effort_tracking, phase_theme = excluded.phase_theme,
         duration_unit = excluded.duration_unit, format = excluded.format, terminated_at = excluded.terminated_at, updated_at = excluded.updated_at`,
      [
        program.id,
        owner,
        program.name,
        program.objective,
        program.startDate,
        program.endDate,
        program.endFixed ? 1 : 0,
        program.painTracking ? 1 : 0,
        program.effortTracking === true ? 1 : 0,
        program.phaseTheme,
        program.durationUnit,
        program.format ?? null,
        program.terminatedAt,
        program.createdAt,
        program.updatedAt,
      ],
    );
  }

  async calendarVersions(programId: string): Promise<readonly CalendarVersion[]> {
    const rows = await this.database.getAllAsync<{ effective_from: string; anchor_date: string; setting_json: string }>(
      "SELECT effective_from, anchor_date, setting_json FROM program_calendar_versions WHERE program_id = ? ORDER BY effective_from",
      [programId],
    );
    return rows.map((row) => ({ effectiveFrom: row.effective_from, anchorDate: row.anchor_date, setting: parseCalendarSetting(row.setting_json) }));
  }

  /**
   * Performance des listes (règle permanente, décision de Hermann du 27/12/2026 : « Une lecture par écran, jamais par élément ») :
   * versions du calendrier de plusieurs programmes en une requête, dans l'ordre de `calendarVersions` ; programme sans version : liste vide.
   */
  async calendarVersionsFor(programIds: readonly string[]): Promise<ReadonlyMap<string, readonly CalendarVersion[]>> {
    const ids = [...new Set(programIds)];
    const result = new Map<string, CalendarVersion[]>(ids.map((id) => [id, []]));
    if (ids.length === 0) return result;
    const rows = await this.database.getAllAsync<{ program_id: string; effective_from: string; anchor_date: string; setting_json: string }>(
      `SELECT program_id, effective_from, anchor_date, setting_json FROM program_calendar_versions WHERE program_id IN (${ids.map(() => "?").join(", ")}) ORDER BY program_id, effective_from`,
      ids,
    );
    for (const row of rows) result.get(row.program_id)?.push({ effectiveFrom: row.effective_from, anchorDate: row.anchor_date, setting: parseCalendarSetting(row.setting_json) });
    return result;
  }

  /** Même lecture que `calendarVersionsFor` (nom utilisé par les paliers de l'Agenda ; fusion des deux lots de performance du 27/12/2026). */
  calendarVersionsMany(programIds: readonly string[]): Promise<ReadonlyMap<string, readonly CalendarVersion[]>> {
    return this.calendarVersionsFor(programIds);
  }

  /**
   * Lot 1 (T1, T3) : programme et versions du calendrier. Sans transaction propre : appelée dans la transaction d'édition
   * (`sqliteProgramTransaction`), ou seule pour une création.
   */
  async saveWithCalendar(program: Program, versions: readonly CalendarVersion[]): Promise<void> {
    await this.save(program);
    await this.database.runAsync("DELETE FROM program_calendar_versions WHERE program_id = ?", [program.id]);
    for (const version of versions) {
      await this.database.runAsync(
        "INSERT INTO program_calendar_versions (program_id, effective_from, anchor_date, setting_json, created_at) VALUES (?, ?, ?, ?, ?)",
        [program.id, version.effectiveFrom, version.anchorDate, serializeCalendarSetting(version.setting), program.updatedAt],
      );
    }
  }

  /**
   * Lot 1 (T3, R3-03) : empreinte des faits lus par la projection d'une édition. Toute écriture qui peut changer le résultat de
   * l'opération la change : programme, versions, routines concernées (ligne, séances, exclusions, exceptions — occurrences commencées
   * comprises), exécutions liées à leurs occurrences. [Choix technique : concaténation canonique, sans hachage.]
   */
  async editFingerprint(programId: string | null, routineIds: readonly string[]): Promise<string> {
    const parts: string[] = [];
    if (programId !== null) {
      const program = await this.database.getFirstAsync<Record<string, unknown>>(`SELECT ${COLUMNS} FROM programs WHERE id = ?`, [programId]);
      parts.push(JSON.stringify(program));
      parts.push(JSON.stringify(await this.database.getAllAsync("SELECT effective_from, anchor_date, setting_json FROM program_calendar_versions WHERE program_id = ? ORDER BY effective_from", [programId])));
    }
    const ids = [...new Set(routineIds)].sort();
    if (ids.length > 0) {
      const list = ids.map(() => "?").join(", ");
      const queries = [
        `SELECT * FROM routines WHERE id IN (${list}) ORDER BY id`,
        `SELECT * FROM routine_entries WHERE routine_id IN (${list}) ORDER BY routine_id, position`,
        `SELECT routine_id, occurrence_key FROM routine_exclusions WHERE routine_id IN (${list}) ORDER BY routine_id, occurrence_key`,
        `SELECT * FROM routine_occurrences WHERE routine_id IN (${list}) ORDER BY routine_id, occurrence_key`,
        `SELECT execution_id, routine_id, occurrence_key, session_rank FROM occurrence_executions WHERE routine_id IN (${list}) ORDER BY execution_id`,
      ];
      for (const query of queries) parts.push(JSON.stringify(await this.database.getAllAsync(query, ids)));
    }
    return parts.join("\n");
  }

  async delete(programId: string): Promise<boolean> {
    const owner = await this.ownerId();
    const result = await this.database.runAsync("DELETE FROM programs WHERE id = ? AND owner_id = ?", [programId, owner]);
    return result.changes > 0;
  }

  async setRoutineProgram(routineId: string, programId: string | null): Promise<void> {
    const owner = await this.ownerId();
    // D-698 : un changement de programme (détachement compris) convertit les échéances en dates — la date calculée est déjà
    // enregistrée ; les références, propres à l'ancien programme, sont effacées. Même programme : inchangées.
    await this.database.runAsync(
      `UPDATE routines SET start_milestone = CASE WHEN program_id IS ? THEN start_milestone END, end_milestone = CASE WHEN program_id IS ? THEN end_milestone END,
       program_id = ? WHERE id = ? AND owner_id = ?`,
      [programId, programId, programId, routineId, owner],
    );
  }

  async detachAll(programId: string): Promise<void> {
    const owner = await this.ownerId();
    await this.database.runAsync("UPDATE routines SET program_id = NULL, start_milestone = NULL, end_milestone = NULL WHERE program_id = ? AND owner_id = ?", [programId, owner]);
  }

  async executionCount(programId: string): Promise<number> {
    const row = await this.database.getFirstAsync<{ count: number }>("SELECT COUNT(*) AS count FROM executions WHERE program_id = ?", [programId]);
    return row?.count ?? 0;
  }

  async executionFeedbacks(programId: string): Promise<readonly ProgramExecutionFeedback[]> {
    const rows = await this.database.getAllAsync<{ id: string; started_at: string; feeling: string | null; pain: number | null }>(
      `SELECT e.id, e.started_at, f.feeling, p.value AS pain FROM executions e
       JOIN execution_feedback f ON f.execution_id = e.id
       LEFT JOIN execution_pain_readings p ON p.execution_id = e.id AND p.moment = 'AFTER'
       WHERE e.program_id = ? ORDER BY e.started_at, e.id`,
      [programId],
    );
    // Hermann, 01/01/2027 : ressenti retiré pour une séance arrêtée : ligne sans ressenti gardée (douleur), ressenti `null`.
    return rows
      .filter((row) => row.feeling === null || (FEEDBACK_FEELINGS as readonly string[]).includes(row.feeling))
      .map((row) => ({ executionId: row.id, startedAt: row.started_at, feeling: row.feeling as FeedbackFeeling | null, painAfter: row.pain ?? null }));
  }

  /** Performance des listes (27/12/2026) : `executionFeedbacks` de plusieurs programmes en une requête, même ordre et même filtre. */
  async executionFeedbacksFor(programIds: readonly string[]): Promise<ReadonlyMap<string, readonly ProgramExecutionFeedback[]>> {
    const ids = [...new Set(programIds)];
    const result = new Map<string, ProgramExecutionFeedback[]>(ids.map((id) => [id, []]));
    if (ids.length === 0) return result;
    const rows = await this.database.getAllAsync<{ program_id: string; id: string; started_at: string; feeling: string | null; pain: number | null }>(
      `SELECT e.program_id, e.id, e.started_at, f.feeling, p.value AS pain FROM executions e
       JOIN execution_feedback f ON f.execution_id = e.id
       LEFT JOIN execution_pain_readings p ON p.execution_id = e.id AND p.moment = 'AFTER'
       WHERE e.program_id IN (${ids.map(() => "?").join(", ")}) ORDER BY e.program_id, e.started_at, e.id`,
      ids,
    );
    for (const row of rows) {
      if (row.feeling !== null && !(FEEDBACK_FEELINGS as readonly string[]).includes(row.feeling)) continue;
      result.get(row.program_id)?.push({ executionId: row.id, startedAt: row.started_at, feeling: row.feeling as FeedbackFeeling | null, painAfter: row.pain ?? null });
    }
    return result;
  }

  async painConsentAt(): Promise<string | null> {
    const owner = await this.ownerId();
    const row = await this.database.getFirstAsync<{ pain_consent_at: string | null }>("SELECT pain_consent_at FROM user_privacy WHERE owner_id = ?", [owner]);
    return row?.pain_consent_at ?? null;
  }

  async setPainConsentAt(at: string | null): Promise<void> {
    const owner = await this.ownerId();
    await this.database.runAsync(
      "INSERT INTO user_privacy (owner_id, pain_consent_at) VALUES (?, ?) ON CONFLICT(owner_id) DO UPDATE SET pain_consent_at = excluded.pain_consent_at",
      [owner, at],
    );
  }

  // D-692 (essai, migration 056) : `plan_view_trial` lue en priorité ; à défaut, `plan_view` (frise au jour ou calendrier) ; une ancienne
  // frise à la semaine (`WEEK`) vaut « aucune vue mémorisée ».
  async planView(programId: string): Promise<ProgramPlanView | null> {
    const owner = await this.ownerId();
    const row = await this.database.getFirstAsync<{ plan_view: string | null; plan_view_trial: string | null }>(
      "SELECT plan_view, plan_view_trial FROM programs WHERE id = ? AND owner_id = ?",
      [programId, owner],
    );
    const trial = row?.plan_view_trial ?? null;
    if (trial === "DAY" || trial === "LIST" || trial === "TABLE" || trial === "MONTH") return trial;
    const view = row?.plan_view ?? null;
    return view === "DAY" || view === "MONTH" ? view : null;
  }

  async setPlanView(programId: string, view: ProgramPlanView): Promise<void> {
    const owner = await this.ownerId();
    const legacy = view === "DAY" || view === "MONTH" ? view : null;
    await this.database.runAsync("UPDATE programs SET plan_view = ?, plan_view_trial = ? WHERE id = ? AND owner_id = ?", [legacy, view, programId, owner]);
  }

  async disablePainTrackingEverywhere(at: string): Promise<void> {
    const owner = await this.ownerId();
    await this.database.runAsync("UPDATE programs SET pain_tracking = 0, updated_at = ? WHERE owner_id = ? AND pain_tracking = 1", [at, owner]);
  }

  async recordPainBefore(executionId: string, value: number, at: string): Promise<void> {
    await this.database.runAsync(
      `INSERT INTO execution_pain_readings (execution_id, moment, value, recorded_at) VALUES (?, 'BEFORE', ?, ?)
       ON CONFLICT(execution_id, moment) DO UPDATE SET value = excluded.value, recorded_at = excluded.recorded_at`,
      [executionId, value, at],
    );
  }

  async painBeforeReadings(): Promise<readonly ProgramPainReading[]> {
    const rows = await this.database.getAllAsync<{ program_id: string; id: string; started_at: string; value: number }>(
      `SELECT e.program_id, e.id, e.started_at, p.value FROM executions e
       JOIN execution_pain_readings p ON p.execution_id = e.id AND p.moment = 'BEFORE'
       WHERE e.program_id IS NOT NULL ORDER BY e.program_id, e.started_at, e.id`,
    );
    return rows.map((row) => ({ programId: row.program_id, executionId: row.id, startedAt: row.started_at, value: row.value }));
  }

  async painReadingCount(): Promise<number> {
    const row = await this.database.getFirstAsync<{ count: number }>("SELECT COUNT(*) AS count FROM execution_pain_readings");
    return row?.count ?? 0;
  }

  async erasePainReadings(): Promise<void> {
    // D-723 / D-551 (Hermann, 28/12/2026 : « "Effacer les relevés" efface aussi ces rattachements ») : relevés et mouvements rattachés
    // à la douleur, dans une seule transaction.
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.runAsync("DELETE FROM execution_pain_movements");
      await transaction.runAsync("DELETE FROM execution_pain_readings");
    });
  }

  /** « Ignorer » (Hermann, 29/12/2026, D-721) : séances manquées ignorées, en une lecture (migration 083). */
  async ignoredMissedSlots(): Promise<readonly ReplacedSlot[]> {
    const rows = await this.database.getAllAsync<{ routine_id: string; occurrence_key: string; session_id: string }>(
      "SELECT routine_id, occurrence_key, session_id FROM program_missed_ignored ORDER BY routine_id, occurrence_key, session_id",
    );
    return rows.map((row) => ({ routineId: row.routine_id, occurrenceKey: row.occurrence_key, sessionId: row.session_id }));
  }

  async ignoreMissedSlot(slot: ReplacedSlot, at: string): Promise<void> {
    await this.database.runAsync(
      "INSERT OR IGNORE INTO program_missed_ignored (routine_id, occurrence_key, session_id, ignored_at) VALUES (?, ?, ?, ?)",
      [slot.routineId, slot.occurrenceKey, slot.sessionId, at],
    );
  }

  /** D-729 (31/12/2026, migration 085) : actions prioritaires appliquées de l'écran Complètes, de la plus ancienne à la plus récente. */
  async completionActions(): Promise<readonly ProgramCompletionAction[]> {
    const rows = await this.database.getAllAsync<{ program_id: string; track: string; action: string; subject: string; applied_at: string }>(
      "SELECT program_id, track, action, subject, applied_at FROM program_completion_actions ORDER BY applied_at",
    );
    return rows.map((row) => ({ programId: row.program_id, track: row.track, action: row.action, subject: row.subject, appliedAt: row.applied_at }));
  }

  async recordCompletionAction(action: ProgramCompletionAction): Promise<void> {
    await this.database.runAsync(
      "INSERT OR REPLACE INTO program_completion_actions (program_id, track, action, subject, applied_at) VALUES (?, ?, ?, ?, ?)",
      [action.programId, action.track, action.action, action.subject, action.appliedAt],
    );
  }
}
