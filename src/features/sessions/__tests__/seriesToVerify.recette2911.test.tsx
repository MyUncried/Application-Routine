import { describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { numberTarget, type ExecutionParameters, type ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";
import { uniformParameters, variableParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { adaptEnteringExercise, applyNatureChange, enterCircuit } from "@/domain/sessions/circuit";
import { createEmptyDraft, createExerciseDraft, exerciseEquals, withSeriesVerified, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { ExecutionParametersSheet } from "@/features/activities/ExecutionParametersSheet";
import { formatOccurrenceCardPrescription } from "@/features/sessions/compositionPresentation";
import { strings } from "@/shared/i18n";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { toVerifyColors } from "@/shared/ui/toVerifyColors";

/**
 * Recette iPhone du 29/11/2026 (Hermann : « Un exercice libre bird-dog, 12 répétitions, ajouté à un circuit Progression de 3 tours
 * alternés : des répétitions identiques sont ajoutées, mais pas affichées dans la modale. Il manque le tableau des séries variables avec
 * les trois valeurs avec un statut "à vérifier". » ; arbitrage du même jour : tout Circuit alterné, toutes les valeurs, statut levé au ✓,
 * composition seule). Jest ne prouve pas le rendu sur iPhone.
 */

jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));

const hidden = { includeHiddenElements: true } as const;

function exercise(executionParameters: ExecutionParametersInput, extra: Partial<SessionDraftExercise> = {}): SessionDraftExercise {
  return { ...createExerciseDraft("bird-dog"), structuralPosition: "IN_TOUR", name: "Bird-dog", executionParameters, ...extra };
}

describe("entrée en alternance : séries recopiées « à vérifier »", () => {
  it("1 × 12 rép. entré dans un Circuit alterné de 3 tours : 12 · 12 · 12 en séries variables, marqué", () => {
    const entered = adaptEnteringExercise(exercise(uniformParameters({ mode: "REPETITIONS", count: 1, target: 12 })), 3);
    expect(entered.executionParameters.series).toMatchObject({
      kind: "VARIABLE",
      rows: [{ target: numberTarget(12) }, { target: numberTarget(12) }, { target: numberTarget(12) }],
    });
    expect(entered.seriesToVerify).toBe(true);
  });

  it("aucune série recopiée (autant ou plus de séries que de tours) : rien n'est marqué", () => {
    const same = adaptEnteringExercise(exercise(uniformParameters({ mode: "REPETITIONS", count: 3, target: 12 })), 3);
    expect(same.seriesToVerify).toBeUndefined();
    const more = adaptEnteringExercise(exercise(variableParameters({ mode: "REPETITIONS", rows: [[10, 0], [12, 0], [14, 0], [16, 0]] })), 3);
    expect(more.seriesToVerify).toBeUndefined();
  });

  it("EMOM simple : séries ajoutées à renseigner, sans recopie, donc sans marque", () => {
    const emom = adaptEnteringExercise(exercise(uniformParameters({ mode: "REPETITIONS", count: 1, target: 12 }), { format: { key: "EMOM", settings: {} } as SessionDraftExercise["format"] }), 3);
    expect(emom.seriesToVerify).toBeUndefined();
  });

  it("entrée dans un Circuit alterné (ancien modèle) et passage en alternance : même règle", () => {
    const draft = { ...createEmptyDraft(), name: "Séance", circuitNature: "SERIES" as const, tourRepeatCount: 3, exercises: [] };
    expect(enterCircuit(draft, exercise(uniformParameters({ mode: "REPETITIONS", count: 1, target: 12 }))).seriesToVerify).toBe(true);
    const grouped = { ...draft, circuitNature: "TOURS" as const, exercises: [exercise(uniformParameters({ mode: "REPETITIONS", count: 1, target: 12 }))] };
    expect(applyNatureChange(grouped, "SERIES").exercises[0]!.seriesToVerify).toBe(true);
  });

  it("marque de brouillon seulement : levée par le ✓, jamais comparée", () => {
    const marked = adaptEnteringExercise(exercise(uniformParameters({ mode: "REPETITIONS", count: 1, target: 12 })), 3);
    const verified = withSeriesVerified(marked);
    expect(verified.seriesToVerify).toBeUndefined();
    expect(exerciseEquals(marked, verified)).toBe(true);
  });

  it("carte : « Paramètre à vérifier » tant que la marque est là, prescription ensuite", () => {
    const marked = adaptEnteringExercise(exercise(uniformParameters({ mode: "REPETITIONS", count: 1, target: 12 })), 3);
    expect(formatOccurrenceCardPrescription(marked)).toBe(strings.executionParameters.card.toVerify);
    expect(formatOccurrenceCardPrescription(withSeriesVerified(marked))).toBe("3 × 12 · 12 · 12 rép.");
  });
});

function params(overrides: Partial<ExecutionParametersInput> = {}): ExecutionParametersInput {
  return {
    version: 5,
    mode: "REPETITIONS",
    series: { kind: "VARIABLE", rows: [12, 12, 12].map((value) => ({ target: numberTarget(value), pauseSeconds: 0, loadKg: 0 })), workPhases: [] },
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

function renderQuick(key: string, seriesToVerify: boolean) {
  render(
    <TestSafeAreaProvider>
      <ExecutionParametersSheet
        parent={params()}
        profileSideRecoverySecondsDefault={10}
        exerciseSignals="absent"
        inheritedSeriesCount
        seriesWording="rounds"
        presentation="compositionCard"
        movementName="Bird-dog"
        quickFormatName="Progression"
        quickFormatKey={key as never}
        seriesToVerify={seriesToVerify}
        quickVariableTable
        onApply={jest.fn<(value: ExecutionParameters) => void>()}
        onCancel={jest.fn()}
      />
    </TestSafeAreaProvider>,
  );
}

describe("modale d'un départ rapide en séries variables", () => {
  it.each(["PROGRESSION", "STRENGTH", "UNTIL_FAILURE"])("%s : ligne Séries et tableau des trois valeurs", (key) => {
    renderQuick(key, false);
    expect(screen.getByTestId("execution-sheet-row-series-type", hidden)).toBeTruthy();
    for (const n of [1, 2, 3]) expect(screen.getByTestId(`execution-sheet-table-row-${n}-target`, hidden)).toBeTruthy();
    // Le nombre de séries est porté par le tableau : pas de ligne « Nombre de séries » en plus.
    expect(screen.queryByTestId("execution-sheet-row-series-count", hidden)).toBeNull();
  });

  it("valeurs recopiées : chaque valeur de la colonne Objectif sur fond orange ; sans marque, fond normal", () => {
    renderQuick("PROGRESSION", true);
    for (const n of [1, 2, 3]) {
      const cell = screen.getByTestId(`execution-sheet-table-row-${n}-target`, hidden);
      const backgrounds = [cell, ...cell.findAll(() => true)].map((node) => StyleSheet.flatten(node.props.style)?.backgroundColor);
      expect(backgrounds).toContain(toVerifyColors.surface);
    }
    screen.unmount();
    renderQuick("PROGRESSION", false);
    const cell = screen.getByTestId("execution-sheet-table-row-1-target", hidden);
    const backgrounds = [cell, ...cell.findAll(() => true)].map((node) => StyleSheet.flatten(node.props.style)?.backgroundColor);
    expect(backgrounds).not.toContain(toVerifyColors.surface);
  });
});
