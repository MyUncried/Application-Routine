import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { strings } from "@/shared/i18n";

import { painColor, painDigitColor } from "./beforeSession";
import { EXEC_FONT } from "./executionFonts";

/**
 * Échelle de douleur 0–10 (D-427 ; DSF Avant la séance § 4 ; D-578 / D-580 pour la fin de séance) : onze cases 30 × 44 colorées du
 * vert au rouge, sans légende, sans présélection (`value` nul : aucune case choisie, jamais 0 par défaut). Case choisie 40 × 58,
 * chiffre 22, ombre portée noire 45 %, sans liseré. `outlined` (séance arrêtée, D-580) : contour blanc fin 0,75 pt sur les cases.
 * Accessibilité : groupe radio nommé, chaque case annoncée (« Douleur 3 sur 10 », sélectionnée) ; le chiffre est toujours écrit.
 * D-723 (Hermann, 28/12/2026) : `marker` — repère de la douleur notée avant la séance, petit triangle blanc 10 × 6, sans texte, centré
 * sous la case de cette valeur, sous la case choisie agrandie (4 pt plus bas) ; aucune présélection. Absent : rendu inchangé.
 */
const PAIN_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
/**
 * Hermann, 29/12/2026 (recette vidéo, point 8) : « le triangle touche le bas de la case qu'il désigne (aucun espace entre les deux) » —
 * sous une case normale (44 de haut) ou sous la case choisie agrandie (58, centrée : 7 sous l'échelle).
 * [Repère 4 pt sous la case choisie agrandie, quelle que soit la case — remplacé.]
 */
const MARKER_TOP = 44;
const MARKER_TOP_SELECTED = 44 + 7;

export function PainScale({
  value,
  onChange,
  label,
  outlined = false,
  marker = null,
  markerLabel,
  testID,
}: {
  readonly value: number | null;
  readonly onChange: (value: number) => void;
  /** Nom accessible du groupe (libellé de la rubrique). */
  readonly label: string;
  readonly outlined?: boolean;
  /** D-723 : valeur de la douleur notée avant la séance ; `null` : aucun repère. */
  readonly marker?: number | null;
  /** Nom accessible du repère (« Douleur avant la séance : 3 sur 10 »). */
  readonly markerLabel?: string;
  readonly testID: string;
}) {
  return (
    <View style={[styles.scale, marker !== null ? styles.scaleWithMarker : null]} accessibilityRole="radiogroup" accessibilityLabel={label} testID={testID}>
      {PAIN_VALUES.map((cell) => {
        const selected = value === cell;
        return (
          <Pressable
            key={cell}
            onPress={() => onChange(cell)}
            accessibilityRole="radio"
            accessibilityLabel={strings.execution.beforeSession.painValue(cell)}
            accessibilityState={{ selected, checked: selected }}
            style={[styles.cell, { backgroundColor: painColor(cell) }, outlined ? styles.outlined : null, selected ? styles.cellSelected : null]}
            testID={`${testID.replace(/-scale$/, "")}-${cell}`}
          >
            <Text style={[styles.digit, { color: painDigitColor(cell) }, selected ? styles.digitSelected : null]} allowFontScaling={false}>
              {cell}
            </Text>
          </Pressable>
        );
      })}
      {marker !== null ? (
        // Même répartition que les cases (onze places de 30, espacées) : le repère tombe au centre de la case de sa valeur.
        <View pointerEvents="none" style={[styles.markerRow, { top: value === marker ? MARKER_TOP_SELECTED : MARKER_TOP }]} testID={`${testID.replace(/-scale$/, "")}-before-marker`}>
          {PAIN_VALUES.map((cell) => (
            <View key={cell} style={styles.markerSlot}>
              {cell === marker ? (
                <Svg width={10} height={6} viewBox="0 0 10 6" accessibilityLabel={markerLabel} testID={`${testID.replace(/-scale$/, "")}-before-marker-${cell}`}>
                  <Path d="M5 0L10 6H0L5 0Z" fill="#FFFFFF" />
                </Svg>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  scale: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", height: 44 },
  cell: { width: 30, height: 44, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  outlined: { borderWidth: 0.75, borderColor: "#FFFFFF" },
  cellSelected: { width: 40, height: 58, marginHorizontal: -5, borderRadius: 8, borderWidth: 0, boxShadow: "0px 4px 8px rgba(0, 0, 0, 0.45)", zIndex: 1 },
  digit: { fontSize: 14, ...EXEC_FONT.bold },
  digitSelected: { fontSize: 22 },
  // D-723 : place réservée sous l'échelle.
  scaleWithMarker: { marginBottom: 17 },
  markerRow: { position: "absolute", left: 0, right: 0, flexDirection: "row", justifyContent: "space-between" },
  markerSlot: { width: 30, alignItems: "center" },
});
