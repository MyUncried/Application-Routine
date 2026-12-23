import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { PlanningService } from "@/features/planning/PlanningService";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Correction D-706 (Hermann, 17/12/2026) : « une "séance réalisée" est toute séance exécutée et enregistrée, complète, partielle ou
 * interrompue. Sa date est celle où elle a été lancée. […] Si une séance est supprimée depuis l'écran de synthèse d'exécution : c'était
 * la seule séance de la routine : le début redevient modifiable ; sinon : la date du message « La routine a commencé le … » devient
 * celle de la première séance restante. » Base réelle : la suppression passe par `SqliteExecutionRepository.discard` (D-683).
 */
let database: NodeSqliteDatabase;
let planning: PlanningService;
let executions: SqliteExecutionRepository;

async function seance(id: string, day: number, status: "COMPLETED" | "PARTIAL" | "INTERRUPTED"): Promise<void> {
  const startedAt = new Date(2030, 7, day, 9).toISOString();
  await database.runAsync(
    `INSERT INTO executions (id, origin, session_id, snapshot_json, snapshot_version, plan_version, engine_version, status, business_status, checkpoint_json, checkpoint_revision, started_at, ended_at, last_saved_at, clock_wall_ms)
     VALUES (?, 'SESSION', 's', '{}', 1, 1, 1, 'FINISHED', ?, '{}', 1, ?, ?, 't', 0)`,
    [id, status, startedAt, startedAt],
  );
  await database.runAsync("INSERT INTO occurrence_executions (execution_id, routine_id, occurrence_key, session_rank) VALUES (?, 'r', ?, 1)", [id, `2030-08-${String(day).padStart(2, "0")}T08:00`]);
}

beforeEach(async () => {
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  await database.runAsync(
    `INSERT INTO routines (id, owner_id, name, start_date, start_time, repeat_unit, repeat_every, repeat_weekdays, end_kind, end_date, reminder_minutes, created_at, updated_at)
     SELECT 'r', id, 'R', '2030-08-10', '08:00', 'DAY', 1, '', 'UNTIL', '2030-08-31', NULL, 't', 'u' FROM users`,
  );
  const occurrences = new SqliteOccurrenceExecutionRepository(database);
  executions = new SqliteExecutionRepository(database);
  planning = new PlanningService({ repository: new SqliteRoutineRepository(database), newId: () => "id", now: () => new Date(2030, 7, 20, 12), occurrenceExecutions: () => occurrences.list() });
});

afterEach(() => database.close());

describe("D-706 corrigé — séance réalisée et suppression depuis la synthèse", () => {
  it("séance partielle ou interrompue : le début est verrouillé à sa date", async () => {
    await seance("e1", 14, "INTERRUPTED");
    await seance("e2", 12, "PARTIAL");
    expect(await planning.firstRealizedDate("r")).toBe("2030-08-12");
  });

  it("seule séance supprimée : le début redevient modifiable", async () => {
    await seance("e1", 12, "PARTIAL");
    expect(await planning.firstRealizedDate("r")).toBe("2030-08-12");
    await executions.discard("e1");
    expect(await planning.firstRealizedDate("r")).toBeNull();
  });

  it("première séance supprimée, d'autres restent : « La routine a commencé le » prend la date de la première restante", async () => {
    await seance("e1", 12, "COMPLETED");
    await seance("e2", 15, "INTERRUPTED");
    await seance("e3", 18, "COMPLETED");
    await executions.discard("e1");
    expect(await planning.firstRealizedDate("r")).toBe("2030-08-15");
  });
});
