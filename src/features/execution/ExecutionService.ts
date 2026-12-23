/**
 * PRE-10.2 — `ExecutionService`, façade applicative du moteur (ch12 §12.9 ; conception §4, §8.3, §10,
 * §14, §15.2, §16.1).
 *
 * - **Sérialisation** : une file par service ; une commande reçoit sa lecture d'horloge à la réception,
 *   jamais l'heure plus tardive de sa sauvegarde. Les lectures ne reculent jamais dans un même processus.
 * - **Frontière transactionnelle** : chaque transition qui change l'état durable est sauvegardée
 *   atomiquement (checkpoint + résultats, révision attendue) **avant** d'être publiée à l'interface. En
 *   cas d'échec, l'état publié reste le précédent ; la commande et sa lecture sont conservées pour une
 *   réémission (`retry`) qui reproduit exactement la même transition — mêmes clés de résultats, aucune
 *   duplication (T20).
 * - **Ordonnanceur** : un seul réveil programmé, à la prochaine échéance logique, marqué de la génération ;
 *   un réveil d'une génération dépassée est sans effet (T06). Le réveil demande une réconciliation ; il ne
 *   décrémente rien.
 * - **Signaux** : demandés aux adaptateurs pour l'intervalle récemment observé seulement ; aucun signal
 *   rattrapé après une suspension (§14.1). Le son physique ne partage pas la transaction (§16.1).
 * - **Cycle de vie** : retour au premier plan = réconciliation ; l'arrière-plan n'est pas une Pause.
 *   Interruption du processus : état candidat, choix Reprendre / Arrêter (§12.33), aucune nouvelle
 *   Exécution tant qu'il n'est pas traité ; Reprendre revient à l'étape interrompue, en pause, sans
 *   compter l'absence (Q6, étendu le 09/11/2026 à toute interruption du processus).
 *
 * Aucune règle métier de parcours ici : elles sont dans le noyau (`@/domain/execution`).
 */

import type { DistanceUnitSystem } from "@/domain/activities/distance";
import type { ExecutionRepository } from "@/domain/execution/ExecutionRepository";
import { applyLevel, reduceVolume, type LevelAssignment, type LevelParameterRef } from "@/domain/planning/levelApplication";
import type { OccurrenceLink } from "@/domain/planning/occurrenceExecutions";
import {
  createInitialState,
  ENGINE_STATE_VERSION,
  nextDueAtMs,
  restoreWithoutContinuity,
  transition,
  type EngineCommand,
  type EngineEnv,
  type EngineEvent,
  type EngineState,
  type ResultChange,
  type StepResult,
  type TransitionResult,
} from "@/domain/execution/kernel";
import { compileExecutablePlan, EXECUTABLE_PLAN_VERSION, guidedPhases, launchabilityOf, type ExecutablePlan, type Launchability, type LeafKind } from "@/domain/execution/plan";
import { projectExecution, type ExecutionProjection, type RoundStart } from "@/domain/execution/projection";
import { executionEnv } from "@/domain/execution/policies";
import { businessStatusOf, occurrenceResults, type BusinessStatus, type OccurrenceResult } from "@/domain/execution/results";
import type { ExecutionMode, SeriesTarget } from "@/domain/activities/ExecutionParameters";
import { nominalGuidanceSeconds, workPhasesCycleSeconds } from "@/domain/activities/phaseGuidance";
import { dedupe, stepSignalsBetween, type PhasePattern, type PlannedSignal, type SignalKind } from "@/domain/execution/signals";
import type { StructuredSession } from "@/domain/sessions/SessionRepository";
import { createExecutionSnapshot, createSessionSnapshot, parseExecutionSnapshot, type AnySessionSnapshot, type SessionSnapshot } from "@/domain/sessions/sessionSnapshot";

/** Horloge murale injectable (ch12 §12.10). */
export type Clock = { readonly nowMs: () => number };

export type Scheduler = {
  readonly setTimeout: (callback: () => void, delayMs: number) => unknown;
  readonly clearTimeout: (handle: unknown) => void;
};

/** Signal demandé aux adaptateurs (son, voix, haptique) ; jamais une source de temps. */
/** Objectif d'une Série (mode et cible), annoncé avec le nom de l'exercice (recette du 10/11/2026, G8). */
export type SignalObjective = { readonly mode: ExecutionMode | null; readonly target: SeriesTarget };

