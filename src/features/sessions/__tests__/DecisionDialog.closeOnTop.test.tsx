import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { DecisionDialog } from "@/features/sessions/DecisionDialog";
import { dimensions } from "@/shared/ui/tokens";

/**
 * Hermann, 13/12/2026 (« Terminer un programme », PROG 7c) : variante empilée `closeOnTop` — croix de fermeture en haut à gauche,
 * titre sur une ligne centré sur la carte, sur la ligne de la croix ; plus de bouton « Annuler » ni de message. La variante empilée
 * d'origine est inchangée. Jest n'exerce pas la mise en page : recette sur iPhone.
 */
function renderDialog(props: { closeOnTop?: boolean; secondary?: boolean }, handlers = { onCancel: jest.fn(), onConfirm: jest.fn(), onSecondary: jest.fn() }) {
  render(
    <DecisionDialog
      stacked
      {...(props.closeOnTop === true ? { closeOnTop: true } : {})}
      title="Terminer ce programme ?"
      titleStyle={{}}
      message="Un message"
      messageStyle={{}}
      cancelLabel="Annuler"
      cancelLabelStyle={{}}
      confirmLabel="Avec ses routines"
      confirmLabelStyle={{}}
      confirmBordered={false}
      secondaryAction={props.secondary === true ? { label: "En gardant ses routines", onPress: handlers.onSecondary } : null}
      onCancel={handlers.onCancel}
      onConfirm={handlers.onConfirm}
      testIDPrefix="dialog"
    />,
  );
  return handlers;
}

describe("DecisionDialog — variante empilée avec croix (closeOnTop)", () => {
  it("croix en haut à gauche (nom « Annuler ») qui annule ; titre d'une ligne entre la croix et une réserve de même largeur ; ni message ni « Annuler »", () => {
    const handlers = renderDialog({ closeOnTop: true, secondary: true });
    const header = screen.getByTestId("dialog-header");
    const close = within(header).getByTestId("dialog-close");
    expect(close.props.accessibilityLabel).toBe("Annuler");
    const title = within(header).getByTestId("dialog-title");
    expect(title.props.children).toBe("Terminer ce programme ?");
    expect(title.props.numberOfLines).toBe(1);
    // Titre centré sur la carte : réserve à droite de la largeur de la croix.
    const spacer = header.children[header.children.length - 1] as unknown as { props: { style: unknown } };
    expect(StyleSheet.flatten(spacer.props.style as never)).toMatchObject({ width: dimensions.backAction.visualCircle });
    expect(screen.queryByText("Un message")).toBeNull();
    expect(screen.queryByTestId("dialog-cancel")).toBeNull();
    expect(screen.getByTestId("dialog-confirm").props.accessibilityLabel).toBe("Avec ses routines");
    expect(screen.getByTestId("dialog-secondary").props.accessibilityLabel).toBe("En gardant ses routines");
    fireEvent.press(close);
    expect(handlers.onCancel).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByTestId("dialog-secondary"));
    expect(handlers.onSecondary).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByTestId("dialog-confirm"));
    expect(handlers.onConfirm).toHaveBeenCalledTimes(1);
  });

  it("action secondaire absente : seul le bouton rouge", () => {
    renderDialog({ closeOnTop: true });
    expect(screen.queryByTestId("dialog-secondary")).toBeNull();
    expect(screen.getByTestId("dialog-confirm")).toBeTruthy();
  });

  it("sans closeOnTop : variante empilée d'origine (message, « Annuler » en bas, pas de croix)", () => {
    renderDialog({ secondary: true });
    expect(screen.getByText("Un message")).toBeTruthy();
    expect(screen.getByTestId("dialog-cancel")).toBeTruthy();
    expect(screen.queryByTestId("dialog-close")).toBeNull();
    expect(screen.queryByTestId("dialog-header")).toBeNull();
  });
});
