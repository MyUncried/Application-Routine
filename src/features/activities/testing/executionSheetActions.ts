import { act, fireEvent, screen } from "@testing-library/react-native";
import { DeviceEventEmitter } from "react-native";

import type { ExecutionMode } from "@/domain/activities/ExecutionParameters";
import { strings } from "@/shared/i18n";

/** Libellés d'interface des deux Modes (lexique `executionParameters.sheet.modes`). */
const MODE_BY_LABEL: Readonly<Record<string, ExecutionMode>> = {
  Durée: "DURATION",
  Répétitions: "REPETITIONS",
};

/**
 * Choisit le Mode dans la Feuille Paramètres d'exécution. PRE-5 story 2.4
 * (AD-27) : le Mode est un segmenté en ligne sur toutes les plateformes (le
 * popover natif de PRE-4 est retiré) ; l'option est pressée directement. Lève
 * une erreur sur un libellé inconnu, pour ne jamais choisir un Mode par défaut.
 */
export function chooseExecutionMode(label: string): void {
  const mode = MODE_BY_LABEL[label];
  if (mode === undefined) {
    throw new Error(`chooseExecutionMode : libellé de Mode inconnu « ${label} »`);
  }
  fireEvent.press(screen.getByTestId(`execution-sheet-mode-control-${mode}`));
}

/** PRE-5 story 2.5 : ± de la Cadence (révélé par Autre) et segmenté « Cadence ». */
const BEEP_FIELD = "execution-sheet-beep";
const CADENCE_CONTROL = "execution-sheet-cadence-control";

/**
 * PRE-4 story 3.3 (AC8, FR-03-05) : ouvre le champ `testID` de la Feuille (N, Pauses, Bip, Compte à
 * rebours, Fin…). [Ouverture du ± par sa valeur (`${testID}-toggle`) — remplacée le 06/11/2026
 * (décision de Hermann, constat c : saisie au clavier) :] donne le focus natif à l'entrée du champ
 * clavier (`${testID}-input`, focus simulé) ; la Cadence est d'abord révélée par l'option Autre.
 * Sans effet si le champ a déjà le focus (état « sélectionné »).
 */
export function openExecutionSheetField(testID: string): void {
  if (screen.queryByTestId(testID, hiddenNodes)?.props.accessibilityState?.selected === true) return;
  // PRE-5 story 2.5 (AC3) : le champ de la Cadence est révélé par l'option Autre du segmenté « Cadence ».
  if (testID === BEEP_FIELD && !screen.queryByTestId(`${testID}-input`, hiddenNodes)) {
    fireEvent.press(screen.getByTestId(`${CADENCE_CONTROL}-OTHER`));
  }
  fireEvent(screen.getByTestId(`${testID}-input`, hiddenNodes), "focus");
}

/** Décision du 06/11/2026 : sortie (perte du focus natif) du champ clavier `testID`. */
export function closeExecutionSheetField(testID: string): void {
  fireEvent(screen.getByTestId(`${testID}-input`, hiddenNodes), "blur");
}

/**
 * Décision du 06/11/2026 (constat c) : saisit au clavier la valeur hors tableau `testID` (focus,
 * frappes — la première remplace —, sortie du champ). Durée : `seconds` frappées en « MMSS »
 * (`durationKeys`) ; nombre : ses chiffres ; `""` vide le champ.
 */
export function enterExecutionSheetValue(testID: string, value: number | "", kind: "duration" | "integer" = "duration"): void {
  openExecutionSheetField(testID);
  const keys = value === "" ? "" : kind === "duration" ? durationKeys(value) : String(value);
  if (keys === "") {
    // Champ vidé : Retour arrière jusqu'au texte vide.
    const input = screen.getByTestId(`${testID}-input`, hiddenNodes);
    const current = String(input.props.value ?? "");
    for (let index = 0; index < current.length; index += 1) typeInExecutionSheetCell(testID, CELL_BACKSPACE);
  } else {
    typeInExecutionSheetCell(testID, keys);
  }
  closeExecutionSheetField(testID);
}

