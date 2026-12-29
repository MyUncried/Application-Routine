import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { Movement } from "@/domain/activities/Movement";
import type { EngineState } from "@/domain/execution/kernel";
import { EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import type { RoutineLevel } from "@/domain/planning/routineLevels";
import type { ProgramDraft } from "@/domain/programs/Program";
import { serializeCalendarSetting, type CalendarVersion } from "@/domain/programs/ProgramStructure";
import type { OccurrenceExecution } from "@/domain/planning/occurrenceExecutions";
import { PlanningService } from "@/features/planning/PlanningService";
import { createRoutineBeforeStart } from "@/features/planning/testing/createRoutineBeforeStart";
import { ProgramService } from "@/features/programs/ProgramService";
import { natureChoices } from "@/features/programs/levelMatrixPresentation";
import { RoutineLevelService } from "@/features/programs/RoutineLevelService";
import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineLevelRepository, sqliteLevelTransaction } from "@/infrastructure/database/repositories/SqliteRoutineLevelRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Lot 5, étape 5A — paliers en base réelle (migration 061) : premier palier, passages dérivés, consolidation idempotente et
 * concurrente (P5B-2, P5B-5, P5B-7), palier figé conservé à l'enregistrement de la routine. Une suite verte ne remplace pas la
 * recette sur iPhone.
 */

const NOW = new Date(2030, 7, 10, 12, 0); // 10 août 2030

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

const level = (position: number, passValue: number | null, passUnit: RoutineLevel["passUnit"]): RoutineLevel => ({
  id: `L${position}`,
  routineId: "",
  position,
  name: null,
  passValue,
  passUnit,
});

let ids = 0;
const clock = { now: NOW };

function build(db: NodeSqliteDatabase, movements: Pick<ConstructorParameters<typeof RoutineLevelService>[0], "movement" | "movementFamily"> = {}) {
  const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(db);
  const routines = new SqliteRoutineRepository(db);
  const programRepository = new SqliteProgramRepository(db);
  const planning = new PlanningService({
    repository: routines,
    newId: () => `id-${++ids}`,
    now: () => NOW,
    occurrenceExecutions: () => occurrenceExecutions.list(),
    reminders: { refresh: async () => undefined, ensurePermission: async () => true, isPermitted: async () => true },
  });
  const levels = new RoutineLevelService({
    levels: new SqliteRoutineLevelRepository(db),
    transaction: sqliteLevelTransaction(db),
    routine: (id) => routines.get(id),
    calendarVersions: (id) => programRepository.calendarVersions(id),
    occurrenceExecutions: () => occurrenceExecutions.list(),
    ...movements,
  });
  const programs = new ProgramService({
    repository: programRepository,
    planning,
    transaction: sqliteProgramTransaction(db),
    levels,
    newId: () => `p-${++ids}`,
    now: () => clock.now,
  });
  return { planning, programs, levels, executions: new SqliteExecutionRepository(db), repository: new SqliteRoutineLevelRepository(db) };
}

async function attachedRoutine(services: ReturnType<typeof build>) {
  const program = await services.programs.createProgram(programDraft());
  if (program.status !== "SAVED") throw new Error(program.status);
  const routine = await createRoutineBeforeStart(services.planning, routineDraft({ programId: program.program.id }));
  if (routine.status !== "SAVED") throw new Error("routine");
  return routine.routine.id;
}

let database: NodeSqliteDatabase;

beforeEach(async () => {
  ids = 0;
  clock.now = NOW;
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
});

afterEach(() => database.close());

