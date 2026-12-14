import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";

import { numberTarget, type ExecutionParameters, type ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";
import { ExecutionParametersSheet } from "@/features/activities/ExecutionParametersSheet";
import { closeExecutionSheetField, openExecutionSheetField, showExecutionSheetKeyboard } from "@/features/activities/testing/executionSheetActions";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * D-688 (D-688 provisoire de la branche documentaire) (Hermann, 14/12/2026) — suppression de la ligne « Condition d'arrêt » :
 * (1) la ligne n'est plus affichée ; le bouton « À l'échec » de la barre du clavier la remplace ;
 * (2) séries identiques : le bouton de la Cible commune vaut pour toutes les séries (la Cible reste affichée à l'échec) ;
 * (4) « Résultat mesuré » suit la valeur des cellules : affiché en Durée dès qu'une série vise un objectif, masqué si toutes sont
 *     « À l'échec », affiché en séries variables mixtes.
 */

jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined), impactAsync: jest.fn(async () => undefined), ImpactFeedbackStyle: { Medium: "medium" } }));

const hidden = { includeHiddenElements: true } as const;
const get = (testID: string) => screen.getByTestId(testID, hidden);
const query = (testID: string) => screen.queryByTestId(testID, hidden);
const FAILURE = { kind: "FAILURE" as const };

function params(overrides: Partial<ExecutionParametersInput> = {}): ExecutionParametersInput {
  return {
    version: 6,
    mode: "DURATION",
    series: { kind: "UNIFORM", count: 3, target: numberTarget(30), pauseSeconds: 45, loadKg: 0, workPhases: [] },
    sideMode: "UNILATERAL",
    sideOrder: "BY_SIDE",
    sideRecoverySeconds: 5,
    cadenceBeepIntervalSeconds: 0,
    countdownSeconds: 10,
    endSeconds: 5,
    loadEnabled: false,
    ...overrides,
  };
}

function renderSheet(parent: ExecutionParametersInput, inline = false) {
  const onApply = jest.fn<(value: ExecutionParameters) => void>();
  render(
    <TestSafeAreaProvider>
      <ExecutionParametersSheet
        parent={parent}
        profileSideRecoverySecondsDefault={10}
        exerciseSignals="absent"
        distance={{ unitSystem: "METRIC", onNotice: () => undefined }}
        {...(inline ? { presentation: "inline" as const, frameless: true, formatLook: true } : {})}
        onApply={onApply}
        onCancel={() => undefined}
      />
    </TestSafeAreaProvider>,
  );
  return { onApply };
}

type UniformTarget = Extract<ExecutionParametersInput["series"], { kind: "UNIFORM" }>["target"];
const uniform = (target: UniformTarget) =>
  params({ series: { kind: "UNIFORM", count: 3, target, pauseSeconds: 45, loadKg: 0, workPhases: [] } });
const variable = (...targets: readonly UniformTarget[]) =>
  params({ series: { kind: "VARIABLE", rows: targets.map((target) => ({ target, pauseSeconds: 0, loadKg: 0 })), workPhases: [] } });

describe("D-688 (1) — plus de ligne « Condition d'arrêt »", () => {
  it.each([
    ["feuille, séries identiques", uniform(numberTarget(30)), false],
    ["feuille, séries identiques à l'échec", uniform(FAILURE), false],
    ["feuille, séries variables mixtes", variable(numberTarget(20), FAILURE), false],
    ["exercice libre déplié, séries identiques", uniform(numberTarget(30)), true],
    ["exercice libre déplié, séries variables", variable(numberTarget(20), numberTarget(30)), true],
  ])("%s : ni ligne ni contrôle", (_label, parent, inline) => {
    renderSheet(parent, inline);
    expect(query("execution-sheet-row-stop-condition")).toBeNull();
    expect(query("execution-sheet-stop-condition-control")).toBeNull();
    expect(screen.queryByText("Condition d’arrêt", hidden)).toBeNull();
  });
});

describe("D-688 (2) — séries identiques : le bouton « À l'échec » de la Cible commune vaut pour toutes les séries", () => {
  it("feuille : Cible commune affichée à l'échec ; le bouton bascule à l'échec puis revient à l'objectif ; toutes les séries suivent", () => {
    const { onApply } = renderSheet(uniform(numberTarget(30)));
    showExecutionSheetKeyboard();
    openExecutionSheetField("execution-sheet-target");
    fireEvent.press(get("execution-sheet-keyboard-failure"));
    expect(query("execution-sheet-row-target")).not.toBeNull();
    expect(String(get("execution-sheet-target-value").props.children)).toBe("à l’échec");
    closeExecutionSheetField("execution-sheet-target");
    fireEvent.press(get("execution-sheet-validate"));
    expect(onApply.mock.calls.at(-1)?.[0].series).toMatchObject({ kind: "UNIFORM", count: 3, target: { kind: "FAILURE" } });
  });

  it("feuille ouverte à l'échec : Cible commune affichée « à l’échec », le bouton la rend à l'objectif", () => {
    renderSheet(uniform(FAILURE));
    expect(String(get("execution-sheet-target-value").props.children)).toBe("à l’échec");
    showExecutionSheetKeyboard();
    openExecutionSheetField("execution-sheet-target");
    expect(get("execution-sheet-keyboard-failure")).toBeTruthy();
    fireEvent.press(get("execution-sheet-keyboard-failure"));
    expect(String(get("execution-sheet-target-value").props.children)).not.toBe("à l’échec");
  });
});

describe("D-688 (4) — « Résultat mesuré » selon la valeur des cellules (Durée)", () => {
  it("séries identiques à l'objectif : affiché", () => {
    renderSheet(uniform(numberTarget(30)));
    expect(query("execution-sheet-row-result-measure")).not.toBeNull();
  });

  it("séries identiques à l'échec : masqué", () => {
    renderSheet(uniform(FAILURE));
    expect(query("execution-sheet-row-result-measure")).toBeNull();
  });

  it("séries variables toutes à l'objectif : affiché", () => {
    renderSheet(variable(numberTarget(20), numberTarget(30)));
    expect(query("execution-sheet-row-result-measure")).not.toBeNull();
  });

  it("séries variables toutes à l'échec : masqué", () => {
    renderSheet(variable(FAILURE, FAILURE));
    expect(query("execution-sheet-row-result-measure")).toBeNull();
  });

  it("séries variables mixtes (« 00:20 » puis « À l'échec ») : affiché", () => {
    renderSheet(variable(numberTarget(20), FAILURE));
    expect(query("execution-sheet-row-result-measure")).not.toBeNull();
  });

  it("séries identiques : le bouton « À l'échec » du clavier masque la ligne, puis la rétablit", () => {
    renderSheet(uniform(numberTarget(30)));
    showExecutionSheetKeyboard();
    openExecutionSheetField("execution-sheet-target");
    fireEvent.press(get("execution-sheet-keyboard-failure"));
    expect(query("execution-sheet-row-result-measure")).toBeNull();
    fireEvent.press(get("execution-sheet-keyboard-failure"));
    expect(query("execution-sheet-row-result-measure")).not.toBeNull();
  });
});
