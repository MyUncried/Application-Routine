import { DatePicker, Host } from "@expo/ui/swift-ui";
import { clipped, datePickerStyle, dynamicTypeSize, frame, tint } from "@expo/ui/swift-ui/modifiers";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { formatLocalDate, occurrenceInstant, type LocalDate } from "@/domain/planning/Routine";
import { colors, spacing, type } from "@/shared/ui/tokens";

/**
 * Contrôles partagés de l'écran de planification (lot 5, 23/11/2026, points « calendrier » et y4) : valeur modifiable
 * (`Pill`) et calendrier natif du popover de date (`DateCalendar`), repris tels quels par la modale du programme — Hermann :
 * « Pour le calendrier du programme utilisé exactement celui de la planification (format, dimensions) » ; « prendre
 * l'exemple du format de texte de l'écran de planification ». Déplacés de `PlanningScreen.tsx` sans changement.
 */

/** Calendrier natif de « Début le » et de « jusqu'au » (recette du 18/11/2026, k8). */
const CALENDAR_MODIFIERS = [datePickerStyle("graphical"), tint(colors.primary)];
const COMPACT_CALENDAR_MODIFIERS = [...CALENDAR_MODIFIERS, dynamicTypeSize("small")];
/** Largeur du calendrier graphique d'iOS dans son panneau. */
export const DATE_PANEL_WIDTH = 360;

/** Valeur modifiable, en bleu KODJO — dates et heure comprises (recette du 19/11/2026, k8, remplace le noir du 17/11). */
export function Pill({
  label,
  onPress,
  accessibilityLabel,
  testID,
}: {
  readonly label: string;
  readonly onPress: () => void;
  readonly accessibilityLabel: string;
  readonly testID: string;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} hitSlop={6} style={controlStyles.pill} testID={testID}>
      <Text style={controlStyles.pillText}>{label}</Text>
    </Pressable>
  );
}

/**
 * Calendrier natif (`DatePicker` graphique) du popover de date : le jour touché s'applique. Apparence claire forcée : le
 * panneau est blanc, et en mode sombre le calendrier écrivait en blanc sur blanc (recette du 19/11/2026, k19 : « on ne
 * voit rien … aucun texte, sauf la date du jour »).
 * Lot 5, 23/11/2026 (point « calendrier ») : `minimum` facultatif — le début d'un programme n'a pas de borne basse.
 */
export function DateCalendar({
  value,
  minimum,
  maximum,
  onChange,
  width,
  height,
  compact = false,
  testID = "planning-date-panel",
}: {
  readonly value: LocalDate;
  /** Absent : aucune borne basse. */
  readonly minimum?: LocalDate;
  /** PROG-CAT-01 : fin du programme ; absent : aucune borne haute. */
  readonly maximum?: LocalDate;
  readonly onChange: (value: LocalDate) => void;
  /**
   * Largeur imposée au calendrier natif ; seule sa hauteur suit alors son contenu. Absente : taille entièrement naturelle (rendu
   * inchangé). Recette du 12/12/2026 (vidéo 11-59, carte de la période du programme, calendrier en tiroir) : sans largeur imposée,
   * le calendrier monté sous le tiroir se donnait une hauteur trop grande (rangées des semaines étirées, ~83 px au lieu de ~57 px sur la
   * capture), corrigée seulement au passage par le sélecteur d'applications.
   */
  readonly width?: number;
  /**
   * Hauteur imposée (avec `width`) : le calendrier natif répartit ses rangées dans cette hauteur. Recette du 12/12/2026 (vidéo
   * 12-18, carte de la période du programme) : la hauteur que le calendrier se donne n'est pas stable d'une ouverture à l'autre —
   * à la première, place d'une sixième semaine vide sous un mois de cinq ; à la deuxième, hauteur bien plus grande et rangées étirées
   * (≈ 90 px au lieu de ≈ 60 sur la capture). Absente : hauteur suivant le contenu.
   */
  readonly height?: number;
  /**
   * Texte du calendrier réduit d'un cran sous la taille standard (`dynamicTypeSize("small")` : mois, jours de la semaine et numéros
   * ensemble — le calendrier natif ne règle pas un seul de ses textes). Recette du 12/12/2026 (Hermann : « Décembre 2026 est écrit plus
   * gros que Début » ; « le numéro des jours du mois est trop gros par rapport à tout le reste »). Absent : taille du système.
   */
  readonly compact?: boolean;
  readonly testID?: string;
}) {
  if (Platform.OS !== "ios") return null;
  // Recette du 14/12/2026 (Hermann : « la solution vient juste de planter » en choisissant un programme pour une planification) :
  // avec D-697, le calendrier reste monté dans son tiroir ; un programme dont la fin précède le début de la routine donnait une borne
  // haute antérieure à la borne basse, et SwiftUI s'arrête sur un intervalle invalide. Borne haute ramenée sur la borne basse.
  const upper = minimum !== undefined && maximum !== undefined && maximum < minimum ? minimum : maximum;
  const range =
    minimum === undefined
      ? upper === undefined
        ? undefined
        : { end: occurrenceInstant(upper, "23:59") }
      : upper === undefined
        ? { start: occurrenceInstant(minimum, "00:00") }
        : { start: occurrenceInstant(minimum, "00:00"), end: occurrenceInstant(upper, "23:59") };
  return (
    <View style={controlStyles.calendar} testID={testID}>
      <Host
        matchContents={width === undefined ? true : height === undefined ? { vertical: true } : false}
        colorScheme="light"
        {...(width === undefined ? {} : { style: height === undefined ? { width } : { width, height } })}
      >
        <DatePicker
          selection={occurrenceInstant(value, "12:00")}
          displayedComponents={["date"]}
          {...(range === undefined ? {} : { range })}
          onDateChange={(date) => onChange(formatLocalDate(date))}
          modifiers={
            // Recette du 12/12/2026 (captures de 12 h 40 et 12 h 41) : la hauteur imposée au seul conteneur ne suffisait pas — le
            // calendrier se dessinait plus haut que lui (mois collé à la barre du haut, dernière semaine coupée par celle du bas). Le
            // cadre est donc imposé au calendrier lui-même, dans SwiftUI : il y répartit ses rangées.
            width !== undefined && height !== undefined
              ? [...(compact ? COMPACT_CALENDAR_MODIFIERS : CALENDAR_MODIFIERS), frame({ width, height }), clipped()]
              : compact
                ? COMPACT_CALENDAR_MODIFIERS
                : CALENDAR_MODIFIERS
          }
        />
      </Host>
    </View>
  );
}

export const controlStyles = StyleSheet.create({
  pill: { minHeight: 32, paddingHorizontal: spacing[8], borderRadius: 8, backgroundColor: colors.border, justifyContent: "center" },
  pillText: { ...type.segmentedLabel, color: colors.primary },
  calendar: { alignItems: "center" },
});
