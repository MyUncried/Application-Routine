import type { Database } from "../Database";

/**
 * Semaines allégées des routines (version 72, `migration072`, 20/12/2026) — D-711 (Hermann, 20/12/2026) : ligne « Semaines allégées »
 * d'une routine d'un programme « Cycles avec allègement », « modifiable à tout moment pour les semaines à venir ». 001..071 inchangées.
 * Un échec laisse `user_version` à 71.
 *
 * Colonne `routines.deload_json` : liste datée `[{ "from": "AAAA-MM-JJ", "mode": 30 | 40 | 50 | 60 | "PAUSE" }]` ; `NULL` (routines
 * existantes comprises) : aucun réglage.
 */
export const MIGRATION_072_DELOAD = "ALTER TABLE routines ADD COLUMN deload_json TEXT NULL";

/** Idempotente : la colonne n'est ajoutée que si elle manque. */
export async function applyMigration072(transaction: Database): Promise<void> {
  const columns = await transaction.getAllAsync<{ name: string }>("PRAGMA table_info(routines)");
  if (!columns.some((column) => column.name === "deload_json")) await transaction.execAsync(MIGRATION_072_DELOAD);
}
