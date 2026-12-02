import { describe, expect, it } from "@jest/globals";

import {
  DEFAULT_EXERCISE_MEDIA,
  emptyMediaMemory,
  exerciseMediaOf,
  isHorizontalSwipe,
  memoryForExecution,
  stepIndex,
  toggledView,
  withExerciseMedia,
} from "../executionMedia";

/** Média d'exécution — état pur (CONCEPTION-EXECUTION-MEDIA § 4, § 5 ; D-611). */
describe("état du média d'exécution", () => {
  it("vue informations par défaut, mémoire par exercice, bornée au nombre de médias", () => {
    let memory = emptyMediaMemory("exec-1");
    expect(exerciseMediaOf(memory, "ex-a", 3)).toEqual(DEFAULT_EXERCISE_MEDIA);
    memory = withExerciseMedia(memory, "ex-a", { view: "MEDIA", index: 2 });
    expect(exerciseMediaOf(memory, "ex-a", 3)).toEqual({ view: "MEDIA", index: 2 });
    expect(exerciseMediaOf(memory, "ex-b", 3)).toEqual(DEFAULT_EXERCISE_MEDIA);
    // Galerie raccourcie : index ramené dans la galerie ; sans média : vue informations.
    expect(exerciseMediaOf(memory, "ex-a", 2)).toEqual({ view: "MEDIA", index: 1 });
    expect(exerciseMediaOf(memory, "ex-a", 0)).toEqual(DEFAULT_EXERCISE_MEDIA);
  });

  it("réinitialisée entre deux séances (autre Exécution), conservée dans la même", () => {
    const memory = withExerciseMedia(emptyMediaMemory("exec-1"), "ex-a", { view: "MEDIA", index: 1 });
    expect(memoryForExecution(memory, "exec-1")).toBe(memory);
    const next = memoryForExecution(memory, "exec-2");
    expect(next.executionId).toBe("exec-2");
    expect(exerciseMediaOf(next, "ex-a", 3)).toEqual(DEFAULT_EXERCISE_MEDIA);
  });

  it("flèches : un média par appui, galerie non circulaire, borne inactive", () => {
    expect(stepIndex(0, 1, 3)).toBe(1);
    expect(stepIndex(1, -1, 3)).toBe(0);
    expect(stepIndex(0, -1, 3)).toBeNull();
    expect(stepIndex(2, 1, 3)).toBeNull();
    expect(stepIndex(0, 1, 1)).toBeNull();
  });

  it("glissé : permute la vue, seulement s'il est horizontal et assez long", () => {
    expect(toggledView("INFO")).toBe("MEDIA");
    expect(toggledView("MEDIA")).toBe("INFO");
    expect(isHorizontalSwipe(-80, 5)).toBe(true);
    expect(isHorizontalSwipe(80, 5)).toBe(true);
    expect(isHorizontalSwipe(20, 0)).toBe(false);
    expect(isHorizontalSwipe(60, 60)).toBe(false);
  });
});
