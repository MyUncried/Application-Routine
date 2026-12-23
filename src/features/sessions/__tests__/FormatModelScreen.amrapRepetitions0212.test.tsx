import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react-native";
import { useEffect, useState } from "react";
import { Alert } from "react-native";

import type { Movement } from "@/domain/activities/Movement";
import type { FormatModelKey } from "@/domain/sessions/formatModels";
import { createEmptyDraft, type SessionDraft } from "@/domain/sessions/SessionDraft";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import { enterExecutionSheetValue } from "@/features/activities/testing/executionSheetActions";
import { FormatModelDraftProvider } from "@/features/sessions/FormatModelDraftContext";
import { FormatModelScreen } from "@/features/sessions/FormatModelScreen";
import { SessionDraftContext, type SessionDraftContextValue } from "@/features/sessions/SessionDraftContext";
import { strings } from "@/shared/i18n";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Recette iPhone du 02/12/2026 (Hermann) : « Séance AMRAP, un exercice en répétition, un exercice en durée : Il est possible de supprimer
 * l'exercice en répétition et de ne conserver que l'exercice en durée, ce devrait être interdit. On doit avoir au minimum un exercice en
 * répétition dans la boucle. » Page du Format AMRAP : retrait par glissement de la ligne refusé, alerte native courte. Harnais repris de
 * FormatModelScreen.maxD531. Aucun contrôle visuel : la vérification visuelle et tactile est faite par Hermann sur iPhone.
 */

let mockModel = "AMRAP";
let mockUuid = 0;
jest.mock("expo-crypto", () => ({ randomUUID: () => `uuid-${++mockUuid}` }));
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return {
    ...actual,
    useRouter: () => ({ push: jest.fn(), back: jest.fn(), dismissTo: jest.fn(), dismiss: jest.fn() }),
    useNavigation: () => ({
      getState: () => ({
        index: 2,
        routes: [{ name: "(tabs)" }, { name: "(creation)", params: { screen: "composition", params: { sessionId: "ses-1" } } }, { name: "format-summary", params: { model: mockModel } }],
      }),
    }),
    useLocalSearchParams: () => ({ model: mockModel }),
    useFocusEffect: () => undefined,
  };
});

const movement = (id: string, name: string): Movement => ({
  id,
  name,
  description: null,
  media: [],
  categoryId: "cardio",
  bodyZoneIds: ["jambes"],
  phases: [],
  nextPhaseId: 1,
  aliases: [],
  levelGroup: null,
});
const SQUATS = movement("mv-squats", "Squats sautés");
const FENTES = movement("mv-fentes", "Fentes avant");
const service = {
  supportsMovementSearch: true,
  listMovementChoices: async () => [
    { movement: SQUATS, level: null },
    { movement: FENTES, level: null },
  ],
} as never;
const t = strings.screens.formatModel;

/**
 * D-603 / D-604 (Hermann, 25/11/2026 ; Formats §§ 9.6 et 9.7) : à la première ouverture, le choix des mouvements s'affiche en premier.
 * Les scénarios qui commencent par les paramètres le quittent d'abord, comme l'utilisateur (« Fermer sans sélectionner »).
 */
async function openedFormat() {
  const title = await screen.findByTestId("format-title");
  const leave = screen.queryByTestId("format-catalogue-add");
  if (leave !== null) {
    await act(async () => {
      fireEvent.press(leave);
    });
  }
  return title;
}

function Harness() {
  const [draft, setDraft] = useState<SessionDraft>(createEmptyDraft);
  useEffect(() => undefined, [draft]);
  const update = (patch: Partial<SessionDraft>) => setDraft((current) => ({ ...current, ...patch }));
  const value = { draft, updateDraft: update, suggestDraftName: (name: string) => update({ name }), resetDraft: jest.fn(), hydrateFromSession: jest.fn() } as unknown as SessionDraftContextValue;
  return (
    <TestSafeAreaProvider>
      <ActivityDefinitionServiceContext.Provider value={service}>
        <SessionDraftContext.Provider value={value}>
          <FormatModelDraftProvider>
            <FormatModelScreen stage="questionnaire" />
          </FormatModelDraftProvider>
        </SessionDraftContext.Provider>
      </ActivityDefinitionServiceContext.Provider>
    </TestSafeAreaProvider>
  );
}