export type ExecutionSignal = {
  /**
   * `FINISH` : achèvement normal de la Séance (fin de la Fin de séance), son d'arrivée (recette du 10/11/2026, G10).
   * `PAUSE` : Pause demandée par l'utilisateur (recette du 10/11/2026, constat a), ou durée retenue d'un For time (appui dans le cercle).
   * `RELEASE` : durée d'un For time reprise par l'appui dans le cercle (Recette du 17/11/2026 (Hermann : « Quand on appuie sur pause dans le centre du cercle, on doit entendre le double bip (paramétrage partagé avec la pause) et un bip long (celui de la minute) lorsqu'on redémarre »)).
   */
  readonly kind: SignalKind | "FINISH" | "PAUSE" | "RELEASE";
  readonly atMs: number;
  readonly phase: LeafKind | null;
  readonly exerciseName: string | null;
  readonly sideRank: 1 | 2 | null;
  /** Étape chronométrée (compte à rebours) ; faux pour un chronomètre ou une attente. */
  readonly timed?: boolean;
  /** Étape suivante au même niveau du plan (annonce « Prochain exercice », guidage sonore du 10/11/2026). */
  readonly next?: { readonly phase: LeafKind; readonly exerciseName: string | null; readonly objective?: SignalObjective } | null;
  /** Objectif de l'étape courante. */
  readonly objective?: SignalObjective;
  /** Phase du mouvement qui commence (signal `PHASE`, recette du 10/11/2026, constat B). */
  readonly phaseLabel?: string | null;
  /** Bip des dernières secondes qui tombe sur un changement de phase : la phase est annoncée (recette du 13/11/2026). */
  readonly phaseChange?: boolean;
  /** Série de l'étape courante (annonce « Deuxième série », recette du 13/11/2026). */
  readonly series?: { readonly current: number; readonly total: number } | null;
  /** Nombre d'Exercices de la Séance (recette du 11/11/2026, constat b : « Premier exercice » s'il y en a plus d'un). */
  readonly exerciseCount?: number;
  /**
   * PRE-11 (T2) : début d'une fenêtre EMOM (première étape de la fenêtre) — bip long, réglage « Démarrage d'un exercice » (arbitrage de
   * Hermann du 18/11/2026 : « Bip long de la minute au début de chaque fenêtre »).
   */
  readonly windowStart?: boolean;
  /**
   * D-530 / RM-269 (Hermann, 18/11/2026) : l'étape qui commence ouvre un tour du For time ou de l'AMRAP — rang et objectif de
   * répétitions du tour (`null` s'il n'est pas unique) ; absent ou `null` sinon.
   */
  readonly round?: RoundStart | null;
};

export type ExecutionServiceDeps = {
  readonly repository: ExecutionRepository;
  readonly clock: Clock;
  readonly scheduler: Scheduler;
  readonly newId: () => string;
  readonly loadSession: (sessionId: string) => Promise<StructuredSession | null>;
  /** Lot 1 Distance / GPS : « Unités de distance » du Profil, figées dans l'instantané au lancement (D-657) ; absent : non figées. */
  readonly loadDistanceUnitSystem?: () => Promise<DistanceUnitSystem | null>;
  readonly onSignal?: (signal: ExecutionSignal) => void;
  /**
   * Fin de PRE-10, sons programmés à l'avance (spec `spec-guidage-reglages` §8, étape 3 ; Hermann, 12/11/2026 :
   * « Sons programmés à l’avance ») : signal de l'étape en cours qui tombera dans `delayMs`, à programmer sur l'horloge
   * audio. Le même signal est encore remis à `onSignal` à son instant (vibration, annonce).
   */
  readonly onScheduleSignal?: (signal: ExecutionSignal, delayMs: number) => void;
  /** Les signaux programmés d'avance ne tomberont plus (Pause, changement d'étape, Suivant, Réinitialiser, fin). */
  readonly onCancelScheduled?: () => void;
};

export type PreparedExecution =
  | {
      readonly status: "ready";
      /** Instantané dans la structure actuelle, lu par les écrans (aperçu, empreinte, nombre d'exercices). */
      readonly snapshot: SessionSnapshot;
      /** Lot « Format objet », étape 3 : instantané enregistré avec l'Exécution et compilé (v2) ; absent : `snapshot`. */
      readonly stored?: AnySessionSnapshot;
      readonly plan: ExecutablePlan;
      readonly projection: ExecutionProjection;
      /** Lot 5 (P5-A) : contexte de lancement résolu avant le figement (lien, palier appliqué, paramètres écartés). */
      readonly context?: LaunchContext;
    }
  | { readonly status: "not-found" }
  | { readonly status: "not-launchable"; readonly launchability: Exclude<Launchability, { status: "launchable" }> };

