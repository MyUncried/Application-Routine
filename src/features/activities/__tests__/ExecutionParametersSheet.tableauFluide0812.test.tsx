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
/** Cadres de tableau des séries montés (identiques ou variables). */
const frames = () => [...screen.queryAllByTestId("execution-sheet-uniform-table", hidden), ...screen.queryAllByTestId("execution-sheet-table", hidden)];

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

describe("Tableau des séries de l'exercice libre déplié — bascule Identiques ↔ Variables fluide (recette du 08/12/2026)", () => {
  it("un seul cadre de tableau, le même, au travers de la bascule ; en-tête des colonnes communes et valeurs de la première ligne conservés", () => {
    renderInline();
    const frame = get("execution-sheet-uniform-table");
    const loadHeader = get("execution-sheet-table-header-load");
    const pauseHeader = get("execution-sheet-table-header-pause");
    const leadGap = get("execution-sheet-table-header-lead-gap");
    expect(frames()).toHaveLength(1);
    expect(String(get("execution-sheet-uniform-header-count").props.children)).toBe("Nb séries");
    expect(query("execution-sheet-uniform-count")).not.toBeNull();
    expect(rows()).toBe(0);
    const uniformTarget = String(get("execution-sheet-target-value").props.children);
    const uniformPause = String(get("execution-sheet-pause-value").props.children);

    // Identiques → Variables : même cadre (testID du tableau des séries variables), même en-tête ; trois lignes « Série n ».
    fireEvent.press(get("execution-sheet-series-type-control-VARIABLE"));
    expect(frames()).toHaveLength(1);
    expect(get("execution-sheet-table")).toBe(frame);
    expect(query("execution-sheet-uniform-table")).toBeNull();
    expect(get("execution-sheet-table-header-load")).toBe(loadHeader);
    expect(get("execution-sheet-table-header-pause")).toBe(pauseHeader);
    expect(get("execution-sheet-table-header-lead-gap")).toBe(leadGap);
    expect(String(get("execution-sheet-table-header-series").props.children)).toBe("#");
    expect(query("execution-sheet-uniform-header-count")).toBeNull();
    expect(rows()).toBe(3);
    expect(screen.getAllByText(/^Série [123]$/u, hidden)).toHaveLength(3);
    // Valeurs de la première ligne : celles des séries identiques.
    expect(String(get("execution-sheet-table-row-1-target-value").props.children)).toBe(uniformTarget);
    expect(String(get("execution-sheet-table-row-1-pause-value").props.children)).toBe(uniformPause);
    // « + Ajouter une série » et le séparateur qui le suit, dans le groupe, sous le tableau.
    expect(query("execution-sheet-add-series")).not.toBeNull();
    expect(query("execution-sheet-add-series-divider")).not.toBeNull();

    // Variables → Identiques (deux rendus : sortie des lignes posée, puis passage) : toujours le même cadre et le même en-tête.
    fireEvent.press(get("execution-sheet-series-type-control-UNIFORM"));
    expect(frames()).toHaveLength(1);
    expect(get("execution-sheet-uniform-table")).toBe(frame);
    expect(query("execution-sheet-table")).toBeNull();
    expect(get("execution-sheet-table-header-load")).toBe(loadHeader);
    expect(get("execution-sheet-table-header-pause")).toBe(pauseHeader);
    expect(String(get("execution-sheet-uniform-header-count").props.children)).toBe("Nb séries");
    expect(query("execution-sheet-table-header-series")).toBeNull();
    expect(rows()).toBe(0);
    expect(String(get("execution-sheet-target-value").props.children)).toBe(uniformTarget);
    expect(String(get("execution-sheet-pause-value").props.children)).toBe(uniformPause);
    expect(query("execution-sheet-add-series")).toBeNull();
    expect(query("execution-sheet-add-series-divider")).toBeNull();
  });
});