describe("migration 061", () => {
  it("depuis 60 avec une routine : tables vides, `executions.level_id` ajoutée ; version 61", async () => {
    const db = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(db, undefined, 60);
    await db.runAsync(
      `INSERT INTO routines (id, owner_id, name, start_date, start_time, repeat_unit, repeat_every, repeat_weekdays, end_kind, end_date, end_count, reminder_minutes, created_at, updated_at)
       SELECT 'r', id, 'Genou', '2030-08-05', '08:00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 't', 'u' FROM users`,
    );
    await migrateDatabase(db);
    expect(DATABASE_VERSION).toBe(83);
    expect((await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version"))?.user_version).toBe(83);
    expect(await db.getFirstAsync("SELECT COUNT(*) AS count FROM routine_levels")).toEqual({ count: 0 });
    expect((await db.getAllAsync<{ name: string }>("PRAGMA table_info(executions)")).some((column) => column.name === "level_id")).toBe(true);
    expect(await db.getFirstAsync("SELECT COUNT(*) AS count FROM routine_occurrence_levels")).toEqual({ count: 0 });
    await migrateDatabase(db);
    db.close();
  });
});

describe("paliers en base réelle", () => {
  it("premier palier actif à l'enregistrement (Q5-7 A), passages dérivés en lecture sans écriture, consolidation idempotente", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    await services.levels.saveMatrix(
      routineId,
      { levels: [level(1, 0, "DAY"), level(2, 3, "DAY"), level(3, 3, "DAY")].map((l) => ({ ...l, routineId })), parameters: [], values: new Map(), nature: "DURATION" },
      "2030-08-10T10:00:00.000Z",
    );
    const saved = await services.repository.load(routineId);
    expect(saved.passages.map((p) => [p.levelId, p.effectiveOn, p.origin])).toEqual([["L1", "2030-08-10", "START"]]);
    expect(saved.natures).toEqual([{ effectiveFrom: "2030-08-10", nature: "DURATION" }]);

    const view = await services.levels.view(routineId, "2030-08-17");
    expect(view?.derivation.passages.map((p) => [p.levelId, p.effectiveOn])).toEqual([
      ["L2", "2030-08-13"],
      ["L3", "2030-08-16"],
    ]);
    expect(view?.activeLevel?.id).toBe("L3");
    expect((await services.repository.load(routineId)).passages).toHaveLength(1);

    await services.levels.consolidate(routineId, "2030-08-17T09:00:00.000Z");
    await services.levels.consolidate(routineId, "2030-08-18T09:00:00.000Z");
    const consolidated = await services.repository.load(routineId);
    expect(consolidated.passages.map((p) => [p.levelId, p.effectiveOn, p.notedAt])).toEqual([
      ["L1", "2030-08-10", "2030-08-10T10:00:00.000Z"],
      ["L2", "2030-08-13", "2030-08-17T09:00:00.000Z"],
      ["L3", "2030-08-16", "2030-08-17T09:00:00.000Z"],
    ]);
  });

  // Recette du 27/12/2026 (Hermann : « La ligne Paliers n'apparaît que lorsque Répétition n'est pas égal à Aucune. Il ne doit plus y avoir
  // de paliers, sur la frise, affiché dans le cadre de la routine sélectionnée, ou sur la page de planification »).
  it("recette du 27/12/2026 : routine sans répétition — aucun palier lu (synthèse, frise), paliers enregistrés intacts", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    await services.levels.saveMatrix(
      routineId,
      { levels: [level(1, 0, "DAY"), level(2, 3, "DAY")].map((l) => ({ ...l, routineId })), parameters: [], values: new Map(), nature: "DURATION" },
      "2030-08-10T10:00:00.000Z",
    );
    const routine = (await services.planning.listRoutines()).find((item) => item.id === routineId)!;
    const once = { ...routine, repetition: null };
    const view = await services.levels.view(routineId, "2030-08-17", services.repository, null, once);
    expect(view?.state.levels).toEqual([]);
    expect(view?.activeLevel).toBeNull();
    expect(await services.levels.levelStarts(routineId, "2030-08-10", "2030-09-30", null, once)).toBeNull();
    expect((await services.levels.view(routineId, "2030-08-17"))?.state.levels).toHaveLength(2);
  });

  it("17/12/2026 (Q5-7 A) : premier palier pas encore commencé — sa date suit le début actuel de la routine, sans réécriture", async () => {
    const services = build(database);
    const program = await services.programs.createProgram(programDraft());
    if (program.status !== "SAVED") throw new Error(program.status);
    const created = await createRoutineBeforeStart(services.planning, routineDraft({ programId: program.program.id, startDate: "2030-08-20" }));
    if (created.status !== "SAVED") throw new Error("routine");
    const routineId = created.routine.id;
    await services.levels.saveMatrix(
      routineId,
      { levels: [level(1, 0, "DAY"), level(2, 3, "DAY")].map((l) => ({ ...l, routineId })), parameters: [], values: new Map(), nature: "DURATION" },
      "2030-08-10T10:00:00.000Z",
    );
    expect((await services.repository.load(routineId)).passages.map((p) => p.effectiveOn)).toEqual(["2030-08-20"]);
    const moved = await services.planning.updateRoutine(routineId, routineDraft({ programId: program.program.id, startDate: "2030-08-15" }));
    if (moved.status !== "SAVED") throw new Error("update");
    const starts = await services.levels.levelStarts(routineId, "2030-08-12", "2030-08-31");
    expect(starts).toEqual([{ rank: 1, date: "2030-08-15" }, { rank: 2, date: "2030-08-18" }]);
    expect((await services.repository.load(routineId)).passages.map((p) => p.effectiveOn)).toEqual(["2030-08-20"]);
  });

  // Recette du 25/12/2026, M : routine rattachée dans la modale du programme, pas encore enregistrée — ses paliers (gardés, D-635) sur la
  // frise, lus sur la routine telle qu'elle sera, sans écriture.
  it("recette du 25/12/2026, M : paliers d'une routine lue telle qu'elle sera (rattachée dans la modale), sans réécriture", async () => {
    const services = build(database);
    const created = await createRoutineBeforeStart(services.planning, routineDraft({ startDate: "2030-08-20" }));
    if (created.status !== "SAVED") throw new Error("routine");
    const routineId = created.routine.id;
    await services.levels.saveMatrix(
      routineId,
      { levels: [level(1, 0, "DAY"), level(2, 3, "DAY")].map((l) => ({ ...l, routineId })), parameters: [], values: new Map(), nature: "DURATION" },
      "2030-08-10T10:00:00.000Z",
    );
    const program = await services.programs.createProgram(programDraft());
    if (program.status !== "SAVED") throw new Error(program.status);
    const attached = { ...created.routine, programId: program.program.id, startDate: "2030-08-15" };
    expect(await services.levels.levelStarts(routineId, "2030-08-12", "2030-08-31", null, attached)).toEqual([{ rank: 1, date: "2030-08-15" }, { rank: 2, date: "2030-08-18" }]);
    expect((await services.planning.getRoutine(routineId))?.programId ?? null).toBeNull();
    expect((await services.repository.load(routineId)).passages.map((p) => p.effectiveOn)).toEqual(["2030-08-20"]);
  });

  it("Hermann, 18/12/2026 : Manuellement — aucun palier sur la frise (on ne sait pas quand il sera déclenché)", async () => {
    const services = build(database);
    const program = await services.programs.createProgram(programDraft());
    if (program.status !== "SAVED") throw new Error(program.status);
    const created = await createRoutineBeforeStart(services.planning, routineDraft({ programId: program.program.id, startDate: "2030-08-20" }));
    if (created.status !== "SAVED") throw new Error("routine");
    const routineId = created.routine.id;
    await services.levels.saveMatrix(
      routineId,
      { levels: [level(1, 0, "DAY"), level(2, 3, "DAY")].map((l) => ({ ...l, routineId })), parameters: [], values: new Map(), nature: "MANUAL" },
      "2030-08-10T10:00:00.000Z",
    );
    expect(await services.levels.levelStarts(routineId, "2030-08-12", "2030-08-31")).toEqual([]);
  });

  it("P5B-5 : changement de nature — passages de l'ancienne nature consolidés avant ; nature datée du jour ; palier actif modifié tracé", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    const levels = [level(1, 0, "DAY"), level(2, 2, "DAY"), level(3, 2, "DAY")].map((l) => ({ ...l, routineId }));
    await services.levels.saveMatrix(routineId, { levels, parameters: [], values: new Map(), nature: "DURATION" }, "2030-08-10T10:00:00.000Z");
    await services.levels.saveMatrix(routineId, { levels, parameters: [], values: new Map(), nature: "MANUAL" }, "2030-08-13T10:00:00.000Z");
    const state = await services.repository.load(routineId);
    expect(state.passages.map((p) => [p.levelId, p.effectiveOn])).toEqual([
      ["L1", "2030-08-10"],
      ["L2", "2030-08-12"],
    ]);
    expect(state.natures.map((n) => [n.effectiveFrom, n.nature])).toEqual([
      ["2030-08-10", "DURATION"],
      ["2030-08-13", "MANUAL"],
    ]);
    expect((await services.levels.view(routineId, "2030-08-25"))?.activeLevel?.id).toBe("L2");
    expect(await services.levels.passManually(routineId, "2030-08-25T10:00:00.000Z")).toMatchObject({ id: "L3" });
    expect((await services.repository.load(routineId)).passages.at(-1)).toMatchObject({ levelId: "L3", effectiveOn: "2030-08-25", origin: "MANUAL" });
  });

  it("P5B-6 : nouvelle version du calendrier — passages dérivés enregistrés avant, dans la transaction de l'édition", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    const routine = await services.planning.getRoutine(routineId);
    await services.levels.saveMatrix(
      routineId,
      { levels: [level(1, 0, "DAY"), level(2, 2, "DAY")].map((l) => ({ ...l, routineId })), parameters: [], values: new Map(), nature: "DURATION" },
      "2030-08-10T10:00:00.000Z",
    );
    clock.now = new Date(2030, 7, 14, 12, 0);
    const updated = await services.programs.updateProgram(routine!.programId!, programDraft({ endDate: "2030-09-15" }));
    expect(updated.status).toBe("SAVED");
    expect((await services.repository.load(routineId)).passages.map((p) => [p.levelId, p.effectiveOn, p.notedAt])).toEqual([
      ["L1", "2030-08-10", "2030-08-10T10:00:00.000Z"],
      ["L2", "2030-08-12", clock.now.toISOString()],
    ]);
  });

  it("Hermann, 19/12/2026 (option B) : enregistrement du programme — phase disparue vidée sur les paliers à venir ; palier commencé et phase existante intacts", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    const routine = await services.planning.getRoutine(routineId);
    await services.levels.saveMatrix(
      routineId,
      { levels: [level(1, 0, "DAY"), level(2, 30, "DAY"), level(3, 30, "DAY")].map((l) => ({ ...l, routineId })), parameters: [], values: new Map(), nature: "DURATION" },
      "2030-08-10T10:00:00.000Z",
    );
    const versions = await services.programs.calendarVersions(routine!.programId!);
    const existing = versions.at(-1)!.setting.phases[0]!.id;
    await database.runAsync("UPDATE routine_levels SET phase_id = 'supprimée' WHERE id IN ('L1', 'L2')");
    await database.runAsync("UPDATE routine_levels SET phase_id = ? WHERE id = 'L3'", [existing]);
    expect((await services.programs.updateProgram(routine!.programId!, programDraft({}))).status).toBe("SAVED");
    expect(await database.getAllAsync("SELECT id, phase_id FROM routine_levels ORDER BY position")).toEqual([
      { id: "L1", phase_id: "supprimée" },
      { id: "L2", phase_id: null },
      { id: "L3", phase_id: existing },
    ]);
  });

  it("palier figé d'un créneau conservé à l'enregistrement de la routine ; palier appliqué à l'exécution lu", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    await services.executions.create(
      {
        id: "exec-1",
        origin: "SESSION",
        sessionId: null,
        snapshotJson: "{}",
        snapshotVersion: 1,
        planVersion: 1,
        engineVersion: 1,
        state: { status: "RUNNING" } as unknown as EngineState,
        startedAt: "2030-08-10T08:00:00.000Z",
        clockWallMs: 0,
        occurrence: { routineId, occurrenceKey: "2030-08-10T08:00", rank: 1 },
      },
      [],
    );
    await services.levels.saveMatrix(routineId, { levels: [{ ...level(1, null, null), routineId }], parameters: [], values: new Map(), nature: "MANUAL" }, "2030-08-10T07:00:00.000Z");
    await services.repository.setOccurrenceLevel(routineId, "2030-08-10T08:00", "L1");
    await services.repository.setExecutionLevel("exec-1", "L1");
    const routine = await services.planning.getRoutine(routineId);
    const updated = await services.planning.updateRoutine(routineId, { ...routineDraft({ programId: routine!.programId! }), name: "Genou droit" });
    expect(updated.status).toBe("SAVED");
    expect(await services.repository.occurrenceLevel(routineId, "2030-08-10T08:00")).toBe("L1");
    expect(await services.repository.executionLevels(routineId)).toEqual(new Map([["exec-1", "L1"]]));
  });
});

