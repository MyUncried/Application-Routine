import type { Database } from "../Database";

/**
 * Paliers des routines (version 61, `migration061`, 14/12/2026) — lot 5 des programmes, étape 5A (plan directeur PR #475, lot 5 ;
 * plan détaillé `_bmad-output/programmes-lot-5/plan-detaille-lot-5.md` § 3, où elle était numérotée 053 avant les migrations 053 à
 * 060 des lots livrés depuis). 001..060 inchangées. Un échec laisse `user_version` à 60. Aucune donnée existante modifiée : tables
 * vides, colonnes nulles.
 */
export const MIGRATION_061_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS routine_levels (
  id TEXT PRIMARY KEY NOT NULL,
  routine_id TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position >= 1),
  name TEXT,
  pass_value INTEGER CHECK (pass_value IS NULL OR pass_value >= 1),
  pass_unit TEXT CHECK (pass_unit IS NULL OR pass_unit IN ('DAY', 'WEEK', 'SESSION')),
  created_at TEXT NOT NULL
)`,
  "CREATE INDEX IF NOT EXISTS routine_levels_routine ON routine_levels (routine_id, position)",
  `CREATE TABLE IF NOT EXISTS routine_level_natures (
  routine_id TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  effective_from TEXT NOT NULL,
  nature TEXT NOT NULL CHECK (nature IN ('MANUAL', 'DURATION', 'SESSIONS', 'PHASE_TRANSITION')),
  PRIMARY KEY (routine_id, effective_from)
)`,
  `CREATE TABLE IF NOT EXISTS routine_tracked_parameters (
  id TEXT PRIMARY KEY NOT NULL,
  routine_id TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  element_id TEXT NOT NULL,
  parameter_key TEXT NOT NULL,
  added_on TEXT NOT NULL,
  last_reference_json TEXT,
  position INTEGER NOT NULL,
  UNIQUE (routine_id, session_id, element_id, parameter_key)
)`,
  `CREATE TABLE IF NOT EXISTS routine_level_values (
  level_id TEXT NOT NULL REFERENCES routine_levels(id) ON DELETE CASCADE,
  parameter_id TEXT NOT NULL REFERENCES routine_tracked_parameters(id) ON DELETE CASCADE,
  value_json TEXT NOT NULL,
  PRIMARY KEY (level_id, parameter_id)
)`,
  `CREATE TABLE IF NOT EXISTS routine_level_passages (
  routine_id TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  level_id TEXT NOT NULL REFERENCES routine_levels(id) ON DELETE CASCADE,
  effective_on TEXT NOT NULL,
  noted_at TEXT NOT NULL,
  origin TEXT NOT NULL CHECK (origin IN ('START', 'RULE', 'MANUAL')),
  reference_json TEXT,
  PRIMARY KEY (routine_id, level_id)
)`,
  // Palier figé au départ d'un créneau (séances restantes d'un parcours, C36). Table distincte de `routine_occurrences`, dont les
  // lignes sont des exceptions d'occurrence réécrites à chaque enregistrement de la routine [choix technique].
  `CREATE TABLE IF NOT EXISTS routine_occurrence_levels (
  routine_id TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  occurrence_key TEXT NOT NULL,
  level_id TEXT NOT NULL,
  PRIMARY KEY (routine_id, occurrence_key)
)`,
  `CREATE TABLE IF NOT EXISTS routine_level_events (
  id TEXT PRIMARY KEY NOT NULL,
  routine_id TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('ACTIVE_EDITED', 'ALIGNED', 'PARAMETER_DROPPED')),
  execution_id TEXT,
  payload_json TEXT NOT NULL,
  at TEXT NOT NULL
)`,
];

async function addColumn(transaction: Database, table: string, column: string): Promise<void> {
  const columns = await transaction.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
  if (!columns.some((existing) => existing.name === column)) await transaction.execAsync(`ALTER TABLE ${table} ADD COLUMN ${column} TEXT`);
}

/** Idempotente. `executions.level_id` : palier appliqué à l'exécution (comptage « à ce palier », A09). */
export async function applyMigration061(transaction: Database): Promise<void> {
  for (const statement of MIGRATION_061_STATEMENTS) await transaction.execAsync(statement);
  await addColumn(transaction, "executions", "level_id");
}
