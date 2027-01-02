import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import { EVERY_TIME, type RoutineDraft, type RoutineRepetition } from "@/domain/planning/Routine";
import { addCycle, removeCycle } from "@/domain/programs/deloadCycles";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { deloadSetting } from "@/domain/programs/programFormats";
import { PROGRAM_END } from "@/domain/programs/programMilestones";
import { newProgramSetting, type CalendarSetting } from "@/domain/programs/ProgramStructure";
import { PlanningService } from "@/features/planning/PlanningService";
import { addSchemaLevel, draftOf, matrixInput, setLevelPlanning, setLevelValue, setPassValue } from "@/features/programs/levelMatrixDraft";
import { ProgramService } from "@/features/programs/ProgramService";
import { RoutineLevelService } from "@/features/programs/RoutineLevelService";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineLevelRepository, sqliteLevelTransaction } from "@/infrastructure/database/repositories/SqliteRoutineLevelRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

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


/**
 * D-719 (registre ch. 07, 26/12/2026 ; Hermann : « Dans le cas d'un programme en cycle, le principe est une répétition des critères à chaque
 * cycle » ; « On peut vouloir faire passer deux paliers sur un cycle, et répéter ce schéma aux cycles suivants » ; « [le passage de P2 se
 * compte] depuis le début de P1 ») — schéma de paliers répété à chaque cycle, en base réelle. Programme : 3 cycles de 3 semaines de charge
 * + 1 semaine allégée (Charge 1 le 12/08, Charge 2 le 09/09, Charge 3 le 07/10) ; routine lundi et jeudi (6 séances par charge).
 */

beforeEach(async () => {
  ids = 0;
  clock = new Date(2030, 7, 10, 12, 0);
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
});
afterEach(() => database.close());

const LOADS = [setting.phases[0]!.id, setting.phases[2]!.id, setting.phases[4]!.id];

/** Schéma de deux paliers (P2 après `sessions` séances) enregistré par la fenêtre Paliers. */
async function twoLevelSchema(services: ReturnType<typeof build>, routineId: string, sessions: number) {
  const editor = await services.levels.editor(routineId, "2030-08-10");
  if (editor === null) throw new Error("editor");
  expect(editor.cycleSchema).toBe(true);
  let next = addSchemaLevel(draftOf(editor, "2030-08-10"), () => `n-${++ids}`, null);
  const p2 = next.levels[1]!;
  next = setPassValue(next, p2.id, sessions, "SESSION");
  await services.levels.saveMatrix(routineId, matrixInput(next), clock.toISOString());
}

async function routineWithSchema(services: ReturnType<typeof build>, sessions: number) {
  const program = await cycleProgram(services);
  const created = await services.planning.createRoutine(draft(program.id, START));
  if (created.status !== "SAVED") throw new Error("routine");
  await services.levels.createCycleLevels(created.routine.id, clock.toISOString());
  await twoLevelSchema(services, created.routine.id, sessions);
  return { program, routineId: created.routine.id };
}