describe("étape 5B — palier au lancement (P5A-2, P5A-6, P5A-7)", () => {
  it("palier actif au lancement, y compris en rattrapage ; palier figé du créneau pour les séances restantes ; exécution marquée", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    const parameter = { id: "p1", routineId, sessionId: "s-a", elementId: "A", parameterKey: "SERIES_COUNT", addedOn: "2030-08-10", lastReference: 3, position: 1 };
    await services.levels.saveMatrix(
      routineId,
      {
        levels: [level(1, 0, "DAY"), level(2, 3, "DAY")].map((l) => ({ ...l, routineId })),
        parameters: [parameter],
        values: new Map([["L1", new Map([["p1", 4]])], ["L2", new Map([["p1", 5]])]]),
        nature: "DURATION",
      },
      "2030-08-10T10:00:00.000Z",
    );
    const link = { routineId, occurrenceKey: "2030-08-11T08:00", rank: 1 };
    expect(await services.levels.launchLevel(link, "s-a", "2030-08-11T09:00:00.000Z")).toEqual({ levelId: "L1", assignments: [{ elementId: "A", parameterKey: "SERIES_COUNT", value: 4 }] });
    // D-707 : rattrapage du créneau du 11 lancé le 14 — palier en cours le 11 (P1). [Palier actif au lancement (Q5-2 A) — remplacé.]
    expect((await services.levels.launchLevel(link, "s-a", "2030-08-14T09:00:00.000Z"))?.levelId).toBe("L1");
    // Autre séance de la routine : aucun paramètre suivi.
    expect((await services.levels.launchLevel(link, "s-b", "2030-08-11T09:00:00.000Z"))?.assignments).toEqual([]);
    // Hors planification : aucun palier.
    expect(await services.levels.launchLevel(null, "s-a", "2030-08-11T09:00:00.000Z")).toBeNull();

    await services.executions.create(
      {
        id: "exec-1",
        origin: "SESSION",
        sessionId: "s-a",
        snapshotJson: "{}",
        snapshotVersion: 1,
        planVersion: 1,
        engineVersion: 1,
        state: { status: "RUNNING" } as unknown as EngineState,
        startedAt: "2030-08-12T08:00:00.000Z",
        clockWallMs: 0,
        occurrence: { routineId, occurrenceKey: "2030-08-12T08:00", rank: 1 },
      },
      [],
    );
    await services.levels.recordLaunch("exec-1", { link: { routineId, occurrenceKey: "2030-08-12T08:00", rank: 1 }, level: { levelId: "L1" }, dropped: [{ elementId: "B", parameterKey: "ROUNDS" }] }, "2030-08-12T08:00:00.000Z");
    expect(await services.repository.executionLevels(routineId)).toEqual(new Map([["exec-1", "L1"]]));
    // Séance suivante du même créneau lancée après le passage (le 14) : palier figé au départ du créneau (C36).
    expect((await services.levels.launchLevel({ routineId, occurrenceKey: "2030-08-12T08:00", rank: 2 }, "s-a", "2030-08-14T09:00:00.000Z"))?.levelId).toBe("L1");
    expect((await services.repository.events(routineId)).map((event) => [event.kind, event.executionId])).toEqual([["PARAMETER_DROPPED", "exec-1"]]);
  });
});

