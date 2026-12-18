import type { Animated } from "react-native";

/**
 * Éléments figés pendant le défilement vertical de l'écran du programme (Hermann, 13/12/2026 : « le défilement vertical doit
 * s'arrêter après le suivi de la douleur, au delà la ligne des boutons d'option de vue se fige » ; plan et calendrier figés aussi ;
 * liste : la ligne de phase aussi ; tableau : rien d'autre).
 *
 * La zone de contexte est posée au-dessus de la page : un élément figé s'arrête sous elle, pas au haut de la ScrollView. Les en-têtes
 * figés de React Native (`stickyHeaderIndices`) s'arrêtent au haut de la ScrollView, sans décalage possible, et un seul à la fois :
 * même mécanisme ici (translation animée suivant le défilement, pilotée nativement), avec le décalage de la zone de contexte et
 * l'empilement ligne de vue + intertitre de phase.
 */

/**
 * Défilement de la page (ScrollView animée) et défilement auquel le haut du plan atteint le bas de la zone de contexte ; `cover` :
 * hauteur au-dessus du point de blocage (zone de contexte), couverte par le fond de la page une fois figé (Hermann, 13/12/2026).
 */
export type StickyScroll = { readonly scrollY: Animated.Value | Animated.AnimatedInterpolation<number>; readonly start: number; readonly cover?: number };

/**
 * Marge figée sous la ligne de vue (liste, tableau) et sous le plan (frise au jour, calendrier), sur le fond de la page : le contenu
 * qui défile disparaît à cette distance (Hermann, 13/12/2026 : « conserver une marge sous le tableau avant de figer le défilement »).
 */
export const STICKY_GAP = 12;

/** Opacité des fonds ajoutés une fois figé : nulle avant le point de blocage, pleine au-delà. */
export function stickyShieldOpacity(sticky: StickyScroll): Animated.AnimatedInterpolation<number> {
  return sticky.scrollY.interpolate({ inputRange: [sticky.start - 1, sticky.start], outputRange: [0, 1], extrapolate: "clamp" });
}

/**
 * Translation d'un élément qui se fige quand le défilement atteint `start` : nulle avant, égale au défilement au-delà, jusqu'à
 * `travel` (fin de sa section : il est alors poussé par la suite) ; `null` : sans fin.
 */
export function stickyRange(start: number, travel: number | null): Animated.InterpolationConfigType {
  if (travel === null) return { inputRange: [start, start + 1], outputRange: [0, 1], extrapolateLeft: "clamp", extrapolateRight: "extend" };
  const distance = Math.max(0, travel);
  if (distance === 0) return { inputRange: [start, start + 1], outputRange: [0, 0], extrapolate: "clamp" };
  return { inputRange: [start, start + distance], outputRange: [0, distance], extrapolate: "clamp" };
}

/** Translation animée de `stickyRange`. */
export function stickyTranslate(sticky: StickyScroll, offset: number, travel: number | null): Animated.AnimatedInterpolation<number> {
  return sticky.scrollY.interpolate(stickyRange(sticky.start + offset, travel));
}

export type HeadingBox = { readonly top: number; readonly height: number };

/**
 * Intertitres de phase de la liste : chacun se fige sous la ligne de vue, puis est poussé par le suivant (ou par la fin de la liste).
 * `tops` : haut de chaque intertitre dans la liste ; `height` : hauteur de l'intertitre ; `listHeight` : hauteur de la liste.
 */
export function headingTravels(tops: readonly number[], height: number, listHeight: number): readonly number[] {
  return tops.map((top, index) => {
    const next = tops[index + 1];
    return Math.max(0, (next ?? listHeight) - height - top);
  });
}
