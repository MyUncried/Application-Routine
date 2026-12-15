import { describe, expect, it } from "@jest/globals";

import { EVERY_TIME, type Routine } from "@/domain/planning/Routine";
import { routineOccurrences, withExpiry, type Occurrence } from "@/domain/planning/occurrences";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { normalizeCalendarSetting, type CalendarSetting, type CalendarSettingInput, type CalendarVersion, type LegacyRestInput } from "@/domain/programs/ProgramStructure";
import {
  buildDescriptivePlan,
  phaseChangeLine,
  phaseLength,
  planWeeks,
  restCount,
  restLine,
  sessionsLine,
  volumeText,
  weekDates,
  weekIndexOf,
  weekShortTitle,
  weekStartShort,
  weekTitle,
  type SessionVolumeResolver,
} from "@/features/programs/planDescription";
import { buildProgramPlan } from "@/features/programs/programPlanModel";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import type { ExerciseVolume } from "@/features/sessions/sessionExerciseVolumes";

/**
 * D-692 (13/12/2026, essai) — liste par semaine et tableau par phase, moteur pur. Une suite verte ne remplace pas l'essai sur iPhone.
 */

const START = "2026-11-02"; // lundi
const NOW = new Date(2026, 10, 20, 9, 0).getTime();
const TODAY = "2026-11-20";

const volume = (movement: string, unit: ExerciseVolume["unit"], amount: number, partial = false): ExerciseVolume => ({
  key: `${movement}|${unit}`,
  movementId: movement,
  name: movement,
  photo: null,
  unit,
  amount,
  partial,
  ...(unit === "DISTANCE" ? { distanceUnit: "km" } : {}),
});

const projection = (id: string, exerciseVolumes: readonly ExerciseVolume[]) =>
  ({ id, name: id, status: "ACTIVE", duration: { kind: "exact", seconds: 600 }, bodyZoneIds: [], categories: [], tree: [], exerciseVolumes }) as unknown as SessionCatalogueProjection;

const projections = new Map([
  ["s-a", projection("s-a", [volume("squat", "REPETITIONS", 30)])],
  ["s-b", projection("s-b", [volume("squat", "REPETITIONS", 20), volume("squat", "DURATION", 120)])],
]);

const routine = (patch: Partial<Routine> = {}): Routine => ({
  id: "r1",
  name: "Renforcement",
  startDate: START,
  time: "08:00",
  repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2026-12-13" } },
  entries: [{ id: "e1", sessionId: "s-a", frequency: EVERY_TIME }],
  exclusions: [],
  reminderMinutes: null,
  createdAt: "t",
  updatedAt: "t",
  ...patch,
});

/** D-701 : libellés de la période (« Semaine » en hebdomadaire, « Période » en personnalisée). */
const WEEKLY = { periodMode: "CALENDAR" } as const;
const CUSTOM = { periodMode: "ROLLING" } as const;

const setting = (patch: Partial<CalendarSettingInput> = {}): CalendarSetting =>
  normalizeCalendarSetting({
    periodMode: "ROLLING",
    periodDays: 7,
    prescribedDays: 42,
    rest: null,
    restMode: "INTEGRATED",
    phases: [],
    ...patch,
  });

function model({ routines = [routine()], versions = [{ effectiveFrom: START, anchorDate: START, setting: setting() }] as readonly CalendarVersion[], deleted = [] as readonly string[], today = TODAY } = {}) {
  const all = routines.flatMap((item) => withExpiry(routineOccurrences(item, () => false), new Date(NOW)));
  const deletedOccurrences: Occurrence[] = all
    .filter((occurrence) => deleted.includes(occurrence.key))
    .map((occurrence) => ({ ...occurrence, sessions: occurrence.sessions.map((session) => ({ ...session, deleted: true })) }));
  return buildProgramPlan({
    calendar: computeProgramCalendar(versions),
    versions,
    today,
    routines,
    occurrences: all.filter((occurrence) => !deleted.includes(occurrence.key)),
    deletedOccurrences,
    executions: [],
    projections,
    isPlannable: () => true,
    now: NOW,
    displayName: (item) => item.name,
  });
}

const fromProjections: SessionVolumeResolver = (mark) => (mark.sessionId === null ? [] : (projections.get(mark.sessionId)?.exerciseVolumes ?? []));

