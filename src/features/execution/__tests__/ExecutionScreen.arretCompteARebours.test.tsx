import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { createEmptyDraft, createExerciseDraft } from "@/domain/sessions/SessionDraft";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteCategoryRepository } from "@/infrastructure/database/repositories/SqliteCategoryRepository";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { EVERY_TIME } from "@/domain/planning/Routine";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { SqliteProfileRepository } from "@/infrastructure/database/repositories/SqliteProfileRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { ExecutionSignalAdapter } from "@/infrastructure/haptics/ExecutionSignalAdapter";
import { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import type { ProgramService } from "@/features/programs/ProgramService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import { SessionService } from "@/features/sessions/SessionService";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

import { parseChain, type ExecutionChain, type ExecutionOrigin } from "../executionChain";
import { ExecutionScreen } from "../ExecutionScreen";
import { ExecutionService } from "../ExecutionService";
import { ExecutionServiceContext } from "../ExecutionServiceContext";
import { setStartScreenBackendForTests, startScreenStore } from "../startScreenStore";

/**
 * Recette iPhone du 01/12/2026 (Hermann) : « Lorsqu'on arrête une séance pendant le compte à rebours initial :
 * - l'exécution de la séance ne doit pas être comptabilisée dans l'historique
 * - on ne doit pas atteindre l'écran de la séance terminée, mais on doit retourner à l'écran précédant le démarrage. »
 * Après le compte à rebours, l'Arrêt est inchangé (Exécution « Interrompue », écran « Séance arrêtée »).
 */

const mockBack = jest.fn();
const mockSetParams = jest.fn();
const mockDismissTo = jest.fn();
jest.mock("expo-router", () => ({
  useRouter: () => ({ back: mockBack, canGoBack: () => true, replace: jest.fn(), setParams: mockSetParams, push: jest.fn(), navigate: jest.fn(), dismissTo: mockDismissTo }),
  useFocusEffect: (effect: () => void | (() => void)) => jest.requireActual<typeof import("react")>("react").useEffect(effect, [effect]),
}));
jest.mock("expo-haptics", () => ({ impactAsync: jest.fn(() => Promise.resolve()), selectionAsync: jest.fn(() => Promise.resolve()), ImpactFeedbackStyle: { Light: "light", Medium: "medium", Heavy: "heavy" } }));
jest.mock("expo-crypto", () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  randomUUID: () => (require("node:crypto") as typeof import("node:crypto")).randomUUID(),
}));

const S = 1000;
const T0 = Date.UTC(2026, 11, 1, 8, 0, 0);

async function setup() {
  const database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  const sessionService = new SessionService(new SqliteSessionRepository(database), new SqliteCategoryRepository(database));
  const create = async (name: string) => {
    const created = await sessionService.createSession(
      withLocalMovements({
        ...createEmptyDraft(),
        name,
        initialCountdownSeconds: 10,
        finalPhaseSeconds: 0,
        exercises: [{ ...createExerciseDraft(`${name}-a`), name: `${name} A`, structuralPosition: "BEFORE_TOUR", executionParameters: durationParameters(5, 1, 0) }],
      }),
    );
    if (!created.ok) throw new Error(`seed failed: ${JSON.stringify(created.violations)}`);
    return created.value.id;
  };
  const first = await create("Alpha");
  const second = await create("Bravo");
  // Lot 1 des programmes (T3) : le lancement revalide l'occurrence liée — routine r1, créneau du 01/12/2026 à 8 h, deux séances.
  await new SqliteRoutineRepository(database).save({
    id: "r1",
    name: "R",
    startDate: "2026-12-01",
    time: "08:00",
    repetition: null,
    entries: [
      { id: "e1", sessionId: first, frequency: EVERY_TIME },
      { id: "e2", sessionId: second, frequency: EVERY_TIME },
    ],
    exclusions: [],
    reminderMinutes: null,
    createdAt: "t",
    updatedAt: "t",
  });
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
  let executions = 0;
  const repository = new SqliteExecutionRepository(database);
  const service = new ExecutionService({
    repository,
    clock,
    scheduler,
    newId: () => `exec-${++executions}`,
    loadSession: (sessionId) => sessionService.getSessionForConsultation(sessionId),
  });
  const profileService = new ProfileService(new SqliteProfileRepository(database));
  const value = { service, signals: new ExecutionSignalAdapter(), screenAwake: { keepAwake: () => undefined } };
  const painOptionFor = jest.fn(async () => false);
  // Douleur « avant » réellement écrite (table `execution_pain_readings`), pour vérifier qu'elle est effacée avec l'Exécution.
  const recordPainBefore = jest.fn(async (executionId: string, pain: number) => {
    await database.runAsync("INSERT INTO execution_pain_readings (execution_id, moment, value, recorded_at) VALUES (?, 'BEFORE', ?, ?)", [executionId, pain, new Date(clock.ms).toISOString()]);
  });
  const finalizeExecution = jest.fn(async (_feedback: unknown) => undefined);
  const programService = { painOptionFor, recordPainBefore, finalizeExecution } as unknown as ProgramService;

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <TestSafeAreaProvider>
        <ProfileServiceContext.Provider value={profileService}>
          <ProgramServiceContext.Provider value={programService}>
            <ExecutionServiceContext.Provider value={value}>{children}</ExecutionServiceContext.Provider>
          </ProgramServiceContext.Provider>
        </ProfileServiceContext.Provider>
      </TestSafeAreaProvider>
    );
  }

  async function advance(seconds: number) {
    const target = clock.ms + seconds * S;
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

  /** Traces d'Exécution en base : Exécutions, résultats, liens aux occurrences, douleur. */
  async function traces() {
    const count = async (table: string) => (await database.getFirstAsync<{ count: number }>(`SELECT COUNT(*) AS count FROM ${table}`))?.count ?? 0;
    return {
      executions: await count("executions"),
      results: await count("execution_results"),
      links: await count("occurrence_executions"),
      pain: await count("execution_pain_readings"),
    };
  }

  const show = (sessionId: string, chain: ExecutionChain | null = null, origin: ExecutionOrigin | null = null, chainPain: number | null = null) =>
    render(<ExecutionScreen key={`${sessionId}|${chain?.rank ?? 0}`} sessionId={sessionId} chain={chain} origin={origin} chainPain={chainPain} />, { wrapper: Wrapper });
  return { service, repository, advance, show, first, second, traces, painOptionFor, finalizeExecution };
}

