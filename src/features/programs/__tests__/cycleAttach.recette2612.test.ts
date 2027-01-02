import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import { EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import { cycleAttachedRoutine, programMilestoneCalendar } from "@/domain/planning/routineMilestones";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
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
 * Recette du 26/12/2026 (Hermann) — b : « Programme existant en cycle, rattacher une routine existante : il n'y a pas de période allégée
 * sur la frise ni de pause. Changer le paramètre dans la routine ne change rien. » ; J : « Programme cycle, semaine allégée en Pause : des
 * séances restent planifiées sur les semaines allégées ». Règle D-711 : « Semaines allégées (Séries −50 % par défaut) » ; « Pause : aucun
 * créneau ». En base réelle.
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


const existing = (startDate: string): RoutineDraft => ({ ...draft("", startDate), programId: null, deload: undefined, endMilestone: null, repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2030-09-30" } } });

async function attach(services: ReturnType<typeof build>, programId: string, routineId: string, routines: Parameters<ProgramService["commitEdit"]>[0]["routines"] = []) {
  const saved = await services.programs.commitEdit({
    programId,
    draft: { name: "Force", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false },
    attach: [routineId],
    adjust: false,
    fingerprint: null,
    setting,
    routines,
  });
  if (saved.status !== "SAVED") throw new Error(saved.status);
}

describe("Recette du 26/12/2026, b et J — routine existante rattachée à un programme en cycles (D-711)", () => {
  const deloadDay = (routine: { programDeloadDays?: readonly string[] } | null, date: string) => routine?.programDeloadDays?.includes(date) === true;

  it("aperçu (frise) : la routine rattachée prend « Séries −50 % » par défaut ; un réglage existant est gardé", () => {
    const calendar = programMilestoneCalendar(computeProgramCalendar([{ effectiveFrom: START, anchorDate: START, setting }]), START);
    const routine = { id: "r", name: "Force", startDate: "2030-08-12", time: "08:00", repetition: existing(START).repetition, entries: [], exclusions: [], reminderMinutes: null, programId: "p", createdAt: "", updatedAt: "" };
    expect(cycleAttachedRoutine(routine, "ph0", calendar, "2030-08-10").deload).toEqual([{ from: "2030-08-10", mode: 50 }]);
    expect(cycleAttachedRoutine({ ...routine, deload: [{ from: "2030-08-01", mode: "PAUSE" }] }, "ph0", calendar, "2030-08-10").deload).toEqual([{ from: "2030-08-01", mode: "PAUSE" }]);
  });

  it("rattachée sans modification : enregistrée avec « Séries −50 % » (semaines allégées connues, séances réduites, non retirées)", async () => {
    const services = build();
    const program = await cycleProgram(services);
    const created = await services.planning.createRoutine(existing(START));
    if (created.status !== "SAVED") throw new Error("routine");
    await attach(services, program.id, created.routine.id);
    const routine = await services.planning.getRoutine(created.routine.id);
    expect(routine?.deload).toEqual([{ from: "2030-08-10", mode: 50 }]);
    expect(routine?.programDeloadDays?.includes("2030-09-02")).toBe(true);
  });

  it("rattachée puis réglée « Aucune séance » dans sa planification (brouillon) : aucun créneau sur les semaines allégées", async () => {
    const services = build();
    const program = await cycleProgram(services);
    const created = await services.planning.createRoutine(existing(START));
    if (created.status !== "SAVED") throw new Error("routine");
    const changed = { ...existing(START), programId: program.id, endMilestone: PROGRAM_END, deload: [{ from: "2030-08-10", mode: "PAUSE" as const }] };
    const preview = await services.planning.previewUpdate(created.routine.id, changed);
    if (preview.status !== "SAVED") throw new Error("aperçu");
    await attach(services, program.id, created.routine.id, [{ routineId: created.routine.id, isNew: false, draft: changed, levels: null, keptCollisions: [] }]);
    const routine = await services.planning.getRoutine(created.routine.id);
    expect(routine?.deload).toEqual([{ from: "2030-08-10", mode: "PAUSE" }]);
    const dates = (await services.planning.rangeOccurrences("2030-08-01", "2030-12-01", () => true)).map((occurrence) => occurrence.date);
    expect(dates.length).toBeGreaterThan(0);
    expect(dates.filter((date) => deloadDay(routine, date))).toEqual([]);
  });
});
