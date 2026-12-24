import { describe, expect, it } from "@jest/globals";

import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/** Migration 072 — D-711 : réglage des semaines allégées d'une routine (`routines.deload_json`), vide pour les routines existantes. */
describe("migration 072 — semaines allégées", () => {
  it("colonne ajoutée, routines existantes sans réglage ; idempotente ; version 72", async () => {
    const database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database, () => "2026-12-20T00:00:00.000Z", 71);
    await database.runAsync(
      `INSERT INTO routines (id, owner_id, name, start_date, start_time, repeat_unit, repeat_every, repeat_weekdays, end_kind, end_date, end_count, reminder_minutes, created_at, updated_at)
       SELECT 'r', id, 'Force', '2030-08-12', '08:00', 'WEEK', 1, '1', 'UNTIL', '2030-11-03', NULL, NULL, 't', 't' FROM users`,
    );
    await migrateDatabase(database);
    const columns = await database.getAllAsync<{ name: string }>("PRAGMA table_info(routines)");
    expect(columns.map((column) => column.name)).toContain("deload_json");
    const routine = await new SqliteRoutineRepository(database).get("r");
    expect(routine?.deload).toBeUndefined();
    expect((await database.getFirstAsync<{ user_version: number }>("PRAGMA user_version"))?.user_version).toBe(75);
    await migrateDatabase(database);
    expect((await database.getAllAsync<{ name: string }>("PRAGMA table_info(routines)")).filter((column) => column.name === "deload_json")).toHaveLength(1);
    database.close();
  });
});
