import { describe, expect, it } from "@jest/globals";

import type { Movement } from "@/domain/activities/Movement";
import { validateMovement } from "@/domain/activities/Movement";
import { movementContentChanged, movementContentOf } from "@/domain/activities/movementSave";
import { ReferentialService } from "@/features/reference-data/ReferentialService";
import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { applyMigration080 } from "@/infrastructure/database/migrations/migration080";
import { SqliteBodyZoneRepository } from "@/infrastructure/database/repositories/SqliteBodyZoneRepository";
import { SqliteCategoryRepository } from "@/infrastructure/database/repositories/SqliteCategoryRepository";
import { SqliteEquipmentRepository } from "@/infrastructure/database/repositories/SqliteEquipmentRepository";
import { SqliteLabelRepository } from "@/infrastructure/database/repositories/SqliteLabelRepository";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Migration 080 et persistance des spécialités d'un mouvement personnel — Hermann, 27/12/2026 : « Mouvements personnels […] ce sera
 * renseigné manuellement », puis « Tu peux lancer la saisie manuelle des spécialités des mouvements personnels dans la fiche
 * mouvement. » Même patron que le matériel (`movement_equipment`). Base en mémoire uniquement : la base de Hermann n'est jamais lue ni
 * modifiée.
 */
const NOW = "2026-12-27T00:00:00.000Z";

const movement = (id: string, overrides: Partial<Movement> = {}): Movement => ({
  id,
  name: id,
  description: null,
  media: [],
  categoryId: "cardio",
  bodyZoneIds: ["cuisses"],
  phases: [],
  nextPhaseId: 1,
  aliases: [],
  levelGroup: null,
  ...overrides,
});

async function before080() {
  const database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database, () => NOW, 79);
  await database.runAsync(
    "INSERT INTO movements (id, name, normalized_name, category_id, next_phase_id, created_at, updated_at) VALUES ('pompe', 'Pompe', 'pompe', 'cardio', 1, 't', 't')",
  );
  await database.runAsync("INSERT INTO movement_equipment (movement_id, equipment_id) VALUES ('pompe', 'tapis')");
  return database;
}

describe("migration 080 — spécialités des mouvements personnels", () => {
  it("version 80 ; table additive vide ; mouvements et matériel conservés ; rejouable sans effet", async () => {
    const database = await before080();
    await migrateDatabase(database, () => NOW);
    expect(DATABASE_VERSION).toBe(83);
    expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 83 });
    const columns = (await database.getAllAsync<{ name: string }>("PRAGMA table_info(movement_specialties)")).map((column) => column.name);
    expect(columns).toEqual(["movement_id", "specialty_id"]);
    expect(await database.getAllAsync("SELECT * FROM movement_specialties")).toEqual([]);
    expect(await database.getAllAsync("SELECT id, name FROM movements")).toEqual([{ id: "pompe", name: "Pompe" }]);
    expect(await database.getAllAsync("SELECT movement_id, equipment_id FROM movement_equipment")).toEqual([{ movement_id: "pompe", equipment_id: "tapis" }]);
    await database.withExclusiveTransactionAsync((transaction) => applyMigration080(transaction));
    expect(await database.getAllAsync("SELECT * FROM movement_specialties")).toEqual([]);
    expect(await database.getAllAsync("PRAGMA foreign_key_check")).toEqual([]);
    database.close();
  });
});

describe("spécialités d'un mouvement personnel — enregistrement et relecture", () => {
  async function fresh() {
    const database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database, () => NOW);
    let sequence = 0;
    return { database, movements: new SqliteMovementRepository(database, () => `grp-${++sequence}`, () => NOW) };
  }

  it("création : relues dans l'ordre de la classification ; sans spécialité : champ absent", async () => {
    const { database, movements } = await fresh();
    await movements.create(movement("m1", { specialtyIds: ["yoga", "musculation"] }));
    await movements.create(movement("m2"));
    expect((await movements.findById("m1"))?.specialtyIds).toEqual(["musculation", "yoga"]);
    expect((await movements.findById("m2"))?.specialtyIds).toBeUndefined();
    expect([...(await movements.listSpecialtiesByMovement())]).toEqual([["m1", ["musculation", "yoga"]]]);
    database.close();
  });

  it("modification : liste remplacée ; absente du contenu : conservée ; liste vide : retirées ; mouvement supprimé : liens supprimés", async () => {
    const { database, movements } = await fresh();
    await movements.create(movement("m1", { specialtyIds: ["yoga"] }));
    await movements.update(movement("m1", { specialtyIds: ["pilates", "kinesitherapie"] }));
    expect((await movements.findById("m1"))?.specialtyIds).toEqual(["pilates", "kinesitherapie"]);
    // Contexte qui ne connaît pas les spécialités (Séance) : rien n'est retiré.
    await movements.update(movement("m1", { name: "m1 bis" }));
    expect((await movements.findById("m1"))?.specialtyIds).toEqual(["pilates", "kinesitherapie"]);
    await movements.update(movement("m1", { name: "m1 bis", specialtyIds: [] }));
    expect((await movements.findById("m1"))?.specialtyIds).toBeUndefined();
    await movements.update(movement("m1", { name: "m1 bis", specialtyIds: ["hyrox"] }));
    expect(await movements.delete("m1")).toMatchObject({ status: "DELETED" });
    expect(await database.getAllAsync("SELECT * FROM movement_specialties")).toEqual([]);
    database.close();
  });

  it("validation : identifiants des 18 seulement, sans doublon ; une spécialité change le contenu du mouvement", () => {
    expect(validateMovement(movement("m", { specialtyIds: ["yoga", "hyrox"] })).ok).toBe(true);
    const unknown = validateMovement(movement("m", { specialtyIds: ["stretching"] }));
    expect(unknown.ok ? [] : unknown.violations).toEqual([{ code: "UNRECOGNIZED", field: "movement.specialtyIds" }]);
    const twice = validateMovement(movement("m", { specialtyIds: ["yoga", "yoga"] }));
    expect(twice.ok ? [] : twice.violations).toEqual([{ code: "DUPLICATE", field: "movement.specialtyIds" }]);
    const before = movementContentOf(movement("m", { specialtyIds: ["yoga"] }));
    expect(movementContentChanged(before, movementContentOf(movement("m", { specialtyIds: ["yoga"] })))).toBe(false);
    expect(movementContentChanged(before, movementContentOf(movement("m", { specialtyIds: ["yoga", "pilates"] })))).toBe(true);
    expect(movementContentChanged(before, movementContentOf(movement("m")))).toBe(false);
  });

  it("service des référentiels : spécialités par mouvement ; sans lecteur (doubles) : aucune", async () => {
    const { database, movements } = await fresh();
    await movements.create(movement("m1", { specialtyIds: ["cyclisme"] }));
    const repositories = [new SqliteCategoryRepository(database), new SqliteBodyZoneRepository(database), new SqliteLabelRepository(database), new SqliteEquipmentRepository(database)] as const;
    expect([...(await new ReferentialService(...repositories, movements).listMovementSpecialties())]).toEqual([["m1", ["cyclisme"]]]);
    expect([...(await new ReferentialService(...repositories).listMovementSpecialties())]).toEqual([]);
    database.close();
  });
});
