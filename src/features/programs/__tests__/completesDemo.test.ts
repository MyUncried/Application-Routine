import { describe, expect, it } from "@jest/globals";

import { formatLocalDate, mondayOf } from "@/domain/planning/Routine";
import { COMPLETES_DEMO_PREFIX, COMPLETES_DEMO_PROGRAMS, completesDemoStart, type CompletesDemoKey } from "@/domain/programs/completesDemoPrograms";
import { programStatus } from "@/domain/programs/Program";
import { buildMovementDimensionData } from "@/features/catalogue/movementDimensionData";
import { PlanningService } from "@/features/planning/PlanningService";
import { createCompletesDemo, type CompletesDemoReport } from "@/features/programs/demo/createCompletesDemo";
import { isDemoProgramsAvailable, PRODUCTION_BUNDLE_IDENTIFIER } from "@/features/programs/demo/demoAvailability";
import { programWeekOf } from "@/features/programs/programDashboard";
import { computeCompletions, type ProgramCompletions } from "@/features/programs/programCompletions";
import { completionSessionsOf, programRealizedExecutions } from "@/features/programs/programCompletionsData";
import { ProgramService } from "@/features/programs/ProgramService";
import { projectSessionForCatalogue } from "@/features/sessions/sessionCatalogueProjection";
import { SessionService } from "@/features/sessions/SessionService";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteCategoryRepository } from "@/infrastructure/database/repositories/SqliteCategoryRepository";
import { SqliteExecutionFeedbackRepository } from "@/infrastructure/database/repositories/SqliteExecutionFeedbackRepository";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Jeux de test de l'écran Complètes (outil de développement, 31/12/2026 ; Hermann : « Je ne peux ni visualisé les différents écrans ni
 * tester s'il n'y a pas de scénarios et de données de test »). Base SQLite réelle, générateur réel, puis lecture et calculs de l'écran
 * (`completionReads`, `completionSessionsOf`, `computeCompletions`) : chaque programme affiche l'état annoncé par son nom. Deux dates
 * « aujourd'hui » (un jeudi et un lundi) prouvent que la chronologie relative tient.
 */
const DATES: readonly Date[] = [new Date(2026, 11, 31, 15, 0), new Date(2027, 0, 11, 8, 30)];

type Generated = { readonly raw: NodeSqliteDatabase; readonly now: Date; readonly report: CompletesDemoReport; readonly programs: ProgramService; readonly sessions: SessionService };

async function generate(now: Date, raw: NodeSqliteDatabase = NodeSqliteDatabase.openInMemory(), migrate = true): Promise<Generated> {
  if (migrate) await migrateDatabase(raw);
  let ids = 0;
  const prefix = `t${Math.round(Math.random() * 1e6)}-`;
  const report = await createCompletesDemo(raw, { now, newId: () => `${prefix}${String(++ids).padStart(5, "0")}` });
  const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(raw);
  const planning = new PlanningService({
    repository: new SqliteRoutineRepository(raw),
    newId: () => "unused",
    now: () => now,
    occurrenceExecutions: () => occurrenceExecutions.list(),
    reminders: { refresh: async () => undefined, ensurePermission: async () => true, isPermitted: async () => true },
  });
  const sessions = new SessionService(new SqliteSessionRepository(raw));
  const executions = new SqliteExecutionRepository(raw);
  const programs = new ProgramService({
    repository: new SqliteProgramRepository(raw),
    planning,
    feedback: new SqliteExecutionFeedbackRepository(raw),
    sessionNames: async () => new Map((await sessions.listCatalogueSessionHeads()).map((record) => [record.id, record.name])),
    archivedSessionIds: async () => new Set(),
    executionTimes: () => executions.listForAgenda(),
    executionDistances: () => executions.distancesByExecution(),
    completionData: (executionIds) => executions.completionDataFor(executionIds),
    newId: () => "unused",
    now: () => now,
  });
  return { raw, now, report, programs, sessions };
}

