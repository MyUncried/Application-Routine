import { readCheckpoint, serializeCheckpoint } from "@/domain/execution/checkpoint";
import type { ExecutionCompletionData } from "@/domain/execution/completionData";
import { isStopReason, type StopReason } from "@/domain/feedback/ExecutionFeedbackRepository";
import {
  ExecutionRevisionConflictError,
  type ExecutionRecord,
  type ExecutionRepository,
  type ExecutionSave,
  type StoredResult,
} from "@/domain/execution/ExecutionRepository";
import { readDistanceResult, type DistanceResult } from "@/domain/execution/distanceResult";
import type { ResultChange } from "@/domain/execution/kernel";
import type { BusinessStatus } from "@/domain/execution/results";

import { OccurrenceUnavailableError, type AgendaExecution, type OccurrenceLink } from "@/domain/planning/occurrenceExecutions";
import { routineOccurrences } from "@/domain/planning/occurrences";

import type { Database } from "../Database";
import { SqliteRoutineRepository } from "./SqliteRoutineRepository";

/**
 * PRE-10.2 — persistance SQLite des Exécutions (`migration024`). Checkpoint et résultats d'une transition
 * dans une transaction exclusive unique, conditionnée par la révision attendue (§15.2) ; résultats mis à
 * jour par clé logique `(execution_id, result_key)` (idempotence, T20).
 */

type ExecutionRow = {
  id: string;
  origin: "SESSION";
  session_id: string | null;
  snapshot_json: string;
  snapshot_version: number;
  plan_version: number;
  engine_version: number;
  status: string;
  business_status: BusinessStatus | null;
  checkpoint_json: string;
  checkpoint_revision: number;
  started_at: string;
  ended_at: string | null;
  last_saved_at: string;
  clock_wall_ms: number;
};

type ResultRow = { result_key: string; kind: "STEP" | "SCOPE"; payload_json: string };

const UPSERT_RESULT = `INSERT INTO execution_results (execution_id, result_key, kind, payload_json, revision)
VALUES (?, ?, ?, ?, ?)
ON CONFLICT (execution_id, result_key) DO UPDATE SET kind = excluded.kind, payload_json = excluded.payload_json, revision = excluded.revision`;

function toRecord(row: ExecutionRow): ExecutionRecord {
  return {
    id: row.id,
    origin: row.origin,
    sessionId: row.session_id,
    snapshotJson: row.snapshot_json,
    snapshotVersion: row.snapshot_version,
    planVersion: row.plan_version,
    engineVersion: row.engine_version,
    state: readCheckpoint(row.checkpoint_json),
    revision: row.checkpoint_revision,
    businessStatus: row.business_status,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    clockWallMs: row.clock_wall_ms,
  };
}

async function upsertResults(transaction: Database, executionId: string, results: readonly ResultChange[], revision: number) {
  for (const change of results) {
    const payload = change.type === "STEP" ? change.result : change.result;
    await transaction.runAsync(UPSERT_RESULT, [executionId, change.key, change.type, JSON.stringify(payload), revision]);
  }
}

/** D-553 : Exécution lue par l'Agenda. */
type AgendaExecutionRow = {
  id: string;
  session_id: string | null;
  session_name: string | null;
  started_at: string;
  ended_at: string | null;
  business_status: string | null;
  routine_id: string | null;
  occurrence_key: string | null;
  session_rank: number | null;
};

const AGENDA_STATUSES: readonly BusinessStatus[] = ["COMPLETED", "PARTIAL", "INTERRUPTED"];

/** Verrou d'écriture de la transaction (lot 1 des programmes, T3) : écriture sans effet, avant toute lecture. */
const EXECUTION_WRITE_LOCK = "UPDATE executions SET id = id WHERE 0";

