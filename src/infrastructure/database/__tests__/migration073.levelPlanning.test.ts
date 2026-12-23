import { describe, expect, it } from "@jest/globals";

import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Migration 073 — D-713 : répétition et jours par palier (`routine_levels.repetition_json`, `weekdays_json`), planification datée des
 * routines (`routine_level_schedules`). Routines et paliers existants : aucune valeur propre (planification de la routine), créneaux
 * inchangés. Couverte ici, pas en recette iPhone.
 */
describe("migration 073 — répétition et jours par palier", () => {
  it("colonnes et table ajoutées ; routine existante sans planification datée ; idempotente ; version courante", async () => {
    const database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database, () => "2026-12-21T00:00:00.000Z", 72);
    await database.runAsync(
      `INSERT INTO routines (id, owner_id, name, start_date, start_time, repeat_unit, repeat_every, repeat_weekdays, end_kind, end_date, end_count, reminder_minutes, created_at, updated_at)
       SELECT 'r', id, 'Force', '2030-08-12', '08:00', 'WEEK', 1, '1', 'UNTIL', '2030-11-03', NULL, NULL, 't', 't' FROM users`,
    );
    await migrateDatabase(database);
    const levelColumns = (await database.getAllAsync<{ name: string }>("PRAGMA table_info(routine_levels)")).map((column) => column.name);
    expect(levelColumns).toEqual(expect.arrayContaining(["repetition_json", "weekdays_json"]));
    expect(await database.getAllAsync("SELECT * FROM routine_level_schedules")).toEqual([]);
    const routine = await new SqliteRoutineRepository(database).get("r");
    expect(routine?.levelSchedule ?? []).toEqual([]);
    expect((await database.getFirstAsync<{ user_version: number }>("PRAGMA user_version"))?.user_version).toBe(74);
    await migrateDatabase(database);
    expect((await database.getAllAsync<{ name: string }>("PRAGMA table_info(routine_levels)")).filter((column) => column.name === "repetition_json")).toHaveLength(1);
    // Suppression de la routine : planification datée supprimée avec elle.
    await database.runAsync("INSERT INTO routine_level_schedules (routine_id, segments_json) VALUES ('r', '[]')");
    await database.execAsync("PRAGMA foreign_keys = ON");
    await database.runAsync("DELETE FROM routines WHERE id = 'r'");
    expect(await database.getAllAsync("SELECT * FROM routine_level_schedules")).toEqual([]);
    database.close();
  });
});
