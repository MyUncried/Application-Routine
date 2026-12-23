import { addDays, daysBetween, type DeloadMode, type LocalDate } from "@/domain/planning/Routine";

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

/** Indice qui suit le dernier jour du programme dans la fenêtre (limite de fin de la frise) ; `null` : aucun. */
export function programEndIndex(dayOf: DayLookup, first: LocalDate, columns: number): number | null {
  for (let index = columns - 1; index >= 0; index -= 1) if (dayOf(addDays(first, index)) !== undefined) return index + 1;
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

/** D-711 : suites de jours allégés d'une barre `[from, to]` de même réglage, en indices relatifs au début de la barre. */
export function deloadRuns(deload: ReadonlyMap<LocalDate, DeloadMode> | undefined, from: LocalDate, to: LocalDate, length: number): readonly { readonly start: number; readonly days: number; readonly mode: DeloadMode }[] {
  const runs: { start: number; days: number; mode: DeloadMode }[] = [];
  if (deload === undefined) return runs;
  for (let offset = 0; offset < length; offset += 1) {
    const date = addDays(from, offset);
    const mode = date > to ? undefined : deload.get(date);
    if (mode === undefined) continue;
    const last = runs[runs.length - 1];
    if (last !== undefined && last.start + last.days === offset && last.mode === mode) last.days += 1;
    else runs.push({ start: offset, days: 1, mode });
  }
  return runs;
}

/**
 * Défilement continu de la frise au jour (Hermann, 13/12/2026 : « Est il possible de faire déplacer les semaines de manière fluide lors
 * du glisser gauche et droit ? Déplacement fluide, arrêt avec un ralenti, pas brutalement. »). Le contenu couvre le programme, du premier jour à la dernière fenêtre de
 * 6 semaines (même borne que les flèches : semaines comptées depuis le début, la dernière fenêtre finit au plus tôt à la fin).
 */
export function dayStripLength(start: LocalDate, end: LocalDate): number {
  const total = daysBetween(start, end) + 1;
  // Hermann, 14/12/2026 : « lorsque le nombre de semaines inférieur à 6, élargir les colonnes pour prendre toute la largeur » :
  // un programme de moins de 6 semaines tient seul dans la frise, sans jours vides après sa fin (colonnes élargies, `DayStrip`).
  if (total < DAY_COLUMNS) return Math.max(1, total);
  return Math.max(0, Math.ceil((total - DAY_COLUMNS) / 7)) * 7 + DAY_COLUMNS;
}

/** Jours visibles à la fois : 6 semaines, ou toute la durée d'un programme plus court (Hermann, 14/12/2026). */
export function dayStripVisibleColumns(columns: number): number {
  return Math.min(DAY_COLUMNS, columns);
}

export type Track = { readonly inputRange: number[]; readonly outputRange: number[] };

function increasing(points: number[]): number[] {
  const result: number[] = [];
  for (const point of [...points].sort((a, b) => a - b)) result.push(result.length > 0 && point <= result[result.length - 1]! ? result[result.length - 1]! + 0.001 : point);
  return result;
}

/**
 * Décalage, selon le défilement `s`, qui centre un texte sur la partie visible d'un cadre `[x, x + w]` dans une vue de largeur `view` :
 * le nom d'une phase coupée par le bord reste lisible, centré sur ce qui en est visible (comme une phase tronquée au bord). Le texte
 * (largeur `text`, marge `pad`) ne sort jamais de son cadre : quand la partie visible devient plus étroite que lui, il reste collé
 * au bord intérieur du cadre et quitte la vue avec lui (recette du 13/12/2026 : « les objets ne disparaissent pas au bon moment à
 * droite et chevauchent d'autres objets »). Texte plus large que le cadre : centré, sans décalage.
 */
export function visibleCenterTrack(x: number, w: number, view: number, text = 0, pad = 4): Track {
  const center = x + w / 2;
  const low = x + pad + text / 2;
  const high = x + w - pad - text / 2;
  const visible = (s: number) => (Math.max(x, s) + Math.min(x + w, s + view)) / 2;
  const at = (s: number) => (low > high ? 0 : Math.max(low, Math.min(high, visible(s))) - center);
  const base = increasing([x - view, x + w - view, x, x + w]);
  const points = [...base];
  for (let index = 0; index + 1 < base.length; index += 1) {
    const a = base[index]!;
    const b = base[index + 1]!;
    const va = visible(a);
    const vb = visible(b);
    for (const bound of [low, high]) if ((va - bound) * (vb - bound) < 0) points.push(a + ((bound - va) * (b - a)) / (vb - va));
  }
  const inputRange = increasing(points);
  return { inputRange, outputRange: inputRange.map(at) };
}

/** Libellé collant : il suit le bord gauche de la vue à partir de `start`, sur au plus `travel` points. */
export function stickyTrack(start: number, travel: number): Track {
  const span = Math.max(0, travel);
  return { inputRange: [start, start + Math.max(span, 0.001)], outputRange: [0, span] };
}

/** « + » de la phase unique : collé au bord droit de la vue tant que la fin du cadre est au-delà. */
export function rightEdgeTrack(x: number, w: number, view: number): Track {
  return { inputRange: increasing([x - view, x + w - view]), outputRange: [-w, 0] };
}

/**
 * Suivi du défilement de la frise au jour, semaine par semaine (Hermann, 13/12/2026 : « se déplacer de plus d'une semaine à la fois,
 * si mon mouvement de glisser est plus rapide ou ample. Avec un retour haptique à chaque semaine passée. »). Chaque semaine franchie
 * est signalée une fois (plusieurs semaines franchies entre deux positions : un signal par semaine) ; `touching` indique un geste de
 * l'utilisateur (glisser puis élan), seul à donner le retour haptique.
 */
export class WeekScrollTracker {
  touching = false;
  offset: number;
  private week: number;
  private lastWeek = 0;
  private index: number;
  private onWeek: (index: number, touching: boolean) => void = () => undefined;

  constructor(offset: number, week: number) {
    this.offset = offset;
    this.week = week;
    this.index = Math.round(offset / week);
  }

  configure(week: number, lastWeek: number, onWeek: (index: number, touching: boolean) => void): void {
    this.week = week;
    this.lastWeek = lastWeek;
    this.onWeek = onWeek;
  }

  weekAt(offset: number): number {
    return Math.max(0, Math.min(this.lastWeek, Math.round(offset / this.week)));
  }

  /** Début d'un glisser de l'utilisateur. */
  begin(): void {
    this.touching = true;
  }

  /** Arrêt (fin de l'élan, ou du glisser sans élan) : semaine d'arrêt. */
  settle(offset: number): number {
    this.touching = false;
    this.move(offset);
    return this.weekAt(offset);
  }

  move(offset: number): void {
    this.offset = offset;
    const index = this.weekAt(offset);
    while (index !== this.index) {
      this.index += index > this.index ? 1 : -1;
      this.onWeek(this.index, this.touching);
    }
  }
}
