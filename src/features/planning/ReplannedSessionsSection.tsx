import { Fragment, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import type { LocalDate, LocalTime } from "@/domain/planning/Routine";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { SwipeActionsRow } from "@/features/activities/SwipeActionsRow";
import type { PendingReplacement } from "@/features/planning/PlanningService";
import type { WheelColumn } from "@/features/planning/PlanningWheelPopover";
import { PlanningWheel } from "@/features/planning/PlanningWheelPopover";
import { CALENDAR_ZONE_HEIGHT, PeriodDrawer, WHEEL_HEIGHT } from "@/features/programs/PeriodDrawer";
import { formatDayMonth, formatWeekdayDayMonth } from "@/features/programs/programPresentation";
import { strings } from "@/shared/i18n";
import { colors, spacing } from "@/shared/ui/tokens";

const t = strings.planning.form;

/**
 * D-721, demande de Hermann du 01/01/2027 (Figma « P-Planifier une séance — Séances replanifiées (proposition) ») : « Cadre « Séances
 * replanifiées » entre « Séance par créneau » et « Paliers », affiché s'il existe au moins une séance replanifiée non réalisée. Une ligne
 * par séance : « Remplace le <date prévue> » à gauche, date et heure à droite en bleu, touchables séparément comme la ligne Début
 * (calendrier déplié dans la ligne, roulette, pas de modale). Balayer la ligne vers la gauche (geste iOS) la supprime : le créneau
 * redevient manqué. »
 *
 * Lignes, valeurs, calendrier et roulette : ceux de la fenêtre Planifier (fournis par l'écran, comme la ligne Début) ; balayage : rangée
 * à actions glissées partagée (`SwipeActionsRow`, geste natif, règle unique du glisser-pour-options), une action « Supprimer ».
 * [Choix technique : chaque changement est enregistré aussitôt, la séance replanifiée étant une routine distincte de la routine
 * affichée — il vaut aussi dans une fenêtre en consultation seule (routine d'origine terminée), sans coche.]
 */
export type ReplannedRowStyles = {
  readonly section: StyleProp<ViewStyle>;
  readonly row: StyleProp<ViewStyle>;
  readonly rowLabel: StyleProp<TextStyle>;
  readonly rowValues: StyleProp<ViewStyle>;
  readonly title: StyleProp<TextStyle>;
};

type Open = { readonly id: string; readonly kind: "DATE" | "TIME" } | null;

export function ReplannedSessionsSection({
  replacements,
  minimum,
  rowStyles,
  separator,
  rowValue,
  calendar,
  timeColumnsFor,
  onMove,
  onDelete,
}: {
  readonly replacements: readonly PendingReplacement[];
  /** Première date possible (aujourd'hui). */
  readonly minimum: LocalDate;
  readonly rowStyles: ReplannedRowStyles;
  readonly separator: ReactNode;
  readonly rowValue: (text: string, open: boolean) => ReactNode;
  readonly calendar: (value: LocalDate, minimum: LocalDate, onPick: (date: LocalDate) => void, testID: string) => ReactNode;
  readonly timeColumnsFor: (time: LocalTime, onChange: (time: LocalTime) => void, testID: string) => WheelColumn[];
  readonly onMove: (routineId: string, date: LocalDate, time: LocalTime) => void;
  readonly onDelete: (routineId: string) => void;
}) {
  const [open, setOpen] = useState<Open>(null);
  const [revealed, setRevealed] = useState<string | null>(null);
  const toggle = (id: string, kind: "DATE" | "TIME") => setOpen((current) => (current?.id === id && current.kind === kind ? null : { id, kind }));
  if (replacements.length === 0) return null;
  return (
    <GestureHandlerRootView style={[rowStyles.section, styles.section]} testID="planning-replanned">
      <Text style={[rowStyles.title, styles.title]} testID="planning-replanned-title">
        {t.replannedTitle}
      </Text>
      {replacements.map((item, index) => {
        const slotDate = item.slot.occurrenceKey.slice(0, 10) as LocalDate;
        const replaces = fillTemplate(t.replannedReplaces, { date: formatDayMonth(slotDate) });
        const dateText = formatWeekdayDayMonth(item.date);
        const dateOpen = open?.id === item.routineId && open.kind === "DATE";
        const timeOpen = open?.id === item.routineId && open.kind === "TIME";
        return (
          <Fragment key={item.routineId}>
            {index > 0 ? separator : null}
            <SwipeActionsRow
              actions={[
                {
                  key: "delete",
                  label: t.replannedDelete,
                  backgroundColor: colors.danger,
                  onPress: () => {
                    setRevealed(null);
                    setOpen(null);
                    onDelete(item.routineId);
                  },
                },
              ]}
              revealed={revealed === item.routineId}
              onReveal={() => setRevealed(item.routineId)}
              onHide={() => setRevealed((current) => (current === item.routineId ? null : current))}
              // Seules la date et l'heure s'ouvrent ; ailleurs, l'appui est neutre.
              onPress={() => undefined}
              accessibilityLabel={replaces}
              extraAccessibilityActions={[
                { name: "date", label: fillTemplate(t.replannedDateAccessibility, { value: dateText }), onAction: () => toggle(item.routineId, "DATE") },
                { name: "time", label: fillTemplate(t.replannedTimeAccessibility, { value: item.time }), onAction: () => toggle(item.routineId, "TIME") },
              ]}
              actionsRadius={0}
              nativeGesture
              testID={`planning-replanned-row-${item.routineId}`}
            >
              <View style={[rowStyles.row, styles.row]}>
                <Text style={rowStyles.rowLabel} numberOfLines={1}>
                  {replaces}
                </Text>
                <View style={rowStyles.rowValues}>
                  <Pressable
                    onPress={() => toggle(item.routineId, "DATE")}
                    accessibilityRole="button"
                    accessibilityLabel={fillTemplate(t.replannedDateAccessibility, { value: dateText })}
                    accessibilityState={{ expanded: dateOpen }}
                    testID={`planning-replanned-date-${item.routineId}`}
                  >
                    {rowValue(dateText, dateOpen)}
                  </Pressable>
                  <Pressable
                    onPress={() => toggle(item.routineId, "TIME")}
                    accessibilityRole="button"
                    accessibilityLabel={fillTemplate(t.replannedTimeAccessibility, { value: item.time })}
                    accessibilityState={{ expanded: timeOpen }}
                    testID={`planning-replanned-time-${item.routineId}`}
                  >
                    {rowValue(item.time, timeOpen)}
                  </Pressable>
                </View>
              </View>
            </SwipeActionsRow>
            <PeriodDrawer open={dateOpen} height={CALENDAR_ZONE_HEIGHT} separator={separator} testID={`planning-replanned-date-drawer-${item.routineId}`}>
              {calendar(item.date, minimum, (date) => onMove(item.routineId, date, item.time), `planning-replanned-calendar-${item.routineId}`)}
            </PeriodDrawer>
            <PeriodDrawer open={timeOpen} height={WHEEL_HEIGHT} separator={separator} testID={`planning-replanned-time-drawer-${item.routineId}`}>
              <View style={styles.wheel}>
                <PlanningWheel
                  height={WHEEL_HEIGHT}
                  columns={timeColumnsFor(item.time, (time) => onMove(item.routineId, item.date, time), `planning-replanned-time-${item.routineId}`)}
                  android={null}
                />
              </View>
            </PeriodDrawer>
          </Fragment>
        );
      })}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  // Figma : titre à 12 du haut du cadre, lignes de 44.
  section: { paddingTop: spacing[12] },
  title: { paddingHorizontal: spacing[12], paddingBottom: spacing[4] },
  // La ligne glisse sur le fond du cadre : fond opaque de la même couleur.
  row: { backgroundColor: colors.surfaceSubtle },
  wheel: { height: WHEEL_HEIGHT, alignItems: "center", justifyContent: "center" },
});
