import type { Database } from "../Database";

/**
 * Routines, noms sans suffixe de copie (version 60, `migration060`, 14/12/2026) — Hermann, 14/12/2026 : « Oui tu peux les retirer »
 * (les « (2) » des routines dupliquées avant D-695 : « Noms des routines : aucun suffixe ni index. Retire le « (2) » ajouté aux
 * routines dupliquées »). 001..059 inchangées. Un échec laisse `user_version` à 59.
 *
 * Suffixe retiré : « (N) » en fin de nom, N ≥ 2, précédé d'un espace (forme produite par l'ancienne règle D-563,
 * `firstFreeRoutineName`). Noms des programmes inchangés (« (2) » de la copie d'un programme, D-696).
 */
const COPY_SUFFIX = /^(.*\S) \(([0-9]+)\)$/u;

/** Nom sans suffixe de copie ; inchangé s'il n'en a pas. */
export function withoutCopySuffix(name: string): string {
  const match = COPY_SUFFIX.exec(name);
  return match !== null && Number(match[2]) >= 2 ? match[1]! : name;
}

/** Idempotente : un nom déjà sans suffixe n'est pas réécrit ; `updated_at` inchangé (pas une modification de l'utilisateur). */
export async function applyMigration060(transaction: Database): Promise<void> {
  const rows = await transaction.getAllAsync<{ id: string; name: string }>("SELECT id, name FROM routines WHERE name LIKE '% (%)'");
  for (const row of rows) {
    const name = withoutCopySuffix(row.name);
    if (name !== row.name) await transaction.runAsync("UPDATE routines SET name = ? WHERE id = ?", [name, row.id]);
  }
}
