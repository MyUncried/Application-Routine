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
  it("barre rattachée sous Liquid Glass : fond transparent, boutons en capsule claire contournée (sans verre natif), « Fermer » bleu", () => {
    mockGlassAvailable = true;
    render(bar(true));
    expect(StyleSheet.flatten(screen.getByTestId("execution-sheet-keyboard-bar", hidden).props.style)).toMatchObject({ backgroundColor: "transparent" });
    // Recette du 12/12/2026 : plus de verre natif dans la barre (redessiné à chaque rechargement de la barre : boutons qui clignotent).
    expect(screen.queryAllByTestId("bar-glass", hidden)).toHaveLength(0);
    const styleOf = (id: string, pressed = false) => {
      const node = screen.getByTestId(id, hidden);
      const style = node.props.style;
      return StyleSheet.flatten(typeof style === "function" ? style({ pressed }) : style);
    };
    expect(styleOf("execution-sheet-keyboard-failure")).toMatchObject({ backgroundColor: "#FFFFFF", borderRadius: 18, borderWidth: 1 });
    expect(styleOf("execution-sheet-keyboard-close")).toMatchObject({ backgroundColor: "#0508E5", borderRadius: 18 });
  });

  it("recette du 12/12/2026 : seul le bouton appuyé change d'aspect", () => {
    mockGlassAvailable = true;
    render(bar(true));
    // Le style dépend de l'état « pressed » propre à chaque Pressable : on évalue la fonction de style
    // du bouton appuyé et on vérifie qu'un autre bouton n'en dépend pas pour son rendu au repos.
    const styleFn = (id: string) => {
      type Node = { props: { style?: unknown }; parent: Node | null };
      let node: Node | null = screen.getByTestId(id, hidden) as unknown as Node;
      while (node !== null && typeof node.props.style !== "function") node = node.parent;
      if (node === null) throw new Error(`style à fonction introuvable pour ${id}`);
      return node.props.style as (state: { pressed: boolean }) => object;
    };
    const failure = styleFn("execution-sheet-keyboard-failure");
    expect(StyleSheet.flatten(failure({ pressed: false }))).toMatchObject({ backgroundColor: "#FFFFFF", borderWidth: 1 });
    expect(StyleSheet.flatten(failure({ pressed: true }))).toMatchObject({ backgroundColor: "#D5D8DD" });
    const close = styleFn("execution-sheet-keyboard-close");
    expect(StyleSheet.flatten(close({ pressed: false }))).toMatchObject({ backgroundColor: "#0508E5" });
    expect(StyleSheet.flatten(close({ pressed: true }))).toMatchObject({ opacity: 0.7 });
  });

  it("sans Liquid Glass, ou barre non rattachée : barre grise inchangée, boutons inchangés", () => {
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

