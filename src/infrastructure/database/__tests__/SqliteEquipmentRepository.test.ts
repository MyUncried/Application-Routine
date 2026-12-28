import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import type { Movement } from "@/domain/activities/Movement";
import { PREDEFINED_EQUIPMENT } from "@/domain/equipment/defaults";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteEquipmentRepository } from "@/infrastructure/database/repositories/SqliteEquipmentRepository";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/** Matériel des mouvements (Hermann, 24/12/2026) : migration 075, référentiel et liens, sur une base SQLite réelle. */
const NOW = "2026-12-24T09:00:00.000Z";
let database: NodeSqliteDatabase;
let sequence = 0;
const equipment = () => new SqliteEquipmentRepository(database, () => `eq-${++sequence}`, () => NOW);
const movements = () => new SqliteMovementRepository(database, () => `id-${++sequence}`, () => NOW);
const movement = (id: string, name: string, overrides: Partial<Movement> = {}): Movement => ({
  id, name, description: null, media: [], categoryId: "cardio", bodyZoneIds: ["cuisses"], phases: [], nextPhaseId: 1, aliases: [], levelGroup: null, ...overrides,
});
const links = () => database.getAllAsync<{ movement_id: string; equipment_id: string }>("SELECT movement_id, equipment_id FROM movement_equipment ORDER BY 1, 2");
const [first, second] = PREDEFINED_EQUIPMENT;

beforeEach(async () => {
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
});
afterEach(() => database.close());

describe("migration 075 — matériel", () => {
  it("les 12 matériels validés, dans leur ordre (version 77)", async () => {
    const at77 = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(at77, () => NOW, 77);
    expect((await new SqliteEquipmentRepository(at77, () => "x", () => NOW).listAll()).map((item) => item.name)).toEqual([
      "Tapis", "Haltères", "Kettlebell", "Barre", "Élastique", "Banc", "Box", "Chaise", "Corde à sauter", "Médecine-ball", "Swiss ball", "Barre de traction",
    ]);
    at77.close();
  });

  // Migration 078 (arbitrage B de Hermann, 27/12/2026 : « aligne sur les 14 en 4 familles. Rattache l'existant par nom ; signale les
  // valeurs orphelines […] sans les supprimer ») : libellés des emplacements, quatre emplacements ajoutés, orphelins conservés.
  it("version 78 : libellés des 14 emplacements ; Chaise et Corde à sauter conservées", async () => {
    const at78 = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(at78, () => NOW, 78);
    expect((await new SqliteEquipmentRepository(at78, () => "x", () => NOW).listAll()).map((item) => item.name)).toEqual([
      "Tapis / Sol", "Haltères", "Kettlebell", "Barre & disques", "Élastiques", "Mur / Banc", "Box / Step", "Chaise", "Corde à sauter", "Médecine ball",
      "Swiss ball", "Barre de traction", "Poids du corps", "Sangles (TRX)", "Rouleau / Balle", "Ergomètre",
    ]);
    at78.close();
  });

  // Migration 079 (liste de Hermann du 27/12/2026, 16 valeurs en 4 familles) : Chaise fusionnée dans « Chaise / Banc / Mur », libellés
  // exacts, « Traîneau (Sled) » ajouté.
  it("version 79 : les 16 valeurs, libellés exacts ; Chaise fusionnée", async () => {
    expect((await equipment().listAll()).map((item) => item.name)).toEqual([
      "Tapis / Sol", "Haltères", "Kettlebell", "Barre & Disques", "Élastiques", "Chaise / Banc / Mur", "Box / Step", "Corde à sauter", "Medecine ball / Sandbag",
      "Swiss ball", "Barre de traction", "Poids du corps", "Sangles (TRX)", "Rouleau / Balle", "Ergomètre", "Traîneau (Sled)",
    ]);
  });

  it("depuis une base en version 74 : mouvements existants inchangés, sans matériel", async () => {
    const old = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(old, () => NOW, 74);
    await old.runAsync("INSERT INTO movements (id, name, normalized_name, category_id, next_phase_id, created_at, updated_at) VALUES ('m', 'Pompes', 'pompes', 'cardio', 1, 't', 't')");
    const before = await old.getFirstAsync("SELECT * FROM movements WHERE id = 'm'");
    await migrateDatabase(old);
    expect(await old.getFirstAsync("SELECT * FROM movements WHERE id = 'm'")).toEqual(before);
    expect(await old.getAllAsync("SELECT * FROM movement_equipment")).toEqual([]);
    expect(await old.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 81 });
    old.close();
  });
});

describe("SqliteEquipmentRepository", () => {
  it("création, doublon sans casse ni accents, réactivation d'un matériel retiré, renommage", async () => {
    const repository = equipment();
    expect(await repository.create({ name: "Anneaux" })).toMatchObject({ status: "OK", value: { name: "Anneaux", isActive: true } });
    // Libellés de la migration 078 (« Élastiques », « Tapis / Sol »). [« elastique », « TAPIS » (075) — remplacés.]
    expect(await repository.create({ name: "elastiques" })).toEqual({ status: "DUPLICATE" });
    const rings = (await repository.listAll()).find((item) => item.name === "Anneaux")!;
    expect(await repository.rename(rings.id, "TAPIS / SOL")).toEqual({ status: "DUPLICATE" });
    expect(await repository.rename(rings.id, "Anneaux de gym")).toMatchObject({ status: "OK", value: { name: "Anneaux de gym" } });
    await repository.retire(rings.id);
    expect(await repository.create({ name: "anneaux de GYM" })).toMatchObject({ status: "OK", value: { id: rings.id, isActive: true } });
    expect(await repository.rename("inconnu", "X")).toEqual({ status: "NOT_FOUND" });
  });

  it("retrait logique : les mouvements qui l'utilisent le gardent", async () => {
    await movements().create(movement("m1", "Pompes", { equipmentIds: [first!.id] }));
    const repository = equipment();
    expect(await repository.isUsed(first!.id)).toBe(true);
    expect(await repository.isUsed(second!.id)).toBe(false);
    await repository.retire(first!.id);
    expect(await repository.listByMovement()).toEqual(new Map([["m1", [first!.id]]]));
  });
});

describe("matériel d'un mouvement", () => {
  it("enregistré, relu, remplacé, conservé si absent de la mise à jour, vidé par une liste vide", async () => {
    const repository = movements();
    await repository.create(movement("m1", "Pompes", { equipmentIds: [first!.id, second!.id] }));
    const read = async () => (await repository.findById("m1"))?.equipmentIds;
    expect(new Set(await read())).toEqual(new Set([first!.id, second!.id]));
    await repository.update(movement("m1", "Pompes", { equipmentIds: [second!.id] }));
    expect(await read()).toEqual([second!.id]);
    await repository.update(movement("m1", "Pompes serrées"));
    expect(await read()).toEqual([second!.id]);
    await repository.update(movement("m1", "Pompes serrées", { equipmentIds: [] }));
    expect(await read()).toBeUndefined();
  });

  it("supprimer un mouvement emporte ses liens, jamais le matériel", async () => {
    await movements().create(movement("m1", "Pompes", { equipmentIds: [first!.id] }));
    await movements().delete("m1");
    expect(await links()).toEqual([]);
    expect(await equipment().listAll()).toHaveLength(16);
  });
});
