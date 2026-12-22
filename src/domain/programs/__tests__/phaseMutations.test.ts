import { describe, expect, it } from "@jest/globals";

import { addDays } from "@/domain/planning/Routine";

import { addPhase, duplicatePhaseNames, changePeriodMode, removalChoices, removePhase, resizePhase, setRests, terminatePhase, type MutationContext, type MutationResult } from "../phaseMutations";
import { computeProgramCalendar, withNewVersion } from "../programCalendar";
import { milestoneDate } from "../programMilestones";
import { FIRST_PHASE_ID, initialCalendarSetting, validateCalendarSetting, type CalendarSetting } from "../ProgramStructure";

/** Lot 1 des programmes — mutations M1 à M8 (calendrier § 4, D-669 A01 et A05, P6, P7) ; D-703 (15/12/2026) : voir aussi phaseDynamics.d703.test.ts. */

const J = (n: number) => addDays("2026-09-14", n - 1); // J1 = lundi 14/09/2026

function phased(periods: readonly number[], extra: Partial<CalendarSetting> = {}): CalendarSetting {
  return {
    ...initialCalendarSetting(periods.reduce((total, value) => total + value, 0) * 7),
    phases: periods.map((value, index) => ({ id: `P${index + 1}`, periods: value, adjustDays: 0 })),
    ...extra,
  };
}

function context(setting: CalendarSetting, today: number, endFixed = false): MutationContext {
  return { calendar: computeProgramCalendar([{ effectiveFrom: J(1), anchorDate: J(1), setting }]), today: J(today), endFixed, anchorDate: J(1) };
}

function ok(result: ReturnType<typeof addPhase>): CalendarSetting {
  if (result.status !== "OK") throw new Error(`Non appliqué : ${result.status}`);
  return result.setting;
}

describe("M1 et M2 (P5, A05)", () => {
  it("P-1 : un nouveau programme a une phase sans nom, valide seule", () => {
    const setting = initialCalendarSetting(35);
    expect(setting.phases).toEqual([{ id: FIRST_PHASE_ID, periods: 5, adjustDays: 0 }]);
    expect(validateCalendarSetting(setting, false)).toEqual([]);
    expect(validateCalendarSetting({ ...setting, phases: [] }, false)).toEqual(["PHASES_EMPTY"]);
  });

  it("D-703 : « + » ajoute une phase de même durée que la précédente, le programme s'allonge [P-4, coupe au milieu — remplacé]", () => {
    const sole = { ...initialCalendarSetting(35), phases: [{ id: FIRST_PHASE_ID, name: "Base", periods: 5, adjustDays: 0 }] };
    const added = ok(addPhase(sole, "N", context(sole, 0)));
    expect(added.phases).toEqual([
      { id: FIRST_PHASE_ID, name: "Base", periods: 5, adjustDays: 0 },
      { id: "N", periods: 5, adjustDays: 0 },
    ]);
    expect(added.prescribedDays).toBe(70);
  });

  it("P-3 : une seule phase couvre tout le programme, sans dépassement", () => {
    const calendar = computeProgramCalendar([{ effectiveFrom: J(1), anchorDate: J(1), setting: { ...initialCalendarSetting(35), phases: [{ id: FIRST_PHASE_ID, periods: 9, adjustDays: 0 }] } }]);
    expect(calendar.overflow).toBe(0);
    expect(calendar.days.every((day) => day.phaseId === FIRST_PHASE_ID)).toBe(true);
  });

  it("D-703 : une phase d'une période s'ajoute derrière une phase d'une période [M2, moitié de la précédente (P5) — remplacé]", () => {
    const setting = phased([3, 1]);
    expect(ok(addPhase(setting, "C", context(setting, 0))).phases.map((phase) => phase.periods)).toEqual([3, 1, 1]);
  });
});

