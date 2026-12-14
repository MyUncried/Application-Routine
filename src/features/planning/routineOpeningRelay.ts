import type { Routine } from "@/domain/planning/Routine";
import type { Program } from "@/domain/programs/Program";

/**
 * Recette du 14/12/2026, 15 h 40 (Hermann : « Le problème de la page blanche n'est pas résolu », KO `d697-format` : « Ouvrir une
 * routine existante : une page blanche s'ouvre avant d'afficher le contenu ») : le Journal dépose la routine touchée et son
 * programme, déjà lus ; « Planifier » les reprend à sa première image, sans attendre de lecture. Même patron que
 * `planningSheetRelay` ; rien n'est persisté ici. Absent (autre écran, relais déjà repris) : « Planifier » lit la routine.
 * `program` : `null` sans programme ; `undefined` : programme non connu du Journal (lu par « Planifier »).
 */
export type RoutineOpening = { readonly routine: Routine; readonly program: Program | null | undefined };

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
