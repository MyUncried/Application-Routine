import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import type { RoutineLevel } from "@/domain/planning/routineLevels";
import type { TrackedParameter } from "@/domain/planning/RoutineLevelRepository";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteRoutineLevelRepository } from "@/infrastructure/database/repositories/SqliteRoutineLevelRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Hermann, 21/12/2026 (recette, point 4), en base réelle : paramètres de Planification suivis enregistrés avec les paramètres suivis,
 * jamais rendus parmi ceux des éléments ; une matrice qui ne les donne pas les laisse inchangés.
 */
const ROUTINE = "r-1";
let database: NodeSqliteDatabase;

beforeEach(async () => {
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  // Dépôt seul : la routine n'est pas créée (clés étrangères désactivées pour ce test).
  await database.execAsync("PRAGMA foreign_keys = OFF");
});
afterEach(() => database.close());

const level: RoutineLevel = { id: "L1", routineId: ROUTINE, position: 1, name: null, passValue: 0, passUnit: null };
const parameter: TrackedParameter = { id: "p1", routineId: ROUTINE, sessionId: "s-1", elementId: "squat", parameterKey: "LOAD", addedOn: "2030-08-01", lastReference: 10, position: 1 };

describe("paramètres de Planification suivis — persistance", () => {
  it("enregistrés puis relus ; absents des paramètres des éléments ; matrice sans eux : inchangés ; décochés : retirés", async () => {
    const repository = new SqliteRoutineLevelRepository(database);
    expect((await repository.load(ROUTINE)).planningTracked).toBeUndefined();

    await repository.saveMatrix(ROUTINE, { levels: [level], parameters: [parameter], values: new Map(), planningTracked: { repetition: true, weekdays: false } }, "2030-08-10T10:00:00.000Z");
    let state = await repository.load(ROUTINE);
    expect(state.planningTracked).toEqual({ repetition: true, weekdays: false });
    expect(state.parameters.map((p) => p.id)).toEqual(["p1"]);

    await repository.saveMatrix(ROUTINE, { levels: [level], parameters: [], values: new Map() }, "2030-08-11T10:00:00.000Z");
    state = await repository.load(ROUTINE);
    expect(state.planningTracked).toEqual({ repetition: true, weekdays: false });
    expect(state.parameters).toEqual([]);

    await repository.saveMatrix(ROUTINE, { levels: [level], parameters: [], values: new Map(), planningTracked: { repetition: false, weekdays: true } }, "2030-08-12T10:00:00.000Z");
    expect((await repository.load(ROUTINE)).planningTracked).toEqual({ repetition: false, weekdays: true });

    await repository.saveMatrix(ROUTINE, { levels: [level], parameters: [], values: new Map(), planningTracked: { repetition: false, weekdays: false } }, "2030-08-13T10:00:00.000Z");
    expect((await repository.load(ROUTINE)).planningTracked).toBeUndefined();
  });
});