/**
 * Lot 1 des programmes (T3, L1-P6) : sous verrou, l'occurrence du lancement est recalculée (routine, repos du programme,
 * exclusions, exceptions, occurrences commencées) ; elle doit exister, à la date présentée si elle est connue, avec la séance du
 * rang lancé. Rend sa date effective ; sinon `OccurrenceUnavailableError`. Une occurrence commencée reste lançable (rattrapage
 * d'une séance d'un parcours, D-553) ; aucune occurrence retirée n'est ressuscitée.
 */
async function resolveOccurrence(transaction: Database, link: OccurrenceLink): Promise<string> {
  await transaction.runAsync(EXECUTION_WRITE_LOCK);
  const routine = await new SqliteRoutineRepository(transaction, { inTransaction: true }).get(link.routineId);
  if (routine === null) throw new OccurrenceUnavailableError(link.routineId, link.occurrenceKey);
  const started = new Set(
    (await transaction.getAllAsync<{ occurrence_key: string }>("SELECT occurrence_key FROM occurrence_executions WHERE routine_id = ?", [link.routineId])).map(
      (row) => row.occurrence_key,
    ),
  );
  const occurrence = routineOccurrences(routine, (_, key) => started.has(key)).find((item) => item.key === link.occurrenceKey);
  if (occurrence === undefined || (link.expectedDate !== undefined && occurrence.date !== link.expectedDate) || link.rank > occurrence.sessions.length)
    throw new OccurrenceUnavailableError(link.routineId, link.occurrenceKey);
  // D-536 : commencée, l'occurrence garde sa date — décalée par un repos inséré, elle est figée là où elle a été lancée.
  if (occurrence.date !== link.occurrenceKey.slice(0, 10))
    await transaction.runAsync(
      `INSERT INTO routine_occurrences (routine_id, occurrence_key, occurrence_index, occurrence_date, occurrence_time) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (routine_id, occurrence_key) DO UPDATE SET occurrence_date = excluded.occurrence_date, occurrence_time = excluded.occurrence_time
       WHERE routine_occurrences.occurrence_date IS NULL`,
      [link.routineId, link.occurrenceKey, occurrence.index, occurrence.date, occurrence.time],
    );
  return occurrence.date;
}

export class SqliteExecutionRepository implements ExecutionRepository {
  constructor(private readonly database: Database) {}

