import { Pressable, StyleSheet, Text, View } from "react-native";

import { formatModelTint, type FormatTintKey } from "@/features/sessions/FormatsWindow";
import { strings } from "@/shared/i18n";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { spacing } from "@/shared/ui/tokens";

/** D-720 §2 : durée sur deux lignes, plus petite, pour « Sans limite » et « À l'échec ». */
function twoLineDuration(text: string): boolean {
  return text === strings.screens.composition.carrier.noLimit || /[ée]chec|failure/i.test(text);
}

/**
 * D-720 §2 (Figma « Bouton — Réglages du format (surface derrière la durée) » `15453:28342`) : surface arrondie (12) de la teinte du
 * format (`tint`), signe Réglages dans un carré de 24 (rayon 8, jeton `params`, icône « faders » de 16 déjà utilisée par le guidage
 * sonore), durée en noir gras ; « Sans limite » et « À l'échec » sur deux lignes, plus petites. Carte de format : bouton propre (son appui
 * ne remonte pas à la carte). Hermann, 21/12 : « Mettre le même bouton de Setting à l'exercice libre, avec le cadre qui l'entoure avec la
 * durée de l'exercice » — carte d'exercice libre : même surface aux jetons de l'exercice libre, sans `onPress` (l'appui traverse jusqu'à
 * la carte, qui ouvre déjà ses paramètres d'exécution).
 * Spec §2 du 22/12/2026 (« Deux gestes indépendants […] La surface Réglages a deux états : clair (tiroir fermé) et foncé, ton sur ton […]
 * quand le tiroir est ouvert. La durée n'est jamais en bleu ») : fond `settingsOpen` tiroir ouvert, que la carte soit dépliée ou non ;
 * durée noire dans les deux états. [`expanded && open` (tiroir compté ouvert seulement carte dépliée) — remplacé.]
 * Spec §2 révisée le 22/12/2026 (« seul le signe Réglages (le petit cadre à gauche) passe en teinte plus foncée de la couleur du format,
 * signe en blanc ; la surface autour du signe et de la durée reste claire ») : actif, le cadre du signe prend `settingsOpen` et le signe
 * est blanc ; la surface garde `tint`. [Toute la surface en `settingsOpen` tiroir ouvert — remplacé.]
 */
export function SettingsSurface({
  model,
  text,
  open = false,
  onPress,
  testID,
}: {
  readonly model: FormatTintKey;
  readonly text: string;
  readonly open?: boolean;
  readonly onPress?: () => void;
  readonly testID: string;
}) {
  const t = strings.screens.composition.formatCard;
  const tint = formatModelTint(model);
  const twoLines = twoLineDuration(text);
  const content = (
    <>
      <View style={[styles.settingsSign, { backgroundColor: open ? tint.settingsOpen : tint.params }]} testID={`${testID}-settings-frame`}>
        <KodjoIcon name="guidance-sound-light" size={16} tintColor={open ? "#FFFFFF" : tint.dark} testID={`${testID}-settings-sign`} />
      </View>
      <Text style={[styles.surfaceDuration, twoLines ? styles.surfaceDurationTwoLines : null]} numberOfLines={twoLines ? 2 : 1} testID={`${testID}-duration`}>
        {twoLines ? text.replace(" ", "\n") : text}
      </Text>
    </>
  );
  if (onPress === undefined) {
    return (
      <View pointerEvents="none" style={[styles.settingsSurface, { backgroundColor: tint.tint }]} testID={`${testID}-settings`}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      hitSlop={spacing[8]}
      accessibilityRole="button"
      accessibilityLabel={`${t.settings}, ${text}`}
      accessibilityHint={open ? t.settingsCloseHint : t.settingsOpenHint}
      accessibilityState={{ expanded: open }}
      style={[styles.settingsSurface, { backgroundColor: tint.tint }]}
      testID={`${testID}-settings`}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // D-720 (Figma `15453:28342`) : surface Réglages, hauteur 32, rayon 12, signe à 4 du bord, durée à 8 du signe et 10 du bord droit.
  settingsSurface: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 32,
    borderRadius: 12,
    padding: spacing[4],
    paddingRight: 10,
    gap: spacing[8],
  },
  settingsSign: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  // Figma `15399:28309` : Inter Bold 16,5, #141414.
  surfaceDuration: {
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
    fontSize: 16.5,
    lineHeight: 20,
    color: "#141414",
  },
  surfaceDurationTwoLines: {
    fontSize: 13,
    lineHeight: 15,
    textAlign: "right",
  },
});
