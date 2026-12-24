import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { Platform, StyleSheet } from "react-native";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { appendModelToDraft, buildModelElements, initialAnswers, initialMovementValues, type FormatModelKey } from "@/domain/sessions/formatModels";
import { createEmptyDraft, createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { structureCircuits } from "@/domain/sessions/structure";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CompositionScreen } from "@/features/sessions/CompositionScreen";
import { SessionDraftContext, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Recette iPhone du 04/12/2026 — Composition (« Modifier une séance »), déplacement d'une carte par appui long puis glisser :
 * - « carte coupée en deux » au lâcher d'une carte de format dépliée : le bloc déplacé était démonté puis remonté (listes de la
 *   disposition rendues en tableaux imbriqués, clés limitées à chaque tableau) — son contenu repartait de zéro ; il est désormais
 *   déplacé sans remontage ;
 * - « soubresaut au déplacement » : la carte (ou le bloc) soulevée ne monte plus au-dessus de son emplacement possible le plus
 *   haut (sous le Compte à rebours initial), d'où aucun saut au lâcher.
 * Harnais et mesures de B.4. Jest ne prouve ni le rendu ni le geste sur iPhone.
 */

jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));
jest.mock("expo-crypto", () => ({ randomUUID: jest.fn(() => "generated-id") }));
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

/*
 * D-631, étape 4 (Hermann, 04/12/2026 : « Oui » au glisser d'une carte de format dans un Circuit et hors d'un Circuit) ; réponse A
 * (« une carte de format dépliée se replie dès qu'on la saisit »).
 */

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

function exercise(id: string, format?: SessionDraftExercise["format"]): SessionDraftExercise {
  return {
    ...createExerciseDraft(id, 0),
    name: `Exercice ${id}`,
    structuralPosition: "BEFORE_TOUR",
    executionParameters: durationParameters(30, 1),
    ...(format !== undefined ? { format } : {}),
  };
}

/** Circuit « ca » groupé × 2 [a1, carte EMOM « emom » (m1, m2) ancrée sur m1], puis e9. */
const amrapFormat = { key: "EMOM" as const, settings: {} };
const draftWithNestedCard = () =>
  withLocalMovements({
    name: "Séance",
    labelId: null,
    initialCountdownSeconds: 10,
    finalPhaseSeconds: 5,
    exercises: [exercise("a1"), exercise("m1", amrapFormat), exercise("m2", amrapFormat), exercise("e9")],
    structure: {
      elements: [
        {
          kind: "CIRCUIT",
          circuit: {
            id: "ca",
            repeatCount: 2,
            nature: "TOURS",
            exercises: ["a1", "m1"],
            formats: [{ id: "emom", repeatCount: 2, nature: "TOURS", format: { key: "EMOM", settings: { windowSeconds: 60 } }, originModel: "EMOM", exercises: ["m1", "m2"] }],
          },
        },
        { kind: "EXERCISE", exercise: "e9" },
      ],
      stopPoints: [],
    },
  });

