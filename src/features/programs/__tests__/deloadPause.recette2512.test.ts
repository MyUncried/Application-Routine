import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import { EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import { deloadSetting } from "@/domain/programs/programFormats";
import { PROGRAM_END } from "@/domain/programs/programMilestones";
import { newProgramSetting } from "@/domain/programs/ProgramStructure";
import { PlanningService } from "@/features/planning/PlanningService";
import { ProgramService } from "@/features/programs/ProgramService";
import { RoutineLevelService } from "@/features/programs/RoutineLevelService";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineLevelRepository, sqliteLevelTransaction } from "@/infrastructure/database/repositories/SqliteRoutineLevelRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Recette du 25/12/2026, point J (Hermann : « Programme cycle, semaine allégée en Pause : des séances restent planifiées sur les semaines
 * allégées, visibles sur les différentes vues et dans l'agenda. ») — règle D-711 : « Pause : aucun créneau ». En base réelle.
 */

const START = "2030-08-12"; // lundi ; 3 cycles de 3 + 1 semaines : fin le 3 novembre
const names = { load: (n: number) => `Charge ${n}`, deload: (n: number) => `Allégée ${n}` };
const setting = deloadSetting(newProgramSetting(28), 3, 3, names, (index) => `ph${index}`);
const session = { ...structuredSession({ elements: [{ kind: "EXERCISE", exercise: exerciseActivity("a", repetitionParameters(10, 4, 60)) }], stopPoints: [] }, { name: "Force" }), id: "s-a" };

let clock = new Date(2030, 7, 10, 12, 0);
let ids = 0;
let database: NodeSqliteDatabase;

function build() {
  const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(database);
  const routines = new SqliteRoutineRepository(database);
  const programRepository = new SqliteProgramRepository(database);
  const planning = new PlanningService({
    repository: routines,
    newId: () => `id-${++ids}`,
    now: () => clock,
    occurrenceExecutions: () => occurrenceExecutions.list(),
    reminders: { refresh: async () => undefined, ensurePermission: async () => true, isPermitted: async () => true },
  });
  const levels = new RoutineLevelService({
    levels: new SqliteRoutineLevelRepository(database),
    transaction: sqliteLevelTransaction(database),
    routine: (id) => routines.get(id),
    calendarVersions: (id) => programRepository.calendarVersions(id),
    occurrenceExecutions: () => occurrenceExecutions.list(),
    loadSession: async (id) => (id === "s-a" ? session : null),
  });
  const programs = new ProgramService({ repository: programRepository, planning, transaction: sqliteProgramTransaction(database), levels, newId: () => `p-${++ids}`, now: () => clock });
  return { planning, programs, levels, repository: new SqliteRoutineLevelRepository(database), programRepository };
}

async function cycleProgram(services: ReturnType<typeof build>) {
  const saved = await services.programs.commitEdit({
    programId: null,
    draft: { name: "Force", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false },
    attach: [],
    adjust: false,
    fingerprint: null,
    setting,
  });
  if (saved.status !== "SAVED") throw new Error(saved.status);
  return saved.program;
}

const draft = (programId: string, startDate: string, patch: Partial<RoutineDraft> = {}): RoutineDraft => ({
  name: "Force",
  startDate,
  time: "08:00",
  repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2030-11-03" } },
  entries: [{ id: "e-a", sessionId: "s-a", frequency: EVERY_TIME }],
  reminderMinutes: null,
  programId,
  deload: [{ from: startDate, mode: 50 }],
  endMilestone: PROGRAM_END,
  ...patch,
});

beforeEach(async () => {
  ids = 0;
  clock = new Date(2030, 7, 10, 12, 0);
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
});
afterEach(() => database.close());

describe("Recette du 25/12/2026, point J — semaines allégées « Aucune séance » (D-711, « Pause : aucun créneau »)", () => {
  const deloadDay = (routine: { programDeloadDays?: readonly string[] } | null, date: string) => routine?.programDeloadDays?.includes(date) === true;

  it("routine planifiée « Aucune séance », puis modifiée : aucun créneau sur les semaines allégées", async () => {
    const services = build();
    const program = await cycleProgram(services);
    const created = await services.planning.createRoutine(draft(program.id, START, { deload: [{ from: START, mode: "PAUSE" }] }));
    if (created.status !== "SAVED") throw new Error("routine");
    await services.levels.createCycleLevels(created.routine.id, clock.toISOString());
    const routine = await services.planning.getRoutine(created.routine.id);
    const dates = (await services.planning.rangeOccurrences("2030-08-01", "2030-12-01", () => true)).map((occurrence) => occurrence.date);
    expect(dates.length).toBeGreaterThan(0);
    expect(dates.filter((date) => deloadDay(routine, date))).toEqual([]);
  });

  it("programme enregistré sans ses phases : les créneaux ignorent les semaines allégées (cause), corrigé dès que les phases sont enregistrées", async () => {
    const services = build();
    const bare = await services.programs.createProgram({ name: "Force", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false });
    if (bare.status !== "SAVED") throw new Error(bare.status);
    const created = await services.planning.createRoutine(draft(bare.program.id, START, { deload: [{ from: "2030-08-10", mode: "PAUSE" }] }));
    if (created.status !== "SAVED") throw new Error("routine");
    // Sans les phases, aucune semaine allégée n'est connue : un créneau tombe le lundi 2 septembre (Allégée 1).
    expect((await services.planning.getRoutine(created.routine.id))?.programDeloadDays).toBeUndefined();
    expect((await services.planning.rangeOccurrences("2030-09-02", "2030-09-08", () => true)).map((occurrence) => occurrence.date)).toEqual(["2030-09-02", "2030-09-05"]);
    const saved = await services.programs.commitEdit({
      programId: bare.program.id,
      draft: { name: "Force", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false },
      attach: [],
      adjust: true,
      fingerprint: null,
      setting,
    });
    expect(saved.status).toBe("SAVED");
    const routine = await services.planning.getRoutine(created.routine.id);
    const dates = (await services.planning.rangeOccurrences("2030-08-01", "2030-12-01", () => true)).map((occurrence) => occurrence.date);
    expect(dates.filter((date) => deloadDay(routine, date))).toEqual([]);
  });
});
