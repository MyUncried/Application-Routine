import { normalizeMovementName, type Movement } from "@/domain/activities/Movement";
import { formatLocalDate, occurrenceInstant, type LocalDate } from "@/domain/planning/Routine";
import {
  COMPLETES_DEMO_FAMILY_CATALOGUE,
  COMPLETES_DEMO_MOVEMENTS,
  COMPLETES_DEMO_PROGRAMS,
  COMPLETES_DEMO_SESSIONS,
  COMPLETES_DEMO_WEEKS,
  completesDemoOutcome,
  completesDemoPlayed,
  completesDemoStart,
  type CompletesDemoKey,
  type CompletesDemoProgram,
} from "@/domain/programs/completesDemoPrograms";
import type { Database } from "@/infrastructure/database/Database";

import { createProgram, createSessions, creationInstant, playExecution, slotsOf, withinTransaction, worldOf, type Clock, type Slot, type World } from "./createDemoPrograms";

/**
 * Jeux de test de l'écran Complètes (outil de développement de Routine BMAD, 31/12/2026 ; demande citée dans
 * `domain/programs/completesDemoPrograms.ts`). Même mécanique que les jeux Adhérence (`createAdherenceDemo`) : UNE transaction, mêmes
 * services et dépôts que l'iPhone (programme, routines, noyau d'exécution réel, raison de l'arrêt, ressenti et douleurs, action appliquée),
 * aucune donnée existante modifiée ni supprimée : chaque appui crée de nouveaux programmes (séances de même nom renommées « (2) » ;
 * mouvements des jeux réutilisés tels quels s'ils existent déjà). Seule différence : l'issue de chaque séance est imposée.
 */

export type CompletesDemoProgramReport = {
  readonly key: CompletesDemoKey;
  readonly programId: string;
  readonly name: string;
  readonly startDate: LocalDate;
  readonly endDate: LocalDate;
  readonly realized: number;
  readonly unfinished: number;
};

export type CompletesDemoReport = { readonly programs: readonly CompletesDemoProgramReport[] };

export async function createCompletesDemo(database: Database, options: { readonly now: Date; readonly newId: () => string }): Promise<CompletesDemoReport> {
  let report: CompletesDemoReport | null = null;
  await database.withExclusiveTransactionAsync(async (transaction) => {
    report = await writeCompletesDemo(withinTransaction(transaction), options.now, options.newId);
  });
  if (report === null) throw new Error("Jeux de test Complètes non créés.");
  return report;
}

/** Mouvements des jeux, avec leur famille gestuelle ; un mouvement de même nom déjà présent est réutilisé tel quel. */
async function ensureCompletesMovements(world: World): Promise<ReadonlyMap<string, string>> {
  const ids = new Map<string, string>();
  for (const movement of COMPLETES_DEMO_MOVEMENTS) {
    const key = normalizeMovementName(movement.name);
    const existing = (await world.movements.search(movement.name)).find((candidate) => normalizeMovementName(candidate.name) === key);
    if (existing !== undefined) {
      ids.set(movement.key, existing.id);
      continue;
    }
    const created: Movement = {
      id: world.newId(),
      name: movement.name,
      description: null,
      media: [],
      categoryId: movement.categoryId,
      bodyZoneIds: movement.bodyZoneIds,
      equipmentIds: [],
      specialtyIds: [],
      phases: [],
      nextPhaseId: 1,
      aliases: [],
      levelGroup: null,
      gesturalFamilies: [{ catalogueId: COMPLETES_DEMO_FAMILY_CATALOGUE, id: movement.key, label: movement.family }],
    };
    ids.set(movement.key, (await world.movements.create(created)).id);
  }
  return ids;
}

async function writeCompletesDemo(database: Database, now: Date, newId: () => string): Promise<CompletesDemoReport> {
  const clock: Clock = { now: new Date(now) };
  const world = worldOf(database, clock, newId);
  const today = formatLocalDate(now);
  const start = completesDemoStart(today);
  clock.now = creationInstant(start);
  const movementIds = await ensureCompletesMovements(world);
  const sessionIds = await createSessions(world, movementIds, COMPLETES_DEMO_SESSIONS);
  // D-551 : le suivi de la douleur suppose l'accord, valable pour toute l'application ; donné ici s'il manque (accord déjà donné conservé).
  if (COMPLETES_DEMO_PROGRAMS.some((definition) => definition.pain) && (await world.programs.painConsentAt()) === null) await world.programs.grantPainConsent();
  const reports: CompletesDemoProgramReport[] = [];
  for (const definition of COMPLETES_DEMO_PROGRAMS) {
    const program = await createProgram(
      world,
      {
        key: definition.key,
        name: definition.name,
        objective: definition.objective,
        format: "FREE",
        weeks: COMPLETES_DEMO_WEEKS,
        routines: definition.routines.map((routine) => ({ session: routine.session, weekdays: routine.weekdays, time: routine.time, fromWeek: 1, toWeek: COMPLETES_DEMO_WEEKS })),
        ...(definition.pain ? { pain: { from: 2, to: 2 } } : {}),
      },
      start,
      sessionIds,
      COMPLETES_DEMO_SESSIONS,
    );
    const played = (await slotsOf(world, program)).filter((slot) => completesDemoPlayed(slot.date, today));
    const counts = new Map<string, number>();
    const launches: Date[] = [];
    let unfinished = 0;
    for (const slot of played) {
      const routine = definition.routines[program.routineIds.indexOf(slot.routine.id)]!;
      const n = counts.get(slot.routine.id) ?? 0;
      counts.set(slot.routine.id, n + 1);
      const outcome = completesDemoOutcome(definition, routine, n);
      // Lancement 5 minutes après l'heure du créneau.
      const launch = new Date(occurrenceInstant(slot.date, slot.time).getTime() + 5 * 60_000);
      launches.push(launch);
      const status = await playExecution(world, slot as Slot, "DONE", launch, undefined, {
        ...(outcome.stop === undefined ? {} : { stop: outcome.stop }),
        ...(outcome.reason === undefined ? {} : { stopReason: outcome.reason }),
        ...(outcome.feeling === undefined ? {} : { feeling: outcome.feeling }),
        ...(outcome.painBefore === undefined ? {} : { painBefore: outcome.painBefore }),
        ...(outcome.painAfter === undefined ? {} : { painAfter: outcome.painAfter }),
        ...(outcome.painExercise === undefined ? {} : { painExercise: outcome.painExercise }),
      });
      if (status !== "COMPLETED") unfinished += 1;
    }
    await applyAction(world, definition, program.id, launches);
    reports.push({ key: definition.key, programId: program.id, name: definition.name, startDate: program.start, endDate: program.end, realized: played.length, unfinished });
  }
  clock.now = new Date(now);
  return { programs: reports };
}

/** Action prioritaire appliquée une heure avant le lancement de la `after`-ième séance réalisée en partant de la fin. */
async function applyAction(world: World, definition: CompletesDemoProgram, programId: string, launches: readonly Date[]): Promise<void> {
  const action = definition.action;
  if (action === undefined) return;
  const before = launches[launches.length - action.after];
  if (before === undefined) return;
  world.clock.now = new Date(before.getTime() - 3600_000);
  await world.programs.recordCompletionAction({ programId, track: action.track, action: action.action, subject: action.subject });
}
