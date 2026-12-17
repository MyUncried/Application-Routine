import { describe, expect, it } from "@jest/globals";

import { levelPhasesInOrder, phaseStartDate, routinePhaseIds, selectablePhaseIndexes } from "@/domain/planning/levelPhases";

/** D-705, mode « Par phase » (registre ch. 07, point « Mode Par phase ») : phases de la routine et phase de départ des paliers. */

// Renforcement jusqu'au 16/01 ; Marche du 17/01 (17 et 18/01 en repos intégrés, phase Marche) au 13/02 ; repos inséré le 14/02 (sans
// phase) ; Course à partir du 15/02.
const days = [
  ["2027-01-10", "renfo"],
  ["2027-01-16", "renfo"],
  ["2027-01-17", "marche"],
  ["2027-01-18", "marche"],
  ["2027-01-19", "marche"],
  ["2027-02-13", "marche"],
  ["2027-02-14", null],
  ["2027-02-15", "course"],
  ["2027-02-28", "course"],
].map(([date, phaseId]) => ({ date: date!, phaseId }));

describe("levelPhases — D-705 Par phase", () => {
  it("cas du 17/01 : routine commençant un jour de repos intégré, sa première phase est celle de ce jour", () => {
    expect(routinePhaseIds(days, "2027-01-17", "2027-02-28")).toEqual(["marche", "course"]);
  });

  it("routine commençant en milieu de phase : la phase où elle commence est la première ; un palier réglé dessus commence avec la routine", () => {
    expect(routinePhaseIds(days, "2027-01-12", "2027-02-28")).toEqual(["renfo", "marche", "course"]);
    expect(phaseStartDate(days, "renfo", "2027-01-12")).toBe("2027-01-12");
  });

  it("début d'une phase sur un repos intégré : le palier commence ce jour-là ; phase absente : aucune date", () => {
    expect(phaseStartDate(days, "marche", "2027-01-12")).toBe("2027-01-17");
    expect(phaseStartDate(days, "supprimée", "2027-01-12")).toBeNull();
  });

  it("phase de la routine qui se termine avant une phase : celle-ci n'est pas proposée", () => {
    expect(routinePhaseIds(days, "2027-01-12", "2027-02-14")).toEqual(["renfo", "marche"]);
  });

  it("phases par défaut dans l'ordre (reprise et passage en Par phase) : P1 sur la phase de départ, puis les suivantes ; au-delà : « Non atteint »", () => {
    const levels = [1, 2, 3, 4].map((position) => ({ id: `L${position}`, position }));
    const phases = ["renfo", "marche", "course"];
    expect([...levelPhasesInOrder(levels, phases, () => undefined)]).toEqual([["L1", "renfo"], ["L2", "marche"], ["L3", "course"], ["L4", null]]);
    // Palier déjà activé sur Marche : garde sa phase ; le suivant prend la phase d'après.
    expect([...levelPhasesInOrder(levels.slice(0, 2), phases, (id) => (id === "L1" ? "marche" : undefined))]).toEqual([["L1", "marche"], ["L2", "course"]]);
  });

  it("roulette : phases après celle du palier précédent et avant celle du suivant (progression imposée)", () => {
    const phases = ["a", "b", "c", "d"];
    expect(selectablePhaseIndexes(phases, undefined, "c")).toEqual([0, 1]);
    expect(selectablePhaseIndexes(phases, "a", "d")).toEqual([1, 2]);
    expect(selectablePhaseIndexes(phases, "d", undefined)).toEqual([]);
  });
});