describe("M3 à M5 (P6, A10)", () => {
  // D-703 (Hermann, 18/12/2026 : « une phase supprimée devrait raccourcir la durée du programme »). [M3 : durée rendue à la précédente,
  // ou à la suivante pour la première (P6) ; P-5 : à deux phases, la restante couvre tout le programme — remplacés.]
  const before = (setting: CalendarSetting, endFixed = false): MutationContext => ({
    calendar: computeProgramCalendar([{ effectiveFrom: J(1), anchorDate: J(1), setting }]),
    today: addDays(J(1), -1),
    endFixed,
    anchorDate: J(1),
  });
  const periodsOf = (setting: CalendarSetting) => setting.phases.map((phase) => [phase.id, phase.periods]);

  it("D-703, fin libre : phase du milieu, première, dernière — le programme raccourcit d'autant, aucune autre phase ne s'étend", () => {
    const setting = phased([1, 2, 3]);
    const middle = ok(removePhase(setting, "P2", before(setting)));
    expect([periodsOf(middle), middle.prescribedDays]).toEqual([[["P1", 1], ["P3", 3]], 28]);
    const shortened = computeProgramCalendar([{ effectiveFrom: J(1), anchorDate: J(1), setting: middle }]);
    expect(shortened.end).toBe(J(28));
    // Conséquences conservées : une échéance de routine sur la phase supprimée se replie sur le programme raccourci (D-698).
    expect(milestoneDate({ kind: "PHASE_END", phaseId: "P2" }, shortened)).toBe(J(28));
    expect(milestoneDate({ kind: "PHASE_START", phaseId: "P2" }, shortened)).toBe(J(1));
    const first = ok(removePhase(setting, "P1", before(setting)));
    expect([periodsOf(first), first.prescribedDays]).toEqual([[["P2", 2], ["P3", 3]], 35]);
    const last = ok(removePhase(setting, "P3", before(setting)));
    expect([periodsOf(last), last.prescribedDays]).toEqual([[["P1", 1], ["P2", 2]], 21]);
    // Deux phases : la restante garde sa durée et son nom ; la phase unique ne se supprime pas.
    const two = { ...phased([2, 2]), phases: [{ id: "P1", name: "Force", periods: 2, adjustDays: 0 }, { id: "P2", periods: 2, adjustDays: 0 }] };
    const remaining = ok(removePhase(two, "P2", before(two)));
    expect([remaining.phases, remaining.prescribedDays]).toEqual([[{ id: "P1", name: "Force", periods: 2, adjustDays: 0 }], 14]);
    expect(removePhase(remaining, "P1", before(remaining)).status).toBe("REFUSED");
  });

  it("D-703, fin fixe : allonger la précédente, allonger la suivante, avancer la fin", () => {
    const setting = phased([1, 2, 3]);
    const previous = ok(removePhase(setting, "P2", before(setting, true), "PREVIOUS"));
    expect([periodsOf(previous), previous.prescribedDays]).toEqual([[["P1", 3], ["P3", 3]], 42]);
    const next = ok(removePhase(setting, "P2", before(setting, true), "NEXT"));
    expect([periodsOf(next), next.prescribedDays]).toEqual([[["P1", 1], ["P3", 5]], 42]);
    const end = ok(removePhase(setting, "P2", before(setting, true), "END"));
    expect([periodsOf(end), end.prescribedDays]).toEqual([[["P1", 1], ["P3", 3]], 28]);
  });

  it("D-703, fin fixe : un choix sans objet n'est pas proposé (première : pas de précédente ; dernière : pas de suivante) ; plus d'« Avancer la fin »", () => {
    const setting = phased([1, 2, 3]);
    const choices = (result: MutationResult) => (result.status === "CHOOSE" ? result.options.map((option) => option.choice) : result.status);
    expect(choices(removalChoices(setting, ["P1"], before(setting, true)))).toEqual(["EXTEND_NEXT"]);
    expect(choices(removalChoices(setting, ["P2"], before(setting, true)))).toEqual(["EXTEND_PREVIOUS", "EXTEND_NEXT"]);
    expect(choices(removalChoices(setting, ["P3"], before(setting, true)))).toEqual(["EXTEND_PREVIOUS"]);
    expect(removePhase(setting, "P1", before(setting, true), "PREVIOUS").status).toBe("REFUSED");
  });

  it("M5 : une phase passée ou en cours ne se supprime pas", () => {
    const setting = phased([2, 2, 2]);
    expect(removePhase(setting, "P1", context(setting, 16))).toEqual({ status: "REFUSED", reason: "PHASE_PAST_OR_CURRENT" });
    expect(removePhase(setting, "P2", context(setting, 16))).toEqual({ status: "REFUSED", reason: "PHASE_PAST_OR_CURRENT" });
  });
});

