import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen, within } from "@testing-library/react-native";
import { Text } from "react-native";

import { DecisionDialog } from "@/features/sessions/DecisionDialog";
import { CloseCircleAction, HEADER_CIRCLE, HeaderGlassButton } from "@/shared/ui/HeaderCircleAction";
import { ModalHeader, ModalValidateAction } from "@/shared/ui/ModalHeaderActions";
import { FixedHeader } from "@/shared/ui/ScreenShell";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { colors } from "@/shared/ui/tokens";

/**
 * Hermann, 28/12/2026 (vidéo d'un iPhone sous iOS 26) : « Reproduit cette animation pour le bouton de la croix, du retour et de la coche
 * en haut des différents écrans, des modales et des fenêtres ». Effet d'appui du verre natif (`GlassView` interactif d'`expo-glass-effect`)
 * porté par le bouton rond d'en-tête partagé (`HeaderGlassButton`). Jest vérifie la primitive et son repli ; l'effet lui-même (grossissement,
 * reflet) se recette sur iPhone.
 */
let mockLiquidGlass = true;
jest.mock("expo-glass-effect", () => ({
  ...(jest.requireActual("expo-glass-effect") as object),
  isLiquidGlassAvailable: () => mockLiquidGlass,
}));
function withoutNativeGlass(run: () => void) {
  mockLiquidGlass = false;
  try {
    run();
  } finally {
    mockLiquidGlass = true;
  }
}

function renderButton(props: { disabled?: boolean; onPress?: () => void } = {}) {
  const onPress = props.onPress ?? jest.fn();
  render(
    <HeaderGlassButton
      onPress={onPress}
      {...(props.disabled !== undefined ? { disabled: props.disabled } : {})}
      accessibilityRole="button"
      accessibilityLabel="Fermer"
      hitSlop={5}
      glassTint="#123456"
      glassRadius={18}
      contentKey="glyph"
      testID="btn"
    >
      <Text testID="btn-icon">x</Text>
    </HeaderGlassButton>,
  );
  return onPress;
}

