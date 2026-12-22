import { mondayOf, type LevelScheduleSegment, type LocalDate, type RoutineRepetition, type Weekday } from "./Routine";
import { dayNumber } from "./dayNumber";

/**
 * D-713 — Lot 6 : répétition et jours par palier (registre ch. 07 ; DSF-PROGRAMMES, complément du 21/12/2026). Règles pures :
 * planification effective d'un palier (« un palier sans valeur propre reprend la valeur de Réf. »), écriture des jours et de la
 * répétition dans la case, planification datée de la routine (« les créneaux à venir suivent la planification du palier en vigueur à
 * leur date » ; les créneaux passés ne changent pas).
 */

/** Répétition propre d'un palier : « Toutes les N jours / semaines ». */
export type LevelRepetition = { readonly unit: "DAY" | "WEEK"; readonly every: number };

/** Valeurs propres de planification d'un palier ; absentes : celles de Réf. */
export type LevelPlanningOwn = { readonly repetition?: LevelRepetition | null; readonly weekdays?: readonly Weekday[] | null };

/** Planification résolue (unité, multiplicateur, jours ; aucun jour pour l'unité jours, D-520). */
export type PlanningValues = { readonly unit: "DAY" | "WEEK"; readonly every: number; readonly weekdays: readonly Weekday[] };

/** Jour de la semaine (1 = lundi) d'une date locale. */
export function weekdayOf(date: LocalDate): Weekday {
  return (((dayNumber(date) - dayNumber(mondayOf(date))) % 7) + 1) as Weekday;
}

/**
 * Planification effective : valeur propre du palier, sinon Réf. (planification de la routine). Répétition en jours : aucun jour (la
 * ligne Jours est sans objet, D-520). Semaines sans jour (Réf. en jours) : `fallback` [choix technique : jour du début de la routine].
 * `null` : routine sans répétition.
 */
export function effectivePlanning(own: LevelPlanningOwn, reference: RoutineRepetition | null, fallback: Weekday): PlanningValues | null {
  if (reference === null) return null;
  const unit = own.repetition?.unit ?? reference.unit;
  const every = own.repetition?.every ?? reference.every;
  if (unit === "DAY") return { unit, every, weekdays: [] };
  const days = own.weekdays ?? (reference.unit === "WEEK" ? reference.weekdays : []);
  return { unit, every, weekdays: days.length > 0 ? [...days].sort((a, b) => a - b) : [fallback] };
}

/** Planification de la routine (Réf.) réduite à ses valeurs. */
export function referencePlanning(reference: RoutineRepetition | null): PlanningValues | null {
  if (reference === null) return null;
  return { unit: reference.unit, every: reference.every, weekdays: reference.unit === "DAY" ? [] : [...reference.weekdays].sort((a, b) => a - b) };
}

export function samePlanning(a: PlanningValues | null, b: PlanningValues | null): boolean {
  if (a === null || b === null) return a === b;
  return a.unit === b.unit && a.every === b.every && a.weekdays.length === b.weekdays.length && a.weekdays.every((day, index) => b.weekdays[index] === day);
}

/** Lettres des jours dans la case : Ma et Me distinguent mardi et mercredi (D-713, « Sans espace »). */
export const COMPACT_WEEKDAY_LETTERS: readonly string[] = ["L", "Ma", "Me", "J", "V", "S", "D"];

/** Largeur estimée d'un texte de la case (lettres capitales plus larges que les minuscules), en points. */
export function estimatedTextWidth(text: string): number {
  let width = 0;
  for (const char of text) width += char === "-" ? 5 : char === " " ? 4 : char === "." ? 3.5 : char === char.toUpperCase() && /[A-Z]/.test(char) ? 9.5 : 7.5;
  return width;
}

/**
 * Écriture des jours dans la case (D-713, « on peut combiner », puis le nombre de jours) : la première forme qui tient dans `maxWidth` —
 * (1) lettres collées (« LMeV ») ; (2) trois jours consécutifs ou plus remplacés par la première et la dernière lettre, les autres à la
 * suite (« L-MeV », « L-S ») ; (3) le nombre de jours (« 4 j »). Les sept jours : « Tous ».
 */
