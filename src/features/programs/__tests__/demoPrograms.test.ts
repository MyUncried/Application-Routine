import { beforeAll, describe, expect, it } from "@jest/globals";

import { routineOccurrences, withExpiry } from "@/domain/planning/occurrences";
import { addDays, daysBetween, formatLocalDate, mondayOf, type Routine } from "@/domain/planning/Routine";
import { demoOutcome, demoProgramStarts, DEMO_PROGRAMS } from "@/domain/programs/demoPrograms";
import { programStatus } from "@/domain/programs/Program";
import { PlanningService } from "@/features/planning/PlanningService";
import { createDemoPrograms, type DemoReport } from "@/features/programs/demo/createDemoPrograms";
import { isDemoProgramsAvailable, PRODUCTION_BUNDLE_IDENTIFIER } from "@/features/programs/demo/demoAvailability";
import { adherenceTile, completeTile, computeProgramDashboard, painTile, type DashboardSession, type ProgramDashboard } from "@/features/programs/programDashboard";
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
import { seedMovement } from "@/infrastructure/database/testing/seedMovement";

/**
 * Programmes de démonstration (outil de développement, demande de Hermann du 28/12/2026 : « crée trois programmes déjà terminés […] Et un
 * programme libre pas encore terminé, de 8 semaines, déroulé depuis 5 semaines ») : base SQLite réelle, mêmes dépôts et services que
 * l'iPhone. Aujourd'hui : lundi 28 décembre 2026, 14 h.
 */
const NOW = new Date(2026, 11, 28, 14, 0);
const TODAY = formatLocalDate(NOW);

type World = { readonly raw: NodeSqliteDatabase; readonly report: DemoReport; readonly programs: ProgramService; readonly planning: PlanningService; readonly sessions: SessionService };

async function generate(raw: NodeSqliteDatabase, prefix: string): Promise<DemoReport> {
  let ids = 0;
  return createDemoPrograms(raw, { now: NOW, newId: () => `${prefix}-${String(++ids).padStart(5, "0")}` });
}

function servicesOf(raw: NodeSqliteDatabase): Pick<World, "programs" | "planning" | "sessions"> {
  const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(raw);
  const planning = new PlanningService({
    repository: new SqliteRoutineRepository(raw),
    newId: () => "unused",
    now: () => NOW,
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
    now: () => NOW,
  });
  return { programs, planning, sessions };
}