describe("recette du 17/12/2026 — palier projeté du créneau (Agenda déplié, lancement)", () => {
  it("créneau à venir lancé en avance : palier projeté à sa date ; déplié : valeurs du palier projeté par créneau et par séance", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    const parameter = { id: "p1", routineId, sessionId: "s-a", elementId: "A", parameterKey: "SERIES_COUNT", addedOn: "2030-08-10", lastReference: 3, position: 1 };
    await services.levels.saveMatrix(
      routineId,
      {
        levels: [level(1, 0, "DAY"), level(2, 3, "DAY")].map((l) => ({ ...l, routineId })),
        parameters: [parameter],
        values: new Map([["L1", new Map([["p1", 4]])], ["L2", new Map([["p1", 5]])]]),
        nature: "DURATION",
      },
      "2030-08-10T10:00:00.000Z",
    );
    // Créneau du 14 (P2 à partir du 13) lancé le 11 : P2, comme l'Agenda. [Palier actif du 11 (P1) — remplacé.]
    expect(await services.levels.launchLevel({ routineId, occurrenceKey: "2030-08-14T08:00", rank: 1 }, "s-a", "2030-08-11T09:00:00.000Z")).toEqual({
      levelId: "L2",
      assignments: [{ elementId: "A", parameterKey: "SERIES_COUNT", value: 5 }],
    });
    // Créneau du jour : P1.
    expect((await services.levels.launchLevel({ routineId, occurrenceKey: "2030-08-11T08:00", rank: 1 }, "s-a", "2030-08-11T09:00:00.000Z"))?.levelId).toBe("L1");
    const projected = await services.levels.projectedAssignments(routineId, "2030-08-11", "2030-08-14");
    expect(projected?.get("2030-08-11T08:00")?.get("s-a")).toEqual([{ elementId: "A", parameterKey: "SERIES_COUNT", value: 4 }]);
    expect(projected?.get("2030-08-14T08:00")?.get("s-a")).toEqual([{ elementId: "A", parameterKey: "SERIES_COUNT", value: 5 }]);
    expect(projected?.get("2030-08-14T08:00")?.has("s-b")).toBe(false);
  });
});

describe("P5B-7 — consolidation concurrente sur deux connexions (course simulée ; verrou réel de l'appareil non reproductible sous Node)", () => {
  let directory: string;
  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), "kodjo-levels-"));
  });
  afterEach(() => rmSync(directory, { recursive: true, force: true }));

  it("aucun doublon", async () => {
    const path = join(directory, "kodjo.db");
    const first = NodeSqliteDatabase.openFile(path);
    await first.execAsync("PRAGMA journal_mode = WAL");
    await migrateDatabase(first);
    const second = NodeSqliteDatabase.openFile(path);
    const a = build(first);
    const b = build(second);
    const routineId = await attachedRoutine(a);
    await a.levels.saveMatrix(
      routineId,
      { levels: [level(1, 0, "DAY"), level(2, 1, "DAY"), level(3, 1, "DAY")].map((l) => ({ ...l, routineId })), parameters: [], values: new Map(), nature: "DURATION" },
      "2030-08-10T10:00:00.000Z",
    );
    // Vue lue par la seconde connexion avant la consolidation de la première (course), écrite après : aucun doublon.
    const stale = await b.levels.view(routineId, "2030-08-20");
    await a.levels.consolidate(routineId, "2030-08-20T09:00:00.000Z");
    await b.repository.recordPassages(routineId, stale!.derivation.passages.map((p) => ({ ...p, notedAt: "2030-08-20T09:00:01.000Z", reference: null })));
    await b.levels.consolidate(routineId, "2030-08-20T09:00:02.000Z");
    const rows = await first.getAllAsync<{ level_id: string; noted_at: string }>("SELECT level_id, noted_at FROM routine_level_passages ORDER BY level_id");
    expect(rows).toEqual([
      { level_id: "L1", noted_at: "2030-08-10T10:00:00.000Z" },
      { level_id: "L2", noted_at: "2030-08-20T09:00:00.000Z" },
      { level_id: "L3", noted_at: "2030-08-20T09:00:00.000Z" },
    ]);
    first.close();
    second.close();
  });
});