export function formatCompactWeekdays(
  weekdays: readonly Weekday[],
  maxWidth: number,
  labels: { readonly all: string; readonly count: (n: number) => string },
  measure: (text: string) => number = estimatedTextWidth,
): string {
  const days = [...new Set(weekdays)].sort((a, b) => a - b);
  if (days.length === 7) return labels.all;
  const letter = (day: Weekday) => COMPACT_WEEKDAY_LETTERS[day - 1]!;
  const letters = days.map(letter).join("");
  if (measure(letters) <= maxWidth) return letters;
  const runs: Weekday[][] = [];
  for (const day of days) {
    const run = runs[runs.length - 1];
    if (run !== undefined && run[run.length - 1]! + 1 === day) run.push(day);
    else runs.push([day]);
  }
  const ranged = runs.map((run) => (run.length >= 3 ? `${letter(run[0]!)}-${letter(run[run.length - 1]!)}` : run.map(letter).join(""))).join("");
  if (ranged !== letters && measure(ranged) <= maxWidth) return ranged;
  return labels.count(days.length);
}

/** Répétition abrégée dans la case : « 1 sem. », « 10 j ». */
export function formatCompactRepetition(planning: Pick<PlanningValues, "unit" | "every">, labels: { readonly weeks: (n: number) => string; readonly days: (n: number) => string }): string {
  return planning.unit === "WEEK" ? labels.weeks(planning.every) : labels.days(planning.every);
}

export type PlanningTrend = "UP" | "DOWN" | null;

/** [À CLARIFIER, interprétation] Répétition : période plus courte = ▲ (plus difficile), plus longue = ▼ ; égalité : aucune marque. */
export function repetitionTrend(previous: PlanningValues | null, current: PlanningValues | null): PlanningTrend {
  if (previous === null || current === null) return null;
  const period = (value: PlanningValues) => (value.unit === "WEEK" ? value.every * 7 : value.every);
  return period(current) < period(previous) ? "UP" : period(current) > period(previous) ? "DOWN" : null;
}

/** [À CLARIFIER, interprétation ; Figma PROG 14 : « 4 j ▲ » après « LMeV »] Jours : plus de jours = ▲, moins = ▼ ; égalité : aucune marque. */
export function weekdaysTrend(previous: PlanningValues | null, current: PlanningValues | null): PlanningTrend {
  if (previous === null || current === null || previous.unit !== "WEEK" || current.unit !== "WEEK") return null;
  return current.weekdays.length > previous.weekdays.length ? "UP" : current.weekdays.length < previous.weekdays.length ? "DOWN" : null;
}

/** Tranche de la planification datée portant les seules valeurs propres d'un palier (absentes : Réf.). */
export function scheduleSegment(from: LocalDate, own: LevelPlanningOwn): LevelScheduleSegment {
  return {
    from,
    ...(own.repetition != null ? { unit: own.repetition.unit, every: own.repetition.every } : {}),
    ...(own.weekdays != null && own.weekdays.length > 0 ? { weekdays: [...own.weekdays].sort((a, b) => a - b) } : {}),
  };
}

function sameSegmentValues(a: Omit<LevelScheduleSegment, "from">, b: Omit<LevelScheduleSegment, "from">): boolean {
  const days = (value: Omit<LevelScheduleSegment, "from">) => (value.weekdays ?? []).join(",");
  return a.unit === b.unit && a.every === b.every && days(a) === days(b);
}

/**
 * Planification datée recalculée à partir d'aujourd'hui (D-713 : « Les créneaux passés et les séances réalisées ne changent pas » ;
 * palier actif modifié : « ses créneaux à venir à partir d'aujourd'hui ») : les tranches antérieures à `today` sont gardées, les tranches
 * voulues (`desired`, dès `today`) les suivent ; deux tranches consécutives identiques sont fusionnées. Sans tranche gardée, une tranche
 * égale à Réf. n'est pas écrite (créneaux inchangés).
 */
export function mergeLevelSchedule(stored: readonly LevelScheduleSegment[], desired: readonly LevelScheduleSegment[], today: LocalDate): LevelScheduleSegment[] {
  const result: LevelScheduleSegment[] = [...stored].filter((segment) => segment.from < today).sort((a, b) => a.from.localeCompare(b.from));
  for (const segment of [...desired].sort((a, b) => a.from.localeCompare(b.from))) {
    const from = segment.from < today ? today : segment.from;
    const previous = result[result.length - 1];
    if (sameSegmentValues(previous ?? {}, segment)) continue;
    if (previous !== undefined && previous.from === from) result[result.length - 1] = { ...segment, from };
    else result.push({ ...segment, from });
  }
  return result;
}
