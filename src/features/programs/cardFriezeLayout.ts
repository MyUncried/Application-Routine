import { estimateTextWidth } from "./dayStripLayout";
import { SMALL_CAPS_SCALE } from "./PhaseName";

/**
 * Frise des phases de la carte programme du catalogue (D-694, Figma PROG 7 12848:47040 ; Hermann, 13/12/2026) : cadres de 42, largeur
 * proportionnelle à la durée de la phase (repos compris), nom en petites capitales et durée dessous, sur la couleur de la phase. La frise
 * tient toujours dans la largeur de la carte, sans glissement. Quand la place manque, dans cet ordre : durée abrégée (« 4 sem. »), puis
 * nom tronqué, puis texte masqué (la couleur reste). Largeur minimale d'un cadre : 6. Dès qu'un nom est tronqué ou masqué, une légende
 * liste toutes les phases sous la frise.
 */

export const FRIEZE_HEIGHT = 42;
export const FRIEZE_GAP = 2;
export const FRIEZE_MIN_WIDTH = 6;
/** Marge du texte de chaque côté, dans le cadre. */
export const FRIEZE_TEXT_PADDING = 4;
/** Nom : grande capitale de 11, petites capitales de 9 (Figma : 9, Inter Semi Bold, approche 0,36). */
export const FRIEZE_NAME_SIZE = 11;
export const FRIEZE_NAME_LETTER_SPACING = 0.36;
export const FRIEZE_DURATION_SIZE = 9;

export type FriezePhase = { readonly id: string; readonly name: string; readonly days: number; readonly color: string };

export type FriezeText = "FULL" | "SHORT" | "TRUNCATED" | "HIDDEN";

export type FriezeCell = FriezePhase & {
  readonly left: number;
  readonly width: number;
  readonly text: FriezeText;
};

export type FriezeLayout = {
  readonly cells: readonly FriezeCell[];
  /** Durées abrégées partout dès qu'une durée entière ne tient pas. */
  readonly short: boolean;
  /** Légende sous la frise : au moins un nom tronqué ou masqué. */
  readonly legend: boolean;
};

/** Largeur estimée d'un nom en petites capitales (grande capitale, puis petites capitales). */
export function friezeNameWidth(name: string): number {
  const letters = [...name.toUpperCase()];
  return letters.reduce((sum, letter, index) => sum + (index === 0 ? FRIEZE_NAME_SIZE * 0.72 : FRIEZE_NAME_SIZE * SMALL_CAPS_SCALE * (letter === " " ? 0.3 : 0.72)), 0) + letters.length * FRIEZE_NAME_LETTER_SPACING;
}

export function friezeDurationWidth(text: string): number {
  return estimateTextWidth(text, FRIEZE_DURATION_SIZE, 0.56);
}

/** Largeurs proportionnelles aux durées, au moins {@link FRIEZE_MIN_WIDTH}, somme = largeur disponible. */
export function friezeWidths(days: readonly number[], width: number): readonly number[] {
  const available = Math.max(0, width - FRIEZE_GAP * Math.max(0, days.length - 1));
  const widths = days.map(() => 0);
  const fixed = new Set<number>();
  // Les cadres trop petits prennent le minimum ; le reste se partage entre les autres, proportionnellement.
  for (;;) {
    const free = days.map((_, index) => index).filter((index) => !fixed.has(index));
    const left = available - fixed.size * FRIEZE_MIN_WIDTH;
    const total = free.reduce((sum, index) => sum + Math.max(0, days[index]!), 0);
    let changed = false;
    for (const index of free) {
      const share = total > 0 ? (Math.max(0, days[index]!) / total) * left : left / free.length;
      if (share < FRIEZE_MIN_WIDTH) {
        fixed.add(index);
        changed = true;
      } else widths[index] = share;
    }
    if (!changed) break;
  }
  for (const index of fixed) widths[index] = FRIEZE_MIN_WIDTH;
  return widths;
}

export function friezeLayout(phases: readonly FriezePhase[], width: number, duration: (days: number, short: boolean) => string): FriezeLayout {
  const widths = friezeWidths(
    phases.map((phase) => phase.days),
    width,
  );
  const room = (index: number) => widths[index]! - 2 * FRIEZE_TEXT_PADDING;
  const short = phases.some((phase, index) => friezeNameWidth(phase.name) > room(index) || friezeDurationWidth(duration(phase.days, false)) > room(index));
  let left = 0;
  const cells = phases.map((phase, index): FriezeCell => {
    const space = room(index);
    const nameFits = friezeNameWidth(phase.name) <= space;
    const durationFits = friezeDurationWidth(duration(phase.days, short)) <= space;
    // Nom tronqué : au moins deux lettres et « … » ; durée abrégée lisible en entier, sinon texte masqué.
    const truncatable = friezeNameWidth(`${[...phase.name].slice(0, 2).join("")}…`) <= space;
    const text: FriezeText = !durationFits ? "HIDDEN" : nameFits ? (short ? "SHORT" : "FULL") : truncatable ? "TRUNCATED" : "HIDDEN";
    const cell = { ...phase, left, width: widths[index]!, text };
    left += widths[index]! + FRIEZE_GAP;
    return cell;
  });
  return { cells, short, legend: cells.some((cell) => cell.text === "TRUNCATED" || cell.text === "HIDDEN") };
}

/**
 * Position d'aujourd'hui sous la frise (programme en cours) : milieu du jour dans le cadre de sa phase, `null` hors des phases.
 * `dayIndex` : rang du jour dans sa phase, depuis 0.
 */
export function friezeTodayX(cells: readonly FriezeCell[], phaseId: string, dayIndex: number): number | null {
  const cell = cells.find((candidate) => candidate.id === phaseId);
  if (cell === undefined || cell.days <= 0) return null;
  return cell.left + ((Math.min(Math.max(dayIndex, 0), cell.days - 1) + 0.5) / cell.days) * cell.width;
}
