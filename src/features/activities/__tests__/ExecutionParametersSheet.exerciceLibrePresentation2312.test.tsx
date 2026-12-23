import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import { numberTarget, type ExecutionParameters, type ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";
import { ExecutionParametersSheet } from "@/features/activities/ExecutionParametersSheet";
import { closeExecutionSheetField, openExecutionSheetField, showExecutionSheetKeyboard } from "@/features/activities/testing/executionSheetActions";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Exercice libre — nouvelle présentation du tiroir du mouvement (prompt de Hermann du 23/12/2026 et compléments ; spec
 * `KODJO-Composition-formats-dans-le-rail-2026-12-20.md` §4 ; Figma `15249:27521`, `15271:27562`). Exercice libre déplié dans la
 * Composition (`presentation="inline"`, sans format). Jest ne juge ni les marges ni les tailles : elles se vérifient sur iPhone.
 */
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));

const hidden = { includeHiddenElements: true } as const;
const get = (testID: string) => screen.getByTestId(testID, hidden);
const query = (testID: string) => screen.queryByTestId(testID, hidden);
const text = (testID: string) => String(get(testID).props.children);
/** La partie Oui des deux côtés s'ouvre en tiroir (`DrawerReveal`, contenu figé pendant le mouvement) : mouvement mené à son terme. */
const settle = () => {
  const zone = screen.queryByTestId("execution-sheet-sides-drawer", hidden);
  const layout = (height: number) => ({ nativeEvent: { layout: { x: 0, y: 0, width: 300, height } } });
  act(() => {
    zone?.props.onLayout?.(layout(0));
    const content = zone?.children[0];
    if (content !== undefined && typeof content !== "string") content.props.onLayout?.(layout(120));
  });
  act(() => {
    jest.advanceTimersByTime(3000);
  });
};

const uniform = (overrides: Partial<ExecutionParametersInput> = {}): ExecutionParametersInput => ({
  version: 6,
  mode: "DURATION",
  series: { kind: "UNIFORM", count: 3, target: numberTarget(40), pauseSeconds: 45, loadKg: 0, workPhases: [] },
  sideMode: "UNILATERAL",
  sideOrder: "BY_SIDE",
  sideRecoverySeconds: 10,
  cadenceBeepIntervalSeconds: 0,
  countdownSeconds: 10,
  endSeconds: 5,
  loadEnabled: false,
  ...overrides,
});

function renderInline(parent: ExecutionParametersInput = uniform()) {
  render(
    <TestSafeAreaProvider>
      <ExecutionParametersSheet
        parent={parent}
        profileSideRecoverySecondsDefault={10}
        exerciseSignals="absent"
        presentation="inline"
        frameless
        formatLook
        distance={{ unitSystem: "METRIC" }}
        onApply={jest.fn<(value: ExecutionParameters) => void>()}
        onCancel={() => undefined}
      />
    </TestSafeAreaProvider>,
  );
}

const ids = () =>
  screen
    .getByTestId("execution-sheet-free-drawer", hidden)
    .findAll((node) => typeof node.props.testID === "string")
    .map((node) => node.props.testID as string);
const ordered = (wanted: readonly string[]) => {
  const all = ids();
  const positions = wanted.map((id) => all.indexOf(id));
  expect(positions.every((position) => position >= 0)).toBe(true);
  expect(positions).toEqual([...positions].sort((a, b) => a - b));
};
const step = (testID: string) => {
  fireEvent(get(testID), "pressIn");
  fireEvent(get(testID), "pressOut");
};

