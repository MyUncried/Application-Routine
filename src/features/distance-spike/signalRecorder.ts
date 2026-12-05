import type { ExecutionSignal } from "@/features/execution/ExecutionService";

import { gpsSpikeRuntime } from "./GpsSpikeRuntime";

/**
 * Spike Distance / GPS (Issue #465, delta R1 F1) — observation des signaux SANS rattrapage ni modification de la délégation :
 * signal remis (`onSignal`) ou programmé (`onScheduleSignal`) avec ses instants, et écarts entre deux appels de `pulse()` de la
 * boucle existante. Un écart > 1,5 s (`SIGNAL_FRESHNESS_MS`) signale une fenêtre où la règle existante n'émet rien ; ce n'est
 * pas à lui seul un nombre de bips perdus, et un signal émis ou programmé n'est pas une preuve d'audibilité (constat physique).
 * Variante « Routine GPS » seulement (`SessionServiceProvider`).
 */
export const PULSE_GAP_REPORT_MS = 1500;

type Clock = () => number;

export class SignalRecorder {
  private lastPulseMs: number | null = null;
  pulses = 0;
  pulseGaps = 0;
  maxPulseGapMs = 0;

  constructor(private readonly clock: Clock = Date.now) {}

  emitted(signal: ExecutionSignal): void {
    const now = this.clock();
    gpsSpikeRuntime.journal.add(now, "SIGNAL_EMITTED", { kind: signal.kind, phase: signal.phase, plannedAtMs: signal.atMs, lateMs: now - signal.atMs });
  }

  scheduled(signal: ExecutionSignal, delayMs: number): void {
    gpsSpikeRuntime.journal.add(this.clock(), "SIGNAL_SCHEDULED", { kind: signal.kind, phase: signal.phase, plannedAtMs: signal.atMs, delayMs: Math.round(delayMs) });
  }

  pulsed(): void {
    const now = this.clock();
    this.pulses += 1;
    const last = this.lastPulseMs;
    this.lastPulseMs = now;
    if (last === null) return;
    const gap = now - last;
    this.maxPulseGapMs = Math.max(this.maxPulseGapMs, gap);
    if (gap > PULSE_GAP_REPORT_MS) {
      this.pulseGaps += 1;
      gpsSpikeRuntime.journal.add(now, "PULSE_GAP", { gapMs: gap });
    }
  }

  /** Observe les appels de `pulse()` de l'instance (même méthode appelée ensuite, mêmes arguments et retour). */
  instrumentPulse<T extends { pulse: (...args: never[]) => unknown }>(service: T): T {
    const original = service.pulse.bind(service) as (...args: never[]) => unknown;
    const recorder = this;
    (service as { pulse: (...args: never[]) => unknown }).pulse = function pulse(...args: never[]) {
      recorder.pulsed();
      return original(...args);
    };
    return service;
  }
}

export const gpsSpikeSignalRecorder = new SignalRecorder();
