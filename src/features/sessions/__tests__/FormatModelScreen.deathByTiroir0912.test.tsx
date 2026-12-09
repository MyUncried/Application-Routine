import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { Keyboard, Platform } from "react-native";

import { closeExecutionSheetField, openExecutionSheetField, typeInExecutionSheetCell } from "@/features/activities/testing/executionSheetActions";
import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { appendModelToDraft, buildModelElements, initialAnswers, initialMovementValues, summaryIssues, type MovementValues } from "@/domain/sessions/formatModels";
import { createEmptyDraft, createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { structureCircuits } from "@/domain/sessions/structure";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CompositionScreen } from "@/features/sessions/CompositionScreen";
import { SessionDraftContext, useSessionDraft, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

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


/**
 * Recette iPhone du 09/12/2026 au soir (r0912-deathby-decroissant, Hermann) : « La valeur négative n'est jamais enregistrée, elle est
 * enregistrée uniquement en positif. J'entre les valeurs dans le tableau, mais les champs correspondants du mouvement ne sont pas mis à
 * jour. […] Ils sont supposés être identiques. » — Death by de deux mouvements déplié en place (harnais de
 * FormatModelScreen.amrapDureeRefusee0812). Aucun contrôle visuel.
 */
function deathByCard(): { readonly draft: SessionDraft; readonly cardId: string } {
  let n = 0;
  const newId = () => `f${++n}`;
  const answers = initialAnswers("DEATH_BY");
  const movement = (id: string) => {
    const exercise: SessionDraftExercise = { ...createExerciseDraft(id, 0), name: `Mvt ${id}`, sourceMovementId: `movement-${id}`, structuralPosition: "BEFORE_TOUR", executionParameters: durationParameters(30, 1) };
    const values: MovementValues = { ...initialMovementValues("DEATH_BY", answers, exercise), mode: "REPETITIONS", start: 3, startIncrement: 1 };
    return { exercise, values };
  };
  const built = buildModelElements("DEATH_BY", answers, [movement("m1"), movement("m2")], newId);
  const draft = appendModelToDraft({ ...createEmptyDraft(), name: "Séance" } as SessionDraft, built, newId);
  return { draft, cardId: structureCircuits(draft.structure!)[0]!.id };
}

function Probe({ onDraft }: { onDraft: (draft: SessionDraft) => void }) {
  const { draft } = useSessionDraft();
  onDraft(draft);
  return null;
}

async function openMovement(draft: SessionDraft, cardId: string, onDraft: (draft: SessionDraft) => void) {
  render(
    <TestSafeAreaProvider>
      <ActivityDefinitionServiceContext.Provider value={activityDefinitionService}>
        <ReferentialServiceContext.Provider value={referentialService}>
          <DraftHost initial={draft}>
            <CompositionScreen />
            <Probe onDraft={onDraft} />
          </DraftHost>
        </ReferentialServiceContext.Provider>
      </ActivityDefinitionServiceContext.Provider>
    </TestSafeAreaProvider>,
  );
  await act(async () => undefined);
  fireEvent.press(screen.getByTestId(`composition-layout-circuit-${cardId}-format-card-row`, hidden));
  await act(async () => undefined);
  fireEvent.press(screen.getByTestId("format-line-0-name-open", hidden));
  await settle();
}

/** Fin du tiroir (zone figée pendant son mouvement, `DrawerReveal`). */
const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
  });

type Node = { readonly props: Record<string, unknown>; readonly children: readonly (Node | string)[] };
const textOf = (node: Node | string): string =>
  typeof node === "string" ? node : (typeof node.props.value === "string" ? node.props.value : "") + node.children.map(textOf).join("");
const sheetIncrement = () => textOf(screen.getByTestId("execution-sheet-format-increment-value", hidden) as unknown as Node);

const incrementOf = (draft: SessionDraft | null, name: string): unknown =>
  draft?.exercises.find((exercise) => exercise.name === name)?.format?.settings.incrementPerRound;

