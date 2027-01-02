import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import { EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import type { LevelNature } from "@/domain/planning/routineLevels";
import { PlanningService } from "@/features/planning/PlanningService";
import { RoutineLevelService, type LevelMatrixInput } from "@/features/programs/RoutineLevelService";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteRoutineLevelRepository, sqliteLevelTransaction } from "@/infrastructure/database/repositories/SqliteRoutineLevelRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Hermann, 02/01/2027 (« Aucun » dans Planifier, routine commencée — scission) : la suite hors programme reprend les paliers de la routine
 * d'origine (`copyLevels`) — même nombre de paliers, même palier actif. Base réelle.
 */

const START = "2030-08-12"; // lundi ; lundis et jeudis
const session = { ...structuredSession({ elements: [{ kind: "EXERCISE", exercise: exerciseActivity("a", repetitionParameters(10, 4, 60)) }], stopPoints: [] }, { name: "Force" }), id: "s-a" };
let ids = 0;
let database: NodeSqliteDatabase;

function build() {
  const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(database);
  const routines = new SqliteRoutineRepository(database);
  const planning = new PlanningService({
    repository: routines,
    newId: () => `id-${++ids}`,
    now: () => new Date(2030, 7, 10, 12, 0),
    occurrenceExecutions: () => occurrenceExecutions.list(),
    reminders: { refresh: async () => undefined, ensurePermission: async () => true, isPermitted: async () => true },
  });
  const levels = new RoutineLevelService({
    levels: new SqliteRoutineLevelRepository(database),
    transaction: sqliteLevelTransaction(database),
    routine: (id) => routines.get(id),
    calendarVersions: async () => [],
    occurrenceExecutions: () => occurrenceExecutions.list(),
    loadSession: async (id) => (id === "s-a" ? session : null),
  });
  return { planning, levels };
}

const draft: RoutineDraft = {
  name: "Force",
  startDate: START,
  time: "08:00",
  repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2030-11-03" } },
  entries: [{ id: "e-a", sessionId: "s-a", frequency: EVERY_TIME }],
  reminderMinutes: null,
  programId: null,
};

async function routineWithLevels(nature: LevelNature, passes: readonly [number, "SESSION" | "DAY" | "WEEK"][]) {
  const { planning, levels } = build();
  const created = await planning.createRoutine(draft);
  if (created.status !== "SAVED") throw new Error(created.status);
  const routineId = created.routine.id;
  const matrix: LevelMatrixInput = {
    levels: passes.map(([passValue, passUnit], index) => ({ id: `l${index + 1}`, routineId, position: index + 1, name: null, passValue, passUnit })),
    parameters: [],
    values: new Map(),
    nature,
  };
  await levels.saveMatrix(routineId, matrix, "2030-08-10T10:00:00.000Z");
  return { levels, routineId };
}

beforeEach(async () => {
  ids = 0;
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
});
afterEach(() => database.close());

describe("Scission « Aucun » : paliers repris par la suite hors programme", () => {
  it("paliers, nature et palier actif copiés ; l'origine garde les siens", async () => {
    const { levels, routineId } = await routineWithLevels("SESSIONS", [
      [0, "SESSION"],
      [3, "SESSION"],
    ]);
    const { planning } = build();
    const continuation = await planning.createRoutine({ ...draft, startDate: "2030-08-15", entries: [{ id: "e-b", sessionId: "s-a", frequency: EVERY_TIME }] });
    if (continuation.status !== "SAVED") throw new Error(continuation.status);
    await levels.copyLevels(routineId, continuation.routine.id, "2030-08-14T10:00:00.000Z");
    const copied = await levels.summary(continuation.routine.id, "2030-08-15");
    expect(copied).toMatchObject({ count: 2, nature: "SESSIONS" });
    expect(await levels.summary(routineId, "2030-08-15")).toMatchObject({ count: 2 });
  });
});
