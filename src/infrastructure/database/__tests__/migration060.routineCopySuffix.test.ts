import { describe, expect, it } from "@jest/globals";

import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { withoutCopySuffix } from "@/infrastructure/database/migrations/migration060";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Migration 060 — « (2) » des routines dupliquées avant D-695 retiré (Hermann, 14/12/2026 : « Oui tu peux les retirer »).
 */
describe("migration 060 — noms des routines sans suffixe de copie", () => {
  it("suffixe « (N) », N ≥ 2, retiré ; autres noms intacts", () => {
    expect(withoutCopySuffix("30´´ Balancer genou puis 3x 15 contraction (2)")).toBe("30´´ Balancer genou puis 3x 15 contraction");
    expect(withoutCopySuffix("Tabata (12)")).toBe("Tabata");
    expect(withoutCopySuffix("Tabata (1)")).toBe("Tabata (1)");
    expect(withoutCopySuffix("Gainage (dos)")).toBe("Gainage (dos)");
    expect(withoutCopySuffix("(2)")).toBe("(2)");
    expect(withoutCopySuffix("Sauts 2 jambes")).toBe("Sauts 2 jambes");
  });

  it("depuis 59 : routines renommées, `updated_at` et programmes inchangés ; idempotente ; version 60", async () => {
    expect(DATABASE_VERSION).toBeGreaterThanOrEqual(60);
    const database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database, () => "2026-12-14T00:00:00.000Z", 59);
    const insert = (id: string, name: string) =>
      database.runAsync(
        `INSERT INTO routines (id, owner_id, name, start_date, start_time, repeat_unit, repeat_every, repeat_weekdays, end_kind, end_date, end_count, reminder_minutes, created_at, updated_at)
         SELECT ?, id, ?, '2030-08-05', '08:00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 't', 'u' FROM users`,
        [id, name],
      );
    await insert("a", "Balancer genou (2)");
    await insert("b", "Gainage (dos)");
    await insert("c", "Sauts");
    await migrateDatabase(database);
    expect((await database.getFirstAsync<{ user_version: number }>("PRAGMA user_version"))?.user_version).toBe(DATABASE_VERSION);
    const names = await database.getAllAsync<{ id: string; name: string; updated_at: string }>("SELECT id, name, updated_at FROM routines ORDER BY id");
    expect(names).toEqual([
      { id: "a", name: "Balancer genou", updated_at: "u" },
      { id: "b", name: "Gainage (dos)", updated_at: "u" },
      { id: "c", name: "Sauts", updated_at: "u" },
    ]);
    await migrateDatabase(database);
    database.close();
  });
});
