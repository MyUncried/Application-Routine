import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react-native";
import { useEffect, useState } from "react";
import { Alert, Keyboard, Platform, StyleSheet } from "react-native";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";

import type { Movement } from "@/domain/activities/Movement";
import { UNIT_CHOICE_AT_ADD, type FormatModelKey } from "@/domain/sessions/formatModels";
import { createEmptyDraft, type SessionDraft } from "@/domain/sessions/SessionDraft";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import { FormatModelDraftProvider } from "@/features/sessions/FormatModelDraftContext";
import { FormatModelScreen } from "@/features/sessions/FormatModelScreen";
import { SessionDraftContext, type SessionDraftContextValue } from "@/features/sessions/SessionDraftContext";
import { strings } from "@/shared/i18n";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { enterExecutionSheetValue } from "@/features/activities/testing/executionSheetActions";
import { colors } from "@/shared/ui/tokens";
import { valueFieldColors } from "@/shared/ui/valueField";

/**
 * Recette du 11/12/2026 (Hermann, autres remarques, b, D-684) — barre du clavier de saisie des objectifs des formats : unité,
 * « à l'échec » (si permis), flèches, Fermer ; appui court sur l'unité : liste m / km (yd / mi), Répétitions, Durée. Harnais repris de
 * `FormatModelScreen.tableauUnique.test.tsx`.
 *
 * Mission FORMATS-TABLEAU-UNIQUE-20261115 — décision de Hermann du 15/11/2026 (registre ch07, « Formats à tableau — écran unique,
 * sans redondance (15/11/2026) » ; CE-FMT-02 §4 et §8) : Tabata, 30/30, Renforcement, À l'échec, Progression, EMOM, Superset, Death by et
 * AMRAP s'ouvrent sur un écran unique — cadre des paramètres pleine largeur, puis tableau pleine largeur des mouvements ; ni
 * questionnaire, ni cartes. Aucun contrôle visuel : la vérification visuelle et tactile est faite par Hermann sur iPhone.
 */

const mockPush = jest.fn();
const mockBack = jest.fn();
let mockModel = "TABATA";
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
    { movement: SQUATS, level: { rank: 3, total: 3 } },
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

function Harness({ draftRef }: { draftRef: { current: SessionDraft } }) {
  const [draft, setDraft] = useState<SessionDraft>(createEmptyDraft);
  useEffect(() => {
    draftRef.current = draft;
  }, [draft, draftRef]);
  const update = (patch: Partial<SessionDraft>) => setDraft((current) => ({ ...current, ...patch }));
  const value = { draft, updateDraft: update, suggestDraftName: (name: string) => update({ name }), resetDraft: jest.fn(), hydrateFromSession: jest.fn() } as unknown as SessionDraftContextValue;
  return (
    <TestSafeAreaProvider>
      <ActivityDefinitionServiceContext.Provider value={service}>
        <SessionDraftContext.Provider value={value}>
          <FormatModelDraftProvider>
            {/* Même route pour tous les Formats : l'étape passée est ignorée, l'écran est unique. */}
            <FormatModelScreen stage="questionnaire" />
          </FormatModelDraftProvider>
        </SessionDraftContext.Provider>
      </ActivityDefinitionServiceContext.Provider>
    </TestSafeAreaProvider>
  );
}

async function open(model: FormatModelKey, draftRef = { current: createEmptyDraft() }) {
  mockModel = model;
  render(<Harness draftRef={draftRef} />);
  await openedFormat();
  return draftRef;
}

async function pick(query: string, id: string, section = "format-movements") {
  fireEvent.press(screen.getByTestId(`${section}-link`));
  fireEvent.changeText(screen.getByTestId("format-catalogue-search"), query);
  fireEvent.press(await screen.findByTestId(`format-catalogue-card-${id}`));
  await act(async () => {
    fireEvent.press(screen.getByTestId("format-catalogue-add"));
  });
}

function typeValue(id: string, digits: string) {
  fireEvent(screen.getByTestId(`format-${id}`), "focus");
  fireEvent.changeText(screen.getByTestId(`format-${id}`), digits);
  fireEvent(screen.getByTestId(`format-${id}`), "blur");
}

