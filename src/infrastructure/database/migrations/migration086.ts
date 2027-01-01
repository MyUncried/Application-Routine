import type { Database } from "../Database";

/**
 * Ressenti facultatif d'une séance arrêtée (version 86, `migration086`, 01/01/2027) — Hermann, 01/01/2027 : « « Comment s'est passée la
 * séance ? » (ressenti) : retiré pour une séance arrêtée. » `execution_feedback.feeling` admet `NULL` (séance arrêtée enregistrée sans
 * ressenti) : la table est reconstruite à l'identique avec la contrainte élargie, lignes recopiées (aucune donnée modifiée). 001..085
 * inchangées. Un échec laisse `user_version` à 85.
 */
export const MIGRATION_086_FEEDBACK = [
  `CREATE TABLE execution_feedback_086 (
  execution_id TEXT PRIMARY KEY NOT NULL REFERENCES executions(id) ON DELETE CASCADE,
  feeling TEXT CHECK (feeling IS NULL OR feeling IN ('VERY_BAD', 'BAD', 'NEUTRAL', 'GOOD', 'VERY_GOOD')),
  comment TEXT CHECK (comment IS NULL OR length(comment) <= 200),
  recorded_at TEXT NOT NULL,
  photo_path TEXT
)`,
  "INSERT INTO execution_feedback_086 (execution_id, feeling, comment, recorded_at, photo_path) SELECT execution_id, feeling, comment, recorded_at, photo_path FROM execution_feedback",
  "DROP TABLE execution_feedback",
  "ALTER TABLE execution_feedback_086 RENAME TO execution_feedback",
] as const;

export async function applyMigration086(transaction: Database): Promise<void> {
  for (const statement of MIGRATION_086_FEEDBACK) await transaction.execAsync(statement);
}
