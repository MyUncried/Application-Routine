/**
 * D-636 (ARB-27 tranché par Hermann le 03/12/2026) : « Option 1, étendue aux quatre formats. Création en séries groupées.
 * Séries alternées inchangées (§6.1). Le réglage du circuit ne change pas. »
 */
import { describe, expect, it } from "@jest/globals";

import { applyLayoutNatureChange, currentLayout, envelopeCandidates, wrapInContainer } from "@/domain/sessions/layoutOperations";
import { createEmptyDraft, createExerciseDraft, type SessionDraft } from "@/domain/sessions/SessionDraft";
import { ELEMENT_FORMAT_KEYS } from "@/domain/sessions/formats/registry";

const named = (id: string) => ({ ...createExerciseDraft(id), name: id, structuralPosition: "BEFORE_TOUR" as const });

const draftWith = (key: (typeof ELEMENT_FORMAT_KEYS)[number]): SessionDraft => ({
  ...createEmptyDraft(),
  name: "Formaté",
  exercises: [{ ...named("a"), format: { key, settings: { blockSeconds: 300 } } }, named("b")],
});

describe("D-636 — Circuit posé sur un exercice formaté (ARB-27)", () => {
  it.each(ELEMENT_FORMAT_KEYS)("%s : éligible, Circuit créé en séries groupées (1 tour), exercice et format inchangés", (key) => {
    const draft = draftWith(key);
    expect(envelopeCandidates(draft, "CIRCUIT").map((target) => target.id)).toContain("a");
    const posed = wrapInContainer(draft, { kind: "EXERCISE", id: "a" }, "CIRCUIT", () => "k");
    expect(currentLayout(posed, () => "fresh").elements[0]).toEqual({
      kind: "CIRCUIT",
      circuit: { id: "k", repeatCount: 1, nature: "TOURS", exercises: ["a"] },
    });
    expect(posed.exercises.find((exercise) => exercise.id === "a")).toEqual(draft.exercises[0]);
  });

  it.each(["AMRAP", "FOR_TIME", "DEATH_BY"] as const)("%s : passage du Circuit en séries alternées toujours refusé (§6.1)", (key) => {
    const posed = wrapInContainer(draftWith(key), { kind: "EXERCISE", id: "a" }, "CIRCUIT", () => "k");
    expect(applyLayoutNatureChange(posed, "k", "SERIES")).toBe(posed);
  });

  it.each(ELEMENT_FORMAT_KEYS)("%s : pose d'un Cycle inchangée (exercice formaté non éligible)", (key) => {
    expect(envelopeCandidates(draftWith(key), "CYCLE").map((target) => target.id)).not.toContain("a");
  });
});
