import { describe, expect, it } from "@jest/globals";

import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Migration 065 (D-706, Hermann, 17/12/2026) — une routine dont le début est postérieur à sa première séance réalisée reprend la date
 * de cette séance comme début, sans échéance de début ; les autres routines ne changent pas.
 */
describe("migration 065 — début des routines commencées", () => {
  it("depuis 64 : début ramené à la première séance enregistrée (complétée ou partielle), accroche retirée ; début déjà antérieur : inchangé ; idempotente", async () => {
    const db = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(db, undefined, 64);
    await db.runAsync(`INSERT INTO programs (id, owner_id, name, start_date, end_date, created_at, updated_at) SELECT 'p', id, 'Test v2', '2030-08-01', '2030-08-31', 't', 'u' FROM users`);
    const routine = (id: string, start: string, milestone: string | null) =>
      db.runAsync(
        `INSERT INTO routines (id, owner_id, name, start_date, start_time, repeat_unit, repeat_every, repeat_weekdays, end_kind, end_date, reminder_minutes, program_id, start_milestone, created_at, updated_at)
         SELECT ?, id, 'R', ?, '08:00', 'DAY', 1, '', 'UNTIL', '2030-08-31', NULL, 'p', ?, 't', 'u' FROM users`,
        [id, start, milestone],
      );
    const execution = async (id: string, routineId: string, day: number, status: string) => {
      const startedAt = new Date(2030, 7, day, 9).toISOString();
      await db.runAsync(
        `INSERT INTO executions (id, origin, session_id, snapshot_json, snapshot_version, plan_version, engine_version, status, business_status, checkpoint_json, checkpoint_revision, started_at, ended_at, last_saved_at, clock_wall_ms)
         VALUES (?, 'SESSION', 's', '{}', 1, 1, 1, 'FINISHED', ?, '{}', 1, ?, ?, 't', 0)`,
        [id, status, startedAt, startedAt],
      );
      await db.runAsync("INSERT INTO occurrence_executions (execution_id, routine_id, occurrence_key, session_rank) VALUES (?, ?, ?, 1)", [id, routineId, `2030-08-${String(day).padStart(2, "0")}T08:00`]);
    };
    await routine("late", "2030-08-20", '{"kind":"PHASE_START","phaseId":"b"}');
    await execution("e1", "late", 14, "COMPLETED");
    await execution("e2", "late", 12, "COMPLETED");
    await routine("inside", "2030-08-05", '{"kind":"PROGRAM_START"}');
    await execution("e3", "inside", 12, "COMPLETED");
    await routine("partial", "2030-08-20", null);
    await execution("e4", "partial", 12, "PARTIAL");
    await routine("idle", "2030-08-20", '{"kind":"PROGRAM_START"}');

    await migrateDatabase(db);
    expect(DATABASE_VERSION).toBe(70);
    expect(await db.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 70 });
    const rows = await db.getAllAsync<{ id: string; start_date: string; start_milestone: string | null }>("SELECT id, start_date, start_milestone FROM routines ORDER BY id");
    expect(rows).toEqual([
      { id: "idle", start_date: "2030-08-20", start_milestone: '{"kind":"PROGRAM_START"}' },
      { id: "inside", start_date: "2030-08-05", start_milestone: '{"kind":"PROGRAM_START"}' },
      { id: "late", start_date: "2030-08-12", start_milestone: null },
      { id: "partial", start_date: "2030-08-12", start_milestone: null },
    ]);
    await migrateDatabase(db);
    expect(await db.getAllAsync("SELECT id, start_date, start_milestone FROM routines ORDER BY id")).toEqual(rows);
    db.close();
  });

  it("depuis 65 (correction D-706, version 66) : une séance interrompue ramène aussi le début ; accroche retirée", async () => {
    const db = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(db, undefined, 65);
    await db.runAsync(
      `INSERT INTO routines (id, owner_id, name, start_date, start_time, repeat_unit, repeat_every, repeat_weekdays, end_kind, end_date, reminder_minutes, start_milestone, created_at, updated_at)
       SELECT 'r', id, 'R', '2030-08-20', '08:00', 'DAY', 1, '', 'UNTIL', '2030-08-31', NULL, '{"kind":"PROGRAM_START"}', 't', 'u' FROM users`,
    );
    const startedAt = new Date(2030, 7, 13, 9).toISOString();
    await db.runAsync(
      `INSERT INTO executions (id, origin, session_id, snapshot_json, snapshot_version, plan_version, engine_version, status, business_status, checkpoint_json, checkpoint_revision, started_at, ended_at, last_saved_at, clock_wall_ms)
       VALUES ('e', 'SESSION', 's', '{}', 1, 1, 1, 'FINISHED', 'INTERRUPTED', '{}', 1, ?, ?, 't', 0)`,
      [startedAt, startedAt],
    );
    await db.runAsync("INSERT INTO occurrence_executions (execution_id, routine_id, occurrence_key, session_rank) VALUES ('e', 'r', '2030-08-13T08:00', 1)");
    await migrateDatabase(db);
    expect(await db.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 70 });
    expect(await db.getFirstAsync("SELECT start_date, start_milestone FROM routines WHERE id = 'r'")).toEqual({ start_date: "2030-08-13", start_milestone: null });
    db.close();
  });
});
