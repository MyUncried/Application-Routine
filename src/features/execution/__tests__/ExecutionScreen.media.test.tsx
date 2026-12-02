import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import type { SessionActivityMediaWithAsset } from "@/domain/media/ActivityMedia";
import type { MediaKind } from "@/domain/media/MediaAsset";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteProfileRepository } from "@/infrastructure/database/repositories/SqliteProfileRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { ExecutionSignalAdapter } from "@/infrastructure/haptics/ExecutionSignalAdapter";
import { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

import { ExecutionScreen } from "../ExecutionScreen";
import { ExecutionService } from "../ExecutionService";
import { ExecutionServiceContext } from "../ExecutionServiceContext";
import { SWITCH_VIEW_ACTION } from "../media/SwipeBetweenViews";
import { fakeVideo, resetFakeVideo } from "../media/testing/fakeExpoVideo";

/**
 * Média de l'écran d'exécution d'un exercice, dans l'écran réel (D-203, D-611, D-627 ; décisions de Hermann du 02/12/2026) :
 * l'exercice qui a des médias expose la zone du bas à deux vues ; l'exercice suivant sans média retrouve la zone telle quelle ;
 * la consultation ne suspend jamais l'Exécution. Moteur, horloge et ordonnanceur réels (simulés) ; `expo-video` simulé.
 */

jest.mock("expo-video", () => jest.requireActual<typeof import("../media/testing/fakeExpoVideo")>("../media/testing/fakeExpoVideo").fakeExpoVideoModule());
jest.mock("expo-router", () => ({
  useRouter: () => ({ back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn(), navigate: jest.fn(), dismissTo: jest.fn() }),
  useFocusEffect: (effect: () => void | (() => void)) => jest.requireActual<typeof import("react")>("react").useEffect(effect, [effect]),
}));
jest.mock("expo-haptics", () => ({ impactAsync: jest.fn(() => Promise.resolve()), selectionAsync: jest.fn(() => Promise.resolve()), ImpactFeedbackStyle: { Light: "light", Medium: "medium", Heavy: "heavy" } }));

const S = 1000;
const T0 = Date.UTC(2026, 11, 2, 9, 0, 0);

function media(id: string, kind: MediaKind, position: number): SessionActivityMediaWithAsset {
  return { id: `link-${id}`, activityId: "ex-a", assetId: id, position, asset: { id, uri: `file:///${id}`, createdAt: "2026-12-02T00:00:00.000Z", kind } };
}

async function setup() {
  const database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  // Squat (20 s, une Série, une photo puis une vidéo), puis Gainage (10 s, sans média).
  const session = structuredSession(
    {
      elements: [
        { kind: "EXERCISE", exercise: exerciseActivity("ex-a", durationParameters(20, 1, 0), { name: "Squat", media: [media("p1", "PHOTO", 0), media("v1", "VIDEO", 1)] }) },
        { kind: "EXERCISE", exercise: exerciseActivity("ex-b", durationParameters(10, 1, 0), { name: "Gainage", position: 1 }) },
      ],
      stopPoints: [],
    },
    { initialCountdownSeconds: 0 },
  );
  const clock = { ms: T0, nowMs: () => clock.ms };
  const timers: { at: number; callback: () => void; id: number }[] = [];
  let timerId = 0;
  const scheduler = {
    setTimeout: (callback: () => void, delayMs: number) => {
      timerId += 1;
      timers.push({ at: clock.ms + delayMs, callback, id: timerId });
      return timerId;
    },
    clearTimeout: (handle: unknown) => {
      const index = timers.findIndex((timer) => timer.id === handle);
      if (index >= 0) timers.splice(index, 1);
    },
  };
  const service = new ExecutionService({
    repository: new SqliteExecutionRepository(database),
    clock,
    scheduler,
    newId: () => `exec-media-${T0}-${Math.random()}`,
    loadSession: async () => session,
  });
  const profileService = new ProfileService(new SqliteProfileRepository(database));
  const value = { service, signals: new ExecutionSignalAdapter(), screenAwake: { keepAwake: () => undefined } };
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <TestSafeAreaProvider>
        <ProfileServiceContext.Provider value={profileService}>
          <ExecutionServiceContext.Provider value={value}>{children}</ExecutionServiceContext.Provider>
        </ProfileServiceContext.Provider>
      </TestSafeAreaProvider>
    );
  }
  async function at(seconds: number) {
    const target = T0 + seconds * S;
    for (;;) {
      timers.sort((a, b) => a.at - b.at);
      const due = timers[0];
      if (due === undefined || due.at > target) break;
      timers.shift();
      clock.ms = Math.max(clock.ms, due.at);
      await act(async () => {
        due.callback();
        await Promise.resolve();
      });
    }
    clock.ms = target;
    await act(async () => {
      await service.dispatch({ type: "TICK" });
    });
  }
  render(<ExecutionScreen sessionId={session.id} />, { wrapper: Wrapper });
  return { service, at };
}

