import { beforeEach, describe, expect, it } from "@jest/globals";

import { allFailureParameters, durationParameters, repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { leafTarget, type EngineCommand } from "@/domain/execution/kernel";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import type { StructuredSession } from "@/domain/sessions/SessionRepository";
import { ExecutionService } from "@/features/execution/ExecutionService";
import { initializeDatabase } from "@/infrastructure/database/initializeDatabase";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

import { distanceObjective } from "../distanceUnits";
import { GpsSpikeController, type ExecutionHost, type LocationPermission, type LocationPort } from "../GpsSpikeController";
import { RecetteConfigStore, type ExerciseRole } from "../recetteConfig";
import { fixAt } from "../testing/gpsFixtures";

/**
 * Spike Distance / GPS (Issue #465, PLAN_APPROVED R1) — routage des positions vers les transitions EXISTANTES, sur le moteur réel
 * (`ExecutionService`, SQLite Node, horloge et ordonnanceur simulés). Tests simulés : aucune preuve physique.
 */
const S = 1000;
const T0 = Date.UTC(2026, 11, 5, 10, 0, 0);

class FakeClock {
  ms = T0;
  nowMs = () => this.ms;
}

class FakeScheduler {
  timers: { callback: () => void; at: number; id: number }[] = [];
  private next = 0;
  constructor(private readonly clock: FakeClock) {}
  setTimeout = (callback: () => void, delayMs: number) => {
    const id = (this.next += 1);
    this.timers.push({ callback, at: this.clock.ms + delayMs, id });
    return id;
  };
  clearTimeout = (handle: unknown) => {
    this.timers = this.timers.filter((timer) => timer.id !== handle);
  };
  async runUntil(ms: number) {
    for (;;) {
      const due = this.timers.filter((timer) => timer.at <= ms).sort((a, b) => a.at - b.at)[0];
      if (due === undefined) break;
      this.timers = this.timers.filter((timer) => timer !== due);
      this.clock.ms = Math.max(this.clock.ms, due.at);
      due.callback();
      await flush();
    }
    this.clock.ms = ms;
  }
}

async function flush() {
  for (let i = 0; i < 30; i += 1) await Promise.resolve();
  await new Promise((resolve) => setImmediate(resolve));
  for (let i = 0; i < 30; i += 1) await Promise.resolve();
}

class FakeLocation implements LocationPort {
  started = false;
  calls: string[] = [];
  permission: LocationPermission = { foreground: "granted", background: "granted", precise: true };
  failStart = false;
  getPermission = async () => this.permission;
  start = async () => {
    this.calls.push("start");
    if (this.failStart) throw new Error("start failed");
    this.started = true;
  };
  stop = async () => {
    this.calls.push("stop");
    this.started = false;
  };
  hasStarted = async () => this.started;
}

/** Séance mixte de recette (R1 F2) : Répétitions cible, Répétitions non configurées, Durée complémentaire, À l'échec déclaré. */
function session(): StructuredSession {
  return structuredSession({
    elements: [
      { kind: "EXERCISE", exercise: exerciseActivity("R", repetitionParameters(10, 2, 30)) },
      { kind: "EXERCISE", exercise: exerciseActivity("N", repetitionParameters(10, 1, 0)) },
      { kind: "EXERCISE", exercise: exerciseActivity("D", durationParameters(60, 1, 0)) },
      { kind: "EXERCISE", exercise: exerciseActivity("F", allFailureParameters(1, 0)) },
    ],
    stopPoints: [],
  });
}

const ROLES: Record<string, ExerciseRole> = {
  R: { kind: "TARGET", objective: distanceObjective(100, "m")! },
  D: { kind: "COMPLEMENTARY", objective: distanceObjective(50, "m")! },
  F: { kind: "FAILURE_DECLARED" },
};

describe("Spike GPS — contrôleur sur le moteur réel (Issue #465)", () => {
  let clock: FakeClock;
  let scheduler: FakeScheduler;
  let service: ExecutionService;
  let location: FakeLocation;
  let config: RecetteConfigStore;
  let background: boolean;
  let audioReleases: number;
  let targets: string[];

  function controllerFor(host: ExecutionHost = service) {
    const controller = new GpsSpikeController({ host, location, config, isBackground: () => background, releaseAudio: () => (audioReleases += 1) });
    controller.attach();
    return controller;
  }

  async function start() {
    const prepared = await service.prepare("session-1");
    if (prepared.status !== "ready") throw new Error("not ready");
    await service.start(prepared);
    await flush();
  }

  /** Coureur à `mps` m/s depuis `fromM`, un point par seconde, horloge avancée avec les réveils du moteur. */
  async function run(controller: GpsSpikeController, seconds: number, fromM: number, mps: number) {
    for (let i = 1; i <= seconds; i += 1) {
      await scheduler.runUntil(clock.ms + S);
      await controller.onLocations([fixAt(clock.ms - 300, fromM + i * mps, { delayMs: 300 })]);
      await flush();
    }
  }

  const current = () => service.current()!;
  const target = () => leafTarget(current().state.leaf!);

  beforeEach(async () => {
    const raw = NodeSqliteDatabase.openInMemory();
    await initializeDatabase(raw);
    clock = new FakeClock();
    scheduler = new FakeScheduler(clock);
    let ids = 0;
    service = new ExecutionService({
      repository: new SqliteExecutionRepository(raw),
      clock,
      scheduler,
      newId: () => `exec-${(ids += 1)}`,
      loadSession: async () => session(),
    });
    location = new FakeLocation();
    config = new RecetteConfigStore();
    config.set({ ...config.get(), enabled: true, sessionId: "session-1", roles: ROLES });
    background = false;
    audioReleases = 0;
    targets = [];
    service.subscribe(() => {
      const leaf = service.current()?.state.leaf;
      const value = leaf == null ? "-" : leafTarget(leaf);
      if (targets[targets.length - 1] !== value) targets.push(value);
    });
  });

  it("Cible 100 m : une seule transition existante (Suivant ciblé) à l'atteinte fiable ; repos non compté ; nouveau compteur à la Série 2", async () => {
    const controller = controllerFor();
    await start();
    expect(location.started).toBe(true);
    const first = target();
    expect(first).toMatch(/#1$/);
    await run(controller, 30, 0, 4); // 120 m en 30 s
    const summary = controller.summaries().find((step) => step.target === first)!;
    expect(summary.next?.outcome).toBe("APPLIED");
    expect(summary.counter.meters).toBeGreaterThanOrEqual(100);
    expect(summary.counter.crossing).not.toBeNull();
    expect(current().state.leaf?.spec.kind).toBe("SERIES_PAUSE");
    expect(controller.journal.entries().filter((entry) => entry.kind === "NEXT_REQUESTED")).toHaveLength(1);
    // Marche pendant le repos : aucune mesure (étape hors travail).
    await run(controller, 10, 200, 4);
    expect(controller.summaries().find((step) => step.target === first)!.counter.meters).toBe(summary.counter.meters);
    await scheduler.runUntil(clock.ms + 25 * S); // fin du repos (30 s)
    await flush();
    const second = target();
    expect(second).not.toBe(first);
    expect(current().state.leaf?.spec.kind).toBe("ACTIVITY");
    await run(controller, 5, 300, 4);
    expect(controller.summaries().find((step) => step.target === second)!.counter.meters).toBeLessThan(25);
    expect(location.started).toBe(true); // suivi maintenu pendant le repos (application active écran verrouillé)
  });

  it("concurrence avec Suivant manuel : une seule transition, la commande du GPS arrive périmée et est ignorée", async () => {
    let raced = false;
    const host: ExecutionHost = {
      current: () => service.current(),
      subscribe: (listener) => service.subscribe(listener),
      now: () => service.now(),
      dispatch: async (command: EngineCommand, commandTarget?: string) => {
        if (command.type === "NEXT" && !raced) {
          raced = true;
          await service.dispatch({ type: "NEXT" }, commandTarget); // appui manuel juste avant
        }
        return service.dispatch(command, commandTarget);
      },
    };
    const controller = controllerFor(host);
    await start();
    const first = target();
    await run(controller, 30, 0, 4);
    const summary = controller.summaries().find((step) => step.target === first)!;
    expect(summary.next?.outcome).toBe("IGNORED");
    expect(summary.next?.reason).toBe("STALE_TARGET");
    // Une seule transition : R#1 → pause de Série, sans saut de la Série 2.
    expect(targets.slice(targets.indexOf(first), targets.indexOf(first) + 2)).toHaveLength(2);
    expect(current().state.leaf?.spec.kind).toBe("SERIES_PAUSE");
  });

  it("Réinitialiser : nouvelle tentative, nouveau compteur à zéro, aucun NEXT hérité", async () => {
    const controller = controllerFor();
    await start();
    const first = target();
    await run(controller, 10, 0, 4);
    await service.dispatch({ type: "RESET" });
    await flush();
    const second = target();
    expect(second).not.toBe(first);
    expect(second.split("#")[0]).toBe(first.split("#")[0]);
    await run(controller, 3, 40, 4);
    const retry = controller.summaries().find((step) => step.target === second)!;
    expect(retry.counter.meters).toBeLessThan(15);
    expect(retry.next).toBeNull();
  });

  it("Pause : suivi arrêté, point acquis pendant la Pause livré à la reprise rejeté, segments non reliés", async () => {
    const controller = controllerFor();
    await start();
    const first = target();
    await run(controller, 5, 0, 4); // 20 m
    await service.dispatch({ type: "PAUSE" });
    await flush();
    expect(location.started).toBe(false);
    expect(controller.keepsRunning()).toBe(false);
    const pausedAt = clock.ms;
    await scheduler.runUntil(clock.ms + 20 * S);
    await service.dispatch({ type: "RESUME" });
    await flush();
    expect(location.started).toBe(true);
    // Lot différé : point acquis pendant la Pause (à 70 m), puis reprise 60 m plus loin que l'arrêt.
    await controller.onLocations([fixAt(pausedAt + 5 * S, 70, { delayMs: 15 * S - 100 }), fixAt(clock.ms + 200, 80, { delayMs: 100 })]);
    await flush();
    await run(controller, 3, 80, 4);
    const summary = controller.summaries().find((step) => step.target === first)!;
    // Avant la Pause : 4 → 20 m (16 m, pas anti-dérive de 5 m) ; après : nouvel ancrage à 80 m, puis 88 m (8 m). Ni les 60 m
    // parcourus pendant la Pause, ni de corde entre les deux segments.
    expect(summary.counter.meters).toBeCloseTo(24, 0);
    expect(summary.counter.rejected.OUT_OF_WINDOW + summary.counter.rejected.STALE).toBeGreaterThanOrEqual(1);
  });

  it("Durée complémentaire (objectif 50 m) et exercice non configuré : aucune commande ; le temps reste maître", async () => {
    config.set({ ...config.get(), roles: { D: ROLES.D! } });
    const controller = controllerFor();
    await start();
    // R puis N : non configurés, aucune mesure.
    await run(controller, 3, 0, 4);
    expect(controller.summaries()).toHaveLength(0);
    for (let i = 0; i < 3; i += 1) {
      await service.dispatch({ type: "NEXT" }, target());
      await flush();
      if (current().state.leaf?.spec.kind !== "ACTIVITY") {
        await scheduler.runUntil(clock.ms + 31 * S);
        await flush();
      }
      if (current().state.leaf?.spec.exerciseId === "D") break;
    }
    expect(current().state.leaf?.spec.exerciseId).toBe("D");
    const durationTarget = target();
    await run(controller, 40, 0, 5); // 200 m en 40 s, objectif complémentaire dépassé
    expect(target()).toBe(durationTarget);
    const summary = controller.summaries().find((step) => step.target === durationTarget)!;
    expect(summary.role).toBe("COMPLEMENTARY");
    expect(summary.counter.meters).toBeGreaterThan(150);
    expect(summary.next).toBeNull();
    expect(controller.journal.entries().some((entry) => entry.kind === "NEXT_REQUESTED")).toBe(false);
    await run(controller, 21, 205, 5);
    expect(target()).not.toBe(durationTarget); // échéance de la Durée (60 s), sans la distance
  });

  it("Cible sur une Série chronométrée : rétrogradée en complémentaire, aucune commande", async () => {
    config.set({ ...config.get(), roles: { D: { kind: "TARGET", objective: distanceObjective(20, "m")! } } });
    const controller = controllerFor();
    await start();
    while (current().state.leaf?.spec.exerciseId !== "D") {
      if (current().state.leaf?.spec.kind === "ACTIVITY") await service.dispatch({ type: "NEXT" }, target());
      else await scheduler.runUntil(clock.ms + 31 * S);
      await flush();
    }
    const durationTarget = target();
    await run(controller, 10, 0, 5);
    const summary = controller.summaries().find((step) => step.target === durationTarget)!;
    expect(summary.role).toBe("COMPLEMENTARY");
    expect(summary.downgradedFrom).toBe("TIMED");
    expect(summary.next).toBeNull();
    expect(target()).toBe(durationTarget);
  });

  it("autorisation refusée : aucun suivi, compteur incomplet, aucune fin automatique (exécution déclarative)", async () => {
    location.permission = { foreground: "denied", background: "denied", precise: null };
    const controller = controllerFor();
    await start();
    expect(location.calls).not.toContain("start");
    const first = target();
    await controller.onLocations([fixAt(clock.ms, 500)]); // rappel improbable : ignoré
    await flush();
    expect(target()).toBe(first);
    expect(controller.summaries()[0]?.counter.incomplete).toContain("PERMISSION");
  });

  it("position approximative : compteur incomplet, jamais d'atteinte fiable", async () => {
    location.permission = { foreground: "granted", background: "granted", precise: false };
    const controller = controllerFor();
    await start();
    const first = target();
    await run(controller, 30, 0, 4);
    expect(controller.summaries()[0]?.counter.incomplete).toContain("REDUCED_ACCURACY");
    expect(target()).toBe(first);
  });

  it("autre séance, ou GPS désactivé : aucun suivi ni mesure (séance sans GPS inchangée)", async () => {
    config.set({ ...config.get(), sessionId: "autre" });
    const controller = controllerFor();
    await start();
    await run(controller, 5, 0, 4);
    expect(location.calls).toEqual([]);
    expect(controller.summaries()).toHaveLength(0);
    expect(controller.keepsRunning()).toBe(false);
  });

  it("Arrêt : suivi arrêté ; rappel tardif ignoré ; libération audio si l'application est en arrière-plan", async () => {
    const controller = controllerFor();
    await start();
    expect(controller.keepsRunning()).toBe(true);
    background = true;
    await service.dispatch({ type: "PAUSE" });
    await flush();
    expect(location.started).toBe(false);
    expect(audioReleases).toBe(1);
    await service.dispatch({ type: "STOP" });
    await flush();
    await controller.onLocations([fixAt(clock.ms, 10)]);
    await flush();
    expect(controller.journal.entries().some((entry) => entry.kind === "LATE_CALLBACK")).toBe(true);
    expect(location.started).toBe(false);
    expect(controller.keepsRunning()).toBe(false);
  });

  it("échec de la commande : verrou conservé, aucune nouvelle tentative automatique", async () => {
    let nextCalls = 0;
    const host: ExecutionHost = {
      current: () => service.current(),
      subscribe: (listener) => service.subscribe(listener),
      now: () => service.now(),
      dispatch: async (command, commandTarget) => {
        if (command.type === "NEXT") {
          nextCalls += 1;
          throw new Error("save failed");
        }
        return service.dispatch(command, commandTarget);
      },
    };
    const controller = controllerFor(host);
    await start();
    const first = target();
    await run(controller, 40, 0, 4);
    expect(nextCalls).toBe(1);
    expect(controller.summaries().find((step) => step.target === first)!.next?.outcome).toBe("DISPATCH_FAILED");
    expect(target()).toBe(first); // le Suivant manuel reste disponible
  });

  it("course démarrage / arrêt : l'état voulu final l'emporte ; tâche orpheline arrêtée à l'inscription", async () => {
    location.started = true; // tâche restée enregistrée d'une session précédente
    const controller = controllerFor();
    await flush();
    expect(location.started).toBe(false);
    await start();
    for (let i = 0; i < 5; i += 1) {
      config.update({ enabled: i % 2 === 1 });
    }
    await flush();
    expect(location.started).toBe(false); // dernier état voulu : désactivé
    config.update({ enabled: true });
    await flush();
    expect(location.started).toBe(true);
    await controller.dispose();
    expect(location.started).toBe(false);
  });

  it("exécution découverte en cours (reprise après interruption) : étape restaurée incomplète", async () => {
    await start();
    await scheduler.runUntil(clock.ms + 5 * S);
    const controller = controllerFor();
    await flush();
    expect(controller.summaries()[0]?.counter.incomplete).toContain("RESTORED");
  });

  it("échec de démarrage du suivi : compteur incomplet, exécution déclarative", async () => {
    location.failStart = true;
    const controller = controllerFor();
    await start();
    expect(controller.summaries()[0]?.counter.incomplete).toContain("TRACKING_ERROR");
    expect(controller.keepsRunning()).toBe(false);
  });
});
