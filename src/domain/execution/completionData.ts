import type { StopReason } from "@/domain/feedback/ExecutionFeedbackRepository";

import type { StoredResult } from "./ExecutionRepository";

/**
 * Écran Complètes du tableau de bord (D-729, Hermann, 31/12/2026) : données d'exécution des séances d'un programme, lues en une fois
 * (règle « Performance des listes », 27/12/2026 : « Une lecture par écran, jamais par élément ») — instantané et résultats de chaque
 * Exécution, palier appliqué (`executions.level_id`, rang du palier dans sa routine), raisons d'arrêt (D-733), effort (D-733) et
 * mouvements rattachés à la douleur de fin de séance (D-723).
 */
export type ExecutionCompletionData = {
  readonly snapshots: ReadonlyMap<string, string>;
  readonly results: ReadonlyMap<string, readonly StoredResult[]>;
  /** Palier appliqué à l'Exécution ; absent : aucun palier. `rank` : position du palier dans sa routine (1 = premier palier). */
  readonly levels: ReadonlyMap<string, { readonly levelId: string; readonly rank: number }>;
  readonly stopReasons: ReadonlyMap<string, StopReason>;
  /** Raisons des exercices écourtés ou passés : Exécution → clé de l'exercice → raison. */
  readonly exerciseReasons: ReadonlyMap<string, ReadonlyMap<string, StopReason>>;
  readonly efforts: ReadonlyMap<string, number>;
  /** D-723 : mouvements désignés douloureux de chaque Exécution. */
  readonly painMovements: ReadonlyMap<string, readonly string[]>;
  /** Douleur après la séance (D-427) ; absente : non relevée. */
  readonly painAfter: ReadonlyMap<string, number>;
};

export const NO_COMPLETION_DATA: ExecutionCompletionData = {
  snapshots: new Map(),
  results: new Map(),
  levels: new Map(),
  stopReasons: new Map(),
  exerciseReasons: new Map(),
  efforts: new Map(),
  painMovements: new Map(),
  painAfter: new Map(),
};
