import Constants from "expo-constants";

/**
 * Spike Distance / GPS (Issue #465) : vrai seulement dans la variante « Routine GPS » (`APP_VARIANT=gps-spike`, qui pose
 * `extra.gpsSpike`). Ailleurs, le diagnostic, le pont et la tâche de localisation sont inertes.
 */
export function gpsSpikeEnabled(): boolean {
  try {
    const extra = Constants.expoConfig?.extra as { readonly gpsSpike?: unknown } | undefined;
    return extra?.gpsSpike === true;
  } catch {
    return false;
  }
}
