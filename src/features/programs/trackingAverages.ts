import type { FeedbackFeeling } from "@/domain/feedback/ExecutionFeedbackRepository";

/**
 * Ressenti et Douleur — harmonisation carte du carrousel / tableau de bord (Hermann, 28/12/2026 ; DSF-TABLEAU-DE-BORD-PROGRAMME § 2,
 * D-717, D-722) : moyenne des 8 dernières valeurs (les colonnes de la carte), libellé le plus proche pour le ressenti ; flèche : moyenne des
 * 4 dernières comparée à celle des 4 précédentes, rien s'il y a moins de 2 valeurs de chaque côté. Calcul commun aux deux écrans.
 * [Moyennes de la semaine en cours et ressenti de la dernière séance — remplacé.]
 */
export const TRACKING_LAST = 8;
const TRACKING_HALF = 4;
const TRACKING_MIN_SIDE = 2;

/** Rang de chaque niveau du ressenti (D-579), de Très mal (1) à Très bien (5). */
const FEELING_LEVEL: Readonly<Record<FeedbackFeeling, number>> = { VERY_BAD: 1, BAD: 2, NEUTRAL: 3, GOOD: 4, VERY_GOOD: 5 };
const FEELING_OF_LEVEL: readonly FeedbackFeeling[] = ["VERY_BAD", "BAD", "NEUTRAL", "GOOD", "VERY_GOOD"];

const oneDecimal = (value: number) => Math.round(value * 10) / 10;
const mean = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** Moyenne à une décimale des 8 dernières valeurs (ordre chronologique) ; `null` : aucune. */
export function lastAverage(values: readonly number[]): number | null {
  const recent = values.slice(-TRACKING_LAST);
  return recent.length === 0 ? null : oneDecimal(mean(recent));
}

/**
 * Écart (une décimale) entre la moyenne des 4 dernières valeurs et celle des 4 précédentes ; `null` : moins de 2 de chaque côté, ou égal.
 * [Interprétation : moins de 8 valeurs, partage en deux moitiés (la plus récente arrondie au-dessus) — 4 valeurs : 2 contre 2.]
 */
export function halvesDelta(values: readonly number[]): number | null {
  const recent = values.slice(-TRACKING_LAST);
  const lastCount = Math.min(TRACKING_HALF, Math.ceil(recent.length / 2));
  const last = recent.slice(recent.length - lastCount);
  const previous = recent.slice(0, recent.length - lastCount);
  if (last.length < TRACKING_MIN_SIDE || previous.length < TRACKING_MIN_SIDE) return null;
  const delta = oneDecimal(mean(last) - mean(previous));
  return delta === 0 ? null : delta;
}

/** Libellé le plus proche de la moyenne des 8 derniers ressentis ; `null` : aucun. */
export function averageFeeling(feelings: readonly FeedbackFeeling[]): FeedbackFeeling | null {
  const recent = feelings.slice(-TRACKING_LAST).map((feeling) => FEELING_LEVEL[feeling]);
  return recent.length === 0 ? null : FEELING_OF_LEVEL[Math.min(5, Math.max(1, Math.round(mean(recent)))) - 1]!;
}

/** Sens de l'évolution du ressenti (4 derniers contre 4 précédents) ; `null` : pas de flèche. */
export function feelingTrend(feelings: readonly FeedbackFeeling[]): "UP" | "DOWN" | null {
  const delta = halvesDelta(feelings.map((feeling) => FEELING_LEVEL[feeling]));
  return delta === null ? null : delta > 0 ? "UP" : "DOWN";
}
