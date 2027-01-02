import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { mergeAliasBodyZones } from "@/infrastructure/database/mergeAliasBodyZones";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { seedMovement } from "@/infrastructure/database/testing/seedMovement";

/** Recette du 02/01/2027 (Hermann, D-734) : zones hors famille remplacées par une zone des familles. */
let database: NodeSqliteDatabase;
const now = "2027-01-02T20:00:00.000Z";

beforeEach(async () => {
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database, () => now);
});

afterEach(() => {
  database.close();
});

const addZone = (id: string, name: string) =>
  database.runAsync("INSERT INTO body_zones (id, name, canonical_key, is_active, created_at) VALUES (?, ?, ?, 1, ?)", [id, name, name.toLowerCase(), now]);
const zonesOf = async (movementId: string) =>
  (await database.getAllAsync<{ body_zone_id: string }>("SELECT body_zone_id FROM movement_body_zones WHERE movement_id = ? ORDER BY body_zone_id", [movementId])).map(
    (row) => row.body_zone_id,
  );

describe("mergeAliasBodyZones", () => {
  it("rattache les mouvements des zones hors famille à la zone des familles et retire ces zones", async () => {
    await addZone("z-aducteurs", "Aducteurs");
    await addZone("z-quadri", "Quadriceps");
    await addZone("z-mains", "Mains");
    await addZone("z-fessiers", "Fessiers");
    await addZone("z-mollet", "Mollet");
    await seedMovement(database, { movementId: "m1", name: "Pont", bodyZoneIds: ["z-aducteurs", "cuisses"] });
    await seedMovement(database, { movementId: "m2", name: "Fente", bodyZoneIds: ["z-quadri", "z-mollet"] });

    expect(await mergeAliasBodyZones(database)).toBe(5);

    expect(await zonesOf("m1")).toEqual(["cuisses"]);
    expect(await zonesOf("m2")).toEqual(["cuisses", "jambes"]);
    const active = await database.getAllAsync<{ id: string }>(
      "SELECT id FROM body_zones WHERE is_active = 1 AND id IN ('z-aducteurs','z-quadri','z-mains','z-fessiers','z-mollet')",
    );
    expect(active).toEqual([]);
    expect(await mergeAliasBodyZones(database)).toBe(0);
  });

  it("laisse les zones créées sous un autre nom", async () => {
    await addZone("z-perso", "Avant-bras gauche");
    expect(await mergeAliasBodyZones(database)).toBe(0);
    expect((await database.getFirstAsync<{ is_active: number }>("SELECT is_active FROM body_zones WHERE id = 'z-perso'"))!.is_active).toBe(1);
  });
});
