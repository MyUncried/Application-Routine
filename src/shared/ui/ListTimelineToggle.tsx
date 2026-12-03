import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, dimensions } from "@/shared/ui/tokens";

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
 *
 * Taille (D-621, précision du 03/12/2026 ; DSF §4 « Taille » ; constat iPhone : le contrôle n'est pas assez haut, il doit avoir la
 * hauteur des boutons d'action ronds) : hauteur = `dimensions.backAction.visualCircle` (38), largeur 160, rayon = moitié de la hauteur ;
 * pastille 82 × (hauteur − 6) à 3 du bord ; cercle de bascule 28 à 2 de la pastille ; symbole 16 × 16 ; libellés Inter 14 ; écarts 5
 * (cercle → « Liste »), 10 (pastille → « Déroulé »), marge droite 13. [Remplace 146 × 30, pastille 72 × 24, cercle 20, symbole 12,
 * libellés 13 — géométrie du 03/12/2026 (matin).]
 */
export function ListTimelineToggle({
  value,
  onChange,
  chronology = false,
  onChangeChronology,
  listLabel,
  timelineLabel,
  accessibilityLabel,
  condensedLabel,
  illustratedLabel,
  listHint,
  chronologyHint,
  testID,
}: {
  /** Etat de la Liste : liste condensée (`LIST`) ou avec illustrations (`TIMELINE`), conservé pendant le Déroulé. */
  readonly value: ListTimelineView;
  readonly onChange: (view: ListTimelineView) => void;
  /** D-630 : option Déroulé sélectionnée (chronologie de la séance). */
  readonly chronology?: boolean;
  readonly onChangeChronology?: (chronology: boolean) => void;
  readonly listLabel: string;
  readonly timelineLabel: string;
  readonly accessibilityLabel: string;
  readonly condensedLabel?: string;
  readonly illustratedLabel?: string;
  readonly listHint?: string;
  readonly chronologyHint?: string;
  readonly testID: string;
}) {
  const timeline = value === "TIMELINE";
  // D-630 (DSF § 8) : deux options. Liste sélectionnée : toucher Liste alterne liste condensée / illustrations (symbole) ; Déroulé
  // sélectionné : toucher Liste revient à la Liste dans son dernier état. Toucher Déroulé sélectionne la chronologie.
  const pressList = () => (chronology ? onChangeChronology?.(false) : onChange(timeline ? "LIST" : "TIMELINE"));
  const pressChronology = () => {
    if (!chronology) onChangeChronology?.(true);
  };
  return (
    <View accessibilityLabel={accessibilityLabel} style={styles.frame} testID={testID}>
      <View
        style={[styles.selected, chronology ? styles.selectedRight : null]}
        pointerEvents="none"
        testID={`${testID}-selected`}
      />
      <Pressable
        onPress={pressList}
        accessibilityRole="button"
        accessibilityLabel={listLabel}
        accessibilityState={{ selected: !chronology }}
        {...(!chronology && condensedLabel !== undefined && illustratedLabel !== undefined ? { accessibilityValue: { text: timeline ? illustratedLabel : condensedLabel } } : {})}
        {...(listHint !== undefined && !chronology ? { accessibilityHint: listHint } : {})}
        hitSlop={{ top: TOUCH_SLOP, bottom: TOUCH_SLOP }}
        style={[styles.listZone, chronology ? styles.listZoneChronology : null]}
        testID={`${testID}-list`}
      >
        {chronology ? null : (
          <View style={styles.circle} testID={`${testID}-circle`}>
            {timeline ? (
              <View style={styles.symbol} testID={`${testID}-symbol-timeline`}>
                <View style={[styles.line, { top: sym(1), width: sym(10) }]} />
                <View style={[styles.block, { left: sym(1) }]} />
                <View style={[styles.block, { left: sym(6.5) }]} />
                <View style={[styles.line, { top: sym(9.5), width: sym(10) }]} />
              </View>
            ) : (
              <View style={styles.symbol} testID={`${testID}-symbol-list`}>
                {[2.25, 5.25, 8.25].map((top) => (
                  <View key={top} style={[styles.line, { top: sym(top), width: sym(9) }]} />
                ))}
              </View>
            )}
          </View>
        )}
        <Text style={[styles.listLabel, chronology ? styles.labelCentered : null]} numberOfLines={1} testID={`${testID}-list-label`}>
          {listLabel}
        </Text>
      </Pressable>
      <Pressable
        onPress={pressChronology}
        accessibilityRole="button"
        accessibilityLabel={timelineLabel}
        accessibilityState={{ selected: chronology }}
        {...(chronologyHint !== undefined && !chronology ? { accessibilityHint: chronologyHint } : {})}
        hitSlop={{ top: TOUCH_SLOP, bottom: TOUCH_SLOP }}
        style={[styles.chronologyZone, chronology ? styles.chronologyZoneSelected : null]}
        testID={`${testID}-chronology`}
      >
        <Text style={[styles.timelineLabel, chronology ? styles.timelineLabelSelected : null]} numberOfLines={1} testID={`${testID}-timeline-label`}>
          {timelineLabel}
        </Text>
      </Pressable>
    </View>
  );
}

// [Taille du 03/12/2026 (matin) : 146 × 30 — remplacée le 03/12/2026 (D-621, précision « taille ») par la hauteur des boutons ronds.]
const HEIGHT = dimensions.backAction.visualCircle;
const INSET = 3;
const SELECTED = { width: 82, height: HEIGHT - 2 * INSET } as const;
const CIRCLE = 28;
const SYMBOL = 16;
/** Symboles dessinés sur la grille de 12 d'origine, mis à l'échelle du symbole 16 × 16. */
const sym = (value: number) => (value * SYMBOL) / 12;
const LABEL = { fontSize: 14, lineHeight: 17 } as const;
/** Zone tactile d'au moins 44 de haut. */
const TOUCH_SLOP = Math.max(0, (44 - HEIGHT) / 2);

export const LIST_TIMELINE_TOGGLE_SIZE = { width: 160, height: HEIGHT } as const;
export const LIST_TIMELINE_TOGGLE_GEOMETRY = { inset: INSET, selected: SELECTED, circle: CIRCLE, symbol: SYMBOL, labelFontSize: LABEL.fontSize } as const;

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
    left: INSET,
    top: INSET,
    width: SELECTED.width,
    height: SELECTED.height,
    borderRadius: SELECTED.height / 2,
    backgroundColor: colors.background,
  },
  // D-630 (Figma `13819:24940`) : Déroulé sélectionné — pastille à droite (3 du bord), ombre légère.
  selectedRight: {
    left: LIST_TIMELINE_TOGGLE_SIZE.width - INSET - SELECTED.width,
    shadowColor: "#000000",
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  // Zone de Liste : la pastille (Liste sélectionnée), ou la partie gauche, libellé centré (Déroulé sélectionné).
  listZone: {
    width: INSET + SELECTED.width,
    height: LIST_TIMELINE_TOGGLE_SIZE.height,
    paddingLeft: INSET,
    flexDirection: "row",
    alignItems: "center",
  },
  listZoneChronology: {
    width: LIST_TIMELINE_TOGGLE_SIZE.width - INSET - SELECTED.width,
    paddingLeft: 0,
    justifyContent: "center",
  },
  // Zone de Déroulé : 10 après la pastille, marge droite 13 ; sélectionnée : libellé centré dans la pastille.
  chronologyZone: {
    flex: 1,
    height: LIST_TIMELINE_TOGGLE_SIZE.height,
    paddingLeft: 10,
    paddingRight: 13,
    justifyContent: "center",
  },
  chronologyZoneSelected: {
    paddingLeft: 0,
    paddingRight: INSET,
    alignItems: "center",
  },
  circle: {
    marginLeft: (SELECTED.height - CIRCLE) / 2,
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  symbol: {
    width: SYMBOL,
    height: SYMBOL,
  },
  line: {
    position: "absolute",
    left: sym(1),
    height: sym(1.5),
    borderRadius: sym(0.75),
    backgroundColor: colors.textPrimary,
  },
  block: {
    position: "absolute",
    top: sym(4),
    width: sym(4.5),
    height: sym(4),
    borderRadius: sym(1),
    backgroundColor: colors.textPrimary,
  },
  listLabel: {
    marginLeft: 5,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    fontSize: LABEL.fontSize,
    lineHeight: LABEL.lineHeight,
    color: colors.textPrimary,
  },
  labelCentered: {
    marginLeft: 0,
  },
  timelineLabel: {
    fontFamily: "Inter_400Regular",
    fontWeight: "400",
    fontSize: LABEL.fontSize,
    lineHeight: LABEL.lineHeight,
    color: colors.textSecondary,
  },
  timelineLabelSelected: {
    color: colors.textPrimary,
  },
});
