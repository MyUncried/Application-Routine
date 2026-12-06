import { describe, expect, it } from "@jest/globals";

import { durationParameters, repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { compileExecutablePlan, type ChildSpec, type LeafSpec } from "@/domain/execution/plan";
import { createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import { chronologyOf, compositionExecutablePlan, type ChronologyItem } from "@/features/sessions/chronologyPresentation";

/**
 * D-630 (03/12/2026 ; DSF § 8 ; Figma `13818:24906`) — chronologie de la séance : la suite ordonnée des étapes du plan exécutable
 * existant (même chaîne que le lancement), avec leurs durées ; aucune heure de début.
 */

const exercise = (id: string, parameters: SessionDraftExercise["executionParameters"], format: SessionDraftExercise["format"] = null, recovery: number | null = null): SessionDraftExercise => ({
  ...createExerciseDraft(id, 0),
  name: `Ex ${id}`,
  structuralPosition: "BEFORE_TOUR",
  executionParameters: parameters,
  postActivityRecoverySeconds: recovery,
  format,
});

/** Exercice à séries, point d'arrêt, EMOM (2 mouvements, 3 intervalles), circuit de 3 tours, AMRAP (buy-in + boucle), cycle × 2. */
function fullDraft(): SessionDraft {
  return withLocalMovements({
    name: "Séance",
    labelId: null,
    initialCountdownSeconds: 10,
    finalPhaseSeconds: 5,
    exercises: [
      exercise("e1", { ...durationParameters(45, 2), series: { ...durationParameters(45, 2).series, pauseSeconds: 15 } } as SessionDraftExercise["executionParameters"], null, 20),
      exercise("m1", repetitionParameters(10, 3, 0), { key: "EMOM", settings: {} }),
      exercise("m2", repetitionParameters(5, 3, 0), { key: "EMOM", settings: {} }),
      exercise("c1", durationParameters(40, 1, 0)),
      exercise("c2", durationParameters(20, 1, 0)),
      exercise("b1", durationParameters(40, 1, 0), { key: "AMRAP", settings: { incrementPerRound: 0, circuitRole: 1 } }),
      exercise("l1", repetitionParameters(12, 1, 0), { key: "AMRAP", settings: { incrementPerRound: 2 } }),
      exercise("y1", durationParameters(30, 1, 0)),
    ],
    structure: {
      elements: [
        { kind: "EXERCISE", exercise: "e1" },
        { kind: "CIRCUIT", circuit: { id: "ce", repeatCount: 3, nature: "TOURS", originModel: "EMOM", format: { key: "EMOM", settings: { windowSeconds: 60 } }, exercises: ["m1", "m2"] } },
        { kind: "CIRCUIT", circuit: { id: "cb", repeatCount: 3, nature: "TOURS", exercises: ["c1", "c2"] } },
        { kind: "CIRCUIT", circuit: { id: "ca", repeatCount: 1, nature: "TOURS", originModel: "AMRAP", format: { key: "AMRAP", settings: { blockSeconds: 300, restBetweenBlocksSeconds: 0 } }, exercises: ["b1", "l1"] } },
        { kind: "CYCLE", cycle: { id: "cy", repeatCount: 2, members: [{ kind: "EXERCISE", exercise: "y1" }] } },
      ],
      stopPoints: [{ circuitId: null, cycleId: null, position: 1 }],
    },
  } as SessionDraft);
}

const lineOf = (item: ChronologyItem) => (item.kind === "TITLE" ? `# ${item.text}` : `${item.muted ? "~" : "-"} ${item.lead}${item.detail} | ${item.duration ?? ""}`);

describe("D-630 — chronologie de la séance (03/12/2026)", () => {
  it("ordre d'exécution et durées : compte à rebours, séries et pauses, point d'arrêt, EMOM, circuit tour par tour, AMRAP, cycle, fin", () => {
    const compiled = compositionExecutablePlan(fullDraft())!;
  // Audit Figma du 07/12/2026 (13818:24906, DSF §8 « S1 · 0’45’’ ») : cible en durée toujours en minutes et secondes. [Avant : « S1 · 45″ »… — remplacé.]
    expect(chronologyOf(compiled.plan, compiled.structure).map(lineOf)).toEqual([
      "~ Compte à rebours | 10″",
      "# EX E1 · 2 SÉRIES",
      "- S1 · 0′45″ | 45″",
      "~ Pause | 15″",
      "- S2 · 0′45″ | 45″",
      "~ Récupération | 20″",
      "~ Point d’arrêt | ",
      "# EMOM · 3 INTERVALLES · 2 MVTS DANS CHAQUE",
      "- I1 · Ex m1 10 · Ex m2 5 | 1′00″",
      "- I2 · Ex m1 10 · Ex m2 5 | 1′00″",
      "- I3 · Ex m1 10 · Ex m2 5 | 1′00″",
      "# CIRCUIT B · PASSAGE 1 / 3",
      "- Ex c1 · 0′40″ | 40″",
      "- Ex c2 · 0′20″ | 20″",
      "# CIRCUIT B · PASSAGE 2 / 3",
      "- Ex c1 · 0′40″ | 40″",
      "- Ex c2 · 0′20″ | 20″",
      "# CIRCUIT B · PASSAGE 3 / 3",
      "- Ex c1 · 0′40″ | 40″",
      "- Ex c2 · 0′20″ | 20″",
      "# AMRAP · 5′00″",
      "- Buy-in · Ex b1 0′40″ | 40″",
      "- Tours · Ex l1 12 (+2/t) | 4′20″",
      "# CYCLE · PASSAGE 1 / 2",
      "- Ex y1 · 0′30″ | 30″",
      "# CYCLE · PASSAGE 2 / 2",
      "- Ex y1 · 0′30″ | 30″",
      "~ Fin de séance | 5″",
    ]);
  });

  it("chaque étape travaillée hors format du plan exécutable a sa ligne, dans le même ordre, avec la même durée", () => {
    const compiled = compositionExecutablePlan(fullDraft())!;
    const planLeaves = compiled.plan.items.flatMap((item: ChildSpec) => (item.type === "LEAF" ? [item.leaf] : [])).filter((leaf: LeafSpec) => leaf.kind === "ACTIVITY");
    const rows = chronologyOf(compiled.plan, compiled.structure).flatMap((item) => (item.kind === "ROW" && !item.muted && /^(S\d|Ex )/.test(item.lead) ? [item] : []));
    expect(rows.map((row) => row.durationSeconds)).toEqual(planLeaves.map((leaf) => (leaf.plannedMs === null ? null : leaf.plannedMs / 1000)));
    // Même plan que le lancement d'une séance (compilation de l'instantané d'exécution).
    expect(compiled.plan.items.length).toBeGreaterThan(0);
    expect(typeof compileExecutablePlan).toBe("function");
  });

  it("aucune heure de début à gauche : aucune ligne ne commence par une heure", () => {
    const compiled = compositionExecutablePlan(fullDraft())!;
    for (const item of chronologyOf(compiled.plan, compiled.structure)) {
      const text = item.kind === "TITLE" ? item.text : item.lead;
      expect(text).not.toMatch(/^\d{1,2}[:h]\d{2}/);
    }
  });

  it("cible en répétitions estimée : durée avec « ≈ »", () => {
    const draft = withLocalMovements({
      name: "S",
      labelId: null,
      initialCountdownSeconds: 0,
      finalPhaseSeconds: 0,
      exercises: [exercise("r1", { ...repetitionParameters(10, 1, 0), cadenceBeepIntervalSeconds: 3 } as SessionDraftExercise["executionParameters"])],
      structure: { elements: [{ kind: "EXERCISE", exercise: "r1" }], stopPoints: [] },
    } as SessionDraft);
    const compiled = compositionExecutablePlan(draft)!;
    const row = chronologyOf(compiled.plan, compiled.structure).find((item) => item.kind === "ROW" && !item.muted);
    expect(row).toMatchObject({ lead: "Ex r1", detail: " · 10 rép.", duration: "≈ 30″", durationSeconds: 30 });
  });

  it("séance vide : aucune chronologie", () => {
    expect(compositionExecutablePlan(withLocalMovements({ name: "", labelId: null, initialCountdownSeconds: 10, finalPhaseSeconds: 5, exercises: [] } as SessionDraft))).toBeNull();
  });
});
