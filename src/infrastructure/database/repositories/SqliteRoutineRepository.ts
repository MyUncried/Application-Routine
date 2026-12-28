import { DELOAD_MODES, type ContentFrequency, type CycleSpan, type CycleWindow, type DeloadChange, type LocalDate, type OccurrenceOverride, type OccurrenceSession, type ProgramRestDays, type ReplacedSlot, type Routine, type RoutineRepetition, type Weekday } from "@/domain/planning/Routine";
import type { RoutineRepository } from "@/domain/planning/RoutineRepository";
import { cycleSpans, deloadDays, deloadPhaseIds, isCycleSetting } from "@/domain/programs/deloadCycles";
import { computeProgramCalendar, programRestDays } from "@/domain/programs/programCalendar";
import { parseMilestone, serializeMilestone } from "@/domain/programs/programMilestones";
import { parseCalendarSetting, type CalendarVersion } from "@/domain/programs/ProgramStructure";

import { LOCAL_USER_SINGLETON_KEY } from "../constants";
import type { Database } from "../Database";
import { parseLevelSchedule } from "./SqliteRoutineLevelRepository";

type RoutineRow = {
  id: string;
  name: string;
  /** Migration 036 (D-553) : 1 = nom généré. */
  name_generated: number;
  start_date: string;
  start_time: string;
  repeat_unit: string | null;
  repeat_every: number | null;
  repeat_weekdays: string | null;
  end_kind: string | null;
  end_date: string | null;
  end_count: number | null;
  /** Migration 058 (recette du 14/12/2026, KO « Fin ») : unité du « pendant » ; `null` : celle de la répétition. */
  end_unit: string | null;
  end_count_unit: string | null;
  reminder_minutes: number | null;
  archived_at: string | null;
  program_id: string | null;
  start_milestone: string | null;
  /** Migration 072 (D-711) : semaines allégées, liste datée en JSON ; `null` : aucun réglage. */
  deload_json: string | null;
  cycle_window_json?: string | null;
  /** Migration 081 (D-721) : créneau manqué remplacé ; `NULL` : routine ordinaire. */
  replaces_slot_json?: string | null;
  /** D-713 : planification datée (`routine_level_schedules`, migration 073) ; `NULL` : aucune. */
  level_schedule_json?: string | null;
  end_milestone: string | null;
  created_at: string;
  updated_at: string;
};

type EntryRow = {
  id: string;
  routine_id: string;
  position: number;
  session_id: string;
  frequency_x: number;
  frequency_n: number;
  frequency_positions: string;
};

type ExclusionRow = { routine_id: string; occurrence_key: string };

/** Occurrence enregistrée (migration 034, D-536). */
type OccurrenceRow = {
  routine_id: string;
  occurrence_key: string;
  occurrence_index: number;
  /** Migration 037 (D-554) : 1 = créneau ajouté hors de la répétition. */
  added: number;
  occurrence_date: string | null;
  occurrence_time: string | null;
  sessions_json: string | null;
  reminder_overridden: number;
  reminder_minutes: number | null;
  started_at: string | null;
  /** Migration 050 (lot 1 des programmes, D-674 B2) : 1 = date ou heure changée à la main. */
  manual_date_time: number;
};

type CalendarVersionRow = { program_id: string; effective_from: string; anchor_date: string; setting_json: string };

const ROUTINE_COLUMNS =
  "id, name, name_generated, start_date, start_time, repeat_unit, repeat_every, repeat_weekdays, end_kind, end_date, end_count, end_unit, end_count_unit, reminder_minutes, archived_at, program_id, start_milestone, end_milestone, deload_json, cycle_window_json, replaces_slot_json, created_at, updated_at, (SELECT segments_json FROM routine_level_schedules WHERE routine_level_schedules.routine_id = routines.id) AS level_schedule_json";

