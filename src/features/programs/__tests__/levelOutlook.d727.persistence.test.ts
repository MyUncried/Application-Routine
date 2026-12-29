import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import { EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import type { LevelNature } from "@/domain/planning/routineLevels";
import { PlanningService } from "@/features/planning/PlanningService";
import { RoutineLevelService, type LevelMatrixInput } from "@/features/programs/RoutineLevelService";
import { routineLevelsLine } from "@/features/programs/routineCardPresentation";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteRoutineLevelRepository, sqliteLevelTransaction } from "@/infrastructure/database/repositories/SqliteRoutineLevelRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * D-727 (Hermann, 29/12/2026) — carte de la routine sélectionnée : « avec paliers, « Palier 2 en cours » puis en gris « Palier 3 dans 4
 * séances » (ou « dans 2 semaines » ; rien après le dernier palier) ». Calcul en base réelle, mêmes règles que la frise (passage après N
 * séances : créneaux non commencés d'ici le début du palier suivant ; durée : temps jusqu'à ce début).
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

describe("D-727 — « Palier N dans … » de la carte de la routine", () => {
  it("passage après N séances : palier suivant au début montré par la frise, créneaux restants d'ici là ; rien après le dernier", async () => {
    const { levels, routineId } = await routineWithLevels("SESSIONS", [
      [0, "SESSION"],
      [3, "SESSION"],
      [2, "SESSION"],
    ]);
    // Lundi 12 : premier créneau. P1 dure 3 séances (12, 15, 19) ; P2 commence le jeudi 22, P3 deux séances plus tard (29).
    const first = await levels.levelOutlook(routineId, START, "2030-11-03");
    expect(first?.starts.map((start) => [start.rank, start.date])).toEqual([
      [1, "2030-08-12"],
      [2, "2030-08-22"],
      [3, "2030-08-29"],
    ]);
    expect(first?.next).toEqual({ rank: 2, date: "2030-08-22", sessions: 3 });
    expect(routineLevelsLine(first!, "SESSIONS", 3, START)).toMatchObject({ kind: "LEVELS", secondary: "Palier 2 dans 3 séances" });
    // Vendredi 16, séances du 12 et du 15 non faites : elles ne comptent pas (règle de la frise) — le palier 2 recule d'autant, il
    // reste 3 séances avant lui.
    const later = await levels.levelOutlook(routineId, "2030-08-16", "2030-11-03");
    expect(later?.next).toMatchObject({ rank: 2, sessions: 3 });
    expect(later!.next!.date > "2030-08-22").toBe(true);
    expect(routineLevelsLine(later!, "SESSIONS", 3, "2030-08-16")).toMatchObject({ secondary: "Palier 2 dans 3 séances" });
  });

  it("dernier palier : rien après", async () => {
    const { levels, routineId } = await routineWithLevels("SESSIONS", [[0, "SESSION"]]);
    const last = await levels.levelOutlook(routineId, START, "2030-11-03");
    expect(last?.next).toBeNull();
    expect(routineLevelsLine(last!, "SESSIONS", 1, START)).toEqual({ kind: "LEVELS", primary: expect.any(String), secondary: null });
  });

  it("passage après une durée : temps jusqu'au début du palier suivant, en semaines quand il tombe juste, en jours sinon", async () => {
    const { levels, routineId } = await routineWithLevels("DURATION", [
      [0, "WEEK"],
      [2, "WEEK"],
    ]);
    const outlook = await levels.levelOutlook(routineId, START, "2030-11-03");
    expect(outlook?.next?.rank).toBe(2);
    const start = outlook!.next!.date;
    expect(routineLevelsLine(outlook!, "DURATION", 2, START)).toMatchObject({ secondary: "Palier 2 dans 2 semaines" });
    // Trois jours plus tard : plus un nombre entier de semaines.
    const later = await levels.levelOutlook(routineId, "2030-08-15", "2030-11-03");
    expect(later?.next?.date).toBe(start);
    expect(routineLevelsLine(later!, "DURATION", 2, "2030-08-15")).toMatchObject({ secondary: "Palier 2 dans 11 jours" });
  });

  it("passage manuel : date inconnue, aucune ligne grise", async () => {
    const { levels, routineId } = await routineWithLevels("MANUAL", [
      [0, "SESSION"],
      [3, "SESSION"],
    ]);
    const outlook = await levels.levelOutlook(routineId, START, "2030-11-03");
    expect(outlook?.next).toBeNull();
    expect(routineLevelsLine(outlook!, "MANUAL", 2, START)).toMatchObject({ kind: "LEVELS", secondary: null });
  });

  it("sans palier : « Ajouter des paliers »", async () => {
    const { planning, levels } = build();
    const created = await planning.createRoutine(draft);
    if (created.status !== "SAVED") throw new Error(created.status);
    expect(await levels.levelOutlook(created.routine.id, START, "2030-11-03")).toBeNull();
    expect(routineLevelsLine(null, null, 0, START)).toEqual({ kind: "ADD" });
  });
});
