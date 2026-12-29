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
    // « Niveau » (C46, 14/12/2026) en tête de chaque exercice issu d'un Mouvement.
    expect(eligibleParameters(session).map((p) => `${p.elementId}:${p.parameterKey}`)).toEqual([
      "a:MOVEMENT",
      "a:SERIES_COUNT",
      "a:TARGET",
      "a:PAUSE",
      "k:ROUNDS",
      "b:MOVEMENT",
      "b:SERIES_COUNT",
      "b:TARGET",
      "b:PAUSE",
      "c:MOVEMENT",
      "c:SERIES_TABLE",
    ]);
    expect(referenceValue(session, { elementId: "a", parameterKey: "SERIES_COUNT" })).toBe(3);
    expect(referenceValue(session, { elementId: "k", parameterKey: "ROUNDS" })).toBe(3);
  });

  it("Hermann, 29/12/2026 : circuit — nombre de tours et intervalle d'un EMOM portés en lecture seule (libellés, durée affichée)", () => {
    const emom: StructureCircuit<Activity> = { id: "e", repeatCount: 12, nature: "TOURS", exercises: [gainage], format: { key: "EMOM", settings: { windowSeconds: 120 } } } as StructureCircuit<Activity>;
    const amrap: StructureCircuit<Activity> = { id: "m", repeatCount: 3, nature: "TOURS", exercises: [gainage], format: { key: "AMRAP", settings: { blockSeconds: 300 } } } as StructureCircuit<Activity>;
    const parameters = eligibleParameters(structuredSession({ elements: [{ kind: "CIRCUIT", circuit: emom }, { kind: "CIRCUIT", circuit: amrap }], stopPoints: [] }));
    const rounds = parameters.find((p) => p.elementId === "e" && p.parameterKey === "ROUNDS");
    expect(rounds).toMatchObject({ formatKey: "EMOM", circuitRepeatCount: 12, emomIntervalSeconds: 120, reference: 12 });
    const block = parameters.find((p) => p.elementId === "m" && p.parameterKey === "FORMAT:blockSeconds");
    expect(block).toMatchObject({ formatKey: "AMRAP", circuitRepeatCount: 3, reference: 300 });
    expect(block?.emomIntervalSeconds).toBeUndefined();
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

describe("levelApplication — niveau du mouvement (C46 ; Hermann, 14/12/2026)", () => {
  const pompes: Activity = { ...exerciseActivity("p", repetitionParameters(10, 3, 60)), name: "Pompes genoux", sourceMovementId: "m-1" };
  const single = structuredSession({ elements: [{ kind: "EXERCISE", exercise: pompes }], stopPoints: [] });
  const content = { id: "m-2", name: "Pompes", description: "Corps gainé", categoryId: "cat", bodyZoneIds: ["z"], media: [], phases: [] };

  it("paramètre « Niveau » proposé pour un exercice issu d'un Mouvement, référence = son Mouvement", () => {
    expect(eligibleParameters(single).map((p) => p.parameterKey)).toContain("MOVEMENT");
    expect(referenceValue(single, { elementId: "p", parameterKey: "MOVEMENT" })).toBe("m-1");
  });

  it("au lancement : l'occurrence lit l'autre niveau (nom, description, Mouvement) ; séries et identité gardées ; valeur non résolue écartée", () => {
    const { session: applied, dropped } = applyLevel(single, [
      { elementId: "p", parameterKey: "MOVEMENT", value: { kind: "MOVEMENT", movementId: "m-2", content } },
      { elementId: "p", parameterKey: "SERIES_COUNT", value: 4 },
    ]);
    expect(dropped).toEqual([]);
    const element = applied.structure.elements[0]!;
    const exercise = element.kind === "EXERCISE" ? element.exercise : null;
    expect(exercise).toMatchObject({ id: "p", name: "Pompes", instruction: "Corps gainé", sourceMovementId: "m-2" });
    expect(referenceValue(applied, { elementId: "p", parameterKey: "SERIES_COUNT" })).toBe(4);
    expect(() => planOf(applied)).not.toThrow();
    expect(applyLevel(single, [{ elementId: "p", parameterKey: "MOVEMENT", value: "m-2" }]).dropped).toEqual([{ elementId: "p", parameterKey: "MOVEMENT" }]);
  });
});
