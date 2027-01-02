import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import { EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import { addCycle, removeCycle } from "@/domain/programs/deloadCycles";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { deloadSetting } from "@/domain/programs/programFormats";
import { PROGRAM_END } from "@/domain/programs/programMilestones";
import { newProgramSetting, type CalendarSetting } from "@/domain/programs/ProgramStructure";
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
 * D-711 (Hermann, 20/12/2026) — paliers d'une routine d'un programme « Cycles avec allègement », en base réelle : « créés d'office à la
 * création de la routine : mode « Par phase », un palier par phase de charge (P1 Charge 1, P2 Charge 2…), avec les valeurs de la
 * séance » ; « routine créée en cours de programme : premier palier sur la phase de charge en cours, ou la suivante si la semaine est
 * allégée » ; « cycle ajouté : […] la nouvelle charge reçoit un palier qui reprend les valeurs de la précédente. Cycle supprimé : son
 * palier passe en « Non atteint » ».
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

describe("D-711 — paliers d'une routine d'un programme en cycles", () => {
  it("création : réglage enregistré, jours allégés dérivés ; un palier Par phase par charge, valeurs de la séance", async () => {
    const services = build();
    const program = await cycleProgram(services);
    const created = await services.planning.createRoutine(draft(program.id, START));
    if (created.status !== "SAVED") throw new Error("routine");
    const routine = await services.planning.getRoutine(created.routine.id);
    expect(routine?.deload).toEqual([{ from: START, mode: 50 }]);
    expect(routine?.programDeloadDays?.[0]).toBe("2030-09-02");
    expect(routine?.programDeloadDays).toHaveLength(21);
    await services.levels.createCycleLevels(created.routine.id, clock.toISOString());
    const state = await services.repository.load(created.routine.id);
    expect(state.levels.map((level) => level.startPhaseId)).toEqual([setting.phases[0]!.id, setting.phases[2]!.id, setting.phases[4]!.id]);
    expect(state.natures.map((nature) => nature.nature)).toEqual(["PHASE_TRANSITION"]);
    for (const level of state.levels) expect([...(state.values.get(level.id)?.values() ?? [])]).toContain(4);
    // Éditeur : roulette des phases limitée aux charges ; rappel du réglage.
    const editor = await services.levels.editor(created.routine.id, "2030-08-10");
    expect(editor?.deloadMode).toBe(50);
    expect(editor?.routinePhases.map((index) => editor.phaseIds[index])).toEqual([setting.phases[0]!.id, setting.phases[2]!.id, setting.phases[4]!.id]);
    // Une seconde création ne double rien.
    await services.levels.createCycleLevels(created.routine.id, clock.toISOString());
    expect((await services.repository.load(created.routine.id)).levels).toHaveLength(3);
  });

  it("routine créée pendant une semaine allégée : premier palier sur la charge suivante", async () => {
    const services = build();
    const program = await cycleProgram(services);
    clock = new Date(2030, 8, 4, 12, 0); // mercredi de l'Allégée 1
    const created = await services.planning.createRoutine(draft(program.id, "2030-09-04"));
    if (created.status !== "SAVED") throw new Error("routine");
    await services.levels.createCycleLevels(created.routine.id, clock.toISOString());
    expect((await services.repository.load(created.routine.id)).levels.map((level) => level.startPhaseId)).toEqual([setting.phases[2]!.id, setting.phases[4]!.id]);
  });

  it("routine créée pendant une charge : premier palier sur cette charge", async () => {
    const services = build();
    const program = await cycleProgram(services);
    clock = new Date(2030, 8, 18, 12, 0); // Charge 2
    const created = await services.planning.createRoutine(draft(program.id, "2030-09-18"));
    if (created.status !== "SAVED") throw new Error("routine");
    await services.levels.createCycleLevels(created.routine.id, clock.toISOString());
    expect((await services.repository.load(created.routine.id)).levels.map((level) => level.startPhaseId)).toEqual([setting.phases[2]!.id, setting.phases[4]!.id]);
  });

  // Recette du 20/12/2026 (Hermann : « les paliers sont créés lors de la création d'une routine dans le programme, mais ne sont pas
  // sauvegardés : aucun palier n'apparaît sur le plan, et quand on ouvre la routine après l'avoir enregistrée, les paliers n'existent
  // plus ») : programme en création enregistré sans ses phases au premier « Planifier une séance » ; ses charges ne sont que dans le
  // brouillon, transmis à la création d'office.
  it("programme en création (phases seulement dans le brouillon) : paliers créés sur les charges du brouillon, enregistrés, sur la frise après la coche", async () => {
    const services = build();
    const created = await services.programs.createProgram({ name: "Force", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false });
    if (created.status !== "SAVED") throw new Error(created.status);
    const program = created.program;
    const routine = await services.planning.createRoutine(draft(program.id, START));
    if (routine.status !== "SAVED") throw new Error("routine");
    const routineId = routine.routine.id;
    // Sans le brouillon : le calendrier enregistré n'a pas de cycles, rien n'est créé (constat de Hermann).
    await services.levels.createCycleLevels(routineId, clock.toISOString());
    expect((await services.repository.load(routineId)).levels).toHaveLength(0);
    const draftVersions = [{ effectiveFrom: START, anchorDate: START, setting }];
    await services.levels.createCycleLevels(routineId, clock.toISOString(), (id) => (id === program.id ? draftVersions : null));
    const state = await services.repository.load(routineId);
    expect(state.levels.map((level) => level.startPhaseId)).toEqual([setting.phases[0]!.id, setting.phases[2]!.id, setting.phases[4]!.id]);
    // Frise avant la coche (Hermann : « Le premier palier s'affiche, pas les deux autres. Sur le plan. ») : sans le brouillon, P1 seul ;
    // avec les phases du brouillon, P1, P2 et P3.
    expect((await services.levels.levelStarts(routineId, "2030-08-10", "2030-11-03"))?.map((start) => start.rank)).toEqual([1]);
    // D-719 (26/12/2026) : paliers renumérotés dans chaque cycle — schéma d'un palier, P1 au début de chaque charge. [P1, P2, P3 — remplacé.]
    expect((await services.levels.levelStarts(routineId, "2030-08-10", "2030-11-03", draftVersions))?.map((start) => start.rank)).toEqual([1, 1, 1]);
    // Coche du programme : réglage enregistré ; paliers conservés et présents sur la frise (P1, P2, P3).
    const saved = await services.programs.commitEdit({
      programId: program.id,
      draft: { name: "Force", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false },
      attach: [],
      adjust: false,
      fingerprint: null,
      setting,
    });
    expect(saved.status).toBe("SAVED");
    expect((await services.repository.load(routineId)).levels).toHaveLength(3);
    expect((await services.levels.levelStarts(routineId, "2030-08-10", "2030-11-03"))?.map((start) => start.rank)).toEqual([1, 1, 1]);
  });

  it("recette du 21/12/2026, point 203 : cycle ajouté dans le brouillon — la nouvelle charge a son palier avant la coche (frise, Paliers)", async () => {
    const services = build();
    const program = await cycleProgram(services);
    const created = await services.planning.createRoutine(draft(program.id, START));
    if (created.status !== "SAVED") throw new Error("routine");
    const routineId = created.routine.id;
    await services.levels.createCycleLevels(routineId, clock.toISOString());
    const context = (value: CalendarSetting) => ({ calendar: computeProgramCalendar([{ effectiveFrom: START, anchorDate: START, setting: value }]), today: "2030-08-10", endFixed: false, anchorDate: START });
    const added = addCycle(setting, ["n1", "n2"], names, context(setting));
    if (added.status !== "OK") throw new Error(added.status);
    // D-719 (26/12/2026) : paliers renumérotés dans chaque cycle. [P1, P2, P3, P4 — remplacé.]
    const draftVersions = [{ effectiveFrom: START, anchorDate: START, setting: added.setting }];
    expect((await services.levels.levelStarts(routineId, "2030-08-10", "2030-12-01"))?.map((start) => start.rank)).toEqual([1, 1, 1]);
    expect((await services.levels.levelStarts(routineId, "2030-08-10", "2030-12-01", draftVersions))?.map((start) => start.rank)).toEqual([1, 1, 1, 1]);
    const editor = await services.levels.editor(routineId, "2030-08-10", (id) => (id === program.id ? draftVersions : null));
    const shown = editor?.view.state;
    expect(shown?.levels.map((level) => level.startPhaseId)).toEqual([setting.phases[0]!.id, setting.phases[2]!.id, setting.phases[4]!.id, "n1"]);
    const third = shown?.values.get(shown.levels[2]!.id);
    const fourth = shown?.values.get(shown.levels[3]!.id);
    expect(fourth === undefined ? null : [...fourth.values()]).toEqual(third === undefined ? null : [...third.values()]);
    // Rien n'est écrit avant la coche.
    expect((await services.repository.load(routineId)).levels).toHaveLength(3);
  });

  // Recette du 25/12/2026 (cahier, d711-ajout-cycle-v2 — Hermann : « La frise montre le palier. La description de la routine sous la frise
  // ne le montre pas, la routine ne le montre pas ») : la synthèse lit les phases du brouillon, comme la frise et la fenêtre Paliers.
  it("cycle ajouté dans le brouillon : la synthèse (carte de routine, ligne Paliers) compte déjà le palier de la nouvelle charge ; rien d'écrit", async () => {
    const services = build();
    const program = await cycleProgram(services);
    const created = await services.planning.createRoutine(draft(program.id, START));
    if (created.status !== "SAVED") throw new Error("routine");
    const routineId = created.routine.id;
    await services.levels.createCycleLevels(routineId, clock.toISOString());
    const context = (value: CalendarSetting) => ({ calendar: computeProgramCalendar([{ effectiveFrom: START, anchorDate: START, setting: value }]), today: "2030-08-10", endFixed: false, anchorDate: START });
    const added = addCycle(setting, ["n1", "n2"], names, context(setting));
    if (added.status !== "OK") throw new Error(added.status);
    const draftVersions = [{ effectiveFrom: START, anchorDate: START, setting: added.setting }];
    expect((await services.levels.summary(routineId, "2030-08-10"))?.count).toBe(3);
    expect((await services.levels.summary(routineId, "2030-08-10", draftVersions))?.count).toBe(4);
    expect((await services.levels.summary(routineId, "2030-08-10", draftVersions))?.nature).toBe("PHASE_TRANSITION");
    expect((await services.repository.load(routineId)).levels).toHaveLength(3);
  });

  // [Cycle supprimé : son palier sans phase (« Non atteint ») — remplacé le 22/12/2026 (D-711, Hermann) : les paliers à venir glissent.]
  it("cycle ajouté : palier copié du précédent ; cycle supprimé : le cycle emporte ses valeurs (D-719) ; cycle rajouté : schéma recopié", async () => {
    const services = build();
    const program = await cycleProgram(services);
    const created = await services.planning.createRoutine(draft(program.id, START));
    if (created.status !== "SAVED") throw new Error("routine");
    const routineId = created.routine.id;
    await services.levels.createCycleLevels(routineId, clock.toISOString());
    const versions = await services.programRepository.calendarVersions(program.id);
    const current = versions[versions.length - 1]!.setting;
    const context = (value: CalendarSetting) => ({ calendar: computeProgramCalendar([{ effectiveFrom: START, anchorDate: START, setting: value }]), today: "2030-08-10", endFixed: false, anchorDate: START });
    const added = addCycle(current, ["n1", "n2"], names, context(current));
    if (added.status !== "OK") throw new Error(added.status);
    const commit = (value: CalendarSetting, endDate: string) =>
      services.programs.commitEdit({
        programId: program.id,
        draft: { name: "Force", objective: "", startDate: START, endDate, painTracking: false, endFixed: false },
        attach: [],
        adjust: false,
        fingerprint: null,
        setting: value,
      });
    expect((await commit(added.setting, "2030-12-01")).status).toBe("SAVED");
    // La routine accrochée à la fin du programme se prolonge (échéance « Fin du programme »).
    const state = await services.repository.load(routineId);
    expect(state.levels.map((level) => level.startPhaseId)).toEqual([setting.phases[0]!.id, setting.phases[2]!.id, setting.phases[4]!.id, "n1"]);
    const third = state.values.get(state.levels[2]!.id);
    const fourth = state.values.get(state.levels[3]!.id);
    expect(fourth === undefined ? null : [...fourth.values()]).toEqual(third === undefined ? null : [...third.values()]);
    const removed = removeCycle(added.setting, setting.phases[2]!.id, names, context(added.setting));
    if (removed.status !== "OK") throw new Error(removed.status);
    const valuesOf = (state: Awaited<ReturnType<typeof services.repository.load>>) => state.levels.map((level) => [...(state.values.get(level.id)?.values() ?? [])]);
    const before = await services.repository.load(routineId);
    // D-719 (registre ch. 07, 26/12/2026) : « un cycle supprimé emporte ses valeurs (les paliers des cycles suivants glissent) ».
    // [D-711 du 22/12/2026 : paliers glissés d'une charge, le dernier « Non atteint » — remplacé.]
    const kept = before.levels.filter((level) => level.startPhaseId !== setting.phases[2]!.id);
    const removedDraft = [{ effectiveFrom: START, anchorDate: START, setting: removed.setting }];
    const preview = (await services.levels.editor(routineId, "2030-08-10", (id) => (id === program.id ? removedDraft : null)))?.view.state;
    expect(preview?.levels.map((level) => level.startPhaseId ?? null)).toEqual([setting.phases[0]!.id, setting.phases[4]!.id, "n1"]);
    expect((await commit(removed.setting, "2030-11-03")).status).toBe("SAVED");
    const after = await services.repository.load(routineId);
    expect(after.levels.map((level) => level.startPhaseId ?? null)).toEqual([setting.phases[0]!.id, setting.phases[4]!.id, "n1"]);
    expect(after.levels.map((level) => level.id)).toEqual(kept.map((level) => level.id));
    expect(valuesOf(after)).toEqual(kept.map((level) => [...(before.values.get(level.id)?.values() ?? [])]));
    // Cycle rajouté : il reçoit le schéma avec les valeurs du cycle précédent.
    const versionsAfter = await services.programRepository.calendarVersions(program.id);
    const currentAfter = versionsAfter[versionsAfter.length - 1]!.setting;
    const readded = addCycle(currentAfter, ["m1", "m2"], names, context(currentAfter));
    if (readded.status !== "OK") throw new Error(readded.status);
    expect((await commit(readded.setting, "2030-12-01")).status).toBe("SAVED");
    const last = await services.repository.load(routineId);
    expect(last.levels.map((level) => level.startPhaseId ?? null)).toEqual([setting.phases[0]!.id, setting.phases[4]!.id, "n1", "m1"]);
    expect(valuesOf(last)[3]).toEqual(valuesOf(last)[2]);
  });
});

describe("recette du 25/12/2026 (M) — routine existante rattachée à un programme en cycles", () => {
  // Hermann : « Oui il faut l'étendre, il n'y a pas d'exception ».
  it("routine plus courte rattachée par la coche : étendue à tout le programme (Début de Charge 1, Fin du programme)", async () => {
    const services = build();
    const program = await cycleProgram(services);
    const short = await services.planning.createRoutine({
      ...draft(program.id, "2030-09-02"),
      programId: null,
      repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2030-09-20" } },
      endMilestone: null,
    });
    if (short.status !== "SAVED") throw new Error("routine");
    const saved = await services.programs.commitEdit({
      programId: program.id,
      draft: { name: "Force", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false },
      attach: [short.routine.id],
      adjust: false,
      fingerprint: null,
      setting,
    });
    expect(saved.status).toBe("SAVED");
    const routine = await services.planning.getRoutine(short.routine.id);
    expect(routine?.programId).toBe(program.id);
    expect(routine?.startDate).toBe(START);
    expect(routine?.startMilestone).toEqual({ kind: "PHASE_START", phaseId: setting.phases[0]!.id });
    expect(routine?.endMilestone).toEqual(PROGRAM_END);
    expect(routine?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-11-03" });
  });

  it("programme en cours : début aujourd'hui (routine à venir) ; début déjà passé gardé", async () => {
    const services = build();
    const program = await cycleProgram(services);
    clock = new Date(2030, 8, 4, 12, 0); // 4 septembre : Charge 1 commencée
    const later = await services.planning.createRoutine({ ...draft(program.id, "2030-09-16"), programId: null, endMilestone: null, repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2030-09-30" } } });
    const running = await services.planning.createRoutine({ ...draft(program.id, "2030-09-04"), programId: null, endMilestone: null, entries: [{ id: "e-b", sessionId: "s-a", frequency: EVERY_TIME }], repetition: { unit: "WEEK", every: 1, weekdays: [3], end: { kind: "UNTIL", date: "2030-09-30" } } });
    if (later.status !== "SAVED" || running.status !== "SAVED") throw new Error("routine");
    clock = new Date(2030, 8, 5, 12, 0);
    const saved = await services.programs.commitEdit({
      programId: program.id,
      draft: { name: "Force", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false },
      attach: [later.routine.id, running.routine.id],
      adjust: false,
      fingerprint: null,
      setting,
    });
    expect(saved.status).toBe("SAVED");
    const first = await services.planning.getRoutine(later.routine.id);
    expect(first?.startDate).toBe("2030-09-05");
    expect(first?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-11-03" });
    const second = await services.planning.getRoutine(running.routine.id);
    expect(second?.startDate).toBe("2030-09-04");
    expect(second?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-11-03" });
  });
});
