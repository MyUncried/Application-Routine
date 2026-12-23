import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";

import { numberTarget, type ExecutionParameters, type ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";
import { ExecutionParametersSheet } from "@/features/activities/ExecutionParametersSheet";
import { closeExecutionSheetField, hideExecutionSheetKeyboard, openExecutionSheetField, showExecutionSheetKeyboard } from "@/features/activities/testing/executionSheetActions";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Recette iPhone du 08/12/2026 (Hermann) : « Lors du passage de la série fixe à variable, le tableau et les colonnes du tableau
 * s'effacent et réapparaissent. Les colonnes identiques ne doivent pas changer, le tableau doit s'étendre et se raccourcir de manière
 * fluide, sans apparition / disparition. »
 *
 * Exercice libre déplié (Composition, `presentation="inline"`) : un seul cadre de tableau reste monté au travers de la bascule
 * Identiques ↔ Variables — mêmes instances du cadre et des titres des colonnes communes (cible, Charge, Pause) ; seule la colonne de
 * tête change (« Nb séries » ↔ « # », nombre ↔ « Série 1 »). Jest ne joue aucune animation : le fondu enchaîné de la colonne de tête,
 * l'agrandissement et le raccourcissement du tableau se jugent sur iPhone.
 */
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));

const hidden = { includeHiddenElements: true } as const;
const get = (testID: string) => screen.getByTestId(testID, hidden);
const query = (testID: string) => screen.queryByTestId(testID, hidden);
const rows = () => screen.queryAllByTestId(/^execution-sheet-table-row-\d+$/u, hidden).length;

const parent: ExecutionParametersInput = {
  version: 6,
  mode: "REPETITIONS",
  series: { kind: "UNIFORM", count: 3, target: numberTarget(12), pauseSeconds: 45, loadKg: 0, workPhases: [] },
  sideMode: "UNILATERAL",
  sideOrder: "BY_SIDE",
  sideRecoverySeconds: 5,
  cadenceBeepIntervalSeconds: 0,
  countdownSeconds: 10,
  endSeconds: 5,
  loadEnabled: false,
};

function renderInline() {
  const onApply = jest.fn<(value: ExecutionParameters) => void>();
  render(
    <TestSafeAreaProvider>
      <ExecutionParametersSheet
        parent={parent}
        profileSideRecoverySecondsDefault={10}
        exerciseSignals="absent"
        presentation="inline"
        frameless
        formatLook
        onApply={onApply}
        onCancel={() => undefined}
      />
    </TestSafeAreaProvider>,
  );
  return { onApply };
}

describe("Clavier du tableau des séries identiques (autres remarques b et c du 08/12/2026)", () => {
  it("« À l'échec » dans la barre du clavier de la Cible commune ; affiché aussitôt dans la case ; de nouveau : la valeur revient", () => {
    renderInline();
    openExecutionSheetField("execution-sheet-target");
    showExecutionSheetKeyboard();
    const failure = () => get("execution-sheet-keyboard-failure");
    const shown = () => String(get("execution-sheet-target-value").props.children);
    expect(failure().props.accessibilityState).toMatchObject({ selected: false });
    fireEvent.press(failure());
    expect(shown()).toBe("à l’échec");
    expect(failure().props.accessibilityState).toMatchObject({ selected: true });
    fireEvent.press(failure());
    expect(shown()).toBe("12");
    fireEvent.press(failure());
    closeExecutionSheetField("execution-sheet-target");
    hideExecutionSheetKeyboard();
    expect(shown()).toBe("à l’échec");
  });
});

/*
 * [Recette du 08/12/2026 : « un seul cadre de tableau, le même, au travers de la bascule » — remplacé le 23/12/2026 (présentation du
 * tiroir de l'exercice libre, Figma 15249:27521 / 15271:27562) : en séries identiques, cadres Séries | Durée et Charge | Pause, sans
 * tableau ; le tableau n'existe qu'en séries variables. Les valeurs passent de l'un à l'autre comme avant.]
 */
describe("Exercice libre déplié — séries identiques ↔ variables (présentation du 23/12/2026)", () => {
  it("« + Personnaliser chaque série » ouvre le tableau avec les valeurs des cadres ; « Regrouper les séries » revient aux cadres", () => {
    renderInline();
    expect(query("execution-sheet-free-series-row")).not.toBeNull();
    expect(query("execution-sheet-table")).toBeNull();
    const uniformTarget = String(get("execution-sheet-target-value").props.children);
    const uniformPause = String(get("execution-sheet-pause-value").props.children);

    fireEvent.press(get("execution-sheet-customize-series"));
    expect(query("execution-sheet-table")).not.toBeNull();
    expect(query("execution-sheet-free-series-row")).toBeNull();
    expect(query("execution-sheet-free-load-row")).toBeNull();
    expect(rows()).toBe(3);
    expect(String(get("execution-sheet-table-row-1-target-value").props.children)).toBe(uniformTarget);
    expect(String(get("execution-sheet-table-row-1-pause-value").props.children)).toBe(uniformPause);
    expect(query("execution-sheet-add-series")).not.toBeNull();
    expect(query("execution-sheet-group-series")).not.toBeNull();

    fireEvent.press(get("execution-sheet-group-series"));
    expect(query("execution-sheet-table")).toBeNull();
    expect(query("execution-sheet-free-series-row")).not.toBeNull();
    expect(String(get("execution-sheet-target-value").props.children)).toBe(uniformTarget);
    expect(String(get("execution-sheet-pause-value").props.children)).toBe(uniformPause);
  });
});
