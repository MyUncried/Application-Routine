import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { Activity } from "@/domain/sessions/Session";
import type { SessionStatus } from "@/domain/sessions/SessionRepository";
import { SessionCatalogueList } from "@/features/sessions/SessionCatalogueList";
import { projectSessionForCatalogue } from "@/features/sessions/sessionCatalogueProjection";
import type { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { expectSwipeRevealRule, fireSwipeReveal } from "@/shared/gestures/testing/fireSwipeReveal";

/**
 * PRE-8 (epic E, story E.5) — actions glissées et cycle de vie dans la liste du segment Séances :
 * actions selon l'état, bloc de 80 aligné en haut même déployé, Annuler, confirmation de suppression.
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

const session = (id: string, status: SessionStatus = "ACTIVE", count = 2) =>
  projectSessionForCatalogue(
    {
      id,
      name: `Séance ${id}`,
      color: "#3B82F6",
      labelId: null,
      status,
      archivedAt: status === "ARCHIVED" ? "2026-10-28T09:00:00.000Z" : null,
      updatedAt: "2026-10-28T08:00:00.000Z",
      structure: {
        elements: Array.from({ length: count }, (_, index) => ({ kind: "EXERCISE" as const, exercise: exercise(`Ex ${index}`) })),
        stopPoints: [],
      },
    },
    new Map(),
  );

function makeService() {
  const done = () => Promise.resolve({ status: "DONE" as const });
  const service = {
    archiveSession: jest.fn(done),
    restoreSession: jest.fn(done),
    deleteArchivedSession: jest.fn(done),
    duplicateSession: jest.fn(() => Promise.resolve({ status: "DUPLICATED" as const, session: {} })),
  };
  return service;
}

function renderList(sessions: ReturnType<typeof session>[], service = makeService(), onChanged = jest.fn()) {
  render(
    <SessionServiceContext.Provider value={service as unknown as SessionService}>
      <SessionCatalogueList sessions={sessions} emptyMessage={null} onOpenSession={() => undefined} onChanged={onChanged} />
    </SessionServiceContext.Provider>,
  );
  return { service, onChanged };
}

async function flush() {
  await act(async () => {
    for (let index = 0; index < 4; index += 1) await Promise.resolve();
  });
}

// Recette du 26/11/2026 (après-midi) : glisser porté par le `Pan` natif de la règle unique (`nativeGesture`), joué sur le geste
// rendu ; le toucher de départ arme la rangée comme sur l'appareil. [Avant : touchStart, capture, responderMove / Release du
// responder system (glissé de 240) — remplacé.]
const reveal = (id: string) => {
  fireEvent(screen.getByTestId(`session-card-${id}-swipe`), "touchStart", { nativeEvent: { pageX: 300, pageY: 100 } });
  fireSwipeReveal(`session-card-${id}-swipe-pan`, -240);
};

describe("PRE-8 E.5 — actions selon l'état", () => {
  it("recette du 26/11/2026 (après-midi) : règle unique du glisser-pour-options — geste court, lancer, diagonale, sans rebond", () => {
    renderList([session("a")]);
    expectSwipeRevealRule("session-card-a-swipe");
  });

  it("active : Planifier grisé, Dupliquer, Archiver ; archivée : Restaurer puis Supprimer", () => {
    renderList([session("a"), session("z", "ARCHIVED")]);
    reveal("a");
    expect(screen.getByTestId("session-card-a-swipe-action-plan").props.accessibilityState).toEqual({ disabled: true });
    expect(screen.getByTestId("session-card-a-swipe-action-duplicate")).toBeTruthy();
    expect(screen.getByTestId("session-card-a-swipe-action-archive")).toBeTruthy();
    reveal("z");
    const actions = screen.getByTestId("session-card-z-swipe-actions");
    expect(actions.children.map((child) => (typeof child === "string" ? child : (child.props.testID as string)))).toEqual([
      "session-card-z-swipe-action-restore",
      "session-card-z-swipe-action-delete",
    ]);
  });

  // [Bloc de 80 — remplacé le 06/11/2026 par D-504 : actions glissées hautes de 72, alignées sur la carte.]
  // D-602 (25/11/2026) : plus de carte déployée dans la liste. [« même sur une carte déployée » — remplacé.]
  // 24/12/2026 : bloc de la hauteur de la carte, qui varie avec son contenu. [Bloc de 72 — remplacé.]
  it("bloc de la hauteur de la carte", () => {
    renderList([session("a")]);
    reveal("a");
    const style = StyleSheet.flatten(screen.getByTestId("session-card-a-swipe-actions").props.style);
    expect(style).toMatchObject({ top: 0, bottom: 0, right: 0, width: 3 * 68 });
    expect(style.height).toBeUndefined();
  });

  it("actions accessibles : Planifier absent (indisponible), Dupliquer et Archiver présents", () => {
    renderList([session("a")]);
    const names = (screen.getByTestId("session-card-a-swipe-card").props.accessibilityActions as { name: string }[]).map((action) => action.name);
    // D-602 (25/11/2026) : l'activation de la carte ouvre la Séance ; plus d'action « openSession » ni de déploiement.
    // [« openSession », « toggleComposition » (recette iPhone n° 3 du 03/11/2026) — remplacé.]
    expect(names).toEqual(["duplicate", "archive"]);
  });

  it("carte ouverte par le glissé : toucher le visuel n'ouvre pas la Séance", () => {
    const onOpen = jest.fn();
    render(
      <SessionServiceContext.Provider value={makeService() as unknown as SessionService}>
        <SessionCatalogueList sessions={[session("a", "ACTIVE", 1)]} emptyMessage={null} onOpenSession={onOpen} />
      </SessionServiceContext.Provider>,
    );
    reveal("a");
    fireEvent.press(screen.getByTestId("session-card-a-visual-open"));
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("carte archivée : toucher la carte ou le visuel ouvre la Séance (même chemin, D-602)", () => {
    const onOpen = jest.fn();
    render(
      <SessionServiceContext.Provider value={makeService() as unknown as SessionService}>
        <SessionCatalogueList sessions={[session("z", "ARCHIVED", 1)]} emptyMessage={null} onOpenSession={onOpen} />
      </SessionServiceContext.Provider>,
    );
    fireEvent.press(screen.getByTestId("session-card-z-swipe-card"));
    expect(onOpen).toHaveBeenCalledWith("z");
    fireEvent.press(screen.getByTestId("session-card-z-visual-open"));
    expect(onOpen).toHaveBeenCalledTimes(2);
  });
});

describe("PRE-8 E.5 — cycle de vie", () => {
  it("Archiver : immédiat, snackbar « Séance archivée », Annuler restaure", async () => {
    const { service, onChanged } = renderList([session("a")]);
    reveal("a");
    fireEvent.press(screen.getByTestId("session-card-a-swipe-action-archive"));
    await flush();
    expect(service.archiveSession).toHaveBeenCalledWith("a");
    expect(onChanged).toHaveBeenCalled();
    expect(screen.getByText("Séance archivée")).toBeTruthy();
    fireEvent.press(screen.getByText("Annuler"));
    await flush();
    expect(service.restoreSession).toHaveBeenCalledWith("a");
  });

  it("Restaurer : snackbar « Séance restaurée », Annuler archive de nouveau", async () => {
    const { service } = renderList([session("z", "ARCHIVED")]);
    reveal("z");
    fireEvent.press(screen.getByTestId("session-card-z-swipe-action-restore"));
    await flush();
    expect(service.restoreSession).toHaveBeenCalledWith("z");
    expect(screen.getByText("Séance restaurée")).toBeTruthy();
    fireEvent.press(screen.getByText("Annuler"));
    await flush();
    expect(service.archiveSession).toHaveBeenCalledWith("z");
  });

  it("Supprimer : confirmation ; Annuler n'écrit rien ; Confirmer supprime", async () => {
    const { service } = renderList([session("z", "ARCHIVED")]);
    reveal("z");
    fireEvent.press(screen.getByTestId("session-card-z-swipe-action-delete"));
    expect(screen.getByText("Supprimer cette séance ?")).toBeTruthy();
    expect(screen.getByText("Cette séance archivée sera définitivement supprimée. Cette action est irréversible.")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Annuler"));
    expect(service.deleteArchivedSession).not.toHaveBeenCalled();
    reveal("z");
    fireEvent.press(screen.getByTestId("session-card-z-swipe-action-delete"));
    fireEvent.press(screen.getByLabelText("Confirmer"));
    await flush();
    expect(service.deleteArchivedSession).toHaveBeenCalledWith("z");
    expect(screen.queryByText("Annuler", { exact: true })).toBeNull();
  });

  it("Dupliquer : une double action ne crée qu'une copie", async () => {
    const service = makeService();
    let resolve!: () => void;
    service.duplicateSession.mockImplementation(
      () => new Promise((done) => (resolve = () => done({ status: "DUPLICATED" as const, session: {} }))),
    );
    renderList([session("a")], service);
    const card = screen.getByTestId("session-card-a-swipe-card");
    fireEvent(card, "accessibilityAction", { nativeEvent: { actionName: "duplicate" } });
    fireEvent(card, "accessibilityAction", { nativeEvent: { actionName: "duplicate" } });
    expect(service.duplicateSession).toHaveBeenCalledTimes(1);
    expect(service.duplicateSession).toHaveBeenCalledWith("a", expect.any(Function));
    resolve();
    await flush();
  });

  it("échec : message d'erreur, liste relue", async () => {
    const service = makeService();
    service.archiveSession.mockImplementation(() => Promise.reject(new Error("boom")));
    const spy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const { onChanged } = renderList([session("a")], service);
    fireEvent(screen.getByTestId("session-card-a-swipe-card"), "accessibilityAction", { nativeEvent: { actionName: "archive" } });
    await flush();
    expect(screen.getByTestId("catalogue-session-action-error")).toBeTruthy();
    expect(onChanged).toHaveBeenCalled();
    spy.mockRestore();
  });
});