const hidden = { includeHiddenElements: true } as const;
function layout(testID: string, y: number, height: number) {
  fireEvent(screen.getByTestId(testID, hidden), "layout", { nativeEvent: { layout: { x: 0, y, width: 354, height } } });
}
/** Circuit ca 0–260 (cartes à partir de 41 : a1 0–80, carte EMOM 89–169) ; e9 280–360. */
function measure() {
  layout("composition-layout-circuit-ca", 0, 260);
  layout("composition-layout-circuit-ca-header", 14, 18);
  layout("composition-layout-circuit-ca-exercises", 41, 169);
  layout("composition-activity-a1", 0, 80);
  layout("composition-layout-card-motion-m1", 89, 80);
  layout("composition-layout-nested-format-emom", 0, 80);
  layout("composition-layout-exercise-e9", 280, 80);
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

/*
 * Recette du 04/12/2026 — écart h (régression : « déplacer l'exercice libre […] le fait disparaître ») et remarque c (« le format doit
 * s'ouvrir à l'appui long pour laisser l'utilisateur le déposer en Buy in, en mouvement en boucle ou en buy-out ») : une carte de format
 * repliée n'avale plus un exercice lâché sur elle ; l'arrêt d'un exercice sur elle l'ouvre en cartes de mouvements, refermées ensuite.
 */
describe("Écart h et remarque c (04/12/2026) — exercice déplacé près d'une carte de format", () => {
  const amrap = { key: "AMRAP" as const, settings: { durationSeconds: 720, incrementPerRound: 0 } };
  /** e1 (0–80), carte AMRAP « fa » à un mouvement m1 (100–180). */
  const draft = () =>
    withLocalMovements({
      name: "Séance",
      labelId: null,
      initialCountdownSeconds: 10,
      finalPhaseSeconds: 5,
      exercises: [exercise("e1"), exercise("m1", amrap)],
      structure: {
        elements: [
          { kind: "EXERCISE", exercise: "e1" },
          { kind: "CIRCUIT", circuit: { id: "fa", repeatCount: 1, nature: "TOURS", originModel: "AMRAP", exercises: ["m1"] } },
        ],
        stopPoints: [],
      },
    });
  const measureAll = () => {
    layout("composition-layout-exercise-e1", 0, 80);
    layout("composition-layout-circuit-fa", 100, 80);
    layout("composition-layout-circuit-fa-header-frame", 0, 80);
  };
  const order = () => probe.draft!.structure!.elements.map((element) => (element.kind === "CIRCUIT" ? `${element.circuit.id}[${element.circuit.exercises.join(",")}]` : element.kind === "EXERCISE" ? element.exercise : element.kind));

  it("e1 lâché aussitôt au milieu de la carte repliée : posé hors du format, jamais dedans", async () => {
    await renderComposition(draft());
    measureAll();
    const card = screen.getByTestId("composition-activity-e1", hidden);
    fireEvent(card, "touchStart", { nativeEvent: { pageX: 100, pageY: 40 } });
    fireEvent(screen.getByTestId("composition-exercise-row-e1"), "longPress");
    // Centre de e1 (40) amené sur la carte, sous son milieu (150) : sans arrêt, lâché — avant la correction, e1 entrait dans le format.
    fireEvent(card, "responderMove", { nativeEvent: { pageX: 100, pageY: 150 } });
    fireEvent(card, "touchEnd", { nativeEvent: { pageX: 100, pageY: 150, touches: [] } });
    await act(async () => undefined);
    expect(order()).toEqual(["fa[m1]", "e1"]);
  });

  /*
   * D-649 (décision de Hermann du 07/12/2026, recette r0412-format-ouvert : « Ce déplacement ne marche pas bien : décision de ne plus
   * autoriser de déplacement d'un exercice libre dans un format, et inversement, d'un format vers un exercice libre, ou d'un format vers
   * un autre format. ») : la carte de format ne s'ouvre plus à l'arrêt d'une carte et l'exercice n'y entre jamais. [Avant (remarque c du
   * 04/12/2026 ; lot 51 du 06/12/2026) — remplacés le 07/12/2026, tests d'origine conservés ci-dessous en commentaire :
   *   it("arrêt de e1 sur la carte : elle s'ouvre en cartes de mouvements ; refermée après le geste", async () => {
   *     await renderComposition(draft());
   *     measureAll();
   *     expect(screen.queryByTestId("composition-layout-circuit-fa-exercises", hidden)).toBeNull();
   *     const card = screen.getByTestId("composition-activity-e1", hidden);
   *     fireEvent(card, "touchStart", { nativeEvent: { pageX: 100, pageY: 40 } });
   *     fireEvent(screen.getByTestId("composition-exercise-row-e1"), "longPress");
   *     fireEvent(card, "responderMove", { nativeEvent: { pageX: 100, pageY: 140 } });
   *     await act(async () => {
   *       await new Promise((resolve) => setTimeout(resolve, 650));
   *     });
   *     expect(screen.queryByTestId("composition-layout-circuit-fa-exercises", hidden)).not.toBeNull();
   *     fireEvent(card, "touchEnd", { nativeEvent: { pageX: 100, pageY: 140, touches: [] } });
   *     await act(async () => {
   *       await new Promise((resolve) => setTimeout(resolve, 900));
   *     });
   *     expect(screen.queryByTestId("composition-layout-circuit-fa-exercises", hidden)).toBeNull();
   *   });
   *
   *   // Lot 51 du 06/12/2026 (r0412-format-ouvert, KO : « La carte du format ne s'ouvre pas, mais les exercices du format sortent de la
   *   // carte […] il faut ouvrir le format pour afficher les cartes avec l'exercice inséré »).
   *   it("ouverte pour la dépose, la carte a l'aplat du format (mouvements dans la carte) ; e1 déposé dedans : format laissé déplié", async () => {
   *     await renderComposition(draft());
   *     measureAll();
   *     const surface = () => StyleSheet.flatten(screen.getByTestId("composition-layout-circuit-fa-surface", hidden).props.style) as { backgroundColor?: string };
   *     expect(surface().backgroundColor).toBeUndefined();
   *     const card = screen.getByTestId("composition-activity-e1", hidden);
   *     fireEvent(card, "touchStart", { nativeEvent: { pageX: 100, pageY: 40 } });
   *     fireEvent(screen.getByTestId("composition-exercise-row-e1"), "longPress");
   *     fireEvent(card, "responderMove", { nativeEvent: { pageX: 100, pageY: 140 } });
   *     await act(async () => {
   *       await new Promise((resolve) => setTimeout(resolve, 650));
   *     });
   *     expect(surface().backgroundColor).toBe(formatModelColors("AMRAP").background);
   *     fireEvent(card, "touchEnd", { nativeEvent: { pageX: 100, pageY: 140, touches: [] } });
   *     await act(async () => {
   *       await new Promise((resolve) => setTimeout(resolve, 900));
   *     });
   *     expect(order()).toEqual(["fa[m1,e1]"]);
   *     expect(screen.queryByTestId("composition-layout-circuit-fa-format-card-expanded", hidden)).not.toBeNull();
   *   });
   * ]
   */
  it("D-649 — arrêt de e1 sur la carte puis lâcher : la carte ne s'ouvre pas, e1 n'entre pas, le format reste une carte", async () => {
    await renderComposition(draft());
    measureAll();
    expect(screen.queryByTestId("composition-layout-circuit-fa-exercises", hidden)).toBeNull();
    const card = screen.getByTestId("composition-activity-e1", hidden);
    fireEvent(card, "touchStart", { nativeEvent: { pageX: 100, pageY: 40 } });
    fireEvent(screen.getByTestId("composition-exercise-row-e1"), "longPress");
    fireEvent(card, "responderMove", { nativeEvent: { pageX: 100, pageY: 140 } });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 650));
    });
    // Aucune ouverture pendant le glisser : ni cartes de mouvements, ni aplat du format.
    expect(screen.queryByTestId("composition-layout-circuit-fa-exercises", hidden)).toBeNull();
    expect((StyleSheet.flatten(screen.getByTestId("composition-layout-circuit-fa-surface", hidden).props.style) as { backgroundColor?: string }).backgroundColor).toBeUndefined();
    fireEvent(card, "touchEnd", { nativeEvent: { pageX: 100, pageY: 140, touches: [] } });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 900));
    });
    expect(order()).toEqual(["fa[m1]", "e1"]);
    expect(screen.queryByTestId("composition-layout-circuit-fa-format-card-expanded", hidden)).toBeNull();
  });
});

