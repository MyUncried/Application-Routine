import { leafTarget, type EngineCommand, type EngineState } from "@/domain/execution/kernel";

import { DistanceCounter, sortBatch, type CounterSnapshot, type GpsFix, type IncompleteReason } from "./distanceAccumulator";
import { stepRole, trackingNeeded, workWindow, type EffectiveRole } from "./distanceRouting";
import type { RecetteConfig } from "./recetteConfig";
import { SpikeJournal } from "./spikeJournal";

/**
 * Spike Distance / GPS (Issue #465, plan 7435604515 + delta R1 7435797225) — contrôleur du prototype.
 *
 * - Lit l'Exécution du service VIVANT (aucun second moteur) et la configuration isolée de recette.
 * - Une seule file : changements d'état, lots de positions, démarrage / arrêt du suivi (F3, F4).
 * - Lot reçu : `TICK` (réconciliation du moteur : transitions dues), resynchronisation des fenêtres de travail, attribution des
 *   points par instant d'acquisition, puis évaluation de l'atteinte. Le contrôleur n'appelle jamais `pulse()` et ne programme
 *   aucun son : les signaux restent ceux de la boucle existante (F1).
 * - Atteinte fiable d'un rôle `TARGET` : relecture de l'état (même exécution, RUNNING, même `clé#tentative`), verrou posé, puis
 *   `dispatch({type:"NEXT"}, cible)` — transition existante. Quelle que soit l'issue, aucune nouvelle tentative automatique.
 * - Suivi maintenu pendant toute l'exécution de recette en cours (repos compris) ; arrêté en Pause, à la fin, à la désactivation.
 *   Arrêt alors que l'application est en arrière-plan : libération audio existante (F1).
 */
export type ExecutionHost = {
  current(): { readonly executionId: string; readonly plan: { readonly sessionId: string }; readonly state: EngineState } | null;
  subscribe(listener: () => void): () => void;
  dispatch(command: EngineCommand, target?: string): Promise<{ readonly outcome: string; readonly reason?: string }>;
  now(): number;
};

export type PermissionStatus = "granted" | "denied" | "undetermined";
export type LocationPermission = { readonly foreground: PermissionStatus; readonly background: PermissionStatus; readonly precise: boolean | null };

export type LocationPort = {
  getPermission(): Promise<LocationPermission>;
  start(): Promise<void>;
  stop(): Promise<void>;
  hasStarted(): Promise<boolean>;
};

export type ConfigSource = { get(): RecetteConfig; subscribe(listener: () => void): () => void };

export type ControllerDeps = {
  readonly host: ExecutionHost;
  readonly location: LocationPort;
  readonly config: ConfigSource;
  /** Application en arrière-plan (verrouillage compris). */
  readonly isBackground: () => boolean;
  /** Libération de la session audio d'Exécution (fonction existante `releaseExecutionAudio`). */
  readonly releaseAudio: () => void;
  readonly journal?: SpikeJournal;
};

export type StepSummary = {
  readonly target: string;
  readonly exerciseId: string | null;
  readonly role: EffectiveRole["kind"];
  readonly downgradedFrom: string | null;
  readonly objectiveM: number | null;
  readonly counter: CounterSnapshot;
  readonly next: { readonly requestedAtMs: number; readonly outcome: string; readonly reason: string | null; readonly answeredAtMs: number } | null;
};

type StepEntry = {
  readonly target: string;
  readonly exerciseId: string | null;
  role: EffectiveRole;
  readonly counter: DistanceCounter;
  latched: boolean;
  next: StepSummary["next"];
};

type ExecutionContext = { readonly executionId: string; readonly sessionId: string; readonly steps: Map<string, StepEntry>; current: string | null };

export class GpsSpikeController {
  private queue: Promise<void> = Promise.resolve();
  private execution: ExecutionContext | null = null;
  private tracking = false;
  private trackingGeneration = 0;
  private permission: LocationPermission | null = null;
  private disposed = false;
  private readonly unsubscribe: (() => void)[] = [];
  readonly journal: SpikeJournal;

  constructor(private readonly deps: ControllerDeps) {
    this.journal = deps.journal ?? new SpikeJournal();
  }

