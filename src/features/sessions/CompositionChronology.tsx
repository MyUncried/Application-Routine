import { memo, useMemo } from "react";
import { FlatList, StyleSheet, Text, View, type ListRenderItem, type StyleProp, type ViewStyle } from "react-native";

import { spokenDuration } from "@/domain/activities/durationFormat";
import type { SessionDraft } from "@/domain/sessions/SessionDraft";
import { EXEC_FONT } from "@/features/execution/executionFonts";
import { chronologyOf, compositionExecutablePlan, type ChronologyItem, type ChronologyTone } from "@/features/sessions/chronologyPresentation";
import { formatModelTint } from "@/features/sessions/FormatsWindow";
import { strings } from "@/shared/i18n";
import { colors, spacing } from "@/shared/ui/tokens";

/**
 * D-630 (03/12/2026 ; DSF § 8 ; Figma « Composition — Déroulé (chronologie de la séance) » `13818:24906`) — corps de la Composition
 * quand l'option Déroulé est sélectionnée : la chronologie de la séance, en lecture seule (aucun appui, glisser ni glissement
 * latéral), liste virtualisée. Contenu : `compositionChronology.ts` (plan exécutable existant). Aucune heure de début à gauche.
 *
 * Mesures Figma : marges latérales 24 ; titres de bloc 40 de haut, texte en bas (6), retrait 20, Inter Semi Bold 12 en capitales
 * (interlettrage 0,48), couleur du format ; lignes 40 de haut, rail de 20 portant une barre 4 × 24 (rayon 2), libellé 15 (série
 * Semi Bold, prescription Regular grise), durée à droite en Roboto Condensed 13 (Bold noir ; Regular gris pour les lignes grises).
 * Couleurs : formats (`formatModelTint(…).dark`, jeton existant D-646), circuit `colors.selection`, exercice standard et gris de la
 * maquette (aucun jeton existant).
 */
const FIGMA = {
  /** Exercice standard (Figma `13818:25150`, DSF § 8 : « à défaut `#5F9E8A` »). */
  exercise: "#5F9E8A",
  /** Barre des lignes grises (repos, récupérations…). */
  mutedBar: "#E4E4E8",
  /** Barre du compte à rebours (Figma `13818:25140`). */
  countdownBar: "#C9C9D1",
  /** Texte des lignes grises et durées grises. */
  mutedText: "#8A8A93",
  /** Prescription et titre d'un exercice à séries. */
  detail: "#5A5A63",
} as const;

export const CHRONOLOGY_ROW_HEIGHT = 40;

function toneColor(tone: ChronologyTone): string {
  switch (tone.kind) {
    case "FORMAT":
      return tone.light === true ? formatModelTint(tone.model).tint : formatModelTint(tone.model).dark;
    case "CIRCUIT":
      return colors.selection;
    case "EXERCISE":
      return FIGMA.exercise;
    case "CYCLE":
    case "MUTED":
      return FIGMA.detail;
    case "COUNTDOWN":
      return FIGMA.countdownBar;
    default: {
      const unreachable: never = tone;
      return unreachable;
    }
  }
}

const ChronologyLine = memo(function ChronologyLine({ item }: { readonly item: ChronologyItem }) {
  if (item.kind === "TITLE") {
    return (
      <View style={styles.title} accessibilityRole="header" testID={`composition-chronology-${item.key}`}>
        <Text style={[styles.titleText, { color: toneColor(item.tone) }]} numberOfLines={1}>
          {item.text}
        </Text>
      </View>
    );
  }
  const spoken = item.durationSeconds === null ? "" : `, ${item.duration?.startsWith("≈") === true ? `${strings.screens.composition.chronology.approximate} ` : ""}${spokenDuration(item.durationSeconds)}`;
  return (
    <View style={styles.row} accessible accessibilityLabel={`${item.lead}${item.detail}${spoken}`} testID={`composition-chronology-${item.key}`}>
      <View style={styles.rail}>
        <View style={[styles.bar, { backgroundColor: item.muted ? (item.tone.kind === "COUNTDOWN" ? FIGMA.countdownBar : FIGMA.mutedBar) : toneColor(item.tone) }]} />
      </View>
      <Text style={styles.label} numberOfLines={1}>
        <Text style={item.muted ? styles.mutedLabel : styles.lead}>{item.lead}</Text>
        {item.detail.length > 0 ? <Text style={styles.detail}>{item.detail}</Text> : null}
      </Text>
      {item.duration === null ? null : (
        <Text style={item.muted ? styles.mutedDuration : styles.duration} numberOfLines={1}>
          {item.duration}
        </Text>
      )}
    </View>
  );
});

