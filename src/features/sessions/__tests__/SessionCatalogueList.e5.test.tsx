import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Alert, StyleSheet, type AlertButton } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { Activity } from "@/domain/sessions/Session";
import type { SessionStatus } from "@/domain/sessions/SessionRepository";
import type { PlanningService } from "@/features/planning/PlanningService";
import { PlanningServiceContext } from "@/features/planning/PlanningServiceContext";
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

/**
 * D-718 (registre ch. 07 ; recette du 27/12/2026, Hermann : « si l'archivage touche au moins une routine (de programme ou non), une
 * confirmation native nomme chaque routine concernée et ce qui lui arrive (« terminée » ou « continue sans <séance> »), avec Confirmer
 * / Abandonner. Abandonner : rien n'est archivé. Le snackbar « Séance archivée — Annuler » ne reste que si aucune routine n'est
 * touchée. »).
 */
describe("D-718 — archivage d'une séance utilisée par des routines", () => {
  type Impact = { readonly routineId: string; readonly name: string; readonly ends: boolean };
  function renderWithPlanning(impact: readonly Impact[]) {
    const service = { ...makeService(), listActiveSessions: jest.fn(() => Promise.resolve([{ id: "a" }, { id: "b" }])) };
    const planning = { archiveImpact: jest.fn(() => Promise.resolve(impact)), endRoutine: jest.fn(() => Promise.resolve(true)) };
    const onChanged = jest.fn();
    render(
      <SessionServiceContext.Provider value={service as unknown as SessionService}>
        <PlanningServiceContext.Provider value={planning as unknown as PlanningService}>
          <SessionCatalogueList sessions={[session("a")]} emptyMessage={null} onOpenSession={() => undefined} onChanged={onChanged} />
        </PlanningServiceContext.Provider>
      </SessionServiceContext.Provider>,
    );
    return { service, planning, onChanged };
  }
  const archive = async () => {
    reveal("a");
    fireEvent.press(screen.getByTestId("session-card-a-swipe-action-archive"));
    await flush();
  };
  const pressAlert = (spy: { mock: { calls: unknown[][] } }, label: string) => {
    const buttons = spy.mock.calls[0]![2] as AlertButton[];
    // Abandonner (style « cancel ») ferme la confirmation sans action.
    act(() => buttons.find((button) => button.text === label)!.onPress?.());
  };

  it("routines touchées : confirmation native qui nomme chaque routine et son sort ; Confirmer archive et termine la routine à séance unique, sans snackbar", async () => {
    const spy = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const { service, planning } = renderWithPlanning([
      { routineId: "r1", name: "Course Tabata", ends: true },
      { routineId: "r2", name: "Air squat + Renforcement", ends: false },
    ]);
    await archive();
    expect(planning.archiveImpact).toHaveBeenCalledWith("a", new Set(["a", "b"]));
    expect(service.archiveSession).not.toHaveBeenCalled();
    expect(spy).toHaveBeenCalledTimes(1);
    const [title, message, buttons] = spy.mock.calls[0]!;
    expect(title).toBe("Archiver « Séance a » ?");
    expect(message).toBe("Course Tabata : terminée\nAir squat + Renforcement : continue sans Séance a");
    expect((buttons as AlertButton[]).map((button) => [button.text, button.style])).toEqual([
      ["Abandonner", "cancel"],
      ["Confirmer", "destructive"],
    ]);
    pressAlert(spy, "Confirmer");
    await flush();
    expect(service.archiveSession).toHaveBeenCalledWith("a");
    expect(planning.endRoutine).toHaveBeenCalledTimes(1);
    expect(planning.endRoutine).toHaveBeenCalledWith("r1");
    expect(screen.queryByText("Séance archivée")).toBeNull();
    spy.mockRestore();
  });

  it("Abandonner : rien n'est archivé, aucune routine terminée", async () => {
    const spy = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const { service, planning } = renderWithPlanning([{ routineId: "r1", name: "Course Tabata", ends: true }]);
    await archive();
    pressAlert(spy, "Abandonner");
    await flush();
    expect(service.archiveSession).not.toHaveBeenCalled();
    expect(planning.endRoutine).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it("aucune routine touchée : archivage immédiat, snackbar « Séance archivée » avec Annuler, sans confirmation", async () => {
    const spy = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const { service } = renderWithPlanning([]);
    await archive();
    expect(spy).not.toHaveBeenCalled();
    expect(service.archiveSession).toHaveBeenCalledWith("a");
    expect(screen.getByText("Séance archivée")).toBeTruthy();
    expect(screen.getByText("Annuler")).toBeTruthy();
    spy.mockRestore();
  });
});

describe("recette du 27/12/2026 (p) — snackbar au-dessus de la barre de navigation", () => {
  it("liste sous la barre : message ancré au-dessus d'elle (marge de la barre + 16)", async () => {
    const service = makeService();
    const view = render(
      <SessionServiceContext.Provider value={service as unknown as SessionService}>
        <SessionCatalogueList sessions={[session("a")]} emptyMessage={null} bottomInset={90} onOpenSession={() => undefined} />
      </SessionServiceContext.Provider>,
    );
    const frame = screen.getByTestId("catalogue-session-list-frame");
    const anchors = frame.children.flatMap((child) => (typeof child !== "string" && StyleSheet.flatten(child.props.style)?.position === "absolute" ? [child] : []));
    expect(anchors.length).toBeGreaterThan(0);
    expect(StyleSheet.flatten(anchors[0]!.props.style)).toMatchObject({ bottom: 90 + 16 });
    view.unmount();
  });
});
