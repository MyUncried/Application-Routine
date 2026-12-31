import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { AppState } from "react-native";

import { durationParameters, repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { StepResult } from "@/domain/execution/kernel";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import type { PlanningService } from "@/features/planning/PlanningService";
import { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import { ProgramService } from "@/features/programs/ProgramService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteExecutionFeedbackRepository } from "@/infrastructure/database/repositories/SqliteExecutionFeedbackRepository";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteProfileRepository } from "@/infrastructure/database/repositories/SqliteProfileRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { ExecutionSignalAdapter } from "@/infrastructure/haptics/ExecutionSignalAdapter";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

import { ExecutionScreen } from "../ExecutionScreen";
import { ExecutionService } from "../ExecutionService";
import { ExecutionServiceContext } from "../ExecutionServiceContext";

/**
 * Recette iPhone de Hermann du 01/12/2026, constat « h » : « sur la page de Séance terminée, seules les valeurs saisies manuellement
 * par l'utilisateur à la fin d'un exercice peuvent être modifiée, les autre ne sont affichées qu'en lecture. Les valeurs modifiées
 * sont à enregistrer en remplacement des valeurs initialement saisies. » — test KO « d578-repetitions » (For Time) : scénario 1, tour
 * validé par « + Tour » : valeur non modifiable ; scénario 2, tour arrêté, répétitions saisies dans la modale : valeur modifiable, et la
 * valeur modifiée est conservée (enregistrée à la place de la saisie). De bout en bout, base SQLite réelle.
 */
jest.mock("expo-router", () => ({
  useRouter: () => ({ back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn(), navigate: jest.fn(), dismissTo: jest.fn() }),
  useFocusEffect: (effect: () => void | (() => void)) => jest.requireActual<typeof import("react")>("react").useEffect(effect, [effect]),
}));
jest.mock("expo-haptics", () => ({ impactAsync: jest.fn(() => Promise.resolve()), selectionAsync: jest.fn(() => Promise.resolve()), ImpactFeedbackStyle: { Light: "light", Medium: "medium", Heavy: "heavy" } }));

const S = 1000;
const T0 = Date.UTC(2026, 11, 1, 8, 0, 0);

async function setup(shape: "EXERCISE" | "CIRCUIT" = "EXERCISE") {
  jest.spyOn(AppState, "addEventListener").mockImplementation((() => ({ remove: () => undefined })) as never);
  const database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  const forTime = { format: { key: "FOR_TIME", settings: {} } } as const;
  // For time d'un exercice (deux séries de 10, sans borne), puis un exercice en durée ; ou For time d'un circuit de deux tours
  // (10 squats, 8 pompes).
  const session = structuredSession(
    {
      elements:
        shape === "EXERCISE"
          ? [
              { kind: "EXERCISE", exercise: exerciseActivity("F", repetitionParameters(10, 2, 0), forTime) },
              { kind: "EXERCISE", exercise: exerciseActivity("B", durationParameters(30, 1, 0)) },
            ]
          : [
              {
                kind: "CIRCUIT",
                circuit: {
                  id: "c",
                  repeatCount: 2,
                  nature: "SERIES",
                  format: { key: "FOR_TIME", settings: { restBetweenRoundsSeconds: 0 } },
                  exercises: [exerciseActivity("squat", repetitionParameters(10, 1, 0), forTime), exerciseActivity("pompes", repetitionParameters(8, 1, 0), forTime)],
                },
              } as never,
            ],
      stopPoints: [],
    },
    { name: "For time" },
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
  const repository = new SqliteExecutionRepository(database);
  const service = new ExecutionService({ repository, clock, scheduler, newId: () => "exec-ft", loadSession: async () => session });
  const programService = new ProgramService({
    repository: new SqliteProgramRepository(database),
    feedback: new SqliteExecutionFeedbackRepository(database),
    planning: {} as PlanningService,
    newId: () => "x",
    now: () => new Date(clock.ms),
  });
  const profileService = new ProfileService(new SqliteProfileRepository(database));
  const value = { service, signals: new ExecutionSignalAdapter(), screenAwake: { keepAwake: () => undefined } };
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
  await act(async () => {
    await new Promise((resolve) => setImmediate(resolve));
  });
  const scope = async () => {
    const row = await database.getFirstAsync<{ payload_json: string }>("SELECT payload_json FROM execution_results WHERE execution_id = 'exec-ft' AND kind = 'SCOPE'");
    return row === null ? null : (JSON.parse(row.payload_json) as { partialRepetitions?: number | null; interruptedKey?: string | null });
  };
  const steps = async () =>
    (await database.getAllAsync<{ payload_json: string }>("SELECT payload_json FROM execution_results WHERE execution_id = 'exec-ft' AND kind = 'STEP' ORDER BY rowid"))
      .map((row) => JSON.parse(row.payload_json) as StepResult)
      .filter((step) => step.leafKind === "ACTIVITY");
  return { at, scope, steps, service, repository };
}

async function press(testID: string) {
  await act(async () => {
    fireEvent.press(screen.getByTestId(testID));
    await new Promise((resolve) => setImmediate(resolve));
  });
}

/** Tour 1 validé par « + Tour » ; tour 2 arrêté (Arrêt), 7 répétitions saisies dans la modale ; écran de fin. */
async function stoppedForTime(ctx: Awaited<ReturnType<typeof setup>>) {
  await press("execution-start");
  await ctx.at(10);
  await press("execution-plus-tour");
  await ctx.at(18);
  await press("execution-stop");
  // D-733 (31/12/2026) : fenêtre des raisons d'arrêt ; une tuile poursuit l'arrêt.
  if (screen.queryByTestId("execution-stop-reason-OTHER") !== null) await press("execution-stop-reason-OTHER");
  await press("execution-partial-value-7");
  await press("execution-partial-validate");
  expect(screen.getByTestId("end-session-STOPPED")).toBeTruthy();
}

describe("Séance terminée — valeurs saisies manuellement seules modifiables (recette du 01/12/2026, constat h, d578-repetitions)", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("scénario 1 : tour validé par « + Tour » — valeur affichée en lecture seule ; scénario 2 : tour arrêté — valeur saisie modifiable", async () => {
    const ctx = await setup();
    await stoppedForTime(ctx);
    // D-650 (réponse de Hermann du 07/12/2026 : « les retirer de la zone. ») : série 1 (tour validé) — plus de case en pointillés, case vide. [Avant : deux cases, la première `end-session-fixed-`
    // « 10 » non modifiable — remplacé le 07/12/2026.]
    // Demande de Hermann du 08/12/2026 : une ligne par valeur saisie (série 1 sans ligne) ; case du champ clavier partagé, valeur avec son
    // unité. [Avant : une case vide (`end-session-cell-empty-`) et un `TextInput` de valeur « 7 » — remplacé le 08/12/2026.]
    const keys = screen.getAllByTestId(/^end-session-row-/).map((node) => node.props.testID as string);
    expect(keys).toHaveLength(1);
    // Série 2 (tour arrêté, saisie de la modale) : champ modifiable avec la valeur saisie.
    const key = keys[0]!.replace("end-session-row-", "");
    expect(screen.getByTestId(`end-session-reps-${key}-value`).props.children).toBe("7 rép.");
    expect(screen.getByTestId(`end-session-reps-${key}-input`).props.keyboardType).toBe("number-pad");
  });

  it("scénario 2 : la valeur modifiée sur l'écran de fin remplace la saisie de la modale dans l'enregistrement", async () => {
    const ctx = await setup();
    await stoppedForTime(ctx);
    expect((await ctx.scope())?.partialRepetitions).toBe(7);
    // Seule la série saisie à la main a un champ.
    const inputs = screen.getAllByTestId(/^end-session-reps-.*-input$/);
    expect(inputs).toHaveLength(1);
    fireEvent(inputs[0]!, "focus");
    fireEvent.changeText(inputs[0]!, "5");
    await press("end-session-feeling-GOOD");
    await press("end-session-save");
    expect(screen.queryByTestId("end-session-save-error")).toBeNull();
    const scope = await ctx.scope();
    expect(scope?.partialRepetitions).toBe(5);
    // Une seule valeur par série : la série interrompue n'a pas de second champ ; la série validée garde sa valeur (10).
    expect((await ctx.steps()).map((step) => [step.series, step.completion, step.repetitionsDone])).toEqual([
      [1, "COMPLETED", 10],
      [2, "INTERRUPTED", undefined],
    ]);
  });

  it("circuit For time, Pause puis Arrêt (scénario 2 de Hermann) : la série validée reste en lecture seule ; la saisie modifiée est enregistrée à sa place", async () => {
    const ctx = await setup("CIRCUIT");
    await press("execution-start");
    await ctx.at(5);
    await press("execution-for-time-next"); // squats validés par « Suivant »
    await ctx.at(10);
    await act(async () => {
      await ctx.service.dispatch({ type: "PAUSE", reason: "USER" });
    });
    await press("execution-stop");
    // D-733 (31/12/2026) : fenêtre des raisons d'arrêt ; une tuile poursuit l'arrêt.
    if (screen.queryByTestId("execution-stop-reason-OTHER") !== null) await press("execution-stop-reason-OTHER");
    await press("execution-partial-value-7");
    await press("execution-partial-validate");
    // D-650 (réponse de Hermann du 07/12/2026 : « les retirer de la zone. ») : squats validés par « Suivant » sans saisie — pas de ligne. [Avant : `end-session-fixed-…/ex:squat#1` « 10 » —
    // remplacé le 07/12/2026.]
    expect(screen.queryByTestId("end-session-fixed-session/circuit:c#1/ex:squat#1")).toBeNull();
    expect(screen.queryByTestId("end-session-row-session/circuit:c#1/ex:squat#1")).toBeNull();
    expect(screen.getByTestId("end-session-reps-session/circuit:c#1/ex:pompes#1-value").props.children).toBe("7 rép.");
    const typed = screen.getByTestId("end-session-reps-session/circuit:c#1/ex:pompes#1-input");
    fireEvent(typed, "focus");
    fireEvent.changeText(typed, "5");
    await press("end-session-feeling-GOOD");
    await press("end-session-save");
    expect(screen.queryByTestId("end-session-save-error")).toBeNull();
    expect((await ctx.scope())?.partialRepetitions).toBe(5);
    expect((await ctx.steps()).map((step) => [step.exerciseId, step.repetitionsDone])).toEqual([
      ["squat", 10],
      ["pompes", undefined],
    ]);
  });
});
