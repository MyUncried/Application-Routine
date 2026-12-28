import { describe, expect, it } from "@jest/globals";

import { EQUIPMENT_SLOTS } from "@/domain/catalogue/dimensionReferentials";
import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { applyMigration079 } from "@/infrastructure/database/migrations/migration079";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Migration 079 — liste du matériel de Hermann du 27/12/2026 (16 valeurs en 4 familles, remplace les 14 de D-724). Fusions : « Mur /
 * Banc » et « Chaise » → « Chaise / Banc / Mur » ; « Médecine ball » et « Sandbag » → « Medecine ball / Sandbag » ; « Traîneau » →
 * « Traîneau (Sled) ». « Une fusion déplace les rattachements vers la valeur cible, sans doublon, puis retire la valeur fusionnée. » Les
 * matériels créés par l'utilisateur sont conservés. Base en mémoire uniquement : la base de Hermann n'est jamais lue ni modifiée.
 */
const NOW = "2026-12-27T00:00:00.000Z";
const equipment = (database: NodeSqliteDatabase) => database.getAllAsync<{ id: string; name: string }>("SELECT id, name FROM equipment ORDER BY id");
const links = (database: NodeSqliteDatabase) =>
  database.getAllAsync<{ movement_id: string; equipment_id: string }>("SELECT movement_id, equipment_id FROM movement_equipment ORDER BY 1, 2");

async function before079() {
  const database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database, () => NOW, 78);
  const movement = (id: string) =>
    database.runAsync("INSERT INTO movements (id, name, normalized_name, category_id, next_phase_id, created_at, updated_at) VALUES (?, ?, ?, 'cardio', 1, 't', 't')", [id, id, id]);
  for (const id of ["dips", "step-up", "slam", "pousse", "tirage", "corde"]) await movement(id);
  const own = (id: string, name: string) =>
    database.runAsync("INSERT INTO equipment (id, name, canonical_key, is_active, created_at) VALUES (?, ?, ?, 1, ?)", [id, name, name.toLowerCase(), NOW]);
  // Valeurs créées par l'utilisateur : deux à fusionner (« Sandbag », « Traîneau »), une à conserver (« Anneaux »).
  await own("u-sandbag", "Sandbag");
  await own("u-traineau", "Traîneau");
  await own("u-anneaux", "Anneaux");
  const link = (movementId: string, equipmentId: string) =>
    database.runAsync("INSERT INTO movement_equipment (movement_id, equipment_id) VALUES (?, ?)", [movementId, equipmentId]);
  await link("dips", "chaise");
  await link("dips", "banc"); // déjà lié à la cible : pas de doublon
  await link("step-up", "chaise");
  await link("slam", "u-sandbag");
  await link("slam", "medecine-ball");
  await link("pousse", "u-traineau");
  await link("tirage", "u-anneaux");
  await link("corde", "corde-a-sauter");
  return database;
}

describe("migration 079 — matériel en 16 valeurs", () => {
  it("version 79", async () => {
    const database = await before079();
    await migrateDatabase(database, () => NOW);
    expect(DATABASE_VERSION).toBe(81);
    expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 81 });
    database.close();
  });

  it("fusions : rattachements déplacés vers la cible, sans doublon ; valeurs fusionnées retirées", async () => {
    const database = await before079();
    await migrateDatabase(database, () => NOW);
    expect(await links(database)).toEqual([
      { movement_id: "corde", equipment_id: "corde-a-sauter" },
      { movement_id: "dips", equipment_id: "banc" },
      { movement_id: "pousse", equipment_id: "traineau" },
      { movement_id: "slam", equipment_id: "medecine-ball" },
      { movement_id: "step-up", equipment_id: "banc" },
      { movement_id: "tirage", equipment_id: "u-anneaux" },
    ]);
    const ids = (await equipment(database)).map((item) => item.id);
    for (const gone of ["chaise", "u-sandbag", "u-traineau"]) expect(ids).not.toContain(gone);
    expect(await database.getAllAsync("PRAGMA foreign_key_check")).toEqual([]);
    database.close();
  });

  it("libellés exacts des 16 ; matériel créé par l'utilisateur conservé", async () => {
    const database = await before079();
    await migrateDatabase(database, () => NOW);
    const byId = new Map((await equipment(database)).map((item) => [item.id, item.name]));
    for (const slot of EQUIPMENT_SLOTS) expect(byId.get(slot.id)).toBe(slot.label);
    expect(byId.get("banc")).toBe("Chaise / Banc / Mur");
    expect(byId.get("medecine-ball")).toBe("Medecine ball / Sandbag");
    expect(byId.get("traineau")).toBe("Traîneau (Sled)");
    expect(byId.get("barre")).toBe("Barre & Disques");
    expect(byId.get("u-anneaux")).toBe("Anneaux");
    expect(byId.size).toBe(EQUIPMENT_SLOTS.length + 1);
    database.close();
  });

  it("rejouée : sans effet", async () => {
    const database = await before079();
    await migrateDatabase(database, () => NOW);
    const snapshot = [await equipment(database), await links(database)];
    await applyMigration079(database, NOW);
    expect([await equipment(database), await links(database)]).toEqual(snapshot);
    database.close();
  });
});
