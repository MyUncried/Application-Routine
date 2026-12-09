import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { Alert, Keyboard, Platform, StyleSheet } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { structureCircuits, type SessionStructure, type StructureStopPointLocation } from "@/domain/sessions/structure";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CompositionScreen, keyboardReserveHeight } from "@/features/sessions/CompositionScreen";
import { fireSwipeReveal } from "@/shared/gestures/testing/fireSwipeReveal";
import { SessionDraftContext, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Mise à jour consolidée des écrans Formats du 04/11/2026 (§6 quinquies, §6 sexies) — Circuit replié : actions
 * glissées Renommer | (Modifier le format) | Dupliquer | Supprimer ; le Circuit déplié ne se glisse pas.
 */

let mockUuid = 0;
const mockPush = jest.fn();
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));
jest.mock("expo-crypto", () => ({ randomUUID: jest.fn(() => `uuid-${++mockUuid}`) }));
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactActual = require("react") as typeof import("react");
  return {
    ...actual,
    useRouter: () => ({ push: mockPush, back: jest.fn(), dismissTo: jest.fn() }),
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
      updateDraft: (update: SessionDraftUpdate) => setDraft((current) => ({ ...current, ...(typeof update === "function" ? update(current) : update) })),
      resetDraft: jest.fn(),
    }),
    [draft],
  );
  return <SessionDraftContext.Provider value={value}>{children}</SessionDraftContext.Provider>;
}

const exercise = (id: string): SessionDraftExercise => ({
  ...createExerciseDraft(id, 0),
  name: `Exercice ${id}`,
  structuralPosition: "BEFORE_TOUR",
  executionParameters: durationParameters(20, 8),
});

