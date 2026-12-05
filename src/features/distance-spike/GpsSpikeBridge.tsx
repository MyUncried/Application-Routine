import { useEffect } from "react";
import { AppState } from "react-native";

import { useOptionalExecution } from "@/features/execution/ExecutionServiceContext";
import { releaseExecutionAudio } from "@/infrastructure/audio/ExecutionSounds";

import { GpsSpikeController } from "./GpsSpikeController";
import { gpsSpikeRuntime } from "./GpsSpikeRuntime";
import { recetteConfigStore } from "./recetteConfig";
import { gpsSpikeEnabled } from "./spikeEnabled";

/**
 * Spike Distance / GPS (Issue #465) — pont sans rendu : relie le service d'Exécution vivant au runtime de la tâche de
 * localisation (inscription au montage, retrait et arrêt du suivi au démontage) ; réconciliation au retour au premier plan
 * (tâche orpheline comprise). Inerte hors variante « Routine GPS ».
 */
export function GpsSpikeBridge() {
  const execution = useOptionalExecution();
  const service = execution?.service ?? null;
  useEffect(() => {
    if (!gpsSpikeEnabled() || service === null) return;
    const port = gpsSpikeRuntime.getPort();
    if (port === null) return;
    let background = AppState.currentState === "background";
    const controller = new GpsSpikeController({
      host: service,
      location: port,
      config: recetteConfigStore,
      isBackground: () => background,
      releaseAudio: () => releaseExecutionAudio(),
      journal: gpsSpikeRuntime.journal,
    });
    const detach = gpsSpikeRuntime.attach(controller);
    controller.attach();
    const subscription = AppState.addEventListener("change", (state) => {
      background = state === "background";
      gpsSpikeRuntime.journal.add(Date.now(), "APP_STATE", { state, tracking: controller.isTracking() });
      if (state === "active") void controller.reconcile();
    });
    return () => {
      subscription.remove();
      detach();
      void controller.dispose();
    };
  }, [service]);
  return null;
}
