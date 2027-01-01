import type { DistanceResult } from "@/domain/execution/distanceResult";

/**
 * D-578 à D-581 / D-427 (décisions de Hermann du 27/11/2026) — finalisation d'une Exécution sur l'écran de fin de séance (CE-UI-08) :
 * ressenti à cinq niveaux (D-579, obligatoire), commentaire facultatif (≤ 200 caractères), douleur après la séance (0–10, seulement si
 * l'option douleur du Programme est active), photo, et répétitions faites par série. Enregistrement atomique et idempotent (CE-UI-08
 * § 15) : une seconde finalisation de la même Exécution remplace la première, sans créer de seconde Exécution.
 */
export const FEEDBACK_FEELINGS = ["VERY_BAD", "BAD", "NEUTRAL", "GOOD", "VERY_GOOD"] as const;
export type FeedbackFeeling = (typeof FEEDBACK_FEELINGS)[number];

export const FEEDBACK_COMMENT_MAX = 200;

/**
 * Répétitions faites d'une série (arbitrage de Hermann du 28/11/2026, option A ajustée) : écrites à Enregistrer pour toutes les séries
 * de répétitions affichées, dans le résultat de la série — `StepResult.repetitionsDone` de la première étape (`stepKey`), ou, pour une
 * série interrompue d'un format, la valeur déjà enregistrée par le format, écrasée (`partialKey` : `partialRepetitions` /
 * `maxSeries[].repetitions`). Une seule valeur par série.
 */
export type SeriesRepetitionsWrite = {
  readonly stepKey: string;
  readonly partialKey: string | null;
  readonly repetitions: number;
};

/**
 * Distance corrigée d'une série (D-664 ; demande de Hermann du 08/12/2026, point 3) : résultat de distance effectif, écrit à Enregistrer
 * dans `StepResult.distanceDone` de l'étape qui le porte (`stepKey`) ; il remplace le précédent (une seule valeur effective).
 */
export type SeriesDistanceWrite = {
  readonly stepKey: string;
  readonly distance: DistanceResult;
};

export type ExecutionFeedback = {
  readonly executionId: string;
  /** `null` : séance arrêtée, sans ressenti (Hermann, 01/01/2027 : ressenti retiré pour une séance arrêtée, migration 086). */
  readonly feeling: FeedbackFeeling | null;
  /** Commentaire facultatif ; vide → `null`. */
  readonly comment: string | null;
  /** Douleur après la séance (D-427, option du Programme) ; `null` : non demandée. Jamais 0 par défaut. */
  readonly painAfter: number | null;
  /**
   * Photo de fin de séance (décision de Hermann du 27/11/2026, point 4) : adresse de la copie privée dans l'espace de l'application ;
   * `null` : aucune photo. Une seule photo par séance. Facultatif à l'écriture (absent = aucune photo).
   */
  readonly photoPath?: string | null;
  /** Répétitions faites des séries affichées (voir `SeriesRepetitionsWrite`) ; absent : aucune écriture de résultat. */
  readonly seriesRepetitions?: readonly SeriesRepetitionsWrite[];
  /** Distances corrigées (voir `SeriesDistanceWrite`) ; absent : aucune écriture. */
  readonly seriesDistances?: readonly SeriesDistanceWrite[];
  /**
   * D-723 (Hermann, 28/12/2026 : « relier la douleur à l'exercice […] Il n'y aurait qu'un niveau par séance ») : identifiants de
   * définition des mouvements (`sourceMovementId`, pas l'exercice de la séance) des exercices désignés « Quand as-tu eu mal ? », pour
   * retrouver un même mouvement d'une séance à l'autre. Rattachés au niveau unique `painAfter`, seulement s'il vaut 6 à 10
   * (`painLinksMovements`) ; sinon aucun rattachement. Absent : aucun. Une seconde finalisation remplace les précédents.
   */
  readonly painMovementIds?: readonly string[];
  /**
   * D-733 (Hermann, 31/12/2026) : « pour chaque exercice écourté ou passé, question facultative « Pourquoi as-tu écourté <exercice> ? »,
   * mêmes choix en puces » — raison par exercice de la séance (clé de l'exercice) ; absent : aucune écriture. Une seconde finalisation
   * remplace les précédentes.
   */
  readonly exerciseReasons?: readonly { readonly exerciseKey: string; readonly reason: StopReason }[];
  /**
   * D-733 : « Effort de la séance » (option du programme, désactivée par défaut), 0–10, échelle CR-10 modifiée de Foster ; s'ajoute au
   * ressenti. `null` ou absent : non demandé (aucune valeur).
   */
  readonly effort?: number | null;
};

/**
 * D-733 (Hermann, 31/12/2026) : raisons d'un arrêt, dans l'ordre de la fenêtre — Pas le temps, Douleur, Fatigue, Trop difficile, Autre.
 */
export const STOP_REASONS = ["NO_TIME", "PAIN", "FATIGUE", "TOO_HARD", "OTHER"] as const;
export type StopReason = (typeof STOP_REASONS)[number];

export function isStopReason(value: unknown): value is StopReason {
  return typeof value === "string" && (STOP_REASONS as readonly string[]).includes(value);
}

/** D-733 : effort de la séance, entier de 0 à 10. */
export function isEffortValue(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 10;
}

/**
 * D-723 (Hermann, 28/12/2026) : seuil du modèle de suivi de la douleur en rééducation (0–2 sûr, 3–5 acceptable, au-delà de 5 à haut
 * risque) — de 6 à 10, la douleur de fin de séance est rattachée aux exercices désignés.
 */
export const PAIN_MOVEMENTS_THRESHOLD = 6;

export function painLinksMovements(painAfter: number | null): boolean {
  return painAfter !== null && painAfter >= PAIN_MOVEMENTS_THRESHOLD;
}

export interface ExecutionFeedbackRepository {
  save(feedback: ExecutionFeedback, at: string): Promise<void>;
  get(executionId: string): Promise<ExecutionFeedback | null>;
  /**
   * D-733 : raison déclarée de l'arrêt d'une séance (« chacun abandonne et enregistre la raison »), remplacée si répétée. Absent : sans
   * effet (dépôts en mémoire des tests qui ne la concernent pas).
   */
  recordStopReason?(executionId: string, reason: StopReason, at: string): Promise<void>;
}
