import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { MediaAsset } from "@/domain/media/MediaAsset";
import type { Activity } from "@/domain/sessions/Session";
import { createEmptyDraft, createExerciseDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { mapStructure } from "@/domain/sessions/structure";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteCategoryRepository } from "@/infrastructure/database/repositories/SqliteCategoryRepository";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteProfileRepository } from "@/infrastructure/database/repositories/SqliteProfileRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { ExecutionSignalAdapter } from "@/infrastructure/haptics/ExecutionSignalAdapter";
import { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import { SessionService } from "@/features/sessions/SessionService";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

import { ExecutionScreen } from "../ExecutionScreen";
import { ExecutionService } from "../ExecutionService";
import { ExecutionServiceContext } from "../ExecutionServiceContext";

/**
 * Média de l'écran d'exécution d'un exercice, dans le parcours réel de l'écran (D-203, D-611, D-627 ;
 * CONCEPTION-EXECUTION-MEDIA § 3, § 8, § 9) : zone du bas à deux vues pour l'exercice qui a des médias, cadre flottant
 * en plein écran, média et plein écran fermés à la fin de l'exercice, Exécution jamais interrompue.
 * Horloge et ordonnanceur simulés ; comportement seulement.
 */

jest.mock("expo-router", () => ({
  useRouter: () => ({ back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn(), navigate: jest.fn(), dismissTo: jest.fn() }),
  useFocusEffect: (effect: () => void | (() => void)) => jest.requireActual<typeof import("react")>("react").useEffect(effect, [effect]),
}));
jest.mock("expo-haptics", () => ({ impactAsync: jest.fn(() => Promise.resolve()), selectionAsync: jest.fn(() => Promise.resolve()), ImpactFeedbackStyle: { Light: "light", Medium: "medium", Heavy: "heavy" } }));
jest.mock("expo-crypto", () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  randomUUID: () => (require("node:crypto") as typeof import("node:crypto")).randomUUID(),
}));
jest.mock("expo-video", () => {
  const { View } = jest.requireActual<typeof import("react-native")>("react-native");
  const player = { play: () => undefined, pause: () => undefined, replaceAsync: () => Promise.resolve(), addListener: () => ({ remove: () => undefined }), volume: 1, duration: 0 };
  return { useVideoPlayer: () => player, VideoView: (props: { testID?: string }) => <View testID={props.testID} /> };
});

const S = 1000;
const T0 = Date.UTC(2026, 11, 2, 18, 0, 0);

const photo = (id: string, position: number) => ({
  id: `link-${id}`,
  activityId: "ex-a",
  assetId: id,
  position,
  asset: { id, uri: `file:///${id}.webp`, createdAt: "2026-12-02T00:00:00.000Z", kind: "PHOTO" } as MediaAsset,
});

const exercise = (id: string, name: string, executionParameters: SessionDraftExercise["executionParameters"]): SessionDraftExercise => ({
  ...createExerciseDraft(id),
  name,
  structuralPosition: "BEFORE_TOUR",
  executionParameters,
});

async function setup() {
  const database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  const sessionService = new SessionService(new SqliteSessionRepository(database), new SqliteCategoryRepository(database));
  // A « Squat » (Durée 20 s × 2, Pause 5 s) avec deux photos ; B « Gainage » (Durée 10 s) sans média.
  const created = await sessionService.createSession(
    withLocalMovements({
      ...createEmptyDraft(),
      name: "Média",
      initialCountdownSeconds: 3,
      finalPhaseSeconds: 0,
      exercises: [exercise("ex-a", "Squat", durationParameters(20, 2, 5)), exercise("ex-b", "Gainage", durationParameters(10, 1, 0))],
    }),
  );
  if (!created.ok) throw new Error(`seed failed: ${JSON.stringify(created.violations)}`);
  const exerciseA = (await sessionService.getSessionForConsultation(created.value.id))!;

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
    newId: () => "exec-media",
    // Médias associés au premier exercice (la persistance des médias est couverte ailleurs).
    loadSession: async () => ({
      ...exerciseA,
      structure: mapStructure(exerciseA.structure, (activity: Activity) => (activity.name === "Squat" ? { ...activity, media: [photo("p1", 0), photo("p2", 1)] } : activity)),
    }),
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

  render(<ExecutionScreen sessionId={created.value.id} />, { wrapper: Wrapper });
  return { at };
}

async function press(testID: string) {
  await act(async () => {
    fireEvent.press(screen.getByTestId(testID));
    await new Promise((resolve) => setImmediate(resolve));
  });
}

async function swipe() {
  const zone = screen.getByTestId("execution-media-zone");
  await act(async () => {
    fireEvent(zone, "touchStart", { nativeEvent: { pageX: 300, pageY: 600 } });
    fireEvent(zone, "responderRelease", { nativeEvent: { pageX: 120, pageY: 605 } });
    await Promise.resolve();
  });
}

const layer = () => screen.queryByTestId("execution-media-layer", { includeHiddenElements: true });

describe("Exécution d'un exercice — média (D-203, D-611, D-627)", () => {
  it("zone à deux vues pour l'exercice qui a des médias ; plein écran avec cadre flottant ; fermés à la fin de l'exercice", async () => {
    const { at } = await setup();
    expect(await screen.findByTestId("execution-start")).toBeTruthy();
    await press("execution-start");
    // Compte à rebours initial : hors exercice, aucune vue média.
    expect(layer()).toBeNull();

    await at(4);
    expect(screen.getByTestId("execution-title").props.children).toBe("Squat");
    // Vue informations par défaut ; le glissé affiche le média, les informations restent en place.
    expect(layer()?.props.pointerEvents).toBe("none");
    await swipe();
    expect(layer()?.props.pointerEvents).toBe("auto");
    expect(screen.getByTestId("execution-series", { includeHiddenElements: true })).toBeTruthy();
    await press("execution-media-next");
    expect(screen.getByTestId("execution-media-pagination").props.accessibilityLabel).toBe("Média 2 sur 2");

    // Plein écran : cadre flottant alimenté par l'Exécution, commandes de la barre présentes.
    await press("execution-media-expand");
    const fullscreen = screen.getByTestId("execution-media-fullscreen");
    expect(within(fullscreen).getByTestId("execution-media-floating-name").props.children).toBe("Squat");
    expect(within(fullscreen).getByTestId("execution-media-floating-counters").props.children).toBe("Série 1/2");
    expect(within(fullscreen).getByTestId("execution-pause")).toBeTruthy();
    expect(within(fullscreen).getByTestId("execution-voice")).toBeTruthy();

    // L'Exécution continue pendant le plein écran : pause entre Séries du même exercice, média conservé.
    await at(24);
    expect(screen.getByTestId("execution-media-fullscreen")).toBeTruthy();

    // Fin de l'exercice : média et plein écran fermés, transition normale vers l'exercice suivant (sans média).
    await at(55);
    expect(screen.queryByTestId("execution-media-fullscreen")).toBeNull();
    expect(layer()).toBeNull();
    expect(screen.getByTestId("execution-title").props.children).toBe("Gainage");
  });
});