/** Lecture et calculs de l'écran Complètes, comme `ProgramDashboardScreen`. */
async function completionsOf(world: Generated, key: CompletesDemoKey): Promise<ProgramCompletions> {
  const programId = world.report.programs.find((program) => program.key === key)!.programId;
  const summary = (await world.programs.listSummaries()).find((candidate) => candidate.program.id === programId)!;
  const reads = await world.programs.dashboardReads();
  const executionIds = programRealizedExecutions(summary.program, programId, reads).map((item) => item.execution.executionId);
  const completion = await world.programs.completionReads(programId, executionIds);
  const categories = new Map((await new SqliteCategoryRepository(world.raw).listAll()).map((category) => [category.id, { id: category.id, name: category.name, color: category.color }] as const));
  const info = new Map<string, { readonly name: string; readonly durationSeconds: number | null }>();
  const categoryNames = new Map<string, string>();
  for (const record of await world.sessions.listCatalogueSessions()) {
    const projection = projectSessionForCatalogue(record, categories);
    info.set(projection.id, { name: projection.name, durationSeconds: projection.duration.kind === "exact" && projection.duration.seconds > 0 ? projection.duration.seconds : null });
    for (const category of projection.categories) categoryNames.set(category.id, category.name);
  }
  const dimensions = buildMovementDimensionData({
    classifications: new Map(),
    equipmentNames: new Map(),
    movementEquipment: new Map(),
    importedEquipment: new Map(),
    movementGesturalFamilies: await new SqliteMovementRepository(world.raw, () => "unused").listGesturalFamiliesByMovement(),
  });
  const today = formatLocalDate(world.now);
  return computeCompletions({
    sessions: completionSessionsOf({ program: summary.program, programId, reads, data: completion.data, sessions: info, categoryNames, dimensions }),
    painTracked: summary.program.painTracking,
    actions: completion.actions,
    programStart: summary.program.startDate,
    currentWeek: programWeekOf(summary.program.startDate, today),
    now: world.now,
  });
}