describe("M6 (D-703, D-669 A01) [question « Repousser / Réduire » (D-670) — remplacée]", () => {
  const setting = phased([2, 2, 2]);

  it("fin libre : allonger repousse la fin, sans question", () => {
    const pushed = ok(resizePhase(setting, "P1", 3, context(setting, 3)));
    expect(pushed.prescribedDays).toBe(49);
    expect(pushed.phases.map((phase) => phase.periods)).toEqual([3, 2, 2]);
  });

  it("fin fixe, programme commencé : « Raccourcir <suivante> » seul choix ; au-delà, aucun choix (la fin ne bouge pas, D-703 du 22/12/2026)", () => {
    const taken = resizePhase(setting, "P1", 3, context(setting, 3, true));
    expect(taken.status === "CHOOSE" ? taken.options.map((option) => [option.choice, option.setting.prescribedDays, option.setting.phases.map((phase) => phase.periods)]) : taken).toEqual([
      ["SHORTEN_NEXT", 42, [3, 1, 2]],
    ]);
    expect(resizePhase(setting, "P1", 4, context(setting, 3, true))).toEqual({ status: "REFUSED", reason: "FIXED_END" });
  });

  it("raccourcir sous la consommation est refusé", () => {
    expect(resizePhase(setting, "P1", 1, context(setting, 10))).toEqual({ status: "REFUSED", reason: "BELOW_CONSUMED" });
  });
});

describe("M7 (P7, D-703)", () => {
  const setting = phased([2, 2, 2]);

  it("glissant, fin fixe : la phase finit ce soir, la suivante commence demain et s'allonge (fin inchangée)", () => {
    const next = ok(terminatePhase(setting, "P1", context(setting, 4, true)));
    const versions = withNewVersion([{ effectiveFrom: J(1), anchorDate: J(1), setting }], next, J(1), J(4));
    const calendar = computeProgramCalendar(versions);
    expect(calendar.phases[0]!.bandEnd).toBe(J(4));
    expect(calendar.phases[1]!.bandStart).toBe(J(5));
    expect(calendar.end).toBe(J(42));
  });

  it("calendaire, fin libre : fin de la semaine en cours ; la fin du programme avance", () => {
    const calendarSetting = { ...setting, periodMode: "CALENDAR" as const };
    const next = ok(terminatePhase(calendarSetting, "P1", context(calendarSetting, 3)));
    const calendar = computeProgramCalendar(withNewVersion([{ effectiveFrom: J(1), anchorDate: J(1), setting: calendarSetting }], next, J(1), J(3)));
    expect(calendar.phases[0]!.bandEnd).toBe(J(7));
    expect(calendar.end).toBe(J(35));
  });

  it("refusé pour une phase qui n'est pas en cours", () => {
    expect(terminatePhase(setting, "P2", context(setting, 3))).toEqual({ status: "REFUSED", reason: "NOT_CURRENT_PHASE" });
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

describe("constat c (18/12/2026) — noms de phase en double", () => {
  it("compare sans tenir compte des majuscules ni des espaces en trop ; un nom vide n'est pas comparé", () => {
    const phases = [{ id: "a", name: "Marche" }, { id: "b", name: "  marche " }, { id: "c", name: "Course" }, { id: "d", name: "" }, { id: "e" }, { id: "f", name: "Retour  au calme" }, { id: "g", name: "retour au calme" }];
    expect([...duplicatePhaseNames(phases)].sort()).toEqual(["a", "b", "f", "g"]);
    expect(duplicatePhaseNames([{ id: "a", name: "Marche" }, { id: "c", name: "Course" }]).size).toBe(0);
  });
});
