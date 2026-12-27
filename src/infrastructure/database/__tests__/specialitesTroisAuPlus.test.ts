import { describe, expect, it } from "@jest/globals";

import type { Movement } from "@/domain/activities/Movement";
import { MOVEMENT_SPECIALTY_MAX, validateMovement } from "@/domain/activities/Movement";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Hermann, 27/12/2026 : « Oui, limiter à trois. La spec dit « une à trois spécialités principales ». Au-delà de trois, une spécialité
 * n'est plus « principale » et les filtres perdent leur sens. » (DSF filtres § 5, D-722.) Domaine : plus de trois refusé ; une fiche
 * enregistrée avant la limite reste lisible telle quelle, rien n'est tronqué. Base en mémoire uniquement.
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

async function fresh() {
  const database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database, () => NOW);
  let sequence = 0;
  return { database, movements: new SqliteMovementRepository(database, () => `grp-${++sequence}`, () => NOW) };
}

describe("spécialités d'un mouvement personnel — trois au plus (27/12/2026)", () => {
  it("domaine : trois acceptées, quatre refusées", () => {
    expect(MOVEMENT_SPECIALTY_MAX).toBe(3);
    expect(validateMovement(movement("m", { specialtyIds: ["yoga", "pilates", "hyrox"] })).ok).toBe(true);
    const four = validateMovement(movement("m", { specialtyIds: ["yoga", "pilates", "hyrox", "fitness"] }));
    expect(four.ok ? [] : four.violations).toEqual([{ code: "OUT_OF_RANGE", field: "movement.specialtyIds" }]);
  });

  it("enregistrement : quatre spécialités refusées, rien n'est écrit", async () => {
    const { database, movements } = await fresh();
    await expect(movements.create(movement("m1", { specialtyIds: ["yoga", "pilates", "hyrox", "fitness"] }))).rejects.toThrow(
      "movement.specialtyIds OUT_OF_RANGE",
    );
    expect(await database.getAllAsync("SELECT * FROM movement_specialties")).toEqual([]);
    database.close();
  });

  it("données enregistrées au-delà de trois avant la limite : relues telles quelles ; réenregistrées à trois au plus", async () => {
    const { database, movements } = await fresh();
    await movements.create(movement("m1", { specialtyIds: ["yoga"] }));
    for (const id of ["pilates", "hyrox", "fitness", "cyclisme"]) {
      await database.runAsync("INSERT INTO movement_specialties (movement_id, specialty_id) VALUES ('m1', ?)", [id]);
    }
    // Rien n'est tronqué : les cinq sont lues, dans l'ordre de la classification.
    expect((await movements.findById("m1"))?.specialtyIds).toEqual(["fitness", "hyrox", "yoga", "pilates", "cyclisme"]);
    expect((await movements.search("m1")).find((item) => item.id === "m1")?.specialtyIds).toHaveLength(5);
    // Réenregistrées : quatre refusées, trois acceptées.
    await expect(movements.update(movement("m1", { specialtyIds: ["fitness", "hyrox", "yoga", "pilates"] }))).rejects.toThrow("OUT_OF_RANGE");
    expect((await movements.findById("m1"))?.specialtyIds).toHaveLength(5);
    await movements.update(movement("m1", { specialtyIds: ["fitness", "hyrox", "yoga"] }));
    expect((await movements.findById("m1"))?.specialtyIds).toEqual(["fitness", "hyrox", "yoga"]);
    database.close();
  });
});
