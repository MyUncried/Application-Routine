import { endDateForCount, forEndUnit, type LocalDate, type Routine } from "./Routine";
import type { RoutineLevel } from "./routineLevels";

/**
 * D-705, mode « Par phase » (registre ch. 07 ; Hermann, 17/12/2026 : « chaque palier choisit sa phase conformément à leur
 * progression » ; « P1 est réglable. Avant P1 on utilise les paramètres de référence de la séance ») : phases de la routine, début
 * d'une phase et phases par défaut des paliers. Fonctions pures, partagées par la fenêtre Paliers, le service et la migration 067.
 */

type PhaseDay = { readonly date: LocalDate; readonly phaseId: string | null };

/** Dernier jour de la routine (fin réglée, ou date calculée d'une fin en nombre de séances) ; sans répétition : son début. */
export function routineLastDay(routine: Pick<Routine, "startDate" | "repetition">): LocalDate {
  const repetition = routine.repetition;
  if (repetition === null) return routine.startDate;
  return repetition.end.kind === "UNTIL" ? repetition.end.date : endDateForCount(forEndUnit(repetition), routine.startDate, repetition.end.count);
}

/**
 * Phases que la routine traverse, dans l'ordre, de son premier jour à son dernier : la première est celle du jour de début, à défaut
 * celle du premier jour qui a une phase (un repos intégré appartient à sa phase, un repos inséré à aucune). Une phase reprise après un
 * repos inséré n'est comptée qu'une fois.
 */
export function routinePhaseIds(days: readonly PhaseDay[], routineStart: LocalDate, routineEnd: LocalDate): string[] {
  const phases: string[] = [];
  for (const day of days) {
    if (day.date < routineStart || day.date > routineEnd || day.phaseId === null) continue;
    if (!phases.includes(day.phaseId)) phases.push(day.phaseId);
  }
  return phases;
}

/**
 * Date de début d'un palier en Par phase : premier jour de sa phase, même un repos intégré ; une routine qui commence en milieu de
 * phase : son premier jour. `null` : phase absente du calendrier.
 */
export function phaseStartDate(days: readonly PhaseDay[], phaseId: string, routineStart: LocalDate): LocalDate | null {
  const first = days.find((day) => day.phaseId === phaseId);
  if (first === undefined) return null;
  return first.date < routineStart ? routineStart : first.date;
}

/**
 * Phase de chaque palier, dans l'ordre des paliers : la phase connue si elle vient après celle du palier précédent, sinon la phase
 * suivante de la routine ; plus de phase : \`null\` (« Non atteint »), et les paliers suivants aussi. P1 sans phase connue : la phase où
 * commence la routine.
 */
export function levelPhasesInOrder(
  levels: readonly Pick<RoutineLevel, "id" | "position">[],
  routinePhases: readonly string[],
  known: (levelId: string) => string | null | undefined,
): Map<string, string | null> {
  const result = new Map<string, string | null>();
  let previous = -1;
  for (const level of [...levels].sort((a, b) => a.position - b.position)) {
    if (previous === Number.POSITIVE_INFINITY) {
      result.set(level.id, null);
      continue;
    }
    const wanted = known(level.id);
    const at = wanted == null ? -1 : routinePhases.indexOf(wanted);
    const index = at > previous ? at : previous + 1;
    if (index >= routinePhases.length) {
      result.set(level.id, null);
      previous = Number.POSITIVE_INFINITY;
      continue;
    }
    result.set(level.id, routinePhases[index]!);
    previous = index;
  }
  return result;
}

/**
 * Phases proposées à la roulette d'un palier : après celle du palier précédent, avant celle du palier suivant (positions). Palier
 * précédent « Non atteint » (phase absente de la routine) : aucune. `previousPhaseId` `undefined` : premier palier.
 */
export function selectablePhaseIndexes(routinePhases: readonly string[], previousPhaseId: string | null | undefined, nextPhaseId: string | null | undefined): number[] {
  if (previousPhaseId === null || (previousPhaseId !== undefined && !routinePhases.includes(previousPhaseId))) return [];
  const from = previousPhaseId === undefined ? 0 : routinePhases.indexOf(previousPhaseId) + 1;
  const nextAt = nextPhaseId == null ? -1 : routinePhases.indexOf(nextPhaseId);
  const to = nextAt < 0 ? routinePhases.length : nextAt;
  const indexes: number[] = [];
  for (let index = Math.max(0, from); index < to; index += 1) indexes.push(index);
  return indexes;
}
