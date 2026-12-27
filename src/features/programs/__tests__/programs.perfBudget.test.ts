import { describe, expect, it } from "@jest/globals";

import { occurrenceInstant, type Routine } from "@/domain/planning/Routine";
import { routineOccurrences } from "@/domain/planning/occurrences";
import { programPhase, type Program } from "@/domain/programs/Program";
import type { ProgramRepository } from "@/domain/programs/ProgramRepository";
import type { PlanningService } from "@/features/planning/PlanningService";
import { programFormatOf, summaryPhases, type ProgramCarouselDetails, type ProgramDraftState, type ProgramNextSession, type ProgramService, type ProgramSummary } from "@/features/programs/ProgramService";
import { perfWorld, resetStats, seedCycleProgram, seedPrograms, type PerfWorld, type QueryStats } from "@/features/programs/testing/programPerfWorld";

/**
 * Performance des listes (règle permanente, décision de Hermann du 27/12/2026, points 17 et 18 ; audit indépendant F01, F03) : requêtes
 * comptées en base SQLite réelle (`node:sqlite`, mêmes dépôts que l'iPhone), avant / après, et équivalence avec l'ancien calcul.
 *
 * Mesures AVANT (code de départ `4df4ad3c2`, mêmes scénarios exécutés dans un arbre temporaire à ce commit) :
 * - ouverture de la modale, programme en cycles : 5 routines → 746 requêtes (731 SELECT, 1 064 lignes) ; 10 routines → 1 416 (1 391 SELECT,
 *   1 734 lignes) — brouillon complet avant tout affichage ;
 * - brouillon après une modification : 5 routines → 735 (720 SELECT) ; 10 routines → 1 405 (1 380 SELECT) ;
 * - carrousel : 4 programmes → 44 (258 lignes) ; 16 → 176 (3 720 lignes) — noms et archives lus par une requête légère dans ce banc ; sur
 *   l'iPhone, deux catalogues complets des séances par carte ;
 * - `listSummaries`, 22 programmes → 65 (1 901 lignes ; historique lu 34 fois, calendrier 22 fois).
 */

const selects = (stats: QueryStats) => [...stats.byKind].filter(([sql]) => /^select/i.test(sql)).reduce((sum, [, n]) => sum + n, 0);

function report(label: string, stats: QueryStats, ms: number) {
  process.stdout.write(`\n=== ${label} : ${stats.queries} requêtes (${selects(stats)} SELECT), ${stats.rows} lignes lues, ${ms.toFixed(0)} ms (node:sqlite)\n`);
}

/** Ancien `carouselDetails` (code de départ), recopié pour l'équivalence. */
async function legacyCarouselDetails(programs: ProgramService, program: Program): Promise<ProgramCarouselDetails> {
  const deps = (programs as unknown as { deps: { repository: ProgramRepository; planning: PlanningService; sessionNames: () => Promise<ReadonlyMap<string, string>>; archivedSessionIds: () => Promise<ReadonlySet<string>>; now: () => Date } }).deps;
  const [routines, feedbacks, names, isStarted, archived] = await Promise.all([
    programs.routinesOf(program.id),
    deps.repository.executionFeedbacks(program.id),
    deps.sessionNames(),
    deps.planning.occurrenceStartedTest(),
    deps.archivedSessionIds(),
  ]);
  const { done, total, counted } = await legacyPeriodDone(deps.planning, routines, program.startDate, program.endDate, (id) => archived.has(id));
  const shown = program.painTracking ? feedbacks : feedbacks.filter((item) => counted.has(item.executionId));
  const now = deps.now();
  let next: ProgramNextSession | null = null;
  for (const routine of routines)
    for (const occurrence of routineOccurrences(routine, isStarted)) {
      if (occurrence.started || occurrence.date < program.startDate || occurrence.date > program.endDate) continue;
      if (occurrenceInstant(occurrence.date, occurrence.time) < now) continue;
      if (next !== null && `${next.date}T${next.time}` <= `${occurrence.date}T${occurrence.time}`) continue;
      const sessionId = occurrence.contents[0]?.sessionId;
      next = { date: occurrence.date, time: occurrence.time, sessionName: sessionId === undefined ? null : (names.get(sessionId) ?? null) };
    }
  return { progress: { done, total }, feedbacks: shown, next };
}

