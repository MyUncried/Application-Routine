import type { Database } from "../Database";

/**
 * Données de suivi des arrêts et écran Complètes (version 85, `migration085`, 31/12/2026) — D-733 et D-729 (Hermann, 31/12/2026 :
 * « Données D-733 (collecte, aucune question pendant l'exécution) » ; « Après application de l'action prioritaire (horodatée) : pastille
 * « En observation » »). 001..084 inchangées. Un échec laisse `user_version` à 84.
 *
 * Additive :
 * - `execution_stop_reasons` : raison déclarée de l'arrêt d'une séance (Pas le temps, Douleur, Fatigue, Trop difficile, Autre) ;
 * - `execution_exercise_reasons` : raison facultative d'un exercice écourté ou passé, donnée sur l'écran de synthèse ;
 * - `execution_efforts` : effort de la séance (0–10, CR-10 de Foster), option du programme ;
 * - `programs.effort_tracking` : option « Effort de la séance » du programme, désactivée par défaut (0 pour tout programme existant) ;
 * - `program_completion_actions` : action prioritaire de l'écran Complètes appliquée (piste, action, date), qui ouvre la fenêtre
 *   d'observation.
 * Lignes d'une Exécution supprimées avec elle (`ON DELETE CASCADE`, et effacement explicite de `discard`). Rejouable sans effet.
 */
const MIGRATION_085_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS execution_stop_reasons (
  execution_id TEXT PRIMARY KEY NOT NULL REFERENCES executions(id) ON DELETE CASCADE,
  reason TEXT NOT NULL CHECK (reason IN ('NO_TIME', 'PAIN', 'FATIGUE', 'TOO_HARD', 'OTHER')),
  recorded_at TEXT NOT NULL
)`,
  `CREATE TABLE IF NOT EXISTS execution_exercise_reasons (
  execution_id TEXT NOT NULL REFERENCES executions(id) ON DELETE CASCADE,
  exercise_key TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('NO_TIME', 'PAIN', 'FATIGUE', 'TOO_HARD', 'OTHER')),
  recorded_at TEXT NOT NULL,
  PRIMARY KEY (execution_id, exercise_key)
)`,
  `CREATE TABLE IF NOT EXISTS execution_efforts (
  execution_id TEXT PRIMARY KEY NOT NULL REFERENCES executions(id) ON DELETE CASCADE,
  value INTEGER NOT NULL CHECK (value BETWEEN 0 AND 10),
  recorded_at TEXT NOT NULL
)`,
  `CREATE TABLE IF NOT EXISTS program_completion_actions (
  program_id TEXT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  track TEXT NOT NULL,
  action TEXT NOT NULL,
  subject TEXT NOT NULL,
  applied_at TEXT NOT NULL,
  PRIMARY KEY (program_id, applied_at)
)`,
];

async function addEffortTracking(transaction: Database): Promise<void> {
  const columns = await transaction.getAllAsync<{ name: string }>("PRAGMA table_info(programs)");
  if (!columns.some((column) => column.name === "effort_tracking"))
    await transaction.execAsync("ALTER TABLE programs ADD COLUMN effort_tracking INTEGER NOT NULL DEFAULT 0");
}

export async function applyMigration085(transaction: Database): Promise<void> {
  for (const statement of MIGRATION_085_STATEMENTS) await transaction.execAsync(statement);
  await addEffortTracking(transaction);
}
