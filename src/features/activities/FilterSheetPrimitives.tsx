import { Image } from "expo-image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from "react-native";
import Reanimated, { FadeIn, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CloseCircleAction, HeaderGlassButton } from "@/shared/ui/HeaderCircleAction";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { colors, dimensions, fixedRadii, minTouchTarget, spacing, type } from "@/shared/ui/tokens";
import { MOTION_FADE_MS, MOTION_ZONE_MS } from "@/shared/ui/motion";

/**
 * PRE-8 (epic E, E.6 ; extraites de `MovementFilterSheet`, B.7 et recette A/B du 27/10) — primitives
 * communes des feuilles de filtres des Catalogues : cadre standard (poignée, ✕ et ✓ ronds 38 à cible
 * 44, titre de modale, filet), pastille de choix, action « Réinitialiser » (`10460:23176`). Les
 * critères et leurs règles restent propres à chaque Catalogue (Mouvements : B.7 ; Séances : E.6).
 *
 * `footer` (E.6, spécification du 27/10 §6) : contenu fixé en pied de modale, hors défilement.
 */

/** Cercles d'en-tête 38 (feuille Paramètres d'exécution), cible tactile minimale (`minTouchTarget`). */
const HEADER_ACTION_SIZE = 38;
/** Hauteur maximale de la feuille : 92 % de la fenêtre (valeur inchangée, posée en points). */
const SHEET_MAX_HEIGHT_RATIO = 0.92;
const HEADER_ACTION_HIT_SLOP = (minTouchTarget - HEADER_ACTION_SIZE) / 2;
const RESET = dimensions.resetAction;
const RESET_ICON = require("../../../assets/icons/filtre-reinitialiser.svg");
const CHEVRON_ICON = require("../../../assets/icons/filtre-chevron-modifier.svg");
/**
 * Contre-recette n° 2 du 30/10/2026 (Hermann : « le voile grisé doit apparaître en fondu progressif
 * et non pas de bas en haut avec la modale. Prendre l'exemple de l'apparition du voile à
 * l'activation du bouton Créer dans la composition de séance ») : le voile apparaît en fondu, à la
 * durée du menu Créer ; seule la feuille monte du bas (durée d'une feuille système, choix).
 */
const scrimEntering = FadeIn.duration(MOTION_FADE_MS).reduceMotion(ReduceMotion.System);
const SHEET_SLIDE_IN_MS = MOTION_ZONE_MS; // Règle générale des mouvements (06/12/2026, motion.ts). [Avant : 300 — remplacé.]
/** Hauteur de l'en-tête de la feuille native avant sa mesure : marge haute 12, en-tête 56, filet 1. */
const NATIVE_HEADER_ESTIMATE = 69;
/**
 * Recette iPhone CAT.1 du 30/10/2026 (Hermann, cat-resultats : « la modale du filtre de mouvements
 * […] ne fait pas apparaître toutes les sections (elle n'est pas assez haute), elle s'arrête avant
 * la fin et le défilement ne marche pas (blocage vers le haut avec effet ressort) ») — cause la plus
 * probable (déduite du code ; Jest ne joue ni la mise en page native ni les animations) : la
 * montée de la feuille était une animation de MISE EN PAGE de Reanimated (`entering={SlideInDown}`,
 * contre-recette n° 2), qui pilote le cadre natif (origine, taille) relevé au montage. Or la feuille
 * des Mouvements grandit juste après son montage (Catégories et Zones lues de façon asynchrone, toutes
 * sections ouvertes) : le cadre restait celui du premier rendu, plus court que le contenu, et le
 * défilement butait ; la feuille des Séances, sections repliées, ne grandit pas et n'était pas touchée. La montée est désormais une simple translation (`transform`), qui ne touche
 * jamais au cadre : la mise en page suit le contenu à tout moment. Feuille et zone défilante sont en
 * outre toujours réductibles sous la hauteur maximale (auparavant seulement avec un pied fixe).
 */
