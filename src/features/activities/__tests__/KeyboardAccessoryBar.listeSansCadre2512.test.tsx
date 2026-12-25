import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet, type ViewStyle } from "react-native";

import { KeyboardAccessoryBar } from "@/features/activities/KeyboardAccessoryBar";

/**
 * Recette du 25/12/2026, H (Hermann, écran Paliers, paramètre Répétition, clavier ouvert : « appuyer sur l'unité affiche les options jour et
 * semaine mais il faut retirer le cadre englobant et le texte distance, conserver les deux options chacune dans un cadre de même largeur mais
 * ajustée au minimum, et centrés horizontalement sur l'écran ») : liste des unités sans cadre (`bare`). Aucun contrôle visuel : rendu vérifié
 * par Hermann sur iPhone.
 */
const hidden = { includeHiddenElements: true };

function bar(onPick: (key: string) => void, bare = true) {
  return (
    <KeyboardAccessoryBar
      attached
      reduceMotion
      canPrevious
      canNext
      onPrevious={() => undefined}
      onNext={() => undefined}
      onClose={() => undefined}
      failure={null}
      unitMenu={{
        ...(bare ? { bare: true } : {}),
        label: "jours",
        accessibilityLabel: "Unité, jours",
        choices: (["DAY", "WEEK"] as const).map((key) => ({
          key,
          label: key === "DAY" ? "jours" : "semaines",
          selected: key === "DAY",
          enabled: true,
          onPick: () => onPick(key),
        })),
      }}
    />
  );
}

const layout = (testID: string, width: number) =>
  fireEvent(screen.getByTestId(testID, hidden), "layout", { nativeEvent: { layout: { x: 0, y: 0, width, height: 28 } } });
const style = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID, hidden).props.style) as ViewStyle;

describe("Barre du clavier — liste des unités sans cadre (Paliers, Répétition)", () => {
  it("ni cadre « Distance » ni libellé ; deux cadres d'unité centrés horizontalement", () => {
    render(bar(() => undefined));
    fireEvent.press(screen.getByTestId("keyboard-unit"));
    expect(screen.queryByTestId("keyboard-unit-distance", hidden)).toBeNull();
    expect(screen.queryByTestId("keyboard-unit-distance-label", hidden)).toBeNull();
    expect(screen.queryByText("Distance")).toBeNull();
    expect(screen.getByTestId("keyboard-unit-choice-DAY")).toBeTruthy();
    expect(screen.getByTestId("keyboard-unit-choice-WEEK")).toBeTruthy();
    expect(style("keyboard-unit-list")).toMatchObject({ justifyContent: "center", alignItems: "center" });
    // Largeur ajustée au libellé : aucune croissance dans la barre.
    expect(style("keyboard-unit-choice-DAY")).toMatchObject({ flexGrow: 0, flexShrink: 0 });
  });

  it("même largeur pour les deux cadres : celle du plus long libellé", () => {
    render(bar(() => undefined));
    fireEvent.press(screen.getByTestId("keyboard-unit"));
    act(() => layout("keyboard-unit-choice-DAY", 62));
    act(() => layout("keyboard-unit-choice-WEEK", 96));
    expect(style("keyboard-unit-choice-DAY").width).toBe(96);
    expect(style("keyboard-unit-choice-WEEK").width).toBe(96);
  });

  it("unité courante sélectionnée ; un appui la choisit et referme la liste", () => {
    const onPick = jest.fn();
    render(bar(onPick));
    fireEvent.press(screen.getByTestId("keyboard-unit"));
    expect(screen.getByTestId("keyboard-unit-choice-DAY").props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId("keyboard-unit-choice-WEEK").props.accessibilityState).toMatchObject({ selected: false });
    fireEvent.press(screen.getByTestId("keyboard-unit-choice-WEEK"));
    expect(onPick).toHaveBeenCalledWith("WEEK");
    expect(screen.queryByTestId("keyboard-unit-list")).toBeNull();
  });

  it("sans `bare` : cadre « Distance » inchangé", () => {
    render(bar(() => undefined, false));
    fireEvent.press(screen.getByTestId("keyboard-unit"));
    expect(screen.getByTestId("keyboard-unit-distance", hidden)).toBeTruthy();
  });
});
