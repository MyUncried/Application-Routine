import { useState, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";

import { initialWindowMetrics } from "react-native-safe-area-context";

import { ContextBand, FixedHeader } from "@/shared/ui/ScreenShell";
import { SheetGradient } from "@/shared/ui/SheetGradient";

import { dimensions, layout, spacing } from "@/shared/ui/tokens";

/**
 * Recette du 27/12/2026 (Hermann, « Planifier un parcours » et « Paliers ») : « Abaisser les boutons de la croix et de la coche de
 * manière à ce que la marge avec le bord en haut soit égale à la marge actuellement avec le bord à gauche (croix) et à droite
 * (coche). Centrer verticalement le titre […] avec les boutons. » — marge haute de l'en-tête (`topInset`) qui place le haut du cercle
 * de 38 à `layout.screenGutter` (16) du bord de la feuille, comme ses marges gauche et droite : le cercle est centré dans la hauteur
 * de contenu de 48 (5 au-dessus), d'où 16 − 5 = 11. Le titre est centré dans la même hauteur que les boutons (`FixedHeader`).
 */
export const SHEET_ACTIONS_TOP_INSET = layout.screenGutter - (dimensions.header.contentHeight - dimensions.backAction.visualCircle) / 2;
/** Fondu du haut fixe vers la liste, sur fond en dégradé (`gradient`). */
const GRADIENT_TOP_FADE = spacing[12];

/** Hauteur attendue d'une feuille native ouverte en grand (corrigée par la mesure) : fenêtre moins la zone sûre et l'en-tête. */
export function estimatedSheetHeight(windowHeight: number): number {
  return Math.max(0, windowHeight - (initialWindowMetrics?.insets.top ?? 0) - dimensions.header.contentHeight);
}

/**
 * Haut fixe (en-tête + zone de contexte) d'un écran présenté en feuille native iOS (`formSheet`).
 *
 * Dans une feuille, `react-native-screens` étend la liste défilante à toute la hauteur de la feuille : posée sous un
 * en-tête dans le flux, elle remonte derrière lui et capte ses touchers (recette Planification du 18/11/2026, Hermann :
 * « Le catalogue des séances s'ouvre en modale mais avec un bug d'affichage. Et la fenêtre ne peut plus se fermer » ;
 * même constat sur les feuilles de filtres le 04/11/2026, `FilterSheetPrimitives`). Le haut est donc posé par-dessus la
 * liste, qui reçoit sa hauteur mesurée pour décaler son contenu (`renderScroll(topHeight)`), et la liste est enveloppée
 * pour ne pas être le premier élément de la feuille.
 *
 * C'est le dispositif de `FilterSheetFrame` en feuille native (`nativeHeader` absolu au premier plan, `nativeScrollHost`,
 * `paddingTop` mesuré), sorti en composant pour les deux feuilles de la planification. L'enveloppe seule, sans en-tête
 * posé par-dessus, ne suffit pas (contre-recette iPhone du 18/11/2026, `6777b886` : liste encore sous la recherche).
 */
export function SheetFixedTop({
  top,
  renderScroll,
  gradient = false,
  initialTopHeight,
}: {
  readonly top: ReactNode;
  readonly renderScroll: (topHeight: number) => ReactNode;
  /**
   * Recette du 27/12/2026 (Hermann : « un dégradé linéaire vertical placé en arrière-plan de la vue principale ») : fond de la feuille
   * en dégradé (`SheetGradient`), repeint à l'identique derrière le haut fixe, qui s'efface en fondu vers la liste. Absent : rendu
   * inchangé.
   */
  readonly gradient?: boolean;
  /** Hauteur du haut fixe connue d'avance (sans zone de contexte) ; absente : en-tête + zone de contexte, corrigée par la mesure. */
  readonly initialTopHeight?: number;
}) {
  // Hermann, 30/12/2026 (ouverture des Paliers : « il faut nettoyer et optimiser l'affichage du tableau ») : haut fixe et dégradé posés
  // d'emblée à leur valeur attendue, pour que la liste ne saute pas à l'arrivée des mesures. [Hauteur de la zone de contexte même
  // absente ; dégradé attendant la mesure de la feuille — remplacés.]
  const { height: windowHeight } = useWindowDimensions();
  const [topHeight, setTopHeight] = useState<number>(initialTopHeight ?? dimensions.header.contentHeight + dimensions.contextBand.height);
  const [sheetHeight, setSheetHeight] = useState(() => estimatedSheetHeight(windowHeight));
  return (
    <>
      {gradient ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(event) => setSheetHeight(event.nativeEvent.layout.height)} testID="sheet-gradient-host">
          {sheetHeight > 0 ? <SheetGradient sheetHeight={sheetHeight} testID="sheet-gradient" /> : null}
        </View>
      ) : null}
      <View style={styles.scrollHost} collapsable={false}>
        {renderScroll(topHeight)}
      </View>
      <View style={styles.top} pointerEvents="box-none" onLayout={(event) => setTopHeight(event.nativeEvent.layout.height)} testID="sheet-fixed-top">
        {gradient && sheetHeight > 0 ? <SheetGradient sheetHeight={sheetHeight} height={topHeight} fadeHeight={GRADIENT_TOP_FADE} testID="sheet-fixed-top-gradient" /> : null}
        {top}
      </View>
    </>
  );
}

