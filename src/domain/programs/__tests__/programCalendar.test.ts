import { describe, expect, it } from "@jest/globals";

import { addDays } from "@/domain/planning/Routine";

import {
  computeProgramCalendar,
  computeProgramStructure,
  structureVersions,
  programRestDays,
  settingForNewEnd,
  settingForNewStart,
  withNewVersion,
  type ProgramCalendar,
} from "../programCalendar";
import { hasInsertedRest, initialCalendarSetting, validateCalendarSetting, type CalendarSetting, type CalendarVersion, normalizeCalendarSetting, type CalendarSettingInput } from "../ProgramStructure";

/** Lot 1 des programmes — calendrier versionné (T1), exemples du calendrier § 2 et du plan directeur (C08, R2, R4). */

const J = (n: number) => addDays("2026-09-15", n - 1);

function setting(partial: Partial<CalendarSettingInput>): CalendarSetting {
  return normalizeCalendarSetting({ ...initialCalendarSetting(10), ...partial });
}

function single(start: string, value: CalendarSetting): CalendarVersion[] {
  return [{ effectiveFrom: start, anchorDate: start, setting: value }];
}

function rests(calendar: ProgramCalendar): string[] {
  return calendar.days.filter((day) => day.rest).map((day) => day.date);
}

function actives(calendar: ProgramCalendar): string[] {
  return calendar.days.filter((day) => !day.rest).map((day) => day.date);
}

describe("placement des repos (calendrier § 2)", () => {
  it("E1 : intégré, 42 jours, repos 2 j tous les 10 j", () => {
    const calendar = computeProgramCalendar(single("2026-09-15", setting({ prescribedDays: 42, rest: { durationDays: 2, cadenceDays: 10 } })));
    expect(rests(calendar)).toEqual(["2026-09-23", "2026-09-24", "2026-10-03", "2026-10-04", "2026-10-13", "2026-10-14", "2026-10-23", "2026-10-24"]);
    expect(calendar.end).toBe("2026-10-26");
    expect(calendar.activeDays).toBe(34);
  });

  it("E2 : repos 1 semaine toutes les 5 semaines, intégré puis inséré", () => {
    const base = { periodMode: "CALENDAR" as const, periodDays: 7, prescribedDays: 70, rest: { durationDays: 7, cadenceDays: 35 } };
    const integrated = computeProgramCalendar(single("2026-09-14", setting(base)));
    expect(integrated.end).toBe("2026-11-22");
    expect(integrated.activeDays).toBe(56);
    const inserted = computeProgramCalendar(single("2026-09-14", setting({ ...base, restMode: "INSERTED" })));
    expect(rests(inserted)).toEqual([...Array.from({ length: 7 }, (_, i) => addDays("2026-10-12", i)), ...Array.from({ length: 7 }, (_, i) => addDays("2026-11-16", i))]);
    expect(inserted.end).toBe("2026-12-06");
    expect(inserted.activeDays).toBe(70);
  });

  it("E3 : inséré, 10 jours d'entraînement, repos 2 j tous les 5 j", () => {
    const calendar = computeProgramCalendar(single("2026-09-15", setting({ prescribedDays: 10, rest: { durationDays: 2, cadenceDays: 5 }, restMode: "INSERTED" })));
    expect(rests(calendar)).toEqual(["2026-09-18", "2026-09-19", "2026-09-23", "2026-09-24", "2026-09-28", "2026-09-29"]);
    expect(calendar.end).toBe("2026-09-30");
    expect(calendar.days).toHaveLength(16);
  });

  it("E4 : calendaire, 2 semaines d'entraînement, repos 7 j tous les 10 j, inséré", () => {
    const calendar = computeProgramCalendar(
      single("2026-09-14", setting({ periodMode: "CALENDAR", periodDays: 7, prescribedDays: 14, rest: { durationDays: 7, cadenceDays: 10 }, restMode: "INSERTED" })),
    );
    expect(rests(calendar)[0]).toBe("2026-09-17");
    expect(rests(calendar)).toContain("2026-10-23");
    expect(calendar.end).toBe("2026-10-25");
  });

  it("R4 : 10 jours, repos de 2 jours tous les 5 jours", () => {
    const integrated = computeProgramCalendar(single(J(1), setting({ prescribedDays: 10, rest: { durationDays: 2, cadenceDays: 5 } })));
    expect(integrated.end).toBe(J(10));
    const inserted = computeProgramCalendar(single(J(1), setting({ prescribedDays: 10, rest: { durationDays: 2, cadenceDays: 5 }, restMode: "INSERTED" })));
    expect(actives(inserted)).toEqual([1, 2, 3, 6, 7, 8, 11, 12, 13, 16].map(J));
    expect(inserted.end).toBe(J(16));
  });
});

