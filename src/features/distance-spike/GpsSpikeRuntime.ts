import type { GpsFix } from "./distanceAccumulator";
import type { GpsSpikeController, LocationPort } from "./GpsSpikeController";
import { SpikeJournal } from "./spikeJournal";

/**
 * Spike Distance / GPS (Issue #465, delta R1 F4) — point d'entrée HORS React de la tâche de localisation. La tâche
 * (`TaskManager.defineTask`, portée globale) peut être appelée sans vue montée : elle ne parle qu'à ce module. Le pont React y
 * inscrit le contrôleur lié au service d'Exécution vivant ; sans contrôleur, les points sont ignorés et le suivi est arrêté
 * (idempotent). Aucun second moteur, aucune position conservée ici.
 */
export class GpsSpikeRuntime {
  private controller: GpsSpikeController | null = null;
  private port: LocationPort | null = null;
  private orphanCallbacks = 0;
  /** Journal partagé (diagnostic) : survit au remplacement du contrôleur. */
  readonly journal = new SpikeJournal();

  setPort(port: LocationPort): void {
    this.port = port;
  }

  getPort(): LocationPort | null {
    return this.port;
  }

  attach(controller: GpsSpikeController): () => void {
    this.controller = controller;
    return () => {
      if (this.controller === controller) this.controller = null;
    };
  }

  current(): GpsSpikeController | null {
    return this.controller;
  }

  orphanCount(): number {
    return this.orphanCallbacks;
  }

  /** Rappel de la tâche. Sans contrôleur inscrit : points ignorés, arrêt du suivi orphelin. */
  onLocations(fixes: readonly GpsFix[]): Promise<void> {
    const controller = this.controller;
    if (controller !== null) return controller.onLocations(fixes);
    this.orphanCallbacks += 1;
    this.journal.add(Date.now(), "ORPHAN_CALLBACK", { points: fixes.length });
    return this.stopOrphan();
  }

  onTaskError(message: string): Promise<void> {
    const controller = this.controller;
    if (controller !== null) return controller.onTaskError(message);
    this.journal.add(Date.now(), "ORPHAN_TASK_ERROR", { message });
    return this.stopOrphan();
  }

  /** Garde de l'écran d'Exécution (F1) : faux sans contrôleur. */
  keepsRunning(): boolean {
    return this.controller?.keepsRunning() ?? false;
  }

  private async stopOrphan(): Promise<void> {
    const port = this.port;
    if (port === null) return;
    try {
      if (await port.hasStarted()) {
        await port.stop();
        this.journal.add(Date.now(), "ORPHAN_STOPPED", {});
      }
    } catch (error) {
      this.journal.add(Date.now(), "ORPHAN_STOP_FAILED", { message: error instanceof Error ? error.message : String(error) });
    }
  }
}

export const gpsSpikeRuntime = new GpsSpikeRuntime();

/** Garde lue par `ExecutionScreen` (gestionnaire `AppState`) : faux hors variante spike et sans exécution GPS active. */
export function gpsSpikeKeepsRunning(): boolean {
  return gpsSpikeRuntime.keepsRunning();
}
