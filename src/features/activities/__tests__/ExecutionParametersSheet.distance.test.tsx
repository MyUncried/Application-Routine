import { Menu } from "@expo/ui/swift-ui";
import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { StyleSheet } from "react-native";

import { numberTarget, unsetTarget, type ExecutionParameters, type ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";
import { ExecutionParametersSheet } from "@/features/activities/ExecutionParametersSheet";
import {
  closeExecutionSheetField,
  openExecutionSheetField,
  showExecutionSheetKeyboard,
  typeInExecutionSheetCell,
} from "@/features/activities/testing/executionSheetActions";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Lot 1 Distance / GPS — exercice libre (CE-DIST-01 ; D-656, D-657, D-658 ; réponses 2 et 3 de Hermann, stockage validé le 07/12/2026) :
 * option « Distance » du Mode avec bouton GPS (actif par défaut), bascule par un second toucher avec message temporaire, cible en
 * micromètres saisie au pavé décimal dans l'unité de départ du Profil, bouton d'unité de la barre du clavier.
 */

jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined), impactAsync: jest.fn(async () => undefined), ImpactFeedbackStyle: { Medium: "medium" } }));

const hidden = { includeHiddenElements: true } as const;
const get = (testID: string) => screen.getByTestId(testID, hidden);
const query = (testID: string) => screen.queryByTestId(testID, hidden);
const M = 1_000_000;

function params(overrides: Partial<ExecutionParametersInput> = {}): ExecutionParametersInput {
  return {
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
    ...overrides,
  };
}

function renderSheet(parent: ExecutionParametersInput = params(), unitSystem: "METRIC" | "IMPERIAL" = "METRIC", withDistance = true, inline = false) {
  const onApply = jest.fn<(value: ExecutionParameters) => void>();
  const onNotice = jest.fn<(message: string) => void>();
  render(
    <TestSafeAreaProvider>
      <ExecutionParametersSheet
        parent={parent}
        profileSideRecoverySecondsDefault={10}
        exerciseSignals="absent"
        {...(withDistance ? { distance: { unitSystem, onNotice } } : {})}
        {...(inline ? { presentation: "inline" as const, frameless: true, formatLook: true } : {})}
        onApply={onApply}
        onCancel={() => undefined}
      />
    </TestSafeAreaProvider>,
  );
  return { onApply, onNotice };
}

const applied = (onApply: jest.Mock<(value: ExecutionParameters) => void>) => {
  fireEvent.press(get("execution-sheet-validate"));
  return onApply.mock.calls.at(-1)?.[0];
};

describe("option Distance du Mode (D-656, D-658)", () => {
  it("à l'échec : tableaux des séries identiques et variables visibles, valeur « à l’échec » (recette du 08/12/2026)", () => {
    const failure = { kind: "FAILURE" as const };
    renderSheet(params({ series: { kind: "UNIFORM", count: 3, target: failure, pauseSeconds: 45, loadKg: 0, workPhases: [] } }), "METRIC", true, true);
    // Présentation du 23/12/2026 : cadres Séries | Distance (Durée, Répétitions). [Tableau d'une ligne — remplacé.]
    expect(query("execution-sheet-free-series-row")).not.toBeNull();
    expect(screen.getAllByText("à l’échec", hidden).length).toBeGreaterThan(0);
    screen.unmount();
    renderSheet(params({ series: { kind: "VARIABLE", rows: [{ target: failure, pauseSeconds: 0, loadKg: 0 }, { target: failure, pauseSeconds: 0, loadKg: 0 }], workPhases: [] } }), "METRIC", true, true);
    expect(query("execution-sheet-free-table")).not.toBeNull();
    expect(query("execution-sheet-table-row-1-target")).not.toBeNull();
  });

  it("absente hors exercice libre (formats : lots 2 à 5) ; présente, en tête, pour l'exercice libre", () => {
    renderSheet(params(), "METRIC", false);
    expect(query("execution-sheet-mode-control-DISTANCE")).toBeNull();
    screen.unmount();
    renderSheet();
    expect(query("execution-sheet-mode-control-DISTANCE")).not.toBeNull();
  });

  it("choisir Distance : GPS activé par défaut, aucun message ; toucher l'option sélectionnée bascule le GPS avec un message", () => {
    const { onNotice } = renderSheet();
    fireEvent.press(get("execution-sheet-mode-control-DISTANCE"));
    expect(query("execution-sheet-mode-gps-on")).not.toBeNull();
    expect(onNotice).not.toHaveBeenCalled();
    fireEvent.press(get("execution-sheet-mode-control-DISTANCE"));
    expect(query("execution-sheet-mode-gps-off")).not.toBeNull();
    expect(onNotice).toHaveBeenLastCalledWith("GPS désactivé : distance saisie en fin de série");
    fireEvent.press(get("execution-sheet-mode-control-DISTANCE"));
    expect(query("execution-sheet-mode-gps-on")).not.toBeNull();
    expect(onNotice).toHaveBeenLastCalledWith("GPS activé : distance mesurée par le téléphone");
  });
});

