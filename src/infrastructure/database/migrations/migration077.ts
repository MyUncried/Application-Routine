import type { Database } from "../Database";

/**
 * Routines, position dans le cycle (version 77, `migration077`, 26/12/2026) — D-719 (registre ch. 07, commit cca97c05d ; Hermann :
 * « La position choisie dans le cycle (décalage depuis son début) vaut pour tous les cycles »). 001..076 inchangées. Un échec laisse
 * `user_version` à 76.
 *
 * Colonne `routines.cycle_window_json` : `{ start, end }` en jours depuis le début du cycle (`end` : nombre ou `"CYCLE_END"`) ; `NULL` :
 * routine continue (routines existantes, hors programme en cycles).
 */
export const MIGRATION_077_ROUTINE_CYCLE_WINDOW = "ALTER TABLE routines ADD COLUMN cycle_window_json TEXT NULL";

/** Rejouable : la colonne n'est ajoutée que si elle manque. */
export async function applyMigration077(transaction: Database): Promise<void> {
  const columns = await transaction.getAllAsync<{ name: string }>("PRAGMA table_info(routines)");
  if (!columns.some((column) => column.name === "cycle_window_json")) await transaction.execAsync(MIGRATION_077_ROUTINE_CYCLE_WINDOW);
}
