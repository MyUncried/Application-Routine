import { describe, expect, it } from "@jest/globals";

import type { ExecutionParameters } from "@/domain/activities/ExecutionParameters";
import { durationParameters, repetitionParameters, uniformParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { configurationValidity } from "@/domain/sessions/configurationValidity";
import {
  countsAsFixedLoopMember,
  distanceCompatibilityIssue,
  distanceModeAllowedIn,
  resultMeasureAllowedIn,
} from "@/domain/sessions/formatDistanceCompatibility";
import type { ElementFormat } from "@/domain/sessions/formats";
import type { FormatModelKey } from "@/domain/sessions/formatModels";
import type { SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { StructureElement } from "@/domain/sessions/structure";

/** Lot 1 Distance / GPS — compatibilité des formats (conception § 5 ; réponse 9 de Hermann : règles de base au lot 1). */

const M = 1_000_000;
const distance = (): ExecutionParameters => ({ ...uniformParameters({ mode: "DISTANCE", count: 3, target: 400 * M, pauseSeconds: 45 }), distance: { unit: "m", measurement: "GPS" } });
const timedWithDistance = (): ExecutionParameters => ({ ...durationParameters(60, 1), resultMeasure: { kind: "DISTANCE", measurement: "GPS" } });

const exercise = (id: string, parameters: ExecutionParameters, format: ElementFormat | null = null): SessionDraftExercise => ({
  id,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  name: id,
  executionParameters: parameters,
  postActivityRecoverySeconds: 0,
  instruction: null,
  bodyZoneIds: [],
  sideMode: "UNILATERAL",
  sourceMovementId: `mv-${id}`,
  ...(format !== null ? { format } : {}),
});

const of = (elements: StructureElement<SessionDraftExercise>[]) => ({ elements, stopPoints: [] });
const issuesOf = (elements: StructureElement<SessionDraftExercise>[]) => {
  const result = configurationValidity(of(elements));
  return result.status === "valid" ? [] : result.issues;
};
const modelCircuit = (originModel: FormatModelKey, exercises: SessionDraftExercise[]): StructureElement<SessionDraftExercise> => ({
  kind: "CIRCUIT",
  circuit: { id: "c", nature: "SERIES", repeatCount: 1, originModel, exercises },
});

describe("prédicats (conception § 5)", () => {
  it("mode Distance : partout sauf Tabata, 30/30 et HIIT", () => {
    expect(distanceModeAllowedIn(null)).toBe(true);
    for (const key of ["STRENGTH", "SUPERSET", "PROGRESSION", "UNTIL_FAILURE", "EMOM", "AMRAP", "FOR_TIME", "DEATH_BY"] as const) {
      expect(distanceModeAllowedIn(key)).toBe(true);
    }
    for (const key of ["TABATA", "INTERVALS_30_30", "HIIT"] as const) expect(distanceModeAllowedIn(key)).toBe(false);
  });

  it("mesure du résultat : exercice libre, Tabata, 30/30, HIIT et EMOM seulement", () => {
    for (const key of [null, "TABATA", "INTERVALS_30_30", "HIIT", "EMOM"] as const) expect(resultMeasureAllowedIn(key)).toBe(true);
    for (const key of ["STRENGTH", "SUPERSET", "PROGRESSION", "UNTIL_FAILURE", "AMRAP", "FOR_TIME", "DEATH_BY"] as const) {
      expect(resultMeasureAllowedIn(key)).toBe(false);
    }
  });

  it("membre fixe d'une boucle AMRAP / For time : Répétitions ou Distance ; une distance mesurée en résultat ne compte pas", () => {
    expect(countsAsFixedLoopMember(repetitionParameters(10))).toBe(true);
    expect(countsAsFixedLoopMember(distance())).toBe(true);
    expect(countsAsFixedLoopMember(timedWithDistance())).toBe(false);
  });

  it("écart d'un exercice", () => {
    expect(distanceCompatibilityIssue(distance(), "TABATA")).toBe("DISTANCE_MODE_REFUSED");
    expect(distanceCompatibilityIssue(timedWithDistance(), "STRENGTH")).toBe("RESULT_MEASURE_REFUSED");
    expect(distanceCompatibilityIssue(timedWithDistance(), "EMOM")).toBeNull();
    expect(distanceCompatibilityIssue(distance(), null)).toBeNull();
  });
});

describe("validation de configuration", () => {
  it("exercice libre en Distance ou en Durée avec distance parcourue : valide", () => {
    expect(issuesOf([{ kind: "EXERCISE", exercise: exercise("d", distance()) }, { kind: "EXERCISE", exercise: exercise("t", timedWithDistance()) }])).toEqual([]);
  });

  it("Tabata : un mouvement en Distance est refusé ; Renforcement : une mesure du résultat est refusée", () => {
    expect(issuesOf([modelCircuit("TABATA", [exercise("d", distance())])])).toEqual(expect.arrayContaining([{ elementId: "d", reason: "LOCKED_CONSTANT_CHANGED" }]));
    expect(issuesOf([modelCircuit("STRENGTH", [exercise("t", timedWithDistance())])])).toEqual(expect.arrayContaining([{ elementId: "t", reason: "LOCKED_CONSTANT_CHANGED" }]));
    expect(issuesOf([modelCircuit("STRENGTH", [exercise("d", distance())])]).filter((issue) => issue.elementId === "d")).toEqual([]);
  });

  it("AMRAP autonome : un exercice en Distance est un membre fixe admis ; en Durée, toujours refusé", () => {
    const amrap: ElementFormat = { key: "AMRAP", settings: { durationSeconds: 600, incrementPerRound: 0 } };
    const locked = (parameters: ExecutionParameters) =>
      issuesOf([{ kind: "EXERCISE", exercise: exercise("a", parameters, amrap) }]).filter((issue) => issue.reason === "LOCKED_CONSTANT_CHANGED");
    expect(locked(distance())).toEqual([]);
    expect(locked(durationParameters(30, 1))).toEqual([{ elementId: "a", reason: "LOCKED_CONSTANT_CHANGED" }]);
  });
});
