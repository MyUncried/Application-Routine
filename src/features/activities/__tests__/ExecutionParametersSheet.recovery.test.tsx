import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { formatPhraseDuration } from "@/domain/activities/durationFormat";
import { numberTarget, type ExecutionParameters, type ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";
import { ExecutionParametersSheet } from "@/features/activities/ExecutionParametersSheet";
import {
  chooseExecutionSide,
  closeExecutionSheetField,
  enterExecutionSheetValue,
  openExecutionSheetField,
  showExerciseDurationSignals,
} from "@/features/activities/testing/executionSheetActions";
import { strings } from "@/shared/i18n";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { toVerifyColors } from "@/shared/ui/toVerifyColors";

/**
 * PRE-9 — ordre de Hermann du 01/11/2026, point 2 (ch07 « Récupération de l'Exercice et défauts du
 * Profil », CE-UI-10 ligne 14, DSF-PARAMETRES-MODALE « Défauts Profil et Récupération ») :
 * - bloc 6 « Récupération » après Cadence et durée, seule ligne, contrôle de durée existant (roulette
 *   0..300 s), valeur de l'Exercice (0 s sans récupération antérieure), appliquée par ✓ seulement ;
 * - valeurs reprises des défauts du Profil sur fond orange jusqu'au premier ✓
 *   (`profileDefaultsPending`), sans changer valeur ni couleur du texte.
 * Jest ne prouve que l'arbre JS : rendu réel et VoiceOver relèvent de la recette iPhone.
 */

jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));

const t = strings.executionParameters.sheet;
const hidden = { includeHiddenElements: true } as const;
const get = (testID: string) => screen.getByTestId(testID, hidden);
const query = (testID: string) => screen.queryByTestId(testID, hidden);
const ORANGE = toVerifyColors.surface;