const twoRoutines = [routine(), routine({ id: "r2", repetition: { unit: "WEEK", every: 1, weekdays: [4], end: { kind: "UNTIL", date: "2026-12-13" } }, entries: [{ id: "e2", sessionId: "s-b", frequency: EVERY_TIME }] })];

describe("agrégation par exercice et par semaine (D-692)", () => {
  it("exercice présent dans deux séances de la semaine : volumes additionnés, deux séances ; unités différentes : deux lignes", () => {
    const plan = buildDescriptivePlan(model({ routines: twoRoutines }), fromProjections, WEEKLY);
    const first = plan.weeks[0]!;
    expect(first.sessions).toBe(2);
    expect(first.rows.map((row) => [row.key, row.amount, row.sessions])).toEqual([
      ["squat|REPETITIONS", 50, 2],
      ["squat|DURATION", 120, 1],
    ]);
    expect(volumeText(plan, first.rows[0]!)).toBe("50 rép.");
    expect(volumeText(plan, first.rows[1]!)).toBe("2 min");
    expect(sessionsLine(first.rows[0]!.sessions)).toBe("2 séances");
    expect(sessionsLine(1)).toBe("1 séance");
  });

  it("palier qui change en cours de semaine : chaque séance garde le volume de son jour ; la semaine suivante est mise en évidence", () => {
    // Résolveur de démonstration (lot 5) : 10 répétitions avant le mercredi 4 novembre, 12 ensuite.
    const byDay: SessionVolumeResolver = (mark) => [volume("squat", "REPETITIONS", mark.day < "2026-11-04" ? 10 : 12)];
    const plan = buildDescriptivePlan(model({ routines: twoRoutines }), byDay, WEEKLY);
    expect(plan.weeks[0]!.rows[0]).toMatchObject({ amount: 22, changed: false });
    expect(plan.weeks[1]!.rows[0]).toMatchObject({ amount: 24, changed: true });
    expect(plan.weeks[2]!.rows[0]).toMatchObject({ amount: 24, changed: false });
  });

  it("séance supprimée : hors de la semaine ; aucune donnée de réalisation lue", () => {
    const occurrences = routineOccurrences(routine(), () => false);
    const plan = buildDescriptivePlan(model({ deleted: [occurrences[0]!.key] }), fromProjections, WEEKLY);
    expect(plan.weeks[0]!.sessions).toBe(0);
    expect(plan.weeks[0]!.rows).toEqual([]);
    expect(plan.weeks[1]!.sessions).toBe(1);
  });

  it("volume minimal (série à l'échec) : « ≥ » ; sans valeur : « – » ; distance dans l'unité lisible, la même pour tout le programme", () => {
    const resolver: SessionVolumeResolver = (mark) =>
      mark.day < "2026-11-09"
        ? [volume("pompe", "REPETITIONS", 10, true), volume("planche", "REPETITIONS", 0, true), volume("course", "DISTANCE", 800_000_000)]
        : [volume("course", "DISTANCE", 2_500_000_000)];
    const plan = buildDescriptivePlan(model(), resolver, WEEKLY);
    const [pompe, planche, course] = plan.weeks[0]!.rows;
    expect(volumeText(plan, pompe!)).toBe("≥ 10 rép.");
    expect(volumeText(plan, planche!)).toBe("–");
    expect(volumeText(plan, course!)).toBe("0,8 km");
    expect(volumeText(plan, plan.weeks[1]!.rows[0]!)).toBe("2,5 km");
  });
});

