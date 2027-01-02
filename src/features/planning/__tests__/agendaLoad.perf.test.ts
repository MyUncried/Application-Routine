import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import { addDays, EVERY_TIME, type LocalDate, type RoutineDraft, type Weekday } from "@/domain/planning/Routine";
import { deloadSetting } from "@/domain/programs/programFormats";
import { PROGRAM_END } from "@/domain/programs/programMilestones";
import { newProgramSetting } from "@/domain/programs/ProgramStructure";
import { routineProgress } from "@/features/planning/journal";
import { PlanningService } from "@/features/planning/PlanningService";
import { draftOf, matrixInput, startCycleSchema } from "@/features/programs/levelMatrixDraft";
import { ProgramService } from "@/features/programs/ProgramService";
import { RoutineLevelService } from "@/features/programs/RoutineLevelService";
import type { Database } from "@/infrastructure/database/Database";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineLevelRepository, sqliteLevelTransaction } from "@/infrastructure/database/repositories/SqliteRoutineLevelRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { databaseWriteVersion, noteDatabaseWrite, resetDatabaseWriteTrackingForTests, trackDatabaseWrites } from "@/shared/utils/writeVersion";

/**
 * Règle permanente « Performance des listes et des chargements » (Hermann, 27/12/2026 : « La performance s'est dégradée sérieusement
 * sur l'ensemble […] de l'affichage des listes ») : budget de requêtes du chargement de l'Agenda, en base réelle, avec 10 et 40
 * routines dont la moitié dans des programmes en cycles avec paliers, et des créneaux commencés (palier figé).
 */

const START = "2030-08-12";
const END = "2030-11-03";
const names = { load: (n: number) => `Charge ${n}`, deload: (n: number) => `Allégée ${n}` };
const setting = deloadSetting(newProgramSetting(28), 3, 3, names, (index) => `ph${index}`);
const LOADS = [setting.phases[0]!.id, setting.phases[2]!.id, setting.phases[4]!.id];
const session = { ...structuredSession({ elements: [{ kind: "EXERCISE", exercise: exerciseActivity("a", repetitionParameters(10, 4, 60)) }], stopPoints: [] }, { name: "Force" }), id: "s-a" };

/**
 * Compteur de requêtes et de lignes lues (toutes connexions, transaction comprise). Le suivi des écritures (`noteDatabaseWrite`) joue le
 * rôle d'`ExpoDatabase` dans l'application.
 */
const stats = { queries: 0, rows: 0 };
function counting(inner: Database): Database {
  const note = () => {
    stats.queries += 1;
  };
  return {
    execAsync: (s) => (note(), inner.execAsync(s).finally(noteDatabaseWrite)),
    runAsync: (s, p) => (note(), inner.runAsync(s, p).finally(noteDatabaseWrite)),
    getFirstAsync: (s, p) => (note(), inner.getFirstAsync(s, p).then((row) => ((stats.rows += row === null ? 0 : 1), row))),
    getAllAsync: <T,>(s: string, p?: Parameters<Database["getAllAsync"]>[1]) => (note(), inner.getAllAsync<T>(s, p).then((rows) => ((stats.rows += rows.length), rows))),
    withExclusiveTransactionAsync: (task) => inner.withExclusiveTransactionAsync((tx) => task(counting(tx))),
  } as Database;
}

let clock = new Date(2030, 7, 10, 12, 0);
let ids = 0;

function build(database: Database, options: { readonly versioned?: boolean } = {}) {
  const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(database);
  const routines = new SqliteRoutineRepository(database);
  const programRepository = new SqliteProgramRepository(database);
  const executions = new SqliteExecutionRepository(database);
  const planning = new PlanningService({
    repository: routines,
    newId: () => `id-${++ids}`,
    now: () => clock,
    occurrenceExecutions: () => occurrenceExecutions.list(),
    executions: () => executions.listForAgenda(),
    executionSnapshots: (list) => executions.snapshotsFor(list),
    ...(options.versioned === false ? {} : { writeVersion: databaseWriteVersion }),
    reminders: { refresh: async () => undefined, ensurePermission: async () => true, isPermitted: async () => true },
  });
  const levels = new RoutineLevelService({
    levels: new SqliteRoutineLevelRepository(database),
    transaction: sqliteLevelTransaction(database),
    routine: (id) => routines.get(id),
    calendarVersions: (id) => programRepository.calendarVersions(id),
    ...(options.versioned === false ? {} : { calendarVersionsMany: (list: readonly string[]) => programRepository.calendarVersionsMany(list) }),
    occurrenceExecutions: () => occurrenceExecutions.list(),
    loadSession: async (id) => (id === "s-a" ? session : null),
  });
  const programs = new ProgramService({ repository: programRepository, planning, transaction: sqliteProgramTransaction(database), levels, newId: () => `p-${++ids}`, now: () => clock });
  return { planning, programs, levels };
}