function parseSessions(value: string | null): OccurrenceSession[] | null {
  if (value === null) return null;
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed)) return null;
  return parsed.flatMap((item: unknown) => {
    if (typeof item !== "object" || item === null) return [];
    const record = item as Record<string, unknown>;
    if (typeof record.sessionId !== "string") return [];
    return [
      {
        sessionId: record.sessionId,
        entryId: typeof record.entryId === "string" ? record.entryId : null,
        origin: record.origin === "ADDED" ? ("ADDED" as const) : ("ROUTINE" as const),
        active: record.active !== false,
        // D-568 : trace d'une séance supprimée depuis l'Agenda (champ du JSON `sessions_json`, sans changement de schéma).
        ...(record.deleted === true ? { deleted: true as const } : {}),
      },
    ];
  });
}

function toOverride(row: OccurrenceRow): OccurrenceOverride {
  return {
    key: row.occurrence_key,
    index: row.occurrence_index,
    date: row.occurrence_date,
    time: row.occurrence_time,
    sessions: parseSessions(row.sessions_json),
    reminderOverridden: row.reminder_overridden === 1,
    reminderMinutes: row.reminder_minutes,
    startedAt: row.started_at,
    // D-554 / RM-273 : présent seulement pour un créneau ajouté (forme antérieure inchangée).
    ...(row.added === 1 ? { added: true } : {}),
    // D-674 B2 : présent seulement pour une occurrence marquée (forme antérieure inchangée).
    ...(row.manual_date_time === 1 ? { manualDateTime: true } : {}),
  };
}

/**
 * Lot 1 des programmes (plan directeur, T2) : jours de repos des programmes, calculés par version (T1) au seul chargement des
 * routines. Programme sans repos : absent (occurrences inchangées).
 */
type ProgramDays = { readonly rests?: ProgramRestDays; readonly deload?: readonly LocalDate[]; readonly cycles?: readonly CycleSpan[] };

/** Jours de repos (T2) et jours des phases allégées (D-711) des programmes, calculés une fois par programme. */
async function restDaysByProgram(database: Database, programIds: readonly string[]): Promise<Map<string, ProgramDays>> {
  const result = new Map<string, ProgramDays>();
  if (programIds.length === 0) return result;
  const rows = await database.getAllAsync<CalendarVersionRow>(
    `SELECT program_id, effective_from, anchor_date, setting_json FROM program_calendar_versions WHERE program_id IN (${programIds.map(() => "?").join(", ")})
     ORDER BY program_id, effective_from`,
    programIds,
  );
  const byProgram = new Map<string, CalendarVersion[]>();
  for (const row of rows) {
    const versions = byProgram.get(row.program_id) ?? [];
    versions.push({ effectiveFrom: row.effective_from, anchorDate: row.anchor_date, setting: parseCalendarSetting(row.setting_json) });
    byProgram.set(row.program_id, versions);
  }
  for (const [programId, versions] of byProgram) {
    const deloadIds = deloadPhaseIds(versions);
    const hasRests = versions.some((version) => version.setting.rests.length > 0);
    const last = versions[versions.length - 1]!.setting;
    const cyclic = isCycleSetting(last);
    if (!hasRests && deloadIds.size === 0 && !cyclic) continue;
    const calendar = computeProgramCalendar(versions);
    const rests = hasRests ? programRestDays(calendar) : null;
    const deload = deloadIds.size > 0 ? deloadDays(calendar, deloadIds) : [];
    // D-719 : cycles du programme, pour la position des routines dans le cycle.
    const cycles = cyclic ? cycleSpans(last.phases, calendar) : [];
    result.set(programId, {
      ...(rests !== null && (rests.integrated.length > 0 || rests.inserted.length > 0) ? { rests } : {}),
      ...(deload.length > 0 ? { deload } : {}),
      ...(cycles.length > 0 ? { cycles } : {}),
    });
  }
  return result;
}

