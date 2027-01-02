import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import { EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import { insertCycle } from "@/domain/programs/deloadCycles";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { deloadSetting } from "@/domain/programs/programFormats";
import { PROGRAM_END } from "@/domain/programs/programMilestones";
import { newProgramSetting, type CalendarSetting } from "@/domain/programs/ProgramStructure";
import { PlanningService } from "@/features/planning/PlanningService";
import { draftOf, matrixInput, startCycleSchema } from "@/features/programs/levelMatrixDraft";
import { ProgramService, type ProgramEdit } from "@/features/programs/ProgramService";
import { RoutineLevelService } from "@/features/programs/RoutineLevelService";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineLevelRepository, sqliteLevelTransaction } from "@/infrastructure/database/repositories/SqliteRoutineLevelRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Recette du 27/12/2026, test n°776 (Hermann : « Programme à trois cycles, 1 palier par cycle, ajout d'un cycle entre 1 et 2. […] Dans l'écran
 * Paliers le cycle supplémentaire n'apparaît pas, et les cycles sont décalés […] Fermeture du programme, et réouverture : […] les colonnes des
 * cycles 1 et 2 ont disparus. ») — D-719 (registre ch. 07) : « le cycle ajouté reçoit le schéma avec les valeurs du précédent ». En base réelle.
 */

const START = "2030-08-12"; // lundi ; 3 cycles de 3 + 1 semaines : fin le 3 novembre
const names = { load: (n: number) => `Charge ${n}`, deload: (n: number) => `Allégée ${n}` };
const setting = deloadSetting(newProgramSetting(28), 3, 3, names, (index) => `ph${index}`);
const LOADS = [setting.phases[0]!.id, setting.phases[2]!.id, setting.phases[4]!.id];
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

const draft = (programId: string, startDate: string): RoutineDraft => ({
  name: "Force",
  startDate,
  time: "08:00",
  repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2030-11-03" } },
  entries: [{ id: "e-a", sessionId: "s-a", frequency: EVERY_TIME }],
  reminderMinutes: null,
  programId,
  deload: [{ from: startDate, mode: 50 }],
  endMilestone: PROGRAM_END,
});

beforeEach(async () => {
  ids = 0;
  clock = new Date(2030, 7, 10, 12, 0);
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
});
afterEach(() => database.close());

/** Programme à trois cycles et routine à un palier par cycle (premier palier ajouté dans la fenêtre Paliers, `startCycleSchema`). */
async function oneLevelPerCycle(services: ReturnType<typeof build>, routineStart = START) {
  const today = routineStart > "2030-08-10" ? routineStart : "2030-08-10";
  const saved = await services.programs.commitEdit({
    programId: null,
    draft: { name: "Force", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false },
    attach: [],
    adjust: false,
    fingerprint: null,
    setting,
  });
  if (saved.status !== "SAVED") throw new Error(saved.status);
  clock = new Date(`${today}T12:00:00`);
  const created = await services.planning.createRoutine(draft(saved.program.id, routineStart));
  if (created.status !== "SAVED") throw new Error("routine");
  const routineId = created.routine.id;
  const editor = await services.levels.editor(routineId, today);
  if (editor === null) throw new Error("editor");
  const references = new Map(editor.sessions[0]!.parameters.filter((p) => p.parameterKey !== "MOVEMENT").map((p) => [p.elementId, p.reference] as const));
  const schema = startCycleSchema(draftOf(editor, today), () => `n-${++ids}`, LOADS, references);
  await services.levels.saveMatrix(routineId, matrixInput(schema), clock.toISOString());
  return { program: saved.program, routineId };
}

