import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { RNHostView, Text as SwiftUIText } from "@expo/ui/swift-ui";
import { StyleSheet, Text } from "react-native";
import { useState } from "react";

import type { Movement } from "@/domain/activities/Movement";
import { createEmptyDraft, type SessionDraft } from "@/domain/sessions/SessionDraft";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import { FormatModelDraftProvider } from "@/features/sessions/FormatModelDraftContext";
import { FormatModelScreen } from "@/features/sessions/FormatModelScreen";
import { SessionDraftContext, type SessionDraftContextValue } from "@/features/sessions/SessionDraftContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Constat de Hermann du 03/12/2026 (format Death by déplié en place : « À la suite » dessiné sur la ligne « Condition d'arrêt », remis en
 * place au premier toucher) : la pastille de l'Exécution est dessinée par React Native ; l'hôte du menu natif est posé par-dessus, avec
 * un libellé SwiftUI vide. Aucun contrôle visuel (Jest ne joue ni SwiftUI ni l'hôte natif).
 */

const mockPush = jest.fn();
const mockBack = jest.fn();
let mockUuid = 0;
jest.mock("expo-crypto", () => ({ randomUUID: () => `uuid-${++mockUuid}` }));
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return {
    ...actual,
    useRouter: () => ({ push: mockPush, back: mockBack, dismissTo: jest.fn(), dismiss: jest.fn() }),
    useNavigation: () => ({
      getState: () => ({
        index: 2,
        routes: [{ name: "(tabs)" }, { name: "(creation)", params: { screen: "composition", params: { sessionId: "ses-1" } } }, { name: "format-summary", params: { model: "EMOM" } }],
      }),
    }),
    useLocalSearchParams: () => ({ model: "EMOM" }),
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
const BURPEES = movement("mv-burpees", "Burpees");
const service = {
  supportsMovementSearch: true,
  listMovementChoices: async () => [
    { movement: SQUATS, level: null },
    { movement: FENTES, level: null },
    { movement: BURPEES, level: null },
  ],
} as never;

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

async function pick(query: string, id: string) {
  fireEvent.press(screen.getByTestId("format-movements-link"));
  fireEvent.changeText(screen.getByTestId("format-catalogue-search"), query);
  fireEvent.press(await screen.findByTestId(`format-catalogue-card-${id}`));
  await act(async () => {
    fireEvent.press(screen.getByTestId("format-catalogue-add"));
  });
}

describe("Constat du 03/12/2026 — menu de l'Exécution (iOS)", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockBack.mockReset();
  });

  it("la pastille est dessinée par React Native ; l'hôte du menu natif, par-dessus à sa taille, n'héberge aucune vue React Native", async () => {
    render(<Harness />);
    await openedFormat();
    await pick("Squ", "mv-squats");
    await pick("Fen", "mv-fentes");
    const host = screen.getByTestId("format-execution", { includeHiddenElements: true });
    expect(within(host).UNSAFE_queryAllByType(RNHostView)).toHaveLength(0);
    expect(StyleSheet.flatten(host.props.style)).toMatchObject({ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 });
    const frame = screen.getByTestId("format-execution-frame", { includeHiddenElements: true });
    expect(within(frame).UNSAFE_getAllByType(Text).length).toBeGreaterThan(0);
    expect(within(host).UNSAFE_queryAllByType(Text)).toHaveLength(0);
    await act(async () => {
      fireEvent(frame, "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 96, height: 26 } } });
    });
    const label = within(screen.getByTestId("format-execution", { includeHiddenElements: true })).UNSAFE_getAllByType(SwiftUIText)[0]!;
    const modifiers = JSON.stringify(label.props.modifiers);
    expect(modifiers).toContain('"width":96');
    expect(modifiers).toContain('"height":26');
    // Le choix reste celui du menu natif.
    fireEvent.press(screen.getByTestId("format-execution-ALTERNATED"));
    expect(screen.getByTestId("format-execution-frame", { includeHiddenElements: true })).toHaveTextContent("En alternance", { exact: false });
  });
});
