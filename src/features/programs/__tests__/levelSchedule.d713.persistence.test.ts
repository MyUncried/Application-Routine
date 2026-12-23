import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { routineOccurrences } from "@/domain/planning/occurrences";
import type { OccurrenceExecution } from "@/domain/planning/occurrenceExecutions";
import { EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import type { RoutineLevel } from "@/domain/planning/routineLevels";
import type { CalendarVersion } from "@/domain/programs/ProgramStructure";
import { PlanningService } from "@/features/planning/PlanningService";
import { createRoutineBeforeStart } from "@/features/planning/testing/createRoutineBeforeStart";
import { ProgramService } from "@/features/programs/ProgramService";
import { RoutineLevelService } from "@/features/programs/RoutineLevelService";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import type { EngineState } from "@/domain/execution/kernel";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineLevelRepository, sqliteLevelTransaction } from "@/infrastructure/database/repositories/SqliteRoutineLevelRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * D-713 (registre ch. 07 ; DSF-PROGRAMMES, complément du 21/12/2026), en base réelle : « les créneaux suivent la planification du palier
 * en vigueur » ; « Après un temps passé et Au début de chaque phase : posés d'avance » ; « Après N séances et Manuellement : recalculés
 * au passage » ; « les créneaux passés et réalisés ne changent pas ». Pas de recette iPhone pour la migration 073 (couverte ici).
 */
const NOW = new Date(2030, 7, 10, 12, 0); // samedi 10 août 2030

const routineDraft = (programId: string): RoutineDraft => ({
  name: "Genou",
  startDate: "2030-08-05", // lundi
  time: "08:00",
  repetition: { unit: "WEEK", every: 1, weekdays: [1, 3, 5], end: { kind: "UNTIL", date: "2030-08-31" } },
  entries: [{ id: "e-a", sessionId: "s-a", frequency: EVERY_TIME }],
  reminderMinutes: null,
  programId,
});

const level = (routineId: string, position: number, passValue: number | null, passUnit: RoutineLevel["passUnit"], own: Partial<RoutineLevel> = {}): RoutineLevel => ({
  id: `L${position}`,
  routineId,
  position,
  name: null,
  passValue,
  passUnit,
  ...own,
});

let ids = 0;
let database: NodeSqliteDatabase;
let executions: OccurrenceExecution[] = [];

function build(calendar: readonly CalendarVersion[] | null = null) {
  const routines = new SqliteRoutineRepository(database);
  const programRepository = new SqliteProgramRepository(database);
  const planning = new PlanningService({
    repository: routines,
    newId: () => `id-${++ids}`,
    now: () => NOW,
    occurrenceExecutions: async () => executions,
    reminders: { refresh: async () => undefined, ensurePermission: async () => true, isPermitted: async () => true },
  });
  const levels = new RoutineLevelService({
    levels: new SqliteRoutineLevelRepository(database),
    transaction: sqliteLevelTransaction(database),
    routine: (id) => routines.get(id),
    calendarVersions: async (id) => calendar ?? programRepository.calendarVersions(id),
    occurrenceExecutions: async () => executions,
  });
  const programs = new ProgramService({ repository: programRepository, planning, transaction: sqliteProgramTransaction(database), levels, newId: () => `p-${++ids}`, now: () => NOW });
  return { planning, programs, levels, repository: new SqliteRoutineLevelRepository(database), executions: new SqliteExecutionRepository(database) };
}

async function routine(services: ReturnType<typeof build>) {
  const program = await services.programs.createProgram({ name: "Rééducation", objective: "", startDate: "2030-08-01", endDate: "2030-08-31", painTracking: false });
  if (program.status !== "SAVED") throw new Error(program.status);
  const created = await createRoutineBeforeStart(services.planning, routineDraft(program.program.id));
  if (created.status !== "SAVED") throw new Error("routine");
  return created.routine.id;
}

const dates = async (services: ReturnType<typeof build>, routineId: string) => routineOccurrences((await services.planning.getRoutine(routineId))!).map((occurrence) => occurrence.date);
const completed = (routineId: string, date: string, id: string): OccurrenceExecution => ({ routineId, occurrenceKey: `${date}T08:00`, rank: 1, executionId: id, startedAt: `${date}T09:00:00.000Z`, businessStatus: "COMPLETED" });

const MON_WED_FRI = ["2030-08-05", "2030-08-07", "2030-08-09", "2030-08-12", "2030-08-14", "2030-08-16"];

beforeEach(async () => {
  ids = 0;
  executions = [];
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
});
afterEach(() => database.close());

