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
  { start: "2030-08-05", end: "2030-09-08" },
  { start: "2030-09-09", end: "2030-10-06" },
  { start: "2030-10-07", end: "2030-11-03" },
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
    // Le 26e jour (allégée d'un cycle de 4 semaines) tombe dans la charge du cycle 1 allongé.
    expect(dates(routine({ cycleWindow: { start: 25, end: "CYCLE_END" } }))).toEqual(["2030-08-30 18:00", "2030-10-04 18:00", "2030-11-01 18:00"]);
  });

  it("cycle plus court : une position au-delà de sa fin est ramenée à sa dernière date, sans report", () => {
    expect(dates(routine({ cycleWindow: { start: 31, end: "CYCLE_END" } }))).toEqual(["2030-09-05 18:00", "2030-10-06 18:00", "2030-11-03 18:00"]);
  });

  it("répétition hebdomadaire : seulement entre Début et Jusqu'au de chaque cycle ; fin du cycle suivie par chaque cycle", () => {
    const weekly: Routine["repetition"] = { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2030-11-03" } };
    expect(dates(routine({ repetition: weekly, cycleWindow: { start: 7, end: 13 } })).map((value) => value.slice(0, 10))).toEqual(["2030-08-12", "2030-09-16", "2030-10-14"]);
    expect(dates(routine({ repetition: weekly, cycleWindow: { start: 21, end: "CYCLE_END" } })).map((value) => value.slice(0, 10))).toEqual([
      "2030-08-26",
      "2030-09-02",
      "2030-09-30",
      "2030-10-28",
    ]);
  });

  it("rien avant le premier jour de la routine ; sans position, routine continue (inchangée)", () => {
    expect(dates(routine({ startDate: "2030-09-01", cycleWindow: { start: 2, end: "CYCLE_END" } }))).toEqual(["2030-09-11 18:00", "2030-10-09 18:00"]);
    expect(dates(routine({}))).toEqual(["2030-08-05 18:00"]);
  });
});
