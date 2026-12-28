import type { Database } from "../Database";

/**
 * Mouvements rattachés à la douleur de fin de séance (version 82, `migration082`, 28/12/2026) — D-723 (Hermann, 28/12/2026 : « relier la
 * douleur à l'exercice […] un carrousel des photos des exercices en demandant de sélectionner ceux qui sont concernés par le niveau de
 * douleur. Il n'y aurait qu'un niveau par séance »). 001..081 inchangées. Un échec laisse `user_version` à 81.
 *
 * Table additive `execution_pain_movements` : une ligne par mouvement désigné (identifiant de définition de mouvement, pas l'exercice de
 * la séance) pour la douleur après la séance (6 à 10) de l'Exécution. Données locales ; supprimée avec son Exécution
 * (`ON DELETE CASCADE`) et par « Effacer les relevés » (D-551). Aucune table existante modifiée. Rejouable sans effet.
 */
export const MIGRATION_082_PAIN_MOVEMENTS = `CREATE TABLE IF NOT EXISTS execution_pain_movements (
  execution_id TEXT NOT NULL REFERENCES executions(id) ON DELETE CASCADE,
  movement_id TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  PRIMARY KEY (execution_id, movement_id)
)`;

export async function applyMigration082(transaction: Database): Promise<void> {
  await transaction.execAsync(MIGRATION_082_PAIN_MOVEMENTS);
}
