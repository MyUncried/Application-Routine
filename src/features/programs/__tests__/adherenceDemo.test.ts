import { describe, expect, it } from "@jest/globals";

import { addDays, formatLocalDate, mondayOf, weekdayOf } from "@/domain/planning/Routine";
import { adherenceDemoStarts, ADHERENCE_DEMO_PROGRAMS } from "@/domain/programs/adherenceDemoPrograms";
import { demoProgramStarts, DEMO_PROGRAMS } from "@/domain/programs/demoPrograms";
import { programStatus } from "@/domain/programs/Program";
import { PlanningService } from "@/features/planning/PlanningService";
import { createAdherenceDemo, type AdherenceDemoReport } from "@/features/programs/demo/createAdherenceDemo";
import { ADHERENCE_LOW_PERCENT, computeProgramDashboard, type DashboardSession, type ProgramAdherence, type ProgramDashboard } from "@/features/programs/programDashboard";
import { ProgramService } from "@/features/programs/ProgramService";
import { projectSessionForCatalogue } from "@/features/sessions/sessionCatalogueProjection";
import { SessionService } from "@/features/sessions/SessionService";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteCategoryRepository } from "@/infrastructure/database/repositories/SqliteCategoryRepository";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Jeux de test de l'écran Adhérence (outil de développement, Hermann, 29/12/2026 : « Génère des jeux de test pour pouvoir tester ces
 * cas ») : base SQLite réelle, générateur réel, puis tableau de bord réel (`computeProgramDashboard`) de chaque programme — les conseils
 * attendus et les taux limites (80 %, 75 %, une seule manquée) sont vérifiés exactement, à deux dates « aujourd'hui » différentes (un lundi
 * après-midi et un dimanche soir d'une autre semaine) pour prouver que la chronologie relative tient.
 */
const DATES: readonly Date[] = [new Date(2026, 11, 28, 14, 0), new Date(2027, 0, 10, 21, 30)];

type Generated = { readonly raw: NodeSqliteDatabase; readonly now: Date; readonly report: AdherenceDemoReport; readonly programs: ProgramService; readonly sessions: SessionService };

async function generate(now: Date): Promise<Generated> {
  const raw = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(raw);
  let ids = 0;
  const report = await createAdherenceDemo(raw, { now, newId: () => `t-${String(++ids).padStart(5, "0")}` });
  const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(raw);
  const planning = new PlanningService({
    repository: new SqliteRoutineRepository(raw),
    newId: () => "unused",
    now: () => now,
    occurrenceExecutions: () => occurrenceExecutions.list(),
    reminders: { refresh: async () => undefined, ensurePermission: async () => true, isPermitted: async () => true },
  });
  const sessions = new SessionService(new SqliteSessionRepository(raw));
  const programs = new ProgramService({
    repository: new SqliteProgramRepository(raw),
    planning,
    sessionNames: async () => new Map((await sessions.listCatalogueSessionHeads()).map((record) => [record.id, record.name])),
    archivedSessionIds: async () => new Set(),
    executionTimes: () => new SqliteExecutionRepository(raw).listForAgenda(),
    executionDistances: () => new SqliteExecutionRepository(raw).distancesByExecution(),
    newId: () => "unused",
    now: () => now,
  });
  return { raw, now, report, programs, sessions };
}

/** Séances du catalogue → données du tableau de bord (comme `ProgramDashboardScreen`). */
async function dashboardSessions(world: Generated): Promise<ReadonlyMap<string, DashboardSession>> {
  const categories = new Map((await new SqliteCategoryRepository(world.raw).listAll()).map((category) => [category.id, { id: category.id, name: category.name, color: category.color }] as const));
  const map = new Map<string, DashboardSession>();
  for (const record of await world.sessions.listCatalogueSessions()) {
    const projection = projectSessionForCatalogue(record, categories);
    map.set(projection.id, {
      name: projection.name,
      categories: projection.categories.map((category) => ({ key: category.id, name: category.name, color: category.color })),
      zones: projection.bodyZoneIds.map((id) => ({ key: id, name: id })),
      durationSeconds: projection.duration.kind === "exact" && projection.duration.seconds > 0 ? projection.duration.seconds : null,
    });
  }
  return map;
}

async function dashboardOf(world: Generated, key: string): Promise<ProgramDashboard> {
  const programId = world.report.programs.find((program) => program.key === key)!.programId;
  const summary = (await world.programs.listSummaries()).find((candidate) => candidate.program.id === programId)!;
  return computeProgramDashboard({
    program: summary.program,
    phases: summary.phases.map((phase) => ({ name: phase.name, start: phase.start, days: phase.days })),
    reads: await world.programs.dashboardReads(),
    programId,
    sessions: await dashboardSessions(world),
    now: world.now,
  });
}

const routineRows = (adherence: ProgramAdherence) => adherence.routines.map((routine) => [routine.name, routine.done, routine.missed, routine.percent]);
const dayRows = (adherence: ProgramAdherence) => adherence.weekdays.filter((day) => day.percent !== null).map((day) => [day.weekday, day.done, day.missed, day.percent]);
const weekRows = (adherence: ProgramAdherence) => adherence.weeks.map((week) => [week.week, week.done, week.missed, week.pending]);

