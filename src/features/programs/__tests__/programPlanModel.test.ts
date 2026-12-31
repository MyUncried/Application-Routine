import { describe, expect, it } from "@jest/globals";

import { addDays, EVERY_TIME, type Routine } from "@/domain/planning/Routine";
import type { AgendaExecution } from "@/domain/planning/occurrenceExecutions";
import { routineOccurrences, withExpiry, type Occurrence } from "@/domain/planning/occurrences";
import { computeProgramCalendar, structureVersions } from "@/domain/programs/programCalendar";
import { normalizeCalendarSetting, type CalendarSetting, type CalendarSettingInput, type CalendarVersion, type LegacyRestInput } from "@/domain/programs/ProgramStructure";
import {
  buildProgramPlan,
  canShift,
  defaultPlanView,
  monthWeeks,
  openingDay,
  shiftWindow,
  windowFor,
  windowLast,
} from "@/features/programs/programPlanModel";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Lot 4 — plan du programme, moteur pur (D-672, D-633, AR-2, AR-3). Une suite verte ne remplace pas la validation visuelle sur
 * iPhone.
 */

const START = "2026-11-02";
const END = "2026-12-13"; // 42 jours, 6 semaines
const NOW = new Date(2026, 10, 20, 9, 0).getTime(); // vendredi 20 novembre, 9 h
const TODAY = "2026-11-20";

const projection = (id: string, seconds: number, kind: "exact" | "estimated" = "exact") =>
  ({ id, name: `Séance ${id}`, status: "ACTIVE", duration: { kind, seconds }, bodyZoneIds: [], categories: [], tree: [] }) as unknown as SessionCatalogueProjection;
const projections = new Map([
  ["s-a", projection("s-a", 900)],
  ["s-b", projection("s-b", 600, "estimated")],
]);

const routine = (patch: Partial<Routine> = {}): Routine => ({
  id: "r1",
  name: "Renforcement",
  startDate: START,
  time: "08:00",
  repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: END } },
  entries: [{ id: "e1", sessionId: "s-a", frequency: EVERY_TIME }],
  exclusions: [],
  reminderMinutes: null,
  createdAt: "t",
  updatedAt: "t",
  ...patch,
});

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

const execution = (key: string, status: AgendaExecution["businessStatus"], minutes = 20, rank = 1, routineId = "r1"): AgendaExecution => {
  const startedAt = new Date(`${key}:00`);
  return {
    executionId: `x-${routineId}-${key}-${rank}`,
    sessionId: "s-a",
    sessionName: "",
    startedAt: startedAt.toISOString(),
    endedAt: status === null ? null : new Date(startedAt.getTime() + minutes * 60_000).toISOString(),
    businessStatus: status,
    link: { routineId, occurrenceKey: key, rank },
  };
};

function plan({
  routines = [routine()],
  executions = [] as readonly AgendaExecution[],
  versions = [{ effectiveFrom: START, anchorDate: START, setting: setting() }] as readonly CalendarVersion[],
  deleted = [] as readonly string[],
  stored = undefined as readonly Routine[] | undefined,
  previewed = undefined as ReadonlySet<string> | undefined,
} = {}) {
  const started = new Set(executions.flatMap((item) => (item.link === null ? [] : [`${item.link.routineId}|${item.link.occurrenceKey}`])));
  const all = (stored ?? routines).flatMap((item) => withExpiry(routineOccurrences(item, (id, key) => started.has(`${id}|${key}`)), new Date(NOW)));
  // Occurrence supprimée avec trace (D-568) : toutes ses séances marquées supprimées.
  const deletedOccurrences: Occurrence[] = all
    .filter((occurrence) => deleted.includes(occurrence.key))
    .map((occurrence) => ({ ...occurrence, sessions: occurrence.sessions.map((session) => ({ ...session, deleted: true })) }));
  return buildProgramPlan({
    calendar: computeProgramCalendar(versions),
    versions,
    today: TODAY,
    routines,
    occurrences: all.filter((occurrence) => !deleted.includes(occurrence.key)),
    deletedOccurrences,
    executions,
    projections,
    isPlannable: () => true,
    now: NOW,
    displayName: (item) => item.name,
    ...(previewed !== undefined ? { previewedRoutineIds: previewed } : {}),
  });
}

