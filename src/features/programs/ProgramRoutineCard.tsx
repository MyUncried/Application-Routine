import { StyleSheet, Text, View } from "react-native";

import { strings } from "@/shared/i18n";
import { colors, spacing, type } from "@/shared/ui/tokens";

/**
 * Carte de la routine sélectionnée dans la frise au jour (lot 4 ; D-633, CE-PROG-02-C *Routine sélectionnée*). Recette du 13/12/2026
 * (Hermann) : « le nom de la routine, puis un trait de séparation, puis la ligne "Planning : " et le texte de synthèse, puis un trait de
 * séparation, et la ligne suivante "Paliers : " et le texte du palier qui suit » ; nom à la taille de la ligne de routine de l'ancienne
 * liste ; « retirer "modifier" » : toucher la carte ouvre la planification et glisser à gauche propose « Retirer » (rangée glissante
 * fournie par l'écran). [Nom 16, « Modifier › », synthèse en phrase avec la liste des jours (PROG 18, C29) — remplacé.]
 */

const t = strings.programs.plan;

export function ProgramRoutineCard({ name, planning, levels }: { readonly name: string; readonly planning: string; readonly levels: string }) {
  return (
    <View style={styles.card} testID="program-routine-card">
      <Text style={styles.title} numberOfLines={2} testID="program-routine-card-name">
        {name}
      </Text>
      <View style={styles.separator} />
      <Text style={styles.line} testID="program-routine-card-summary">
        <Text style={styles.label}>{t.routineCard.planning}</Text>
        {planning}
      </Text>
      <View style={styles.separator} />
      <Text style={styles.line} testID="program-routine-card-levels">
        <Text style={styles.label}>{t.routineCard.levels}</Text>
        {levels}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.background, borderRadius: 12, paddingHorizontal: spacing[16], paddingVertical: spacing[12] },
  // Taille du nom de la ligne de routine de l'ancienne liste (JournalRoutineCard compacte, `type.listCardTitle`).
  title: { ...type.listCardTitle, color: colors.textPrimary },
  separator: { height: 1, backgroundColor: colors.border, marginVertical: spacing[8] },
  line: { ...type.supporting, fontSize: 14, color: colors.textSecondary },
  label: { color: colors.textPrimary },
});
