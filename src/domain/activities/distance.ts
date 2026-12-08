/**
 * Distance — unités, conversions exactes, saisie et affichage (lot 1 Distance / GPS ; conception § 2 et § 3 ; D-656, D-657, RM-285).
 *
 * Stockage (réponse de Hermann à QA, 07/12/2026) : la longueur exacte de chaque série en **micromètres entiers**, avec l'unité commune
 * de l'exercice. Toute valeur saisissable y est exacte (0,1 m = 100 000 µm ; 0,001 km = 1 000 µm ; 0,1 ft = 30 480 µm ;
 * 0,1 yd = 91 440 µm ; 0,001 mi = 1 609 344 µm). Facteurs exacts : 1 ft = 0,3048 m ; 1 yd = 0,9144 m ; 1 mi = 1 609,344 m.
 * Toute l'arithmétique est entière ; un affichage converti est arrondi aux décimales de l'unité (400 m → « 1 312,3 ft »), la
 * longueur exacte restant en mémoire.
 *
 * Fonctions pures — sans React, Expo ni Profil implicite.
 */

export type DistanceUnit = "m" | "km" | "ft" | "yd" | "mi";
export type DistanceUnitSystem = "METRIC" | "IMPERIAL";

export const DISTANCE_UNITS: readonly DistanceUnit[] = ["m", "km", "ft", "yd", "mi"];
export const DISTANCE_UNIT_SYSTEMS: readonly DistanceUnitSystem[] = ["METRIC", "IMPERIAL"];

/** Micromètres par unité : entiers exacts. */
export const MICROMETRES_PER_UNIT: Readonly<Record<DistanceUnit, number>> = {
  m: 1_000_000,
  km: 1_000_000_000,
  ft: 304_800,
  yd: 914_400,
  mi: 1_609_344_000,
};

/** Décimales au plus (réponse 3 de Hermann) : 3 en km et mi, 1 en m, ft et yd. */
export const DISTANCE_DECIMALS: Readonly<Record<DistanceUnit, number>> = { m: 1, km: 3, ft: 1, yd: 1, mi: 3 };

/** Bornes d'une distance positive (conception § 2) : 1 m à 180 km, sur la valeur physique exacte. 0 = participation volontairement absente. */
export const DISTANCE_BOUNDS_MICROMETRES = { min: 1_000_000, max: 180_000_000_000 } as const;

export const UNITS_OF_SYSTEM: Readonly<Record<DistanceUnitSystem, readonly DistanceUnit[]>> = {
  METRIC: ["m", "km"],
  IMPERIAL: ["ft", "yd", "mi"],
};

export function isDistanceUnit(value: unknown): value is DistanceUnit {
  return typeof value === "string" && (DISTANCE_UNITS as readonly string[]).includes(value);
}

export function isDistanceUnitSystem(value: unknown): value is DistanceUnitSystem {
  return value === "METRIC" || value === "IMPERIAL";
}

export function systemOfUnit(unit: DistanceUnit): DistanceUnitSystem {
  return UNITS_OF_SYSTEM.METRIC.includes(unit) ? "METRIC" : "IMPERIAL";
}

/** Unité de départ (réponse 3) : la plus petite du système du Profil — m en Métrique, ft en Impérial. */
export function smallestUnit(system: DistanceUnitSystem): DistanceUnit {
  return UNITS_OF_SYSTEM[system][0]!;
}

/**
 * Défilement du bouton d'unité (conception § 3) : unités du système du Profil de la plus petite à la plus grande, puis celles de
 * l'autre système (Métrique : m → km → ft → yd → mi ; Impérial : ft → yd → mi → m → km).
 */
export function unitCycle(system: DistanceUnitSystem): readonly DistanceUnit[] {
  const other: DistanceUnitSystem = system === "METRIC" ? "IMPERIAL" : "METRIC";
  return [...UNITS_OF_SYSTEM[system], ...UNITS_OF_SYSTEM[other]];
}

/**
 * Toucher du bouton d'unité (changement validé par Hermann le 08/12/2026) : bascule entre les deux unités du système du Profil — m ↔ km
 * en Métrique, yd ↔ mi en Impérial ; depuis une autre unité, la première des deux.
 */
export function toggledUnit(system: DistanceUnitSystem, unit: DistanceUnit): DistanceUnit {
  const [small, large]: readonly [DistanceUnit, DistanceUnit] = system === "METRIC" ? ["m", "km"] : ["yd", "mi"];
  return unit === small ? large : small;
}

/** Unité suivante du défilement ; après la dernière, retour à la première. */
export function nextUnit(system: DistanceUnitSystem, unit: DistanceUnit): DistanceUnit {
  const cycle = unitCycle(system);
  return cycle[(cycle.indexOf(unit) + 1) % cycle.length]!;
}

/**
 * Système de mesure d'iOS (`expo-localization`, `getLocales()[0].measurementSystem`, réponse 7) : `metric` et `uk` → Métrique,
 * `us` → Impérial ; valeur absente ou inconnue → Métrique.
 */
export function distanceSystemFromMeasurementSystem(measurementSystem: string | null | undefined): DistanceUnitSystem {
  return measurementSystem === "us" ? "IMPERIAL" : "METRIC";
}

/** Distance positive dans les bornes, ou 0 volontaire. */
export function isDistanceWithinBounds(micrometres: number): boolean {
  return (
    Number.isInteger(micrometres) &&
    (micrometres === 0 || (micrometres >= DISTANCE_BOUNDS_MICROMETRES.min && micrometres <= DISTANCE_BOUNDS_MICROMETRES.max))
  );
}

