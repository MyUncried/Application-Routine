import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Alert, BackHandler, type AlertButton } from "react-native";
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
 * D-683 (Hermann, 11/12/2026, « Synthèse : suppression d'une exécution ») : corbeille de l'écran de synthèse, alerte native « Supprimer
 * cette exécution ? Rien ne sera enregistré. » (Annuler / Supprimer) ; Supprimer : aucune donnée en base, Séance toujours « à faire »,
 * même sortie qu'après Enregistrer. Seules sorties : Enregistrer et Supprimer (retour système sans effet).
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
  // Lot 1 des programmes (T3, branche d'intégration) : le lancement revalide l'occurrence liée — routine r1, créneau du 01/12/2026.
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
  const recordStopReason = jest.fn(async (_executionId: string, _reason: string) => undefined);
  const programService = { painOptionFor, recordPainBefore, finalizeExecution, recordStopReason } as unknown as ProgramService;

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
  return { service, repository, advance, show, first, second, traces, painOptionFor, finalizeExecution, recordStopReason };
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

/** Alerte native interceptée : boutons de la dernière alerte. */
function alertSpy() {
  return jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
}
const lastButtons = (spy: ReturnType<typeof alertSpy>) => (spy.mock.calls.at(-1)?.[2] ?? []) as AlertButton[];

async function choose(spy: ReturnType<typeof alertSpy>, text: string) {
  await act(async () => {
    lastButtons(spy).find((button) => button.text === text)?.onPress?.();
    await new Promise((resolve) => setImmediate(resolve));
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 600));
  });
}

describe("D-683 — suppression d'une exécution depuis la synthèse", () => {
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

  async function reach(ctx: Awaited<ReturnType<typeof setup>>, state: "COMPLETED" | "PARTIAL" | "STOPPED") {
    await screen.findByTestId("before-session-FULL");
    await press("execution-start");
    if (state === "COMPLETED") await ctx.advance(20);
    else {
      await ctx.advance(12);
      if (state === "PARTIAL") await press("execution-next-command");
      else {
        await press("execution-pause");
        await press("execution-stop");
        // D-733 (31/12/2026) : fenêtre des raisons d'arrêt ; une tuile poursuit l'arrêt.
        if (screen.queryByTestId("execution-stop-reason-OTHER") !== null) await press("execution-stop-reason-OTHER");
      }
    }
    await settle();
    expect(screen.getByTestId(`end-session-${state}`)).toBeTruthy();
  }

  it.each(["COMPLETED", "PARTIAL", "STOPPED"] as const)("%s : alerte native, Supprimer — aucune trace en base, Séance « à faire », retour à l'Agenda", async (state) => {
    const ctx = await setup();
    const spy = alertSpy();
    const view = ctx.show(ctx.first, null, origin);
    await reach(ctx, state);
    expect(await ctx.traces()).toMatchObject({ executions: 1, links: 1 });
    await press("end-session-delete");
    expect(spy).toHaveBeenCalledWith("Supprimer cette exécution ? Rien ne sera enregistré.", undefined, expect.any(Array));
    expect(lastButtons(spy).map((button) => [button.text, button.style])).toEqual([
      ["Annuler", "cancel"],
      ["Supprimer", "destructive"],
    ]);
    await choose(spy, "Supprimer");
    // Rien n'est enregistré : ni Exécution (historique, statistiques, valeurs de référence), ni résultats, ni lien à l'occurrence.
    expect(await ctx.traces()).toEqual({ executions: 0, results: 0, links: 0, pain: 0 });
    expect(await ctx.repository.listForAgenda()).toEqual([]);
    expect(ctx.finalizeExecution).not.toHaveBeenCalled();
    // Séance lancée depuis l'Agenda (occurrence) : retour à l'Agenda.
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(mockDismissTo).not.toHaveBeenCalled();
    view.unmount();
    // Recette du 12/12/2026 : l'Exécution est libérée au démontage de l'écran.
    expect(ctx.service.current()).toBeNull();
  });

  // Recette du 11/12/2026 (r1112-synthese-suppression KO, Hermann : « Après Supprimer, un écran blanc avec retour et le nom de la séance
  // s'affiche […] revenir directement soit au catalogue de séance, soit à l'agenda en fonction de l'écran à partir duquel on a lancé la
  // séance ») : la synthèse reste affichée jusqu'à la sortie, puis retour à l'écran de départ. [Agenda au jour de l'exécution — remplacé.]
  it("lancée du Catalogue : synthèse affichée jusqu'à la sortie (aucun écran de préparation), puis retour au Catalogue", async () => {
    const ctx = await setup();
    const spy = alertSpy();
    const view = ctx.show(ctx.first);
    await reach(ctx, "COMPLETED");
    // Écran affiché au moment du retour : la synthèse, jamais l'écran de préparation de la séance.
    const shownAtBack: string[] = [];
    mockBack.mockImplementation(() => {
      shownAtBack.push(screen.queryByTestId("end-session-COMPLETED") !== null ? "synthèse" : screen.queryByTestId("before-session") !== null ? "préparation" : "autre");
    });
    await press("end-session-delete");
    await choose(spy, "Supprimer");
    expect((await ctx.traces()).executions).toBe(0);
    expect(shownAtBack).toEqual(["synthèse"]);
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(mockDismissTo).not.toHaveBeenCalled();
    // Recette du 12/12/2026 (v2 KO, écran blanc avec Retour et nom de la séance pendant la fermeture) : après le retour, tant que
    // l'écran est monté (fermeture de la modale), la synthèse reste affichée — jamais le cadre d'attente de l'écran d'exécution.
    await settle();
    expect(screen.getByTestId("end-session-COMPLETED")).toBeTruthy();
    expect(screen.queryByTestId("execution-screen")).toBeNull();
    expect(screen.queryByTestId("execution-back")).toBeNull();
    view.unmount();
    expect(ctx.service.current()).toBeNull();
  });

  it("Annuler : écran intact, ressenti gardé, rien de supprimé ; Enregistrer fonctionne ensuite", async () => {
    const ctx = await setup();
    const spy = alertSpy();
    const view = ctx.show(ctx.first, null, origin);
    await reach(ctx, "COMPLETED");
    await press("end-session-feeling-GOOD");
    await press("end-session-delete");
    await choose(spy, "Annuler");
    expect(screen.getByTestId("end-session-COMPLETED")).toBeTruthy();
    expect(screen.getByTestId("end-session-feeling-GOOD").props.accessibilityState).toMatchObject({ selected: true });
    expect(await ctx.traces()).toMatchObject({ executions: 1, links: 1 });
    expect(mockBack).not.toHaveBeenCalled();
    await press("end-session-save");
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 600));
    });
    expect(ctx.finalizeExecution).toHaveBeenCalledTimes(1);
    expect((await ctx.repository.findById("exec-1"))?.businessStatus).toBe("COMPLETED");
    view.unmount();
  });

  it("pas de sortie implicite : retour système sans effet sur la synthèse ; aucune croix de fermeture", async () => {
    // Écouteurs du retour système encore actifs (retirés au démontage de leur effet).
    const handlers = new Set<Parameters<typeof BackHandler.addEventListener>[1]>();
    jest.spyOn(BackHandler, "addEventListener").mockImplementation((_event, handler) => {
      handlers.add(handler);
      return { remove: () => void handlers.delete(handler) };
    });
    const ctx = await setup();
    const view = ctx.show(ctx.first, null, origin);
    await reach(ctx, "COMPLETED");
    expect(handlers.size).toBeGreaterThan(0);
    expect([...handlers].some((handler) => handler({} as Parameters<typeof handler>[0]) === true)).toBe(true);
    expect(screen.queryByTestId("end-session-close")).toBeNull();
    expect(mockBack).not.toHaveBeenCalled();
    view.unmount();
  });
});

