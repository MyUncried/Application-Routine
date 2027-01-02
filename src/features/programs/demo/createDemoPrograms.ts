import { EXECUTION_PARAMETERS_VERSION, numberTarget, type ExecutionParameters } from "@/domain/activities/ExecutionParameters";
import { normalizeMovementName, type Movement } from "@/domain/activities/Movement";
import { gpsDistanceResult } from "@/domain/execution/distanceResult";
import { createInitialState, transition, type EngineEnv, type EngineEvent, type EngineState, type ResultChange, type StepResult } from "@/domain/execution/kernel";
import { compileExecutablePlan, EXECUTABLE_PLAN_VERSION } from "@/domain/execution/plan";
import { executionEnv } from "@/domain/execution/policies";
import { businessStatusOf, occurrenceResults, type BusinessStatus } from "@/domain/execution/results";
import { ENGINE_STATE_VERSION } from "@/domain/execution/kernel";
import type { FeedbackFeeling, StopReason } from "@/domain/feedback/ExecutionFeedbackRepository";
import { applyLevel, reduceVolume } from "@/domain/planning/levelApplication";
import { routineOccurrences, withExpiry } from "@/domain/planning/occurrences";
import type { OccurrenceLink } from "@/domain/planning/occurrenceExecutions";
import {
  addDays,
  daysBetween,
  deloadPercentOn,
  EVERY_TIME,
  formatLocalDate,
  occurrenceInstant,
  type LocalDate,
  type Routine,
  type RoutineDraft,
} from "@/domain/planning/Routine";
import {
  DEMO_MOVEMENTS,
  DEMO_PROGRAMS,
  DEMO_SESSIONS,
  demoOutcome,
  demoPainBefore,
  demoProgramDay,
  demoProgramStarts,
  demoRandom,
  demoWeekEnd,
  type DemoExercise,
  type DemoOutcome,
  type DemoProgram,
  type DemoProgramKey,
  type DemoSession,
} from "@/domain/programs/demoPrograms";
import { deloadSetting, recoverySetting, targetDateSetting } from "@/domain/programs/programFormats";
import { newProgramSetting, type CalendarSetting } from "@/domain/programs/ProgramStructure";
import { balancedSetting } from "@/domain/programs/programCalendar";
import { createExecutionSnapshot } from "@/domain/sessions/sessionSnapshot";
import type { StructuredSession } from "@/domain/sessions/SessionRepository";
import { PlanningService } from "@/features/planning/PlanningService";
import { draftOf, findEligible, matrixInput, referenceValues, setTracked, startCycleSchema, type TrackedChoice } from "@/features/programs/levelMatrixDraft";
import { ProgramService } from "@/features/programs/ProgramService";
import { RoutineLevelService } from "@/features/programs/RoutineLevelService";
import { SessionService } from "@/features/sessions/SessionService";
import type { Database } from "@/infrastructure/database/Database";
import { SqliteExecutionFeedbackRepository } from "@/infrastructure/database/repositories/SqliteExecutionFeedbackRepository";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineLevelRepository, sqliteLevelTransaction } from "@/infrastructure/database/repositories/SqliteRoutineLevelRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";

/**
 * Programmes de démonstration (outil de développement de Routine BMAD, 28/12/2026 ; demande de Hermann citée dans
 * `domain/programs/demoPrograms.ts`). Écrit un jeu complet — mouvements manquants, séances, quatre programmes avec leurs phases, routines,
 * paliers du cycle, et l'historique des séances — dans UNE transaction : rien n'est écrit en cas d'erreur, aucune donnée existante n'est
 * modifiée (les mouvements de même nom sont réutilisés tels quels ; une séance de même nom reçoit un nom libre « (2) »).
 *
 * Chaque écriture passe par les services et dépôts de l'application (mêmes règles que sur l'iPhone) : `ProgramService.commitEdit`
 * (programme, format et calendrier), `PlanningService.createRoutine` (routines, créées avant leur début comme dans l'application, avec
 * une horloge simulée), `RoutineLevelService` (paliers du cycle, palier appliqué au lancement, consolidation), noyau d'exécution réel
 * (`transition`) pour chaque séance réalisée, `SqliteExecutionRepository` et `ProgramService.finalizeExecution` (ressenti, distances).
 * La transaction de l'appel englobe celles des services (`withinTransaction`).
 */

export type DemoProgramReport = {
  readonly key: DemoProgramKey;
  readonly programId: string;
  readonly name: string;
  readonly startDate: LocalDate;
  readonly endDate: LocalDate;
  readonly slots: number;
  readonly completed: number;
  readonly partial: number;
  readonly interrupted: number;
  /** Créneaux manqués (délai de rattrapage écoulé), replanifiés compris. */
  readonly missed: number;
  /** Créneau passé encore rattrapable (programme libre). */
  readonly catchUp: number;
  readonly upcoming: number;
};