async function press(testID: string) {
  await act(async () => {
    fireEvent.press(screen.getByTestId(testID));
    await new Promise((resolve) => setImmediate(resolve));
  });
}

async function settle() {
  await act(async () => {
    await new Promise((resolve) => setImmediate(resolve));
  });
}

const origin = { routineId: "r1", occurrenceKey: "2026-12-01T08:00" };

describe("Arrêt pendant le compte à rebours initial (recette iPhone du 01/12/2026)", () => {
  let files: Map<string, string>;
  beforeEach(() => {
    mockBack.mockClear();
    mockSetParams.mockClear();
    mockDismissTo.mockClear();
    files = new Map();
    setStartScreenBackendForTests({ read: () => files.get("f") ?? null, write: (content) => void files.set("f", content) });
  });
  afterEach(() => {
    setStartScreenBackendForTests();
    jest.restoreAllMocks();
  });

  // [Titre « … retour à l'écran « Avant la séance » » — remplacé le 02/12/2026.]
  it("écran « Avant la séance » affiché : aucune trace (Exécution, résultats, occurrence, douleur), pas d'écran de fin, retour à l'écran d'origine", async () => {
    const ctx = await setup();
    ctx.painOptionFor.mockResolvedValue(true);
    const view = ctx.show(ctx.first, null, origin);
    expect(await screen.findByTestId("before-session-FULL")).toBeTruthy();
    await press("before-session-pain-5");
    await press("execution-start");
    expect(ctx.service.current()?.executionId).toBe("exec-1");
    expect(await ctx.traces()).toMatchObject({ executions: 1, links: 1, pain: 1 });
    await ctx.advance(4);
    expect(ctx.service.project()?.phase).toBe("INITIAL_COUNTDOWN");
    await press("execution-pause");
    await press("execution-stop");
    // D-733 (31/12/2026) : fenêtre des raisons d'arrêt ; une tuile poursuit l'arrêt.
    if (screen.queryByTestId("execution-stop-reason-OTHER") !== null) await press("execution-stop-reason-OTHER");
    await settle();
    expect(screen.queryByTestId("end-session-STOPPED")).toBeNull();
    expect(screen.queryByTestId("execution-end-host")).toBeNull();
    expect(ctx.service.current()).toBeNull();
    expect(await ctx.traces()).toEqual({ executions: 0, results: 0, links: 0, pain: 0 });
    // Recette du 02/12/2026 (r37-arret-compte-a-rebours KO, Hermann : « Si je lance la séance depuis l’agenda, on doit retourner sur
    // l’agenda, si c’est depuis le catalogue, on doit retourner sur le catalogue. ») : retour à l’écran d’origine.
    // [Remplacé le 02/12/2026 : retour sur « before-session-FULL », mockBack non appelé, nouveau départ « exec-2 ».]
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(mockDismissTo).not.toHaveBeenCalled();
    expect(ctx.finalizeExecution).not.toHaveBeenCalled();
    view.unmount();
  });

  // [« l'écran revient quand même (cochée) » — remplacé le 02/12/2026 : retour à l'écran d'origine ; le choix reste enregistré.]
  it("case « Ne plus afficher cet écran » cochée à ce départ : retour à l'écran d'origine, aucune trace", async () => {
    const ctx = await setup();
    const view = ctx.show(ctx.first);
    await screen.findByTestId("before-session-FULL");
    await press("before-session-dismiss");
    await press("execution-start");
    await ctx.advance(2);
    await press("execution-pause");
    await press("execution-stop");
    // D-733 (31/12/2026) : fenêtre des raisons d'arrêt ; une tuile poursuit l'arrêt.
    if (screen.queryByTestId("execution-stop-reason-OTHER") !== null) await press("execution-stop-reason-OTHER");
    await settle();
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("end-session-STOPPED")).toBeNull();
    expect(ctx.service.current()).toBeNull();
    expect((await ctx.traces()).executions).toBe(0);
    view.unmount();
  });

  it("sans écran « Avant la séance » (départ automatique) : aucune trace, pas d'écran de fin, retour à l'écran d'origine", async () => {
    startScreenStore.setShowStartScreen(false);
    const ctx = await setup();
    const view = ctx.show(ctx.first);
    await screen.findByTestId("execution-running");
    await settle();
    expect(ctx.service.current()?.executionId).toBe("exec-1");
    await ctx.advance(3);
    await press("execution-pause");
    await press("execution-stop");
    // D-733 (31/12/2026) : fenêtre des raisons d'arrêt ; une tuile poursuit l'arrêt.
    if (screen.queryByTestId("execution-stop-reason-OTHER") !== null) await press("execution-stop-reason-OTHER");
    await settle();
    expect(screen.queryByTestId("end-session-STOPPED")).toBeNull();
    expect(ctx.service.current()).toBeNull();
    expect(await ctx.traces()).toEqual({ executions: 0, results: 0, links: 0, pain: 0 });
    // Séance lancée hors Agenda mais jamais commencée : retour à l'écran précédent, pas à l'Agenda.
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(mockDismissTo).not.toHaveBeenCalled();
    // Pas de nouveau départ automatique.
    expect(ctx.service.current()).toBeNull();
    view.unmount();
  });

  it("après le compte à rebours : inchangé — écran « Séance arrêtée », Exécution « Interrompue » conservée", async () => {
    const ctx = await setup();
    const view = ctx.show(ctx.first, null, origin);
    await screen.findByTestId("before-session-FULL");
    await press("execution-start");
    await ctx.advance(12);
    expect(ctx.service.project()?.phase).toBe("ACTIVITY");
    await press("execution-pause");
    await press("execution-stop");
    // D-733 (31/12/2026) : fenêtre des raisons d'arrêt ; une tuile poursuit l'arrêt.
    if (screen.queryByTestId("execution-stop-reason-OTHER") !== null) await press("execution-stop-reason-OTHER");
    expect(screen.getByTestId("end-session-STOPPED")).toBeTruthy();
    expect(screen.queryByTestId("before-session-FULL")).toBeNull();
    expect((await ctx.repository.findById("exec-1"))?.businessStatus).toBe("INTERRUPTED");
    expect(await ctx.traces()).toMatchObject({ executions: 1, links: 1 });
    view.unmount();
  });

  // [« retour à son écran « Avant la séance » » — remplacé le 02/12/2026 : retour à l'écran d'origine.]
  it("parcours : arrêt pendant le compte à rebours de la 2e séance — retour à l'écran d'origine ; la 1re séance reste enregistrée", async () => {
    const ctx = await setup();
    const chainIds = `${ctx.first},${ctx.second}`;
    let view = ctx.show(ctx.first, parseChain(ctx.first, chainIds, "1"), origin);
    await screen.findByTestId("before-session-FULL");
    await press("execution-start");
    await ctx.advance(20);
    expect(screen.getByTestId("end-session-COMPLETED")).toBeTruthy();
    await press("end-session-feeling-GOOD");
    await press("end-session-save");
    view.unmount();

    view = ctx.show(ctx.second, parseChain(ctx.second, chainIds, "2"), origin);
    expect(await screen.findByTestId("before-session-NEXT")).toBeTruthy();
    await press("execution-start");
    expect(ctx.service.current()?.executionId).toBe("exec-2");
    await ctx.advance(5);
    await press("execution-pause");
    await press("execution-stop");
    // D-733 (31/12/2026) : fenêtre des raisons d'arrêt ; une tuile poursuit l'arrêt.
    if (screen.queryByTestId("execution-stop-reason-OTHER") !== null) await press("execution-stop-reason-OTHER");
    await settle();
    expect(mockBack).toHaveBeenCalled();
    expect(screen.queryByTestId("end-session-STOPPED")).toBeNull();
    expect(await ctx.repository.findById("exec-2")).toBeNull();
    expect((await ctx.repository.findById("exec-1"))?.businessStatus).toBe("COMPLETED");
    expect(await ctx.traces()).toMatchObject({ executions: 1, links: 1 });
    view.unmount();
  });

  it("service : `discardBeforeStart` refusé une fois le compte à rebours écoulé (l'Arrêt habituel s'applique)", async () => {
    startScreenStore.setShowStartScreen(false);
    const ctx = await setup();
    const view = ctx.show(ctx.first);
    await screen.findByTestId("execution-running");
    await settle();
    await ctx.advance(11);
    let discarded = true;
    await act(async () => {
      discarded = await ctx.service.discardBeforeStart();
    });
    expect(discarded).toBe(false);
    expect(ctx.service.current()?.executionId).toBe("exec-1");
    expect((await ctx.traces()).executions).toBe(1);
    view.unmount();
  });
});
