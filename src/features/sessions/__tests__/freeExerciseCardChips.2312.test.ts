import { describe, expect, it } from "@jest/globals";

import { createEmptyExecutionParameters, numberTarget } from "@/domain/activities/ExecutionParameters";
import { freeExerciseCardChips } from "@/features/sessions/compositionPresentation";

/**
 * Hermann, 23/12/2026 : « Mets les pastilles sous le nom de l'exercice, il y a l'illustration dans Figma et c'est spécifié » (Figma
 * `15249:27521` : « 3 séries », « 40″ », « 18 kg »). Jest ne prouve pas le rendu sur iPhone.
 */
const base = createEmptyExecutionParameters({ countdownSeconds: 0, endSeconds: 0 });
const uniform = (mode: "REPETITIONS" | "DURATION", count: number, value: number, loadKg: number) => ({
  ...base,
  mode,
  series: { kind: "UNIFORM" as const, count, target: numberTarget(value), pauseSeconds: 45, loadKg, workPhases: base.series.workPhases },
});

describe("Carte d'exercice libre — pastilles sous le nom", () => {
  it("séries, objectif, charge (Figma)", () => {
    expect(freeExerciseCardChips({ executionParameters: uniform("DURATION", 3, 40, 18) })).toEqual(["3 séries", "40″", "18 kg"]);
  });
  it("sans charge : pas de pastille de charge ; une série au singulier", () => {
    expect(freeExerciseCardChips({ executionParameters: uniform("REPETITIONS", 1, 12, 0) })).toEqual(["1 série", "12 rép."]);
  });
  it("à compléter : texte conservé (null)", () => {
    expect(freeExerciseCardChips({ executionParameters: base })).toBeNull();
  });
});
