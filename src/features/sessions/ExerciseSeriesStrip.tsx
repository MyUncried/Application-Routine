import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { formatPrimeDuration } from "@/domain/activities/durationFormat";
import { seriesRowsOf, type ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";
import { strings } from "@/shared/i18n";
import { formatReadableDistance } from "@/shared/i18n/format";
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
    if (row.target.kind === "NUMBER") {
      // Changement validé par Hermann le 08/12/2026 : frise dans l'unité la plus lisible du système du Profil.
      if (parameters.mode === "DISTANCE" && parameters.distance !== undefined) return formatReadableDistance(row.target.value);
      return parameters.mode === "DURATION" ? formatPrimeDuration(row.target.value) : String(row.target.value);
    }
    if (row.target.kind === "FAILURE") return t.failure;
    return t.unset;
  });
}

/**
 * Hermann, 03/12/2026 : « Exercice libre : carte repliée : elle doit englober le déroulé, la couleur de fond de la carte et du déroulé est
 * a aligner avec le format » — dans la carte, la zone du déroulé (`containerStyle`, fond `light` de l'exercice libre) et ses blocs
 * (`blockColor`, nuance du premier mouvement du déroulé des formats) sont fournis par la carte. Absents : rendu inchangé.
 */
export function ExerciseSeriesStrip({
  parameters,
  testID,
  blockColor,
  containerStyle,
}: {
  readonly parameters: ExecutionParametersInput;
  readonly testID: string;
  readonly blockColor?: string;
  readonly containerStyle?: StyleProp<ViewStyle>;
}) {
  const labels = exerciseSeriesLabels(parameters);
  if (labels.length === 0) return null;
  return (
    <View style={[styles.strip, containerStyle]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" testID={testID}>
      {labels.map((label, index) => (
        <View key={index} style={[styles.block, blockColor !== undefined ? { backgroundColor: blockColor } : null]} testID={`${testID}-block-${index}`}>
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
