import { describe, expect, it } from "@jest/globals";

import { EVERY_TIME, type Routine, type RoutineEntry } from "@/domain/planning/Routine";
import type { AgendaExecution } from "@/domain/planning/occurrenceExecutions";
import { routineOccurrences, withExpiry } from "@/domain/planning/occurrences";
import { buildAgendaGroups, type AgendaListView } from "@/features/planning/agendaCards";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";

/**
 * D-714 (Hermann, 23/12/2026) — Historique et Agenda séparés. Historique : ce qui s'est passé, à la date réelle. Agenda : ce qui est
 * prévu, à la date prévue. Répartition de chaque cas, sans écran ; une suite verte ne remplace pas la recette sur iPhone.
 */

const entry = (sessionId: string): RoutineEntry => ({ id: `e-${sessionId}`, sessionId, frequency: EVERY_TIME });
const at = (day: number, hours: number, minutes = 0) => new Date(2030, 7, day, hours, minutes);
const iso = (day: number, hours: number, minutes = 0) => at(day, hours, minutes).toISOString();
const projection = (id: string, name: string) =>
  ({ id, name, status: "ACTIVE", duration: { kind: "exact", seconds: 600 }, bodyZoneIds: [], categories: [], tree: [] }) as unknown as SessionCatalogueProjection;
const projections = new Map([
  ["s-a", projection("s-a", "Échauffement")],
  ["s-b", projection("s-b", "Étirement")],
]);
const routine = (patch: Partial<Routine>): Routine => ({
  id: "r",
  name: "Matin",
  startDate: "2030-08-05",
  time: "08:00",
  repetition: null,
  entries: [entry("s-a")],
  exclusions: [],
  reminderMinutes: null,
  createdAt: "t",
  updatedAt: "t",
  ...patch,
});
const execution = (patch: Partial<AgendaExecution>): AgendaExecution => ({
  executionId: "x",
  sessionId: "s-a",
  sessionName: "Échauffement",
  startedAt: iso(5, 8, 5),
  endedAt: iso(5, 8, 15),
  businessStatus: "COMPLETED",
  link: { routineId: "r", occurrenceKey: "2030-08-05T08:00", rank: 1 },
  ...patch,
});

function build(view: AgendaListView, routines: readonly Routine[], executions: readonly AgendaExecution[], nowAt: Date) {
  const started = new Set(executions.flatMap((item) => (item.link === null ? [] : [`${item.link.routineId}|${item.link.occurrenceKey}`])));
  const occurrences = routines.flatMap((item) => withExpiry(routineOccurrences(item, (id, key) => started.has(`${id}|${key}`)), nowAt));
  return buildAgendaGroups({ occurrences, executions, projections, isPlannable: () => true, routineFilter: null, now: nowAt.getTime(), view });
}

/** Jour → cartes `[titre, statut, faite le, prévue le]`. */
function summary(groups: ReturnType<typeof build>) {
  return Object.fromEntries(
    [...groups.entries()].map(([day, list]) => [day, list.flatMap((group) => group.cards.map((card) => [card.title, card.status, card.doneOn ?? null, card.plannedOn ?? null]))]),
  );
}

