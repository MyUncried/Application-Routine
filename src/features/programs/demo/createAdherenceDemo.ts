import { addDays, formatLocalDate, occurrenceInstant, weekdayOf, type LocalDate } from "@/domain/planning/Routine";
import { ADHERENCE_DEMO_PROGRAMS, ADHERENCE_DEMO_SESSION_KEYS, adherenceDemoOutcome, adherenceDemoStarts, type AdherenceDemoKey, type AdherenceDemoRoutine } from "@/domain/programs/adherenceDemoPrograms";
import { DEMO_SESSIONS } from "@/domain/programs/demoPrograms";
import type { Database } from "@/infrastructure/database/Database";
import { programWeekOf } from "@/features/programs/programDashboard";

import { createProgram, createSessions, creationInstant, ensureMovements, playExecution, slotsOf, withinTransaction, worldOf, type Clock } from "./createDemoPrograms";

/**
 * Jeux de test de l'écran Adhérence (outil de développement de Routine BMAD, 29/12/2026 ; demande de Hermann citée dans
 * `domain/programs/adherenceDemoPrograms.ts`). Même mécanique que les programmes de démonstration (`createDemoPrograms`) : UNE transaction,
 * mêmes services et dépôts que l'iPhone, aucune donnée existante modifiée (mouvements de même nom réutilisés, séances de même nom
 * renommées « (2) »). Seule différence : l'issue de chaque créneau est imposée (`adherenceDemoOutcome`), jamais tirée.
 */

export type AdherenceDemoProgramReport = {
  readonly key: AdherenceDemoKey;
  readonly programId: string;
  readonly name: string;
  readonly startDate: LocalDate;
  readonly endDate: LocalDate;
  readonly slots: number;
  readonly done: number;
  /** Créneaux laissés non faits, manqués (délai de rattrapage écoulé). */
  readonly missed: number;
  /** Créneaux non faits encore rattrapables ou à venir. */
  readonly pending: number;
};

export type AdherenceDemoReport = { readonly programs: readonly AdherenceDemoProgramReport[] };

export async function createAdherenceDemo(database: Database, options: { readonly now: Date; readonly newId: () => string }): Promise<AdherenceDemoReport> {
  let report: AdherenceDemoReport | null = null;
  await database.withExclusiveTransactionAsync(async (transaction) => {
    report = await writeAdherenceDemo(withinTransaction(transaction), options.now, options.newId);
  });
  if (report === null) throw new Error("Jeux de test Adhérence non créés.");
  return report;
}

async function writeAdherenceDemo(database: Database, now: Date, newId: () => string): Promise<AdherenceDemoReport> {
  const clock: Clock = { now: new Date(now) };
  const world = worldOf(database, clock, newId);
  const today = formatLocalDate(now);
  const starts = adherenceDemoStarts(today);
  // Mouvements et séances : créés au début du plus ancien jeu.
  clock.now = creationInstant(addDays(starts.ADHERENCE_ADVICE, -1));
  const movementIds = await ensureMovements(world);
  const sessionIds = await createSessions(world, movementIds, DEMO_SESSIONS.filter((session) => ADHERENCE_DEMO_SESSION_KEYS.includes(session.key)));
  const reports: AdherenceDemoProgramReport[] = [];
  for (const definition of ADHERENCE_DEMO_PROGRAMS) {
    const program = await createProgram(world, definition, starts[definition.key], sessionIds);
    const currentWeek = programWeekOf(program.start, today);
    const counts = { done: 0, missed: 0, pending: 0 };
    const slots = await slotsOf(world, program);
    for (const slot of slots) {
      const routine = definition.routines[program.routineIds.indexOf(slot.routine.id)] as AdherenceDemoRoutine;
      const outcome = adherenceDemoOutcome(routine, programWeekOf(program.start, slot.date), weekdayOf(slot.date), currentWeek);
      if (outcome === "MISSED") counts.missed += 1;
      else if (outcome === "PENDING") counts.pending += 1;
      else {
        // Séance terminée, lancée 5 minutes après l'heure du créneau.
        await playExecution(world, slot, "DONE", new Date(occurrenceInstant(slot.date, slot.time).getTime() + 5 * 60_000));
        counts.done += 1;
      }
    }
    reports.push({ key: definition.key, programId: program.id, name: definition.name, startDate: program.start, endDate: program.end, slots: slots.length, ...counts });
  }
  clock.now = new Date(now);
  return { programs: reports };
}
