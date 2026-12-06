import { describe, expect, it } from "@jest/globals";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { buildModelElements, initialAnswers, initialMovementValues, type MovementValues } from "@/domain/sessions/formatModels";
import { modelStateOfCircuit } from "@/domain/sessions/formatReedit";
import { createExerciseDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { StructureCircuit } from "@/domain/sessions/structure";

/**
 * D-632 (Hermann, 04/12/2026) : Progression — la pause se règle par série dans le tableau du mouvement déplié (aucune pause globale) ;
 * régime Identiques / Variables explicite. Construction puis relecture (`modelStateOfCircuit`), comme le format déplié en place.
 */
const answers = { ...initialAnswers("PROGRESSION"), withLoad: true };

function exercise(id: string): SessionDraftExercise {
  return { ...createExerciseDraft(id, 0), name: id, executionParameters: durationParameters(30, 1) };
}

function built(values: (base: SessionDraftExercise) => MovementValues) {
  const movements = ["a", "b"].map((id) => {
    const base = exercise(id);
    return { exercise: base, values: { ...initialMovementValues("PROGRESSION", answers, base), ...values(base) } };
  });
  const [element] = buildModelElements("PROGRESSION", answers, movements, () => "c1");
  if (element?.kind !== "CIRCUIT") throw new Error("circuit attendu");
  return element.circuit as StructureCircuit<SessionDraftExercise>;
}

describe("Progression — pause par série et régime Identiques / Variables (D-632)", () => {
  it("Variables : chaque série garde sa pause ; relue à l'identique", () => {
    const circuit = built(() => ({
      loadOn: true,
      cells: [
        { repetitions: 10, loadKg: 20, pauseSeconds: 60 },
        { repetitions: 12, loadKg: 22, pauseSeconds: 60 },
        { repetitions: 14, loadKg: 24, pauseSeconds: 90 },
      ],
    }));
    const series = circuit.exercises[0]!.executionParameters.series;
    expect(series.kind).toBe("VARIABLE");
    expect(series.kind === "VARIABLE" ? series.rows.map((row) => row.pauseSeconds) : []).toEqual([60, 60, 90]);
    const reread = modelStateOfCircuit("PROGRESSION", circuit).movements[0]!.values;
    expect(reread.seriesKind).toBe("VARIABLE");
    expect(reread.cells).toEqual([
      { repetitions: 10, loadKg: 20, pauseSeconds: 60 },
      { repetitions: 12, loadKg: 22, pauseSeconds: 60 },
      { repetitions: 14, loadKg: 24, pauseSeconds: 90 },
    ]);
  });

  it("Identiques : séries écrites Identiques (une valeur commune), régime relu Identiques", () => {
    const cell = { repetitions: 10, loadKg: null, pauseSeconds: 60 };
    const circuit = built(() => ({ seriesKind: "UNIFORM", cells: [cell, cell, cell] }));
    const series = circuit.exercises[0]!.executionParameters.series;
    expect(series).toMatchObject({ kind: "UNIFORM", count: 3, pauseSeconds: 60 });
    expect(modelStateOfCircuit("PROGRESSION", circuit).movements[0]!.values.seriesKind).toBe("UNIFORM");
  });

  it("sans pause saisie : pause de l'Exercice pour chaque série (comportement antérieur)", () => {
    const circuit = built(() => ({ cells: [{ repetitions: 10, loadKg: null }, { repetitions: 12, loadKg: null }, { repetitions: 14, loadKg: null }] }));
    const series = circuit.exercises[0]!.executionParameters.series;
    expect(series.kind === "VARIABLE" ? series.rows.map((row) => row.pauseSeconds) : []).toEqual([0, 0, 0]);
  });
});