describe("niveau du mouvement (C46 ; Hermann, 14/12/2026)", () => {
  it("au lancement, la valeur « Niveau » est jointe au contenu du Mouvement choisi ; Mouvement introuvable : valeur brute (écartée)", async () => {
    const pompes = { id: "m-2", name: "Pompes", description: "Corps gainé", categoryId: "cat", bodyZoneIds: ["z"], media: [], phases: [], levelGroup: { groupId: "g", sortKey: 2 } } as unknown as Movement;
    const services = build(database, { movement: async (id) => (id === "m-2" ? pompes : null), movementFamily: async () => [pompes] });
    const routineId = await attachedRoutine(services);
    const parameter = { id: "pm", routineId, sessionId: "s-a", elementId: "A", parameterKey: "MOVEMENT", addedOn: "2030-08-10", lastReference: "m-1", position: 1 };
    await services.levels.saveMatrix(
      routineId,
      { levels: [level(1, null, null), level(2, null, null)].map((l) => ({ ...l, routineId })), parameters: [parameter], values: new Map([["L1", new Map([["pm", "m-2"]])], ["L2", new Map([["pm", "m-9"]])]]), nature: "MANUAL" },
      "2030-08-10T10:00:00.000Z",
    );
    const link = { routineId, occurrenceKey: "2030-08-11T08:00", rank: 1 };
    const launch = await services.levels.launchLevel(link, "s-a", "2030-08-11T09:00:00.000Z");
    expect(launch?.assignments).toEqual([
      {
        elementId: "A",
        parameterKey: "MOVEMENT",
        value: { kind: "MOVEMENT", movementId: "m-2", content: { id: "m-2", name: "Pompes", description: "Corps gainé", categoryId: "cat", bodyZoneIds: ["z"], media: [], phases: [] } },
      },
    ]);
    await services.levels.passManually(routineId, "2030-08-11T10:00:00.000Z");
    expect((await services.levels.launchLevel({ routineId, occurrenceKey: "2030-08-12T08:00", rank: 1 }, "s-a", "2030-08-12T09:00:00.000Z"))?.assignments[0]?.value).toBe("m-9");
  });
});

describe("phases de la feuille (« À la transition de phase », Hermann, 14/12/2026)", () => {
  it("noms des phases (vide : nom du programme) et phase d'aujourd'hui et du palier actif", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    await services.levels.saveMatrix(routineId, { levels: [level(1, null, null), level(2, null, null)].map((l) => ({ ...l, routineId })), parameters: [], values: new Map(), nature: "MANUAL" }, "2030-08-10T10:00:00.000Z");
    const editor = await services.levels.editor(routineId, "2030-08-10");
    expect(editor?.phaseNames).toHaveLength(1);
    expect(editor?.todayPhaseIndex).toBe(0);
    expect(editor?.levelPhaseIndex.get("L1")).toBe(0);
  });
});

describe("recette du 17/12/2026 (autres remarques, a) — croix de la modale du programme", () => {
  it("instantané puis retour : paliers ajoutés retirés, palier supprimé rétabli, nature et passages rétablis", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    const two = [level(1, 3, "DAY"), level(2, null, null)].map((l) => ({ ...l, routineId }));
    await services.levels.saveMatrix(routineId, { levels: two, parameters: [], values: new Map(), nature: "DURATION" }, "2030-08-10T10:00:00.000Z");
    const before = await services.repository.load(routineId);
    const snapshot = await services.levels.snapshot([routineId]);
    if (snapshot === null) throw new Error("instantané");
    // Modification depuis la feuille des paliers : P2 supprimé, P3 ajouté, nature changée.
    const changed = [level(1, 5, "DAY"), level(3, null, null)].map((l) => ({ ...l, routineId }));
    await services.levels.saveMatrix(routineId, { levels: changed, parameters: [], values: new Map(), nature: "MANUAL" }, "2030-08-10T11:00:00.000Z");
    expect((await services.repository.load(routineId)).levels.map((l) => l.id)).not.toEqual(before.levels.map((l) => l.id));
    await services.levels.restore(snapshot);
    const after = await services.repository.load(routineId);
    expect(after.levels).toEqual(before.levels);
    expect(after.natures).toEqual(before.natures);
    expect(after.passages).toEqual(before.passages);
    expect(await services.levels.snapshot([routineId])).toEqual(snapshot);
  });
});