const SHEET_TIMING = { duration: SHEET_SLIDE_IN_MS, reduceMotion: ReduceMotion.System };
/**
 * Recette du 04/11/2026 (mode catalogue d'un Format, Hermann : « apparition de la fenêtre du filtre doit se faire plus
 * lentement, jusqu'à la limite de la zone de contexte » ; « la disparition de la page du filtre doit se faire de haut
 * en bas, plus lentement ») : variante `docked` — montée et descente plus lentes, haut de la feuille à la limite donnée.
 */
const DOCKED_IN = { duration: MOTION_ZONE_MS, reduceMotion: ReduceMotion.System };
const DOCKED_OUT = { duration: MOTION_ZONE_MS, reduceMotion: ReduceMotion.System };

export function FilterSheetFrame({
  title,
  closeLabel,
  applyLabel,
  onClose,
  onApply,
  footer,
  testIDPrefix,
  children,
  docked,
  native,
  contentInset,
  headerAction,
}: {
  /**
   * D-734, compléments § 4 (Hermann, 02/01/2027 : grande fenêtre Filtres des catalogues — « croix à gauche inchangée ; la coche est
   * remplacée par « Effacer tout » (14 Medium, bleu), qui efface tous les filtres ») : texte d'action à droite de l'en-tête, à la place
   * du ✓ (`onApply` n'est alors plus porté par l'en-tête). Absent : ✓ d'avant.
   */
  readonly headerAction?: { readonly label: string; readonly onPress: () => void };
  /**
   * Marges du contenu défilant (ajout additif, 11/11/2026 : modale Guidage sonore, Figma `12132:27436` — 16 sur les
   * côtés, 8 sous l'en-tête). Absent : 24 sur les côtés, 16 en haut, comme avant.
   */
  readonly contentInset?: { readonly horizontal: number; readonly top: number };
  /** Haut de la feuille (en points depuis le haut de la fenêtre), montée et descente lentes ; absente : feuille standard. */
  readonly docked?: { readonly top: number };
  /**
   * Demande de Hermann du 04/11/2026 (« Afficher en mode modale iOS (mode d'apparition identique à la fiche des
   * mouvements du questionnaire par exemple) […] Catalogue des mouvements : Filtres […] Catalogue des séances :
   * Filtres ») : contenu d'une feuille native iOS (route `formSheet`) — ni `Modal`, ni voile, ni montée, ni poignée
   * dessinés : le système les porte. `onNeededHeight` : hauteur utile, pour ajuster la feuille à son contenu.
   */
  readonly native?: { readonly onNeededHeight?: (height: number) => void };
  readonly title: string;
  readonly closeLabel: string;
  readonly applyLabel: string;
  readonly onClose: () => void;
  readonly onApply: () => void;
  readonly footer?: ReactNode;
  /** `${prefix}-sheet`, `-handle`, `-header`, `-close`, `-apply`, `-header-divider`. */
  readonly testIDPrefix: string;
  readonly children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const slide = useSharedValue(windowHeight);
  useEffect(() => {
    if (native !== undefined) return;
    slide.value = withTiming(0, docked === undefined ? SHEET_TIMING : DOCKED_IN);
    // Une seule montée, à l'ouverture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slide]);
  const slideStyle = useAnimatedStyle(() => ({ transform: [{ translateY: slide.value }] }));
  // Variante `docked` : la feuille redescend avant de rendre la main (fermeture ou validation).
  const leaving = useRef(false);
  const leave = (then: () => void) => {
    if (docked === undefined) {
      then();
      return;
    }
    if (leaving.current) return;
    leaving.current = true;
    slide.set(
      withTiming(windowHeight, DOCKED_OUT, (finished) => {
        if (finished === true) scheduleOnRN(then);
      }),
    );
  };
  const close = () => leave(onClose);
  const apply = () => leave(onApply);
  // Feuille native : hauteur utile = hauteur de la feuille − partie visible du défilement + contenu du défilement.
  const measures = useRef({ root: 0, frame: 0, content: 0 });
  const measure = (patch: Partial<{ root: number; frame: number; content: number }>) => {
    const next = { ...measures.current, ...patch };
    measures.current = next;
    if (next.root > 0 && next.frame > 0 && next.content > 0) native?.onNeededHeight?.(Math.ceil(next.root - next.frame + next.content));
  };
  const headerRow = (
      <View style={styles.header} testID={`${testIDPrefix}-header`}>
        {/* D-593 (Hermann, 24/11/2026 : « Ces boutons doivent utiliser le même composant que les autres ») : cercle blanc standard. [Croix grise sur fond gris — remplacée.] */}
        <CloseCircleAction onPress={close} accessibilityLabel={closeLabel} testID={`${testIDPrefix}-close`} />
        <Text style={[styles.title, headerAction !== undefined ? styles.titleCentered : null]} accessibilityRole="header" testID={`${testIDPrefix}-title`}>
          {title}
        </Text>
        {headerAction !== undefined ? (
          <Pressable
            onPress={headerAction.onPress}
            accessibilityRole="button"
            accessibilityLabel={headerAction.label}
            hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
            testID={`${testIDPrefix}-clear-all`}
          >
            <Text style={styles.headerActionLabel}>{headerAction.label}</Text>
          </Pressable>
        ) : (
        <>
        {/* Verre natif à l'appui (Hermann, 28/12/2026 : « Reproduit cette animation pour le bouton de la croix, du retour et de la coche
            en haut des différents écrans, des modales et des fenêtres ») : bouton rond d'en-tête partagé ; rond et action inchangés. */}
        <HeaderGlassButton
          onPress={apply}
          accessibilityRole="button"
          accessibilityLabel={applyLabel}
          hitSlop={HEADER_ACTION_HIT_SLOP}
          style={styles.validateCircle}
          glassTint={colors.wheelActionValidateBackground}
          glassRadius={HEADER_ACTION_SIZE / 2}
          contentKey="wheel-action-validate"
          testID={`${testIDPrefix}-apply`}
        >
          <KodjoIcon name="wheel-action-validate" />
        </HeaderGlassButton>
        </>
        )}
      </View>
  );
  const headerDivider = <View style={styles.headerDivider} testID={`${testIDPrefix}-header-divider`} />;
  // Recette du 04/11/2026 (Hermann, captures : la première ligne des filtres « se retrouve décalée en haut au niveau du
  // titre de la modale. Impossible de sortir de la modale ») : en feuille native, la liste démarrait au haut de la feuille,
  // par-dessus l'en-tête (✕ et ✓ recouverts). L'en-tête est fixé en haut, au premier plan ; la liste réserve sa hauteur.
  const [nativeHeaderHeight, setNativeHeaderHeight] = useState(NATIVE_HEADER_ESTIMATE);
  const scroll = (
      <ScrollView
        style={native !== undefined ? styles.nativeScroll : styles.scroll}
        contentContainerStyle={[
          styles.body,
          footer ? styles.bodyWithFooter : null,
          contentInset === undefined ? null : { paddingHorizontal: contentInset.horizontal, paddingTop: contentInset.top },
          native !== undefined ? { paddingTop: nativeHeaderHeight + (contentInset?.top ?? spacing[16]) } : null,
        ]}
        testID={`${testIDPrefix}-scroll`}
        {...(native !== undefined
          ? {
              onLayout: (event: LayoutChangeEvent) => measure({ frame: event.nativeEvent.layout.height }),
              onContentSizeChange: (_width: number, height: number) => measure({ content: height }),
              // Feuille native : aucun ajustement automatique des marges du défilement par le système.
              contentInsetAdjustmentBehavior: "never" as const,
              automaticallyAdjustContentInsets: false,
            }
          : {})}
      >
        {children}
      </ScrollView>
  );
  const body = (
    <>
      {native !== undefined ? null : headerRow}
      {native !== undefined ? null : headerDivider}
      {native !== undefined ? (
        // Recette du 04/11/2026 (zone des critères blanche en feuille native) : la liste défilante n'est plus le premier
        // élément de la feuille — enveloppée comme dans les feuilles qui fonctionnent (fiche, questionnaire).
        <View style={styles.nativeScrollHost} collapsable={false}>
          {scroll}
        </View>
      ) : (
        scroll
      )}
      {footer ? (
        <View style={styles.footer} testID={`${testIDPrefix}-footer`}>
          {footer}
        </View>
      ) : null}
    </>
  );
  if (native !== undefined) {
    return (
      <View
        style={[styles.nativeSheet, { paddingBottom: insets.bottom + spacing[16] }]}
        onLayout={(event) => measure({ root: event.nativeEvent.layout.height })}
        testID={`${testIDPrefix}-sheet`}
      >
        {body}
        <View
          style={styles.nativeHeader}
          onLayout={(event) => setNativeHeaderHeight(event.nativeEvent.layout.height)}
          testID={`${testIDPrefix}-native-header`}
        >
          <View style={styles.nativeTop} />
          {headerRow}
          {headerDivider}
        </View>
      </View>
    );
  }
  const frame = docked === undefined ? { maxHeight: windowHeight * SHEET_MAX_HEIGHT_RATIO } : { height: Math.max(0, windowHeight - docked.top) };
  return (
    <Modal transparent visible animationType="none" onRequestClose={close} testID={`${testIDPrefix}-sheet`}>
      <View style={styles.backdrop}>
        <Reanimated.View
          entering={scrimEntering}
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.scrim]}
          testID={`${testIDPrefix}-scrim`}
        />
        <Reanimated.View
          style={[styles.sheet, frame, { paddingBottom: insets.bottom + spacing[16] }, slideStyle]}
          accessibilityViewIsModal
          testID={`${testIDPrefix}-panel`}
        >
          <View style={styles.handle} testID={`${testIDPrefix}-handle`} />
          {body}
        </Reanimated.View>
      </View>
    </Modal>
  );
}

export function FilterChip({
  label,
  selected,
  dotColor,
  disabled = false,
  accessibilityLabel,
  onPress,
  testID,
  compact = false,
  labelColor,
  retired = false,
  onLongPress,
  accessibilityActions,
  onAccessibilityAction,
}: {
  readonly label: string;
  readonly selected: boolean;
  readonly dotColor?: string;
  readonly disabled?: boolean;
  readonly accessibilityLabel?: string;
  readonly onPress: () => void;
  readonly testID: string;
  /** D-722 § 3 (27/12/2026) : puce d'option d'un menu de pastille, 26 de haut, libellé 12. Absent : puce des feuilles, inchangée. */
  readonly compact?: boolean;
  /**
   * Puce de format (menu de la pastille Format, section Format des feuilles des Séances, du Journal et de la sélection de la
   * Planification). Hermann, 27/12/2026 : « Fenêtre des formats : mettre les textes des pastilles en noir, et ajouter un cercle plein
   * de couleur à gauche de chaque texte. » — texte à la couleur normale des puces, cercle plein de la couleur du format, du diamètre et
   * de l'écart du point du filtre par routine (`dotColor` : 12, écart 8). [D-723 § 3 : texte de la couleur du format (non
   * sélectionné) — remplacé.] Absent : couleurs standard.
   */
  readonly labelColor?: string;
  /**
   * Hermann, 27/12/2026 : « Zone corporelles / Matériel / : le contenu et le format de la modale ne correspond pas à celui du filtre
   * zone corporelle. » — puce des sélecteurs de la fiche de mouvement (`ReferentialPickerModal`) : valeur retirée affectée (Q53, fond
   * rouge clair), appui long et action accessible « Modifier ou supprimer » (D4/D-259, story 4.6). Absents : puce inchangée.
   */
  readonly retired?: boolean;
  readonly onLongPress?: () => void;
  readonly accessibilityActions?: readonly { readonly name: string; readonly label: string }[];
  readonly onAccessibilityAction?: (event: { readonly nativeEvent: { readonly actionName: string } }) => void;
}) {
  const circleColor = dotColor ?? labelColor;
  return (
    <Pressable
      onPress={onPress}
      {...(onLongPress !== undefined ? { onLongPress } : {})}
      {...(accessibilityActions !== undefined ? { accessibilityActions: [...accessibilityActions] } : {})}
      {...(onAccessibilityAction !== undefined ? { onAccessibilityAction } : {})}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ checked: selected, disabled }}
      hitSlop={{ top: 6, bottom: 6 }}
      style={[
        styles.chip,
        compact ? styles.chipCompact : null,
        selected ? styles.chipSelected : null,
        retired ? styles.chipRetired : null,
        disabled ? styles.disabled : null,
      ]}
      testID={testID}
    >
      {circleColor ? <View style={[styles.dot, { backgroundColor: circleColor }]} testID={`${testID}-dot`} /> : null}
      <Text
        style={[styles.chipLabel, compact ? styles.chipLabelCompact : null, selected ? styles.chipLabelSelected : null]}
        testID={`${testID}-label`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Valeurs d'une section dépliée (feuilles des Séances, du Journal et des Mouvements). Recette du 29/12/2026 (Hermann, vidéo de la
 * feuille des Routines : « les options chevauchent les familles pendant le repli ») : à l'ouverture, les valeurs apparaissent en
 * fondu ; au repli, elles sont retirées aussitôt, sans fondu de sortie (règle du fondu commun : l'ancien contenu est retiré aussitôt),
 * pour que les familles suivantes remontent sans passer sous elles. [Fondu de sortie des valeurs (`FadeView`) — remplacé.]
 */
export function FilterSectionValues({ children }: { readonly children: ReactNode }) {
  return (
    <Reanimated.View entering={FadeIn.duration(MOTION_FADE_MS).reduceMotion(ReduceMotion.System)} style={filterSheetStyles.chips}>
      {children}
    </Reanimated.View>
  );
}

/**
 * Titre de section repliable (E.6, spécification du 27/10 §6 ; chevron `10671:20036`) : le titre est
 * le bouton qui ouvre ou ferme la section placée dessous, chevron accolé, vers le bas fermé, vers le
 * haut ouvert. Partagé par les feuilles des Séances et, depuis la recette iPhone CAT.1 du 30/10/2026
 * (Hermann : « il manque les chevrons aux titres de section »), des Mouvements.
 */
export function FilterSectionToggle({
  title,
  open,
  onPress,
  testID,
}: {
  readonly title: string;
  readonly open: boolean;
  readonly onPress: () => void;
  readonly testID: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ expanded: open }}
      hitSlop={{ top: 12, bottom: 12 }}
      style={styles.sectionHeader}
      testID={testID}
    >
      <Text style={filterSheetStyles.groupTitle}>{title}</Text>
      <Image source={CHEVRON_ICON} style={[styles.chevron, open ? styles.chevronOpen : null]} accessible={false} testID={`${testID}-chevron`} />
    </Pressable>
  );
}

