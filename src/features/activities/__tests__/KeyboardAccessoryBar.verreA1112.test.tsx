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
  it("barre rattachée sous Liquid Glass : fond transparent, capsules translucides sans verre natif (vidéo du 12/12/2026), « Fermer » bleu", () => {
    mockGlassAvailable = true;
    render(bar(true));
    expect(StyleSheet.flatten(screen.getByTestId("execution-sheet-keyboard-bar", hidden).props.style)).toMatchObject({ backgroundColor: "transparent" });
    // Vidéo du 12/12/2026 (02:33) : le verre natif clignotait à chaque rechargement et pendant les fondus — retiré.
    expect(screen.queryAllByTestId("bar-glass", hidden)).toHaveLength(0);
    const capsule = (id: string) => StyleSheet.flatten(screen.getByTestId(id, hidden).props.style);
    expect(capsule("execution-sheet-keyboard-failure")).toMatchObject({ backgroundColor: "rgba(255, 255, 255, 0.8)", borderRadius: 18, shadowOpacity: 0.3 });
    expect(capsule("execution-sheet-keyboard-failure").overflow).toBeUndefined();
    expect(capsule("execution-sheet-keyboard-close")).toMatchObject({ backgroundColor: "#0508E5E6", borderRadius: 18 });
  });

  it("seul le bouton appuyé change d'aspect", () => {
    mockGlassAvailable = true;
    render(bar(true));
    const styleFn = (id: string) => {
      type Node = { props: { style?: unknown }; parent: Node | null };
      let node: Node | null = screen.getByTestId(id, hidden) as unknown as Node;
      while (node !== null && typeof node.props.style !== "function") node = node.parent;
      if (node === null) throw new Error(`style à fonction introuvable pour ${id}`);
      return node.props.style as (state: { pressed: boolean }) => ViewStyle;
    };
    const failure = styleFn("execution-sheet-keyboard-failure");
    expect(StyleSheet.flatten(failure({ pressed: true }))).toMatchObject({ backgroundColor: "rgba(205, 210, 220, 0.85)" });
    expect(StyleSheet.flatten(failure({ pressed: false }))).toMatchObject({ backgroundColor: "rgba(255, 255, 255, 0.8)" });
    const close = styleFn("execution-sheet-keyboard-close");
    expect(StyleSheet.flatten(close({ pressed: true }))).toMatchObject({ backgroundColor: "#0508E5A6" });
    expect(StyleSheet.flatten(close({ pressed: false }))).toMatchObject({ backgroundColor: "#0508E5E6" });
  });

  it("second retour du 12/12/2026 : liseré blanc fin sur chaque capsule", () => {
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
    // 12/12/2026 (Figma 14479:25882) : « m » et « km » sont des cadres d'unité du cadre « Distance » — cadre toujours visible (fond
    // bleu à 8 %, contour à 35 %), seul le libellé est atténué.
    for (const key of ["m", "km"]) {
      const node = screen.getByTestId(`keyboard-unit-choice-${key}`, hidden);
      const frame = StyleSheet.flatten(node.props.style as ViewStyle);
      expect(frame.opacity).toBeUndefined();
      expect(frame).toMatchObject({ backgroundColor: "rgba(92, 77, 255, 0.08)", borderColor: "rgba(92, 77, 255, 0.35)" });
      const dimmed = node.findAll((child) => typeof child.type === "string" && StyleSheet.flatten(child.props.style as ViewStyle)?.opacity === 0.35);
      expect(dimmed.length).toBeGreaterThanOrEqual(1);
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