describe("D-707 — palier de la date du créneau (Hermann, 17/12/2026 : « Un palier passé devrait conserver ses paramètres »)", () => {
  const values = new Map([["L1", new Map([["p1", 4]])], ["L2", new Map([["p1", 5]])]]);
  /** Service des paliers sur la base de test ; calendrier et exécutions des créneaux fournis par le test. */
  function service(calendar: readonly CalendarVersion[] | null, executions: readonly OccurrenceExecution[] = []) {
    const routines = new SqliteRoutineRepository(database);
    const programRepository = new SqliteProgramRepository(database);
    return new RoutineLevelService({
      levels: new SqliteRoutineLevelRepository(database),
      transaction: sqliteLevelTransaction(database),
      routine: (id) => routines.get(id),
      calendarVersions: async (id) => calendar ?? programRepository.calendarVersions(id),
      occurrenceExecutions: async () => executions,
    });
  }
  const parameterOf = (routineId: string) => ({ id: "p1", routineId, sessionId: "s-a", elementId: "A", parameterKey: "SERIES_COUNT", addedOn: "2030-08-10", lastReference: 3, position: 1 });
  const completed = (routineId: string, key: string, startedAt: string, id: string): OccurrenceExecution => ({ routineId, occurrenceKey: key, rank: 1, executionId: id, startedAt, businessStatus: "COMPLETED" });

  it("mode par durée : rattrapage après le changement de palier — valeurs du palier du créneau ; créneau d'après le passage : nouveau palier", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    await services.levels.saveMatrix(routineId, { levels: [level(1, 0, "DAY"), level(2, 3, "DAY")].map((l) => ({ ...l, routineId })), parameters: [parameterOf(routineId)], values, nature: "DURATION" }, "2030-08-10T10:00:00.000Z");
    // P1 du 10 au 12, P2 à partir du 13 ; lancement le 15.
    expect(await services.levels.launchLevel({ routineId, occurrenceKey: "2030-08-11T08:00", rank: 1 }, "s-a", "2030-08-15T09:00:00.000Z")).toEqual({ levelId: "L1", assignments: [{ elementId: "A", parameterKey: "SERIES_COUNT", value: 4 }] });
    expect((await services.levels.launchLevel({ routineId, occurrenceKey: "2030-08-13T08:00", rank: 1 }, "s-a", "2030-08-15T09:00:00.000Z"))?.levelId).toBe("L2");
    // Créneau déplacé : sa date prévue fait foi (clé du 13, prévu le 12).
    expect((await services.levels.launchLevel({ routineId, occurrenceKey: "2030-08-13T08:00", rank: 1, expectedDate: "2030-08-12" }, "s-a", "2030-08-15T09:00:00.000Z"))?.levelId).toBe("L1");
    // Créneau antérieur au premier palier (avant le 10) : aucun palier en cours à sa date, séance de référence.
    expect(await services.levels.launchLevel({ routineId, occurrenceKey: "2030-08-08T08:00", rank: 1 }, "s-a", "2030-08-15T09:00:00.000Z")).toBeNull();
  });

  it("mode Par phase : rattrapage d'un créneau de la phase A lancé en phase B — valeurs du palier de A", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    // Phase A du 5 au 11, phase B du 12 au 18.
    const calendar: CalendarVersion[] = [
      {
        effectiveFrom: "2030-08-05",
        anchorDate: "2030-08-05",
        setting: { periodMode: "ROLLING", periodDays: 7, prescribedDays: 14, rests: [], phases: [{ id: "a", periods: 1, adjustDays: 0, name: "A" }, { id: "b", periods: 1, adjustDays: 0, name: "B" }] },
      },
    ];
    const levels = service(calendar);
    await levels.saveMatrix(routineId, { levels: [level(1, null, null), level(2, null, null)].map((l) => ({ ...l, routineId })), parameters: [parameterOf(routineId)], values, nature: "PHASE_TRANSITION" }, "2030-08-10T10:00:00.000Z");
    expect((await levels.summary(routineId, "2030-08-14"))?.activeRank).toBe(2);
    expect(await levels.launchLevel({ routineId, occurrenceKey: "2030-08-11T08:00", rank: 1 }, "s-a", "2030-08-14T09:00:00.000Z")).toEqual({ levelId: "L1", assignments: [{ elementId: "A", parameterKey: "SERIES_COUNT", value: 4 }] });
    expect((await levels.launchLevel({ routineId, occurrenceKey: "2030-08-12T08:00", rank: 1 }, "s-a", "2030-08-14T09:00:00.000Z"))?.levelId).toBe("L2");
  });

  it("mode Par séances : rattrapage sans écart ; le rattrapage réalisé compte pour le passage au palier suivant", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    await service(null).saveMatrix(routineId, { levels: [level(1, 0, "SESSION"), level(2, 2, "SESSION")].map((l) => ({ ...l, routineId })), parameters: [parameterOf(routineId)], values, nature: "SESSIONS" }, "2030-08-10T10:00:00.000Z");
    // Créneau du 11 manqué : le palier n'a pas avancé, rattrapage le 13 en P1, comme le palier du jour.
    const none = service(null);
    expect((await none.launchLevel({ routineId, occurrenceKey: "2030-08-11T08:00", rank: 1 }, "s-a", "2030-08-13T09:00:00.000Z"))?.levelId).toBe("L1");
    expect((await none.summary(routineId, "2030-08-13"))?.activeRank).toBe(1);
    // Séance du 12 et rattrapage du 11 réalisés le 13 : deux séances, passage à P2.
    // Palier appliqué à chaque exécution (A09 : comptage « à ce palier »), noté au lancement comme pour toute séance.
    for (const [id, key, startedAt] of [["x1", "2030-08-12T08:00", "2030-08-12T08:00:00.000Z"], ["x2", "2030-08-11T08:00", "2030-08-13T09:00:00.000Z"]] as const) {
      await services.executions.create(
        { id, origin: "SESSION", sessionId: "s-a", snapshotJson: "{}", snapshotVersion: 1, planVersion: 1, engineVersion: 1, state: { status: "RUNNING" } as unknown as EngineState, startedAt, clockWallMs: 0, occurrence: { routineId, occurrenceKey: key, rank: 1 } },
        [],
      );
      await services.repository.setExecutionLevel(id, "L1");
    }
    const done = service(null, [completed(routineId, "2030-08-12T08:00", "2030-08-12T08:00:00.000Z", "x1"), completed(routineId, "2030-08-11T08:00", "2030-08-13T09:00:00.000Z", "x2")]);
    expect((await done.summary(routineId, "2030-08-14"))?.activeRank).toBe(2);
  });

  // D-717 (Hermann, 26/12/2026) : « Routine avec paliers en mode N séances : une séance abandonnée compte pour le passage au palier
  // suivant. » [A09 : partiels et arrêtés exclus — remplacé.]
  it("D-717 : mode Par séances — séances abandonnée et partielle comptées pour le passage ; créneau en cours non compté", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    await service(null).saveMatrix(routineId, { levels: [level(1, 0, "SESSION"), level(2, 2, "SESSION")].map((l) => ({ ...l, routineId })), parameters: [parameterOf(routineId)], values, nature: "SESSIONS" }, "2030-08-10T10:00:00.000Z");
    const status = (key: string, id: string, businessStatus: OccurrenceExecution["businessStatus"]): OccurrenceExecution => ({ ...completed(routineId, key, `${key}:00.000Z`, id), businessStatus });
    for (const [id, key] of [["x1", "2030-08-11T08:00"], ["x2", "2030-08-12T08:00"]] as const) {
      await services.executions.create(
        { id, origin: "SESSION", sessionId: "s-a", snapshotJson: "{}", snapshotVersion: 1, planVersion: 1, engineVersion: 1, state: { status: "RUNNING" } as unknown as EngineState, startedAt: `${key}:00.000Z`, clockWallMs: 0, occurrence: { routineId, occurrenceKey: key, rank: 1 } },
        [],
      );
      await services.repository.setExecutionLevel(id, "L1");
    }
    const one = service(null, [status("2030-08-11T08:00", "x1", "INTERRUPTED"), status("2030-08-12T08:00", "x2", null)]);
    expect((await one.summary(routineId, "2030-08-14"))?.activeRank).toBe(1);
    const two = service(null, [status("2030-08-11T08:00", "x1", "INTERRUPTED"), status("2030-08-12T08:00", "x2", "PARTIAL")]);
    expect((await two.summary(routineId, "2030-08-14"))?.activeRank).toBe(2);
  });

  it("séance sans créneau : aucun palier (lancement hors planification, inchangé) ; créneau du jour : palier actif du jour", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    await services.levels.saveMatrix(routineId, { levels: [level(1, 0, "DAY"), level(2, 3, "DAY")].map((l) => ({ ...l, routineId })), parameters: [parameterOf(routineId)], values, nature: "DURATION" }, "2030-08-10T10:00:00.000Z");
    expect(await services.levels.launchLevel(null, "s-a", "2030-08-15T09:00:00.000Z")).toBeNull();
    expect((await services.levels.launchLevel({ routineId, occurrenceKey: "2030-08-15T08:00", rank: 1 }, "s-a", "2030-08-15T09:00:00.000Z"))?.levelId).toBe("L2");
  });
});