/** Quotient entier arrondi au plus proche (moitié vers le haut), pour des entiers positifs ou nuls. */
function roundedQuotient(numerator: number, denominator: number): number {
  const quotient = Math.floor(numerator / denominator);
  const remainder = numerator - quotient * denominator;
  return 2 * remainder >= denominator ? quotient + 1 : quotient;
}

/**
 * Valeur affichée dans `unit`, en dixièmes ou millièmes entiers (décimales de l'unité), arrondie au plus proche.
 * Ex. : 400 m en ft → 13 123 dixièmes (1 312,3 ft).
 */
export function scaledValue(micrometres: number, unit: DistanceUnit): number {
  const scale = 10 ** DISTANCE_DECIMALS[unit];
  return roundedQuotient(micrometres * scale, MICROMETRES_PER_UNIT[unit]);
}

/** La longueur est-elle exactement représentable dans `unit` avec ses décimales (aucun arrondi d'affichage) ? */
export function isExactIn(micrometres: number, unit: DistanceUnit): boolean {
  const step = MICROMETRES_PER_UNIT[unit] / 10 ** DISTANCE_DECIMALS[unit];
  return micrometres % step === 0;
}

/**
 * Nombre affiché (sans unité) : arrondi aux décimales de l'unité, zéros finaux retirés, séparateur décimal de la région, espace
 * fine insécable entre les milliers (« 1 312,3 »). Le séparateur de milliers n'est employé qu'à partir de 1 000.
 */
export function formatDistanceNumber(micrometres: number, unit: DistanceUnit, decimalSeparator = ","): string {
  const decimals = DISTANCE_DECIMALS[unit];
  const scaled = scaledValue(micrometres, unit);
  const scale = 10 ** decimals;
  const integerPart = Math.floor(scaled / scale);
  const fraction = String(scaled - integerPart * scale).padStart(decimals, "0").replace(/0+$/, "");
  const grouped = String(integerPart).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return fraction.length > 0 ? `${grouped}${decimalSeparator}${fraction}` : grouped;
}

/** Valeur avec son unité : « 400 m », « 0,4 km », « 1 312,3 ft ». */
export function formatDistance(micrometres: number, unit: DistanceUnit, decimalSeparator = ","): string {
  return `${formatDistanceNumber(micrometres, unit, decimalSeparator)} ${unit}`;
}

/** Texte initial d'une saisie : le nombre affiché, sans séparateur de milliers (le pavé décimal n'en a pas). */
export function distanceInputText(micrometres: number, unit: DistanceUnit, decimalSeparator = ","): string {
  return formatDistanceNumber(micrometres, unit, decimalSeparator).replace(/ /g, "");
}

export type DistanceParseResult =
  | { readonly ok: true; readonly micrometres: number }
  | { readonly ok: false; readonly reason: "EMPTY" | "FORMAT" | "DECIMALS" | "OUT_OF_RANGE" };

/**
 * Lecture d'une saisie du pavé décimal (conception § 3) : virgule ou point acceptés ; au plus les décimales de l'unité ; résultat
 * exact en micromètres. Les bornes (0, ou 1 m à 180 km) sont contrôlées sur la valeur physique exacte.
 */
export function parseDistanceInput(text: string, unit: DistanceUnit): DistanceParseResult {
  const trimmed = text.trim();
  if (trimmed.length === 0) return { ok: false, reason: "EMPTY" };
  const match = /^(\d*)(?:[.,](\d*))?$/.exec(trimmed);
  if (match === null || ((match[1] ?? "").length === 0 && (match[2] ?? "").length === 0)) return { ok: false, reason: "FORMAT" };
  const integerDigits = (match[1] ?? "").replace(/^0+(?=\d)/, "");
  const fractionDigits = match[2] ?? "";
  const decimals = DISTANCE_DECIMALS[unit];
  if (fractionDigits.length > decimals) return { ok: false, reason: "DECIMALS" };
  // Au-delà de 9 chiffres entiers, la valeur dépasse toute borne (180 km = 590 551,2 ft au plus) : refus sans calcul.
  if (integerDigits.length > 9) return { ok: false, reason: "OUT_OF_RANGE" };
  const scaled = Number(integerDigits || "0") * 10 ** decimals + Number(fractionDigits.padEnd(decimals, "0") || "0");
  const step = MICROMETRES_PER_UNIT[unit] / 10 ** decimals; // entier pour chaque unité
  if (scaled > DISTANCE_BOUNDS_MICROMETRES.max / step) return { ok: false, reason: "OUT_OF_RANGE" };
  const micrometres = scaled * step;
  if (!isDistanceWithinBounds(micrometres)) return { ok: false, reason: "OUT_OF_RANGE" };
  return { ok: true, micrometres };
}

/**
 * Unité la plus lisible du système du Profil pour un résultat mesuré (conception § 3) : m puis km (dès 1 km), yd puis mi (dès 1 mi).
 */
export function readableUnit(micrometres: number, system: DistanceUnitSystem): DistanceUnit {
  if (system === "METRIC") return micrometres >= MICROMETRES_PER_UNIT.km ? "km" : "m";
  return micrometres >= MICROMETRES_PER_UNIT.mi ? "mi" : "yd";
}

/** Somme exacte de longueurs (entiers). */
export function sumDistances(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
