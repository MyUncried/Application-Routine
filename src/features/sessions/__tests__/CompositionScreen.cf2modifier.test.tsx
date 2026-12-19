import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Platform } from "react-native";

import type { Movement } from "@/domain/activities/Movement";
import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { structureCircuits, type SessionStructure, type StructureCircuit, type StructureStopPointLocation } from "@/domain/sessions/structure";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CompositionScreen } from "@/features/sessions/CompositionScreen";
import { clearMovementsPinnedForSelection, movementsPinnedForSelection } from "@/features/sessions/formatCatalogueSelection";
import { handFormatToComposition, handMovementsToFormat } from "@/features/sessions/movementExercises";
import { SessionDraftContext, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Recette du 04/12/2026, ligne cf2-modifier-mvts (KO, Hermann : « à la modification de la liste des mouvements déjà sélectionnés dans un
 * format, la modale du catalogue doit s'afficher avec les mouvements déjà sélectionnés en première position, figés, la liste leur passe
 * dessous. Si on désélectionne un mouvement, il sort de la liste figée ; sélectionner un ou plusieurs mouvements le/les place en position
 * figée ») — côté format déplié : « + Modifier » remet les mouvements de la section à la modale ; au retour, la sélection remplace celle de
 * la section (D-572). Le rendu de la modale est couvert par `MovementSelectionScreen.cf2modifier.test.tsx`.
 */

let mockUuid = 0;
const mockPush = jest.fn();
// Retour au premier plan simulé : chaque écran monté enregistre son dernier rappel de `useFocusEffect` ; `refocus` les rejoue.
const mockFocusCallbacks = new Map<object, () => void>();
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));
jest.mock("expo-crypto", () => ({ randomUUID: jest.fn(() => `uuid-${++mockUuid}`) }));
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactActual = require("react") as typeof import("react");
  return {
    ...actual,
    useRouter: () => ({ push: mockPush, back: jest.fn(), dismissTo: jest.fn() }),
    useNavigation: () => ({ getState: () => ({ routes: [] }), dispatch: jest.fn() }),
    useLocalSearchParams: () => ({}),
    useFocusEffect: (callback: () => void) => {
      const key = ReactActual.useRef({}).current;
      mockFocusCallbacks.set(key, callback);
      ReactActual.useEffect(() => {
        callback();
        return () => {
          mockFocusCallbacks.delete(key);
        };
        // Premier plan à l'ouverture seulement ; les retours sont rejoués par `refocus`.
      }, []);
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
  });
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
  executionParameters: durationParameters(20, 1, 10),
  postActivityRecoverySeconds: null,
});

const movement = (id: string, name: string): Movement => ({
  id,
  name,
  description: null,
  media: [],
  categoryId: "cardio",
  bodyZoneIds: ["cuisses"],
  phases: [],
  nextPhaseId: 1,
  aliases: [],
  levelGroup: null,
});

function draftOf(circuits: readonly StructureCircuit<string>[], exercises: readonly SessionDraftExercise[]): SessionDraft {
  const structure: SessionStructure<string, StructureStopPointLocation> = {
    elements: circuits.map((circuit) => ({ kind: "CIRCUIT" as const, circuit })),
    stopPoints: [],
  };
  return withLocalMovements({ name: "Séance", labelId: null, initialCountdownSeconds: 10, finalPhaseSeconds: 5, exercises: [...exercises], structure });
}

const tabataDraft = () =>
  draftOf(
    [
      { id: "ct", repeatCount: 8, nature: "SERIES", exercises: ["t1", "t2"], originModel: "TABATA" },
      { id: "cm", repeatCount: 2, nature: "TOURS", exercises: ["m1"] },
    ],
    [exercise("t1"), exercise("t2"), exercise("m1")],
  );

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

async function refocus() {
  await act(async () => {
    for (const callback of [...mockFocusCallbacks.values()]) callback();
  });
  await act(async () => undefined);
}

const hidden = { includeHiddenElements: true } as const;