export type DemoReport = {
  readonly programs: readonly DemoProgramReport[];
  /** Programme libre : créneau manqué encore rattrapable (non fait, délai de rattrapage en cours). */
  readonly catchUp: { readonly routineId: string; readonly occurrenceKey: string } | null;
  /** Programme libre : séance replanifiée (D-721) puis réalisée, et séance replanifiée à venir. */
  readonly replannedDone: { readonly routineId: string; readonly replaces: string } | null;
  readonly replannedPending: { readonly routineId: string; readonly replaces: string } | null;
};

/** Base liée à une transaction déjà ouverte : les transactions des services s'y déroulent directement (une seule transaction). */
export function withinTransaction(transaction: Database): Database {
  const bound: Database = {
    execAsync: (source) => transaction.execAsync(source),
    runAsync: (source, parameters) => transaction.runAsync(source, parameters),
    getFirstAsync: (source, parameters) => transaction.getFirstAsync(source, parameters),
    getAllAsync: (source, parameters) => transaction.getAllAsync(source, parameters),
    withExclusiveTransactionAsync: (task) => task(bound),
  };
  return bound;
}

function parametersOf(exercise: DemoExercise): ExecutionParameters {
  return {
    version: EXECUTION_PARAMETERS_VERSION,
    mode: exercise.mode,
    series: { kind: "UNIFORM", count: exercise.series, target: numberTarget(exercise.target), pauseSeconds: exercise.pauseSeconds, loadKg: exercise.loadKg ?? 0, workPhases: [] },
    sideMode: exercise.bothSides === true ? "RIGHT_LEFT" : "UNILATERAL",
    sideOrder: "BY_SIDE",
    sideRecoverySeconds: exercise.bothSides === true ? 10 : 0,
    cadenceBeepIntervalSeconds: 0,
    countdownSeconds: 0,
    endSeconds: 0,
    loadEnabled: exercise.loadKg !== undefined,
    // Course : distance parcourue mesurée par le GPS (D-659), comme une sortie réelle.
    ...(exercise.paceSecondsPerKm !== undefined ? { resultMeasure: { kind: "DISTANCE" as const, measurement: "GPS" as const } } : {}),
  };
}

/** Premier nom libre parmi les séances actives : le nom, sinon « nom (2) », « nom (3) »… (le nom d'une séance est unique). */
function freeName(name: string, taken: ReadonlySet<string>): string {
  const key = (value: string) => value.trim().toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const keys = new Set([...taken].map(key));
  if (!keys.has(key(name))) return name;
  for (let rank = 2; ; rank += 1) if (!keys.has(key(`${name} (${rank})`))) return `${name} (${rank})`;
}

export type Clock = { now: Date };

export type World = {
  readonly clock: Clock;
  readonly newId: () => string;
  readonly planning: PlanningService;
  readonly programs: ProgramService;
  readonly levels: RoutineLevelService;
  readonly sessions: SessionService;
  readonly sessionRepository: SqliteSessionRepository;
  readonly movements: SqliteMovementRepository;
  readonly executions: SqliteExecutionRepository;
  /** Séance de démonstration de chaque séance créée (allures de course). */
  readonly demoSessions: Map<string, DemoSession>;
};

export function worldOf(database: Database, clock: Clock, newId: () => string): World {
  const stamp = () => clock.now.toISOString();
  const routines = new SqliteRoutineRepository(database, { inTransaction: true });
  const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(database);
  const programRepository = new SqliteProgramRepository(database);
  const sessionRepository = new SqliteSessionRepository(database, newId, stamp);
  const sessions = new SessionService(sessionRepository, undefined, newId);
  const executions = new SqliteExecutionRepository(database);
  const planning = new PlanningService({
    repository: routines,
    newId,
    now: () => clock.now,
    occurrenceExecutions: () => occurrenceExecutions.list(),
    // Rappels : la fenêtre des rappels est réapprovisionnée par l'application à sa prochaine ouverture (aucun rappel dans le passé).
    reminders: { refresh: async () => undefined, ensurePermission: async () => true, isPermitted: async () => true },
  });
  const levels = new RoutineLevelService({
    levels: new SqliteRoutineLevelRepository(database),
    transaction: sqliteLevelTransaction(database),
    routine: (routineId) => routines.get(routineId),
    calendarVersions: (programId) => programRepository.calendarVersions(programId),
    occurrenceExecutions: () => occurrenceExecutions.list(),
    loadSession: (sessionId) => sessions.getSessionForConsultation(sessionId),
  });
  const programs = new ProgramService({
    repository: programRepository,
    planning,
    levels,
    feedback: new SqliteExecutionFeedbackRepository(database),
    transaction: async (work) =>
      work({ programs: programRepository, routines, levels: new SqliteRoutineLevelRepository(database) }),
    newId,
    now: () => clock.now,
  });
  return { clock, newId, planning, programs, levels, sessions, sessionRepository, movements: new SqliteMovementRepository(database, newId, stamp), executions, demoSessions: new Map() };
}

