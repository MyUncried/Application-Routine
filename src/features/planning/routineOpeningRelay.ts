import type { LocalDate, Routine } from "@/domain/planning/Routine";
import type { Occurrence } from "@/domain/planning/occurrences";
import type { Program } from "@/domain/programs/Program";

/**
 * Recette du 14/12/2026, 15 h 40 (Hermann : « Le problème de la page blanche n'est pas résolu », KO `d697-format` : « Ouvrir une
 * routine existante : une page blanche s'ouvre avant d'afficher le contenu ») : le Journal dépose la routine touchée et son
 * programme, déjà lus ; « Planifier » les reprend à sa première image, sans attendre de lecture. Même patron que
 * `planningSheetRelay` ; rien n'est persisté ici. Absent (autre écran, relais déjà repris) : « Planifier » lit la routine.
 * `program` : `null` sans programme ; `undefined` : programme non connu du Journal (lu par « Planifier »).
 * `startedOn` (D-706) : date de la première séance réalisée, `null` si la routine n'a pas commencé ; absent : lue par « Planifier ».
 */
export type RoutineOpening = { readonly routine: Routine; readonly program: Program | null | undefined; readonly startedOn?: LocalDate | null };

let pending: RoutineOpening | null = null;

export function primeRoutineOpening(opening: RoutineOpening): void {
  pending = opening;
}

/** Reprend (et retire) l'ouverture déposée pour `routineId` ; `null` sinon. */
export function takeRoutineOpening(routineId: string): RoutineOpening | null {
  const found = pending !== null && pending.routine.id === routineId ? pending : null;
  pending = null;
  return found;
}

/**
 * Vidéo iPhone de Hermann du 27/12/2026, 19:00 (« une page blanche, puis des informations affichées dans un drôle d'ordre ») et
 * décision du 27/12/2026 (« quand les données sont en mémoire, l'écran s'affiche aussitôt, complet, sans écran vide ») : l'Agenda et
 * le Plan déposent le créneau touché et sa routine, déjà lus (mêmes lectures que `PlanningService.getOccurrence`) ; « Planifier » les
 * reprend à sa première image. Absent : le créneau est lu comme avant. Rien n'est persisté ici.
 */
export type OccurrenceOpening = { readonly routine: Routine; readonly occurrence: Occurrence };

let pendingOccurrence: OccurrenceOpening | null = null;

export function primeOccurrenceOpening(opening: OccurrenceOpening): void {
  pendingOccurrence = opening;
}

/** Reprend (et retire) le créneau déposé pour `routineId` / `occurrenceKey` ; `null` sinon. */
export function takeOccurrenceOpening(routineId: string, occurrenceKey: string): OccurrenceOpening | null {
  const found = pendingOccurrence !== null && pendingOccurrence.routine.id === routineId && pendingOccurrence.occurrence.key === occurrenceKey ? pendingOccurrence : null;
  pendingOccurrence = null;
  return found;
}
