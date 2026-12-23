import type { RoutineLevelRepository } from "@/domain/planning/RoutineLevelRepository";
import type { RoutineRepository } from "@/domain/planning/RoutineRepository";

import type { ProgramRepository } from "./ProgramRepository";

/**
 * Lot 1 des programmes (11/12/2026 ; plan directeur PR #475, T3) : écritures d'une édition du programme dans une seule transaction.
 * Les dépôts fournis écrivent dans cette transaction ; le verrou d'écriture est pris avant toute lecture. Une erreur annule tout.
 */
export type ProgramWriteScope = {
  readonly programs: ProgramRepository;
  readonly routines: RoutineRepository;
  /** Lot 5 : paliers des routines, pour consolider les passages avant une nouvelle version du calendrier (T3). */
  readonly levels?: RoutineLevelRepository;
};

export type ProgramTransaction = <T>(work: (scope: ProgramWriteScope) => Promise<T>) => Promise<T>;

/** T3 (R2-03) : l'empreinte relue sous verrou diffère de celle de la projection — rien n'est écrit. */
export class ProgramEditConflictError extends Error {
  constructor() {
    super("Le programme a changé depuis la projection de la modification.");
    this.name = "ProgramEditConflictError";
  }
}
