import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { EngineState } from "@/domain/execution/kernel";
import { OccurrenceUnavailableError } from "@/domain/planning/occurrenceExecutions";
import { routineOccurrences } from "@/domain/planning/occurrences";
import { EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import { withNewVersion } from "@/domain/programs/programCalendar";
import type { ProgramDraft } from "@/domain/programs/Program";
import { PlanningService } from "@/features/planning/PlanningService";
import { createRoutineBeforeStart } from "@/features/planning/testing/createRoutineBeforeStart";
import { ProgramService } from "@/features/programs/ProgramService";
import { backupPathOf } from "@/infrastructure/database/backupDatabase";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { applyMigration050 } from "@/infrastructure/database/migrations/migration050";
import { sqliteProgramTransaction, WRITE_LOCK_STATEMENT } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Lot 1 des programmes (11/12/2026) — persistance (migration 050), repos dans les routines chargées, édition transactionnelle et
 * revalidation du lancement (plan directeur, T1 à T4 ; préalables L1-P1, L1-P2, L1-P6 du rapport R4). Une suite verte ne remplace pas
 * la recette sur iPhone.
 */

const NOW = new Date(2030, 7, 10, 12, 0); // 10 août 2030, midi

let database: NodeSqliteDatabase;
let planning: PlanningService;
let programs: ProgramService;
let executions: SqliteExecutionRepository;
let ids = 0;
let refreshes = 0;

const routineDraft = (patch: Partial<RoutineDraft> = {}): RoutineDraft => ({
  name: "Genou",
  startDate: "2030-08-05",
  time: "08:00",
  repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: "2030-08-31" } },
  entries: [{ id: "e-a", sessionId: "s-a", frequency: EVERY_TIME }],
  reminderMinutes: null,
  ...patch,
});

const programDraft = (patch: Partial<ProgramDraft> = {}): ProgramDraft => ({
  name: "Rééducation",
  objective: "",
  startDate: "2030-08-01",
  endDate: "2030-08-31",
  painTracking: false,
  ...patch,
});

function services(db: NodeSqliteDatabase, withTransaction: boolean) {
  const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(db);
  const plan = new PlanningService({
    repository: new SqliteRoutineRepository(db),
    newId: () => `id-${++ids}`,
    now: () => NOW,
    occurrenceExecutions: () => occurrenceExecutions.list(),
    reminders: {
      refresh: async () => {
        refreshes += 1;
      },
      ensurePermission: async () => true,
      isPermitted: async () => true,
    },
  });
  const program = new ProgramService({
    repository: new SqliteProgramRepository(db),
    planning: plan,
    ...(withTransaction ? { transaction: sqliteProgramTransaction(db) } : {}),
    newId: () => `p-${++ids}`,
    now: () => NOW,
  });
  return { plan, program, executions: new SqliteExecutionRepository(db) };
}

async function launch(routineId: string, occurrenceKey: string, executionId: string, expectedDate?: string): Promise<void> {
  await executions.create(
    {
      id: executionId,
      origin: "SESSION",
      sessionId: null,
      snapshotJson: "{}",
      snapshotVersion: 1,
      planVersion: 1,
      engineVersion: 1,
      state: { status: "RUNNING" } as unknown as EngineState,
      startedAt: `${occurrenceKey}:00.000Z`,
      clockWallMs: 0,
      occurrence: { routineId, occurrenceKey, rank: 1, ...(expectedDate !== undefined ? { expectedDate } : {}) },
    },
    [],
  );
}

async function setRest(programId: string, durationDays: number, cadenceDays: number, mode: "INTEGRATED" | "INSERTED") {
  const repository = new SqliteProgramRepository(database);
  const program = (await repository.get(programId))!;
  const versions = await repository.calendarVersions(programId);
  const current = versions[versions.length - 1]!;
  // Avant le démarrage (début ≥ demain) : la version unique est remplacée.
  const next = withNewVersion(versions, { ...current.setting, rests: [{ id: "rest-1", mode, durationDays, cadenceDays }] }, current.anchorDate, "2030-08-10");
  await repository.saveWithCalendar(program, next);
}