function params(overrides: Partial<ExecutionParametersInput> = {}): ExecutionParametersInput {
  return {
    version: 6,
    mode: "DURATION",
    series: { kind: "UNIFORM", count: 2, target: numberTarget(30), pauseSeconds: 15, loadKg: 0, workPhases: [] },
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

type Options = {
  readonly parent?: ExecutionParametersInput;
  readonly recoverySeconds?: number | null;
  readonly withRecovery?: boolean;
  readonly pending?: boolean;
  readonly exerciseSignals?: "present" | "absent";
};

function renderSheet({ parent = params(), recoverySeconds = 30, withRecovery = true, pending, exerciseSignals = "absent" }: Options = {}) {
  const onApply = jest.fn<(value: ExecutionParameters) => void>();
  const onCancel = jest.fn();
  const onRecovery = jest.fn<(seconds: number) => void>();
  const calls: string[] = [];
  onApply.mockImplementation(() => calls.push("parameters"));
  onRecovery.mockImplementation(() => calls.push("recovery"));
  render(
    <TestSafeAreaProvider>
      <ExecutionParametersSheet
        parent={parent}
        profileSideRecoverySecondsDefault={12}
        exerciseSignals={exerciseSignals}
        {...(withRecovery ? { recovery: { seconds: recoverySeconds, onApply: onRecovery } } : {})}
        {...(pending !== undefined ? { profileDefaultsPending: pending } : {})}
        onApply={onApply}
        onCancel={onCancel}
      />
    </TestSafeAreaProvider>,
  );
  return { onApply, onCancel, onRecovery, calls };
}

// Décision du 06/11/2026 (constat c) : Récupération saisie au clavier — valeur affichée `execution-sheet-recovery-value`.
const recoveryText = () => String(get("execution-sheet-recovery-value").props.children);
const background = (testID: string) => StyleSheet.flatten(get(testID).props.style).backgroundColor;
const validate = () => fireEvent.press(get("execution-sheet-validate"));
const cancel = () => fireEvent.press(get("execution-sheet-cancel"));
/**
 * [Roulette de la Récupération (grille 1 / 5 / 30 s, panneau ou en ligne) — remplacée le 06/11/2026,
 * décision de Hermann (constat c) : saisie au clavier] : durée `seconds` tapée en « MMSS », appliquée
 * à la sortie du champ.
 */
function enterRecovery(seconds: number) {
  enterExecutionSheetValue("execution-sheet-recovery", seconds);
}

describe("PRE-9 (01/11/2026, point 2) — bloc Récupération de Paramètres d'exécution", () => {
  it("bloc 6 après Cadence et durée, seule ligne « Récupération », valeur de l'Exercice ; même apparence de cadre", () => {
    renderSheet({ recoverySeconds: 45 });
    const host = get("execution-sheet-panel-host");
    const frames = host.children
      .filter((child): child is ReturnType<typeof screen.getByTestId> => typeof child !== "string" && /^execution-sheet-frame-/.test(String(child.props.testID)))
      .map((frame) => String(frame.props.testID));
    expect(frames).toEqual([
      "execution-sheet-frame-execution",
      // [« execution-sheet-frame-phases » — retiré le 26/11/2026 par D-608 (D-573 point 6) : sans phases, aucun bloc.]
      "execution-sheet-frame-series",
      "execution-sheet-frame-sides",
      "execution-sheet-frame-cadence",
      "execution-sheet-frame-recovery",
    ]);
    const rows = within(get("execution-sheet-frame-recovery"))
      .queryAllByTestId(/^execution-sheet-row-[a-z-]+$/, hidden)
      .map((node) => String(node.props.testID))
      .filter((id) => !/-(selection|line|content|value-group)$/.test(id));
    expect(rows).toEqual(["execution-sheet-row-recovery"]);
    expect(within(get("execution-sheet-frame-recovery")).getByText(t.recovery, hidden)).toBeTruthy();
    expect(recoveryText()).toBe(formatPhraseDuration(45));
    // Recette iPhone du 30/11/2026 (constat H, « N'utiliser qu'un cadre ») : dernier groupe, joint au précédent — arrondi en bas
    // seulement, aucun écart, trait de séparation en tête. [Attendu avant : rayon 12, écart de 8 — remplacé.]
    expect(StyleSheet.flatten(get("execution-sheet-frame-recovery").props.style)).toMatchObject({
      backgroundColor: "#EFF0F2",
      borderRadius: 12,
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
      marginTop: 0,
    });
    expect(get("execution-sheet-frame-recovery-divider")).toBeTruthy();
  });

  // [« 0 s affiché » — remplacé le 04/12/2026, remarque m de Hermann : « il ne doit pas y avoir de valeur par défaut dans le champ
  // Récupération, mais un trait horizontal, non bloquant ».]
  it("Exercice sans récupération : trait (aucune valeur par défaut), non bloquant ; aucun bloc sans `recovery` (Catalogue, fiche Mouvement)", () => {
    const { onRecovery, onApply } = renderSheet({ recoverySeconds: null });
    expect(recoveryText()).toBe("—");
    // Recette du 04/12/2026 (Hermann, point 3) : « un trait horizontal sur fond orange […] optionnels et ne bloquent rien ».
    expect(StyleSheet.flatten(get("execution-sheet-recovery").props.style)).toMatchObject({ backgroundColor: toVerifyColors.surface });
    validate();
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(onRecovery).not.toHaveBeenCalled();
    screen.unmount();
    renderSheet({ withRecovery: false });
    expect(query("execution-sheet-frame-recovery")).toBeNull();
  });

  it("saisie au clavier (0..300 s) : la valeur tapée s'affiche ; ✓ l'applique au parent avant les paramètres [roulette — remplacé le 06/11/2026, décision de Hermann (constat c) : saisie au clavier]", () => {
    const { onRecovery, onApply, calls } = renderSheet({ recoverySeconds: 30 });
    enterRecovery(60);
    expect(recoveryText()).toBe(formatPhraseDuration(60));
    expect(onRecovery).not.toHaveBeenCalled();
    validate();
    expect(onRecovery).toHaveBeenCalledWith(60);
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(calls).toEqual(["recovery", "parameters"]);
  });

  it("0 s se saisit (aucune récupération exécutée) ; ✕ n'applique rien", () => {
    const { onRecovery, onCancel } = renderSheet({ recoverySeconds: 30 });
    enterRecovery(0);
    expect(recoveryText()).toBe(formatPhraseDuration(0));
    cancel();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onRecovery).not.toHaveBeenCalled();
  });

  it("valeur historique (7 s) : entrer puis sortir du champ sans frappe la conserve ; saisie à la seconde, hors bornes ramenée à 300 s [roulette et sa grille — remplacé le 06/11/2026, décision de Hermann (constat c) : saisie au clavier]", () => {
    const { onRecovery } = renderSheet({ recoverySeconds: 7 });
    openExecutionSheetField("execution-sheet-recovery");
    closeExecutionSheetField("execution-sheet-recovery");
    expect(recoveryText()).toBe(formatPhraseDuration(7));
    enterRecovery(13);
    expect(recoveryText()).toBe(formatPhraseDuration(13));
    enterRecovery(600);
    expect(recoveryText()).toBe(formatPhraseDuration(300));
    validate();
    expect(onRecovery).toHaveBeenCalledWith(300);
  });
});

describe("PRE-9 (01/11/2026, point 2) — défauts du Profil sur fond orange jusqu'au premier ✓", () => {
  // [« Exercice en attente : la Récupération reprise du Profil est sur fond orange » et « changer la valeur avant ✓ garde
  // l'orange » — remplacés le 14/11/2026.] Correction de Hermann du 14/11/2026 : « Retirer l'enregistrement par défaut de la
  // valeur Récupération du Profil dans les paramètres d'exécution (plus de valeur par défaut pour la récupération) ».
  it("Exercice en attente : la Récupération n'est plus un défaut du Profil — jamais d'orange ni d'indication ; la valeur saisie est appliquée (14/11/2026)", () => {
    const { onRecovery } = renderSheet({ pending: true, recoverySeconds: null });
    // Remarque m du 04/12/2026 : trait, sans valeur par défaut. [0 s affiché — remplacé.]
    expect(recoveryText()).toBe("—");
    // Recette du 04/12/2026 (Hermann, point 3) : trait sur fond orange tant que rien n est saisi (valeur facultative, pas un défaut
    // du Profil : aucune indication). [not.toBe(ORANGE) — remplacé le 04/12/2026.]
    expect(background("execution-sheet-recovery")).toBe(ORANGE);
    expect(get("execution-sheet-recovery").props.accessibilityHint).toBeUndefined();
    enterRecovery(60);
    expect(background("execution-sheet-recovery")).not.toBe(ORANGE);
    validate();
    expect(onRecovery).toHaveBeenCalledWith(60);
  });

  it("Pause entre les côtés copiée du Profil à l'activation avant le premier ✓ : orange ; déjà bilatéral à l'ouverture : normal", () => {
    renderSheet({ pending: true });
    chooseExecutionSide("Avec");
    expect(String(get("execution-sheet-side-recovery-value").props.children)).toBe(formatPhraseDuration(12));
    expect(background("execution-sheet-side-recovery")).toBe(ORANGE);
    screen.unmount();
    renderSheet({ pending: true, parent: params({ sideMode: "RIGHT_LEFT", sideRecoverySeconds: 20 }) });
    expect(background("execution-sheet-side-recovery")).not.toBe(ORANGE);
    screen.unmount();
    renderSheet({ pending: false });
    chooseExecutionSide("Avec");
    expect(background("execution-sheet-side-recovery")).not.toBe(ORANGE);
  });

  it("Compte à rebours et Fin affichés (Exercice du Catalogue) : orange avant le premier ✓, normal ensuite", () => {
    renderSheet({ pending: true, withRecovery: false, exerciseSignals: "present" });
    showExerciseDurationSignals();
    expect(background("execution-sheet-countdown")).toBe(ORANGE);
    expect(background("execution-sheet-end")).toBe(ORANGE);
    screen.unmount();
    renderSheet({ pending: false, withRecovery: false, exerciseSignals: "present" });
    showExerciseDurationSignals();
    expect(background("execution-sheet-countdown")).not.toBe(ORANGE);
    expect(background("execution-sheet-end")).not.toBe(ORANGE);
  });

  it("une valeur à renseigner garde son rouge : l'orange n'est jamais posé sur la Cible manquante", () => {
    renderSheet({ pending: true, exerciseSignals: "present", parent: params({ series: { kind: "UNIFORM", count: 1, target: { kind: "UNSET" }, pauseSeconds: 0, loadKg: 0, workPhases: [] } }) });
    // [Témoin : Récupération en orange — remplacé le 14/11/2026 (plus de Récupération par défaut) : Compte à rebours.]
    showExerciseDurationSignals();
    expect(background("execution-sheet-countdown")).toBe(ORANGE);
    expect(query("execution-sheet-target") === null || background("execution-sheet-target") !== ORANGE).toBe(true);
  });
});
