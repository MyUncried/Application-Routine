import { describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { buildModelElements, initialAnswers, initialMovementValues, type ModelAnswers, type ModelMovement, type MovementValues } from "@/domain/sessions/formatModels";
import { modelStateOfCircuit } from "@/domain/sessions/formatReedit";
import type { SessionDraftExercise } from "@/domain/sessions/SessionDraft";

/**
 * Hermann, 24/12/2026 : « La récupération entre les mouvements doit continuer d'exister, ce qui n'existe pas c'est la récupération après
 * l'exercice » (For time, Figma `15533:28309`). « À la suite » : récupération après chaque mouvement de la boucle sauf le dernier ;
 * aucune récupération après l'exercice sinon (En alternance, Buy-in, Buy-out, dernier mouvement).
 */

const base = (id: string): SessionDraftExercise => ({
  id,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  name: `Mouvement ${id}`,
  executionParameters: repetitionParameters(10, 3, 0),
  postActivityRecoverySeconds: 90,
  instruction: null,
  bodyZoneIds: [],
  sideMode: "UNILATERAL",
  sourceMovementId: `mv-${id}`,
});

const row = (answers: ModelAnswers, id: string, values: MovementValues = {}, extra: Partial<ModelMovement> = {}): ModelMovement => {
  const exercise = base(id);
  return { exercise, values: { ...initialMovementValues("FOR_TIME", answers, exercise), ...values }, ...extra };
};

let next = 0;
const newId = () => `r${++next}`;

const circuitOf = (answers: ModelAnswers, movements: readonly ModelMovement[]) => {
  const [element] = buildModelElements("FOR_TIME", answers, movements, newId);
  if (element?.kind !== "CIRCUIT") throw new Error("circuit attendu");
  return element.circuit;
};

describe("For time — récupération entre les mouvements (Hermann, 24/12/2026)", () => {
  const answers: ModelAnswers = { ...initialAnswers("FOR_TIME"), buyIn: true, buyOut: true, execution: "SEQUENCE", recoveryBetweenSeconds: 30 };
  const movements = [row(answers, "in", { volumes: [10] }, { buyIn: true }), row(answers, "a"), row(answers, "b"), row(answers, "c"), row(answers, "out", { volumes: [10] }, { buyOut: true })];

  it("À la suite : après chaque mouvement de la boucle sauf le dernier ; ni Buy-in, ni Buy-out, ni dernier", () => {
    const circuit = circuitOf(answers, movements);
    expect(circuit.exercises.map((exercise) => [exercise.id, exercise.postActivityRecoverySeconds])).toEqual([
      ["in", 0],
      ["a", 30],
      ["b", 30],
      ["c", 0],
      ["out", 0],
    ]);
  });

  it("En alternance : aucune récupération après l'exercice", () => {
    const circuit = circuitOf({ ...answers, execution: "ALTERNATED" }, movements);
    expect(circuit.exercises.every((exercise) => exercise.postActivityRecoverySeconds === 0)).toBe(true);
  });

  it("À la suite sans valeur : 0 ; relue à la réouverture", () => {
    const { recoveryBetweenSeconds: _none, ...without } = answers;
    expect(circuitOf(without, movements).exercises.every((exercise) => exercise.postActivityRecoverySeconds === 0)).toBe(true);
    expect(modelStateOfCircuit("FOR_TIME", circuitOf(answers, movements)).answers.recoveryBetweenSeconds).toBe(30);
  });
});