  /** Abonnements au service et à la configuration ; nettoyage d'un suivi orphelin (F4). */
  attach(): void {
    this.unsubscribe.push(this.deps.host.subscribe(() => this.enqueue(() => this.sync())));
    this.unsubscribe.push(this.deps.config.subscribe(() => this.enqueue(() => this.sync())));
    this.enqueue(() => this.sync());
  }

  /** Détache et arrête le suivi (démontage du pont). */
  dispose(): Promise<void> {
    this.disposed = true;
    for (const stop of this.unsubscribe.splice(0)) stop();
    return this.enqueue(async () => {
      this.closeCurrent(this.deps.host.now());
      await this.applyTracking(false, "DISPOSED");
    });
  }

  /** Retour au premier plan, démarrage de l'application : réconciliation voulu ↔ réel (tâche orpheline comprise). */
  reconcile(): Promise<void> {
    return this.enqueue(() => this.sync());
  }

  /** Rappel de la tâche de localisation (lot éventuellement différé). */
  onLocations(fixes: readonly GpsFix[]): Promise<void> {
    const generation = this.trackingGeneration;
    return this.enqueue(() => this.processBatch(fixes, generation));
  }

  onTaskError(message: string): Promise<void> {
    return this.enqueue(async () => {
      this.journal.add(this.deps.host.now(), "TASK_ERROR", { message });
      this.markCurrentIncomplete("TRACKING_ERROR");
      await this.applyTracking(false, "TASK_ERROR");
    });
  }

  /** Garde de `ExecutionScreen` (F1) : exécution de recette réellement suivie et en cours. Synchrone. */
  keepsRunning(): boolean {
    if (!this.tracking || this.disposed) return false;
    const current = this.deps.host.current();
    if (current === null || this.execution === null || current.executionId !== this.execution.executionId) return false;
    return trackingNeeded(this.deps.config.get(), current.plan.sessionId, current.state.status);
  }

  isTracking(): boolean {
    return this.tracking;
  }

  permissionState(): LocationPermission | null {
    return this.permission;
  }

  summaries(): readonly StepSummary[] {
    if (this.execution === null) return [];
    return [...this.execution.steps.values()].map((entry) => ({
      target: entry.target,
      exerciseId: entry.exerciseId,
      role: entry.role.kind,
      downgradedFrom: entry.role.kind === "COMPLEMENTARY" ? (entry.role.downgradedFrom ?? null) : null,
      objectiveM: objectiveOf(entry.role),
      counter: entry.counter.snapshot(),
      next: entry.next,
    }));
  }

  /** File unique (F3 / F4) : chaque tâche voit l'état laissé par la précédente. Une tâche en échec n'arrête pas la file. */
  private enqueue(task: () => Promise<void> | void): Promise<void> {
    const run = this.queue.then(task);
    this.queue = run.catch((error: unknown) => {
      this.journal.add(Date.now(), "CONTROLLER_ERROR", { message: error instanceof Error ? error.message : String(error) });
    });
    return this.queue;
  }

