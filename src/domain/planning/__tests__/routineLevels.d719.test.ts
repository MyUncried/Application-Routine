import { describe, expect, it } from "@jest/globals";

import { dayNumber, fromDayNumber } from "@/domain/planning/dayNumber";
import { deriveLevelPassages, projectLevelStarts, type LevelCalendarDay, type LevelCompletion, type LevelDerivationInput, type RoutineLevel } from "@/domain/planning/routineLevels";

/**
 * D-719 (registre ch. 07, 26/12/2026) — passages effectifs d'un schéma répété à chaque cycle : séances réellement réalisées (complétions),
 * premier palier au début de chaque charge, palier suivant compté depuis le début du précédent, palier non atteint sauté.
 * Calendrier : charges de 7 jours (c1, c2, c3) séparées par une semaine allégée (a1, a2), à partir du lundi 2030-01-07.
 */
const START = "2030-01-07";
const phases = ["c1", "a1", "c2", "a2", "c3"];
const dayOf = (date: string): LevelCalendarDay | undefined => {
  const offset = dayNumber(date) - dayNumber(START);
  if (offset < 0 || offset >= 35) return undefined;
  return { rest: false, restMode: null, phaseId: phases[Math.floor(offset / 7)]! };
};
const at = (offset: number) => fromDayNumber(dayNumber(START) + offset);
const level = (id: string, position: number, phase: string, passValue: number | null): RoutineLevel => ({ id, routineId: "r", position, name: null, passValue, passUnit: passValue === null ? null : "SESSION", startPhaseId: phase });
const levels = [level("p1a", 1, "c1", 0), level("p2a", 2, "c1", 3), level("p1b", 3, "c2", null), level("p2b", 4, "c2", 3), level("p1c", 5, "c3", null), level("p2c", 6, "c3", 3)];

function input(completions: readonly LevelCompletion[], today: string, schema: readonly RoutineLevel[] = levels): LevelDerivationInput {
  return {
    levels: schema,
    natures: [{ effectiveFrom: "2030-01-01", nature: "SESSIONS" }],
    passages: [{ levelId: "p1a", effectiveOn: START, origin: "START" }],
    dayOf,
    lastDay: at(34),
    hasPhases: true,
    completions,
    today,
    cycleSchema: true,
  };
}

describe("D-719 — schéma de paliers répété à chaque cycle (passages effectifs)", () => {
  it("P2 après 3 séances réalisées de P1 ; P1 au début de la charge suivante ; même schéma à chaque cycle", () => {
    const completions: LevelCompletion[] = [
      { date: at(0), levelId: "p1a" },
      { date: at(2), levelId: "p1a" },
      { date: at(4), levelId: "p1a" },
      { date: at(14), levelId: "p1b" },
      { date: at(15), levelId: "p1b" },
      { date: at(16), levelId: "p1b" },
    ];
    const derived = deriveLevelPassages(input(completions, at(34)));
    expect(derived.passages.map((passage) => [passage.levelId, passage.effectiveOn])).toEqual([
      ["p2a", at(4)],
      ["p1b", at(14)],
      ["p2b", at(16)],
      ["p1c", at(28)],
    ]);
    expect(derived.activeLevelId).toBe("p1c");
  });

  it("palier non atteint avant la fin de la charge : sauté ; la semaine allégée garde le palier en cours ; le cycle suivant repart de P1", () => {
    const completions: LevelCompletion[] = [
      { date: at(0), levelId: "p1a" },
      { date: at(2), levelId: "p1a" },
      // Troisième séance de P1 pendant la semaine allégée : le palier n'est plus atteint.
      { date: at(9), levelId: "p1a" },
    ];
    expect(deriveLevelPassages(input(completions, at(10))).activeLevelId).toBe("p1a");
    const derived = deriveLevelPassages(input(completions, at(20)));
    expect(derived.passages.map((passage) => [passage.levelId, passage.effectiveOn])).toEqual([["p1b", at(14)]]);
  });

  it("passages projetés : les créneaux planifiés comptent comme séances, P2 à sa première séance dans chaque cycle", () => {
    const slots = [0, 2, 4, 6, 14, 16, 18, 20, 28, 30, 32].map((offset) => ({ key: `k${offset}`, date: at(offset), started: false }));
    const starts = projectLevelStarts(input([], at(0)), slots, at(34));
    expect(starts.map((passage) => [passage.levelId, passage.effectiveOn])).toEqual([
      ["p1a", at(0)],
      ["p2a", at(6)],
      ["p1b", at(14)],
      ["p2b", at(20)],
      ["p1c", at(28)],
    ]);
  });
});

/**
 * D-719 corrigé (Hermann, 26/12/2026 : premier palier de chaque cycle, « 0 séance » ou « 0 semaine » par défaut, modifiable ; D-708 : P1
 * au minimum 0) : premier palier d'un cycle réglé à N ≥ 1 — la référence depuis le début de sa charge, puis le palier après N séances ou
 * le temps passé, comptés depuis le début de la charge.
 */
describe("D-719 corrigé — premier palier d'un cycle réglé à N", () => {
  const delayed = levels.map((item) => (item.id === "p1b" ? { ...item, passValue: 2, passUnit: "SESSION" as const } : item));

  it("après 2 séances : référence au début de la charge, P1 à la 2e séance", () => {
    const completions: LevelCompletion[] = [
      { date: at(14), levelId: null },
      { date: at(15), levelId: null },
    ];
    expect(deriveLevelPassages(input(completions.slice(0, 1), at(14), delayed)).activeLevelId).toBeNull();
    const derived = deriveLevelPassages(input(completions, at(20), delayed));
    expect(derived.passages.map((passage) => [passage.levelId, passage.effectiveOn])).toEqual([["p1b", at(15)]]);
    expect(derived.activeLevelId).toBe("p1b");
  });

  it("passages projetés : P1 du Cycle 2 à sa première séance après les 2 séances de référence", () => {
    const slots = [0, 2, 4, 6, 14, 16, 18, 20, 28, 30, 32].map((offset) => ({ key: `k${offset}`, date: at(offset), started: false }));
    const starts = projectLevelStarts(input([], at(0), delayed), slots, at(34));
    expect(starts.map((passage) => [passage.levelId, passage.effectiveOn])).toEqual([
      ["p1a", at(0)],
      ["p2a", at(6)],
      ["p1b", at(18)],
      ["p1c", at(28)],
    ]);
  });

  it("après une durée : P1 du Cycle 2 après 3 jours de sa charge", () => {
    const byDays = levels.map((item) => (item.id === "p1b" ? { ...item, passValue: 3, passUnit: "DAY" as const } : item));
    const derived = deriveLevelPassages({ ...input([], at(20), byDays), natures: [{ effectiveFrom: "2030-01-01", nature: "DURATION" }] });
    expect(derived.passages.map((passage) => [passage.levelId, passage.effectiveOn])).toEqual([["p1b", at(17)]]);
  });
});
