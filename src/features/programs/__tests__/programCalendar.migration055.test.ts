import { describe, expect, it } from "@jest/globals";

import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { parseCalendarSetting } from "@/domain/programs/ProgramStructure";
import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { applyMigration055 } from "@/infrastructure/database/migrations/migration055";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Migration 055 (RP-7, 12/12/2026) : « Les programmes existants et les réglages déjà saisis avec une date passent en Personnalisé. »
 * M-1 / T4 : depuis 54 seulement.
 */
/** Repos unique de l'ancienne forme, lu dans la liste (D-702, migration 063 : le repos actuel devient le premier de la liste). */
const legacyRest = (value: { rests: readonly object[] }) => {
  const first = value.rests[0] as (Record<string, unknown> & { id?: string; mode?: string }) | undefined;
  if (first === undefined) return null;
  const { id: _id, mode: _mode, ...rest } = first;
  return rest;
};

describe("migration 055 — rythme des repos", () => {
  it("depuis 54 : repos existants → personnalisé, N = 1, jours inchangés ; sans repos et déjà pourvus : intacts ; idempotente", async () => {
    const db = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(db, undefined, 54);
    const owner = (await db.getFirstAsync<{ id: string }>("SELECT id FROM users"))!.id;
    for (const id of ["a", "b", "c"])
      await db.runAsync(
        "INSERT INTO programs (id, owner_id, name, objective, start_date, end_date, pain_tracking, terminated_at, created_at, updated_at) VALUES (?, ?, 'P', NULL, '2030-08-01', '2030-09-30', 0, NULL, 'c', 'u')",
        [id, owner],
      );
    const base = { periodMode: "ROLLING", periodDays: 7, prescribedDays: 61, restMode: "INTEGRATED", phases: [{ id: "phase-1", periods: 8, adjustDays: 0 }] };
    const insert = (id: string, setting: object) =>
      db.runAsync("INSERT INTO program_calendar_versions (program_id, effective_from, anchor_date, setting_json, created_at) VALUES (?, '2030-08-01', '2030-08-01', ?, 'c')", [id, JSON.stringify(setting)]);
    const legacy = { durationDays: 2, cadenceDays: 10, firstDate: "2030-08-05", lastDate: "2030-09-10" };
    await insert("a", { ...base, rest: legacy });
    await insert("b", { ...base, rest: null });
    const periodic = { durationDays: 2, cadenceDays: 10, rhythm: "PERIOD_END", everyPeriods: 2 };
    await insert("c", { ...base, rest: periodic });
    await migrateDatabase(db);
    expect(DATABASE_VERSION).toBe(75);
    expect(await db.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 75 });
    const read = async (id: string) =>
      parseCalendarSetting((await db.getFirstAsync<{ setting_json: string }>("SELECT setting_json FROM program_calendar_versions WHERE program_id = ?", [id]))!.setting_json);
    const a = await read("a");
    expect(legacyRest(a)).toEqual({ ...legacy, rhythm: "CUSTOM", everyPeriods: 1 });
    const days = (rest: object) => computeProgramCalendar([{ effectiveFrom: "2030-08-01", anchorDate: "2030-08-01", setting: { ...a, rests: [{ ...a.rests[0]!, ...(rest as object), id: "rest-1", mode: "INTEGRATED" }] } }]).days.map((day) => day.rest);
    expect(days(legacyRest(a)!)).toEqual(days(legacy));
    expect(legacyRest(await read("b"))).toBeNull();
    expect(legacyRest(await read("c"))).toEqual(periodic);
    const snapshot = await db.getAllAsync("SELECT * FROM program_calendar_versions ORDER BY program_id");
    await db.withExclusiveTransactionAsync(async (transaction) => applyMigration055(transaction));
    expect(await db.getAllAsync("SELECT * FROM program_calendar_versions ORDER BY program_id")).toEqual(snapshot);
  });
});