const routineDraft = (name: string, programId: string | null, weekdays: Weekday[]): RoutineDraft => ({
  name,
  startDate: START,
  time: "08:00",
  repetition: { unit: "WEEK", every: 1, weekdays, end: { kind: "UNTIL", date: END } },
  entries: [{ id: `e-${name}`, sessionId: "s-a", frequency: EVERY_TIME }],
  reminderMinutes: null,
  programId,
  ...(programId === null ? {} : { deload: [{ from: START, mode: 50 as const }], endMilestone: PROGRAM_END }),
});

/** `total` routines : la moitié répartie dans deux programmes en cycles (un palier par cycle), un créneau commencé chacune. */
async function scenario(total: number) {
  ids = 0;
  clock = new Date(2030, 7, 10, 12, 0);
  const raw = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(raw);
  const s = build(counting(raw));
  const programIds: string[] = [];
  for (const name of ["Prépa", "Force"]) {
    const saved = await s.programs.commitEdit({
      programId: null,
      draft: { name, objective: "", startDate: START, endDate: END, painTracking: false, endFixed: false },
      attach: [],
      adjust: false,
      fingerprint: null,
      setting,
    });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    programIds.push(saved.program.id);
  }
  const member = Math.floor(total / 2);
  for (let i = 0; i < member; i += 1) {
    const created = await s.planning.createRoutine(routineDraft(`R${i}`, programIds[i % 2]!, i % 2 === 0 ? [1, 4] : [2, 5]));
    if (created.status !== "SAVED") throw new Error("routine");
    const editor = await s.levels.editor(created.routine.id, "2030-08-10");
    if (editor === null) throw new Error("editor");
    const references = new Map(editor.sessions[0]!.parameters.filter((p) => p.parameterKey !== "MOVEMENT").map((p) => [p.elementId, p.reference] as const));
    await s.levels.saveMatrix(created.routine.id, matrixInput(startCycleSchema(draftOf(editor, "2030-08-10"), () => `n-${++ids}`, LOADS, references)), clock.toISOString());
  }
  for (let i = 0; i < total - member; i += 1) await s.planning.createRoutine(routineDraft(`O${i}`, null, [1, 3, 5]));
  // Créneau commencé (palier figé au départ, C36) : premier créneau de chaque routine de programme.
  const routines = await s.planning.listRoutines();
  for (const routine of routines) {
    if (routine.programId == null) continue;
    const key = routine.repetition?.weekdays?.includes(1) === true ? "2030-08-12T08:00" : "2030-08-13T08:00";
    const id = `x-${routine.id}`;
    const startedAt = new Date(`${key.slice(0, 10)}T09:00:00`).toISOString();
    await raw.runAsync(
      `INSERT INTO executions (id, origin, session_id, snapshot_json, snapshot_version, plan_version, engine_version, status, business_status, checkpoint_json, checkpoint_revision, started_at, ended_at, last_saved_at, clock_wall_ms)
       VALUES (?, 'SESSION', 's-a', '{"name":"Force"}', 1, 1, 1, 'FINISHED', 'COMPLETED', '{}', 1, ?, ?, 't', 0)`,
      [id, startedAt, startedAt],
    );
    await raw.runAsync("INSERT INTO occurrence_executions (execution_id, routine_id, occurrence_key, session_rank) VALUES (?, ?, ?, 1)", [id, routine.id, key]);
    const level = (await new SqliteRoutineLevelRepository(raw).load(routine.id)).levels[0]!;
    await s.levels.recordLaunch(id, { link: { routineId: routine.id, occurrenceKey: key, rank: 1 }, level: { levelId: level.id }, dropped: [] }, startedAt);
  }
  clock = new Date(2030, 7, 20, 12, 0);
  return { s, raw, plain: build(counting(raw), { versioned: false }) };
}

