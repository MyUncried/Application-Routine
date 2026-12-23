import { describe, expect, it } from "@jest/globals";
import { removePhase } from "../phaseMutations";
import { computeProgramCalendar, restConflicts, type ProgramCalendar } from "../programCalendar";
import {
  initialCalendarSetting,
  normalizeCalendarSetting,
  parseCalendarSetting,
  serializeCalendarSetting,
  validateCalendarSetting,
  type CalendarSetting,
  type RestSetting,
} from "../ProgramStructure";

/**
 * D-702 (Hermann, 15/12/2026 : « autoriser de définir plusieurs repos pour un programme, maintenant qu'ils peuvent être bornés par
 * phase ») — modèle et calcul : union des repos, placement propre à chaque repos, repos inséré qui décale la suite (repos périodiques
 * compris), repos unique, recoupements, données existantes.
 */

const START = "2026-09-15"; // mardi

function setting(rests: readonly RestSetting[], partial: Partial<CalendarSetting> = {}): CalendarSetting {
  return { ...initialCalendarSetting(28), rests, ...partial };
}

function calendar(value: CalendarSetting): ProgramCalendar {
  return computeProgramCalendar([{ effectiveFrom: START, anchorDate: START, setting: value }]);
}

const restDays = (value: ProgramCalendar) => value.days.filter((day) => day.rest).map((day) => day.date);

const custom = (id: string, firstDate: string, patch: Partial<RestSetting> = {}): RestSetting => ({ id, mode: "INTEGRATED", durationDays: 2, cadenceDays: 7, rhythm: "CUSTOM", firstDate, ...patch });
const once = (id: string, firstDate: string, patch: Partial<RestSetting> = {}): RestSetting => ({ id, mode: "INTEGRATED", once: true, durationDays: 2, cadenceDays: 7, firstDate, ...patch });
const periodEnd: RestSetting = { id: "p", mode: "INTEGRATED", durationDays: 2, cadenceDays: 10, rhythm: "PERIOD_END", everyPeriods: 1 };

