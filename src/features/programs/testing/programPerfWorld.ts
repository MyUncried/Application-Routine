import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { EngineState } from "@/domain/execution/kernel";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import { EVERY_TIME, type RoutineDraft, type Weekday } from "@/domain/planning/Routine";
import { deloadSetting } from "@/domain/programs/programFormats";
import { PROGRAM_END } from "@/domain/programs/programMilestones";
import { newProgramSetting } from "@/domain/programs/ProgramStructure";
import { PlanningService } from "@/features/planning/PlanningService";
import { createRoutineBeforeStart } from "@/features/planning/testing/createRoutineBeforeStart";
import { draftOf, matrixInput, startCycleSchema } from "@/features/programs/levelMatrixDraft";
import { ProgramService, type ProgramEdit } from "@/features/programs/ProgramService";
import { RoutineLevelService } from "@/features/programs/RoutineLevelService";
import type { Database } from "@/infrastructure/database/Database";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { SqliteExecutionFeedbackRepository } from "@/infrastructure/database/repositories/SqliteExecutionFeedbackRepository";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineLevelRepository, sqliteLevelTransaction } from "@/infrastructure/database/repositories/SqliteRoutineLevelRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Banc de mesure des écrans des programmes (règle permanente « Performance des listes », décision de Hermann du 27/12/2026) : base SQLite
 * réelle (`node:sqlite`), mêmes dépôts et services que l'iPhone, et compteur de requêtes (toutes connexions, transactions comprises).
 */

export type QueryStats = { queries: number; rows: number; readonly byKind: Map<string, number> };

/** Base qui compte chaque instruction envoyée (une instruction = 3 à 4 allers-retours natifs sur l'iPhone). */
export function countingDatabase(inner: Database, stats: QueryStats): Database {
  const note = (sql: string) => {
    stats.queries += 1;
    const key = sql.replace(/\s+/g, " ").trim().slice(0, 80);
    stats.byKind.set(key, (stats.byKind.get(key) ?? 0) + 1);
  };
  return {
    execAsync: (source) => (note(source), inner.execAsync(source)),
    runAsync: (source, parameters) => (note(source), inner.runAsync(source, parameters)),
    getFirstAsync: async <T>(source: string, parameters?: Parameters<Database["getFirstAsync"]>[1]) => {
      note(source);
      const row = await inner.getFirstAsync<T>(source, parameters);
      if (row !== null) stats.rows += 1;
      return row;
    },
    getAllAsync: async <T>(source: string, parameters?: Parameters<Database["getAllAsync"]>[1]) => {
      note(source);
      const rows = await inner.getAllAsync<T>(source, parameters);
      stats.rows += rows.length;
      return rows;
    },
    withExclusiveTransactionAsync: (task) => inner.withExclusiveTransactionAsync((transaction) => task(countingDatabase(transaction, stats))),
  };
}

export function newStats(): QueryStats {
  return { queries: 0, rows: 0, byKind: new Map() };
}

export function resetStats(stats: QueryStats): void {
  stats.queries = 0;
  stats.rows = 0;
  stats.byKind.clear();
}

export const PERF_START = "2030-08-12"; // lundi
export const PERF_END = "2030-11-03";
const names = { load: (n: number) => `Charge ${n}`, deload: (n: number) => `Allégée ${n}` };
/** « Cycles avec allègement » : 3 cycles (3 semaines de charge, 1 allégée). */
export const perfCycleSetting = deloadSetting(newProgramSetting(28), 3, 3, names, (index) => `ph${index}`);
const LOADS = [perfCycleSetting.phases[0]!.id, perfCycleSetting.phases[2]!.id, perfCycleSetting.phases[4]!.id];
const SESSIONS = ["s-a", "s-b", "s-c"];
const perfSession = (id: string) => ({ ...structuredSession({ elements: [{ kind: "EXERCISE", exercise: exerciseActivity("a", repetitionParameters(10, 4, 60)) }], stopPoints: [] }, { name: `Séance ${id}` }), id });

export type PerfWorld = {
  readonly raw: NodeSqliteDatabase;
  readonly stats: QueryStats;
  readonly planning: PlanningService;
  readonly programs: ProgramService;
  readonly levels: RoutineLevelService;
  readonly executions: SqliteExecutionRepository;
  readonly clock: { now: Date };
  readonly nextId: () => string;
};