function shown(id: string): string {
  return screen.getByTestId(`format-${id}`).props.value as string;
}

const heads = (block: string) => screen.getAllByTestId(new RegExp(`^${block}-head-\\d+$`)).map((head) => String(head.props.children));
/** Ligne sous le nom (décision de Hermann du 16/11/2026) : « Paramètres à compléter », ou l'unité et « · bilatéral ». */
const parametersLine = (index: number) => screen.getByTestId(`format-line-${index}-parameters`);
const color = (node: ReturnType<typeof screen.getByTestId>) => StyleSheet.flatten(node.props.style as object) as { color?: string };

/**
 * Mission FORMATS-MODALE-PARAMS-20261116 : la zone du nom ouvre la modale des paramètres d'exécution du mouvement ; `steps` y agit,
 * puis ✓ la ferme (descente animée achevée).
 */
async function inSheet(index: number, steps: () => void) {
  fireEvent.press(screen.getByTestId(`format-line-${index}-name-open`));
  await screen.findByTestId("execution-sheet");
  steps();
  await validateSheet();
}

/** ✓ de la modale : un premier appui range d'abord un champ resté ouvert (comportement de la modale), le suivant valide. */
async function validateSheet() {
  for (let press = 0; press < 2 && screen.queryByTestId("execution-sheet") !== null; press += 1)
    await act(async () => {
      fireEvent.press(screen.getByTestId("execution-sheet-validate"));
    });
  await waitFor(() => expect(screen.queryByTestId("execution-sheet")).toBeNull(), { timeout: 4000 });
}


/**
 * Objectifs de la modale renseignés (`value` pour chaque série) : la modale ne se valide qu'avec des objectifs complets, comme dans la
 * Composition.
 */
function fillTargets(value: number) {
  const hidden = { includeHiddenElements: true };
  if (screen.queryByTestId("execution-sheet-target", hidden) !== null) enterExecutionSheetValue("execution-sheet-target", value, "integer");
  for (let n = 1; screen.queryByTestId(`execution-sheet-table-row-${n}-target`, hidden) !== null; n += 1)
    enterExecutionSheetValue(`execution-sheet-table-row-${n}-target`, value, "integer");
  // Recette du 16/11/2026 (mp-charge) : Incrément sans valeur par défaut (« — ») — renseigné aussi.
  const increment = screen.queryByTestId("execution-sheet-format-increment", hidden);
  // Recette du 26/11/2026 (D-607) : un Incrément grisé (buy-in, Max) non renseigné affiche aussi « — », sans champ : rien à saisir.
  const editable = screen.queryByTestId("execution-sheet-format-increment-input", hidden) !== null;
  if (increment !== null && editable && within(increment).queryByText("—") !== null) enterExecutionSheetValue("execution-sheet-format-increment", 1, "integer");
}


const hiddenOpts = { includeHiddenElements: true };
function keyboardHarness() {
  const listeners = new Map<string, Set<(event: unknown) => void>>();
  const spy = jest.spyOn(Keyboard, "addListener").mockImplementation(((name: string, listener: (event: unknown) => void) => {
    const set = listeners.get(name) ?? new Set<(event: unknown) => void>();
    set.add(listener);
    listeners.set(name, set);
    return { remove: () => set.delete(listener) };
  }) as unknown as typeof Keyboard.addListener);
  const platform = Platform.OS;
  Platform.OS = "ios";
  return {
    show: () =>
      act(() => {
        for (const name of ["keyboardWillShow", "keyboardDidShow"])
          listeners.get(name)?.forEach((listener) => listener({ endCoordinates: { screenX: 0, screenY: 500, width: 390, height: 344 }, duration: 0, easing: "keyboard" }));
      }),
    restore: () => {
      Platform.OS = platform;
      spy.mockRestore();
    },
  };
}
const choices = () => screen.queryAllByTestId(/^keyboard-unit-choice-/).map((node) => String(node.props.testID).replace("keyboard-unit-choice-", ""));
const listOpen = () => screen.queryByTestId("keyboard-unit-list") !== null;