/**
 * Lot 5 des programmes, étape 5B (plan détaillé § 1.2) : contexte de lancement — lien d'occurrence (Agenda, parcours ou rattachement
 * automatique résolu avant le figement), palier appliqué et ses valeurs. La séance préparée le porte : `start` n'utilise que ce lien,
 * un lancement pour une autre occurrence est impossible par construction (P5A-9).
 */
export type LaunchLevel = { readonly levelId: string; readonly assignments: readonly LevelAssignment[] };

export type LaunchContext = {
  readonly link: OccurrenceLink | null;
  readonly level: LaunchLevel | null;
  /** Paramètres suivis inapplicables à la séance actuelle (A-P3) : confirmation « Lancer sans ce paramètre », tracée. */
  readonly dropped: readonly LevelParameterRef[];
  /**
   * D-711 : créneau d'une phase allégée d'un programme en cycles — réduction des séries, tableaux et tours (30 à 60 %), appliquée après
   * le palier. Absent ou `null` : aucune.
   */
  readonly deloadPercent?: number | null;
};

/** Empreinte d'un contexte (P5A-5) : lien et palier ; un écart au départ impose une nouvelle préparation. */
export function launchContextKey(context: Pick<LaunchContext, "link" | "level"> | undefined): string {
  if (context === undefined) return "";
  const link = context.link === null ? null : [context.link.routineId, context.link.occurrenceKey, context.link.rank];
  return JSON.stringify([link, context.level?.levelId ?? null, context.level?.assignments ?? [], (context as { readonly deloadPercent?: number | null }).deloadPercent ?? null]);
}

export type RecoveryCandidate = { readonly executionId: string; readonly sessionName: string; readonly continuity: boolean };

export type ActiveExecution = {
  readonly executionId: string;
  readonly plan: ExecutablePlan;
  readonly state: EngineState;
  readonly revision: number;
  readonly saveError: boolean;
  readonly businessStatus: BusinessStatus | null;
};

export type DispatchOutcome = { readonly outcome: TransitionResult["outcome"] | "SAVE_FAILED" | "NO_EXECUTION"; readonly reason?: string };

/** Écart de tolérance d'horloge entre deux processus (au-delà, l'heure a reculé : continuité non démontrée). */
const CONTINUITY_TOLERANCE_MS = 2000;
/** Signaux joués seulement s'ils sont récents (aucun rattrapage après suspension). */
const SIGNAL_FRESHNESS_MS = 1500;
/** Horizon des signaux de l'étape programmés à l'avance (§8, étape 3). */
export const SIGNAL_LOOKAHEAD_MS = 1500;

export class ExecutionBlockedError extends Error {}

type Pending = { readonly event: EngineEvent; readonly readingMs: number };

export class ExecutionService {
  private active: (ActiveExecution & { readonly env: EngineEnv; readonly results: Map<string, ResultChange> }) | null = null;
  private readonly listeners = new Set<() => void>();
  private queue: Promise<unknown> = Promise.resolve();
  private lastReadingMs = 0;
  private wakeup: { handle: unknown; generation: number } | null = null;
  private pending: Pending | null = null;
  private lastSignalCheckMs: number | null = null;
  /** Génération de l'état pour laquelle des signaux sont programmés, et jusqu'à quel instant. */
  private ahead: { generation: number; untilMs: number } | null = null;
  private commandCounter = 0;

  constructor(private readonly deps: ExecutionServiceDeps) {}

  // —————————————————————————————————————————— lecture

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  current(): ActiveExecution | null {
    return this.active;
  }

  now(): number {
    // Une lecture ne recule jamais dans un même processus (§8.2).
    const now = Math.max(this.deps.clock.nowMs(), this.lastReadingMs);
    this.lastReadingMs = now;
    return now;
  }

  project(atMs: number = this.now()): ExecutionProjection | null {
    return this.active === null ? null : projectExecution(this.active.plan, this.active.state, atMs);
  }

  occurrences(): readonly OccurrenceResult[] {
    if (this.active === null) return [];
    return occurrenceResults([...this.active.results.values()].flatMap((change) => (change.type === "STEP" ? [change.result as StepResult] : [])));
  }

