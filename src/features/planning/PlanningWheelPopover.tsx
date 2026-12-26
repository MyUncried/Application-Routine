import { Host, HStack, Picker as SwiftUIPicker, Text as SwiftUIText } from "@expo/ui/swift-ui";
import {
  accessibilityHidden,
  accessibilityLabel as accessibilityLabelModifier,
  animation,
  Animation,
  clipped,
  disabled,
  foregroundStyle,
  frame,
  opacity,
  pickerStyle,
  tag,
} from "@expo/ui/swift-ui/modifiers";
import { useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { LayoutAnimationConfig } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DrawerMotionContext } from "@/features/sessions/DrawerReveal";
import { strings } from "@/shared/i18n";
import { colors, dimensions, layout, spacing } from "@/shared/ui/tokens";

/**
 * Sélecteurs de la planification en popover près du champ (D-520, CE-UI-12 §3 ; Figma `12652:28447` nombre de semaines,
 * `12652:28306` Rappel personnalisé, `12652:28155` date) : fond grisé, ni titre ni bouton. Chaque cran ou chaque jour
 * touché s'applique ; un toucher sur le fond grisé ferme.
 *
 * Recette du 19/11/2026 (k19, k13, e2) : mêmes popovers pour la date et l'heure (« retirer les boutons et le titre,
 * réajuster la hauteur des modales ; cliquer sur le voile gris en dehors de la modale ferme la modale ») ; le panneau
 * passe au-dessus du champ quand il ne tient pas dessous et reste dans l'écran (« la roulette s'affiche en bas à droite
 * et est tronquée ») ; unités affichées à côté des roues du rappel (« ajouter à la modale les unités »).
 *
 * Primitives natives (`.github/AI_ORCHESTRATION.md`, « Priorité aux primitives natives ») : sur iOS, `Picker` SwiftUI de
 * `@expo/ui` en `pickerStyle("wheel")` et `DatePicker` graphique, dans un `Host` en apparence claire (le panneau est
 * blanc : en mode sombre, le calendrier écrivait en blanc sur blanc, recette k19). Ce composant n'est qu'un conteneur de
 * positionnement : voile en fondu (`Modal` transparent) et panneau blanc posé près du champ.
 *
 * Android : `@expo/ui/swift-ui` est réservé à iOS. La branche Android rend explicitement `android` (le sélecteur partagé
 * de l'application) dans le même panneau, jamais une imitation de la roulette sur iOS.
 */

export type WheelColumn = {
  readonly values: readonly number[];
  readonly selected: number;
  readonly onChange: (value: number) => void;
  readonly format?: (value: number) => string;
  /** Unité écrite à droite de la roue (« heures », « minutes »). */
  readonly unit?: string;
  /** Texte fixe écrit à gauche de la roue (« Toutes les », roulette « Toutes les N périodes », D-690 mis à jour). Absent : rien. */
  readonly prefix?: string;
  /** Largeur de la roue ; défaut 72. Recette du 12/12/2026 : « jours / semaines » écrits en entier dans la roue des unités. */
  readonly width?: number;
  readonly accessibilityLabel: string;
  readonly testID: string;
  /**
   * Recette du 14/12/2026 (Hermann, constat b — Répétition : « lorsqu'on passe de Aucune à Toutes les, les transitions doivent se
   * faire en fondu ») : colonne gardée à sa place mais effacée en fondu (opacité animée par SwiftUI) et inactive. Absent : visible.
   */
  readonly hidden?: boolean;
};

