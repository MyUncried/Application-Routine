import { describe, expect, it } from "@jest/globals";

import { durationParameters, repetitionParameters, uniformParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import { reduceVolume } from "@/domain/planning/levelApplication";
import type { Activity } from "@/domain/sessions/Session";
import type { StructureCircuit, StructureElement } from "@/domain/sessions/structure";

/**
 * D-720 (Hermann, 26/12/2026) : semaine allégée — réduction du volume de l'extérieur vers l'intérieur ; niveau suivant tant que l'écart à
 * la cible dépasse 10 points ; jamais les durées d'un intervalle ni la charge. Recette à −50 %.
 */

const one = (element: StructureElement<Activity>) => reduceVolume(structuredSession({ elements: [element], stopPoints: [] }), 50).structure.elements[0]!;
const uniform = (activity: Activity | undefined) => {
  const series = activity?.type !== "RECOVERY" ? activity?.executionParameters.series : undefined;
  return series?.kind === "UNIFORM" ? { count: series.count, target: series.target.kind === "NUMBER" ? series.target.value : null, pause: series.pauseSeconds, load: series.loadKg } : null;
};
const exerciseOf = (element: StructureElement<Activity>) => (element.kind === "EXERCISE" ? element.exercise : undefined);
const circuitOf = (element: StructureElement<Activity>) => (element.kind === "CIRCUIT" ? element.circuit : undefined);

const tabata = (id: string): StructureCircuit<Activity> => ({
  id,
  repeatCount: 1,
  nature: "TOURS",
  originModel: "TABATA",
  exercises: [exerciseActivity(`${id}-m`, durationParameters(20, 8, 10))],
});

describe("D-720 — recette à −50 %", () => {
  it("1. Tabata seul, 8 tours → 4 tours, 20″ / 10″", () => {
    const reduced = circuitOf(one({ kind: "CIRCUIT", circuit: tabata("t") }));
    expect(uniform(reduced?.exercises[0])).toMatchObject({ count: 4, target: 20, pause: 10 });
  });

  it("2. Tabata dans un circuit de 4 tours → circuit 2 tours, Tabata 8 tours", () => {
    const nested = tabata("t");
    const anchor = nested.exercises[0]!;
    const outer: StructureCircuit<Activity> = { id: "k", repeatCount: 4, nature: "TOURS", exercises: [anchor, exerciseActivity("x", repetitionParameters(10, 1))], formats: [nested] };
    const reduced = circuitOf(one({ kind: "CIRCUIT", circuit: outer }));
    expect(reduced?.repeatCount).toBe(2);
    expect(uniform(reduced?.formats?.[0]?.exercises[0] as Activity)).toMatchObject({ count: 8, target: 20 });
    expect(uniform(reduced?.exercises[0])).toMatchObject({ count: 8 });
  });

  it("3. 1 × 23 rép. → 1 × 12 ; 4 × 23 → 2 × 23 ; 3 × 23 → 2 × 18", () => {
    const cases: [number, number, number][] = [
      [1, 1, 12],
      [4, 2, 23],
      [3, 2, 18],
    ];
    for (const [count, series, target] of cases) {
      expect(uniform(exerciseOf(one({ kind: "EXERCISE", exercise: exerciseActivity("e", repetitionParameters(23, count)) })))).toMatchObject({ count: series, target });
    }
  });

  it("4. cycle de 3 passages contenant un circuit de 4 tours → 2 passages, circuit 3 tours ; son contenu intact", () => {
    const inner: StructureCircuit<Activity> = { id: "k", repeatCount: 4, nature: "TOURS", exercises: [exerciseActivity("x", repetitionParameters(10, 3))] };
    const reduced = one({ kind: "CYCLE", cycle: { id: "y", repeatCount: 3, members: [{ kind: "CIRCUIT", circuit: inner }] } });
    if (reduced.kind !== "CYCLE") throw new Error("cycle");
    expect(reduced.cycle.repeatCount).toBe(2);
    const member = reduced.cycle.members[0];
    expect(member?.kind === "CIRCUIT" ? member.circuit.repeatCount : null).toBe(3);
    expect(member?.kind === "CIRCUIT" ? uniform(member.circuit.exercises[0]) : null).toMatchObject({ count: 3, target: 10 });
  });

  it("5. charge d'un exercice inchangée", () => {
    const loaded = exerciseActivity("e", uniformParameters({ mode: "REPETITIONS", count: 3, target: 23, loadKg: 40 }));
    expect(uniform(exerciseOf(one({ kind: "EXERCISE", exercise: loaded })))).toMatchObject({ count: 2, target: 18, load: 40 });
  });
});

describe("D-720 — formats", () => {
  it("Death by : non réduit", () => {
    const exercise = exerciseActivity("d", repetitionParameters(1, 1), { format: { key: "DEATH_BY", settings: { intervalSeconds: 60, incrementPerRound: 1 } } });
    expect(one({ kind: "EXERCISE", exercise })).toEqual({ kind: "EXERCISE", exercise });
  });

  it("AMRAP : durée totale (12 min → 6 min), objectif inchangé", () => {
    const exercise = exerciseActivity("a", repetitionParameters(10, 1), { format: { key: "AMRAP", settings: { durationSeconds: 720 } } });
    const reduced = exerciseOf(one({ kind: "EXERCISE", exercise }));
    expect(reduced?.format?.settings.durationSeconds).toBe(360);
    expect(uniform(reduced)).toMatchObject({ target: 10 });
  });

  it("EMOM en circuit : tours (une série par tour), intervalle inchangé", () => {
    const member = exerciseActivity("m", repetitionParameters(12, 10), { format: { key: "EMOM", settings: {} } });
    const emom: StructureCircuit<Activity> = { id: "e", repeatCount: 10, nature: "TOURS", format: { key: "EMOM", settings: { windowSeconds: 60 } }, exercises: [member] };
    const reduced = circuitOf(one({ kind: "CIRCUIT", circuit: emom }));
    expect(reduced?.repeatCount).toBe(5);
    expect(reduced?.format?.settings.windowSeconds).toBe(60);
    expect(uniform(reduced?.exercises[0])).toMatchObject({ count: 5, target: 12 });
  });

  it("For time : 3 tours → 2, temps limite inchangé, objectif réduit pour le reste (21 → 16)", () => {
    const member = exerciseActivity("m", repetitionParameters(21, 3), { format: { key: "FOR_TIME", settings: {} } });
    const forTime: StructureCircuit<Activity> = { id: "f", repeatCount: 3, nature: "TOURS", format: { key: "FOR_TIME", settings: { timeCapSeconds: 900 } }, exercises: [member] };
    const reduced = circuitOf(one({ kind: "CIRCUIT", circuit: forTime }));
    expect(reduced?.repeatCount).toBe(2);
    expect(reduced?.format?.settings.timeCapSeconds).toBe(900);
    expect(uniform(reduced?.exercises[0])).toMatchObject({ count: 2, target: 16 });
  });
});
