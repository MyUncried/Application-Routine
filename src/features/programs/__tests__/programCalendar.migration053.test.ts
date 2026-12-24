import { describe, expect, it } from "@jest/globals";

import { parseCalendarSetting } from "@/domain/programs/ProgramStructure";
import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { applyMigration053 } from "@/infrastructure/database/migrations/migration053";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Migration 053 (D-690, 12/12/2026) : « Les programmes existants reçoivent F = valeur par défaut et aucun dernier repos. »
 * M-1 / T4 : appliquée depuis 52 seulement.
 */
/** Repos unique de l'ancienne forme, lu dans la liste (D-702, migration 063 : le repos actuel devient le premier de la liste). */
const legacyRest = (value: { rests: readonly object[] }) => {
  const first = value.rests[0] as (Record<string, unknown> & { id?: string; mode?: string }) | undefined;
  if (first === undefined) return null;
  const { id: _id, mode: _mode, ...rest } = first;
  return rest;
};

describe("migration 053 — date du premier repos F", () => {
  it("depuis 52 : repos sans F → F = ancrage + c − r ; sans repos et déjà pourvue : intactes ; idempotente", async () => {
    const db = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(db, undefined, 52);
    const owner = (await db.getFirstAsync<{ id: string }>("SELECT id FROM users"))!.id;
    for (const id of ["a", "b", "c"])
      await db.runAsync(
        "INSERT INTO programs (id, owner_id, name, objective, start_date, end_date, pain_tracking, terminated_at, created_at, updated_at) VALUES (?, ?, 'P', NULL, '2030-08-01', '2030-09-30', 0, NULL, 'c', 'u')",
        [id, owner],
      );
    const base = { periodMode: "ROLLING", periodDays: 7, prescribedDays: 61, restMode: "INTEGRATED", phases: [] };
    await db.runAsync("INSERT INTO program_calendar_versions (program_id, effective_from, anchor_date, setting_json, created_at) VALUES ('a', '2030-08-01', '2030-08-01', ?, 'c')", [JSON.stringify({ ...base, rest: { durationDays: 2, cadenceDays: 10, lastDate: "2030-09-01" } })]);
    await db.runAsync("INSERT INTO program_calendar_versions (program_id, effective_from, anchor_date, setting_json, created_at) VALUES ('b', '2030-08-01', '2030-08-01', ?, 'c')", [JSON.stringify({ ...base, rest: null })]);
    await db.runAsync("INSERT INTO program_calendar_versions (program_id, effective_from, anchor_date, setting_json, created_at) VALUES ('c', '2030-08-01', '2030-08-01', ?, 'c')", [JSON.stringify({ ...base, rest: { durationDays: 1, cadenceDays: 7, firstDate: "2030-08-03" } })]);
    // Version ultérieure (nouvel ancrage) : F depuis son propre ancrage.
    await db.runAsync("INSERT INTO program_calendar_versions (program_id, effective_from, anchor_date, setting_json, created_at) VALUES ('a', '2030-08-20', '2030-08-05', ?, 'c')", [
      JSON.stringify({ ...base, rest: { durationDays: 3, cadenceDays: 14 } }),
    ]);
    await migrateDatabase(db);
    expect(DATABASE_VERSION).toBe(76);
    expect(await db.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 76 });
    const read = async (id: string, from = "2030-08-01") =>
      parseCalendarSetting((await db.getFirstAsync<{ setting_json: string }>("SELECT setting_json FROM program_calendar_versions WHERE program_id = ? AND effective_from = ?", [id, from]))!.setting_json);
    expect(legacyRest(await read("a"))).toEqual({ durationDays: 2, cadenceDays: 10, firstDate: "2030-08-09", rhythm: "CUSTOM", everyPeriods: 1 }); // puis 055 (personnalisé)
    expect(legacyRest(await read("a", "2030-08-20"))).toEqual({ durationDays: 3, cadenceDays: 14, firstDate: "2030-08-16", rhythm: "CUSTOM", everyPeriods: 1 });
    expect(legacyRest(await read("b"))).toBeNull();
    expect(legacyRest(await read("c"))).toEqual({ durationDays: 1, cadenceDays: 7, firstDate: "2030-08-03", rhythm: "CUSTOM", everyPeriods: 1 });
    const snapshot = await db.getAllAsync("SELECT * FROM program_calendar_versions ORDER BY program_id, effective_from");
    await db.withExclusiveTransactionAsync(async (transaction) => applyMigration053(transaction));
    expect(await db.getAllAsync("SELECT * FROM program_calendar_versions ORDER BY program_id, effective_from")).toEqual(snapshot);
  });
});
