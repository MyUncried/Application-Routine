import { describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { appendModelToDraft, buildModelElements, initialAnswers, type FormatModelKey, type ModelMovement, type MovementValues } from "@/domain/sessions/formatModels";
import { modelStateOfCircuit } from "@/domain/sessions/formatReedit";
import { createEmptyDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { structureCircuits } from "@/domain/sessions/structure";

/** D-693 (Hermann, 15/12/2026, « À tous ») : Mode Distance dans tous les formats qui l'admettent. */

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

const km = { unit: "km", measurement: "GPS" } as const;
const distanceValues: MovementValues = {
  mode: "DISTANCE",
  distance: km,
  repetitions: 1_000_000_000,
  start: 1_000_000_000,
  startIncrement: 500_000_000,
  cells: [{ repetitions: 1_000_000_000, loadKg: null }, { repetitions: 1_000_000_000, loadKg: null }, { repetitions: 1_000_000_000, loadKg: null }],
};
const repsValues: MovementValues = { mode: "REPETITIONS", repetitions: 10, start: 5, startIncrement: 1, cells: [{ repetitions: 10, loadKg: null }, { repetitions: 10, loadKg: null }, { repetitions: 10, loadKg: null }] };

function built(key: FormatModelKey): readonly SessionDraftExercise[] {
  let n = 0;
  const newId = () => `n${++n}`;
  const movements: ModelMovement[] = [
    { exercise: base("a"), values: distanceValues },
    { exercise: base("b"), values: repsValues },
  ];
  const draft: SessionDraft = appendModelToDraft({ ...createEmptyDraft(), name: "Séance" }, buildModelElements(key, initialAnswers(key), movements, newId), newId);
  return ["a", "b"].map((id) => draft.exercises.find((exercise) => exercise.id === id)!);
}

describe("D-693 — Mode Distance dans les autres formats", () => {
  it.each<FormatModelKey>(["EMOM", "DEATH_BY", "STRENGTH", "SUPERSET", "PROGRESSION", "UNTIL_FAILURE"])("%s : mouvement en Distance produit avec sa prescription ; l'autre sans", (key) => {
    const [a, b] = built(key);
    expect(a!.executionParameters.mode).toBe("DISTANCE");
    expect(a!.executionParameters.distance).toEqual(km);
    expect(b!.executionParameters.mode).toBe("REPETITIONS");
    expect(b!.executionParameters.distance).toBeUndefined();
  });

  it("EMOM : Distance et unité relues au format rouvert", () => {
    let n = 0;
    const newId = () => `r${++n}`;
    const draft = appendModelToDraft(
      { ...createEmptyDraft(), name: "Séance" },
      buildModelElements("EMOM", { ...initialAnswers("EMOM"), seriesCount: 3 }, [{ exercise: base("a"), values: distanceValues }, { exercise: base("b"), values: repsValues }], newId),
      newId,
    );
    const [circuit] = structureCircuits(draft.structure!);
    const exercises = circuit!.exercises.map((id) => draft.exercises.find((exercise) => exercise.id === id)!);
    const state = modelStateOfCircuit("EMOM", { ...circuit!, exercises });
    expect(state.movements[0]!.values).toMatchObject({ mode: "DISTANCE", distance: km });
    expect(state.movements[1]!.values.distance).toBeUndefined();
  });

  it.each<FormatModelKey>(["TABATA", "INTERVALS_30_30", "HIIT"])("%s : inchangé (pas de Distance ajoutée)", (key) => {
    const [, b] = built(key);
    expect(b!.executionParameters.distance).toBeUndefined();
  });
});
