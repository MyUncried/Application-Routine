import { describe, expect, it } from "@jest/globals";

import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { parseCalendarSetting } from "@/domain/programs/ProgramStructure";
import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { applyMigration063 } from "@/infrastructure/database/migrations/migration063";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Migration 063 (D-702, 15/12/2026) : « Données existantes : le repos actuel devient le premier de la liste ». Depuis 62 seulement ;
 * jours de repos inchangés ; idempotente.
 */
describe("migration 063 — plusieurs repos", () => {
  it("depuis 62 : repos et placement → premier repos de la liste ; sans repos → liste vide ; jours inchangés ; idempotente", async () => {
    const db = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(db, undefined, 62);
    const owner = (await db.getFirstAsync<{ id: string }>("SELECT id FROM users"))!.id;
    for (const id of ["a", "b", "c"])
      await db.runAsync(
        "INSERT INTO programs (id, owner_id, name, objective, start_date, end_date, pain_tracking, terminated_at, created_at, updated_at) VALUES (?, ?, 'P', NULL, '2030-08-01', '2030-09-30', 0, NULL, 'c', 'u')",
        [id, owner],
      );
    const base = { periodMode: "CALENDAR", periodDays: 7, prescribedDays: 61, phases: [{ id: "phase-1", periods: 8, adjustDays: 0 }] };
    const insert = (id: string, setting: object) =>
      db.runAsync("INSERT INTO program_calendar_versions (program_id, effective_from, anchor_date, setting_json, created_at) VALUES (?, '2030-08-01', '2030-08-01', ?, 'c')", [id, JSON.stringify(setting)]);
    const rest = { durationDays: 7, cadenceDays: 21, rhythm: "CUSTOM", everyPeriods: 1, firstDate: "2030-08-12", lastMilestone: { kind: "PROGRAM_END" } };
    await insert("a", { ...base, rest, restMode: "INSERTED" });
    await insert("b", { ...base, rest: null, restMode: "INTEGRATED" });
    const before = computeProgramCalendar([{ effectiveFrom: "2030-08-01", anchorDate: "2030-08-01", setting: parseCalendarSetting(JSON.stringify({ ...base, rest, restMode: "INSERTED" })) }]);
    await migrateDatabase(db);
    expect(DATABASE_VERSION).toBe(65);
    expect(await db.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 65 });
    const raw = async (id: string) => JSON.parse((await db.getFirstAsync<{ setting_json: string }>("SELECT setting_json FROM program_calendar_versions WHERE program_id = ?", [id]))!.setting_json) as Record<string, unknown>;
    const a = await raw("a");
    expect(a.rests).toEqual([{ ...rest, id: "rest-1", mode: "INSERTED" }]);
    expect(a).not.toHaveProperty("rest");
    expect(a).not.toHaveProperty("restMode");
    expect((await raw("b")).rests).toEqual([]);
    const after = computeProgramCalendar([{ effectiveFrom: "2030-08-01", anchorDate: "2030-08-01", setting: parseCalendarSetting(JSON.stringify(a)) }]);
    expect(after.days).toEqual(before.days);
    const snapshot = await db.getAllAsync("SELECT * FROM program_calendar_versions ORDER BY program_id");
    await db.withExclusiveTransactionAsync(async (transaction) => applyMigration063(transaction));
    expect(await db.getAllAsync("SELECT * FROM program_calendar_versions ORDER BY program_id")).toEqual(snapshot);
  });
});
