import { describe, expect, it } from "@jest/globals";

import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { parseCalendarSetting, normalizeCalendarSetting } from "@/domain/programs/ProgramStructure";
import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { applyMigration054 } from "@/infrastructure/database/migrations/migration054";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Migration 054 (P-6, 12/12/2026) : « Migration : une phase sans nom par programme qui n'en a pas. » M-1 / T4 : depuis 53 seulement.
 */
/** Repos unique de l'ancienne forme, lu dans la liste (D-702, migration 063 : le repos actuel devient le premier de la liste). */
const legacyRest = (value: { rests: readonly object[] }) => {
  const first = value.rests[0] as (Record<string, unknown> & { id?: string; mode?: string }) | undefined;
  if (first === undefined) return null;
  const { id: _id, mode: _mode, ...rest } = first;
  return rest;
};

describe("migration 054 — une phase sans nom", () => {
  it("depuis 53 : versions sans phase → phase-1 sans nom, ⌊L / période⌋ ; avec phases : intactes ; calendrier inchangé ; idempotente", async () => {
    const db = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(db, undefined, 53);
    const owner = (await db.getFirstAsync<{ id: string }>("SELECT id FROM users"))!.id;
    for (const id of ["a", "b"])
      await db.runAsync(
        "INSERT INTO programs (id, owner_id, name, objective, start_date, end_date, pain_tracking, terminated_at, created_at, updated_at) VALUES (?, ?, 'P', NULL, '2030-08-01', '2030-09-30', 0, NULL, 'c', 'u')",
        [id, owner],
      );
    const rest = { durationDays: 2, cadenceDays: 10, firstDate: "2030-08-09" };
    const base = { periodMode: "ROLLING", periodDays: 7, prescribedDays: 61, rest, restMode: "INTEGRATED" };
    const insert = (id: string, from: string, setting: object) =>
      db.runAsync("INSERT INTO program_calendar_versions (program_id, effective_from, anchor_date, setting_json, created_at) VALUES (?, ?, '2030-08-01', ?, 'c')", [id, from, JSON.stringify(setting)]);
    await insert("a", "2030-08-01", { ...base, phases: [] });
    await insert("a", "2030-08-20", { ...base, prescribedDays: 3, phases: [] });
    const phased = [
      { id: "x", name: "Force", periods: 4, adjustDays: 0 },
      { id: "y", periods: 4, adjustDays: 0 },
    ];
    await insert("b", "2030-08-01", { ...base, phases: phased });
    const before = computeProgramCalendar([{ effectiveFrom: "2030-08-01", anchorDate: "2030-08-01", setting: normalizeCalendarSetting({ ...base, periodMode: "ROLLING", restMode: "INTEGRATED", phases: [] }) }]); // ancien réglage, sans phase (non lisible depuis P-1)
    await migrateDatabase(db);
    expect(DATABASE_VERSION).toBe(73);
    expect(await db.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 73 });
    const read = async (id: string, from = "2030-08-01") =>
      parseCalendarSetting((await db.getFirstAsync<{ setting_json: string }>("SELECT setting_json FROM program_calendar_versions WHERE program_id = ? AND effective_from = ?", [id, from]))!.setting_json);
    const a = await read("a");
    // Puis 064 (D-703, les phases font la durée) : la phase unique couvre les 61 jours (9 périodes, 2 jours de moins).
    expect(a.phases).toEqual([{ id: "phase-1", periods: 9, adjustDays: -2 }]);
    // 064 : phase unique sans nom → programme sans phases (masquée), qui couvre exactement les 3 jours de la version.
    expect(a.phasesHidden).toBe(true);
    expect((await read("a", "2030-08-20")).phases).toEqual([{ id: "phase-1", periods: 1, adjustDays: -4 }]);
    expect(legacyRest(a)).toEqual({ ...rest, rhythm: "CUSTOM", everyPeriods: 1 }); // puis 055 (personnalisé)
    // 064 (D-703) : la dernière phase garde les jours jusqu'à la fin (61 jours : 5 périodes, 2 jours de moins).
    expect((await read("b")).phases).toEqual([phased[0], { id: "y", periods: 5, adjustDays: -2 }]);
    const after = computeProgramCalendar([{ effectiveFrom: "2030-08-01", anchorDate: "2030-08-01", setting: a }]);
    expect(after.end).toBe(before.end);
    expect(after.days.map((day) => [day.date, day.rest])).toEqual(before.days.map((day) => [day.date, day.rest]));
    expect(after.days.every((day) => day.phaseId === "phase-1")).toBe(true);
    const snapshot = await db.getAllAsync("SELECT * FROM program_calendar_versions ORDER BY program_id, effective_from");
    await db.withExclusiveTransactionAsync(async (transaction) => applyMigration054(transaction));
    expect(await db.getAllAsync("SELECT * FROM program_calendar_versions ORDER BY program_id, effective_from")).toEqual(snapshot);
  });
});
