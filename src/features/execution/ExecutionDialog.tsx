import { Image } from "expo-image";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, dimensions, type } from "@/shared/ui/tokens";

/**
 * PRE-10.3 — dialogue centré de l'Exécution (`Overlay / Decision Dialog`, CE-EXEC-SESSION-01 :
 * Réinitialiser `1992:8224`, Suivant `1992:8326`, Pause `1992:8428`) : deux actions côte à côte,
 * neutre/primaire ou primaire/destructive. Ne se ferme que par l'une de ses actions.
 */
export type ExecutionDialogAction = { readonly label: string; readonly tone: "neutral" | "primary" | "danger"; readonly onPress: () => void; readonly testID: string };

/**
 * D-733, réponse de Hermann du 31/12/2026 : « une fenêtre de confirmation avec les choix proposés chacun dans une tuile, en gros, et avec
 * un symbole pour chacun » (fenêtre de « Arrêter la séance »). Symbole : icône du projet (`asset`) si elle existe, sinon SF Symbol du
 * système (`symbol`) ; jamais dessiné à la main.
 */
export type ExecutionDialogChoice = {
  readonly label: string;
  readonly onPress: () => void;
  readonly testID: string;
  readonly icon: { readonly asset: number } | { readonly symbol: SFSymbol };
};

/** Taille du symbole d'une tuile de choix. */
const CHOICE_ICON_SIZE = 32;

export function ExecutionDialog({
  title,
  message,
  actions,
  testID,
  visible = true,
  tallActions = false,
  choices,
}: {
  readonly title: string;
  /** Texte sous le titre ; vide : aucun texte (Réinitialiser, recette du 13/11/2026). */
  readonly message: string;
  /** Boutons d'action de double hauteur (Réinitialiser, recette du 13/11/2026). */
  readonly tallActions?: boolean;
  /** Deux actions côte à côte ; une seule, pleine largeur, sous des tuiles de choix. */
  readonly actions: readonly [ExecutionDialogAction, ExecutionDialogAction] | readonly [ExecutionDialogAction];
  /** Grandes tuiles de choix, deux par ligne, au-dessus des actions. */
  readonly choices?: readonly ExecutionDialogChoice[];
  readonly testID: string;
  /**
   * Recette PRE-10 du 09/11/2026 : l'écran d'Exécution garde un seul `Modal` monté et bascule `visible`.
   * Démonter un dialogue et en monter un autre dans la même image laissait sur iOS une présentation vide
   * qui bloquait tous les touchers, jusqu'à la fermeture de l'application.
   */
  readonly visible?: boolean;
}) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={() => undefined}>
      <View style={styles.backdrop} testID={`${testID}-backdrop`}>
        <View style={styles.card} accessibilityRole="alert" accessibilityViewIsModal testID={testID}>
          <Text style={styles.title}>{title}</Text>
          {message !== "" ? <Text style={styles.message}>{message}</Text> : null}
          {choices !== undefined && choices.length > 0 ? (
            <View style={styles.choices}>
              {choices.map((choice) => (
                <Pressable
                  key={choice.testID}
                  onPress={choice.onPress}
                  accessibilityRole="button"
                  accessibilityLabel={choice.label}
                  style={styles.choice}
                  testID={choice.testID}
                >
                  {"asset" in choice.icon ? (
                    <Image source={choice.icon.asset} style={styles.choiceIcon} contentFit="contain" tintColor={colors.primary} />
                  ) : (
                    <SymbolView name={choice.icon.symbol} size={CHOICE_ICON_SIZE} tintColor={colors.primary} style={styles.choiceIcon} />
                  )}
                  <Text style={styles.choiceLabel} numberOfLines={2}>
                    {choice.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          <View style={styles.actions}>
            {actions.map((action) => (
              <Pressable
                key={action.testID}
                onPress={action.onPress}
                accessibilityRole="button"
                accessibilityLabel={action.label}
                style={[styles.action, tallActions ? styles.tallAction : null, toneStyles[action.tone]]}
                testID={action.testID}
              >
                <Text style={[styles.actionLabel, action.tone === "neutral" ? styles.neutralLabel : styles.strongLabel]} numberOfLines={2}>
                  {action.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlayScrim, alignItems: "center", justifyContent: "center", padding: 24 },
  card: {
    width: dimensions.decisionDialog.width,
    maxWidth: "100%",
    backgroundColor: colors.background,
    borderRadius: dimensions.decisionDialog.radius,
    padding: dimensions.decisionDialog.padding,
    gap: dimensions.decisionDialog.gap,
  },
  title: { ...type.modalTitle, color: colors.dialogTitleText, textAlign: "center" },
  message: { ...type.body, color: colors.dialogMessageText, textAlign: "center" },
  actions: { flexDirection: "row", gap: dimensions.decisionDialog.actionGap },
  action: {
    flex: 1,
    minHeight: dimensions.decisionDialog.actionHeight,
    borderRadius: dimensions.decisionDialog.actionRadius,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  tallAction: { minHeight: dimensions.decisionDialog.actionHeight * 2 },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: dimensions.decisionDialog.actionGap },
  choice: {
    flexBasis: "45%",
    flexGrow: 1,
    minHeight: dimensions.decisionDialog.actionHeight * 2,
    borderRadius: dimensions.decisionDialog.radius,
    backgroundColor: colors.dialogNeutralActionBackground,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  choiceIcon: { width: CHOICE_ICON_SIZE, height: CHOICE_ICON_SIZE },
  choiceLabel: { ...type.button, color: colors.dialogNeutralActionText, textAlign: "center" },
  actionLabel: { ...type.button, textAlign: "center" },
  neutralLabel: { color: colors.dialogNeutralActionText },
  strongLabel: { color: colors.background },
});

const toneStyles = StyleSheet.create({
  neutral: { backgroundColor: colors.dialogNeutralActionBackground },
  primary: { backgroundColor: colors.primary },
  danger: { backgroundColor: colors.dialogDestructiveActionBackground },
});