/** Services de l'application branchés sur une base comptée (comme `SessionServiceProvider`). */
export async function perfWorld(now: Date, raw: NodeSqliteDatabase = NodeSqliteDatabase.openInMemory()): Promise<PerfWorld> {
  await migrateDatabase(raw);
  const stats = newStats();
  const database = countingDatabase(raw, stats);
  let ids = 0;
  const nextId = () => `id-${String(++ids).padStart(5, "0")}`;
  const clock = { now };
  const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(database);
  const routines = new SqliteRoutineRepository(database);
  const programRepository = new SqliteProgramRepository(database);
  const planning = new PlanningService({
    repository: routines,
    newId: nextId,
    now: () => clock.now,
    occurrenceExecutions: () => occurrenceExecutions.list(),
    reminders: { refresh: async () => undefined, ensurePermission: async () => true, isPermitted: async () => true },
  });
  const levels = new RoutineLevelService({
    levels: new SqliteRoutineLevelRepository(database),
    transaction: sqliteLevelTransaction(database),
    routine: (id) => routines.get(id),
    calendarVersions: (id) => programRepository.calendarVersions(id),
    occurrenceExecutions: () => occurrenceExecutions.list(),
    loadSession: async (id) => (SESSIONS.includes(id) ? perfSession(id) : null),
  });
  // Noms et statuts des séances : lecture SQL réelle de la table `sessions`, comme la projection minimale de l'application.
  const sessionRows = async () => {
    const rows = await database.getAllAsync<{ id: string; name: string; status: string }>("SELECT id, name, status FROM sessions");
    return rows;
  };
  const programs = new ProgramService({
    repository: programRepository,
    planning,
    levels,
    feedback: new SqliteExecutionFeedbackRepository(database),
    transaction: sqliteProgramTransaction(database),
    sessionNames: async () => new Map((await sessionRows()).map((row) => [row.id, row.name])),
    archivedSessionIds: async () => new Set((await sessionRows()).filter((row) => row.status === "ARCHIVED").map((row) => row.id)),
    newId: nextId,
    now: () => clock.now,
  });
  return { raw, stats, planning, programs, levels, executions: new SqliteExecutionRepository(database), clock, nextId };
}

const weekly = (name: string, programId: string | null, weekdays: Weekday[], sessionId: string, start = PERF_START, end = PERF_END): RoutineDraft => ({
  name,
  startDate: start,
  time: "08:00",
  repetition: { unit: "WEEK", every: 1, weekdays, end: { kind: "UNTIL", date: end } },
  entries: [{ id: `e-${name}`, sessionId, frequency: EVERY_TIME }],
  reminderMinutes: null,
  programId,
});

/**
 * Modale du programme (diagnostic du 27/12/2026) : programme en cycles, `member` routines du programme avec un palier par charge, `others`
 * routines hors programme.
 */
export async function seedCycleProgram(world: PerfWorld, member: number, others: number): Promise<{ readonly programId: string; readonly routineIds: readonly string[]; readonly edit: ProgramEdit }> {
  const { programs, planning, levels, clock } = world;
  clock.now = new Date(2030, 7, 10, 12, 0);
  const saved = await programs.commitEdit({
    programId: null,
    draft: { name: "Prépa", objective: "", startDate: PERF_START, endDate: PERF_END, painTracking: false, endFixed: false },
    attach: [],
    adjust: false,
    fingerprint: null,
    setting: perfCycleSetting,
  });
  if (saved.status !== "SAVED") throw new Error(saved.status);
  const routineIds: string[] = [];
  for (let i = 0; i < member; i += 1) {
    const created = await planning.createRoutine({
      ...weekly(`R${i}`, saved.program.id, i % 2 === 0 ? [1, 4] : [2, 5], SESSIONS[i % SESSIONS.length]!),
      deload: [{ from: PERF_START, mode: 50 as const }],
      endMilestone: PROGRAM_END,
    });
    if (created.status !== "SAVED") throw new Error("routine");
    routineIds.push(created.routine.id);
    const editor = await levels.editor(created.routine.id, "2030-08-10");
    if (editor === null) throw new Error("editor");
    const references = new Map(editor.sessions[0]!.parameters.filter((p) => p.parameterKey !== "MOVEMENT").map((p) => [p.elementId, p.reference] as const));
    await levels.saveMatrix(created.routine.id, matrixInput(startCycleSchema(draftOf(editor, "2030-08-10"), world.nextId, LOADS, references)), clock.now.toISOString());
  }
  for (let i = 0; i < others; i += 1) await planning.createRoutine(weekly(`O${i}`, null, [1, 3, 5], "s-a"));
  clock.now = new Date(2030, 7, 20, 12, 0);
  const program = (await programs.getProgram(saved.program.id))!;
  const edit: ProgramEdit = {
    programId: program.id,
    draft: { name: program.name, objective: program.objective ?? "", startDate: program.startDate, endDate: program.endDate, painTracking: program.painTracking, endFixed: program.endFixed },
    attach: [],
    routines: [],
    remove: [],
    adjust: true,
    fingerprint: null,
    setting: perfCycleSetting,
  };
  return { programId: program.id, routineIds, edit };
}

