import type { Database } from "../Database";

/**
 * Programmes, vues descriptives (version 56, `migration056`, 13/12/2026) — mémorisation des vues « liste » et « tableau » (D-692, essai ;
 * spec `_bmad-output/programmes-vues-descriptives/`). 001..055 inchangées. Un échec laisse `user_version` à 55.
 *
 * `plan_view` (migration 052) n'accepte que `DAY`, `WEEK`, `MONTH` : sa contrainte ne peut changer qu'en reconstruisant la table
 * `programs`, à laquelle d'autres tables sont liées. Colonne supplémentaire `plan_view_trial` (`DAY`, `LIST`, `TABLE`, `MONTH`), lue en
 * priorité ; `plan_view` reste écrite pour la frise au jour et le calendrier. Données existantes : `null` (une ancienne frise à la
 * semaine, `WEEK`, est relue comme « aucune vue mémorisée »).
 */
export const MIGRATION_056_PLAN_VIEW_TRIAL =
  "ALTER TABLE programs ADD COLUMN plan_view_trial TEXT CHECK (plan_view_trial IS NULL OR plan_view_trial IN ('DAY', 'LIST', 'TABLE', 'MONTH'))";

/** Idempotente : la colonne n'est ajoutée que si elle manque. */
export async function applyMigration056(transaction: Database): Promise<void> {
  const columns = await transaction.getAllAsync<{ name: string }>("PRAGMA table_info(programs)");
  if (!columns.some((column) => column.name === "plan_view_trial")) await transaction.execAsync(MIGRATION_056_PLAN_VIEW_TRIAL);
}