export function ResetFiltersButton({ label, onPress, testID }: { readonly label: string; readonly onPress: () => void; readonly testID: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={{ top: (minTouchTarget - RESET.height) / 2, bottom: (minTouchTarget - RESET.height) / 2 }}
      style={styles.reset}
      testID={testID}
    >
      <Image source={RESET_ICON} style={styles.resetIcon} accessible={false} testID={`${testID}-icon`} />
      <Text style={styles.resetLabel}>{label}</Text>
    </Pressable>
  );
}

/**
 * D-722 § 5 / D-723 § 2 (Hermann, 27/12/2026 : « pied fixe : « N … correspondants » à gauche (même total que la liste),
 * « Réinitialiser » à droite ») : pied commun des feuilles des filtres des deux catalogues. `countLabel` absent : bouton seul, centré.
 */
export function FilterSheetCountFooter({ countLabel, reset, testID }: { readonly countLabel: string | null; readonly reset: ReactNode; readonly testID: string }) {
  if (countLabel === null) return <>{reset}</>;
  return (
    <View style={styles.countFooter} testID={testID}>
      <Text style={styles.countFooterLabel} numberOfLines={1} testID={`${testID}-count`}>
        {countLabel}
      </Text>
      <View style={styles.countFooterReset}>{reset}</View>
    </View>
  );
}

