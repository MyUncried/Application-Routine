import { describe, expect, it } from "@jest/globals";

import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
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
    // Lecture directe des colonnes : le dépôt courant lit aussi des tables créées après la version 69 (paliers, migration 073).
    const end = (id: string) =>
      database.getFirstAsync<{ end_kind: string; end_date: string | null; end_count: number | null; end_count_unit: string | null }>(
        "SELECT end_kind, end_date, end_count, end_count_unit FROM routines WHERE id = ?",
        [id],
      );
    expect(await end("mercredi")).toEqual({ end_kind: "UNTIL", end_date: "2030-08-25", end_count: null, end_count_unit: null });
    expect(await end("lundi")).toEqual({ end_kind: "FOR", end_date: null, end_count: 2, end_count_unit: null });
    expect(await end("jours")).toEqual({ end_kind: "FOR", end_date: null, end_count: 10, end_count_unit: "DAY" });
    expect(await end("mois")).toEqual({ end_kind: "FOR", end_date: null, end_count: 2, end_count_unit: "MONTH" });
    await migrateDatabase(database, () => "2026-12-18T00:00:00.000Z", 69);
    expect(await end("mercredi")).toEqual({ end_kind: "UNTIL", end_date: "2030-08-25", end_count: null, end_count_unit: null });
    database.close();
  });
});