/**
 * PRE-5 story 2.5 (AC4, AD-28) : déplie « Durée de l'exercice » pour rendre Compte à rebours
 * et Fin d'exercice, s'ils sont repliés sous son chevron. Sans effet si la section est déjà
 * déployée ou sans chevron (Exercice ouvert depuis une Séance ; D-433 : ligne toujours présente).
 */
export function showExerciseDurationSignals(): void {
  const disclosure = screen.queryByLabelText(strings.executionParameters.sheet.showExerciseSignals);
  if (disclosure) fireEvent.press(disclosure);
}

/** Libellés d'interface du Changement de côté (lexique `executionParameters.sheet.sideModeChoices`). */
const SIDE_BY_LABEL: Readonly<Record<string, "WITH" | "WITHOUT">> = { Avec: "WITH", Sans: "WITHOUT" };

/**
 * PRE-5 story 2.5 (AC1) : choisit Avec ou Sans dans le segmenté « Changement de côté » (le
 * panneau à trois valeurs anatomiques est retiré). Lève une erreur sur un libellé inconnu.
 */
export function chooseExecutionSide(label: string): void {
  const side = SIDE_BY_LABEL[label];
  if (side === undefined) {
    throw new Error(`chooseExecutionSide : libellé de Changement de côté inconnu « ${label} »`);
  }
  fireEvent.press(screen.getByTestId(`execution-sheet-side-control-${side}`));
}

/**
 * PRE-4 story 3.3 : appui bref (`pressIn` puis `pressOut`) sur un − ou un + de la
 * Feuille (`…-increment`, `…-decrement`), après avoir ouvert son champ s'il est fermé.
 * Remplace l'appui direct sur des ± toujours visibles (PRE-3).
 *
 * [Décision de Hermann du 06/11/2026 (constat c) : les valeurs de la Feuille se saisissent au
 * clavier, sans ±.] Un ± encore rendu (réglages de Format) est appuyé comme avant ; sinon, le pas
 * d'un appui bref (1) est saisi au clavier dans le champ `…` : focus, valeur courante lue dans
 * l'entrée (« MMSS » d'une durée, chiffres d'un nombre ; vide → 0), valeur ± 1 tapée, sortie du
 * champ — les bornes sont appliquées par la Feuille à la sortie, comme le ± à sa borne.
 */
export function tapExecutionSheetStep(buttonTestID: string): void {
  const match = /^(.*)-(increment|decrement)$/.exec(buttonTestID);
  if (!match) {
    throw new Error(`tapExecutionSheetStep : « ${buttonTestID} » n'est ni un − ni un +`);
  }
  if (screen.queryByTestId(buttonTestID)) {
    fireEvent(screen.getByTestId(buttonTestID), "pressIn");
    fireEvent(screen.getByTestId(buttonTestID), "pressOut");
    return;
  }
  const testID = match[1]!;
  const delta = match[2] === "increment" ? 1 : -1;
  openExecutionSheetField(testID);
  const text = String(screen.getByTestId(`${testID}-input`, hiddenNodes).props.value ?? "");
  // En saisie, une durée s'affiche « MM:SS », un nombre en chiffres seuls.
  const duration = String(screen.getByTestId(`${testID}-value`, hiddenNodes).props.children ?? "").includes(":");
  const current = text === "" ? 0 : duration ? Number(text.slice(0, -2) || "0") * 60 + Number(text.slice(-2)) : Number(text);
  const next = Math.max(0, current + delta);
  typeInExecutionSheetCell(testID, duration ? durationKeys(next) : String(next));
  closeExecutionSheetField(testID);
}

/**
 * Type de série par libellé, en minuscules (lexique PRE-4 « identiques » /
 * « variables ») ou capitalisé (lexique PRE-5 `executionParameters.sheet.seriesTypes`).
 */
const SERIES_TYPE_BY_LABEL: Readonly<Record<string, "UNIFORM" | "VARIABLE">> = {
  identiques: "UNIFORM",
  variables: "VARIABLE",
  Identiques: "UNIFORM",
  Variables: "VARIABLE",
};