describe("découpage en semaines (D-692)", () => {
  it("une semaine par période ; phases groupées, aucune semaine à cheval ; numérotation continue", () => {
    const versions = [
      {
        effectiveFrom: START,
        anchorDate: START,
        setting: setting({ phases: [{ id: "p1", periods: 2, adjustDays: 0 }, { id: "p2", periods: 4, adjustDays: 0 }] }),
      },
    ];
    const plan = buildDescriptivePlan(model({ versions }), fromProjections, WEEKLY);
    expect(plan.weeks.map((week) => [week.first, week.last, week.phaseId])).toEqual([
      ["2026-11-02", "2026-11-08", "p1"],
      ["2026-11-09", "2026-11-15", "p1"],
      ["2026-11-16", "2026-11-22", "p2"],
      ["2026-11-23", "2026-11-29", "p2"],
      ["2026-11-30", "2026-12-06", "p2"],
      ["2026-12-07", "2026-12-13", "p2"],
    ]);
    expect(plan.phases.map((phase) => phase.weeks.map((week) => week.index))).toEqual([[0, 1], [2, 3, 4, 5]]);
    expect(phaseLength(plan, plan.phases[1]!)).toBe("4 semaines");
    expect(weekTitle(plan, plan.weeks[4]!)).toBe("Semaine 5");
    expect(weekDates(plan.weeks[3]!)).toBe("23 – 29 nov.");
    expect(weekDates(plan.weeks[4]!)).toBe("30 nov. – 6 déc.");
    expect(weekStartShort(plan.weeks[2]!)).toBe("16/11");
  });

  it("périodes calendaires : la première semaine commence le premier jour, les suivantes le lundi", () => {
    const start = "2026-11-04";
    const versions = [{ effectiveFrom: start, anchorDate: start, setting: setting({ periodMode: "CALENDAR", prescribedDays: 19 }) }];
    expect(planWeeks(model({ versions, routines: [] })).map((week) => [week.first, week.last])).toEqual([
      ["2026-11-04", "2026-11-08"],
      ["2026-11-09", "2026-11-15"],
      ["2026-11-16", "2026-11-22"],
    ]);
  });

  it("périodes de 10 jours : « Période N »", () => {
    const versions = [{ effectiveFrom: START, anchorDate: START, setting: setting({ periodDays: 10, prescribedDays: 30 }) }];
    const plan = buildDescriptivePlan(model({ versions, routines: [] }), fromProjections, CUSTOM);
    expect(plan.weeks).toHaveLength(3);
    expect(weekTitle(plan, plan.weeks[1]!)).toBe("Période 2");
    expect(phaseLength(plan, plan.phases[0]!)).toBe("3 périodes");
  });

  it("D-701 : liste en période personnalisée — par semaine calendaire ; semaine à cheval rangée sous la phase où elle commence, changement noté ; tableau : une colonne par période", () => {
    // Début mercredi 4 nov. 2026 ; périodes de 10 jours ; phases A (1 période) puis B (2 périodes) : B commence le sam. 14 nov.
    const versions = [
      {
        effectiveFrom: "2026-11-04",
        anchorDate: "2026-11-04",
        setting: setting({ periodDays: 10, prescribedDays: 30, phases: [{ id: "A", periods: 1, adjustDays: 0 }, { id: "B", periods: 2, adjustDays: 0 }] }),
      },
    ];
    const list = buildDescriptivePlan(model({ versions, routines: [] }), fromProjections, CUSTOM, "WEEK");
    expect(list.calendarWeeks).toBe(true);
    expect(list.weeks.map((week) => [week.first, week.last, week.phaseId])).toEqual([
      ["2026-11-04", "2026-11-08", "A"],
      ["2026-11-09", "2026-11-15", "A"],
      ["2026-11-16", "2026-11-22", "B"],
      ["2026-11-23", "2026-11-29", "B"],
      ["2026-11-30", "2026-12-03", "B"],
    ]);
    expect(list.weeks[1]!.phaseChanges).toEqual([{ phaseId: "B", date: "2026-11-14" }]);
    expect(list.weeks.filter((week) => week.phaseChanges.length > 0)).toHaveLength(1);
    expect(weekTitle(list, list.weeks[0]!)).toBe("Semaine 1");
    expect(phaseLength(list, list.phases[0]!)).toBe("2 semaines");
    expect(phaseChangeLine("Intensification", "2026-11-14")).toMatch(/^Début d’Intensification · sam\.? 14$/);
    expect(phaseChangeLine("Force", "2026-11-14")).toMatch(/^Début de Force · sam\.? 14$/);
    const table = buildDescriptivePlan(model({ versions, routines: [] }), fromProjections, CUSTOM, "PERIOD");
    expect(table.calendarWeeks).toBe(false);
    expect(table.weeks.map((week) => week.first)).toEqual(["2026-11-04", "2026-11-14", "2026-11-24"]);
    expect(weekShortTitle(table, table.weeks[1]!)).toBe("P2");
    expect(weekStartShort(table.weeks[1]!)).toBe("14/11");
  });

  it("D-701 : hebdomadaire — liste et tableau par semaine du programme (« S5 ») ; 7 jours glissants : personnalisée (« P5 »)", () => {
    const weekly = buildDescriptivePlan(model(), fromProjections, WEEKLY, "WEEK");
    expect(weekly.calendarWeeks).toBe(false);
    expect(weekShortTitle(weekly, weekly.weeks[4]!)).toBe("S5");
    const rolling = buildDescriptivePlan(model(), fromProjections, CUSTOM, "PERIOD");
    expect(weekShortTitle(rolling, rolling.weeks[4]!)).toBe("P5");
    expect(weekTitle(rolling, rolling.weeks[4]!)).toBe("Période 5");
  });
});

