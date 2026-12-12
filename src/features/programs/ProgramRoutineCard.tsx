import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Line } from "react-native-svg";

import { strings } from "@/shared/i18n";
import { colors, spacing, type } from "@/shared/ui/tokens";

/**
 * Carte de la routine sélectionnée dans le plan (lot 4 ; D-633, CE-PROG-02-C *Routine sélectionnée* ; Figma PROG 18
 * `14171:25857`) : lecture seule, deux sections. Planification : nom, « Modifier › » vers la planification de la routine, synthèse
 * en phrase. Paliers : « Aucun » — la synthèse et « Modifier › » vers les paliers arrivent avec les paliers (lot 5). [Choix C29.]
 */

const t = strings.programs.plan;

function Chevron() {
  return (
    <Svg width={8} height={13}>
      <Line x1={1.5} y1={1.5} x2={6.5} y2={6.5} stroke={colors.primary} strokeWidth={2} strokeLinecap="round" />
      <Line x1={6.5} y1={6.5} x2={1.5} y2={11.5} stroke={colors.primary} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function ProgramRoutineCard({ name, summary, onEdit }: { readonly name: string; readonly summary: string; readonly onEdit: () => void }) {
  return (
    <View style={styles.card} testID="program-routine-card">
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={2}>
          {name}
        </Text>
        <Pressable onPress={onEdit} accessibilityRole="button" accessibilityLabel={`${t.edit}, ${name}`} hitSlop={spacing[8]} style={styles.edit} testID="program-routine-card-edit">
          <Text style={styles.editLabel}>{t.edit}</Text>
          <Chevron />
        </Pressable>
      </View>
      <Text style={styles.summary} testID="program-routine-card-summary">
        {summary}
      </Text>
      <View style={styles.separator} />
      <View style={styles.header}>
        <Text style={styles.title}>{t.levels}</Text>
      </View>
      <Text style={styles.summary} testID="program-routine-card-levels">
        {t.noLevels}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.background, borderRadius: 12, padding: spacing[16], gap: spacing[4] },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing[12], minHeight: 28 },
  title: { flex: 1, fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 16, color: colors.textPrimary },
  edit: { flexDirection: "row", alignItems: "center", gap: 6 },
  editLabel: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.primary },
  summary: { ...type.supporting, fontSize: 14, color: colors.textSecondary },
  separator: { height: 1, backgroundColor: colors.border, marginVertical: spacing[8] },
});