function draftOf(originModel: "TABATA" | null): SessionDraft {
  const structure: SessionStructure<string, StructureStopPointLocation> = {
    elements: [
      { kind: "EXERCISE", exercise: "e0" },
      { kind: "CIRCUIT", circuit: { id: "ca", repeatCount: 8, nature: "SERIES", exercises: ["a1", "a2"], ...(originModel !== null ? { originModel } : {}) } },
      // Second Circuit : disposition générale (l'ancien modèle à Circuit unique n'a pas d'en-tête repliable par Circuit).
      { kind: "CIRCUIT", circuit: { id: "cb", repeatCount: 1, nature: "TOURS", exercises: ["b1"] } },
    ],
    stopPoints: [],
  };
  return withLocalMovements({ name: "Séance", labelId: null, initialCountdownSeconds: 10, finalPhaseSeconds: 5, exercises: ["e0", "a1", "a2", "b1"].map(exercise), structure });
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

const action = (name: string) =>
  act(async () => {
    fireEvent(screen.getByTestId("composition-layout-circuit-ca-swipe-card"), "accessibilityAction", { nativeEvent: { actionName: name } });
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
  mockPush.mockReset();
  mockExitGuard.mockReset();
  mockExitGuard.mockReturnValue({ isPendingExit: false, cancelExit: jest.fn(), confirmExit: jest.fn() });
});

describe("Circuit replié — actions glissées (MAJ 04/11 §6 quinquies, §6 sexies)", () => {
  it("carte de format : trois actions (Renommer, Dupliquer, Supprimer) sur la seule ligne de synthèse ; plus de « Modifier le format » (remarque s du 04/12/2026)", async () => {
    await renderComposition(draftOf("TABATA"));
    // [Remplacé le 03/12/2026 — D-645 (ex-D-628) : un Circuit issu d'un modèle est une carte de format, sans repli ; ses actions glissées
    // sont toujours disponibles. Avant : rangée inerte déployée, actions après « header-collapse ».]
    const actions = screen.getByTestId("composition-layout-circuit-ca-swipe-card").props.accessibilityActions.map((item: { name: string }) => item.name);
    // [Quatre actions avec « Modifier le format » (rouvrait `/format-summary`) — remplacé le 04/12/2026, remarque s de Hermann : « Il faut
    // retirer "Modifier le format" des options ».]
    expect(actions).toEqual(["rename", "duplicate", "delete"]);
    // Remarque e du 04/12/2026 : la rangée glissée est la ligne de synthèse de la carte (la zone dépliée n’y est pas).
    expect(screen.getByTestId("composition-layout-circuit-ca-swipe-card")).toContainElement(screen.getByTestId("composition-layout-circuit-ca-format-card-row"));
    expect(screen.getByTestId("composition-layout-circuit-ca-format-card")).toContainElement(screen.getByTestId("composition-layout-circuit-ca-swipe-card"));
  });

  it("Circuit composé à la main : trois actions ; Renommer — saisie en ligne validée par Retour, nom vide = nom par défaut", async () => {
    await renderComposition(draftOf(null));
    fireEvent.press(screen.getByTestId("composition-layout-circuit-ca-header-collapse"));
    const actions = screen.getByTestId("composition-layout-circuit-ca-swipe-card").props.accessibilityActions.map((item: { name: string }) => item.name);
    expect(actions).toEqual(["rename", "duplicate", "delete"]);
    await action("rename");
    const field = screen.getByTestId("composition-layout-circuit-ca-header-rename");
    fireEvent.changeText(field, "Finisher");
    await act(async () => {
      fireEvent(field, "submitEditing");
    });
    expect(structureCircuits(probe.draft!.structure!)[0]!.name).toBe("Finisher");
    expect(screen.getByTestId("composition-layout-circuit-ca-header-title")).toHaveTextContent("Finisher");
  });

  it("Supprimer : confirmation « Supprimer ce circuit ? » ; Supprimer retire le Circuit et ses exercices", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    await renderComposition(draftOf("TABATA"));
    // [Repli avant l'action — retiré le 03/12/2026 (D-645 : carte de format, actions toujours disponibles).]
    await action("delete");
    expect(alert).toHaveBeenCalledWith("Supprimer ce circuit ?", "Le circuit et ses 2 exercices seront supprimés de la séance.", expect.any(Array));
    const buttons = alert.mock.calls[0]![2] as { text: string; onPress?: () => void }[];
    await act(async () => {
      buttons.find((button) => button.text === "Supprimer")!.onPress!();
    });
    expect(probe.draft!.exercises.map((item) => item.id)).toEqual(["e0", "b1"]);
    alert.mockRestore();
  });

  it("Dupliquer : copie juste après, nom « (C) » en saisie", async () => {
    await renderComposition(draftOf("TABATA"));
    // [Repli avant l'action — retiré le 03/12/2026 (D-645 : carte de format, actions toujours disponibles).]
    await action("duplicate");
    const circuits = structureCircuits(probe.draft!.structure!);
    expect(circuits).toHaveLength(3);
    expect(circuits[1]).toMatchObject({ name: "Tabata (C)", originModel: "TABATA" });
    // Recette iPhone du 09/12/2026 (Hermann : « KO pour un Format, la carte n'est pas correctement affichée, je vois un ancien format ») :
    // la copie reste une carte de format, son nom en saisie dans la carte. [Champ de l'en-tête de Circuit d'origine
    // (`…-header-rename`) — remplacé.]
    const copy = `composition-layout-circuit-${circuits[1]!.id}`;
    expect(screen.getByTestId(`${copy}-format-card-rename`).props.value).toBe("Tabata (C)");
    expect(screen.queryByTestId(`${copy}-header-rename`)).toBeNull();
    expect(screen.getByTestId(`${copy}-format-card-row`)).toBeTruthy();
    // Validation du nom : la carte garde son titre.
    await act(async () => {
      fireEvent(screen.getByTestId(`${copy}-format-card-rename`), "submitEditing");
    });
    expect(screen.queryByTestId(`${copy}-format-card-rename`)).toBeNull();
    expect(screen.getByTestId(`${copy}-format-card-title`).props.children).toBe("Tabata (C)");
  });
});