describe("exercice libre déplié en place (Composition)", () => {
  it("séries identiques en Distance : cadres Séries | Distance, avec « 400 m » (présentation du 23/12/2026)", () => {
    renderSheet(params({ mode: "DISTANCE", distance: { unit: "m", measurement: "GPS" }, series: { kind: "UNIFORM", count: 3, target: numberTarget(400 * M), pauseSeconds: 45, loadKg: 0, workPhases: [] } }), "METRIC", true, true);
    // [Recette du 07/12/2026 : tableau « Séries | Distance | Charge | Pause », titre « Nb séries », croix inactive — remplacé le
    // 23/12/2026 par les cadres Séries | Distance et Charge | Pause.]
    expect(query("execution-sheet-free-series-row")).not.toBeNull();
    expect(query("execution-sheet-free-load-row")).not.toBeNull();
    expect(screen.getAllByText("Distance", hidden).length).toBeGreaterThan(0);
    expect(String(get("execution-sheet-target-value").props.children)).toBe("400 m");
  });
});

describe("cible en Distance : saisie au pavé décimal, unité de départ, bouton d'unité (réponses 2 et 3)", () => {
  it("3 × 400 m en Métrique : longueur exacte en micromètres, unité m, GPS ; « 400 m » affiché", () => {
    const { onApply } = renderSheet(params({ mode: "DISTANCE", distance: { unit: "m", measurement: "GPS" }, series: { kind: "UNIFORM", count: 3, target: unsetTarget(), pauseSeconds: 45, loadKg: 0, workPhases: [] } }));
    showExecutionSheetKeyboard();
    openExecutionSheetField("execution-sheet-target");
    typeInExecutionSheetCell("execution-sheet-target", "400");
    closeExecutionSheetField("execution-sheet-target");
    expect(String(get("execution-sheet-target-value").props.children)).toBe("400 m");
    const value = applied(onApply)!;
    expect(value.mode).toBe("DISTANCE");
    expect(value.distance).toEqual({ unit: "m", measurement: "GPS" });
    expect(value.series).toEqual(expect.objectContaining({ kind: "UNIFORM", count: 3, target: { kind: "NUMBER", value: 400 * M } }));
  });

  // Recette du 11/12/2026 (autres remarques, b, D-684) : l'appui court ouvre la liste (yd / mi / Répétitions / Durée) ; yd choisi.
  // [Toucher : bascule directe ft → yd — remplacé.]
  it("Impérial : choisir Distance part en ft ; la liste des unités propose yd / mi, et la valeur saisie est convertie dans l'unité choisie (autres remarques a du 08/12/2026)", () => {
    const { onApply } = renderSheet(params(), "IMPERIAL");
    fireEvent.press(get("execution-sheet-mode-control-DISTANCE"));
    showExecutionSheetKeyboard();
    openExecutionSheetField("execution-sheet-target");
    expect(String(get("keyboard-unit").props.accessibilityLabel)).toContain("ft");
    typeInExecutionSheetCell("execution-sheet-target", "25");
    fireEvent.press(get("keyboard-unit"));
    fireEvent.press(get("keyboard-unit-choice-yd"));
    expect(String(get("keyboard-unit").props.accessibilityLabel)).toContain("yd");
    closeExecutionSheetField("execution-sheet-target");
    const value = applied(onApply)!;
    expect(value.distance?.unit).toBe("yd");
    // 25 ft = 8,333 yd : la longueur saisie est conservée, affichée en yd. [25 yd — remplacé.]
    expect(value.series).toEqual(expect.objectContaining({ target: { kind: "NUMBER", value: 25 * 304_800 } }));
  });

  it("valeur convertie rouverte puis validée sans modification : longueur exacte conservée (réponse de Hermann du 07/12/2026)", () => {
    // 400 m affichés en ft (« 1312,3 ») : rouvrir et fermer sans frappe ne remplace pas 400 m par 1 312,3 ft.
    const { onApply } = renderSheet(params({ mode: "DISTANCE", distance: { unit: "ft", measurement: "MANUAL" }, series: { kind: "UNIFORM", count: 2, target: numberTarget(400 * M), pauseSeconds: 0, loadKg: 0, workPhases: [] } }));
    expect(String(get("execution-sheet-target-value").props.children)).toBe("1 312,3 ft");
    showExecutionSheetKeyboard();
    openExecutionSheetField("execution-sheet-target");
    closeExecutionSheetField("execution-sheet-target");
    const value = applied(onApply)!;
    expect(value.series).toEqual(expect.objectContaining({ target: { kind: "NUMBER", value: 400 * M } }));
    expect(value.distance).toEqual({ unit: "ft", measurement: "MANUAL" });
  });

  // Recette iPhone du 09/12/2026 (cahier, r0812-echec-affiche et r0812-echec-identiques KO, Hermann : « la valeur A l'échec n'est pas affichée dans le champ de valeur tout de suite ») : en Distance (pavé décimal), la case affiche « à l’échec » aussitôt, clavier ouvert.
  it("Distance, séries variables puis identiques : « À l'échec » affiché aussitôt dans la case, clavier ouvert", () => {
    renderSheet(params({ mode: "DISTANCE", distance: { unit: "m", measurement: "GPS" }, series: { kind: "VARIABLE", rows: [{ target: numberTarget(400 * M), pauseSeconds: 30, loadKg: 0 }, { target: numberTarget(800 * M), pauseSeconds: 0, loadKg: 0 }], workPhases: [] } }));
    showExecutionSheetKeyboard();
    openExecutionSheetField("execution-sheet-table-row-1-target");
    fireEvent.press(get("execution-sheet-keyboard-failure"));
    expect(String(get("execution-sheet-table-row-1-target-value").props.children)).toBe("à l’échec");
  });

  it("Distance, séries identiques déplié : « À l'échec » affiché aussitôt dans la Cible commune, clavier ouvert", () => {
    renderSheet(params({ mode: "DISTANCE", distance: { unit: "m", measurement: "GPS" }, series: { kind: "UNIFORM", count: 3, target: numberTarget(400 * M), pauseSeconds: 45, loadKg: 0, workPhases: [] } }), "METRIC", true, true);
    showExecutionSheetKeyboard();
    openExecutionSheetField("execution-sheet-target");
    fireEvent.press(get("execution-sheet-keyboard-failure"));
    expect(String(get("execution-sheet-target-value").props.children)).toBe("à l’échec");
  });

  // Recette du 11/12/2026 (autres remarques, b, D-684) : unité, « À l'échec », chevrons, Fermer. [« À l'échec » puis unité (D-666 (2)) — remplacé.]
  // Hermann, 12/12/2026 : « Il faut que l'emplacement des flèches soit toujours aligné à gauche, puis les autres boutons dans l'ordre
  // actuels » — chevrons, unité, « À l'échec », Fermer. [Chevrons au 3e emplacement — remplacé.]
  it("chevrons ⌃ ⌄ à gauche, puis bouton d'unité, « À l'échec » et Fermer — séries variables en Distance", () => {
    renderSheet(params({ mode: "DISTANCE", distance: { unit: "m", measurement: "GPS" }, series: { kind: "VARIABLE", rows: [{ target: numberTarget(400 * M), pauseSeconds: 30, loadKg: 0 }, { target: numberTarget(800 * M), pauseSeconds: 0, loadKg: 0 }], workPhases: [] } }));
    showExecutionSheetKeyboard();
    openExecutionSheetField("execution-sheet-table-row-1-target");
    const bar = get("execution-sheet-keyboard-bar");
    const ordered = bar.findAll((node) => typeof node.props.testID === "string" && /^(execution-sheet-keyboard-(failure|previous|next|close)|keyboard-unit)$/u.test(node.props.testID) && typeof node.type === "string");
    expect([...new Set(ordered.map((node) => node.props.testID))]).toEqual([
      "execution-sheet-keyboard-previous",
      "execution-sheet-keyboard-next",
      "keyboard-unit",
      "execution-sheet-keyboard-failure",
      "execution-sheet-keyboard-close",
    ]);
  });

  // Recette du 11/12/2026 (Hermann, autres remarques, b — « formats et exercice libre : même clavier ») : liste des unités de l'exercice libre.
  it.each<["METRIC" | "IMPERIAL", [string, string]]>([
    ["METRIC", ["m", "km"]],
    ["IMPERIAL", ["yd", "mi"]],
  ])("liste des unités (%s) : m / km ou yd / mi, Répétitions, Durée ; chaque choix change l'unité et rétablit la barre", (system, [small, large]) => {
    const keys = [small, large, "REPETITIONS", "DURATION"];
    // Barre habituelle masquée (`display: none`) pendant que la liste est ouverte : exclue.
    const shown = () => {
      const content = get("keyboard-bar-content");
      const inside = new Set(StyleSheet.flatten(content.props.style)?.display === "none" ? content.findAll(() => true) : []);
      return [...new Set(get("execution-sheet-keyboard-bar").findAll((node) => !inside.has(node)).filter((node) => typeof node.props.testID === "string" && /^(keyboard-unit(-choice-\w+)?|execution-sheet-keyboard-(failure|previous|next|close))$/u.test(node.props.testID) && typeof node.type === "string").map((node) => node.props.testID as string))];
    };
    const { onApply } = renderSheet(params(), system);
    showExecutionSheetKeyboard();
    openExecutionSheetField("execution-sheet-target");
    // Répétitions au départ : liste ouverte par un appui court, seuls les 4 boutons ; Répétitions sélectionnée.
    fireEvent.press(get("keyboard-unit"));
    expect(shown()).toEqual(keys.map((key) => `keyboard-unit-choice-${key}`));
    expect(get("keyboard-unit-choice-REPETITIONS").props.accessibilityState).toMatchObject({ selected: true });
    // Durée : Mode Durée, barre rétablie.
    fireEvent.press(get("keyboard-unit-choice-DURATION"));
    expect(shown().slice(0, 3)).toEqual(["execution-sheet-keyboard-previous", "execution-sheet-keyboard-next", "keyboard-unit"]);
    expect(shown()).toContain("execution-sheet-keyboard-close");
    expect(get("execution-sheet-mode-control-DURATION").props.accessibilityState).toMatchObject({ selected: true });
    // Grande unité de distance : Mode Distance dans cette unité.
    fireEvent.press(get("keyboard-unit"));
    fireEvent.press(get(`keyboard-unit-choice-${large}`));
    expect(String(get("keyboard-unit").props.accessibilityLabel)).toContain(large);
    // Petite unité : unité de la cellule changée.
    fireEvent.press(get("keyboard-unit"));
    expect(get(`keyboard-unit-choice-${large}`).props.accessibilityState).toMatchObject({ selected: true });
    fireEvent.press(get(`keyboard-unit-choice-${small}`));
    expect(String(get("keyboard-unit").props.accessibilityLabel)).toContain(small);
    // Répétitions : retour au Mode Répétitions.
    fireEvent.press(get("keyboard-unit"));
    fireEvent.press(get("keyboard-unit-choice-REPETITIONS"));
    expect(get("execution-sheet-mode-control-REPETITIONS").props.accessibilityState).toMatchObject({ selected: true });
    closeExecutionSheetField("execution-sheet-target");
    expect(applied(onApply)?.mode ?? "REPETITIONS").toBe("REPETITIONS");
  });

  it("appui long en Distance : changement de système, puis la liste rouverte suit le nouveau système", () => {
    renderSheet(params({ mode: "DISTANCE", distance: { unit: "m", measurement: "GPS" }, series: { kind: "UNIFORM", count: 3, target: numberTarget(400 * M), pauseSeconds: 45, loadKg: 0, workPhases: [] } }));
    showExecutionSheetKeyboard();
    openExecutionSheetField("execution-sheet-target");
    fireEvent(get("keyboard-unit"), "longPress");
    fireEvent.press(get("keyboard-distance-system-IMPERIAL"));
    fireEvent.press(get("keyboard-unit"));
    expect(screen.queryByTestId("keyboard-unit-choice-m", hidden)).toBeNull();
    expect(get("keyboard-unit-choice-yd")).toBeTruthy();
    expect(get("keyboard-unit-choice-mi")).toBeTruthy();
  });

  it("valeur hors bornes (3 ft, sous 1 m) : refusée, la cible reste à renseigner", () => {
    const { onApply } = renderSheet(params(), "IMPERIAL");
    fireEvent.press(get("execution-sheet-mode-control-DISTANCE"));
    showExecutionSheetKeyboard();
    openExecutionSheetField("execution-sheet-target");
    typeInExecutionSheetCell("execution-sheet-target", "3");
    closeExecutionSheetField("execution-sheet-target");
    fireEvent.press(get("execution-sheet-validate"));
    expect(onApply).not.toHaveBeenCalled();
  });
});

