import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useMemo, useState, type ReactNode } from "react";
import { Platform } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { SessionStructure, StructureStopPointLocation } from "@/domain/sessions/structure";
import { freeExerciseOf } from "@/domain/sessions/carrierMembership";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CardMotionBlock } from "@/features/sessions/LayoutDragParts";
import { CompositionScreen } from "@/features/sessions/CompositionScreen";
import { SessionDraftContext, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * D-608 (D-573 de la branche de documentation, Hermann, 26/11/2026 ; Formats § 9.10) : l'appui sur la carte d'un Exercice ouvre la
 * modale « Paramètres d'exécution » allégée, titrée du nom du mouvement, en-tête à la couleur du format ; la ligne « N tours · alternées /
 * groupées » et sa durée ouvrent la page globale du format. [Remplace D-606 point 1, décrit ci-dessous :]
 * D-606 (D-571 de la branche de documentation, Hermann, 25/11/2026 ; Formats § 9.8) : dans la Composition, l'appui sur la carte d'un
 * Exercice issu d'un format ouvre la page unique du format (réouverture sur ses paramètres, `circuitId`) ; la modale « Paramètres
 * d'exécution » ne s'ouvre plus pour lui. Photo (fiche en lecture seule) et actions de la carte (déplacer, dupliquer, supprimer) :
 * inchangées. Exercice libre et membre d'un Circuit composé à la main : modale, inchangée.
 * Jest ne prouve que l'arbre JS : la vérification visuelle et tactile est faite par Hermann sur iPhone.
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

function draftOf(): SessionDraft {
  const structure: SessionStructure<string, StructureStopPointLocation> = {
    elements: [
      { kind: "EXERCISE", exercise: "e0" },
      { kind: "CIRCUIT", circuit: { id: "ca", repeatCount: 8, nature: "SERIES", exercises: ["a1", "a2"], originModel: "TABATA" } },
      { kind: "CIRCUIT", circuit: { id: "cb", repeatCount: 1, nature: "TOURS", exercises: ["b1"] } },
    ],
    stopPoints: [],
  };
  return withLocalMovements({ name: "Séance", labelId: null, initialCountdownSeconds: 10, finalPhaseSeconds: 5, exercises: ["e0", "a1", "a2", "b1"].map(exercise), structure });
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
});

/**
 * Recette iPhone du 09/12/2026 (Hermann : « appuyer sur Dupliquer ne fait rien, rien ne se passe à l'écran […] si on enregistre et
 * qu'on ouvre de nouveau la séance, les copies sont bien présentes ») : la copie est rendue aussitôt (hors Circuit et dans un Circuit).
 * Le simulacre Reanimated termine les animations : ce test ne juge pas l'apparition animée sur l'appareil.
 */
