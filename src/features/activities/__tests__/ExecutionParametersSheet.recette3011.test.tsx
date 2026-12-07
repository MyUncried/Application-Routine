import { describe, expect, it, jest } from "@jest/globals";
import { render, screen, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { numberTarget, type ExecutionParameters, type ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";
import { ExecutionParametersSheet, SHEET_ROW_MIN_HEIGHT } from "@/features/activities/ExecutionParametersSheet";
import { BeforeSessionScreen } from "@/features/execution/BeforeSessionScreen";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Recette iPhone du 30/11/2026 (registre D-630 [renuméroté le 02/12/2026, ex-D-625 de la recette]) : modale « Paramètres d'exécution » — À l'échec (constat G), un seul cadre
 * (constat H), lignes de même hauteur (constat E) ; écran de la séance suivante d'un parcours (d577-parcours v2).
 * Jest ne prouve pas le rendu sur iPhone.
 */
const hidden = { includeHiddenElements: true } as const;
const get = (testID: string) => screen.getByTestId(testID, hidden);
const query = (testID: string) => screen.queryByTestId(testID, hidden);
const styleOf = (testID: string) => StyleSheet.flatten(get(testID).props.style) ?? {};

function uniform(overrides: Partial<ExecutionParametersInput> = {}): ExecutionParametersInput {
  return {
    version: 6,
    mode: "REPETITIONS",
    series: { kind: "UNIFORM", count: 3, target: { kind: "FAILURE" }, pauseSeconds: 90, loadKg: 0, workPhases: [] },
    sideMode: "UNILATERAL",
    sideOrder: "BY_SIDE",
    sideRecoverySeconds: 0,
    cadenceBeepIntervalSeconds: 0,
    countdownSeconds: 10,
    endSeconds: 5,
    loadEnabled: false,
    ...overrides,
  } as ExecutionParametersInput;
}

function renderQuick(key: string, parent: ExecutionParametersInput) {
  render(
    <TestSafeAreaProvider>
      <ExecutionParametersSheet
        parent={parent}
        profileSideRecoverySecondsDefault={10}
        exerciseSignals="absent"
        movementName="Pompes"
        quickFormatName="À l'échec"
        quickFormatKey={key as never}
        onApply={jest.fn<(value: ExecutionParameters) => void>()}
        onCancel={jest.fn()}
      />
    </TestSafeAreaProvider>,
  );
}

describe("constat G — À l'échec : Nombre de séries sous Mode, Pause après chaque série", () => {
  it("séries identiques : « Nombre de séries » dans le groupe Exécution, juste après Mode ; Pause dans le groupe Séries", () => {
    renderQuick("UNTIL_FAILURE", uniform());
    const execution = within(get("execution-sheet-frame-execution"));
    const rows = execution.getAllByTestId(/^execution-sheet-row-(mode|series-count)$/, hidden).map((node) => node.props.testID);
    expect(rows).toEqual(["execution-sheet-row-mode", "execution-sheet-row-series-count"]);
    expect(get("execution-sheet-series-count-value")).toHaveTextContent("3");
    expect(within(get("execution-sheet-frame-series")).getByTestId("execution-sheet-row-pause", hidden)).toBeTruthy();
  });

  it("séries variables (Composition) : le tableau porte le nombre et la pause — aucune des deux lignes", () => {
    const variable = uniform({
      series: { kind: "VARIABLE", rows: [10, 8].map((value) => ({ target: numberTarget(value), pauseSeconds: 60, loadKg: 0 })), workPhases: [] },
    } as Partial<ExecutionParametersInput>);
    render(
      <TestSafeAreaProvider>
        <ExecutionParametersSheet
          parent={variable}
          profileSideRecoverySecondsDefault={10}
          exerciseSignals="absent"
          movementName="Pompes"
          quickFormatName="À l'échec"
          quickFormatKey={"UNTIL_FAILURE" as never}
          quickVariableTable
          onApply={jest.fn<(value: ExecutionParameters) => void>()}
          onCancel={jest.fn()}
        />
      </TestSafeAreaProvider>,
    );
    expect(query("execution-sheet-row-series-count")).toBeNull();
    expect(query("execution-sheet-row-pause")).toBeNull();
  });

  it("Renforcement inchangé : « Nombre de séries » reste sous la valeur de la série (groupe Séries)", () => {
    renderQuick("STRENGTH", uniform({ series: { kind: "UNIFORM", count: 3, target: numberTarget(10), pauseSeconds: 90, loadKg: 0, workPhases: [] } } as Partial<ExecutionParametersInput>));
    expect(within(get("execution-sheet-frame-series")).getByTestId("execution-sheet-row-series-count", hidden)).toBeTruthy();
  });
});

describe("constats H et E — un seul cadre, lignes de même hauteur", () => {
  it("groupes joints : premier arrondi en haut sans trait, suivants sans écart avec un trait en tête ; lignes de 44", () => {
    renderQuick("UNTIL_FAILURE", uniform());
    expect(query("execution-sheet-frame-execution-divider")).toBeNull();
    expect(styleOf("execution-sheet-frame-execution")).toMatchObject({ borderRadius: 12, borderBottomLeftRadius: 0, paddingBottom: 0 });
    expect(styleOf("execution-sheet-frame-series")).toMatchObject({ marginTop: 0, borderTopLeftRadius: 0, paddingTop: 0 });
    expect(get("execution-sheet-frame-series-divider")).toBeTruthy();
    for (const id of ["execution-sheet-row-mode-line", "execution-sheet-row-series-count-line", "execution-sheet-row-pause-line", "execution-sheet-row-load-line"]) {
      expect(styleOf(id).minHeight).toBe(SHEET_ROW_MIN_HEIGHT);
    }
  });
});

describe("d577-parcours v2 — écran de démarrage de la séance suivante", () => {
  const renderBefore = (mode: "NEXT" | "FULL") =>
    render(
      <TestSafeAreaProvider>
        <BeforeSessionScreen mode={mode} title="Séance B" lines={[]} painOption={false} startLabel="Appuyer pour démarrer la 2ème séance" onBack={jest.fn()} onStart={jest.fn()} />
      </TestSafeAreaProvider>,
    );

  it("séance suivante : fond opaque sous les voiles (rien de l'écran d'exécution dessous) ; cadre centré ; libellé du rang", () => {
    renderBefore("NEXT");
    expect(styleOf("before-session-opaque-base")).toMatchObject({ backgroundColor: "#FFFFFF" });
    expect(get("before-session-start-label")).toHaveTextContent("Appuyer pour démarrer la 2ème séance");
  });

  it("premier départ : voiles seuls, sans fond opaque", () => {
    renderBefore("FULL");
    expect(query("before-session-opaque-base")).toBeNull();
  });
});
