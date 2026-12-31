import { describe, expect, it } from "@jest/globals";

import { EVERY_TIME, type Routine } from "@/domain/planning/Routine";
import { DEFAULT_PHASE_THEME } from "@/domain/programs/phaseThemes";
import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { applyMigration081 } from "@/infrastructure/database/migrations/migration081";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Migration 081 — séance replanifiée liée au créneau manqué (D-721, Hermann, 28/12/2026 : « si une séance est manquée, on ne peut que la
 * replanifier, pas l'exécuter ») ; distances mesurées du tableau de bord du programme (D-722 : « que des mesures de séances exécutées »).
 * Base en mémoire uniquement : la base de Hermann n'est jamais lue ni modifiée.
 */
const NOW = "2030-08-01T00:00:00.000Z";

const routine = (id: string, patch: Partial<Routine> = {}): Routine => ({
  id,
  name: "Mobilité",
  startDate: "2030-08-13",
  time: "18:00",
  repetition: null,
  entries: [{ id: `${id}-e`, sessionId: "sA", frequency: EVERY_TIME }],
  exclusions: [],
  reminderMinutes: null,
  programId: "p1",
  createdAt: NOW,
  updatedAt: NOW,
  ...patch,
});

async function database() {
  const db = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(db, () => NOW);
  await new SqliteProgramRepository(db).save({
    id: "p1",
    name: "Genou",
    objective: null,
    startDate: "2030-08-05",
    endDate: "2030-08-25",
    endFixed: false,
    painTracking: false,
    phaseTheme: DEFAULT_PHASE_THEME,
    durationUnit: null,
    format: "FREE",
    terminatedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  });
  return db;
}

describe("migration 081 — créneau manqué remplacé", () => {
  it("version 81 ; colonne additive NULL ; rejouable sans effet", async () => {
    const db = await database();
    expect(DATABASE_VERSION).toBe(85);
    expect(await db.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 85 });
    const columns = (await db.getAllAsync<{ name: string }>("PRAGMA table_info(routines)")).map((column) => column.name);
    expect(columns).toContain("replaces_slot_json");
    await db.withExclusiveTransactionAsync((transaction) => applyMigration081(transaction));
    expect((await db.getAllAsync<{ name: string }>("PRAGMA table_info(routines)")).filter((column) => column.name === "replaces_slot_json")).toHaveLength(1);
  });

  it("séance replanifiée : lien enregistré et relu ; routine ordinaire : aucun lien", async () => {
    const db = await database();
    const routines = new SqliteRoutineRepository(db);
    const slot = { routineId: "r1", occurrenceKey: "2030-08-09T08:00", sessionId: "sA" };
    await routines.save(routine("r3", { replacesSlot: slot }));
    await routines.save(routine("r4"));
    expect((await routines.get("r3"))?.replacesSlot).toEqual(slot);
    expect((await routines.get("r4"))?.replacesSlot).toBeUndefined();
    expect(await db.getAllAsync("SELECT id, replaces_slot_json FROM routines ORDER BY id")).toEqual([
      { id: "r3", replaces_slot_json: JSON.stringify(slot) },
      { id: "r4", replaces_slot_json: null },
    ]);
  });
});

describe("D-722 — distances mesurées, lecture groupée", () => {
  it("somme des distances effectives de chaque Exécution ; sans distance enregistrée : absente", async () => {
    const db = await database();
    const insert = (id: string) =>
      db.runAsync(
        `INSERT INTO executions (id, origin, session_id, snapshot_json, snapshot_version, plan_version, engine_version, status, business_status, checkpoint_json, checkpoint_revision, started_at, ended_at, last_saved_at, clock_wall_ms)
         VALUES (?, 'SESSION', 'sA', '{}', 1, 1, 1, 'FINISHED', 'COMPLETED', '{}', 1, 't', 't', 't', 0)`,
        [id],
      );
    await insert("x1");
    await insert("x2");
    const result = (id: string, key: string, payload: unknown) =>
      db.runAsync("INSERT INTO execution_results (execution_id, result_key, kind, payload_json, revision) VALUES (?, ?, 'STEP', ?, 1)", [id, key, JSON.stringify(payload)]);
    await result("x1", "a", { distanceDone: { micrometres: 400_000_000, unit: "m", origin: "GPS" } });
    await result("x1", "b", { distanceDone: { micrometres: 600_000_000, unit: "m", origin: "MANUAL" } });
    await result("x2", "a", { repsDone: 10 });
    expect([...(await new SqliteExecutionRepository(db).distancesByExecution())]).toEqual([["x1", 1_000_000_000]]);
  });
});