describe("Exercice libre — tiroir du mouvement, séries identiques (Figma 15249:27521)", () => {
  it("ordre des blocs : Mode + Autre résultat mesuré, Séries | Durée, Charge | Pause et le lien, Exécution des deux côtés, Bip de cadence", () => {
    renderInline();
    ordered([
      "execution-sheet-frame-execution",
      "execution-sheet-row-mode",
      "execution-sheet-row-result-measure",
      "execution-sheet-free-series-row",
      "execution-sheet-free-load-row",
      "execution-sheet-customize-series",
      "execution-sheet-frame-sides",
      "execution-sheet-row-beep",
    ]);
    expect(query("execution-sheet-table")).toBeNull();
    // Règle 3 : plus de segmenté Sans | Avec sur Charge.
    expect(query("execution-sheet-load-control")).toBeNull();
    expect(query("execution-sheet-load-stepper")).not.toBeNull();
    expect(query("execution-sheet-pause-stepper")).not.toBeNull();
  });

  it("Mode : ordre fixe Distance | Répétitions | Durée, non réordonné au changement d'option", () => {
    renderInline();
    const order = () =>
      get("execution-sheet-mode-control")
        .findAll((node) => typeof node.props.testID === "string" && /^execution-sheet-mode-control-[A-Z]+$/u.test(node.props.testID))
        .map((node) => node.props.testID as string)
        .filter((id, index, all) => all.indexOf(id) === index);
    const before = order();
    expect(before).toEqual(["execution-sheet-mode-control-DISTANCE", "execution-sheet-mode-control-REPETITIONS", "execution-sheet-mode-control-DURATION"]);
    fireEvent.press(get("execution-sheet-mode-control-REPETITIONS"));
    expect(get("execution-sheet-mode-control-REPETITIONS").props.accessibilityState).toMatchObject({ selected: true });
    expect(order()).toEqual(before);
    // Le cadre de la cible suit le Mode (titre « Répétitions »).
    expect(screen.getAllByText("Répétitions", hidden).length).toBeGreaterThan(1);
  });

  it("Charge : trait « — » sans charge ; + l'active (1 kg) ; − la ramène au trait ; valeurs du code", () => {
    renderInline();
    expect(query("execution-sheet-load-none")).not.toBeNull();
    step("execution-sheet-load-stepper-increment");
    expect(query("execution-sheet-load-none")).toBeNull();
    expect(text("execution-sheet-load-input-value")).toMatch(/^1\s?kg$/u);
    step("execution-sheet-load-stepper-increment");
    expect(text("execution-sheet-load-input-value")).toMatch(/^2\s?kg$/u);
    step("execution-sheet-load-stepper-decrement");
    step("execution-sheet-load-stepper-decrement");
    expect(query("execution-sheet-load-none")).not.toBeNull();
  });

  it("Pause : stepper sur la grille des pauses, bornes du code ; trait « — » à 0", () => {
    renderInline();
    expect(text("execution-sheet-pause-value")).toBe("45″");
    step("execution-sheet-pause-stepper-increment");
    expect(text("execution-sheet-pause-value")).toBe("50″");
    step("execution-sheet-pause-stepper-decrement");
    step("execution-sheet-pause-stepper-decrement");
    expect(text("execution-sheet-pause-value")).toBe("40″");
    screen.unmount();
    renderInline(uniform({ series: { kind: "UNIFORM", count: 3, target: numberTarget(40), pauseSeconds: 0, loadKg: 0, workPhases: [] } }));
    expect(text("execution-sheet-pause-value")).toBe("—");
  });

  // Hermann, 23/12/2026 : « mettre 30", 1'00" et 1'30" » ; raccourcis dans la barre (« pas de deuxième ligne d'option »).
  it("clavier de la Pause : raccourcis 30″, 1′00″, 1′30″ dans la barre ; un raccourci applique sa valeur", async () => {
    renderInline();
    showExecutionSheetKeyboard();
    openExecutionSheetField("execution-sheet-pause");
    for (const seconds of [30, 60, 90]) expect(query(`execution-sheet-shortcut-pause-${seconds}`)).not.toBeNull();
    for (const seconds of [0, 15, 45]) expect(query(`execution-sheet-shortcut-pause-${seconds}`)).toBeNull();
    await act(async () => {
      fireEvent.press(get("execution-sheet-shortcut-pause-30"));
    });
    closeExecutionSheetField("execution-sheet-pause");
    expect(text("execution-sheet-pause-value")).toBe("30″");
  });
});

