import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { daysBetween, type LocalDate } from "@/domain/planning/Routine";
import { phaseTextTone } from "@/domain/programs/phaseThemes";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";
import { colors } from "@/shared/ui/tokens";

import { friezeTodayX } from "./cardFriezeLayout";
import {
  CATALOGUE_FRIEZE_BAR_HEIGHT,
  CATALOGUE_FRIEZE_DURATION_SIZE,
  CATALOGUE_FRIEZE_NAME_SIZE,
  CATALOGUE_FRIEZE_SMALL_SIZE,
  CATALOGUE_FRIEZE_TEXT_LEFT,
  catalogueFriezeLayout,
} from "./catalogueFriezeLayout";
import { smallCapsParts } from "./PhaseName";
import { phaseDurationMark, phaseDurationText } from "./programPresentation";
import type { ProgramSummaryPhase } from "./ProgramService";

/**
 * Frise des phases de la carte du catalogue (Figma PROG 7f `15819:29032`) ; mise en page : `catalogueFriezeLayout.ts`. Textes de taille
 * fixe : la place des noms est calculée. VoiceOver lit toutes les phases, nommées ou non.
 */

const t = strings.programs.catalogue;
const TODAY_WIDTH = 9;
const TODAY_HEIGHT = 7;
const NAME_LINE = 15;
/** Haut des bandes : 3 sous la ligne des noms (Figma : 14 sous le haut des noms de 9). */
const BAR_TOP = NAME_LINE + 3;
const DURATION_LINE = 14;
const TEXT_DARK = "#333840";

type Props = {
  readonly programId: string;
  readonly phases: readonly ProgramSummaryPhase[];
  readonly today: LocalDate;
  readonly inProgress: boolean;
  /** Hauteur des bandes ; absente : celle de la carte de la liste (inchangée). Carrousel des programmes actifs : plus haute (recette du 24/12/2026). */
  readonly barHeight?: number;
};

export function ProgramCatalogueFrieze({ programId, phases, today, inProgress, barHeight }: Props) {
  const custom = barHeight === undefined ? null : { frieze: { height: BAR_TOP + barHeight }, bar: { height: barHeight }, today: { top: BAR_TOP + barHeight + 4 - TODAY_HEIGHT } };
  const [width, setWidth] = useState(0);
  const cells = width > 0 ? catalogueFriezeLayout(phases, width, phaseDurationMark) : [];
  const current = inProgress ? phases.find((phase) => phase.start <= today && daysBetween(phase.start, today) < phase.days) : undefined;
  const todayX = current === undefined ? null : friezeTodayX(cells.map((cell) => ({ ...cell, text: "FULL" as const })), current.id, daysBetween(current.start, today));
  const description = phases.map((phase) => `${phase.name}, ${phaseDurationText(phase.days, false)}`).join(" ; ");
  const id = `program-card-${programId}`;
  return (
    <View
      style={[styles.frieze, custom?.frieze]}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessible
      accessibilityLabel={fillTemplate(t.friezeAccessibility, { phases: description })}
      testID={`${id}-frieze`}
    >
      {cells.map((cell) => {
        const { initial, rest } = smallCapsParts(cell.name);
        return (
          <View key={cell.id} style={StyleSheet.absoluteFill} pointerEvents="none">
            {cell.showName ? (
              <Text maxFontSizeMultiplier={1} style={[styles.name, { left: cell.left, maxWidth: width - cell.left }]} numberOfLines={1} testID={`${id}-phase-${cell.id}-name`}>
                {initial}
                <Text style={styles.nameSmall}>{rest}</Text>
              </Text>
            ) : null}
            <View style={[styles.bar, custom?.bar, { left: cell.left, width: cell.width, backgroundColor: cell.color }]} testID={`${id}-phase-${cell.id}`}>
              {cell.showDuration ? (
                <Text maxFontSizeMultiplier={1} style={[styles.duration, phaseTextTone(cell.color) === "LIGHT" ? styles.onDark : null]} numberOfLines={1} testID={`${id}-phase-${cell.id}-duration`}>
                  {phaseDurationMark(cell.days)}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
      {todayX === null ? null : (
        <View style={[styles.today, custom?.today, { left: todayX - TODAY_WIDTH / 2 }]} testID={`${id}-today`}>
          <Svg width={TODAY_WIDTH} height={TODAY_HEIGHT} viewBox="0 0 9 7">
            <Path d="M0 7H9L4.5 0L0 7Z" fill={colors.primary} />
          </Svg>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frieze: { height: BAR_TOP + CATALOGUE_FRIEZE_BAR_HEIGHT },
  name: { position: "absolute", top: 0, fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: CATALOGUE_FRIEZE_NAME_SIZE, lineHeight: NAME_LINE, color: TEXT_DARK },
  nameSmall: { fontSize: CATALOGUE_FRIEZE_SMALL_SIZE },
  bar: { position: "absolute", top: BAR_TOP, height: CATALOGUE_FRIEZE_BAR_HEIGHT, borderRadius: 3, paddingLeft: CATALOGUE_FRIEZE_TEXT_LEFT, justifyContent: "center", overflow: "hidden" },
  duration: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: CATALOGUE_FRIEZE_DURATION_SIZE, lineHeight: DURATION_LINE, color: TEXT_DARK },
  onDark: { color: "#FFFFFF" },
  // Figma : pointe 4 sous le bas des bandes.
  today: { position: "absolute", top: BAR_TOP + CATALOGUE_FRIEZE_BAR_HEIGHT + 4 - TODAY_HEIGHT },
});
