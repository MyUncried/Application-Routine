import { describe, expect, it } from "@jest/globals";

import { addDays, EVERY_TIME, forEndUnit, validateRoutineDraft, type Routine } from "@/domain/planning/Routine";
import { occurrencesBetween } from "@/domain/planning/occurrences";
import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Migration 058 — unité du « pendant » (recette du 14/12/2026, Hermann, KO « Fin » : la roulette du « pendant » propose jours
 * et semaines, quelle que soit l'unité de la répétition). Colonne `routines.end_unit` facultative : absente, l'unité est celle
 * de la répétition (routines existantes inchangées).
 */
const base: Routine = {
  id: "r",
  name: "Genou",
  startDate: "2030-08-05", // lundi
  time: "08:00",
  repetition: { unit: "WEEK", every: 1, weekdays: [1, 3], end: { kind: "FOR", count: 10, unit: "DAY" } },
  entries: [{ id: "e", sessionId: "s", frequency: EVERY_TIME }],
  exclusions: [],
  reminderMinutes: null,
  createdAt: "t",
  updatedAt: "t",
};

describe("migration 058 — routines.end_unit", () => {
  it("version 58 ; routine existante sans unité : unité de la répétition ; idempotente", async () => {
    expect(DATABASE_VERSION).toBe(72);
    const database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database, () => "2026-12-14T00:00:00.000Z", 57);
    await database.runAsync(
      `INSERT INTO routines (id, owner_id, name, start_date, start_time, repeat_unit, repeat_every, repeat_weekdays, end_kind, end_date, end_count, reminder_minutes, created_at, updated_at)
       SELECT 'old', id, 'Ancienne', '2030-08-05', '08:00', 'WEEK', 1, '1', 'FOR', NULL, 3, NULL, 't', 't' FROM users`,
    );
    await migrateDatabase(database);
    expect((await database.getFirstAsync<{ user_version: number }>("PRAGMA user_version"))?.user_version).toBe(DATABASE_VERSION);
    const old = await new SqliteRoutineRepository(database).get("old");
    expect(old?.repetition?.end).toEqual({ kind: "FOR", count: 3 });
    expect(forEndUnit(old!.repetition!)).toBe("WEEK");
    await migrateDatabase(database);
    database.close();
  });

  it("unité du « pendant » écrite et relue ; refusée hors DAY / WEEK", async () => {
    const database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database);
    const repository = new SqliteRoutineRepository(database);
    await repository.save(base);
    expect((await repository.get("r"))?.repetition?.end).toEqual({ kind: "FOR", count: 10, unit: "DAY" });
    await repository.save({ ...base, repetition: { ...base.repetition!, end: { kind: "FOR", count: 4 } } });
    expect((await repository.get("r"))?.repetition?.end).toEqual({ kind: "FOR", count: 4 });
    await expect(database.runAsync("UPDATE routines SET end_unit = 'MONTH' WHERE id = 'r'")).rejects.toThrow();
    database.close();
  });
});

describe("« pendant » dans une autre unité que la répétition (KO « Fin », 14/12/2026)", () => {
  it("toutes les semaines lundi et mercredi, pendant 10 jours : du 5 au 14 août", () => {
    expect(forEndUnit(base.repetition!)).toBe("DAY");
    expect(occurrencesBetween(base, "2030-08-01", "2030-09-30").map((o) => o.date)).toEqual(["2030-08-05", "2030-08-07", "2030-08-12", "2030-08-14"]);
  });

  it("tous les 2 jours, pendant 2 semaines : jusqu'au dimanche de la 2e semaine", () => {
    const daily: Routine = { ...base, repetition: { unit: "DAY", every: 2, weekdays: [], end: { kind: "FOR", count: 2, unit: "WEEK" } } };
    const dates = occurrencesBetween(daily, "2030-08-01", "2030-09-30").map((o) => o.date);
    expect(dates[0]).toBe("2030-08-05");
    expect(dates.at(-1)).toBe("2030-08-17");
    expect(dates.every((date) => date <= addDays("2030-08-05", 13))).toBe(true);
  });

  it("validation : unité inconnue refusée", () => {
    const draft = { name: "x", startDate: base.startDate, time: base.time, entries: base.entries, reminderMinutes: null };
    expect(validateRoutineDraft({ ...draft, repetition: base.repetition })).not.toContain("INVALID_END");
    expect(validateRoutineDraft({ ...draft, repetition: { ...base.repetition!, end: { kind: "FOR", count: 3, unit: "YEAR" as never } } })).toContain("INVALID_END");
  });
});