describe.each(DATES.map((now) => [formatLocalDate(now), now] as const))("jeux de test Complètes — aujourd'hui %s", (_label, now) => {
  let world: Generated;
  const today = formatLocalDate(now);

  it("huit programmes « Test Complètes — », en cours, commencés le lundi d'il y a 6 semaines ; séances des semaines écoulées seulement", async () => {
    world = await generate(now);
    expect(world.report.programs.map((program) => program.name)).toEqual(COMPLETES_DEMO_PROGRAMS.map((program) => program.name));
    for (const program of world.report.programs) {
      expect(program.name.startsWith(COMPLETES_DEMO_PREFIX)).toBe(true);
      expect(program.startDate).toBe(completesDemoStart(today));
      expect(programStatus({ endDate: program.endDate, terminatedAt: null }, today)).toBe("ACTIVE");
    }
    const reads = await world.programs.dashboardReads();
    for (const execution of reads.executions) expect(execution.startedAt < mondayOf(today)).toBe(true);
  }, 240_000);

  it("a) sous le seuil : encart neutre « 3 sur 24 », aucune carte de piste", async () => {
    const completions = await completionsOf(world, "THRESHOLD");
    expect(completions.neutral).toEqual({ unfinished: 3, realized: 24 });
    expect(completions.thresholdReached).toBe(false);
    expect(completions.shown).toEqual([]);
    expect(completions.pain).toBeNull();
  });

  it("b) douleur : carte Douleur prioritaire ; Pompes (test) désigné, douleur 7 ; zones, nuage et point cerclé (+2 ou plus)", async () => {
    const completions = await completionsOf(world, "PAIN");
    expect(completions.priority).toBe("PAIN");
    expect(completions.thresholdReached).toBe(true);
    const pain = completions.pain!;
    expect(pain.mode).toBe("COMPARISON");
    expect(pain.exception).toMatchObject({ exerciseName: "Pompes (test)", pain: 7 });
    expect(pain.exercises.map((exercise) => exercise.name)).toEqual(["Pompes (test)"]);
    expect(pain.low.total).toBeGreaterThan(0);
    expect(pain.high.total).toBeGreaterThan(0);
    expect([...pain.low.points, ...pain.high.points].some((point) => point.rise)).toBe(true);
  });

  it("c) progression : carte Progression prioritaire (cible et charge en hausse), « Réduire la cible »", async () => {
    const completions = await completionsOf(world, "PROGRESSION");
    expect(completions.priority).toBe("PROGRESSION");
    expect(completions.progression!.factors.map((factor) => factor.factor).sort()).toEqual(["LOAD", "TARGET"]);
    expect(completions.progression!.action).toMatchObject({ kind: "TARGET", routineHasLevels: false });
  });

  it("d) durée : carte Durée prioritaire, arrêts alignés vers 25′ (« Raccourcir les séances à 25′ »)", async () => {
    const completions = await completionsOf(world, "DURATION");
    expect(completions.priority).toBe("DURATION");
    expect(completions.duration).toMatchObject({ pattern: "CAP", capSeconds: 25 * 60, alert: true });
  });

  it("e) fatigue : carte Fatigue prioritaire ; semaine type (mardi en alerte, lendemain du lundi) et paire de taux (veille contre jours reposés)", async () => {
    const completions = await completionsOf(world, "FATIGUE");
    expect(completions.priority).toBe("RHYTHM");
    const fatigue = completions.fatigue!;
    expect(fatigue.previousDay).toMatchObject({ interrupted: 5, total: 6 });
    expect(fatigue.rested.interrupted).toBe(0);
    expect(fatigue.days[1]).toMatchObject({ sessions: 6, interrupted: 5, afterSession: true, alert: true });
    expect(fatigue.days.filter((entry) => entry.usual).map((entry) => entry.index)).toEqual([0, 1, 4]);
  });

  it("f) en observation : piste Douleur « En observation », « Encore 4 séances », sans priorité", async () => {
    const completions = await completionsOf(world, "OBSERVATION");
    expect(completions.observation).toMatchObject({ track: "PAIN", action: "TARGET", subject: "Pompes (test)", remaining: 4 });
    expect(completions.priority).toBeNull();
    expect(completions.shown).toContain("PAIN");
  });

  it("g) raisons et familles : anneau des raisons (dont « Pas le temps »), familles variées, 6 séances non terminées", async () => {
    const completions = await completionsOf(world, "NATURE");
    expect(completions.reasons.map((entry) => entry.reason).sort()).toEqual(["FATIGUE", "NO_TIME", "OTHER", "PAIN", "TOO_HARD"]);
    expect(completions.reasons.find((entry) => entry.reason === "NO_TIME")!.count).toBe(2);
    expect(completions.families.length).toBeGreaterThanOrEqual(4);
    expect(completions.list).toHaveLength(6);
    expect(completions.unfinished).toBe(6);
  });

  it("h) plusieurs problèmes : Douleur, Durée et Fatigue en alerte, une seule priorité (Douleur)", async () => {
    const completions = await completionsOf(world, "MIXED");
    expect(completions.thresholdReached).toBe(true);
    expect(completions.priority).toBe("PAIN");
    expect(completions.pain!.alert).toBe(true);
    expect(completions.duration!.alert).toBe(true);
    expect(completions.fatigue!.alert).toBe(true);
  });
});

describe("jeux de test Complètes — données existantes", () => {
  it("un second appui crée de nouveaux programmes sans modifier les premiers ; mouvements des jeux réutilisés", async () => {
    const now = DATES[0]!;
    const first = await generate(now);
    const before = (await first.programs.listSummaries()).map((summary) => [summary.program.id, summary.program.name, summary.program.updatedAt]);
    const movements = await first.raw.getAllAsync<{ id: string }>("SELECT id FROM movements ORDER BY id");
    const second = await generate(now, first.raw, false);
    const after = await second.programs.listSummaries();
    expect(after).toHaveLength(before.length * 2);
    for (const [id, name, updatedAt] of before) expect(after.find((summary) => summary.program.id === id)?.program).toMatchObject({ name, updatedAt });
    expect(await first.raw.getAllAsync<{ id: string }>("SELECT id FROM movements ORDER BY id")).toEqual(movements);
  }, 240_000);

  it("visible seulement en développement, hors de l'identifiant de production", () => {
    expect(isDemoProgramsAvailable(false, "com.ankusha.kodjo.bmad")).toBe(false);
    expect(isDemoProgramsAvailable(true, PRODUCTION_BUNDLE_IDENTIFIER)).toBe(false);
    expect(isDemoProgramsAvailable(true, "com.ankusha.kodjo.bmad")).toBe(true);
  });
});