describe("HeaderGlassButton — verre natif d'iOS 26", () => {
  it("verre disponible : GlassView interactif, teinté de la couleur du rond, l'icône dans le verre ; l'appui agit aussitôt", () => {
    const onPress = renderButton();
    const glass = screen.getByTestId("btn-glass");
    expect(glass.props).toMatchObject({ isInteractive: true, tintColor: "#123456", glassEffectStyle: "clear", colorScheme: "light" });
    // Recette du 28/12/2026 (croix et coche décentrées) : verre en fond, icône hors du verre, centrée dans le rond.
    expect(within(glass).queryByTestId("btn-icon")).toBeNull();
    // Recette du 28/12/2026 (« pas de grossissement quand on appuie dessus ») : le verre reçoit le toucher ; l'icône par-dessus le laisse passer.
    expect(glass.props.pointerEvents).not.toBe("none");
    // Surface touchable dans le verre : sans enfant, le verre natif ne reçoit pas l'appui (vidéos du 28/12/2026).
    expect(within(glass).getByTestId("btn-glass-touch").props.pointerEvents).not.toBe("none");
    expect(screen.getByTestId("btn-content").props.pointerEvents).toBe("none");
    expect(screen.getByTestId("btn-icon")).toBeTruthy();
    const button = screen.getByTestId("btn");
    expect(button.props.accessibilityLabel).toBe("Fermer");
    expect(button.props.hitSlop).toBe(5);
    fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("désactivé : verre non interactif, appui refusé", () => {
    const onPress = renderButton({ disabled: true });
    expect(screen.getByTestId("btn-glass").props.isInteractive).toBe(false);
    fireEvent.press(screen.getByTestId("btn"));
    expect(onPress).not.toHaveBeenCalled();
  });

  it("sans verre natif (iOS antérieur à 26) : bouton d'origine, sans GlassView, même action", () => {
    withoutNativeGlass(() => {
      const onPress = renderButton();
      expect(screen.queryByTestId("btn-glass")).toBeNull();
      expect(screen.getByTestId("btn-icon")).toBeTruthy();
      fireEvent.press(screen.getByTestId("btn"));
      expect(onPress).toHaveBeenCalledTimes(1);
    });
  });

  it("changement d'icône du même bouton (croix → retour) : même bouton et même verre, nouvelle icône", () => {
    const props = { onPress: jest.fn(), accessibilityLabel: "Fermer", testID: "close" } as const;
    const { rerender } = render(<CloseCircleAction {...props} />);
    const glassBefore = screen.getByTestId("close-glass");
    const sourceBefore = screen.getByTestId("close-icon").props.source;
    rerender(<CloseCircleAction {...props} icon="back" />);
    expect(screen.getByTestId("close-glass")).toBe(glassBefore);
    expect(screen.getByTestId("close-icon").props.source).not.toEqual(sourceBefore);
  });
});

describe("Familles d'en-tête : toutes passent par le bouton rond partagé", () => {
  it("écran (FixedHeader) : retour et coche en verre interactif, testID et action inchangés", () => {
    const onBack = jest.fn();
    const onValidate = jest.fn();
    render(
      <TestSafeAreaProvider>
        <FixedHeader title="Planifier" onBack={onBack} backAccessibilityLabel="Retour" validate={{ onPress: onValidate, enabled: true, accessibilityLabel: "Valider" }} />
      </TestSafeAreaProvider>,
    );
    expect(screen.getByTestId("screen-header-back-glass").props).toMatchObject({ isInteractive: true, tintColor: HEADER_CIRCLE.surface });
    expect(screen.getByTestId("screen-header-back-icon")).toBeTruthy();
    expect(screen.getByTestId("screen-header-validate-glass").props).toMatchObject({ isInteractive: true, tintColor: colors.wheelActionValidateBackground });
    fireEvent.press(screen.getByTestId("screen-header-back"));
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onValidate).toHaveBeenCalledTimes(1);
  });

  it("feuille modale (ModalHeader) : croix et coche en verre ; coche grise non interactive", () => {
    const onCancel = jest.fn();
    render(
      <ModalHeader title="Fréquence" onCancel={onCancel} cancelLabel="Fermer" onValidate={jest.fn()} validateEnabled={false} validateLabel="Valider" testIDPrefix="sheet" />,
    );
    expect(screen.getByTestId("sheet-cancel-glass").props.isInteractive).toBe(true);
    expect(screen.getByTestId("sheet-validate-glass").props).toMatchObject({ isInteractive: false, tintColor: colors.disabled });
    fireEvent.press(screen.getByTestId("sheet-cancel"));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("coche seule (ModalValidateAction) : teinte bleue quand la validation est possible", () => {
    render(<ModalValidateAction onPress={jest.fn()} enabled accessibilityLabel="Valider" testID="check" />);
    expect(screen.getByTestId("check-glass").props).toMatchObject({ isInteractive: true, tintColor: colors.wheelActionValidateBackground });
  });

  it("fenêtre centrée (DecisionDialog, croix en haut) : croix en verre, action inchangée", () => {
    const onCancel = jest.fn();
    render(
      <DecisionDialog
        stacked
        closeOnTop
        title="Terminer ce programme ?"
        titleStyle={{}}
        message="Un message"
        messageStyle={{}}
        cancelLabel="Annuler"
        cancelLabelStyle={{}}
        confirmLabel="Avec ses routines"
        confirmLabelStyle={{}}
        confirmBordered={false}
        secondaryAction={null}
        onCancel={onCancel}
        onConfirm={jest.fn()}
        testIDPrefix="dialog"
      />,
    );
    expect(screen.getByTestId("dialog-close-glass").props.isInteractive).toBe(true);
    fireEvent.press(screen.getByTestId("dialog-close"));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