/** Séances du catalogue → données du tableau de bord (comme `ProgramDashboardScreen`). */
async function dashboardSessions(raw: NodeSqliteDatabase, sessions: SessionService): Promise<ReadonlyMap<string, DashboardSession>> {
  const categories = new Map((await new SqliteCategoryRepository(raw).listAll()).map((category) => [category.id, { id: category.id, name: category.name, color: category.color }] as const));
  const map = new Map<string, DashboardSession>();
  for (const record of await sessions.listCatalogueSessions()) {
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

async function dashboardOf(world: World, programId: string): Promise<ProgramDashboard> {
  const summary = (await world.programs.listSummaries()).find((candidate) => candidate.program.id === programId)!;
  return computeProgramDashboard({
    program: summary.program,
    phases: summary.phases.map((phase) => ({ name: phase.name, start: phase.start, days: phase.days })),
    reads: await world.programs.dashboardReads(),
    programId,
    sessions: await dashboardSessions(world.raw, world.sessions),
    now: NOW,
  });
}

let world: World;

beforeAll(async () => {
  const raw = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(raw);
  // Donnée existante de l'utilisateur : un mouvement de même nom qu'un mouvement de la démonstration, réutilisé tel quel.
  await seedMovement(raw, { movementId: "user-pushups", name: "Pompes", categoryId: "renforcement", bodyZoneIds: ["bras"] });
  const report = await generate(raw, "a");
  world = { raw, report, ...servicesOf(raw) };
}, 120_000);

const reportOf = (key: string) => world.report.programs.find((program) => program.key === key)!;

describe("programmes de démonstration — programmes et chronologie", () => {
  it("quatre programmes aux noms réalistes, au format de leur type, de 16, 12, 6 et 8 semaines", async () => {
    const programs = await world.programs.listPrograms();
    expect(programs.map((program) => program.name).sort()).toEqual(DEMO_PROGRAMS.map((program) => program.name).sort());
    for (const definition of DEMO_PROGRAMS) {
      const program = programs.find((candidate) => candidate.name === definition.name)!;
      expect(program.format).toBe(definition.format);
      expect(daysBetween(program.startDate, program.endDate) + 1).toBe(definition.weeks * 7);
    }
  });

  it("chronologie sans chevauchement : marathon, cycle, reprise terminés ; programme libre commencé il y a 5 semaines, en cours", () => {
    const order = ["MARATHON", "CYCLE", "RECOVERY", "FREE"].map(reportOf);
    for (let index = 1; index < order.length; index += 1) expect(order[index]!.startDate > order[index - 1]!.endDate).toBe(true);
    expect(reportOf("FREE").startDate).toBe(addDays(mondayOf(TODAY), -35));
    expect(demoProgramStarts(TODAY).FREE).toBe(reportOf("FREE").startDate);
    for (const key of ["MARATHON", "CYCLE", "RECOVERY"]) expect(programStatus({ endDate: reportOf(key).endDate, terminatedAt: null }, TODAY)).toBe("TERMINATED");
    expect(programStatus({ endDate: reportOf("FREE").endDate, terminatedAt: null }, TODAY)).toBe("ACTIVE");
  });

  it("phases du format : Base / Développement / Affûtage, 3 cycles de charge et d'allègement, Mobilité / Renforcement / Retour au sport", async () => {
    const summaries = await world.programs.listSummaries();
    const phases = (key: string) => summaries.find((summary) => summary.program.id === reportOf(key).programId)!.phases.map((phase) => phase.name);
    expect(phases("MARATHON")).toEqual(["Base", "Développement", "Affûtage"]);
    expect(phases("CYCLE")).toEqual(["Charge 1", "Allégée 1", "Charge 2", "Allégée 2", "Charge 3", "Allégée 3"]);
    expect(phases("RECOVERY")).toEqual(["Mobilité", "Renforcement", "Retour au sport"]);
  });

  it("paliers du cycle : un palier par charge, avec une progression", async () => {
    const rows = await world.raw.getAllAsync<{ routine_id: string; n: number }>(
      "SELECT routine_id, count(*) AS n FROM routine_levels WHERE routine_id IN (SELECT id FROM routines WHERE program_id = ?) GROUP BY routine_id",
      [reportOf("CYCLE").programId],
    );
    expect(rows).toHaveLength(3);
    for (const row of rows) expect(row.n).toBe(3);
  });
});

describe("programmes de démonstration — historique", () => {
  it("chaque créneau passé est réalisé (terminé, partiel ou abandonné) ou manqué ; les nombres enregistrés sont ceux du rapport", async () => {
    for (const program of world.report.programs) {
      const rows = await world.raw.getAllAsync<{ business_status: string; n: number }>(
        "SELECT business_status, count(*) AS n FROM executions WHERE program_id = ? GROUP BY business_status",
        [program.programId],
      );
      const count = (status: string) => rows.find((row) => row.business_status === status)?.n ?? 0;
      // Séance replanifiée réalisée (programme libre) : une exécution de plus, qui compte à la place du créneau manqué.
      const replanned = program.key === "FREE" ? 1 : 0;
      expect(count("COMPLETED")).toBe(program.completed + replanned);
      expect(count("PARTIAL")).toBe(program.partial);
      expect(count("INTERRUPTED")).toBe(program.interrupted);
      expect(program.completed + program.partial + program.interrupted + program.missed + program.catchUp + program.upcoming).toBe(program.slots);
    }
    const all = world.report.programs.reduce((sum, program) => ({ done: sum.done + program.completed, partial: sum.partial + program.partial, missed: sum.missed + program.missed }), { done: 0, partial: 0, missed: 0 });
    expect(all.partial).toBeGreaterThan(0);
    expect(all.missed).toBeGreaterThan(0);
    expect(all.done).toBeGreaterThan(all.partial + all.missed);
    expect(reportOf("MARATHON").upcoming + reportOf("CYCLE").upcoming + reportOf("RECOVERY").upcoming).toBe(0);
  });

  it("vraies durées (début et fin) et distances mesurées des sorties de course", async () => {
    const rows = await world.raw.getAllAsync<{ started_at: string; ended_at: string | null; name: string }>(
      "SELECT started_at, ended_at, json_extract(snapshot_json, '$.name') AS name FROM executions",
    );
    expect(rows.every((row) => row.ended_at !== null && row.ended_at > row.started_at && row.ended_at < NOW.toISOString())).toBe(true);
    const race = rows.find((row) => row.name === "Marathon — jour J")!;
    const minutes = (new Date(race.ended_at!).getTime() - new Date(race.started_at).getTime()) / 60_000;
    expect(minutes).toBeGreaterThan(200);
    expect(minutes).toBeLessThan(260);
    // Séance terminée : chaque effort chronométré mené à (presque) son terme.
    const efforts = await world.raw.getAllAsync<{ payload_json: string }>(
      "SELECT r.payload_json FROM execution_results r JOIN executions e ON e.id = r.execution_id WHERE e.business_status = 'COMPLETED' AND json_extract(r.payload_json, '$.leafKind') = 'ACTIVITY' AND json_extract(r.payload_json, '$.plannedMs') IS NOT NULL",
    );
    expect(efforts.length).toBeGreaterThan(100);
    for (const effort of efforts) {
      const result = JSON.parse(effort.payload_json) as { cumulativeActiveMs: number; plannedMs: number };
      expect(result.cumulativeActiveMs).toBeGreaterThanOrEqual(result.plannedMs * 0.93);
    }
    const distances = await new SqliteExecutionRepository(world.raw).distancesByExecution();
    expect(distances.size).toBeGreaterThan(50);
  });

  it("le marathon apparaît dans « Terminés » avec un historique cohérent (x / N)", async () => {
    const dashboard = await dashboardOf(world, reportOf("MARATHON").programId);
    const marathon = reportOf("MARATHON");
    expect(dashboard.counts.total).toBe(marathon.slots);
    expect(dashboard.counts.done).toBe(marathon.completed + marathon.partial + marathon.interrupted);
    expect(dashboard.counts.missed).toBe(marathon.missed);
    expect(dashboard.distance).not.toBeNull();
  });

  it("historique stable : le même créneau donne le même résultat", () => {
    expect(demoOutcome("MARATHON:2026-01-06T18:30:s")).toBe(demoOutcome("MARATHON:2026-01-06T18:30:s"));
  });
});

describe("programmes de démonstration — programme libre en cours", () => {
  it("une manquée encore rattrapable : dernier créneau passé, non réalisé, délai de rattrapage en cours", async () => {
    const catchUp = world.report.catchUp!;
    const routine = (await world.planning.getRoutine(catchUp.routineId))!;
    const occurrence = withExpiry(routineOccurrences(routine), NOW).find((candidate) => candidate.key === catchUp.occurrenceKey)!;
    expect(occurrence.date <= TODAY).toBe(true);
    expect(occurrence.expired).not.toBe(true);
    expect(occurrence.catchUpEnd! > NOW.getTime()).toBe(true);
    const executed = await world.raw.getFirstAsync("SELECT 1 FROM occurrence_executions WHERE routine_id = ? AND occurrence_key = ?", [catchUp.routineId, catchUp.occurrenceKey]);
    expect(executed).toBeNull();
  });

  it("D-721 : une manquée replanifiée puis réalisée, et une manquée replanifiée demain, pas encore faite", async () => {
    const done = world.report.replannedDone!;
    const pending = world.report.replannedPending!;
    const doneRoutine = (await world.planning.getRoutine(done.routineId)) as Routine;
    const pendingRoutine = (await world.planning.getRoutine(pending.routineId)) as Routine;
    expect(`${doneRoutine.replacesSlot!.routineId}|${doneRoutine.replacesSlot!.occurrenceKey}`).toBe(done.replaces);
    expect(`${pendingRoutine.replacesSlot!.routineId}|${pendingRoutine.replacesSlot!.occurrenceKey}`).toBe(pending.replaces);
    expect(pendingRoutine.startDate).toBe(addDays(TODAY, 1));
    const dashboard = await dashboardOf(world, reportOf("FREE").programId);
    // La replanifiée réalisée annule la manquée ; la replanifiée à venir la laisse manquée.
    expect(dashboard.missed.some((item) => `${item.routineId}|${item.occurrenceKey}` === done.replaces)).toBe(false);
    expect(dashboard.missed.some((item) => `${item.routineId}|${item.occurrenceKey}` === pending.replaces)).toBe(true);
  });

  it("tableau de bord du programme libre : valeurs non vides et cohérentes", async () => {
    const free = reportOf("FREE");
    const dashboard = await dashboardOf(world, free.programId);
    expect(dashboard.totalWeeks).toBe(8);
    expect(dashboard.currentWeek).toBe(6);
    expect(dashboard.counts.total).toBe(free.slots);
    expect(dashboard.counts.done).toBe(free.completed + free.partial + free.interrupted + 1);
    expect(dashboard.counts.missed).toBe(free.missed - 1);
    expect(dashboard.duration.total).toBeGreaterThan(0);
    expect(dashboard.duration.weeks.length).toBe(6);
    expect(dashboard.distance!.total).toBeGreaterThan(0);
    expect(dashboard.cumul.categories.length).toBeGreaterThan(1);
    expect(dashboard.cumul.zones.length).toBeGreaterThan(3);
    expect(dashboard.evolution.donePercent).toHaveLength(6);
    expect(dashboard.distribution.CATEGORY.values.length).toBeGreaterThan(1);
    const hours = (seconds: number) => Math.round((seconds / 3600) * 10) / 10;
    // Valeurs citées dans le rapport de mission.
    console.log(
      JSON.stringify({
        semaine: `${dashboard.currentWeek} / ${dashboard.totalWeeks}`,
        seances: dashboard.counts,
        heures: hours(dashboard.duration.total),
        cetteSemaineMin: Math.round(dashboard.duration.thisWeek / 60),
        km: Math.round(dashboard.distance!.total / 1e9),
        manquees: dashboard.missed.map((item) => `${item.name} ${item.date} (${item.lateDays} j)`),
        categories: dashboard.cumul.categories.map((line) => `${line.name} ${line.done}/${line.planned}`),
        ecart: dashboard.evolution.gap,
      }),
    );
  });
});

/**
 * Programme terminé (Hermann, 28/12/2026 : « Le tableau de bord de suivi du programme doit rester actif pour les programmes terminés ») :
 * tableau de bord de la Reprise (6 semaines, terminée le 15/11/2026), sur toute sa durée.
 */
describe("programmes de démonstration — tableau de bord d'un programme terminé", () => {
  it("Reprise : terminé, S6 / 6 ; réalisées + manquées = créneaux ; cumul et évolution sur les 6 semaines", async () => {
    const recovery = reportOf("RECOVERY");
    const dashboard = await dashboardOf(world, recovery.programId);
    expect(dashboard.finished).toBe(true);
    expect([dashboard.currentWeek, dashboard.totalWeeks]).toEqual([6, 6]);
    expect(dashboard.phase).toBeNull();
    expect(dashboard.counts).toEqual({ done: recovery.completed + recovery.partial + recovery.interrupted, missed: recovery.missed, total: recovery.slots, completed: recovery.completed });
    expect(dashboard.counts.done + dashboard.counts.missed).toBe(dashboard.counts.total);
    expect(dashboard.missed).toHaveLength(recovery.missed);
    expect(dashboard.duration.weeks).toHaveLength(6);
    expect(dashboard.duration.weeks.some((week) => week.current)).toBe(false);
    expect(dashboard.evolution.donePercent).toHaveLength(6);
    expect(dashboard.evolution.gap).toBe(recovery.missed === 0 ? null : recovery.missed);
    for (const line of dashboard.cumul.categories) expect(line.done + line.missed).toBe(line.planned);
    const hours = (seconds: number) => Math.round((seconds / 3600) * 10) / 10;
    // Valeurs citées dans le rapport de mission (cahier de recette).
    console.log(
      JSON.stringify({
        seances: dashboard.counts,
        heures: hours(dashboard.duration.total),
        manquees: dashboard.missed.map((item) => `${item.name} ${item.date}`),
        categories: dashboard.cumul.categories.map((line) => `${line.name} ${line.done}/${line.planned} (${line.missed} m)`),
      }),
    );
  });
});

/**
 * Tuiles Adhérence, Complètes et Douleur (Hermann, 28/12/2026) : la Reprise (terminée) et le programme libre (en cours) activent le suivi de
 * la douleur (D-551, accord donné) et ont des relevés d'avant la séance — pour que la tuile Douleur soit visible ; marathon et cycle non.
 */
describe("programmes de démonstration — tuiles du tableau de bord", () => {
  it("suivi de la douleur et relevés d'avant la séance : Reprise et programme libre seulement ; accord donné (D-551)", async () => {
    expect(await world.programs.painConsentAt()).not.toBeNull();
    const tiles: Record<string, unknown> = {};
    for (const key of ["MARATHON", "CYCLE", "RECOVERY", "FREE"]) {
      const report = reportOf(key);
      const dashboard = await dashboardOf(world, report.programId);
      const tracked = key === "RECOVERY" || key === "FREE";
      expect(dashboard.pain === null).toBe(!tracked);
      expect(dashboard.counts.completed).toBe(report.completed + (key === "FREE" ? 1 : 0));
      const pain = dashboard.pain === null ? null : painTile(dashboard.pain);
      if (tracked) {
        expect(dashboard.pain!.days.length).toBeGreaterThan(10);
        for (const day of dashboard.pain!.days) expect(day.value).toBeGreaterThanOrEqual(0);
        // Reprise terminée : sa dernière semaine a des relevés. Programme libre : aujourd'hui lundi, aucun créneau le lundi — « — / 10 » tant
        // qu'aucune séance n'est faite cette semaine (le créneau rattrapable de dimanche peut l'être).
        if (key === "RECOVERY") expect(pain!.average).not.toBeNull();
        else expect(pain!.average).toBeNull();
      }
      tiles[key] = { adherence: adherenceTile(dashboard.counts), complete: completeTile(dashboard.counts), pain };
    }
    // Valeurs citées dans le rapport de mission (cahier de recette).
    console.log(JSON.stringify(tiles));
  });
});

describe("programmes de démonstration — appuis répétés et données existantes", () => {
  it("le mouvement existant de même nom est réutilisé tel quel", async () => {
    const pushUps = await world.raw.getAllAsync<{ id: string; category_id: string }>("SELECT id, category_id FROM movements WHERE normalized_name = 'pompes'");
    expect(pushUps).toEqual([{ id: "user-pushups", category_id: "renforcement" }]);
    const used = await world.raw.getFirstAsync<{ n: number }>("SELECT count(*) AS n FROM activities WHERE source_movement_id = 'user-pushups'");
    expect(used!.n).toBeGreaterThan(0);
  });

  it("un second appui recrée un jeu complet, sans modifier le premier : séances aux noms libres, mêmes mouvements", async () => {
    const before = await world.raw.getFirstAsync<{ movements: number; executions: number; updated: string }>(
      "SELECT (SELECT count(*) FROM movements) AS movements, (SELECT count(*) FROM executions) AS executions, (SELECT max(updated_at) FROM programs) AS updated",
    );
    const second = await generate(world.raw, "b");
    expect(second.programs).toHaveLength(4);
    const after = await world.raw.getFirstAsync<{ movements: number; executions: number; programs: number }>(
      "SELECT (SELECT count(*) FROM movements) AS movements, (SELECT count(*) FROM executions) AS executions, (SELECT count(*) FROM programs) AS programs",
    );
    expect(after!.movements).toBe(before!.movements);
    expect(after!.programs).toBe(8);
    expect(after!.executions).toBeGreaterThan(before!.executions);
    const first = await world.raw.getAllAsync<{ updated_at: string }>("SELECT updated_at FROM programs WHERE id IN (?, ?, ?, ?)", world.report.programs.map((program) => program.programId));
    expect(first.every((row) => row.updated_at <= before!.updated)).toBe(true);
    const names = (await world.sessions.listActiveSessions()).map((session) => session.name);
    expect(names).toContain("Footing 45 min");
    expect(names).toContain("Footing 45 min (2)");
  }, 120_000);
});

describe("programmes de démonstration — disponibilité du bouton", () => {
  it("visible seulement en développement, hors de l'identifiant de production", () => {
    expect(isDemoProgramsAvailable(true, "com.ankusha.kodjo.bmad")).toBe(true);
    expect(isDemoProgramsAvailable(true, "com.ankusha.kodjo.dev")).toBe(true);
    expect(isDemoProgramsAvailable(true, PRODUCTION_BUNDLE_IDENTIFIER)).toBe(false);
    expect(isDemoProgramsAvailable(false, "com.ankusha.kodjo.bmad")).toBe(false);
    expect(isDemoProgramsAvailable(true, null)).toBe(false);
  });
});