/**
 * Choisit le Type de série (ex-Régime) dans la Feuille. PRE-5 story 2.4 (AD-27) :
 * segmenté en ligne « Type de série » sur toutes les plateformes (le panneau du
 * Régime est retiré) ; l'option est pressée directement. Lève une erreur sur un
 * libellé inconnu.
 */
export function chooseExecutionRegime(label: string): void {
  const seriesType = SERIES_TYPE_BY_LABEL[label];
  if (seriesType === undefined) {
    throw new Error(`chooseExecutionRegime : libellé de Type de série inconnu « ${label} »`);
  }
  fireEvent.press(screen.getByTestId(`execution-sheet-series-type-control-${seriesType}`));
}

type TestInstance = ReturnType<typeof screen.getByTestId>;

/**
 * Appuie sur un élément de la Feuille. PRE-4 story 3.1 tenait compte du contenu
 * du popover natif du Mode (ancre en `pointerEvents="none"`) ; PRE-5 story 2.4
 * (AD-27) a retiré ce popover : la Feuille n'a plus aucun popover natif et
 * l'appui est délégué directement à `fireEvent.press`. Le helper est conservé
 * pour ses appelants (✕ / ✓ des roues, options des panneaux).
 */
export function pressInExecutionSheet(element: TestInstance): void {
  fireEvent.press(element);
}

const hiddenNodes = { includeHiddenElements: true } as const;
/** Clavier simulé (haut à 500, sans animation), émis par les événements `Keyboard` standards. */
const SIMULATED_KEYBOARD = { endCoordinates: { screenX: 0, screenY: 500, width: 390, height: 344 }, duration: 0, easing: "keyboard" };

/** D-434 : clavier natif affiché (`keyboardWillShow` puis `keyboardDidShow`) ; la barre de la Feuille apparaît (iOS). */
export function showExecutionSheetKeyboard(): void {
  act(() => {
    DeviceEventEmitter.emit("keyboardWillShow", SIMULATED_KEYBOARD);
    DeviceEventEmitter.emit("keyboardDidShow", SIMULATED_KEYBOARD);
  });
}

/** D-434 : clavier natif rangé. */
export function hideExecutionSheetKeyboard(): void {
  act(() => {
    DeviceEventEmitter.emit("keyboardWillHide", SIMULATED_KEYBOARD);
    DeviceEventEmitter.emit("keyboardDidHide", SIMULATED_KEYBOARD);
  });
}

/** Touche de Retour arrière pour `typeInExecutionSheetCell`. */
export const CELL_BACKSPACE = "⌫";

/**
 * D-434 : frappes au clavier natif dans la cellule `testID` (entrée `${testID}-input`, déjà
 * focalisée) : chaque chiffre est ajouté au texte natif courant, `CELL_BACKSPACE` en retire le
 * dernier caractère — comme le `TextInput` natif, curseur en fin de texte.
 */
export function typeInExecutionSheetCell(testID: string, keys: string): void {
  for (const key of [...keys]) {
    const input = screen.getByTestId(`${testID}-input`, hiddenNodes);
    const current = String(input.props.value ?? "");
    fireEvent.changeText(input, key === CELL_BACKSPACE ? current.slice(0, -1) : current + key);
  }
}

/**
 * D-434 (QD-434-1) : saisit une cellule du tableau des séries au clavier (Cible, Pause,
 * Charge) — focus, frappes (la première remplace la valeur), puis sortie du champ ; ou, avec
 * `"FAILURE"`, met la Cible à l'échec par « À l'échec » de la barre du clavier (sans effet si
 * elle l'est déjà). Le focus natif est simulé (`focus`, `changeText`, `blur`).
 */
export function enterExecutionSheetCell(testID: string, entry: string | "FAILURE"): void {
  fireEvent(screen.getByTestId(`${testID}-input`, hiddenNodes), "focus");
  let shown = false;
  if (entry === "FAILURE") {
    if (!screen.queryByTestId("execution-sheet-keyboard-failure", hiddenNodes)) {
      showExecutionSheetKeyboard();
      shown = true;
    }
    const failure = screen.getByTestId("execution-sheet-keyboard-failure", hiddenNodes);
    if (failure.props.accessibilityState?.selected !== true) fireEvent.press(failure);
  } else {
    typeInExecutionSheetCell(testID, entry);
  }
  fireEvent(screen.getByTestId(`${testID}-input`, hiddenNodes), "blur");
  if (shown) hideExecutionSheetKeyboard();
}

