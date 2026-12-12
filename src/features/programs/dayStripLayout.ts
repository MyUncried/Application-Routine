import { addDays, type LocalDate } from "@/domain/planning/Routine";

import type { PlanDay } from "./programPlanModel";

/**
 * Frise au jour — géométrie du tableau (Figma PROG 19b `14566:1365` ; D-633 « En-tête des frises », D-672, D-691 ; demande de
 * Hermann du 12/12/2026, « Mets l'écran du programme en conformité avec Figma pour la frise au jour »). Calcul pur, testé à part.
 *
 * Tout se place sur un seul axe de temps : un jour = `dayWidth`, le jour d'indice `i` de la fenêtre commence à `i × dayWidth`.
 * - Cadre d'une phase : x = (premier jour de la phase dans la fenêtre − premier jour affiché) × dayWidth ; largeur = nombre de jours
 *   calendaires de la phase dans la fenêtre × dayWidth. Les repos à l'intérieur d'une phase (intégrés ou insérés) comptent ; à une
 *   transition, un repos intégré appartient à la phase qui commence, un repos inséré à aucune phase : il laisse un écart entre les deux
 *   cadres (calendrier du programme, « Repos à une transition »). Une phase coupée par le bord de la fenêtre est tronquée au bord.
 *   Jamais de largeurs égales ni arrondies.
 * - Délimitations : la limite au début du jour `i` porte la nature la plus forte (transition de phase, mois, période, jour), donc la
 *   transition de phase tombe exactement sur le bord des cadres. Repos inséré entre deux phases (F-1, Hermann, 12/12/2026 : « Un seul
 *   trait noir de transition, au début de la phase suivante […]. Le bord gauche de l'écart reste une limite de période (trait plein
 *   gris) ») : transition au premier jour après le repos, limite de période au début du repos.
 */

/** Frise au jour : 6 semaines (D-672). */
export const DAY_COLUMNS = 42;

export type DayLookup = (date: LocalDate) => PlanDay | undefined;

export type PhaseFrame = {
  readonly phaseId: string;
  /** Indice du premier jour de la phase dans la fenêtre. */
  readonly firstIndex: number;
  /** Jours calendaires de la phase dans la fenêtre (repos compris). */
  readonly days: number;
  readonly x: number;
  readonly width: number;
};

/** Cadres des phases dans la fenêtre `[first, first + columns[`, bornés aux jours du programme. */
export function phaseFrames(dayOf: DayLookup, first: LocalDate, columns: number, dayWidth: number): readonly PhaseFrame[] {
  const runs: { phaseId: string; firstIndex: number; days: number }[] = [];
  for (let index = 0; index < columns; index += 1) {
    const day = dayOf(addDays(first, index));
    if (day === undefined || day.phaseId === null) continue;
    const last = runs[runs.length - 1];
    if (last !== undefined && last.phaseId === day.phaseId && last.firstIndex + last.days === index) last.days += 1;
    else runs.push({ phaseId: day.phaseId, firstIndex: index, days: 1 });
  }
  return runs.map((run) => ({ ...run, x: run.firstIndex * dayWidth, width: run.days * dayWidth }));
}

export type BoundaryKind = "PHASE" | "MONTH" | "PERIOD" | "DAY";

export type Boundary = {
  /** Début du jour d'indice `index` (de 1 à `columns`) ; le bord gauche est la limite gauche de la frise. */
  readonly index: number;
  readonly x: number;
  /** Nature de la limite sous la ligne des mois. */
  readonly kind: BoundaryKind;
  /** Début de mois : la limite monte jusqu'à la ligne des mois (pointillé). */
  readonly monthStart: boolean;
};

/**
 * Limites entre les jours de la fenêtre. Après le dernier jour du programme, une limite de période ferme la frise ; au-delà, rien.
 * Priorité : transition de phase, puis mois, puis période, puis jour.
 */
export function stripBoundaries(dayOf: DayLookup, first: LocalDate, columns: number, dayWidth: number): readonly Boundary[] {
  const boundaries: Boundary[] = [];
  for (let index = 1; index <= columns; index += 1) {
    const previous = dayOf(addDays(first, index - 1));
    if (previous === undefined) continue;
    const date = addDays(first, index);
    const day = dayOf(date);
    const monthStart = day !== undefined && date.slice(8) === "01";
    // Début d'un repos inséré sans phase (écart entre deux cadres) : limite de période. [Transition sur les deux bords — remplacé, F-1.]
    const gapStart = day !== undefined && previous.phaseId !== null && day.phaseId === null;
    const kind: BoundaryKind = day === undefined ? "PERIOD" : day.phaseStart ? "PHASE" : monthStart ? "MONTH" : day.periodStart || gapStart ? "PERIOD" : "DAY";
    boundaries.push({ index, x: index * dayWidth, kind, monthStart });
  }
  return boundaries;
}

/** Indice du premier jour du programme dans la fenêtre (limite gauche de la frise) ; `null` : aucun. */
export function firstProgramIndex(dayOf: DayLookup, first: LocalDate, columns: number): number | null {
  for (let index = 0; index < columns; index += 1) if (dayOf(addDays(first, index)) !== undefined) return index;
  return null;
}

/** Figma PROG 19b : nom du mois à 3,5 de sa limite, taille 13. */
export const MONTH_LABEL_OFFSET = 3.5;
const MONTH_LABEL_GAP = 4;

export type MonthLabel = { readonly date: LocalDate; readonly x: number; readonly width: number; readonly text: string };

/**
 * Ligne des mois : un nom au début de chaque mois (et à la limite gauche de la frise), en entier s'il tient avant le mois suivant (ou
 * le bord du programme dans la fenêtre), abrégé sinon.
 */
export function monthLabels(
  dayOf: DayLookup,
  first: LocalDate,
  columns: number,
  dayWidth: number,
  name: (date: LocalDate, form: "long" | "short") => string,
  measure: (text: string) => number,
): readonly MonthLabel[] {
  const starts: number[] = [];
  let end = 0;
  for (let index = 0; index < columns; index += 1) {
    const date = addDays(first, index);
    if (dayOf(date) === undefined) continue;
    if (starts.length === 0 || date.slice(8) === "01") starts.push(index);
    end = index + 1;
  }
  return starts.map((index, rank) => {
    const date = addDays(first, index);
    const x = index * dayWidth + MONTH_LABEL_OFFSET;
    const limit = (starts[rank + 1] ?? end) * dayWidth;
    const width = Math.max(0, limit - x - MONTH_LABEL_GAP);
    const long = name(date, "long");
    return { date, x, width, text: measure(long) <= width ? long : name(date, "short") };
  });
}

/**
 * Largeur estimée d'un texte Inter (moyenne par caractère, majorée) : sert seulement à choisir entre le nom entier et l'abrégé, ou
 * à garder un libellé dans la frise. Choix technique (classe D).
 */
export function estimateTextWidth(text: string, fontSize: number, factor = 0.58): number {
  return text.length * fontSize * factor;
}

/** Suites de jours de repos d'une barre `[from, to]`, en indices relatifs au début de la barre. */
export function restRuns(dayOf: DayLookup, from: LocalDate, to: LocalDate, length: number): readonly { readonly start: number; readonly days: number }[] {
  const runs: { start: number; days: number }[] = [];
  for (let offset = 0; offset < length; offset += 1) {
    const date = addDays(from, offset);
    if (date > to || dayOf(date)?.rest !== true) continue;
    const last = runs[runs.length - 1];
    if (last !== undefined && last.start + last.days === offset) last.days += 1;
    else runs.push({ start: offset, days: 1 });
  }
  return runs;
}