/** Mouvements de la démonstration : ceux du référentiel de même nom sont réutilisés tels quels, les autres créés. */
export async function ensureMovements(world: World): Promise<ReadonlyMap<string, string>> {
  const ids = new Map<string, string>();
  for (const movement of DEMO_MOVEMENTS) {
    const key = normalizeMovementName(movement.name);
    const existing = (await world.movements.search(movement.name)).find((candidate) => normalizeMovementName(candidate.name) === key);
    if (existing !== undefined) {
      ids.set(movement.key, existing.id);
      continue;
    }
    const created: Movement = {
      id: world.newId(),
      name: movement.name,
      description: null,
      media: [],
      categoryId: movement.categoryId,
      bodyZoneIds: movement.bodyZoneIds,
      equipmentIds: movement.equipmentIds,
      specialtyIds: movement.specialtyIds,
      phases: [],
      nextPhaseId: 1,
      aliases: [],
      levelGroup: null,
    };
    ids.set(movement.key, (await world.movements.create(created)).id);
  }
  return ids;
}

/**
 * Séances de `list` (toutes celles de la démonstration par défaut) ; jeux de test Adhérence (29/12/2026) : une partie seulement.
 */
export async function createSessions(world: World, movementIds: ReadonlyMap<string, string>, list: readonly DemoSession[] = DEMO_SESSIONS): Promise<ReadonlyMap<string, string>> {
  const taken = new Set((await world.sessions.listActiveSessions()).map((summary) => summary.name));
  const ids = new Map<string, string>();
  for (const session of list) {
    const name = freeName(session.name, taken);
    taken.add(name);
    const created = await world.sessionRepository.create({
      name,
      initialCountdownSeconds: 10,
      finalPhaseSeconds: 0,
      tourRepeatCount: 1,
      exercises: session.exercises.map((exercise) => ({
        type: "EXERCISE" as const,
        structuralPosition: "BEFORE_TOUR" as const,
        executionParameters: parametersOf(exercise),
        postActivityRecoverySeconds: null,
        sideMode: exercise.bothSides === true ? "RIGHT_LEFT" : "UNILATERAL",
        sourceMovementId: movementIds.get(exercise.movement)!,
      })),
    });
    ids.set(session.key, created.id);
    world.demoSessions.set(created.id, session);
  }
  return ids;
}

const tn = strings.programs.newProgram;
const phaseId = (newId: () => string) => () => `phase-${newId()}`;

/** Réglage du calendrier d'un format (structure de départ de l'écran « Nouveau programme », D-704). */
function settingOf(program: DemoProgramDefinition, start: LocalDate, newId: () => string): CalendarSetting {
  const base = newProgramSetting(28);
  const id = phaseId(newId);
  switch (program.format) {
    case "TARGET_DATE":
      return targetDateSetting(base, start, demoWeekEnd(start, program.weeks), tn.targetDateNames, id);
    case "DELOAD":
      return balancedSetting(
        deloadSetting(base, 3, 3, { load: (n) => fillTemplate(tn.loadPhase, { n: String(n) }), deload: (n) => fillTemplate(tn.deloadPhase, { n: String(n) }) }, id),
        start,
      );
    case "RECOVERY":
      return balancedSetting(recoverySetting(base, program.weeks, [tn.recoveryNames[0], tn.recoveryNames[1], tn.recoveryNames[2]], id), start);
    default:
      return newProgramSetting(program.weeks * 7);
  }
}

/** Instant de création simulé : le samedi soir avant le début du programme (création avant le début, comme dans l'application). */
export function creationInstant(start: LocalDate): Date {
  return occurrenceInstant(addDays(start, -2), "20:00");
}

/** Définition d'un programme écrit par `createProgram` : programme de démonstration ou jeu de test Adhérence (29/12/2026). */
export type DemoProgramDefinition = Omit<DemoProgram, "key"> & { readonly key: string };

export type CreatedProgram<D extends DemoProgramDefinition = DemoProgram> = { readonly definition: D; readonly id: string; readonly start: LocalDate; readonly end: LocalDate; readonly routineIds: readonly string[] };