/** Rectangle du champ déclencheur, dans la fenêtre (`measureInWindow`). */
export type PopoverAnchor = { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
/** Mesures de la zone qui défile d'une carte centrée : décalage, hauteur visible, hauteur du contenu. */
export type PopoverScrollMetrics = { offset: number; viewport: number; content: number };

const COLUMN_WIDTH = 72;
const UNIT_WIDTH = 76;
const PANEL_GAP = 6;
const PANEL_PADDING = spacing[8];

/**
 * Position du panneau : centré horizontalement sur l'écran (recette du 19/11/2026 au soir, s19-popover et s19-date-heure :
 * « Centrer la modale horizontalement sur l'écran » ; [centré sur le champ, dans les marges — remplacé]) ; sous le champ
 * s'il y tient, sinon au-dessus ; toujours dans la zone utile de l'écran.
 */
export function popoverPosition(
  anchor: PopoverAnchor,
  panel: { readonly width: number; readonly height: number },
  screen: { readonly width: number; readonly height: number; readonly top: number; readonly bottom: number },
): { readonly left: number; readonly top: number } {
  const left = Math.max(0, (screen.width - panel.width) / 2);
  const minTop = screen.top + PANEL_GAP;
  const maxTop = screen.height - screen.bottom - PANEL_GAP - panel.height;
  const below = anchor.y + anchor.height + PANEL_GAP;
  const above = anchor.y - PANEL_GAP - panel.height;
  const top = below <= maxTop ? below : above >= minTop ? above : Math.max(minTop, maxTop);
  return { left, top };
}

/** Conteneur : voile grisé en fondu, panneau blanc posé près du champ ; un toucher sur le voile ferme. */
export function PlanningPopover({
  anchor,
  width,
  onDismiss,
  children,
  testID,
  centered = false,
  headerClearance = true,
  fixedHeader,
  fixedTop = false,
  fixedBottom = false,
  onShow,
  dismissOnOutsidePress = true,
  scrollRef,
  onScrollMetrics,
}: {
  readonly anchor: PopoverAnchor | null;
  readonly width: number;
  readonly onDismiss: () => void;
  readonly children: ReactNode;
  readonly testID: string;
  /**
   * Carte centrée verticalement (D-690, PROG 13c et 13d, 12/12/2026) : l'ancre ne sert qu'à ouvrir. Centrage par la mise en page
   * (il suit l'ouverture des tiroirs à chaque image, sans mesure) ; contenu défilant si la carte dépasse l'écran — le défilement
   * ne ferme pas.
   */
  readonly centered?: boolean;
  /**
   * Recette du 20/12/2026 (Hermann, carte de création d'un format : « Revois la taille de la modale pour que tout tienne dans la
   * modale ») : `false` — carte centrée sans réserve pour l'en-tête de l'écran (zone sûre et gouttière seules). Défaut : RP-6.
   */
  readonly headerClearance?: boolean;
  /**
   * Recette du 20/12/2026 (Hermann : « Sur la modale, la photo avec les boutons ne dois jamais disparaître ») : en-tête fixe de la
   * carte centrée, posé au-dessus de la zone qui défile.
   */
  readonly fixedHeader?: ReactNode;
  /**
   * Carte centrée à l'ouverture, puis haut fixe (recette du 12/12/2026, Hermann : « Lorsqu'on change d'option, il ne faut pas que le
   * haut de la fenêtre change de position ») : la carte grandit et rétrécit par le bas, dans la même limite basse ; au-delà, elle
   * défile. Sans effet hors du mode centré.
   */
  readonly fixedTop?: boolean;
  /**
   * Recette du 25/12/2026 (Hermann : « Modale Date du programme, appui sur thème couleur : le bas de la modale ne doit pas bouger,
   * seul le haut s'élève en tiroir et redescend lorsque le thème est sélectionné ») : tant que vrai, le bas de la carte centrée reste
   * où il était au passage à vrai ; la carte grandit et rétrécit par le haut (mise en page, à chaque image du tiroir), jusqu'à la
   * limite haute ; au-delà, elle défile. Revenue à faux, la carte est de nouveau centrée (l'appelant ne le rend faux qu'une fois la
   * carte revenue à sa hauteur d'avant : aucun saut). Sans effet hors du mode centré ni avec `fixedTop`.
   */
  readonly fixedBottom?: boolean;
  /** Modale affichée (fin du fondu d'apparition, `Modal.onShow`) : ouverture différée d'une ligne (recette du 15/12/2026). */
  readonly onShow?: () => void;
  /**
   * Faux : un toucher en dehors ne ferme pas (le fond grisé bloque seulement les touchers) ; la modale se ferme par ses boutons
   * (Hermann, 16/12/2026, modale des repos). Défaut : un toucher en dehors ferme.
   */
  readonly dismissOnOutsidePress?: boolean;
  /**
   * Hermann, 22/12/2026 (modale des dates, ligne « Thème de couleurs ») : accès à la zone qui défile de la carte centrée — sa référence
   * pour un défilement animé, et ses mesures tenues à jour sans rendu. La primitive de défilement est inchangée.
   */
  readonly scrollRef?: Ref<ScrollView>;
  readonly onScrollMetrics?: (metrics: Partial<PopoverScrollMetrics>) => void;
}) {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState<number | null>(null);
  const [fixedY, setFixedY] = useState<number | null>(null);
  const [contentHeight, setContentHeight] = useState(0);
  /** Hauteur de l'en-tête fixe (hors défilement), comptée avec le contenu pour le haut fixe (modale Repos, 22/12/2026). */
  const [fixedHeaderHeight, setFixedHeaderHeight] = useState(0);
  // Haut repris à chaque ouverture (ajustement d'état pendant le rendu, à la fermeture).
  const [wasOpen, setWasOpen] = useState(anchor !== null);
  if (wasOpen !== (anchor !== null)) {
    setWasOpen(anchor !== null);
    if (anchor === null) setFixedY(null);
  }
  /**
   * Recette du 12/12/2026 (Hermann : « l'apparition vers le bas et vers le haut n'est pas complètement fluide ») : panneau qui contient
   * des tiroirs (`DrawerReveal`, carte de la période du programme) — comme les cartes de la composition, ses mesures sont gardées
   * pendant le mouvement et posées à la fin (aucun rendu du panneau à chaque image).
   */
  const movingRef = useRef(false);
  const lastHeightRef = useRef<number | null>(null);
  // Recette du 26/12/2026 (écart d) : fin d'un mouvement de tiroir, le bas fixe peut être relâché (`releaseBottom`, plus bas).
  const releaseBottomRef = useRef<() => void>(() => undefined);
  const [reportMotion] = useState(() => (moving: boolean) => {
    movingRef.current = moving;
    if (!moving && lastHeightRef.current !== null) setHeight(lastHeightRef.current);
    if (!moving) releaseBottomRef.current();
  });
  // Bas fixe (recette du 25/12/2026) : dernier cadre du panneau et hauteur du calque, relevés sans rendu ; écart sous le panneau
  // figé au passage à vrai, avant l'affichage (aucune image où la carte grandirait encore par le bas).
  const panelFrame = useRef<{ readonly y: number; readonly height: number } | null>(null);
  const layerHeight = useRef(0);
  const [bottomGap, setBottomGap] = useState<number | null>(null);
  const bottomActive = centered && fixedBottom && !fixedTop && anchor !== null;
  /**
   * Recette du 26/12/2026, écart d (Hermann, constat maintenu : « le bas de la modale ne doit pas bouger, seul le haut s'élève en tiroir
   * et redescend lorsque le thème est sélectionné ») : cause relevée — le bas était relâché à heure fixe (fin supposée du tiroir), la
   * carte recentrée alors qu'elle n'avait pas toujours retrouvé sa hauteur du moment où le bas a été figé (carte ouverte depuis une date,
   * calendrier déplié refermé par l'appui sur le thème : carte plus basse, recentrée, son bas remontait d'un coup). Le bas reste
   * désormais figé tant que la carte n'a pas retrouvé cette hauteur, hors de tout mouvement de tiroir ; sinon jusqu'à la fermeture de la
   * modale. [Bas relâché dès que l'appelant rend `fixedBottom` faux — remplacé.]
   */
  const pinnedHeight = useRef<number | null>(null);
  const fixedBottomRef = useRef(bottomActive);
  fixedBottomRef.current = bottomActive;
  releaseBottomRef.current = () => {
    const frame = panelFrame.current;
    if (fixedBottomRef.current || movingRef.current || pinnedHeight.current === null || frame === null) return;
    if (Math.abs(frame.height - pinnedHeight.current) >= 1) return;
    pinnedHeight.current = null;
    setBottomGap(null);
  };
  useLayoutEffect(() => {
    if (anchor === null) {
      pinnedHeight.current = null;
      setBottomGap(null);
      return;
    }
    if (!bottomActive) {
      releaseBottomRef.current();
      return;
    }
    if (pinnedHeight.current !== null) return;
    const frame = panelFrame.current;
    if (frame === null || layerHeight.current <= 0) return;
    pinnedHeight.current = frame.height;
    setBottomGap(Math.max(0, layerHeight.current - frame.y - frame.height));
  }, [bottomActive, anchor]);
  if (anchor === null) return null;
  const panelWidth = Math.min(width, window.width - layout.screenGutter * 2);
  /**
   * RP-6 (Hermann, 12/12/2026 : « Elle doit tenir dans l'écran, entre l'en-tête et le bas, et défiler à l'intérieur quand son contenu
   * est plus haut. ») : hauteur maximale explicite, symétrique pour garder le centrage — écran moins, en haut comme en bas, la marge
   * sûre, l'en-tête et la gouttière. [`maxHeight: "100%"` du panneau — insuffisant : la carte dépassait sous « Enregistrer ».]
   */
  const clearance = Math.max(insets.top, insets.bottom) + (headerClearance ? dimensions.header.contentHeight : 0) + layout.screenGutter;
  const centeredMaxHeight = Math.max(0, window.height - 2 * clearance);
  const pinned = fixedTop && fixedY !== null;
  /**
   * Option A (Hermann, 12/12/2026, réponse « À » : « garder le haut fixe tant que la carte tient, et la remonter seulement quand elle
   * atteindrait le bas de l'écran ») : haut fixe, remonté juste assez pour que la carte entière tienne au-dessus de la limite basse,
   * jamais plus haut que la limite haute ; elle ne défile qu'une fois toute la hauteur occupée.
   */
  /*
   * Recette du 22/12/2026 (Hermann : « le cadre de la carte des repos n'est plus assez grand, je dois faire dérouler le contenu par
   * défaut. Agrandir le cadre, et l'adapter quand on rajoute des repos ») : l'en-tête fixe (photo) compte dans la hauteur de la carte.
   * [Contenu seul : la carte se croyait entière et défilait dès l'ouverture — remplacé.]
   */
  const pinnedTop = pinned ? Math.max(clearance, Math.min(fixedY ?? 0, window.height - clearance - (fixedHeaderHeight + contentHeight + 2 * PANEL_PADDING))) : 0;
  const bottomPinned = centered && !fixedTop && bottomGap !== null;
  // Cadre relevé en continu (refs, sans rendu) : `fixedBottom` peut passer à vrai à tout moment.
  const trackFrame = !fixedTop;
  if (centered)
    return (
      <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onDismiss} onShow={onShow} testID={testID}>
        <Pressable style={styles.scrim} onPress={dismissOnOutsidePress ? onDismiss : undefined} accessible={dismissOnOutsidePress} accessibilityRole="button" accessibilityLabel={strings.planning.form.popoverClose} testID={`${testID}-scrim`} />
        <View
          pointerEvents="box-none"
          style={[
            styles.centerLayer,
            pinned
              ? { justifyContent: "flex-start", paddingTop: pinnedTop }
              : bottomPinned
                ? { justifyContent: "flex-end", paddingBottom: bottomGap }
                : { paddingTop: insets.top + layout.screenGutter, paddingBottom: insets.bottom + layout.screenGutter },
          ]}
          onLayout={
            trackFrame
              ? (event) => {
                  layerHeight.current = event.nativeEvent.layout.height;
                }
              : undefined
          }
          testID={`${testID}-layer`}
        >
          <View
            accessibilityViewIsModal
            onAccessibilityEscape={onDismiss}
            onLayout={
              fixedTop && fixedY === null
                ? (event) => setFixedY(event.nativeEvent.layout.y)
                : trackFrame
                  ? (event) => {
                      panelFrame.current = { y: event.nativeEvent.layout.y, height: event.nativeEvent.layout.height };
                      releaseBottomRef.current();
                    }
                  : undefined
            }
            style={[
              styles.panel,
              styles.panelCentered,
              {
                width: panelWidth,
                maxHeight: pinned
                  ? Math.max(0, window.height - pinnedTop - clearance)
                  : bottomPinned
                    ? Math.max(0, window.height - (bottomGap ?? 0) - clearance)
                    : centeredMaxHeight,
              },
            ]}
            testID={`${testID}-panel`}
          >
            {fixedTop && fixedHeader !== undefined ? <View onLayout={(event) => setFixedHeaderHeight(event.nativeEvent.layout.height)} testID={`${testID}-fixed-header`}>{fixedHeader}</View> : fixedHeader}
            <ScrollView
              style={styles.centeredScroll}
              bounces={false}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              ref={scrollRef}
              onContentSizeChange={
                fixedTop || onScrollMetrics !== undefined
                  ? (_width, contentSize) => {
                      onScrollMetrics?.({ content: contentSize });
                      if (fixedTop) setContentHeight(contentSize);
                    }
                  : undefined
              }
              onLayout={
onScrollMetrics === undefined ? undefined : (event) => onScrollMetrics({ viewport: event.nativeEvent.layout.height })
              }
              onScroll={
onScrollMetrics === undefined ? undefined : (event) => onScrollMetrics({ offset: event.nativeEvent.contentOffset.y })
              }
              scrollEventThrottle={onScrollMetrics === undefined ? undefined : 16}
              testID={`${testID}-scroll`}
            >
              {/*
                Recette du 16/12/2026 (vidéo de Hermann, modale des repos) : à la fermeture, le fondu de sortie d'un texte du contenu
                (`FadeText`) gardait le panneau blanc affiché une demi-seconde après le voile. Les fondus de sortie des enfants sont
                sautés quand tout le contenu disparaît avec la modale ; ceux de l'usage (un élément qui disparaît seul) sont gardés.
              */}
              <LayoutAnimationConfig skipExiting>
                <DrawerMotionContext.Provider value={reportMotion}>{children}</DrawerMotionContext.Provider>
              </LayoutAnimationConfig>
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  const position = popoverPosition(anchor, { width: panelWidth, height: height ?? 0 }, { width: window.width, height: window.height, top: insets.top, bottom: insets.bottom });
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onDismiss} onShow={onShow} testID={testID}>
      <Pressable style={styles.scrim} onPress={onDismiss} accessibilityRole="button" accessibilityLabel={strings.planning.form.popoverClose} testID={`${testID}-scrim`} />
      <View
        accessibilityViewIsModal
        onAccessibilityEscape={onDismiss}
        onLayout={(event) => {
          lastHeightRef.current = event.nativeEvent.layout.height;
          if (!movingRef.current) setHeight(event.nativeEvent.layout.height);
        }}
        // Panneau invisible le temps de connaître sa hauteur : il s'affiche directement à sa place.
        style={[styles.panel, { top: position.top, left: position.left, width: panelWidth, opacity: height === null ? 0 : 1 }]}
        testID={`${testID}-panel`}
      >
        {/* Même règle de fermeture que la carte centrée (fondus de sortie des enfants sautés avec la modale). */}
        <LayoutAnimationConfig skipExiting>
          <DrawerMotionContext.Provider value={reportMotion}>{children}</DrawerMotionContext.Provider>
        </LayoutAnimationConfig>
      </View>
    </Modal>
  );
}