describe("repos par semaine (D-692)", () => {
  it("liste : « Repos · mar. 10 et mer. 11 » ; tableau : « 2 j » ou « – » ; trois jours et plus : « du … au … »", () => {
    const versions = [{ effectiveFrom: START, anchorDate: START, setting: setting({ rest: { durationDays: 2, cadenceDays: 10 } as LegacyRestInput }) }];
    const plan = buildDescriptivePlan(model({ versions }), fromProjections, WEEKLY);
    expect(plan.weeks[0]!.restDays).toEqual([]);
    expect(restLine(plan.weeks[0]!)).toBeNull();
    expect(restCount(plan.weeks[0]!)).toBe("–");
    expect(plan.weeks[1]!.restDays).toEqual(["2026-11-10", "2026-11-11"]);
    expect(restLine(plan.weeks[1]!)).toBe("Repos · mar. 10 et mer. 11");
    expect(restCount(plan.weeks[1]!)).toBe("2 j");
    expect(restLine({ ...plan.weeks[1]!, restDays: ["2026-11-09", "2026-11-10", "2026-11-11", "2026-11-14"] })).toBe("Repos · du lun. 9 au mer. 11 et sam. 14");
  });
});

describe("mise en évidence des changements (D-692)", () => {
  it("volume différent de la semaine précédente : mis en évidence ; exercice nouveau ou volume égal : non", () => {
    const resolver: SessionVolumeResolver = (mark) =>
      mark.day < "2026-11-09" ? [volume("squat", "REPETITIONS", 60)] : mark.day < "2026-11-16" ? [volume("squat", "REPETITIONS", 60), volume("fente", "REPETITIONS", 40)] : [volume("squat", "REPETITIONS", 75), volume("fente", "REPETITIONS", 40)];
    const plan = buildDescriptivePlan(model(), resolver, WEEKLY);
    expect(plan.weeks[1]!.rows.map((row) => [row.key, row.changed])).toEqual([
      ["squat|REPETITIONS", false],
      ["fente|REPETITIONS", false],
    ]);
    expect(plan.weeks[2]!.rows.map((row) => [row.key, row.changed])).toEqual([
      ["squat|REPETITIONS", true],
      ["fente|REPETITIONS", false],
    ]);
  });
});

describe("positionnement à l'ouverture (D-692)", () => {
  it("semaine en cours repérée ; position sur la semaine qui contient le jour de référence, sinon la première", () => {
    const plan = buildDescriptivePlan(model(), fromProjections, WEEKLY);
    expect(plan.weeks.filter((week) => week.current).map((week) => week.index)).toEqual([2]);
    expect(weekIndexOf(plan, TODAY)).toBe(2);
    expect(weekIndexOf(plan, START)).toBe(0);
    expect(weekIndexOf(plan, "2026-01-01")).toBe(0);
    const before = buildDescriptivePlan(model({ today: "2026-10-01" }), fromProjections, WEEKLY);
    expect(before.weeks.some((week) => week.current)).toBe(false);
  });

  it("pastille « Semaine prochaine » (Hermann, 13/12/2026) : la semaine qui suit la semaine en cours ; avant le début, la première si elle commence dans les 7 jours", () => {
    const plan = buildDescriptivePlan(model(), fromProjections, WEEKLY);
    expect(plan.weeks.filter((week) => week.next).map((week) => week.index)).toEqual([3]);
    const soon = buildDescriptivePlan(model({ today: "2026-10-30" }), fromProjections, WEEKLY);
    expect(soon.weeks.filter((week) => week.next).map((week) => week.index)).toEqual([0]);
    const far = buildDescriptivePlan(model({ today: "2026-10-01" }), fromProjections, WEEKLY);
    expect(far.weeks.some((week) => week.next)).toBe(false);
  });
});