describe("Dupliquer (recette du 09/12/2026)", () => {
  it("exercice hors Circuit : la copie apparaît aussitôt", async () => {
    await renderComposition(draftOf());
    const before = screen.queryAllByTestId(/^composition-exercise-row-/, { includeHiddenElements: true }).length;
    await act(async () => {
      fireEvent(screen.getByTestId("composition-exercise-row-e0"), "accessibilityAction", { nativeEvent: { actionName: "duplicate" } });
    });
    await act(async () => undefined);
    const rows = screen.queryAllByTestId(/^composition-exercise-row-/, { includeHiddenElements: true }).map((n) => n.props.testID);
    expect(rows.length).toBe(before + 1);
  });
  const freeDraft = (elements: SessionStructure<string, StructureStopPointLocation>["elements"], ids: readonly string[]): SessionDraft =>
    withLocalMovements({
      name: "Séance",
      labelId: null,
      initialCountdownSeconds: 10,
      finalPhaseSeconds: 5,
      exercises: ids.map((id) => freeExerciseOf(exercise(id))),
      structure: { elements, stopPoints: [] },
    });
  const duplicate = async (id: string) => {
    const before = screen.queryAllByTestId(/^composition-exercise-row-/, { includeHiddenElements: true }).length;
    await act(async () => {
      fireEvent(screen.getByTestId(`composition-exercise-row-${id}`), "accessibilityAction", { nativeEvent: { actionName: "duplicate" } });
    });
    await act(async () => undefined);
    return { before, after: screen.queryAllByTestId(/^composition-exercise-row-/, { includeHiddenElements: true }).length };
  };
  it("exercice libre seul dans la séance (ancien modèle) : la copie apparaît aussitôt", async () => {
    await renderComposition(freeDraft([{ kind: "EXERCISE", exercise: "f0" }, { kind: "EXERCISE", exercise: "f1" }], ["f0", "f1"]));
    const { before, after } = await duplicate("f0");
    expect(after).toBe(before + 1);
  });
  it("exercice libre dans un Cycle : la copie apparaît aussitôt", async () => {
    await renderComposition(
      freeDraft([{ kind: "CYCLE", cycle: { id: "y1", repeatCount: 2, members: [{ kind: "EXERCISE", exercise: "f0" }, { kind: "EXERCISE", exercise: "f1" }] } }], ["f0", "f1"]),
    );
    const { before, after } = await duplicate("f0");
    expect(after).toBe(before + 1);
  });
  // Vidéo `ScreenRecording_12-09-2026_12-49-41` : SkiErg, exercice direct de la Séance après un Cycle (exercice, Circuit).
  it("exercice direct après un Cycle (vidéo du 09/12) : la copie apparaît aussitôt", async () => {
    await renderComposition(
      freeDraft(
        [
          { kind: "CYCLE", cycle: { id: "y1", repeatCount: 2, members: [{ kind: "EXERCISE", exercise: "f0" }, { kind: "CIRCUIT", circuit: { id: "k1", repeatCount: 2, nature: "TOURS", exercises: ["a1", "a2"] } }] } },
          { kind: "EXERCISE", exercise: "sk" },
        ],
        ["f0", "a1", "a2", "sk"],
      ),
    );
    const { before, after } = await duplicate("sk");
    expect(after).toBe(before + 1);
  });
  // Vidéo du 09/12 : sur l'iPhone, la copie ne recevait pas sa mesure et restait cachée. Sans aucune mesure reçue (Jest n'en envoie
  // pas), la copie finit ouverte et opaque.
  it("copie sans mesure reçue : elle s'ouvre quand même (vidéo du 09/12)", async () => {
    await renderComposition(
      freeDraft(
        [
          { kind: "CYCLE", cycle: { id: "y1", repeatCount: 2, members: [{ kind: "EXERCISE", exercise: "f0" }, { kind: "CIRCUIT", circuit: { id: "k1", repeatCount: 2, nature: "TOURS", exercises: ["a1", "a2"] } }] } },
          { kind: "EXERCISE", exercise: "sk" },
        ],
        ["f0", "a1", "a2", "sk"],
      ),
    );
    await duplicate("sk");
    const appearing = screen.UNSAFE_getAllByType(CardMotionBlock).filter((n) => n.props.mode === "APPEARING");
    expect(appearing).toHaveLength(1);
    const copyId = String(appearing[0]!.props.testID);
    const copyBlock = () => screen.UNSAFE_getAllByType(CardMotionBlock).find((n) => n.props.testID === copyId)!;
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 300));
    });
    expect(copyBlock().props.mode).toBe("IDLE");
    expect(screen.getByTestId(copyId).props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ opacity: 1, maxHeight: 100000 })]),
    );
  });
  it("membre de Circuit : la copie apparaît aussitôt", async () => {
    await renderComposition(draftOf());
    const before = screen.queryAllByTestId(/^composition-exercise-row-/, { includeHiddenElements: true }).length;
    await act(async () => {
      fireEvent(screen.getByTestId("composition-exercise-row-b1"), "accessibilityAction", { nativeEvent: { actionName: "duplicate" } });
    });
    await act(async () => undefined);
    expect(screen.queryAllByTestId(/^composition-exercise-row-/, { includeHiddenElements: true }).length).toBe(before + 1);
  });
});