beforeEach(async () => {
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  ids = 0;
  refreshes = 0;
  const built = services(database, true);
  planning = built.plan;
  programs = built.program;
  executions = built.executions;
});

afterEach(() => {
  database.close();
});

describe("migration 050", () => {
  it("depuis la version 49 avec données : version initiale par programme, marques des seules occurrences déplacées non commencées", async () => {
    const db = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(db, undefined, 49);
    const owner = (await db.getFirstAsync<{ id: string }>("SELECT id FROM users"))!.id;
    await db.runAsync(
      "INSERT INTO programs (id, owner_id, name, objective, start_date, end_date, pain_tracking, terminated_at, created_at, updated_at) VALUES ('p', ?, 'P', NULL, '2030-08-01', '2030-08-31', 0, NULL, 'c', 'u')",
      [owner],
    );
    await db.runAsync(
      "INSERT INTO routines (id, owner_id, name, start_date, start_time, reminder_minutes, program_id, created_at, updated_at) VALUES ('r', ?, 'R', '2030-08-05', '08:00', NULL, 'p', 'c', 'u')",
      [owner],
    );
    const insert = "INSERT INTO routine_occurrences (routine_id, occurrence_key, occurrence_index, occurrence_date, occurrence_time, started_at, added) VALUES ('r', ?, 1, ?, ?, ?, ?)";
    await db.runAsync(insert, ["2030-08-05T08:00", "2030-08-06", "08:00", null, 0]);
    await db.runAsync(insert, ["2030-08-06T08:00", "2030-08-06", "08:00", "2030-08-06T08:01:00.000Z", 0]);
    await db.runAsync(insert, ["2030-08-07T08:00+A1", "2030-08-07", "08:00", null, 1]);
    await db.runAsync(insert, ["2030-08-08T08:00", null, null, null, 0]);
    await migrateDatabase(db);
    expect(await db.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 86 });
    expect(await db.getAllAsync("SELECT program_id, effective_from, anchor_date, setting_json FROM program_calendar_versions")).toEqual([
      {
        program_id: "p",
        effective_from: "2030-08-01",
        anchor_date: "2030-08-01",
        // 050 crée la version sans phase ; 054 lui ajoute la phase sans nom (P-6, 12/12/2026).
        // Puis 063 (D-702) : `rest` et `restMode` deviennent la liste `rests`. Puis 064 (D-703) : la phase unique sans nom est masquée
        // (programme sans phases) et couvre les 31 jours.
        setting_json: '{"periodMode":"ROLLING","periodDays":7,"prescribedDays":31,"rests":[],"phases":[{"id":"phase-1","periods":5,"adjustDays":-4}],"phasesHidden":true}',
      },
    ]);
    expect(await db.getAllAsync("SELECT occurrence_key, manual_date_time FROM routine_occurrences ORDER BY occurrence_key")).toEqual([
      { occurrence_key: "2030-08-05T08:00", manual_date_time: 1 },
      { occurrence_key: "2030-08-06T08:00", manual_date_time: 0 },
      { occurrence_key: "2030-08-07T08:00+A1", manual_date_time: 0 },
      { occurrence_key: "2030-08-08T08:00", manual_date_time: 0 },
    ]);
    expect(await db.getFirstAsync("SELECT end_fixed FROM programs")).toEqual({ end_fixed: 0 });
    // Rejouable.
    await db.withExclusiveTransactionAsync(async (transaction) => applyMigration050(transaction));
    expect(await db.getFirstAsync<{ count: number }>("SELECT COUNT(*) AS count FROM program_calendar_versions")).toEqual({ count: 1 });
    db.close();
  });
});

