import { useState } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import Svg, { Path } from "react-native-svg";

import { daysBetween, type LocalDate } from "@/domain/planning/Routine";
import { phaseTextTone } from "@/domain/programs/phaseThemes";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";
import { colors } from "@/shared/ui/tokens";

import { PhaseName } from "./PhaseName";
import { FRIEZE_DURATION_SIZE, FRIEZE_HEIGHT, FRIEZE_NAME_LETTER_SPACING, FRIEZE_NAME_SIZE, FRIEZE_TEXT_PADDING, friezeLayout, friezeTodayX, type FriezeCell } from "./cardFriezeLayout";
import { phaseDurationText } from "./programPresentation";
import type { ProgramSummaryPhase } from "./ProgramService";

/**
 * Frise des phases de la carte programme du catalogue (D-694, Figma PROG 7 12848:47040) : à la place de la ligne « N planifications
 * · N séances ». Triangle d'aujourd'hui sous la frise (programme en cours), pointe vers le haut, entrant à moitié dans le cadre ; légende
 * dès qu'un nom est tronqué ou masqué. Mise en page : `cardFriezeLayout.ts`.
 */

const t = strings.programs.catalogue;
/** Triangle d'aujourd'hui (Figma : 9 × 7, la moitié dans le cadre). */
const TODAY_WIDTH = 9;
const TODAY_HEIGHT = 7;
/** Textes sur une couleur claire (Figma : nom #333840, durée #4D525C) ; blanc sur les plus soutenues. */
const NAME_DARK = "#333840";
const DURATION_DARK = "#4D525C";
const LEGEND_TEXT = "#595E66";

export function ProgramCardFrieze({ programId, phases, today, inProgress }: { readonly programId: string; readonly phases: readonly ProgramSummaryPhase[]; readonly today: LocalDate; readonly inProgress: boolean }) {
  const [width, setWidth] = useState(0);
  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);
  const layout = width > 0 ? friezeLayout(phases, width, phaseDurationText) : null;
  const current = inProgress ? phases.find((phase) => phase.start <= today && daysBetween(phase.start, today) < phase.days) : undefined;
  const todayX = layout === null || current === undefined ? null : friezeTodayX(layout.cells, current.id, daysBetween(current.start, today));
  const description = phases.map((phase) => `${phase.name}, ${phaseDurationText(phase.days, false)}`).join(" ; ");
  return (
    <View testID={`program-card-${programId}-frieze`}>
      <View style={styles.frieze} onLayout={onLayout} testID={`program-card-${programId}-frieze-band`} accessible accessibilityLabel={fillTemplate(t.friezeAccessibility, { phases: description })}>
        {layout?.cells.map((cell) => <Cell key={cell.id} cell={cell} short={layout.short} testID={`program-card-${programId}-phase-${cell.id}`} />)}
      </View>
      {todayX === null ? null : (
        <View style={[styles.today, { left: todayX - TODAY_WIDTH / 2 }]} accessibilityLabel={t.todayAccessibility} testID={`program-card-${programId}-today`}>
          <Svg width={TODAY_WIDTH} height={TODAY_HEIGHT} viewBox="0 0 9 7">
            <Path d="M0 7H9L4.5 0L0 7Z" fill={colors.primary} />
          </Svg>
        </View>
      )}
      {layout?.legend === true ? (
        <View style={styles.legend} testID={`program-card-${programId}-legend`}>
          {phases.map((phase) => (
            <View key={phase.id} style={styles.legendItem} testID={`program-card-${programId}-legend-${phase.id}`}>
              <View style={[styles.legendDot, { backgroundColor: phase.color }]} />
              <Text style={styles.legendText}>{`${phase.name} ${phaseDurationText(phase.days, true)}`}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Cell({ cell, short, testID }: { readonly cell: FriezeCell; readonly short: boolean; readonly testID: string }) {
  const light = phaseTextTone(cell.color) === "LIGHT";
  return (
    <View style={[styles.cell, { left: cell.left, width: cell.width, backgroundColor: cell.color }]} testID={testID}>
      {cell.text === "HIDDEN" ? null : (
        <>
          <PhaseName name={cell.name} size={FRIEZE_NAME_SIZE} style={[styles.name, light ? styles.onDark : null]} numberOfLines={1} testID={`${testID}-name`} />
          <Text style={[styles.duration, light ? styles.onDark : null]} numberOfLines={1} testID={`${testID}-duration`}>
            {phaseDurationText(cell.days, short)}
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Figma : 12 sous la ligne de statut ; rayon 6 ; cadres séparés de 2.
  frieze: { marginTop: 12, height: FRIEZE_HEIGHT, borderRadius: 6, overflow: "hidden" },
  cell: { position: "absolute", top: 0, height: FRIEZE_HEIGHT, alignItems: "center", paddingHorizontal: FRIEZE_TEXT_PADDING, paddingTop: 10 },
  name: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: FRIEZE_NAME_SIZE, lineHeight: 12, letterSpacing: FRIEZE_NAME_LETTER_SPACING, color: NAME_DARK, maxWidth: "100%" },
  duration: { marginTop: 1, fontFamily: "Inter_400Regular", fontSize: FRIEZE_DURATION_SIZE, lineHeight: 11, color: DURATION_DARK, maxWidth: "100%" },
  onDark: { color: "#FFFFFF" },
  today: { position: "absolute", top: 12 + FRIEZE_HEIGHT - TODAY_HEIGHT / 2 },
  // Figma : 10 sous la frise ; lignes de 19 ; pastille 8, texte 11.
  legend: { marginTop: 10, flexDirection: "row", flexWrap: "wrap", columnGap: 14, rowGap: 6 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4, borderWidth: 0.5, borderColor: "rgba(0, 0, 0, 0.2)" },
  legendText: { fontFamily: "Inter_400Regular", fontSize: 11, lineHeight: 13, color: LEGEND_TEXT },
});
