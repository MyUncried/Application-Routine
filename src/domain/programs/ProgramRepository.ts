import type { FeedbackFeeling } from "@/domain/feedback/ExecutionFeedbackRepository";
import type { ReplacedSlot } from "@/domain/planning/Routine";

import type { Program } from "./Program";
import type { CalendarVersion } from "./ProgramStructure";

/**
 * Port de persistance des Programmes (PROG-CAT-01, migration 035). Le rattachement d'une routine (`routines.program_id`) et
 * l'accord au suivi de la douleur (`user_privacy.pain_consent_at`, valeur de l'utilisateur, D-551) passent aussi par ce port :
 * ils n'ont de sens que pour les programmes.
 */
/**
 * Vue du plan du programme (D-633, D-672) : frise au jour, liste par semaine, tableau par phase, calendrier. [D-692, 13/12/2026, essai :
 * la frise à la semaine (`WEEK`) est remplacée par la liste (`LIST`) et le tableau (`TABLE`).]
 */
export type ProgramPlanView = "DAY" | "LIST" | "TABLE" | "MONTH";

/** D-721 : ressenti (D-579) et douleur après la séance (D-427, `null` : non relevée) d'une exécution du programme. */
export type ProgramExecutionFeedback = {
  readonly executionId: string;
  readonly startedAt: string;
  /** `null` : séance arrêtée enregistrée sans ressenti (Hermann, 01/01/2027 : ressenti retiré pour une séance arrêtée) ; sa douleur reste lue. */
  readonly feeling: FeedbackFeeling | null;
  readonly painAfter: number | null;
};

/**
 * Tableau de bord, tuile Douleur (Hermann, 28/12/2026 : « relevé AVANT la séance (celui de la première séance du jour) ») : douleur avant la
 * séance (`execution_pain_readings`, moment `BEFORE`, D-577) d'une Exécution, avec le programme figé sur l'Exécution (`executions.program_id`).
 */
export type ProgramPainReading = {
  readonly programId: string;
  readonly executionId: string;
  readonly startedAt: string;
  readonly value: number;
};

/**
 * Écran Complètes (D-729, Hermann, 31/12/2026 : « Après application de l'action prioritaire (horodatée) : pastille « En observation » ») :
 * action prioritaire appliquée — piste (douleur, progression, durée, rythme), action, objet (exercice, palier ou durée visée, pour la
 * phrase du pied) et date.
 */
export type ProgramCompletionAction = {
  readonly programId: string;
  readonly track: string;
  readonly action: string;
  readonly subject: string;
  readonly appliedAt: string;
};

