import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { EVERY_TIME, type RoutineDraft, type RoutineEntry } from "@/domain/planning/Routine";
import type { OccurrenceExecution } from "@/domain/planning/occurrenceExecutions";
import { routineOccurrences } from "@/domain/planning/occurrences";
import { PlanningService } from "@/features/planning/PlanningService";
import { createRoutineBeforeStart } from "@/features/planning/testing/createRoutineBeforeStart";
import { DEFAULT_PHASE_THEME } from "@/domain/programs/phaseThemes";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * D-721, demande de Hermann du 01/01/2027 (« Séances manquées replanifiées ») : séances replanifiées non réalisées d'une routine d'origine
 * (cadre « Séances replanifiées » de sa fenêtre Planifier) ; date et heure changées, liaison `replacesSlot` gardée ; réalisée : plus
 * listée ; à son tour manquée : signalée ; supprimée : le créneau redevient manqué. Une suite verte ne remplace pas la recette sur iPhone.
 */

const entry = (sessionId: string, id = `e-${sessionId}`): RoutineEntry => ({ id, sessionId, frequency: EVERY_TIME });
const at = (day: number, hours: number, minutes = 0) => new Date(2030, 7, day, hours, minutes);

describe("PlanningService — séances replanifiées (D-721, 01/01/2027)", () => {
  let database: NodeSqliteDatabase;
  let planning: PlanningService;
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
    now = at(10, 12);
    planning = new PlanningService({
      repository: new SqliteRoutineRepository(database),
      newId: () => `r${++ids}`,
      now: () => now,
      occurrenceExecutions: () => Promise.resolve(linked),
    });
  });

  afterEach(() => database.close());

  const setUp = async () => {
    const origin: RoutineDraft = {
      name: "Genou",
      startDate: "2030-08-05",
      time: "08:00",
      repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: "2030-08-20" } },
      entries: [entry("s-a")],
      programId: "p1",
    };
    const created = await createRoutineBeforeStart(planning, origin);
    if (created.status !== "SAVED") throw new Error(created.status);
    const slot = { routineId: created.routine.id, occurrenceKey: "2030-08-06T08:00", sessionId: "s-a" };
    const replaced = await planning.createRoutine({
      name: "Genou",
      startDate: "2030-08-12",
      time: "18:00",
      repetition: null,
      entries: [entry("s-a", "e-rep")],
      programId: "p1",
      replacesSlot: slot,
    });
    if (replaced.status !== "SAVED") throw new Error(replaced.status);
    return { originId: created.routine.id, replacementId: replaced.routine.id, slot };
  };

  it("séance replanifiée à venir listée pour sa routine d'origine ; date et heure changées, liaison gardée ; instant passé refusé", async () => {
    const { originId, replacementId, slot } = await setUp();
    expect(await planning.pendingReplacements(originId)).toEqual([{ routineId: replacementId, slot, date: "2030-08-12", time: "18:00", missed: false }]);
    expect(await planning.pendingReplacements("autre")).toEqual([]);

    expect(await planning.moveReplacement(replacementId, "2030-08-14", "09:30")).toBe(true);
    const moved = await planning.getRoutine(replacementId);
    expect(moved).toMatchObject({ startDate: "2030-08-14", time: "09:30", repetition: null, replacesSlot: slot, programId: "p1" });
    expect(routineOccurrences(moved!).map((occurrence) => `${occurrence.date}T${occurrence.time}`)).toEqual(["2030-08-14T09:30"]);
    expect((await planning.pendingReplacements(originId))[0]).toMatchObject({ date: "2030-08-14", time: "09:30" });

    expect(await planning.moveReplacement(replacementId, "2030-08-09", "09:30")).toBe(false);
    expect(await planning.getRoutine(replacementId)).toMatchObject({ startDate: "2030-08-14" });
  });

  it("réalisée : plus listée ; à son tour manquée : signalée « manquée » ; supprimée : plus listée", async () => {
    const { originId, replacementId } = await setUp();
    now = at(30, 12);
    expect((await planning.pendingReplacements(originId))[0]).toMatchObject({ routineId: replacementId, missed: true });

    linked = [{ executionId: "x", routineId: replacementId, occurrenceKey: "2030-08-12T18:00", rank: 1, startedAt: at(12, 18).toISOString(), businessStatus: "COMPLETED" }];
    planning = new PlanningService({ repository: new SqliteRoutineRepository(database), newId: () => `r${++ids}`, now: () => now, occurrenceExecutions: () => Promise.resolve(linked) });
    expect(await planning.pendingReplacements(originId)).toEqual([]);

    linked = [];
    planning = new PlanningService({ repository: new SqliteRoutineRepository(database), newId: () => `r${++ids}`, now: () => now, occurrenceExecutions: () => Promise.resolve(linked) });
    expect(await planning.deleteRoutine(replacementId)).toBe(true);
    expect(await planning.pendingReplacements(originId)).toEqual([]);
    expect(await planning.getRoutine(replacementId)).toBeNull();
  });
});
