import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";

import { numberTarget, type ExecutionParameters, type ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";
import { ExecutionParametersSheet } from "@/features/activities/ExecutionParametersSheet";
import { SwipeScrollLockContext } from "@/shared/ui/swipeScrollLock";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Recette iPhone du 08/12/2026 (Hermann, i) : « tableau de séries variables : déplacement d'une ligne : après l'appui long, l'écran
 * bouge en même temps que la ligne, il faut que l'écran reste figé pendant le déplacement. » — le glisser d'une série variable prend le
 * verrou de défilement de la liste hôte (`SwipeScrollLockContext`, fourni par la Composition) et le rend au lâcher. Jest ne joue aucun
 * défilement natif : l'immobilité de l'écran se vérifie sur iPhone.
 */
const hidden = { includeHiddenElements: true } as const;

const parent: ExecutionParametersInput = {
  version: 6,
  mode: "DURATION",
  series: {
    kind: "VARIABLE",
    rows: [
      { target: numberTarget(30), pauseSeconds: 5, loadKg: 0 },
      { target: numberTarget(45), pauseSeconds: 10, loadKg: 0 },
      { target: numberTarget(60), pauseSeconds: 15, loadKg: 0 },
    ],
    workPhases: [],
  },
  sideMode: "UNILATERAL",
  sideOrder: "BY_SIDE",
  sideRecoverySeconds: 0,
  cadenceBeepIntervalSeconds: 0,
  countdownSeconds: 10,
  endSeconds: 5,
  loadEnabled: false,
} as ExecutionParametersInput;

describe("Glisser d'une série variable — écran figé (recette du 08/12/2026, i)", () => {
  it("la prise verrouille le défilement de la liste hôte, le lâcher le rend ; un seul verrou pendant le glisser", () => {
    const lock = jest.fn<(locked: boolean) => void>();
    render(
      <TestSafeAreaProvider>
        <SwipeScrollLockContext.Provider value={lock}>
          <ExecutionParametersSheet
            parent={parent}
            profileSideRecoverySecondsDefault={10}
            exerciseSignals="absent"
            onApply={jest.fn<(value: ExecutionParameters) => void>()}
            onCancel={jest.fn()}
          />
        </SwipeScrollLockContext.Provider>
      </TestSafeAreaProvider>,
    );
    expect(lock).not.toHaveBeenCalled();
    const handle = () => screen.getByTestId("execution-sheet-table-row-1-handle", hidden);
    fireEvent(handle(), "responderGrant", { nativeEvent: { pageY: 100 } });
    expect(lock.mock.calls).toEqual([[true]]);
    fireEvent(handle(), "responderMove", { nativeEvent: { pageY: 140 } });
    fireEvent(handle(), "responderMove", { nativeEvent: { pageY: 160 } });
    expect(lock.mock.calls).toEqual([[true]]);
    fireEvent(handle(), "responderRelease", { nativeEvent: { pageY: 160 } });
    expect(lock.mock.calls).toEqual([[true], [false]]);
  });
});
