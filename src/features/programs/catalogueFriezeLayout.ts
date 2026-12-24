import { friezeWidths, type FriezePhase } from "./cardFriezeLayout";
import { estimateTextWidth } from "./dayStripLayout";

/**
 * Frise des phases de la carte « bloc photo en coin » (Figma PROG 7f `15819:29032` ; Hermann, 24/12/2026) : bandes de 12 de largeur
 * proportionnelle à la durée, durée abrégée (« 4S ») dans la bande, nom au-dessus, aligné sur le début de la bande. Un nom s'affiche en
 * entier ou pas du tout : de gauche à droite, il est omis s'il toucherait le nom précédent ou dépasserait le bord droit de la frise. Un nom
 * peut déborder sur les bandes suivantes (Figma : « Récupération »). Aucune légende.
 */

/**
 * Hermann, 24/12/2026 : « Augmente un peu la hauteur des cadres et la taille du texte à l'intérieur et du nom des phases (utilise la taille
 * de la date) » — bandes de 16 [12 — remplacé] ; durée et grande capitale du nom à 12, taille des dates de la carte [7 et 9 — remplacé] ;
 * petites capitales à 10 [7 — remplacé], même rapport qu'avant [interprétation].
 */
export const CATALOGUE_FRIEZE_BAR_HEIGHT = 16;
/** Nom : grande capitale de 12, petites capitales de 10. */
export const CATALOGUE_FRIEZE_NAME_SIZE = 12;
export const CATALOGUE_FRIEZE_SMALL_SIZE = 10;
export const CATALOGUE_FRIEZE_DURATION_SIZE = 12;
/** Marge du texte de la durée, à gauche dans la bande. */
export const CATALOGUE_FRIEZE_TEXT_LEFT = 3;
/** Écart minimal entre deux noms. */
export const CATALOGUE_FRIEZE_NAME_GAP = 4;

export type CatalogueFriezeCell = FriezePhase & {
  readonly left: number;
  readonly width: number;
  readonly showName: boolean;
  readonly showDuration: boolean;
};

/** Largeurs des capitales d'Inter Semi Bold, en fraction de la taille, accordées aux noms mesurés dans Figma (« Vitesse » : 31). */
const LETTER_WIDTH: Readonly<Record<string, number>> = { " ": 0.3, I: 0.28, J: 0.56, L: 0.57, F: 0.59, E: 0.61, P: 0.64, R: 0.65, S: 0.65, T: 0.66, B: 0.66, K: 0.68, M: 0.92, W: 1.02 };
const DEFAULT_LETTER_WIDTH = 0.76;

/** Largeur estimée d'un nom : grande capitale, puis petites capitales. */
export function catalogueFriezeNameWidth(name: string): number {
  const letters = [...name.trim().normalize("NFD").replace(/\p{Diacritic}/gu, "").toUpperCase()];
  return letters.reduce((sum, letter, index) => sum + (index === 0 ? CATALOGUE_FRIEZE_NAME_SIZE : CATALOGUE_FRIEZE_SMALL_SIZE) * (LETTER_WIDTH[letter] ?? DEFAULT_LETTER_WIDTH), 0);
}

/** Phase de la frise ; `cycle` : charge ou allègement d'un programme « Cycles avec allègement » (D-711). */
export type CatalogueFriezePhase = FriezePhase & { readonly cycle?: "LOAD" | "DELOAD" };

/**
 * Cycles avec allègement (Hermann, 24/12/2026) : « les cycles de charges doivent être identifiés avec le texte (actuellement tu écris la
 * charge, ou l'allègement, puis l'allègement, à cause de la place) » — seules les charges portent un nom ; un allègement, reconnu à sa
 * couleur plus claire, n'en a jamais et ne prend pas la place d'un nom [interprétation : nom de l'allègement retiré].
 */
export function catalogueFriezeLayout(phases: readonly CatalogueFriezePhase[], width: number, duration: (days: number) => string): readonly CatalogueFriezeCell[] {
  const widths = friezeWidths(
    phases.map((phase) => phase.days),
    width,
  );
  const gap = phases.length > 1 ? (width - widths.reduce((sum, item) => sum + item, 0)) / (phases.length - 1) : 0;
  let left = 0;
  let nameEnd = Number.NEGATIVE_INFINITY;
  return phases.map((phase, index) => {
    const cellWidth = widths[index]!;
    const end = left + catalogueFriezeNameWidth(phase.name);
    // La première phase garde toujours son nom, tronqué s'il est plus long que la frise.
    const showName = phase.cycle !== "DELOAD" && (index === 0 || (left >= nameEnd + CATALOGUE_FRIEZE_NAME_GAP && end <= width));
    if (showName) nameEnd = end;
    const showDuration = estimateTextWidth(duration(phase.days), CATALOGUE_FRIEZE_DURATION_SIZE, 0.62) + CATALOGUE_FRIEZE_TEXT_LEFT <= cellWidth;
    const cell: CatalogueFriezeCell = { ...phase, left, width: cellWidth, showName, showDuration };
    left += cellWidth + gap;
    return cell;
  });
}