describe("phases (calendrier § 3, exemple C08)", () => {
  const phases = [
    { id: "A", periods: 1, adjustDays: 0 },
    { id: "B", periods: 1, adjustDays: 0 },
  ];
  const base = { periodDays: 5, prescribedDays: 10, rest: { durationDays: 2, cadenceDays: 7 }, phases };

  it("intégré : le repos à la frontière appartient à la phase qui commence", () => {
    const calendar = computeProgramCalendar(single(J(1), setting(base)));
    expect(calendar.end).toBe(J(10));
    expect(calendar.phases).toEqual([
      { id: "A", bandStart: J(1), bandEnd: J(5), firstActiveDay: J(1) },
      { id: "B", bandStart: J(6), bandEnd: J(10), firstActiveDay: J(8) },
    ]);
  });

  it("inséré : le repos est entre les deux phases, sans phase", () => {
    const calendar = computeProgramCalendar(single(J(1), setting({ ...base, restMode: "INSERTED" })));
    expect(calendar.end).toBe(J(12));
    expect(calendar.days.filter((day) => day.phaseId === null).map((day) => day.date)).toEqual([J(6), J(7)]);
    expect(calendar.phases[1]).toEqual({ id: "B", bandStart: J(8), bandEnd: J(12), firstActiveDay: J(8) });
  });

  // Frise au jour, 12/12/2026 (Hermann) : repos à une transition, inséré : aucune phase (écart entre les deux cadres) ; à l'intérieur
  // d'une phase, il compte dans sa largeur.
  it("inséré en fin de période, à une transition : aucune phase", () => {
    const rest = { durationDays: 2, cadenceDays: 5, rhythm: "PERIOD_END" as const, everyPeriods: 1 };
    const calendar = computeProgramCalendar(single(J(1), setting({ ...base, rest, restMode: "INSERTED" })));
    expect(calendar.days.filter((day) => day.phaseId === null).map((day) => day.date)).toEqual([J(6), J(7)]);
    expect(calendar.phases).toEqual([
      { id: "A", bandStart: J(1), bandEnd: J(5), firstActiveDay: J(1) },
      { id: "B", bandStart: J(8), bandEnd: J(12), firstActiveDay: J(8) },
    ]);
  });

  it("inséré en début de période : au début du programme, dans la première phase ; à une transition, aucune phase", () => {
    const rest = { durationDays: 2, cadenceDays: 5, rhythm: "PERIOD_START" as const, everyPeriods: 1 };
    const calendar = computeProgramCalendar(single(J(1), setting({ ...base, rest, restMode: "INSERTED" })));
    expect(calendar.days.filter((day) => day.rest).map((day) => day.date)).toEqual([J(1), J(2), J(8), J(9)]);
    expect(calendar.days.filter((day) => day.phaseId === null).map((day) => day.date)).toEqual([J(8), J(9)]);
    expect(calendar.phases).toEqual([
      { id: "A", bandStart: J(1), bandEnd: J(7), firstActiveDay: J(3) },
      { id: "B", bandStart: J(10), bandEnd: J(14), firstActiveDay: J(10) },
    ]);
  });

  it("fraction finale : la dernière phase s'étend jusqu'à E (P3) ; dépassement signalé sans ajustement", () => {
    const extended = computeProgramCalendar(single(J(1), setting({ periodDays: 3, prescribedDays: 10, phases })));
    expect(extended.phases[1]!.bandEnd).toBe(J(10));
    expect(extended.overflow).toBe(0);
    const overflowing = computeProgramCalendar(single(J(1), setting({ periodDays: 7, prescribedDays: 10, phases })));
    expect(overflowing.overflow).toBe(4);
    expect(overflowing.end).toBe(J(10));
  });

  it("D-703 : semaine partielle du début comptée comme une semaine de la première phase [fraction ajoutée à la première phase (P4) — remplacé]", () => {
    // Début un mercredi : A (1 semaine) = la semaine partielle, du mercredi au dimanche ; B commence le lundi.
    const calendar = computeProgramCalendar(single("2026-09-16", setting({ periodMode: "CALENDAR", periodDays: 7, prescribedDays: 26, phases })));
    expect(calendar.phases[0]!.bandEnd).toBe("2026-09-20");
    expect(calendar.phases[1]!.bandStart).toBe("2026-09-21");
  });
});

