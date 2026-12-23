import { describe, expect, it } from "@jest/globals";

import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Migration 070 — unité de la durée d'un programme (Hermann, 19/12/2026 : « Pour les 3 mois, si le choix de l'utilisateur est en mois
 * et que ça tombe juste, oui » ; unité enregistrée avec le programme). Programmes existants : aucune unité ; enregistrée et relue.
 */
describe("migration 070 — unité de la durée d'un programme", () => {
  it("programme existant sans unité ; unité enregistrée puis relue ; valeur hors liste refusée ; idempotente", async () => {
    const database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database, () => "2026-12-19T00:00:00.000Z", 69);
    await database.runAsync(
      `INSERT INTO programs (id, owner_id, name, objective, start_date, end_date, pain_tracking, created_at, updated_at)
       SELECT 'p-1', id, 'Genou', NULL, '2030-09-15', '2030-12-14', 0, 't', 't' FROM users`,
    );
    await migrateDatabase(database);
    const programs = new SqliteProgramRepository(database);
    const existing = await programs.get("p-1");
    expect(existing?.durationUnit).toBeNull();
    await programs.save({ ...existing!, durationUnit: "MONTH" });
    expect((await programs.get("p-1"))?.durationUnit).toBe("MONTH");
    await expect(database.runAsync("UPDATE programs SET duration_unit = 'YEAR' WHERE id = 'p-1'")).rejects.toThrow();
    await migrateDatabase(database);
    expect((await programs.get("p-1"))?.durationUnit).toBe("MONTH");
    database.close();
  });
});