/** Migration 077 (D-719) : position dans le cycle ; illisible : routine continue. */
function parseCycleWindow(value: string | null): CycleWindow | null {
  if (value === null || value.trim() === "") return null;
  try {
    const raw = JSON.parse(value) as { start?: unknown; end?: unknown };
    const start = raw.start;
    const end = raw.end;
    if (typeof start !== "number" || !Number.isInteger(start) || start < 0) return null;
    if (end !== "CYCLE_END" && (typeof end !== "number" || !Number.isInteger(end) || end < start)) return null;
    return { start, end };
  } catch {
    return null;
  }
}

/** Migration 081 (D-721) : créneau manqué remplacé ; illisible : routine ordinaire. */
function parseReplacedSlot(value: string | null): ReplacedSlot | null {
  if (value === null || value.trim() === "") return null;
  try {
    const raw = JSON.parse(value) as { routineId?: unknown; occurrenceKey?: unknown; sessionId?: unknown };
    const { routineId, occurrenceKey, sessionId } = raw;
    return typeof routineId === "string" && typeof occurrenceKey === "string" && typeof sessionId === "string" ? { routineId, occurrenceKey, sessionId } : null;
  } catch {
    return null;
  }
}

/** Migration 072 (D-711) : réglage daté des semaines allégées ; une entrée illisible est ignorée. */
function parseDeload(value: string | null): DeloadChange[] {
  if (value === null || value.trim() === "") return [];
  try {
    const raw: unknown = JSON.parse(value);
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((item: unknown) => {
      const change = item as { from?: unknown; mode?: unknown };
      const mode = DELOAD_MODES.find((candidate) => candidate === change.mode);
      return typeof change.from === "string" && mode !== undefined ? [{ from: change.from, mode }] : [];
    });
  } catch {
    return [];
  }
}

function parseNumberList(value: string | null): number[] {
  if (value === null || value.trim() === "") return [];
  return value.split(",").map(Number).filter((number) => Number.isInteger(number));
}

function toRepetition(row: RoutineRow): RoutineRepetition | null {
  // Unités Semaine et Jour (RM-257). L'unité Mois, retirée (D-526), n'est pas interprétée (RM-264).
  if (row.repeat_every === null) return null;
  if (row.repeat_unit !== "WEEK" && row.repeat_unit !== "DAY") return null;
  // Version 59 : unité du « pendant » lue dans `end_count_unit` (jours, semaines, mois), sinon dans `end_unit` (058).
  const endUnit = row.end_count_unit ?? row.end_unit;
  const end =
    row.end_kind === "FOR" && row.end_count !== null
      ? endUnit === "DAY" || endUnit === "WEEK" || endUnit === "MONTH"
        ? ({ kind: "FOR", count: row.end_count, unit: endUnit } as const)
        : ({ kind: "FOR", count: row.end_count } as const)
      : ({ kind: "UNTIL", date: row.end_date ?? row.start_date } as const);
  if (row.repeat_unit === "DAY") return { unit: "DAY", every: row.repeat_every, weekdays: [], end };
  return {
    unit: "WEEK",
    every: row.repeat_every,
    weekdays: parseNumberList(row.repeat_weekdays).filter((day): day is Weekday => day >= 1 && day <= 7),
    end,
  };
}

function toFrequency(row: EntryRow): ContentFrequency {
  return { x: row.frequency_x, n: row.frequency_n, positions: parseNumberList(row.frequency_positions) };
}

/** Routines du propriétaire local (chapitre 12 : racine d'agrégat portant `ownerId`). */
export class SqliteRoutineRepository implements RoutineRepository {
  /**
   * `inTransaction` (lot 1 des programmes, T3) : le dépôt écrit dans une transaction déjà ouverte (`sqliteProgramTransaction`),
   * sans en ouvrir une seconde.
   */
  constructor(
    private readonly database: Database,
    private readonly options: { readonly inTransaction?: boolean } = {},
  ) {}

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