type NativeButton = ReactElement<{ onPress: () => void; children: unknown[] }> & { key: string };
function resultMenuButtons(): readonly NativeButton[] {
  fireEvent(get("execution-sheet-result-measure-trigger"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 120, height: 28 } } });
  const menu = get("execution-sheet-result-measure-host").findByType(Menu);
  return ([] as NativeButton[]).concat(menu.props.children as NativeButton[]);
}

describe("« Mesure du résultat » (D-659, CE-DIST-02)", () => {
  const timed = (target: ExecutionParametersInput["series"]) => params({ mode: "DURATION", series: target });
  const uniform = (kind: "NUMBER" | "FAILURE") => ({ kind: "UNIFORM" as const, count: 1, target: kind === "NUMBER" ? numberTarget(720) : { kind: "FAILURE" as const }, pauseSeconds: 0, loadKg: 0, workPhases: [] });

  it("en Durée à l'objectif seulement (ni à l'échec, ni en Répétitions, ni hors exercice libre) ; « Aucune » par défaut", () => {
    renderSheet(timed(uniform("NUMBER")));
    expect(String(get("execution-sheet-result-measure-value").props.children)).toBe("Aucun");
    screen.unmount();
    renderSheet(timed(uniform("FAILURE")));
    expect(query("execution-sheet-row-result-measure")).toBeNull();
    screen.unmount();
    renderSheet(params());
    expect(query("execution-sheet-row-result-measure")).toBeNull();
    screen.unmount();
    renderSheet(timed(uniform("NUMBER")), "METRIC", false);
    expect(query("execution-sheet-row-result-measure")).toBeNull();
  });

  it("séries variables en Durée : la ligne apparaît dès le choix de Durée, lignes vides comprises ; toutes à l'échec : absente (recette du 07/12/2026)", () => {
    renderSheet(timed({ kind: "VARIABLE", rows: [{ target: { kind: "UNSET" }, pauseSeconds: 0, loadKg: 0 }, { target: { kind: "UNSET" }, pauseSeconds: 0, loadKg: 0 }], workPhases: [] }));
    expect(query("execution-sheet-row-result-measure")).not.toBeNull();
    screen.unmount();
    renderSheet(timed({ kind: "VARIABLE", rows: [{ target: numberTarget(60), pauseSeconds: 0, loadKg: 0 }, { target: { kind: "UNSET" }, pauseSeconds: 0, loadKg: 0 }], workPhases: [] }));
    expect(query("execution-sheet-row-result-measure")).not.toBeNull();
    screen.unmount();
    renderSheet(timed({ kind: "VARIABLE", rows: [{ target: { kind: "FAILURE" }, pauseSeconds: 0, loadKg: 0 }, { target: { kind: "FAILURE" }, pauseSeconds: 0, loadKg: 0 }], workPhases: [] }));
    expect(query("execution-sheet-row-result-measure")).toBeNull();
  });

  it("menu natif à trois choix ; « Distance parcourue » : bouton GPS activé par défaut, bascule avec message ; appliqué sans cible", () => {
    const { onApply, onNotice } = renderSheet(timed(uniform("NUMBER")));
    expect(resultMenuButtons().map((button) => button.key)).toEqual(["NONE", "REPETITIONS", "DISTANCE"]);
    act(() => resultMenuButtons().find((button) => button.key === "DISTANCE")!.props.onPress());
    expect(query("execution-sheet-result-gps-on")).not.toBeNull();
    expect(applied(onApply)).toMatchObject({ mode: "DURATION", resultMeasure: { kind: "DISTANCE", measurement: "GPS" } });
    fireEvent.press(get("execution-sheet-result-measure-gps"));
    expect(onNotice).toHaveBeenLastCalledWith("GPS désactivé : distance saisie en fin de série");
    expect(applied(onApply)).toMatchObject({ resultMeasure: { kind: "DISTANCE", measurement: "MANUAL" } });
    act(() => resultMenuButtons().find((button) => button.key === "REPETITIONS")!.props.onPress());
    expect(query("execution-sheet-result-measure-gps")).toBeNull();
    expect(applied(onApply)).toMatchObject({ resultMeasure: { kind: "REPETITIONS" } });
    act(() => resultMenuButtons().find((button) => button.key === "NONE")!.props.onPress());
    expect(applied(onApply)?.resultMeasure).toBeUndefined();
  });
});
