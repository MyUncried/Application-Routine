import { useId } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Mask, Rect, Stop } from "react-native-svg";

import { colors } from "@/shared/ui/tokens";

/**
 * Fond en dégradé des feuilles « Planifier un parcours » et « Paliers » — recette du 27/12/2026, Hermann : « Remplacer la zone de
 * contexte colorée par un effet de fondu doux et moderne sans coupure nette en haut de la modale […] il s'agit d'un dégradé linéaire
 * vertical placé en arrière-plan de la vue principale : Type : Dégradé linéaire vertical (LinearGradient) du haut vers le bas. Point de
 * départ (startPoint) : Haut (top), tout en haut de la feuille modale (incluant la zone des boutons X et ✓). Couleur haute (0 %) : celle
 * actuelle de la zone de contexte. Point de transition (35 % à 40 % de la hauteur de l'écran) : Gris système clair iOS
 * (systemGroupedBackground) — #F2F2F7 (RGB 242, 242, 247). Point d'arrivée (100 %) : #F2F2F7 uni jusqu'en bas de l'écran. » ; pour les
 * Paliers : « Appliquer le même dégradé de couleur que l'écran "Planifier un parcours" ».
 *
 * Couleurs : `colors.contextBand` (#EAEAFF, la zone de contexte de « Planifier un parcours ») → `colors.groupedBackground` (#F2F2F7) à
 * 37,5 % (milieu de la fourchette 35–40 %) → #F2F2F7 uni.
 * Repris le 28/12/2026 pour « Filtrer par routine » (Historique / Agenda, même demande de Hermann) : la couleur de sa zone de contexte
 * (`CALENDAR_PALETTE.context`, `catalogueSessionsContext`) est la même #EAEAFF.
 *
 * Le dégradé est dessiné dans le repère de la feuille (`sheetHeight`, `userSpaceOnUse`) : le fond complet et le haut fixe posé par-dessus
 * la liste (`NativeSheetTop`) peignent exactement les mêmes couleurs aux mêmes hauteurs — aucune limite visible entre eux. Le haut fixe
 * s'efface vers la transparence sur `fadeHeight` (masque), pour que la liste qui défile dessous disparaisse en fondu, sans coupure nette.
 */
export const SHEET_GRADIENT_TOP = colors.contextBand;
export const SHEET_GRADIENT_BOTTOM = colors.groupedBackground;
/** Point de transition, en fraction de la hauteur de la feuille (« 35 % à 40 % »). */
export const SHEET_GRADIENT_TRANSITION = 0.375;

/**
 * Couleur du dégradé à la hauteur `y` de la feuille (interpolation linéaire des composantes, comme le `LinearGradient` SVG) : fond uni
 * d'un élément posé sur le dégradé qui doit s'y fondre — cache rond du bouton des filtres de « Filtrer par routine » (Hermann,
 * 28/12/2026). Hauteur inconnue (0) : couleur haute.
 */
export function sheetGradientColorAt(y: number, sheetHeight: number): string {
  const transition = SHEET_GRADIENT_TRANSITION * sheetHeight;
  const ratio = transition <= 0 ? 0 : Math.min(1, Math.max(0, y / transition));
  const channels = (hex: string) => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
  const top = channels(SHEET_GRADIENT_TOP);
  const bottom = channels(SHEET_GRADIENT_BOTTOM);
  return `#${top.map((value, index) => Math.round(value + (bottom[index]! - value) * ratio).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

export function SheetGradient({
  sheetHeight,
  height,
  fadeHeight = 0,
  topColor = SHEET_GRADIENT_TOP,
  bottomColor = SHEET_GRADIENT_BOTTOM,
  testID = "sheet-gradient",
}: {
  /** Hauteur de la feuille : repère du dégradé. */
  readonly sheetHeight: number;
  /** Hauteur peinte (haut fixe) ; absente : toute la feuille. */
  readonly height?: number;
  /** Fondu vers la transparence au bas de la zone peinte (haut fixe) ; 0 : aucun. */
  readonly fadeHeight?: number;
  /**
   * Tableau de bord du programme (DSF du 28/12/2026 § 2 : « dégradé #EFE8FF → #F4F5F8 à 37 % ») : couleurs haute et basse ; absentes :
   * celles des feuilles (inchangées). Point de transition commun (37,5 %).
   */
  readonly topColor?: string;
  readonly bottomColor?: string;
  readonly testID?: string;
}) {
  const id = useId().replace(/[^A-Za-z0-9_-]/g, "");
  const painted = Math.max(0, height ?? sheetHeight);
  const fade = Math.min(fadeHeight, painted);
  const span = Math.max(1, sheetHeight);
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.layer, { height: painted }]}
      testID={testID}
    >
      <Svg width="100%" height={painted}>
        <Defs>
          <LinearGradient id={`${id}-tint`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={span}>
            <Stop offset="0" stopColor={topColor} />
            <Stop offset={String(SHEET_GRADIENT_TRANSITION)} stopColor={bottomColor} />
            <Stop offset="1" stopColor={bottomColor} />
          </LinearGradient>
          {fade > 0 ? (
            <>
              <LinearGradient id={`${id}-fade`} gradientUnits="userSpaceOnUse" x1="0" y1={painted - fade} x2="0" y2={painted}>
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={1} />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
              </LinearGradient>
              <Mask id={`${id}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height={painted}>
                <Rect x="0" y="0" width="100%" height={painted} fill={`url(#${id}-fade)`} />
              </Mask>
            </>
          ) : null}
        </Defs>
        <Rect
          x="0"
          y="0"
          width="100%"
          height={painted}
          fill={`url(#${id}-tint)`}
          {...(fade > 0 ? { mask: `url(#${id}-mask)` } : {})}
          testID={`${testID}-fill`}
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: "absolute", top: 0, left: 0, right: 0 },
});
