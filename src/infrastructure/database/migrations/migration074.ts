import type { Database } from "../Database";

/**
 * Créneaux antérieurs à la création de leur routine (version 74, `migration074`, 23/12/2026) — Hermann : « Oui supprime. » 001..073
 * inchangées. Un échec laisse `user_version` à 73.
 *
 * Suppression ponctuelle et nominative : les 10 créneaux (14 cartes « Expirée ») relevés dans la base de Hermann le 23/12/2026, dont
 * la date précède la création de leur routine. Aucune règle générale : dans une autre base, ces routines n'existent pas et rien ne
 * change. Retrait par `routine_exclusions`, sans trace ; un créneau lancé (Exécution liée ou `started_at`) est gardé. Idempotente.
 */
export const MIGRATION_074_SLOTS: readonly (readonly [routineId: string, occurrenceKey: string])[] = [
  ["e7121819-cc34-41b9-94bf-32394f96b644", "2026-11-21T09:30"],
  ["afa6d94c-8690-433d-8f1e-5f3206b1c561", "2026-11-21T23:00"],
  ["8b3def9c-5464-4d16-85de-ecf85b668b34", "2026-11-21T23:00"],
  ["5117804a-f791-4255-9fb7-d12488694d0d", "2026-11-24T22:00"],
  ["ef199d9c-34a7-4863-8d91-a2a23bbbcfa2", "2026-11-21T23:00"],
  ["ef199d9c-34a7-4863-8d91-a2a23bbbcfa2", "2026-11-24T23:00"],
  ["ef199d9c-34a7-4863-8d91-a2a23bbbcfa2", "2026-11-25T23:00"],
  ["ef199d9c-34a7-4863-8d91-a2a23bbbcfa2", "2026-11-26T23:00"],
  ["ef199d9c-34a7-4863-8d91-a2a23bbbcfa2", "2026-11-27T23:00"],
  ["ef199d9c-34a7-4863-8d91-a2a23bbbcfa2", "2026-11-28T23:00"],
];

export async function applyMigration074(transaction: Database, now: string): Promise<void> {
  for (const [routineId, occurrenceKey] of MIGRATION_074_SLOTS) {
    await transaction.runAsync(
      `INSERT OR IGNORE INTO routine_exclusions (routine_id, occurrence_key, created_at)
       SELECT id, ?, ? FROM routines
        WHERE id = ?
          AND NOT EXISTS (SELECT 1 FROM occurrence_executions WHERE routine_id = ? AND occurrence_key = ?)
          AND NOT EXISTS (SELECT 1 FROM routine_occurrences WHERE routine_id = ? AND occurrence_key = ? AND started_at IS NOT NULL)`,
      [occurrenceKey, now, routineId, routineId, occurrenceKey, routineId, occurrenceKey],
    );
  }
}
