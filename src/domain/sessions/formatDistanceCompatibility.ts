import type { ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";

import type { FormatModelKey } from "./formatModels";

/**
 * Lot 1 Distance / GPS — compatibilité des formats avec la distance (conception § 5 ; réponse 9 de Hermann : règles de base au lot 1,
 * réglages d'incrément AMRAP et Death by au lot 5). Prédicats purs, lus par la validation de configuration.
 *
 * | Format | Distance |
 * |---|---|
 * | Libre | Mode Distance ; mesure du résultat en Durée à l'objectif |
 * | Renforcement, Superset / Tri-set / Giant set, Progression, À l'échec | Mode Distance ; pas de mesure du résultat |
 * | Tabata, 30/30, HIIT | Mesure du résultat ; Durée seule (pas de mode Distance) |
 * | EMOM | Mode Distance, ou mesure du résultat en Durée |
 * | AMRAP, For time, Death by | Mode Distance ; pas de mesure du résultat |
 *
 * Une distance **mesurée en résultat** sur un exercice en Durée ne compte pas comme membre fixe pour l'AMRAP ou le For time.
 */

/** `null` : exercice libre (hors format). */
export type DistanceFormatContext = FormatModelKey | null;

const DURATION_ONLY: readonly FormatModelKey[] = ["TABATA", "INTERVALS_30_30", "HIIT"];
const RESULT_MEASURE_FORMATS: readonly FormatModelKey[] = ["TABATA", "INTERVALS_30_30", "HIIT", "EMOM"];

/** Le mode Distance est-il admis dans ce contexte ? Tous sauf Tabata, 30/30 et HIIT. */
export function distanceModeAllowedIn(context: DistanceFormatContext): boolean {
  return context === null || !DURATION_ONLY.includes(context);
}

/** La mesure du résultat est-elle admise ? Exercice libre, Tabata, 30/30, HIIT et EMOM seulement. */
export function resultMeasureAllowedIn(context: DistanceFormatContext): boolean {
  return context === null || RESULT_MEASURE_FORMATS.includes(context);
}

/**
 * Membre fixe d'une boucle AMRAP ou For time (« au moins un membre non temporel fixe ») : Répétitions ou Distance. Une distance
 * mesurée en résultat sur un exercice en Durée ne compte pas.
 */
export function countsAsFixedLoopMember(parameters: Pick<ExecutionParametersInput, "mode">): boolean {
  return parameters.mode === "REPETITIONS" || parameters.mode === "DISTANCE";
}

export type DistanceCompatibilityIssue = "DISTANCE_MODE_REFUSED" | "RESULT_MEASURE_REFUSED";

/** Écart d'un exercice à la compatibilité de son format ; `null` s'il est admis. */
export function distanceCompatibilityIssue(
  parameters: Pick<ExecutionParametersInput, "mode" | "resultMeasure">,
  context: DistanceFormatContext,
): DistanceCompatibilityIssue | null {
  if (parameters.mode === "DISTANCE" && !distanceModeAllowedIn(context)) return "DISTANCE_MODE_REFUSED";
  if (parameters.resultMeasure !== undefined && !resultMeasureAllowedIn(context)) return "RESULT_MEASURE_REFUSED";
  return null;
}