  private async sync(): Promise<void> {
    if (this.disposed) return;
    const host = this.deps.host;
    const current = host.current();
    const config = this.deps.config.get();
    const now = host.now();
    if (current === null) {
      this.closeCurrent(now);
      await this.applyTracking(false, "NO_EXECUTION");
      return;
    }
    const { state } = current;
    if (this.execution === null || this.execution.executionId !== current.executionId) {
      this.closeCurrent(now);
      this.execution = { executionId: current.executionId, sessionId: current.plan.sessionId, steps: new Map(), current: null };
      // Exécution déjà en cours quand le contrôleur la découvre (reprise après interruption, GPS activé en cours de route) :
      // l'étape alors ouverte est incomplète (aucune mesure de son début).
      const discoveredLate = state.status !== "READY" && state.startedAtMs !== null && state.startedAtMs < now - 1000;
      this.restoredTarget = discoveredLate && state.leaf !== null ? leafTarget(state.leaf) : null;
    }
    const window = workWindow(config, current.plan.sessionId, state);
    const context = this.execution;
    if (context.current !== null && (window === null || window.target !== context.current)) {
      const closeAt = state.pause?.atMs ?? state.finish?.atMs ?? (state.leaf !== null && leafTarget(state.leaf) !== context.current ? state.leaf.openedAtMs : now);
      context.steps.get(context.current)?.counter.closeInterval(closeAt);
      this.journal.add(now, "WINDOW_CLOSED", { target: context.current, atMs: closeAt });
      context.current = null;
    }
    if (window !== null) {
      let entry = context.steps.get(window.target);
      if (entry === undefined) {
        entry = { target: window.target, exerciseId: state.leaf?.spec.exerciseId ?? null, role: window.role, counter: new DistanceCounter(config.settings, objectiveOf(window.role)), latched: false, next: null };
        context.steps.set(window.target, entry);
        if (this.restoredTarget === window.target) {
          entry.counter.markIncomplete("RESTORED");
          this.restoredTarget = null;
        }
        this.applyPermissionToEntry(entry);
        this.journal.add(now, "STEP_MEASURED", { target: window.target, role: window.role.kind, objectiveM: objectiveOf(window.role) });
      }
      if (context.current !== window.target) {
        entry.counter.openInterval(window.startMs);
        context.current = window.target;
        this.journal.add(now, "WINDOW_OPENED", { target: window.target, atMs: window.startMs });
      }
    }
    await this.applyTracking(trackingNeeded(config, current.plan.sessionId, state.status), `STATUS_${state.status}`);
  }

  private restoredTarget: string | null = null;

  private async processBatch(fixes: readonly GpsFix[], generation: number): Promise<void> {
    const host = this.deps.host;
    const receivedAt = host.now();
    if (!this.tracking || generation !== this.trackingGeneration || this.disposed) {
      // Rappel tardif après arrêt, ou tâche sans exécution suivie : ignoré, arrêt idempotent (F4).
      this.journal.add(receivedAt, "LATE_CALLBACK", { points: fixes.length, generation, current: this.trackingGeneration });
      await this.ensureStopped("LATE_CALLBACK");
      return;
    }
    // 1. Réconciliation du moteur (transitions dues pendant une éventuelle suspension), 2. fenêtres de travail à jour.
    const tick = await host.dispatch({ type: "TICK" });
    if (tick.outcome === "APPLIED") this.journal.add(host.now(), "TICK_APPLIED", {});
    await this.sync();
    // 3. Attribution des points (ordre d'acquisition).
    const context = this.execution;
    const entry = context?.current === null || context === null ? undefined : context.steps.get(context.current);
    const outcomes: Record<string, number> = {};
    for (const fix of sortBatch(fixes)) {
      const outcome = entry === undefined ? "NO_WINDOW" : entry.counter.addFix(fix);
      outcomes[outcome] = (outcomes[outcome] ?? 0) + 1;
    }
    const oldest = fixes.reduce((min, fix) => Math.min(min, fix.atMs), Number.POSITIVE_INFINITY);
    this.journal.add(receivedAt, "BATCH", {
      points: fixes.length,
      target: context?.current ?? null,
      oldestAgeMs: fixes.length === 0 ? null : Math.round(receivedAt - oldest),
      ...outcomes,
      meters: entry === undefined ? null : Math.round(entry.counter.meters * 10) / 10,
    });
    // 4. Atteinte fiable → transition existante, une seule fois.
    if (entry !== undefined) await this.maybeAdvance(entry);
  }

  private async maybeAdvance(entry: StepEntry): Promise<void> {
    const host = this.deps.host;
    if (entry.latched || entry.role.kind !== "TARGET") return;
    if (!entry.counter.reliablyReached(host.now())) return;
    const current = host.current();
    const context = this.execution;
    if (current === null || context === null || current.executionId !== context.executionId) return;
    const { state } = current;
    if (state.status !== "RUNNING" || state.leaf === null || leafTarget(state.leaf) !== entry.target) return;
    const role = stepRole(this.deps.config.get(), current.plan.sessionId, state);
    if (role.kind !== "TARGET") return;
    entry.latched = true;
    const requestedAtMs = host.now();
    const crossing = entry.counter.snapshot().crossing;
    this.journal.add(requestedAtMs, "NEXT_REQUESTED", {
      target: entry.target,
      crossingAtMs: crossing?.atMs ?? null,
      crossingReceivedAtMs: crossing?.receivedAtMs ?? null,
      meters: Math.round(entry.counter.meters * 10) / 10,
    });
    let outcome: string;
    let reason: string | null = null;
    try {
      const result = await host.dispatch({ type: "NEXT" }, entry.target);
      outcome = result.outcome;
      reason = result.reason ?? null;
    } catch (error) {
      outcome = "DISPATCH_FAILED";
      reason = error instanceof Error ? error.message : String(error);
    }
    const answeredAtMs = host.now();
    entry.next = { requestedAtMs, outcome, reason, answeredAtMs };
    this.journal.add(answeredAtMs, "NEXT_ANSWERED", { target: entry.target, outcome, reason });
  }

