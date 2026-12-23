import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { RNHostView, Text as SwiftUIText } from "@expo/ui/swift-ui";
import { useMemo, useState, type ReactNode } from "react";
import { Platform, StyleSheet } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { SessionStructure, StructureStopPointLocation } from "@/domain/sessions/structure";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CompositionScreen } from "@/features/sessions/CompositionScreen";
import { SessionDraftContext, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Constat de Hermann du 03/12/2026 (« Quand j'ouvre la séance il y a des bugs d'affichage au niveau du circuit ou de l'alignement
 * horizontal de cadre. Cela se remet en place en cliquant quelque part sur l'écran en général. »). Aucun contrôle visuel : la structure
 * rendue et la géométrie calculée seulement (Jest ne joue ni SwiftUI ni l'hôte natif).
 */

let mockUuid = 0;
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));
jest.mock("expo-crypto", () => ({ randomUUID: jest.fn(() => `uuid-${++mockUuid}`) }));
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactActual = require("react") as typeof import("react");
  return {
    ...actual,
    useRouter: () => ({ push: jest.fn(), back: jest.fn(), dismissTo: jest.fn() }),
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

function DraftHost({ initial, children }: { initial: SessionDraft; children: ReactNode }) {
  const [draft, setDraft] = useState(initial);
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

const exercise = (id: string): SessionDraftExercise => ({
  ...createExerciseDraft(id, 0),
  name: `Exercice ${id}`,
  structuralPosition: "BEFORE_TOUR",
  executionParameters: durationParameters(20, 8),
});

function draft(): SessionDraft {
  const structure: SessionStructure<string, StructureStopPointLocation> = {
    elements: [
      { kind: "EXERCISE", exercise: "e0" },
      { kind: "CIRCUIT", circuit: { id: "ca", repeatCount: 1, nature: "TOURS", exercises: ["a1", "a2"] } },
      { kind: "CIRCUIT", circuit: { id: "cb", repeatCount: 1, nature: "TOURS", exercises: ["b1"] } },
    ],
    stopPoints: [],
  };
  return withLocalMovements({ name: "Séance", labelId: null, initialCountdownSeconds: 10, finalPhaseSeconds: 5, exercises: ["e0", "a1", "a2", "b1"].map(exercise), structure });
}

async function renderComposition() {
  render(
    <TestSafeAreaProvider>
      <ActivityDefinitionServiceContext.Provider value={activityDefinitionService}>
        <ReferentialServiceContext.Provider value={referentialService}>
          <DraftHost initial={draft()}>
            <CompositionScreen />
          </DraftHost>
        </ReferentialServiceContext.Provider>
      </ActivityDefinitionServiceContext.Provider>
    </TestSafeAreaProvider>,
  );
  await act(async () => undefined);
}

const anyNode = { includeHiddenElements: true } as const;
const layout = (testID: string, frame: { x?: number; y: number; width?: number; height: number }) =>
  act(async () => {
    fireEvent(screen.getByTestId(testID, anyNode), "layout", { nativeEvent: { layout: { x: 0, width: 360, ...frame } } });
    await new Promise<void>((resolve) => setTimeout(resolve, 50));
  });

let originalPlatformOS: typeof Platform.OS;
beforeAll(() => {
  originalPlatformOS = Platform.OS;
  Platform.OS = "ios";
});
afterAll(() => {
  Platform.OS = originalPlatformOS;
});

describe("Constat du 03/12/2026 — affichage à l'ouverture de la séance", () => {
  it("nature du Circuit (« Séries groupées ») : dessinée par React Native dans l'en-tête, jamais dans le libellé du menu natif", async () => {
    await renderComposition();
    const prefix = "composition-layout-circuit-ca-header-counter";
    const host = screen.getByTestId(`${prefix}-nature`, anyNode);
    // Le libellé du menu natif ne contient plus de vue React Native hébergée (elle restait décalée jusqu'au toucher suivant).
    expect(within(host).UNSAFE_queryAllByType(RNHostView)).toHaveLength(0);
    expect(within(host).queryByTestId(`${prefix}-adjective`, anyNode)).toBeNull();
    // Le texte est dans le déclencheur React Native, à sa place dans la seconde ligne de l'en-tête.
    const line = screen.getByTestId(`${prefix}-nature-line`, anyNode);
    const trigger = within(line).getByTestId(`${prefix}-nature-trigger`, anyNode);
    expect(within(trigger).getByTestId(`${prefix}-adjective-prefix`, anyNode)).toHaveTextContent("Séries groupées");
    // L'hôte du menu natif est posé par-dessus le déclencheur, à sa taille ; son libellé SwiftUI vide en prend toute la surface.
    expect(StyleSheet.flatten(host.props.style)).toMatchObject({ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 });
    await layout(`${prefix}-nature-focus`, { y: 0, width: 112, height: 25 });
    const label = within(screen.getByTestId(`${prefix}-nature`, anyNode)).UNSAFE_getAllByType(SwiftUIText)[0]!;
    const modifiers = JSON.stringify(label.props.modifiers);
    expect(modifiers).toContain('"width":112');
    expect(modifiers).toContain('"height":25');
    expect(modifiers).toContain("contentShape");
  });

  it("en-tête collé d'un Circuit déployé : il s'arrête au bas de la dernière carte (marge basse 10), sans bande de carte dessous", async () => {
    await renderComposition();
    const block = "composition-layout-circuit-ca";
    // Bloc de 300 ; en-tête de 14 (marge haute) à 67 ; dernière carte à 10 du bas (liste qui mord de 4 sur la marge de 14).
    await layout(block, { y: 120, height: 300 });
    await layout(`${block}-header-frame`, { y: 14, height: 53 });
    // Cadre collant (`StickyHeaderFrame`, premier élément de ce testID) : sa plage, calculée par le bloc du Circuit.
    const sticky = screen.UNSAFE_getAllByProps({ testID: `${block}-header-sticky` })[0]!;
    // Course : 300 − 67 (bas de l'en-tête) − 9 (écart sous l'en-tête, couvert par le fond collé) − 10 (marge basse sous les cartes).
    // [Avant : − 14, la dernière carte dépassait de 4 sous le fond collé.]
    expect(sticky.props.range).toMatchObject({ travel: 300 - 67 - 9 - 10 });
  });
});
