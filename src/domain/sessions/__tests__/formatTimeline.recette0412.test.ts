import { describe, expect, it } from "@jest/globals";

import { durationParameters, repetitionParameters, variableParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { FormatModelKey, ModelMovement } from "@/domain/sessions/formatModels";
import { modelStateOfCircuit } from "@/domain/sessions/formatReedit";
import { modelTimeline } from "@/domain/sessions/formatTimeline";
import type { SessionDraftExercise } from "@/domain/sessions/SessionDraft";

/**
 * Recette du 04/12/2026 (Hermann : « Déroulé renforcement et Tabata / HIIT / 30/30 / Ren : les hauteurs des colonnes doivent varier en
 * fonction de la valeur des objectifs. ») — Déroulé des cartes de format (D-641) et de la page du format : un bloc par série, à la
 * hauteur de l'objectif de SA série (séries variables comprises, format à un seul mouvement compris), par la règle existante (§15
 * règle 3, recette du 16/11/2026 : plus grand objectif de même unité, Répétitions et Durées séparées, plancher 0,35).
 */

const exercise = (id: string, executionParameters: SessionDraftExercise["executionParameters"]): SessionDraftExercise => ({
  id,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  name: `Mouvement ${id}`,
  executionParameters,
  postActivityRecoverySeconds: 0,
  instruction: null,
  bodyZoneIds: [],
  sideMode: "UNILATERAL",
  sourceMovementId: `mv-${id}`,
});

const work = (timeline: ReturnType<typeof modelTimeline>) => timeline.blocks.flatMap((block) => (block.kind === "WORK" ? [block] : []));

/** Déroulé d'un Circuit issu du modèle, tel que la carte de format le calcule (réponses reconstruites, puis `modelTimeline`). */
function circuitTimeline(model: FormatModelKey, exercises: readonly SessionDraftExercise[]) {
  const state = modelStateOfCircuit(model, { id: "c", nature: "TOURS", repeatCount: 1, exercises, originModel: model });
  return modelTimeline(model, state.answers, state.movements);
}

describe("Déroulé — hauteur de chaque série selon son objectif (recette du 04/12/2026)", () => {
  it("Renforcement à séries variables (12 / 9 / 6) : libellé et hauteur de chaque série", () => {
    const timeline = circuitTimeline("STRENGTH", [exercise("a", variableParameters({ mode: "REPETITIONS", rows: [[12, 60], [9, 60], [6, 60]] })), exercise("b", repetitionParameters(6, 3, 60))]);
    expect(work(timeline).map((block) => block.label)).toEqual(["12", "9", "6", "6", "6", "6"]);
    expect(work(timeline).map((block) => block.height)).toEqual([1, 0.75, 0.5, 0.5, 0.5, 0.5]);
  });

  it("Renforcement à un seul mouvement, séries variables (10 / 5) : hauteurs 1 et 0,5", () => {
    const only = exercise("a", variableParameters({ mode: "REPETITIONS", rows: [[10, 60], [5, 60]] }));
    const timeline = modelTimeline("STRENGTH", { seriesCount: 2, repetitions: 10, execution: "SEQUENCE" }, [{ exercise: only, values: { mode: "REPETITIONS" } }]);
    expect(work(timeline).map((block) => [block.label, block.height])).toEqual([
      ["10", 1],
      ["5", 0.5],
    ]);
  });

  it.each(["TABATA", "HIIT", "INTERVALS_30_30"] as const)("%s à un seul mouvement, durées variables 40″ / 20″ / 10″ : blocs 1, 2, 3 à 1 / 0,5 / 0,35", (model) => {
    const only = exercise("a", variableParameters({ mode: "DURATION", rows: [[40, 10], [20, 10], [10, 10]] }));
    const movements: ModelMovement[] = [{ exercise: only, values: { mode: "DURATION" } }];
    const timeline = modelTimeline(model, { seriesCount: 3, workSeconds: 40, execution: "SEQUENCE" }, movements);
    expect(work(timeline).map((block) => [block.label, block.height])).toEqual([
      ["1", 1],
      ["2", 0.5],
      ["3", 0.35],
    ]);
  });

  it.each(["TABATA", "HIIT", "INTERVALS_30_30"] as const)("%s à deux mouvements, séries variables : hauteur de chaque série, rapportée au plus long travail", (model) => {
    const timeline = circuitTimeline(model, [exercise("a", variableParameters({ mode: "DURATION", rows: [[40, 10], [20, 10]] })), exercise("b", durationParameters(20, 2, 10))]);
    expect(work(timeline).map((block) => block.height)).toEqual([1, 0.5, 0.5, 0.5]);
  });

  it("séries identiques : inchangé (un seul mouvement : blocs pleine hauteur ; deux mouvements : objectif de chaque mouvement)", () => {
    const single = modelTimeline("TABATA", { seriesCount: 3, workSeconds: 20, execution: "SEQUENCE" }, [{ exercise: exercise("a", durationParameters(20, 3, 10)), values: { mode: "DURATION" } }]);
    expect(work(single).map((block) => [block.label, block.height])).toEqual([
      ["1", 1],
      ["2", 1],
      ["3", 1],
    ]);
    const strength = circuitTimeline("STRENGTH", [exercise("a", repetitionParameters(12, 2, 60)), exercise("b", repetitionParameters(6, 2, 60))]);
    expect(work(strength).map((block) => [block.label, block.height])).toEqual([
      ["12", 1],
      ["12", 1],
      ["6", 0.5],
      ["6", 0.5],
    ]);
  });

  it("À l'échec : inchangé (aucun objectif chiffré)", () => {
    const timeline = circuitTimeline("UNTIL_FAILURE", [exercise("a", variableParameters({ mode: "REPETITIONS", rows: [["FAILURE", 60], ["FAILURE", 60]] }))]);
    expect(work(timeline).map((block) => [block.label, block.height])).toEqual([
      ["échec", 1],
      ["échec", 1],
    ]);
  });
});