// [Remarque e du 04/12/2026 — une ligne portée au-delà du tableau sortait le mouvement du format (avant / après la carte) : remplacé le
// 06/12/2026 (lot 51, r0412-sortir-format, Hermann : « Je ne veux pas de la fonction de sortir un exercice d'un format. »). Attendus
// d'origine : ["e1", "t1", "tb[t2]"] au-dessus, ["e1", "tb[t1]", "t2"] au-dessous, format replié.]
describe("Lot 51 (06/12/2026) — aucune sortie d'un mouvement par le tableau d'un format déplié", () => {
  const tabata = () =>
    withLocalMovements({
      name: "Séance",
      labelId: null,
      initialCountdownSeconds: 10,
      finalPhaseSeconds: 5,
      exercises: [exercise("e1"), exercise("t1"), exercise("t2")],
      structure: {
        elements: [
          { kind: "EXERCISE", exercise: "e1" },
          { kind: "CIRCUIT", circuit: { id: "tb", repeatCount: 8, nature: "TOURS", originModel: "TABATA", exercises: ["t1", "t2"] } },
        ],
        stopPoints: [],
      },
    });
  const shape = () => probe.draft!.structure!.elements.map((element) => (element.kind === "CIRCUIT" ? `${element.circuit.id}[${element.circuit.exercises.join(",")}]` : element.kind === "EXERCISE" ? element.exercise : element.kind));
  const dragRow = (local: number, translationY: number) =>
    act(() => {
      fireGestureHandler(getByGestureTestId(`format-movements-drag-${local}`), [
        { state: State.BEGAN },
        { state: State.ACTIVE, translationY: 0 },
        { translationY: translationY / 2 },
        { state: State.END, translationY },
      ]);
    });

  it.each([
    ["au-dessus du tableau", 0, -400, ["e1", "tb[t1,t2]"]],
    ["au-dessous du tableau", 1, 400, ["e1", "tb[t1,t2]"]],
  ])("ligne portée %s : le mouvement reste dans le format", async (_label, local, dy, expected) => {
    await renderComposition(tabata());
    fireEvent.press(screen.getByTestId("composition-layout-circuit-tb-format-card-row", hidden));
    await act(async () => undefined);
    expect(screen.queryByTestId("composition-layout-circuit-tb-format-card-expanded", hidden)).not.toBeNull();
    dragRow(local as number, dy as number);
    await act(async () => undefined);
    expect(shape()).toEqual(expected);
  });

  it("ligne portée d'une ligne dans son bloc : réordonnée, reste dans le format (inchangé)", async () => {
    await renderComposition(tabata());
    fireEvent.press(screen.getByTestId("composition-layout-circuit-tb-format-card-row", hidden));
    await act(async () => undefined);
    // D-720 (décembre 2026) : cartes miroir de 48 espacées de 4 dans le format déplié ; le geste franchit une ligne. [50 — remplacé.]
    dragRow(0, 60);
    await act(async () => undefined);
    expect(shape()).toEqual(["e1", "tb[t2,t1]"]);
  });
});

