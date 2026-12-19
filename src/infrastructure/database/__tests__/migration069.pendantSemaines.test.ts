import { describe, expect, it } from "@jest/globals";

import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Migration 069 — « pendant N semaines » en semaines de 7 jours (Hermann, 18/12/2026 : « Pas de semaines civiles »). Une routine
 * en semaines civiles qui ne commence pas un lundi passe en « jusqu'au » sa fin actuelle ; les autres sont inchangées.
 */
describe("migration 069 — pendant en semaines de 7 jours", () => {
  it("hors lundi : « jusqu'au » le dimanche de la N-ième semaine civile ; lundi, jours et mois inchangés ; idempotente", async () => {
    const database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database, () => "2026-12-18T00:00:00.000Z", 68);
    const insert = (id: string, start: string, count: number, unit: string | null) =>
      database.runAsync(
        `INSERT INTO routines (id, owner_id, name, start_date, start_time, repeat_unit, repeat_every, repeat_weekdays, end_kind, end_date, end_count, end_unit, end_count_unit, reminder_minutes, created_at, updated_at)
         SELECT ?, id, ?, ?, '08:00', 'WEEK', 1, '1', 'FOR', NULL, ?, NULL, ?, NULL, 't', 't' FROM users`,
        [id, id, start, count, unit],
      );
    await insert("mercredi", "2030-08-14", 2, null);
    await insert("lundi", "2030-08-12", 2, null);
    await insert("jours", "2030-08-14", 10, "DAY");
    await insert("mois", "2030-08-14", 2, "MONTH");
    await migrateDatabase(database, () => "2026-12-18T00:00:00.000Z", 69);
    const routines = new SqliteRoutineRepository(database);
    expect((await routines.get("mercredi"))?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-25" });
    expect((await routines.get("lundi"))?.repetition?.end).toEqual({ kind: "FOR", count: 2 });
    expect((await routines.get("jours"))?.repetition?.end).toEqual({ kind: "FOR", count: 10, unit: "DAY" });
    expect((await routines.get("mois"))?.repetition?.end).toEqual({ kind: "FOR", count: 2, unit: "MONTH" });
    await migrateDatabase(database, () => "2026-12-18T00:00:00.000Z", 69);
    expect((await routines.get("mercredi"))?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-25" });
    database.close();
  });
});
