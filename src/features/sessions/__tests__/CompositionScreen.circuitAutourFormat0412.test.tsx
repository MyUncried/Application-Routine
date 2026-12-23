import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { Platform } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { appendModelToDraft, buildModelElements, initialAnswers, initialMovementValues } from "@/domain/sessions/formatModels";
import { createEmptyDraft, createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { structureCircuits } from "@/domain/sessions/structure";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CompositionScreen } from "@/features/sessions/CompositionScreen";
import { SessionDraftContext, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * D-631 (Hermann, 04/12/2026 ; étape 4 du lot « Format objet ») : Créer → Circuit autour d'une carte de format (r, cf-creer,
 * cf-perimetre) ; règle générale d'entrée d'après la nature du format.
 */
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));
jest.mock("expo-crypto", () => {
  let counter = 0;
  return { randomUUID: jest.fn(() => `generated-${++counter}`) };
});
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactActual = require("react") as typeof import("react");
  return {
    ...actual,
    useRouter: () => ({ push: jest.fn(), back: jest.fn(), dismissTo: jest.fn() }),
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
const probe: { draft: SessionDraft | null } = { draft: null };

function DraftHost({ initial, children }: { initial: SessionDraft; children: ReactNode }) {
  const [draft, setDraft] = useState(initial);
  useLayoutEffect(() => {
    probe.draft = draft;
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

function exercise(id: string): SessionDraftExercise {
  return { ...createExerciseDraft(id, 0), name: `Exercice ${id}`, sourceMovementId: `movement-${id}`, structuralPosition: "BEFORE_TOUR", executionParameters: durationParameters(30, 1) };
}

/** Séance : une carte de format `key` (comme la pose D-645 : Circuit d'origine format, même à un mouvement), puis l'exercice « a ». */
function draftWithCard(key: "AMRAP" | "TABATA" | "EMOM", count: number): { readonly draft: SessionDraft; readonly cardId: string } {
  let n = 0;
  const newId = () => `f${++n}`;
  const answers = { ...initialAnswers(key), ...(key === "AMRAP" ? { increasingVolume: true, restBetweenBlocksSeconds: 0 } : {}) };
  const movements = Array.from({ length: count }, (_, index) => {
    const base = exercise(`m${index + 1}`);
    return { exercise: base, values: initialMovementValues(key, answers, base) };
  });
  const built = buildModelElements(key, answers, movements, newId).map((element) =>
    element.kind === "EXERCISE" ? { kind: "CIRCUIT" as const, circuit: { id: newId(), repeatCount: 1, nature: "TOURS" as const, originModel: key, exercises: [element.exercise] } } : element,
  );
  const start = { ...createEmptyDraft(), name: "Séance" } as SessionDraft;
  const withCard = appendModelToDraft(start, built, newId);
  const draft = appendModelToDraft(withCard, [{ kind: "EXERCISE", exercise: exercise("a") }], newId);
  return { draft, cardId: structureCircuits(draft.structure!)[0]!.id };
}

function renderScreen(draft: SessionDraft) {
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
}

beforeAll(() => {
  Platform.OS = "ios";
});
afterAll(() => undefined);
beforeEach(() => {
  probe.draft = null;
});

describe("D-631 — Créer → Circuit autour d'une carte de format", () => {
  it.each<["AMRAP" | "EMOM", number]>([
    ["AMRAP", 1],
    ["AMRAP", 2],
    ["EMOM", 2],
  ])("%s à %i mouvement(s) : la carte se désigne, le Circuit est créé autour ; la carte reste une carte de format dans le Circuit", async (key, count) => {
    const { draft, cardId } = draftWithCard(key, count);
    renderScreen(draft);
    await act(async () => undefined);
    fireEvent.press(screen.getByTestId("composition-floating-create"));
    fireEvent.press(screen.getByTestId("composition-add-activity-tree-circuit"));
    fireEvent.press(screen.getByTestId(`composition-envelope-circuit-${cardId}-target`));
    expect(screen.getByTestId(`composition-envelope-circuit-${cardId}-target`).props.accessibilityState).toEqual({ selected: true });
    fireEvent.press(screen.getByTestId("composition-envelope-bar-confirm"));
    await act(async () => undefined);
    const circuits = structureCircuits(probe.draft!.structure!);
    expect(circuits).toHaveLength(1);
    expect(circuits[0]!.id).not.toBe(cardId);
    expect(circuits[0]!.formats?.map((nested) => nested.id)).toEqual([cardId]);
    expect(screen.getByTestId(`composition-layout-nested-format-${cardId}-format-card`)).toBeTruthy();
    // Dépliage en place de la carte dans le Circuit (D-631 : « modification en place »), puis repli.
    const row = screen.getAllByRole("button").find((node) => node.props.accessibilityState?.expanded === false && String(node.props.testID ?? "").startsWith(`composition-layout-nested-format-${cardId}`));
    fireEvent.press(row ?? screen.getByTestId(`composition-layout-nested-format-${cardId}-format-card`));
    await act(async () => undefined);
    expect(screen.getByTestId(`composition-layout-nested-format-${cardId}-format-card-expanded`)).toBeTruthy();
    expect(screen.getByTestId("format-inline")).toBeTruthy();
  });

  // [« Une carte Tabata à deux mouvements (circuit standard) n'est pas proposée » — remplacé l'après-midi du 04/12/2026 par D-631
  // (branche docs/planification-grille-creneaux) : le Tabata est un format, donc un objet, admis en séries groupées. Attendu d'origine :
  // cible de la carte absente.]
  it("une carte Tabata à deux mouvements est proposée (D-631 : tout format est un objet)", async () => {
    const { draft, cardId } = draftWithCard("TABATA", 2);
    renderScreen(draft);
    await act(async () => undefined);
    fireEvent.press(screen.getByTestId("composition-floating-create"));
    fireEvent.press(screen.getByTestId("composition-add-activity-tree-circuit"));
    expect(screen.getByTestId(`composition-envelope-circuit-${cardId}-target`)).toBeTruthy();
    expect(screen.getByTestId("composition-envelope-exercise-a-target")).toBeTruthy();
  });
});