async function press(testID: string) {
  await act(async () => {
    fireEvent.press(screen.getByTestId(testID));
    await new Promise((resolve) => setImmediate(resolve));
  });
}

function switchView() {
  fireEvent(screen.getByTestId("execution-zone"), "accessibilityAction", { nativeEvent: { actionName: SWITCH_VIEW_ACTION } });
}

const mediaShown = () => screen.getByTestId("execution-zone-second", { includeHiddenElements: true }).props.accessibilityElementsHidden === false;

beforeEach(() => {
  resetFakeVideo();
});

describe("Écran d'exécution — média de l'exercice (D-203, D-611)", () => {
  it("zone à deux vues pendant l'exercice qui a des médias ; l'Exécution continue ; exercice suivant sans média : zone telle quelle", async () => {
    const { at, service } = await setup();
    await screen.findByTestId("execution-start", {}, { timeout: 5000 });
    await press("execution-start");
    await at(1);
    expect(screen.getByTestId("execution-title").props.children).toBe("Squat");
    // Vue Informations au départ, contenu existant de la zone présent.
    expect(mediaShown()).toBe(false);
    expect(screen.getByTestId("execution-series")).toBeTruthy();
    switchView();
    expect(mediaShown()).toBe(true);
    expect(screen.getByTestId("execution-media-pagination").props.accessibilityLabel).toBe("Média 1 sur 2");
    await press("execution-media-next");
    // Vidéo : aucune lecture automatique.
    expect(fakeVideo.players).toHaveLength(1);
    expect(fakeVideo.players[0]!.calls).not.toContain("play");
    await press("execution-media-play");
    expect(fakeVideo.players[0]!.calls).toEqual(["play"]);
    // La consultation ne suspend pas l'Exécution : le chrono continue.
    await at(11);
    expect(service.current()?.state).toMatchObject({ status: "RUNNING", pause: null, leaf: { spec: { kind: "ACTIVITY", exerciseId: "ex-a" } } });
    // Fin de l'exercice : le média de l'exercice terminé est fermé (lecteur libéré), Gainage sans média.
    await at(21);
    expect(screen.getByTestId("execution-title").props.children).toBe("Gainage");
    expect(fakeVideo.players[0]!.calls).toEqual(["play", "pause", "release"]);
    expect(screen.queryByTestId("execution-zone")).toBeNull();
    expect(screen.queryByTestId("execution-media")).toBeNull();
    expect(screen.getByTestId("execution-series")).toBeTruthy();
  });

  it("plein écran : cadre flottant alimenté par le moteur, commandes d'Exécution actives ; fermé à la fin de l'exercice", async () => {
    const { at, service } = await setup();
    await screen.findByTestId("execution-start", {}, { timeout: 5000 });
    await press("execution-start");
    await at(1);
    switchView();
    await press("execution-media-expand");
    expect(screen.getByTestId("execution-media-fullscreen")).toBeTruthy();
    expect(screen.getByTestId("execution-floating-title").props.children).toBe("Squat");
    expect(screen.getByTestId("execution-floating-counters").props.children).toBe("Série 1/1");
    // Les commandes du cadre flottant pilotent le moteur (Pause puis Démarrer).
    const frame = () => within(screen.getByTestId("execution-floating-commands"));
    await act(async () => {
      fireEvent.press(frame().getByTestId("execution-pause"));
      await new Promise((resolve) => setImmediate(resolve));
    });
    expect(service.current()?.state.status).toBe("PAUSED");
    expect(frame().getByTestId("execution-resume")).toBeTruthy();
    await act(async () => {
      fireEvent.press(frame().getByTestId("execution-resume"));
      await new Promise((resolve) => setImmediate(resolve));
    });
    expect(service.current()?.state.status).toBe("RUNNING");
    // Fin de l'exercice : plein écran fermé, transition normale vers Gainage.
    await at(25);
    expect(screen.getByTestId("execution-title").props.children).toBe("Gainage");
    expect(screen.queryByTestId("execution-media-fullscreen")).toBeNull();
    expect(screen.queryByTestId("execution-media")).toBeNull();
  });
});
