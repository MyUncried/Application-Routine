import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";

import { KeyboardAccessoryBar, KeyboardAccessoryContext } from "@/features/activities/KeyboardAccessoryBar";
import { TableCell } from "@/features/sessions/FormatTables";

/**
 * Essai A′ du 11/12/2026 (Hermann : barre « qui se fond totalement dans le clavier » ; « faisons un test avec A', et en s'assurant
 * que les boutons sont effectivement parfaitement synchronisés avec le clavier ») — barre rattachée sous Liquid Glass : fond
 * transparent, chaque bouton sur le verre natif (`GlassView`), « Fermer » teinté ; barre non rattachée et appareil sans Liquid Glass :
 * inchangées. Cases des Formats (`TableCell`) : barre rattachée au clavier natif quand l'écran la fournit. Jest ne prouve que l'arbre
 * JS : rendu du verre, absence de fond plein derrière la barre et synchronisation avec le clavier relèvent de la recette iPhone.
 */
let mockGlassAvailable = true;
jest.mock("expo-glass-effect", () => {
  const { View: MockView } = jest.requireActual<typeof import("react-native")>("react-native");
  return {
    GlassView: (props: Record<string, unknown>) => <MockView testID="bar-glass" {...props} />,
    isGlassEffectAPIAvailable: () => mockGlassAvailable,
    isLiquidGlassAvailable: () => mockGlassAvailable,
  };
});

const hidden = { includeHiddenElements: true };

function bar(attached: boolean) {
  return (
    <KeyboardAccessoryBar
      attached={attached}
      reduceMotion
      canPrevious
      canNext
      onPrevious={() => undefined}
      onNext={() => undefined}
      onClose={() => undefined}
      failure={{ selected: false, onPress: () => undefined }}
      {...(attached ? {} : { keyboardFrame: { screenY: 500, duration: 0 }, containerBottom: 800 })}
    />
  );
}

describe("Essai A′ du 11/12/2026 — barre du clavier sur verre", () => {
  it("barre rattachée sous Liquid Glass : fond transparent, boutons en capsule sur verre natif, « Fermer » teinté", () => {
    mockGlassAvailable = true;
    render(bar(true));
    expect(StyleSheet.flatten(screen.getByTestId("execution-sheet-keyboard-bar", hidden).props.style)).toMatchObject({ backgroundColor: "transparent" });
    // À l'échec, deux chevrons, Fermer : chacun sur son verre.
    expect(screen.getAllByTestId("bar-glass", hidden)).toHaveLength(4);
    const close = StyleSheet.flatten(screen.getByTestId("execution-sheet-keyboard-close", hidden).props.style);
    expect(close).toMatchObject({ backgroundColor: "transparent", borderRadius: 18 });
    expect(screen.getAllByTestId("bar-glass", hidden).filter((node) => node.props.tintColor !== undefined)).toHaveLength(1);
  });

  it("sans Liquid Glass, ou barre non rattachée : barre grise inchangée, aucun verre", () => {
    mockGlassAvailable = false;
    const { unmount } = render(bar(true));
    expect(screen.queryAllByTestId("bar-glass", hidden)).toHaveLength(0);
    expect(StyleSheet.flatten(screen.getByTestId("execution-sheet-keyboard-bar", hidden).props.style)).toMatchObject({ backgroundColor: "#E1E4E8" });
    unmount();
    mockGlassAvailable = true;
    render(bar(false));
    expect(screen.queryAllByTestId("bar-glass", hidden)).toHaveLength(0);
  });

  it("appuis inchangés sur le verre : « Fermer » et « À l'échec » répondent", () => {
    mockGlassAvailable = true;
    const onClose = jest.fn();
    const onFailure = jest.fn();
    render(
      <KeyboardAccessoryBar
        attached
        reduceMotion
        canPrevious={false}
        canNext
        onPrevious={() => undefined}
        onNext={() => undefined}
        onClose={onClose}
        failure={{ selected: true, onPress: onFailure }}
      />,
    );
    fireEvent.press(screen.getByTestId("execution-sheet-keyboard-close", hidden));
    fireEvent.press(screen.getByTestId("execution-sheet-keyboard-failure", hidden));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onFailure).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("execution-sheet-keyboard-previous", hidden).props.accessibilityState).toMatchObject({ disabled: true });
  });

  it("case des Formats : barre rattachée au clavier natif (même identifiant que `inputAccessoryViewID`) quand l'écran la fournit", () => {
    mockGlassAvailable = true;
    render(
      <KeyboardAccessoryContext.Provider value={{ withText: false, bar: <Text testID="formats-bar">barre</Text> }}>
        <TableCell kind="integer" value={12} format={String} onChange={() => undefined} active label="Répétitions" testID="cell" />
      </KeyboardAccessoryContext.Provider>,
    );
    const id = screen.getByTestId("cell", hidden).props.inputAccessoryViewID as string | undefined;
    expect(id).toMatch(/^keyboard-bar-/);
    expect(screen.getByTestId("formats-bar", hidden)).toBeTruthy();
  });

  it("case hors hôte : aucune barre rattachée", () => {
    render(<TableCell kind="integer" value={12} format={String} onChange={() => undefined} label="Répétitions" testID="cell" />);
    expect(screen.getByTestId("cell", hidden).props.inputAccessoryViewID).toBeUndefined();
  });
});

