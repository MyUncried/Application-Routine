import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactTestInstance } from "react-test-renderer";
import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { Animated, Platform, StyleSheet } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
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

describe("D-631 — glisser une carte de format hors d'un Circuit", () => {
  it("la carte saisie dans le Circuit et posée sous e9 devient une carte du niveau Séance, avec ses deux mouvements", async () => {
    await renderComposition(draftWithNestedCard());
    measure();
    const card = screen.getByTestId("composition-layout-nested-format-emom", hidden);
    fireEvent(card, "touchStart", { nativeEvent: { pageX: 100, pageY: 170 } });
    fireEvent(screen.getByTestId("composition-layout-nested-format-emom-format-card-row", hidden), "longPress");
    fireEvent(card, "responderMove", { nativeEvent: { pageX: 100, pageY: 420 } });
    fireEvent(card, "touchEnd", { nativeEvent: { pageX: 100, pageY: 420, touches: [] } });
    await act(async () => undefined);
    const elements = probe.draft!.structure!.elements;
    const circuit = elements.find((element) => element.kind === "CIRCUIT" && element.circuit.id === "ca");
    expect(circuit?.kind === "CIRCUIT" ? circuit.circuit.exercises : null).toEqual(["a1"]);
    expect(circuit?.kind === "CIRCUIT" ? circuit.circuit.formats : "absent").toBeUndefined();
    const moved = elements.find((element) => element.kind === "CIRCUIT" && element.circuit.id === "emom");
    expect(moved?.kind === "CIRCUIT" ? moved.circuit.exercises : null).toEqual(["m1", "m2"]);
  });
});

describe("D-631 — glisser une carte de format dans un Circuit", () => {
  /** Carte EMOM « emom » (m1, m2) au niveau Séance 0–80, puis Circuit « ca » groupé [a1, a2] 100–320. */
  const draftWithCard = () =>
    withLocalMovements({
      name: "Séance",
      labelId: null,
      initialCountdownSeconds: 10,
      finalPhaseSeconds: 5,
      exercises: [exercise("m1", amrapFormat), exercise("m2", amrapFormat), exercise("a1"), exercise("a2")],
      structure: {
        elements: [
          { kind: "CIRCUIT", circuit: { id: "emom", repeatCount: 2, nature: "TOURS", format: { key: "EMOM", settings: { windowSeconds: 60 } }, originModel: "EMOM", exercises: ["m1", "m2"] } },
          { kind: "CIRCUIT", circuit: { id: "ca", repeatCount: 1, nature: "TOURS", exercises: ["a1", "a2"] } },
        ],
        stopPoints: [],
      },
    });

  it("la carte saisie et lâchée entre a1 et a2 entre dans le Circuit comme objet Format", async () => {
    await renderComposition(draftWithCard());
    layout("composition-layout-circuit-emom", 0, 80);
    layout("composition-layout-circuit-emom-header-frame", 0, 80);
    layout("composition-layout-circuit-ca", 100, 220);
    layout("composition-layout-circuit-ca-header", 14, 18);
    layout("composition-layout-circuit-ca-exercises", 41, 169);
    layout("composition-activity-a1", 0, 80);
    layout("composition-activity-a2", 89, 80);
    const block = screen.getByTestId("composition-layout-circuit-emom", hidden);
    fireEvent(block, "touchStart", { nativeEvent: { pageX: 100, pageY: 40 } });
    fireEvent(screen.getByTestId("composition-layout-circuit-emom-format-card-row", hidden), "longPress");
    // Centre de la carte (40) amené entre a1 (141–221) et a2 (230–310).
    fireEvent(block, "responderMove", { nativeEvent: { pageX: 100, pageY: 225 } });
    fireEvent(block, "touchEnd", { nativeEvent: { pageX: 100, pageY: 225, touches: [] } });
    await act(async () => undefined);
    const elements = probe.draft!.structure!.elements;
    expect(elements.map((element) => (element.kind === "CIRCUIT" ? element.circuit.id : element.kind))).toEqual(["ca"]);
    const circuit = elements[0]!;
    expect(circuit.kind === "CIRCUIT" ? circuit.circuit.exercises : null).toEqual(["a1", "m1", "a2"]);
    expect(circuit.kind === "CIRCUIT" ? circuit.circuit.formats?.map((nested: { id: string }) => nested.id) : null).toEqual(["emom"]);
  });
});

