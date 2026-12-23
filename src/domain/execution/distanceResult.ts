import { isDistanceUnit, isDistanceWithinBounds, type DistanceUnit } from "@/domain/activities/distance";

/**
 * Résultat de distance d'une série (D-664, RM-291 ; réponse 5 de Hermann, 07/12/2026). Une seule valeur effective, avec son unité
 * d'enregistrement et son origine :
 * - `GPS` : mesurée par le téléphone ; `incomplete` si la mesure n'est pas fiable jusqu'au bout (la valeur est alors la distance
 *   partielle mesurée, jamais complétée) ;
 * - `MANUAL` : saisie en fin de série ; la saisie de repli d'une mesure GPS incomplète a cette origine et garde la distance partielle
 *   mesurée en trace (`partialMeasured`) ;
 * - `CORRECTION` : valeur modifiée dans « Valeurs saisies » après la fin ; seule la valeur effective est gardée (lot final).
 * « Non renseigné » est l'absence de résultat ; 0 m est une valeur. Longueurs en micromètres entiers (`distance.ts`).
 */
export type DistanceResultOrigin = "GPS" | "MANUAL" | "CORRECTION";

export type DistanceResult = {
  readonly micrometres: number;
  readonly unit: DistanceUnit;
  readonly origin: DistanceResultOrigin;
  /** Mesure GPS incomplète (origine `GPS` seulement). */
  readonly incomplete?: true;
  /** Trace de la distance partielle mesurée par le GPS avant une saisie de repli (origine `MANUAL`). */
  readonly partialMeasured?: number;
};

const ORIGINS: readonly DistanceResultOrigin[] = ["GPS", "MANUAL", "CORRECTION"];

/** Distance mesurée par le GPS ; `incomplete` si la mesure n'a pas été fiable jusqu'au bout. */
export function gpsDistanceResult(micrometres: number, unit: DistanceUnit, incomplete = false): DistanceResult {
  return { micrometres, unit, origin: "GPS", ...(incomplete ? { incomplete: true as const } : {}) };
}

/** Distance saisie ; après une mesure GPS incomplète, la distance partielle mesurée est gardée en trace. */
export function manualDistanceResult(micrometres: number, unit: DistanceUnit, previous?: DistanceResult): DistanceResult {
  const partial = previous?.origin === "GPS" && previous.incomplete === true ? previous.micrometres : undefined;
  return { micrometres, unit, origin: "MANUAL", ...(partial !== undefined ? { partialMeasured: partial } : {}) };
}

/** Correction dans « Valeurs saisies » après la fin : seule la valeur effective est gardée. */
export function correctedDistanceResult(micrometres: number, unit: DistanceUnit): DistanceResult {
  return { micrometres, unit, origin: "CORRECTION" };
}

/**
 * Lecture stricte d'un résultat enregistré (`execution_results.payload_json`, clé `distanceDone`) : `null` s'il est absent ou
 * malformé — une donnée illisible n'est jamais interprétée.
 */
export function readDistanceResult(value: unknown): DistanceResult | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const { micrometres, unit, origin, incomplete, partialMeasured } = raw;
  if (typeof micrometres !== "number" || !Number.isInteger(micrometres) || micrometres < 0 || micrometres > 180_000_000_000) return null;
  if (!isDistanceUnit(unit) || !ORIGINS.includes(origin as DistanceResultOrigin)) return null;
  if (incomplete !== undefined && (incomplete !== true || origin !== "GPS")) return null;
  if (partialMeasured !== undefined && (typeof partialMeasured !== "number" || !Number.isInteger(partialMeasured) || partialMeasured < 0 || origin !== "MANUAL")) return null;
  return {
    micrometres,
    unit,
    origin: origin as DistanceResultOrigin,
    ...(incomplete === true ? { incomplete: true as const } : {}),
    ...(typeof partialMeasured === "number" ? { partialMeasured } : {}),
  };
}

/** Une valeur saisie (repli ou correction) respecte-t-elle les bornes d'une distance (0, ou 1 m à 180 km) ? */
export function isValidEnteredDistance(micrometres: number): boolean {
  return isDistanceWithinBounds(micrometres);
}