export interface ProgramRepository {
  list(): Promise<readonly Program[]>;
  get(programId: string): Promise<Program | null>;
  /** Crée ou remplace le programme `program.id`. */
  save(program: Program): Promise<void>;
  /** Lot 1 (T1) : versions du calendrier du programme, par date d'effet ; vide pour un programme inconnu. */
  calendarVersions(programId: string): Promise<readonly CalendarVersion[]>;
  /** Performance des listes (décision de Hermann du 27/12/2026) : versions de plusieurs programmes en une lecture ; absent : une par programme. */
  calendarVersionsFor?(programIds: readonly string[]): Promise<ReadonlyMap<string, readonly CalendarVersion[]>>;
  /** Lot 1 (T1, T3) : crée ou remplace le programme et remplace ses versions du calendrier, dans la même écriture. */
  saveWithCalendar(program: Program, versions: readonly CalendarVersion[]): Promise<void>;
  /**
   * Lot 1 (T3, R3-03) : empreinte des faits qu'une édition du programme lit pour sa projection — ligne du programme, versions du
   * calendrier, routines concernées (lignes, exclusions, exceptions, occurrences commencées, exécutions liées). Comparée, sous verrou,
   * à celle de la projection.
   */
  editFingerprint(programId: string | null, routineIds: readonly string[]): Promise<string>;
  /** Supprime le programme ; ses routines restent, détachées (`ON DELETE SET NULL`). */
  delete(programId: string): Promise<boolean>;
  /** Rattache (`programId`) ou détache (`null`) une routine ; la routine n'est jamais supprimée. */
  setRoutineProgram(routineId: string, programId: string | null): Promise<void>;
  /** Détache toutes les routines du programme (« Garder les routines dans le calendrier », D-547). */
  detachAll(programId: string): Promise<void>;
  /**
   * Historique du programme : nombre d'exécutions lancées depuis une occurrence d'une routine rattachée, d'après la référence
   * figée sur l'exécution (`executions.program_id`, Hermann, 21/11/2026, point 3).
   */
  executionCount(programId: string): Promise<number>;
  /**
   * D-721 (carrousel des programmes actifs, 24/12/2026) : ressenti et douleur après la séance des exécutions finalisées du programme,
   * d'après la même référence figée (`executions.program_id`), de la plus ancienne à la plus récente.
   */
  executionFeedbacks(programId: string): Promise<readonly ProgramExecutionFeedback[]>;
  /** Performance des listes (27/12/2026) : ressentis de plusieurs programmes en une lecture ; absent : un programme à la fois. */
  executionFeedbacksFor?(programIds: readonly string[]): Promise<ReadonlyMap<string, readonly ProgramExecutionFeedback[]>>;
  /** Date d'accord au suivi de la douleur (D-551) ; `null` : aucun accord. */
  painConsentAt(): Promise<string | null>;
  setPainConsentAt(at: string | null): Promise<void>;
  /** Désactive le suivi de la douleur dans tous les programmes (« Retirer mon accord », D-551). */
  disablePainTrackingEverywhere(at: string): Promise<void>;
  /** Lot 4 (D-672) : dernière vue du plan choisie pour le programme ; `null` : aucune (vue par défaut). */
  planView(programId: string): Promise<ProgramPlanView | null>;
  /** Lot 4 (D-672) : mémorise la vue aussitôt, hors brouillon (ne change ni `updated_at` ni l'empreinte d'édition). */
  setPlanView(programId: string, view: ProgramPlanView): Promise<void>;
  /**
   * D-427 / D-577 (réponse de Hermann du 27/11/2026, « Oui il faut la stocker ») : douleur 0–10 avant la séance, rattachée à
   * l'Exécution (`execution_pain_readings`, migration 043) ; une seule valeur par Exécution (remplacée si répétée).
   */
  recordPainBefore(executionId: string, value: number, at: string): Promise<void>;
  /**
   * Tuile Douleur du tableau de bord (Hermann, 28/12/2026) : tous les relevés de douleur avant la séance, avec le programme figé sur leur
   * Exécution, en une lecture (règle « Performance des listes », 27/12/2026). Absent : aucun relevé (tuile « — / 10 »).
   */
  painBeforeReadings?(): Promise<readonly ProgramPainReading[]>;
  /** Nombre de relevés de douleur enregistrés (Profil › Confidentialité, D-551). */
  painReadingCount(): Promise<number>;
  /** « Effacer mes relevés » (D-551) : supprime tous les relevés de douleur, et les mouvements qui leur sont rattachés (D-723, 28/12/2026). */
  erasePainReadings(): Promise<void>;
  /**
   * « Ignorer » de la carte Séances manquées du tableau de bord (Hermann, 29/12/2026, D-721 : « retire la séance de la liste, elle reste
   * comptée comme manquée ») — séances manquées ignorées (routine, créneau d'origine, séance), en une lecture (migration 083). Absent :
   * aucune.
   */
  ignoredMissedSlots?(): Promise<readonly ReplacedSlot[]>;
  /** Enregistre une séance manquée ignorée (rejouable sans effet). Absent : sans effet. */
  ignoreMissedSlot?(slot: ReplacedSlot, at: string): Promise<void>;
  /** D-729 : actions prioritaires appliquées de l'écran Complètes, de toutes les programmes, en une lecture (migration 085). Absent : aucune. */
  completionActions?(): Promise<readonly ProgramCompletionAction[]>;
  /** D-729 : enregistre l'action prioritaire appliquée (horodatée). Absent : sans effet. */
  recordCompletionAction?(action: ProgramCompletionAction): Promise<void>;
}
