import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import { numberTarget, type ExecutionMode, type ExecutionParameters, type ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";
import { ExecutionParametersSheet } from "@/features/activities/ExecutionParametersSheet";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Recette iPhone du 08/12/2026 (Hermann, f) : « AMRAP un seul exercice en boucle : sélection du mode durée, après le message la durée
 * reste sélectionnée. Il faut que durée ne soit pas sélectionné (si un autre mode était déjà sélectionné, revenir dessus, si aucun mode
 * ne l'était, n'en sélectionner aucun). » — `modeRefused` : un mode refusé par l'hôte ne change pas le Mode du Brouillon.
 */
const hidden = { includeHiddenElements: true } as const;

function parent(mode: ExecutionMode | null): ExecutionParametersInput {
  return {
    version: 6,
    mode,
    series: { kind: "UNIFORM", count: 1, target: numberTarget(10), pauseSeconds: 0, loadKg: 0, workPhases: [] },
    sideMode: "UNILATERAL",
    sideOrder: "BY_SIDE",
    sideRecoverySeconds: 5,
    cadenceBeepIntervalSeconds: 1,
    countdownSeconds: 10,
    endSeconds: 5,
    loadEnabled: false,
  } as ExecutionParametersInput;
}

const selected = (mode: ExecutionMode) =>
  (screen.getByTestId(`execution-sheet-mode-control-${mode}`, hidden).props.accessibilityState as { readonly selected?: boolean }).selected === true;

function renderSheet(mode: ExecutionMode | null, modeRefused: (mode: ExecutionMode) => boolean) {
  render(
    <TestSafeAreaProvider>
      <ExecutionParametersSheet
        parent={parent(mode)}
        profileSideRecoverySecondsDefault={10}
        exerciseSignals="absent"
        presentation="inline"
        frameless
        movementName="Burpees"
        modeRefused={modeRefused}
        onApply={jest.fn<(value: ExecutionParameters) => void>()}
        onCancel={jest.fn()}
      />
    </TestSafeAreaProvider>,
  );
}

describe("Mode refusé par l'hôte (recette du 08/12/2026, f)", () => {
  it("aucun mode choisi : la Durée refusée n'est pas sélectionnée, aucun mode ne l'est", async () => {
    const refused = jest.fn((mode: ExecutionMode) => mode === "DURATION");
    renderSheet(null, refused);
    expect(selected("REPETITIONS")).toBe(false);
    expect(selected("DURATION")).toBe(false);
    await act(async () => {
      fireEvent.press(screen.getByTestId("execution-sheet-mode-control-DURATION", hidden));
    });
    expect(refused).toHaveBeenCalledWith("DURATION");
    expect(selected("DURATION")).toBe(false);
    expect(selected("REPETITIONS")).toBe(false);
  });

  it("Répétitions choisi : la Durée refusée n'est pas sélectionnée, Répétitions le reste ; un mode admis est appliqué", async () => {
    const refused = jest.fn((mode: ExecutionMode) => mode === "DURATION");
    renderSheet(null, refused);
    await act(async () => {
      fireEvent.press(screen.getByTestId("execution-sheet-mode-control-REPETITIONS", hidden));
    });
    expect(selected("REPETITIONS")).toBe(true);
    await act(async () => {
      fireEvent.press(screen.getByTestId("execution-sheet-mode-control-DURATION", hidden));
    });
    expect(selected("DURATION")).toBe(false);
    expect(selected("REPETITIONS")).toBe(true);
  });
});
