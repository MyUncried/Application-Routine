import { describe, expect, it } from "@jest/globals";

import { PROGRAM_END, PROGRAM_START } from "@/domain/programs/programMilestones";
import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Migration 062 (D-698 ; Hermann, 15/12/2026) — colonnes des échéances ; routines rattachées dont le début ou la fin égale celui du
 * programme reprises en « Début du programme » / « Fin du programme » (bornes liées de D-635 remplacées) ; dates inchangées ; le reste
 * « À une date ».
 */
describe("migration 062 — échéances des routines", () => {
  it("depuis 61 : bornes égales au programme reprises en échéances ; autres routines « À une date » ; dates inchangées ; idempotente", async () => {
    const db = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(db, undefined, 61);
    await db.runAsync(
      `INSERT INTO programs (id, owner_id, name, start_date, end_date, created_at, updated_at) SELECT 'p', id, 'Genou', '2030-08-01', '2030-08-31', 't', 'u' FROM users`,
    );
    const insert = (id: string, program: string | null, start: string, unit: string | null, endKind: string | null, endDate: string | null, endCount: number | null, endCountUnit: string | null = null) =>
      db.runAsync(
        `INSERT INTO routines (id, owner_id, name, start_date, start_time, repeat_unit, repeat_every, repeat_weekdays, end_kind, end_date, end_count, end_count_unit, reminder_minutes, program_id, created_at, updated_at)
         SELECT ?, id, 'R', ?, '08:00', ?, ?, ?, ?, ?, ?, ?, NULL, ?, 't', 'u' FROM users`,
        [id, start, unit, unit === null ? null : 1, unit === "WEEK" ? "1" : unit === null ? null : "", endKind, endDate, endCount, endCountUnit, program],
      );
    await insert("both", "p", "2030-08-01", "DAY", "UNTIL", "2030-08-31", null);
    await insert("for", "p", "2030-08-05", "DAY", "FOR", null, 27, "DAY");
    await insert("own", "p", "2030-08-03", "DAY", "UNTIL", "2030-08-20", null);
    await insert("once", "p", "2030-08-01", null, null, null, null);
    await insert("free", null, "2030-08-01", "DAY", "UNTIL", "2030-08-31", null);
    await migrateDatabase(db);
    expect(DATABASE_VERSION).toBe(65);
    expect((await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version"))?.user_version).toBe(65);
    const rows = await db.getAllAsync<{ id: string; start_milestone: string | null; end_milestone: string | null; start_date: string; end_date: string | null }>(
      "SELECT id, start_milestone, end_milestone, start_date, end_date FROM routines ORDER BY id",
    );
    const byId = new Map(rows.map((row) => [row.id, row]));
    expect(byId.get("both")).toMatchObject({ start_milestone: '{"kind":"PROGRAM_START"}', end_milestone: '{"kind":"PROGRAM_END"}', start_date: "2030-08-01", end_date: "2030-08-31" });
    // « pendant 27 jours » depuis le 5 : dernier jour le 31, fin du programme.
    expect(byId.get("for")).toMatchObject({ start_milestone: null, end_milestone: '{"kind":"PROGRAM_END"}' });
    expect(byId.get("own")).toMatchObject({ start_milestone: null, end_milestone: null });
    // Sans répétition : début seulement.
    expect(byId.get("once")).toMatchObject({ start_milestone: '{"kind":"PROGRAM_START"}', end_milestone: null });
    expect(byId.get("free")).toMatchObject({ start_milestone: null, end_milestone: null });

    const repository = new SqliteRoutineRepository(db);
    const both = await repository.get("both");
    expect(both?.startMilestone).toEqual(PROGRAM_START);
    expect(both?.endMilestone).toEqual(PROGRAM_END);
    expect((await repository.get("own"))?.startMilestone).toBeUndefined();

    await migrateDatabase(db);
    expect((await db.getAllAsync("SELECT id, start_milestone, end_milestone FROM routines ORDER BY id")).length).toBe(5);
    db.close();
  });

  it("aller-retour : une échéance de phase écrite et relue ; détachée, la routine n'en garde aucune", async () => {
    const db = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(db);
    const repository = new SqliteRoutineRepository(db);
    const base = {
      id: "r",
      name: "Genou",
      startDate: "2030-08-05",
      time: "08:00",
      repetition: { unit: "DAY" as const, every: 1, weekdays: [], end: { kind: "UNTIL" as const, date: "2030-08-20" } },
      entries: [],
      exclusions: [],
      reminderMinutes: null,
      createdAt: "t",
      updatedAt: "u",
    };
    await db.runAsync(`INSERT INTO programs (id, owner_id, name, start_date, end_date, created_at, updated_at) SELECT 'p', id, 'Genou', '2030-08-01', '2030-08-31', 't', 'u' FROM users`);
    await repository.save({ ...base, programId: "p", startMilestone: { kind: "PHASE_START", phaseId: "ph-2" }, endMilestone: PROGRAM_END });
    expect(await repository.get("r")).toMatchObject({ startMilestone: { kind: "PHASE_START", phaseId: "ph-2" }, endMilestone: PROGRAM_END });
    await repository.save({ ...base, startMilestone: PROGRAM_START, endMilestone: PROGRAM_END });
    const detached = await repository.get("r");
    expect(detached?.startMilestone).toBeUndefined();
    expect(detached?.endMilestone).toBeUndefined();
    db.close();
  });
});
