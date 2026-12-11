import type { Database } from "../Database";

/**
 * Programmes, lot 1 (version 46, `migration046`, 11/12/2026) — calendrier versionné, fin fixe, marque de placement à la main
 * (plan directeur PR #475, T1, T2, T4 ; D-673, D-674). 001..045 inchangées. Un échec laisse `user_version` à 45.
 * [Numéro provisoire : arbitrage M-1 de Hermann du 11/12/2026 (« Formats d'abord, lot 1 en 50 ») — la chaîne 046 à 049 des
 * Formats est intégrée avant le lot 1, qui sera renuméroté 050 à l'intégration.]
 *
 * - `programs.end_fixed` (D-673) : « Date de fin fixe » ; 0 pour les programmes existants.
 * - `program_calendar_versions` (T1) : réglage temporel par version datée (`effective_from`), avec son ancrage (`anchor_date`) et
 *   son réglage en JSON validé par le domaine (`ProgramStructure.ts`). Chaque programme existant reçoit une version initiale :
 *   début du programme, durée = fin − début + 1, glissant 7 jours, sans repos ni phase — son calendrier est inchangé.
 * - `routine_occurrences.manual_date_time` (D-674 B2) : date ou heure changée à la main. Données existantes : marquées les seules
 *   occurrences non commencées dont la date ou l'heure est enregistrée (déplacées à la main, ou figées à leur expiration — passées,
 *   donc sans effet). Aucune marque déduite d'une occurrence commencée (préalable L1-P2 du rapport R4) ; créneaux ajoutés : non
 *   marqués, ils sont déjà placés à la main (`added`).
 * Ajouts seulement : aucune autre donnée n'est réécrite.
 */
export const MIGRATION_046_END_FIXED = "ALTER TABLE programs ADD COLUMN end_fixed INTEGER NOT NULL DEFAULT 0 CHECK (end_fixed IN (0, 1))";

export const MIGRATION_046_CALENDAR_VERSIONS = `CREATE TABLE IF NOT EXISTS program_calendar_versions (
  program_id TEXT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  effective_from TEXT NOT NULL,
  anchor_date TEXT NOT NULL,
  setting_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (program_id, effective_from)
)`;

export const MIGRATION_046_INITIAL_VERSIONS = `INSERT OR IGNORE INTO program_calendar_versions (program_id, effective_from, anchor_date, setting_json, created_at)
SELECT id, start_date, start_date,
  '{"periodMode":"ROLLING","periodDays":7,"prescribedDays":' || CAST(julianday(end_date) - julianday(start_date) + 1 AS INTEGER) ||
  ',"rest":null,"restMode":"INTEGRATED","phases":[]}',
  updated_at
FROM programs`;

export const MIGRATION_046_MANUAL_DATE_TIME =
  "ALTER TABLE routine_occurrences ADD COLUMN manual_date_time INTEGER NOT NULL DEFAULT 0 CHECK (manual_date_time IN (0, 1))";

export const MIGRATION_046_MARK_MOVED = `UPDATE routine_occurrences SET manual_date_time = 1
WHERE started_at IS NULL AND added = 0 AND (occurrence_date IS NOT NULL OR occurrence_time IS NOT NULL)`;

/** Idempotente : colonnes et table créées si absentes ; versions initiales et marques posées une seule fois. */
export async function applyMigration046(transaction: Database): Promise<void> {
  const programColumns = await transaction.getAllAsync<{ name: string }>("PRAGMA table_info(programs)");
  if (!programColumns.some((column) => column.name === "end_fixed")) await transaction.execAsync(MIGRATION_046_END_FIXED);
  await transaction.execAsync(MIGRATION_046_CALENDAR_VERSIONS);
  await transaction.execAsync(MIGRATION_046_INITIAL_VERSIONS);
  const occurrenceColumns = await transaction.getAllAsync<{ name: string }>("PRAGMA table_info(routine_occurrences)");
  if (!occurrenceColumns.some((column) => column.name === "manual_date_time")) {
    await transaction.execAsync(MIGRATION_046_MANUAL_DATE_TIME);
    await transaction.execAsync(MIGRATION_046_MARK_MOVED);
  }
}
