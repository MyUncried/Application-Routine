import type { Database } from "../Database";

/**
 * Séances manquées ignorées (version 83, `migration083`, 29/12/2026) — D-721, complément de Hermann du 29/12/2026 (écran Programme, carte
 * Séances manquées : « action « Ignorer » […] ; retire la séance de la liste, elle reste comptée comme manquée »). 001..082 inchangées.
 * Un échec laisse `user_version` à 82.
 *
 * Table additive `program_missed_ignored` : une ligne par séance manquée ignorée (routine, créneau d'origine `AAAA-MM-JJTHH:MM`, séance —
 * même identité que le créneau remplacé de « Replanifier », `routines.replaces_slot_json`, migration 081). Seule la liste de la carte l'omet ;
 * aucun décompte n'en dépend. Supprimée avec sa routine (`ON DELETE CASCADE`). Aucune table existante modifiée. Rejouable sans effet.
 */
export const MIGRATION_083_MISSED_IGNORED = `CREATE TABLE IF NOT EXISTS program_missed_ignored (
  routine_id TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  occurrence_key TEXT NOT NULL,
  session_id TEXT NOT NULL,
  ignored_at TEXT NOT NULL,
  PRIMARY KEY (routine_id, occurrence_key, session_id)
)`;

export async function applyMigration083(transaction: Database): Promise<void> {
  await transaction.execAsync(MIGRATION_083_MISSED_IGNORED);
}
