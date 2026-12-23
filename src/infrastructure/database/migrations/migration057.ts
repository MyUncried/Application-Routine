import type { Database } from "../Database";

/**
 * Programmes, couleurs des phases (version 57, `migration057`, 13/12/2026) — thème de couleurs des phases de chaque programme (D-694 ;
 * spec `_bmad-output/programmes-vues-descriptives/`). 001..056 inchangées. Un échec laisse `user_version` à 56.
 *
 * Colonne `programs.phase_theme` : un des 9 thèmes, « Doux » (`DOUX`) par défaut, y compris pour les programmes existants.
 */
export const MIGRATION_057_PHASE_THEME =
  "ALTER TABLE programs ADD COLUMN phase_theme TEXT NOT NULL DEFAULT 'DOUX' CHECK (phase_theme IN ('DOUX', 'NATURE', 'OCEAN', 'BLEU', 'VIOLET', 'ROSE', 'SAUGE', 'ARDOISE', 'TERRACOTTA'))";

/** Idempotente : la colonne n'est ajoutée que si elle manque. */
export async function applyMigration057(transaction: Database): Promise<void> {
  const columns = await transaction.getAllAsync<{ name: string }>("PRAGMA table_info(programs)");
  if (!columns.some((column) => column.name === "phase_theme")) await transaction.execAsync(MIGRATION_057_PHASE_THEME);
}