describe.each(DATES.map((now) => [formatLocalDate(now), now] as const))("jeux de test Adhérence — aujourd'hui %s", (_label, now) => {
  let world: Generated;
  const today = formatLocalDate(now);

  it("génère trois programmes ; chronologie : Adhérence 2 en cours (S6 / 8), 1 et 3 terminés, avant le jeu de démonstration", async () => {
    world = await generate(now);
    expect(world.report.programs.map((program) => program.name)).toEqual(ADHERENCE_DEMO_PROGRAMS.map((program) => program.name));
    const byKey = (key: string) => world.report.programs.find((program) => program.key === key)!;
    const [advice, limits, agenda] = [byKey("ADHERENCE_ADVICE"), byKey("ADHERENCE_LIMITS"), byKey("ADHERENCE_AGENDA")];
    for (const program of world.report.programs) expect(weekdayOf(program.startDate)).toBe(1);
    expect(limits.startDate).toBe(addDays(mondayOf(today), -35));
    expect(limits.startDate).toBe(demoProgramStarts(today).FREE);
    expect(programStatus({ endDate: limits.endDate, terminatedAt: null }, today)).toBe("ACTIVE");
    for (const program of [advice, agenda]) expect(programStatus({ endDate: program.endDate, terminatedAt: null }, today)).toBe("TERMINATED");
    // Aucun chevauchement avec les programmes terminés de démonstration ni entre les deux jeux terminés.
    expect(advice.endDate < agenda.startDate).toBe(true);
    expect(agenda.endDate < demoProgramStarts(today).MARATHON).toBe(true);
    expect(adherenceDemoStarts(today).ADHERENCE_ADVICE).toBe(advice.startDate);
    expect(DEMO_PROGRAMS).toHaveLength(4);
  }, 120_000);

  it("Adhérence 1 — les trois conseils : routine « Footing 45 min » 67 %, mercredi 67 % (une routine → sa planification), baisse S5-S6", async () => {
    const { adherence } = await dashboardOf(world, "ADHERENCE_ADVICE");
    expect(routineRows(adherence)).toEqual([
      ["Footing 45 min", 4, 2, 67],
      ["Marche active 30 min", 10, 2, 83],
      ["Mobilité douce", 6, 0, 100],
    ]);
    expect(dayRows(adherence)).toEqual([
      [1, 10, 2, 83],
      [3, 4, 2, 67],
      [6, 6, 0, 100],
    ]);
    expect(weekRows(adherence)).toEqual([
      [1, 4, 0, 0],
      [2, 3, 1, 0],
      [3, 3, 1, 0],
      [4, 4, 0, 0],
      [5, 3, 1, 0],
      [6, 3, 1, 0],
    ]);
    const marche = adherence.routines.find((routine) => routine.name === "Marche active 30 min")!;
    expect(adherence.actions.routine).toMatchObject(adherence.routines[0]!);
    expect(adherence.actions.weekday).toEqual({ weekday: 3, percent: 67, routineName: "Marche active 30 min", target: { kind: "ROUTINE", routineId: marche.routineId } });
    expect(adherence.actions.decline).toBe(true);
  });

  it("Adhérence 2 — aucun conseil : lundi 80 % exactement (2 manquées), mercredi 75 % (1 manquée), S5 100 % des échues avec une grise", async () => {
    const dashboard = await dashboardOf(world, "ADHERENCE_LIMITS");
    const { adherence } = dashboard;
    expect(dashboard.finished).toBe(false);
    expect(dashboard.currentWeek).toBe(6);
    expect(routineRows(adherence)).toEqual([
      ["Marche active 30 min", 3, 1, 75],
      ["Footing 45 min", 4, 1, 80],
      ["Mobilité douce", 4, 1, 80],
      ["Course et marche 30 min", 4, 0, 100],
    ]);
    expect(dayRows(adherence)).toEqual([
      [1, 8, 2, ADHERENCE_LOW_PERCENT],
      [3, 3, 1, 75],
      [7, 4, 0, 100],
    ]);
    // Semaine en cours (S6) : créneaux déjà passés non faits, encore rattrapables — leur nombre dépend du jour d'aujourd'hui.
    const rows = weekRows(adherence);
    expect(rows.slice(0, 5)).toEqual([
      [1, 3, 0, 0],
      [2, 3, 1, 0],
      [3, 3, 1, 0],
      [4, 3, 1, 0],
      [5, 3, 0, 1],
    ]);
    for (const [, done, missed] of rows.slice(5)) expect([done, missed]).toEqual([0, 0]);
    expect(adherence.actions).toEqual({ routine: null, weekday: null, decline: false });
    // Carte « Séances manquées » (« Ignorer » utilisable) : les 3 manquées du programme en cours.
    expect(dashboard.missed.map((item) => item.name).sort()).toEqual(["Footing 45 min", "Marche active 30 min", "Mobilité douce"]);
  });

  it("Adhérence 3 — mardi 75 % sur deux routines : le lien ouvre l'Agenda, routine nommée « Footing 45 min » ; aucun autre conseil", async () => {
    const { adherence } = await dashboardOf(world, "ADHERENCE_AGENDA");
    expect(routineRows(adherence)).toEqual([
      ["Footing 45 min", 10, 2, 83],
      ["Marche active 30 min", 5, 1, 83],
    ]);
    expect(dayRows(adherence)).toEqual([
      [2, 9, 3, 75],
      [5, 6, 0, 100],
    ]);
    const tuesday = addDays(today, (2 - weekdayOf(today) + 7) % 7);
    expect(adherence.actions).toEqual({
      routine: null,
      weekday: { weekday: 2, percent: 75, routineName: "Footing 45 min", target: { kind: "AGENDA", day: tuesday } },
      decline: false,
    });
  });
});
