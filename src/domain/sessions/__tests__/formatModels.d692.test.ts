import { describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import {
  amrapLastRepetitionsRemovalLocked,
  appendModelToDraft,
  buildModelElements,
  initialAnswers,
  lastRepetitionsLocked,
  type ModelMovement,
  type MovementValues,
} from "@/domain/sessions/formatModels";
import { modelStateOfCircuit } from "@/domain/sessions/formatReedit";
import { createEmptyDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { structureCircuits } from "@/domain/sessions/structure";

/** D-692 (Hermann, 14/12/2026) : « Il manque le mode distance pour le format AMRAP, qui suit les mêmes règles que répétition ». */

const base = (id: string): SessionDraftExercise => ({
  id,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  name: `Mouvement ${id}`,
  executionParameters: repetitionParameters(10, 1, 0),
  postActivityRecoverySeconds: 0,
  instruction: null,
  bodyZoneIds: [],
  sideMode: "UNILATERAL",
  sourceMovementId: `mv-${id}`,
});

let next = 0;
const newId = () => `n${++next}`;
const movement = (id: string, values: MovementValues): ModelMovement => ({ exercise: base(id), values });
const distance: MovementValues = { mode: "DISTANCE", repetitions: 400_000_000, increment: null, max: false, loadKg: null, distance: { unit: "m", measurement: "GPS" } };
const duration: MovementValues = { mode: "DURATION", repetitions: 30, increment: null, max: false, loadKg: null };

describe("D-692 — AMRAP en Distance, mêmes règles que les Répétitions", () => {
  it("un mouvement en Distance compte comme membre fixe : la Durée lui est refusée s'il est le dernier, il ne se retire pas", () => {
    const loop = [movement("a", distance), movement("b", duration)];
    expect(lastRepetitionsLocked("AMRAP", loop, 0)).toBe(true);
    expect(amrapLastRepetitionsRemovalLocked("AMRAP", loop, 0)).toBe(true);
  });

  it("mouvement seul en Distance : produit en Distance avec sa prescription, relu en Distance", () => {
    const [built] = buildModelElements("AMRAP", initialAnswers("AMRAP"), [movement("a", distance)], newId);
    const parameters = built?.kind === "EXERCISE" ? built.exercise.executionParameters : null;
    expect(parameters?.mode).toBe("DISTANCE");
    expect(parameters?.distance).toEqual({ unit: "m", measurement: "GPS" });
  });

  it("boucle de deux mouvements : Distance produite et relue avec son unité", () => {
    const draft = appendModelToDraft(
      { ...createEmptyDraft(), name: "Séance" },
      buildModelElements("AMRAP", initialAnswers("AMRAP"), [movement("a", { ...distance, distance: { unit: "km", measurement: "GPS" } }), movement("b", { ...duration, mode: "REPETITIONS", repetitions: 10 })], newId),
      newId,
    );
    const [circuit] = structureCircuits(draft.structure!);
    const exercises = circuit!.exercises.map((id) => draft.exercises.find((exercise) => exercise.id === id)!);
    expect(exercises.map((exercise) => exercise.executionParameters.mode)).toEqual(["DISTANCE", "REPETITIONS"]);
    expect(exercises[1]!.executionParameters.distance).toBeUndefined();
    const state = modelStateOfCircuit("AMRAP", { ...circuit!, exercises });
    expect(state.movements[0]!.values).toMatchObject({ mode: "DISTANCE", distance: { unit: "km", measurement: "GPS" } });
  });
});
