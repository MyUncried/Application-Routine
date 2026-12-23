import { randomUUID } from "node:crypto";

import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import type { ExecutionParameters } from "@/domain/activities/ExecutionParameters";
import { uniformParameters, variableParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { createExerciseDraft, toSessionDraft, toStructuredSessionInput, type SessionDraft } from "@/domain/sessions/SessionDraft";
import { structureExercises, type SessionStructure, type StructureStopPointLocation } from "@/domain/sessions/structure";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteSessionRepository, satisfiesActivityCheck } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Recette du 08/12/2026 (Hermann : « Séance un exercice en distance, 3 séries de 400m. Je ne peux pas enregistrer la séance ») :
 * le contrôle avant écriture (`satisfiesActivityCheck`, miroir du CHECK composite) ignorait la branche `DISTANCE` de la
 * migration 049. Aller-retour SQLite réel par le chemin d'enregistrement de l'application.
 */
describe("r0812 — Séance en Distance : enregistrement et relecture", () => {
  let database: NodeSqliteDatabase;

  beforeEach(async () => {
    database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database);
  });
  afterEach(() => database.close());

  const METRES_400 = 400_000_000; // micromètres
  const distance = { distance: { unit: "m" as const, measurement: "MANUAL" as const } };

  const draftOf = (parameters: ExecutionParameters): SessionDraft => {
    const structure: SessionStructure<string, StructureStopPointLocation> = { elements: [{ kind: "EXERCISE", exercise: "a" }], stopPoints: [] };
    const exercise = {
      ...createExerciseDraft("a", 0),
      name: "Course",
      structuralPosition: "BEFORE_TOUR" as const,
      executionParameters: parameters,
      postActivityRecoverySeconds: null,
    };
    return withLocalMovements({ name: "Séance distance", labelId: null, initialCountdownSeconds: 10, finalPhaseSeconds: 5, exercises: [exercise], structure });
  };

  it.each([
    ["séries identiques", { ...uniformParameters({ mode: "DISTANCE", count: 3, target: METRES_400, pauseSeconds: 60 }), ...distance }],
    [
      "séries variables",
      {
        ...variableParameters({ mode: "DISTANCE", rows: [[METRES_400, 60], [METRES_400, 60], [METRES_400, 0]] }),
        ...distance,
      },
    ],
  ])("3 × 400 m (%s) : la Séance est enregistrée puis relue", async (_label, parameters) => {
    const repository = new SqliteSessionRepository(database, randomUUID);
    const input = toStructuredSessionInput(draftOf(parameters as ExecutionParameters), randomUUID);
    expect(input.ok ? [] : input.violations).toEqual([]);
    if (!input.ok) return;
    const created = await repository.createStructured(input.value);
    expect(await database.getFirstAsync("SELECT execution_mode, duration_seconds, repetition_count, series_count FROM activities")).toEqual({
      execution_mode: "DISTANCE",
      duration_seconds: null,
      repetition_count: null,
      series_count: 3,
    });
    const reread = toSessionDraft((await repository.findStructuredById(created.id))!);
    const [exercise] = structureExercises(reread.structure!);
    const saved = reread.exercises.find((candidate) => candidate.id === exercise)!.executionParameters as ExecutionParameters;
    expect(saved.mode).toBe("DISTANCE");
    expect(saved.distance?.unit).toBe("m");
  });

  it("unité propre à une série (1 km après 400 m) : conservée à l'enregistrement et à la relecture", async () => {
    const base = variableParameters({ mode: "DISTANCE", rows: [[METRES_400, 60], [1_000_000_000, 0]] });
    if (base.series.kind !== "VARIABLE") throw new Error("variable attendu");
    const parameters: ExecutionParameters = {
      ...base,
      ...distance,
      series: { ...base.series, rows: base.series.rows.map((row, index) => (index === 1 ? { ...row, distanceUnit: "km" as const } : row)) },
    };
    const repository = new SqliteSessionRepository(database, randomUUID);
    const input = toStructuredSessionInput(draftOf(parameters), randomUUID);
    expect(input.ok ? [] : input.violations).toEqual([]);
    if (!input.ok) return;
    const created = await repository.createStructured(input.value);
    const reread = toSessionDraft((await repository.findStructuredById(created.id))!);
    const saved = reread.exercises[0]!.executionParameters as ExecutionParameters;
    if (saved.series.kind !== "VARIABLE") throw new Error("variable attendu");
    expect(saved.series.rows.map((row) => row.distanceUnit)).toEqual([undefined, "km"]);
  });

  it("miroir du CHECK : Distance sans cible scalaire admise ; avec une durée ou des répétitions, refusée", () => {
    const row = { activity_type: "EXERCISE", execution_mode: "DISTANCE", series_count: 3, pause_seconds: 60, post_activity_recovery_seconds: 0 } as const;
    expect(satisfiesActivityCheck({ ...row, duration_seconds: null, repetition_count: null })).toBe(true);
    expect(satisfiesActivityCheck({ ...row, duration_seconds: 30, repetition_count: null })).toBe(false);
    expect(satisfiesActivityCheck({ ...row, duration_seconds: null, repetition_count: 5 })).toBe(false);
  });
});
