import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { profileGuidance } from "@/domain/preferences/Profile";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteProfileRepository } from "@/infrastructure/database/repositories/SqliteProfileRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/** Lot 1 Distance / GPS — Profil : « Unités de distance » (D-657, RM-285) et annonce d'approche (D-663, RM-290), sur SQLite réelle. */

describe("SqliteProfileRepository — distance", () => {
  let database: NodeSqliteDatabase;
  beforeEach(async () => {
    database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database);
  });
  afterEach(() => database.close());

  it("unités non initialisées, puis enregistrées dans distance_preferences ; profiles inchangée", async () => {
    const repository = new SqliteProfileRepository(database, () => "2026-12-07T10:00:00.000Z");
    const profilesBefore = await database.getAllAsync("SELECT * FROM profiles");
    expect((await repository.get()).distanceUnitSystem).toBeNull();
    expect((await repository.updateDistanceUnitSystem("IMPERIAL")).distanceUnitSystem).toBe("IMPERIAL");
    expect((await repository.updateDistanceUnitSystem("METRIC")).distanceUnitSystem).toBe("METRIC");
    expect(await database.getAllAsync("SELECT singleton_key, distance_unit_system FROM distance_preferences")).toEqual([{ singleton_key: 1, distance_unit_system: "METRIC" }]);
    expect(await database.getAllAsync("SELECT * FROM profiles")).toEqual(profilesBefore);
  });

  it("annonce d'approche activée par défaut, désactivable ; reprise par le guidage du Profil", async () => {
    const repository = new SqliteProfileRepository(database);
    const profile = await repository.get();
    expect(profile.announceDistanceApproachEnabled).toBe(true);
    expect(profileGuidance(profile).announcements.distanceApproach).toBe(true);
    const off = await repository.updatePreference("announceDistanceApproachEnabled", false);
    expect(off.announceDistanceApproachEnabled).toBe(false);
    expect(off.announceRoundsEnabled).toBe(true);
    expect(profileGuidance(off).announcements.distanceApproach).toBe(false);
  });
});