/**
 * D-688 (D-688 provisoire de la branche documentaire) (Hermann, 14/12/2026) : la ligne « Condition d'arrêt » n'existe plus ; la condition des séries identiques se règle par le
 * bouton « À l'échec » de la barre du clavier de la Cible commune (`execution-sheet-target`) — focus, bouton si l'état diffère, sortie.
 */
export function chooseStopCondition(condition: "FAILURE" | "TARGET", testID = "execution-sheet-target"): void {
  fireEvent(screen.getByTestId(`${testID}-input`, hiddenNodes), "focus");
  let shown = false;
  if (!screen.queryByTestId("execution-sheet-keyboard-failure", hiddenNodes)) {
    showExecutionSheetKeyboard();
    shown = true;
  }
  const failure = screen.getByTestId("execution-sheet-keyboard-failure", hiddenNodes);
  if ((failure.props.accessibilityState?.selected === true) !== (condition === "FAILURE")) fireEvent.press(failure);
  fireEvent(screen.getByTestId(`${testID}-input`, hiddenNodes), "blur");
  if (shown) hideExecutionSheetKeyboard();
}

/** D-688 : « À l'échec » proposé par la barre du clavier de la Cible commune (bouton présent et actif) ; champ refermé ensuite. */
export function stopFailureAvailable(testID = "execution-sheet-target"): boolean {
  fireEvent(screen.getByTestId(`${testID}-input`, hiddenNodes), "focus");
  showExecutionSheetKeyboard();
  const failure = screen.queryByTestId("execution-sheet-keyboard-failure", hiddenNodes);
  const available = failure !== null && failure.props.accessibilityState?.disabled !== true;
  fireEvent(screen.getByTestId(`${testID}-input`, hiddenNodes), "blur");
  hideExecutionSheetKeyboard();
  return available;
}

/** D-434 : chiffres « MMSS » minimaux d'une durée en secondes, tels que frappés (90 → « 130 », 5 → « 5 »). */
export function durationKeys(seconds: number): string {
  const digits = `${Math.floor(seconds / 60)}${String(seconds % 60).padStart(2, "0")}`;
  return digits.replace(/^0+(?=d)/u, "");
}

/**
 * Recette iPhone du 29/11/2026 (lot 24) : propositions d'arrondi rendues dans la feuille ou la page (`ChoiceDialogCard`) au lieu de
 * l'alerte native. Lit la carte affichée sous la forme d'un appel `Alert.alert` (titre, message, boutons dont « Annuler » en `cancel`),
 * pour que les tests gardent leurs assertions ; `null` si aucune carte n'est affichée.
 */
export type ChoiceDialogButton = { readonly text: string; readonly style?: "cancel"; readonly onPress: () => void };
export function readChoiceDialog(prefix = "execution-sheet-choice-dialog"): readonly [string, string, readonly ChoiceDialogButton[]] | null {
  const card = screen.queryByTestId(`${prefix}-card`, hiddenNodes);
  if (card === null) return null;
  const title = String(screen.getByTestId(`${prefix}-title`, hiddenNodes).props.children);
  const message = String(screen.queryByTestId(`${prefix}-message`, hiddenNodes)?.props.children ?? "");
  const buttons: ChoiceDialogButton[] = [];
  for (let index = 0; ; index += 1) {
    const choice = screen.queryByTestId(`${prefix}-choice-${index}`, hiddenNodes);
    if (choice === null) break;
    buttons.push({ text: String(choice.props.accessibilityLabel), onPress: () => fireEvent.press(choice) });
  }
  const cancel = screen.queryByTestId(`${prefix}-cancel`, hiddenNodes);
  if (cancel !== null) buttons.push({ text: String(cancel.props.accessibilityLabel), style: "cancel", onPress: () => fireEvent.press(cancel) });
  return [title, message, buttons];
}