const TODAY: LocalDate = "2030-08-20";
const FROM: LocalDate = "2030-08-12";
const TO: LocalDate = addDays(FROM, 13);

/** Chargement de l'Agenda tel qu'au commit de départ (`CalendarWeekScreen`, l.348-394) : `slotLevels` par routine de programme. */
async function legacyLoad(s: ReturnType<typeof build>) {
  const data = await s.planning.agendaData(FROM, TO);
  const attached = data.routines.filter((routine) => routine.programId != null);
  const levels = new Map(
    await Promise.all(
      attached.map(async (routine) => {
        const slots = data.occurrences.filter((occurrence) => occurrence.routineId === routine.id).map((occurrence) => ({ key: occurrence.key, date: occurrence.date }));
        return [routine.id, slots.length === 0 ? null : await s.levels.slotLevels(routine.id, TODAY, slots)] as const;
      }),
    ),
  );
  return { data, levels };
}

/** Chargement de l'Agenda après la règle de performance (`CalendarWeekScreen`) : paliers de tous les créneaux en un lot. */
async function batchedLoad(s: ReturnType<typeof build>, from: LocalDate = FROM, to: LocalDate = TO) {
  const data = await s.planning.agendaData(from, to);
  const attached = data.routines.filter((routine) => routine.programId != null);
  const ids = new Set(attached.map((routine) => routine.id));
  const slots = new Map<string, { key: string; date: LocalDate }[]>();
  for (const occurrence of data.occurrences) {
    if (!ids.has(occurrence.routineId)) continue;
    slots.set(occurrence.routineId, [...(slots.get(occurrence.routineId) ?? []), { key: occurrence.key, date: occurrence.date }]);
  }
  const levels = await s.levels.slotLevelsFor(attached, TODAY, slots, { executions: data.executions });
  return { data, levels };
}

/** Mesure d'une étape : requêtes, lignes lues, durée (node:sqlite). */
async function measure<T>(work: () => Promise<T>): Promise<{ readonly value: T; readonly queries: number; readonly rows: number; readonly ms: number }> {
  stats.queries = 0;
  stats.rows = 0;
  const t0 = performance.now();
  const value = await work();
  return { value, queries: stats.queries, rows: stats.rows, ms: performance.now() - t0 };
}

/** Budget fixé (règle 17) : indépendant du nombre de routines. */
const BUDGET = 20;
const measured = new Map<number, { legacy: number; batched: number; journal: number }>();