export const filterSheetStyles = StyleSheet.create({
  group: {
    gap: spacing[12],
  },
  groupTitle: {
    ...type.sectionTitle,
    color: colors.textPrimary,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[8],
  },
});

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  scrim: {
    backgroundColor: colors.overlayScrim,
  },
  // Cadre, poignée, en-tête, cercles et filet : valeurs de la feuille Paramètres d'exécution.
  sheet: {
    flexShrink: 1,
    borderTopLeftRadius: fixedRadii[24],
    borderTopRightRadius: fixedRadii[24],
    overflow: "hidden",
    backgroundColor: colors.background,
  },
  handle: {
    alignSelf: "center",
    width: 50,
    height: 4,
    borderRadius: 2,
    marginTop: spacing[8],
    backgroundColor: colors.disabled,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 56,
    paddingHorizontal: spacing[12] + 5,
  },
  validateCircle: {
    width: HEADER_ACTION_SIZE,
    height: HEADER_ACTION_SIZE,
    borderRadius: HEADER_ACTION_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.wheelActionValidateBackground,
  },
  title: {
    ...type.modalTitle,
    color: colors.textPrimary,
    flexShrink: 1,
    textAlign: "center",
  },
  // D-734, compléments § 4 : titre centré sur la largeur de l'en-tête (texte d'action plus large que la croix), derrière les actions.
  titleCentered: {
    position: "absolute",
    left: 0,
    right: 0,
    zIndex: -1,
  },
  headerActionLabel: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 14, color: colors.primary },
  headerDivider: {
    height: 1,
    marginHorizontal: spacing[12],
    backgroundColor: colors.divider,
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  // Feuille native (demande du 04/11/2026) : le contenu remplit la feuille du système, fond blanc ; le défilement
  // occupe la hauteur restante (la feuille est ajustée à la hauteur utile par sa route).
  nativeSheet: {
    flex: 1,
    backgroundColor: colors.background,
  },
  // Place de la poignée retirée (marge haute 8 + hauteur 4) : l'en-tête garde sa distance au haut de la feuille.
  // En-tête de la feuille native, fixé en haut et au premier plan (recette du 04/11/2026).
  nativeHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
    backgroundColor: colors.background,
  },
  nativeTop: {
    height: spacing[8] + 4,
  },
  nativeScrollHost: {
    flex: 1,
  },
  nativeScroll: {
    flexGrow: 1,
    flexShrink: 1,
  },
  body: {
    paddingHorizontal: spacing[24],
    paddingTop: spacing[16],
    gap: spacing[16],
  },
  bodyWithFooter: {
    paddingBottom: spacing[16],
  },
  footer: {
    alignItems: "center",
    paddingTop: spacing[8],
  },
  // Recette du 28/12/2026 (capture des Filtres : compte collé au bord gauche, « Réinitialiser » au bord droit) : même marge
  // latérale que le contenu de la feuille (`body`, 24).
  countFooter: {
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing[12],
    paddingHorizontal: spacing[24],
  },
  countFooterLabel: { ...type.supporting, flexShrink: 1, color: colors.textSecondary },
  // Annule la marge haute du bouton seul (`reset`, 8) : compte et bouton alignés sur la même ligne médiane.
  countFooterReset: { flexShrink: 0, marginTop: -spacing[8] },
  sectionHeader: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[8],
  },
  // Chevron accolé, pointé vers le bas fermé, vers le haut ouvert (`10671:20036`).
  chevron: {
    width: 10,
    height: 5.75,
  },
  chevronOpen: {
    transform: [{ rotate: "180deg" }],
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[8],
    minHeight: 32,
    paddingHorizontal: spacing[12],
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSubtle,
  },
  chipCompact: {
    minHeight: 26,
    paddingHorizontal: spacing[10],
    borderRadius: 13,
  },
  chipLabelCompact: {
    fontSize: 12,
    lineHeight: 15,
  },
  chipSelected: {
    borderColor: colors.selection,
    backgroundColor: colors.selectionSurface,
  },
  // Q53 : fond rouge clair d'une valeur retirée affectée, cochée ou non (celui de `BodyZoneSelector`).
  chipRetired: {
    backgroundColor: colors.dangerSurface,
  },
  disabled: {
    opacity: 0.4,
  },
  chipLabel: {
    ...type.supporting,
    color: colors.textPrimary,
  },
  chipLabelSelected: {
    color: colors.selection,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  reset: {
    alignSelf: "center",
    width: RESET.width,
    height: RESET.height,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing[8],
    borderRadius: RESET.radius,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.background,
  },
  resetIcon: {
    position: "absolute",
    left: RESET.iconLeft,
    width: RESET.icon,
    height: RESET.icon,
  },
  resetLabel: {
    ...type.resetActionLabel,
    color: colors.primary,
    marginLeft: RESET.icon,
  },
});
