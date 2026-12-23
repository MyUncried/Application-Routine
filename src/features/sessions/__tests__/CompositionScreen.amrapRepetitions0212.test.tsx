import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { Alert, Platform } from "react-native";

import { durationParameters, repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { SessionStructure, StructureStopPointLocation } from "@/domain/sessions/structure";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CompositionScreen } from "@/features/sessions/CompositionScreen";
import { SessionDraftContext, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { strings } from "@/shared/i18n";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Recette iPhone du 02/12/2026 (Hermann) : « Séance AMRAP, un exercice en répétition, un exercice en durée : Il est possible de supprimer
 * l'exercice en répétition et de ne conserver que l'exercice en durée, ce devrait être interdit. On doit avoir au minimum un exercice en
 * répétition dans la boucle. » Refus annoncé par la même alerte native courte que les gardes des Rôles. Jest ne prouve ni le rendu ni le
 * geste sur iPhone.
 */

jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));
jest.mock("expo-crypto", () => ({ randomUUID: jest.fn(() => "copy-id") }));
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
const mockExitGuard = jest.fn();
jest.mock("@/features/sessions/useCompositionExitGuard", () => ({
  useCompositionExitGuard: (shouldBlock: boolean, onConfirmExit: () => void) => mockExitGuard(shouldBlock, onConfirmExit),
}));

const activityDefinitionService = {
  listBodyZones: jest.fn(async () => []),
  listLabels: jest.fn(async () => []),
  listCategories: jest.fn(async () => []),
} as unknown as ActivityDefinitionService;
const referentialService = { listLabels: jest.fn(async () => []) } as unknown as ReferentialService;

const probe: { draft: SessionDraft | null } = { draft: null };

function DraftHost({ initial, children }: { initial: SessionDraft; children: ReactNode }) {
  const [draft, setDraft] = useState(initial);
  useLayoutEffect(() => {
    probe.draft = draft;
  });
  const value = useMemo<SessionDraftContextValue>(
    () => ({
      draft,
      updateDraft: (update: SessionDraftUpdate) =>
        setDraft((current) => ({ ...current, ...(typeof update === "function" ? update(current) : update) })),
      resetDraft: jest.fn(),
    }),
    [draft],
  );
  return <SessionDraftContext.Provider value={value}>{children}</SessionDraftContext.Provider>;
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

function member(id: string, parameters: SessionDraftExercise["executionParameters"]): SessionDraftExercise {
  return {
    ...createExerciseDraft(id, 0),
    name: `Exercice ${id}`,
    structuralPosition: "BEFORE_TOUR",
    executionParameters: parameters,
    postActivityRecoverySeconds: 0,
    format: { key: "AMRAP", settings: {} },
  };
}

/** Circuit AMRAP [reps (Répétitions), timed (Durée)]. */
function amrapDraft(): SessionDraft {
  const structure: SessionStructure<string, StructureStopPointLocation> = {
    elements: [
      { kind: "CIRCUIT", circuit: { id: "ca", repeatCount: 1, nature: "SERIES", format: { key: "AMRAP", settings: { durationSeconds: 600 } }, exercises: ["reps", "timed"] } },
    ],
    stopPoints: [],
  };
  return withLocalMovements({
    name: "Séance",
    labelId: null,
    initialCountdownSeconds: 10,
    finalPhaseSeconds: 5,
    exercises: [member("reps", repetitionParameters(10, 1, 0)), member("timed", durationParameters(30, 1, 0))],
    structure,
  });
}

const hidden = { includeHiddenElements: true } as const;
const message = "Un AMRAP doit garder au moins un exercice en répétitions.";
const circuitMembers = () => {
  const element = probe.draft?.structure?.elements.find((item) => item.kind === "CIRCUIT");
  return element?.kind === "CIRCUIT" ? element.circuit.exercises : [];
};

async function settle() {
  await act(async () => undefined);
  await act(async () => undefined);
  await act(async () => undefined);
}

let originalPlatformOS: typeof Platform.OS;
beforeAll(() => {
  originalPlatformOS = Platform.OS;
  Platform.OS = "ios";
});
afterAll(() => {
  Platform.OS = originalPlatformOS;
});
beforeEach(() => {
  mockExitGuard.mockReset();
  mockExitGuard.mockReturnValue({ isPendingExit: false, cancelExit: jest.fn(), confirmExit: jest.fn() });
});

describe("Composition — AMRAP : au moins un exercice de la boucle en Répétitions (02/12/2026)", () => {
  it("message fr de la garde", () => {
    expect(strings.screens.composition.layoutMove.refused.AMRAP_LAST_REPETITIONS).toBe(message);
  });

  it("« Supprimer » de l'exercice en Répétitions : refusé avec le message, rien n'est retiré", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    await renderComposition(amrapDraft());
    fireEvent(screen.getByTestId("composition-exercise-row-reps", hidden), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    await settle();
    expect(alert).toHaveBeenCalledWith(message);
    expect(circuitMembers()).toEqual(["reps", "timed"]);
    expect(probe.draft!.exercises.map((item) => item.id)).toContain("reps");
    alert.mockRestore();
  });

  it("témoin : « Supprimer » de l'exercice en Durée reste possible", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    await renderComposition(amrapDraft());
    fireEvent(screen.getByTestId("composition-exercise-row-timed", hidden), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    await settle();
    expect(alert).not.toHaveBeenCalledWith(message);
    expect(probe.draft!.exercises.map((item) => item.id)).not.toContain("timed");
    alert.mockRestore();
  });
});
