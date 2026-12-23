import { describe, expect, it } from "@jest/globals";

import { restWithFirstDate } from "../phaseMutations";
import { computeProgramCalendar, defaultFirstRest, restForNewStart, settingForNewStart, type ProgramCalendar } from "../programCalendar";
import { initialCalendarSetting, parseCalendarSetting, serializeCalendarSetting, validateCalendarSetting, type CalendarSetting, type LegacyRestInput as RestSetting, normalizeCalendarSetting, type CalendarSettingInput } from "../ProgramStructure";

/**
 * D-690 (Hermann, 12/12/2026) — repos calés sur la date du premier repos F ; date du dernier repos facultative et ferme.
 * Règle : le k-ième repos (k ≥ 0) occupe F + k·c à F + k·c + r − 1 ; F par défaut S + c − r.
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

const REST: RestSetting = { durationDays: 2, cadenceDays: 10 };

describe("D-690 — date du premier repos F", () => {
  it("par défaut : S + c − r, placement identique à la règle du lot 1 (E1)", () => {
    expect(defaultFirstRest(REST, START)).toBe("2026-09-23");
    const legacy = calendar(setting(REST));
    const withDefault = calendar(setting({ ...REST, firstDate: "2026-09-23" }));
    expect(rests(withDefault)).toEqual(["2026-09-23", "2026-09-24", "2026-10-03", "2026-10-04", "2026-10-13", "2026-10-14", "2026-10-23", "2026-10-24"]);
    expect(rests(withDefault)).toEqual(rests(legacy));
  });

  it("choisi : la série part de F, tous les c jours ; aucun repos avant F", () => {
    const value = calendar(setting({ ...REST, firstDate: "2026-09-18" }));
    expect(rests(value)).toEqual(["2026-09-18", "2026-09-19", "2026-09-28", "2026-09-29", "2026-10-08", "2026-10-09", "2026-10-18", "2026-10-19"]);
    expect(value.end).toBe("2026-10-26");
  });

  it("intégré : un repos qui dépasse la fin est tronqué (P2) ; inséré : la fin recule des jours de repos", () => {
    const integrated = calendar(setting({ ...REST, firstDate: "2026-10-26" }));
    expect(rests(integrated)).toEqual(["2026-10-26"]);
    expect(integrated.end).toBe("2026-10-26");
    const inserted = calendar(setting({ ...REST, firstDate: "2026-09-18" }, { restMode: "INSERTED" }));
    // 42 jours d'entraînement ; repos 18-19 sept., 28-29 sept., 8-9 oct., 18-19 oct., 28-29 oct. → fin le 5 nov.
    expect(inserted.activeDays).toBe(42);
    expect(rests(inserted)).toEqual(["2026-09-18", "2026-09-19", "2026-09-28", "2026-09-29", "2026-10-08", "2026-10-09", "2026-10-18", "2026-10-19", "2026-10-28", "2026-10-29"]);
    expect(inserted.end).toBe("2026-11-05");
  });

  it("calendaire : repos calés sur F, quelle que soit la semaine du début ; inséré d'une semaine", () => {
    const value = calendar(
      setting({ durationDays: 7, cadenceDays: 21, durationUnit: "WEEK", cadenceUnit: "WEEK", firstDate: "2026-09-28" }, { periodMode: "CALENDAR", periodDays: 7, restMode: "INSERTED", prescribedDays: 28 }),
    );
    const restDays = rests(value);
    expect(restDays[0]).toBe("2026-09-28");
    expect(restDays).toHaveLength(14);
    expect(restDays[7]).toBe("2026-10-19");
    expect(value.activeDays).toBe(28);
  });
});

describe("D-690 — changement de début", () => {
  it("début avancé (avant F) : les repos ne bougent pas ; la fin suit le début", () => {
    const value = setting({ ...REST, firstDate: "2026-09-23" });
    const moved = settingForNewStart(value, "2026-09-10", "2026-10-26", false, START);
    expect(moved.rests[0]?.firstDate).toBe("2026-09-23");
    const result = calendar(moved, "2026-09-10");
    expect(rests(result).slice(0, 4)).toEqual(["2026-09-23", "2026-09-24", "2026-10-03", "2026-10-04"]);
    expect(result.end).toBe("2026-10-21");
  });

  it("F sans date choisie : posé depuis l'ancien début, puis conservé", () => {
    const moved = settingForNewStart(setting(REST), "2026-09-12", "2026-10-26", false, START);
    expect(moved.rests[0]?.firstDate).toBe("2026-09-23");
  });

  it("début après F : la série garde son rythme ; premier repos = premier de la série postérieur au début", () => {
    const rest = { ...REST, firstDate: "2026-09-23" };
    expect(restForNewStart(rest, START, "2026-09-25").firstDate).toBe("2026-10-03");
    // Début au milieu d'un repos (24 sept.) : ce repos, commencé avant le début, n'est pas gardé.
    expect(restForNewStart(rest, START, "2026-09-24").firstDate).toBe("2026-10-03");
    // Début le jour d'un repos de la série : ce repos est le premier.
    expect(restForNewStart(rest, START, "2026-10-03").firstDate).toBe("2026-10-03");
    const result = calendar(settingForNewStart(setting(rest), "2026-09-25", "2026-10-26", false, START), "2026-09-25");
    expect(rests(result).slice(0, 4)).toEqual(["2026-10-03", "2026-10-04", "2026-10-13", "2026-10-14"]);
  });

  it("fin fixe (D-673) : la fin ne bouge pas, la durée est recalculée avec les repos calés sur F", () => {
    const value = setting({ ...REST, firstDate: "2026-09-23" }, { prescribedDays: 42 });
    const moved = settingForNewStart(value, "2026-09-25", "2026-10-26", true, START);
    expect(moved.prescribedDays).toBe(32);
    expect(calendar(moved, "2026-09-25").end).toBe("2026-10-26");
  });

  it("la date du dernier repos ne bouge pas avec le début", () => {
    const moved = settingForNewStart(setting({ ...REST, firstDate: "2026-09-23", lastDate: "2026-10-05" }), "2026-09-20", "2026-10-26", false, START);
    expect(moved.rests[0]?.lastDate).toBe("2026-10-05");
  });
});

describe("D-690 — date du dernier repos", () => {
  it("intégré : seuls les repos qui commencent au plus tard ce jour-là ; la fin ne change pas", () => {
    const value = calendar(setting({ ...REST, firstDate: "2026-09-23", lastDate: "2026-10-03" }));
    expect(rests(value)).toEqual(["2026-09-23", "2026-09-24", "2026-10-03", "2026-10-04"]);
    expect(value.end).toBe("2026-10-26");
  });

  it("inséré : la fin est recalculée (moins de repos, fin plus tôt)", () => {
    const all = calendar(setting({ ...REST, firstDate: "2026-09-23" }, { restMode: "INSERTED" }));
    const stopped = calendar(setting({ ...REST, firstDate: "2026-09-23", lastDate: "2026-09-30" }, { restMode: "INSERTED" }));
    expect(rests(stopped)).toEqual(["2026-09-23", "2026-09-24"]);
    expect(stopped.activeDays).toBe(42);
    expect(stopped.end).toBe("2026-10-28");
    expect(all.end > stopped.end).toBe(true);
  });

  it("après la fin : sans effet", () => {
    const value = calendar(setting({ ...REST, firstDate: "2026-09-23", lastDate: "2027-03-01" }));
    expect(rests(value)).toEqual(rests(calendar(setting({ ...REST, firstDate: "2026-09-23" }))));
  });
});

describe("D-690 — F par défaut dans le sélecteur (choix C1) et données", () => {
  it("repos activé : F par défaut ; récurrence changée : F suit tant qu'il vaut la valeur par défaut ; une date choisie reste", () => {
    const activated = restWithFirstDate(null, REST, START);
    expect(activated.firstDate).toBe("2026-09-23");
    expect(restWithFirstDate(activated, { ...activated, cadenceDays: 7 }, START).firstDate).toBe("2026-09-20");
    const chosen = { ...activated, firstDate: "2026-09-18" };
    expect(restWithFirstDate(chosen, { ...chosen, cadenceDays: 7 }, START).firstDate).toBe("2026-09-18");
  });

  it("lecture et écriture : F, dernier repos et unité de la durée conservés ; date mal formée refusée", () => {
    const value = setting({ durationDays: 7, cadenceDays: 28, durationUnit: "WEEK", cadenceUnit: "WEEK", firstDate: "2026-10-05", lastDate: "2026-12-01" });
    expect(parseCalendarSetting(serializeCalendarSetting(value))).toEqual(value);
    expect(validateCalendarSetting(setting({ ...REST, firstDate: "23/09/2026" }), false)).toContain("REST_INVALID");
    expect(validateCalendarSetting(setting({ ...REST, durationDays: 3, durationUnit: "WEEK" }), false)).toContain("REST_INVALID");
  });
});
