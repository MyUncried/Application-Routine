import { act, render, screen } from "@testing-library/react-native";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { createDefaultProfile } from "@/domain/preferences/Profile";
import { EVERY_TIME } from "@/domain/planning/Routine";
import type { StructuredSessionInput } from "@/domain/sessions/structuredInput";
import { PlanningService } from "@/features/planning/PlanningService";
import type { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import { ProgramService } from "@/features/programs/ProgramService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import { ProgramSheetScreen } from "@/features/programs/ProgramSheetScreen";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { noteDatabaseWrite, resetDatabaseWriteTrackingForTests, trackDatabaseWrites } from "@/shared/utils/writeVersion";
import { expectDisplayedInOneStep, recordDisplay } from "@/test-utils/displayInOneStep";

/**
 * Règle « Affichage en un temps » (demande de Hermann du 27/12/2026 : « Là aussi des problème d'affichage de la page. Ne peux tu pas
 * appliquer des principes d'affichage et des tests automatiques sur ce sujet ? »). Vidéo du 27/12/2026, 19:08 : « Modifier le
 * programme » s'affichait en trois temps — rangée de puces des phases seule, puis frise sans routine, puis routines.
 *
 * SQLite réelle (`node:sqlite`), services réels ; version des écritures suivie et notée à la main (`NodeSqliteDatabase` ne la tient
 * pas ; le brouillon, calculé dans une transaction annulée, n'écrit rien). Le calcul du brouillon est retenu, pour exhiber tout état
 * intermédiaire.
 */

jest.mock("expo-crypto", () => {
  let counter = 0;
  return { randomUUID: jest.fn(() => `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`) };
});
const focusEffects: (() => (() => void) | void)[] = [];
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return {
    ...actual,
    useRouter: () => ({ push: jest.fn(), back: jest.fn(), navigate: jest.fn(), canGoBack: () => true }),
    useNavigation: () => ({ setOptions: jest.fn() }),
    useFocusEffect: (effect: () => (() => void) | void) => {
      focusEffects.push(effect);
    },
  };
});
jest.mock("@/shared/ui/useReduceMotion", () => ({ useReduceMotion: () => true }));
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));

const NOW = new Date(2030, 7, 10, 12, 0);
let database: NodeSqliteDatabase;
let planning: PlanningService;
let programs: ProgramService;
let sessionService: SessionService;
let sessions: SqliteSessionRepository;
let ids = 0;
/** Requêtes SQL lues (budget). */
let queries = 0;

const profiles = { getProfile: async () => createDefaultProfile("profile-1", NOW.toISOString()) } as unknown as ProfileService;
const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;

const input = (name: string): StructuredSessionInput => ({
  name,
  labelId: null,
  initialCountdownSeconds: 10,
  finalPhaseSeconds: 5,
  structure: {
    elements: [{ kind: "CIRCUIT" as const, circuit: { id: `${name}-c`, repeatCount: 1, nature: "TOURS" as const, exercises: [{ id: `${name}-0`, type: "EXERCISE" as const, executionParameters: durationParameters(30), postActivityRecoverySeconds: 0, sourceMovementId: "mv-squat" }] } }],
    stopPoints: [],
  },
});

beforeEach(async () => {
  focusEffects.length = 0;
  resetDatabaseWriteTrackingForTests();
  trackDatabaseWrites();
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  await database.runAsync(
    `INSERT INTO movements (id, name, normalized_name, description, category_id, next_phase_id, created_at, updated_at)
     VALUES ('mv-squat', 'Squat', 'squat', NULL, 'cardio', 1, '2026-10-28T08:00:00.000Z', '2026-10-28T08:00:00.000Z')`,
  );
  await database.runAsync("INSERT INTO movement_body_zones (movement_id, body_zone_id) VALUES ('mv-squat', 'dos')");
  sessions = new SqliteSessionRepository(database);
  sessionService = new SessionService(sessions);
  planning = new PlanningService({ repository: new SqliteRoutineRepository(database), newId: () => `r-${++ids}`, now: () => NOW, occurrenceExecutions: async () => [] });
  programs = new ProgramService({ transaction: sqliteProgramTransaction(database), repository: new SqliteProgramRepository(database), planning, newId: () => `p-${++ids}`, now: () => NOW });
  queries = 0;
  for (const method of ["getFirstAsync", "getAllAsync", "runAsync"] as const) {
    const original = database[method].bind(database) as (...args: unknown[]) => Promise<unknown>;
    jest.spyOn(database, method).mockImplementation(((...args: unknown[]) => {
      queries += 1;
      return original(...args);
    }) as never);
  }
});

afterEach(() => {
  database.close();
  jest.restoreAllMocks();
  resetDatabaseWriteTrackingForTests();
});

