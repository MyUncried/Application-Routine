import { describe, expect, it } from "@jest/globals";

import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { applyMigration076 } from "@/infrastructure/database/migrations/migration076";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/** Migration 076 — format utilisé d'un programme (Hermann, 24/12/2026, carte « PROG 7f »). Programmes existants : format inconnu. */
describe("migration 076 — format d'un programme", () => {
  it("programme existant conservé, sans format ; format enregistré puis relu ; valeur hors liste refusée ; rejouable", async () => {
    const database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database, () => "2026-12-24T00:00:00.000Z", 75);
    await database.runAsync(
      `INSERT INTO programs (id, owner_id, name, objective, start_date, end_date, pain_tracking, created_at, updated_at)
       SELECT 'p-1', id, 'Genou', NULL, '2030-09-15', '2030-12-14', 1, 't', 't' FROM users`,
    );
    await migrateDatabase(database);
    const programs = new SqliteProgramRepository(database);
    const existing = await programs.get("p-1");
    expect(existing).toMatchObject({ name: "Genou", painTracking: true, format: null });
    await programs.save({ ...existing!, format: "RECOVERY" });
    expect((await programs.get("p-1"))?.format).toBe("RECOVERY");
    await expect(database.runAsync("UPDATE programs SET format = 'AUTRE' WHERE id = 'p-1'")).rejects.toThrow();
    await applyMigration076(database);
    expect((await programs.get("p-1"))?.format).toBe("RECOVERY");
    database.close();
  });
});