async function seedSessions(world: PerfWorld): Promise<void> {
  const user = await world.raw.getFirstAsync<{ id: string }>("SELECT id FROM users WHERE singleton_key = 1");
  for (const [index, id] of SESSIONS.entries())
    await world.raw.runAsync(
      "INSERT INTO sessions (id, owner_id, name, status, archived_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [id, user!.id, `Séance ${id}`, index === 2 ? "ARCHIVED" : "ACTIVE", index === 2 ? "2030-08-01T00:00:00.000Z" : null, "2030-01-01T00:00:00.000Z", "2030-01-01T00:00:00.000Z"],
    );
}

/**
 * Carrousel et catalogue : `count` programmes (en cours, à venir et terminés en alternance), trois routines chacun, des
 * exécutions terminées avec ressenti et douleur, une relance, une exécution en cours.
 */
export async function seedPrograms(world: PerfWorld, count: number): Promise<readonly string[]> {
  const { programs, planning, clock, executions, raw } = world;
  await seedSessions(world);
  clock.now = new Date(2030, 7, 1, 0, 0);
  const programIds: string[] = [];
  for (let p = 0; p < count; p += 1) {
    const kind = p % 4; // 0, 1 : en cours ; 2 : à venir ; 3 : terminé
    const start = kind === 2 ? "2030-10-07" : kind === 3 ? "2030-06-03" : "2030-08-05";
    const end = kind === 2 ? "2030-12-29" : kind === 3 ? "2030-07-28" : "2030-10-27";
    const created = await programs.createProgram({ name: `Programme ${p}`, objective: "", startDate: start, endDate: end, painTracking: p % 3 === 0 });
    if (created.status !== "SAVED") throw new Error(created.status);
    programIds.push(created.program.id);
    for (let r = 0; r < 3; r += 1) {
      const draft = weekly(`P${p}R${r}`, created.program.id, r === 0 ? [1, 4] : r === 1 ? [2] : [3, 6], SESSIONS[(p + r) % SESSIONS.length]!, start, end);
      const saved = await createRoutineBeforeStart(planning, draft);
      if (saved.status !== "SAVED") throw new Error(saved.status);
      if (kind > 1 || r !== 0) continue;
      // Exécutions des lundis 5 et 12 août (terminée, puis relancée), et une en cours le jeudi 8.
      const runs: [string, string, string | null][] = [
        ["2030-08-05T08:00", `x${p}a`, "COMPLETED"],
        ["2030-08-12T08:00", `x${p}b`, "PARTIAL"],
        ["2030-08-12T08:00", `x${p}c`, "COMPLETED"],
        ["2030-08-08T08:00", `x${p}d`, null],
      ];
      for (const [index, [key, id, status]] of runs.entries()) {
        await executions.create(
          {
            id,
            origin: "SESSION",
            sessionId: null,
            snapshotJson: "{}",
            snapshotVersion: 1,
            planVersion: 1,
            engineVersion: 1,
            state: { status: "RUNNING" } as unknown as EngineState,
            startedAt: `${key}:0${index}.000Z`,
            clockWallMs: 0,
            occurrence: { routineId: saved.routine.id, occurrenceKey: key, rank: 1 },
          },
          [],
        );
        if (status === null) continue;
        await raw.runAsync("UPDATE executions SET business_status = ?, status = 'FINISHED', program_id = ? WHERE id = ?", [status, created.program.id, id]);
        await programs.finalizeExecution({ executionId: id, feeling: index === 0 ? "BAD" : "GOOD", comment: null, painAfter: p % 3 === 0 ? 3 + index : null });
      }
    }
  }
  clock.now = new Date(2030, 7, 20, 12, 0);
  return programIds;
}
