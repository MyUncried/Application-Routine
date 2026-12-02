import type { Database } from "./Database";

/**
 * Lot « Format objet », étape 2 (02/12/2026, demande de Hermann : « Ajouter une sauvegarde […] testée sur une copie des données ») —
 * copie automatique du fichier de base **avant** la migration 046 (transformation des séances en Formats).
 *
 * - Copie : `VACUUM INTO '<fichier>.bak-v<version>-<horodatage>'`, à côté du fichier de base (copie cohérente, journal WAL compris,
 *   hors transaction). Base sans fichier (`:memory:`, tests) : rien à sauvegarder.
 * - Contrôle : la copie est ouverte (`ATTACH`) ; version, intégrité (`quick_check`) et nombre de séances et d'exercices égaux à ceux
 *   de la base. Tout échec lève une erreur : **la migration n'a pas lieu** (`migrateDatabase` ne commence pas sa transaction) ;
 *   l'application reste sur la version d'origine, intacte.
 * - Restauration (procédure du rapport d'étape 2) : application fermée, remplacer `kodjo.db` par la copie et supprimer
 *   `kodjo.db-wal` et `kodjo.db-shm` ; la base retrouve la version et les données d'avant la migration.
 *
 * Seul import : un type (effacé à l'exécution) — chargé tel quel par `node` (`scripts/format-objet-dry-run.mjs`).
 */

export type DatabaseBackup = { readonly path: string; readonly version: number };

/** Fichier de la base principale (`PRAGMA database_list`) ; `null` pour une base en mémoire. */
export async function mainDatabaseFile(database: Database): Promise<string | null> {
  const rows = await database.getAllAsync<{ name: string; file: string | null }>("PRAGMA database_list");
  const file = rows.find((row) => row.name === "main")?.file ?? "";
  return file.length > 0 ? file : null;
}

/** Nom de la copie : `<fichier>.bak-v<version>-<AAAAMMJJTHHMMSSmmmZ>`. */
export function backupPathOf(file: string, version: number, isoTimestamp: string): string {
  return `${file}.bak-v${version}-${isoTimestamp.replace(/[-:.]/g, "")}`;
}

const sqlString = (value: string) => `'${value.replace(/'/g, "''")}'`;

type Count = { count: number };

/**
 * Copie la base dans `<fichier>.bak-v<version>-<horodatage>` et contrôle la copie ; rend son chemin, `null` sans fichier. Lève une
 * erreur si la copie ou son contrôle échoue (voir l'en-tête).
 */
export async function backupDatabase(database: Database, version: number, now: () => string = () => new Date().toISOString()): Promise<DatabaseBackup | null> {
  const file = await mainDatabaseFile(database);
  if (file === null) return null;
  const path = backupPathOf(file, version, now());
  try {
    await database.execAsync(`VACUUM INTO ${sqlString(path)}`);
    await database.execAsync(`ATTACH DATABASE ${sqlString(path)} AS kodjo_backup`);
    try {
      const copied = await database.getFirstAsync<{ user_version: number }>("PRAGMA kodjo_backup.user_version");
      const check = await database.getFirstAsync<{ quick_check: string }>("PRAGMA kodjo_backup.quick_check");
      if (copied?.user_version !== version) throw new Error(`version ${String(copied?.user_version)} au lieu de ${version}`);
      if (check?.quick_check !== "ok") throw new Error(`intégrité : ${String(check?.quick_check)}`);
      for (const table of ["sessions", "activities"]) {
        const exists = await database.getFirstAsync<Count>("SELECT COUNT(*) AS count FROM sqlite_master WHERE type = 'table' AND name = ?", [table]);
        if ((exists?.count ?? 0) === 0) continue;
        const original = await database.getFirstAsync<Count>(`SELECT COUNT(*) AS count FROM main.${table}`);
        const copy = await database.getFirstAsync<Count>(`SELECT COUNT(*) AS count FROM kodjo_backup.${table}`);
        if (original?.count !== copy?.count) throw new Error(`${table} : ${String(copy?.count)} lignes copiées sur ${String(original?.count)}`);
      }
    } finally {
      await database.execAsync("DETACH DATABASE kodjo_backup");
    }
  } catch (error) {
    throw new Error(`Sauvegarde avant migration impossible (${path}) : ${error instanceof Error ? error.message : String(error)}`);
  }
  return { path, version };
}
