import type { ReactNode } from "react";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, type } from "@/shared/ui/tokens";

/**
 * Exercice libre — présentation du tiroir du mouvement (prompt du 23/12/2026 ; spec `KODJO-Composition-formats-dans-le-rail-2026-12-20.md`
 * §4 ; Figma « Exercice libre — paramètres du mouvement déployé (tiroir) » `15249:27521` et « … séries variables (tiroir) »
 * `15271:27562`). Gabarits de mise en page seulement : les contrôles qu'ils portent sont ceux du code (champs au clavier, segmentés),
 * repris tels quels (compléments de Hermann du 23/12/2026 : « Mission de présentation uniquement » ; « réutiliser, ne pas créer »).
 */
export const FREE_DRAWER_GAP = 8;
/** Marge entre le contenu du tiroir et le cadre de la carte d'exercice (Hermann, 23/12/2026), dessus compris (avant le Mode). */
export const FREE_CARD_MARGIN = 10;
/** Liseré des cadres blancs (règle 6) : 1 px intérieur, gris-bleu. */
export const FREE_DRAWER_BORDER = "#D6DBEB";
const RADIUS = 10;
/** Cadres Séries, Durée, Charge, Pause (règle 3). */
export const FREE_FRAME_HEIGHT = 76;
/**
 * Ligne Bip de cadence (règle 5), à la hauteur de la ligne du Mode (Hermann, 23/12/2026 : « Harmonise la hauteur des cadres blancs du
 * Mode d'exécution, de l'exécution des deux côtés, du bip de cadence » ; « Je trouve que la hauteur du Mode est la référence »).
 * [38 — remplacé.]
 */
export const FREE_LINE_HEIGHT = 40;
/** Marges intérieures gauche, droite et basse du contrôle d'un cadre de 76 ; titre à 14 du bord gauche. */
export const FREE_INSET = 14;
/** Hauteur du contrôle d'un cadre de 76 (boutons de 28 du stepper dessiné). */
const CONTROL_HEIGHT = 28;
/** Cadre Mode et Autre résultat mesuré (règle 2) : 6 au-dessus, entre et sous les deux lignes ; hauteur 74. */
export const FREE_MODE_INSET = 6;
export const FREE_MODE_FRAME_HEIGHT = 74;

/** Cadre blanc à liseré (Mode, tableau, carte des deux côtés). */
export function FreeBlock({ children, style, testID }: { readonly children: ReactNode; readonly style?: StyleProp<ViewStyle>; readonly testID?: string }) {
  return (
    <View style={[styles.block, style]} testID={testID}>
      {children}
    </View>
  );
}

/** Ligne de deux cadres de même largeur, espacés de 8 (règle 1). */
export function FreeColumns({ children, testID }: { readonly children: ReactNode; readonly testID?: string }) {
  return (
    <View style={styles.columns} testID={testID}>
      {children}
    </View>
  );
}

/**
 * Cadre de 76 (règle 3) : titre Semi Bold 12 aligné à gauche à 14 du bord ; le contrôle occupe la place du stepper dessiné, à 14 des
 * bords gauche, droit et bas, centré.
 */
export function FreeFrame({
  title,
  titleIcon,
  children,
  style,
  testID,
}: {
  readonly title: string;
  /** Pictogramme juste à droite du titre (Hermann, 23/12/2026 : symbole de la charge à droite du texte Charge). */
  readonly titleIcon?: ReactNode;
  readonly children: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}) {
  return (
    <View style={[styles.block, styles.frame, style]} testID={testID}>
      <View style={styles.titleRow}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {titleIcon}
      </View>
      <View style={styles.frameControl}>{children}</View>
    </View>
  );
}

/** Ligne de 38 pleine largeur (règle 5) : titre à 14 de la gauche, contrôle à 14 de la droite, centrés verticalement. */
export function FreeLine({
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
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {titleIcon}
      </View>
      {children}
    </View>
  );
}

/** Titre Semi Bold 12 des cadres du tiroir, pour une ligne composée ailleurs (Autre résultat mesuré, carte des deux côtés). */
export function FreeTitle({ children }: { readonly children: string }) {
  return (
    <Text style={styles.title} numberOfLines={1}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  block: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: FREE_DRAWER_BORDER,
    borderRadius: RADIUS,
  },
  columns: {
    flexDirection: "row",
    gap: FREE_DRAWER_GAP,
  },
  frame: {
    flex: 1,
    height: FREE_FRAME_HEIGHT,
    paddingLeft: FREE_INSET - 1,
    paddingTop: 9,
  },
  frameControl: {
    position: "absolute",
    left: FREE_INSET - 1,
    right: FREE_INSET - 1,
    bottom: FREE_INSET - 1,
    height: CONTROL_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  line: {
    height: FREE_LINE_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: FREE_INSET - 1,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 5, flexShrink: 1 },
  title: {
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    // Hermann, 23/12/2026 : « Mets les textes de titres de champs à la même taille que Durée » — taille des options (13). [12 — remplacé.]
    fontSize: type.parametersText.fontSize,
    color: "#121217",
    flexShrink: 1,
  },
});