describe("D-705 — mode Par phase : une phase de départ par palier", () => {
  // Phase A du 5 au 11, phase B du 12 au 18 ; routine à partir du 5.
  const setting = { periodMode: "ROLLING" as const, periodDays: 7, prescribedDays: 14, rests: [], phases: [{ id: "a", periods: 1, adjustDays: 0, name: "A" }, { id: "b", periods: 1, adjustDays: 0, name: "B" }] };
  const calendar: CalendarVersion[] = [{ effectiveFrom: "2030-08-05", anchorDate: "2030-08-05", setting }];
  const values = new Map([["L1", new Map([["p1", 4]])], ["L2", new Map([["p1", 5]])]]);
  const parameterOf = (routineId: string) => ({ id: "p1", routineId, sessionId: "s-a", elementId: "A", parameterKey: "SERIES_COUNT", addedOn: "2030-08-06", lastReference: 3, position: 1 });
  function service() {
    const routines = new SqliteRoutineRepository(database);
    return new RoutineLevelService({
      levels: new SqliteRoutineLevelRepository(database),
      transaction: sqliteLevelTransaction(database),
      routine: (id) => routines.get(id),
      calendarVersions: async () => calendar,
      occurrenceExecutions: async () => [],
    });
  }

  it("P1 sur une phase ultérieure : séances de référence avant, P1 au début de sa phase ; phase enregistrée par palier", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    const levels = service();
    await levels.saveMatrix(routineId, { levels: [{ ...level(1, null, null), routineId, startPhaseId: "b" }], parameters: [parameterOf(routineId)], values, nature: "PHASE_TRANSITION" }, "2030-08-06T10:00:00.000Z");
    expect((await levels.summary(routineId, "2030-08-08"))?.activeRank).toBeNull();
    expect(await levels.launchLevel({ routineId, occurrenceKey: "2030-08-08T08:00", rank: 1 }, "s-a", "2030-08-08T09:00:00.000Z")).toBeNull();
    expect((await levels.summary(routineId, "2030-08-12"))?.activeRank).toBe(1);
    expect((await levels.launchLevel({ routineId, occurrenceKey: "2030-08-12T08:00", rank: 1 }, "s-a", "2030-08-12T09:00:00.000Z"))?.levelId).toBe("L1");
    expect(await database.getAllAsync("SELECT id, phase_id FROM routine_levels ORDER BY position")).toEqual([{ id: "L1", phase_id: "b" }]);
  });

  it("paliers sans phase au premier enregistrement : une phase chacun dans l'ordre, au-delà « Non atteint »", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    await service().saveMatrix(routineId, { levels: [level(1, null, null), level(2, null, null), level(3, null, null)].map((l) => ({ ...l, routineId })), parameters: [parameterOf(routineId)], values, nature: "PHASE_TRANSITION" }, "2030-08-06T10:00:00.000Z");
    expect(await database.getAllAsync("SELECT id, phase_id FROM routine_levels ORDER BY position")).toEqual([{ id: "L1", phase_id: "a" }, { id: "L2", phase_id: "b" }, { id: "L3", phase_id: null }]);
  });

  it("migration 067 : routines « Au début de chaque phase » — une phase par palier dans l'ordre, au-delà « Non atteint » ; idempotente", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    const programId = (await new SqliteRoutineRepository(database).get(routineId))!.programId!;
    await database.runAsync("UPDATE program_calendar_versions SET setting_json = ?, effective_from = '2030-08-05', anchor_date = '2030-08-05' WHERE program_id = ?", [serializeCalendarSetting(setting), programId]);
    await service().saveMatrix(routineId, { levels: [level(1, null, null), level(2, null, null), level(3, null, null)].map((l) => ({ ...l, routineId })), parameters: [parameterOf(routineId)], values, nature: "PHASE_TRANSITION" }, "2030-08-06T10:00:00.000Z");
    // Base d'avant D-705 : aucune phase enregistrée.
    await database.runAsync("UPDATE routine_levels SET phase_id = NULL");
    await database.execAsync("PRAGMA user_version = 66");
    await migrateDatabase(database);
    expect((await database.getFirstAsync<{ user_version: number }>("PRAGMA user_version"))?.user_version).toBe(83);
    expect(await database.getAllAsync("SELECT id, phase_id FROM routine_levels ORDER BY position")).toEqual([{ id: "L1", phase_id: "a" }, { id: "L2", phase_id: "b" }, { id: "L3", phase_id: null }]);
    await database.execAsync("PRAGMA user_version = 66");
    await migrateDatabase(database);
    expect(await database.getAllAsync("SELECT id, phase_id FROM routine_levels ORDER BY position")).toEqual([{ id: "L1", phase_id: "a" }, { id: "L2", phase_id: "b" }, { id: "L3", phase_id: null }]);
  });
});

