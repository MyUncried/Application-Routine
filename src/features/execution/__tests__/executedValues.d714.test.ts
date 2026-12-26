import { describe, expect, it } from "@jest/globals";
import { durationParameters, repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { ResultChange } from "@/domain/execution/kernel";
import { exerciseActivity, planOf, Simulation, structuredSession } from "@/domain/execution/testing/simulation";
import { createExecutionSnapshot, readSessionSnapshot } from "@/domain/sessions/sessionSnapshot";
import { executedValues, withExecutedValues } from "@/features/execution/executedValues";
import { projectSnapshotForCatalogue } from "@/features/sessions/sessionCatalogueProjection";

/** D-714 précisé (registre ch. 07, 26/12/2026) : Historique, séance exécutée — valeurs réellement exécutées, série par série. */
describe("D-714 précisé — séance telle qu'exécutée", () => {
  const session = structuredSession({ elements: [{ kind: "EXERCISE", exercise: exerciseActivity("squat", repetitionParameters(10, 3, 60)) }], stopPoints: [] });

  function run(): ResultChange[] {
    const sim = Simulation.libre(planOf(session));
    sim.send({ type: "START" }, 0);
    for (let index = 0; index < 30 && sim.state.status !== "FINISHED"; index += 1) sim.send({ type: "NEXT" }, (index + 1) * 1000);
    return [...sim.results.values()];
  }

  it("répétitions faites enregistrées (corrections de l'écran de fin) : « 10 · 9 · 8 rép. » à la place de « 3 × 10 rép. »", () => {
    const json = JSON.stringify(createExecutionSnapshot(session, null));
    let corrected = 0;
    const results = run().map((change) => {
      if (change.type !== "STEP" || change.result.leafKind !== "ACTIVITY") return change;
      corrected += 1;
      return { ...change, result: { ...change.result, repetitionsDone: 11 - corrected } };
    });
    const values = executedValues(json, results);
    expect(values.map((value) => [value.exerciseId, value.cells.map((cell) => cell.value)])).toEqual([["squat", [10, 9, 8]]]);
    const before = projectSnapshotForCatalogue(readSessionSnapshot(JSON.parse(json)), new Map()).tree;
    const after = projectSnapshotForCatalogue(withExecutedValues(readSessionSnapshot(JSON.parse(json)), values), new Map()).tree;
    expect(before.map((line) => (line.kind === "EXERCISE" ? line.volume : null))).toEqual(["3 × 10 rép."]);
    expect(after.map((line) => (line.kind === "EXERCISE" ? line.volume : null))).toEqual(["10 · 9 · 8 rép."]);
  });

  it("sans correction : valeurs validées (cible atteinte) ; durée réalisée en secondes ; exercice sans valeur : inchangé", () => {
    const json = JSON.stringify(createExecutionSnapshot(session, null));
    expect(executedValues(json, run())[0]!.cells.map((cell) => cell.value)).toEqual([10, 10, 10]);
    const timed = structuredSession({ elements: [{ kind: "EXERCISE", exercise: exerciseActivity("gainage", durationParameters(60, 2)) }, { kind: "EXERCISE", exercise: exerciseActivity("pont", repetitionParameters(12, 2)) }], stopPoints: [] });
    const snapshot = readSessionSnapshot(JSON.parse(JSON.stringify(createExecutionSnapshot(timed, null))));
    const cell = (value: number) => ({ seriesKey: `k${value}`, mode: "DURATION" as const, value, stepKey: `s${value}`, partialKey: null });
    const tree = projectSnapshotForCatalogue(withExecutedValues(snapshot, [{ exerciseId: "gainage", name: "Gainage", cells: [cell(45_000), cell(40_400)] }]), new Map()).tree;
    expect(tree.flatMap((line) => (line.kind === "EXERCISE" ? [line.volume] : []))).toEqual(["45″ · 40″", "2 × 12 rép."]);
  });
});
