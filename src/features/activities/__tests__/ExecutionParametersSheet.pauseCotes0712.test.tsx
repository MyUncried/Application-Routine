import { describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";

import { numberTarget, type ExecutionParameters, type ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";
import { ExecutionParametersSheet } from "@/features/activities/ExecutionParametersSheet";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Recette du 07/12/2026 (Hermann : « Si le changement de côté est activé, la pause au changement de côté est une variable avec une
 * ligne visible, pourquoi a-t-elle disparu ? ») : dans la modale d'un mouvement de format, « De chaque côté » sur Avec montre la
 * ligne « Pause entre les côtés » (régression de D-604, 25/11). Retraits écrits conservés : For time, EMOM en Répétitions.
 */
const hidden = { includeHiddenElements: true } as const;
const query = (testID: string) => screen.queryByTestId(testID, hidden);

function parent(sideMode: "RIGHT_LEFT" | "UNILATERAL"): ExecutionParametersInput {
  return {
    version: 6,
    mode: "REPETITIONS",
    series: { kind: "UNIFORM", count: 3, target: numberTarget(12), pauseSeconds: 0, loadKg: 0, workPhases: [] },
    sideMode,
    sideOrder: "BY_SIDE",
    sideRecoverySeconds: 5,
    cadenceBeepIntervalSeconds: 1,
    countdownSeconds: 10,
    endSeconds: 5,
    loadEnabled: false,
  } as ExecutionParametersInput;
}

function renderQuick(key: string, sideMode: "RIGHT_LEFT" | "UNILATERAL") {
  render(
    <TestSafeAreaProvider>
      <ExecutionParametersSheet
        parent={parent(sideMode)}
        profileSideRecoverySecondsDefault={10}
        exerciseSignals="absent"
        movementName="Bhujangasana"
        quickFormatName="Format"
        quickFormatKey={key as never}
        onApply={jest.fn<(value: ExecutionParameters) => void>()}
        onCancel={jest.fn()}
      />
    </TestSafeAreaProvider>,
  );
}

describe("Pause entre les côtés visible dès que « De chaque côté » est sur Avec (recette du 07/12/2026)", () => {
  it.each(["PROGRESSION", "STRENGTH", "TABATA", "INTERVALS_30_30", "SUPERSET", "UNTIL_FAILURE"])("%s : ligne présente sous Avec, absente sous Sans", (key) => {
    renderQuick(key, "RIGHT_LEFT");
    expect(query("execution-sheet-row-side-recovery")).not.toBeNull();
    screen.unmount();
    renderQuick(key, "UNILATERAL");
    expect(query("execution-sheet-row-side-recovery")).toBeNull();
  });
});