describe("Exercice libre — carte « Exécution des deux côtés ? » (règle 4, affichage conditionnel du code)", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });
  it("Sans : titre et bascule seuls ; Avec : « Pause entre les côtés » en stepper, valeur du Profil", () => {
    renderInline(uniform({ series: { kind: "UNIFORM", count: 1, target: numberTarget(40), pauseSeconds: 45, loadKg: 0, workPhases: [] } }));
    expect(screen.getAllByText("Exécution des deux côtés ?", hidden).length).toBe(1);
    expect(query("execution-sheet-side-recovery-stepper")).toBeNull();
    fireEvent.press(get("execution-sheet-side-control-WITH"));
    settle();
    expect(query("execution-sheet-side-recovery-stepper")).not.toBeNull();
    expect(text("execution-sheet-side-recovery-value")).toBe("10″");
    step("execution-sheet-side-recovery-stepper-increment");
    expect(text("execution-sheet-side-recovery-value")).toBe("15″");
    fireEvent.press(get("execution-sheet-side-control-WITHOUT"));
    settle();
    expect(query("execution-sheet-side-recovery-stepper")).toBeNull();
  });
});

describe("Exercice libre — Séries en stepper (arbitrage de Hermann du 23/12/2026, point 4)", () => {
  it("− / + par 1, minimum 1 ; à 2 séries, Par côté | Alterné réapparaissent avec le choix conservé", () => {
    renderInline(uniform({ series: { kind: "UNIFORM", count: 2, target: numberTarget(40), pauseSeconds: 45, loadKg: 0, workPhases: [] }, sideMode: "RIGHT_LEFT", sideOrder: "BY_SERIES" }));
    expect(text("execution-sheet-uniform-count-value")).toBe("2");
    expect(get("execution-sheet-side-order-BY_SERIES").props.accessibilityState).toMatchObject({ selected: true });
    step("execution-sheet-series-stepper-decrement");
    expect(text("execution-sheet-uniform-count-value")).toBe("1");
    expect(query("execution-sheet-side-order-BY_SERIES")).toBeNull();
    step("execution-sheet-series-stepper-decrement");
    expect(text("execution-sheet-uniform-count-value")).toBe("1");
    step("execution-sheet-series-stepper-increment");
    expect(text("execution-sheet-uniform-count-value")).toBe("2");
    expect(get("execution-sheet-side-order-BY_SERIES").props.accessibilityState).toMatchObject({ selected: true });
  });
});

describe("Exercice libre — carte des deux côtés à N > 1 : Par côté | Alterné (partie A.4)", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });
  it("Oui : options Par côté | Alterné ; pause entre les côtés seulement avec Par côté ; Non : titre et bascule seuls", () => {
    renderInline();
    const option = (value: "WITH" | "WITHOUT") => get(`execution-sheet-side-control-${value}`);
    expect(screen.getAllByText("Non", hidden).length).toBeGreaterThan(0);
    expect(query("execution-sheet-side-order-BY_SIDE")).toBeNull();
    fireEvent.press(option("WITH"));
    settle();
    expect(get("execution-sheet-side-order-BY_SIDE").props.accessibilityState).toMatchObject({ selected: true });
    expect(get("execution-sheet-side-order-BY_SERIES").props.accessibilityState).toMatchObject({ selected: false });
    expect(query("execution-sheet-side-recovery-stepper")).not.toBeNull();
    fireEvent.press(get("execution-sheet-side-order-BY_SERIES"));
    expect(get("execution-sheet-side-order-BY_SERIES").props.accessibilityState).toMatchObject({ selected: true });
    expect(query("execution-sheet-side-recovery-stepper")).toBeNull();
    fireEvent.press(get("execution-sheet-side-order-BY_SIDE"));
    expect(query("execution-sheet-side-recovery-stepper")).not.toBeNull();
    fireEvent.press(option("WITHOUT"));
    settle();
    expect(query("execution-sheet-side-order-BY_SIDE")).toBeNull();
    expect(query("execution-sheet-side-recovery-stepper")).toBeNull();
  });
});

