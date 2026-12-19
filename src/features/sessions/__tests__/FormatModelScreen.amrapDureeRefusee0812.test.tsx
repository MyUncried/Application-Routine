import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { Alert } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { appendModelToDraft, buildModelElements, initialAnswers, initialMovementValues, type MovementValues } from "@/domain/sessions/formatModels";
import { createEmptyDraft, createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { structureCircuits } from "@/domain/sessions/structure";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CompositionScreen } from "@/features/sessions/CompositionScreen";
import { SessionDraftContext, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { strings } from "@/shared/i18n";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Recette iPhone du 08/12/2026 (Hermann, f) : « AMRAP un seul exercice en boucle : sélection du mode durée, après le message la durée
 * reste sélectionnée. Il faut que durée ne soit pas sélectionné (si un autre mode était déjà sélectionné, revenir dessus, si aucun mode
 * ne l'était, n'en sélectionner aucun). » — format AMRAP d'un seul mouvement, déplié en place dans la Composition (D-645) ; harnais repris
 * de FormatModelScreen.blocRecup0712. Aucun contrôle visuel : la vérification visuelle et tactile est faite par Hermann sur iPhone.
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
    useRouter: () => ({ push: jest.fn(), back: jest.fn(), dismissTo: jest.fn(), dismiss: jest.fn() }),
    useNavigation: () => ({
      getState: () => ({ index: 1, routes: [{ name: "(tabs)" }, { name: "(creation)", params: { screen: "composition", params: { sessionId: "ses-1" } } }] }),
      dispatch: jest.fn(),
    }),
    useLocalSearchParams: () => ({}),
    useFocusEffect: (callback: () => void) => {
      ReactActual.useEffect(() => callback(), []);
    },
  };
});
jest.mock("@/features/sessions/useCompositionExitGuard", () => ({
  useCompositionExitGuard: () => ({ isPendingExit: false, cancelExit: jest.fn(), confirmExit: jest.fn() }),
}));

const t = strings.screens.formatModel;
const hidden = { includeHiddenElements: true };
const activityDefinitionService = {
  supportsMovementSearch: true,
  listMovementChoices: jest.fn(async () => []),
  listBodyZones: jest.fn(async () => []),
  listLabels: jest.fn(async () => []),
  listCategories: jest.fn(async () => []),
} as unknown as ActivityDefinitionService;
const referentialService = { listLabels: jest.fn(async () => []) } as unknown as ReferentialService;

function DraftHost({ initial, children }: { initial: SessionDraft; children: ReactNode }) {
  const [draft, setDraft] = useState(initial);
  useLayoutEffect(() => undefined);
  const value = useMemo<SessionDraftContextValue>(
    () =>
      ({
        draft,
        updateDraft: (update: SessionDraftUpdate) => setDraft((current) => ({ ...current, ...(typeof update === "function" ? update(current) : update) })),
        suggestDraftName: jest.fn(),
        resetDraft: jest.fn(),
        hydrateFromSession: jest.fn(),
      }) as unknown as SessionDraftContextValue,
    [draft],
  );
  return <SessionDraftContext.Provider value={value}>{children}</SessionDraftContext.Provider>;
}

/** Carte AMRAP d'un seul mouvement posée dans la Composition (D-645 : la carte reste un Circuit d'origine format, même à un mouvement). */
function singleAmrapCard(mode: NonNullable<MovementValues["mode"]>): { readonly draft: SessionDraft; readonly cardId: string } {
  let n = 0;
  const newId = () => `f${++n}`;
  const answers = initialAnswers("AMRAP");
  const exercise: SessionDraftExercise = { ...createExerciseDraft("m1", 0), name: "Mvt m1", sourceMovementId: "movement-m1", structuralPosition: "BEFORE_TOUR", executionParameters: durationParameters(30, 1) };
  const initial = initialMovementValues("AMRAP", answers, exercise);
  const values: MovementValues = { ...initial, repetitions: 10, mode };
  const built = buildModelElements("AMRAP", answers, [{ exercise, values }], newId).map((element) =>
    element.kind === "EXERCISE" ? { kind: "CIRCUIT" as const, circuit: { id: newId(), repeatCount: 1, nature: "TOURS" as const, originModel: "AMRAP" as const, exercises: [element.exercise] } } : element,
  );
  const draft = appendModelToDraft({ ...createEmptyDraft(), name: "Séance" } as SessionDraft, built, newId);
  return { draft, cardId: structureCircuits(draft.structure!)[0]!.id };
}

async function openMovement(draft: SessionDraft, cardId: string) {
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
  fireEvent.press(screen.getByTestId(`composition-layout-circuit-${cardId}-format-card-row`, hidden));
  await act(async () => undefined);
  fireEvent.press(screen.getByTestId("format-line-0-name-open", hidden));
  await act(async () => undefined);
}

