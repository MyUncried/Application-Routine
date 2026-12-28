import { EVERY_TIME, type Routine } from "@/domain/planning/Routine";
import type { AgendaExecution, OccurrenceExecution } from "@/domain/planning/occurrenceExecutions";
import type { DashboardSession } from "@/features/programs/programDashboard";
import type { ProgramExecutionFeedback, ProgramPainReading } from "@/domain/programs/ProgramRepository";
import type { ProgramDashboardReads } from "@/features/programs/ProgramService";

/**
 * Données de test du tableau de bord d'un programme (D-722, DSF du 28/12/2026) — communes aux tests du calcul et de l'écran.
 * Programme du lundi 5 au dimanche 25 août 2030 (3 semaines). Routine r1 : lundi, mercredi, vendredi à 8 h, « Mobilité genou » (9 séances) ;
 * routine r2 : mardi 6 août à 18 h, « Renfo » (1 séance). N = 10. Aujourd'hui : mercredi 14 août, midi (semaine 2).
 */

export const NOW = new Date(2030, 7, 14, 12, 0);

export const base = { exclusions: [], reminderMinutes: null, programId: "p1", createdAt: "2030-08-01T00:00:00.000Z", updatedAt: "2030-08-01T00:00:00.000Z" } as const;

export const r1: Routine = {
  ...base,
  id: "r1",
  name: "Mobilité",
  startDate: "2030-08-05",
  time: "08:00",
  repetition: { unit: "WEEK", every: 1, weekdays: [1, 3, 5], end: { kind: "UNTIL", date: "2030-08-25" } },
  entries: [{ id: "e1", sessionId: "sA", frequency: EVERY_TIME }],
};
export const r2: Routine = { ...base, id: "r2", name: "Renfo", startDate: "2030-08-06", time: "18:00", repetition: null, entries: [{ id: "e2", sessionId: "sB", frequency: EVERY_TIME }] };
/** D-721 : séance replanifiée le mardi 13 août à 18 h pour le créneau manqué du vendredi 9 août (r1, « Mobilité genou »). */
export const r3: Routine = {
  ...base,
  id: "r3",
  name: "Mobilité",
  startDate: "2030-08-13",
  time: "18:00",
  repetition: null,
  entries: [{ id: "e3", sessionId: "sA", frequency: EVERY_TIME }],
  replacesSlot: { routineId: "r1", occurrenceKey: "2030-08-09T08:00", sessionId: "sA" },
};

export const SESSIONS = new Map<string, DashboardSession>([
  [
    "sA",
    {
      name: "Mobilité genou",
      categories: [{ key: "c1", name: "Mobilité", color: "#0508E5" }],
      zones: [
        { key: "z1", name: "Genou" },
        { key: "z2", name: "Hanche" },
      ],
      durationSeconds: 2700,
    },
  ],
  ["sB", { name: "Renfo", categories: [{ key: "c2", name: "Renforcement", color: "#2E9E5B" }], zones: [{ key: "z1", name: "Genou" }], durationSeconds: null }],
]);

export type Done = { readonly id: string; readonly routineId: string; readonly key: string; readonly sessionId: string; readonly start: Date; readonly minutes: number | null; readonly status?: OccurrenceExecution["businessStatus"] };

export function readsOf(
  routines: readonly Routine[],
  done: readonly Done[],
  distances: ReadonlyMap<string, number> = new Map(),
  painBefore: readonly ProgramPainReading[] = [],
  feelings: ReadonlyMap<string, readonly ProgramExecutionFeedback[]> = new Map(),
): ProgramDashboardReads {
  const executions: OccurrenceExecution[] = done.map((item) => ({
    executionId: item.id,
    routineId: item.routineId,
    occurrenceKey: item.key,
    rank: 1,
    sessionId: item.sessionId,
    startedAt: item.start.toISOString(),
    businessStatus: item.status === undefined ? "COMPLETED" : item.status,
  }));
  const times = new Map<string, AgendaExecution>(
    done.map((item) => [
      item.id,
      {
        executionId: item.id,
        sessionId: item.sessionId,
        sessionName: "",
        startedAt: item.start.toISOString(),
        endedAt: item.minutes === null ? null : new Date(item.start.getTime() + item.minutes * 60000).toISOString(),
        businessStatus: item.status === undefined ? "COMPLETED" : item.status,
        link: { routineId: item.routineId, occurrenceKey: item.key, rank: 1 },
      },
    ]),
  );
  return { routines, executions, times, distances, archived: new Set(), painBefore, feelings };
}

export const at = (day: number, hour = 8) => new Date(2030, 7, day, hour, 0);

/** 5 août 45 min ; 7 août partielle 30 min ; 9 août non réalisée (manquée) ; 12 août 60 min, 2 km. */
export const DONE: readonly Done[] = [
  { id: "x1", routineId: "r1", key: "2030-08-05T08:00", sessionId: "sA", start: at(5), minutes: 45 },
  { id: "x2", routineId: "r1", key: "2030-08-07T08:00", sessionId: "sA", start: at(7), minutes: 30, status: "PARTIAL" },
  { id: "x3", routineId: "r1", key: "2030-08-12T08:00", sessionId: "sA", start: at(12), minutes: 60 },
];