  async list(): Promise<readonly Routine[]> {
    const owner = await this.ownerId();
    const rows = await this.database.getAllAsync<RoutineRow>(
      `SELECT ${ROUTINE_COLUMNS} FROM routines WHERE owner_id = ? ORDER BY created_at, id`,
      [owner],
    );
    if (rows.length === 0) return [];
    const entries = await this.database.getAllAsync<EntryRow>(
      `SELECT routine_entries.* FROM routine_entries JOIN routines ON routines.id = routine_entries.routine_id
       WHERE routines.owner_id = ? ORDER BY routine_entries.routine_id, routine_entries.position`,
      [owner],
    );
    const exclusions = await this.database.getAllAsync<ExclusionRow>(
      `SELECT routine_exclusions.routine_id, routine_exclusions.occurrence_key FROM routine_exclusions
       JOIN routines ON routines.id = routine_exclusions.routine_id WHERE routines.owner_id = ?
       ORDER BY routine_exclusions.occurrence_key`,
      [owner],
    );
    const occurrences = await this.database.getAllAsync<OccurrenceRow>(
      `SELECT routine_occurrences.* FROM routine_occurrences JOIN routines ON routines.id = routine_occurrences.routine_id
       WHERE routines.owner_id = ? ORDER BY routine_occurrences.occurrence_key`,
      [owner],
    );
    const rests = await restDaysByProgram(this.database, [...new Set(rows.flatMap((row) => (row.program_id === null ? [] : [row.program_id])))]);
    return rows.map((row) => this.assemble(row, entries, exclusions, occurrences, rests));
  }

  async get(routineId: string): Promise<Routine | null> {
    const owner = await this.ownerId();
    const row = await this.database.getFirstAsync<RoutineRow>(
      `SELECT ${ROUTINE_COLUMNS} FROM routines WHERE id = ? AND owner_id = ?`,
      [routineId, owner],
    );
    if (row === null) return null;
    const entries = await this.database.getAllAsync<EntryRow>("SELECT * FROM routine_entries WHERE routine_id = ? ORDER BY position", [routineId]);
    const exclusions = await this.database.getAllAsync<ExclusionRow>(
      "SELECT routine_id, occurrence_key FROM routine_exclusions WHERE routine_id = ? ORDER BY occurrence_key",
      [routineId],
    );
    const occurrences = await this.database.getAllAsync<OccurrenceRow>(
      "SELECT * FROM routine_occurrences WHERE routine_id = ? ORDER BY occurrence_key",
      [routineId],
    );
    const rests = await restDaysByProgram(this.database, row.program_id === null ? [] : [row.program_id]);
    return this.assemble(row, entries, exclusions, occurrences, rests);
  }

