import { describe, expect, it } from "@jest/globals";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import { chronologyOf, compositionExecutablePlan, type ChronologyItem } from "@/features/sessions/chronologyPresentation";

/**
 * Recette du 07/12/2026 (constat a), Hermann : « Circuit 2 tours avec un Tabata 2 series avec deux mouvements à la suite et un exercice
 * libre : la liste Déroulé est incorrecte : circuit passage 1/1 (tabata), puis circuit passage 1/2 (exercice libre), puis circuit
 * passage 1/1 (tabata), puis circuit passage 2/2 (exercice libre) ; au lieu de circuit passage 1/2 (tabata + exercice libre), puis
 * circuit passage 2/2 (tabata + exercice libre). » — D-631 : un format posé dans un circuit groupé est joué à chaque passage du circuit ;
 * le Déroulé le range dans le passage du circuit qui l'entoure.
 */

const exercise = (id: string, parameters: SessionDraftExercise["executionParameters"]): SessionDraftExercise => ({
  ...createExerciseDraft(id, 0),
  name: `Ex ${id}`,
  structuralPosition: "BEFORE_TOUR",
  executionParameters: parameters,
  postActivityRecoverySeconds: null,
  format: null,
});

/** Circuit « cg » groupé × 2 : carte Tabata « tab » (t1, t2, deux séries de 20″, à la suite) ancrée sur t1, puis l'exercice libre f1. */
function draft(): SessionDraft {
  return withLocalMovements({
    name: "Séance",
    labelId: null,
    initialCountdownSeconds: 0,
    finalPhaseSeconds: 0,
    exercises: [exercise("t1", durationParameters(20, 2, 10)), exercise("t2", durationParameters(20, 2, 10)), exercise("f1", durationParameters(30, 1, 0))],
    structure: {
      elements: [
        {
          kind: "CIRCUIT",
          circuit: {
            id: "cg",
            repeatCount: 2,
            nature: "TOURS",
            exercises: ["t1", "f1"],
            formats: [{ id: "tab", repeatCount: 1, nature: "TOURS", originModel: "TABATA", exercises: ["t1", "t2"] }],
          },
        },
      ],
      stopPoints: [],
    },
  } as SessionDraft);
}

const lineOf = (item: ChronologyItem) => (item.kind === "TITLE" ? `# ${item.text}` : `${item.muted ? "~" : "-"} ${item.lead}${item.detail} | ${item.duration ?? ""}`);

describe("recette du 07/12/2026 (constat a) — Déroulé d'un circuit groupé contenant un format", () => {
  it("Tabata et exercice libre rangés dans le passage 1 / 2 puis 2 / 2 du circuit", () => {
    const compiled = compositionExecutablePlan(draft())!;
    expect(compiled).not.toBeNull();
    const items = chronologyOf(compiled.plan, compiled.structure);
    const tabata = [
      "- Ex t1 · S1 · 0′20″ | 20″",
      "~ Pause | 10″",
      "- Ex t1 · S2 · 0′20″ | 20″",
      "~ Pause | 10″",
      "- Ex t2 · S1 · 0′20″ | 20″",
      "~ Pause | 10″",
      "- Ex t2 · S2 · 0′20″ | 20″",
      "~ Pause | 10″",
    ];
    // [Avant (constat a) : « # CIRCUIT · PASSAGE 1 / 1 » (Tabata), « # CIRCUIT · PASSAGE 1 / 2 » (Ex f1), « # CIRCUIT · PASSAGE 1 / 1 »
    // (Tabata), « # CIRCUIT · PASSAGE 2 / 2 » (Ex f1) — corrigé le 07/12/2026.]
    expect(items.map(lineOf)).toEqual([
      "# CIRCUIT · TOUR 1 / 2", // Recette iPhone du 09/12/2026 (cahier, d630-chr. [« PASSAGE » — remplacé.]
      ...tabata,
      "- Ex f1 · 0′30″ | 30″",
      "# CIRCUIT · TOUR 2 / 2", // Recette iPhone du 09/12/2026 (cahier, d630-chr. [« PASSAGE » — remplacé.]
      ...tabata,
      "- Ex f1 · 0′30″ | 30″",
      "~ Fin de séance | 0″",
    ]);
    // Les lignes du Tabata gardent la couleur de leur format ; celles de l'exercice libre, celle d'un exercice.
    const tones = items.flatMap((item) => (item.kind === "ROW" && !item.muted ? [`${item.lead}:${item.tone.kind === "FORMAT" ? item.tone.model : item.tone.kind}`] : []));
    expect(new Set(tones)).toEqual(new Set(["Ex t1:TABATA", "Ex t2:TABATA", "Ex f1:EXERCISE"]));
  });
});
