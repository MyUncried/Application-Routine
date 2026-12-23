import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { numberTarget, type ExecutionParameters, type ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";
import { ExecutionParametersSheet } from "@/features/activities/ExecutionParametersSheet";
import { enterExecutionSheetCell } from "@/features/activities/testing/executionSheetActions";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { colors } from "@/shared/ui/tokens";

/**
 * Demande de Hermann du 04/12/2026 (paramètres d'exécution) : « Lorsqu'un exercice a 1 série identique, l'option "Variables" est
 * grisée [...]. Il faut rendre cette option active tout le temps et si le nombre de séries identiques est égal à 1, alors appuyer sur
 * Variables fait apparaître le tableau des séries variables avec une deuxième série, et les champs à renseigner avec un trait sur fond
 * rouge. Si rien n'est renseigné et qu'on repasse en Identiques, le tableau se remet en mode fixe avec une seule série. Le reste du
 * comportement actuel ne change pas. » Modale (`default`) et en place (`inline`, chaque changement valide passe par le ✓).
 */

jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));

const SERIES_TYPE = "execution-sheet-series-type-control";
const hidden = { includeHiddenElements: true } as const;
const targetID = (row: number) => `execution-sheet-table-row-${row}-target`;
const cellValue = (row: number, column: "target" | "pause" = "target") =>
  String(screen.getByTestId(`execution-sheet-table-row-${row}-${column}-value`, hidden).props.children);
const cellBackground = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID, hidden).props.style).backgroundColor;
const rowCount = () => screen.queryAllByTestId(/^execution-sheet-table-row-\d+$/, hidden).length;
const seriesValue = () => String(screen.getByTestId("execution-sheet-series-value", hidden).props.children);
// Exercice libre déplié (présentation du 23/12/2026, Figma 15249:27521 / 15271:27562) : liens « + Personnaliser chaque série » et
// « Regrouper les séries ». [Segmenté Identiques | Variables en place — remplacé.] La modale garde le segmenté.
const FREE_LINK = { VARIABLE: "execution-sheet-customize-series", UNIFORM: "execution-sheet-group-series" } as const;
let inlineChoice = false;
const choose = (value: "VARIABLE" | "UNIFORM") =>
  fireEvent.press(screen.getByTestId(inlineChoice ? FREE_LINK[value] : `${SERIES_TYPE}-${value}`, hidden));

function single(overrides: Partial<ExecutionParametersInput> = {}): ExecutionParametersInput {
  return {
    version: 6,
    mode: "DURATION",
    series: { kind: "UNIFORM", count: 1, target: numberTarget(90), pauseSeconds: 15, loadKg: 0, workPhases: [] },
    sideMode: "UNILATERAL",
    sideOrder: "BY_SIDE",
    sideRecoverySeconds: 0,
    cadenceBeepIntervalSeconds: 0,
    countdownSeconds: 10,
    endSeconds: 5,
    loadEnabled: false,
    ...overrides,
  };
}

function renderSheet(parent: ExecutionParametersInput, presentation: "default" | "inline") {
  const onApply = jest.fn<(value: ExecutionParameters) => void>();
  render(
    <TestSafeAreaProvider>
      <ExecutionParametersSheet
        parent={parent}
        baseline={null}
        profileSideRecoverySecondsDefault={10}
        presentation={presentation}
        onApply={onApply}
        onCancel={jest.fn()}
      />
    </TestSafeAreaProvider>,
  );
  inlineChoice = presentation === "inline";
  return { onApply };
}

describe.each(["default", "inline"] as const)("Variables à 1 série identique (%s)", (presentation) => {
  it("Variables actif à N = 1 ; appui : tableau à deux séries, la première reprend la série, la deuxième « — » sur fond rouge", () => {
    renderSheet(single(), presentation);
    if (presentation === "default") {
      expect(screen.getByTestId(`${SERIES_TYPE}-VARIABLE`).props.accessibilityState).toMatchObject({ disabled: false });
    } else {
      expect(screen.getByTestId(FREE_LINK.VARIABLE, hidden).props.accessibilityState?.disabled ?? false).toBe(false);
    }
    choose("VARIABLE");
    if (presentation === "default") expect(screen.getByTestId(`${SERIES_TYPE}-VARIABLE`).props.accessibilityState).toMatchObject({ selected: true });
    expect(rowCount()).toBe(2);
    expect(cellValue(1)).toBe("1′30″");
    expect(cellValue(1, "pause")).toBe("15″");
    expect(cellBackground(targetID(1))).not.toBe("#FFD6D3");
    expect(cellValue(2)).toBe("—");
    expect(cellBackground(targetID(2))).toBe("#FFD6D3");
  });

  it("retour en Identiques sans saisie : une seule série, valeurs de la première conservées", () => {
    const { onApply } = renderSheet(single(), presentation);
    choose("VARIABLE");
    choose("UNIFORM");
    expect(screen.queryByTestId("execution-sheet-table", hidden)).toBeNull();
    // En place, des séries identiques se présentent en tableau d'une ligne (écart 2 du 03/12/2026) : nombre lu au ✓ appliqué.
    if (presentation === "default") expect(seriesValue()).toBe("1 série identique");
    if (presentation === "default") fireEvent.press(screen.getByTestId("execution-sheet-validate"));
    expect(onApply.mock.calls.at(-1)![0].series).toMatchObject({ kind: "UNIFORM", count: 1, target: numberTarget(90), pauseSeconds: 15 });
  });

  it("deuxième série renseignée puis Identiques : conversion actuelle (deux séries identiques sur la première)", () => {
    const { onApply } = renderSheet(single(), presentation);
    choose("VARIABLE");
    enterExecutionSheetCell(targetID(2), "45");
    expect(cellValue(2)).toBe("45″");
    expect(cellBackground(targetID(2))).not.toBe("#FFD6D3");
    choose("UNIFORM");
    if (presentation === "default") expect(seriesValue()).toBe("2 séries identiques");
    if (presentation === "default") fireEvent.press(screen.getByTestId("execution-sheet-validate"));
    expect(onApply.mock.calls.at(-1)![0].series).toMatchObject({ kind: "UNIFORM", count: 2, target: numberTarget(90), pauseSeconds: 15 });
  });

  it("deuxième série à renseigner : règle actuelle des valeurs à compléter (✓ indisponible en modale, rien appliqué en place)", () => {
    const { onApply } = renderSheet(single(), presentation);
    choose("VARIABLE");
    if (presentation === "default") {
      expect(screen.getByTestId("execution-sheet-validate").props.accessibilityState).toMatchObject({ disabled: true });
    } else {
      expect(onApply).not.toHaveBeenCalled();
    }
  });
});
