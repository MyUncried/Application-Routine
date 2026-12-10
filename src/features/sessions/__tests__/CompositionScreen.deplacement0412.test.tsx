import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { Platform, StyleSheet } from "react-native";
import type { ReactTestInstance } from "react-test-renderer";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { SessionStructure, StructureElement, StructureStopPointLocation } from "@/domain/sessions/structure";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CompositionScreen } from "@/features/sessions/CompositionScreen";
import { SessionDraftContext, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { dimensions } from "@/shared/ui/tokens";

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

function exercise(id: string, seriesCount = 1): SessionDraftExercise {
  return {
    ...createExerciseDraft(id, 0),
    name: `Exercice ${id}`,
    structuralPosition: "BEFORE_TOUR",
    executionParameters: durationParameters(30, seriesCount),
  };
}

type Layout = SessionStructure<string, StructureStopPointLocation>;

/** e0, Circuit A groupé × 1 [a1, a2], Circuit B alterné × 2 [b1], e9. */
const twoCircuits: Layout = {
  elements: [
    { kind: "EXERCISE", exercise: "e0" },
    { kind: "CIRCUIT", circuit: { id: "ca", repeatCount: 1, nature: "TOURS", exercises: ["a1", "a2"] } },
    { kind: "CIRCUIT", circuit: { id: "cb", repeatCount: 2, nature: "SERIES", exercises: ["b1"] } },
    { kind: "EXERCISE", exercise: "e9" },
  ],
  stopPoints: [],
};

const twoCircuitsDraft = () =>
  withLocalMovements({
    name: "Séance",
    labelId: null,
    initialCountdownSeconds: 10,
    finalPhaseSeconds: 5,
    exercises: ["e0", "a1", "a2", "b1", "e9"].map((id) => exercise(id, id === "b1" ? 2 : 1)),
    structure: twoCircuits,
  });

const hidden = { includeHiddenElements: true } as const;

function layout(testID: string, y: number, height: number) {
  fireEvent(screen.getByTestId(testID, hidden), "layout", { nativeEvent: { layout: { x: 0, y, width: 354, height } } });
}

/** Mesures de B.4 : e0 0–80 ; Circuit A 100–320 ; Circuit B 340–470 (en-tête 354–372) ; e9 490–570. */
function measureTwoCircuits() {
  layout("composition-layout-exercise-e0", 0, 80);
  layout("composition-layout-circuit-ca", 100, 220);
  layout("composition-layout-circuit-ca-header", 14, 18);
  layout("composition-layout-circuit-ca-exercises", 41, 169);
  layout("composition-activity-a1", 0, 80);
  layout("composition-activity-a2", 89, 80);
  layout("composition-layout-circuit-cb", 340, 130);
  layout("composition-layout-circuit-cb-header", 14, 18);
  layout("composition-layout-circuit-cb-exercises", 41, 80);
  layout("composition-activity-b1", 0, 80);
  layout("composition-layout-exercise-e9", 490, 80);
}

/** Translation verticale d'une vue (somme des `translateY` du plus haut nœud de ce `testID` qui en porte). */
function translationOf(testID: string): number {
  const transformOf = (instance: ReactTestInstance) =>
    (StyleSheet.flatten(instance.props.style) as { transform?: Record<string, unknown>[] } | undefined)?.transform;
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

function shape(draft: SessionDraft | null): string {
  return (draft?.structure?.elements ?? [])
    .map((element: StructureElement<string>) =>
      element.kind === "EXERCISE"
        ? element.exercise
        : element.kind === "CIRCUIT"
          ? `${element.circuit.id}[${element.circuit.exercises.join(",")}]`
          : `${element.cycle.id}{…}`,
    )
    .join(" ");
}

/** Circuit B saisi par son en-tête et amené à `toY` (ordonnée du contenu), sans relâcher. */
function liftCircuitB(toY: number) {
  const block = screen.getByTestId("composition-layout-circuit-cb", hidden);
  fireEvent(block, "touchStart", { nativeEvent: { pageX: 100, pageY: 363 } });
  fireEvent(screen.getByTestId("composition-layout-circuit-cb-header-collapse"), "longPress");
  fireEvent(block, "responderMove", { nativeEvent: { pageX: 100, pageY: toY } });
  return block;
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

describe("Recette du 04/12/2026 — carte coupée au lâcher : le bloc déplacé n'est pas remonté", () => {
  // [Remplacé le 10/12/2026 — e4-deplacement@v5 : « même bloc (aucun démontage), e0 aussi ». Un Circuit replié et ses voisines
  // dont le rang change sont remontés au lâcher (voir `CompositionScreen.lacherVoisines0712`) ; seule une carte de format encore
  // dépliée au lâcher garderait son instance (`expandedFormatKey` ; la carte saisie se replie à la saisie, réponse A du 04/12).]
  it("Circuit replié déposé avant e0 : déposé, bloc et e0 remontés (e4-deplacement@v5)", async () => {
    await renderComposition(twoCircuitsDraft());
    measureTwoCircuits();
    const circuitBefore = screen.getByTestId("composition-layout-circuit-cb", hidden);
    const exerciseBefore = screen.getByTestId("composition-layout-exercise-e0", hidden);
    const block = liftCircuitB(-8);
    fireEvent(block, "touchEnd", { nativeEvent: { pageX: 100, pageY: -8, touches: [] } });
    await act(async () => undefined);
    expect(shape(probe.draft)).toBe("cb[b1] e0 ca[a1,a2] e9");
    // Identité de l'instance rendue (un remontage en crée une autre ; l'ancienne n'a plus de nœud).
    expect(screen.getByTestId("composition-layout-circuit-cb", hidden) === circuitBefore).toBe(false);
    expect(screen.getByTestId("composition-layout-exercise-e0", hidden) === exerciseBefore).toBe(false);
  });
});

describe("Recette du 04/12/2026 — soubresaut au déplacement : pas plus haut que l'emplacement le plus haut", () => {
  it("carte d'Exercice amenée au-dessus de tout : bornée au haut du premier élément (0 − 490), dépose en tête", async () => {
    await renderComposition(twoCircuitsDraft());
    measureTwoCircuits();
    const container = screen.getByTestId("composition-activity-e9", hidden);
    fireEvent(container, "touchStart", { nativeEvent: { pageX: 200, pageY: 530 } });
    fireEvent(screen.getByTestId("composition-exercise-row-e9"), "longPress");
    fireEvent(container, "responderMove", { nativeEvent: { pageX: 200, pageY: -500 } });
    expect(translationOf("composition-exercise-row-e9")).toBe(-490);
    // Plus bas que la borne : la carte suit le doigt.
    fireEvent(container, "responderMove", { nativeEvent: { pageX: 200, pageY: 300 } });
    expect(translationOf("composition-exercise-row-e9")).toBe(-230);
    fireEvent(container, "responderMove", { nativeEvent: { pageX: 200, pageY: -500 } });
    fireEvent(container, "touchEnd", { nativeEvent: { pageX: 200, pageY: -500, touches: [] } });
    expect(shape(probe.draft)).toBe("e9 e0 ca[a1,a2] cb[b1]");
  });

  it("Circuit amené au-dessus de tout : bloc borné au haut du premier élément (0 − 340), dépose en tête", async () => {
    await renderComposition(twoCircuitsDraft());
    measureTwoCircuits();
    const block = liftCircuitB(-500);
    expect(translationOf("composition-layout-circuit-cb")).toBe(-340);
    fireEvent(block, "touchEnd", { nativeEvent: { pageX: 100, pageY: -500, touches: [] } });
    expect(shape(probe.draft)).toBe("cb[b1] e0 ca[a1,a2] e9");
  });
});

describe("Recette du 04/12/2026 (remarque p) — mode Déroulé : la carte d'exercice soulevée garde sa barre de déroulé", () => {
  const lift = (id: string, fromY: number, toY: number) => {
    const container = screen.getByTestId(`composition-activity-${id}`, hidden);
    fireEvent(container, "touchStart", { nativeEvent: { pageX: 200, pageY: fromY } });
    fireEvent(screen.getByTestId(`composition-exercise-row-${id}`), "longPress");
    fireEvent(container, "responderMove", { nativeEvent: { pageX: 200, pageY: toY } });
    return container;
  };

  it.each([
    ["dans la Séance", "e9", 530],
    ["dans un Circuit", "a1", 180],
  ])("%s : la barre suit la carte (même translation, gabarit soulevé) puis revient avec elle au lâcher", async (_label, id, fromY) => {
    await renderComposition(twoCircuitsDraft());
    fireEvent.press(screen.getByTestId("composition-view-control-list", hidden));
    measureTwoCircuits();
    expect(screen.getByTestId(`composition-exercise-series-section-${id}`, hidden)).toBeTruthy();
    const container = lift(id, fromY, fromY - 60);
    const card = translationOf(`composition-exercise-row-${id}`);
    expect(card).not.toBe(0);
    // [La barre restait à sa place (translation 0) — remplacé le 04/12/2026.]
    expect(translationOf(`composition-exercise-card-extension-${id}`)).toBe(card + dimensions.compositionActivityRow.heightDelta / 2);
    expect(StyleSheet.flatten(screen.getByTestId(`composition-exercise-card-extension-${id}`, hidden).props.style)).toMatchObject({
      marginHorizontal: -dimensions.compositionActivityRow.widthDelta / 2,
    });
    fireEvent(container, "touchEnd", { nativeEvent: { pageX: 200, pageY: fromY - 60, touches: [] } });
    await act(async () => undefined);
    expect(translationOf(`composition-exercise-card-extension-${id}`)).toBe(0);
  });
});

describe("Recette du 04/12/2026 (remarque a) — dépliage d'un exercice libre : la queue du rail ne traverse pas la carte dépliée", () => {
  it("les zones qui prolongent la carte (déroulé, paramètres) sont peintes après le rail de la carte", async () => {
    await renderComposition(twoCircuitsDraft());
    fireEvent.press(screen.getByTestId("composition-view-control-list", hidden));
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-exercise-row-e9"));
    });
    const row = screen.getByTestId("composition-activity-e9", hidden);
    const ids = row.findAll((node) => typeof node.props.testID === "string").map((node) => node.props.testID as string);
    expect(ids).toContain("composition-exercise-expanded-e9");
    // Toujours vrai pendant le retard de la mesure (`onLayout`) : le fond des zones couvre la queue. [Zones peintes avant le rail —
    // remplacé le 04/12/2026.]
    expect(ids.indexOf("composition-exercise-card-extension-e9")).toBeGreaterThan(ids.lastIndexOf("composition-rail-tail-e9"));
    expect(ids.indexOf("composition-exercise-card-extension-e9")).toBeGreaterThan(ids.lastIndexOf("composition-rail-link-e9"));
  });
});
