import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import { numberTarget, unsetTarget, type ExecutionMode, type ExecutionParameters, type ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";
import { ExecutionParametersSheet } from "@/features/activities/ExecutionParametersSheet";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * D-689 (Hermann, 14/12/2026) : « lorsqu'on déploie une carte de mouvement pour la première fois pour rentrer les paramètres (ajout de
 * mouvements), ou si le Mode n'est pas encore renseigné, seule la ligne Mode doit être déployée, aucune option sélectionnée. Lorsqu'on
 * sélectionne une option, le reste des paramètres se déploie en tiroir. »
 */
const hidden = { includeHiddenElements: true } as const;

function parent(mode: ExecutionMode | null): ExecutionParametersInput {
  return {
    version: 6,
    mode,
    series: { kind: "UNIFORM", count: 1, target: mode === null ? unsetTarget() : numberTarget(10), pauseSeconds: 0, loadKg: 0, workPhases: [] },
    sideMode: "UNILATERAL",
    sideOrder: "BY_SIDE",
    sideRecoverySeconds: 0,
    cadenceBeepIntervalSeconds: 0,
    countdownSeconds: 10,
    endSeconds: 5,
    loadEnabled: false,
  } as ExecutionParametersInput;
}

function renderSheet(mode: ExecutionMode | null, presentation: "inline" | "compositionCard" = "inline") {
  render(
    <TestSafeAreaProvider>
      <ExecutionParametersSheet
        parent={parent(mode)}
        profileSideRecoverySecondsDefault={0}
        exerciseSignals="absent"
        presentation={presentation}
        frameless={presentation === "inline"}
        movementName="Burpees"
        onApply={jest.fn<(value: ExecutionParameters) => void>()}
        onCancel={jest.fn()}
      />
    </TestSafeAreaProvider>,
  );
}

const present = (testID: string) => screen.queryByTestId(testID, hidden) !== null;
const selected = (mode: ExecutionMode) =>
  (screen.getByTestId(`execution-sheet-mode-control-${mode}`, hidden).props.accessibilityState as { readonly selected?: boolean }).selected === true;

describe("D-689 — carte dépliée sans Mode : la ligne Mode seule, le reste en tiroir au choix", () => {
  it("sans Mode : ligne Mode seule, aucune option sélectionnée ; un Mode choisi déploie le reste en tiroir", async () => {
    renderSheet(null);
    expect(present("execution-sheet-row-mode")).toBe(true);
    expect(selected("REPETITIONS")).toBe(false);
    expect(selected("DURATION")).toBe(false);
    // Présentation du tiroir de l'exercice libre (23/12/2026) : cadres Séries | Durée et carte des deux côtés. [Cadre Séries et ligne
    // « Paramètres avancés » — remplacés.]
    expect(present("execution-sheet-free-series-row")).toBe(false);
    expect(present("execution-sheet-frame-sides")).toBe(false);
    await act(async () => {
      fireEvent.press(screen.getByTestId("execution-sheet-mode-control-REPETITIONS", hidden));
    });
    expect(selected("REPETITIONS")).toBe(true);
    expect(present("execution-sheet-mode-drawer-free")).toBe(true);
    expect(present("execution-sheet-free-series-row")).toBe(true);
    expect(present("execution-sheet-frame-sides")).toBe(true);
  });

  it("avec un Mode : rendu inchangé, sans tiroir de Mode", () => {
    renderSheet("REPETITIONS");
    expect(present("execution-sheet-mode-drawer")).toBe(false);
    expect(present("execution-sheet-mode-drawer-execution")).toBe(false);
    expect(present("execution-sheet-mode-drawer-free")).toBe(false);
    expect(present("execution-sheet-free-series-row")).toBe(true);
  });

  it("modale (hors carte dépliée) sans Mode : toutes les lignes, comme avant", () => {
    renderSheet(null, "compositionCard");
    expect(present("execution-sheet-mode-drawer")).toBe(false);
    expect(present("execution-sheet-frame-series")).toBe(true);
  });
});
