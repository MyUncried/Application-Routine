import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { useMemo, useState, type ReactNode } from "react";
import { Platform } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { structureCircuits, type SessionStructure, type StructureCircuit, type StructureStopPointLocation } from "@/domain/sessions/structure";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CompositionScreen } from "@/features/sessions/CompositionScreen";
import { SessionDraftContext, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Arbitrages de Hermann du 03/12/2026 (mission COMPOSITION-ARBITRAGES-0312) sur les écrans de Composition (DSF Circuit / Cycle / Liste /
 * Déroulé, D-638, D-641, D-642). Jest ne prouve que l'arbre JS : rendu, gestes et clavier sont vérifiés par Hermann sur iPhone.
 */

let mockUuid = 0;
const mockPush = jest.fn();
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));
jest.mock("expo-crypto", () => ({ randomUUID: jest.fn(() => `uuid-${++mockUuid}`) }));
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactActual = require("react") as typeof import("react");
  return {
    ...actual,
    useRouter: () => ({ push: mockPush, back: jest.fn(), dismissTo: jest.fn() }),
    useFocusEffect: (callback: () => void) => {
      ReactActual.useEffect(() => callback(), []);
    },
  };
});
jest.mock("@/features/sessions/useCompositionExitGuard", () => ({
  useCompositionExitGuard: () => ({ isPendingExit: false, cancelExit: jest.fn(), confirmExit: jest.fn() }),
}));

const activityDefinitionService = {
  listBodyZones: jest.fn(async () => []),
  listLabels: jest.fn(async () => []),
  listCategories: jest.fn(async () => []),
} as unknown as ActivityDefinitionService;
const referentialService = { listLabels: jest.fn(async () => []) } as unknown as ReferentialService;

let latestDraft: SessionDraft | null = null;
function DraftHost({ initial, children }: { initial: SessionDraft; children: ReactNode }) {
  const [draft, setDraft] = useState(initial);
  latestDraft = draft;
  const value = useMemo<SessionDraftContextValue>(
    () => ({
      draft,
      updateDraft: (update: SessionDraftUpdate) => setDraft((current) => ({ ...current, ...(typeof update === "function" ? update(current) : update) })),
      resetDraft: jest.fn(),
    }),
    [draft],
  );
  return <SessionDraftContext.Provider value={value}>{children}</SessionDraftContext.Provider>;
}

const exercise = (id: string, recovery: number | null = null): SessionDraftExercise => ({
  ...createExerciseDraft(id, 0),
  name: `Exercice ${id}`,
  structuralPosition: "BEFORE_TOUR",
  executionParameters: durationParameters(20, 3),
  postActivityRecoverySeconds: recovery,
});

function draftOf(circuits: readonly StructureCircuit<string>[], exercises: readonly SessionDraftExercise[]): SessionDraft {
  const structure: SessionStructure<string, StructureStopPointLocation> = {
    elements: circuits.map((circuit) => ({ kind: "CIRCUIT" as const, circuit })),
    stopPoints: [],
  };
  return withLocalMovements({ name: "Séance", labelId: null, initialCountdownSeconds: 10, finalPhaseSeconds: 5, exercises: [...exercises], structure });
}

async function renderComposition(draft: SessionDraft) {
  render(
    <TestSafeAreaProvider>
      <ActivityDefinitionServiceContext.Provider value={activityDefinitionService}>
        <ReferentialServiceContext.Provider value={referentialService}>
          <DraftHost initial={draft}>
            <CompositionScreen />
          </DraftHost>
        </ReferentialServiceContext.Provider>
      </ActivityDefinitionServiceContext.Provider>
    </TestSafeAreaProvider>,
  );
  await act(async () => undefined);
}

const hidden = { includeHiddenElements: true } as const;

let originalPlatformOS: typeof Platform.OS;
beforeAll(() => {
  originalPlatformOS = Platform.OS;
  Platform.OS = "ios";
});
afterAll(() => {
  Platform.OS = originalPlatformOS;
});
beforeEach(() => {
  mockPush.mockReset();
  latestDraft = null;
});

