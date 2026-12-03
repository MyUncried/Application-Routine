import { describe, expect, it } from "@jest/globals";

import { durationParameters, repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { forTimeDurationRefused, memberRemovalBlock } from "@/domain/sessions/circuitRoles";
import { amrapLastRepetitionsRemovalLocked, type ModelMovement } from "@/domain/sessions/formatModels";
import type { ElementFormat } from "@/domain/sessions/formats";
import { moveLayoutItem, removeLayoutExercise } from "@/domain/sessions/layoutMoves";
import { createEmptyDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { StructureElement } from "@/domain/sessions/structure";

/**
 * Recette iPhone du 02/12/2026 (Hermann) : « Séance AMRAP, un exercice en répétition, un exercice en durée : Il est possible de supprimer
 * l'exercice en répétition et de ne conserver que l'exercice en durée, ce devrait être interdit. On doit avoir au minimum un exercice en
 * répétition dans la boucle. » Règle du 05/11/2026 (n-charge-colonne, registre ch07) : « Au moins un exercice de la boucle en Répétitions,
 * comme pour le For time ».
 */

const AMRAP = (settings: Record<string, number> = {}): ElementFormat => ({ key: "AMRAP", settings });
const exercise = (id: string, parameters: SessionDraftExercise["executionParameters"], format: ElementFormat = AMRAP()): SessionDraftExercise => ({
  id,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  name: `Mouvement ${id}`,
  executionParameters: parameters,
  postActivityRecoverySeconds: 0,
  instruction: null,
  bodyZoneIds: [],
  sideMode: "UNILATERAL",
  sourceMovementId: `mv-${id}`,
  format,
});

function draftOf(ids: readonly string[], exercises: readonly SessionDraftExercise[]): SessionDraft {
  const elements: StructureElement<string>[] = [
    { kind: "CIRCUIT", circuit: { id: "c", nature: "SERIES", repeatCount: 1, format: { key: "AMRAP", settings: { durationSeconds: 600 } }, exercises: [...ids] } },
  ];
  return { ...createEmptyDraft(), exercises: [...exercises], structure: { elements, stopPoints: [] } };
}
const newId = () => "x";

describe("AMRAP — au moins un exercice de la boucle en Répétitions (recette du 02/12/2026)", () => {
  const draft = draftOf(["reps", "timed"], [exercise("reps", repetitionParameters(10)), exercise("timed", durationParameters(30))]);

  it("Composition : la suppression du dernier exercice en Répétitions est refusée ; celle de l'exercice en Durée reste permise", () => {
    expect(memberRemovalBlock(draft, draft.structure, "reps")).toBe("AMRAP_LAST_REPETITIONS");
    expect(removeLayoutExercise(draft, "reps", newId)).toEqual({ status: "REFUSED", reason: "AMRAP_LAST_REPETITIONS" });
    expect(memberRemovalBlock(draft, draft.structure, "timed")).toBeNull();
    expect(removeLayoutExercise(draft, "timed", newId).status).toBe("APPLIED");
  });

  it("Composition : la sortie du Circuit par glisser-déposer passe par la même garde", () => {
    expect(moveLayoutItem(draft, { kind: "EXERCISE", id: "reps" }, { container: { kind: "SESSION" }, index: 1 }, newId)).toMatchObject({
      status: "REFUSED",
      reason: "AMRAP_LAST_REPETITIONS",
    });
  });

  it("deux exercices en Répétitions, ou un buy-in en Répétitions seul retiré : pas de refus", () => {
    const both = draftOf(["a", "b", "t"], [exercise("a", repetitionParameters(10)), exercise("b", repetitionParameters(8)), exercise("t", durationParameters(30))]);
    expect(memberRemovalBlock(both, both.structure, "a")).toBeNull();
    const withBuyIn = draftOf(
      ["i", "reps", "timed"],
      [exercise("i", repetitionParameters(10), AMRAP({ circuitRole: 1 })), exercise("reps", repetitionParameters(10)), exercise("timed", durationParameters(30))],
    );
    expect(memberRemovalBlock(withBuyIn, withBuyIn.structure, "i")).toBeNull();
    expect(memberRemovalBlock(withBuyIn, withBuyIn.structure, "reps")).toBe("AMRAP_LAST_REPETITIONS");
  });

  it("page du Format AMRAP : même règle sur les mouvements du tableau", () => {
    const movement = (mode: "REPETITIONS" | "DURATION", buyIn = false) => ({ exercise: { id: mode, name: mode }, values: { mode }, ...(buyIn ? { buyIn: true } : {}) }) as unknown as ModelMovement;
    const rows = [movement("REPETITIONS"), movement("DURATION")];
    expect(amrapLastRepetitionsRemovalLocked("AMRAP", rows, 0)).toBe(true);
    expect(amrapLastRepetitionsRemovalLocked("AMRAP", rows, 1)).toBe(false);
    expect(amrapLastRepetitionsRemovalLocked("AMRAP", [movement("REPETITIONS")], 0)).toBe(false);
    expect(amrapLastRepetitionsRemovalLocked("AMRAP", [movement("REPETITIONS"), movement("REPETITIONS"), movement("DURATION")], 0)).toBe(false);
    expect(amrapLastRepetitionsRemovalLocked("AMRAP", [movement("REPETITIONS", true), movement("REPETITIONS"), movement("DURATION")], 0)).toBe(false);
    expect(amrapLastRepetitionsRemovalLocked("EMOM", rows, 0)).toBe(false);
  });
});

// Réponse de Hermann du 02/12/2026 (« Oui, dans la modale de la composition aussi ») : la Durée est refusée au dernier exercice en
// Répétitions de la boucle ; un AMRAP déjà tout en Durée n’est pas signalé (réponse « Non »).
describe("AMRAP — Durée refusée au dernier exercice en Répétitions (modale de la Composition)", () => {
  it("dernier en Répétitions : Durée refusée ; exercice en Durée : rien", () => {
    const draft = draftOf(["reps", "timed"], [exercise("reps", repetitionParameters(10)), exercise("timed", durationParameters(30))]);
    expect(forTimeDurationRefused(draft, draft.structure, "reps")).toBe(true);
    expect(forTimeDurationRefused(draft, draft.structure, "timed")).toBe(false);
  });
  it("deux en Répétitions : Durée permise ; boucle déjà tout en Durée : aucun refus", () => {
    const both = draftOf(["a", "b"], [exercise("a", repetitionParameters(10)), exercise("b", repetitionParameters(8))]);
    expect(forTimeDurationRefused(both, both.structure, "a")).toBe(false);
    const timed = draftOf(["t1", "t2"], [exercise("t1", durationParameters(30)), exercise("t2", durationParameters(20))]);
    expect(forTimeDurationRefused(timed, timed.structure, "t1")).toBe(false);
  });
});
