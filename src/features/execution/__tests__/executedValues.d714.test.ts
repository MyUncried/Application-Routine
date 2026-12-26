import { describe, expect, it } from "@jest/globals";
import { durationParameters, repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { ResultChange } from "@/domain/execution/kernel";
import { exerciseActivity, planOf, Simulation, structuredSession } from "@/domain/execution/testing/simulation";
import { createExecutionSnapshot, readSessionSnapshot } from "@/domain/sessions/sessionSnapshot";
import { executedComparison, executedValues, withExecutedComparison, withExecutedValues } from "@/features/execution/executedValues";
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

/**
 * D-714 précisé (registre ch. 07, commit 33bcb8af7 ; Hermann, 26/12/2026) : Historique — « réalisé / prévu », le prévu en gris ; réalisé
 * égal au prévu : la valeur seule ; série ou exercice non faits : « — / prévu », exercice non fait en gris.
 */
describe("D-714 précisé — réalisé / prévu", () => {
  const exercise = (id: string) => ({ kind: "EXERCISE" as const, exercise: exerciseActivity(id, repetitionParameters(12, 3)) });
  const session = structuredSession({ elements: [exercise("ex1"), exercise("ex2"), exercise("ex3")], stopPoints: [] });

  /** Recette : abandonnée pendant la 2e série du 2e exercice, 10 répétitions faites à la 1re série. */
  function abandoned(): ResultChange[] {
    const sim = Simulation.libre(planOf(session));
    sim.send({ type: "START" }, 0);
    let at = 0;
    while (!(sim.state.leaf?.spec.exerciseId === "ex2" && sim.state.leaf.spec.series === 2)) sim.send({ type: "NEXT" }, (at += 1000));
    sim.send({ type: "PAUSE" }, (at += 1000));
    sim.send({ type: "STOP" }, (at += 1000));
    return [...sim.results.values()].map((change) =>
      change.type === "STEP" && change.result.leafKind === "ACTIVITY" && change.result.exerciseId === "ex2" && change.result.series === 1 ? { ...change, result: { ...change.result, repetitionsDone: 10 } } : change,
    );
  }

  it("recette : exercice 1 « 12 », exercice 2 « 10 / 12 » puis « — / 12 », exercice 3 en gris, « — / 12 » partout", () => {
    const json = JSON.stringify(createExecutionSnapshot(session, null));
    const results = abandoned();
    const comparison = executedComparison(json, results);
    expect([...comparison].map(([id, value]) => [id, value.series.map((series) => series.done)])).toEqual([
      ["ex1", [12, 12, 12]],
      ["ex2", [10, null, null]],
      ["ex3", [null, null, null]],
    ]);
    const snapshot = withExecutedValues(readSessionSnapshot(JSON.parse(json)), executedValues(json, results));
    const tree = withExecutedComparison(projectSnapshotForCatalogue(snapshot, new Map()).tree, comparison);
    const lines = tree.flatMap((line) => (line.kind === "EXERCISE" ? [[line.key, line.volume, line.executed?.missed] as const] : []));
    expect(lines).toEqual([
      ["ex1", "12 · 12 · 12 rép.", false],
      ["ex2", "10 / 12 · — / 12 · — / 12 rép.", false],
      ["ex3", "— / 12 · — / 12 · — / 12 rép.", true],
    ]);
    const second = tree.find((line) => line.kind === "EXERCISE" && line.key === "ex2");
    expect(second?.kind === "EXERCISE" ? second.executed?.values : null).toEqual([
      { done: "10", planned: "12" },
      { done: null, planned: "12" },
      { done: null, planned: "12" },
    ]);
  });
});