describe("Agenda — budget de requêtes du chargement (règle de performance du 27/12/2026)", () => {
  beforeAll(() => trackDatabaseWrites());
  afterAll(() => resetDatabaseWriteTrackingForTests());
  it.each([10, 40])("%i routines : requêtes avant → après, résultats identiques", async (total) => {
    const { s, raw, plain } = await scenario(total);
    const legacy = await measure(() => legacyLoad(plain));
    const batched = await measure(() => batchedLoad(s));
    // Retour au premier plan sans écriture : aucune lecture (version des écritures inchangée ; paliers gardés par l'écran).
    const again = await measure(() => s.planning.agendaData(FROM, TO));
    // Journal : synthèse des paliers par routine (avant) et en lot sur les données de `journalData` (après).
    const journal = await s.planning.journalData();
    const attached = journal.routines.filter((routine) => routine.programId != null);
    const journalLegacy = await measure(async () => new Map(await Promise.all(attached.map(async (routine) => [routine.id, await plain.levels.summary(routine.id, TODAY)] as const))));
    const grouped = await measure(() => s.levels.summariesFor(attached, TODAY, { executions: journal.executions }));
    measured.set(total, { legacy: legacy.queries, batched: batched.queries, journal: grouped.queries });
    const line = (label: string, m: { queries: number; rows: number; ms: number }) => `${label} ${m.queries} requêtes, ${m.rows} lignes, ${m.ms.toFixed(0)} ms`;
    process.stdout.write(
      `\n=== ${total} routines\n${line("Agenda avant :", legacy)}\n${line("Agenda après :", batched)}\n${line("Agenda, focus sans écriture :", again)}\n${line("Journal (paliers) avant :", journalLegacy)}\n${line("Journal (paliers) après :", grouped)}\n`,
    );

    // Équivalence : mêmes données, mêmes paliers et valeurs par créneau, mêmes synthèses.
    const { version: _version, ...data } = batched.value.data;
    expect(data).toEqual(legacy.value.data);
    const { version: _again, ...repeated } = again.value;
    expect(repeated).toEqual(legacy.value.data);
    expect(batched.value.levels).toEqual(new Map([...legacy.value.levels].filter(([routineId]) => batched.value.levels.has(routineId))));
    expect([...legacy.value.levels.keys()].sort()).toEqual([...batched.value.levels.keys()].sort());
    expect([...batched.value.levels.values()].filter((levels) => levels !== null && levels.slots.size > 0).length).toBe(Math.floor(total / 2));
    expect(grouped.value).toEqual(journalLegacy.value);
    expect([...grouped.value.values()].every((summary) => summary !== null && summary.count === 3)).toBe(true);
    // Journal : avancement calculé sur l'historique regroupé par routine (`JournalScreen`) identique au calcul sur tout l'historique.
    for (const routine of journal.routines) {
      const own = journal.executions.filter((execution) => execution.routineId === routine.id);
      expect(routineProgress(routine, own, journal.isStarted)).toEqual(routineProgress(routine, journal.executions, journal.isStarted));
    }
    expect(journal.routines.some((routine) => routineProgress(routine, journal.executions, journal.isStarted).completed > 0)).toBe(true);

    expect(batched.queries).toBeLessThanOrEqual(BUDGET);
    expect(again.queries).toBe(0);
    expect(grouped.queries).toBeLessThanOrEqual(BUDGET);
    raw.close();
  });

  it("le nombre de requêtes ne croît pas avec le nombre de routines", () => {
    expect(measured.get(40)!.batched).toBe(measured.get(10)!.batched);
    expect(measured.get(40)!.journal).toBe(measured.get(10)!.journal);
    expect(measured.get(40)!.legacy).toBeGreaterThan(measured.get(10)!.legacy);
  });

  it("semaines ajoutées : les créneaux calculés à part puis fusionnés donnent les paliers du calcul sur toute la plage", async () => {
    const { s, raw } = await scenario(10);
    const whole = await batchedLoad(s, FROM, addDays(FROM, 27));
    const first = await batchedLoad(s, FROM, TO);
    const data = await s.planning.agendaData(FROM, addDays(FROM, 27));
    const attached = data.routines.filter((routine) => routine.programId != null);
    const known = new Set(first.data.occurrences.map((occurrence) => `${occurrence.routineId}|${occurrence.key}`));
    const added = new Map<string, { key: string; date: LocalDate }[]>();
    for (const occurrence of data.occurrences) {
      if (known.has(`${occurrence.routineId}|${occurrence.key}`) || !attached.some((routine) => routine.id === occurrence.routineId)) continue;
      added.set(occurrence.routineId, [...(added.get(occurrence.routineId) ?? []), { key: occurrence.key, date: occurrence.date }]);
    }
    const second = await measure(() => s.levels.slotLevelsFor(attached, TODAY, added, { executions: data.executions }));
    expect(second.queries).toBeLessThanOrEqual(BUDGET);
    for (const [routineId, levels] of whole.levels) {
      const merged = new Map([...(first.levels.get(routineId)?.slots ?? []), ...(second.value.get(routineId)?.slots ?? [])]);
      expect(merged).toEqual(levels?.slots ?? new Map());
    }
    raw.close();
  });

  it("une écriture change la version : les données sont relues", async () => {
    const { s, raw, plain } = await scenario(10);
    const before = await s.planning.agendaData(FROM, TO);
    const routine = before.routines.find((item) => item.programId == null)!;
    const slot = before.occurrences.find((occurrence) => occurrence.routineId === routine.id && occurrence.date > TODAY)!;
    expect(await s.planning.excludeOccurrence(routine.id, slot.key)).toBe(true);
    const after = await measure(() => s.planning.agendaData(FROM, TO));
    expect(after.queries).toBeGreaterThan(0);
    const { version: _version, ...data } = after.value;
    expect(data).toEqual(await plain.planning.agendaData(FROM, TO));
    expect(after.value.occurrences.some((occurrence) => occurrence.routineId === routine.id && occurrence.key === slot.key)).toBe(false);
    raw.close();
  });
});
