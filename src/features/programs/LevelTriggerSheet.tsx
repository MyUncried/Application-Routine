import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { LevelNature } from "@/domain/planning/routineLevels";
import { strings } from "@/shared/i18n";
import { FixedHeader } from "@/shared/ui/ScreenShell";
import { colors, layout, spacing, type } from "@/shared/ui/tokens";

/** « DSF / Controls / Radio », comme « Rattacher un programme » (D-545). */
const RADIO_CHECKED = require("../../../assets/icons/radio-selectionne.svg");
const RADIO_EMPTY = require("../../../assets/icons/radio-non-selectionne.svg");
const RADIO_SIZE = 20;

/** Demande déposée par l'écran Paliers, lue par la route `routine-levels-trigger` ; rien n'est persisté ici. */
export type LevelTriggerRequest = {
  readonly choices: readonly LevelNature[];
  readonly selected: LevelNature;
  readonly onChoose: (nature: LevelNature) => void;
};

let pending: LevelTriggerRequest | null = null;

export function requestLevelTrigger(request: LevelTriggerRequest): void {
  pending = request;
}

export function pendingLevelTrigger(): LevelTriggerRequest | null {
  return pending;
}

export function releaseLevelTrigger(): void {
  pending = null;
}

/**
 * Feuille « Paliers déclenchés » — recette du 15/12/2026, constat d (Hermann : « Fenêtre de sélection "Palier déclenchés" -
 * retirer le bouton Annuler, mettre un bouton croix Annuler en haut à gauche à la place »). Feuille native iOS ajustée à son
 * contenu, sur le modèle de « Rattacher un programme » (D-545) : ✕ Annuler à gauche, titre centré, pas de bouton Valider ;
 * toucher un choix l'applique et ferme. [Feuille d'actions iOS avec « Annuler » en bas — remplacée.]
 */
export function LevelTriggerSheet({
  choices,
  selected,
  onCancel,
  onChoose,
}: {
  readonly choices: readonly LevelNature[];
  readonly selected: LevelNature;
  readonly onCancel: () => void;
  readonly onChoose: (nature: LevelNature) => void;
}) {
  const t = strings.programs.levels;
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing[16] }]} testID="level-trigger-sheet">
      <FixedHeader title={t.passNext} closeIcon topInset={0} onBack={onCancel} backAccessibilityLabel={t.cancel} />
      <View style={styles.list}>
        {choices.map((nature, index) => {
          const checked = nature === selected;
          return (
            <Pressable
              key={nature}
              onPress={() => onChoose(nature)}
              accessibilityRole="radio"
              accessibilityState={{ selected: checked }}
              accessibilityLabel={t.natureChoices[nature]}
              style={[styles.row, index > 0 ? styles.rowSeparated : null]}
              testID={`level-trigger-${nature}`}
            >
              <Text style={styles.label}>{t.natureChoices[nature]}</Text>
              <Image source={checked ? RADIO_CHECKED : RADIO_EMPTY} style={styles.radio} accessible={false} testID={`level-trigger-${nature}-${checked ? "selected" : "empty"}`} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { backgroundColor: "#FFFFFF" },
  list: { paddingHorizontal: layout.screenGutter, paddingTop: spacing[8] },
  row: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing[12] },
  rowSeparated: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
  label: { ...type.body, color: colors.textPrimary, flexShrink: 1 },
  radio: { width: RADIO_SIZE, height: RADIO_SIZE },
});
