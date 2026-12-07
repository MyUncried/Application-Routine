import type { Database } from "../Database";

/**
 * **Distance (version 49, `migration049`)** — lot 1 du programme Distance / GPS (D-656, RM-284 ; plan validé par Hermann le 07/12/2026).
 *
 * - `activities` : le mode d'exécution admet `DISTANCE`. SQLite ne modifie pas un `CHECK` : la table est reconstruite (patron de
 *   `migration016`). Sa définition est relue dans `sqlite_master` (toutes les colonnes ajoutées depuis 014 sont conservées) et
 *   modifiée par deux remplacements vérifiés :
 *   1. `CHECK (execution_mode IN ('DURATION', 'REPETITIONS'))` → `… 'REPETITIONS', 'DISTANCE'))` ;
 *   2. `CHECK` composite d'un Exercice : branche `DISTANCE` ajoutée, sans durée ni nombre de répétitions scalaires (la prescription
 *      de distance, valeur exacte et unité, vit dans `execution_parameters`, JSON v6 — RM-285).
 *   Lignes recopiées à l'identique (contrôle exact par `EXCEPT` dans les deux sens), index recréés tels qu'ils étaient.
 * - Table singleton `distance_preferences`, jointe au Profil (patron de `migration025` et `migration030` : `profiles` reste
 *   inchangée) : `distance_unit_system` `METRIC` / `IMPERIAL` ; ligne absente = à initialiser depuis le système de mesure d'iOS
 *   (réponse 7 de Hermann).
 * - `guidance_preferences.announce_distance_approach_enabled` : annonce d'approche (D-663, RM-290), activée par défaut.
 *
 * Aucune donnée existante n'est modifiée. Une copie contrôlée du fichier est faite avant la migration (`backupDatabase`,
 * `migrateDatabase`). Tout écart annule la transaction et laisse `user_version` à 48. Idempotente : une table qui admet déjà
 * `DISTANCE` n'est pas reconstruite, une table ou une colonne présente n'est pas recréée. 001..048 inchangées.
 */

export class Migration049StructuralError extends Error {
  constructor(message: string) {
    super(`migration049: ${message}`);
    this.name = "Migration049StructuralError";
  }
}

/** Remplacement 1 : liste des modes (espaces tolérés). */
const MODE_LIST = /CHECK\s*\(\s*execution_mode\s+IN\s*\(\s*'DURATION'\s*,\s*'REPETITIONS'\s*\)\s*\)/;
export const MIGRATION_049_MODE_CHECK = "CHECK (execution_mode IN ('DURATION', 'REPETITIONS', 'DISTANCE'))";

/** Remplacement 2 : fin de la branche `REPETITIONS` du `CHECK` composite d'un Exercice (espaces tolérés). */
const REPETITIONS_BRANCH =
  /\(\s*execution_mode\s*=\s*'REPETITIONS'\s*\)\s*AND\s*\(\s*duration_seconds\s+IS\s+NULL\s*\)\s*AND\s*\(\s*\(\s*repetition_count\s+IS\s+NULL\s*\)\s*OR\s*\(\s*repetition_count\s*>=\s*1\s*\)\s*\)\s*\)/;
export const MIGRATION_049_DISTANCE_BRANCH = `
        OR
        (
          (execution_mode = 'DISTANCE')
          AND (duration_seconds IS NULL)
          AND (repetition_count IS NULL)
        )`;

export const MIGRATION_049_DISTANCE_PREFERENCES = `CREATE TABLE IF NOT EXISTS distance_preferences (
  singleton_key INTEGER PRIMARY KEY NOT NULL CHECK (singleton_key = 1),
  distance_unit_system TEXT NOT NULL CHECK (distance_unit_system IN ('METRIC', 'IMPERIAL')),
  updated_at TEXT NOT NULL
)`;
export const MIGRATION_049_GUIDANCE_COLUMN =
  "announce_distance_approach_enabled INTEGER NOT NULL DEFAULT 1 CHECK (announce_distance_approach_enabled IN (0,1))";

const STAGING = "m049_activities";

/** Nouvelle définition d'`activities` à partir de celle de la base ; lève une erreur si un remplacement ne s'applique pas exactement une fois. */
export function activitiesDefinitionWithDistance(sql: string): string {
  const once = (pattern: RegExp, label: string) => {
    const matches = sql.match(new RegExp(pattern.source, "g")) ?? [];
    if (matches.length !== 1) throw new Migration049StructuralError(`${label}: ${matches.length} occurrence(s)`);
  };
  once(MODE_LIST, "mode list");
  once(REPETITIONS_BRANCH, "repetitions branch");
  return sql.replace(MODE_LIST, MIGRATION_049_MODE_CHECK).replace(REPETITIONS_BRANCH, (branch) => `${branch}${MIGRATION_049_DISTANCE_BRANCH}`);
}