describe("Death by déplié — tableau et paramètres du mouvement identiques (recette du 09/12/2026 au soir)", () => {
  it("incrément − 2 saisi au tableau : les paramètres du mouvement affichent − 2 ; retouché dans les paramètres, il reste négatif et est enregistré", async () => {
    const listeners = new Map<string, Set<(event: unknown) => void>>();
    const keyboardSpy = jest.spyOn(Keyboard, "addListener").mockImplementation(((name: string, listener: (event: unknown) => void) => {
      const set = listeners.get(name) ?? new Set<(event: unknown) => void>();
      set.add(listener);
      listeners.set(name, set);
      return { remove: () => set.delete(listener) };
    }) as unknown as typeof Keyboard.addListener);
    const showKeyboard = () =>
      act(() => {
        for (const name of ["keyboardWillShow", "keyboardDidShow"]) {
          listeners.get(name)?.forEach((listener) => listener({ endCoordinates: { screenX: 0, screenY: 500, width: 390, height: 344 }, duration: 0, easing: "keyboard" }));
        }
      });
    const platform = Platform.OS;
    Platform.OS = "ios";
    let latest: SessionDraft | null = null;
    const { draft, cardId } = deathByCard();
    await openMovement(draft, cardId, (current) => {
      latest = current;
    });
    expect(sheetIncrement()).toContain("+ 1");
    // Tableau : « ± » puis 2.
    const cell = screen.getByTestId("format-death-by-increment-0", hidden);
    fireEvent(cell, "focus");
    showKeyboard();
    act(() => {
      fireEvent.press(screen.getByTestId("keyboard-sign", hidden));
    });
    await act(async () => {
      fireEvent.changeText(screen.getByTestId("format-death-by-increment-0", hidden), "2");
    });
    fireEvent(screen.getByTestId("format-death-by-increment-0", hidden), "blur");
    await settle();
    expect(textOf(screen.getByTestId("format-death-by-increment-0", hidden) as unknown as Node)).toBe("− 2");
    // Paramètres du mouvement : même valeur.
    expect(sheetIncrement()).toContain("− 2");
    expect(incrementOf(latest, "Mvt m1")).toBe(-2);
    // Retouche dans les paramètres : 3 — le signe reste négatif, au tableau comme à l'enregistrement.
    openExecutionSheetField("execution-sheet-format-increment");
    await act(async () => {
      typeInExecutionSheetCell("execution-sheet-format-increment", "3");
    });
    await act(async () => {
      closeExecutionSheetField("execution-sheet-format-increment");
    });
    await settle();
    expect(sheetIncrement()).toContain("− 3");
    expect(textOf(screen.getByTestId("format-death-by-increment-0", hidden) as unknown as Node)).toBe("− 3");
    expect(incrementOf(latest, "Mvt m1")).toBe(-3);
    // L'autre mouvement est inchangé.
    expect(incrementOf(latest, "Mvt m2")).toBe(1);
    Platform.OS = platform;
    keyboardSpy.mockRestore();
  });

  it("D-667 : à plusieurs mouvements, un incrément négatif est complet (enregistrable) ; 0 reste à renseigner", () => {
    const answers = initialAnswers("DEATH_BY");
    const movement = (id: string, startIncrement: number) => {
      const exercise: SessionDraftExercise = { ...createExerciseDraft(id, 0), name: `Mvt ${id}`, sourceMovementId: `movement-${id}`, structuralPosition: "BEFORE_TOUR", executionParameters: durationParameters(30, 1) };
      return { exercise, values: { ...initialMovementValues("DEATH_BY", answers, exercise), mode: "REPETITIONS" as const, start: 3, startIncrement } };
    };
    expect(summaryIssues("DEATH_BY", answers, [movement("m1", -1), movement("m2", 2)])).toEqual([]);
    expect(summaryIssues("DEATH_BY", answers, [movement("m1", 0), movement("m2", 2)]).map((issue) => (issue.kind === "MISSING" ? issue.index : null))).toEqual([0]);
  });
});
