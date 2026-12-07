import { describe, expect, it } from "@jest/globals";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { buildModelElements, initialAnswers, initialMovementValues, type FormatModelKey } from "@/domain/sessions/formatModels";
import { modelStateOfCircuit } from "@/domain/sessions/formatReedit";
import { createExerciseDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { StructureCircuit } from "@/domain/sessions/structure";

/**
 * Décision de Hermann du 07/12/2026 (« tabata + à la suite : c'est une récupération entre les mouvements, pas une récupération après
 * le bloc tabata ») : « Récupération entre les mouvements » dans tout format « À la suite » à plusieurs mouvements — posée sur chaque
 * mouvement sauf le dernier, relue à la réédition ; distincte de la Récupération entre les blocs.
 */
const exercise = (id: string): SessionDraftExercise => ({ ...createExerciseDraft(id, 0), name: id, executionParameters: durationParameters(30, 2) });

describe("Récupération entre les mouvements (07/12/2026)", () => {
  it.each(["TABATA", "INTERVALS_30_30", "HIIT", "STRENGTH", "PROGRESSION", "UNTIL_FAILURE"] as FormatModelKey[])("%s à la suite", (key) => {
    const answers = { ...initialAnswers(key), execution: "SEQUENCE" as const, recoveryBetweenSeconds: 45, blockRecoverySeconds: 90 };
    const movements = ["a", "b", "c"].map((id) => {
      const base = exercise(id);
      return { exercise: base, values: initialMovementValues(key, answers, base) };
    });
    const [element] = buildModelElements(key, answers, movements, () => "c1");
    expect(element?.kind).toBe("CIRCUIT");
    const circuit = (element as { circuit: StructureCircuit<SessionDraftExercise> }).circuit;
    expect(circuit.exercises.map((item) => item.postActivityRecoverySeconds)).toEqual([45, 45, 0]);
    expect(circuit.blockRecoverySeconds).toBe(90);
    const reread = modelStateOfCircuit(key, circuit).answers;
    expect(reread.recoveryBetweenSeconds).toBe(45);
    expect(reread.blockRecoverySeconds).toBe(90);
  });
});