/** `catalogue` : séances dont `definition.routines` cite les clés (jeux de test Complètes, 31/12/2026 : leurs propres séances). */
export async function createProgram<D extends DemoProgramDefinition>(
  world: World,
  definition: D,
  start: LocalDate,
  sessionIds: ReadonlyMap<string, string>,
  catalogue: readonly DemoSession[] = DEMO_SESSIONS,
): Promise<CreatedProgram<D>> {
  world.clock.now = creationInstant(start);
  const setting = settingOf(definition, start, world.newId);
  const end = demoWeekEnd(start, definition.weeks);
  const saved = await world.programs.commitEdit({
    programId: null,
    draft: { name: definition.name, objective: definition.objective, startDate: start, endDate: end, painTracking: definition.pain !== undefined, endFixed: false, format: definition.format },
    attach: [],
    adjust: false,
    fingerprint: null,
    setting,
  });
  if (saved.status !== "SAVED") throw new Error(`Programme de démonstration non enregistré : ${saved.status}`);
  const routineIds: string[] = [];
  for (const routine of definition.routines) {
    const first = demoProgramDay(start, routine.fromWeek, routine.weekdays[0]!);
    const draft: RoutineDraft = {
      name: catalogue.find((session) => session.key === routine.session)!.name,
      startDate: first,
      time: routine.time,
      repetition: { unit: "WEEK", every: 1, weekdays: routine.weekdays, end: { kind: "UNTIL", date: demoWeekEnd(start, routine.toWeek) } },
      entries: [{ id: world.newId(), sessionId: sessionIds.get(routine.session)!, frequency: EVERY_TIME }],
      reminderMinutes: null,
      programId: saved.program.id,
      // D-711 : semaines allégées du cycle, séries réduites de 40 %.
      ...(definition.format === "DELOAD" ? { deload: [{ from: start, mode: 40 as const }] } : {}),
    };
    const created = await world.planning.createRoutine(draft);
    if (created.status !== "SAVED") throw new Error(`Routine de démonstration non enregistrée : ${created.status === "INVALID" ? created.issues.join(", ") : created.status}`);
    routineIds.push(created.routine.id);
  }
  if (definition.format === "DELOAD") await createCycleLevels(world, saved.program.id, routineIds, setting);
  return { definition, id: saved.program.id, start, end: saved.program.endDate, routineIds };
}

/**
 * D-719 : paliers du cycle — un palier par charge (schéma du cycle, comme « Paliers » de la routine), avec une progression réaliste d'une
 * charge à l'autre : répétitions, durées et charges augmentées d'environ 10 % par palier.
 */
async function createCycleLevels(world: World, programId: string, routineIds: readonly string[], setting: CalendarSetting): Promise<void> {
  const loads = setting.phases.filter((phase) => phase.cycle === "LOAD").map((phase) => phase.id);
  const today = formatLocalDate(world.clock.now);
  void programId;
  for (const routineId of routineIds) {
    const editor = await world.levels.editor(routineId, today);
    if (editor === null) continue;
    // Paramètres suivis (feuille « Paliers », PROG 14b) : objectif et charge de chaque exercice.
    const selection: TrackedChoice[] = editor.sessions.flatMap((session) =>
      session.parameters.filter((parameter) => parameter.elementKind === "EXERCISE" && (parameter.parameterKey === "TARGET" || parameter.parameterKey === "LOAD")).map((parameter) => ({ sessionId: session.sessionId, elementId: parameter.elementId, parameterKey: parameter.parameterKey })),
    );
    const tracked = setTracked(draftOf(editor, today), selection, { newId: world.newId, today, reference: (choice) => findEligible(editor, choice)?.reference });
    const input = matrixInput(startCycleSchema(tracked, world.newId, loads, referenceValues(editor, tracked.parameters)));
    const ranks = new Map([...input.levels].sort((a, b) => a.position - b.position).map((level, index) => [level.id, index] as const));
    const keys = new Map(input.parameters.map((parameter) => [parameter.id, parameter.parameterKey] as const));
    const values = new Map(
      [...input.values].map(([levelId, cells]) => [levelId, new Map([...cells].map(([parameterId, value]) => [parameterId, progressed(keys.get(parameterId), value, ranks.get(levelId) ?? 0)] as const))] as const),
    );
    await world.levels.saveMatrix(routineId, { ...input, values }, world.clock.now.toISOString());
  }
}

/** Valeur d'un paramètre suivi au palier de rang `rank` (0 = premier) : +10 % environ par palier, au moins +1. */
function progressed(key: string | undefined, value: unknown, rank: number): unknown {
  if (rank === 0 || (key !== "TARGET" && key !== "LOAD")) return value;
  const step = (base: number) => Math.max(1, Math.round(base * 0.1)) * rank;
  if (typeof value === "number" && value > 0) return value + step(value);
  if (typeof value === "object" && value !== null && (value as { kind?: unknown }).kind === "NUMBER") {
    const base = (value as { value: number }).value;
    return base > 0 ? { kind: "NUMBER", value: base + step(base) } : value;
  }
  return value;
}