describe("versions (T1)", () => {
  it("R2 : repos ajouté à J5, effet à J6, ancré sur S ; fin à J12 avec 10 jours actifs", () => {
    const first = single(J(1), setting({ prescribedDays: 10, restMode: "INSERTED" }));
    const versions = withNewVersion(first, setting({ prescribedDays: 10, restMode: "INSERTED", rest: { durationDays: 2, cadenceDays: 5 } }), J(1), J(5));
    expect(versions.map((version) => version.effectiveFrom)).toEqual([J(1), J(6)]);
    const calendar = computeProgramCalendar(versions);
    expect(rests(calendar)).toEqual([J(9), J(10)]);
    expect(calendar.end).toBe(J(12));
    expect(calendar.activeDays).toBe(10);
  });

  it("avant le démarrage, la version unique est remplacée", () => {
    const first = single(J(10), setting({ prescribedDays: 10 }));
    expect(withNewVersion(first, setting({ prescribedDays: 12 }), J(11), J(1))).toEqual([{ effectiveFrom: J(11), anchorDate: J(11), setting: setting({ prescribedDays: 12 }) }]);
  });

  it("Q3-1 : un nouveau début recale l'avenir, le passé est inchangé (fin non fixe : durée conservée)", () => {
    const value = setting({ prescribedDays: 20, rest: { durationDays: 2, cadenceDays: 5 } });
    const first = single(J(1), value);
    const before = computeProgramCalendar(first);
    // À J6, le début est corrigé à J3.
    const versions = withNewVersion(first, settingForNewStart(value, J(3), before.end, false), J(3), J(6));
    const after = computeProgramCalendar(versions);
    expect(after.days.slice(0, 6)).toEqual(before.days.slice(0, 6));
    // Repos recalés sur J3 : J6–J7, J11–J12… ; J6, protégé, reste actif.
    expect(rests(after).filter((date) => date > J(6))).toEqual([J(7), J(11), J(12), J(16), J(17), J(21), J(22)]);
    expect(after.end).toBe(J(22));
  });

  it("Q3-1 avec fin fixe (D-673) : la fin ne bouge pas, la durée est la variable", () => {
    const value = setting({ prescribedDays: 20 });
    const first = single(J(1), value);
    const versions = withNewVersion(first, settingForNewStart(value, J(3), J(20), true), J(3), J(6));
    expect(versions[1]!.setting.prescribedDays).toBe(18);
    expect(computeProgramCalendar(versions).end).toBe(J(20));
  });

  it("nouvelle fin : la durée est recalculée (D-673)", () => {
    expect(settingForNewEnd(setting({ prescribedDays: 20 }), J(1), J(30)).prescribedDays).toBe(30);
  });

  it("invariant de préfixe : une version ajoutée ne change aucun jour antérieur à sa date d'effet", () => {
    const pool: CalendarSetting[] = [
      setting({ prescribedDays: 30 }),
      setting({ prescribedDays: 30, rest: { durationDays: 2, cadenceDays: 7 } }),
      setting({ prescribedDays: 25, rest: { durationDays: 3, cadenceDays: 6 }, restMode: "INSERTED" }),
      setting({ prescribedDays: 28, periodDays: 7, phases: [{ id: "A", periods: 2, adjustDays: 0 }, { id: "B", periods: 2, adjustDays: 0 }] }),
      setting({ prescribedDays: 20, periodDays: 5, rest: { durationDays: 1, cadenceDays: 4 }, restMode: "INSERTED", phases: [{ id: "A", periods: 2, adjustDays: 0 }, { id: "B", periods: 2, adjustDays: 0 }] }),
    ];
    let seed = 7;
    const random = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % n;
    };
    for (let run = 0; run < 60; run += 1) {
      let versions = single(J(1), pool[random(pool.length)]!);
      let today = 1;
      for (let step = 0; step < 4; step += 1) {
        today += 1 + random(6);
        const previous = computeProgramCalendar(versions);
        versions = withNewVersion(versions, pool[random(pool.length)]!, J(1), J(today));
        const next = computeProgramCalendar(versions);
        const protectedDays = previous.days.filter((day) => day.date <= J(today));
        expect(next.days.slice(0, protectedDays.length)).toEqual(protectedDays);
        // Durée : en intégré, E − S + 1 = L ; avec un repos inséré, L unités — jours hors repos insérés (s'ils ne sont pas déjà
        // dépassés). D-702 : un repos intégré (d'une version antérieure comprise) compte dans la durée. [L jours actifs — remplacé.]
        const last = versions[versions.length - 1]!.setting;
        if (!hasInsertedRest(last) && J(last.prescribedDays) > J(today)) expect(next.end).toBe(J(last.prescribedDays));
        const protectedUnits = protectedDays.filter((day) => day.restMode !== "INSERTED").length;
        if (hasInsertedRest(last) && protectedUnits <= last.prescribedDays) expect(next.days.filter((day) => day.restMode !== "INSERTED").length).toBe(last.prescribedDays);
      }
    }
  });
});

