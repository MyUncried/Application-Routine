import { useEffect, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import Reanimated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { initialWindowMetrics } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { useKeyboardHeight } from "@/features/reference-data/ReferenceValueDialog";
import { FILTER_WINDOW_BORDER, FILTER_WINDOW_SHADOW, VEIL_COLOR } from "@/shared/ui/CatalogueDimensionFilters";
import { MOTION_FADE_MS } from "@/shared/ui/motion";
import { colors, layout } from "@/shared/ui/tokens";

/** Contenu jamais signalé prêt (lecture en échec) : la fenêtre apparaît quand même, pour ne pas laisser l'écran bloqué dessous. */
const READY_FALLBACK_MS = 600;
const FADE = { duration: MOTION_FADE_MS, reduceMotion: ReduceMotion.System } as const;
/** Coins de la fenêtre de filtre (`menu` de `CatalogueDimensionFilters`, Figma `15972:29803`). */
const WINDOW_RADIUS = 16;
/** Marge standard de l'écran (côtés), reprise en haut et en bas de l'espace disponible. */
const MARGIN = layout.screenGutter;

export type CenteredDialogProps = {
  readonly visible: boolean;
  /** Contenu lu et disposé : la fenêtre n'apparaît qu'à ce moment (affichage en un temps). Absent : prêt. */
  readonly ready?: boolean;
  /** Retour système (Android). */
  readonly onRequestClose: () => void;
  /**
   * Appui sur le voile (Hermann, 28/12/2026 : « non un appui sur le voile valide ») : le voile n'est touchable que si elle est
   * fournie ; absente, l'appui sur le voile ne fait rien. [L'appui sur le voile ne fait rien — remplacé.]
   */
  readonly onPressVeil?: (() => void) | undefined;
  /** Fin du fondu de sortie (`onDismiss` du `Modal`, iOS). */
  readonly onDismissed?: (() => void) | undefined;
  /** Hauteur minimale de la fenêtre (calque d'un menu plus haut que le contenu), bornée à l'espace disponible. */
  readonly minHeight?: number | undefined;
  readonly children: ReactNode;
  readonly testID: string;
};

/** Hauteur maximale de la fenêtre : écran moins les zones sûres (ou le clavier, s'il est plus haut) et les marges. */
export function centeredDialogMaxHeight(windowHeight: number, keyboardHeight: number, insets = initialWindowMetrics?.insets): number {
  return windowHeight - (insets?.top ?? 0) - Math.max(keyboardHeight, insets?.bottom ?? 0) - MARGIN * 2;
}

/**
 * Fenêtre centrée sur voile grisé. Hermann, 28/12/2026 (question : « Fiche mouvement : les fenêtres Zones, Matériel et Spécialité
 * montent toujours du bas, avec ✕ et ✓. Faut-il plutôt le cadre de la fenêtre de filtre, ancrée à la ligne et validée par un appui à
 * l'extérieur ? ») : « faire apparaître / disparaitre toutes les fenêtre de classification dans une fenêtre en fondu au centre de
 * l'écran avec voile grisé ».
 *
 * `Modal` transparent ; voile noir à 27 % des panneaux de filtre (`VEIL_COLOR`) sur tout l'écran ; fenêtre au centre, aux marges
 * standard, avec les coins, le liseré, l'ombre et le fond de la fenêtre de filtre. Voile et fenêtre apparaissent et disparaissent
 * ensemble en fondu (`MOTION_FADE_MS`), sans glissement. Le contenu défile au-delà de la hauteur disponible (défilement de la
 * `ScrollView` du contenu) ; la fenêtre reste au-dessus du clavier. Fenêtre modale pour VoiceOver.
 *
 * Hermann, 28/12/2026 (question : « Dans les fenêtres de classification centrées, un appui sur le voile ne fait rien. Faut-il qu'il
 * ferme la fenêtre sans enregistrer, comme ✕ ? ») : « non un appui sur le voile valide ». L'appui sur le voile appelle `onPressVeil`
 * (l'action de ✓ de l'appelant), une seule fois : pendant le fondu de sortie, le voile ne répond plus. Sans `onPressVeil`, il ne fait
 * rien. [L'appui sur le voile ne fait rien : la fermeture passe par les boutons du contenu (comportement des feuilles remplacées)
 * — remplacé.]
 */
export function CenteredDialog({ visible, ready = true, onRequestClose, onPressVeil, onDismissed, minHeight, children, testID }: CenteredDialogProps) {
  const { height } = useWindowDimensions();
  const keyboardHeight = useKeyboardHeight();
  // Fenêtre présente à l'écran, fondu de sortie compris.
  const [isPresented, setIsPresented] = useState(visible);
  if (visible && !isPresented) setIsPresented(true);
  const [isLate, setIsLate] = useState(false);
  useEffect(() => {
    if (ready) return undefined;
    const timer = setTimeout(() => setIsLate(true), READY_FALLBACK_MS);
    return () => clearTimeout(timer);
  }, [ready]);
  const canShow = ready || isLate;
  const opacity = useSharedValue(0);
  useEffect(() => {
    if (visible) {
      if (canShow) opacity.set(withTiming(1, FADE));
      return;
    }
    opacity.set(
      withTiming(0, FADE, (finished) => {
        // Rouverte pendant son fondu de sortie : elle reste présente.
        if (finished === true) scheduleOnRN(setIsPresented, false);
      }),
    );
  }, [visible, canShow, opacity]);
  const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  const maxHeight = centeredDialogMaxHeight(height, keyboardHeight);
  const insets = initialWindowMetrics?.insets;
  return (
    <Modal transparent visible={isPresented} animationType="none" onRequestClose={onRequestClose} onDismiss={() => onDismissed?.()} testID={`${testID}-modal`}>
      {onPressVeil === undefined ? (
        <Reanimated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.veil, fadeStyle]} testID={`${testID}-veil`} />
      ) : (
        // Hors de l'accessibilité : la fenêtre est modale pour VoiceOver, ✓ reste le chemin accessible.
        <Pressable
          onPress={onPressVeil}
          disabled={!visible}
          accessible={false}
          importantForAccessibility="no"
          style={StyleSheet.absoluteFill}
          testID={`${testID}-veil-press`}
        >
          <Reanimated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.veil, fadeStyle]} testID={`${testID}-veil`} />
        </Pressable>
      )}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={[styles.center, { paddingTop: (insets?.top ?? 0) + MARGIN, paddingBottom: (keyboardHeight > 0 ? 0 : (insets?.bottom ?? 0)) + MARGIN }]}
        pointerEvents={visible ? "box-none" : "none"}
        // Pendant le fondu de sortie, la fenêtre n'est déjà plus lue.
        accessibilityElementsHidden={!visible}
        importantForAccessibility={visible ? "auto" : "no-hide-descendants"}
        testID={`${testID}-center`}
      >
        <Reanimated.View style={[styles.frame, fadeStyle]} testID={`${testID}-window`}>
          <View
            style={[styles.window, { maxHeight, minHeight: minHeight === undefined ? undefined : Math.min(minHeight, maxHeight) }]}
            accessibilityViewIsModal
            testID={testID}
          >
            {children}
          </View>
        </Reanimated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  veil: { backgroundColor: VEIL_COLOR },
  center: { flex: 1, justifyContent: "center", paddingHorizontal: MARGIN },
  // Ombre portée par le cadre, coins et liseré par la fenêtre qui rogne son contenu.
  frame: { borderRadius: WINDOW_RADIUS, boxShadow: FILTER_WINDOW_SHADOW },
  window: {
    overflow: "hidden",
    borderRadius: WINDOW_RADIUS,
    borderWidth: FILTER_WINDOW_BORDER,
    borderColor: colors.cardsBorder,
    backgroundColor: colors.background,
  },
});