/** Créneau planifié d'un programme. */
export type Slot = { readonly program: CreatedProgram<DemoProgramDefinition>; readonly routine: Routine; readonly key: string; readonly date: LocalDate; readonly time: string; readonly sessionId: string };

export async function slotsOf(world: World, program: CreatedProgram<DemoProgramDefinition>): Promise<Slot[]> {
  const slots: Slot[] = [];
  for (const routineId of program.routineIds) {
    const routine = (await world.planning.getRoutine(routineId))!;
    for (const occurrence of routineOccurrences(routine))
      for (const content of occurrence.contents) slots.push({ program, routine, key: occurrence.key, date: occurrence.date, time: occurrence.time, sessionId: content.sessionId });
  }
  return slots.sort((a, b) => occurrenceInstant(a.date, a.time).getTime() - occurrenceInstant(b.date, b.time).getTime());
}

const FEELINGS: readonly FeedbackFeeling[] = ["VERY_GOOD", "GOOD", "GOOD", "GOOD", "NEUTRAL", "NEUTRAL", "BAD"];

/**
 * Séance réalisée, jouée par le noyau d'exécution réel avec une horloge simulée : chaque étape dure sa durée prévue (à ±6 % pour un effort
 * chronométré), une série de répétitions environ 3 s par répétition. Partielle : un effort arrêté à mi-durée ; abandonnée : arrêt après la
 * moitié des étapes (D-717 : réalisée dans les deux cas).
 */
/**
 * Jeux de test de l'écran Complètes (31/12/2026) : séance pilotée — arrêt imposé (dans une série d'un exercice, ou à un temps écoulé),
 * raison de l'arrêt, ressenti, douleurs avant et après, exercice désigné douloureux. Absent : comportement des démonstrations inchangé.
 */
export type PlayControl = {
  readonly stop?: { readonly exercise: number; readonly series: number } | { readonly atSeconds: number };
  readonly stopReason?: StopReason;
  readonly feeling?: FeedbackFeeling;
  readonly painBefore?: number;
  readonly painAfter?: number;
  /** Rang (0 = premier) de l'exercice désigné douloureux, avec une douleur après la séance de 6 à 10 (D-723). */
  readonly painExercise?: number;
};

