import { Pressable, StyleSheet, Text, View } from "react-native";

import { WEEKDAYS, type Weekday } from "@/domain/planning/Routine";
import { strings } from "@/shared/i18n";
import { colors, spacing, type } from "@/shared/ui/tokens";

import { toggleWeekday } from "./planningDraft";

/**
 * Pastilles L M M J V S D de la planification (D-697 ; chapitre 10, recette du 17/11/2026 d3 : le dernier jour coché ne se décoche pas).
 * Extraites de « Planifier une séance » pour la ligne Jours des paliers (D-713, Hermann, 21/12/2026 : « la ligne de sélection des jours
 * (pastilles L M M J V S D de la planification) »), rendu et comportement inchangés.
 */
export function WeekdayPills({
  selected,
  onChange,
  testID,
  dayTestID,
}: {
  readonly selected: readonly Weekday[];
  readonly onChange: (weekdays: Weekday[]) => void;
  readonly testID: string;
  readonly dayTestID: (day: Weekday) => string;
}) {
  return (
    <View style={styles.weekdays} testID={testID}>
      {WEEKDAYS.map((day: Weekday) => {
        const on = selected.includes(day);
        return (
          <Pressable
            key={day}
            onPress={() => onChange(toggleWeekday(selected, day))}
            accessibilityRole="checkbox"
            accessibilityLabel={strings.planning.weekdayNames[day - 1]}
            accessibilityState={{ checked: on }}
            style={[styles.weekday, on ? styles.weekdaySelected : null]}
            testID={dayTestID(day)}
          >
            <Text style={[styles.weekdayLabel, on ? styles.weekdayLabelSelected : null]}>{strings.planning.weekdayLetters[day - 1]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // D-697 : pastilles L M M J V S D dans la ligne Jours. [Rangée pleine largeur sous la phrase (D-520) — remplacée.]
  weekdays: { flexDirection: "row", gap: spacing[4] },
  weekday: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.border,
    borderWidth: 1,
    borderColor: colors.cardsBorder,
  },
  weekdaySelected: { backgroundColor: colors.selection, borderColor: colors.selection },
  weekdayLabel: { ...type.label, color: colors.textSecondary },
  weekdayLabelSelected: { color: colors.background },
});