describe("Formats — liste des unités de la barre du clavier (recette du 11/12/2026, autres remarques, b)", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockBack.mockReset();
  });

  // D-693 (Hermann, 15/12/2026, « À tous ») : Distance admise en Renforcement — m / km actifs. [m / km grisés (Distance non admise) — remplacé.]
  it("Renforcement : ligne sans unité, liste ouverte d'emblée ; m / km actifs (D-693) ; Répétitions choisie, barre rétablie ; Durée par la liste rouverte", async () => {
    const keyboard = keyboardHarness();
    try {
      await open("STRENGTH");
      await pick("Squ", "mv-squats");
      fireEvent(screen.getByTestId("format-objective-0"), "focus");
      keyboard.show();
      expect(listOpen()).toBe(true);
      expect(choices()).toEqual(["m", "km", "REPETITIONS", "DURATION"]);
      expect(screen.getByTestId("keyboard-unit-choice-m").props.accessibilityState).toMatchObject({ disabled: false });
      expect(screen.getByTestId("keyboard-unit-choice-km").props.accessibilityState).toMatchObject({ disabled: false });
      act(() => {
        fireEvent.press(screen.getByTestId("keyboard-unit-choice-REPETITIONS"));
      });
      expect(listOpen()).toBe(false);
      expect(screen.getByTestId("execution-sheet-keyboard-close")).toBeTruthy();
      act(() => {
        fireEvent.press(screen.getByTestId("keyboard-unit"));
      });
      expect(screen.getByTestId("keyboard-unit-choice-REPETITIONS").props.accessibilityState).toMatchObject({ selected: true });
      act(() => {
        fireEvent.press(screen.getByTestId("keyboard-unit-choice-DURATION"));
      });
      expect(listOpen()).toBe(false);
      expect(String(screen.getByTestId("keyboard-unit").props.accessibilityLabel)).toContain("Durée");
    } finally {
      keyboard.restore();
    }
  });

  it("For time : appui court → liste (Répétitions sélectionnée) ; km → Distance en km ; appui long → Système impérial ; liste rouverte en yd / mi", async () => {
    const keyboard = keyboardHarness();
    try {
      await open("FOR_TIME");
      await pick("Squ", "mv-squats", "format-loop");
      await pick("Fen", "mv-fentes", "format-loop");
      // Unité du mouvement d'abord choisie dans ses paramètres (case grisée tant qu'elle manque, inchangé).
      fireEvent.press(screen.queryAllByTestId(/-name-open$/, hiddenOpts)[0]!);
      await screen.findByTestId("execution-sheet");
      fireEvent.press(screen.getByTestId("execution-sheet-mode-control-REPETITIONS"));
      fillTargets(10);
      await validateSheet();
      fireEvent(screen.getByTestId("format-for-time-0-0", hiddenOpts), "focus");
      keyboard.show();
      expect(listOpen()).toBe(false);
      act(() => {
        fireEvent.press(screen.getByTestId("keyboard-unit"));
      });
      expect(choices()).toEqual(["m", "km", "REPETITIONS", "DURATION"]);
      expect(screen.getByTestId("keyboard-unit-choice-REPETITIONS").props.accessibilityState).toMatchObject({ selected: true });
      act(() => {
        fireEvent.press(screen.getByTestId("keyboard-unit-choice-km"));
      });
      expect(listOpen()).toBe(false);
      expect(String(screen.getByTestId("keyboard-unit").props.accessibilityLabel)).toContain("km");
      act(() => {
        fireEvent(screen.getByTestId("keyboard-unit"), "longPress");
      });
      act(() => {
        fireEvent.press(screen.getByTestId("keyboard-distance-system-IMPERIAL"));
      });
      act(() => {
        fireEvent.press(screen.getByTestId("keyboard-unit"));
      });
      expect(choices()).toEqual(["yd", "mi", "REPETITIONS", "DURATION"]);
      expect(screen.getByTestId("keyboard-unit-choice-yd").props.accessibilityState).toMatchObject({ selected: true });
      act(() => {
        fireEvent.press(screen.getByTestId("keyboard-unit-choice-REPETITIONS"));
      });
      expect(String(screen.getByTestId("keyboard-unit").props.accessibilityLabel)).toContain("Répétitions");
    } finally {
      keyboard.restore();
    }
  });
});
