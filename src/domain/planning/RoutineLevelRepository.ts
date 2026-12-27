import type { LevelScheduleSegment, LocalDate } from "./Routine";
import type { LevelNatureChange, LevelPassage, RoutineLevel } from "./routineLevels";

/**
 * Paliers d'une routine — port de persistance (lot 5, étape 5A ; migration 061 ; plan détaillé § 3).
 */

/** Paramètre suivi : élément de la séance (identifiant stable) et clé du paramètre (réconciliation § 2.2). */
export type TrackedParameter = {
  readonly id: string;
  readonly routineId: string;
  readonly sessionId: string;
  /** Activité, circuit ou cycle de la séance (identifiant stable). */
  readonly elementId: string;
  readonly parameterKey: string;
  /** Date d'ajout (§ 2.4 : paliers passés sans valeur). */
  readonly addedOn: LocalDate;
  /** Dernière valeur de référence prise en compte (§ 2.6 : changement de référence signalé) ; `null` : inconnue. */
  readonly lastReference: unknown;
  readonly position: number;
};

/**
 * Hermann, 21/12/2026 (recette, point 4) : paramètres de Planification suivis — proposés dans « + Paramètre » comme les autres ; la
 * section « Planification » du tableau n'affiche que les lignes suivies. [Section systématique (D-713) — remplacé.]
 */
export type PlanningTracked = { readonly repetition: boolean; readonly weekdays: boolean };

/** Passage enregistré : date de constat et référence d'époque relevée à l'activation (§ 2.4). */
export type StoredLevelPassage = LevelPassage & { readonly notedAt: string; readonly reference: unknown };

export type LevelEventKind = "ACTIVE_EDITED" | "ALIGNED" | "PARAMETER_DROPPED";

export type LevelEvent = {
  readonly id: string;
  readonly routineId: string;
  readonly kind: LevelEventKind;
  readonly executionId: string | null;
  readonly payload: unknown;
  readonly at: string;
};

export type RoutineLevelState = {
  readonly levels: readonly RoutineLevel[];
  readonly natures: readonly LevelNatureChange[];
  readonly parameters: readonly TrackedParameter[];
  /** Valeurs par palier puis par paramètre ; clé absente = « — ». */
  readonly values: ReadonlyMap<string, ReadonlyMap<string, unknown>>;
  readonly passages: readonly StoredLevelPassage[];
  /** Paramètres de Planification suivis enregistrés ; absent : aucun. */
  readonly planningTracked?: PlanningTracked;
};

export interface RoutineLevelRepository {
  /** État des paliers de la routine ; listes vides si elle n'en a pas. */
  load(routineId: string): Promise<RoutineLevelState>;
  /** Routines qui ont au moins un palier. */
  routinesWithLevels(): Promise<readonly string[]>;
  /**
   * Hermann, 19/12/2026 (option B) : paliers à venir (sans passage) de ces routines dont la phase n'est plus dans `phaseIds` — phase
   * vidée. Retourne le nombre de paliers modifiés.
   */
  clearVanishedPhases(routineIds: readonly string[], phaseIds: readonly string[]): Promise<number>;
  /** D-713 : planification datée de la routine (créneaux par palier) ; vide : aucune. */
  schedule(routineId: string): Promise<readonly LevelScheduleSegment[]>;
  /** D-713 : remplace la planification datée ; liste vide : supprimée (créneaux de la routine). */
  setSchedule(routineId: string, segments: readonly LevelScheduleSegment[]): Promise<void>;
  /** Remplace paliers, paramètres suivis et valeurs ; passages, natures et événements ne sont pas touchés. */
  saveMatrix(
    routineId: string,
    matrix: {
      readonly levels: readonly RoutineLevel[];
      readonly parameters: readonly TrackedParameter[];
      readonly values: ReadonlyMap<string, ReadonlyMap<string, unknown>>;
      /** Absent : paramètres de Planification suivis inchangés. */
      readonly planningTracked?: PlanningTracked;
    },
    createdAt: string,
  ): Promise<void>;
  /** Nature en vigueur à partir d'une date (remplace une nature déjà datée du même jour). */
  setNature(routineId: string, change: LevelNatureChange): Promise<void>;
  /** Enregistre des passages ; idempotente : un passage existant (routine, palier) est conservé tel quel. */
  recordPassages(routineId: string, passages: readonly StoredLevelPassage[]): Promise<void>;
  recordEvent(event: LevelEvent): Promise<void>;
  events(routineId: string): Promise<readonly LevelEvent[]>;
  /** Palier appliqué à une exécution (comptage « à ce palier », A09). */
  setExecutionLevel(executionId: string, levelId: string | null): Promise<void>;
  /** Palier figé au départ d'un créneau (séances restantes d'un parcours, C36). */
  occurrenceLevel(routineId: string, occurrenceKey: string): Promise<string | null>;
  setOccurrenceLevel(routineId: string, occurrenceKey: string, levelId: string): Promise<void>;
  /** Palier appliqué à chaque exécution liée aux occurrences de la routine. */
  executionLevels(routineId: string): Promise<ReadonlyMap<string, string>>;
  /**
   * Règle de performance des listes (Hermann, 27/12/2026) : lectures groupées de plusieurs routines (Agenda, Journal), chacune
   * identique à la lecture par routine (`load`, `executionLevels`, `occurrenceLevel`). Absentes : lectures par routine.
   */
  loadMany?(routineIds: readonly string[]): Promise<ReadonlyMap<string, RoutineLevelState>>;
  executionLevelsMany?(routineIds: readonly string[]): Promise<ReadonlyMap<string, ReadonlyMap<string, string>>>;
  occurrenceLevelsMany?(routineIds: readonly string[]): Promise<ReadonlyMap<string, ReadonlyMap<string, string | null>>>;
  /**
   * Recette du 17/12/2026 (autres remarques, a) : instantané des paliers de routines (paliers, paramètres suivis, valeurs, natures,
   * passages, événements), puis retour à cet instantané — la croix de la modale du programme annule les paliers modifiés depuis
   * la modale. Absent : non pris en charge.
   */
  snapshot?(routineIds: readonly string[]): Promise<RoutineLevelsSnapshot>;
  restore?(snapshot: RoutineLevelsSnapshot): Promise<void>;
}

/** Lignes brutes des tables des paliers des routines concernées (opaque hors du dépôt). */
export type RoutineLevelsSnapshot = { readonly routineIds: readonly string[]; readonly tables: Readonly<Record<string, readonly Record<string, unknown>[]>> };
