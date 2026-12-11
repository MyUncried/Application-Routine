import { describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { ElementFormat } from "@/domain/sessions/formats";
import { createEmptyDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";

import { seriesWordingOf } from "../formatSheetContext";

/**
 * Hermann, 11/12/2026 (For time) : « modifier les intitulés (nombre de séries) et les titres de colonnes : Buy In / Buy Out : un
 * mouvement : séries ; plusieurs mouvements : tour (les mouvements sont exécutés par tour et pas par serie) ; en boucle : tours ».
 */
const BUY_IN: ElementFormat = { key: "FOR_TIME", settings: { circuitRole: 1 } };
const BUY_OUT: ElementFormat = { key: "FOR_TIME", settings: { circuitRole: 2 } };
const TOUR: ElementFormat = { key: "FOR_TIME", settings: {} };

const exercise = (id: string, format: ElementFormat): SessionDraftExercise => ({
  id,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  name: `Mouvement ${id}`,
  executionParameters: repetitionParameters(10, 3, 0),
  postActivityRecoverySeconds: 0,
  instruction: null,
  bodyZoneIds: [],
  sideMode: "UNILATERAL",
  sourceMovementId: `mv-${id}`,
  format,
});

function draft(nature: "SERIES" | "TOURS"): SessionDraft {
  return {
    ...createEmptyDraft(),
    exercises: [exercise("in1", BUY_IN), exercise("in2", BUY_IN), exercise("a", TOUR), exercise("out", BUY_OUT)],
    structure: {
      elements: [{ kind: "CIRCUIT", circuit: { id: "f", nature, repeatCount: 3, format: { key: "FOR_TIME", settings: {} }, exercises: ["in1", "in2", "a", "out"], originModel: "FOR_TIME" } }],
      stopPoints: [],
    },
  };
}

describe("For time — intitulés en séries ou en tours (Hermann, 11/12/2026)", () => {
  it.each<"SERIES" | "TOURS">(["SERIES", "TOURS"])("%s : en boucle, tours ; buy-in à deux mouvements, tours ; buy-out à un mouvement, séries", (nature) => {
    const value = draft(nature);
    expect(seriesWordingOf(value, "a")).toBe("rounds");
    expect(seriesWordingOf(value, "in1")).toBe("rounds");
    expect(seriesWordingOf(value, "in2")).toBe("rounds");
    expect(seriesWordingOf(value, "out")).toBe("series");
  });
});