  /**
   * Répétitions saisies pour une série interrompue (Durée maximum atteinte ou Arrêt d'un For time), par clé d'étape. Recette du
   * 15/11/2026 (Hermann, g7 : « La feuille « séance partiellement exécuté » ne présente pas la valeur saisie dans la modale de
   * résultat »).
   */
  partialRepetitions(): ReadonlyMap<string, number> {
    const found = new Map<string, number>();
    if (this.active === null) return found;
    for (const change of this.active.results.values()) {
      if (change.type !== "SCOPE") continue;
      const result = change.result as { readonly format?: string; readonly interruptedKey?: string | null; readonly partialRepetitions?: number | null };
      // PRE-11 (T2) : de même pour une fenêtre EMOM non terminée (répétitions déclarées, Arrêt).
      // PRE-11 (T3) : de même pour l'exercice en cours à l'échéance d'un bloc AMRAP ou à l'Arrêt.
      // PRE-11 (T4) : de même pour la fenêtre manquée d'un Death by, ou son Arrêt.
      if ((result.format === "FOR_TIME" || result.format === "EMOM" || result.format === "AMRAP" || result.format === "DEATH_BY") && typeof result.interruptedKey === "string" && typeof result.partialRepetitions === "number") found.set(result.interruptedKey, result.partialRepetitions);
      // D-531 / RM-272 : AMRAP à un seul mouvement en Max — répétitions saisies de chaque Série close.
      const maxSeries = (result as { readonly maxSeries?: readonly { readonly key: string; readonly repetitions: number | null }[] }).maxSeries;
      if (result.format === "AMRAP" && maxSeries !== undefined)
        for (const entry of maxSeries) if (typeof entry.repetitions === "number") found.set(entry.key, entry.repetitions);
    }
    return found;
  }

  // —————————————————————————————————————————— préparation et lancement

  /** Fige la Séance et compile son plan sans rien persister : l'Exécution n'existe qu'au démarrage (ch09). */
  async prepare(sessionId: string, context?: Omit<LaunchContext, "dropped">): Promise<PreparedExecution> {
    const loaded = await this.deps.loadSession(sessionId);
    if (loaded === null) return { status: "not-found" };
    // Lot 5 (§ 2.3) : les valeurs du palier remplacent celles de la référence pour les seuls paramètres suivis, avant le figement ; la
    // séance de référence n'est pas modifiée.
    const application = context?.level != null ? applyLevel(loaded, context.level.assignments) : null;
    // D-711 : semaine allégée — « séries réduites du pourcentage, arrondies au supérieur, au moins 1 » (après le palier de charge en cours).
    const levelled = application?.session ?? loaded;
    const session = context?.deloadPercent != null ? reduceVolume(levelled, context.deloadPercent) : levelled;
    const launch: LaunchContext | undefined = context === undefined ? undefined : { ...context, dropped: application?.dropped ?? [] };
    const distanceUnitSystem = (await this.deps.loadDistanceUnitSystem?.()) ?? null;
    const snapshot = createSessionSnapshot(session, distanceUnitSystem);
    // Lot « Format objet », étape 3 : le plan est compilé depuis l'instantané d'exécution (v2, structure à Formats).
    const stored = createExecutionSnapshot(session, distanceUnitSystem);
    const launchability = launchabilityOf(stored);
    if (launchability.status !== "launchable") return { status: "not-launchable", launchability };
    const plan = compileExecutablePlan(stored);
    return { status: "ready", snapshot, stored, plan, projection: projectExecution(plan, createInitialState("preview"), 0), ...(launch !== undefined ? { context: launch } : {}) };
  }

  /**
   * Démarrer : crée l'Exécution (instantané figé) puis lance le Compte à rebours initial. `occurrence` : séance lancée
   * depuis une occurrence de routine, enregistrée avec l'Exécution (statut de l'occurrence, recette du 19/11/2026).
   */
  start(prepared: Extract<PreparedExecution, { status: "ready" }>, explicitOccurrence?: OccurrenceLink): Promise<void> {
    // Lot 5 (P5A-9) : une séance préparée avec un contexte est lancée avec son lien (l'écran le transmet, revalidé au départ).
    const occurrence = explicitOccurrence ?? prepared.context?.link ?? undefined;
    return this.enqueue(async () => {
      if (this.active !== null && this.active.state.status !== "FINISHED") throw new ExecutionBlockedError("An execution is already active.");
      if ((await this.deps.repository.findUnfinished()) !== null) throw new ExecutionBlockedError("An unfinished execution must be resumed or stopped first.");
      const executionId = this.deps.newId();
      const env = executionEnv(prepared.plan);
      const reading = this.now();
      const started = transition(env, createInitialState(executionId), { type: "START" }, reading);
      const startedAt = new Date(reading).toISOString();
      await this.deps.repository.create(
        {
          id: executionId,
          origin: "SESSION",
          sessionId: prepared.snapshot.sessionId,
          snapshotJson: JSON.stringify(prepared.stored ?? prepared.snapshot),
          snapshotVersion: (prepared.stored ?? prepared.snapshot).snapshotVersion,
          planVersion: EXECUTABLE_PLAN_VERSION,
          engineVersion: ENGINE_STATE_VERSION,
          state: started.state,
          startedAt,
          clockWallMs: reading,
          ...(occurrence !== undefined ? { occurrence } : {}),
        },
        started.results,
      );
      const results = new Map<string, ResultChange>();
      for (const change of started.results) results.set(`${change.type}:${change.key}`, change);
      this.active = { executionId, plan: prepared.plan, env, state: started.state, revision: 1, saveError: false, businessStatus: null, results };
      this.lastSignalCheckMs = reading;
      this.afterPublish(started);
    });
  }

