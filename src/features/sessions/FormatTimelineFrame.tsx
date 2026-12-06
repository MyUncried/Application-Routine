import { useMemo } from "react";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { formatPrimeDuration } from "@/domain/activities/durationFormat";
import { buildModelElements, isFormatModelKey, modelDuration } from "@/domain/sessions/formatModels";
import { modelStateOfCircuit } from "@/domain/sessions/formatReedit";
import { modelTimeline, type Timeline, type TimelineBlock } from "@/domain/sessions/formatTimeline";
import type { SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { StructureCircuit } from "@/domain/sessions/structure";
import { formatModelColors } from "@/features/sessions/FormatsWindow";
import { strings } from "@/shared/i18n";

/**
 * Illustration du Déroulé d'un format (PRE-9 C.3, référence Formats §15, CE-FMT-02), extraite le 03/12/2026 de
 * `FormatModelScreen.tsx` sans aucun changement de rendu (mêmes constantes, mêmes styles, même arbre) pour être partagée avec la
 * Composition (D-641, réponse de Hermann du 03/12/2026 : contrôle Liste | Déroulé, illustrations de déroulé sur les cartes de format).
 */

const PANEL = "#F9FAFC";
const LABEL = "#141414";
export const RECOVERY_BLOCK = "#D9DBE0";
export const BUY_IN_BLOCK = "#7984C7";

/** Nuance d'un mouvement dans le Déroulé : la bande du modèle, éclaircie pour les suivants (§15 règle 4). */
export function movementShade(band: string, index: number): string {
  const amount = Math.min(0.6, index * 0.32);
  const hex = band.replace("#", "");
  const channel = (at: number) => parseInt(hex.slice(at, at + 2), 16);
  const mix = (value: number) => Math.round(value + (255 - value) * amount);
  // Bande foncie pour le premier mouvement (contraste sur le cadre clair).
  const darken = (value: number) => Math.round(value * 0.9);
  const [r, g, b] = [channel(0), channel(2), channel(4)].map((value) => (index === 0 ? darken(value) : mix(darken(value))));
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Blocs regroupés par intervalle commun (EMOM / Death by « dans chaque intervalle », Figma `8624:30392`) —
 * recette iPhone n° 3 du 02/11/2026 (f3-emom, Hermann : « Illustration du déroulé "Dans chaque intervalle"
 * incorrect (un seul cadre pour deux mouvements) ») : les blocs des mouvements d'un même intervalle sont
 * accolés dans un cadre unique ; les intervalles sont séparés. « … » reste isolé.
 */
function groupedBlocks(blocks: readonly TimelineBlock[], size: number): (TimelineBlock | readonly TimelineBlock[])[] {
  const result: (TimelineBlock | readonly TimelineBlock[])[] = [];
  let group: TimelineBlock[] = [];
  for (const block of blocks) {
    if (block.kind !== "WORK") {
      if (group.length > 0) result.push(group);
      group = [];
      result.push(block);
      continue;
    }
    group.push(block);
    if (group.length === size) {
      result.push(group);
      group = [];
    }
  }
  if (group.length > 0) result.push(group);
  return result;
}

export function TimelineFrame({
  timeline,
  endLabel,
  band,
  names,
  testID,
  containerStyle,
  marks = true,
}: {
  timeline: Timeline;
  endLabel: string;
  band: string;
  names: readonly string[];
  testID: string;
  /** 03/12/2026 (D-641) : marges du cadre dans la Composition ; absent : rendu de la page du format, inchangé. */
  containerStyle?: StyleProp<ViewStyle>;
  /** Audit Figma du 07/12/2026 (13531:24258) : frise de la Composition sans la rangée de repères « 0 … durée » ; page du format inchangée. */
  marks?: boolean;
}) {
  const height = 22;
  const buyInMovements = new Set(timeline.blocks.flatMap((block) => (block.kind === "WORK" && block.buyIn === true && block.movement !== null ? [block.movement] : [])));
  const renderBlock = (block: TimelineBlock, index: number, inGroup = false) => {
    if (block.kind === "ELLIPSIS") {
      return (
        <Text key={index} style={styles.timelineEllipsis}>
          …
        </Text>
      );
    }
    if (block.kind === "REST") {
      return <View key={index} style={[styles.timelineBlock, { flex: block.weight, height, backgroundColor: RECOVERY_BLOCK }]} />;
    }
    const color = block.buyIn === true ? BUY_IN_BLOCK : movementShade(band, block.movement ?? 0);
    return (
      <View key={index} style={[styles.timelineBlock, inGroup ? styles.timelineBlockInGroup : null, { flex: block.weight, height: Math.max(8, height * block.height), backgroundColor: color }]}>
        {block.label !== null ? (
          <Text style={[styles.timelineLabel, block.buyIn === true ? styles.timelineLabelOnDark : null]} numberOfLines={1}>
            {block.label}
          </Text>
        ) : null}
      </View>
    );
  };
  return (
    <View style={[styles.timeline, containerStyle]} testID={testID}>
      <View style={[styles.timelineBlocks, timeline.continuous === true ? styles.timelineContinuous : null]} testID={timeline.continuous === true ? `${testID}-continuous` : undefined}>
        {timeline.grouped === true && names.length > 1
          ? groupedBlocks(timeline.blocks, names.length).map((item, index) =>
              Array.isArray(item) ? (
                <View
                  key={index}
                  style={[styles.timelineGroup, { flex: (item as readonly TimelineBlock[]).reduce((sum, block) => sum + (block.kind === "ELLIPSIS" ? 0 : block.weight), 0) }]}
                  testID={`${testID}-group-${index}`}
                >
                  {(item as readonly TimelineBlock[]).map((block, at) => renderBlock(block, at, true))}
                </View>
              ) : (
                renderBlock(item as TimelineBlock, index)
              ),
            )
          : timeline.blocks.map((block, index) => renderBlock(block, index))}
      </View>
      {marks ? (
        <View style={styles.timelineMarks}>
          <Text style={styles.timelineMark}>0</Text>
          <Text style={styles.timelineMark} testID={`${testID}-end`}>
            {endLabel}
          </Text>
        </View>
      ) : null}
      {names.length > 1 || timeline.legendRecovery ? (
        <View style={styles.legend}>
          {names.map((name, index) => (
            <View key={`${name}-${index}`} style={styles.legendItem}>
              {/* Recette du 16/11/2026 (Hermann : « Déroulé (tous formats concernes) : la couleur du cadre de la légende buy In / buy out ne
                  correspond pas a celle du cadre de l'illustration ») : la pastille reprend la couleur des cadres de ce mouvement.
                  [Nuance de rang pour tout mouvement — remplacé.] */}
              <View
                style={[styles.legendSwatch, { backgroundColor: buyInMovements.has(index) ? BUY_IN_BLOCK : movementShade(band, index) }]}
                testID={`${testID}-legend-${index}`}
              />
              <Text style={styles.legendText} numberOfLines={1}>
                {name}
              </Text>
            </View>
          ))}
          {timeline.legendRecovery ? (
            <View style={styles.legendItem}>
              <View style={[styles.legendSwatch, { backgroundColor: RECOVERY_BLOCK }]} />
              <Text style={styles.legendText}>{strings.screens.formatModel.recovery}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/**
 * D-641 (DSF §4 ; réponse de Hermann du 03/12/2026, « Retire l'accès à l'étiquette pour l'instant » : le contrôle Liste | Déroulé prend sa
 * place) : Déroulé d'un Circuit issu d'un format, affiché sur sa carte en mode « Déroulé ». Calcul existant, sans seconde règle : réponses
 * reconstruites depuis l'état actuel du Circuit (`modelStateOfCircuit`, « Modifier le format ») puis `modelTimeline`, comme le
 * récapitulatif. Rien n'est affiché pour un Circuit sans modèle d'origine (Circuit composé à la main, Circuit porteur ancien, exercice
 * formaté seul) : le déroulé ne se calcule que depuis un modèle ; ni pour un état que la reconstruction refuse.
 */
export function CircuitFormatTimeline({ circuit, testID, containerStyle }: { circuit: StructureCircuit<SessionDraftExercise>; testID: string; containerStyle?: StyleProp<ViewStyle> }) {
  const computed = useMemo(() => {
    const model = circuit.originModel ?? null;
    if (model === null || !isFormatModelKey(model) || circuit.exercises.length === 0) return null;
    try {
      const state = modelStateOfCircuit(model, circuit);
      const timeline = modelTimeline(model, state.answers, state.movements);
      const t = strings.screens.formatModel;
      const duration = modelDuration(buildModelElements(model, state.answers, state.movements, () => "preview"));
      const durationText = duration === null ? t.dash : `${duration.kind === "lowerBound" ? strings.shared.durationNature.lowerBoundPrefix : ""}${formatPrimeDuration(Number.isFinite(duration.seconds) ? Math.max(0, Math.round(duration.seconds)) : 0)}`;
      const endLabel = timeline.end.kind === "UNTIL_FAILURE" ? t.untilFailure : timeline.end.kind === "MEASURED" ? t.measured : durationText;
      return { timeline, endLabel, band: formatModelColors(model).band, names: state.movements.map((movement) => movement.exercise.name) };
    } catch {
      return null;
    }
  }, [circuit]);
  if (computed === null) return null;
  return <TimelineFrame timeline={computed.timeline} endLabel={computed.endLabel} band={computed.band} names={computed.names} testID={testID} containerStyle={containerStyle} marks={false} />;
}

const styles = StyleSheet.create({
  timeline: { marginHorizontal: 16, borderRadius: 16, backgroundColor: PANEL, paddingHorizontal: 16, paddingVertical: 8, gap: 4 },
  timelineBlocks: { flexDirection: "row", alignItems: "flex-end", gap: 3, height: 22 },
  // MAJ 04/11 §6 bis 1 : bloc continu, courts séparateurs (1 px) contenus dans la barre.
  timelineContinuous: { gap: 1, borderRadius: 3, overflow: "hidden" },
  timelineBlock: { minWidth: 4, borderRadius: 3, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  timelineGroup: { flexDirection: "row", alignItems: "flex-end", borderRadius: 3, overflow: "hidden" },
  timelineBlockInGroup: { borderRadius: 0, minWidth: 2 },
  timelineLabel: { fontFamily: "Inter_400Regular", fontSize: 10, color: LABEL, opacity: 0.8 },
  timelineLabelOnDark: { color: "#FFFFFF", opacity: 1 },
  timelineEllipsis: { fontSize: 10, color: LABEL, paddingHorizontal: 2, alignSelf: "center" },
  timelineMarks: { flexDirection: "row", justifyContent: "space-between" },
  timelineMark: { fontFamily: "Inter_400Regular", fontSize: 11, color: LABEL, opacity: 0.6 },
  // Déroulé (spécification de Hermann du 08/11/2026, A §5) : légende de 18 avec 2 de marge haute, pastille + 6 + nom en Inter Regular
  // 13, 16 entre deux éléments. [Écart de 14 et nom en 12 — remplacés le 08/11/2026.]
  legend: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 4, marginTop: 2 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendSwatch: { width: 10, height: 10, borderRadius: 2 },
  // Hermann, 03/12/2026 (affichage) : « réduis la taille de police du texte de la légende, il doit être égal à la taille du texte
  // « mouvement » du tableau des mouvements » — 12/15 comme `headText` de `FormatTables` [13/16 auparavant].
  // Hermann, 03/12/2026 : « Réduis encore la taille du texte de la légende » — 11/14 [12/15 auparavant].
  legendText: { fontFamily: "Inter_400Regular", fontSize: 11, lineHeight: 14, color: LABEL },
});
