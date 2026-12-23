import { describe, expect, it } from "@jest/globals";

import type { LocalDate } from "@/domain/planning/Routine";
import { routinePhaseTotal, type PlanCount } from "@/features/programs/programPlanModel";

/**
 * Carte de la routine, ligne « Planning » (Hermann, 13/12/2026) : total de séances de la routine sur la phase en cours ; avant le début,
 * la première phase où la routine a des séances (choix de Hermann du 13/12/2026).
 */

const PHASES = [
  { id: "A", bandStart: "2030-09-01", bandEnd: "2030-09-14" },
  { id: "B", bandStart: "2030-09-17", bandEnd: "2030-09-30" },
  { id: "C", bandStart: "2030-10-01", bandEnd: "2030-10-14" },
];

function model(marks: Readonly<Record<string, readonly LocalDate[]>>) {
  return {
    count: (from: LocalDate, to: LocalDate, routineId?: string): PlanCount => {
      const planned = (marks[routineId ?? ""] ?? []).filter((day) => day >= from && day <= to).length;
      return { planned, done: 0, plannedSeconds: 0, doneSeconds: 0, nature: "EXACT" } as PlanCount;
    },
  };
}

const m = model({ r: ["2030-09-20", "2030-09-24", "2030-10-02", "2030-10-05", "2030-10-09"] });

describe("total de la routine sur la phase", () => {
  it("phase en cours : celle d'aujourd'hui, même sans séance de la routine", () => {
    expect(routinePhaseTotal(m, PHASES, "r", "2030-10-03")).toEqual({ phaseId: "C", count: 3 });
    expect(routinePhaseTotal(m, PHASES, "r", "2030-09-05")).toEqual({ phaseId: "A", count: 0 });
  });

  it("avant le début : la première phase où la routine a des séances ; sinon la première", () => {
    expect(routinePhaseTotal(m, PHASES, "r", "2030-08-10")).toEqual({ phaseId: "B", count: 2 });
    expect(routinePhaseTotal(m, PHASES, "autre", "2030-08-10")).toEqual({ phaseId: "A", count: 0 });
  });

  it("après la fin : la dernière phase où la routine a des séances ; repos inséré entre deux phases : la phase qui suit", () => {
    expect(routinePhaseTotal(m, PHASES, "r", "2030-11-01")).toEqual({ phaseId: "C", count: 3 });
    expect(routinePhaseTotal(m, PHASES, "r", "2030-09-15")).toEqual({ phaseId: "B", count: 2 });
  });

  it("aucune phase datée : pas de total", () => {
    expect(routinePhaseTotal(m, [{ id: "A", bandStart: null, bandEnd: null }], "r", "2030-09-05")).toBeNull();
  });
});
