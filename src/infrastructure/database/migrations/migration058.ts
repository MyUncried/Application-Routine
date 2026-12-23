import type { Database } from "../Database";

/**
 * Planification, unité du « pendant » (version 58, `migration058`, 14/12/2026) — recette du 14/12/2026 (Hermann, KO « Fin ») :
 * « Pendant doit proposer l'unité jours aussi ». 001..057 inchangées. Un échec laisse `user_version` à 57.
 *
 * Colonne `routines.end_unit` : unité de la borne « pendant N » (`DAY` ou `WEEK`) quand elle diffère de l'unité de la répétition ;
 * `NULL` : l'unité de la répétition (toutes les routines existantes, sens inchangé).
 */
export const MIGRATION_058_END_UNIT = "ALTER TABLE routines ADD COLUMN end_unit TEXT NULL CHECK (end_unit IS NULL OR end_unit IN ('DAY', 'WEEK'))";

/** Idempotente : la colonne n'est ajoutée que si elle manque. */
export async function applyMigration058(transaction: Database): Promise<void> {
  const columns = await transaction.getAllAsync<{ name: string }>("PRAGMA table_info(routines)");
  if (!columns.some((column) => column.name === "end_unit")) await transaction.execAsync(MIGRATION_058_END_UNIT);
}
