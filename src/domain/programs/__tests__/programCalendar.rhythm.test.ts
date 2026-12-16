import { describe, expect, it } from "@jest/globals";

import { restWithFirstDate, setRests } from "../phaseMutations";
import { computeProgramCalendar, restForNewStart, settingForNewStart, type ProgramCalendar } from "../programCalendar";
import { initialCalendarSetting, parseCalendarSetting, restRhythm, serializeCalendarSetting, validateCalendarSetting, type CalendarSetting, type LegacyRestInput as RestSetting, normalizeCalendarSetting, type CalendarSettingInput } from "../ProgramStructure";

/**
 * D-690 mis à jour (Hermann, 12/12/2026) — repos calés sur les périodes (RP-2) : fin de période, r derniers jours de chaque N-ième
 * période ; début de période, r premiers jours ; premier repos dans la N-ième période. Début du programme : mardi 15/09/2026.
 */

const START = "2026-09-15";

function setting(rest: RestSetting | null, partial: Partial<CalendarSettingInput> = {}): CalendarSetting {
  return normalizeCalendarSetting({ ...initialCalendarSetting(42), rest, ...partial });
}

function calendar(value: CalendarSetting, start = START): ProgramCalendar {
  return computeProgramCalendar([{ effectiveFrom: start, anchorDate: start, setting: value }]);
}

function rests(value: ProgramCalendar): string[] {
  return value.days.filter((day) => day.rest).map((day) => day.date);
}

const END_1: RestSetting = { durationDays: 2, cadenceDays: 10, rhythm: "PERIOD_END", everyPeriods: 1 };
const START_1: RestSetting = { ...END_1, rhythm: "PERIOD_START" };

describe("RP-2 — glissant, intégré", () => {
  it("fin de période, N = 1 : 2 derniers jours de chaque période de 7 jours ; la fin ne change pas", () => {
    const value = calendar(setting(END_1));
    expect(rests(value)).toEqual(["2026-09-20", "2026-09-21", "2026-09-27", "2026-09-28", "2026-10-04", "2026-10-05", "2026-10-11", "2026-10-12", "2026-10-18", "2026-10-19", "2026-10-25", "2026-10-26"]);
    expect(value.end).toBe("2026-10-26");
  });

  it("fin de période, N = 2 : premier repos dans la 2e période, puis toutes les 2 périodes", () => {
    expect(rests(calendar(setting({ ...END_1, everyPeriods: 2 })))).toEqual(["2026-09-27", "2026-09-28", "2026-10-11", "2026-10-12", "2026-10-25", "2026-10-26"]);
  });

  it("début de période, N = 1 et N = 2 : 2 premiers jours de chaque (N-ième) période", () => {
    expect(rests(calendar(setting(START_1)))).toEqual(["2026-09-15", "2026-09-16", "2026-09-22", "2026-09-23", "2026-09-29", "2026-09-30", "2026-10-06", "2026-10-07", "2026-10-13", "2026-10-14", "2026-10-20", "2026-10-21"]);
    expect(rests(calendar(setting({ ...START_1, everyPeriods: 2 })))).toEqual(["2026-09-22", "2026-09-23", "2026-10-06", "2026-10-07", "2026-10-20", "2026-10-21"]);
  });

  it("changement de durée de la période : les repos suivent (périodes de 5 jours)", () => {
    expect(rests(calendar(setting(END_1, { periodDays: 5 }))).slice(0, 4)).toEqual(["2026-09-18", "2026-09-19", "2026-09-23", "2026-09-24"]);
  });

  it("dernier repos : seuls les repos qui commencent au plus tard ce jour-là", () => {
    expect(rests(calendar(setting({ ...END_1, lastDate: "2026-10-04" })))).toEqual(["2026-09-20", "2026-09-21", "2026-09-27", "2026-09-28", "2026-10-04", "2026-10-05"]);
  });
});

