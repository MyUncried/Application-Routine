import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Platform, type TextInput } from "react-native";

import { numberTarget, type ExecutionParameters, type ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";
import { ExecutionParametersSheet } from "@/features/activities/ExecutionParametersSheet";
import { closeExecutionSheetField, showExecutionSheetKeyboard, typeInExecutionSheetCell } from "@/features/activities/testing/executionSheetActions";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Recette iPhone de Hermann du 01/12/2026, modale « Paramètres d'exécution » :
 * - r30-echec-charge (KO) : « toucher 12 kg ne permet pas de le modifier » (page du format À l'échec) ;
 * - constat l : Précédent / Suivant dans un tableau — précisé le 01/12/2026 (remarque b, Hermann : « il faut que le déplacement se
 *   fasse sur les lignes d'une même colonne, puis sur les lignes de la colonne suivante, etc. ») : colonne par colonne.
 *   [Remplacé le 01/12/2026 : lecture « par ligne, de gauche à droite, puis ligne suivante » (ordre D-434 jugé déjà conforme).]
 * Ces tests verrouillent le chemin JS (toucher → focus natif simulé → saisie → application ; ordre de Suivant). Jest ne joue ni le
 * test de toucher natif (hit-test iOS) ni le clavier : la vérification reste à faire sur iPhone.
 */

jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));

const hidden = { includeHiddenElements: true } as const;
const get = (testID: string) => screen.getByTestId(testID, hidden);
const shown = (testID: string) => String(get(`${testID}-value`).props.children);

function failure(overrides: Partial<ExecutionParametersInput> = {}): ExecutionParametersInput {
  return {
    version: 6,
    mode: "REPETITIONS",
    series: { kind: "UNIFORM", count: 3, target: { kind: "FAILURE" }, pauseSeconds: 90, loadKg: 12, workPhases: [] },
    sideMode: "UNILATERAL",
    sideOrder: "BY_SIDE",
    sideRecoverySeconds: 0,
    cadenceBeepIntervalSeconds: 0,
    countdownSeconds: 10,
    endSeconds: 5,
    loadEnabled: true,
    ...overrides,
  } as ExecutionParametersInput;
}

const variableFailure = () =>
  failure({
    series: { kind: "VARIABLE", rows: [10, 8, 6].map((value) => ({ target: numberTarget(value), pauseSeconds: 60, loadKg: 12 })), workPhases: [] },
  } as Partial<ExecutionParametersInput>);

function renderQuickFailure(parent: ExecutionParametersInput, quickVariableTable = false) {
  const onApply = jest.fn<(value: ExecutionParameters) => void>();
  render(
    <TestSafeAreaProvider>
      <ExecutionParametersSheet
        parent={parent}
        profileSideRecoverySecondsDefault={10}
        exerciseSignals="absent"
        movementName="Squats"
        quickFormatName="À l'échec"
        quickFormatKey={"UNTIL_FAILURE" as never}
        quickVariableTable={quickVariableTable}
        onApply={onApply}
        onCancel={jest.fn()}
      />
    </TestSafeAreaProvider>,
  );
  return onApply;
}

/** Focus natif simulé : `focus()` de l'entrée native (appelé par le toucher de la cellule) déclenche son `onFocus`. */
function wireNativeFocus(testID: string) {
  const node = screen.UNSAFE_root.findAll((candidate) => candidate.props.testID === `${testID}-input` && candidate.instance != null)[0];
  if (node === undefined) throw new Error(`entrée native introuvable : ${testID}`);
  const input = node.instance as TextInput;
  input.focus = () => fireEvent(get(`${testID}-input`), "focus");
}

describe("r30-echec-charge — À l'échec, modale ouverte depuis la page du format : toucher la charge ouvre sa saisie", () => {
  it("séries identiques : toucher « 12 kg » donne le focus au champ ; la saisie (15) est appliquée au ✓", () => {
    const onApply = renderQuickFailure(failure());
    expect(shown("execution-sheet-load-input")).toBe("12 kg");
    wireNativeFocus("execution-sheet-load-input");
    fireEvent.press(get("execution-sheet-load-input"));
    expect(get("execution-sheet-load-input").props.accessibilityState).toMatchObject({ selected: true });
    typeInExecutionSheetCell("execution-sheet-load-input", "15");
    closeExecutionSheetField("execution-sheet-load-input");
    expect(shown("execution-sheet-load-input")).toBe("15 kg");
    fireEvent.press(get("execution-sheet-validate"));
    expect(onApply.mock.calls[0]![0].series).toMatchObject({ loadKg: 15 });
  });

  it("séries variables : toucher la charge d'une ligne du tableau donne le focus à sa cellule", () => {
    renderQuickFailure(variableFailure(), true);
    const cell = "execution-sheet-table-row-2-load";
    expect(shown(cell)).toBe("12 kg");
    wireNativeFocus(cell);
    fireEvent.press(get(cell));
    expect(get(cell).props.accessibilityState).toMatchObject({ selected: true });
    typeInExecutionSheetCell(cell, "20");
    closeExecutionSheetField(cell);
    expect(shown(cell)).toBe("20 kg");
  });
});

// [Remplacé le 01/12/2026 — attente antérieure : « par ligne, de gauche à droite, puis ligne suivante » (Cible → Pause → Charge de la
// série 1, puis série 2, série 3 ; Précédent depuis la dernière Charge → Pause 3).]
describe("constat l (remarque b du 01/12/2026) — Précédent / Suivant dans le tableau des séries : colonne par colonne", () => {
  it("Cible des séries 1, 2, 3, puis Pause 1, 2, 3, puis Charge 1, 2, 3 ; Suivant indisponible à la fin ; Précédent revient dans l'ordre inverse", () => {
    const os = Platform.OS;
    Object.defineProperty(Platform, "OS", { configurable: true, get: () => "ios" });
    try {
      renderQuickFailure(variableFailure(), true);
      fireEvent(get("execution-sheet-table-row-1-target-input"), "focus");
      showExecutionSheetKeyboard();
      const active = () =>
        [
          ...new Set(
            screen.UNSAFE_root
              .findAll((node) => typeof node.props.testID === "string" && /^execution-sheet-table-row-\d-(target|pause|load)$/.test(node.props.testID) && node.props.accessibilityState?.selected === true)
              .map((node) => node.props.testID as string),
          ),
        ].join("|");
      const expected = ["target", "pause", "load"].flatMap((cell) => [1, 2, 3].map((row) => `execution-sheet-table-row-${row}-${cell}`));
      const seen = [active()];
      for (let step = 1; step < expected.length; step += 1) {
        act(() => {
          fireEvent.press(get("execution-sheet-keyboard-next"));
        });
        seen.push(active());
      }
      expect(seen).toEqual(expected);
      expect(get("execution-sheet-keyboard-next").props.accessibilityState).toMatchObject({ disabled: true });
      act(() => {
        fireEvent.press(get("execution-sheet-keyboard-previous"));
      });
      expect(active()).toBe("execution-sheet-table-row-2-load");
      expect(get("execution-sheet-keyboard-next").props.accessibilityState).toMatchObject({ disabled: false });
    } finally {
      Object.defineProperty(Platform, "OS", { configurable: true, get: () => os });
    }
  });
});
