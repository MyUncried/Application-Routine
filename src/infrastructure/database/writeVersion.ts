import type { Database } from "./Database";

/**
 * Règle permanente de performance des listes (Hermann, 27/12/2026 : « La performance s'est dégradée sérieusement sur l'ensemble […]
 * de l'affichage des listes » ; règle 4 : « Un retour au premier plan ne relit que si une écriture a eu lieu depuis la dernière
 * lecture ») : version des écritures de la base, en une seule requête. Elle change à toute écriture, de tout service :
 * `total_changes()` compte les lignes écrites par la connexion partagée, `data_version` change à chaque validation faite par une autre
 * connexion (transactions exclusives, ouvertes sur une connexion neuve). [Choix technique.]
 */
export async function databaseWriteVersion(database: Database): Promise<string> {
  const row = await database.getFirstAsync<{ changes: number; version: number }>(
    "SELECT total_changes() AS changes, (SELECT data_version FROM pragma_data_version) AS version",
  );
  return row === null ? "" : `${row.changes}:${row.version}`;
}