/** Ancien `PlanningService.periodDone` (recherche par `find`), recopié pour l'équivalence. */
async function legacyPeriodDone(planning: PlanningService, routines: readonly Routine[], start: string, end: string, isArchived: (id: string) => boolean) {
  const executions = await planning.listOccurrenceExecutions();
  const latest = new Map<string, (typeof executions)[number]>();
  for (const execution of executions) {
    if (execution.businessStatus === null) continue;
    const key = `${execution.routineId}|${execution.occurrenceKey}|${execution.rank}`;
    const current = latest.get(key);
    if (current === undefined || current.startedAt < execution.startedAt) latest.set(key, execution);
  }
  const isStarted = await planning.occurrenceStartedTest();
  let done = 0;
  let total = 0;
  const counted = new Set<string>();
  for (const routine of routines)
    for (const occurrence of routineOccurrences(routine, isStarted)) {
      if (occurrence.date < start || occurrence.date > end) continue;
      for (const content of occurrence.contents) {
        const ranked = latest.get(`${routine.id}|${occurrence.key}|${content.rank + 1}`);
        const execution =
          ranked !== undefined && (ranked.sessionId == null || ranked.sessionId === content.sessionId)
            ? ranked
            : [...latest.values()].find((c) => c.routineId === routine.id && c.occurrenceKey === occurrence.key && c.sessionId === content.sessionId && !counted.has(c.executionId));
        if (isArchived(content.sessionId) && execution === undefined) continue;
        total += 1;
        if (execution !== undefined && execution.businessStatus !== null) {
          done += 1;
          counted.add(execution.executionId);
        }
      }
    }
  return { done, total, counted };
}

/** Ancien `listSummaries` (code de départ), recopié pour l'équivalence. */
async function legacySummaries(w: PerfWorld): Promise<readonly ProgramSummary[]> {
  const deps = (w.programs as unknown as { deps: { repository: ProgramRepository; archivedSessionIds: () => Promise<ReadonlySet<string>> } }).deps;
  const [programs, routines, archived] = await Promise.all([deps.repository.list(), w.planning.listRoutines(), deps.archivedSessionIds()]);
  const today = w.programs.today();
  return Promise.all(
    programs.map(async (program) => {
      const own = routines.filter((routine) => routine.programId === program.id);
      const inPeriod = await w.planning.periodSessionsFor(own, program.startDate, program.endDate);
      const sessions = new Set([...inPeriod.values()].flatMap((ids) => [...ids]));
      const versions = await deps.repository.calendarVersions(program.id);
      const progress = programPhase(program, today) === "IN_PROGRESS" ? await legacyPeriodDone(w.planning, own, program.startDate, program.endDate, (id) => archived.has(id)) : null;
      return {
        program,
        routineCount: inPeriod.size,
        sessionCount: sessions.size,
        phases: summaryPhases(program, versions),
        format: programFormatOf(program, versions),
        progress: progress === null || progress.total === 0 ? null : { done: progress.done, total: progress.total },
      };
    }),
  );
}

/** Ce que l'écran lit de l'état (routines, plan, paliers, versions, `differs`) ; date de modification exclue. */
function shown(state: ProgramDraftState | null) {
  if (state === null) return null;
  const { updatedAt: _u, ...program } = state.program;
  return {
    program,
    versions: state.versions,
    routines: state.routines.map(({ updatedAt: _r, ...routine }) => routine),
    plan: state.plan,
    levelSummaries: [...state.levelSummaries],
    levelStarts: [...state.levelStarts],
    differs: state.differs,
  };
}