/** Programme de deux mois, une routine rattachée, vue « frise au jour » mémorisée. */
async function world() {
  const session = await sessions.createStructured(input("Circuit Tabata"));
  const created = await programs.createProgram({ name: "Préparation renfo", objective: "", startDate: "2030-08-01", endDate: "2030-09-30", painTracking: false });
  if (created.status !== "SAVED") throw new Error(created.status);
  const routine = await planning.createRoutine({
    name: "Pont",
    startDate: "2030-08-12",
    time: "08:00",
    repetition: { unit: "DAY", every: 2, weekdays: [], end: { kind: "UNTIL", date: "2030-08-29" } },
    entries: [{ id: "e-1", sessionId: session.id, frequency: EVERY_TIME }],
    reminderMinutes: null,
    programId: created.program.id,
  });
  if (routine.status !== "SAVED") throw new Error(routine.status);
  await programs.setPlanView(created.program.id, "DAY");
  noteDatabaseWrite();
  return { programId: created.program.id, routineId: routine.routine.id };
}

/** Calcul du brouillon retenu jusqu'à `release` (`programs.draft` réel ensuite) ; `calls` compte les calculs. */
function holdDraft() {
  const original = programs.draft.bind(programs);
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const counter = { calls: 0 };
  jest.spyOn(programs, "draft").mockImplementation(((...args: Parameters<ProgramService["draft"]>) => {
    counter.calls += 1;
    return gate.then(() => original(...args));
  }) as ProgramService["draft"]);
  return { release: () => release(), counter };
}

/** Une tâche à la fois (`setImmediate`) : chaque réponse arrivée dans une tâche distincte donne son propre rendu. */
async function flush(rounds = 30) {
  for (let index = 0; index < rounds; index += 1)
    await act(async () => {
      await new Promise((resolve) => setImmediate(resolve));
    });
}

async function runFocus() {
  await act(async () => {
    for (const effect of focusEffects.splice(0)) effect();
  });
}

function mount(programId: string, display = recordDisplay()) {
  const view = render(
    display.wrap(
      <TestSafeAreaProvider>
        <ProfileServiceContext.Provider value={profiles}>
          <SessionServiceContext.Provider value={sessionService}>
            <ReferentialServiceContext.Provider value={referentials}>
              <ProgramServiceContext.Provider value={programs}>
                <ProgramSheetScreen params={{ programId }} />
              </ProgramServiceContext.Provider>
            </ReferentialServiceContext.Provider>
          </SessionServiceContext.Provider>
        </ProfileServiceContext.Provider>
      </TestSafeAreaProvider>,
    ),
  );
  return { view, display };
}

const finalMarkers = (routineId: string) => [
  { testID: "program-context" },
  { testID: "program-plan-layer" },
  { testID: "program-plan-view" },
  { testID: "program-plan-day" },
  { testID: `program-plan-routine-${routineId}` },
];

describe("Modifier le programme — affichage en un temps (vidéo du 27/12/2026, 19:08)", () => {
  it("cache froid : rien n'est affiché tant que le brouillon est retenu, puis frise, phases et routines ensemble", async () => {
    const { programId, routineId } = await world();
    const held = holdDraft();
    const { display } = mount(programId);
    await runFocus();
    await flush();
    // Programme, versions, vue et catalogue lus ; brouillon retenu : ni puces seules, ni frise sans routine.
    expect(screen.queryByTestId("program-context")).toBeNull();
    expect(screen.queryByTestId("program-phases")).toBeNull();
    expect(screen.queryByTestId("program-plan-layer")).toBeNull();
    held.release();
    await flush();
    expect(screen.getByTestId(`program-plan-routine-${routineId}`)).toBeTruthy();
    expectDisplayedInOneStep(display, { final: finalMarkers(routineId) });
  });

  it("cache chaud (même programme, aucune écriture) : complet dès le premier rendu, sans relire ni recalculer ; après une écriture : un seul temps", async () => {
    const { programId, routineId } = await world();
    const held = holdDraft();
    held.release();
    const first = mount(programId);
    await runFocus();
    await flush();
    expectDisplayedInOneStep(first.display, { final: finalMarkers(routineId) });
    const coldQueries = queries;
    const coldDrafts = held.counter.calls;
    first.view.unmount();
    // Effets de premier plan de l'écran démonté : oubliés (un écran démonté n'est plus au premier plan).
    focusEffects.length = 0;

    queries = 0;
    const second = mount(programId);
    expect(screen.getByTestId(`program-plan-routine-${routineId}`)).toBeTruthy();
    await runFocus();
    await flush();
    expectDisplayedInOneStep(second.display, { final: finalMarkers(routineId), warm: true });
    // Ni programme, ni vue, ni routines, ni catalogue relus ; brouillon de la même édition repris, pas recalculé.
    expect(held.counter.calls).toBe(coldDrafts);
    expect(queries).toBe(0);
    expect(coldQueries).toBeGreaterThan(0);
    second.view.unmount();
    focusEffects.length = 0;

    // Après une écriture : rien de gardé — attente, puis complet en une fois.
    noteDatabaseWrite();
    const third = mount(programId);
    expect(screen.queryByTestId("program-plan-layer")).toBeNull();
    await runFocus();
    await flush();
    expectDisplayedInOneStep(third.display, { final: finalMarkers(routineId) });
    expect(held.counter.calls).toBe(coldDrafts + 1);
  });
});
