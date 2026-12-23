import { describe, expect, it } from "@jest/globals";

import { addDays, EVERY_TIME, type Routine } from "@/domain/planning/Routine";
import { routineOccurrences } from "@/domain/planning/occurrences";

/** D-711 : « Pause : aucun créneau pendant les phases Allégée (Agenda, Journal, frise) » ; séries réduites : créneaux inchangés. */

const J = (n: number) => addDays("2027-01-04", n - 1); // lundi
const lightWeek = Array.from({ length: 7 }, (_, index) => J(22 + index)); // 4ᵉ semaine

function routine(overrides: Partial<Routine> = {}): Routine {
  return {
    id: "r1",
    name: "",
    startDate: J(1),
    time: "08:00",
    repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: J(35) } },
    entries: [{ id: "e1", sessionId: "s1", frequency: EVERY_TIME }],
    exclusions: [],
    reminderMinutes: 30,
    programId: "p1",
    programDeloadDays: lightWeek,
    createdAt: "2027-01-01T00:00:00.000Z",
    updatedAt: "2027-01-01T00:00:00.000Z",
    ...overrides,
  };
}
const dates = (r: Routine) => routineOccurrences(r).map((occurrence) => occurrence.date);

describe("D-711 — créneaux des semaines allégées", () => {
  it("séries réduites : tous les créneaux restent", () => {
    expect(dates(routine({ deload: [{ from: J(1), mode: 50 }] }))).toContain(J(22));
    expect(dates(routine({ deload: [{ from: J(1), mode: 50 }] }))).toHaveLength(10);
  });

  it("Pause : aucun créneau pendant la phase Allégée, les autres semaines inchangées", () => {
    const shown = dates(routine({ deload: [{ from: J(1), mode: "PAUSE" }] }));
    expect(shown.filter((date) => lightWeek.includes(date))).toEqual([]);
    expect(shown).toHaveLength(8);
    expect(shown).toContain(J(29));
  });

  it("Pause choisie après la semaine allégée passée : elle garde ses créneaux (semaines à venir seulement)", () => {
    expect(dates(routine({ deload: [{ from: J(1), mode: 50 }, { from: J(30), mode: "PAUSE" }] }))).toContain(J(22));
  });
});