  // —————————————————————————————————————————— commandes

  dispatch(command: EngineCommand, target?: string): Promise<DispatchOutcome> {
    const reading = this.now();
    this.commandCounter += 1;
    const event: EngineEvent = { ...command, ...(target !== undefined ? { target } : {}), ...(command.type !== "TICK" ? { commandId: `${reading}-${this.commandCounter}` } : {}) };
    return this.enqueue(() => this.process({ event, readingMs: reading }));
  }

  /** Réémet la dernière commande dont la sauvegarde a échoué, avec sa lecture d'origine (T20). */
  retry(): Promise<DispatchOutcome> {
    return this.enqueue(async () => (this.pending === null ? { outcome: "IGNORED" as const } : this.process(this.pending)));
  }

  /** Retour au premier plan : réconciliation à l'heure courante (RM-067). */
  onForeground(): Promise<DispatchOutcome> {
    this.lastSignalCheckMs = null;
    return this.dispatch({ type: "TICK" });
  }

  /**
   * Rafraîchissement d'affichage : demande les signaux de l'étape dus depuis la dernière observation,
   * seulement si elle est récente (aucun rattrapage).
   */
  pulse(atMs: number = this.now()): readonly PlannedSignal[] {
    const active = this.active;
    if (active === null) return [];
    const from = this.lastSignalCheckMs;
    this.lastSignalCheckMs = atMs;
    if (from === null || atMs - from > SIGNAL_FRESHNESS_MS) return [];
    const signals = stepSignalsBetween(active.state, from, atMs, phasePatternOf(active.plan, active.state));
    for (const signal of signals) this.emitSignal(signal);
    this.scheduleAhead(atMs);
    return signals;
  }

  /**
   * Programme d'avance les signaux de l'étape en cours jusqu'à `atMs + SIGNAL_LOOKAHEAD_MS` (§8, étape 3) : cadence,
   * bips des dernières secondes, minute, mi-temps, phases. Chacun n'est programmé qu'une fois ; tout changement de
   * génération (Pause, étape suivante, Réinitialiser…) annule ceux qui ne sont pas encore tombés.
   */
  private scheduleAhead(atMs: number) {
    const active = this.active;
    if (this.deps.onScheduleSignal === undefined || active === null) return;
    this.cancelStaleAhead();
    if (active.state.status !== "RUNNING") return;
    const from = Math.max(this.ahead?.untilMs ?? atMs, atMs);
    const until = atMs + SIGNAL_LOOKAHEAD_MS;
    this.ahead = { generation: active.state.generation, untilMs: Math.max(until, this.ahead?.untilMs ?? until) };
    const signals = [...stepSignalsBetween(active.state, from, until, phasePatternOf(active.plan, active.state))].sort((a, b) => a.atMs - b.atMs);
    for (const signal of signals) this.deps.onScheduleSignal(this.signalOf(signal), signal.atMs - atMs);
  }

  /** Annule les signaux programmés pour une génération dépassée. */
  private cancelStaleAhead() {
    if (this.ahead === null || this.active?.state.generation === this.ahead.generation) return;
    this.ahead = null;
    this.deps.onCancelScheduled?.();
  }

