import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, type } from "@/shared/ui/tokens";

/**
 * Formats — Lot 1 (Hermann, 23/12/2026 : « Extraire de l'exercice libre un socle de composants partagés, puis l'appliquer au tiroir des
 * paramètres d'un mouvement dans un format ») — socle du tiroir des paramètres d'un mouvement, issu du tiroir de l'exercice libre
 * (`FreeExerciseDrawer.tsx`, présentation du 23/12/2026 ; spec `KODJO-Composition-formats-dans-le-rail-2026-12-20.md` §4 ; Figma
 * `15249:27521`, `15271:27562`, `15170:27366`). Valeurs de mise en page centralisées : ce sont celles de l'exercice libre validées en
 * recette le 23/12/2026. Les contrôles portés par ces gabarits sont ceux du code (champs au clavier, segmentés natifs ou partagés).
 */
export const MOVEMENT_DRAWER_LAYOUT = {
  /** Espacement entre deux cadres, en hauteur comme en largeur. */
  gap: 8,
  /** Marge entre le contenu du tiroir et le cadre de la carte, dessus compris (avant le Mode). */
  cardMargin: 10,
  /** Liseré des cadres blancs : 1 px intérieur, gris-bleu. */
  border: "#D6DBEB",
  borderWidth: 1,
  /** Rayon des cadres blancs. */
  radius: 10,
  /** Cadre demi-largeur ou pleine largeur à titre et contrôle (Séries, Durée, Charge, Pause ; options Par côté / Alterné). */
  frameHeight: 76,
  /** Ligne pleine largeur (Bip de cadence, Phases du mouvement, en-tête « Exécution des deux côtés ? »), à la hauteur du Mode. */
  lineHeight: 40,
  /** Titre à 14 du bord gauche ; contrôle d'un cadre de 76 à 14 des bords gauche, droit et bas. */
  inset: 14,
  /** Hauteur du contrôle d'un cadre (− / +, valeur) et des contrôles segmentés et menus. */
  controlHeight: 28,
  /** Contrôles intérieurs (segmentés, menus, cadres d'options) à 6 du bord du cadre blanc, à gauche comme à droite. */
  controlInset: 6,
  /** Cadre du Mode et d'« Autre résultat mesuré ». */
  modeFrameHeight: 74,
  /** Haut du titre d'un cadre de 76. */
  frameTitleTop: 9,
  /** Écart entre un titre et son pictogramme. */
  titleIconGap: 5,
  /** Contrôle segmenté (Mode, Non | Oui) : hauteur 28, options de 28, sans marge. */
  segmentedSize: { height: 28, optionHeight: 28, padding: 0 },
  /** Options Non | Oui. */
  yesNoOptionWidth: 60,
  /** Option non choisie Par côté / Alterné quand l'autre est large. */
  sideTileWidth: 44,
  /** Bouton GPS séparé de l'option Distance (28) et son écart (4). */
  gpsSlot: 28 + 4,
  /** Fond des boutons − / +. */
  stepButtonBackground: "#E8EBF0",
  /** Écart entre l'icône d'un lien et son texte. */
  linkIconGap: 6,
} as const;

/** Textes du tiroir : titre de champ, lien (la valeur et les options suivent `type.parametersText` et les contrôles partagés). */
export const MOVEMENT_DRAWER_TEXT = StyleSheet.create({
  // Hermann, 23/12/2026 : « Mets les textes de titres de champs à la même taille que Durée » — taille des options (13). [12 — remplacé.]
  title: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: type.parametersText.fontSize, color: "#121217", flexShrink: 1 },
  link: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 10.5, color: colors.primary },
});

export const DRAWER_GAP = MOVEMENT_DRAWER_LAYOUT.gap;
export const DRAWER_CARD_MARGIN = MOVEMENT_DRAWER_LAYOUT.cardMargin;
export const DRAWER_BORDER = MOVEMENT_DRAWER_LAYOUT.border;
export const DRAWER_FRAME_HEIGHT = MOVEMENT_DRAWER_LAYOUT.frameHeight;
export const DRAWER_LINE_HEIGHT = MOVEMENT_DRAWER_LAYOUT.lineHeight;
export const DRAWER_INSET = MOVEMENT_DRAWER_LAYOUT.inset;
export const DRAWER_CONTROL_INSET = MOVEMENT_DRAWER_LAYOUT.controlInset;
export const DRAWER_MODE_FRAME_HEIGHT = MOVEMENT_DRAWER_LAYOUT.modeFrameHeight;
export const DRAWER_SEGMENTED_SIZE = MOVEMENT_DRAWER_LAYOUT.segmentedSize;