describe("recette du 27/12/2026 : répétition « Aucune » dans un programme en cycles (D-719)", () => {
  // Trois cycles de deux semaines (charge 1 semaine, allégée 1 semaine) sur les 6 semaines du programme.
  const cycles = [0, 14, 28].map((offset) => ({ start: addDays(START, offset), loadEnd: addDays(START, offset + 6), end: addDays(START, offset + 13) }));
  const once = routine({ programId: "prog-1", repetition: null, cycleWindow: { start: 0, end: "CYCLE_END" }, programCycles: cycles });

  it("une séance par cycle ; la barre couvre tous les cycles, jusqu'à la fin du programme (pas seulement jusqu'au début du dernier cycle)", () => {
    const model = plan({ routines: [once] });
    expect(model.routines[0]!.marks.map((mark) => mark.day)).toEqual(cycles.map((cycle) => cycle.start));
    expect(model.routines[0]).toMatchObject({ start: START, end: END });
  });

  it("hors programme en cycles : « Aucune » reste une seule séance, barre d'un jour", () => {
    const model = plan({ routines: [routine({ repetition: null, startDate: "2026-11-10" })] });
    expect(model.routines[0]).toMatchObject({ start: "2026-11-10", end: "2026-11-10" });
  });
});

describe("points 101 et 104 (16/12/2026) : routine recalculée, pas encore enregistrée", () => {
  const shownRoutine = routine({ startDate: "2026-11-30", repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2026-12-06" } } });
  const storedRoutine = routine({ startDate: "2026-11-23", repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2026-12-06" } } });

  it("la barre suit les nouvelles dates ; les séances à venir de la routine enregistrée hors de ces dates ne sont ni marquées ni comptées", () => {
    const model = plan({ routines: [shownRoutine], stored: [storedRoutine], previewed: new Set(["r1"]) });
    expect(model.routines[0]).toMatchObject({ start: "2026-11-30", end: "2026-12-06" });
    expect(model.routines[0]!.marks.map((mark) => mark.day)).toEqual(["2026-11-30", "2026-12-03"]);
  });

  it("sans recalcul (routine enregistrée) : la barre couvre toujours ses séances, même hors de ses dates (exécution à sa date réelle)", () => {
    const model = plan({ routines: [shownRoutine], stored: [storedRoutine] });
    expect(model.routines[0]).toMatchObject({ start: "2026-11-23" });
  });

  it("une séance réalisée hors des nouvelles dates garde sa place", () => {
    const model = plan({ routines: [shownRoutine], stored: [routine({ startDate: "2026-11-16", repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2026-12-06" } } })], previewed: new Set(["r1"]), executions: [execution("2026-11-16T08:00", "COMPLETED")] });
    expect(model.routines[0]!.start).toBe("2026-11-16");
    expect(model.routines[0]!.marks.find((mark) => mark.day === "2026-11-16")?.state).toBe("COMPLETED");
    expect(model.routines[0]!.marks.some((mark) => mark.day === "2026-11-23")).toBe(false);
  });
});

describe("marques et comptage (D-672)", () => {
  it("une marque par séance aux états de l'Agenda ; « prévues », « réalisées », durées prévue et réalisée", () => {
    const model = plan({
      executions: [execution("2026-11-02T08:00", "COMPLETED", 25), execution("2026-11-05T08:00", "PARTIAL"), execution("2026-11-09T08:00", "INTERRUPTED")],
    });
    const marks = model.routines[0]!.marks;
    expect(marks).toHaveLength(12);
    expect(marks.slice(0, 7).map((mark) => [mark.day, mark.state])).toEqual([
      ["2026-11-02", "COMPLETED"],
      ["2026-11-05", "PARTIAL"],
      ["2026-11-09", "STOPPED"],
      ["2026-11-12", "LATE"],
      ["2026-11-16", "LATE"],
      ["2026-11-19", "LATE"],
      ["2026-11-23", "UPCOMING"],
    ]);
    const all = model.count(START, END);
    expect(all).toEqual({ planned: 12, done: 1, plannedSeconds: 12 * 900, nature: "EXACT", doneSeconds: 25 * 60 });
    // Semaine du 2 novembre : 2 prévues, 1 réalisée.
    expect(model.count("2026-11-02", "2026-11-08")).toMatchObject({ planned: 2, done: 1 });
  });

  it("séance lancée non terminée : marque « à venir » jusqu'à son état final", () => {
    const model = plan({ executions: [execution("2026-11-19T08:00", null)] });
    expect(model.routines[0]!.marks.find((mark) => mark.day === "2026-11-19")?.state).toBe("UPCOMING");
  });

  it("occurrence supprimée : marque grise, hors de « prévues » et de « réalisées »", () => {
    const model = plan({ deleted: ["2026-11-23T08:00"] });
    expect(model.routines[0]!.marks.find((mark) => mark.day === "2026-11-23")?.state).toBe("DELETED");
    expect(model.count(START, END).planned).toBe(11);
  });

  it("durée prévue qualifiée : estimée (« ≈ ») dès qu'une séance l'est ; parcours : une marque par séance", () => {
    const model = plan({
      routines: [
        routine({
          entries: [
            { id: "e1", sessionId: "s-a", frequency: EVERY_TIME },
            { id: "e2", sessionId: "s-b", frequency: EVERY_TIME },
          ],
        }),
      ],
    });
    const week = model.count("2026-11-02", "2026-11-08");
    expect(week).toMatchObject({ planned: 4, plannedSeconds: 2 * (900 + 600), nature: "ESTIMATED" });
  });

  it("séance rendue un jour de repos (AR-2, AR-3) : marquée et comptée par le plan, le jour restant un repos", () => {
    // Repos de 2 jours tous les 10 jours, intégré : 10 et 11 novembre en repos. Occurrences fournies sans filtre de repos
    // (exception posée à la main, T2) : le plan ne les retire pas.
    const versions = [{ effectiveFrom: START, anchorDate: START, setting: setting({ rest: { durationDays: 2, cadenceDays: 10 } }) }];
    const model = plan({ versions, routines: [routine({ repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: "2026-11-12" } } })] });
    expect(model.dayOf("2026-11-10")?.rest).toBe(true);
    expect(model.dayOf("2026-11-11")?.rest).toBe(true);
    expect(model.dayOf("2026-11-12")?.rest).toBe(false);
    expect(model.marksOn("2026-11-10")).toHaveLength(1);
    expect(model.count("2026-11-10", "2026-11-11").planned).toBe(2);
  });
});

describe("jours du plan (D-633)", () => {
  it("débuts de période tous les 7 jours depuis le début ; transitions de phase ; barre bornée au programme", () => {
    const versions = [
      {
        effectiveFrom: START,
        anchorDate: START,
        setting: setting({
          phases: [
            { id: "p1", periods: 3, adjustDays: 0 },
            { id: "p2", periods: 3, adjustDays: 0 },
          ],
        }),
      },
    ];
    const model = plan({ versions, routines: [routine({ startDate: "2026-10-26" })] });
    expect(model.days.filter((day) => day.periodStart).map((day) => day.date)).toEqual([
      "2026-11-02",
      "2026-11-09",
      "2026-11-16",
      "2026-11-23",
      "2026-11-30",
      "2026-12-07",
    ]);
    expect(model.days.filter((day) => day.phaseStart).map((day) => day.date)).toEqual(["2026-11-23"]);
    expect(model.routines[0]).toMatchObject({ start: START, end: END });
  });

  it("nouvelle version sans changement de découpage (phases modifiées le jour du début) : pas de repère au lendemain", () => {
    const base = setting({ phases: [{ id: "p1", periods: 6, adjustDays: 0 }] });
    const versions = [
      { effectiveFrom: START, anchorDate: START, setting: base },
      { effectiveFrom: addDays(START, 1), anchorDate: START, setting: { ...base, phases: [{ id: "p1", periods: 3, adjustDays: 0 }, { id: "p2", periods: 3, adjustDays: 0 }] } },
    ];
    const starts = plan({ versions, routines: [] }).days.filter((day) => day.periodStart).map((day) => day.date);
    expect(starts).not.toContain(addDays(START, 1));
    expect(starts).toContain(addDays(START, 7));
    // Découpage changé (durée de la période) : la date d'effet commence une période.
    const changed = [versions[0]!, { effectiveFrom: addDays(START, 3), anchorDate: START, setting: { ...base, periodDays: 5 } }];
    expect(plan({ versions: changed, routines: [] }).days.filter((day) => day.periodStart).map((day) => day.date)).toContain(addDays(START, 3));
  });

  it("repos intégrés ajoutés ou modifiés après le début (recette du 13/12/2026, « Tester ») : aucun repère aux dates d'effet ; inséré : repère", () => {
    const base = setting({ phases: [{ id: "p1", periods: 6, adjustDays: 0 }] });
    const rest = { durationDays: 2, cadenceDays: 7 } as LegacyRestInput;
    const versions = [
      { effectiveFrom: START, anchorDate: START, setting: base },
      { effectiveFrom: addDays(START, 1), anchorDate: START, setting: normalizeCalendarSetting({ ...base, rest }) },
      { effectiveFrom: addDays(START, 2), anchorDate: START, setting: normalizeCalendarSetting({ ...base, rest: { ...rest!, durationDays: 1 } }) },
    ];
    const starts = plan({ versions, routines: [] }).days.filter((day) => day.periodStart).map((day) => day.date);
    expect(starts.slice(0, 2)).toEqual([START, addDays(START, 7)]);
    const inserted = [versions[0]!, { effectiveFrom: addDays(START, 1), anchorDate: START, setting: normalizeCalendarSetting({ ...base, rest, restMode: "INSERTED" }) }];
    expect(plan({ versions: inserted, routines: [] }).days.filter((day) => day.periodStart).map((day) => day.date)).toContain(addDays(START, 1));
  });

  it("plan lu sur la structure (Hermann, 13/12/2026) : phases remplacées le jour du début, ni jour isolé ni repère collé", () => {
    const base = setting({ phases: [{ id: "p1", periods: 6, adjustDays: 0 }] });
    const changed = normalizeCalendarSetting({ ...base, rest: { durationDays: 2, cadenceDays: 7 } as LegacyRestInput, phases: [{ id: "m", periods: 1, adjustDays: 0 }, { id: "r", periods: 5, adjustDays: 0 }] });
    const versions = [
      { effectiveFrom: START, anchorDate: START, setting: base },
      { effectiveFrom: addDays(START, 1), anchorDate: START, setting: changed },
    ];
    const days = plan({ versions: structureVersions(versions), routines: [] }).days;
    expect(days.slice(0, 8).map((day) => day.phaseId)).toEqual(["m", "m", "m", "m", "m", "m", "m", "r"]);
    expect(days.filter((day) => day.periodStart).map((day) => day.date).slice(0, 2)).toEqual([START, addDays(START, 7)]);
    expect(days.filter((day) => day.phaseStart).map((day) => day.date)).toEqual([addDays(START, 7)]);
  });

  it("périodes calendaires : chaque lundi, et le premier jour", () => {
    const start = "2026-11-04";
    const versions = [{ effectiveFrom: start, anchorDate: start, setting: setting({ periodMode: "CALENDAR", prescribedDays: 19 }) }];
    const model = plan({ versions, routines: [] });
    expect(model.days.filter((day) => day.periodStart).map((day) => day.date)).toEqual(["2026-11-04", "2026-11-09", "2026-11-16"]);
  });
});

// [Frise à la semaine (D-672), test de `weekCell` — retiré le 13/12/2026 avec la vue (D-692, essai).]

describe("navigation (D-633, D-672)", () => {
  it("vue par défaut (Hermann, 18/12/2026 : « Frise au jour, toujours ») [jusqu'à 6 semaines, liste au-delà, calendrier une fois commencé (D-692) — remplacé]", () => {
    expect(defaultPlanView("2026-12-01", "2027-01-11", TODAY)).toBe("DAY");
    expect(defaultPlanView("2026-12-01", "2027-01-12", TODAY)).toBe("DAY");
    expect(defaultPlanView(START, END, TODAY)).toBe("DAY");
  });

  it("plage à l'ouverture : celle qui contient aujourd'hui (en cours), sinon le début ; pas d'une semaine ; arrêt aux bornes", () => {
    const start = "2026-09-15";
    const end = "2026-12-14"; // 91 jours
    expect(openingDay(start, end, TODAY)).toBe(TODAY);
    expect(openingDay("2027-01-04", "2027-02-01", TODAY)).toBe("2027-01-04");
    const day = windowFor("DAY", start, end, TODAY);
    // Semaine du programme qui contient le 20 novembre (celle du 17), bornée : la frise s'arrête à la fin du programme.
    expect(day.first).toBe("2026-11-03");
    expect(windowLast(day, end)).toBe("2026-12-14");
    expect(canShift(day, start, end, 1)).toBe(false);
    expect(canShift(day, start, end, -1)).toBe(true);
    expect(shiftWindow(day, start, end, -1).first).toBe("2026-10-27");
    // Liste et tableau (D-692) : tout le programme, sans flèches ; le jour de référence est gardé (semaine visée).
    for (const view of ["LIST", "TABLE"] as const) {
      const whole = windowFor(view, start, end, TODAY);
      expect(whole.first).toBe(TODAY);
      expect(windowLast(whole, end)).toBe(end);
      expect(canShift(whole, start, end, -1)).toBe(false);
      expect(canShift(whole, start, end, 1)).toBe(false);
      expect(shiftWindow(whole, start, end, 1)).toBe(whole);
      expect(windowFor(view, start, end, "2026-01-01").first).toBe(start);
    }
    expect(windowFor("DAY", start, end, start).first).toBe(start);
  });

  it("calendrier : un mois, du mois du début au mois de la fin ; semaines du lundi au dimanche", () => {
    const month = windowFor("MONTH", "2026-09-15", "2026-10-26", "2026-10-06");
    expect(month.first).toBe("2026-10-01");
    expect(canShift(month, "2026-09-15", "2026-10-26", 1)).toBe(false);
    expect(shiftWindow(month, "2026-09-15", "2026-10-26", -1).first).toBe("2026-09-01");
    const weeks = monthWeeks("2026-10-01");
    expect(weeks).toHaveLength(5);
    expect(weeks[0]![0]).toBe("2026-09-28");
    expect(weeks[4]![6]).toBe("2026-11-01");
  });
});

describe("migration 052 — vue du plan mémorisée (D-672)", () => {
  it("depuis la version 51 avec un programme : `plan_view` nulle ; écrite hors brouillon, sans changer l'empreinte ni `updated_at`", async () => {
    const db = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(db, undefined, 51);
    const owner = (await db.getFirstAsync<{ id: string }>("SELECT id FROM users"))!.id;
    await db.runAsync(
      "INSERT INTO programs (id, owner_id, name, objective, start_date, end_date, pain_tracking, terminated_at, created_at, updated_at) VALUES ('p', ?, 'P', NULL, '2030-08-01', '2030-08-31', 0, NULL, 'c', 'u')",
      [owner],
    );
    await migrateDatabase(db);
    expect(DATABASE_VERSION).toBe(84);
    expect(await db.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 84 });
    const repository = new SqliteProgramRepository(db);
    expect(await repository.planView("p")).toBeNull();
    const before = await repository.editFingerprint("p", []);
    await repository.setPlanView("p", "LIST");
    expect(await repository.planView("p")).toBe("LIST");
    expect(await repository.editFingerprint("p", [])).toBe(before);
    expect((await repository.get("p"))?.updatedAt).toBe("u");
    // Une modification du programme conserve la vue.
    const program = (await repository.get("p"))!;
    await repository.save({ ...program, name: "P2", updatedAt: "u2" });
    expect(await repository.planView("p")).toBe("LIST");
    await expect(db.runAsync("UPDATE programs SET plan_view = 'YEAR' WHERE id = 'p'")).rejects.toThrow();
  });
});

describe("migration 056 — vues liste et tableau mémorisées (D-692, essai)", () => {
  it("ancienne frise à la semaine relue comme « aucune vue » ; frise au jour et calendrier gardés ; liste et tableau dans la nouvelle colonne", async () => {
    const db = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(db, undefined, 55);
    const owner = (await db.getFirstAsync<{ id: string }>("SELECT id FROM users"))!.id;
    for (const [id, view] of [["w", "WEEK"], ["d", "DAY"], ["m", "MONTH"]] as const) {
      await db.runAsync(
        "INSERT INTO programs (id, owner_id, name, objective, start_date, end_date, pain_tracking, terminated_at, created_at, updated_at, plan_view) VALUES (?, ?, 'P', NULL, '2030-08-01', '2030-08-31', 0, NULL, 'c', 'u', ?)",
        [id, owner, view],
      );
    }
    await migrateDatabase(db);
    expect(await db.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 84 });
    const repository = new SqliteProgramRepository(db);
    expect(await repository.planView("w")).toBeNull();
    expect(await repository.planView("d")).toBe("DAY");
    expect(await repository.planView("m")).toBe("MONTH");
    await repository.setPlanView("w", "TABLE");
    expect(await repository.planView("w")).toBe("TABLE");
    expect(await db.getFirstAsync("SELECT plan_view, plan_view_trial FROM programs WHERE id = 'w'")).toEqual({ plan_view: null, plan_view_trial: "TABLE" });
    await repository.setPlanView("w", "MONTH");
    expect(await db.getFirstAsync("SELECT plan_view, plan_view_trial FROM programs WHERE id = 'w'")).toEqual({ plan_view: "MONTH", plan_view_trial: "MONTH" });
    await expect(db.runAsync("UPDATE programs SET plan_view_trial = 'WEEK' WHERE id = 'w'")).rejects.toThrow();
  });
});
