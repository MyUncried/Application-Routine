import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { applyMigration048 } from "@/infrastructure/database/migrations/migration048";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») — migration 048 sur SQLite réelle : colonne
 * additive `block_recovery_seconds` (`0..5999` s, `NULL` = aucune) sur `tours` et `formats`, sans reprise de données, idempotente.
 */

const columnsOf = async (database: NodeSqliteDatabase, table: string) =>
  (await database.getAllAsync<{ name: string; type: string; notnull: number; dflt_value: unknown }>(`PRAGMA table_info(${table})`)).filter((column) => column.name === "block_recovery_seconds");

describe("migration 048 — Récupération entre les blocs", () => {
  let database: NodeSqliteDatabase;

  beforeEach(() => {
    database = NodeSqliteDatabase.openInMemory();
  });
  afterEach(() => database.close());

  it("appliquée : version 48, colonne facultative sans défaut sur tours et formats, CHECK 0..5999 ; idempotente", async () => {
    await migrateDatabase(database, undefined, 49);
    // Branche de recette du lot 1 des programmes (M-1) : la chaîne continue en 050 ; ce test reste borné à 49.
    expect(DATABASE_VERSION).toBe(51);
    expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 49 });
    for (const table of ["tours", "formats"]) {
      expect(await columnsOf(database, table)).toEqual([expect.objectContaining({ name: "block_recovery_seconds", type: "INTEGER", notnull: 0, dflt_value: null })]);
    }
    // Idempotente : relancée sur une base déjà dotée des colonnes, rien ne change ni n'échoue.
    await applyMigration048(database);
    await migrateDatabase(database, undefined, 49);
    for (const table of ["tours", "formats"]) expect(await columnsOf(database, table)).toHaveLength(1);
    expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 49 });
  });

  it("base v47 : les colonnes sont ajoutées, aucune reprise de données (NULL), version 47 → 48", async () => {
    await migrateDatabase(database, undefined, 47);
    expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 47 });
    for (const table of ["tours", "formats"]) expect(await columnsOf(database, table)).toEqual([]);
    await migrateDatabase(database, undefined, 49);
    expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 49 });
    expect(await database.getAllAsync("SELECT block_recovery_seconds FROM tours WHERE block_recovery_seconds IS NOT NULL")).toEqual([]);
    expect(await database.getAllAsync("SELECT block_recovery_seconds FROM formats WHERE block_recovery_seconds IS NOT NULL")).toEqual([]);
  });

  it("CHECK 0..5999 (NULL admis) sur les deux tables", async () => {
    await migrateDatabase(database, undefined, 49);
    for (const table of ["tours", "formats"]) {
      const schema = await database.getFirstAsync<{ sql: string }>("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?", [table]);
      expect(schema?.sql).toContain("block_recovery_seconds INTEGER CHECK ((block_recovery_seconds IS NULL) OR (block_recovery_seconds BETWEEN 0 AND 5999))");
    }
  });
});
