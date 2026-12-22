import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { ExecutionParametersSheet, type ExecutionParametersSheetProps } from "@/features/activities/ExecutionParametersSheet";
import { SheetMotionScrollView, SheetMotionView } from "@/features/activities/SheetMotion";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

// Le mock livré recrée ses valeurs à chaque rendu ; ce test conserve leur identité, comme le hook natif.
jest.mock("react-native-reanimated", () => {
  const mock = require("react-native-reanimated/mock");
  const { useRef } = require("react");
  return {
    ...mock,
    useSharedValue: (initial: unknown) => useRef(mock.useSharedValue(initial)).current,
  };
});
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));

function renderSheet(extra: Partial<ExecutionParametersSheetProps> = {}) {
  return render(
    <TestSafeAreaProvider>
      <ExecutionParametersSheet
        parent={durationParameters(30)}
        profileSideRecoverySecondsDefault={10}
        presentation="inline"
        exerciseSignals="absent"
        onApply={jest.fn()}
        onCancel={jest.fn()}
        {...extra}
      />
    </TestSafeAreaProvider>,
  );
}

const surface = () => screen.UNSAFE_getAllByType(SheetMotionView).find((node) => node.props.testID === "execution-sheet-surface")!;
const body = () => screen.UNSAFE_getByType(SheetMotionScrollView);

describe("r0912 — suivi des ancêtres du tiroir avancé", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  // [« Paramètres avancés » : garde armé dès le clic sur « Afficher les autres paramètres » — remplacé le 23/12/2026 : le tiroir de
  // l'exercice libre (Figma 15249:27521) n'a plus de ligne repliable, la carte des deux côtés et le Bip de cadence sont toujours affichés.]
  it("surface et corps partagent un garde stable, sans retirer leur transition", () => {
    renderSheet();
    const guard = surface().props.followDrawer;
    expect(guard).toBeDefined();
    expect(body().props.followDrawer).toBe(guard);
    expect(guard.value).toBe(false);
    expect(body().props.transition).toBe(true);
    expect(screen.queryByRole("button", { name: "Afficher les autres paramètres" })).toBeNull();
    expect(screen.getByTestId("execution-sheet-frame-sides")).toBeTruthy();
  });

  // Recette iPhone du 09/12/2026 (« Résultat mesuré » en tiroir) : ligne posée ouverte avec la carte, dans un tiroir sous un séparateur
  // immobile ; la quitter (mode Répétitions) arme le garde de suivi partagé par la feuille avant la nouvelle géométrie.
  it("« Résultat mesuré » : tiroir posé ouvert, garde armé au retrait de la ligne", () => {
    renderSheet({ distance: { unitSystem: "METRIC" }, frameless: true, formatLook: true });
    const guard = surface().props.followDrawer;
    expect(screen.getByTestId("execution-sheet-result-measure-drawer")).toBeTruthy();
    expect(screen.getByTestId("execution-sheet-row-result-measure")).toBeTruthy();
    expect(guard.value).toBe(false);
    fireEvent.press(screen.getByTestId("execution-sheet-mode-control-REPETITIONS"));
    expect(guard.value).toBe(true);
  });

  it("page : aucun garde et transition de surface inchangée", () => {
    renderSheet({ presentation: "page" });
    expect(surface().props.followDrawer).toBeUndefined();
    expect(body().props.followDrawer).toBeUndefined();
    expect(body().props.transition).toBe(true);
    expect(screen.queryByRole("button", { name: "Afficher les autres paramètres" })).toBeNull();
  });

  // [« aucun garde ajouté », sans « Paramètres avancés » — remplacé le 10/12/2026 (Hermann : « Tu peux déjà aligner tous les formats avec
  // les changements suivants : Lignes, Paramètres avancés, Tiroirs, Clavier ») : même tiroir et même suivi que l'exercice libre déplié.]
  it("paramètres inline d'un format : « Paramètres avancés » en tiroir, avec le même garde que l'exercice libre", () => {
    renderSheet({ quickFormatName: "AMRAP" });
    expect(surface().props.followDrawer).toBeDefined();
    expect(body().props.followDrawer).toBeDefined();
    expect(body().props.transition).toBe(true);
    expect(screen.queryByRole("button", { name: "Afficher les autres paramètres" })).not.toBeNull();
  });
});