describe("D-713 — créneaux selon le palier en vigueur", () => {
  it("Après un temps passé : posés d'avance ; palier sans valeur propre : Réf. ; modification du palier actif : à partir d'aujourd'hui, passé inchangé", async () => {
    const services = build();
    const routineId = await routine(services);
    const before = await dates(services, routineId);
    await services.levels.saveMatrix(
      routineId,
      { levels: [level(routineId, 1, 0, "DAY"), level(routineId, 2, 7, "DAY", { weekdays: [2, 4] })], parameters: [], values: new Map(), nature: "DURATION" },
      "2030-08-10T10:00:00.000Z",
    );
    // P1 (Réf.) à partir du 10, P2 (mardi, jeudi) à partir du 17, posé d'avance.
    expect(await services.repository.schedule(routineId)).toEqual([{ from: "2030-08-17", weekdays: [2, 4] }]);
    const posed = await dates(services, routineId);
    expect(posed.filter((date) => date < "2030-08-17")).toEqual(before.filter((date) => date < "2030-08-17"));
    expect(posed.filter((date) => date >= "2030-08-17")).toEqual(["2030-08-20", "2030-08-22", "2030-08-27", "2030-08-29"]);

    // Le 20, P2 actif passe au mercredi : la tranche du 17 au 19 reste, le mercredi s'applique à partir du 20.
    const state = await services.repository.load(routineId);
    await services.levels.saveMatrix(
      routineId,
      { levels: state.levels.map((saved) => (saved.id === "L2" ? { ...saved, weekdays: [3] } : saved)), parameters: [], values: new Map(), nature: "DURATION" },
      "2030-08-20T10:00:00.000Z",
    );
    expect(await services.repository.schedule(routineId)).toEqual([{ from: "2030-08-17", weekdays: [2, 4] }, { from: "2030-08-20", weekdays: [3] }]);
    const changed = await dates(services, routineId);
    expect(changed.filter((date) => date < "2030-08-20")).toEqual(posed.filter((date) => date < "2030-08-20"));
    expect(changed.filter((date) => date >= "2030-08-20")).toEqual(["2030-08-21", "2030-08-28"]);
  });

  it("Après N séances : rien d'avance ; recalculés au passage (fin de séance) ; passé et réalisé inchangés", async () => {
    const services = build();
    const routineId = await routine(services);
    await services.levels.saveMatrix(
      routineId,
      { levels: [level(routineId, 1, 0, "SESSION"), level(routineId, 2, 2, "SESSION", { repetition: { unit: "DAY", every: 3 } })], parameters: [], values: new Map(), nature: "SESSIONS" },
      "2030-08-10T10:00:00.000Z",
    );
    expect(await services.repository.schedule(routineId)).toEqual([]);
    // Deux séances de P1 réalisées (12 et 14) : P2 le 14, au passage.
    executions = [completed(routineId, "2030-08-12", "x1"), completed(routineId, "2030-08-14", "x2")];
    for (const done of executions) {
      await services.executions.create(
        {
          id: done.executionId,
          origin: "SESSION",
          sessionId: null,
          snapshotJson: "{}",
          snapshotVersion: 1,
          planVersion: 1,
          engineVersion: 1,
          state: { status: "RUNNING" } as unknown as EngineState,
          startedAt: done.startedAt,
          clockWallMs: 0,
          occurrence: { routineId, occurrenceKey: done.occurrenceKey, rank: 1 },
        },
        [],
      );
      await services.repository.setExecutionLevel(done.executionId, "L1");
    }
    await services.levels.consolidate(routineId, "2030-08-14T18:00:00.000Z");
    expect(await services.repository.schedule(routineId)).toEqual([{ from: "2030-08-14", unit: "DAY", every: 3 }]);
    const after = await dates(services, routineId);
    // Réalisés (12 et 14) et passés : inchangés ; tous les trois jours à partir du 14.
    expect(after.filter((date) => date <= "2030-08-14")).toEqual(MON_WED_FRI.slice(0, 5));
    expect(after.filter((date) => date > "2030-08-14")).toEqual(["2030-08-17", "2030-08-20", "2030-08-23", "2030-08-26", "2030-08-29"]);
  });

  it("Manuellement (D-710) : recalculés au passage manuel", async () => {
    const services = build();
    const routineId = await routine(services);
    await services.levels.saveMatrix(
      routineId,
      { levels: [level(routineId, 1, null, null), level(routineId, 2, null, null, { weekdays: [6] })], parameters: [], values: new Map(), nature: "MANUAL" },
      "2030-08-10T10:00:00.000Z",
    );
    expect(await services.repository.schedule(routineId)).toEqual([]);
    await services.levels.passManually(routineId, "2030-08-13T10:00:00.000Z");
    expect(await services.repository.schedule(routineId)).toEqual([{ from: "2030-08-13", weekdays: [6] }]);
    const after = await dates(services, routineId);
    expect(after.filter((date) => date < "2030-08-13")).toEqual(MON_WED_FRI.slice(0, 4));
    expect(after.filter((date) => date >= "2030-08-13")).toEqual(["2030-08-17", "2030-08-24", "2030-08-31"]);
  });

  it("Au début de chaque phase : posés d'avance au premier jour de la phase du palier", async () => {
    // Phase A du 5 au 18, phase B du 19 au 1er septembre.
    const calendar: CalendarVersion[] = [
      {
        effectiveFrom: "2030-08-05",
        anchorDate: "2030-08-05",
        setting: { periodMode: "ROLLING", periodDays: 14, prescribedDays: 28, rests: [], phases: [{ id: "a", periods: 1, adjustDays: 0, name: "A" }, { id: "b", periods: 1, adjustDays: 0, name: "B" }] },
      },
    ];
    const services = build(calendar);
    const routineId = await routine(services);
    await services.levels.saveMatrix(
      routineId,
      {
        levels: [level(routineId, 1, null, null, { startPhaseId: "a" }), level(routineId, 2, null, null, { startPhaseId: "b", repetition: { unit: "WEEK", every: 2 }, weekdays: [1] })],
        parameters: [],
        values: new Map(),
        nature: "PHASE_TRANSITION",
      },
      "2030-08-10T10:00:00.000Z",
    );
    expect(await services.repository.schedule(routineId)).toEqual([{ from: "2030-08-19", unit: "WEEK", every: 2, weekdays: [1] }]);
    const after = await dates(services, routineId);
    expect(after.filter((date) => date < "2030-08-19")).toEqual(MON_WED_FRI);
    expect(after.filter((date) => date >= "2030-08-19")).toEqual(["2030-08-19"]);
  });
});
