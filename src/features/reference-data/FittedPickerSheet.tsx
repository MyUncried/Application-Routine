import { useEffect, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import Reanimated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { initialWindowMetrics } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { NATIVE_PICKER_MODAL, nativePickerKeyboardOffset } from "@/features/reference-data/nativePickerSheet";
import { useKeyboardHeight } from "@/features/reference-data/ReferenceValueDialog";
import { CenteredDialog } from "@/shared/ui/CenteredDialog";
import { MOTION_FADE_MS, MOTION_ZONE_MS } from "@/shared/ui/motion";
import { colors, dimensions, fixedRadii } from "@/shared/ui/tokens";

/** Place du menu d'appui long et de sa confirmation (calque de la feuille) quand la liste est plus courte qu'eux. */
const DIALOG_MIN_HEIGHT = 340;
/** Liste jamais reçue (lecture en échec) : la feuille monte quand même, pour ne pas laisser l'écran bloqué dessous. */
const READY_FALLBACK_MS = 600;
const MOVE = { duration: MOTION_ZONE_MS, reduceMotion: ReduceMotion.System };
const FADE = { duration: MOTION_FADE_MS, reduceMotion: ReduceMotion.System };

export type FittedPickerSheetProps = {
  readonly visible: boolean;
  /** Contenu lu et disposé : la feuille ne monte qu'à ce moment, pastilles déjà en place (iOS). Absent : prêt. */
  readonly ready?: boolean;
  /** Retour système (Android) ou fermeture par le système. */
  readonly onClose: () => void;
  /** Fin de la fermeture animée (iOS). */
  readonly onDismissed?: (() => void) | undefined;
  readonly children: ReactNode;
  /** Calque du menu d'appui long (`ReferenceValueDialog`, `inFittedSheet`), ou `null`. */
  readonly dialog: ReactNode;
  readonly testID: string;
  /**
   * Sélecteurs de classification de la fiche de mouvement (Hermann, 28/12/2026 : « faire apparaître / disparaitre toutes les fenêtre
   * de classification dans une fenêtre en fondu au centre de l'écran avec voile grisé ») : fenêtre centrée en fondu (`CenteredDialog`),
   * sur iOS comme sur Android. [Feuille montée du bas — remplacée pour ces seuls sélecteurs.] Absent : feuille inchangée (Éditeur
   * d'Exercice).
   */
  readonly centered?: boolean;
  /**
   * Fenêtre centrée seulement (Hermann, 28/12/2026 : « non un appui sur le voile valide ») : action de l'appui sur le voile, celle de
   * ✓ de l'appelant ; absente (menu d'appui long ouvert), l'appui sur le voile ne fait rien. Ignorée par la feuille montée du bas.
   */
  readonly onPressVeil?: (() => void) | undefined;
};

/** Hauteur maximale de la feuille : sous le titre de l'écran ouvert dessous, et au-dessus du clavier ou de la barre d'accueil. */
export function fittedPickerMaxHeight(windowHeight: number, keyboardHeight: number, insets = initialWindowMetrics?.insets): number {
  return windowHeight - (insets?.top ?? 0) - dimensions.header.contentHeight - Math.max(keyboardHeight, insets?.bottom ?? 0);
}

/**
 * Feuille des sélecteurs de Catégorie et de Zones corporelles. Hermann, 23/12/2026 : « les modales de catégorie et de zone
 * corporelle ne doivent remonter que de la hauteur nécessaire à l'affichage du contenu, ne pas laisser de large espace vide
 * dessous. »
 *
 * Hermann, 24/12/2026 : « à l'ouverture des modales de catégorie et de zone corporelle, la modale de la fiche de mouvement ne doit
 * pas se fermer » et « les pastilles des catégories et des zones corporelles apparaissent en mode puzzle avec la modale ».
 * iOS : `Modal` transparent posé sur l'écran, voile en fondu et feuille qui monte du bas à la hauteur de son contenu (même
 * principe que la feuille des filtres) ; l'écran ouvert dessous ne bouge pas, et la feuille monte une fois son contenu disposé.
 * Le contenu défile au-delà de `fittedPickerMaxHeight`, la feuille reste au-dessus du clavier. Fermeture par ses boutons seulement.
 * [Feuille native `.sheet` de SwiftUI (23/12/2026) — remplacée : iOS abaisse la feuille ouverte dessous à la hauteur de la nouvelle,
 * et sa taille suivait celle du contenu pendant la montée. Avant : `Modal` React Native `formSheet` (06/11/2026, x-dedans), toujours
 * à grande hauteur — remplacé.] Android : `Modal` inchangé.
 */
export function FittedPickerSheet(props: FittedPickerSheetProps) {
  const { visible, onClose, onDismissed, children, dialog, testID } = props;
  if (props.centered === true) {
    return (
      <CenteredDialog
        visible={visible}
        {...(props.ready === undefined ? {} : { ready: props.ready })}
        onRequestClose={onClose}
        onPressVeil={props.onPressVeil}
        onDismissed={onDismissed}
        minHeight={dialog === null ? undefined : DIALOG_MIN_HEIGHT}
        testID={testID}
      >
        {/* Liste et menu ne sont pas voisins directs : la liste, « modale » pour VoiceOver, masquerait le menu. */}
        <View style={styles.content}>{children}</View>
        {dialog}
      </CenteredDialog>
    );
  }
  if (Platform.OS === "ios") return <RaisedSheet {...props} />;
  return (
    <Modal visible={visible} {...NATIVE_PICKER_MODAL} onRequestClose={onClose} onDismiss={onDismissed}>
      <KeyboardAvoidingView style={styles.full} keyboardVerticalOffset={nativePickerKeyboardOffset()} testID={testID}>
        {children}
      </KeyboardAvoidingView>
      {dialog}
    </Modal>
  );
}

function RaisedSheet({ visible, ready = true, onClose, onDismissed, children, dialog, testID }: FittedPickerSheetProps) {
  const { height } = useWindowDimensions();
  const keyboardHeight = useKeyboardHeight();
  // Feuille présente à l'écran, descente comprise.
  const [isPresented, setIsPresented] = useState(visible);
  if (visible && !isPresented) setIsPresented(true);
  const [isLate, setIsLate] = useState(false);
  useEffect(() => {
    if (ready) return undefined;
    const timer = setTimeout(() => setIsLate(true), READY_FALLBACK_MS);
    return () => clearTimeout(timer);
  }, [ready]);
  const canRise = ready || isLate;
  const lowered = useSharedValue(1);
  const veil = useSharedValue(0);
  useEffect(() => {
    if (visible) {
      veil.set(withTiming(1, FADE));
      if (canRise) lowered.set(withTiming(0, MOVE));
      return;
    }
    veil.set(withTiming(0, FADE));
    lowered.set(
      withTiming(1, MOVE, (finished) => {
        // Rouverte pendant sa descente : elle reste présente.
        if (finished === true) scheduleOnRN(setIsPresented, false);
      }),
    );
  }, [visible, canRise, lowered, veil]);
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: lowered.get() * height }] }));
  const veilStyle = useAnimatedStyle(() => ({ opacity: veil.get() }));
  const maxHeight = fittedPickerMaxHeight(height, keyboardHeight);
  const minHeight = dialog === null ? undefined : Math.min(DIALOG_MIN_HEIGHT, maxHeight);
  return (
    <Modal transparent visible={isPresented} animationType="none" onRequestClose={onClose} onDismiss={() => onDismissed?.()} testID={`${testID}-modal`}>
      <Reanimated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.veil, veilStyle]} testID={`${testID}-veil`} />
      <KeyboardAvoidingView
        behavior="padding"
        style={styles.bottom}
        pointerEvents={visible ? "box-none" : "none"}
        // Pendant la descente, la feuille n'est déjà plus lue.
        accessibilityElementsHidden={!visible}
        importantForAccessibility={visible ? "auto" : "no-hide-descendants"}
      >
        <Reanimated.View
          style={[styles.sheet, { paddingBottom: keyboardHeight > 0 ? 0 : (initialWindowMetrics?.insets.bottom ?? 0) }, sheetStyle]}
          testID={`${testID}-panel`}
        >
          <View style={[styles.fitted, { maxHeight, minHeight }]} testID={testID}>
            {/* Liste et menu ne sont pas voisins directs : la liste, « modale » pour VoiceOver, masquerait le menu. */}
            <View style={styles.content}>{children}</View>
            {dialog}
          </View>
        </Reanimated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  veil: { backgroundColor: colors.overlayScrim },
  bottom: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    overflow: "hidden",
    borderTopLeftRadius: fixedRadii[24],
    borderTopRightRadius: fixedRadii[24],
    backgroundColor: colors.background,
  },
  full: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, flexShrink: 1 },
  fitted: { backgroundColor: colors.background },
});