describe("D-714 — répartition Historique / Agenda", () => {
  it("séance faite à l'heure : Historique à sa date réelle ; plus dans l'Agenda une fois le créneau passé", () => {
    const routines = [routine({})];
    const executions = [execution({})];
    const now = at(5, 12);
    expect(summary(build("history", routines, executions, now))).toEqual({ "2030-08-05": [["Échauffement", "COMPLETED", null, null]] });
    expect(summary(build("agenda", routines, executions, now))).toEqual({});
  });

  it("séance seule faite en avance : Agenda sur son créneau, faite, « faite le » ; Historique au jour du lancement, « prévue le »", () => {
    const routines = [routine({ startDate: "2030-08-12" })];
    const executions = [execution({ startedAt: iso(5, 10), endedAt: iso(5, 10, 20), link: { routineId: "r", occurrenceKey: "2030-08-12T08:00", rank: 1 } })];
    const now = at(5, 12);
    expect(summary(build("agenda", routines, executions, now))).toEqual({ "2030-08-12": [["Échauffement", "COMPLETED", "2030-08-05", null]] });
    expect(summary(build("history", routines, executions, now))).toEqual({ "2030-08-05": [["Échauffement", "COMPLETED", null, "2030-08-12"]] });
  });

  it("rattrapage : créneau passé non expiré dans l'Agenda seulement, encore lançable ; une fois rattrapé, Historique à la date réelle", () => {
    const routines = [routine({ startDate: "2030-08-04" })];
    const now = at(5, 12);
    const agenda = build("agenda", routines, [], now);
    expect(summary(agenda)).toEqual({ "2030-08-04": [["Échauffement", "MISSED", null, null]] });
    expect(agenda.get("2030-08-04")![0]!.cards[0]!.action).toBe("START_CHAIN");
    expect(summary(build("history", routines, [], now))).toEqual({});
    const caughtUp = [execution({ startedAt: iso(5, 9), endedAt: iso(5, 9, 10), link: { routineId: "r", occurrenceKey: "2030-08-04T08:00", rank: 1 } })];
    expect(summary(build("history", routines, caughtUp, now))).toEqual({ "2030-08-05": [["Échauffement", "COMPLETED", null, null]] });
    expect(summary(build("agenda", routines, caughtUp, now))).toEqual({});
  });

  it("créneau expiré sans exécution : Historique seulement, à sa date prévue, comme expiré", () => {
    const routines = [routine({})];
    const now = at(20, 12);
    expect(summary(build("history", routines, [], now))).toEqual({ "2030-08-05": [["Échauffement", "EXPIRED", null, null]] });
    expect(summary(build("agenda", routines, [], now))).toEqual({});
  });

  it("parcours fait en avance et à cheval sur minuit : Historique groupé au jour du lancement ; Agenda sur son créneau, fait", () => {
    const routines = [routine({ startDate: "2030-08-12", time: "23:30", entries: [entry("s-a"), entry("s-b")] })];
    const key = "2030-08-12T23:30";
    const executions = [
      execution({ startedAt: iso(5, 23, 35), endedAt: iso(5, 23, 45), link: { routineId: "r", occurrenceKey: key, rank: 1 } }),
      execution({ executionId: "y", sessionId: "s-b", sessionName: "Étirement", startedAt: iso(6, 0, 10), endedAt: iso(6, 0, 20), businessStatus: "PARTIAL", link: { routineId: "r", occurrenceKey: key, rank: 2 } }),
    ];
    const now = at(6, 9);
    const history = build("history", routines, executions, now);
    expect(summary(history)).toEqual({
      "2030-08-05": [
        ["Échauffement", "COMPLETED", null, "2030-08-12"],
        ["Étirement", "PARTIAL", null, "2030-08-12"],
      ],
    });
    expect(history.get("2030-08-05")![0]!.parcours).toBe(true);
    expect(summary(build("agenda", routines, executions, now))).toEqual({
      "2030-08-12": [
        ["Échauffement", "COMPLETED", "2030-08-05", null],
        ["Étirement", "PARTIAL", "2030-08-06", null],
      ],
    });
  });

  // Recette du 25/12/2026 (ligne d714-expire) : trace « Supprimée » (D-568) d'un créneau passé — plus prévue, hors de l'Agenda.
  it("trace « Supprimée » d'un créneau passé : ni Agenda ni Historique ; le Plan la garde ; trace du jour encore dans l'Agenda", () => {
    const trace = () =>
      routineOccurrences(routine({}), () => false).map((occurrence) => ({
        ...occurrence,
        deleted: true as const,
        sessions: occurrence.sessions.map((session) => ({ ...session, deleted: true as const })),
      }));
    const run = (view: AgendaListView | undefined, nowAt: Date) =>
      buildAgendaGroups({ occurrences: [], executions: [], projections, isPlannable: () => true, routineFilter: null, now: nowAt.getTime(), deletedOccurrences: trace(), ...(view === undefined ? {} : { view }) });
    const later = at(6, 9);
    expect(summary(run("agenda", later))).toEqual({});
    expect(summary(run("history", later))).toEqual({});
    expect(summary(run(undefined, later))).toEqual({ "2030-08-05": [["Échauffement", "DELETED", null, null]] });
    const sameDay = at(5, 12);
    expect(summary(run("agenda", sameDay))).toEqual({ "2030-08-05": [["Échauffement", "DELETED", null, null]] });
    expect(run("agenda", sameDay).get("2030-08-05")![0]!.cards[0]!.restorable).toBe(true);
  });

  it("parcours passé, expiré, avec une Séance supprimée : ni la trace ni le créneau dans l'Agenda ; Historique : la Séance expirée", () => {
    const base = routine({ entries: [entry("s-a"), entry("s-b")] });
    const now = at(20, 12);
    const occurrences = withExpiry(routineOccurrences(base, () => false), now).map((occurrence) => ({
      ...occurrence,
      contents: occurrence.contents.slice(0, 1),
      sessions: occurrence.sessions.map((session, index) => (index === 1 ? { ...session, active: false, deleted: true as const } : session)),
    }));
    const run = (view: AgendaListView) => buildAgendaGroups({ occurrences, executions: [], projections, isPlannable: () => true, routineFilter: null, now: now.getTime(), view });
    expect(summary(run("agenda"))).toEqual({});
    expect(summary(run("history"))).toEqual({ "2030-08-05": [["Échauffement", "EXPIRED", null, null]] });
  });

  it("séance hors planification : Historique seulement, à sa date réelle", () => {
    const executions = [execution({ executionId: "f", startedAt: iso(5, 17), endedAt: iso(5, 17, 10), link: null })];
    const now = at(5, 20);
    expect(summary(build("history", [], executions, now))).toEqual({ "2030-08-05": [["Échauffement", "COMPLETED", null, null]] });
    expect(summary(build("agenda", [], executions, now))).toEqual({});
  });
});