describe("Réponse A (04/12/2026) — une carte de format dépliée se replie dès qu'on la saisit", () => {
  it("carte dans un Circuit : dépliée, appui long → repliée", async () => {
    await renderComposition(draftWithNestedCard());
    measure();
    fireEvent.press(screen.getByTestId("composition-layout-nested-format-emom-format-card-row", hidden));
    await act(async () => undefined);
    expect(screen.queryByTestId("composition-layout-nested-format-emom-format-card-expanded", hidden)).not.toBeNull();
    fireEvent(screen.getByTestId("composition-layout-nested-format-emom-format-card-row", hidden), "longPress");
    await act(async () => undefined);
    expect(screen.queryByTestId("composition-layout-nested-format-emom-format-card-expanded", hidden)).toBeNull();
  });
});

describe("Recette du 10/12/2026, 14 h — carte de format posée dans un Circuit : elle fait la place, puis repart de sa place", () => {
  /** Translation verticale d'une vue animée (valeurs animées lues à leur valeur courante). */
  function translationOf(testID: string): number {
    const transformOf = (instance: ReactTestInstance) =>
      (StyleSheet.flatten(instance.props.style) as { transform?: Record<string, unknown>[] } | undefined)?.transform;
    // Le plus haut des nœuds de ce `testID` qui porte une transformation (composant animé : valeurs animées).
    let node: ReactTestInstance = screen.getByTestId(testID, hidden);
    for (let parent = node.parent; parent !== null && parent.props.testID === testID; parent = parent.parent) {
      if (transformOf(parent) !== undefined) node = parent;
    }
    return (transformOf(node) ?? []).reduce((sum: number, entry) => {
      const value = entry.translateY;
      if (value === undefined) return sum;
      return sum + (typeof value === "number" ? value : (value as { __getValue: () => number }).__getValue());
    }, 0);
  }

  it("une carte amenée entre a1 et la carte EMOM : la carte EMOM descend ; après le dépôt, vue neuve à sa place", async () => {
    const timing = jest.spyOn(Animated, "timing").mockImplementation((value, config) => {
      const animated = value as Animated.Value;
      return {
        start: (callback?: Animated.EndCallback) => {
          animated.setValue(config.toValue as number);
          callback?.({ finished: true });
        },
        stop: () => undefined,
        reset: () => undefined,
      };
    });
    await renderComposition(draftWithNestedCard());
    measure();
    const before = screen.getByTestId("composition-layout-nested-format-emom", hidden);
    const card = screen.getByTestId("composition-activity-e9", hidden);
    fireEvent(card, "touchStart", { nativeEvent: { pageX: 100, pageY: 320 } });
    fireEvent(screen.getByTestId("composition-exercise-row-e9"), "longPress");
    // Centre de e9 (320) amené entre a1 (41–121) et la carte EMOM (130–210).
    fireEvent(card, "responderMove", { nativeEvent: { pageX: 100, pageY: 125.5 } });
    await act(async () => undefined);
    await act(async () => undefined);
    // [Avant : clé de translation hors des cibles du registre — carte EMOM immobile pendant l'aperçu.]
    expect(translationOf("composition-layout-nested-format-emom")).toBeGreaterThan(0);
    fireEvent(card, "touchEnd", { nativeEvent: { pageX: 100, pageY: 125.5, touches: [] } });
    await act(async () => undefined);
    await act(async () => undefined);
    const circuit = probe.draft!.structure!.elements.find((element) => element.kind === "CIRCUIT" && element.circuit.id === "ca");
    expect(circuit?.kind === "CIRCUIT" ? circuit.circuit.exercises : null).toEqual(["a1", "e9", "m1"]);
    const after = screen.getByTestId("composition-layout-nested-format-emom", hidden);
    expect(after).not.toBe(before);
    expect(translationOf("composition-layout-nested-format-emom")).toBe(0);
    timing.mockRestore();
  });
});
