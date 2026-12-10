import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { Platform, StyleSheet } from "react-native";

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
 * Recette iPhone du 07/12/2026 (cahier e4-deplacement v3, KO), Hermann : « Les cartes déplacées disparaissent et réapparaissent après
 * que je lâche la carte. Si trois cartes sont déplacées par le mouvement, les trois disparaissent et réapparaissent. » ; règle générale
 * (`src/shared/ui/motion.ts`) : « rien ne doit jamais se faire brusquement mais toujours en fondu ».
 *
 * Ce que Jest établit (arbre JS seulement) : au lâcher, les cartes décalées pendant le glisser (voisines) ne sont ni démontées ni
 * remontées (mêmes instances, mêmes vues hôtes) et aucune de leurs vues ne passe par une opacité inférieure à 1. Le clignotement ne
 * vient donc ni d'un remontage React ni d'un fondu rejoué dans l'arbre ; voir le rapport
 * `.github/orchestration/reports/2026-12-07_RECETTE-0712-SIX-POINTS.md`. Jest ne prouve rien du rendu sur iPhone.
 *
 * [Remplacé le 10/12/2026 — e4-deplacement@v5 : « voisines ni démontées ni remontées » ne tient plus. Le journal et les vidéos
 * iPhone du 10/12 ont montré que l'écriture native de leur translation atteignait les anciennes vues avant l'affichage de la
 * nouvelle disposition ; les voisines dont le rang change sont désormais remontées au lâcher, avec une valeur neuve du registre
 * (`useRemountDisplaced`, `prepareLayoutCommit`). Reste vérifié : aucune opacité inférieure à 1. Rapport
 * `.github/orchestration/reports/2026-12-10_E4-DEPLACEMENT-V5.md`.]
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


function exercise(id: string): SessionDraftExercise {
  return { ...createExerciseDraft(id, 0), name: `Exercice ${id}`, structuralPosition: "BEFORE_TOUR", executionParameters: durationParameters(30, 3) };
}
const hidden = { includeHiddenElements: true } as const;
function layout(testID: string, y: number, height: number) {
  fireEvent(screen.getByTestId(testID, hidden), "layout", { nativeEvent: { layout: { x: 0, y, width: 354, height } } });
}
const ids = ["e1", "e2", "e3", "e4"] as const;
/** e1 à e4 (hauteur 80, pas de 90), puis un Circuit (disposition générale). */
const draft = () =>
  withLocalMovements({
    name: "Séance",
    labelId: null,
    initialCountdownSeconds: 10,
    finalPhaseSeconds: 5,
    exercises: [...ids.map((id) => exercise(id)), exercise("c1")],
    structure: {
      elements: [...ids.map((id) => ({ kind: "EXERCISE" as const, exercise: id })), { kind: "CIRCUIT" as const, circuit: { id: "cz", repeatCount: 2, nature: "TOURS" as const, exercises: ["c1"] } }],
      stopPoints: [],
    },
  });
const order = () => probe.draft!.structure!.elements.map((element) => (element.kind === "EXERCISE" ? element.exercise : element.kind));
const block = (id: string) => screen.getByTestId(`composition-layout-exercise-${id}`, hidden);
const hostsOf = (id: string) => block(id).findAll((node) => typeof node.type === "string");
const dimmed = (id: string) =>
  hostsOf(id).filter((node) => {
    const style = StyleSheet.flatten(node.props.style) as { opacity?: number } | undefined;
    return style?.opacity !== undefined && style.opacity < 1;
  });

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

describe("recette du 07/12/2026 (e4-deplacement v3) — voisines décalées au lâcher", () => {
  type Case = readonly [label: string, source: string, fromY: number, toY: number, expected: readonly string[], neighbours: readonly string[]];
  it.each<Case>([
    ["montée de e4 en tête (trois voisines décalées vers le bas)", "e4", 310, 10, ["e4", "e1", "e2", "e3", "CIRCUIT"], ["e1", "e2", "e3"]],
    ["descente de e1 sous e3 (deux voisines décalées vers le haut)", "e1", 40, 220, ["e2", "e3", "e1", "e4", "CIRCUIT"], ["e2", "e3"]],
  ])("%s : déposée ; voisines remontées au lâcher [ni démontées ni remontées — remplacé le 10/12/2026], aucune opacité inférieure à 1", async (_label, source, fromY, toY, expected, neighbours) => {
    await renderComposition(draft());
    ids.forEach((id, index) => layout(`composition-layout-exercise-${id}`, index * 90, 80));
    layout("composition-layout-circuit-cz", 360, 140);
    const instances = Object.fromEntries(neighbours.map((id) => [id, block(id)]));
    const dimmedBefore = Object.fromEntries(neighbours.map((id) => [id, dimmed(id).length]));
    const card = screen.getByTestId(`composition-activity-${source}`, hidden);
    fireEvent(card, "touchStart", { nativeEvent: { pageX: 100, pageY: fromY } });
    fireEvent(screen.getByTestId(`composition-exercise-row-${source}`), "longPress");
    fireEvent(card, "responderMove", { nativeEvent: { pageX: 100, pageY: toY } });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 700));
    });
    fireEvent(card, "touchEnd", { nativeEvent: { pageX: 100, pageY: toY, touches: [] } });
    // Juste après le lâcher, puis après la mise en place.
    for (const wait of [0, 1500]) {
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, wait));
      });
      for (const id of neighbours) {
        // e4-deplacement@v5 : nouvelle instance (remontée au lâcher).
        expect(block(id)).not.toBe(instances[id]);
        expect(dimmed(id)).toHaveLength(dimmedBefore[id]!);
      }
    }
    expect(order()).toEqual(expected);
  });
});
