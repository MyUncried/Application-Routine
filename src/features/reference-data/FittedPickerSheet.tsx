import { BottomSheet, Group, Host, RNHostView } from "@expo/ui/swift-ui";
import { interactiveDismissDisabled, presentationBackground, presentationDragIndicator } from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import { initialWindowMetrics } from "react-native-safe-area-context";

import { NATIVE_PICKER_MODAL, nativePickerKeyboardOffset } from "@/features/reference-data/nativePickerSheet";
import { useKeyboardHeight } from "@/features/reference-data/ReferenceValueDialog";
import { colors, dimensions } from "@/shared/ui/tokens";

/** Place du menu d'appui long et de sa confirmation (calque de la feuille) quand la liste est plus courte qu'eux. */
const DIALOG_MIN_HEIGHT = 340;

export type FittedPickerSheetProps = {
  readonly visible: boolean;
  /** Retour système (Android) ou fermeture par le système. */
  readonly onClose: () => void;
  /** Fin de la fermeture animée (iOS). */
  readonly onDismissed?: (() => void) | undefined;
  readonly children: ReactNode;
  /** Calque du menu d'appui long (`ReferenceValueDialog`, `inFittedSheet`), ou `null`. */
  readonly dialog: ReactNode;
  readonly testID: string;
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
 * iOS : feuille native du système (`.sheet` de SwiftUI par `@expo/ui`, `fitToContents`) — même montée, voile et vitesse
 * qu'avant ; sa hauteur suit celle du contenu, qui défile au-delà de `fittedPickerMaxHeight`. Le système la relève au-dessus
 * du clavier. Fermeture par ✕ / ✓ seulement. [`Modal` React Native `formSheet` (06/11/2026, x-dedans), toujours à grande
 * hauteur — remplacé.] Android : `Modal` inchangé.
 */
export function FittedPickerSheet({ visible, onClose, onDismissed, children, dialog, testID }: FittedPickerSheetProps) {
  const { width, height } = useWindowDimensions();
  const keyboardHeight = useKeyboardHeight();
  if (Platform.OS !== "ios") {
    return (
      <Modal visible={visible} {...NATIVE_PICKER_MODAL} onRequestClose={onClose} onDismiss={onDismissed}>
        <KeyboardAvoidingView style={styles.full} keyboardVerticalOffset={nativePickerKeyboardOffset()} testID={testID}>
          {children}
        </KeyboardAvoidingView>
        {dialog}
      </Modal>
    );
  }
  const maxHeight = fittedPickerMaxHeight(height, keyboardHeight);
  const minHeight = dialog === null ? undefined : Math.min(DIALOG_MIN_HEIGHT, maxHeight);
  return (
    <Host style={[styles.host, { width }]} pointerEvents="none">
      <BottomSheet
        isPresented={visible}
        onIsPresentedChange={(presented) => {
          if (!presented) onClose();
        }}
        onDismiss={() => onDismissed?.()}
        fitToContents
        testID={`${testID}-native`}
      >
        <Group modifiers={SHEET_MODIFIERS}>
          <RNHostView matchContents>
            <View style={[styles.fitted, { maxHeight, minHeight }]} testID={testID}>
              {/* Liste et menu ne sont pas voisins directs : la liste, « modale » pour VoiceOver, masquerait le menu. */}
              <View style={styles.content}>{children}</View>
              {dialog}
            </View>
          </RNHostView>
        </Group>
      </BottomSheet>
    </Host>
  );
}

const SHEET_MODIFIERS = [presentationDragIndicator("hidden"), interactiveDismissDisabled(true), presentationBackground(colors.background)];

const styles = StyleSheet.create({
  host: { position: "absolute" },
  full: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, flexShrink: 1 },
  fitted: { backgroundColor: colors.background },
});