describe("migration 050 sur une base fichier (branche de recette)", () => {
  it("copie contrôlée de la base en version 49 avant la migration, puis version 50", async () => {
    const directory = mkdtempSync(join(tmpdir(), "kodjo-lot1-bak-"));
    const path = join(directory, "kodjo.db");
    const db = NodeSqliteDatabase.openFile(path);
    try {
      await migrateDatabase(db, () => "2030-08-10T10:00:00.000Z", 49);
      await migrateDatabase(db, () => "2030-08-10T10:05:00.000Z");
      expect(await db.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 86 });
      const copy = NodeSqliteDatabase.openFile(backupPathOf(path, 49, "2030-08-10T10:05:00.000Z"));
      expect(await copy.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 49 });
      copy.close();
    } finally {
      db.close();
      rmSync(directory, { recursive: true, force: true });
    }
  });
});

describe("création et modification du programme : calendrier versionné (T1)", () => {
  it("création : une version initiale ; dates inchangées : aucune version ajoutée", async () => {
    const created = await programs.createProgram(programDraft({ startDate: "2030-09-01", endDate: "2030-09-30" }));
    if (created.status !== "SAVED") throw new Error(created.status);
    expect(created.program.endFixed).toBe(false);
    expect((await programs.calendarVersions(created.program.id)).map((version) => [version.effectiveFrom, version.setting.prescribedDays])).toEqual([["2030-09-01", 30]]);
    await programs.updateProgram(created.program.id, programDraft({ name: "Autre", startDate: "2030-09-01", endDate: "2030-09-30" }));
    expect(await programs.calendarVersions(created.program.id)).toHaveLength(1);
  });

  it("après le démarrage, une nouvelle fin prend effet demain ; le passé garde sa version", async () => {
    const created = await programs.createProgram(programDraft());
    if (created.status !== "SAVED") throw new Error(created.status);
    const updated = await programs.updateProgram(created.program.id, programDraft({ endDate: "2030-09-15" }));
    expect(updated.status).toBe("SAVED");
    expect((await programs.calendarVersions(created.program.id)).map((version) => [version.effectiveFrom, version.anchorDate, version.setting.prescribedDays])).toEqual([
      ["2030-08-01", "2030-08-01", 31],
      ["2030-08-11", "2030-08-01", 46],
    ]);
    expect((await programs.getProgram(created.program.id))?.endDate).toBe("2030-09-15");
  });
});

describe("repos du programme dans les routines chargées (T2)", () => {
  it("rempli au chargement, ignoré à l'écriture ; une routine sans programme n'en a pas", async () => {
    const created = await programs.createProgram(programDraft({ startDate: "2030-08-11", endDate: "2030-08-31" }));
    if (created.status !== "SAVED") throw new Error(created.status);
    const attached = await createRoutineBeforeStart(planning, routineDraft({ startDate: "2030-08-11", programId: created.program.id }));
    const free = await createRoutineBeforeStart(planning, routineDraft({ name: "Libre", entries: [{ id: "e-b", sessionId: "s-a", frequency: EVERY_TIME }] }));
    if (attached.status !== "SAVED" || free.status !== "SAVED") throw new Error("routine");
    await setRest(created.program.id, 2, 5, "INTEGRATED");
    const loaded = (await planning.getRoutine(attached.routine.id))!;
    expect(loaded.programRestDays?.integrated).toEqual(["2030-08-14", "2030-08-15", "2030-08-19", "2030-08-20", "2030-08-24", "2030-08-25", "2030-08-29", "2030-08-30"]);
    expect((await planning.getRoutine(free.routine.id))!.programRestDays).toBeUndefined();
    const dates = (await planning.listRoutines()).find((routine) => routine.id === attached.routine.id)!;
    expect(dates.programRestDays).toEqual(loaded.programRestDays);
    // B3 : la première séance d'une routine créée avec un programme est marquée.
    expect(loaded.overrides).toEqual([
      { key: "2030-08-11T08:00", index: 1, date: null, time: null, sessions: null, reminderOverridden: false, reminderMinutes: null, startedAt: null, manualDateTime: true },
    ]);
  });

  it("D-674 B2 : une séance déplacée à la main sur un repos y reste, même avec le repos ajouté ensuite", async () => {
    const created = await programs.createProgram(programDraft({ startDate: "2030-08-11", endDate: "2030-08-31" }));
    if (created.status !== "SAVED") throw new Error(created.status);
    const routine = await createRoutineBeforeStart(planning, routineDraft({ startDate: "2030-08-11", repetition: { unit: "DAY", every: 2, weekdays: [], end: { kind: "UNTIL", date: "2030-08-31" } }, programId: created.program.id }));
    if (routine.status !== "SAVED") throw new Error("routine");
    const id = routine.routine.id;
    const found = await planning.getOccurrence(id, "2030-08-13T08:00");
    await planning.updateOccurrence(id, "2030-08-13T08:00", { date: "2030-08-14", time: "08:00", sessions: found!.occurrence.sessions, reminderMinutes: null });
    await setRest(created.program.id, 2, 5, "INTEGRATED");
    const routineNow = (await planning.getRoutine(id))!;
    const shown = routineOccurrences(routineNow).map((occurrence) => occurrence.date);
    expect(shown).toContain("2030-08-14"); // déplacée à la main sur un repos
    expect(shown).not.toContain("2030-08-15"); // générée sur un repos : retirée
    expect(shown).toContain("2030-08-11"); // B3 : première séance
  });
});