  private closeCurrent(atMs: number): void {
    const context = this.execution;
    if (context === null || context.current === null) return;
    context.steps.get(context.current)?.counter.closeInterval(atMs);
    context.current = null;
  }

  private markCurrentIncomplete(reason: IncompleteReason): void {
    const context = this.execution;
    if (context === null || context.current === null) return;
    context.steps.get(context.current)?.counter.markIncomplete(reason);
  }

  private applyPermissionToEntry(entry: StepEntry): void {
    const permission = this.permission;
    if (permission === null) return;
    if (permission.foreground !== "granted") entry.counter.markIncomplete("PERMISSION");
    else if (permission.precise === false) entry.counter.markIncomplete("REDUCED_ACCURACY");
  }

  /** Réconciliation voulu ↔ réel du suivi (F4), dans la file. */
  private async applyTracking(wanted: boolean, reason: string): Promise<void> {
    const { location } = this.deps;
    const now = this.deps.host.now();
    if (wanted && !this.tracking) {
      let permission: LocationPermission;
      try {
        permission = await location.getPermission();
      } catch (error) {
        permission = { foreground: "undetermined", background: "undetermined", precise: null };
        this.journal.add(now, "PERMISSION_ERROR", { message: error instanceof Error ? error.message : String(error) });
      }
      this.permission = permission;
      this.journal.add(now, "PERMISSION", { foreground: permission.foreground, background: permission.background, precise: permission.precise });
      if (permission.foreground !== "granted") {
        // Repli déclaratif : aucune mesure, aucune fin automatique (AC06).
        this.markCurrentIncomplete("PERMISSION");
        return;
      }
      if (permission.precise === false) this.markCurrentIncomplete("REDUCED_ACCURACY");
      try {
        await location.start();
        this.trackingGeneration += 1;
        this.tracking = true;
        this.journal.add(this.deps.host.now(), "TRACKING_STARTED", { reason, generation: this.trackingGeneration, background: this.deps.isBackground() });
      } catch (error) {
        this.markCurrentIncomplete("TRACKING_ERROR");
        this.journal.add(this.deps.host.now(), "TRACKING_START_FAILED", { message: error instanceof Error ? error.message : String(error) });
      }
      return;
    }
    if (!wanted && this.tracking) {
      this.tracking = false;
      this.trackingGeneration += 1;
      await this.stopQuietly(reason);
      if (this.deps.isBackground()) this.deps.releaseAudio();
      return;
    }
    if (!wanted) await this.ensureStopped(reason);
  }

  /** Arrêt idempotent d'une tâche restée enregistrée (orpheline, rappel tardif). */
  private async ensureStopped(reason: string): Promise<void> {
    if (this.tracking) return;
    let started = false;
    try {
      started = await this.deps.location.hasStarted();
    } catch {
      started = false;
    }
    if (started) await this.stopQuietly(`ORPHAN_${reason}`);
  }

  private async stopQuietly(reason: string): Promise<void> {
    try {
      await this.deps.location.stop();
      this.journal.add(this.deps.host.now(), "TRACKING_STOPPED", { reason, background: this.deps.isBackground() });
    } catch (error) {
      this.journal.add(this.deps.host.now(), "TRACKING_STOP_FAILED", { reason, message: error instanceof Error ? error.message : String(error) });
    }
  }
}

function objectiveOf(role: EffectiveRole): number | null {
  if (role.kind === "TARGET") return role.objective.meters;
  if (role.kind === "COMPLEMENTARY") return role.objective?.meters ?? null;
  return null;
}