  private assemble(
    row: RoutineRow,
    entries: readonly EntryRow[],
    exclusions: readonly ExclusionRow[],
    occurrences: readonly OccurrenceRow[],
    rests: ReadonlyMap<string, ProgramDays>,
  ): Routine {
    const programDays = row.program_id === null ? undefined : rests.get(row.program_id);
    const programRest = programDays?.rests;
    const deload = parseDeload(row.deload_json);
    const cycleWindow = parseCycleWindow(row.cycle_window_json ?? null);
    const levelSchedule = parseLevelSchedule(row.level_schedule_json ?? null);
    const replacesSlot = parseReplacedSlot(row.replaces_slot_json ?? null);
    return {
      id: row.id,
      name: row.name,
      // D-553 : présent seulement pour un nom généré (forme antérieure inchangée pour un nom personnalisé).
      ...(row.name_generated === 1 ? { nameGenerated: true } : {}),
      startDate: row.start_date,
      time: row.start_time,
      repetition: toRepetition(row),
      entries: entries
        .filter((entry) => entry.routine_id === row.id)
        .map((entry) => ({ id: entry.id, sessionId: entry.session_id, frequency: toFrequency(entry) })),
      exclusions: exclusions.filter((exclusion) => exclusion.routine_id === row.id).map((exclusion) => exclusion.occurrence_key),
      reminderMinutes: row.reminder_minutes,
      // Champs absents tant que la Routine n'a ni occurrence enregistrée ni archivage (forme antérieure inchangée).
      ...this.extras(row, occurrences),
      ...(programRest !== undefined ? { programRestDays: programRest } : {}),
      ...(deload.length > 0 && row.program_id !== null ? { deload } : {}),
      ...(programDays?.deload !== undefined ? { programDeloadDays: programDays.deload } : {}),
      // D-719 : position dans le cycle et cycles du programme.
      ...(cycleWindow !== null && row.program_id !== null ? { cycleWindow } : {}),
      ...(programDays?.cycles !== undefined ? { programCycles: programDays.cycles } : {}),
      // D-713 : créneaux par palier (planification datée, écrite par les paliers ; jamais réécrite par `save`).
      ...(levelSchedule.length > 0 ? { levelSchedule } : {}),
      // D-721 : séance replanifiée, liée au créneau manqué qu'elle remplace.
      ...(replacesSlot !== null && row.program_id !== null ? { replacesSlot } : {}),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private extras(row: RoutineRow, occurrences: readonly OccurrenceRow[]): Pick<Routine, "overrides" | "archivedAt" | "programId" | "startMilestone" | "endMilestone"> {
    const startMilestone = row.program_id === null ? null : parseMilestone(row.start_milestone);
    const endMilestone = row.program_id === null ? null : parseMilestone(row.end_milestone);
    const own = occurrences.filter((occurrence) => occurrence.routine_id === row.id).map(toOverride);
    return {
      ...(own.length > 0 ? { overrides: own } : {}),
      ...(row.archived_at !== null ? { archivedAt: row.archived_at } : {}),
      // PROG-CAT-01 (migration 035) : présent seulement pour une routine rattachée.
      ...(row.program_id !== null ? { programId: row.program_id } : {}),
      // D-698 (migration 062) : présentes seulement pour une échéance.
      ...(startMilestone !== null ? { startMilestone } : {}),
      ...(endMilestone !== null ? { endMilestone } : {}),
    };
  }

  async save(routine: Routine): Promise<void> {
    if (this.options.inTransaction === true) return this.write(this.database, routine);
    await this.database.withExclusiveTransactionAsync((transaction) => this.write(transaction, routine));
  }

  private async write(transaction: Database, routine: Routine): Promise<void> {
    const owner = await this.ownerId(transaction);
    const repetition = routine.repetition;
    const parameters = [
      routine.name,
      routine.nameGenerated === true ? 1 : 0,
      routine.startDate,
      routine.time,
      repetition === null ? null : repetition.unit,
      repetition === null ? null : repetition.every,
      repetition === null ? null : [...repetition.weekdays].sort((a, b) => a - b).join(","),
      repetition === null ? null : repetition.end.kind,
      repetition !== null && repetition.end.kind === "UNTIL" ? repetition.end.date : null,
      repetition !== null && repetition.end.kind === "FOR" ? repetition.end.count : null,
      // `end_unit` (058) n'admet que les jours et les semaines ; `end_count_unit` (059) porte aussi les mois.
      repetition !== null && repetition.end.kind === "FOR" && repetition.end.unit !== "MONTH" ? (repetition.end.unit ?? null) : null,
      repetition !== null && repetition.end.kind === "FOR" ? (repetition.end.unit ?? null) : null,
      routine.reminderMinutes,
      routine.archivedAt ?? null,
      routine.programId ?? null,
      // D-698 : une échéance n'existe que pour une routine rattachée (détachée : dates seules).
      routine.programId == null ? null : serializeMilestone(routine.startMilestone),
      routine.programId == null || repetition === null ? null : serializeMilestone(routine.endMilestone),
      routine.programId == null || routine.deload === undefined || routine.deload.length === 0 ? null : JSON.stringify(routine.deload),
      routine.programId == null || routine.cycleWindow === undefined ? null : JSON.stringify(routine.cycleWindow),
      routine.programId == null || routine.replacesSlot === undefined ? null : JSON.stringify(routine.replacesSlot),
      routine.updatedAt,
    ];
    const existing = await transaction.getFirstAsync<{ id: string }>("SELECT id FROM routines WHERE id = ? AND owner_id = ?", [routine.id, owner]);
    if (existing === null) {
      await transaction.runAsync(
        `INSERT INTO routines (name, name_generated, start_date, start_time, repeat_unit, repeat_every, repeat_weekdays, end_kind, end_date, end_count, end_unit, end_count_unit, reminder_minutes, archived_at, program_id, start_milestone, end_milestone, deload_json, cycle_window_json, replaces_slot_json, updated_at, id, owner_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [...parameters, routine.id, owner, routine.createdAt],
      );
    } else {
      await transaction.runAsync(
        `UPDATE routines SET name = ?, name_generated = ?, start_date = ?, start_time = ?, repeat_unit = ?, repeat_every = ?, repeat_weekdays = ?, end_kind = ?,
         end_date = ?, end_count = ?, end_unit = ?, end_count_unit = ?, reminder_minutes = ?, archived_at = ?, program_id = ?, start_milestone = ?, end_milestone = ?, deload_json = ?, cycle_window_json = ?, replaces_slot_json = ?, updated_at = ? WHERE id = ?`,
        [...parameters, routine.id],
      );
      await transaction.runAsync("DELETE FROM routine_entries WHERE routine_id = ?", [routine.id]);
      await transaction.runAsync("DELETE FROM routine_exclusions WHERE routine_id = ?", [routine.id]);
      await transaction.runAsync("DELETE FROM routine_occurrences WHERE routine_id = ?", [routine.id]);
    }
    for (const [position, entry] of routine.entries.entries()) {
      await transaction.runAsync(
        `INSERT INTO routine_entries (id, routine_id, position, session_id, frequency_x, frequency_n, frequency_positions)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [entry.id, routine.id, position, entry.sessionId, entry.frequency.x, entry.frequency.n, entry.frequency.positions.join(",")],
      );
    }
    for (const key of routine.exclusions) {
      await transaction.runAsync("INSERT INTO routine_exclusions (routine_id, occurrence_key, created_at) VALUES (?, ?, ?)", [
        routine.id,
        key,
        routine.updatedAt,
      ]);
    }
    for (const saved of routine.overrides ?? []) {
      await transaction.runAsync(
        `INSERT INTO routine_occurrences (routine_id, occurrence_key, occurrence_index, occurrence_date, occurrence_time, sessions_json, reminder_overridden,
         reminder_minutes, started_at, added, manual_date_time) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          routine.id,
          saved.key,
          saved.index,
          saved.date,
          saved.time,
          saved.sessions === null ? null : JSON.stringify(saved.sessions),
          saved.reminderOverridden ? 1 : 0,
          saved.reminderMinutes,
          saved.startedAt,
          saved.added === true ? 1 : 0,
          saved.manualDateTime === true ? 1 : 0,
        ],
      );
    }
  }

  async delete(routineId: string): Promise<boolean> {
    const owner = await this.ownerId();
    const result = await this.database.runAsync("DELETE FROM routines WHERE id = ? AND owner_id = ?", [routineId, owner]);
    return result.changes > 0;
  }

  async addExclusion(routineId: string, occurrenceKey: string, at: string): Promise<boolean> {
    const owner = await this.ownerId();
    const routine = await this.database.getFirstAsync<{ id: string }>("SELECT id FROM routines WHERE id = ? AND owner_id = ?", [routineId, owner]);
    if (routine === null) return false;
    await this.database.runAsync("INSERT OR IGNORE INTO routine_exclusions (routine_id, occurrence_key, created_at) VALUES (?, ?, ?)", [
      routineId,
      occurrenceKey,
      at,
    ]);
    return true;
  }
}
