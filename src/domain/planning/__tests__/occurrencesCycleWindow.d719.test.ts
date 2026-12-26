import { describe, expect, it } from "@jest/globals";

import { routineOccurrences } from "@/domain/planning/occurrences";
import { EVERY_TIME, type Routine } from "@/domain/planning/Routine";

/**
 * D-719, position dans le cycle (registre ch. 07, commit cca97c05d ; Hermann, 26/12/2026) : « La position choisie dans le cycle (décalage
 * depuis son début) vaut pour tous les cycles. Si un cycle est plus court (charge allongée ou raccourcie, D-703), une position au-delà de
 * sa fin est ramenée à sa dernière date, sans report sur le cycle suivant. » « Répétition « Aucune » : une seule séance par cycle, à la
 * date et à l'heure de Début, répétée à chaque cycle. »
 */

// Cycle 1 allongé d'une semaine (4 + 1), puis deux cycles de 3 + 1 semaines.
const cycles = [
  { start: "2030-08-05", loadEnd: "2030-09-01", end: "2030-09-08" },
  { start: "2030-09-09", loadEnd: "2030-09-29", end: "2030-10-06" },
  { start: "2030-10-07", loadEnd: "2030-10-27", end: "2030-11-03" },
];

function routine(overrides: Partial<Routine>): Routine {
  return {
    id: "r1",
    name: "Force",
    startDate: "2030-08-05",
    time: "18:00",
    repetition: null,
    entries: [{ id: "e1", sessionId: "s1", frequency: EVERY_TIME }],
    exclusions: [],
    reminderMinutes: null,
    programId: "p1",
    programCycles: cycles,
    createdAt: "2030-01-01T00:00:00.000Z",
    updatedAt: "2030-01-01T00:00:00.000Z",
    ...overrides,
  };
}
const dates = (value: Routine) => routineOccurrences(value).map((occurrence) => `${occurrence.date} ${occurrence.time}`);

describe("D-719 — position dans le cycle", () => {
  it("« Aucune » : une séance par cycle, au même décalage depuis le début de chaque cycle, à l'heure de Début", () => {
    expect(dates(routine({ cycleWindow: { start: 2, end: "CYCLE_END" } }))).toEqual(["2030-08-07 18:00", "2030-09-11 18:00", "2030-10-09 18:00"]);
  });

  it("charge du cycle 1 allongée : les positions restent relatives au début de chaque cycle", () => {
    expect(dates(routine({ cycleWindow: { start: 9, end: "CYCLE_END" } }))).toEqual(["2030-08-14 18:00", "2030-09-18 18:00", "2030-10-16 18:00"]);
  });

  // D-719, commit 9fa706da3 : bornes = la charge du cycle, pas la semaine allégée.
  it("charge plus courte : une position au-delà de sa fin est ramenée à son dernier jour, jamais dans l'allégée ni au cycle suivant", () => {
    expect(dates(routine({ cycleWindow: { start: 25, end: "CYCLE_END" } }))).toEqual(["2030-08-30 18:00", "2030-09-29 18:00", "2030-10-27 18:00"]);
  });

  // D-719, commit 9fa706da3 : « Semaine allégée : ses séances découlent de la même planification (mêmes jours, même heure) » ; « Jusqu'au
  // égal à la fin de la charge suit la fin de chaque charge, même allongée ».
  it("répétition hebdomadaire : entre Début et Jusqu'au dans la charge, puis les mêmes jours dans l'allégée", () => {
    const weekly: Routine["repetition"] = { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2030-11-03" } };
    expect(dates(routine({ repetition: weekly, cycleWindow: { start: 7, end: 13 } })).map((value) => value.slice(0, 10))).toEqual([
      "2030-08-12",
      "2030-09-02",
      "2030-09-16",
      "2030-09-30",
      "2030-10-14",
      "2030-10-28",
    ]);
    expect(dates(routine({ repetition: weekly, cycleWindow: { start: 14, end: "CYCLE_END" } }))).toEqual([
      "2030-08-19 18:00",
      "2030-08-26 18:00",
      "2030-09-02 18:00",
      "2030-09-23 18:00",
      "2030-09-30 18:00",
      "2030-10-21 18:00",
      "2030-10-28 18:00",
    ]);
  });

  it("« Aucune » : aucune séance ajoutée dans l'allégée — une seule séance par cycle", () => {
    expect(dates(routine({ cycleWindow: { start: 20, end: "CYCLE_END" } }))).toEqual(["2030-08-25 18:00", "2030-09-29 18:00", "2030-10-27 18:00"]);
  });

  it("rien avant le premier jour de la routine ; sans position, routine continue (inchangée)", () => {
    expect(dates(routine({ startDate: "2030-09-01", cycleWindow: { start: 2, end: "CYCLE_END" } }))).toEqual(["2030-09-11 18:00", "2030-10-09 18:00"]);
    expect(dates(routine({}))).toEqual(["2030-08-05 18:00"]);
  });
});