describe("D-702 — plusieurs repos", () => {
  it("union des repos de la liste ; chaque jour porte son repos", () => {
    const value = calendar(setting([custom("a", "2026-09-20", { lastDate: "2026-09-27" }), custom("b", "2026-10-04")]));
    expect(restDays(value)).toEqual(["2026-09-20", "2026-09-21", "2026-09-27", "2026-09-28", "2026-10-04", "2026-10-05", "2026-10-11", "2026-10-12"]);
    expect(value.days.find((day) => day.date === "2026-09-27")?.restId).toBe("a");
    expect(value.days.find((day) => day.date === "2026-10-04")?.restId).toBe("b");
    expect(value.end).toBe("2026-10-12");
  });

  it("placement par repos : seul le repos inséré recule la fin", () => {
    const integrated = calendar(setting([custom("a", "2026-09-20")]));
    expect(integrated.end).toBe("2026-10-12");
    const mixed = calendar(setting([custom("a", "2026-09-20"), once("b", "2026-10-01", { mode: "INSERTED", durationDays: 3 })]));
    expect(mixed.end).toBe("2026-10-15");
    expect(mixed.days.filter((day) => day.restMode === "INSERTED").map((day) => day.date)).toEqual(["2026-10-01", "2026-10-02", "2026-10-03"]);
    expect(mixed.days.filter((day) => day.restMode === "INTEGRATED").length).toBe(8);
  });

  it("un repos inséré décale la suite du programme, repos périodiques suivants compris", () => {
    const alone = calendar(setting([periodEnd]));
    expect(restDays(alone).slice(0, 2)).toEqual(["2026-09-20", "2026-09-21"]);
    const shifted = calendar(setting([once("u", "2026-09-17", { mode: "INSERTED" }), periodEnd]));
    expect(restDays(shifted).slice(0, 4)).toEqual(["2026-09-17", "2026-09-18", "2026-09-22", "2026-09-23"]);
    expect(shifted.end).toBe("2026-10-14");
  });

  it("repos unique : ses jours depuis sa date, une seule fois ; en hebdomadaire, inséré par semaines entières", () => {
    expect(restDays(calendar(setting([once("u", "2026-09-24", { durationDays: 3 })])))).toEqual(["2026-09-24", "2026-09-25", "2026-09-26"]);
    const weekly = setting([once("u", "2026-09-21", { mode: "INSERTED", durationDays: 3 })], { periodMode: "CALENDAR" });
    expect(validateCalendarSetting(weekly, false)).toContain("REST_INSERTED_CALENDAR_NOT_WEEKS");
    expect(validateCalendarSetting(setting([once("u", "2026-09-21", { durationDays: 7, mode: "INSERTED" })], { periodMode: "CALENDAR" }), false)).toEqual([]);
    expect(validateCalendarSetting(setting([{ ...once("u", "2026-09-21"), firstDate: undefined } as unknown as RestSetting]), false)).toContain("REST_INVALID");
  });

  it("pas de recoupement : plages de deux repos périodiques ; repos unique sur un jour d'un autre repos", () => {
    const a = custom("a", "2026-09-20", { lastDate: "2026-10-04" });
    const overlapping = setting([a, custom("b", "2026-09-27")]);
    expect([...restConflicts(overlapping, calendar(overlapping))].sort()).toEqual(["a", "b"]);
    const after = setting([a, custom("b", "2026-10-11")]);
    expect(restConflicts(after, calendar(after)).size).toBe(0);
    const onRest = setting([a, once("u", "2026-09-27")]);
    expect([...restConflicts(onRest, calendar(onRest))].sort()).toEqual(["a", "u"]);
    // Dans une période qui a déjà des repos, mais sur aucun de leurs jours : permis.
    const between = setting([a, once("u", "2026-09-23")]);
    expect(restConflicts(between, calendar(between)).size).toBe(0);
  });

  it("Hermann, 16/12/2026 (choix A, « Par jours ») : deux repos périodiques sur toute la durée permis s'ils n'ont aucun jour commun", () => {
    const start: RestSetting = { id: "s", mode: "INTEGRATED", durationDays: 2, cadenceDays: 7, rhythm: "PERIOD_START", everyPeriods: 2 };
    const end: RestSetting = { id: "e", mode: "INTEGRATED", durationDays: 1, cadenceDays: 7, rhythm: "PERIOD_END", everyPeriods: 1 };
    const disjoint = setting([start, end], { periodDays: 7 });
    expect(restConflicts(disjoint, calendar(disjoint)).size).toBe(0);
    const sameDays = setting([start, { ...end, rhythm: "PERIOD_START" }], { periodDays: 7 });
    expect([...restConflicts(sameDays, calendar(sameDays))].sort()).toEqual(["e", "s"]);
  });

  it("données existantes : le repos actuel devient le premier de la liste (lecture de l'ancienne forme)", () => {
    const legacy = JSON.stringify({ ...initialCalendarSetting(28), rests: undefined, rest: { durationDays: 2, cadenceDays: 10, rhythm: "CUSTOM", firstDate: "2026-09-23" }, restMode: "INSERTED" });
    const read = parseCalendarSetting(legacy);
    expect(read.rests).toEqual([{ id: "rest-1", mode: "INSERTED", durationDays: 2, cadenceDays: 10, rhythm: "CUSTOM", firstDate: "2026-09-23" }]);
    expect(normalizeCalendarSetting({ ...initialCalendarSetting(28), rest: null, restMode: "INTEGRATED" }).rests).toEqual([]);
    const value = setting([custom("a", "2026-09-20"), once("u", "2026-10-01", { mode: "INSERTED" })]);
    expect(parseCalendarSetting(serializeCalendarSetting(value))).toEqual(value);
  });
});

describe("D-702 — phase supprimée : un repos borné par son échéance se recale sur l'échéance restante la plus proche", () => {
  it("début et fin de la phase supprimée → échéances les plus proches (bande de l'héritière agrandie)", () => {
    const phases = [
      { id: "a", periods: 2, adjustDays: 0 },
      { id: "b", periods: 1, adjustDays: 0 },
      { id: "c", periods: 3, adjustDays: 0 },
    ];
    const rest: RestSetting = { ...custom("r", "2026-09-29"), firstMilestone: { kind: "PHASE_START", phaseId: "b" }, lastMilestone: { kind: "PHASE_END", phaseId: "b" } };
    const value = setting([rest], { prescribedDays: 42, phases });
    const result = removePhase(value, "b", { calendar: calendar(value), today: "2026-09-01", endFixed: false });
    if (result.status !== "OK") throw new Error(result.status);
    // b (29 sept. – 5 oct.) rejoint a (15 – 28 sept.) : début de b → début de c (6 oct., à 7 jours) plutôt que début de a (à 14) ;
    // fin de b → fin de a, agrandie jusqu'au 5 oct. (même date).
    expect(result.setting.rests[0]).toMatchObject({ firstMilestone: { kind: "PHASE_START", phaseId: "c" }, lastMilestone: { kind: "PHASE_END", phaseId: "a" } });
  });
});
