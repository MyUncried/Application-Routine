import type { Database } from "../Database";

/**
 * Séance replanifiée liée au créneau manqué (version 81, `migration081`, 28/12/2026) — D-721 (Hermann, 28/12/2026 : « si une séance est
 * manquée, on ne peut que la replanifier, pas l'exécuter », et oui à « une séance ponctuelle planifiée pour remplacer une séance manquée
 * annule-t-elle la manquée ? »). 001..080 inchangées. Un échec laisse `user_version` à 80.
 *
 * Colonne additive `routines.replaces_slot_json` : `{ routineId, occurrenceKey, sessionId }` du créneau manqué que la routine remplace ;
 * `NULL` : routine ordinaire (toutes les routines existantes). Aucune donnée existante n'est modifiée. Rejouable sans effet.
 */
export const MIGRATION_081_ROUTINE_REPLACED_SLOT = "ALTER TABLE routines ADD COLUMN replaces_slot_json TEXT NULL";

/** Rejouable : la colonne n'est ajoutée que si elle manque. */
export async function applyMigration081(transaction: Database): Promise<void> {
  const columns = await transaction.getAllAsync<{ name: string }>("PRAGMA table_info(routines)");
  if (!columns.some((column) => column.name === "replaces_slot_json")) await transaction.execAsync(MIGRATION_081_ROUTINE_REPLACED_SLOT);
}
