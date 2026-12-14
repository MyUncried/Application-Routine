import { describe, expect, it } from "@jest/globals";

import { createFreeExerciseParameters } from "@/domain/activities/ExecutionParameters";
import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import {
  initialAnswers,
  initialMovementValues,
  withUnitToChoose,
  type FormatModelKey,
  type ModelMovement,
} from "@/domain/sessions/formatModels";
import type { SessionDraftExercise } from "@/domain/sessions/SessionDraft";

/**
 * D-689 (Hermann, 14/12/2026) : « aucun mode ne doit être sélectionné par défaut à la création d'un exercice. […] Ce n'est pas valable
 * pour Tabata, 30/30, et HIIT dont le mode est prédéfini par le format. »
 */

const base = (id: string): SessionDraftExercise => ({
  id,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  name: `Mouvement ${id}`,
  executionParameters: repetitionParameters(10, 3, 45),
  postActivityRecoverySeconds: 90,
  instruction: null,
  bodyZoneIds: [],
  sideMode: "UNILATERAL",
  sourceMovementId: `mv-${id}`,
});

const added = (model: FormatModelKey, id: string): ModelMovement => {
  const answers = initialAnswers(model);
  return { exercise: base(id), values: withUnitToChoose(model, initialMovementValues(model, answers, base(id))) };
};

describe("D-689 — aucun Mode par défaut à la création", () => {
  it("exercice libre : Mode non renseigné", () => {
    expect(createFreeExerciseParameters({ countdownSeconds: 10, endSeconds: 5 }).mode).toBeNull();
  });

  it.each(["EMOM", "AMRAP", "DEATH_BY", "STRENGTH", "SUPERSET", "PROGRESSION", "UNTIL_FAILURE"] as const)(
    "%s : mouvement ajouté sans Mode",
    (model) => {
      expect(added(model, "a").values.mode).toBeUndefined();
    },
  );

  it.each(["TABATA", "INTERVALS_30_30", "HIIT"] as const)("%s : Mode prédéfini par le format, inchangé", (model) => {
    const values = added(model, "a").values;
    expect(withUnitToChoose(model, values)).toBe(values);
  });

});