export async function playExecution(world: World, slot: Slot, outcome: Exclude<DemoOutcome, "MISSED">, startAt: Date, dedicated?: Routine, control?: PlayControl): Promise<BusinessStatus> {
  const routine = dedicated ?? slot.routine;
  const link: OccurrenceLink = { routineId: routine.id, occurrenceKey: slot.key, rank: 1, expectedDate: slot.date };
  const at = startAt.toISOString();
  world.clock.now = startAt;
  const loaded = (await world.sessions.getSessionForConsultation(slot.sessionId))!;
  const level = await world.levels.launchLevel(link, slot.sessionId, at);
  const application = level === null ? null : applyLevel(loaded, level.assignments);
  const levelled: StructuredSession = application?.session ?? loaded;
  const loadedRoutine = (await world.planning.getRoutine(routine.id))!;
  const percent = deloadPercentOn(loadedRoutine, slot.date);
  const session = percent === null ? levelled : reduceVolume(levelled, percent);
  const snapshot = createExecutionSnapshot(session, "METRIC");
  const plan = compileExecutablePlan(snapshot);
  const env: EngineEnv = executionEnv(plan);
  const executionId = world.newId();
  let nowMs = startAt.getTime();
  const send = (state: EngineState, event: EngineEvent) => transition(env, state, event, nowMs);
  const started = send(createInitialState(executionId), { type: "START" });
  await world.executions.create(
    {
      id: executionId,
      origin: "SESSION",
      sessionId: slot.sessionId,
      snapshotJson: JSON.stringify(snapshot),
      snapshotVersion: snapshot.snapshotVersion,
      planVersion: EXECUTABLE_PLAN_VERSION,
      engineVersion: ENGINE_STATE_VERSION,
      state: started.state,
      startedAt: at,
      clockWallMs: nowMs,
      occurrence: link,
    },
    started.results,
  );
  if (level !== null) await world.levels.recordLaunch(executionId, { link, level, dropped: application?.dropped ?? [] }, at);
  // Tuile Douleur (Hermann, 28/12/2026) : programme au suivi de la douleur actif — douleur avant la séance, saisie au lancement (D-577).
  const pain = slot.program.definition.pain;
  const progress = daysBetween(slot.program.start, slot.date) / (slot.program.definition.weeks * 7);
  if (control?.painBefore !== undefined) await world.programs.recordPainBefore(executionId, control.painBefore);
  else if (pain !== undefined) await world.programs.recordPainBefore(executionId, demoPainBefore(pain, progress, executionId));
  const exercises = session.structure.elements.flatMap((element) => (element.kind === "EXERCISE" ? [element.exercise] : []));
  const startMs = nowMs;
  const stop = control?.stop;
  const stopExerciseId = stop !== undefined && "exercise" in stop ? exercises[stop.exercise]?.id : undefined;
  const results = new Map<string, ResultChange>();
  for (const change of started.results) results.set(`${change.type}:${change.key}`, change);
  let state = started.state;
  const apply = (result: ReturnType<typeof send>) => {
    state = result.state;
    for (const change of result.results) results.set(`${change.type}:${change.key}`, change);
    return result;
  };
  // État relu après chaque commande (`apply` le remplace).
  const current = (): EngineState => state;
  let activities = 0;
  let cut = false;
  for (let guard = 0; guard < 4000 && state.status !== "FINISHED"; guard += 1) {
    const leaf = state.leaf;
    if (leaf === null) {
      apply(send(state, { type: "TICK" }));
      if (current().leaf === null && current().status !== "FINISHED") break;
      continue;
    }
    const spec = leaf.spec;
    const isActivity = spec.kind === "ACTIVITY";
    if (isActivity) activities += 1;
    const random = demoRandom(`${executionId}:${spec.key}`);
    const planned = spec.plannedMs ?? (spec.mode === "REPETITIONS" && spec.target?.kind === "NUMBER" ? spec.target.value * 3000 : 30_000);
    // Séance pilotée : arrêt depuis la pause, au temps écoulé imposé ou au tiers de la série imposée.
    if (stop !== undefined) {
      const atTime = "atSeconds" in stop && nowMs - startMs + planned >= stop.atSeconds * 1000;
      const atSeries = "exercise" in stop && isActivity && stopExerciseId !== undefined && spec.exerciseId === stopExerciseId && (spec.series ?? 1) >= stop.series;
      if (atTime || atSeries) {
        nowMs = "atSeconds" in stop ? startMs + stop.atSeconds * 1000 : nowMs + Math.round(planned / 3);
        apply(send(state, { type: "PAUSE" }));
        apply(send(state, { type: "STOP" }));
        break;
      }
    }
    // Abandon : arrêt depuis la pause au troisième effort (ou pendant un long effort unique), après 40 % de l'effort en cours.
    if (outcome === "ABANDONED" && isActivity && (activities >= 3 || planned >= 20 * 60_000)) {
      nowMs += Math.round(planned * 0.4);
      apply(send(state, { type: "PAUSE" }));
      nowMs += 20_000;
      apply(send(state, { type: "STOP" }));
      break;
    }
    const partialHere = outcome === "PARTIAL" && !cut && isActivity && spec.end === "TIMED";
    // Effort chronométré : validé un peu avant son terme, ou mené à son terme (fin automatique, jamais au-delà : le moteur enchaîne alors la
    // phase suivante). Effort en répétitions : 6 % de part et d'autre de la durée estimée.
    const spread = 0.94 + random * 0.12;
    const factor = partialHere ? 0.5 : isActivity ? (spec.end === "TIMED" ? Math.min(1, spread) : spread) : 1;
    nowMs += Math.round(planned * factor);
    if (partialHere) cut = true;
    const before = state.seq;
    // Phase chronométrée menée à son terme : fin automatique ; sinon validée (✓) à l'instant atteint. Chaque phase commence ainsi exactement à
    // la fin de la précédente.
    if (spec.end === "TIMED" && factor >= 1) {
      apply(send(state, { type: "TICK" }));
      if (current().seq !== before && current().leaf?.spec.key !== spec.key) continue;
    }
    // Partielle : effort passé avant son terme (« Suivant » confirmé), sinon validé à son terme (✓).
    const next = apply(send(state, partialHere ? { type: "NEXT", confirmed: true } : { type: "NEXT", confirmed: true, validated: true }));
    if (next.outcome !== "APPLIED") apply(send(state, { type: "TICK" }));
  }
  if (current().status !== "FINISHED") {
    apply(send(state, { type: "PAUSE" }));
    apply(send(state, { type: "STOP" }));
  }
  const stepResults = [...results.values()].flatMap((change) => (change.type === "STEP" ? [change.result as StepResult] : []));
  const businessStatus = businessStatusOf(state.finish!.reason, occurrenceResults(stepResults));
  await world.executions.save({
    executionId,
    expectedRevision: 1,
    state,
    results: [...results.values()],
    businessStatus,
    endedAt: new Date(state.finish!.atMs).toISOString(),
    savedAt: new Date(nowMs).toISOString(),
    clockWallMs: nowMs,
  });
  if (control?.stopReason !== undefined) await world.programs.recordStopReason(executionId, control.stopReason);
  // Fin de séance : ressenti, et distance de chaque série courue (GPS), à l'allure de la séance (±4 %).
  const runs = runningSteps(world.demoSessions.get(slot.sessionId), session, results);
  world.clock.now = new Date(nowMs + 60_000);
  await world.programs.finalizeExecution({
    executionId,
    feeling: control?.feeling ?? FEELINGS[Math.floor(demoRandom(`feeling:${executionId}`) * FEELINGS.length)]!,
    comment: null,
    // Hermann, 28/12/2026 : tuile Douleur et colonnes de la carte sur la douleur de fin de séance — notée pour les programmes au suivi actif.
    painAfter: control?.painAfter !== undefined ? control.painAfter : pain === undefined ? null : demoPainBefore(pain, progress, `${executionId}:after`),
    ...(control?.painExercise !== undefined ? { painMovementIds: [exercises[control.painExercise]?.sourceMovementId ?? ""].filter((id) => id !== "") } : {}),
    seriesDistances: runs.map((step) => ({
      stepKey: step.key,
      distance: gpsDistanceResult(Math.round(((step.activeMs / 1000 / step.pace) * 1_000_000_000) * (0.96 + demoRandom(`distance:${step.key}`) * 0.08)), "km"),
    })),
  });
  await world.levels.consolidateAfterExecution(executionId, world.clock.now.toISOString());
  return businessStatus;
}

