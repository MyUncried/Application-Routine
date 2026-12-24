import type { Database } from "../Database";

/**
 * Programmes, format utilisé (version 76, `migration076`, 24/12/2026) — carte du catalogue « PROG 7f » (Figma `15819:29032`) : la photo et
 * la ligne « Format utilisé » viennent du format choisi à la création. 001..075 inchangées. Un échec laisse `user_version` à 75.
 *
 * Colonne `programs.format` : format choisi sur la page « Nouveau programme » ; `NULL` : inconnu (programmes créés avant cette version).
 */
export const MIGRATION_076_PROGRAM_FORMAT =
  "ALTER TABLE programs ADD COLUMN format TEXT NULL CHECK (format IS NULL OR format IN ('FREE', 'RECOVERY', 'BLOCKS', 'DELOAD', 'TARGET_DATE'))";

/** Rejouable : la colonne n'est ajoutée que si elle manque. */
export async function applyMigration076(transaction: Database): Promise<void> {
  const columns = await transaction.getAllAsync<{ name: string }>("PRAGMA table_info(programs)");
  if (!columns.some((column) => column.name === "format")) await transaction.execAsync(MIGRATION_076_PROGRAM_FORMAT);
}