  async create(record: Omit<ExecutionRecord, "revision" | "businessStatus" | "endedAt">, results: readonly ResultChange[]): Promise<void> {
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      // Lot 1 des programmes (T3, R2-03) : verrou d'écriture pris d'abord, puis l'occurrence liée est résolue de nouveau sur l'état
      // validé ; plus prévue telle que présentée : rien n'est écrit.
      const occurrenceDate = record.occurrence === undefined ? null : await resolveOccurrence(transaction, record.occurrence);
      await transaction.runAsync(
        `INSERT INTO executions (id, origin, session_id, snapshot_json, snapshot_version, plan_version, engine_version, status, business_status,
           checkpoint_json, checkpoint_revision, started_at, ended_at, last_saved_at, clock_wall_ms)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, 1, ?, NULL, ?, ?)`,
        [
          record.id,
          record.origin,
          record.sessionId,
          record.snapshotJson,
          record.snapshotVersion,
          record.planVersion,
          record.engineVersion,
          record.state.status,
          serializeCheckpoint(record.state),
          record.startedAt,
          record.startedAt,
          record.clockWallMs,
        ],
      );
      await upsertResults(transaction, record.id, results, 1);
      if (record.occurrence !== undefined) {
        await transaction.runAsync(
          "INSERT INTO occurrence_executions (execution_id, routine_id, occurrence_key, session_rank) VALUES (?, ?, ?, ?)",
          [record.id, record.occurrence.routineId, record.occurrence.occurrenceKey, record.occurrence.rank],
        );
        // PROG-CAT-01 (Hermann, 21/11/2026, point 3 ; migration 035) : programme du moment, figé sur l'exécution. Détacher ou
        // supprimer la routine ensuite ne retire jamais cette exécution de l'historique du programme.
        // D-564 / RM-275 (23/11/2026, lot 4) : seulement si la date de l'occurrence (déplacée à la main, sinon sa date d'origine) est
        // comprise dans la période du programme ; sinon l'exécution est hors programme (suivi de la douleur compris). [Programme de
        // la routine quelle que soit la date — remplacé.]
        await transaction.runAsync(
          // Lot 1 : date effective de l'occurrence résolue (décalée par un repos inséré le cas échéant) ; identique à l'ancienne
          // lecture (date enregistrée, sinon jour d'origine) pour une routine sans repos.
          `UPDATE executions SET program_id = (
             SELECT programs.id FROM routines JOIN programs ON programs.id = routines.program_id
             WHERE routines.id = ? AND ? BETWEEN programs.start_date AND programs.end_date
           ) WHERE id = ?`,
          [record.occurrence.routineId, occurrenceDate, record.id],
        );
      }
    });
  }

  async save(save: ExecutionSave): Promise<number> {
    const revision = save.expectedRevision + 1;
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const updated = await transaction.runAsync(
        `UPDATE executions SET status = ?, business_status = ?, checkpoint_json = ?, checkpoint_revision = ?, ended_at = ?, last_saved_at = ?, clock_wall_ms = ?
         WHERE id = ? AND checkpoint_revision = ?`,
        [save.state.status, save.businessStatus, serializeCheckpoint(save.state), revision, save.endedAt, save.savedAt, save.clockWallMs, save.executionId, save.expectedRevision],
      );
      if (updated.changes !== 1) {
        throw new ExecutionRevisionConflictError(`Execution ${save.executionId} is not at revision ${save.expectedRevision}.`);
      }
      await upsertResults(transaction, save.executionId, save.results, revision);
    });
    return revision;
  }

  async findById(executionId: string): Promise<ExecutionRecord | null> {
    const row = await this.database.getFirstAsync<ExecutionRow>("SELECT * FROM executions WHERE id = ?", [executionId]);
    return row === null ? null : toRecord(row);
  }

  async findUnfinished(): Promise<ExecutionRecord | null> {
    const row = await this.database.getFirstAsync<ExecutionRow>("SELECT * FROM executions WHERE status <> 'FINISHED' ORDER BY started_at DESC LIMIT 1");
    return row === null ? null : toRecord(row);
  }

  async listResults(executionId: string): Promise<readonly StoredResult[]> {
    const rows = await this.database.getAllAsync<ResultRow>("SELECT result_key, kind, payload_json FROM execution_results WHERE execution_id = ? ORDER BY rowid", [executionId]);
    return rows.map((row): StoredResult => (row.kind === "STEP" ? { type: "STEP", key: row.result_key, result: JSON.parse(row.payload_json) } : { type: "SCOPE", key: row.result_key, result: JSON.parse(row.payload_json) }));
  }

  /**
   * Recette iPhone du 01/12/2026 (arrêt pendant le compte à rebours initial) : aucune trace dans l'historique. Les tables dépendantes
   * sont vidées explicitement, sans compter sur `ON DELETE CASCADE` (connexion déjà vue sans `foreign_keys`, recette du 20/11/2026) :
   * ressenti, douleur, lien à l'occurrence (statut de l'occurrence, Agenda, Journal), résultats ; le programme est porté par la ligne
   * de l'Exécution (`program_id`).
   */
  async discard(executionId: string): Promise<void> {
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      // D-723 (28/12/2026) : mouvements rattachés à la douleur compris.
      for (const table of ["execution_feedback", "execution_pain_readings", "execution_pain_movements", "execution_stop_reasons", "execution_exercise_reasons", "execution_efforts", "occurrence_executions", "execution_results"])
        await transaction.runAsync(`DELETE FROM ${table} WHERE execution_id = ?`, [executionId]);
      await transaction.runAsync("DELETE FROM executions WHERE id = ?", [executionId]);
    });
  }
  /**
   * D-553 (21/11/2026) : toutes les Exécutions, liées à un créneau ou non (cartes « Hors planification » de l'Agenda). Nom de la
   * Séance lu dans l'instantané (`$.name`), en lecture seule, sans relire tout l'instantané ; seul ce dépôt lit l'instantané (PRE-4 1.3, AC9).
   */
  /**
   * Recette du 22/11/2026 (constat b — Hermann : « Modifier une séance dans le catalogue modifie […] aussi les occurrences
   * exécutées (KO) ») : instantanés JSON des Exécutions demandées, pour afficher la Séance telle qu'elle a été exécutée. Lecture
   * seule, par paquets (limite des paramètres SQLite).
   */
  async snapshotsFor(executionIds: readonly string[]): Promise<ReadonlyMap<string, string>> {
    const result = new Map<string, string>();
    for (let start = 0; start < executionIds.length; start += 400) {
      const ids = executionIds.slice(start, start + 400);
      const rows = await this.database.getAllAsync<{ id: string; snapshot_json: string }>(
        `SELECT id, snapshot_json FROM executions WHERE id IN (${ids.map(() => "?").join(", ")})`,
        ids,
      );
      for (const row of rows) result.set(row.id, row.snapshot_json);
    }
    return result;
  }

  /**
   * Tableau de bord du programme (D-722, Hermann, 28/12/2026 : « c'est un tableau de bord, il n'y a pas d'estimation, que des mesures de
   * séances exécutées ») : distance mesurée de chaque Exécution — somme des distances effectives enregistrées (`distanceDone`, D-664) de
   * ses séries. Une Exécution sans distance enregistrée est absente (« Non renseigné » n'est jamais 0). Une seule lecture groupée
   * (performance des listes, 27/12/2026).
   */
  async distancesByExecution(): Promise<ReadonlyMap<string, number>> {
    const rows = await this.database.getAllAsync<{ execution_id: string; payload_json: string }>(
      "SELECT execution_id, payload_json FROM execution_results WHERE kind = 'STEP' AND payload_json LIKE '%\"distanceDone\"%'",
    );
    const result = new Map<string, number>();
    for (const row of rows) {
      let distance: DistanceResult | null = null;
      try {
        distance = readDistanceResult((JSON.parse(row.payload_json) as { distanceDone?: unknown }).distanceDone);
      } catch {
        // Résultat illisible : jamais interprété (`readDistanceResult`).
      }
      if (distance !== null) result.set(row.execution_id, (result.get(row.execution_id) ?? 0) + distance.micrometres);
    }
    return result;
  }

  /**
   * Écran Complètes du tableau de bord (D-729, Hermann, 31/12/2026) : instantanés, résultats, palier appliqué, raisons d'arrêt et
   * d'exercice (D-733), effort (D-733), douleur après la séance et mouvements désignés douloureux (D-723) des Exécutions demandées — une
   * lecture groupée par table, par paquets (limite des paramètres SQLite). Lecture seule.
   */
  async completionDataFor(executionIds: readonly string[]): Promise<ExecutionCompletionData> {
    const snapshots = new Map<string, string>();
    const results = new Map<string, StoredResult[]>();
    const levels = new Map<string, { readonly levelId: string; readonly rank: number }>();
    const stopReasons = new Map<string, StopReason>();
    const exerciseReasons = new Map<string, Map<string, StopReason>>();
    const efforts = new Map<string, number>();
    const painMovements = new Map<string, string[]>();
    const painAfter = new Map<string, number>();
    for (let start = 0; start < executionIds.length; start += 400) {
      const ids = executionIds.slice(start, start + 400);
      const marks = ids.map(() => "?").join(", ");
      const executions = await this.database.getAllAsync<{ id: string; snapshot_json: string; level_id: string | null; position: number | null }>(
        `SELECT execution.id, execution.snapshot_json, execution.level_id, level.position
           FROM executions execution LEFT JOIN routine_levels level ON level.id = execution.level_id
          WHERE execution.id IN (${marks})`,
        ids,
      );
      for (const row of executions) {
        snapshots.set(row.id, row.snapshot_json);
        if (row.level_id !== null && row.position !== null) levels.set(row.id, { levelId: row.level_id, rank: row.position });
      }
      const resultRows = await this.database.getAllAsync<ResultRow & { execution_id: string }>(
        `SELECT execution_id, result_key, kind, payload_json FROM execution_results WHERE execution_id IN (${marks}) ORDER BY rowid`,
        ids,
      );
      for (const row of resultRows) {
        const list = results.get(row.execution_id) ?? [];
        list.push(row.kind === "STEP" ? { type: "STEP", key: row.result_key, result: JSON.parse(row.payload_json) } : { type: "SCOPE", key: row.result_key, result: JSON.parse(row.payload_json) });
        results.set(row.execution_id, list);
      }
      for (const row of await this.database.getAllAsync<{ execution_id: string; reason: string }>(`SELECT execution_id, reason FROM execution_stop_reasons WHERE execution_id IN (${marks})`, ids))
        if (isStopReason(row.reason)) stopReasons.set(row.execution_id, row.reason);
      for (const row of await this.database.getAllAsync<{ execution_id: string; exercise_key: string; reason: string }>(
        `SELECT execution_id, exercise_key, reason FROM execution_exercise_reasons WHERE execution_id IN (${marks})`,
        ids,
      )) {
        if (!isStopReason(row.reason)) continue;
        const byExercise = exerciseReasons.get(row.execution_id) ?? new Map<string, StopReason>();
        byExercise.set(row.exercise_key, row.reason);
        exerciseReasons.set(row.execution_id, byExercise);
      }
      for (const row of await this.database.getAllAsync<{ execution_id: string; value: number }>(`SELECT execution_id, value FROM execution_efforts WHERE execution_id IN (${marks})`, ids))
        efforts.set(row.execution_id, row.value);
      for (const row of await this.database.getAllAsync<{ execution_id: string; movement_id: string }>(
        `SELECT execution_id, movement_id FROM execution_pain_movements WHERE execution_id IN (${marks}) ORDER BY movement_id`,
        ids,
      ))
        painMovements.set(row.execution_id, [...(painMovements.get(row.execution_id) ?? []), row.movement_id]);
      for (const row of await this.database.getAllAsync<{ execution_id: string; value: number }>(
        `SELECT execution_id, value FROM execution_pain_readings WHERE moment = 'AFTER' AND execution_id IN (${marks})`,
        ids,
      ))
        painAfter.set(row.execution_id, row.value);
    }
    return { snapshots, results, levels, stopReasons, exerciseReasons, efforts, painMovements, painAfter };
  }

  async listForAgenda(): Promise<readonly AgendaExecution[]> {
    const rows = await this.database.getAllAsync<AgendaExecutionRow>(
      `SELECT execution.id, execution.session_id, json_extract(execution.snapshot_json, '$.name') AS session_name, execution.started_at,
              execution.ended_at, execution.business_status, link.routine_id, link.occurrence_key, link.session_rank
         FROM executions execution LEFT JOIN occurrence_executions link ON link.execution_id = execution.id
        ORDER BY execution.started_at`,
    );
    return rows.map((row) => ({
      executionId: row.id,
      sessionId: row.session_id,
      sessionName: row.session_name ?? "",
      startedAt: row.started_at,
      endedAt: row.ended_at,
      businessStatus: AGENDA_STATUSES.find((status) => status === row.business_status) ?? null,
      link:
        row.routine_id !== null && row.occurrence_key !== null && row.session_rank !== null
          ? { routineId: row.routine_id, occurrenceKey: row.occurrence_key, rank: row.session_rank }
          : null,
    }));
  }
}