describe("D-719 — recette du 27/12/2026 (n°776) : cycle inséré entre deux cycles", () => {
  it.each<[string, string, boolean, string]>([
    ["avant le début du programme", "2030-08-10", false, START],
    ["pendant le Cycle 1", "2030-08-20", false, START],
    ["pendant le Cycle 1, fin fixe", "2030-08-20", true, START],
    ["avant le début, fin fixe", "2030-08-10", true, START],
    ["routine créée pendant le Cycle 1", "2030-08-22", false, "2030-08-22"],
    ["pendant l'Allégée 1", "2030-09-03", false, START],
    ["pendant l'Allégée 1, fin fixe", "2030-09-03", true, START],
  ])("cycle inséré entre le Cycle 1 et le Cycle 2 (%s) : brouillon et enregistrement — un palier par cycle, schéma recopié du Cycle 1", async (_label, today, endFixed, routineStart) => {
    const services = build();
    const { program, routineId } = await oneLevelPerCycle(services, routineStart);
    expect((await services.repository.load(routineId)).levels.map((level) => level.startPhaseId)).toEqual(LOADS);
    const versions = await services.programRepository.calendarVersions(program.id);
    const current = versions[versions.length - 1]!.setting;
    clock = new Date(`${today}T12:00:00`);
    const context = (value: CalendarSetting) => ({ calendar: computeProgramCalendar([{ effectiveFrom: START, anchorDate: START, setting: value }]), today, endFixed, anchorDate: START });
    const result = insertCycle(current, ["x1", "x2"], LOADS[0]!, "AFTER", names, context(current));
    const inserted = result.status === "CHOOSE" ? { status: "OK" as const, setting: result.options[0]!.setting } : result;
    if (inserted.status !== "OK") throw new Error(inserted.status);
    const end = computeProgramCalendar([{ effectiveFrom: START, anchorDate: START, setting: inserted.setting }]).end;
    const edit: ProgramEdit = {
      programId: program.id,
      draft: { name: "Force", objective: "", startDate: START, endDate: end, painTracking: false, endFixed },
      attach: [],
      adjust: false,
      fingerprint: null,
      setting: inserted.setting,
    };
    // Brouillon (cadre sous la frise, fenêtre Paliers ouverte depuis le programme).
    const shown = await services.programs.draft(edit, today, "2030-12-01");
    expect(shown?.levelSummaries.get(routineId)?.count).toBe(4);
    const editor = await services.programs.withDraft(edit, (scope) => scope.levelService!.editor(routineId, today));
    expect(editor?.cycleLoadIds).toEqual([LOADS[0], "x1", LOADS[1], LOADS[2]]);
    expect(editor?.view.state.levels.map((level) => level.startPhaseId)).toEqual([LOADS[0], "x1", LOADS[1], LOADS[2]]);
    // Hermann, 30/12/2026 (« Oui accélère ») : mêmes données de la fenêtre Paliers lues dans le brouillon affiché.
    expect(shown?.levelEditors?.get(routineId)?.cycleLoadIds).toEqual(editor?.cycleLoadIds);
    expect(shown?.levelEditors?.get(routineId)?.view.state.levels.map((level) => level.startPhaseId)).toEqual([LOADS[0], "x1", LOADS[1], LOADS[2]]);
    // Enregistrement, puis réouverture.
    expect((await services.programs.commitEdit(edit)).status).toBe("SAVED");
    const after = await services.repository.load(routineId);
    expect(after.levels.map((level) => level.startPhaseId)).toEqual([LOADS[0], "x1", LOADS[1], LOADS[2]]);
    expect((await services.levels.summary(routineId, today))?.count).toBe(4);
  });
});

describe("D-719 — recette du 27/12/2026 (n°777) : routine à paliers d'un programme en cycles, rattachée à un programme sans cycles", () => {
  /**
   * Parcours : routine à deux paliers (P1 après 2 séances, P2 après 4) rattachée au programme en cycles et enregistrée (schéma du cycle,
   * n°774) ; puis rattachée à un programme sans cycles. Écart constaté avant correction : six paliers (les copies des cycles 2 et 3, sans
   * charge) au lieu des deux du schéma.
   */
  it("ses paliers redeviennent ceux d'un cycle (P1, P2 après 4 séances, valeurs), sans ligne « Cycle » ; brouillon et enregistrement", async () => {
    const services = build();
    const saved = await services.programs.commitEdit({ programId: null, draft: { name: "Force", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false }, attach: [], adjust: false, fingerprint: null, setting });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const free = await services.planning.createRoutine({ ...draft(saved.program.id, START), programId: null, endMilestone: null, deload: undefined, repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2030-09-20" } } });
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
    const period = { name: "Force", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false };
    expect((await services.programs.commitEdit({ programId: saved.program.id, draft: period, attach: [routineId], adjust: false, fingerprint: null, setting })).status).toBe("SAVED");
    expect((await services.repository.load(routineId)).levels).toHaveLength(6);
    const other = await services.programs.commitEdit({ programId: null, draft: { ...period, name: "Libre" }, attach: [], adjust: false, fingerprint: null });
    if (other.status !== "SAVED") throw new Error(other.status);
    const edit: ProgramEdit = { programId: other.program.id, draft: { ...period, name: "Libre" }, attach: [routineId], adjust: false, fingerprint: null };
    const shown = (state: { readonly levels: readonly { id: string; passValue: number | null; startPhaseId?: string | null }[]; readonly values: ReadonlyMap<string, ReadonlyMap<string, unknown>> }) =>
      state.levels.map((level) => [level.id, level.passValue, level.startPhaseId ?? null, state.values.get(level.id)?.get("t-1")]);
    // Brouillon (rattachement dans la modale, fenêtre Paliers) : pas de ligne « Cycle », les deux paliers du schéma.
    const editor = await services.programs.withDraft(edit, (scope) => scope.levelService!.editor(routineId, "2030-08-10"));
    expect(editor?.cycleSchema).toBeUndefined();
    expect(shown(editor!.view.state)).toEqual([
      ["l-1", 0, null, 12],
      ["l-2", 4, null, 14],
    ]);
    expect((await services.programs.commitEdit(edit)).status).toBe("SAVED");
    expect(shown(await services.repository.load(routineId))).toEqual([
      ["l-1", 0, null, 12],
      ["l-2", 4, null, 14],
    ]);
    expect((await services.levels.editor(routineId, "2030-08-10"))?.cycleSchema).toBeUndefined();
  });
});
