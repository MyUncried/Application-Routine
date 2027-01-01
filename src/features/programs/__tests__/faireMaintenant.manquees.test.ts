import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import type { OccurrenceExecution } from "@/domain/planning/occurrenceExecutions";
import { routineOccurrences } from "@/domain/planning/occurrences";
import { DEFAULT_PHASE_THEME } from "@/domain/programs/phaseThemes";
import { periodItemsOf, PlanningService } from "@/features/planning/PlanningService";
import { createRoutineBeforeStart } from "@/features/planning/testing/createRoutineBeforeStart";
import { ProgramService } from "@/features/programs/ProgramService";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * « Faire maintenant » sur une séance manquée — demande de Hermann du 01/01/2027 (DSF § 5) : « « Faire maintenant » lance la séance. Elle
 * est enregistrée comme séance replanifiée aujourd'hui, liée au créneau (replacesSlot) ; une fois réalisée, elle compte à la place du
 * créneau manqué. » Base SQLite réelle. Une suite verte ne remplace pas la recette sur iPhone.
 */

const at = (day: number, hours: number, minutes = 0) => new Date(2030, 7, day, hours, minutes);

describe("ProgramService.replanMissedNow (Hermann, 01/01/2027)", () => {
  let database: NodeSqliteDatabase;
  let planning: PlanningService;
  let programs: ProgramService;
  let linked: OccurrenceExecution[];
  let ids: number;
  let now: Date;

  beforeEach(async () => {
    database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database);
    const stamp = "2030-07-01T00:00:00.000Z";
    await new SqliteProgramRepository(database).save({
      id: "p1",
      name: "Genou",
      objective: null,
      startDate: "2030-08-05",
      endDate: "2030-08-25",
      endFixed: false,
      painTracking: false,
      phaseTheme: DEFAULT_PHASE_THEME,
      durationUnit: null,
      format: "FREE",
      terminatedAt: null,
      createdAt: stamp,
      updatedAt: stamp,
    });
    linked = [];
    ids = 0;
    now = at(4, 12);
    planning = new PlanningService({ repository: new SqliteRoutineRepository(database), newId: () => `r${++ids}`, now: () => now, occurrenceExecutions: () => Promise.resolve(linked) });
    programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, newId: () => `e${++ids}`, now: () => now });
  });

  afterEach(() => database.close());

  const origin = async () => {
    const draft: RoutineDraft = {
      name: "Genou",
      startDate: "2030-08-05",
      time: "08:00",
      repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: "2030-08-20" } },
      entries: [{ id: "e-a", sessionId: "s-a", frequency: EVERY_TIME }],
      programId: "p1",
    };
    const created = await createRoutineBeforeStart(planning, draft);
    if (created.status !== "SAVED") throw new Error(created.status);
    return created.routine.id;
  };

  it("crée une séance ponctuelle aujourd'hui, à la minute en cours, liée au créneau ; réalisée, elle compte à la place du créneau manqué", async () => {
    const originId = await origin();
    now = at(14, 17, 42);
    const slot = { routineId: originId, occurrenceKey: "2030-08-06T08:00", sessionId: "s-a" };
    const launched = await programs.replanMissedNow({ slot, programId: "p1", name: "Mobilité genou", replacementRoutineId: null });
    expect(launched).toMatchObject({ occurrenceKey: "2030-08-14T17:42", date: "2030-08-14" });
    const routine = await planning.getRoutine(launched!.routineId);
    expect(routine).toMatchObject({ startDate: "2030-08-14", time: "17:42", repetition: null, programId: "p1", replacesSlot: slot });
    expect(routine!.entries.map((entry) => entry.sessionId)).toEqual(["s-a"]);
    expect(routineOccurrences(routine!).map((occurrence) => occurrence.key)).toEqual(["2030-08-14T17:42"]);

    // Réalisée : le créneau manqué du 6 compte comme réalisé ; N inchangé.
    linked = [{ executionId: "x", routineId: routine!.id, occurrenceKey: "2030-08-14T17:42", rank: 1, sessionId: "s-a", startedAt: at(14, 17, 43).toISOString(), businessStatus: "COMPLETED" }];
    const routines = await planning.listRoutines();
    const { items } = periodItemsOf(routines, "2030-08-05", "2030-08-25", () => false, linked);
    expect(items).toHaveLength(16);
    expect(items.find((item) => item.occurrenceKey === "2030-08-06T08:00")?.execution?.executionId).toBe("x");
  });

  it("séance replanifiée à son tour manquée : cette même séance est déplacée à maintenant, aucune autre n'est créée", async () => {
    const originId = await origin();
    const slot = { routineId: originId, occurrenceKey: "2030-08-06T08:00", sessionId: "s-a" };
    now = at(7, 12);
    const first = await planning.createRoutine({ name: "Genou", startDate: "2030-08-08", time: "09:00", repetition: null, entries: [{ id: "e-r", sessionId: "s-a", frequency: EVERY_TIME }], programId: "p1", replacesSlot: slot });
    if (first.status !== "SAVED") throw new Error(first.status);
    const before = (await planning.listRoutines()).length;
    now = at(14, 8, 5);
    const launched = await programs.replanMissedNow({ slot, programId: "p1", name: "Genou", replacementRoutineId: first.routine.id });
    expect(launched).toEqual({ routineId: first.routine.id, occurrenceKey: "2030-08-14T08:05", date: "2030-08-14" });
    expect(await planning.getRoutine(first.routine.id)).toMatchObject({ startDate: "2030-08-14", time: "08:05", replacesSlot: slot });
    expect((await planning.listRoutines()).length).toBe(before);
  });
});