/**
 * Haut standard d'une feuille native à zone de contexte (recette Planification du 18/11/2026, k2c, Hermann : « UTILISER LE
 * COMPOSANT DE LA ZONE DE CONTEXTE » ; « utilises-tu un composant unique standard / une fonction standard, qu'il suffit
 * d'appeler pour présenter une modale, et une pour la zone de contexte ? ») : un seul appel compose les composants
 * standards, sans option à oublier —
 * - en-tête `FixedHeader` de modale : ✕ à gauche, titre centré (demande du 05/11/2026), coche `validate` à droite ;
 * - zone de contexte `ContextBand` du Catalogue : fondu vers la transparence, halo et courbure sous ✕ (`backHalo`) et
 *   sous la coche (`validateHalo`), de la couleur de l'en-tête ;
 * - posés par-dessus la liste (`SheetFixedTop`).
 * D-545 (« Rattacher un programme », 23/11/2026) : `validate` absent — feuille sans bouton Valider, ni coche ni halo à droite.
 * Recette du 27/12/2026 (`gradient`, « Planifier un parcours » et « Paliers ») : la zone de contexte colorée est remplacée par le fond
 * en dégradé de la feuille — en-tête sans fond propre, ni zone de contexte ni halos ; le contenu de `band` (facultatif) est posé sous
 * l'en-tête, aux marges de l'écran.
 */
export function NativeSheetTop({
  title,
  onClose,
  closeAccessibilityLabel,
  validate,
  headerBackground,
  bandColor,
  bandPadding,
  band,
  below,
  topInset = 0,
  gradient = false,
  renderScroll,
}: {
  readonly title: string;
  readonly onClose: () => void;
  readonly closeAccessibilityLabel: string;
  readonly validate?: { readonly onPress: () => void; readonly enabled: boolean; readonly accessibilityLabel: string };
  /** Fond de l'en-tête, repris par les halos. */
  readonly headerBackground: string;
  /** Couleur de la zone (défaut de `ContextBand`). */
  readonly bandColor?: string;
  readonly bandPadding?: { readonly top: number; readonly bottom: number };
  /** Contenu de la zone de contexte ; facultatif avec `gradient` (Paliers, 27/12/2026 : « Retirer la zone de contexte »). */
  readonly band?: ReactNode;
  /** Contenu fixe sous la zone de contexte (au-dessus de la liste qui défile), facultatif. */
  readonly below?: ReactNode;
  /**
   * Marge haute de l'en-tête. Défaut 0 : feuille native, sous la poignée. Écran plein écran (`fullScreenModal`) : zone sûre
   * du haut (recette du 12/12/2026, écran du programme : « il y a un composant standard à utiliser »).
   */
  readonly topInset?: number;
  /** Fond en dégradé à la place de la zone de contexte (recette du 27/12/2026). Absent : rendu inchangé. */
  readonly gradient?: boolean;
  readonly renderScroll: (topHeight: number) => ReactNode;
}) {
  if (gradient) {
    return (
      <SheetFixedTop
        gradient
        {...(band == null && below == null ? { initialTopHeight: topInset + dimensions.header.contentHeight + GRADIENT_TOP_FADE } : {})}
        top={
          <>
            <FixedHeader title={title} closeIcon topInset={topInset} onBack={onClose} backAccessibilityLabel={closeAccessibilityLabel} {...(validate !== undefined ? { validate } : {})} />
            {band != null ? (
              <View style={styles.gradientBand} pointerEvents="box-none" testID="sheet-gradient-band">
                {band}
              </View>
            ) : (
              <View style={styles.gradientBottom} />
            )}
            {below ?? null}
          </>
        }
        renderScroll={renderScroll}
      />
    );
  }
  return (
    <SheetFixedTop
      {...(band == null && below == null ? { initialTopHeight: topInset + dimensions.header.contentHeight } : {})}
      top={
        <>
          {/* Recette du 24/11/2026 (entete-cercle-blanc) : au-dessus de la zone de contexte, ombre du cercle non coupée. */}
          <View style={{ backgroundColor: headerBackground, zIndex: 2 }}>
            <FixedHeader title={title} closeIcon topInset={topInset} onBack={onClose} backAccessibilityLabel={closeAccessibilityLabel} {...(validate !== undefined ? { validate } : {})} />
          </View>
          {/* Hermann, 30/12/2026 (« Choisir les paramètres ») : « retirer la zone de contexte et remonter les blocs de paramètres » — sans
              contenu (`band` absent), pas de zone de contexte. [Zone vide affichée — remplacé.] */}
          {band == null ? null : (
            <ContextBand
              fadeToTransparent
              backHalo={headerBackground}
              {...(validate !== undefined ? { validateHalo: headerBackground } : {})}
              {...(bandColor !== undefined ? { color: bandColor } : {})}
              {...(bandPadding !== undefined ? { padding: bandPadding } : {})}
            >
              {band}
            </ContextBand>
          )}
          {below ?? null}
        </>
      }
      renderScroll={renderScroll}
    />
  );
}

const styles = StyleSheet.create({
  scrollHost: { flex: 1 },
  top: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 2 },
  // Contenu sous l'en-tête, sur le dégradé : marges de l'écran, puis la place du fondu vers la liste.
  gradientBand: { paddingHorizontal: layout.screenGutter, paddingTop: spacing[4], paddingBottom: GRADIENT_TOP_FADE },
  gradientBottom: { height: GRADIENT_TOP_FADE },
});