/**
 * Roue seule (sans popover), pour l'afficher dans un panneau déjà ouvert : carte de la période du programme, recette du
 * 12/12/2026 (une seule modale pour Début, Durée et Fin ; pas de modale ouverte depuis une modale). Mêmes primitives que
 * `PlanningWheelPopover`.
 */
export function PlanningWheel({
  columns,
  android,
  height,
  fadeMs = 0,
}: {
  readonly columns: readonly WheelColumn[];
  readonly android: ReactNode;
  /** Durée du fondu des colonnes `hidden` (règle des mouvements, `MOTION_FADE_MS`) ; 0 : immédiat (« Réduire les animations »). */
  readonly fadeMs?: number;
  /**
   * Hauteur visible des roues, coupée au-dessus et au-dessous de la ligne choisie ; défaut : hauteur native. Recette du 12/12/2026
   * (Hermann : « Réduire l'espace avant et après la roulette du nombre de jours / semaines »).
   */
  readonly height?: number;
}) {
  return Platform.OS === "ios" ? (
        <Host matchContents colorScheme="light">
          <HStack spacing={0} alignment="center">
            {columns.map((column) => (
              <HStack
                key={column.testID}
                spacing={0}
                alignment="center"
                modifiers={
                  column.hidden === undefined
                    ? []
                    : [opacity(column.hidden ? 0 : 1), disabled(column.hidden), accessibilityHidden(column.hidden), animation(Animation.easeInOut({ duration: fadeMs / 1000 }), column.hidden)]
                }
              >
                {column.prefix === undefined ? null : (
                  <SwiftUIText modifiers={[foregroundStyle(colors.textPrimary)]} testID={`${column.testID}-prefix`}>
                    {column.prefix}
                  </SwiftUIText>
                )}
                <SwiftUIPicker
                  selection={column.selected}
                  onSelectionChange={(value: number) => column.onChange(value)}
                  modifiers={[
                    pickerStyle("wheel"),
                    frame(height === undefined ? { width: column.width ?? COLUMN_WIDTH } : { width: column.width ?? COLUMN_WIDTH, height }),
                    ...(height === undefined ? [] : [clipped()]),
                    accessibilityLabelModifier(column.accessibilityLabel),
                  ]}
                  testID={column.testID}
                >
                  {column.values.map((value) => (
                    <SwiftUIText key={value} modifiers={[tag(value), foregroundStyle(colors.textPrimary)]}>
                      {column.format ? column.format(value) : String(value)}
                    </SwiftUIText>
                  ))}
                </SwiftUIPicker>
                {column.unit === undefined ? null : (
                  <SwiftUIText modifiers={[frame({ width: UNIT_WIDTH, alignment: "leading" }), foregroundStyle(colors.textPrimary)]} testID={`${column.testID}-unit`}>
                    {column.unit}
                  </SwiftUIText>
                )}
              </HStack>
            ))}
          </HStack>
        </Host>
  ) : (
    <>{android}</>
  );
}

