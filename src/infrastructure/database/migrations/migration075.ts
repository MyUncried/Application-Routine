import { canonicalEquipmentKey } from "@/domain/equipment/Equipment";
import { PREDEFINED_EQUIPMENT } from "@/domain/equipment/defaults";

import type { Database } from "../Database";

/**
 * Matériel des mouvements (version 75, `migration075`, 24/12/2026) — Hermann : « Je veux l'ajouter aux mouvements ». 001..074
 * inchangées. Un échec laisse `user_version` à 74.
 *
 * Additive : référentiel `equipment` (même forme que `body_zones`), liens `movement_equipment`, et les 12 matériels fournis. Aucun
 * mouvement existant n'est modifié : sans lien, un mouvement n'a pas de matériel renseigné.
 * Rejouable sans effet.
 */
const MIGRATION_075_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS equipment (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  canonical_key TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  created_at TEXT NOT NULL
)`,
  "CREATE UNIQUE INDEX IF NOT EXISTS equipment_canonical_key_unique ON equipment(canonical_key)",
  `CREATE TABLE IF NOT EXISTS movement_equipment (
  movement_id TEXT NOT NULL REFERENCES movements(id) ON UPDATE RESTRICT ON DELETE CASCADE,
  equipment_id TEXT NOT NULL REFERENCES equipment(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
  PRIMARY KEY (movement_id, equipment_id)
)`,
  "CREATE INDEX IF NOT EXISTS movement_equipment_equipment_idx ON movement_equipment(equipment_id)",
];

export async function applyMigration075(transaction: Database, now: string): Promise<void> {
  for (const statement of MIGRATION_075_STATEMENTS) await transaction.execAsync(statement);
  for (const item of PREDEFINED_EQUIPMENT) {
    await transaction.runAsync("INSERT OR IGNORE INTO equipment (id, name, canonical_key, is_active, created_at) VALUES (?, ?, ?, 1, ?)", [
      item.id,
      item.name,
      canonicalEquipmentKey(item.name),
      now,
    ]);
  }
}