const quote = (name: string) => `"${name.replace(/"/g, '""')}"`;

async function columnNames(transaction: Database, table: string): Promise<string[]> {
  return (await transaction.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`)).map((column) => column.name);
}

async function rebuildActivities(transaction: Database): Promise<void> {
  const table = await transaction.getFirstAsync<{ sql: string | null }>("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'activities'");
  const sql = table?.sql;
  if (typeof sql !== "string") throw new Migration049StructuralError("activities definition not found");
  if (sql.includes("'DISTANCE'")) return; // Déjà reconstruite.
  const definition = activitiesDefinitionWithDistance(sql);
  const indexes = (
    await transaction.getAllAsync<{ name: string; sql: string | null }>(
      "SELECT name, sql FROM sqlite_master WHERE type = 'index' AND tbl_name = 'activities' AND sql IS NOT NULL ORDER BY name",
    )
  ).map((index) => index.sql as string);
  const triggers = await transaction.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) AS count FROM sqlite_master WHERE type IN ('trigger', 'view') AND (tbl_name = 'activities' OR sql LIKE '%activities%')",
  );
  if ((triggers?.count ?? 0) > 0) throw new Migration049StructuralError("unexpected trigger or view on activities");

  // Lignes orphelines de l'arbre des Séances : déjà retirées à chaque démarrage en version 48 (`repairOrphanRows`, après la
  // migration). Une violation restante fait échouer la copie (clés étrangères actives) : transaction annulée, base en version 48.
  const columns = (await columnNames(transaction, "activities")).map(quote).join(", ");
  const before = await transaction.getFirstAsync<{ count: number }>("SELECT COUNT(*) AS count FROM activities");

  await transaction.runAsync(`CREATE TABLE ${STAGING} AS SELECT ${columns} FROM activities`);
  await transaction.runAsync("DROP TABLE activities");
  await transaction.runAsync(definition);
  for (const index of indexes) await transaction.runAsync(index);
  await transaction.runAsync(`INSERT INTO activities (${columns}) SELECT ${columns} FROM ${STAGING}`);

  const after = await transaction.getFirstAsync<{ count: number }>("SELECT COUNT(*) AS count FROM activities");
  const missing = await transaction.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) AS count FROM (SELECT ${columns} FROM ${STAGING} EXCEPT SELECT ${columns} FROM activities)`,
  );
  const added = await transaction.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) AS count FROM (SELECT ${columns} FROM activities EXCEPT SELECT ${columns} FROM ${STAGING})`,
  );
  if (before?.count !== after?.count || (missing?.count ?? 0) !== 0 || (added?.count ?? 0) !== 0) {
    throw new Migration049StructuralError(
      `activities changed (${String(before?.count)} → ${String(after?.count)}, missing ${String(missing?.count)}, added ${String(added?.count)})`,
    );
  }
  await transaction.runAsync(`DROP TABLE ${STAGING}`);

  const violations = await transaction.getAllAsync<{ table: string }>("PRAGMA foreign_key_check(activities)");
  if (violations.length > 0) throw new Migration049StructuralError(`foreign_key_check is not empty for activities (${violations.length})`);
  const rebuiltIndexes = await transaction.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) AS count FROM sqlite_master WHERE type = 'index' AND tbl_name = 'activities' AND sql IS NOT NULL",
  );
  if (rebuiltIndexes?.count !== indexes.length) throw new Migration049StructuralError("indexes not recreated");
}

async function addColumn(transaction: Database, table: string, column: string, definition: string): Promise<void> {
  if (!(await columnNames(transaction, table)).includes(column)) {
    await transaction.execAsync(`ALTER TABLE ${table} ADD COLUMN ${definition}`);
  }
}

/** Applique `migration049` dans la transaction fournie. */
export async function applyMigration049(transaction: Database): Promise<void> {
  await rebuildActivities(transaction);
  await transaction.execAsync(MIGRATION_049_DISTANCE_PREFERENCES);
  await addColumn(transaction, "guidance_preferences", "announce_distance_approach_enabled", MIGRATION_049_GUIDANCE_COLUMN);
}