describe("RP-2 — calendaire (CP-1 : semaines de l'appareil depuis celle du début)", () => {
  it("changement de type de période : fin de période = samedi et dimanche de chaque semaine", () => {
    const value = calendar(setting(END_1, { periodMode: "CALENDAR" }));
    expect(rests(value)).toEqual(["2026-09-19", "2026-09-20", "2026-09-26", "2026-09-27", "2026-10-03", "2026-10-04", "2026-10-10", "2026-10-11", "2026-10-17", "2026-10-18", "2026-10-24", "2026-10-25"]);
    expect(value.end).toBe("2026-10-26");
  });

  it("début de période : lundi et mardi ; le lundi de la première semaine, avant le début, n'est pas placé", () => {
    expect(rests(calendar(setting(START_1, { periodMode: "CALENDAR" }))).slice(0, 5)).toEqual(["2026-09-15", "2026-09-21", "2026-09-22", "2026-09-28", "2026-09-29"]);
  });

  it("fin de période toutes les 2 semaines", () => {
    expect(rests(calendar(setting({ ...END_1, everyPeriods: 2 }, { periodMode: "CALENDAR" })))).toEqual(["2026-09-26", "2026-09-27", "2026-10-10", "2026-10-11", "2026-10-24", "2026-10-25"]);
  });
});

describe("RP-2 — inséré", () => {
  it("fin de période : 2 jours ajoutés après chaque période de 7 jours actifs ; aucun repos après le dernier jour actif ; la fin recule", () => {
    const value = calendar(setting(END_1, { restMode: "INSERTED" }));
    expect(rests(value)).toEqual(["2026-09-22", "2026-09-23", "2026-10-01", "2026-10-02", "2026-10-10", "2026-10-11", "2026-10-19", "2026-10-20", "2026-10-28", "2026-10-29"]);
    expect(value.activeDays).toBe(42);
    expect(value.end).toBe("2026-11-05");
  });

  it("début de période : 2 jours ajoutés avant les 7 jours actifs de chaque période ; la fin recule", () => {
    const value = calendar(setting(START_1, { restMode: "INSERTED" }));
    expect(rests(value).slice(0, 6)).toEqual(["2026-09-15", "2026-09-16", "2026-09-24", "2026-09-25", "2026-10-03", "2026-10-04"]);
    expect(value.activeDays).toBe(42);
    expect(rests(calendar(setting({ ...START_1, everyPeriods: 2 }, { restMode: "INSERTED" }))).slice(0, 4)).toEqual(["2026-09-22", "2026-09-23", "2026-10-08", "2026-10-09"]);
  });

  it("fin de période, N = 2 et dernier repos", () => {
    expect(rests(calendar(setting({ ...END_1, everyPeriods: 2, lastDate: "2026-10-01" }, { restMode: "INSERTED" })))).toEqual(["2026-09-29", "2026-09-30"]);
  });
});

describe("RP-1, RP-4 — validation, données", () => {
  it("repos plus long que la période refusé ; N entier ≥ 1 ; début de période inséré accepté (12/12/2026)", () => {
    expect(validateCalendarSetting(setting(START_1, { restMode: "INSERTED" }), false)).toEqual([]);
    expect(validateCalendarSetting(setting({ ...END_1, durationDays: 7, cadenceDays: 10 }), false)).toEqual(["REST_LONGER_THAN_PERIOD"]);
    expect(validateCalendarSetting(setting({ ...END_1, everyPeriods: 0 }), false)).toEqual(["REST_INVALID"]);
    expect(validateCalendarSetting(setting({ ...END_1, durationDays: 12 }, { periodDays: 14 }), false)).toEqual([]);
    // CP-3 : calendaire, inséré, rythme de période — semaines entières exigées (D-632) et repos < 7 jours.
    expect(validateCalendarSetting(setting(END_1, { periodMode: "CALENDAR", restMode: "INSERTED" }), false)).toEqual(["REST_INSERTED_CALENDAR_NOT_WEEKS"]);
    // Personnalisé : la durée reste bornée par la récurrence, pas par la période.
    expect(validateCalendarSetting(setting({ durationDays: 8, cadenceDays: 14, firstDate: "2026-09-20" }), false)).toEqual([]);
  });

  it("nouveau début : un rythme de période n'a rien à recaler, les repos suivent les périodes", () => {
    expect(restForNewStart(END_1, START, "2026-09-17")).toBe(END_1);
    const moved = settingForNewStart(setting(END_1), "2026-09-17", "2026-10-26", false, START);
    expect(rests(calendar(moved, "2026-09-17")).slice(0, 2)).toEqual(["2026-09-22", "2026-09-23"]);
  });

  it("aucune date du premier repos posée en rythme de période ; une date personnalisée est conservée (CP-4)", () => {
    expect(restWithFirstDate(null, END_1, START)).toEqual(END_1);
    expect(restWithFirstDate(null, { ...END_1, firstDate: "2026-09-18" }, START).firstDate).toBe("2026-09-18");
  });

  it("lecture et écriture ; rythme absent = personnalisé (RP-7)", () => {
    const value = setting({ ...END_1, everyPeriods: 3 });
    expect(parseCalendarSetting(serializeCalendarSetting(value))).toEqual(value);
    expect(restRhythm({ durationDays: 2, cadenceDays: 10 })).toBe("CUSTOM");
  });
});