describe("Exercice libre — Bip de cadence (partie A.1 et A.2)", () => {
  // Hermann, 23/12/2026 : « cadence : mettre Sans uniquement ».
  it("trait « — » sans bip ; + : 1″ ; seul raccourci « Sans », qui revient au trait", async () => {
    renderInline();
    expect(query("execution-sheet-cadence-control")).toBeNull();
    expect(text("execution-sheet-beep-value")).toBe("—");
    step("execution-sheet-beep-stepper-increment");
    expect(text("execution-sheet-beep-value")).toBe("1″");
    showExecutionSheetKeyboard();
    openExecutionSheetField("execution-sheet-beep");
    expect(query("execution-sheet-shortcut-beep-0")).not.toBeNull();
    for (const seconds of [1, 2, 3, 5]) expect(query(`execution-sheet-shortcut-beep-${seconds}`)).toBeNull();
    await act(async () => {
      fireEvent.press(get("execution-sheet-shortcut-beep-0"));
    });
    closeExecutionSheetField("execution-sheet-beep");
    expect(text("execution-sheet-beep-value")).toBe("—");
  });
});

describe("Exercice libre — clavier de la Charge (partie A.2)", () => {
  it("« Sans » ramène la charge au trait", async () => {
    renderInline();
    step("execution-sheet-load-stepper-increment");
    expect(query("execution-sheet-load-none")).toBeNull();
    showExecutionSheetKeyboard();
    openExecutionSheetField("execution-sheet-load-input");
    await act(async () => {
      fireEvent.press(get("execution-sheet-shortcut-load-none"));
    });
    expect(query("execution-sheet-load-none")).not.toBeNull();
  });
});

describe("Exercice libre — séries variables (Figma 15271:27562)", () => {
  it("tableau dans un cadre ; ni Séries, ni Durée, ni Charge, ni Pause en cadres ; « + Ajouter une série » et « Regrouper les séries »", () => {
    renderInline(
      uniform({
        series: {
          kind: "VARIABLE",
          rows: [
            { target: numberTarget(30), pauseSeconds: 45, loadKg: 12 },
            { target: numberTarget(40), pauseSeconds: 45, loadKg: 18 },
          ],
          workPhases: [],
        },
        loadEnabled: true,
      }),
    );
    ordered(["execution-sheet-frame-execution", "execution-sheet-free-table", "execution-sheet-add-series", "execution-sheet-group-series", "execution-sheet-frame-sides", "execution-sheet-row-beep"]);
    expect(query("execution-sheet-free-series-row")).toBeNull();
    expect(query("execution-sheet-free-load-row")).toBeNull();
    // Hermann, 23/12/2026 : symbole de regroupement devant « Regrouper les séries ».
    expect(query("execution-sheet-group-series-icon")).not.toBeNull();
    fireEvent.press(get("execution-sheet-add-series"));
    expect(screen.queryAllByTestId(/^execution-sheet-table-row-\d+$/u, hidden)).toHaveLength(3);
  });
});

describe("Exercice libre — tableau des phases sans croix (Hermann, 23/12/2026)", () => {
  it("« on ne peut pas ajouter ou retirer des phases dans un mouvement lors de la composition » : aucune croix", () => {
    renderInline(
      uniform({ series: { kind: "UNIFORM", count: 2, target: numberTarget(40), pauseSeconds: 45, loadKg: 0, workPhases: [{ id: 1, label: "Contraction", durationSeconds: 6 }, { id: 2, label: "Relâchement", durationSeconds: 5 }] } }),
    );
    fireEvent.press(get("execution-sheet-phase-count-toggle"));
    expect(query("execution-sheet-phases-table")).not.toBeNull();
    expect(screen.queryAllByTestId(/^execution-sheet-phase-row-\d+-remove$/u, hidden)).toHaveLength(0);
  });
});

describe("Exercice libre — clavier de la pause entre les côtés (Hermann, 23/12/2026)", () => {
  it("« comme le clavier Pause entre les séries » : 30″, 1′00″, 1′30″", async () => {
    renderInline(uniform({ sideMode: "RIGHT_LEFT", series: { kind: "UNIFORM", count: 1, target: numberTarget(40), pauseSeconds: 45, loadKg: 0, workPhases: [] } }));
    showExecutionSheetKeyboard();
    openExecutionSheetField("execution-sheet-side-recovery");
    for (const seconds of [30, 60, 90]) expect(query(`execution-sheet-shortcut-side-recovery-${seconds}`)).not.toBeNull();
    await act(async () => {
      fireEvent.press(get("execution-sheet-shortcut-side-recovery-90"));
    });
    closeExecutionSheetField("execution-sheet-side-recovery");
    expect(text("execution-sheet-side-recovery-value")).toBe("1′30″");
  });
});
