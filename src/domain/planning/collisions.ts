import type { LocalDate, Routine } from "./Routine";
import { routineOccurrences, type IsOccurrenceStarted, type Occurrence } from "./occurrences";

/**
 * Programmes, lot 2b (plan directeur PR #475, § « Lot 2b — Recouvrements » ; matrice B14 à B16, B22, B23, O3 de
 * `docs/KODJO-Programme-bornage-routines-2026-12-10.md`). Module pur.
 *
 * - **Collision effective** (B15, seuil O3 : « Même séance de référence, même jour ») : une occurrence à venir de la routine
 *   examinée et une occurrence à venir d'une autre routine jouent la même séance le même jour. L'heure n'entre pas en compte.
 * - **Recouvrement informatif** (B14) : les deux routines ont, sur une période commune, une même séance à venir, mais jamais le
 *   même jour. Arbitrage de Hermann du 12/12/2026 (« Même séance seulement ») : deux routines sans séance commune ne sont pas
 *   signalées.
 * - **Historique** : une occurrence passée ou commencée n'est jamais présentée comme à résoudre.
 * - **« Garder les deux »** (B16) : une paire acceptée (séance, jour, routine et clé de chaque occurrence) n'est plus présentée ;
 *   elle tombe d'elle-même si l'une des deux occurrences change de jour ou de séance (la paire n'est plus la même).
 * Jamais de suppression ni de fusion automatique : ce module ne fait que constater.
 */

/** Occurrence d'une paire en collision : routine et clé d'origine (`AAAA-MM-JJTHH:MM`). */
export type CollisionSide = { readonly routineId: string; readonly key: string };

export type CollisionPair = {
  readonly sessionId: string;
  readonly date: LocalDate;
  /** Occurrence de la routine examinée. */
  readonly own: CollisionSide;
  /** Occurrence de l'autre routine. */
  readonly other: CollisionSide;
};

export type RoutineCollisions = { readonly routineId: string; readonly pairs: readonly CollisionPair[] };

export type CollisionReport = {
  /** Collisions effectives non acceptées, par autre routine (B15). */
  readonly collisions: readonly RoutineCollisions[];
  /** Autres routines en recouvrement informatif (B14), sans collision à présenter. */
  readonly overlaps: readonly string[];
};

export const EMPTY_COLLISION_REPORT: CollisionReport = { collisions: [], overlaps: [] };

/**
 * Identité d'une paire, indépendante du côté examiné : séance, jour, puis les deux occurrences dans l'ordre (routine, clé). C'est
 * la clé d'une acceptance « Garder les deux ».
 */
export function collisionPairId(pair: Pick<CollisionPair, "sessionId" | "date" | "own" | "other">): string {
  const sides = [pair.own, pair.other].map((side) => `${side.routineId}@${side.key}`).sort();
  return `${pair.sessionId}|${pair.date}|${sides[0]}|${sides[1]}`;
}

/** Occurrences à venir et non commencées, avec leurs séances jouées (actives). */
function upcoming(routine: Routine, today: LocalDate, isStarted: IsOccurrenceStarted): readonly Occurrence[] {
  return routineOccurrences(routine, isStarted).filter((occurrence) => !occurrence.started && occurrence.date >= today);
}

function playedSessions(occurrence: Occurrence): ReadonlySet<string> {
  return new Set(occurrence.contents.map((content) => content.sessionId));
}

/**
 * Collisions et recouvrements de `candidate` avec `others` (la routine elle-même et les routines archivées en sont exclues).
 * `accepted` : identités des paires déjà gardées (`collisionPairId`).
 */
export function routineCollisions(
  candidate: Routine,
  others: readonly Routine[],
  today: LocalDate,
  isStarted: IsOccurrenceStarted,
  accepted: ReadonlySet<string>,
): CollisionReport {
  const own = upcoming(candidate, today, isStarted);
  if (own.length === 0) return EMPTY_COLLISION_REPORT;
  const ownByDate = new Map<LocalDate, Occurrence[]>();
  for (const occurrence of own) ownByDate.set(occurrence.date, [...(ownByDate.get(occurrence.date) ?? []), occurrence]);
  const ownSessions = new Set(own.flatMap((occurrence) => [...playedSessions(occurrence)]));
  const ownFirst = own.reduce((first, occurrence) => (occurrence.date < first ? occurrence.date : first), own[0]!.date);
  const ownLast = own.reduce((last, occurrence) => (occurrence.date > last ? occurrence.date : last), own[0]!.date);
  const collisions: RoutineCollisions[] = [];
  const overlaps: string[] = [];
  for (const routine of others) {
    if (routine.id === candidate.id || (routine.archivedAt !== undefined && routine.archivedAt !== null)) continue;
    const theirs = upcoming(routine, today, isStarted);
    const pairs: CollisionPair[] = [];
    let collided = false;
    let shared = false;
    for (const occurrence of theirs) {
      const sessions = playedSessions(occurrence);
      if (occurrence.date >= ownFirst && occurrence.date <= ownLast && [...sessions].some((sessionId) => ownSessions.has(sessionId))) shared = true;
      for (const mine of ownByDate.get(occurrence.date) ?? []) {
        for (const sessionId of playedSessions(mine)) {
          if (!sessions.has(sessionId)) continue;
          collided = true;
          const pair: CollisionPair = {
            sessionId,
            date: occurrence.date,
            own: { routineId: candidate.id, key: mine.key },
            other: { routineId: routine.id, key: occurrence.key },
          };
          if (!accepted.has(collisionPairId(pair))) pairs.push(pair);
        }
      }
    }
    if (pairs.length > 0) collisions.push({ routineId: routine.id, pairs });
    // B14 : séance commune sans collision. Des collisions toutes gardées (B16) ne sont plus présentées, ni comme recouvrement.
    else if (shared && !collided) overlaps.push(routine.id);
  }
  return { collisions, overlaps };
}

/** Rapports de plusieurs routines examinées ensemble (période d'un programme) : une paire n'apparaît qu'une fois. */
export function mergeCollisionReports(reports: readonly CollisionReport[]): CollisionReport {
  const seen = new Set<string>();
  const byRoutine = new Map<string, CollisionPair[]>();
  const overlaps = new Set<string>();
  for (const report of reports) {
    for (const entry of report.collisions) {
      for (const pair of entry.pairs) {
        const id = collisionPairId(pair);
        if (seen.has(id)) continue;
        seen.add(id);
        byRoutine.set(entry.routineId, [...(byRoutine.get(entry.routineId) ?? []), pair]);
      }
    }
    for (const routineId of report.overlaps) overlaps.add(routineId);
  }
  const collisions = [...byRoutine].map(([routineId, pairs]) => ({ routineId, pairs }));
  return { collisions, overlaps: [...overlaps].filter((routineId) => !byRoutine.has(routineId)) };
}

export function collisionCount(report: CollisionReport): number {
  return report.collisions.reduce((total, entry) => total + entry.pairs.length, 0);
}

/** Store des paires gardées (« Garder les deux », B16). */
export interface CollisionAcceptanceRepository {
  acceptedIds(): Promise<ReadonlySet<string>>;
  accept(pairs: readonly CollisionPair[], acceptedAt: string): Promise<void>;
}