  /**
   * Recette iPhone du 01/12/2026 (Hermann : « Lorsqu'on arrête une séance pendant le compte à rebours initial : l'exécution de la
   * séance ne doit pas être comptabilisée dans l'historique ; on ne doit pas atteindre l'écran de la séance terminée, mais on doit
   * retourner à l'écran précédant le démarrage ») : tant que le Compte à rebours initial n'est pas écoulé (aucun exercice commencé),
   * l'Arrêt efface l'Exécution au lieu de la clore « Interrompue ». Renvoie `false` hors de ce cas, sans rien faire : l'Arrêt
   * habituel s'applique.
   */
  discardBeforeStart(): Promise<boolean> {
    return this.enqueue(async () => {
      const active = this.active;
      if (active === null || active.state.status === "FINISHED" || active.state.leaf?.spec.kind !== "INITIAL_COUNTDOWN") return false;
      await this.deps.repository.discard(active.executionId);
      this.clearWakeup();
      this.pending = null;
      this.ahead = null;
      this.lastSignalCheckMs = null;
      this.deps.onCancelScheduled?.();
      this.active = null;
      this.notify();
      return true;
    });
  }

  /**
   * D-683, Hermann 11/12/2026 (« Synthèse : suppression d'une exécution ») : depuis l'écran de synthèse, « Supprimer » efface l'Exécution terminée — rien n'est enregistré (ni historique, ni
   * statistiques, ni valeurs de référence) et la Séance reste « à faire » (lien à l'occurrence retiré). Mêmes tables que
   * `discardBeforeStart`. Renvoie `false` sans rien faire si aucune Exécution terminée n'est affichée.
   * Recette du 11/12/2026 (r1112-synthese-suppression KO, Hermann : « Après Supprimer, un écran blanc avec retour et le nom de la séance
   * s'affiche […] Il ne faut pas générer cet écran ») : l'Exécution reste en mémoire (synthèse affichée) jusqu'à `release()`, appelé à
   * la sortie de l'écran. [Exécution retirée aussitôt (`active = null`, écran de préparation rendu avant la sortie) — remplacé.]
   */
  discardFinished(): Promise<boolean> {
    return this.enqueue(async () => {
      const active = this.active;
      if (active === null || active.state.status !== "FINISHED") return false;
      await this.deps.repository.discard(active.executionId);
      this.clearWakeup();
      this.pending = null;
      this.ahead = null;
      this.lastSignalCheckMs = null;
      this.deps.onCancelScheduled?.();
      return true;
    });
  }

  // —————————————————————————————————————————— reprise après interruption du processus

  async findRecovery(): Promise<RecoveryCandidate | null> {
    const record = await this.deps.repository.findUnfinished();
    if (record === null) return null;
    const snapshot = parseExecutionSnapshot(JSON.parse(record.snapshotJson));
    return { executionId: record.id, sessionName: snapshot.name, continuity: this.continuityOf(record.clockWallMs) };
  }

  /**
   * Reprendre la séance (§12.33) : l'Exécution revient à l'étape interrompue, en pause, et l'absence ne compte
   * pas — quelle que soit la continuité de l'heure (décision de Hermann, recette PRE-10 du 09/11/2026 :
   * reprendre après une fermeture « à l'étape interrompue, en pause, sans compter l'absence (comme la règle
   * Q6) » ; remplace la reprise au temps logique de la conception §14.2 / T09 pour une interruption du
   * processus). L'arrière-plan sans fermeture reste une réconciliation au temps logique (RM-067).
   */
  resumeRecovered(executionId: string): Promise<void> {
    return this.enqueue(async () => {
      await this.load(executionId);
      const active = this.active!;
      const record = await this.deps.repository.findById(executionId);
      if (record === null) return;
      await this.persist(active, { state: restoreWithoutContinuity(active.state), results: [], effects: [], outcome: "APPLIED" }, record.clockWallMs);
    });
  }

  /** Arrêter la séance depuis le dialogue de reprise : clôture `Interrompue` (§12.33), sans compter l'absence. */
  stopRecovered(executionId: string): Promise<void> {
    return this.enqueue(async () => {
      await this.load(executionId);
      const record = await this.deps.repository.findById(executionId);
      const active = this.active!;
      await this.persist(active, { state: restoreWithoutContinuity(active.state), results: [], effects: [], outcome: "APPLIED" }, record?.clockWallMs ?? this.now());
      await this.process({ event: { type: "STOP", commandId: `recovery-stop-${executionId}` }, readingMs: this.now() });
    });
  }

  /** Libère l'Exécution terminée affichée (fin minimale fermée). */
  release(): void {
    if (this.active?.state.status === "FINISHED") {
      this.clearWakeup();
      this.active = null;
      this.notify();
    }
  }

  dispose(): void {
    this.clearWakeup();
    this.listeners.clear();
  }

  // —————————————————————————————————————————— interne

