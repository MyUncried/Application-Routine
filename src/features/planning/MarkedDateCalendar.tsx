import { requireNativeView, requireOptionalNativeModule } from "expo";
import { useState, type ComponentType } from "react";
import { Platform, StyleSheet, View, type ViewStyle } from "react-native";

import type { LocalDate } from "@/domain/planning/Routine";
import { DateCalendar } from "@/features/planning/PlanningControls";
import { colors } from "@/shared/ui/tokens";

/**
 * D-721, demande de Hermann du 01/01/2027 : « « Replanifier » : Planifier s'ouvre avec la date d'aujourd'hui sélectionnée ; le
 * calendrier de la ligne Début s'ouvre sur le mois de la date prévue du créneau manqué, cette date marquée en rouge. »
 *
 * Le calendrier natif de la ligne Début (`DatePicker` SwiftUI, `DateCalendar`) s'ouvre toujours sur le mois de la date sélectionnée et
 * ne marque aucune autre date. Cette vue reprend le calendrier natif d'iOS `UICalendarView` du module local `modules/kodjo-calendar`
 * (D-563), qui choisit le mois affiché à l'ouverture (`visibleDate`) et décore une date d'une couleur propre (`markedDate`,
 * `markedColor`, décoration native sous le numéro), sélection et teinte inchangées. Aucun calendrier redessiné.
 *
 * Application construite sans ce module : `DateCalendar` (calendrier de la ligne Début, sans mois imposé ni date marquée).
 * [Choix technique : `markedDate`, `markedColor` et `minimumDate` ajoutés au module le 01/01/2027 — une application construite avant
 * garde le mois d'ouverture mais ni la marque ni la borne ; une date antérieure touchée y est refusée ici et le calendrier remonté.]
 */
type NativeProps = {
  readonly selectedDate: LocalDate | null;
  readonly visibleDate: LocalDate | null;
  readonly markedDate: LocalDate | null;
  readonly markedColor: string;
  readonly minimumDate: LocalDate | null;
  readonly tintColor: string;
  readonly textSize?: "xSmall" | "small" | "medium" | "large";
  readonly naturalWidth?: number;
  readonly onPressDate: (event: { readonly nativeEvent: { readonly date: string } }) => void;
  readonly onMeasure?: (event: { readonly nativeEvent: { readonly height: number } }) => void;
  readonly style?: ViewStyle;
  readonly testID?: string;
};

function loadNativeCalendar(): ComponentType<NativeProps> | null {
  if (Platform.OS !== "ios") return null;
  try {
    if (requireOptionalNativeModule("KodjoCalendar") === null) return null;
    return requireNativeView<NativeProps>("KodjoCalendar");
  } catch {
    return null;
  }
}

const NativeCalendar: ComponentType<NativeProps> | null = loadNativeCalendar();

type Props = {
  readonly value: LocalDate;
  readonly minimum: LocalDate;
  readonly maximum?: LocalDate;
  /** Mois affiché à l'ouverture. */
  readonly visibleDate: LocalDate;
  /** Date marquée en rouge (`colors.danger`). */
  readonly markedDate: LocalDate;
  readonly width: number;
  readonly height: number;
  readonly onChange: (date: LocalDate) => void;
  readonly testID: string;
};

export function MarkedDateCalendar(props: Props) {
  return <MarkedDateCalendarWith native={NativeCalendar} {...props} />;
}

/** Vue native fournie (`null` : module absent) — séparée pour les tests. */
export function MarkedDateCalendarWith({
  native: NativeView,
  value,
  minimum,
  maximum,
  visibleDate,
  markedDate,
  width,
  height,
  onChange,
  testID,
}: Props & { readonly native: ComponentType<NativeProps> | null }) {
  const [mount, setMount] = useState(0);
  // Test 964 (Hermann, 02/01/2027 : « le calendrier s'ouvre mais avec des dates qui manquent » ; « les lignes ne sont pas à la bonne
  // hauteur ») : à sa taille naturelle, UICalendarView dépassait le cadre (semaines trop espacées, dernières semaines coupées).
  // Réduction d'un bloc, propre à la vue native (`naturalWidth`, D-563) : la hauteur mesurée (`onMeasure`) est ramenée à celle du
  // calendrier de la ligne Début ; chiffres et espacements diminuent ensemble.
  const [naturalWidth, setNaturalWidth] = useState(NATURAL_WIDTH);
  if (NativeView === null) {
    return <DateCalendar value={value} minimum={minimum} {...(maximum === undefined ? {} : { maximum })} width={width} height={height} compact onChange={onChange} testID={testID} />;
  }
  return (
    <View style={[styles.frame, { width, height }]}>
      <NativeView
        key={mount}
        selectedDate={value}
        visibleDate={visibleDate}
        markedDate={markedDate}
        markedColor={colors.danger}
        minimumDate={minimum}
        tintColor={colors.primary}
        // Taille de texte validée à la recette du 23/11/2026 (calendrier de période, rangs resserrés : RECETTE-PROG-2311).
        textSize="xSmall"
        naturalWidth={naturalWidth}
        onMeasure={({ nativeEvent }) => {
          if (nativeEvent.height <= height) return;
          setNaturalWidth((current) => Math.ceil((current * nativeEvent.height) / height));
        }}
        onPressDate={({ nativeEvent }) => {
          const date = nativeEvent.date as LocalDate;
          // Hors bornes (application sans `minimumDate`) : refusée, sélection rétablie.
          if (date < minimum || (maximum !== undefined && date > maximum)) {
            setMount((current) => current + 1);
            return;
          }
          onChange(date);
        }}
        style={{ width, height }}
        testID={testID}
      />
    </View>
  );
}

/** Largeur de disposition par défaut de la vue native (`KodjoCalendarView.naturalWidth`). */
const NATURAL_WIDTH = 360;

const styles = StyleSheet.create({
  frame: { alignSelf: "center", overflow: "hidden" },
});
