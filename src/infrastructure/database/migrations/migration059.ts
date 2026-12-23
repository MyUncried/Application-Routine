import type { Database } from "../Database";

/**
 * Planification, unité Mois du « pendant » (version 59, `migration059`, 14/12/2026) — recette du 14/12/2026, 15 h 45 (Hermann :
 * « Il faut faire apparaître les unités jours, semaine, mois »). 001..058 inchangées. Un échec laisse `user_version` à 58.
 *
 * Colonne `routines.end_count_unit` : unité de la borne « pendant N » (`DAY`, `WEEK` ou `MONTH`) quand elle diffère de l'unité de
 * la répétition ; `NULL` : l'unité de la répétition. Recopiée de `end_unit` (058), dont la contrainte n'admet pas `MONTH` et que
 * SQLite ne permet pas de modifier sans reconstruire la table [choix technique] ; `end_unit` reste écrite pour les jours et les
 * semaines.
 */
export const MIGRATION_059_END_COUNT_UNIT =
  "ALTER TABLE routines ADD COLUMN end_count_unit TEXT NULL CHECK (end_count_unit IS NULL OR end_count_unit IN ('DAY', 'WEEK', 'MONTH'))";

/** Idempotente : la colonne n'est ajoutée (et remplie) que si elle manque. */
export async function applyMigration059(transaction: Database): Promise<void> {
  const columns = await transaction.getAllAsync<{ name: string }>("PRAGMA table_info(routines)");
  if (columns.some((column) => column.name === "end_count_unit")) return;
  await transaction.execAsync(MIGRATION_059_END_COUNT_UNIT);
  await transaction.execAsync("UPDATE routines SET end_count_unit = end_unit WHERE end_unit IS NOT NULL");
}