describe("édition transactionnelle (T3)", () => {
  it("un échec en cours de transaction annule tout", async () => {
    const created = await programs.createProgram(programDraft());
    if (created.status !== "SAVED") throw new Error(created.status);
    const before = await programs.editFingerprint(created.program.id, []);
    // Rattachement d'une routine inconnue avec « Supprimer » : la routine introuvable fait échouer la suppression après l'écriture du programme.
    const failing = new ProgramService({
      repository: new SqliteProgramRepository(database),
      planning,
      transaction: async (work) =>
        sqliteProgramTransaction(database)(async (scope) => {
          const result = await work(scope);
          throw Object.assign(new Error("échec simulé"), { result });
        }),
      newId: () => "x",
      now: () => NOW,
    });
    await expect(failing.updateProgram(created.program.id, programDraft({ name: "Changé", endDate: "2030-09-30" }))).rejects.toThrow("échec simulé");
    expect(await programs.editFingerprint(created.program.id, [])).toBe(before);
    expect((await programs.getProgram(created.program.id))?.name).toBe("Rééducation");
  });

  it("lancement validé avant l'édition : l'empreinte diverge, rien n'est écrit (CONFLICT)", async () => {
    const created = await programs.createProgram(programDraft());
    if (created.status !== "SAVED") throw new Error(created.status);
    const routine = await createRoutineBeforeStart(planning, routineDraft({ programId: created.program.id }));
    if (routine.status !== "SAVED") throw new Error("routine");
    const fingerprint = await programs.editFingerprint(created.program.id, [routine.routine.id]);
    await launch(routine.routine.id, "2030-08-10T08:00", "exec-1", "2030-08-10");
    const result = await programs.commitEdit({
      programId: created.program.id,
      draft: programDraft({ name: "Changé" }),
      attach: [],
      adjust: true,
      fingerprint: { value: fingerprint, routineIds: [routine.routine.id] },
    });
    expect(result).toEqual({ status: "CONFLICT" });
    expect((await programs.getProgram(created.program.id))?.name).toBe("Rééducation");
  });

  it("empreinte identique : programme, rattachement et créneaux raccourcis écrits ensemble, rappels rafraîchis après", async () => {
    const created = await programs.createProgram(programDraft());
    if (created.status !== "SAVED") throw new Error(created.status);
    const routine = await createRoutineBeforeStart(planning, routineDraft({ programId: created.program.id }));
    if (routine.status !== "SAVED") throw new Error("routine");
    const fingerprint = await programs.editFingerprint(created.program.id, [routine.routine.id]);
    refreshes = 0;
    const result = await programs.commitEdit({
      programId: created.program.id,
      draft: programDraft({ endDate: "2030-08-20" }),
      attach: [],
      adjust: true,
      fingerprint: { value: fingerprint, routineIds: [routine.routine.id] },
    });
    expect(result.status === "SAVED" && result.removed).toBe(11);
    expect(refreshes).toBe(1);
  });

  it("D-543 et compensation inchangées : discardModalWork supprime la routine provisoire et rafraîchit les rappels", async () => {
    const created = await programs.createProgram(programDraft());
    if (created.status !== "SAVED") throw new Error(created.status);
    const routine = await createRoutineBeforeStart(planning, routineDraft({ programId: created.program.id }));
    if (routine.status !== "SAVED") throw new Error("routine");
    refreshes = 0;
    await programs.discardModalWork([routine.routine.id], created.program.id);
    expect(await planning.getRoutine(routine.routine.id)).toBeNull();
    expect(await programs.getProgram(created.program.id)).toBeNull();
    expect(refreshes).toBeGreaterThanOrEqual(1);
  });
});

