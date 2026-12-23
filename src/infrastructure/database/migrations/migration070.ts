import type { Database } from "../Database";

/**
 * Programmes, unité de la durée choisie (version 70, `migration070`, 19/12/2026) — Hermann : « Pour les 3 mois, si le choix de
 * l'utilisateur est en mois et que ça tombe juste, oui » ; unité enregistrée avec le programme (réponse « Oui » du 19/12/2026).
 * 001..069 inchangées. Un échec laisse `user_version` à 69.
 *
 * Colonne `programs.duration_unit` : `DAY`, `WEEK` ou `MONTH` ; `NULL` (aucun choix, programmes existants compris) : durée réelle.
 */
export const MIGRATION_070_DURATION_UNIT =
  "ALTER TABLE programs ADD COLUMN duration_unit TEXT NULL CHECK (duration_unit IS NULL OR duration_unit IN ('DAY', 'WEEK', 'MONTH'))";

/** Idempotente : la colonne n'est ajoutée que si elle manque. */
export async function applyMigration070(transaction: Database): Promise<void> {
  const columns = await transaction.getAllAsync<{ name: string }>("PRAGMA table_info(programs)");
  if (!columns.some((column) => column.name === "duration_unit")) await transaction.execAsync(MIGRATION_070_DURATION_UNIT);
}