describe("structure appliquée immédiatement, séances du jour protégées (Hermann, 13/12/2026)", () => {
  const phaseOf = (calendar: ProgramCalendar, n: number) => calendar.days.find((day) => day.date === J(n))?.phaseId;
  const phase = (id: string, periods: number) => ({ id, periods, adjustDays: 0 });

  it("phases remplacées le jour du début (« Tester ») : structure alignée dès le premier jour ; les séances du jour ne changent pas", () => {
    const before = setting({ prescribedDays: 49, phases: [phase("P", 7)] });
    const after = setting({ prescribedDays: 49, rest: { durationDays: 2, cadenceDays: 7 }, phases: [phase("m", 1), phase("r", 2), phase("p3", 4)] });
    const versions = withNewVersion(single(J(1), before), after, J(1), J(1));
    expect(versions.map((version) => version.effectiveFrom)).toEqual([J(1), J(2)]);
    const structure = computeProgramStructure(versions);
    expect([1, 7, 8, 21, 22].map((n) => phaseOf(structure, n))).toEqual(["m", "m", "r", "r", "p3"]);
    expect(rests(structure).slice(0, 2)).toEqual([J(6), J(7)]);
    // Séances : J1 garde la version d'origine (P8) ; elles suivent la nouvelle structure dès J2, phases alignées comme la structure.
    const sessions = computeProgramCalendar(versions);
    expect(phaseOf(sessions, 1)).toBe("P");
    expect([2, 7, 8, 22].map((n) => phaseOf(sessions, n))).toEqual(["m", "m", "r", "p3"]);
    expect(programRestDays(sessions).integrated.slice(0, 2)).toEqual([J(6), J(7)]);
  });

  it("phases modifiées au milieu d'une période : même correction, la nouvelle phase commence au début de la période", () => {
    const before = setting({ prescribedDays: 28, phases: [phase("A", 2), phase("B", 2)] });
    const after = setting({ prescribedDays: 28, phases: [phase("A", 1), phase("B", 3)] });
    // J10 : au milieu de la deuxième période (J8 à J14).
    const versions = withNewVersion(single(J(1), before), after, J(1), J(10));
    const structure = computeProgramStructure(versions);
    expect([7, 8, 10, 28].map((n) => phaseOf(structure, n))).toEqual(["A", "B", "B", "B"]);
    expect(structure.phases.map((span) => [span.id, span.bandStart])).toEqual([["A", J(1)], ["B", J(8)]]);
    // Séances : jours passés et J10 inchangés (A) ; B dès J11.
    const sessions = computeProgramCalendar(versions);
    expect([9, 10, 11].map((n) => phaseOf(sessions, n))).toEqual(["A", "A", "B"]);
  });

  it("phase remplacée en repos insérés au milieu d'une période : limites suivantes alignées sur les périodes", () => {
    const rest = { durationDays: 1, cadenceDays: 5 };
    const before = setting({ prescribedDays: 20, periodDays: 5, restMode: "INSERTED", rest, phases: [phase("A", 4)] });
    const after = setting({ prescribedDays: 20, periodDays: 5, restMode: "INSERTED", rest, phases: [phase("X", 1), phase("Y", 3)] });
    const versions = withNewVersion(single(J(1), before), after, J(1), J(3));
    const structure = computeProgramStructure(versions);
    const sessions = computeProgramCalendar(versions);
    // À partir de la date d'effet des séances, phases et repos des séances = structure.
    for (const day of sessions.days.filter((item) => item.date >= J(4))) {
      const same = structure.days.find((item) => item.date === day.date);
      if (same !== undefined) expect([day.date, day.phaseId, day.rest]).toEqual([day.date, same.phaseId, same.rest]);
    }
    expect(structure.phases[1]!.bandStart).not.toBeNull();
  });

  it("repos insérés ajoutés après le début (R2) : la structure pose les repos depuis le début et finit avec les séances", () => {
    const first = single(J(1), setting({ prescribedDays: 10, restMode: "INSERTED" }));
    const versions = withNewVersion(first, setting({ prescribedDays: 10, restMode: "INSERTED", rest: { durationDays: 2, cadenceDays: 5 } }), J(1), J(5));
    const sessions = computeProgramCalendar(versions);
    const structure = computeProgramStructure(versions);
    expect(sessions.end).toBe(J(12));
    expect(structure.end).toBe(J(12));
    expect(rests(structure)).toEqual([J(4), J(5), J(9), J(10)]);
    // Sans recalcul, la structure (repos posés depuis J1) finirait le 10e jour actif, J16.
    expect(computeProgramCalendar(structureVersions(versions)).end).toBe(J(16));
  });

  it("nouveau début (Q3-1) : la structure garde les jours qui précèdent la modification et change dès son jour", () => {
    const value = setting({ prescribedDays: 20, rest: { durationDays: 2, cadenceDays: 5 }, phases: [phase("A", 3)] });
    const first = single(J(1), value);
    const versions = withNewVersion(first, settingForNewStart(value, J(3), J(20), false), J(3), J(6));
    const structure = computeProgramStructure(versions);
    expect(structure.days.slice(0, 5)).toEqual(computeProgramCalendar(first).days.slice(0, 5));
    // Repos recalés sur J3 : J6 en est un dans la structure ; pour les séances, J6 (protégé) reste actif.
    expect(structure.days.find((day) => day.date === J(6))?.rest).toBe(true);
    expect(computeProgramCalendar(versions).days.find((day) => day.date === J(6))?.rest).toBe(false);
  });

  it("début reporté le jour même du début (« Rééducation du genou ») : aucun jour isolé avant le nouveau début", () => {
    const value = setting({ prescribedDays: 28, phases: [phase("A", 4)] });
    const versions = withNewVersion(single(J(1), value), settingForNewStart(value, J(11), J(28), false), J(11), J(1));
    expect(versions.map((version) => version.effectiveFrom)).toEqual([J(1), J(2)]);
    const structure = computeProgramStructure(versions);
    expect(structure.start).toBe(J(11));
    expect(structure.days[0]).toEqual({ date: J(11), rest: false, restMode: null, restId: null, phaseId: "A" });
    // Séances : J1 (protégé) reste un jour du programme.
    expect(computeProgramCalendar(versions).days[0]!.date).toBe(J(1));
  });
});

describe("validation du réglage", () => {
  it("1 ≤ repos < cadence ; calendaire inséré en semaines ; inséré indisponible avec une fin fixe", () => {
    expect(validateCalendarSetting(setting({ rest: { durationDays: 5, cadenceDays: 5 } }), false)).toContain("REST_INVALID");
    expect(validateCalendarSetting(setting({ periodMode: "CALENDAR", periodDays: 7, rest: { durationDays: 3, cadenceDays: 10 }, restMode: "INSERTED" }), false)).toContain(
      "REST_INSERTED_CALENDAR_NOT_WEEKS",
    );
    expect(validateCalendarSetting(setting({ rest: { durationDays: 2, cadenceDays: 7 }, restMode: "INSERTED" }), true)).toEqual(["REST_INSERTED_WITH_FIXED_END"]);
    // P-1 (12/12/2026) : une phase seule est valide ; aucune phase ne l'est plus. [PHASES_SINGLE — remplacé.]
    expect(validateCalendarSetting(setting({ phases: [{ id: "A", periods: 1, adjustDays: 0 }] }), false)).toEqual([]);
    expect(validateCalendarSetting(setting({ phases: [] }), false)).toEqual(["PHASES_EMPTY"]);
  });
});
