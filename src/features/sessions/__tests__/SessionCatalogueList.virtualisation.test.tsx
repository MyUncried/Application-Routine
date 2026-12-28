import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { FlatList } from "react-native";
import type { ReactTestInstance } from "react-test-renderer";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { Activity } from "@/domain/sessions/Session";
import type { SessionStatus } from "@/domain/sessions/SessionRepository";
import { SessionCatalogueList } from "@/features/sessions/SessionCatalogueList";
import { projectSessionForCatalogue, type SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import type { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { fireSwipeReveal, swipeRevealSteps } from "@/shared/gestures/testing/fireSwipeReveal";
import { hasOwnMotion } from "@/test-utils/listFade";
// Décision de Hermann du 28/12/2026 (recherche animée carte par carte) : les cartes portent toujours des fonctions d'animation ;
// « aucune animation propre » se vérifie au repos (`hasOwnMotion`). [`entering` / `exiting` / `layout` absents — remplacé.]

/**
 * Règle « Performance des listes » (Hermann, 27/12/2026, règle 10) et demande du même jour pour le Catalogue des Séances (« Je
 * souhaite rien perdre en particulier. ») : liste virtualisée. Jest ne joue aucune animation : on vérifie quelles animations
 * sont confiées à chaque carte (effet d'entrée, sortie), le nombre de cartes montées et l'état tenu hors des cellules.
 * Le rendu réel des animations et la fluidité se jugent sur iPhone.
 */

jest.mock("expo-crypto", () => ({ randomUUID: () => "uuid-copy" }));

let sequence = 0;
const exercise = (name: string): Activity => ({
  id: `ex-${++sequence}`,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  position: 0,
  name,
  executionParameters: durationParameters(45),
  postActivityRecoverySeconds: null,
  instruction: null,
  bodyZoneIds: [],
  categoryId: null,
  media: [],
});

const session = (id: string, status: SessionStatus = "ACTIVE") =>
  projectSessionForCatalogue(
    {
      id,
      name: `Séance ${id}`,
      color: "#3B82F6",
      labelId: null,
      status,
      archivedAt: status === "ARCHIVED" ? "2026-10-28T09:00:00.000Z" : null,
      updatedAt: "2026-10-28T08:00:00.000Z",
      structure: { elements: [{ kind: "EXERCISE" as const, exercise: exercise("Pompes") }], stopPoints: [] },
    },
    new Map(),
  );

const many = (count: number) => Array.from({ length: count }, (_, index) => session(`s${index}`));

function makeService() {
  const done = () => Promise.resolve({ status: "DONE" as const });
  return {
    archiveSession: jest.fn(done),
    restoreSession: jest.fn(done),
    deleteArchivedSession: jest.fn(done),
    duplicateSession: jest.fn(() => Promise.resolve({ status: "DUPLICATED" as const, session: {} })),
  };
}

function ui(sessions: readonly SessionCatalogueProjection[], service: ReturnType<typeof makeService>, emptyMessage: string | null = null) {
  return (
    <SessionServiceContext.Provider value={service as unknown as SessionService}>
      <SessionCatalogueList sessions={sessions} emptyMessage={emptyMessage} onOpenSession={() => undefined} onChanged={() => undefined} />
    </SessionServiceContext.Provider>
  );
}

function renderList(sessions: readonly SessionCatalogueProjection[], service = makeService()) {
  const view = render(ui(sessions, service));
  return { service, update: (next: readonly SessionCatalogueProjection[]) => view.rerender(ui(next, service)) };
}

const mountedIds = () =>
  screen
    .queryAllByTestId(/^catalogue-session-item-[^-]+$/)
    .map((node) => (node.props.testID as string).replace("catalogue-session-item-", ""));
const item = (id: string) => screen.getByTestId(`catalogue-session-item-${id}`);
const list = () => screen.UNSAFE_getByType(FlatList);

const CARD_HEIGHT = 100;
const VIEWPORT = 800;

/** Cellule (vue qui porte `onLayout`) qui contient la carte. */
function cellOf(node: ReactTestInstance): ReactTestInstance {
  let current: ReactTestInstance | null = node.parent;
  while (current !== null && !(typeof current.type === "string" && typeof current.props.onLayout === "function")) current = current.parent;
  if (current === null) throw new Error("cellule introuvable");
  return current;
}

/** Mesures natives simulées : hauteur de la liste, puis de chaque carte montée (100 chacune). */
function measure(sessions: readonly SessionCatalogueProjection[]) {
  const scroll = screen.getByTestId("catalogue-session-list");
  fireEvent(scroll, "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 390, height: VIEWPORT } } });
  fireEvent(scroll, "contentSizeChange", 390, sessions.length * CARD_HEIGHT);
  for (const id of mountedIds()) {
    const index = sessions.findIndex((projection) => projection.id === id);
    fireEvent(cellOf(item(id)), "layout", { nativeEvent: { layout: { x: 0, y: index * CARD_HEIGHT, width: 390, height: CARD_HEIGHT } } });
  }
}

async function scrollTo(sessions: readonly SessionCatalogueProjection[], y: number) {
  fireEvent.scroll(screen.getByTestId("catalogue-session-list"), {
    nativeEvent: {
      contentOffset: { x: 0, y },
      contentSize: { width: 390, height: sessions.length * CARD_HEIGHT },
      layoutMeasurement: { width: 390, height: VIEWPORT },
      contentInset: { top: 0, left: 0, bottom: 0, right: 0 },
      zoomScale: 1,
    },
    timeStamp: Date.now(),
  });
  // Rendu par lots de la liste virtualisée (délai de regroupement de `VirtualizedList`).
  for (let round = 0; round < 6; round += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 60));
    });
    measure(sessions);
  }
}