/*
 * Lot 51 du 06/12/2026 (e4-deplacement, KO, Hermann : « Le déplacement d'un format en première place est bloqué », vidéo) : une carte
 * de format dernière de la séance, montée au-dessus de l'exercice qui la précède, prend la première place dès qu'elle en franchit le
 * milieu (comme une carte d'exercice), sans devoir dépasser toute sa hauteur.
 */
describe("Lot 51 — carte de format dernière, montée en première place", () => {
  const withCard = (key: FormatModelKey, buyIn: boolean) => {
    let n = 0;
    const newId = () => `${key.toLowerCase()}-${++n}`;
    const answers = { ...initialAnswers(key), ...(buyIn ? { buyIn: true } : {}) };
    const movements = ["m1", "m2", "m3"].map((id, at) => ({
      exercise: exercise(id),
      values: { ...initialMovementValues(key, answers, exercise(id)), volumes: [10], repetitions: 10 },
      ...(buyIn && at === 0 ? { buyIn: true as const } : {}),
    }));
    const built = buildModelElements(key, answers, movements, newId);
    const draft = appendModelToDraft(appendModelToDraft({ ...createEmptyDraft(), name: "Séance" } as SessionDraft, [{ kind: "EXERCISE", exercise: exercise("e1") }], newId), built, newId);
    return withLocalMovements(draft);
  };

  it.each<[FormatModelKey, boolean]>([
    ["FOR_TIME", true],
    ["FOR_TIME", false],
    ["EMOM", false],
    ["AMRAP", true],
  ])("%s (buy-in : %s) : portée de 85 (milieu de e1 franchi) — première place", async (key, buyIn) => {
    const draft = withCard(key, buyIn);
    const cardId = structureCircuits(draft.structure!)[0]!.id;
    await renderComposition(draft);
    layout("composition-layout-exercise-e1", 0, 80);
    layout(`composition-layout-circuit-${cardId}`, 100, 80);
    layout(`composition-layout-circuit-${cardId}-header-frame`, 0, 80);
    const block = screen.getByTestId(`composition-layout-circuit-${cardId}`, hidden);
    fireEvent(block, "touchStart", { nativeEvent: { pageX: 100, pageY: 140 } });
    fireEvent(screen.getByTestId(`composition-layout-circuit-${cardId}-format-card-row`, hidden), "longPress");
    fireEvent(block, "responderMove", { nativeEvent: { pageX: 100, pageY: 100 } });
    fireEvent(block, "responderMove", { nativeEvent: { pageX: 100, pageY: 55 } });
    fireEvent(block, "touchEnd", { nativeEvent: { pageX: 100, pageY: 55, touches: [] } });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 400));
    });
    expect(probe.draft!.structure!.elements.map((element) => (element.kind === "CIRCUIT" ? element.circuit.id : element.kind === "EXERCISE" ? element.exercise : element.kind))).toEqual([cardId, "e1"]);
  });
});
