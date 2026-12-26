import { describe, expect, it } from "@jest/globals";

import { repetitionParameters, variableParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { exerciseActivity, planOf, structuredSession } from "@/domain/execution/testing/simulation";
import { applyLevel, reducedCount, reduceVolume, referenceValue } from "@/domain/planning/levelApplication";
import { deloadModeOn, deloadPausedOn, deloadPercentOn, withDeloadMode } from "@/domain/planning/Routine";
import type { StructureCircuit } from "@/domain/sessions/structure";
import type { Activity } from "@/domain/sessions/Session";

/**
 * D-711 (registre ch. 07 ; Hermann, 20/12/2026) : semaines allégées — « séries réduites du pourcentage, arrondies au supérieur, au
 * moins 1 ; toutes les autres valeurs inchangées » ; « séries identiques réduites (4 → 2), tableau de séries variables réduit à ses
 * premières lignes (4 → 2), tours des circuits et des cycles réduits aussi, même arrondi au supérieur, au moins 1 ».
 */

describe("D-711 — arrondi de la réduction", () => {
  it("4 → 2, 3 → 2, 1 → 1 à −50 % et −60 %", () => {
    for (const percent of [50, 60]) {
      expect(reducedCount(4, percent)).toBe(2);
      expect(reducedCount(3, percent)).toBe(2);
      expect(reducedCount(1, percent)).toBe(1);
    }
  });

  it("−30 % et −40 % : arrondi au supérieur (4 → 3, 3 → 3 / 2), jamais moins de 1", () => {
    expect([reducedCount(4, 30), reducedCount(3, 30), reducedCount(1, 30)]).toEqual([3, 3, 1]);
    expect([reducedCount(4, 40), reducedCount(3, 40), reducedCount(1, 40)]).toEqual([3, 2, 1]);
    expect(reducedCount(10, 30)).toBe(7);
  });
});

const squat = exerciseActivity("a", repetitionParameters(10, 4, 60));
const table = exerciseActivity("c", variableParameters({ mode: "REPETITIONS", rows: [[12, 60], [10, 60], [8, 60], [6, 60]] }));
const gainage = exerciseActivity("b", repetitionParameters(15, 3, 30));
const circuit: StructureCircuit<Activity> = { id: "k", repeatCount: 4, nature: "TOURS", exercises: [gainage] };
const session = structuredSession({
  elements: [
    { kind: "EXERCISE", exercise: squat },
    { kind: "EXERCISE", exercise: table },
    { kind: "CIRCUIT", circuit },
    { kind: "CYCLE", cycle: { id: "y", repeatCount: 3, members: [{ kind: "EXERCISE", exercise: exerciseActivity("d", repetitionParameters(8, 1, 45)) }] } },
  ],
  stopPoints: [],
});

describe("D-711 — réduction du volume d'une séance", () => {
  // D-720 (26/12/2026) : réduction de l'extérieur vers l'intérieur. [D-711 : chaque niveau réduit du pourcentage — remplacé.]
  it("−50 % sans palier : séries identiques, lignes du tableau, tours du circuit et du cycle ; le reste inchangé", () => {
    const reduced = reduceVolume(session, 50);
    expect(referenceValue(reduced, { elementId: "a", parameterKey: "SERIES_COUNT" })).toBe(2);
    expect(referenceValue(reduced, { elementId: "a", parameterKey: "TARGET" })).toEqual(referenceValue(session, { elementId: "a", parameterKey: "TARGET" }));
    expect(referenceValue(reduced, { elementId: "a", parameterKey: "PAUSE" })).toBe(60);
    const rows = referenceValue(reduced, { elementId: "c", parameterKey: "SERIES_TABLE" }) as readonly unknown[];
    expect(rows).toEqual((referenceValue(session, { elementId: "c", parameterKey: "SERIES_TABLE" }) as readonly unknown[]).slice(0, 2));
    expect(referenceValue(reduced, { elementId: "k", parameterKey: "ROUNDS" })).toBe(2);
    // D-720 : circuit 4 → 2 tours, volume atteint — ses séries restent intactes. [Séries du circuit réduites aussi (3 → 2) — remplacé.]
    expect(referenceValue(reduced, { elementId: "b", parameterKey: "SERIES_COUNT" })).toBe(3);
    const cycle = reduced.structure.elements[3];
    expect(cycle?.kind === "CYCLE" ? cycle.cycle.repeatCount : null).toBe(2);
    // Série unique : au moins 1 ; D-720 : cycle 3 → 2 (67 %), reste de la réduction sur l'objectif (8 → 6 rép.).
    const member = cycle?.kind === "CYCLE" ? cycle.cycle.members[0] : undefined;
    const memberSeries = member?.kind === "EXERCISE" && member.exercise.type !== "RECOVERY" && member.exercise.executionParameters.series.kind === "UNIFORM" ? member.exercise.executionParameters.series : null;
    expect(memberSeries?.count).toBe(1);
    expect(memberSeries?.target).toEqual({ kind: "NUMBER", value: 6 });
    // Référence intacte ; séance compilable.
    expect(referenceValue(session, { elementId: "a", parameterKey: "SERIES_COUNT" })).toBe(4);
    expect(() => planOf(reduced)).not.toThrow();
  });

  it("après le palier de charge en cours : le palier puis la réduction (5 séries au palier → 3 à −50 %)", () => {
    const levelled = applyLevel(session, [
      { elementId: "a", parameterKey: "SERIES_COUNT", value: 5 },
      { elementId: "a", parameterKey: "TARGET", value: { kind: "NUMBER", value: 14 } },
    ]).session;
    const reduced = reduceVolume(levelled, 50);
    expect(referenceValue(reduced, { elementId: "a", parameterKey: "SERIES_COUNT" })).toBe(3);
    expect(referenceValue(reduced, { elementId: "a", parameterKey: "TARGET" })).toEqual({ kind: "NUMBER", value: 14 });
  });

  it("aux quatre réglages : 4 séries → 3, 3, 2, 2", () => {
    expect([30, 40, 50, 60].map((percent) => referenceValue(reduceVolume(session, percent), { elementId: "a", parameterKey: "SERIES_COUNT" }))).toEqual([3, 3, 2, 2]);
  });
});

describe("D-711 — réglage daté des semaines allégées", () => {
  const routine = { programDeloadDays: ["2027-01-25", "2027-01-26", "2027-03-01"], deload: [{ from: "2027-01-01", mode: 50 as const }] };

  it("pourcentage les seuls jours allégés ; aucun hors des phases Allégée", () => {
    expect(deloadPercentOn(routine, "2027-01-25")).toBe(50);
    expect(deloadPercentOn(routine, "2027-01-24")).toBeNull();
    expect(deloadPausedOn(routine, "2027-01-25")).toBe(false);
  });

  it("changement en cours de programme : semaines à venir seulement, les jours passés gardent le leur", () => {
    const changed = withDeloadMode(routine.deload, "PAUSE", "2027-02-10");
    const next = { ...routine, deload: changed };
    expect(deloadPercentOn(next, "2027-01-25")).toBe(50);
    expect(deloadPausedOn(next, "2027-03-01")).toBe(true);
    expect(deloadPercentOn(next, "2027-03-01")).toBeNull();
    // Un second changement le même jour remplace le premier.
    expect(withDeloadMode(changed, 60, "2027-02-10")).toEqual([{ from: "2027-01-01", mode: 50 }, { from: "2027-02-10", mode: 60 }]);
    expect(deloadModeOn(undefined, "2027-01-25")).toBeNull();
  });
});
