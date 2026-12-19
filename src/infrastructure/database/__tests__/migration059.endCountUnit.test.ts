import { describe, expect, it } from "@jest/globals";

import { EVERY_TIME, validateRoutineDraft, type Routine } from "@/domain/planning/Routine";
import { occurrencesBetween } from "@/domain/planning/occurrences";
import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Migration 059 — unité Mois du « pendant » (recette du 14/12/2026, 15 h 45, Hermann : « Il faut faire apparaître les unités jours,
 * semaine, mois »). Colonne `routines.end_count_unit` (jours, semaines, mois), recopiée de `end_unit` (058).
 */
const base: Routine = {
  id: "r",
  name: "Genou",
  startDate: "2030-08-14", // mercredi
  time: "08:00",
  repetition: { unit: "WEEK", every: 1, weekdays: [1, 3], end: { kind: "FOR", count: 2, unit: "MONTH" } },
  entries: [{ id: "e", sessionId: "s", frequency: EVERY_TIME }],
  exclusions: [],
  reminderMinutes: null,
  createdAt: "t",
  updatedAt: "t",
};

describe("migration 059 — routines.end_count_unit", () => {
  it("version 59 ; unité de la 058 recopiée ; idempotente", async () => {
    expect(DATABASE_VERSION).toBeGreaterThanOrEqual(59);
    const database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database, () => "2026-12-14T00:00:00.000Z", 58);
    await database.runAsync(
      `INSERT INTO routines (id, owner_id, name, start_date, start_time, repeat_unit, repeat_every, repeat_weekdays, end_kind, end_date, end_count, end_unit, reminder_minutes, created_at, updated_at)
       SELECT 'old', id, 'Ancienne', '2030-08-05', '08:00', 'WEEK', 1, '1', 'FOR', NULL, 10, 'DAY', NULL, 't', 't' FROM users`,
    );
    await migrateDatabase(database);
    expect((await database.getFirstAsync<{ user_version: number }>("PRAGMA user_version"))?.user_version).toBe(DATABASE_VERSION);
    expect((await new SqliteRoutineRepository(database).get("old"))?.repetition?.end).toEqual({ kind: "FOR", count: 10, unit: "DAY" });
    await migrateDatabase(database);
    database.close();
  });

  it("« pendant N mois » écrit et relu ; refusé hors DAY / WEEK / MONTH", async () => {
    const database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database);
    const repository = new SqliteRoutineRepository(database);
    await repository.save(base);
    expect((await repository.get("r"))?.repetition?.end).toEqual({ kind: "FOR", count: 2, unit: "MONTH" });
    expect((await database.getFirstAsync<{ end_unit: string | null }>("SELECT end_unit FROM routines WHERE id = 'r'"))?.end_unit).toBeNull();
    await repository.save({ ...base, repetition: { ...base.repetition!, end: { kind: "FOR", count: 3, unit: "DAY" } } });
    expect((await repository.get("r"))?.repetition?.end).toEqual({ kind: "FOR", count: 3, unit: "DAY" });
    await expect(database.runAsync("UPDATE routines SET end_count_unit = 'YEAR' WHERE id = 'r'")).rejects.toThrow();
    database.close();
  });

  // Hermann, 19/12/2026 : mois comptés depuis le début (14 août + 2 mois → 13 octobre). [Mois civils : 30 septembre — remplacé.]
  it("pendant 2 mois depuis le 14 août : créneaux jusqu'au 13 octobre (dernier le mercredi 9) ; unité valide", () => {
    const dates = occurrencesBetween(base, "2030-08-01", "2030-12-31").map((o) => o.date);
    expect(dates[0]).toBe("2030-08-14");
    expect(dates.at(-1)).toBe("2030-10-09");
    const draft = { name: "x", startDate: base.startDate, time: base.time, entries: base.entries, reminderMinutes: null };
    expect(validateRoutineDraft({ ...draft, repetition: base.repetition })).not.toContain("INVALID_END");
  });
});
