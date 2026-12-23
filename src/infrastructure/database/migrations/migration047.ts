import type { Database } from "../Database";

/**
 * Format d'un modèle dans un circuit (version 47, `migration047`) — D-631 (décision de Hermann du 04/12/2026, « Option complète »,
 * registre ch. 07 de la branche docs/planification-grille-creneaux) : Tabata, 30/30, HIIT, Renforcement, Progression, À l'échec et
 * Superset sont des formats, donc des objets de la séance, admis dans un circuit à séries groupées ; leurs modes (« À la suite »,
 * « En alternance ») et leur nombre de séries sont internes. Un tel format n'a pas de format d'exécution propre (table `formats`,
 * clés AMRAP, For time, EMOM, Death by) : il est écrit comme sa carte (`tours` : modèle d'origine, nature, nombre de séries, nom),
 * rattachée au circuit qui l'entoure par la colonne additive `tours.parent_tour_id` (rang : `position` dans ce circuit, partagé avec
 * ses exercices et ses Formats). `NULL` : circuit de la séance ou d'un cycle, comme avant. Supprimé avec le circuit qui l'entoure.
 * Aucune reprise de données (aucune séance existante n'a de format de modèle dans un circuit). 001..046 inchangées. Un échec laisse
 * `user_version` à 46.
 */
export const MIGRATION_047_PARENT_TOUR = "ALTER TABLE tours ADD COLUMN parent_tour_id TEXT REFERENCES tours(id) ON DELETE CASCADE";

/** Idempotente : une base déjà dotée de la colonne (version relue plus basse, réparation) la garde telle quelle. */
export async function applyMigration047(transaction: Database): Promise<void> {
  const columns = await transaction.getAllAsync<{ name: string }>("PRAGMA table_info(tours)");
  if (!columns.some((column) => column.name === "parent_tour_id")) await transaction.execAsync(MIGRATION_047_PARENT_TOUR);
}