describe("revalidation du lancement (T3, L1-P6)", () => {
  it("édition validée avant : une occurrence retirée par un repos ne se lance pas ; rien n'est créé", async () => {
    const created = await programs.createProgram(programDraft({ startDate: "2030-08-11", endDate: "2030-08-31" }));
    if (created.status !== "SAVED") throw new Error(created.status);
    const routine = await createRoutineBeforeStart(planning, routineDraft({ startDate: "2030-08-11", programId: created.program.id }));
    if (routine.status !== "SAVED") throw new Error("routine");
    await setRest(created.program.id, 2, 5, "INTEGRATED");
    await expect(launch(routine.routine.id, "2030-08-14T08:00", "exec-1", "2030-08-14")).rejects.toBeInstanceOf(OccurrenceUnavailableError);
    expect(await database.getFirstAsync("SELECT COUNT(*) AS count FROM executions")).toEqual({ count: 0 });
    expect(await database.getFirstAsync("SELECT COUNT(*) AS count FROM occurrence_executions")).toEqual({ count: 0 });
    await launch(routine.routine.id, "2030-08-13T08:00", "exec-2", "2030-08-13");
    expect(await database.getFirstAsync("SELECT program_id FROM executions WHERE id = 'exec-2'")).toEqual({ program_id: created.program.id });
  });

  it("occurrence décalée qui existe encore : la date présentée est vérifiée, pas seulement la clé", async () => {
    const created = await programs.createProgram(programDraft({ startDate: "2030-08-11", endDate: "2030-08-31" }));
    if (created.status !== "SAVED") throw new Error(created.status);
    const routine = await createRoutineBeforeStart(planning, routineDraft({ startDate: "2030-08-11", programId: created.program.id }));
    if (routine.status !== "SAVED") throw new Error("routine");
    await setRest(created.program.id, 2, 5, "INSERTED");
    // Clé nominale du 14 : décalée au 16 par le repos inséré des 14 et 15.
    await expect(launch(routine.routine.id, "2030-08-14T08:00", "exec-1", "2030-08-14")).rejects.toBeInstanceOf(OccurrenceUnavailableError);
    await launch(routine.routine.id, "2030-08-14T08:00", "exec-2", "2030-08-16");
    expect(await database.getFirstAsync("SELECT COUNT(*) AS count FROM executions")).toEqual({ count: 1 });
    // D-536 : commencée, elle reste au 16, où elle a été lancée — date figée dans la transaction du lancement.
    expect(await database.getFirstAsync("SELECT occurrence_date, occurrence_time FROM routine_occurrences WHERE occurrence_key = '2030-08-14T08:00'")).toEqual({
      occurrence_date: "2030-08-16",
      occurrence_time: "08:00",
    });
  });

  it("routine sans programme : lancement inchangé", async () => {
    const routine = await createRoutineBeforeStart(planning, routineDraft());
    if (routine.status !== "SAVED") throw new Error("routine");
    await launch(routine.routine.id, "2030-08-10T08:00", "exec-1");
    expect(await database.getFirstAsync("SELECT program_id FROM executions WHERE id = 'exec-1'")).toEqual({ program_id: null });
  });
});

