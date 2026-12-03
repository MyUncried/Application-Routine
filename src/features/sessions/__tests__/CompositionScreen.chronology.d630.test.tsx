import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Platform } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { type SessionStructure, type StructureCircuit, type StructureStopPointLocation } from "@/domain/sessions/structure";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CompositionScreen } from "@/features/sessions/CompositionScreen";
import { SessionDraftContext, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * D-630 (03/12/2026 ; DSF § 8 ; Figma `13818:24906`) — option Déroulé du contrôle Liste | Déroulé : la chronologie de la séance remplace
 * la liste (plus de rail, de cartes ni de bouton flottant), en lecture seule ; zone de contexte, total et action finale inchangés ; la
 * Liste et son état reviennent intacts. Jest ne prouve que l'arbre JS : rendu et défilement sont vérifiés par Hermann sur iPhone.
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
    // Format déplié en place (D-642) : l'écran du format lit la navigation et les paramètres de route.
    useNavigation: () => ({ getState: () => ({ routes: [] }), dispatch: jest.fn() }),
    useLocalSearchParams: () => ({}),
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
  useEffect(() => {
    latestDraft = draft;
  }, [draft]);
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

const tabata = () =>
  draftOf(
    [
      { id: "ct", repeatCount: 8, nature: "SERIES", exercises: ["t1", "t2"], originModel: "TABATA" },
      { id: "cm", repeatCount: 2, nature: "TOURS", exercises: ["m1"] },
    ],
    [exercise("t1"), exercise("t2"), exercise("m1", 20)],
  );

describe("D-630 — vue Déroulé : la chronologie de la séance (03/12/2026)", () => {
  it("Déroulé : chronologie à la place des cartes, du rail et du bouton flottant ; total et action finale inchangés", async () => {
    await renderComposition(tabata());
    const total = screen.getByTestId("composition-session-duration", hidden).props.children;
    expect(screen.getByTestId("composition-floating-create", hidden)).toBeTruthy();
    fireEvent.press(screen.getByTestId("composition-view-control-chronology", hidden));
    expect(screen.getByTestId("composition-chronology", hidden)).toBeTruthy();
    expect(screen.queryByTestId("composition-body", hidden)).toBeNull();
    expect(screen.queryByTestId("composition-floating-create", hidden)).toBeNull();
    expect(screen.getByTestId("composition-session-duration", hidden).props.children).toBe(total);
    expect(screen.getByTestId("composition-bottom-action", hidden)).toBeTruthy();
    expect(screen.getByTestId("composition-view-control-chronology", hidden).props.accessibilityState).toMatchObject({ selected: true });
    // Lignes : compte à rebours, titres de bloc (format, circuit), séries ; aucune heure à gauche.
    expect(screen.getByText("Compte à rebours", hidden)).toBeTruthy();
    expect(screen.getByText(/^TABATA · 8 TOURS$/, hidden)).toBeTruthy();
    expect(screen.getAllByRole("header", hidden).length).toBeGreaterThan(0);
  });

  it("lecture seule : aucune ligne n'a d'action ; chaque ligne est lue « libellé, durée »", async () => {
    await renderComposition(tabata());
    fireEvent.press(screen.getByTestId("composition-view-control-chronology", hidden));
    const list = screen.getByTestId("composition-chronology", hidden);
    const countdown = within(list).getByLabelText(/^Compte à rebours, /, hidden);
    expect(countdown.props.onPress).toBeUndefined();
    expect(countdown.props.accessibilityLabel).toBe("Compte à rebours, 10 secondes");
  });

  it("bascule Liste ↔ Déroulé sans perte : brouillon inchangé, Liste avec illustrations restaurée", async () => {
    await renderComposition(tabata());
    fireEvent.press(screen.getByTestId("composition-view-control-list", hidden));
    expect(screen.getByTestId("composition-layout-circuit-ct-timeline", hidden)).toBeTruthy();
    const before = latestDraft;
    fireEvent.press(screen.getByTestId("composition-view-control-chronology", hidden));
    expect(screen.queryByTestId("composition-layout-circuit-ct-timeline", hidden)).toBeNull();
    fireEvent.press(screen.getByTestId("composition-view-control-list", hidden));
    expect(latestDraft).toBe(before);
    expect(screen.getByTestId("composition-body", hidden)).toBeTruthy();
    expect(screen.getByTestId("composition-layout-circuit-ct-timeline", hidden)).toBeTruthy();
    expect(screen.getByTestId("composition-view-control-symbol-timeline", hidden)).toBeTruthy();
  });

  it("séance vide : aucune ligne", async () => {
    await renderComposition(withLocalMovements({ name: "", labelId: null, initialCountdownSeconds: 10, finalPhaseSeconds: 5, exercises: [] }));
    fireEvent.press(screen.getByTestId("composition-view-control-chronology", hidden));
    expect(screen.getByTestId("composition-chronology", hidden)).toBeTruthy();
    expect(screen.queryByText("Compte à rebours", hidden)).toBeNull();
    expect(screen.queryByTestId("composition-chronology-unavailable", hidden)).toBeNull();
  });
});
