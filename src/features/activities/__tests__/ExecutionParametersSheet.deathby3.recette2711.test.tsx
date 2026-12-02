import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Alert } from "react-native";

import { numberTarget, type ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";
import type { CircuitRole, FormatSettings } from "@/domain/sessions/formats";
import { ExecutionParametersSheet } from "@/features/activities/ExecutionParametersSheet";
import {
  durationKeys,
  hideExecutionSheetKeyboard,
  openExecutionSheetField,
  readChoiceDialog,
  showExecutionSheetKeyboard,
  typeInExecutionSheetCell,
} from "@/features/activities/testing/executionSheetActions";
import { strings } from "@/shared/i18n";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Recette iPhone du 27/11/2026 (matin), paquet DEATHBY3. Hermann, mot pour mot : « Lorsque le message sur l'arrondi s'affiche, le
 * clavier disparait et la modale des paramètres se baisse faisant apparaître la modale Death by et modifier une séance (soit 4 écrans
 * affichés par couches sur un même écran). Il ne faut que l'écran reste tel quel pendant le message (le clavier ne disparaît pas). »
 *
 * Jest ne prouve que l'arbre JS : la disparition du clavier par l'alerte native (fenêtre clé prise par `RCTAlertController`) est
 * simulée par les événements `Keyboard` ; la position de la feuille (fil UI, `useAnimatedKeyboard`), le retour du clavier et le rendu
 * restent à vérifier sur iPhone.
 */

jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));

const f = strings.executionParameters.format;
const hidden = { includeHiddenElements: true } as const;
const get = (testID: string) => screen.getByTestId(testID, hidden);
// Cadre du clavier suivi par la feuille : marge de défilement du corps de la modale (0 clavier fermé). La barre, `InputAccessoryView`, est
// toujours rendue (elle suit le clavier natif) et ne témoigne pas du cadre.
const inset = () => (get("execution-sheet-body").props.contentInset as { bottom: number }).bottom;
const selected = (testID: string) => get(testID).props.accessibilityState?.selected === true;


const phased: ExecutionParametersInput = {
  version: 5,
  mode: "DURATION",
  series: {
    kind: "UNIFORM",
    count: 1,
    target: numberTarget(30),
    pauseSeconds: 0,
    loadKg: 0,
    workPhases: [
      { id: 1, label: "A", durationSeconds: 5 },
      { id: 2, label: "B", durationSeconds: 10 },
    ],
  },
  sideMode: "UNILATERAL",
  sideOrder: "BY_SIDE",
  sideRecoverySeconds: 0,
  cadenceBeepIntervalSeconds: 0,
  countdownSeconds: 0,
  endSeconds: 0,
  loadEnabled: false,
};

function open() {
  const onFormat = jest.fn<(settings: FormatSettings, role: CircuitRole | null) => void>();
  render(
    <TestSafeAreaProvider>
      <ExecutionParametersSheet
        parent={phased}
        profileSideRecoverySecondsDefault={0}
        format={{ key: "DEATH_BY", rows: ["increment", "stopImposed"], settings: { incrementPerRound: 15 }, onApply: onFormat }}
        onApply={jest.fn()}
        onCancel={jest.fn()}
      />
    </TestSafeAreaProvider>,
  );
  return { onFormat };
}

/** Incrément saisi (20 s, non multiple de 15 s), puis Précédent de la barre (champ voisin) : la carte s'ouvre dans la feuille, la saisie continue. */
function enterIncrementThenPrevious() {
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
  openExecutionSheetField("execution-sheet-format-increment");
  showExecutionSheetKeyboard();
  typeInExecutionSheetCell("execution-sheet-format-increment", durationKeys(20));
  fireEvent.press(get("execution-sheet-keyboard-previous"));
  // Perte du focus natif du champ quitté (simulée : Jest ne déplace pas le focus natif) — une seule carte.
  fireEvent(get("execution-sheet-format-increment-input"), "blur");
  const dialog = readChoiceDialog();
  expect(dialog?.[0]).toBe(f.incrementCycleTitle);
  // Aucune alerte native : elle retirerait le clavier.
  expect(alert).not.toHaveBeenCalled();
  return dialog![2];
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe("Recette du 29/11/2026 (lot 24) — Death by : arrondi de l'incrément dans la feuille, clavier gardé", () => {
  it("la carte s'affiche sans retirer le clavier (cadre du clavier gardé) ; Annuler garde la valeur saisie et ferme la carte", () => {
    open();
    const buttons = enterIncrementThenPrevious();
    expect(selected("execution-sheet-format-increment")).toBe(false);
    expect(inset()).toBeGreaterThan(0);
    expect(buttons.map((button) => button.text)).toEqual([f.incrementCycleRoundTo.replace("{duration}", "15″"), f.incrementCycleRoundTo.replace("{duration}", "30″"), f.incrementCycleKeep]);
    buttons.find((button) => button.style === "cancel")!.onPress();
    expect(readChoiceDialog()).toBeNull();
    expect(inset()).toBeGreaterThan(0);
    expect(get("execution-sheet-format-increment-value").props.children).toContain("20");
  });

  it("arrondi choisi : valeur arrondie, carte fermée, clavier toujours là", () => {
    open();
    const buttons = enterIncrementThenPrevious();
    buttons[1]!.onPress();
    expect(get("execution-sheet-format-increment-value").props.children).toContain("30");
    expect(readChoiceDialog()).toBeNull();
    expect(inset()).toBeGreaterThan(0);
  });

  it("« Fermer » / sortie du champ : la carte s'affiche, la fermeture du clavier suit son cours", () => {
    open();
    openExecutionSheetField("execution-sheet-format-increment");
    showExecutionSheetKeyboard();
    typeInExecutionSheetCell("execution-sheet-format-increment", durationKeys(20));
    fireEvent(get("execution-sheet-format-increment-input"), "blur");
    expect(readChoiceDialog()?.[0]).toBe(f.incrementCycleTitle);
    hideExecutionSheetKeyboard();
    expect(inset()).toBe(0);
  });
});

// D-622, réponse de Hermann du 02/12/2026 (2) : Death by — incrément absent « vide, rouge, à compléter, comme pour l'AMRAP » ; jamais « + 1 »
// affiché par défaut, ✓ inactif tant qu'il manque.
describe("D-622 — Death by sans incrément : à renseigner", () => {
  it("incrément absent : « — », ✓ inactif ; renseigné : ✓ actif", () => {
    render(
      <TestSafeAreaProvider>
        <ExecutionParametersSheet
          parent={phased}
          profileSideRecoverySecondsDefault={0}
          format={{ key: "DEATH_BY", rows: ["increment", "stopImposed"], settings: {}, onApply: jest.fn() }}
          onApply={jest.fn()}
          onCancel={jest.fn()}
        />
      </TestSafeAreaProvider>,
    );
    expect(String(get("execution-sheet-format-increment-value").props.children)).toBe(strings.executionParameters.sheet.unset);
    expect(get("execution-sheet-validate").props.accessibilityState?.disabled).toBe(true);
  });
});
