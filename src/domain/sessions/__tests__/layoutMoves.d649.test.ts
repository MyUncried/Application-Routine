import { describe, expect, it } from "@jest/globals";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { moveLayoutItem, stepLayoutItem, type LayoutDestination, type LayoutItemMoveOutcome } from "@/domain/sessions/layoutMoves";
import { createEmptyDraft, createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { StructureElement } from "@/domain/sessions/structure";

/**
 * D-649 (décision de Hermann du 07/12/2026, recette r0412-format-ouvert) : « Ce déplacement ne marche pas bien : décision de ne plus
 * autoriser de déplacement d'un exercice libre dans un format, et inversement, d'un format vers un exercice libre, ou d'un format vers un
 * autre format. » Les cartes entières (exercice libre, format, circuit, cycle) se déplacent comme avant ; un mouvement se réordonne
 * dans sa carte.
 */

const exercise = (id: string): SessionDraftExercise => ({ ...createExerciseDraft(id), name: id, executionParameters: durationParameters(30, 1) });
const ids = () => "new-id";

/** e0, carte Tabata « ta » [t1, t2], carte AMRAP « am » [m1, m2], Circuit groupé de l'utilisateur « cu » × 2 [c1], e9. */
function sample(): SessionDraft {
  const elements: StructureElement<string>[] = [
    { kind: "EXERCISE", exercise: "e0" },
    { kind: "CIRCUIT", circuit: { id: "ta", repeatCount: 8, nature: "TOURS", originModel: "TABATA", exercises: ["t1", "t2"] } },
    { kind: "CIRCUIT", circuit: { id: "am", repeatCount: 1, nature: "TOURS", originModel: "AMRAP", exercises: ["m1", "m2"] } },
    { kind: "CIRCUIT", circuit: { id: "cu", repeatCount: 2, nature: "TOURS", exercises: ["c1"] } },
    { kind: "EXERCISE", exercise: "e9" },
  ];
  return { ...createEmptyDraft(), exercises: ["e0", "t1", "t2", "m1", "m2", "c1", "e9"].map(exercise), structure: { elements, stopPoints: [] } };
}

const session = (index: number): LayoutDestination => ({ container: { kind: "SESSION" }, index });
const circuit = (id: string, index: number): LayoutDestination => ({ container: { kind: "CIRCUIT", id }, index });
const shape = (outcome: LayoutItemMoveOutcome) =>
  outcome.status === "APPLIED"
    ? outcome.draft.structure!.elements.map((element) => (element.kind === "CIRCUIT" ? `${element.circuit.id}[${element.circuit.exercises.join(",")}]` : element.kind === "EXERCISE" ? element.exercise : element.kind))
    : outcome;

describe("D-649 — aucun exercice n'entre dans une carte de format ni n'en sort", () => {
  it("exercice libre déposé dans un format : refusé, rien ne change", () => {
    expect(moveLayoutItem(sample(), { kind: "EXERCISE", id: "e0" }, circuit("ta", 1), ids)).toEqual({ status: "REFUSED", reason: "FORMAT_CROSSING" });
    expect(moveLayoutItem(sample(), { kind: "EXERCISE", id: "e9" }, circuit("am", 0), ids)).toEqual({ status: "REFUSED", reason: "FORMAT_CROSSING" });
  });

  it("mouvement d'un format vers l'extérieur, vers un circuit de l'utilisateur ou vers un autre format : refusé", () => {
    expect(moveLayoutItem(sample(), { kind: "EXERCISE", id: "t1" }, session(0), ids)).toEqual({ status: "REFUSED", reason: "FORMAT_CROSSING" });
    expect(moveLayoutItem(sample(), { kind: "EXERCISE", id: "t1" }, circuit("cu", 1), ids)).toEqual({ status: "REFUSED", reason: "FORMAT_CROSSING" });
    expect(moveLayoutItem(sample(), { kind: "EXERCISE", id: "t2" }, circuit("am", 1), ids)).toEqual({ status: "REFUSED", reason: "FORMAT_CROSSING" });
  });

  it("inchangés : réordonnancement dans la carte, exercice libre dans un circuit de l'utilisateur, carte de format entière déplacée", () => {
    expect(shape(moveLayoutItem(sample(), { kind: "EXERCISE", id: "t2" }, circuit("ta", 0), ids))).toEqual(["e0", "ta[t2,t1]", "am[m1,m2]", "cu[c1]", "e9"]);
    expect(shape(moveLayoutItem(sample(), { kind: "EXERCISE", id: "e0" }, circuit("cu", 1), ids))).toEqual(["ta[t1,t2]", "am[m1,m2]", "cu[c1,e0]", "e9"]);
    expect(shape(moveLayoutItem(sample(), { kind: "CIRCUIT", id: "am" }, session(0), ids))).toEqual(["am[m1,m2]", "e0", "ta[t1,t2]", "cu[c1]", "e9"]);
  });

  it("« Descendre » d'un exercice libre au-dessus d'un format le fait passer après la carte, sans y entrer ; un mouvement de bord ne sort pas", () => {
    expect(shape(stepLayoutItem(sample(), { kind: "EXERCISE", id: "e0" }, "DOWN", ids))).toEqual(["ta[t1,t2]", "e0", "am[m1,m2]", "cu[c1]", "e9"]);
    expect(stepLayoutItem(sample(), { kind: "EXERCISE", id: "t1" }, "UP", ids)).toEqual({ status: "REFUSED", reason: "AT_BOUNDARY" });
    expect(stepLayoutItem(sample(), { kind: "EXERCISE", id: "m2" }, "DOWN", ids)).toEqual({ status: "REFUSED", reason: "AT_BOUNDARY" });
  });
});
