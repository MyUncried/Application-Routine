import { describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { initialAnswers, type ModelMovement } from "@/domain/sessions/formatModels";
import { modelTimeline } from "@/domain/sessions/formatTimeline";
import type { SessionDraftExercise } from "@/domain/sessions/SessionDraft";

/**
 * Recette iPhone du 01/12/2026 (constat i, Hermann : « Déroulé, le cadre des exercices en buy in et buy out sont plus larges que les
 * cadres des exercices en tour : il faut que leurs largeurs soient identiques »). [For time : buy-in et buy-out de 2,5 cases — remplacé.]
 */
const exercise = (id: string): SessionDraftExercise => ({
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

describe("Déroulé du For time — largeur des cadres buy-in / buy-out (recette du 01/12/2026, constat i)", () => {
  it("buy-in, exercices des tours et buy-out ont la même largeur", () => {
    const movements: ModelMovement[] = [
      { exercise: exercise("in"), values: { mode: "REPETITIONS", volumes: [50, 30] }, buyIn: true },
      { exercise: exercise("a"), values: { mode: "REPETITIONS", volumes: [21, 15, 9] } },
      { exercise: exercise("b"), values: { mode: "REPETITIONS", volumes: [21, 15, 9] } },
      { exercise: exercise("out"), values: { mode: "REPETITIONS", volumes: [20] }, buyOut: true },
    ];
    const { blocks } = modelTimeline("FOR_TIME", { ...initialAnswers("FOR_TIME"), roundCount: 3 }, movements);
    const work = blocks.flatMap((block) => (block.kind === "WORK" ? [block] : []));
    expect(work.filter((block) => block.buyIn === true).map((block) => block.movement)).toEqual([0, 0, 3]);
    expect(work.filter((block) => block.buyIn !== true)).toHaveLength(6);
    expect(new Set(work.map((block) => block.weight))).toEqual(new Set([1]));
  });
});
