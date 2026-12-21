import { describe, expect, it } from "@jest/globals";

import {
  effectivePlanning,
  formatCompactRepetition,
  formatCompactWeekdays,
  mergeLevelSchedule,
  repetitionTrend,
  weekdaysTrend,
} from "@/domain/planning/levelPlanning";
import { routineOccurrences } from "@/domain/planning/occurrences";
import { EVERY_TIME, type Routine, type RoutineRepetition } from "@/domain/planning/Routine";

/**
 * D-713 (registre ch. 07 ; DSF-PROGRAMMES, complément du 21/12/2026) — répétition et jours par palier : écriture des jours dans la case,
 * héritage de Réf., planification datée (créneaux par palier, passé inchangé).
 */
const labels = { all: "Tous", count: (n: number) => `${n} j` };
const WIDTH = 44;
const weekly: RoutineRepetition = { unit: "WEEK", every: 1, weekdays: [1, 3, 5], end: { kind: "UNTIL", date: "2030-11-03" } };

describe("D-713 — écriture des jours dans la case", () => {
  it("lettres collées, Ma et Me : « LMeV »", () => {
    expect(formatCompactWeekdays([1, 3, 5], WIDTH, labels)).toBe("LMeV");
  });
  it("trois jours consécutifs ou plus : première et dernière lettre — « L-S », « L-MeV »", () => {
    expect(formatCompactWeekdays([1, 2, 3, 4, 5, 6], WIDTH, labels)).toBe("L-S");
    expect(formatCompactWeekdays([1, 2, 3, 5], WIDTH, labels)).toBe("L-MeV");
  });
  it("sans plage, lettres collées quand elles tiennent : « MaMeVS »", () => {
    expect(formatCompactWeekdays([2, 3, 5, 6], 56, labels)).toBe("MaMeVS");
  });
  it("aucune forme ne tient : le nombre de jours « 4 j »", () => {
    expect(formatCompactWeekdays([2, 3, 5, 6], WIDTH, labels)).toBe("4 j");
    expect(formatCompactWeekdays([1, 3, 5, 6], 30, labels)).toBe("4 j");
  });
  it("les sept jours : « Tous »", () => {
    expect(formatCompactWeekdays([1, 2, 3, 4, 5, 6, 7], WIDTH, labels)).toBe("Tous");
  });
  it("répétition abrégée : « 1 sem. », « 10 j »", () => {
    const short = { weeks: (n: number) => `${n} sem.`, days: (n: number) => `${n} j` };
    expect(formatCompactRepetition({ unit: "WEEK", every: 1 }, short)).toBe("1 sem.");
    expect(formatCompactRepetition({ unit: "DAY", every: 10 }, short)).toBe("10 j");
  });
});

describe("D-713 — un palier sans valeur propre reprend Réf.", () => {
  it("rien de propre : Réf. ; répétition propre : jours de Réf. ; jours propres : répétition de Réf. ; en jours : aucun jour (« — »)", () => {
    expect(effectivePlanning({}, weekly, 1)).toEqual({ unit: "WEEK", every: 1, weekdays: [1, 3, 5] });
    expect(effectivePlanning({ repetition: { unit: "WEEK", every: 2 } }, weekly, 1)).toEqual({ unit: "WEEK", every: 2, weekdays: [1, 3, 5] });
    expect(effectivePlanning({ weekdays: [2, 4] }, weekly, 1)).toEqual({ unit: "WEEK", every: 1, weekdays: [2, 4] });
    expect(effectivePlanning({ repetition: { unit: "DAY", every: 10 }, weekdays: [2, 4] }, weekly, 1)).toEqual({ unit: "DAY", every: 10, weekdays: [] });
    expect(effectivePlanning({}, null, 1)).toBeNull();
  });
  it("[À CLARIFIER] flèches : plus de jours ou période plus courte = ▲ ; égalité : aucune marque", () => {
    const base = { unit: "WEEK" as const, every: 1, weekdays: [1, 3, 5] as const };
    expect(weekdaysTrend(base, { ...base, weekdays: [1, 2, 3, 5] })).toBe("UP");
    expect(weekdaysTrend(base, { ...base, weekdays: [2, 4, 6] })).toBeNull();
    expect(repetitionTrend(base, { ...base, every: 2 })).toBe("DOWN");
    expect(repetitionTrend({ ...base, unit: "DAY", every: 10, weekdays: [] }, base)).toBe("UP");
  });
});

describe("D-713 — planification datée", () => {
  it("recalcul : tranches passées gardées, coupure à aujourd'hui, tranches identiques fusionnées, Réf. seule non écrite", () => {
    expect(mergeLevelSchedule([], [{ from: "2030-10-10" }], "2030-10-10")).toEqual([]);
    const stored = [{ from: "2030-10-01", weekdays: [2, 4] as const }];
    expect(mergeLevelSchedule(stored, [{ from: "2030-10-10", weekdays: [2, 4] }], "2030-10-10")).toEqual(stored);
    expect(mergeLevelSchedule(stored, [{ from: "2030-10-10", weekdays: [1] }, { from: "2030-10-20", weekdays: [1] }], "2030-10-10")).toEqual([...stored, { from: "2030-10-10", weekdays: [1] }]);
    // Une tranche future remplacée : seule la partie passée reste.
    expect(mergeLevelSchedule([...stored, { from: "2030-10-15", unit: "DAY", every: 2 }], [{ from: "2030-10-10" }], "2030-10-10")).toEqual([...stored, { from: "2030-10-10" }]);
  });

  const routine = (patch: Partial<Routine> = {}): Routine => ({
    id: "r",
    name: "Force",
    startDate: "2030-10-07",
    time: "08:00",
    repetition: weekly,
    entries: [{ id: "e", sessionId: "s", frequency: EVERY_TIME }],
    exclusions: [],
    reminderMinutes: null,
    createdAt: "2030-10-01T00:00:00.000Z",
    updatedAt: "2030-10-01T00:00:00.000Z",
    ...patch,
  });
  const dates = (value: Routine) => routineOccurrences(value).map((occurrence) => occurrence.date);

  it("créneaux de chaque tranche ; avant la première, planification de la routine ; tranche égale à Réf. : créneaux inchangés", () => {
    const plain = dates(routine());
    expect(dates(routine({ levelSchedule: [{ from: "2030-10-14" }] }))).toEqual(plain);
    const scheduled = dates(routine({ levelSchedule: [{ from: "2030-10-14", weekdays: [2, 4] }, { from: "2030-10-28", unit: "DAY", every: 3 }] }));
    expect(scheduled.filter((date) => date < "2030-10-14")).toEqual(["2030-10-07", "2030-10-09", "2030-10-11"]);
    expect(scheduled.filter((date) => date >= "2030-10-14" && date < "2030-10-28")).toEqual(["2030-10-15", "2030-10-17", "2030-10-22", "2030-10-24"]);
    expect(scheduled.filter((date) => date >= "2030-10-28")).toEqual(["2030-10-28", "2030-10-31", "2030-11-03"]);
  });
});