describe("D-638 — ligne « Repos entre les tours » (Hermann, 03/12/2026 : « Valeur propre au Circuit »)", () => {
  it("dernière ligne d'un Circuit de plusieurs tours : sablier encerclé, libellé, trait, durée modifiable ; absente d'un Circuit d'un tour", async () => {
    await renderComposition(
      draftOf(
        [
          { id: "ca", repeatCount: 3, nature: "TOURS", exercises: ["a1", "a2"], recoverySeconds: 45 },
          { id: "cb", repeatCount: 1, nature: "TOURS", exercises: ["b1"] },
        ],
        [exercise("a1"), exercise("a2", 20), exercise("b1", 30)],
      ),
    );
    const line = screen.getByTestId("composition-layout-circuit-ca-rest-between-rounds", hidden);
    expect(within(line).getByTestId("composition-layout-circuit-ca-rest-between-rounds-label", hidden).props.children).toBe("Repos entre les tours");
    expect(within(line).getByTestId("composition-layout-circuit-ca-rest-between-rounds-icon", hidden)).toBeTruthy();
    expect(within(line).getByTestId("composition-layout-circuit-ca-rest-between-rounds-trait", hidden)).toBeTruthy();
    // Valeur propre du Circuit (45 s), et non la Récupération du dernier exercice (20 s).
    expect(line.props.accessibilityValue.text).toMatch(/45/);
    expect(screen.queryByTestId("composition-layout-circuit-cb-rest-between-rounds", hidden)).toBeNull();
  });

  it("plusieurs tours sans repos : ligne à 0, modifiable (choix technique, À CLARIFIER)", async () => {
    await renderComposition(draftOf([{ id: "ca", repeatCount: 2, nature: "TOURS", exercises: ["a1"] }], [exercise("a1")]));
    expect(screen.getByTestId("composition-layout-circuit-ca-rest-between-rounds", hidden).props.accessibilityValue.text).toMatch(/0/);
  });

  it("le toucher ouvre la saisie en place existante (case de durée et clavier) ; la valeur saisie devient celle du Circuit", async () => {
    await renderComposition(
      draftOf([{ id: "ca", repeatCount: 3, nature: "TOURS", exercises: ["a1", "a2"] }], [exercise("a1"), exercise("a2", 20)]),
    );
    fireEvent.press(screen.getByTestId("composition-layout-circuit-ca-rest-between-rounds", hidden));
    const line = screen.getByTestId("composition-layout-circuit-ca-rest-between-rounds", hidden);
    const input = within(line).getByTestId("carrier-duration-input", hidden);
    // Saisie « MM:SS » remplie par la droite : 1′30″.
    fireEvent.changeText(input, "130");
    await act(async () => {
      fireEvent(input, "blur");
    });
    const circuit = structureCircuits(latestDraft!.structure!)[0]!;
    expect(circuit.recoverySeconds).toBe(90);
    // La Récupération du dernier exercice n'est pas modifiée.
    expect(latestDraft!.exercises.find((item) => item.id === "a2")!.postActivityRecoverySeconds).toBe(20);
  });
});

describe("D-641 — contrôle Liste | Déroulé à la place de la puce Étiquette (Hermann, 03/12/2026 : « Retire l'accès à l'étiquette pour l'instant »)", () => {
  const tabata = () =>
    draftOf(
      [
        { id: "ct", repeatCount: 8, nature: "SERIES", exercises: ["t1", "t2"], originModel: "TABATA" },
        { id: "cm", repeatCount: 2, nature: "TOURS", exercises: ["m1"] },
      ],
      [exercise("t1"), exercise("t2"), exercise("m1")],
    );

  it("plus de puce Étiquette ; contrôle segmenté « Liste » (à gauche, sélectionnée) | « Déroulé »", async () => {
    await renderComposition(tabata());
    expect(screen.queryByTestId("composition-session-color-trigger", hidden)).toBeNull();
    expect(screen.queryByText("Étiquette", hidden)).toBeNull();
    const control = screen.getByTestId("composition-view-control", hidden);
    const labels = within(control).getAllByText(/^(Liste|Déroulé)$/, hidden).map((node) => node.props.children);
    expect(labels).toEqual(["Liste", "Déroulé"]);
    expect(screen.getByTestId("composition-view-control-LIST", hidden).props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.queryByTestId("composition-layout-circuit-ct-timeline", hidden)).toBeNull();
  });

  it("« Déroulé » affiche l'illustration du déroulé sur le Circuit issu d'un format, rien sur un Circuit composé à la main ; « Liste » la retire", async () => {
    await renderComposition(tabata());
    fireEvent.press(screen.getByTestId("composition-view-control-TIMELINE", hidden));
    expect(screen.getByTestId("composition-layout-circuit-ct-timeline", hidden)).toBeTruthy();
    expect(screen.getByTestId("composition-layout-circuit-ct-timeline-end", hidden)).toBeTruthy();
    expect(screen.queryByTestId("composition-layout-circuit-cm-timeline", hidden)).toBeNull();
    fireEvent.press(screen.getByTestId("composition-view-control-LIST", hidden));
    expect(screen.queryByTestId("composition-layout-circuit-ct-timeline", hidden)).toBeNull();
  });
});