const selected = (mode: "REPETITIONS" | "DURATION") =>
  (screen.getByTestId(`execution-sheet-mode-control-${mode}`, hidden).props.accessibilityState as { readonly selected?: boolean }).selected === true;

describe("AMRAP d'un seul mouvement déplié en place — Durée refusée (recette du 08/12/2026, f)", () => {
  // Recette du 12/12/2026 (r1212-duree-refusee-sans-message KO, « Un seul mouvement : La durée n'est pas grisée ») : la Durée est grisée
  // dès l'ouverture (indisponible, sans message). [Durée touchable, refusée par une alerte — remplacé.]
  it("Répétitions déjà choisi : la Durée est grisée et ne se sélectionne pas, Répétitions reste sélectionné", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const { draft, cardId } = singleAmrapCard("REPETITIONS");
    await openMovement(draft, cardId);
    expect(selected("REPETITIONS")).toBe(true);
    expect(screen.queryByTestId("execution-sheet-mode-control-DURATION", hidden)).toBeNull(); // Remarque b du 14/12/2026 : Durée refusée retirée de la ligne Mode. [Grisée — remplacé.]
    expect(alert).not.toHaveBeenCalledWith(t.lastRepetitionsLocked);
    expect(selected("REPETITIONS")).toBe(true);
    alert.mockRestore();
  });
});

// D-692 (Hermann, 14/12/2026 : « Il manque le mode distance pour le format AMRAP, qui suit les mêmes règles que répétition »).
describe("D-692 — AMRAP : Mode Distance", () => {
  it("la ligne Mode propose Distance ; choisie, elle est appliquée au mouvement, la Durée reste refusée", async () => {
    const { draft, cardId } = singleAmrapCard("REPETITIONS");
    await openMovement(draft, cardId);
    expect(screen.getByTestId("execution-sheet-mode-control-DISTANCE", hidden)).toBeTruthy();
    expect(screen.queryByTestId("execution-sheet-row-result-measure", hidden)).toBeNull();
    await act(async () => {
      fireEvent.press(screen.getByTestId("execution-sheet-mode-control-DISTANCE", hidden));
    });
    expect((screen.getByTestId("execution-sheet-mode-control-DISTANCE", hidden).props.accessibilityState as { readonly selected?: boolean }).selected).toBe(true);
    expect(screen.queryByTestId("execution-sheet-mode-control-DURATION", hidden)).toBeNull();
    expect(screen.queryByTestId("execution-sheet-row-result-measure", hidden)).toBeNull();
  });
});

// D-693 (Hermann, 15/12/2026, « À tous ») : Distance proposée dans le Mode des autres formats qui l'admettent.
function singleCard(key: "EMOM" | "STRENGTH" | "DEATH_BY"): { readonly draft: SessionDraft; readonly cardId: string } {
  let n = 0;
  const newId = () => `g${++n}`;
  const answers = initialAnswers(key);
  const exercise: SessionDraftExercise = { ...createExerciseDraft("m1", 0), name: "Mvt m1", sourceMovementId: "movement-m1", structuralPosition: "BEFORE_TOUR" };
  const values: MovementValues = { ...initialMovementValues(key, answers, exercise), mode: "REPETITIONS" };
  const built = buildModelElements(key, answers, [{ exercise, values }], newId).map((element) =>
    element.kind === "EXERCISE" ? { kind: "CIRCUIT" as const, circuit: { id: newId(), repeatCount: 1, nature: "SERIES" as const, originModel: key, exercises: [element.exercise] } } : element,
  );
  const draft = appendModelToDraft({ ...createEmptyDraft(), name: "Séance" } as SessionDraft, built, newId);
  return { draft, cardId: structureCircuits(draft.structure!)[0]!.id };
}

describe("D-693 — Mode Distance des autres formats", () => {
  it.each(["EMOM", "STRENGTH", "DEATH_BY"] as const)("%s : la ligne Mode propose Distance, sans « Autre résultat mesuré »", async (key) => {
    const { draft, cardId } = singleCard(key);
    await openMovement(draft, cardId);
    expect(screen.getByTestId("execution-sheet-mode-control-DISTANCE", hidden)).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByTestId("execution-sheet-mode-control-DISTANCE", hidden));
    });
    expect((screen.getByTestId("execution-sheet-mode-control-DISTANCE", hidden).props.accessibilityState as { readonly selected?: boolean }).selected).toBe(true);
    expect(screen.queryByTestId("execution-sheet-row-result-measure", hidden)).toBeNull();
  });
});