  private continuityOf(lastWallMs: number): boolean {
    // L'heure murale n'a pas reculé depuis la dernière évaluation sauvegardée. Un redémarrage du téléphone ou
    // une avance manuelle de l'heure ne sont pas détectables sans capacité native (P5/P6, spike à mener).
    return this.deps.clock.nowMs() + CONTINUITY_TOLERANCE_MS >= lastWallMs;
  }

  private async load(executionId: string) {
    if (this.active?.executionId === executionId) return;
    const record = await this.deps.repository.findById(executionId);
    if (record === null) throw new Error(`Execution ${executionId} not found.`);
    // Q6 (D-625 (7)) : l'instantané enregistré est compilé tel quel — v1 par l'ancien chemin, v2 par la structure à Formats.
    const snapshot = parseExecutionSnapshot(JSON.parse(record.snapshotJson));
    const plan = compileExecutablePlan(snapshot);
    const results = new Map<string, ResultChange>();
    for (const change of await this.deps.repository.listResults(executionId)) results.set(`${change.type}:${change.key}`, change);
    this.lastReadingMs = Math.max(this.lastReadingMs, record.state.evaluatedAtMs ?? 0);
    this.active = { executionId, plan, env: executionEnv(plan), state: record.state, revision: record.revision, saveError: false, businessStatus: record.businessStatus, results };
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(task, task);
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async process(pending: Pending): Promise<DispatchOutcome> {
    const active = this.active;
    if (active === null) return { outcome: "NO_EXECUTION" };
    const result = transition(active.env, active.state, pending.event, pending.readingMs);
    const durable =
      result.results.length > 0 ||
      result.effects.length > 0 ||
      result.state.status !== active.state.status ||
      (result.outcome === "APPLIED" && pending.event.type !== "TICK");
    if (!durable) {
      // Réconciliation sans changement : aucun écriture à chaque réveil (§15.2).
      this.active = { ...active, state: { ...active.state, evaluatedAtMs: result.state.evaluatedAtMs } };
      this.schedule();
      return { outcome: result.outcome, ...(result.reason !== undefined ? { reason: result.reason } : {}) };
    }
    try {
      await this.persist(active, result, pending.readingMs);
      this.pending = null;
    } catch {
      this.pending = pending;
      this.active = { ...active, saveError: true };
      this.notify();
      return { outcome: "SAVE_FAILED" };
    }
    return { outcome: result.outcome, ...(result.reason !== undefined ? { reason: result.reason } : {}) };
  }

  private async persist(active: NonNullable<ExecutionService["active"]>, result: TransitionResult, readingMs: number) {
    const results = new Map(active.results);
    for (const change of result.results) results.set(`${change.type}:${change.key}`, change);
    const finished = result.state.status === "FINISHED" && result.state.finish !== null;
    const businessStatus = finished
      ? businessStatusOf(result.state.finish!.reason, occurrenceResults([...results.values()].flatMap((change) => (change.type === "STEP" ? [change.result as StepResult] : []))))
      : null;
    const revision = await this.deps.repository.save({
      executionId: active.executionId,
      expectedRevision: active.revision,
      state: result.state,
      results: result.results,
      businessStatus,
      endedAt: finished ? new Date(result.state.finish!.atMs).toISOString() : null,
      savedAt: new Date(this.deps.clock.nowMs()).toISOString(),
      clockWallMs: readingMs,
    });
    this.active = { ...active, state: result.state, revision, saveError: false, businessStatus, results };
    this.afterPublish(result);
  }

  private afterPublish(result: TransitionResult) {
    const now = this.lastReadingMs;
    const transitions: PlannedSignal[] = [];
    for (const effect of result.effects) {
      if (effect.type === "STEP_STARTED" && now - effect.atMs <= SIGNAL_FRESHNESS_MS) transitions.push({ kind: "TRANSITION", atMs: effect.atMs });
    }
    // Au plus un signal de transition par instant (fin de phase et bip coïncidents : un seul signal, T07).
    for (const signal of dedupe(transitions).slice(-1)) this.emitSignal(signal);
    for (const effect of result.effects) {
      if (effect.type === "FINISHED" && effect.reason === "COMPLETED" && now - effect.atMs <= SIGNAL_FRESHNESS_MS) this.emitSignal({ kind: "FINISH", atMs: effect.atMs });
      if (effect.type === "PAUSED" && effect.reason === "USER" && now - effect.atMs <= SIGNAL_FRESHNESS_MS) this.emitSignal({ kind: "PAUSE", atMs: effect.atMs });
      if (effect.type === "HELD" && now - effect.atMs <= SIGNAL_FRESHNESS_MS) this.emitSignal({ kind: effect.held ? "PAUSE" : "RELEASE", atMs: effect.atMs });
    }
    this.cancelStaleAhead();
    if (this.lastSignalCheckMs !== null) this.scheduleAhead(now);
    this.schedule();
    this.notify();
  }

  private emitSignal(signal: PlannedSignal | { readonly kind: "FINISH" | "PAUSE" | "RELEASE"; readonly atMs: number }) {
    this.deps.onSignal?.(this.signalOf(signal));
  }

  private signalOf(signal: PlannedSignal | { readonly kind: "FINISH" | "PAUSE" | "RELEASE"; readonly atMs: number }): ExecutionSignal {
    const projection = this.project(signal.atMs);
    return {
      kind: signal.kind,
      atMs: signal.atMs,
      phase: projection?.phase ?? null,
      exerciseName: projection?.exerciseName ?? null,
      sideRank: projection?.sideRank ?? null,
      timed: projection?.timer.kind === "COUNTDOWN",
      next: projection?.next == null ? null : { phase: projection.next.kind, exerciseName: projection.next.name, objective: objectiveOf(projection.next.mode, projection.next.target) },
      objective: projection === null ? undefined : objectiveOf(projection.mode, projection.seriesTarget),
      phaseLabel: projection?.guidance?.label ?? null,
      phaseChange: "phaseChange" in signal && signal.phaseChange === true,
      series: projection?.series ?? null,
      exerciseCount: this.active === null ? 0 : Object.keys(this.active.plan.exercises).length,
      windowStart: signal.kind === "TRANSITION" && this.active?.state.leaf?.spec.windowStart === true && this.active.state.leaf.openedAtMs === signal.atMs,
      round: signal.kind === "TRANSITION" && projection?.phase === "ACTIVITY" ? (projection.format?.roundStart ?? null) : null,
    };
  }

  private clearWakeup() {
    if (this.wakeup !== null) this.deps.scheduler.clearTimeout(this.wakeup.handle);
    this.wakeup = null;
  }

  private schedule() {
    this.clearWakeup();
    const active = this.active;
    if (active === null) return;
    const due = nextDueAtMs(active.state);
    if (due === null) return;
    const generation = active.state.generation;
    const handle = this.deps.scheduler.setTimeout(() => {
      // Réveil d'une génération dépassée (Pause, reset, changement d'étape) : sans effet (T06).
      if (this.active === null || this.active.state.generation !== generation) return;
      void this.dispatch({ type: "TICK" });
    }, Math.max(0, due - this.lastReadingMs));
    this.wakeup = { handle, generation };
  }

  private notify() {
    for (const listener of this.listeners) listener();
  }
}

/** Objectif d'une étape : absent sans Cible de Série (AD-1 : une Cible n'est jamais comparée à null). */
function objectiveOf(mode: ExecutionMode | null | undefined, seriesTarget: SeriesTarget | null): SignalObjective | undefined {
  return seriesTarget === null ? undefined : { mode: mode ?? null, target: seriesTarget };
}

/** Motif de phases de l'exercice en cours (D-446), pour les signaux de changement de phase (constat B du 10/11/2026). */
function phasePatternOf(plan: ExecutablePlan, state: EngineState): PhasePattern | null {
  const spec = state.leaf?.spec;
  if (spec === undefined || spec.kind !== "ACTIVITY" || spec.exerciseId === undefined) return null;
  // PRE-11 (13/11/2026) : Rôle Tour d'un For time, aucun bip ni annonce de phase (`guidedPhases`).
  const phases = guidedPhases(plan, spec);
  if (workPhasesCycleSeconds(phases) === null) return null;
  // Recette du 13/11/2026 (Hermann : « Oui il faut continuer le guidage, c'est à l'utilisateur d'arrêter ») : en
  // Répétitions, les phases continuent au-delà du nombre prévu, jusqu'à Suivant ; seule une étape chronométrée borne le
  // guidage. [D-446 Q4 « après le nombre cible, plus de signal » — remplacé pour les Répétitions.]
  const limit = spec.target === undefined || spec.end !== "TIMED" ? null : nominalGuidanceSeconds(spec.mode ?? null, spec.target, phases);
  // D-608 (D-573 point 6) : son d'une phase désactivé — aucun bip ni annonce à son début.
  const silent = phases.some((phase) => phase.soundOff === true) ? { silent: phases.map((phase) => phase.soundOff === true) } : {};
  return { durationsMs: phases.map((phase) => phase.durationSeconds * 1000), limitMs: limit === null ? null : limit * 1000, ...silent };
}