const renderItem: ListRenderItem<ChronologyItem> = ({ item }) => <ChronologyLine item={item} />;
const keyOf = (item: ChronologyItem) => item.key;
const layoutOf = (_data: ArrayLike<ChronologyItem> | null | undefined, index: number) => ({ length: CHRONOLOGY_ROW_HEIGHT, offset: CHRONOLOGY_ROW_HEIGHT * index, index });

export function CompositionChronology({
  draft,
  contentStyle,
  testID = "composition-chronology",
}: {
  readonly draft: SessionDraft;
  /** Réserve basse de la zone d'action (« Enregistrer »). */
  readonly contentStyle?: StyleProp<ViewStyle>;
  readonly testID?: string;
}) {
  const items = useMemo(() => {
    const compiled = compositionExecutablePlan(draft);
    return compiled === null ? null : chronologyOf(compiled.plan, compiled.structure);
  }, [draft]);
  if (items === null) {
    const empty = !draft.exercises.some((exercise) => exercise.type === "EXERCISE");
    return (
      <View style={[styles.list, contentStyle]} testID={testID}>
        {empty ? null : (
          <Text style={styles.unavailable} testID={`${testID}-unavailable`}>
            {strings.screens.composition.chronology.unavailable}
          </Text>
        )}
      </View>
    );
  }
  return (
    <FlatList
      data={items}
      renderItem={renderItem}
      keyExtractor={keyOf}
      getItemLayout={layoutOf}
      style={styles.list}
      contentContainerStyle={[styles.content, contentStyle]}
      initialNumToRender={20}
      windowSize={7}
      removeClippedSubviews
      testID={testID}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing[24],
  },
  title: {
    height: CHRONOLOGY_ROW_HEIGHT,
    justifyContent: "flex-end",
    paddingBottom: 6,
    paddingLeft: 20,
  },
  titleText: {
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    fontSize: 12,
    letterSpacing: 0.48,
  },
  row: {
    height: CHRONOLOGY_ROW_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
  },
  rail: {
    width: 20,
    height: CHRONOLOGY_ROW_HEIGHT,
    justifyContent: "center",
  },
  bar: {
    width: 4,
    height: 24,
    borderRadius: 2,
  },
  label: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
  },
  lead: {
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    fontSize: 15,
    color: colors.textPrimary,
  },
  detail: {
    fontFamily: "Inter_400Regular",
    fontWeight: "400",
    fontSize: 15,
    color: FIGMA.detail,
  },
  mutedLabel: {
    fontFamily: "Inter_400Regular",
    fontWeight: "400",
    fontSize: 15,
    color: FIGMA.mutedText,
  },
  duration: {
    ...EXEC_FONT.bold,
    fontSize: 13,
    color: colors.textPrimary,
    marginLeft: spacing[8],
  },
  mutedDuration: {
    ...EXEC_FONT.book,
    fontSize: 13,
    color: FIGMA.mutedText,
    marginLeft: spacing[8],
  },
  unavailable: {
    fontFamily: "Inter_400Regular",
    fontWeight: "400",
    fontSize: 15,
    color: FIGMA.mutedText,
    paddingHorizontal: spacing[24],
    paddingTop: spacing[20],
  },
});
