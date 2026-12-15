import { describe, expect, it } from "@jest/globals";

import { addDays } from "@/domain/planning/Routine";

import { addPhase, changePeriodMode, currentPeriods, removePhase, resizePhase, setRests, terminatePhase, type MutationContext } from "../phaseMutations";
import { computeProgramCalendar, withNewVersion } from "../programCalendar";
import { FIRST_PHASE_ID, initialCalendarSetting, validateCalendarSetting, type CalendarSetting } from "../ProgramStructure";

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
  it("P-1 : un nouveau programme a une phase sans nom, valide seule", () => {
    const setting = initialCalendarSetting(35);
    expect(setting.phases).toEqual([{ id: FIRST_PHASE_ID, periods: 5, adjustDays: 0 }]);
    expect(validateCalendarSetting(setting, false)).toEqual([]);
    expect(validateCalendarSetting({ ...setting, phases: [] }, false)).toEqual(["PHASES_EMPTY"]);
  });

  it("P-4 : le premier « + » coupe la phase unique au milieu, sur la durée courante — elle garde nom, identité et moitié supérieure ; désactivé sous 2 périodes", () => {
    // Durée enregistrée nominale (1 période) : la coupe suit la durée du programme (5 périodes).
    const sole = { ...initialCalendarSetting(35), phases: [{ id: FIRST_PHASE_ID, name: "Base", periods: 1, adjustDays: 3 }] };
    expect(ok(addPhase(sole, "N")).phases).toEqual([
      { id: FIRST_PHASE_ID, name: "Base", periods: 3, adjustDays: 0 },
      { id: "N", periods: 2, adjustDays: 0 },
    ]);
    expect(ok(addPhase(initialCalendarSetting(35), "N")).phases[0]).not.toHaveProperty("name");
    expect(addPhase(initialCalendarSetting(13), "N")).toEqual({ status: "REFUSED", reason: "PROGRAM_TOO_SHORT" });
  });

  it("P-3 : une seule phase couvre tout le programme, sans dépassement", () => {
    const calendar = computeProgramCalendar([{ effectiveFrom: J(1), anchorDate: J(1), setting: { ...initialCalendarSetting(35), phases: [{ id: FIRST_PHASE_ID, periods: 9, adjustDays: 0 }] } }]);
    expect(calendar.overflow).toBe(0);
    expect(calendar.days.every((day) => day.phaseId === FIRST_PHASE_ID)).toBe(true);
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

  it("P-5 : deux phases — la restante couvre tout le programme et garde son nom ; la phase unique ne se supprime pas", () => {
    const setting = { ...phased([2, 2]), phases: [{ id: "P1", name: "Force", periods: 2, adjustDays: 0 }, { id: "P2", periods: 2, adjustDays: 0 }] };
    const remaining = ok(removePhase(setting, "P2", context(setting, 3)));
    expect(remaining.phases).toEqual([{ id: "P1", name: "Force", periods: 4, adjustDays: 0 }]);
    expect(computeProgramCalendar([{ effectiveFrom: J(1), anchorDate: J(1), setting: remaining }]).days.every((day) => day.phaseId === "P1")).toBe(true);
    const before = { calendar: computeProgramCalendar([{ effectiveFrom: J(1), anchorDate: J(1), setting }]), today: addDays(J(1), -1), endFixed: false };
    expect(ok(removePhase(setting, "P1", before)).phases).toEqual([{ id: "P2", periods: 4, adjustDays: 0 }]);
    expect(removePhase(remaining, "P1", before).status).toBe("REFUSED");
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

  it("dernière phase allongée par la durée du programme (P3) : durée courante, et écart compté depuis elle", () => {
    // Programme de 6 périodes, phases enregistrées 3 + 1 (programme allongé après coup) : la dernière dure 3 périodes.
    const longer = { ...phased([3, 1]), prescribedDays: 42 };
    const ctx = context(longer, 1);
    expect(currentPeriods(longer, ctx.calendar, "P1")).toBe(3);
    expect(currentPeriods(longer, ctx.calendar, "P2")).toBe(3);
    // Roue à 4 : une période de plus que la durée courante, pas trois.
    const pushed = ok(resizePhase(longer, "P2", 4, "MOVE_END", ctx));
    expect(pushed.prescribedDays).toBe(49);
    expect(pushed.phases[1]!.periods).toBe(4);
    expect(resizePhase(longer, "P2", 3, "MOVE_END", ctx)).toEqual({ status: "OK", setting: longer });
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
    expect(setRests(initialCalendarSetting(30), [{ id: "rest-1", mode: "INSERTED", durationDays: 2, cadenceDays: 7 }], true)).toEqual({
      status: "REFUSED",
      reason: "INVALID",
      issues: ["REST_INSERTED_WITH_FIXED_END"],
    });
    expect(setRests(initialCalendarSetting(30), [{ id: "rest-1", mode: "INTEGRATED", durationDays: 2, cadenceDays: 7 }], true).status).toBe("OK");
  });
});
