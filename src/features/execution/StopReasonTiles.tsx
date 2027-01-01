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

/**
 * Hermann, 01/01/2027 (« Écran de fin d'une séance arrêtée : ordre et allègement », point 1) : « en pastilles compactes sur une ou deux
 * lignes (Pas le temps · Douleur · Fatigue · Trop difficile · Autre), choix unique — à la place des grandes cartes ». Pastilles des raisons
 * de l'écran de synthèse (mêmes mesures que les puces « Pourquoi as-tu écourté … ? ») ; le symbole reste, réduit, dans son petit cadre blanc
 * (« chaque symbole soit dans un cadre blanc »). [Grandes cartes, symbole encadré de 48 et texte à droite — remplacées.]
 */
const ICON_SIZE = 13;
const ICON_FRAME = 20;
/**
 * D-733 (Hermann, 01/01/2027) : question unique « Pourquoi as-tu écourté la séance ? » d'une séance partielle — « Sur cet écran, remplace
 * les pastille par des blocs rectangulaires, le logo et le texte associé » ; « Sur deux lignes » ; « Aussi, l'icône à gauche et le texte à
 * sa droite sur deux lignes si besoin ». Variante `blocks` : trois blocs puis deux, tous de même largeur (un tiers de la ligne) et de même
 * hauteur sur une ligne ; symbole dans son cadre blanc à gauche, texte à droite sur deux lignes au plus, sans troncature.
 */
const BLOCK_ICON_SIZE = 16;
const BLOCK_ICON_FRAME = 26;
const BLOCK_GAP = 8;
const t = strings.execution.endSession;

export function StopReasonTiles({
  value,
  onChange,
  selectedColor,
  testID,
  variant = "chips",
  optional = false,
  accessibilityLabel = t.stopQuestion,
}: {
  readonly value: StopReason | null;
  /** `null` : choix retiré (seulement avec `optional`). */
  readonly onChange: (reason: StopReason | null) => void;
  /** Couleur du texte du choix (fond blanc) et des symboles : celle de la carte de l'écran. */
  readonly selectedColor: string;
  readonly testID: string;
  /** `chips` : pastilles compactes (écran d'arrêt) ; `blocks` : blocs rectangulaires sur deux lignes (question de la séance partielle). */
  readonly variant?: "chips" | "blocks";
  /** Réponse facultative (D-733) : un nouvel appui sur le choix le retire. Sinon obligatoire : un nouvel appui le garde. */
  readonly optional?: boolean;
  readonly accessibilityLabel?: string;
}) {
  const blocks = variant === "blocks";
  return (
    <View style={blocks ? styles.blocks : styles.chips} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} testID={testID}>
      {STOP_REASONS.map((reason) => {
        const selected = value === reason;
        const icon = STOP_REASON_ICONS[reason];
        const iconSize = blocks ? BLOCK_ICON_SIZE : ICON_SIZE;
        const iconStyle = blocks ? styles.blockIcon : styles.icon;
        const tile = (
          <Pressable
            key={reason}
            // Cause obligatoire (« La cause est obligatoire. ») : un nouvel appui garde le choix ; facultative : il le retire.
            onPress={() => onChange(optional && selected ? null : reason)}
            accessibilityRole="radio"
            accessibilityLabel={t.reasons[reason]}
            accessibilityState={{ selected, checked: selected }}
            style={[blocks ? styles.block : styles.chip, selected ? styles.chipSelected : null]}
            testID={`${testID}-${reason}`}
          >
            <View style={blocks ? styles.blockIconFrame : styles.iconFrame} testID={`${testID}-${reason}-icon-frame`}>
              {"asset" in icon ? (
                <Image source={icon.asset} style={iconStyle} tintColor={selectedColor} contentFit="contain" accessible={false} />
              ) : (
                <SymbolView name={icon.symbol} size={iconSize} tintColor={icon.tint ?? selectedColor} style={iconStyle} />
              )}
            </View>
            <Text style={[blocks ? styles.blockLabel : styles.label, selected ? { color: selectedColor } : null]} numberOfLines={blocks ? 2 : 1}>
              {t.reasons[reason]}
            </Text>
          </Pressable>
        );
        // Blocs : chaque cellule occupe un tiers de la ligne (3 puis 2, même largeur), l'écart porté par la marge intérieure de la cellule.
        return blocks ? (
          <View key={reason} style={styles.blockCell} testID={`${testID}-${reason}-cell`}>
            {tile}
          </View>
        ) : (
          tile
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 6 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 999, borderWidth: 1, borderColor: "#FFFFFF", paddingLeft: 6, paddingRight: 12, paddingVertical: 5 },
  chipSelected: { backgroundColor: "#FFFFFF" },
  iconFrame: { width: ICON_FRAME, height: ICON_FRAME, borderRadius: ICON_FRAME / 2, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  icon: { width: ICON_SIZE, height: ICON_SIZE },
  label: { ...EXEC_FONT.regular, fontSize: 14, color: "#FFFFFF" },
  blocks: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -BLOCK_GAP / 2, marginBottom: 6 - BLOCK_GAP },
  blockCell: { width: "33.333%", paddingHorizontal: BLOCK_GAP / 2, paddingBottom: BLOCK_GAP },
  block: { flexGrow: 1, flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 12, borderWidth: 1, borderColor: "#FFFFFF", paddingHorizontal: 6, paddingVertical: 8 },
  blockIconFrame: { width: BLOCK_ICON_FRAME, height: BLOCK_ICON_FRAME, borderRadius: 7, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  blockIcon: { width: BLOCK_ICON_SIZE, height: BLOCK_ICON_SIZE },
  blockLabel: { ...EXEC_FONT.regular, fontSize: 13, lineHeight: 16, color: "#FFFFFF", flexShrink: 1 },
});