export function PlanningWheelPopover({
  anchor,
  columns,
  onDismiss,
  android,
  testID,
}: {
  readonly anchor: PopoverAnchor | null;
  readonly columns: readonly WheelColumn[];
  readonly onDismiss: () => void;
  /** Sélecteur rendu à la place de la roulette SwiftUI hors iOS. */
  readonly android: ReactNode;
  readonly testID: string;
}) {
  const window = useWindowDimensions();
  const width =
    Platform.OS === "ios"
      ? columns.reduce((total, column) => total + (column.width ?? COLUMN_WIDTH) + (column.unit === undefined ? 0 : UNIT_WIDTH), 0) + PANEL_PADDING * 2
      : window.width - layout.screenGutter * 2;
  return (
    <PlanningPopover anchor={anchor} width={width} onDismiss={onDismiss} testID={testID}>
      <PlanningWheel columns={columns} android={android} />
    </PlanningPopover>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlayScrim },
  panel: {
    position: "absolute",
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: PANEL_PADDING,
    alignItems: "center",
  },
  centerLayer: { ...StyleSheet.absoluteFill, justifyContent: "center", alignItems: "center" },
  panelCentered: { position: "relative", maxHeight: "100%", alignItems: "stretch" },
  centeredScroll: { flexGrow: 0, flexShrink: 1 },
});