describe("modale du programme : ouverture sans modification (audit F01)", () => {
  it.each([5, 10])("programme en cycles, %i routines avec paliers : état enregistré lu en requêtes bornées, identique au brouillon d'une édition vide", async (member) => {
    const w = await perfWorld(new Date(2030, 7, 10, 12, 0));
    const { programId, edit } = await seedCycleProgram(w, member, 20);
    const program = (await w.programs.getProgram(programId))!;
    resetStats(w.stats);
    const t0 = performance.now();
    // Lectures de l'écran à l'ouverture : programme et calendrier, routines, vue mémorisée, état enregistré.
    await Promise.all([w.programs.getProgram(programId), w.programs.calendarVersions(programId), w.programs.routinesOf(programId), w.programs.planView(programId)]);
    const saved = await w.programs.savedState(programId, program.startDate, program.endDate);
    const ms = performance.now() - t0;
    report(`APRÈS ouverture de la modale, ${member} routines`, w.stats, ms);
    // Budget fixe, quel que soit le nombre de routines (AVANT : 746 pour 5, 1 416 pour 10).
    expect(w.stats.queries).toBeLessThanOrEqual(40);
    expect(saved?.routines).toHaveLength(member);
    // Confirmation par le brouillon de l'édition vide, après l'affichage (AVANT : ce brouillon seul, 735 et 1 405 requêtes, précédait
    // tout affichage) : lectures répétées supprimées, une routine reste lue par routine.
    resetStats(w.stats);
    const t1 = performance.now();
    const draft = await w.programs.draft(edit, program.startDate, program.endDate);
    report(`APRÈS confirmation par le brouillon, ${member} routines`, w.stats, performance.now() - t1);
    expect(w.stats.queries).toBeLessThanOrEqual(40 + 32 * member);
    expect(draft?.differs).toBe(false);
    expect(shown(saved)).toEqual(shown(draft));
    expect([...saved!.levelStarts.values()].every((starts) => starts.length > 0)).toBe(true);
  });

  it.each([5, 10])("brouillon après une vraie modification, %i routines : moins de requêtes qu'avant, et le même état que l'enregistrement qui suit", async (member) => {
    const w = await perfWorld(new Date(2030, 7, 10, 12, 0));
    const { programId, edit } = await seedCycleProgram(w, member, 20);
    const program = (await w.programs.getProgram(programId))!;
    const changed = { ...edit, draft: { ...edit.draft, name: "Prépa 2" } };
    resetStats(w.stats);
    const t0 = performance.now();
    const draft = await w.programs.draft(changed, program.startDate, program.endDate);
    report(`APRÈS brouillon modifié, ${member} routines`, w.stats, performance.now() - t0);
    // AVANT : 735 (5 routines) et 1 405 (10 routines) requêtes pour ce calcul.
    expect(w.stats.queries).toBeLessThanOrEqual(40 + 32 * member);
    expect(draft?.differs).toBe(true);
    const committed = await w.programs.commitEdit(changed);
    expect(committed.status).toBe("SAVED");
    const after = await w.programs.savedState(programId, program.startDate, program.endDate);
    expect({ ...shown(after), differs: true }).toEqual(shown(draft));
  });
});

describe("carrousel des programmes (audit F03)", () => {
  it.each([4, 16])("%i programmes : données communes lues une fois, cartes identiques à l'ancien calcul", async (count) => {
    const w = await perfWorld(new Date(2030, 7, 1));
    await seedPrograms(w, count);
    const programs = (await w.programs.listSummaries()).map((summary) => summary.program);
    resetStats(w.stats);
    const t0 = performance.now();
    const details = await w.programs.carouselDetailsFor(programs);
    report(`APRÈS carrousel, ${count} programmes`, w.stats, performance.now() - t0);
    // AVANT : 11 requêtes par carte (44 pour 4, 176 pour 16).
    expect(w.stats.queries).toBeLessThanOrEqual(10);
    for (const program of programs) expect(details.get(program.id)).toEqual(await legacyCarouselDetails(w.programs, program));
    expect([...details.values()].some((item) => item.progress.done > 0 && item.feedbacks.length > 0 && item.next !== null)).toBe(true);
  });

  it("calcul à la demande : une source lue une fois sert chaque carte, mémorisée", async () => {
    const w = await perfWorld(new Date(2030, 7, 1));
    await seedPrograms(w, 4);
    const programs = (await w.programs.listSummaries()).map((summary) => summary.program);
    const source = await w.programs.carouselSource(programs);
    resetStats(w.stats);
    const first = source.details(programs[0]!);
    expect(source.details(programs[0]!)).toBe(first);
    expect(w.stats.queries).toBe(0);
    expect(source.details({ ...programs[0]!, id: "inconnu" })).toBeNull();
  });
});

describe("catalogue des programmes : listSummaries", () => {
  it("22 programmes : requêtes bornées, cartes identiques à l'ancien calcul", async () => {
    const w = await perfWorld(new Date(2030, 7, 1));
    await seedPrograms(w, 22);
    const legacy = await legacySummaries(w);
    resetStats(w.stats);
    const t0 = performance.now();
    const list = await w.programs.listSummaries();
    report("APRÈS listSummaries, 22 programmes", w.stats, performance.now() - t0);
    // AVANT : 65 requêtes.
    expect(w.stats.queries).toBeLessThanOrEqual(12);
    expect(list).toEqual(legacy);
    expect(list.some((summary) => summary.progress !== null && summary.progress.done > 0)).toBe(true);
  });
});
