import { INLINE_OPTION_WIDTHS } from "@/shared/ui/SegmentedControl";
import { type } from "@/shared/ui/tokens";

/**
 * Recette du 20/10 (RC-14) — largeur de l'option Avec de la Charge en séries identiques, qui
 * porte la charge commune (« 20 kg » au repos, le texte saisi au focus) : 62 (`narrow`, comme
 * les autres options de la ligne) si le texte tient, sinon le strict nécessaire (la charge n'a
 * pas de plafond, AD-19).
 *
 * Mesure : avances d'Inter Semi Bold 12 (police du libellé sélectionné, `Inter_600SemiBold`
 * de l'application, unités par em 2048), sans crénage ; un caractère absent de la table compte
 * pour le chiffre le plus large. Le texte tient si sa largeur plus une marge de 4 de chaque côté
 * ne dépasse pas 62 (« 99,75 kg » : 50,8 ; « 487,75 kg » : 58,0 → 67).
 */
const SEMI_BOLD_12_ADVANCES: Readonly<Record<string, number>> = {
  "0": 7.92,
  "1": 5.07,
  "2": 7.48,
  "3": 7.63,
  "4": 7.99,
  "5": 7.35,
  "6": 7.68,
  "7": 6.91,
  "8": 7.68,
  "9": 7.68,
  ",": 3.83,
  ".": 3.83,
  " ": 3.02,
  k: 6.83,
  g: 7.51,
  // Recette du 20/10 (RC-15) : lettres de « n séries identiques / variables » (même police, même table).
  s: 6.59,
  "é": 7.1,
  r: 4.76,
  i: 3.14,
  e: 7.1,
  d: 7.49,
  n: 7.34,
  t: 4.24,
  q: 7.49,
  u: 7.35,
  v: 7.04,
  a: 6.89,
  b: 7.49,
  l: 3.14,
  // J1 « Gestion des langues » (23/11/2026) : autres minuscules (libellés anglais, « 3 identical sets »), mesurées
  // dans le même fichier de police (Inter_600SemiBold.ttf, avances × 12 / 2048) ; « m » et « w » dépassent le chiffre
  // le plus large, qui ne peut donc pas les remplacer.
  c: 6.99,
  f: 4.66,
  h: 7.35,
  j: 3.14,
  m: 10.8,
  o: 7.31,
  p: 7.49,
  w: 10.07,
  x: 6.83,
  y: 7.06,
  z: 6.79,
};
const WIDEST_ADVANCE = 7.99;
/** Marge de rendu de chaque côté du texte dans l'option. */
export const LOAD_OPTION_TEXT_INSET = 4;

/**
 * Recette iPhone du 28/11/2026, Hermann (textes à 13) : taille des libellés d'option (`type.parametersText`) ; avances relevées en 12, portées au prorata.
 */
export const OPTION_LABEL_FONT_SIZE = type.parametersText.fontSize;
/** Largeur d'un libellé d'option (Inter Semi Bold, `OPTION_LABEL_FONT_SIZE`). */
export function optionLabelWidth(text: string): number {
  return (loadTextWidth(text) * OPTION_LABEL_FONT_SIZE) / 12;
}

/** Largeur du texte en Inter Semi Bold 12. */
export function loadTextWidth(text: string): number {
  return [...text].reduce((sum, character) => sum + (SEMI_BOLD_12_ADVANCES[character] ?? WIDEST_ADVANCE), 0);
}

/** Largeur de l'option Avec de la Charge pour les textes donnés (le plus large décide). */
export function loadOptionWidth(...texts: readonly string[]): number {
  const widest = Math.max(0, ...texts.map(optionLabelWidth));
  return Math.max(INLINE_OPTION_WIDTHS.narrow, Math.ceil(widest + LOAD_OPTION_TEXT_INSET * 2));
}
