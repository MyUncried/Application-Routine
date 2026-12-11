import { describe, expect, it } from "@jest/globals";

import { addDays } from "@/domain/planning/Routine";

import { addFirstPhases, addPhase, changePeriodMode, removePhase, resizePhase, setRest, terminatePhase, type MutationContext } from "../phaseMutations";
import { computeProgramCalendar, withNewVersion } from "../programCalendar";
import { initialCalendarSetting, type CalendarSetting } from "../ProgramStructure";

/** Lot 1 des programmes — mutations M1 à M8 (calendrier § 4, D-670, D-669 A01 et A05, P5 à P7). */

const J = (n: number) => addDays("2026-09-14", n - 1); // J1 = lundi 14/09/2026

function phased(periods: readonly number[], extra: Partial<CalendarSetting> = {}): CalendarSetting {
  return {
    ...initialCalendarSetting(periods.reduce((total, value) => total + value, 0) * 7),
    phases: periods.map((value, index) => ({ id: `P${index + 1}`, periods: value, adjustDays: 0 })),
    ...extra,
  };
}

function context(setting: CalendarSetting, today: number, endFixed = false): MutationContext {
  return { calendar: computeProgramCalendar([{ effectiveFrom: J(1), anchorDate: J(1), setting }]), today: J(today), endFixed };
}

function ok(result: ReturnType<typeof addPhase>): CalendarSetting {
  if (result.status !== "OK") throw new Error(`Refusé : ${result.reason}`);
  return result.setting;
}

describe("M1 et M2 (P5, A05)", () => {
  it("M1 : deux phases, la première reçoit la moitié supérieure ; désactivé sous 2 périodes", () => {
    expect(ok(addFirstPhases(initialCalendarSetting(35), ["A", "B"])).phases.map((phase) => phase.periods)).toEqual([3, 2]);
    expect(addFirstPhases(initialCalendarSetting(13), ["A", "B"])).toEqual({ status: "REFUSED", reason: "PROGRAM_TOO_SHORT" });
  });

  it("M2 : la nouvelle phase reçoit la moitié inférieure de la précédente ; désactivé si elle n'a qu'une période", () => {
    expect(ok(addPhase(phased([3, 5]), "C")).phases.map((phase) => phase.periods)).toEqual([3, 3, 2]);
    expect(addPhase(phased([3, 1]), "C")).toEqual({ status: "REFUSED", reason: "PREVIOUS_SINGLE_PERIOD" });
  });
});

describe("M3 à M5 (P6, A10)", () => {
  it("M3 : une phase future rend sa durée à la précédente, ou à la suivante si c'est la première", () => {
    const setting = phased([2, 2, 2]);
    expect(ok(removePhase(setting, "P3", context(setting, 1))).phases.map((phase) => [phase.id, phase.periods])).toEqual([
      ["P1", 2],
      ["P2", 4],
    ]);
    const future = { ...setting, phases: setting.phases };
    // Avant le démarrage (aujourd'hui avant J1), P1 est future.
    const before = { calendar: computeProgramCalendar([{ effectiveFrom: J(1), anchorDate: J(1), setting: future }]), today: addDays(J(1), -1), endFixed: false };
    expect(ok(removePhase(future, "P1", before)).phases.map((phase) => [phase.id, phase.periods])).toEqual([
      ["P2", 4],
      ["P3", 2],
    ]);
  });

  it("M4 : deux phases, retour à « Sans phase »", () => {
    const setting = phased([2, 2]);
    expect(ok(removePhase(setting, "P2", context(setting, 3))).phases).toEqual([]);
  });

  it("M5 : une phase passée ou en cours ne se supprime pas", () => {
    const setting = phased([2, 2, 2]);
    expect(removePhase(setting, "P1", context(setting, 16))).toEqual({ status: "REFUSED", reason: "PHASE_PAST_OR_CURRENT" });
    expect(removePhase(setting, "P2", context(setting, 16))).toEqual({ status: "REFUSED", reason: "PHASE_PAST_OR_CURRENT" });
  });
});

