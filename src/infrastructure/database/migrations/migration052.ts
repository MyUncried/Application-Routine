import type { Database } from "../Database";

/**
 * Programmes, lot 4 (version 52, `migration052`, 12/12/2026) — vue du plan mémorisée par programme (D-672 ; plan directeur PR #475,
 * § Migration / données, ligne 4 : « `programs` + `plan_view` (null, `DAY`, `WEEK`, `MONTH`) »). 001..051 inchangées. Un échec
 * laisse `user_version` à 51.
 *
 * `plan_view` : dernière vue choisie (frise au jour, frise à la semaine, calendrier) ; `null` : vue par défaut (D-633). Écrite
 * aussitôt, hors brouillon (ni « Enregistrer » ni « Annuler ») ; absente de l'empreinte d'édition. Données existantes : `null`.
 */
export const MIGRATION_052_PLAN_VIEW = "ALTER TABLE programs ADD COLUMN plan_view TEXT CHECK (plan_view IS NULL OR plan_view IN ('DAY', 'WEEK', 'MONTH'))";

/** Idempotente : la colonne n'est ajoutée que si elle manque. */
export async function applyMigration052(transaction: Database): Promise<void> {
  const columns = await transaction.getAllAsync<{ name: string }>("PRAGMA table_info(programs)");
  if (!columns.some((column) => column.name === "plan_view")) await transaction.execAsync(MIGRATION_052_PLAN_VIEW);
}
