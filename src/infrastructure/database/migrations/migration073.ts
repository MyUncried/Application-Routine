import type { Database } from "../Database";

/**
 * Répétition et jours par palier (version 73, `migration073`, 21/12/2026) — D-713 (Hermann, 21/12/2026 : « lot 6 réduit avec la
 * fréquence et le jour »). 001..072 inchangées. Un échec laisse `user_version` à 72. Aucune donnée existante modifiée : colonnes
 * nulles (palier sans valeur propre = planification de la routine), table vide (créneaux inchangés).
 *
 * - `routine_levels.repetition_json` : `{ "unit": "DAY" | "WEEK", "every": N }` ; `NULL` : Réf.
 * - `routine_levels.weekdays_json` : `[1..7]` ; `NULL` : Réf.
 * - `routine_level_schedules` : planification datée de la routine, `[{ "from": "AAAA-MM-JJ", "unit"?, "every"?, "weekdays"? }]`.
 */
export const MIGRATION_073_SCHEDULES = `CREATE TABLE IF NOT EXISTS routine_level_schedules (
  routine_id TEXT PRIMARY KEY NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  segments_json TEXT NOT NULL
)`;

/** Idempotente : colonnes ajoutées seulement si elles manquent. */
export async function applyMigration073(transaction: Database): Promise<void> {
  const columns = await transaction.getAllAsync<{ name: string }>("PRAGMA table_info(routine_levels)");
  if (!columns.some((column) => column.name === "repetition_json")) await transaction.execAsync("ALTER TABLE routine_levels ADD COLUMN repetition_json TEXT NULL");
  if (!columns.some((column) => column.name === "weekdays_json")) await transaction.execAsync("ALTER TABLE routine_levels ADD COLUMN weekdays_json TEXT NULL");
  await transaction.execAsync(MIGRATION_073_SCHEDULES);
}
