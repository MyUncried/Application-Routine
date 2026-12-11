import type { GpsFix } from "../distanceAccumulator";

/** Mètres par degré de latitude (sphère de rayon moyen IUGG). */
export const M_PER_DEG_LAT = (Math.PI / 180) * 6_371_008.8;
export const LAT0 = 48.85;
export const LON0 = 2.35;

/** Point à `northM` mètres au nord de l'origine, acquis à `atMs`, reçu `delayMs` plus tard. */
export function fixAt(atMs: number, northM: number, options: { readonly accuracyM?: number | null; readonly delayMs?: number; readonly eastM?: number } = {}): GpsFix {
  const lat = LAT0 + northM / M_PER_DEG_LAT;
  const lon = LON0 + (options.eastM ?? 0) / (M_PER_DEG_LAT * Math.cos((LAT0 * Math.PI) / 180));
  return { atMs, receivedAtMs: atMs + (options.delayMs ?? 200), latitude: lat, longitude: lon, accuracyM: options.accuracyM === undefined ? 5 : options.accuracyM };
}

/** Parcours rectiligne à vitesse constante : un point par seconde. */
export function straightRun(startMs: number, startM: number, metersPerSecond: number, seconds: number, accuracyM = 5): GpsFix[] {
  return Array.from({ length: seconds + 1 }, (_, i) => fixAt(startMs + i * 1000, startM + i * metersPerSecond, { accuracyM }));
}