/** Cadre blanc à liseré (Mode, tableau, carte des deux côtés). */
export function DrawerBlock({ children, style, testID }: { readonly children: ReactNode; readonly style?: StyleProp<ViewStyle>; readonly testID?: string }) {
  return (
    <View style={[styles.block, style]} testID={testID}>
      {children}
    </View>
  );
}

/** Ligne de deux cadres demi-largeur, espacés de 8. */
export function DrawerColumns({ children, testID }: { readonly children: ReactNode; readonly testID?: string }) {
  return (
    <View style={styles.columns} testID={testID}>
      {children}
    </View>
  );
}

/**
 * Cadre de réglage de 76 (demi-largeur dans `DrawerColumns`, pleine largeur sinon) : titre Semi Bold 13 à 14 du bord, pictogramme
 * facultatif à sa droite ; le contrôle (− / + avec valeur, ou valeur seule au clavier) à 14 des bords gauche, droit et bas, centré.
 */
export function DrawerFrame({
  title,
  titleIcon,
  centered = false,
  children,
  style,
  testID,
}: {
  readonly title: string;
  /** Titre centré (paramètres globaux d'un format, Figma `15316:28139`). */
  readonly centered?: boolean;
  /** Pictogramme juste à droite du titre (Hermann, 23/12/2026 : symbole de la charge à droite du texte Charge). */
  readonly titleIcon?: ReactNode;
  readonly children: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}) {
  return (
    <View style={[styles.block, styles.frame, style]} testID={testID}>
      <View style={[styles.titleRow, centered ? styles.titleCentered : null]}>
        <Text style={MOVEMENT_DRAWER_TEXT.title} numberOfLines={1}>
          {title}
        </Text>
        {titleIcon}
      </View>
      <View style={styles.frameControl}>{children}</View>
    </View>
  );
}

/** Ligne pleine largeur de 40 : titre à 14 de la gauche (pictogramme facultatif), contrôle à droite, centrés verticalement. */
export function DrawerLine({
  title,
  titleIcon,
  children,
  testID,
}: {
  readonly title: string;
  /** Pictogramme juste à droite du titre (Hermann, 23/12/2026 : symbole du bip juste à droite de « cadence »). */
  readonly titleIcon?: ReactNode;
  readonly children: ReactNode;
  readonly testID?: string;
}) {
  return (
    <View style={[styles.block, styles.line]} testID={testID}>
      <View style={styles.titleRow}>
        <Text style={MOVEMENT_DRAWER_TEXT.title} numberOfLines={1}>
          {title}
        </Text>
        {titleIcon}
      </View>
      {children}
    </View>
  );
}

/** Titre de champ du tiroir, pour une ligne composée ailleurs (Autre résultat mesuré, carte des deux côtés, Phases du mouvement). */
export function DrawerTitle({ children }: { readonly children: string }) {
  return (
    <Text style={MOVEMENT_DRAWER_TEXT.title} numberOfLines={1}>
      {children}
    </Text>
  );
}

/** Lien du tiroir (« + Ajouter une série », « Regrouper les séries », « Personnaliser chaque série ») : pictogramme facultatif, texte. */
export function DrawerLink({
  label,
  icon,
  onPress,
  disabled = false,
  dimmed = disabled,
  testID,
}: {
  readonly label: string;
  readonly icon?: ReactNode;
  readonly onPress: () => void;
  readonly disabled?: boolean;
  /** Texte grisé (par défaut : quand le lien est inactif). */
  readonly dimmed?: boolean;
  readonly testID: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      hitSlop={8}
      style={icon === undefined ? null : styles.link}
      testID={testID}
    >
      {icon}
      <Text style={[MOVEMENT_DRAWER_TEXT.link, dimmed ? { color: colors.disabled } : null]}>{label}</Text>
    </Pressable>
  );
}

const L = MOVEMENT_DRAWER_LAYOUT;
const styles = StyleSheet.create({
  block: {
    backgroundColor: colors.background,
    borderWidth: L.borderWidth,
    borderColor: L.border,
    borderRadius: L.radius,
  },
  columns: {
    flexDirection: "row",
    gap: L.gap,
  },
  frame: {
    flex: 1,
    height: L.frameHeight,
    paddingLeft: L.inset - L.borderWidth,
    paddingTop: L.frameTitleTop,
  },
  frameControl: {
    position: "absolute",
    left: L.inset - L.borderWidth,
    right: L.inset - L.borderWidth,
    bottom: L.inset - L.borderWidth,
    height: L.controlHeight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  line: {
    height: L.lineHeight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: L.inset - L.borderWidth,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: L.titleIconGap, flexShrink: 1 },
  titleCentered: { alignSelf: "center", marginLeft: -(L.inset - L.borderWidth) },
  link: { flexDirection: "row", alignItems: "center", gap: L.linkIconGap },
});
