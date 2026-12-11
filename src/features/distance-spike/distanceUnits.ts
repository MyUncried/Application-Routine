/**
 * Spike Distance / GPS (Issue #465, PLAN_APPROVED du 05/12/2026) — unités de distance. Décision des étapes 1–5 : m, km, ft,
 * yd, mi ; valeur et unité d'origine conservées ; calcul normalisé au mètre ; objectif positif de 1 m à 180 km. Module pur,
 * propre au prototype (aucune donnée ni règle produit enregistrée).
 */
export type DistanceUnit = "m" | "km" | "ft" | "yd" | "mi";

export const DISTANCE_UNITS: readonly DistanceUnit[] = ["m", "km", "ft", "yd", "mi"];

/** Facteurs exacts (pied et yard internationaux, mille terrestre international). */
export const METERS_PER_UNIT: Readonly<Record<DistanceUnit, number>> = { m: 1, km: 1000, ft: 0.3048, yd: 0.9144, mi: 1609.344 };

export const MIN_OBJECTIVE_METERS = 1;
export const MAX_OBJECTIVE_METERS = 180_000;

export type DistanceObjective = {
  /** Valeur saisie, dans l'unité d'origine. */
  readonly value: number;
  readonly unit: DistanceUnit;
  /** Représentation de calcul, en mètres. */
  readonly meters: number;
};

export function toMeters(value: number, unit: DistanceUnit): number {
  return value * METERS_PER_UNIT[unit];
}

export function fromMeters(meters: number, unit: DistanceUnit): number {
  return meters / METERS_PER_UNIT[unit];
}

/**
 * Objectif positif borné (1 m – 180 km, bornes comprises, avec une tolérance d'arrondi de 1 µm). Zéro, valeur négative ou non
 * finie, ou hors bornes : `null` (pas d'objectif) — le zéro suit les règles existantes, aucune règle n'est créée ici.
 */
export function distanceObjective(value: number, unit: DistanceUnit): DistanceObjective | null {
  if (!Number.isFinite(value) || value <= 0) return null;
  const meters = toMeters(value, unit);
  const epsilon = 1e-6;
  if (meters < MIN_OBJECTIVE_METERS - epsilon || meters > MAX_OBJECTIVE_METERS + epsilon) return null;
  return { value, unit, meters };
}
