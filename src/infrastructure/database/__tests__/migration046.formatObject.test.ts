import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { normalizeEffective, type ExecutionParameters } from "@/domain/activities/ExecutionParameters";
import type { Activity } from "@/domain/sessions/Session";
import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { compileExecutablePlan } from "@/domain/execution/plan";
import { buildModelElements, initialAnswers, initialMovementValues, type FormatModelKey, type ModelAnswers, type ModelMovement } from "@/domain/sessions/formatModels";
import { formatToLegacy, legacyToFormatStructure } from "@/domain/sessions/formatObjectConversion";
import type { SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { createSessionSnapshot, readSessionSnapshot } from "@/domain/sessions/sessionSnapshot";
import { mapStructure, structureExercises, type SessionStructure, type StructureElement } from "@/domain/sessions/structure";
import type { StructureInput } from "@/domain/sessions/structuredInput";
import { backupPathOf } from "@/infrastructure/database/backupDatabase";
import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import type { Database } from "@/infrastructure/database/Database";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { applyMigration046 } from "@/infrastructure/database/migrations/migration046";
import { applyMigration075 } from "@/infrastructure/database/migrations/migration075";
import { applyMigration080 } from "@/infrastructure/database/migrations/migration080";
import { applyMigration084 } from "@/infrastructure/database/migrations/migration084";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { insertLegacySession } from "@/infrastructure/database/testing/legacySession";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Lot « Format objet », étape 2 (02/12/2026) — migration 046 sur SQLite réelle (`node:sqlite`, base fichier) : séances construites
 * par les constructeurs de modèles actuels et écrites dans l'ancienne forme par le code du dépôt (`insertLegacySession`), base v45,
 * migration par le chemin du démarrage (`migrateDatabase`, sauvegarde comprise). Vérifie : transformation (D-618 à D-626, Q1 à
 * Q8), séances non migrables intactes et listées, identifiants stables des Formats, idempotence, relecture du dépôt identique à
 * l'ancienne lecture (hors pertes assumées par D-626), instantanés d'exécution intacts et même plan, sauvegarde et restauration.
 * Formes relevées dans la base réelle de Hermann (simulation du 02/12/2026) et absentes des constructeurs : Point d'arrêt dans un
 * circuit porteur AMRAP ; For time porteur dans un cycle. Une suite verte ne vaut pas recette.
 */

const T = "2026-12-02T09:00:00.000Z";
const WORK_DIRECTORY = join(process.cwd(), "node_modules", ".cache", "kodjo-format-objet-046");
let path: string;
const opened: NodeSqliteDatabase[] = [];
const open = (file = path) => {
  const database = NodeSqliteDatabase.openFile(file);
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

// ---------------------------------------------------------------------------
// Séances construites par les constructeurs de modèles actuels
// ---------------------------------------------------------------------------

const base = (id: string, parameters = repetitionParameters(10, 3, 45)): SessionDraftExercise => ({
  id,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  name: `Mouvement ${id}`,
  executionParameters: parameters,
  postActivityRecoverySeconds: 90,
  instruction: null,
  bodyZoneIds: [],
  sideMode: "UNILATERAL",
  sourceMovementId: `mv-${id}`,
});

function filledValues(key: FormatModelKey, answers: ModelAnswers, exercise: SessionDraftExercise): ModelMovement["values"] {
  const values = initialMovementValues(key, answers, exercise);
  switch (key) {
    case "EMOM":
      return { ...values, cells: Array.from({ length: answers.seriesCount ?? 6 }, () => ({ repetitions: 8, loadKg: null })) };
    case "DEATH_BY":
      return { ...values, start: 3, startIncrement: 1 };
    case "AMRAP":
      return { ...values, increment: 0 };
    default:
      return values;
  }
}

let sequence = 0;
const newId = () => `c${++sequence}`;

function built(prefix: string, key: FormatModelKey, count: number, extra: ModelAnswers = {}, buyIn = false): StructureElement<SessionDraftExercise>[] {
  const answers = { ...initialAnswers(key), ...(key === "AMRAP" ? { increasingVolume: true } : {}), ...extra };
  const movements = Array.from({ length: count }, (_, index) => {
    const exercise = base(`${prefix}-${index}`);
    return { exercise, values: filledValues(key, answers, exercise), ...(buyIn && index === 0 ? { buyIn: true as const } : {}) };
  });
  return [...buildModelElements(key, answers, movements, newId)];
}

type Fixture = { readonly id: string; readonly name: string; readonly structure: SessionStructure<SessionDraftExercise> };

const session = (id: string, elements: readonly StructureElement<SessionDraftExercise>[], stopPoints: SessionStructure<SessionDraftExercise>["stopPoints"] = []): Fixture => ({
  id,
  name: id,
  structure: { elements, stopPoints },
});

/** For time « à la suite » écrit à la main : séries 21-15-9 (charges `loads`). */
function forTimeSequence(id: string, loads: readonly number[]): StructureElement<SessionDraftExercise> {
  const member = (memberId: string) => ({
    ...base(memberId),
    postActivityRecoverySeconds: 0,
    executionParameters: {
      ...(repetitionParameters(10, 1, 0) as ExecutionParameters),
      series: { kind: "VARIABLE" as const, rows: [21, 15, 9].map((value, at) => ({ target: { kind: "NUMBER" as const, value }, pauseSeconds: 0, loadKg: loads[at] ?? 0 })), workPhases: [] },
    },
    format: { key: "FOR_TIME" as const, settings: {} },
  });
  return {
    kind: "CIRCUIT",
    circuit: { id, repeatCount: 3, nature: "TOURS", originModel: "FOR_TIME", format: { key: "FOR_TIME", settings: { restBetweenRoundsSeconds: 0, timeCapSeconds: 600 } }, exercises: [member(`${id}-a`), member(`${id}-b`)] },
  };
}

function fixtures(): readonly Fixture[] {
  sequence = 0;
  const amrapBlocks = built("amb", "AMRAP", 3, { blockCount: 3, restBetweenBlocksSeconds: 90, buyIn: true }, true);
  const forTimeInCycle = built("ftc", "FOR_TIME", 2, { execution: "ALTERNATED" });
  const amrapSingle = built("ams", "AMRAP", 1);
  const emomSequence = built("ems", "EMOM", 2, { execution: "SEQUENCE" });
  const stopCarrier = built("stp", "AMRAP", 2, { blockCount: 2, restBetweenBlocksSeconds: 120 });
  const stopCarrierId = stopCarrier[0]!.kind === "CIRCUIT" ? stopCarrier[0]!.circuit.id : "";
  // Forme de la base réelle de Hermann (« AMRAP Équilibre sur un pied ») : porteur AMRAP seul élément, Point d'arrêt intérieur.
  const stopAtEnd = built("stq", "AMRAP", 2, { blockCount: 2, restBetweenBlocksSeconds: 120 });
  const stopAtEndId = stopAtEnd[0]!.kind === "CIRCUIT" ? stopAtEnd[0]!.circuit.id : "";
  return [
    session("amrap-1", built("am1", "AMRAP", 1)),
    session("amrap-blocks-buy-in", amrapBlocks),
    session("amrap-blocks-no-buy-in", built("amn", "AMRAP", 2, { blockCount: 2, restBetweenBlocksSeconds: 60 })),
    session("amrap-1-block-rest-120", built("am2", "AMRAP", 2)),
    session("for-time-sequence", built("fts", "FOR_TIME", 3, { execution: "SEQUENCE", timeCapSeconds: 900, buyIn: true }, true)),
    session("for-time-sequence-loads", [forTimeSequence("ftl", [20, 30, 40])]),
    session("for-time-alternated", built("fta", "FOR_TIME", 2, { execution: "ALTERNATED", restBetweenRoundsSeconds: 30 })),
    session("emom-each-interval", built("emi", "EMOM", 2, { execution: "EACH_INTERVAL" })),
    session("emom-sequence", emomSequence),
    session("emom-alternated", built("ema", "EMOM", 2, { execution: "ALTERNATED" })),
    session("death-by-each-interval", built("dbi", "DEATH_BY", 2, { execution: "EACH_INTERVAL" })),
    session("death-by-alternated", built("dba", "DEATH_BY", 2, { execution: "ALTERNATED" })),
    session("tabata", built("tab", "TABATA", 2)),
    session("standalone-in-cycle-and-circuit", [
      { kind: "EXERCISE", exercise: base("free-1") },
      {
        kind: "CYCLE",
        cycle: {
          id: "cycle-1",
          repeatCount: 2,
          members: [
            ...(amrapSingle as never[]),
            ...(forTimeInCycle as never[]),
            { kind: "CIRCUIT", circuit: { id: "grouped-1", repeatCount: 2, nature: "TOURS", exercises: [{ ...base("dbx"), format: { key: "DEATH_BY", settings: { intervalSeconds: 60, incrementPerRound: 1 } } }, base("free-2")] } },
          ],
        },
      },
    ]),
    session("stop-point-in-carrier", [...stopCarrier, { kind: "EXERCISE", exercise: base("after-1") }], [{ id: "p-1", circuitId: stopCarrierId, position: 1 }]),
    session("stop-point-at-end", stopAtEnd, [{ id: "p-2", circuitId: stopAtEndId, position: 1 }]),
  ];
}

/** Séances transformées avec perte assumée (D-626 (4), (5)). */
// Précision de D-626 (Hermann, 02/12/2026, « Réponse B ») : le Point d'arrêt d'un porteur est déplacé après le Format.
const LOSSY = new Set(["amrap-1-block-rest-120", "for-time-sequence", "stop-point-in-carrier", "stop-point-at-end"]);
const BLOCKED = new Map([["for-time-sequence-loads", "FOR_TIME_SEQUENCE_LOADS_DIFFER"]]);

async function seedMovements(database: Database, all: readonly Fixture[]): Promise<void> {
  const ids = new Set(all.flatMap((fixture) => structureExercises(fixture.structure).map((exercise) => exercise.sourceMovementId!)));
  for (const id of ids) {
    await database.runAsync(
      `INSERT INTO movements (id, name, normalized_name, description, category_id, next_phase_id, created_at, updated_at) VALUES (?, ?, ?, NULL, 'cardio', 1, ?, ?)`,
      [id, id, id, T, T],
    );
    await database.runAsync("INSERT INTO movement_body_zones (movement_id, body_zone_id) VALUES (?, 'dos')", [id]);
  }
}

async function populate(database: Database, all: readonly Fixture[]): Promise<void> {
  await seedMovements(database, all);
  let stop = 0;
  for (const fixture of all) {
    await insertLegacySession(database, { id: fixture.id, name: fixture.name, structure: fixture.structure as StructureInput }, T, () => `stop-${fixture.id}-${++stop}`);
  }
}

const TREE = ["sessions", "cycles", "tours", "activities", "session_stop_points"] as const;
async function dump(database: Database, tables: readonly string[] = TREE, sessionId?: string): Promise<Record<string, unknown>> {
  const result: Record<string, unknown> = {};
  for (const table of tables) {
    const column = table === "sessions" ? "id" : "session_id";
    result[table] = await database.getAllAsync(`SELECT * FROM ${table}${sessionId === undefined ? "" : ` WHERE ${column} = ?`} ORDER BY rowid`, sessionId === undefined ? [] : [sessionId]);
  }
  return result;
}

/**
 * Version 49, avec les tables du matériel (075), des spécialités (080, 27/12/2026) et des familles gestuelles (084, 31/12/2026) : le dépôt
 * courant des mouvements les lit toujours.
 */
async function migrateTo49(database: NodeSqliteDatabase) {
  await migrateDatabase(database, () => T, 49);
  await applyMigration075(database, T);
  await applyMigration080(database);
  await applyMigration084(database);
}

/** Lecture de référence (« avant ») : mêmes séances écrites dans l'ancienne forme, relues par le dépôt (chemin de lecture inchangé). */
async function referenceReads(all: readonly Fixture[]) {
  const reference = NodeSqliteDatabase.openInMemory();
  opened.push(reference);
  await migrateTo49(reference);
  await populate(reference, all);
  const repository = new SqliteSessionRepository(reference);
  return new Map(await Promise.all(all.map(async (fixture) => [fixture.id, (await repository.findStructuredById(fixture.id))!] as const)));
}

// Les Points d'arrêt reçoivent un nouvel identifiant à chaque enregistrement (comportement du dépôt antérieur au lot) : comparés sans lui.
const normalized = (structure: SessionStructure<Activity>) => {
  const mapped = mapStructure(structure, (exercise) => ({ ...exercise, executionParameters: normalizeEffective(exercise.executionParameters) }));
  return { ...mapped, stopPoints: mapped.stopPoints.map(({ id: _id, ...point }) => point) };
};

/** Utilisateur local propre à chaque base : comparé hors identifiant. */
/**
 * Recette du 04/12/2026 (Hermann, point 3 : « aucune valeur héritée ») : le repos entre les tours écrit par la migration (Q8) est désormais
 * relu tel quel par le Circuit au lieu d être laissé implicite quand il égale la Récupération du dernier exercice ; la comparaison avec
 * l ancienne lecture l ignore. [Comparaison stricte, valeur implicite — remplacé le 04/12/2026.]
 */
const withoutOwner = <T extends { readonly ownerId: string }>(value: T | null | undefined): T | null =>
  value ? (JSON.parse(JSON.stringify({ ...value, ownerId: "" }, (key, item) => (key === "recoverySeconds" ? undefined : item))) as T) : null;

/** Base fichier v45 peuplée, puis migrée par le démarrage. */
async function migrated(all: readonly Fixture[]) {
  let database = open();
  await migrateDatabase(database, () => T, 45);
  await populate(database, all);
  const before = await dump(database);
  await migrateTo49(database);
  return { database, before };
}

describe("migration 046 — Format objet (D-618 à D-626) sur SQLite réelle", () => {
  it("version 46 ; sauvegarde contrôlée ; transformation de chaque forme ; séances non migrables intactes et listées", async () => {
    const all = fixtures();
    const { database, before } = await migrated(all);
    // Branche de recette du lot 1 des programmes (M-1) : la chaîne continue en 050 ; ce test reste borné à 49.
    expect(DATABASE_VERSION).toBe(85);
    expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 49 });
    expect(await database.getAllAsync("PRAGMA foreign_key_check")).toEqual([]);
    expect((await database.getFirstAsync<{ n: number }>("SELECT COUNT(*) AS n FROM activities"))?.n).toBe((before.activities as unknown[]).length);

    const formats = await database.getAllAsync<{ id: string; session_id: string; tour_id: string | null; cycle_id: string | null; format_key: string; format_option: string | null; format_settings: string }>(
      "SELECT id, session_id, tour_id, cycle_id, format_key, format_option, format_settings FROM formats ORDER BY session_id, rowid",
    );
    const of = (sessionId: string) => formats.filter((row) => row.session_id === sessionId).map((row) => ({ key: row.format_key, option: row.format_option, settings: JSON.parse(row.format_settings).values, inCircuit: row.tour_id !== null, inCycle: row.cycle_id !== null }));
    expect(of("amrap-1")).toEqual([{ key: "AMRAP", option: null, settings: { durationSeconds: 720 }, inCircuit: false, inCycle: false }]);
    // D-626 (2) : circuit groupé de N tours contenant un AMRAP, buy-in en rôle, récupération = repos entre blocs.
    expect(of("amrap-blocks-buy-in")).toEqual([{ key: "AMRAP", option: null, settings: { durationSeconds: 720 }, inCircuit: true, inCycle: false }]);
    expect(await database.getAllAsync("SELECT repeat_count, nature, format_key, recovery_seconds FROM tours WHERE session_id = 'amrap-blocks-buy-in'")).toEqual([
      { repeat_count: 3, nature: "TOURS", format_key: null, recovery_seconds: 90 },
    ]);
    expect(await database.getAllAsync("SELECT format_settings FROM activities WHERE session_id = 'amrap-blocks-buy-in' ORDER BY position")).toContainEqual({
      format_settings: JSON.stringify({ version: 1, values: { circuitRole: 1 } }),
    });
    // D-626 (5) : AMRAP d'un bloc, repos de 120 s → Format seul, repos supprimé.
    expect(of("amrap-1-block-rest-120")).toEqual([{ key: "AMRAP", option: null, settings: { durationSeconds: 720 }, inCircuit: false, inCycle: false }]);
    expect(await database.getAllAsync("SELECT id FROM tours WHERE session_id = 'amrap-1-block-rest-120'")).toEqual([]);
    // D-626 (4) : For time à la suite → un Format à un tour, séries totalisées (21-15-9 → 45), plafond porté par le Format.
    expect(of("for-time-sequence")).toEqual([{ key: "FOR_TIME", option: null, settings: { restBetweenRoundsSeconds: 0, rounds: 1, timeCapSeconds: 900 }, inCircuit: false, inCycle: false }]);
    const ftRows = await database.getAllAsync<{ series_count: number; repetition_count: number | null; execution_parameters: string; format_settings: string }>(
      "SELECT series_count, repetition_count, execution_parameters, format_settings FROM activities WHERE session_id = 'for-time-sequence' ORDER BY position",
    );
    expect(ftRows.map((row) => row.series_count)).toEqual([1, 1, 1]);
    expect(ftRows.filter((row) => !row.format_settings.includes("circuitRole")).map((row) => row.repetition_count)).toEqual([45, 45]);
    expect(of("for-time-alternated")).toEqual([{ key: "FOR_TIME", option: null, settings: { restBetweenRoundsSeconds: 30, rounds: 3 }, inCircuit: false, inCycle: false }]);
    expect(of("emom-each-interval")).toEqual([{ key: "EMOM", option: "SHARED_INTERVAL", settings: { intervalSeconds: 60, rounds: 6 }, inCircuit: false, inCycle: false }]);
    // D-625 (1) : ancien EMOM « à la suite » → circuit groupé de Formats EMOM à un mouvement.
    expect(of("emom-sequence").map((row) => [row.key, row.option, row.inCircuit])).toEqual([
      ["EMOM", "IN_SEQUENCE", true],
      ["EMOM", "IN_SEQUENCE", true],
    ]);
    // Q2, Q4 : circuit alterné d'exercices EMOM → Format EMOM « À la suite » (A, B, A, B…).
    expect(of("emom-alternated")).toEqual([{ key: "EMOM", option: "IN_SEQUENCE", settings: { intervalSeconds: 60, rounds: 6 }, inCircuit: false, inCycle: false }]);
    expect(of("death-by-each-interval")).toEqual([{ key: "DEATH_BY", option: "SHARED_INTERVAL", settings: { intervalSeconds: 60 }, inCircuit: false, inCycle: false }]);
    expect(of("death-by-alternated")).toEqual([{ key: "DEATH_BY", option: "IN_SEQUENCE", settings: { intervalSeconds: 60 }, inCircuit: false, inCycle: false }]);
    expect(of("tabata")).toEqual([]);
    expect(of("standalone-in-cycle-and-circuit").map((row) => [row.key, row.inCircuit, row.inCycle]).sort()).toEqual([
      ["AMRAP", false, true],
      ["DEATH_BY", true, false],
      ["FOR_TIME", false, true],
    ]);
    // « Réponse B » : Point d'arrêt du porteur AMRAP à blocs déplacé après le circuit qui contient le Format (niveau principal, rang 1),
    // suivi d'un exercice ; un Point qui se retrouverait en fin de séance est retiré (RM-219, jamais joué).
    expect(await database.getAllAsync("SELECT tour_id, cycle_id, position FROM session_stop_points WHERE session_id = 'stop-point-in-carrier'")).toEqual([
      { tour_id: null, cycle_id: null, position: 1 },
    ]);
    expect(await database.getAllAsync("SELECT id FROM session_stop_points WHERE session_id = 'stop-point-at-end'")).toEqual([]);
    expect(of("stop-point-at-end").map((row) => [row.key, row.inCircuit])).toEqual([["AMRAP", true]]);
    expect(of("stop-point-in-carrier").map((row) => [row.key, row.inCircuit])).toEqual([["AMRAP", true]]);
    // Q8 : récupération du circuit = celle de son dernier exercice (gardée sur l'exercice).
    expect(await database.getAllAsync("SELECT recovery_seconds FROM tours WHERE id = 'grouped-1'")).toEqual([{ recovery_seconds: 90 }]);

    // D-626 (6) : identifiants propres, jamais dérivés d'un exercice ; un Format issu d'un circuit garde l'identité du circuit.
    const activityIds = new Set((before.activities as { id: string }[]).map((row) => row.id));
    const tourIds = new Set((before.tours as { id: string }[]).map((row) => row.id));
    for (const row of formats) {
      expect(row.id).not.toContain("#");
      expect(activityIds.has(row.id)).toBe(false);
    }
    expect(formats.filter((row) => tourIds.has(row.id)).length).toBeGreaterThan(0);

    // Séances non migrables : lignes identiques, listées avec leur cause.
    for (const [sessionId, reason] of BLOCKED) {
      const beforeRows = Object.fromEntries(Object.entries(before).map(([table, rows]) => [table, (rows as { id?: string; session_id?: string }[]).filter((row) => (table === "sessions" ? row.id : row.session_id) === sessionId)]));
      expect(await dump(database, TREE, sessionId)).toEqual(Object.fromEntries(Object.entries(beforeRows).map(([table, rows]) => [table, (rows as Record<string, unknown>[]).map((row) => ({ ...row, ...(table === "tours" ? { recovery_seconds: null, parent_tour_id: null, block_recovery_seconds: null } : {}), ...(table === "activities" ? { format_id: null } : {}) }))])));
      expect(await database.getAllAsync("SELECT reason FROM format_migration_issues WHERE session_id = ?", [sessionId])).toEqual([{ reason }]);
    }
    expect((await database.getAllAsync("SELECT DISTINCT session_id FROM format_migration_issues ORDER BY session_id")).length).toBe(BLOCKED.size);
  });

  it("relecture du dépôt : même séance que l'ancienne lecture (hors pertes assumées D-626) ; pertes assumées décrites", async () => {
    const all = fixtures();
    const reference = await referenceReads(all);
    const { database } = await migrated(all);
    const repository = new SqliteSessionRepository(database);
    for (const fixture of all) {
      const read = withoutOwner(await repository.findStructuredById(fixture.id));
      const expected = withoutOwner(reference.get(fixture.id))!;
      if (!LOSSY.has(fixture.id)) {
        expect([fixture.id, read]).toEqual([fixture.id, expected]);
        continue;
      }
      // Perte assumée : la lecture est celle de la conversion du domaine (D-626), abaissée.
      const lowered = formatToLegacy(legacyToFormatStructure(expected.structure));
      if (lowered.status !== "LOWERED") throw new Error("abaissement attendu");
      expect(read!.structure.stopPoints).toEqual(lowered.structure.stopPoints);
      expect(read!.structure.elements).toEqual(
        lowered.structure.elements.map((element) =>
          element.kind === "CIRCUIT" ? { ...element, circuit: { ...element.circuit, exercises: element.circuit.exercises.map((exercise, rank) => ({ ...exercise, structuralPosition: "IN_TOUR", position: rank })) } } : element,
        ),
      );
    }
    // Liste du Catalogue (toutes les séances relues sans erreur de contrat).
    expect((await repository.listCatalogue()).length).toBe(all.length);
  });

  it("idempotente : une seconde application ne change rien ; un nouvel enregistrement garde les identifiants des Formats", async () => {
    const all = fixtures();
    const { database } = await migrated(all);
    const tables = [...TREE, "formats", "format_migration_issues"];
    const first = await dump(database, tables);
    await database.withExclusiveTransactionAsync(async (transaction) => {
      await applyMigration046(transaction, { now: () => "2030-01-01T00:00:00.000Z" });
    });
    expect(await dump(database, tables)).toEqual(first);
    await migrateTo49(database);
    expect(await dump(database, tables)).toEqual(first);

    let counter = 0;
    const repository = new SqliteSessionRepository(database, () => `re-${++counter}`, () => T);
    const ids = async (sessionId: string) => (await database.getAllAsync<{ id: string }>("SELECT id FROM formats WHERE session_id = ? ORDER BY id", [sessionId])).map((row) => row.id);
    for (const fixture of all.filter((item) => !BLOCKED.has(item.id))) {
      const read = (await repository.findStructuredById(fixture.id))!;
      const formatIds = await ids(fixture.id);
      const outcome = await repository.updateStructured(fixture.id, {
        name: read.name,
        labelId: null,
        initialCountdownSeconds: read.initialCountdownSeconds,
        finalPhaseSeconds: read.finalPhaseSeconds,
        structure: read.structure as StructureInput,
        persistedActivityIds: structureExercises(read.structure).map((exercise) => exercise.id),
      });
      expect(outcome.status).toBe("UPDATED");
      expect([fixture.id, await ids(fixture.id)]).toEqual([fixture.id, formatIds]);
      // Même séance ; une série unique écrite « Variables » se relit « Identiques » (normalisation de l'écriture du dépôt, antérieure au lot).
      expect([fixture.id, normalized((await repository.findStructuredById(fixture.id))!.structure)]).toEqual([fixture.id, normalized(read.structure)]);
    }
  });

  it("écriture du dépôt : une séance For time à la suite à charges différentes reste dans l'ancienne forme ; une séance neuve est écrite en Formats", async () => {
    const database = open();
    await migrateTo49(database);
    const all = fixtures();
    await seedMovements(database, all);
    let counter = 0;
    const repository = new SqliteSessionRepository(database, () => `id-${++counter}`, () => T);
    const write = (fixture: Fixture) =>
      repository.createStructured({ name: fixture.name, labelId: null, initialCountdownSeconds: 10, finalPhaseSeconds: 5, structure: fixture.structure as StructureInput });
    const blocked = await write(all.find((item) => item.id === "for-time-sequence-loads")!);
    expect(await database.getAllAsync("SELECT format_key FROM tours WHERE session_id = ?", [blocked.id])).toEqual([{ format_key: "FOR_TIME" }]);
    expect(await database.getAllAsync("SELECT id FROM formats WHERE session_id = ?", [blocked.id])).toEqual([]);
    const emom = await write(all.find((item) => item.id === "emom-alternated")!);
    expect(await database.getAllAsync("SELECT format_key, format_option FROM formats WHERE session_id = ?", [emom.id])).toEqual([{ format_key: "EMOM", format_option: "IN_SEQUENCE" }]);
    expect(await database.getAllAsync("SELECT id FROM tours WHERE session_id = ?", [emom.id])).toEqual([]);
  });

  it("Q6 : les instantanés d'exécution ne sont pas touchés ; le plan compilé depuis un instantané v1 reste identique", async () => {
    const all = fixtures();
    const reference = await referenceReads(all);
    let database = open();
    await migrateDatabase(database, () => T, 45);
    await populate(database, all);
    const snapshots = new Map(all.map((fixture) => [fixture.id, JSON.stringify(createSessionSnapshot(reference.get(fixture.id)!))]));
    for (const [sessionId, json] of snapshots) {
      await database.runAsync(
        `INSERT INTO executions (id, origin, session_id, snapshot_json, snapshot_version, plan_version, engine_version, status, business_status, checkpoint_json, checkpoint_revision, started_at, last_saved_at, clock_wall_ms)
         VALUES (?, 'SESSION', ?, ?, 1, 1, 1, 'RUNNING', NULL, '{"step":3}', 1, ?, ?, 0)`,
        [`exec-${sessionId}`, sessionId, json, T, T],
      );
    }
    const beforeExecutions = await database.getAllAsync("SELECT * FROM executions ORDER BY rowid");
    await migrateTo49(database);
    expect(await database.getAllAsync("SELECT * FROM executions ORDER BY rowid")).toEqual(beforeExecutions);
    for (const [sessionId, json] of snapshots) {
      const row = await database.getFirstAsync<{ snapshot_json: string }>("SELECT snapshot_json FROM executions WHERE id = ?", [`exec-${sessionId}`]);
      const read = readSessionSnapshot(JSON.parse(row!.snapshot_json));
      expect([sessionId, compileExecutablePlan(read)]).toEqual([sessionId, compileExecutablePlan(JSON.parse(json))]);
    }
  });

  it("sauvegarde avant la migration : copie v45 contrôlée ; restauration = retour à la v45 avec les données d'origine", async () => {
    const all = fixtures();
    const { database, before } = await migrated(all);
    const backups = readdirSync(WORK_DIRECTORY).filter((name) => name.startsWith("kodjo.db.bak-v45-"));
    expect(backups).toEqual([backupPathOf("kodjo.db", 45, T)]);
    database.close();
    opened.splice(opened.indexOf(database), 1);
    // Procédure de restauration : application fermée, la copie remplace le fichier de base (journaux supprimés).
    for (const suffix of ["-wal", "-shm"]) rmSync(`${path}${suffix}`, { force: true });
    copyFileSync(join(WORK_DIRECTORY, backups[0]!), path);
    const restored = open();
    expect(await restored.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 45 });
    expect(await dump(restored)).toEqual(before);
    expect(await restored.getFirstAsync("SELECT COUNT(*) AS n FROM sqlite_master WHERE name = 'formats'")).toEqual({ n: 0 });
  });

  it("si la copie échoue, aucune migration : la base reste en version 45, intacte", async () => {
    const all = fixtures();
    const database = open();
    await migrateDatabase(database, () => T, 45);
    await populate(database, all);
    const before = await dump(database);
    // Copie impossible : un dossier occupe le chemin de la sauvegarde.
    mkdirSync(backupPathOf(path, 45, T));
    await expect(migrateDatabase(database, () => T, 49)).rejects.toThrow(/Sauvegarde avant migration impossible/);
    expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 45 });
    expect(await dump(database)).toEqual(before);
    expect(existsSync(path)).toBe(true);
  });

  it("base en mémoire (sans fichier) : pas de sauvegarde, migration directe", async () => {
    const database = NodeSqliteDatabase.openInMemory();
    opened.push(database);
    await migrateDatabase(database, () => T, 45);
    await populate(database, fixtures());
    await migrateTo49(database);
    expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 49 });
  });
});

describe("Données mappées : contrôle de la forme d'un Format membre d'un circuit groupé", () => {
  it("un exercice de circuit groupé devenu Format garde sa place et son rang ; relecture abaissée identique", async () => {
    const structure: SessionStructure<SessionDraftExercise> = {
      elements: [{ kind: "CIRCUIT", circuit: { id: "g", repeatCount: 2, nature: "TOURS", exercises: [base("x"), { ...base("y"), format: { key: "AMRAP", settings: { durationSeconds: 300, incrementPerRound: 1 } } }, base("z")] } }],
      stopPoints: [{ id: "p", circuitId: "g", position: 2 }],
    };
    const all = [{ id: "g-session", name: "g", structure }];
    const reference = await referenceReads(all);
    const { database } = await migrated(all);
    expect(await database.getAllAsync("SELECT tour_id, position FROM formats")).toEqual([{ tour_id: "g", position: 1 }]);
    const read = withoutOwner(await new SqliteSessionRepository(database).findStructuredById("g-session"));
    expect(read).toEqual(withoutOwner(reference.get("g-session")));
    expect(mapStructure(read!.structure, (exercise) => exercise.id).elements).toEqual(mapStructure(structure, (exercise) => exercise.id).elements);
  });
});