/**
 * D-733, réponse de Hermann du 31/12/2026 (« une fenêtre de confirmation avec les choix proposés chacun dans une tuile, en gros, et avec un
 * symbole pour chacun ») : « Arrêter la séance » ouvre la fenêtre des raisons ; chaque tuile arrête la séance et enregistre la raison ;
 * « Continuer la séance » revient à la séance sans rien enregistrer.
 */
describe("D-733 — fenêtre d'arrêt : raisons en tuiles", () => {
  beforeEach(() => {
    const files = new Map<string, string>();
    setStartScreenBackendForTests({ read: () => files.get("f") ?? null, write: (content) => void files.set("f", content) });
  });
  afterEach(() => {
    setStartScreenBackendForTests();
    jest.restoreAllMocks();
  });

  async function pausedAfterStart(ctx: Awaited<ReturnType<typeof setup>>) {
    await screen.findByTestId("before-session-FULL");
    await press("execution-start");
    await ctx.advance(12);
    await press("execution-pause");
  }

  it("cinq tuiles dans l'ordre, chacune avec un symbole ; « Continuer la séance » : la séance n'est pas arrêtée, aucune raison", async () => {
    const ctx = await setup();
    const view = ctx.show(ctx.first, null, origin);
    await pausedAfterStart(ctx);
    await press("execution-stop");
    expect(screen.getByTestId("execution-stop-dialog")).toBeTruthy();
    expect(screen.getAllByTestId(/^execution-stop-reason-/).map((node) => node.props.testID)).toEqual([
      "execution-stop-reason-NO_TIME",
      "execution-stop-reason-PAIN",
      "execution-stop-reason-FATIGUE",
      "execution-stop-reason-TOO_HARD",
      "execution-stop-reason-OTHER",
    ]);
    expect(screen.getByTestId("execution-stop-reason-NO_TIME")).toHaveTextContent("Pas le temps");
    await press("execution-stop-continue");
    expect(screen.queryByTestId("end-session-STOPPED")).toBeNull();
    expect(ctx.service.current()?.state.status).not.toBe("FINISHED");
    expect(ctx.recordStopReason).not.toHaveBeenCalled();
    view.unmount();
  });

  it("une tuile arrête la séance et enregistre la raison avec l'Exécution arrêtée", async () => {
    const ctx = await setup();
    const view = ctx.show(ctx.first, null, origin);
    await pausedAfterStart(ctx);
    await press("execution-stop");
    await press("execution-stop-reason-FATIGUE");
    await settle();
    expect(screen.getByTestId("end-session-STOPPED")).toBeTruthy();
    expect(ctx.recordStopReason).toHaveBeenCalledWith("exec-1", "FATIGUE");
    view.unmount();
  });
});
