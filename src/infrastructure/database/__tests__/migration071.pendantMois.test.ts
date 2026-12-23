import { describe, expect, it } from "@jest/globals";

import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Migration 071 — « pendant N mois » compté depuis « Début le » (Hermann, 19/12/2026). Une routine enregistrée en mois civils passe
 * en « jusqu'au » sa fin actuelle ; une routine dont la fin ne change pas (début un 1er) et les autres unités sont inchangées.
 */
describe("migration 071 — pendant en mois comptés depuis le début", () => {
  it("mois civils : « jusqu'au » le dernier jour du N-ième mois ; début un 1er, semaines et jours inchangés ; idempotente", async () => {
    const database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database, () => "2026-12-19T00:00:00.000Z", 70);
    const insert = (id: string, start: string, count: number, unit: string | null) =>
      database.runAsync(
        `INSERT INTO routines (id, owner_id, name, start_date, start_time, repeat_unit, repeat_every, repeat_weekdays, end_kind, end_date, end_count, end_unit, end_count_unit, reminder_minutes, created_at, updated_at)
         SELECT ?, id, ?, ?, '08:00', 'WEEK', 1, '1', 'FOR', NULL, ?, NULL, ?, NULL, 't', 't' FROM users`,
        [id, id, start, count, unit],
      );
    await insert("mois", "2030-12-19", 2, "MONTH");
    await insert("premier", "2030-12-01", 1, "MONTH");
    await insert("semaines", "2030-08-12", 2, null);
    await insert("jours", "2030-08-14", 10, "DAY");
    await migrateDatabase(database);
    const routines = new SqliteRoutineRepository(database);
    expect((await routines.get("mois"))?.repetition?.end).toEqual({ kind: "UNTIL", date: "2031-01-31" });
    expect((await routines.get("premier"))?.repetition?.end).toEqual({ kind: "FOR", count: 1, unit: "MONTH" });
    expect((await routines.get("semaines"))?.repetition?.end).toEqual({ kind: "FOR", count: 2 });
    expect((await routines.get("jours"))?.repetition?.end).toEqual({ kind: "FOR", count: 10, unit: "DAY" });
    expect((await database.getFirstAsync<{ user_version: number }>("PRAGMA user_version"))?.user_version).toBe(73);
    await migrateDatabase(database);
    expect((await routines.get("mois"))?.repetition?.end).toEqual({ kind: "UNTIL", date: "2031-01-31" });
    database.close();
  });
});
