import type { Database } from "../Database";

/**
 * Récupération entre les blocs (version 48, `migration048`) — décision de Hermann du 07/12/2026 (« À la fin d'un bloc de format, ou
 * d'un exercice libre, il y a une ligne de récupération » ; « C'est une récupération entre les blocs ») : chaque format reçoit une
 * valeur propre, jouée une fois après le bloc entier, distincte de la Récupération de chaque exercice et du repos entre les tours d'un
 * circuit (`tours.recovery_seconds`, D-638). Colonne additive `block_recovery_seconds` (`0..5999` s, `NULL` = aucune) sur `tours`
 * (circuit d'un modèle, circuit porteur de l'ancienne forme, circuit de blocs AMRAP, carte de modèle posée dans un circuit — D-631) et
 * sur `formats` (Format conteneur, migration 046). Aucune reprise de données : `NULL` partout, aucune valeur par défaut (durée des
 * séances existantes inchangée). 001..047 inchangées. Un échec laisse `user_version` à 47.
 */
export const MIGRATION_048_BLOCK_RECOVERY_COLUMN =
  "block_recovery_seconds INTEGER CHECK ((block_recovery_seconds IS NULL) OR (block_recovery_seconds BETWEEN 0 AND 5999))";

export const MIGRATION_048_TABLES = ["tours", "formats"] as const;

/** Idempotente : une table déjà dotée de la colonne (version relue plus basse, réparation) la garde telle quelle. */
export async function applyMigration048(transaction: Database): Promise<void> {
  for (const table of MIGRATION_048_TABLES) {
    const columns = await transaction.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
    if (!columns.some((column) => column.name === "block_recovery_seconds")) {
      await transaction.execAsync(`ALTER TABLE ${table} ADD COLUMN ${MIGRATION_048_BLOCK_RECOVERY_COLUMN}`);
    }
  }
}