const reveal = (id: string) => {
  fireEvent(screen.getByTestId(`session-card-${id}-swipe`), "touchStart", { nativeEvent: { pageX: 300, pageY: 100 } });
  fireSwipeReveal(`session-card-${id}-swipe-pan`, -240);
};
const isOpen = (id: string) => screen.queryByTestId(`session-card-${id}-swipe-actions`)?.props.pointerEvents === "auto";

async function flush() {
  await act(async () => {
    for (let index = 0; index < 4; index += 1) await Promise.resolve();
  });
}

describe("Catalogue des Séances — liste virtualisée (27/12/2026)", () => {
  it("60 séances : liste virtualisée, nombre de cartes montées borné, identifiant stable, sans getItemLayout ni removeClippedSubviews", () => {
    renderList(many(60));
    const mounted = mountedIds();
    expect(mounted.length).toBeLessThan(60);
    expect(mounted.length).toBe(10);
    expect(mounted).toEqual(many(10).map((projection) => projection.id));
    const props = list().props;
    expect(props.keyExtractor(session("x"), 0)).toBe("x");
    expect(props.getItemLayout).toBeUndefined();
    expect(props.removeClippedSubviews).toBeUndefined();
    expect(props.windowSize).toBe(5);
    expect(props.initialNumToRender).toBe(10);
    expect(screen.getByTestId("catalogue-session-list")).toBeTruthy();
  });

  it("cartes présentes au montage : aucun effet d'entrée", () => {
    renderList(many(5));
    for (const id of mountedIds()) expect(hasOwnMotion(item(id), "entering")).toBe(false);
  });

  it("filtre : une carte qui revient reçoit l'effet d'entrée, les autres non", () => {
    const all = many(5);
    const { update } = renderList(all);
    update(all.filter((projection) => projection.id !== "s2"));
    expect(screen.queryByTestId("catalogue-session-item-s2")).toBeNull();
    update(all);
    expect(item("s2").props.entering).toBeDefined();
    for (const id of ["s0", "s1", "s3", "s4"]) expect(hasOwnMotion(item(id), "entering")).toBe(false);
  });

  it("duplication et restauration : la carte ajoutée reçoit l'effet d'entrée", () => {
    const all = many(4);
    const { update } = renderList(all);
    update([session("copie"), ...all]);
    expect(item("copie").props.entering).toBeDefined();
    expect(hasOwnMotion(item("s0"), "entering")).toBe(false);
    update([session("copie"), ...all, session("restauree")]);
    expect(item("restauree").props.entering).toBeDefined();
  });

  it("une carte montée par le défilement ne reçoit jamais l'effet d'entrée, même une carte ajoutée juste avant", async () => {
    const all = many(60);
    const { update } = renderList(all);
    // Les dix premières cartes restent montées (`initialNumToRender` de `VirtualizedList`) : copie placée plus bas, près de s25.
    measure(all);
    await scrollTo(all, 2000);
    const withCopy = [...all.slice(0, 26), session("copie"), ...all.slice(26)];
    update(withCopy);
    expect(item("copie").props.entering).toBeDefined();
    measure(withCopy);
    await scrollTo(withCopy, 5200);
    expect(screen.queryByTestId("catalogue-session-item-copie")).toBeNull();
    const far = mountedIds();
    expect(far).toContain("s55");
    expect(far.length).toBeLessThan(61);
    for (const id of far) expect(hasOwnMotion(item(id), "entering")).toBe(false);
    await scrollTo(withCopy, 2000);
    expect(hasOwnMotion(item("copie"), "entering")).toBe(false);
    for (const id of mountedIds()) expect(hasOwnMotion(item(id), "entering")).toBe(false);
  });

  it("carte ouverte : conservée après un défilement aller-retour qui démonte sa cellule", async () => {
    const all = many(60);
    renderList(all);
    measure(all);
    await scrollTo(all, 2000);
    reveal("s22");
    expect(isOpen("s22")).toBe(true);
    await scrollTo(all, 5200);
    expect(screen.queryByTestId("catalogue-session-item-s22")).toBeNull();
    await scrollTo(all, 2000);
    expect(isOpen("s22")).toBe(true);
  });

  it("une seule carte ouverte à la fois", () => {
    renderList(many(5));
    reveal("s0");
    reveal("s3");
    expect(isOpen("s3")).toBe(true);
    expect(isOpen("s0")).toBe(false);
  });

  it("verrou de défilement pendant un glissé : la liste ne défile pas, puis défile de nouveau", () => {
    renderList(many(5));
    expect(list().props.scrollEnabled).toBe(true);
    fireEvent(screen.getByTestId("session-card-s0-swipe"), "touchStart", { nativeEvent: { pageX: 300, pageY: 100 } });
    const steps = swipeRevealSteps("session-card-s0-swipe-pan");
    steps.begin();
    steps.update(-40);
    expect(list().props.scrollEnabled).toBe(false);
    steps.end(-240);
    expect(list().props.scrollEnabled).toBe(true);
  });

  it("sortie animée réservée aux cartes visibles", () => {
    renderList(many(5));
    act(() => {
      list().props.onViewableItemsChanged({ viewableItems: [{ key: "s0", index: 0, isViewable: true, item: null }], changed: [] });
    });
    expect(item("s0").props.exiting).toBeDefined();
    expect(hasOwnMotion(item("s4"), "exiting")).toBe(false);
  });

  it("archiver puis Annuler : message transitoire, restauration de la même Séance", async () => {
    const { service } = renderList(many(30));
    reveal("s2");
    fireEvent.press(screen.getByTestId("session-card-s2-swipe-action-archive"));
    await flush();
    expect(service.archiveSession).toHaveBeenCalledWith("s2");
    expect(screen.getByText("Séance archivée")).toBeTruthy();
    fireEvent.press(screen.getByText("Annuler"));
    await flush();
    expect(service.restoreSession).toHaveBeenCalledWith("s2");
  });

  it("liste vide : message identique, aucune carte", () => {
    render(ui([], makeService(), "Aucune séance ne correspond."));
    expect(screen.getByTestId("catalogue-session-no-match")).toHaveTextContent("Aucune séance ne correspond.");
    expect(mountedIds()).toEqual([]);
  });
});
