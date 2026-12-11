import type { LocationObject } from "expo-location";

import type { GpsFix } from "./distanceAccumulator";
import type { LocationPermission, LocationPort, PermissionStatus } from "./GpsSpikeController";
import { gpsSpikeRuntime } from "./GpsSpikeRuntime";
import { gpsSpikeEnabled } from "./spikeEnabled";

/**
 * Spike Distance / GPS (Issue #465) — adaptateur `expo-location` / `expo-task-manager` (SDK 57, documentation versionnée :
 * `startLocationUpdatesAsync` + `TaskManager.defineTask` en portée globale ; `watchPositionAsync` ne fonctionne qu'au premier
 * plan). Importé par `app/_layout.tsx` pour définir la tâche au chargement du bundle ; inerte hors variante « Routine GPS ».
 * Les positions ne font que transiter vers le runtime (aucune écriture, aucun journal de coordonnées).
 */
export const GPS_SPIKE_TASK = "kodjo-gps-spike-location";

type LocationModule = typeof import("expo-location");
type TaskManagerModule = typeof import("expo-task-manager");

function load<T>(name: "expo-location" | "expo-task-manager"): T | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (name === "expo-location" ? require("expo-location") : require("expo-task-manager")) as T;
  } catch {
    return null;
  }
}

export function toFix(location: LocationObject, receivedAtMs: number): GpsFix {
  return {
    atMs: location.timestamp,
    receivedAtMs,
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
    accuracyM: location.coords.accuracy ?? null,
  };
}

function status(value: string | undefined): PermissionStatus {
  return value === "granted" || value === "denied" ? value : "undetermined";
}

export function expoLocationPort(location: LocationModule): LocationPort {
  return {
    async getPermission(): Promise<LocationPermission> {
      const foreground = await location.getForegroundPermissionsAsync();
      const background = await location.getBackgroundPermissionsAsync();
      const accuracy = foreground.ios?.accuracy;
      return { foreground: status(foreground.status), background: status(background.status), precise: accuracy === undefined ? null : accuracy === "full" };
    },
    start: () =>
      location.startLocationUpdatesAsync(GPS_SPIKE_TASK, {
        accuracy: location.Accuracy.BestForNavigation,
        activityType: location.ActivityType.Fitness,
        distanceInterval: 0,
        pausesUpdatesAutomatically: false,
        showsBackgroundLocationIndicator: true,
        foregroundService: { notificationTitle: "Routine GPS", notificationBody: "Mesure de distance (prototype)" },
      }),
    stop: async () => {
      if (await location.hasStartedLocationUpdatesAsync(GPS_SPIKE_TASK)) await location.stopLocationUpdatesAsync(GPS_SPIKE_TASK);
    },
    hasStarted: () => location.hasStartedLocationUpdatesAsync(GPS_SPIKE_TASK),
  };
}

/** Demandes de permission (diagnostic) : premier plan, puis arrière-plan (Always) si demandé. */
export async function requestLocationPermissions(withBackground: boolean): Promise<void> {
  const location = load<LocationModule>("expo-location");
  if (location === null) return;
  const foreground = await location.requestForegroundPermissionsAsync();
  if (withBackground && foreground.status === "granted") await location.requestBackgroundPermissionsAsync();
}

/** Définition globale de la tâche (une fois, au chargement du bundle de la variante spike). */
export function defineGpsSpikeTask(): boolean {
  if (!gpsSpikeEnabled()) return false;
  const taskManager = load<TaskManagerModule>("expo-task-manager");
  const location = load<LocationModule>("expo-location");
  if (taskManager === null || location === null) return false;
  gpsSpikeRuntime.setPort(expoLocationPort(location));
  if (taskManager.isTaskDefined(GPS_SPIKE_TASK)) return true;
  taskManager.defineTask<{ locations?: LocationObject[] }>(GPS_SPIKE_TASK, async ({ data, error }) => {
    if (error) {
      await gpsSpikeRuntime.onTaskError(error.message);
      return;
    }
    const receivedAtMs = Date.now();
    await gpsSpikeRuntime.onLocations((data?.locations ?? []).map((item) => toFix(item, receivedAtMs)));
  });
  return true;
}

defineGpsSpikeTask();