describe("concurrence sur deux connexions (T3)", () => {
  let directory: string;
  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), "kodjo-lot1-"));
  });
  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it("le verrou est pris avant toute lecture : une autre connexion ne peut pas écrire pendant la transaction", async () => {
    const path = join(directory, "kodjo.db");
    const first = NodeSqliteDatabase.openFile(path);
    await first.execAsync("PRAGMA journal_mode = WAL");
    await migrateDatabase(first);
    const second = NodeSqliteDatabase.openFile(path);
    // Transaction différée, comme la connexion dédiée d'expo-sqlite : le verrou vient de la première écriture.
    await first.execAsync("BEGIN");
    await first.runAsync(WRITE_LOCK_STATEMENT);
    await expect(second.runAsync("UPDATE programs SET name = name WHERE 0")).rejects.toThrow(/locked|busy/i);
    await first.execAsync("COMMIT");
    await expect(second.runAsync("UPDATE programs SET name = name WHERE 0")).resolves.toBeDefined();
    first.close();
    second.close();
  });

  it("lancement sur une autre connexion après l'édition : l'occurrence retirée n'est pas ressuscitée", async () => {
    const path = join(directory, "kodjo.db");
    const first = NodeSqliteDatabase.openFile(path);
    await first.execAsync("PRAGMA journal_mode = WAL");
    await migrateDatabase(first);
    const second = NodeSqliteDatabase.openFile(path);
    const editing = services(first, true);
    const created = await editing.program.createProgram(programDraft({ startDate: "2030-08-11", endDate: "2030-08-31" }));
    if (created.status !== "SAVED") throw new Error(created.status);
    const routine = await editing.plan.createRoutine(routineDraft({ startDate: "2030-08-11", programId: created.program.id }));
    if (routine.status !== "SAVED") throw new Error("routine");
    const previous = database;
    database = first;
    await setRest(created.program.id, 2, 5, "INTEGRATED");
    database = previous;
    executions = new SqliteExecutionRepository(second);
    await expect(launch(routine.routine.id, "2030-08-14T08:00", "exec-1", "2030-08-14")).rejects.toBeInstanceOf(OccurrenceUnavailableError);
    expect(await first.getFirstAsync("SELECT COUNT(*) AS count FROM executions")).toEqual({ count: 0 });
    first.close();
    second.close();
  });
});

/**
 * Hermann, 26/12/2026 (même principe que D-718) : « Supprimer » une routine commencée depuis l'écran du programme la termine à la
 * date du jour, sans la détacher ; créneaux à venir retirés ; séances réalisées conservées, dans le programme. [Routine commencée
 * qui quitte le programme — remplacé le 26/12/2026.]
 */
describe("suppression d'une routine commencée depuis le programme (Hermann, 26/12/2026)", () => {
  // Hermann, 02/01/2027 (réponse 2) : « Routine retirée : elle s'arrête à la date du retrait ». [Terminée à sa dernière séance exécutée
  // (commit 02b51a697) — remplacé le même jour.]
  it("routine terminée à la date du jour, toujours rattachée, seule sa séance réalisée reste", async () => {
    const created = await programs.createProgram(programDraft());
    if (created.status !== "SAVED") throw new Error(created.status);
    const routine = await createRoutineBeforeStart(planning, routineDraft({ programId: created.program.id }));
    if (routine.status !== "SAVED") throw new Error(routine.status);
    await launch(routine.routine.id, "2030-08-06T08:00", "x-1");
    expect(await programs.deleteRoutine(routine.routine.id)).toBe(true);
    const kept = await planning.getRoutine(routine.routine.id);
    expect(kept?.programId).toBe(created.program.id);
    expect((await programs.routinesOf(created.program.id)).map((item) => item.id)).toEqual([routine.routine.id]);
    expect(kept?.repetition?.end).toEqual({ kind: "UNTIL", date: programs.today() });
    const started = new Set(["2030-08-06T08:00"]);
    const left = routineOccurrences(kept!, (_routineId, key) => started.has(key));
    expect(left.map((occurrence) => occurrence.key)).toEqual(["2030-08-06T08:00"]);
  });
});