/** Séries courues (allure de l'exercice de la séance de démonstration) et leur temps actif. */
function runningSteps(definition: DemoSession | undefined, session: StructuredSession, results: ReadonlyMap<string, ResultChange>): { readonly key: string; readonly activeMs: number; readonly pace: number }[] {
  if (definition === undefined) return [];
  const exercises = session.structure.elements.flatMap((element) => (element.kind === "EXERCISE" ? [element.exercise.id] : []));
  const paces = new Map(exercises.map((id, index) => [id, definition.exercises[index]?.paceSecondsPerKm] as const));
  const steps: { key: string; activeMs: number; pace: number }[] = [];
  for (const change of results.values()) {
    if (change.type !== "STEP" || change.result.leafKind !== "ACTIVITY" || change.result.exerciseId === null) continue;
    const pace = paces.get(change.result.exerciseId);
    if (pace !== undefined && change.result.cumulativeActiveMs > 0) steps.push({ key: change.key, activeMs: change.result.cumulativeActiveMs, pace });
  }
  return steps;
}

export async function createDemoPrograms(database: Database, options: { readonly now: Date; readonly newId: () => string }): Promise<DemoReport> {
  let report: DemoReport | null = null;
  await database.withExclusiveTransactionAsync(async (transaction) => {
    report = await writeDemo(withinTransaction(transaction), options.now, options.newId);
  });
  if (report === null) throw new Error("Programmes de démonstration non créés.");
  return report;
}

