import { describe, expect, it } from "@jest/globals";

import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { applyMigration078 } from "@/infrastructure/database/migrations/migration078";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Migration 078 — D-722 / D-723, arbitrages de Hermann du 27/12/2026 (B : matériel aligné sur les 14, orphelins conservés ; C : zones
 * Pectoraux, Abdos / Core, Fessier ajoutées sans perte ; spécialités figées d'une séance : colonne nullable, NULL = calculées). Base en
 * mémoire uniquement : la base de Hermann n'est jamais lue ni modifiée.
 */
const NOW = "2026-12-27T00:00:00.000Z";
const zones = (database: NodeSqliteDatabase) => database.getAllAsync<{ id: string; name: string }>("SELECT id, name FROM body_zones ORDER BY id");
const equipment = (database: NodeSqliteDatabase) => database.getAllAsync<{ id: string; name: string }>("SELECT id, name FROM equipment ORDER BY id");

async function before078() {
  const database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database, () => NOW, 77);
  return database;
}

describe("migration 078 — filtres des catalogues en pastilles", () => {
  it("version 78 ; colonne `specialty_ids_json` nullable, NULL par défaut", async () => {
    const database = await before078();
    expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 77 });
    await migrateDatabase(database, () => NOW, 78);
    // Migration 079 (liste du matériel de Hermann du 27/12/2026) : version courante 79 ; la 078 est éprouvée jusqu'à 78.
    expect(DATABASE_VERSION).toBe(85);
    expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 78 });
    const column = (await database.getAllAsync<{ name: string; notnull: number; dflt_value: unknown }>("PRAGMA table_info(sessions)")).find(
      (item) => item.name === "specialty_ids_json",
    );
    expect(column).toMatchObject({ notnull: 0, dflt_value: null });
    database.close();
  });

  it("zones : trois zones ajoutées, existantes et rattachements inchangés ; une zone de même nom n'est pas doublée", async () => {
    const database = await before078();
    const kept = await zones(database);
    const links = await database.getAllAsync("SELECT * FROM movement_body_zones");
    // Zone « Fessier » déjà créée par l'utilisateur : gardée, pas de doublon.
    await database.runAsync("INSERT INTO body_zones (id, name, canonical_key, is_active, created_at) VALUES ('perso', 'Fessier', 'fessier', 1, ?)", [NOW]);
    await migrateDatabase(database, () => NOW);
    const after = await zones(database);
    for (const zone of kept) expect(after).toContainEqual(zone);
    expect(after).toContainEqual({ id: "pectoraux", name: "Pectoraux" });
    expect(after).toContainEqual({ id: "abdos-core", name: "Abdos / Core" });
    expect(after).toContainEqual({ id: "perso", name: "Fessier" });
    expect(after.filter((zone) => zone.name === "Fessier")).toHaveLength(1);
    expect(await database.getAllAsync("SELECT * FROM movement_body_zones")).toEqual(links);
    database.close();
  });

  it("matériel : libellés des 14, emplacements manquants ajoutés ; orphelins et matériels créés conservés ; identifiants inchangés", async () => {
    const database = await before078();
    const kept = await equipment(database);
    await database.runAsync("INSERT INTO equipment (id, name, canonical_key, is_active, created_at) VALUES ('perso', 'Corde ondulatoire', 'corde ondulatoire', 1, ?)", [NOW]);
    await migrateDatabase(database, () => NOW, 78);
    const after = await equipment(database);
    const byId = new Map(after.map((item) => [item.id, item.name]));
    expect(byId.get("tapis")).toBe("Tapis / Sol");
    expect(byId.get("barre")).toBe("Barre & disques");
    expect(byId.get("elastique")).toBe("Élastiques");
    expect(byId.get("poids-du-corps")).toBe("Poids du corps");
    expect(byId.get("ergometre")).toBe("Ergomètre");
    // Orphelins de l'arbitrage B : conservés tels quels.
    expect(byId.get("chaise")).toBe(kept.find((item) => item.id === "chaise")?.name);
    expect(byId.get("corde-a-sauter")).toBe(kept.find((item) => item.id === "corde-a-sauter")?.name);
    expect(byId.get("perso")).toBe("Corde ondulatoire");
    for (const item of kept) expect(byId.has(item.id)).toBe(true);
    database.close();
  });

  it("rejouée : sans effet", async () => {
    const database = await before078();
    await migrateDatabase(database, () => NOW, 78);
    const snapshot = [await zones(database), await equipment(database)];
    await applyMigration078(database, NOW);
    expect([await zones(database), await equipment(database)]).toEqual(snapshot);
    database.close();
  });

  it("dépôt : spécialités figées enregistrées, relues, rendues au calcul (`null`, liste vide)", async () => {
    const database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database, () => NOW);
    const owner = await database.getFirstAsync<{ id: string }>("SELECT id FROM users");
    await database.runAsync(
      "INSERT INTO sessions (id, owner_id, name, status, created_at, updated_at) VALUES ('s1', ?, 'Séance', 'ACTIVE', ?, ?)",
      [owner!.id, NOW, NOW],
    );
    const repository = new SqliteSessionRepository(database);
    expect(await repository.listFrozenSpecialties()).toEqual(new Map());
    await repository.setFrozenSpecialties("s1", ["yoga", "pilates"]);
    expect(await repository.listFrozenSpecialties()).toEqual(new Map([["s1", ["yoga", "pilates"]]]));
    const updated = await database.getFirstAsync<{ updated_at: string }>("SELECT updated_at FROM sessions WHERE id = 's1'");
    expect(updated?.updated_at).toBe(NOW);
    await repository.setFrozenSpecialties("s1", []);
    expect(await repository.listFrozenSpecialties()).toEqual(new Map());
    await repository.setFrozenSpecialties("s1", ["hyrox"]);
    await repository.setFrozenSpecialties("s1", null);
    expect(await repository.listFrozenSpecialties()).toEqual(new Map());
    database.close();
  });
});