describe("premier repos d'un rythme de période (recette du 16/12/2026, option A)", () => {
  const WEEKLY = { periodMode: "CALENDAR" as const };

  it("début de semaine, premier repos un mercredi : le lundi et le mardi de la semaine suivante, puis chaque semaine", () => {
    expect(rests(calendar(setting({ ...START_1, periodFirstDate: "2026-09-23" }, WEEKLY))).slice(0, 4)).toEqual(["2026-09-28", "2026-09-29", "2026-10-05", "2026-10-06"]);
  });

  it("fin de semaine, premier repos un mercredi : le samedi et le dimanche de la même semaine", () => {
    expect(rests(calendar(setting({ ...END_1, periodFirstDate: "2026-09-23" }, WEEKLY))).slice(0, 4)).toEqual(["2026-09-26", "2026-09-27", "2026-10-03", "2026-10-04"]);
  });

  it("toutes les 2 semaines : compté depuis le premier repos (option A), pas depuis le début du programme", () => {
    expect(rests(calendar(setting({ ...END_1, everyPeriods: 2, periodFirstDate: "2026-09-30" }, WEEKLY)))).toEqual(["2026-10-03", "2026-10-04", "2026-10-17", "2026-10-18"]);
    // Sans premier repos : grille depuis le début (inchangé).
    expect(rests(calendar(setting({ ...END_1, everyPeriods: 2 }, WEEKLY)))).toEqual(["2026-09-26", "2026-09-27", "2026-10-10", "2026-10-11", "2026-10-24", "2026-10-25"]);
  });

  it("glissant, inséré en début de période : premier début de période à partir du premier repos", () => {
    expect(rests(calendar(setting({ ...START_1, periodFirstDate: "2026-09-17" }, { restMode: "INSERTED" }))).slice(0, 4)).toEqual(["2026-09-22", "2026-09-23", "2026-10-01", "2026-10-02"]);
  });

  it("à une échéance : « Début de B » — la série suit la phase", () => {
    const phases = [
      { id: "A", periods: 3, adjustDays: 0 },
      { id: "B", periods: 3, adjustDays: 0 },
    ];
    expect(rests(calendar(setting({ ...END_1, periodFirstMilestone: { kind: "PHASE_START", phaseId: "B" } }, { ...WEEKLY, phases })))).toEqual([
      "2026-10-10",
      "2026-10-11",
      "2026-10-17",
      "2026-10-18",
      "2026-10-24",
      "2026-10-25",
    ]);
  });

  it("aucun créneau entre le premier et le dernier repos : refusé (REST_NO_OCCURRENCE) ; données relues à l'identique", () => {
    const bounded = setting({ ...END_1, periodFirstDate: "2026-09-23", lastDate: "2026-09-25" }, WEEKLY);
    expect(setRests(bounded, bounded.rests, false, START)).toMatchObject({ status: "REFUSED", issues: ["REST_NO_OCCURRENCE"] });
    const fine = setting({ ...END_1, periodFirstDate: "2026-09-23", lastDate: "2026-09-27" }, WEEKLY);
    expect(setRests(fine, fine.rests, false, START).status).toBe("OK");
    const milestone = setting({ ...END_1, periodFirstMilestone: { kind: "PHASE_START", phaseId: "A" } }, WEEKLY);
    expect(parseCalendarSetting(serializeCalendarSetting(fine)).rests[0]).toMatchObject({ periodFirstDate: "2026-09-23" });
    expect(parseCalendarSetting(serializeCalendarSetting(milestone)).rests[0]).toMatchObject({ periodFirstMilestone: { kind: "PHASE_START", phaseId: "A" } });
  });
});
