import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { durationParameters, repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { buildModelElements, initialAnswers, initialMovementValues, type FormatModelKey, type ModelAnswers } from "@/domain/sessions/formatModels";
import type { SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { structureExercises, type SessionStructure, type StructureElement } from "@/domain/sessions/structure";
import type { StructureInput } from "@/domain/sessions/structuredInput";
import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import type { Database } from "@/infrastructure/database/Database";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import {
  activitiesDefinitionWithDistance,
  applyMigration049,
  Migration049StructuralError,
} from "@/infrastructure/database/migrations/migration049";
import { insertLegacySession } from "@/infrastructure/database/testing/legacySession";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Lot 1 Distance / GPS (plan validé par Hermann le 07/12/2026) — migration 049 sur SQLite réelle, base fichier peuplée en version 48 :
 * `activities` reconstruite pour admettre le mode `DISTANCE` (D-656), lignes recopiées à l'identique, index recréés, sauvegarde
 * contrôlée avant migration, colonnes du Profil et du guidage ; échec injecté → base intacte en version 48 ; idempotente.
 */

const T = "2026-12-07T09:00:00.000Z";
const WORK_DIRECTORY = join(process.cwd(), "node_modules", ".cache", "kodjo-distance-049");
let path: string;
const opened: NodeSqliteDatabase[] = [];
const open = () => {
  const database = NodeSqliteDatabase.openFile(path);
  opened.push(database);
  return database;
};

beforeEach(() => {
  rmSync(WORK_DIRECTORY, { recursive: true, force: true });
  mkdirSync(WORK_DIRECTORY, { recursive: true });
  path = join(WORK_DIRECTORY, "kodjo.db");
});

afterEach(() => {
  for (const database of opened.splice(0)) {
    try {
      database.close();
    } catch {
      // déjà fermée
    }
  }
  rmSync(WORK_DIRECTORY, { recursive: true, force: true });
});

const exercise = (id: string, parameters = repetitionParameters(10, 3, 45)): SessionDraftExercise => ({
  id,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  name: `Mouvement ${id}`,
  executionParameters: parameters,
  postActivityRecoverySeconds: 60,
  instruction: null,
  bodyZoneIds: [],
  sideMode: "UNILATERAL",
  sourceMovementId: `mv-${id}`,
});

let sequence = 0;
const newId = () => `c${++sequence}`;

function built(prefix: string, key: FormatModelKey, count: number, extra: ModelAnswers = {}): StructureElement<SessionDraftExercise>[] {
  const answers = { ...initialAnswers(key), ...extra };
  const movements = Array.from({ length: count }, (_, index) => {
    const member = exercise(`${prefix}-${index}`);
    const values = initialMovementValues(key, answers, member);
    return { exercise: member, values: key === "AMRAP" ? { ...values, increment: 0 } : values };
  });
  return [...buildModelElements(key, answers, movements, newId)];
}

type Fixture = { readonly id: string; readonly structure: SessionStructure<SessionDraftExercise> };

function fixtures(): readonly Fixture[] {
  sequence = 0;
  return [
    { id: "free", structure: { elements: [{ kind: "EXERCISE", exercise: exercise("rep") }, { kind: "EXERCISE", exercise: exercise("dur", durationParameters(40, 2, 20)) }], stopPoints: [] } },
    { id: "tabata", structure: { elements: built("tab", "TABATA", 2), stopPoints: [] } },
    { id: "amrap", structure: { elements: built("amr", "AMRAP", 2), stopPoints: [] } },
    { id: "emom", structure: { elements: built("emo", "EMOM", 2, { execution: "SEQUENCE" }), stopPoints: [] } },
  ];
}

async function populate(database: Database, all: readonly Fixture[]): Promise<void> {
  const movementIds = new Set(all.flatMap((fixture) => structureExercises(fixture.structure).map((item) => item.sourceMovementId!)));
  for (const id of movementIds) {
    await database.runAsync(
      `INSERT INTO movements (id, name, normalized_name, description, category_id, next_phase_id, created_at, updated_at) VALUES (?, ?, ?, NULL, 'cardio', 1, ?, ?)`,
      [id, id, id, T, T],
    );
    await database.runAsync("INSERT INTO movement_body_zones (movement_id, body_zone_id) VALUES (?, 'dos')", [id]);
  }
  let stop = 0;
  for (const fixture of all) {
    await insertLegacySession(database, { id: fixture.id, name: fixture.id, structure: fixture.structure as StructureInput }, T, () => `stop-${++stop}`);
  }
}

/** Base fichier en version 48, peuplée avant la 046 (formats créés par la migration), puis récupérations entre les blocs posées. */
async function populatedVersion48(): Promise<NodeSqliteDatabase> {
  const database = open();
  await migrateDatabase(database, () => T, 45);
  await populate(database, fixtures());
  await migrateDatabase(database, () => T, 48);
  await database.runAsync("UPDATE formats SET block_recovery_seconds = 75");
  await database.runAsync("UPDATE activities SET phases_to_verify = '[\"p1\"]' WHERE rowid = (SELECT MIN(rowid) FROM activities)");
  return database;
}

const dumpAll = async (database: Database) => {
  const tables = (await database.getAllAsync<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")).map((row) => row.name);
  const result: Record<string, unknown> = {};
  for (const table of tables) {
    if (table === "guidance_preferences" || table === "distance_preferences") continue; // ajoutées par la 049, contrôlées à part
    result[table] = await database.getAllAsync(`SELECT * FROM "${table}" ORDER BY 1`);
  }
  return result;
};

const indexesOf = async (database: Database) =>
  database.getAllAsync<{ name: string; sql: string }>("SELECT name, sql FROM sqlite_master WHERE type = 'index' AND tbl_name = 'activities' AND sql IS NOT NULL ORDER BY name");

const activitiesSql = async (database: Database) =>
  (await database.getFirstAsync<{ sql: string }>("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'activities'"))!.sql;

const insertExercise = (database: Database, id: string, mode: string, duration: number | null, repetitions: number | null) =>
  database.runAsync(
    `INSERT INTO activities (id, session_id, type, position, execution_mode, duration_seconds, repetition_count, series_count, pause_seconds,
       post_activity_recovery_seconds, created_at, updated_at, source_movement_id)
     VALUES (?, 'free', 'EXERCISE', 90, ?, ?, ?, 1, 0, 0, ?, ?, 'mv-rep')`,
    [id, mode, duration, repetitions, T, T],
  );

describe("migration 049 — Distance (D-656, RM-284, RM-285)", () => {
  it("base fichier v48 peuplée → 49 : lignes identiques, index recréés, sauvegarde contrôlée, DISTANCE admis", async () => {
    const database = await populatedVersion48();
    const before = await dumpAll(database);
    const indexesBefore = await indexesOf(database);
    expect((before.activities as unknown[]).length).toBeGreaterThanOrEqual(8);
    expect((before.formats as unknown[]).length).toBeGreaterThanOrEqual(3);

    await migrateDatabase(database, () => T, 49);

    // Branche de recette du lot 1 des programmes (M-1) : la chaîne continue en 050 ; ce test reste borné à 49.
    expect(DATABASE_VERSION).toBe(54);
    expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 49 });
    expect(await dumpAll(database)).toEqual(before);
    expect(await indexesOf(database)).toEqual(indexesBefore);
    expect(await database.getAllAsync("PRAGMA foreign_key_check")).toEqual([]);
    expect(await database.getFirstAsync("PRAGMA integrity_check")).toEqual({ integrity_check: "ok" });

    // Sauvegarde contrôlée avant la migration, en version 48.
    const backups = readdirSync(WORK_DIRECTORY).filter((name) => name.startsWith("kodjo.db.bak-v48-"));
    expect(backups).toHaveLength(1);
    const copy = NodeSqliteDatabase.openFile(join(WORK_DIRECTORY, backups[0]!));
    opened.push(copy);
    expect(await copy.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 48 });
    expect(await copy.getFirstAsync("SELECT COUNT(*) AS count FROM activities")).toEqual({ count: (before.activities as unknown[]).length });

    // Définition : seuls les deux remplacements diffèrent.
    const sql = await activitiesSql(database);
    expect(sql).toContain("CHECK (execution_mode IN ('DURATION', 'REPETITIONS', 'DISTANCE'))");
    expect(sql).toContain("(execution_mode = 'DISTANCE')");
    expect(sql).toContain("format_id TEXT REFERENCES formats(id)");
    expect(sql).toContain("phases_to_verify TEXT");

    // Exercice en Distance : ni durée ni répétitions scalaires (la prescription vit dans le JSON).
    await insertExercise(database, "dist-ok", "DISTANCE", null, null);
    await expect(insertExercise(database, "dist-duration", "DISTANCE", 30, null)).rejects.toThrow(/CHECK/);
    await expect(insertExercise(database, "dist-reps", "DISTANCE", null, 10)).rejects.toThrow(/CHECK/);
    await expect(insertExercise(database, "other-mode", "SPRINT", null, null)).rejects.toThrow(/CHECK/);
    // Les deux autres modes restent contraints comme avant.
    await expect(insertExercise(database, "dur-reps", "DURATION", null, 10)).rejects.toThrow(/CHECK/);
    await insertExercise(database, "rep-ok", "REPETITIONS", null, 10);
  });

  it("Profil et guidage : table des unités vide (à initialiser), METRIC / IMPERIAL seuls, profiles inchangée ; annonce d'approche activée par défaut", async () => {
    const database = await populatedVersion48();
    await database.runAsync(
      "INSERT OR IGNORE INTO guidance_preferences (singleton_key, announce_objective_enabled, updated_at) VALUES (1, 1, ?)",
      [T],
    );
    const profilesBefore = await database.getAllAsync("SELECT * FROM profiles");
    await migrateDatabase(database, () => T, 49);
    expect(await database.getAllAsync("SELECT * FROM profiles")).toEqual(profilesBefore);
    expect(await database.getAllAsync("SELECT * FROM distance_preferences")).toEqual([]);
    await database.runAsync("INSERT INTO distance_preferences (singleton_key, distance_unit_system, updated_at) VALUES (1, 'IMPERIAL', ?)", [T]);
    await expect(database.runAsync("UPDATE distance_preferences SET distance_unit_system = 'UK'")).rejects.toThrow(/CHECK/);
    await expect(database.runAsync("INSERT INTO distance_preferences (singleton_key, distance_unit_system, updated_at) VALUES (2, 'METRIC', ?)", [T])).rejects.toThrow(/CHECK/);
    const guidance = await database.getFirstAsync<{ announce_distance_approach_enabled: number }>("SELECT announce_distance_approach_enabled FROM guidance_preferences");
    expect(guidance).toEqual({ announce_distance_approach_enabled: 1 });
  });

  it("échec injecté pendant la reconstruction : transaction annulée, base intacte en version 48", async () => {
    const database = await populatedVersion48();
    const before = await dumpAll(database);
    const sqlBefore = await activitiesSql(database);
    // Table de transit déjà présente : la copie échoue au milieu de la migration.
    await database.runAsync("CREATE TABLE m049_activities (x INTEGER)");
    await expect(migrateDatabase(database, () => T, 49)).rejects.toThrow();
    expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 48 });
    await database.runAsync("DROP TABLE m049_activities");
    expect(await dumpAll(database)).toEqual(before);
    expect(await activitiesSql(database)).toBe(sqlBefore);
    expect(await database.getFirstAsync("SELECT COUNT(*) AS count FROM sqlite_master WHERE name = 'distance_preferences'")).toEqual({ count: 0 });
    // Relancée ensuite (nouveau lancement, nouvelle copie horodatée), elle aboutit.
    await migrateDatabase(database, () => "2026-12-07T09:05:00.000Z", 49);
    expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 49 });
    expect(await dumpAll(database)).toEqual(before);
  });

  it("idempotente : rejouée sur une base déjà en 49, rien ne change", async () => {
    const database = await populatedVersion48();
    await migrateDatabase(database, () => T, 49);
    const after = await dumpAll(database);
    const sql = await activitiesSql(database);
    await database.withExclusiveTransactionAsync((transaction) => applyMigration049(transaction));
    expect(await dumpAll(database)).toEqual(after);
    expect(await activitiesSql(database)).toBe(sql);
  });

  it("remplacements vérifiés : une définition inattendue lève une erreur structurelle (aucune réécriture approximative)", () => {
    expect(() => activitiesDefinitionWithDistance("CREATE TABLE activities (id TEXT)")).toThrow(Migration049StructuralError);
    const doubled = "CHECK (execution_mode IN ('DURATION', 'REPETITIONS')) CHECK (execution_mode IN ('DURATION','REPETITIONS'))";
    expect(() => activitiesDefinitionWithDistance(doubled)).toThrow(/mode list: 2/);
  });

  it("base neuve : la chaîne complète aboutit en 49 avec le mode DISTANCE", async () => {
    const database = NodeSqliteDatabase.openInMemory();
    opened.push(database);
    await migrateDatabase(database, () => T, 49);
    expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 49 });
    expect(await activitiesSql(database)).toContain("'DISTANCE'");
    expect(existsSync(path)).toBe(false);
  });
});
