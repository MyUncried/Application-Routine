import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "@/shared/ui/tokens";

export type ListTimelineView = "LIST" | "TIMELINE";

/**
 * D-641 (DSF §4 ; Hermann, 03/12/2026 : « Hermann attend les écrans tels que dessinés : aligne le contrôle sur le Figma ») — contrôle
 * « Liste | Déroulé » de la zone de contexte de la Composition, Figma `13733:24539` (liste condensée) et `13733:24547` (déroulés affichés) :
 * cadre 146 × 30, rayon 15 ; « Option sélectionnée » blanche 72 × 24 à (3, 3), rayon 12, sous « Liste » (Semi Bold 13, x 30) ; cercle de
 * bascule de 20 à (5, 5) portant le symbole 12 × 12 de l'état (liste condensée : trois traits ; déroulés affichés : trait, blocs, trait) ;
 * « Déroulé » en texte (Regular 13, x 85).
 *
 * `SegmentedControl` n'a aucune variante de cette géométrie (standard 42, « Paramètres », « en ligne » qui place la sélection à droite) :
 * habillage propre, même famille que `ListGridToggle` (bascule dessinée par des vues, aucune nouvelle icône). Toucher le cercle, la
 * pastille ou « Déroulé » alterne entre les deux états (« Liste » reste l'option sélectionnée à gauche, comme dans Figma).
 */
export function ListTimelineToggle({
  value,
  onChange,
  listLabel,
  timelineLabel,
  accessibilityLabel,
  testID,
}: {
  readonly value: ListTimelineView;
  readonly onChange: (view: ListTimelineView) => void;
  readonly listLabel: string;
  readonly timelineLabel: string;
  readonly accessibilityLabel: string;
  readonly testID: string;
}) {
  const timeline = value === "TIMELINE";
  const toggle = () => onChange(timeline ? "LIST" : "TIMELINE");
  return (
    <Pressable
      onPress={toggle}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: timeline }}
      accessibilityValue={{ text: timeline ? timelineLabel : listLabel }}
      hitSlop={{ top: 7, bottom: 7 }}
      style={styles.frame}
      testID={testID}
    >
      <View style={styles.selected} pointerEvents="none" testID={`${testID}-selected`}>
        <View style={styles.circle} testID={`${testID}-circle`}>
          {timeline ? (
            <View style={styles.symbol} testID={`${testID}-symbol-timeline`}>
              <View style={[styles.line, { top: 1, width: 10 }]} />
              <View style={[styles.block, { left: 1 }]} />
              <View style={[styles.block, { left: 6.5 }]} />
              <View style={[styles.line, { top: 9.5, width: 10 }]} />
            </View>
          ) : (
            <View style={styles.symbol} testID={`${testID}-symbol-list`}>
              {[2.25, 5.25, 8.25].map((top) => (
                <View key={top} style={[styles.line, { top, width: 9 }]} />
              ))}
            </View>
          )}
        </View>
        <Text style={styles.listLabel} numberOfLines={1}>
          {listLabel}
        </Text>
      </View>
      <Text style={styles.timelineLabel} numberOfLines={1} testID={`${testID}-timeline-label`}>
        {timelineLabel}
      </Text>
    </Pressable>
  );
}

export const LIST_TIMELINE_TOGGLE_SIZE = { width: 146, height: 30 } as const;

const styles = StyleSheet.create({
  frame: {
    width: LIST_TIMELINE_TOGGLE_SIZE.width,
    height: LIST_TIMELINE_TOGGLE_SIZE.height,
    borderRadius: LIST_TIMELINE_TOGGLE_SIZE.height / 2,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
  },
  selected: {
    position: "absolute",
    left: 3,
    top: 3,
    width: 72,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.background,
    flexDirection: "row",
    alignItems: "center",
  },
  circle: {
    marginLeft: 2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  symbol: {
    width: 12,
    height: 12,
  },
  line: {
    position: "absolute",
    left: 1,
    height: 1.5,
    borderRadius: 0.75,
    backgroundColor: colors.textPrimary,
  },
  block: {
    position: "absolute",
    top: 4,
    width: 4.5,
    height: 4,
    borderRadius: 1,
    backgroundColor: colors.textPrimary,
  },
  listLabel: {
    marginLeft: 5,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    fontSize: 13,
    lineHeight: 16,
    color: colors.textPrimary,
  },
  timelineLabel: {
    position: "absolute",
    left: 85,
    top: 7,
    fontFamily: "Inter_400Regular",
    fontWeight: "400",
    fontSize: 13,
    lineHeight: 16,
    color: colors.textSecondary,
  },
});
