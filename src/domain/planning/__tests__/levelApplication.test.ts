import { describe, expect, it } from "@jest/globals";

import { durationParameters, repetitionParameters, variableParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { exerciseActivity, planOf, structuredSession } from "@/domain/execution/testing/simulation";
import { applyLevel, eligibleParameters, referenceValue } from "@/domain/planning/levelApplication";
import type { StructureCircuit } from "@/domain/sessions/structure";
import type { Activity } from "@/domain/sessions/Session";

/** Lot 5, étape 5B — application d'un palier : seuls les paramètres suivis changent, aucune structure (§ 2.3, D-666). */

const squat = exerciseActivity("a", repetitionParameters(10, 3, 60));
const gainage = exerciseActivity("b", durationParameters(30, 2, 30));
const table = exerciseActivity("c", variableParameters({ mode: "REPETITIONS", rows: [[12, 60], [10, 60]] }));
const circuit: StructureCircuit<Activity> = { id: "k", repeatCount: 3, nature: "TOURS", exercises: [gainage] };
const session = structuredSession({
  elements: [
    { kind: "EXERCISE", exercise: squat },
    { kind: "CIRCUIT", circuit },
    { kind: "EXERCISE", exercise: table },
  ],
  stopPoints: [],
});

describe("levelApplication", () => {
  it("paramètres éligibles dans l'ordre de la séance, avec la référence", () => {
    expect(eligibleParameters(session).map((p) => `${p.elementId}:${p.parameterKey}`)).toEqual([
      "a:SERIES_COUNT",
      "a:TARGET",
      "a:PAUSE",
      "k:ROUNDS",
      "b:SERIES_COUNT",
      "b:TARGET",
      "b:PAUSE",
      "c:SERIES_TABLE",
    ]);
    expect(referenceValue(session, { elementId: "a", parameterKey: "SERIES_COUNT" })).toBe(3);
    expect(referenceValue(session, { elementId: "k", parameterKey: "ROUNDS" })).toBe(3);
  });

  it("valeurs du palier appliquées ; structure, identités et autres valeurs inchangées ; la séance se compile", () => {
    const { session: applied, dropped } = applyLevel(session, [
      { elementId: "a", parameterKey: "SERIES_COUNT", value: 4 },
      { elementId: "a", parameterKey: "TARGET", value: { kind: "NUMBER", value: 12 } },
      { elementId: "k", parameterKey: "ROUNDS", value: 5 },
      { elementId: "b", parameterKey: "PAUSE", value: 20 },
    ]);
    expect(dropped).toEqual([]);
    expect(referenceValue(applied, { elementId: "a", parameterKey: "SERIES_COUNT" })).toBe(4);
    expect(referenceValue(applied, { elementId: "a", parameterKey: "TARGET" })).toEqual({ kind: "NUMBER", value: 12 });
    expect(referenceValue(applied, { elementId: "a", parameterKey: "PAUSE" })).toBe(60);
    expect(referenceValue(applied, { elementId: "k", parameterKey: "ROUNDS" })).toBe(5);
    expect(referenceValue(applied, { elementId: "b", parameterKey: "PAUSE" })).toBe(20);
    expect(eligibleParameters(applied).map((p) => `${p.elementId}:${p.parameterKey}`)).toEqual(eligibleParameters(session).map((p) => `${p.elementId}:${p.parameterKey}`));
    expect(referenceValue(session, { elementId: "a", parameterKey: "SERIES_COUNT" })).toBe(3);
    expect(() => planOf(applied)).not.toThrow();
  });

  it("A-P3 : paramètre inapplicable écarté et signalé (élément retiré, forme des séries changée, valeur invalide)", () => {
    const { dropped } = applyLevel(session, [
      { elementId: "zz", parameterKey: "ROUNDS", value: 2 },
      { elementId: "c", parameterKey: "SERIES_COUNT", value: 4 },
      { elementId: "a", parameterKey: "LOAD", value: 20 },
      { elementId: "a", parameterKey: "SERIES_COUNT", value: 0 },
      { elementId: "c", parameterKey: "SERIES_TABLE", value: [{ target: { kind: "NUMBER", value: 15 }, pauseSeconds: 60, loadKg: 0 }] },
    ]);
    expect(dropped).toEqual([
      { elementId: "zz", parameterKey: "ROUNDS" },
      { elementId: "c", parameterKey: "SERIES_COUNT" },
      { elementId: "a", parameterKey: "LOAD" },
      { elementId: "a", parameterKey: "SERIES_COUNT" },
    ]);
  });

  it("aucune valeur : la séance de référence est rendue telle quelle", () => {
    expect(applyLevel(session, []).session).toBe(session);
  });
});