describe("M6 (D-670, D-669 A01)", () => {
  const setting = phased([2, 2, 2]);

  it("allonger en repoussant le programme, ou en réduisant la suivante (fin inchangée)", () => {
    const pushed = ok(resizePhase(setting, "P1", 3, "MOVE_END", context(setting, 3)));
    expect(pushed.prescribedDays).toBe(49);
    const taken = ok(resizePhase(setting, "P1", 3, "ADJUST_NEXT", context(setting, 3)));
    expect(taken.prescribedDays).toBe(42);
    expect(taken.phases.map((phase) => phase.periods)).toEqual([3, 1, 2]);
    expect(resizePhase(setting, "P1", 4, "ADJUST_NEXT", context(setting, 3))).toEqual({ status: "REFUSED", reason: "NEXT_TOO_SHORT" });
  });

  it("échéance ferme : l'option qui déplace la fin est indisponible ; la dernière phase aussi", () => {
    expect(resizePhase(setting, "P1", 3, "MOVE_END", context(setting, 3, true))).toEqual({ status: "REFUSED", reason: "FIXED_END" });
    expect(resizePhase(setting, "P3", 3, "ADJUST_NEXT", context(setting, 3, true))).toEqual({ status: "REFUSED", reason: "FIXED_END" });
    expect(resizePhase(setting, "P1", 3, "ADJUST_NEXT", context(setting, 3, true)).status).toBe("OK");
  });

  it("raccourcir sous la consommation est refusé", () => {
    expect(resizePhase(setting, "P1", 1, "MOVE_END", context(setting, 10))).toEqual({ status: "REFUSED", reason: "BELOW_CONSUMED" });
  });
});

describe("M7 (P7)", () => {
  const setting = phased([2, 2, 2]);

  it("glissant : la phase finit ce soir, la suivante commence demain (fin inchangée par la suivante)", () => {
    const next = ok(terminatePhase(setting, "P1", "ADJUST_NEXT", context(setting, 4)));
    const versions = withNewVersion([{ effectiveFrom: J(1), anchorDate: J(1), setting }], next, J(1), J(4));
    const calendar = computeProgramCalendar(versions);
    expect(calendar.phases[0]!.bandEnd).toBe(J(4));
    expect(calendar.phases[1]!.bandStart).toBe(J(5));
    expect(calendar.end).toBe(J(42));
  });

  it("calendaire : fin de la semaine en cours ; avancer la fin du programme", () => {
    const calendarSetting = { ...setting, periodMode: "CALENDAR" as const };
    const next = ok(terminatePhase(calendarSetting, "P1", "MOVE_END", context(calendarSetting, 3)));
    const calendar = computeProgramCalendar(withNewVersion([{ effectiveFrom: J(1), anchorDate: J(1), setting: calendarSetting }], next, J(1), J(3)));
    expect(calendar.phases[0]!.bandEnd).toBe(J(7));
    expect(calendar.end).toBe(J(35));
  });

  it("refusé pour une phase qui n'est pas en cours ; avancer la fin refusé avec une fin fixe", () => {
    expect(terminatePhase(setting, "P2", "MOVE_END", context(setting, 3))).toEqual({ status: "REFUSED", reason: "NOT_CURRENT_PHASE" });
    expect(terminatePhase(setting, "P1", "MOVE_END", context(setting, 3, true))).toEqual({ status: "REFUSED", reason: "FIXED_END" });
  });
});

describe("M8 et repos", () => {
  it("M8 : refusé dès qu'une occurrence est passée ou commencée", () => {
    expect(changePeriodMode(phased([2, 2]), "CALENDAR", true, false)).toEqual({ status: "REFUSED", reason: "OCCURRENCES_STARTED" });
    expect(ok(changePeriodMode(phased([2, 2]), "CALENDAR", false, false)).periodMode).toBe("CALENDAR");
  });

  it("repos inséré indisponible avec une fin fixe (D-673)", () => {
    expect(setRest(initialCalendarSetting(30), { durationDays: 2, cadenceDays: 7 }, "INSERTED", true)).toEqual({
      status: "REFUSED",
      reason: "INVALID",
      issues: ["REST_INSERTED_WITH_FIXED_END"],
    });
    expect(setRest(initialCalendarSetting(30), { durationDays: 2, cadenceDays: 7 }, "INTEGRATED", true).status).toBe("OK");
  });
});