async function writeDemo(database: Database, now: Date, newId: () => string): Promise<DemoReport> {
  const clock: Clock = { now: new Date(now) };
  const world = worldOf(database, clock, newId);
  const today = formatLocalDate(now);
  const starts = demoProgramStarts(today);
  // Mouvements et séances : créés au début de l'historique.
  clock.now = creationInstant(addDays(starts.MARATHON, -1));
  const movementIds = await ensureMovements(world);
  const sessionIds = await createSessions(world, movementIds);
  // D-551 : un programme au suivi de la douleur actif suppose l'accord, valable pour toute l'application ; donné ici s'il manque (l'accord
  // déjà donné est conservé tel quel).
  if (DEMO_PROGRAMS.some((definition) => definition.pain !== undefined) && (await world.programs.painConsentAt()) === null) await world.programs.grantPainConsent();
  const created: CreatedProgram[] = [];
  for (const definition of DEMO_PROGRAMS) created.push(await createProgram(world, definition, starts[definition.key], sessionIds));
  const free = created.find((program) => program.definition.key === "FREE")!;

  const reports: DemoProgramReport[] = [];
  let catchUp: DemoReport["catchUp"] = null;
  let replannedDone: DemoReport["replannedDone"] = null;
  let replannedPending: DemoReport["replannedPending"] = null;
  for (const program of created) {
    const slots = await slotsOf(world, program);
    const counts = { completed: 0, partial: 0, interrupted: 0, missed: 0, catchUp: 0, upcoming: 0 };
    const isFree = program === free;
    // Programme libre : séances à réaliser (semaine 3, footing) puis à venir (semaine 4, force), et dernier créneau passé rattrapable.
    const past = slots.filter((slot) => occurrenceInstant(slot.date, slot.time).getTime() + 3 * 3600_000 < now.getTime());
    const replanDoneSlot = isFree ? (past.find((slot) => slot.date >= demoProgramDay(program.start, 3, 1) && slot.routine.repetition !== null && slot.routine.time === "18:30" && slot.date <= demoWeekEnd(program.start, 3)) ?? null) : null;
    const replanPendingSlot = isFree ? (past.find((slot) => slot.date >= demoProgramDay(program.start, 4, 1) && slot.date <= demoWeekEnd(program.start, 4) && slot !== replanDoneSlot && slot.routine.id !== replanDoneSlot?.routine.id) ?? null) : null;
    const catchUpSlot = isFree ? (slots.filter((slot) => occurrenceInstant(slot.date, slot.time).getTime() <= now.getTime()).at(-1) ?? null) : null;
    for (const slot of slots) {
      const instant = occurrenceInstant(slot.date, slot.time);
      if (slot === catchUpSlot) {
        catchUp = { routineId: slot.routine.id, occurrenceKey: slot.key };
        counts.catchUp += 1;
        continue;
      }
      if (!past.includes(slot)) {
        counts.upcoming += 1;
        continue;
      }
      const forced = slot === replanDoneSlot || slot === replanPendingSlot;
      const isRace = slot.routine.repetition !== null && program.definition.key === "MARATHON" && slot.date === demoWeekEnd(program.start, program.definition.weeks);
      const outcome: DemoOutcome = forced ? "MISSED" : isRace ? "DONE" : demoOutcome(`${program.definition.key}:${slot.key}:${slot.sessionId}`);
      if (outcome === "MISSED") {
        counts.missed += 1;
        continue;
      }
      // Lancement à l'heure du créneau, de 10 minutes avant à 30 minutes après.
      const offset = Math.round((demoRandom(`start:${slot.routine.id}:${slot.key}`) * 40 - 10) * 60_000);
      const status = await playExecution(world, slot, outcome, new Date(instant.getTime() + offset));
      if (status === "COMPLETED") counts.completed += 1;
      else if (status === "PARTIAL") counts.partial += 1;
      else counts.interrupted += 1;
    }
    if (isFree) {
      // D-721 : manquée replanifiée depuis le tableau de bord, puis réalisée (après la fin de son délai de rattrapage).
      if (replanDoneSlot !== null) {
        const deadline = withExpiry(routineOccurrences(replanDoneSlot.routine), new Date(0)).find((occurrence) => occurrence.key === replanDoneSlot.key)?.catchUpEnd ?? 0;
        const day = addDays(formatLocalDate(new Date(deadline)), 1);
        const routine = await replan(world, replanDoneSlot, day, "12:30", occurrenceInstant(day, "00:00"));
        const replacement: Slot = { ...replanDoneSlot, routine, key: `${day}T12:30`, date: day, time: "12:30" };
        await playExecution(world, replacement, "DONE", occurrenceInstant(day, "12:40"), routine);
        replannedDone = { routineId: routine.id, replaces: `${replanDoneSlot.routine.id}|${replanDoneSlot.key}` };
      }
      // Manquée replanifiée demain, pas encore faite.
      if (replanPendingSlot !== null) {
        const day = addDays(today, 1);
        const routine = await replan(world, replanPendingSlot, day, "12:30", now);
        replannedPending = { routineId: routine.id, replaces: `${replanPendingSlot.routine.id}|${replanPendingSlot.key}` };
      }
    }
    reports.push({ key: program.definition.key, programId: program.id, name: program.definition.name, startDate: program.start, endDate: program.end, slots: slots.length, ...counts });
  }
  clock.now = new Date(now);
  return { programs: reports, catchUp, replannedDone, replannedPending };
}

/** D-721 : séance ponctuelle planifiée par « Replanifier », liée au créneau manqué qu'elle remplace (même séance, même programme). */
async function replan(world: World, slot: Slot, day: LocalDate, time: string, at: Date): Promise<Routine> {
  world.clock.now = at;
  const created = await world.planning.createRoutine({
    name: slot.routine.name,
    startDate: day,
    time,
    repetition: null,
    entries: [{ id: world.newId(), sessionId: slot.sessionId, frequency: EVERY_TIME }],
    reminderMinutes: null,
    programId: slot.program.id,
    replacesSlot: { routineId: slot.routine.id, occurrenceKey: slot.key, sessionId: slot.sessionId },
  });
  if (created.status !== "SAVED") throw new Error(`Séance replanifiée non enregistrée : ${created.status === "INVALID" ? created.issues.join(", ") : created.status}`);
  return created.routine;
}