describe("D-708 — chaque palier porte ce qui le déclenche (Hermann, 18/12/2026)", () => {
  it("P1 à 2 semaines : la référence s'exécute d'abord, P1 commence 14 jours après le début, puis P2 après 3 jours dans P1", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    await services.levels.saveMatrix(routineId, { levels: [level(1, 2, "WEEK"), level(2, 3, "DAY")].map((l) => ({ ...l, routineId })), parameters: [], values: new Map(), nature: "DURATION" }, "2030-08-10T10:00:00.000Z");
    // Le passage START marque le début de la référence.
    expect((await services.repository.load(routineId)).passages.map((p) => [p.levelId, p.effectiveOn, p.origin])).toEqual([["L1", "2030-08-10", "START"]]);
    const during = await services.levels.view(routineId, "2030-08-23");
    expect([during?.activeLevel, during?.derivation.passages, during?.state.passages]).toEqual([null, [], []]);
    const after = await services.levels.view(routineId, "2030-08-28");
    expect(after?.derivation.passages.map((p) => [p.levelId, p.effectiveOn])).toEqual([["L1", "2030-08-24"], ["L2", "2030-08-27"]]);
    // Consolidé : le passage START de P1 devient son déclenchement (une ligne par palier), P2 enregistré ; aucun nouveau START.
    await services.levels.consolidate(routineId, "2030-08-28T09:00:00.000Z");
    await services.levels.saveMatrix(routineId, { levels: [level(1, 2, "WEEK"), level(2, 3, "DAY")].map((l) => ({ ...l, routineId })), parameters: [], values: new Map(), nature: "DURATION" }, "2030-08-28T10:00:00.000Z");
    expect((await services.repository.load(routineId)).passages.map((p) => [p.levelId, p.effectiveOn, p.origin])).toEqual([
      ["L1", "2030-08-24", "RULE"],
      ["L2", "2030-08-27", "RULE"],
    ]);
    expect((await services.levels.view(routineId, "2030-08-28"))?.activeLevel?.id).toBe("L2");
  });

  it("P1 à 0 : enregistré sans valeur (contrainte ≥ 1 conservée), relu 0, actif dès le début", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    await services.levels.saveMatrix(routineId, { levels: [level(1, 0, "SESSION"), level(2, 8, "SESSION")].map((l) => ({ ...l, routineId })), parameters: [], values: new Map(), nature: "SESSIONS" }, "2030-08-10T10:00:00.000Z");
    expect(await database.getAllAsync("SELECT id, pass_value FROM routine_levels ORDER BY position")).toEqual([{ id: "L1", pass_value: null }, { id: "L2", pass_value: 8 }]);
    expect((await services.repository.load(routineId)).levels.map((l) => l.passValue)).toEqual([0, 8]);
    expect((await services.levels.view(routineId, "2030-08-10"))?.activeLevel?.id).toBe("L1");
  });

  it("migration 068 : la durée de chaque palier devient le déclenchement du suivant, P1 à 0, la valeur du dernier disparaît", async () => {
    const services = build(database);
    const routineId = await attachedRoutine(services);
    await services.levels.saveMatrix(routineId, { levels: [level(1, 0, "DAY"), level(2, 3, "DAY"), level(3, 3, "DAY")].map((l) => ({ ...l, routineId })), parameters: [], values: new Map(), nature: "DURATION" }, "2030-08-10T10:00:00.000Z");
    // Base d'avant D-708 : durée de chaque palier (P1 5 j, P2 2 sem., P3 4 j).
    await database.runAsync("UPDATE routine_levels SET pass_value = 5, pass_unit = 'DAY' WHERE id = 'L1'");
    await database.runAsync("UPDATE routine_levels SET pass_value = 2, pass_unit = 'WEEK' WHERE id = 'L2'");
    await database.runAsync("UPDATE routine_levels SET pass_value = 4, pass_unit = 'DAY' WHERE id = 'L3'");
    await database.execAsync("PRAGMA user_version = 67");
    await migrateDatabase(database);
    expect((await database.getFirstAsync<{ user_version: number }>("PRAGMA user_version"))?.user_version).toBe(83);
    expect(await database.getAllAsync("SELECT id, pass_value, pass_unit FROM routine_levels ORDER BY position")).toEqual([
      { id: "L1", pass_value: null, pass_unit: "DAY" },
      { id: "L2", pass_value: 5, pass_unit: "DAY" },
      { id: "L3", pass_value: 2, pass_unit: "WEEK" },
    ]);
    // Même comportement qu'avant : P2 le 15, P3 quatorze jours plus tard.
    expect((await services.levels.view(routineId, "2030-08-30"))?.derivation.passages.map((p) => [p.levelId, p.effectiveOn])).toEqual([["L2", "2030-08-15"], ["L3", "2030-08-29"]]);
  });
});

describe("D-715 — paliers pour toute routine, avec ou sans programme", () => {
  // Hermann, 26/12/2026 : « Routine sans programme : modes de déclenchement N séances, temps passé et Manuel » ; « Rattachement ultérieur
  // à un programme : les paliers sont conservés, et « Au début de chaque phase » devient disponible pour les paliers à venir ».
  const setting = { periodMode: "ROLLING" as const, periodDays: 7, prescribedDays: 14, rests: [], phases: [{ id: "a", periods: 1, adjustDays: 0, name: "A" }, { id: "b", periods: 1, adjustDays: 0, name: "B" }] };

  it("routine sans programme : 2 paliers en N séances, sans « Au début de chaque phase » ; rattachée : paliers conservés, mode proposé", async () => {
    const services = build(database);
    const routine = await createRoutineBeforeStart(services.planning, routineDraft());
    if (routine.status !== "SAVED") throw new Error("routine");
    const routineId = routine.routine.id;
    await services.levels.saveMatrix(routineId, { levels: [level(1, 0, "SESSION"), level(2, 3, "SESSION")].map((l) => ({ ...l, routineId })), parameters: [], values: new Map(), nature: "SESSIONS" }, "2030-08-10T10:00:00.000Z");
    const before = await services.levels.editor(routineId, "2030-08-10");
    expect(before?.hasPhases).toBe(false);
    expect(natureChoices(before!.hasPhases)).toEqual(["MANUAL", "DURATION", "SESSIONS"]);
    expect([before?.view.state.levels.map((l) => l.id), before?.view.nature]).toEqual([["L1", "L2"], "SESSIONS"]);

    const program = await services.programs.createProgram(programDraft());
    if (program.status !== "SAVED") throw new Error(program.status);
    await database.runAsync("UPDATE program_calendar_versions SET setting_json = ?, effective_from = '2030-08-05', anchor_date = '2030-08-05' WHERE program_id = ?", [serializeCalendarSetting(setting), program.program.id]);
    await services.programs.attachRoutine(routineId, program.program.id);
    const after = await services.levels.editor(routineId, "2030-08-10");
    expect([after?.view.state.levels.map((l) => l.id), after?.view.nature]).toEqual([["L1", "L2"], "SESSIONS"]);
    expect(after?.hasPhases).toBe(true);
    expect(natureChoices(after!.hasPhases)).toContain("PHASE_TRANSITION");
  });
});