async function open(model: FormatModelKey) {
  mockModel = model;
  render(<Harness />);
  await openedFormat();
}

async function pick(query: string, id: string, section: string) {
  fireEvent.press(screen.getByTestId(`${section}-link`));
  fireEvent.changeText(screen.getByTestId("format-catalogue-search"), query);
  fireEvent.press(await screen.findByTestId(`format-catalogue-card-${id}`));
  await act(async () => {
    fireEvent.press(screen.getByTestId("format-catalogue-add"));
  });
}

async function validateSheet() {
  for (let press = 0; press < 2 && screen.queryByTestId("execution-sheet") !== null; press += 1)
    await act(async () => {
      fireEvent.press(screen.getByTestId("execution-sheet-validate"));
    });
  await waitFor(() => expect(screen.queryByTestId("execution-sheet")).toBeNull(), { timeout: 4000 });
}

/** Répétitions choisies dans la modale du mouvement `index`, objectif 10, incrément renseigné. */
async function repetitions(index: number) {
  fireEvent.press(screen.getByTestId(`format-line-${index}-name-open`));
  await screen.findByTestId("execution-sheet");
  fireEvent.press(screen.getByTestId("execution-sheet-mode-control-REPETITIONS"));
  const hidden = { includeHiddenElements: true };
  if (screen.queryByTestId("execution-sheet-target", hidden) !== null) enterExecutionSheetValue("execution-sheet-target", 10, "integer");
  const increment = screen.queryByTestId("execution-sheet-format-increment", hidden);
  if (increment !== null && within(increment).queryByText("—") !== null) enterExecutionSheetValue("execution-sheet-format-increment", 1, "integer");
  await validateSheet();
}


/** Durée choisie dans la modale du mouvement `index`, objectif 30 s, incrément renseigné. */
async function duration(index: number) {
  fireEvent.press(screen.getByTestId(`format-line-${index}-name-open`));
  await screen.findByTestId("execution-sheet");
  fireEvent.press(screen.getByTestId("execution-sheet-mode-control-DURATION"));
  const hidden = { includeHiddenElements: true };
  if (screen.queryByTestId("execution-sheet-target", hidden) !== null) enterExecutionSheetValue("execution-sheet-target", 30);
  const increment = screen.queryByTestId("execution-sheet-format-increment", hidden);
  if (increment !== null && within(increment).queryByText("—") !== null) enterExecutionSheetValue("execution-sheet-format-increment", 1);
  await validateSheet();
}

const hidden = { includeHiddenElements: true } as const;
const lines = () => [0, 1, 2].filter((index) => screen.queryByTestId(`format-line-${index}-name-open`, hidden) !== null).length;

describe("Page du Format AMRAP — au moins un mouvement de la boucle en Répétitions (02/12/2026)", () => {
  it("message fr de la garde", () => {
    expect(t.amrapLastRepetitionsRemoval).toBe("Un AMRAP doit garder au moins un exercice en répétitions.");
  });

  it("boucle [Répétitions, Durée] : retirer le mouvement en Répétitions est refusé avec le message ; retirer celui en Durée reste possible", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    await open("AMRAP");
    await pick("Squ", "mv-squats", "format-loop");
    await pick("Fen", "mv-fentes", "format-loop");
    await duration(0);
    await repetitions(1);
    expect(lines()).toBe(2);
    await act(async () => {
      fireEvent(screen.getByTestId("format-movement-1-card", hidden), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    });
    expect(alert).toHaveBeenCalledWith(t.amrapLastRepetitionsRemoval);
    expect(lines()).toBe(2);
    alert.mockClear();
    await act(async () => {
      fireEvent(screen.getByTestId("format-movement-0-card", hidden), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    });
    expect(alert).not.toHaveBeenCalledWith(t.amrapLastRepetitionsRemoval);
    expect(lines()).toBe(1);
    alert.mockRestore();
  });
});