// [03/12/2026 — D-645 : un Circuit issu d'un modèle est une carte de format (sans repli, ni ligne des noms, ni anneau) ; ces cas portent
// désormais sur un Circuit composé à la main (`draftOf(null)`, trois actions). Avant : `draftOf("TABATA")`, quatre actions.]
describe("Recette iPhone du 04/11/2026 — Circuit replié glissé", () => {
  const swipe = "composition-layout-circuit-ca-swipe";
  const wait = (ms: number) => act(async () => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  // Recette du 26/11/2026 (après-midi) : glisser porté par le `Pan` natif de la règle unique (`nativeGesture`).
  const swipeOpen = () =>
    act(async () => {
      fireSwipeReveal(`${swipe}-pan`, -320, { translationY: 2 });
    });
  const translateX = (testID: string) => {
    const style = StyleSheet.flatten(screen.getByTestId(testID).props.style) as { transform?: { translateX?: number }[] };
    return style.transform?.find((item) => item.translateX !== undefined)?.translateX ?? 0;
  };

  it("repli et déploiement : l'en-tête n'est pas remonté (ligne des noms animée, pas retirée d'un coup)", async () => {
    await renderComposition(draftOf(null));
    fireEvent.press(screen.getByTestId("composition-layout-circuit-ca-header-collapse"));
    await act(async () => undefined);
    expect(screen.getByTestId("composition-layout-circuit-ca-header-names-reveal")).toBeTruthy();
    // Déploiement : la ligne des noms se referme par son animation (même instance), elle est encore montée.
    fireEvent.press(screen.getByTestId("composition-layout-circuit-ca-header-collapse"));
    expect(screen.getByTestId("composition-layout-circuit-ca-header-names-reveal")).toBeTruthy();
    expect(screen.getByTestId(`${swipe}-card`).props.accessibilityActions).toEqual([]);
  });

  it("glisser gauche : actions sur toute la hauteur du cadre, alignées sur son bord droit ; le cadre glisse avec l'en-tête", async () => {
    await renderComposition(draftOf(null));
    fireEvent.press(screen.getByTestId("composition-layout-circuit-ca-header-collapse"));
    await swipeOpen();
    const actions = StyleSheet.flatten(screen.getByTestId(`${swipe}-actions`).props.style) as { top: number; right: number; bottom: number };
    expect(actions.top).toBe(-14);
    expect(actions.right).toBe(-6); // Circuit à 10 du bord (débord 6). [08/11/2026 au soir — marges des cadres : Circuit à 10 du bord, cartes à 10 du cadre, bas 10 ; Cycle bas 12.]
    // CE-FMT-05 : actions de 70, bloc arrondi au rayon du cadre du Circuit (18) à ses extrémités.
    expect(StyleSheet.flatten(screen.getByTestId(`${swipe}-action-rename`).props.style)).toMatchObject({ width: 70, borderTopLeftRadius: 18 });
    expect(StyleSheet.flatten(screen.getByTestId(`${swipe}-action-delete`).props.style)).toMatchObject({ width: 70, borderBottomRightRadius: 18 });
    await wait(400);
    // Trois actions de 70 et l'écart de 8 : le cadre et l'en-tête glissent ensemble (même valeur, suivie au doigt).
    expect(translateX(`${swipe}-card`)).toBe(-(3 * 70 + 8));
    expect(translateX("composition-layout-circuit-ca-surface-swipe")).toBe(-(3 * 70 + 8));
  });

  it("remarque c du 26/11/2026 (après-midi) : l'anneau du rail (fond blanc) reste au-dessus de l'en-tête qui glisse, immobile", async () => {
    await renderComposition(draftOf(null));
    fireEvent.press(screen.getByTestId("composition-layout-circuit-ca-header-collapse"));
    await swipeOpen();
    await wait(400);
    const front = screen.getByTestId("composition-layout-circuit-ca-rail-ring-front", { includeHiddenElements: true });
    const frame = screen.getByTestId("composition-layout-circuit-ca-header-frame", { includeHiddenElements: true });
    // Dans la couche de l'en-tête, après la rangée glissée (dessinée par-dessus), hors de sa translation.
    const sticky = screen.getByTestId("composition-layout-circuit-ca-header-sticky", { includeHiddenElements: true });
    // Ordre de rendu (parcours en profondeur) : l'anneau suit la rangée glissée, donc il est dessiné par-dessus.
    const order = sticky.findAll((node) => typeof node.type === "string" && typeof node.props.testID === "string").map((node) => node.props.testID as string);
    expect(order.indexOf("composition-layout-circuit-ca-rail-ring-front")).toBeGreaterThan(order.indexOf(`${swipe}-card`));
    expect(order.indexOf(`${swipe}-card`)).toBeGreaterThan(-1);
    expect(front.props.pointerEvents).toBe("none");
    expect(frame).toBeTruthy();
    let node: typeof front | null = front;
    while (node !== null) {
      expect(node.props.testID).not.toBe(`${swipe}-card`);
      node = node.parent;
    }
    // Anneau du rail (fond blanc) : même dessin que celui du rail.
    const rings = front.findAll((node) => typeof node.type === "string" && StyleSheet.flatten(node.props.style)?.backgroundColor === "#FFFFFF");
    expect(rings.length).toBeGreaterThan(0);
  });

  it("Dupliquer : les actions se referment, même si le doigt a glissé pendant l'appui", async () => {
    await renderComposition(draftOf(null));
    fireEvent.press(screen.getByTestId("composition-layout-circuit-ca-header-collapse"));
    await swipeOpen();
    await wait(400);
    await act(async () => {
      fireEvent(screen.getByTestId(swipe), "touchStart", { nativeEvent: { pageX: 300, pageY: 10 } });
      fireEvent(screen.getByTestId(swipe), "touchMove", { nativeEvent: { pageX: 288, pageY: 10 } });
      fireEvent.press(screen.getByTestId(`${swipe}-action-duplicate`));
    });
    await act(async () => {
      fireEvent(screen.getByTestId(swipe), "touchEnd", { nativeEvent: { pageX: 288, pageY: 10 } });
    });
    await wait(400);
    expect(structureCircuits(probe.draft!.structure!)).toHaveLength(3);
    // Position de repos fermée (le retour à 0 lui-même passe par le pilote natif, non simulé sous Jest).
    expect(screen.queryByTestId(`${swipe}-actions`)).toBeNull();
  });
  it("réserve du clavier : proportionnelle à l'avancement du clavier, à la montée comme à la descente (recette du 09/12/2026)", () => {
    expect(keyboardReserveHeight(400, 0, 344)).toBe(0);
    expect(keyboardReserveHeight(400, 86, 344)).toBe(100);
    expect(keyboardReserveHeight(400, 344, 344)).toBe(400);
    expect(keyboardReserveHeight(0, 344, 344)).toBe(0);
  });

  it("Renommer : clavier ouvert, place réservée sous le contenu pour remonter le Circuit au-dessus du clavier", async () => {
    const listeners = new Map<string, Set<(event: unknown) => void>>();
    // Recette du 09/12/2026 (autres remarques a et c) : la réserve suit la hauteur réelle du clavier (`useAnimatedKeyboard`, simulée ici).
    const keyboardHeight = { value: 0, get: () => keyboardHeight.value };
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const reanimated = require("react-native-reanimated") as { useAnimatedKeyboard: () => unknown };
    const keyboardSpy = jest.spyOn(reanimated, "useAnimatedKeyboard").mockReturnValue({ height: keyboardHeight, state: { value: 0, get: () => 0 } });
    const spy = jest.spyOn(Keyboard, "addListener").mockImplementation(((name: string, listener: (event: unknown) => void) => {
      const set = listeners.get(name) ?? new Set<(event: unknown) => void>();
      set.add(listener);
      listeners.set(name, set);
      return { remove: () => set.delete(listener) };
    }) as unknown as typeof Keyboard.addListener);
    const emit = (name: string) =>
      act(async () => listeners.get(name)?.forEach((listener) => listener({ endCoordinates: { screenX: 0, screenY: 500, width: 390, height: 344 } })));
    // Autres remarques d du 08/12/2026 : la place réservée est la vue de fin de contenu `composition-keyboard-reserve`, retirée pendant
    // la descente du clavier. [Marge basse du contenu, retirée d'un coup — remplacé.]
    const padding = () => (StyleSheet.flatten(screen.getByTestId("composition-body").props.contentContainerStyle) as { paddingBottom: number }).paddingBottom;
    const reserve = () => Number(StyleSheet.flatten(screen.getByTestId("composition-keyboard-reserve").props.style).height);
    await renderComposition(draftOf(null));
    const before = padding();
    expect(reserve()).toBe(0);
    fireEvent.press(screen.getByTestId("composition-layout-circuit-ca-header-collapse"));
    await action("rename");
    keyboardHeight.value = 344;
    await emit("keyboardWillShow");
    expect(reserve()).toBe(344);
    expect(padding()).toBe(before);
    // Descente du clavier : la réserve rapetisse au rythme du clavier (fil UI, `keyboardReserveHeight` ci-dessus). Le simulacre de
    // Reanimated ne garde pas les valeurs partagées d'un rendu à l'autre : la retenue pendant la descente se juge sur iPhone.
    // [Retirée en minuterie JS (réserve > 0 juste après `keyboardWillHide`, 0 après 600 ms) — remplacé le 09/12/2026.]
    keyboardHeight.value = 0;
    await emit("keyboardWillHide");
    expect(reserve()).toBe(0);
    keyboardSpy.mockRestore();
    spy.mockRestore();
  });
});

