import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet, Text, type ViewStyle } from "react-native";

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
  it("barre rattachée sous Liquid Glass : fond transparent, chaque bouton sur verre natif avec liseré blanc et ombre légère, « Fermer » teinté", () => {
    mockGlassAvailable = true;
    render(bar(true));
    expect(StyleSheet.flatten(screen.getByTestId("execution-sheet-keyboard-bar", hidden).props.style)).toMatchObject({ backgroundColor: "transparent" });
    // Second retour du 12/12/2026 : retour au verre natif par bouton (interactif : seul le bouton touché réagit).
    const glasses = screen.getAllByTestId("bar-glass", hidden);
    expect(glasses.length).toBeGreaterThanOrEqual(4);
    for (const glass of glasses) expect(glass.props.isInteractive).toBe(true);
    const capsule = (id: string) => StyleSheet.flatten(screen.getByTestId(id, hidden).props.style);
    // Captures du 12/12/2026 (02:28) : voile translucide sous le verre, capsule visible même sans verre dessiné.
    expect(capsule("execution-sheet-keyboard-failure")).toMatchObject({ backgroundColor: "rgba(255, 255, 255, 0.45)", borderRadius: 18, shadowOpacity: 0.14 });
    expect(capsule("execution-sheet-keyboard-failure").overflow).toBeUndefined();
    expect(capsule("execution-sheet-keyboard-close")).toMatchObject({ backgroundColor: "#0508E5D9", borderRadius: 18 });
    expect(glasses.filter((glass) => glass.props.tintColor === "#0508E5")).toHaveLength(1);
  });

  it("second retour du 12/12/2026 : liseré blanc fin au-dessus du verre de chaque bouton", () => {
    mockGlassAvailable = true;
    render(bar(true));
    const failure = screen.getByTestId("execution-sheet-keyboard-failure", hidden);
    const rims = failure.findAll((node) => {
      const style = StyleSheet.flatten(node.props.style as ViewStyle | undefined);
      return typeof node.type === "string" && style?.borderColor === "rgba(255, 255, 255, 0.85)";
    });
    expect(rims).toHaveLength(1);
    expect(StyleSheet.flatten(rims[0].props.style)).toMatchObject({ borderRadius: 18, position: "absolute" });
  });

  it("question du 12/12/2026 : bouton désactivé (« m », « km » sans distance) — capsule entière, seul le contenu est atténué", () => {
    mockGlassAvailable = true;
    render(
      <KeyboardAccessoryBar
        attached
        reduceMotion
        canPrevious
        canNext
        onPrevious={() => undefined}
        onNext={() => undefined}
        onClose={() => undefined}
        unitMenu={{
          label: "Durée",
          accessibilityLabel: "Durée",
          open: true,
          choices: [
            { key: "m", label: "m", selected: false, enabled: false, onPick: () => undefined },
            { key: "km", label: "km", selected: false, enabled: false, onPick: () => undefined },
            { key: "REPETITIONS", label: "Répétitions", selected: false, enabled: true, onPick: () => undefined },
            { key: "DURATION", label: "Durée", selected: true, enabled: true, onPick: () => undefined },
          ],
        }}
      />,
    );
    for (const key of ["m", "km"]) {
      const node = screen.getByTestId(`keyboard-unit-choice-${key}`, hidden);
      const capsule = StyleSheet.flatten(node.props.style as ViewStyle);
      expect(capsule.opacity).toBeUndefined();
      expect(capsule).toMatchObject({ backgroundColor: "rgba(255, 255, 255, 0.45)" });
      const dimmed = node.findAll((child) => typeof child.type === "string" && StyleSheet.flatten(child.props.style as ViewStyle)?.opacity === 0.35);
      expect(dimmed).toHaveLength(1);
      expect(dimmed[0].findAll((child) => child.props.testID === "bar-glass")).toHaveLength(0);
    }
    const repetitions = StyleSheet.flatten(screen.getByTestId("keyboard-unit-choice-REPETITIONS", hidden).props.style as ViewStyle);
    expect(repetitions.opacity).toBeUndefined();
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

