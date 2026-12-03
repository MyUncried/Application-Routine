import { StyleSheet, Text, View } from "react-native";

import { formatPrimeDuration } from "@/domain/activities/durationFormat";
import { seriesRowsOf, type ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";
import { strings } from "@/shared/i18n";
import { colors, spacing } from "@/shared/ui/tokens";

/**
 * Écart 3 tranché par la session principale le 03/12/2026 (recadrage de Hermann : « Un écart entre l'écran et le code est du travail à
 * faire » ; Figma `13531:24738`) — barre de déroulé d'un exercice seul : un bloc par série, tel que prescrit (« 10 · 10 · 8 »), lu
 * directement dans la prescription existante (`seriesRowsOf`) ; aucun calcul de temps, aucune règle nouvelle. Affichée en mode
 * « Déroulé », comme la barre des formats.
 */
export function exerciseSeriesLabels(parameters: ExecutionParametersInput): readonly string[] {
  const t = strings.screens.composition.seriesStrip;
  return seriesRowsOf(parameters).map((row) => {
    if (row.target.kind === "NUMBER") return parameters.mode === "DURATION" ? formatPrimeDuration(row.target.value) : String(row.target.value);
    if (row.target.kind === "FAILURE") return t.failure;
    return t.unset;
  });
}

export function ExerciseSeriesStrip({ parameters, testID }: { readonly parameters: ExecutionParametersInput; readonly testID: string }) {
  const labels = exerciseSeriesLabels(parameters);
  if (labels.length === 0) return null;
  return (
    <View style={styles.strip} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" testID={testID}>
      {labels.map((label, index) => (
        <View key={index} style={styles.block} testID={`${testID}-block-${index}`}>
          <Text style={styles.label} numberOfLines={1}>
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: "row",
    gap: 3,
    paddingHorizontal: spacing[8],
    paddingVertical: spacing[6],
  },
  block: {
    flex: 1,
    height: 22,
    borderRadius: 3,
    backgroundColor: colors.selectionSurface,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontFamily: "Inter_400Regular",
    fontSize: 10,
    color: colors.textPrimary,
    opacity: 0.8,
  },
});
