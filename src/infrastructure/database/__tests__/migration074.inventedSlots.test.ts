import { describe, expect, it } from "@jest/globals";

import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { applyMigration074, MIGRATION_074_SLOTS } from "@/infrastructure/database/migrations/migration074";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/** Migration 074 — Hermann, 23/12/2026 (« Oui supprime. ») : retrait des seuls créneaux nommés, jamais d'un créneau lancé. */
const exclusions = (database: NodeSqliteDatabase) =>
  database.getAllAsync<{ routine_id: string; occurrence_key: string }>("SELECT routine_id, occurrence_key FROM routine_exclusions ORDER BY routine_id, occurrence_key");
const addRoutine = (database: NodeSqliteDatabase, id: string) =>
  database.runAsync(
    `INSERT INTO routines (id, owner_id, name, start_date, start_time, repeat_unit, repeat_every, repeat_weekdays, end_kind, end_date, end_count, reminder_minutes, created_at, updated_at)
     SELECT ?, id, 'Force', '2026-11-21', '23:00', 'WEEK', 1, '1', 'UNTIL', '2026-12-27', NULL, NULL, 't', 't' FROM users`,
    [id],
  );

describe("migration 074 — créneaux antérieurs à la création de leur routine", () => {
  it("base sans ces routines : rien ne change ; version courante", async () => {
    const database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database, () => "2026-12-23T00:00:00.000Z", 73);
    await addRoutine(database, "autre");
    await migrateDatabase(database);
    expect(await exclusions(database)).toEqual([]);
    expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 76 });
    database.close();
  });

  it("routine concernée : ses créneaux nommés sont retirés, sauf un créneau commencé ; rejouée sans effet", async () => {
    const database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database, () => "2026-12-23T00:00:00.000Z", 73);
    const id = "ef199d9c-34a7-4863-8d91-a2a23bbbcfa2";
    const keys = MIGRATION_074_SLOTS.filter(([routineId]) => routineId === id).map(([, key]) => key);
    await addRoutine(database, id);
    await database.runAsync("INSERT INTO routine_occurrences (routine_id, occurrence_key, occurrence_index, started_at) VALUES (?, ?, 1, 't')", [id, keys[0]!]);
    await migrateDatabase(database);
    const expected = keys.slice(1).map((key) => ({ routine_id: id, occurrence_key: key }));
    expect(expected).toHaveLength(5);
    expect(await exclusions(database)).toEqual(expected);
    await applyMigration074(database, "t");
    expect(await exclusions(database)).toEqual(expected);
    database.close();
  });
});