const sourceMovementsOf = (circuitId: string) => {
  const circuit = structureCircuits(latestDraft!.structure!).find((item) => item.id === circuitId)!;
  return circuit.exercises.map((id) => latestDraft!.exercises.find((item) => item.id === id)?.sourceMovementId);
};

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
  clearMovementsPinnedForSelection();
});

describe("cf2-modifier-mvts (recette du 04/12/2026) — « + Modifier » du format déplié : mouvements déjà choisis figés dans la modale", () => {
  it("« + Modifier » ouvre la modale de sélection habituelle avec les mouvements de la section, à figer en tête", async () => {
    await renderComposition(tabataDraft());
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-layout-circuit-ct-format-card-row", hidden));
    });
    await act(async () => {
      fireEvent.press(screen.getByTestId("format-movements-link", hidden));
    });
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/movement-selection", params: { purpose: "format-loop" } });
    expect(movementsPinnedForSelection()).toEqual(["t1", "t2"]);
  });

  it("après Ajouter, la sélection remplace celle de la section : gardé (valeurs conservées), désélectionné retiré, nouveau ajouté", async () => {
    await renderComposition(tabataDraft());
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-layout-circuit-ct-format-card-row", hidden));
    });
    await act(async () => {
      fireEvent.press(screen.getByTestId("format-movements-link", hidden));
    });
    const keptExerciseId = structureCircuits(latestDraft!.structure!).find((item) => item.id === "ct")!.exercises[1];
    // Modale : t1 désélectionné, « x » sélectionné, puis « Ajouter » (ordre du Catalogue).
    handMovementsToFormat([movement("t2", "Exercice t2"), movement("x", "Burpees")], "LOOP");
    await refocus();
    expect(sourceMovementsOf("ct")).toEqual(["t2", "x"]);
    // Le mouvement gardé reste le même exercice ; le Circuit composé à la main n'est pas touché.
    expect(structureCircuits(latestDraft!.structure!).find((item) => item.id === "ct")!.exercises[0]).toBe(keptExerciseId);
    expect(sourceMovementsOf("cm")).toEqual(["m1"]);
  });

  it("« + Ajouter » d'une section vide : modale habituelle, sans mouvement figé ; au retour, les mouvements s'ajoutent", async () => {
    handFormatToComposition("EMOM");
    await renderComposition(draftOf([{ id: "cm", repeatCount: 2, nature: "TOURS", exercises: ["m1"] }], [exercise("m1")]));
    const placed = structureCircuits(latestDraft!.structure!).at(-1)!;
    await act(async () => {
      fireEvent.press(screen.getByTestId("format-movements-link", hidden));
    });
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/movement-selection", params: { purpose: "format-loop" } });
    expect(movementsPinnedForSelection()).toBeNull();
    handMovementsToFormat([movement("x", "Burpees")], "LOOP");
    await refocus();
    expect(sourceMovementsOf(placed.id)).toEqual(["x"]);
  });

  // Recette iPhone du 19/12/2026 (Hermann, EMOM : « je peux sélectionner des exercices, mais aucun n'apparaît lorsque je valide la
  // sélection » ; « Le problème apparaît lorsqu'il y a beaucoup de format déjà déployés sur l'écran ») : chaque format déplié reprenait les
  // mouvements remis ; le premier, qui n'avait pas ouvert la sélection, les perdait.
  it("plusieurs formats dépliés : les mouvements choisis vont au format qui a ouvert la sélection", async () => {
    await renderComposition(tabataDraft());
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-layout-circuit-ct-format-card-row", hidden));
    });
    handFormatToComposition("EMOM");
    await refocus();
    const placed = structureCircuits(latestDraft!.structure!).at(-1)!;
    expect(placed.originModel).toBe("EMOM");
    await act(async () => {
      fireEvent.press(screen.getAllByTestId("format-movements-link", hidden).at(-1)!);
    });
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/movement-selection", params: { purpose: "format-loop" } });
    handMovementsToFormat([movement("x", "Burpees"), movement("y", "Squat")], "LOOP");
    await refocus();
    expect(sourceMovementsOf(placed.id)).toEqual(["x", "y"]);
    expect(sourceMovementsOf("ct")).toEqual(["t1", "t2"]);
  });
});
