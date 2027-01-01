import { Image } from "expo-image";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { STOP_REASONS, type StopReason } from "@/domain/feedback/ExecutionFeedbackRepository";
import { strings } from "@/shared/i18n";
import { colors } from "@/shared/ui/tokens";

import { EXEC_FONT } from "./executionFonts";

/**
 * Cause de l'arrêt d'une séance abandonnée, sur l'écran de synthèse (Hermann, 01/01/2027 : « les options de cause d'arrêt doivent être
 * présentées dans l'écran de synthèse d'abandon… il suffit y remettre les quatre blocs et leur logo à la place » ; « Cinq causes »).
 * Un bloc par cause, avec son symbole (validés le 01/01/2027 : « les icônes sont ok ») ; obligatoire (« La cause est obligatoire. ») : un
 * nouvel appui sur le bloc choisi le garde. [Facultatif, nouvel appui qui retire le choix — remplacé.] [Fenêtre « Arrêter la séance ? » à l'arrêt (31/12/2026) — remplacée.]
 */

/** `tint` : teinte propre du symbole, quel que soit l'état du bloc. */
type StopReasonIcon = { readonly asset: number } | { readonly symbol: SFSymbol; readonly tint?: string };

/**
 * Icônes du projet quand il en existe une ; symboles système iOS sinon. Aucun dessin à la main. Hermann, 01/01/2027 : « Pour les icônes,
 * mettre une flamme pour "trop difficile" et une jauge remplie au rouge pour la fatigue » — aucune icône du projet : symboles « flame » et
 * « gauge.with.dots.needle.100percent », jauge teintée du rouge du projet. [Fatigue : batterie faible ; Trop difficile : niveau plus
 * difficile — remplacés.]
 */
export const STOP_REASON_ICONS: Readonly<Record<StopReason, StopReasonIcon>> = {
  NO_TIME: { asset: require("../../../assets/icons/icon-carte-seance-chronometre.svg") },
  PAIN: { asset: require("../../../assets/icons/icon-suivi-douleur.svg") },
  FATIGUE: { symbol: "gauge.with.dots.needle.100percent", tint: colors.danger },
  TOO_HARD: { symbol: "flame" },
  OTHER: { symbol: "ellipsis.circle" },
};

const ICON_SIZE = 28;
const ICON_FRAME = 48;
const t = strings.execution.endSession;

export function StopReasonTiles({
  value,
  onChange,
  selectedColor,
  testID,
}: {
  readonly value: StopReason | null;
  readonly onChange: (reason: StopReason | null) => void;
  /** Couleur du texte et du symbole du bloc choisi (fond blanc) : celle de la carte de l'écran. */
  readonly selectedColor: string;
  readonly testID: string;
}) {
  return (
    <View style={styles.tiles} accessibilityRole="radiogroup" accessibilityLabel={t.stopQuestion} testID={testID}>
      {STOP_REASONS.map((reason) => {
        const selected = value === reason;
        const color = selected ? selectedColor : "#FFFFFF";
        const icon = STOP_REASON_ICONS[reason];
        return (
          <Pressable
            key={reason}
            onPress={() => onChange(reason)}
            accessibilityRole="radio"
            accessibilityLabel={t.reasons[reason]}
            accessibilityState={{ selected, checked: selected }}
            style={[styles.tile, selected ? styles.tileSelected : null]}
            testID={`${testID}-${reason}`}
          >
            {/* Hermann, 01/01/2027 : « Il faudrait que chaque symbole soit dans un cadre blanc ce qui résous le problème » — symbole
                de la couleur de la carte dans un cadre blanc, quel que soit l'état du bloc. [Symbole blanc sur le fond — remplacé.] */}
            <View style={styles.iconFrame} testID={`${testID}-${reason}-icon-frame`}>
              {"asset" in icon ? (
                <Image source={icon.asset} style={styles.icon} tintColor={selectedColor} contentFit="contain" accessible={false} />
              ) : (
                <SymbolView name={icon.symbol} size={ICON_SIZE} tintColor={icon.tint ?? selectedColor} style={styles.icon} />
              )}
            </View>
            <Text style={[styles.label, { color }]} numberOfLines={1}>
              {t.reasons[reason]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 6 },
  tile: {
    flexBasis: "45%",
    flexGrow: 1,
    // Hermann, 01/01/2027 : « Mettre le texte à droite du symbole, réduire la hauteur d'autant » — cadre du symbole puis texte sur une
    // ligne ; hauteur = cadre + marges. [Symbole au-dessus du texte, 88 de haut au moins — remplacé.]
    flexDirection: "row",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  tileSelected: { backgroundColor: "#FFFFFF" },
  iconFrame: { width: ICON_FRAME, height: ICON_FRAME, borderRadius: 12, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  icon: { width: ICON_SIZE, height: ICON_SIZE },
  label: { ...EXEC_FONT.regular, fontSize: 16, flexShrink: 1 },
});
