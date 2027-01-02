import { PROGRAM_END, PROGRAM_START } from "@/domain/programs/programMilestones";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import type { EngineState } from "@/domain/execution/kernel";
import { EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import type { ProgramDraft } from "@/domain/programs/Program";
import { PlanningService } from "@/features/planning/PlanningService";
import { createRoutineBeforeStart } from "@/features/planning/testing/createRoutineBeforeStart";
import { outsideSidesMessage } from "@/features/programs/OutsidePeriodDialog";
import { ProgramService } from "@/features/programs/ProgramService";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Lot 2 des programmes (11/12/2026) — bornage strict des routines (D-635 ; D-669 A11 ; matrice B01 à B24 de
 * `docs/KODJO-Programme-bornage-routines-2026-12-10.md`) : bornes liées, période raccourcie, routines qui débordent déjà (A-E3),
 * protection du passé. Une suite verte ne remplace pas la recette sur iPhone.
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


async function setup(programPatch: Partial<ProgramDraft> = {}, routinePatch: Partial<RoutineDraft> = {}) {
  const created = await programs.createProgram(programDraft(programPatch));
  if (created.status !== "SAVED") throw new Error(created.status);
  const routine = await createRoutineBeforeStart(planning, routineDraft({ programId: created.program.id, ...routinePatch }));
  if (routine.status !== "SAVED") throw new Error("routine");
  return { program: created.program, routineId: routine.routine.id };
}

/** Coche de la modale : période du brouillon, routines du programme ajustées (confirmation donnée). */
async function save(programId: string, patch: Partial<ProgramDraft>, attach: readonly string[] = []) {
  const result = await programs.commitEdit({ programId, draft: programDraft(patch), attach, adjust: true, fingerprint: null });
  if (result.status !== "SAVED") throw new Error(result.status);
  return result;
}

const dates = async (routineId: string) =>
  (await planning.rangeOccurrences("2030-07-01", "2030-12-31", () => true)).filter((item) => item.routineId === routineId).map((item) => item.date);

/**
 * D-698 (Hermann, 15/12/2026) : seule une échéance explicite fait suivre le programme. [D-635, bornes liées par égalité de dates
 * (B09, B12, B19) — remplacé : « une fin qui suit le programme parce qu'elle tombe par hasard le même jour devient une règle cachée
 * et ambiguë ».]
 */
describe("échéances du programme (D-698 ; remplace les bornes liées D-635)", () => {
  const END = { endMilestone: PROGRAM_END };

  it("fin « Fin du programme » : suit la fin retardée, sans créneau retiré", async () => {
    const { program, routineId } = await setup({}, END);
    const result = await save(program.id, { endDate: "2030-09-15" });
    expect(result.removed).toBe(0);
    expect((await planning.getRoutine(routineId))?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-09-15" });
    expect((await planning.getRoutine(routineId))?.endMilestone).toEqual(PROGRAM_END);
    expect((await dates(routineId)).at(-1)).toBe("2030-09-15");
  });

  it("fin « À une date » égale à la fin du programme : ne suit plus (aucune règle implicite)", async () => {
    const { program, routineId } = await setup();
    await save(program.id, { endDate: "2030-09-15" });
    expect((await planning.getRoutine(routineId))?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-31" });
  });

  it("« pendant N » à l'échéance « Fin du programme » : devient « jusqu'au » la nouvelle fin", async () => {
    const { program, routineId } = await setup({}, { startDate: "2030-08-05", repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "FOR", count: 27 } }, ...END });
    await save(program.id, { endDate: "2030-09-05" });
    expect((await planning.getRoutine(routineId))?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-09-05" });
  });

  it("début « Début du programme » : suit le début avancé, jamais avant aujourd'hui (aucune occurrence passée créée)", async () => {
    const { program, routineId } = await setup({ startDate: "2030-08-15" }, { startDate: "2030-08-15", startMilestone: PROGRAM_START });
    await save(program.id, { startDate: "2030-08-12" });
    expect((await planning.getRoutine(routineId))?.startDate).toBe("2030-08-12");
    await save(program.id, { startDate: "2030-08-01" });
    // Aujourd'hui : 10 août.
    expect((await planning.getRoutine(routineId))?.startDate).toBe("2030-08-10");
    expect((await dates(routineId))[0]).toBe("2030-08-10");
  });

  it("début « À une date » égal au début du programme : ne suit plus", async () => {
    const { program, routineId } = await setup({ startDate: "2030-08-15" }, { startDate: "2030-08-15" });
    await save(program.id, { startDate: "2030-08-12" });
    expect((await planning.getRoutine(routineId))?.startDate).toBe("2030-08-15");
  });

  // [Détachement par « Retirer » (`commitEdit.detach`) — supprimé le 02/01/2027 (Hermann) ; reste le programme changé pour « Aucun » dans
  // Planifier (`detachRoutine`).]
  it("détachement : les échéances deviennent des dates (date calculée gardée)", async () => {
    const { routineId } = await setup({}, END);
    await programs.detachRoutine(routineId);
    const routine = await planning.getRoutine(routineId);
    expect(routine?.programId ?? null).toBeNull();
    expect(routine?.endMilestone ?? null).toBeNull();
    expect(routine?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-31" });
  });
});

describe("période raccourcie (B10, B11, O1) et protection du passé (B17, B18)", () => {
  it("B11 : fin avancée — décompte confirmé, bornes ramenées, créneaux retirés", async () => {
    const { program, routineId } = await setup();
    const before = { start: program.startDate, end: program.endDate };
    expect(await programs.periodAdjustment([routineId], before, { start: "2030-08-01", end: "2030-08-20" })).toEqual({ count: 11, shortened: true });
    const result = await save(program.id, { endDate: "2030-08-20" });
    expect(result.removed).toBe(11);
    expect((await planning.getRoutine(routineId))?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-20" });
    expect(refreshes).toBeGreaterThanOrEqual(1);
  });

  it("B10 : début retardé — créneaux à venir d'avant le nouveau début retirés ; séance réalisée intacte (D-567 : début inchangé)", async () => {
    const { program, routineId } = await setup();
    await launch(routineId, "2030-08-05T08:00", "exec-05");
    // À venir avant le 15 : 11 à 14 août (le 10 à 8 h est passé à midi).
    expect(await programs.periodAdjustment([routineId], { start: program.startDate, end: program.endDate }, { start: "2030-08-15", end: "2030-08-31" })).toEqual({
      count: 4,
      shortened: true,
    });
    const result = await save(program.id, { startDate: "2030-08-15" });
    expect(result.removed).toBe(4);
    const kept = await dates(routineId);
    expect(kept).toContain("2030-08-05");
    expect(kept).not.toContain("2030-08-11");
    expect(kept).toContain("2030-08-15");
  });

  it("B18 : une occurrence commencée hors de la nouvelle période reste telle quelle ; elle n'est pas comptée", async () => {
    const { program, routineId } = await setup();
    await launch(routineId, "2030-08-25T08:00", "exec-25");
    expect((await programs.periodAdjustment([routineId], { start: program.startDate, end: program.endDate }, { start: "2030-08-01", end: "2030-08-20" })).count).toBe(10);
    const result = await save(program.id, { endDate: "2030-08-20" });
    expect(result.removed).toBe(10);
    expect(await dates(routineId)).toContain("2030-08-25");
  });

  it("aucun changement de période : rien à confirmer", async () => {
    const { program, routineId } = await setup();
    expect(await programs.periodAdjustment([routineId], { start: program.startDate, end: program.endDate }, { start: program.startDate, end: program.endDate })).toEqual({
      count: 0,
      shortened: false,
    });
  });
});

describe("rattachement et routines qui débordent déjà (B02 à B05, B04, A-E3)", () => {
  it("B04 : décomptes séparés avant le début et après la fin", async () => {
    const created = await programs.createProgram(programDraft({ startDate: "2030-08-15" }));
    if (created.status !== "SAVED") throw new Error(created.status);
    const free = await createRoutineBeforeStart(planning, routineDraft({ repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: "2030-09-05" } } }));
    if (free.status !== "SAVED") throw new Error("routine");
    const [choice] = await programs.attachChoices({ start: "2030-08-15", end: "2030-08-31" }, new Set(), new Set());
    expect(choice?.period).toEqual({ inside: 17, outside: 9, before: 4, unstartedInside: 17 });
    expect(outsideSidesMessage(4, 5)).toBe("4 avant le début, 5 après la fin");
    expect(outsideSidesMessage(0, 5)).toBe("");
    // B05 : « Ajuster les dates » puis la coche — bornes ramenées des deux côtés, 9 créneaux retirés.
    const result = await save(created.program.id, { startDate: "2030-08-15" }, [free.routine.id]);
    expect(result.removed).toBe(9);
    const routine = await planning.getRoutine(free.routine.id);
    expect(routine?.programId).toBe(created.program.id);
    expect(routine?.startDate).toBe("2030-08-15");
    expect(routine?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-31" });
  });

  it("A-E3 : une routine qui déborde déjà n'est pas modifiée sans confirmation ; « Ajuster les dates » à la modification suivante", async () => {
    const created = await programs.createProgram(programDraft());
    if (created.status !== "SAVED") throw new Error(created.status);
    const legacy = await createRoutineBeforeStart(planning, routineDraft({ repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: "2030-09-10" } } }));
    if (legacy.status !== "SAVED") throw new Error("routine");
    // Rattachement d'avant le bornage strict.
    await programs.attachRoutine(legacy.routine.id, created.program.id);
    const period = { start: created.program.startDate, end: created.program.endDate };
    expect(await programs.periodAdjustment([legacy.routine.id], period, period)).toEqual({ count: 10, shortened: false });
    // Enregistrement sans confirmation (`updateProgram`) : rien n'est retiré.
    await programs.updateProgram(created.program.id, programDraft({ name: "Renommé" }));
    expect((await planning.getRoutine(legacy.routine.id))?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-09-10" });
    const result = await save(created.program.id, { name: "Renommé" });
    expect(result.removed).toBe(10);
    expect((await planning.getRoutine(legacy.routine.id))?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-31" });
  });
});
