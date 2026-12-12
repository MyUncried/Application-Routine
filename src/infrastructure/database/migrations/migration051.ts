import type { Database } from "../Database";

/**
 * Programmes, lot 2b (version 51, `migration051`, 12/12/2026) — « Garder les deux » mémorisé (B16 ; plan directeur PR #475,
 * § Migration / données, ligne 2b). Inventaire T4 du 12/12/2026 : `main` en 45 ; chaîne des Formats 046 à 049 et lot 1 des
 * programmes en 050 sur la branche de recette ; aucune autre migration au-delà de 50 sur les branches distantes. 001..050
 * inchangées. Un échec laisse `user_version` à 50.
 *
 * `routine_collision_acceptances` : une ligne par paire d'occurrences gardée, identifiée par `pair_id` (séance, jour, puis les
 * deux occurrences routine@clé dans l'ordre — `collisionPairId`). Les colonnes détaillées servent à la lecture et au nettoyage ;
 * pas de clé étrangère : une paire dont une routine a disparu ne correspond plus à aucune collision. Aucune donnée existante.
 */
export const MIGRATION_051_COLLISION_ACCEPTANCES = `CREATE TABLE IF NOT EXISTS routine_collision_acceptances (
  pair_id TEXT PRIMARY KEY NOT NULL,
  session_id TEXT NOT NULL,
  occurrence_date TEXT NOT NULL,
  first_routine_id TEXT NOT NULL,
  first_occurrence_key TEXT NOT NULL,
  second_routine_id TEXT NOT NULL,
  second_occurrence_key TEXT NOT NULL,
  accepted_at TEXT NOT NULL
)`;

/** Idempotente. */
export async function applyMigration051(transaction: Database): Promise<void> {
  await transaction.execAsync(MIGRATION_051_COLLISION_ACCEPTANCES);
}
