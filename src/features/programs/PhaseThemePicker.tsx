import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { PHASE_THEME_COLORS, PHASE_THEMES, type PhaseTheme } from "@/domain/programs/phaseThemes";
import { strings } from "@/shared/i18n";
import { colors, spacing } from "@/shared/ui/tokens";

/**
 * Choix du thème de couleurs des phases (D-694, Figma PROG 13e 14687:26238) : dernière ligne de la carte de période, « Thème de
 * couleurs », valeur = les six pastilles du thème choisi, sans son nom ; déployée, la liste des 9 thèmes, chacun avec son nom et ses six
 * couleurs ; thème choisi en bleu, coche bleue à droite ; toucher un thème l'applique.
 */

const t = strings.programs.phaseThemes;

/** Hauteur d'une ligne de thème (Figma : pas de 36). */
export const PHASE_THEME_ROW_HEIGHT = 36;
/** Hauteur de la liste déployée : 9 lignes et la marge du haut et du bas (Figma : première ligne 14 sous le séparateur). */
export const PHASE_THEME_LIST_HEIGHT = PHASE_THEMES.length * PHASE_THEME_ROW_HEIGHT + 2 * 8;

export function themeName(theme: PhaseTheme): string {
  return t.names[theme];
}

/** Valeur de la ligne : six pastilles de 10, espacées de 4 (Figma). */
export function PhaseThemeDots({ theme, testID }: { readonly theme: PhaseTheme; readonly testID?: string }) {
  return (
    <View style={styles.dots} testID={testID}>
      {PHASE_THEME_COLORS[theme].map((color, index) => (
        <View key={index} style={[styles.dot, { backgroundColor: color }]} testID={testID === undefined ? undefined : `${testID}-${index}`} />
      ))}
    </View>
  );
}

export function PhaseThemeList({ value, onChange }: { readonly value: PhaseTheme; readonly onChange: (theme: PhaseTheme) => void }) {
  return (
    <View style={styles.list} testID="program-period-theme-list">
      {PHASE_THEMES.map((theme) => {
        const selected = theme === value;
        return (
          <Pressable
            key={theme}
            onPress={() => onChange(theme)}
            accessibilityRole="button"
            accessibilityLabel={themeName(theme)}
            accessibilityState={{ selected }}
            style={styles.row}
            testID={`program-period-theme-${theme}`}
          >
            <Text style={[styles.name, selected ? styles.nameSelected : null]} numberOfLines={1}>
              {themeName(theme)}
            </Text>
            <View style={styles.swatches}>
              {PHASE_THEME_COLORS[theme].map((color, index) => (
                <View key={index} style={[styles.swatch, { backgroundColor: color }]} />
              ))}
            </View>
            <View style={styles.check}>
              {selected ? (
                <Svg width={14} height={11} viewBox="0 0 14 11" fill="none" testID={`program-period-theme-${theme}-check`}>
                  <Path d="M1 6.00001L5 10L13 1.00001" stroke={colors.primary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: "row", gap: 4 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  list: { paddingVertical: 8 },
  row: { height: PHASE_THEME_ROW_HEIGHT, flexDirection: "row", alignItems: "center", paddingHorizontal: spacing[16] },
  // Nom 15 ; pastilles à 106 du début du nom (Figma : nom à 24, couleurs à 130).
  name: { width: 106, fontFamily: "Inter_400Regular", fontSize: 15, color: colors.textPrimary },
  nameSelected: { fontFamily: "Inter_600SemiBold", fontWeight: "600", color: colors.primary },
  swatches: { flexDirection: "row", gap: 4 },
  swatch: { width: 20, height: 20, borderRadius: 5, borderWidth: 0.5, borderColor: "#D9DBE3" },
  check: { flex: 1, alignItems: "flex-end", justifyContent: "center" },
});