describe("D-719 — paliers d'un programme en cycles : un schéma répété à chaque cycle", () => {
  it("schéma à 2 paliers sur 3 cycles : P1 au début de chaque charge, P2 après 2 séances de P1, dans chaque cycle (passages projetés)", async () => {
    const services = build();
    const { routineId } = await routineWithSchema(services, 2);
    const state = await services.repository.load(routineId);
    expect(state.levels.map((level) => level.startPhaseId)).toEqual([LOADS[0], LOADS[0], LOADS[1], LOADS[1], LOADS[2], LOADS[2]]);
    expect(state.levels.map((level) => level.passValue)).toEqual([0, 2, null, 2, null, 2]);
    expect(state.natures.at(-1)?.nature).toBe("SESSIONS");
    // Frise : renumérotés dans chaque cycle ; P2 à sa première séance (la 3e de la charge).
    expect(await services.levels.levelStarts(routineId, "2030-08-10", "2030-11-03")).toEqual([
      { rank: 1, date: "2030-08-12" },
      { rank: 2, date: "2030-08-19" },
      { rank: 1, date: "2030-09-09" },
      { rank: 2, date: "2030-09-16" },
      { rank: 1, date: "2030-10-07" },
      { rank: 2, date: "2030-10-14" },
    ]);
    // Fenêtre Paliers : une colonne par palier et par cycle.
    const editor = await services.levels.editor(routineId, "2030-08-10");
    expect(editor?.cycleLoadIds).toEqual(LOADS);
    expect(editor?.view.state.levels).toHaveLength(6);
  });

  it("D-715 (26/12/2026) : répétition passée à « Aucune » — matrice vide enregistrée, paliers et passages supprimés", async () => {
    const services = build();
    const { routineId } = await routineWithSchema(services, 2);
    expect((await services.repository.load(routineId)).levels.length).toBeGreaterThan(0);
    await services.levels.saveMatrix(routineId, { levels: [], parameters: [], values: new Map(), nature: "MANUAL" }, clock.toISOString());
    const state = await services.repository.load(routineId);
    expect(state.levels).toEqual([]);
    expect(state.passages).toEqual([]);
  });

  it("palier non atteint avant la fin de la charge : sauté, le cycle suivant repart de son premier palier", async () => {
    const services = build();
    const { routineId } = await routineWithSchema(services, 7);
    expect(await services.levels.levelStarts(routineId, "2030-08-10", "2030-11-03")).toEqual([
      { rank: 1, date: "2030-08-12" },
      { rank: 1, date: "2030-09-09" },
      { rank: 1, date: "2030-10-07" },
    ]);
  });

  it("D-719 corrigé : premier palier réglé à 2 séances — référence au début de chaque charge, P1 à la 3e séance, P2 compté depuis P1", async () => {
    const services = build();
    const { routineId } = await routineWithSchema(services, 2);
    const editor = await services.levels.editor(routineId, "2030-08-10");
    if (editor === null) throw new Error("editor");
    const next = setPassValue(draftOf(editor, "2030-08-10"), editor.view.state.levels[0]!.id, 2, "SESSION");
    expect(next.levels.map((level) => level.passValue)).toEqual([2, 2, 2, 2, 2, 2]);
    await services.levels.saveMatrix(routineId, matrixInput(next), clock.toISOString());
    expect(await services.levels.levelStarts(routineId, "2030-08-10", "2030-11-03")).toEqual([
      { rank: 1, date: "2030-08-19" },
      { rank: 2, date: "2030-08-26" },
      { rank: 1, date: "2030-09-16" },
      { rank: 2, date: "2030-09-23" },
      { rank: 1, date: "2030-10-14" },
      { rank: 2, date: "2030-10-21" },
    ]);
  });

  it("recette du 27/12/2026, n°775 : valeur modifiée — reportée au même palier des cycles suivants, jamais aux précédents ; enregistrée", async () => {
    const services = build();
    const { routineId } = await routineWithSchema(services, 2);
    const editor = await services.levels.editor(routineId, "2030-08-10");
    if (editor === null) throw new Error("editor");
    const base = draftOf(editor, "2030-08-10");
    const parameter = base.parameters[0]!;
    const valuesOf = (draft: typeof base) => base.levels.map((level) => draft.values.get(level.id)?.get(parameter.id));
    // Colonnes : C1 P1, C1 P2, C2 P1, C2 P2, C3 P1, C3 P2. Hermann : « changer P1 cycle 1 doit modifier P1 cycle 2 et suivant ».
    expect(valuesOf(setLevelValue(base, base.levels[0]!.id, parameter.id, 7))).toEqual([7, 7, 7, 7, 7, 7]);
    // « l'inverse n'est pas vrai (changer P1 cycle 2 ne doit pas changer P1 cycle 1) ».
    expect(valuesOf(setLevelValue(base, base.levels[2]!.id, parameter.id, 8))).toEqual([4, 4, 8, 8, 8, 8]);
    // P2 du Cycle 2 : P2 des cycles 2 et 3 ; P1 des cycles suivants inchangé.
    const changed = setLevelValue(base, base.levels[3]!.id, parameter.id, 99);
    expect(valuesOf(changed)).toEqual([4, 4, 4, 99, 4, 99]);
    // Déclenchement (c6db05619) : même report, au même palier des cycles suivants seulement.
    expect(setPassValue(base, base.levels[0]!.id, 3, "SESSION").levels.map((level) => level.passValue)).toEqual([3, 2, 3, 2, 3, 2]);
    expect(setPassValue(base, base.levels[2]!.id, 1, "SESSION").levels.map((level) => level.passValue)).toEqual([0, 2, 1, 2, 1, 2]);
    // Répétition propre d'un palier (section « Planification », même règle que les valeurs).
    const repetition: RoutineRepetition = { unit: "WEEK", every: 1, weekdays: [2, 5], end: { kind: "UNTIL", date: "2030-11-03" } };
    expect(setLevelPlanning(base, base.levels[2]!.id, { repetition }).levels.map((level) => level.repetition != null)).toEqual([false, false, true, true, true, true]);
    await services.levels.saveMatrix(routineId, matrixInput(changed), clock.toISOString());
    const saved = await services.repository.load(routineId);
    expect(saved.levels.map((level) => saved.values.get(level.id)?.get(parameter.id))).toEqual([4, 4, 4, 99, 4, 99]);
    // Hermann, 26/12/2026 : critère reporté au même palier des cycles suivants seulement. [Même critère dans chaque cycle — remplacé.]
    const criterion = setPassValue(base, base.levels[3]!.id, 5, "SESSION");
    expect(criterion.levels.map((level) => level.passValue)).toEqual([0, 2, null, 5, null, 5]);
  });

  it("rattachement d'une routine à 2 paliers « Après N séances » : schéma du cycle, P1 au début de chaque charge, P2 après 4 séances", async () => {
    const services = build();
    const program = await cycleProgram(services);
    const free = await services.planning.createRoutine({ ...draft(program.id, START), programId: null, endMilestone: null, deload: undefined, repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2030-09-20" } } });
    if (free.status !== "SAVED") throw new Error("routine");
    const routineId = free.routine.id;
    const eligible = (await services.levels.editor(routineId, "2030-08-10"))?.sessions[0]?.parameters.find((candidate) => candidate.parameterKey !== "MOVEMENT");
    if (eligible === undefined) throw new Error("parameter");
    const parameter = { id: "t-1", routineId, sessionId: "s-a", elementId: eligible.elementId, parameterKey: eligible.parameterKey, addedOn: "2030-08-10", lastReference: 10, position: 1 };
    await services.levels.saveMatrix(
      routineId,
      {
        levels: [
          { id: "l-1", routineId, position: 1, name: null, passValue: 2, passUnit: "SESSION" },
          { id: "l-2", routineId, position: 2, name: null, passValue: 4, passUnit: "SESSION" },
        ],
        parameters: [parameter],
        values: new Map([["l-1", new Map([["t-1", 12]])], ["l-2", new Map([["t-1", 14]])]]),
        nature: "SESSIONS",
      },
      clock.toISOString(),
    );
    const saved = await services.programs.commitEdit({
      programId: program.id,
      draft: { name: "Force", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false },
      attach: [routineId],
      adjust: false,
      fingerprint: null,
      setting,
    });
    expect(saved.status).toBe("SAVED");
    const state = await services.repository.load(routineId);
    expect(state.levels.map((level) => level.startPhaseId)).toEqual([LOADS[0], LOADS[0], LOADS[1], LOADS[1], LOADS[2], LOADS[2]]);
    // Premier cycle : identifiants gardés ; P1 « Début charge », P2 garde son critère ; valeurs recopiées dans chaque cycle.
    expect(state.levels.slice(0, 2).map((level) => level.id)).toEqual(["l-1", "l-2"]);
    expect(state.levels.map((level) => level.passValue)).toEqual([0, 4, null, 4, null, 4]);
    expect(state.levels.map((level) => state.values.get(level.id)?.get("t-1"))).toEqual([12, 14, 12, 14, 12, 14]);
    expect(state.natures.at(-1)?.nature).toBe("SESSIONS");
    // Frise : P1 au début de chaque charge, P2 à la séance qui suit les 4 séances de P1 (la 5e de la charge).
    expect(await services.levels.levelStarts(routineId, "2030-08-10", "2030-11-03")).toEqual([
      { rank: 1, date: "2030-08-12" },
      { rank: 2, date: "2030-08-26" },
      { rank: 1, date: "2030-09-09" },
      { rank: 2, date: "2030-09-23" },
      { rank: 1, date: "2030-10-07" },
      { rank: 2, date: "2030-10-21" },
    ]);
  });

  it("programme sans cycle : la même routine rattachée garde ses paliers tels quels (D-715)", async () => {
    const services = build();
    const saved = await services.programs.commitEdit({
      programId: null,
      draft: { name: "Libre", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false },
      attach: [],
      adjust: false,
      fingerprint: null,
    });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const free = await services.planning.createRoutine({ ...draft(saved.program.id, START), programId: null, endMilestone: null, deload: undefined });
    if (free.status !== "SAVED") throw new Error("routine");
    const routineId = free.routine.id;
    const levels = [
      { id: "l-1", routineId, position: 1, name: null, passValue: 2, passUnit: "SESSION" as const },
      { id: "l-2", routineId, position: 2, name: null, passValue: 4, passUnit: "SESSION" as const },
    ];
    await services.levels.saveMatrix(routineId, { levels, parameters: [], values: new Map(), nature: "SESSIONS" }, clock.toISOString());
    const attached = await services.programs.commitEdit({
      programId: saved.program.id,
      draft: { name: "Libre", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false },
      attach: [routineId],
      adjust: false,
      fingerprint: null,
    });
    expect(attached.status).toBe("SAVED");
    const state = await services.repository.load(routineId);
    expect(state.levels.map((level) => [level.id, level.passValue, level.startPhaseId])).toEqual([
      ["l-1", 2, null],
      ["l-2", 4, null],
    ]);
  });

  it("ajout d'un cycle : schéma recopié avec les valeurs du précédent ; suppression : le cycle emporte ses valeurs, les suivants glissent", async () => {
    const services = build();
    const { program, routineId } = await routineWithSchema(services, 2);
    // Valeurs propres du Cycle 3, pour suivre le glissement.
    const editor = await services.levels.editor(routineId, "2030-08-10");
    if (editor === null) throw new Error("editor");
    const base = draftOf(editor, "2030-08-10");
    const parameter = base.parameters[0]!;
    await services.levels.saveMatrix(routineId, matrixInput(setLevelValue(base, base.levels[4]!.id, parameter.id, 7)), clock.toISOString());
    const versions = await services.programRepository.calendarVersions(program.id);
    const current = versions[versions.length - 1]!.setting;
    const context = (value: CalendarSetting) => ({ calendar: computeProgramCalendar([{ effectiveFrom: START, anchorDate: START, setting: value }]), today: "2030-08-10", endFixed: false, anchorDate: START });
    const commit = (value: CalendarSetting, endDate: string) =>
      services.programs.commitEdit({
        programId: program.id,
        draft: { name: "Force", objective: "", startDate: START, endDate, painTracking: false, endFixed: false },
        attach: [],
        adjust: false,
        fingerprint: null,
        setting: value,
      });
    const added = addCycle(current, ["n1", "n2"], names, context(current));
    if (added.status !== "OK") throw new Error(added.status);
    expect((await commit(added.setting, "2030-12-01")).status).toBe("SAVED");
    const grown = await services.repository.load(routineId);
    expect(grown.levels.map((level) => level.startPhaseId)).toEqual([LOADS[0], LOADS[0], LOADS[1], LOADS[1], LOADS[2], LOADS[2], "n1", "n1"]);
    expect(grown.levels.map((level) => level.passValue)).toEqual([0, 2, null, 2, null, 2, null, 2]);
    expect(grown.levels.map((level) => grown.values.get(level.id)?.get(parameter.id))).toEqual([4, 4, 4, 4, 7, 7, 7, 7]);
    const removed = removeCycle(added.setting, LOADS[1]!, names, context(added.setting));
    if (removed.status !== "OK") throw new Error(removed.status);
    expect((await commit(removed.setting, "2030-11-03")).status).toBe("SAVED");
    const after = await services.repository.load(routineId);
    expect(after.levels.map((level) => level.startPhaseId)).toEqual([LOADS[0], LOADS[0], LOADS[2], LOADS[2], "n1", "n1"]);
    expect(after.levels.map((level) => after.values.get(level.id)?.get(parameter.id))).toEqual([4, 4, 7, 7, 7, 7]);
    expect((await services.levels.editor(routineId, "2030-08-10"))?.cycleLoadIds).toEqual([LOADS[0], LOADS[2], "n1"]);
  });
});
