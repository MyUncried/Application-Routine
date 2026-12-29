import { act, render, screen } from "@testing-library/react-native";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { ReactElement } from "react";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { EVERY_TIME, mondayOf, type RoutineDraft } from "@/domain/planning/Routine";
import type { AgendaExecution } from "@/domain/planning/occurrenceExecutions";
import type { Program } from "@/domain/programs/Program";
import type { StructuredSessionInput } from "@/domain/sessions/structuredInput";
import { CalendarWeekScreen } from "@/features/planning/CalendarWeekScreen";
import { JournalScreen } from "@/features/planning/JournalScreen";
import { PlanScreen } from "@/features/planning/PlanScreen";
import { setAgendaRoutineFilter } from "@/features/planning/agendaRoutineFilter";
import { PlanningService } from "@/features/planning/PlanningService";
import { PlanningServiceContext } from "@/features/planning/PlanningServiceContext";
import type { ProgramService } from "@/features/programs/ProgramService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { databaseWriteVersion, noteDatabaseWrite, resetDatabaseWriteTrackingForTests, trackDatabaseWrites } from "@/shared/utils/writeVersion";
import { expectDisplayedInOneStep, recordDisplay, type DisplayRecorder } from "@/test-utils/displayInOneStep";

/**
 * Décision de Hermann du 27/12/2026 (classe B). Question : « quand les données sont en mémoire, l'onglet s'affiche aussitôt, complet,
 * sans écran vide ; paliers et détails sont calculés avant l'affichage, et non ajoutés ensuite […] Je lance cette correction pour les
 * Routines, l'Historique, l'Agenda et le Plan ? » ; réponse : « oui ».
 *
 * Onglets remontés comme dans l'application (`app/(tabs)/calendar.tsx` rend un écran par onglet) : SQLite réelle (`node:sqlite`),
 * services réels, version des écritures suivie (`writeVersion`, notée à la main : `NodeSqliteDatabase` ne la tient pas). Paliers et
 * programmes servis par un double dont la réponse est retenue, pour vérifier que les cartes n'apparaissent jamais sans eux.
 */

const focusEffectHarness: { effect: (() => (() => void) | void) | null } = { effect: null };
jest.mock("expo-crypto", () => {
  let counter = 0;
  return { randomUUID: jest.fn(() => `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`) };
});
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return {
    ...actual,
    useFocusEffect: (effect: () => (() => void) | void) => {
      focusEffectHarness.effect = effect;
    },
    useRouter: () => ({ push: jest.fn(), back: jest.fn(), setParams: jest.fn() }),
    useLocalSearchParams: () => ({}),
  };
});

const MONDAY = mondayOf("2030-08-05");
const PROGRAM: Program = {
  id: "p-1",
  name: "Préparation renfo",
  objective: null,
  startDate: "2030-08-01",
  endDate: "2030-10-31",
  endFixed: false,
  painTracking: false,
  phaseTheme: "OCEAN",
  durationUnit: null,
  terminatedAt: null,
  createdAt: "2026-10-01T08:00:00.000Z",
  updatedAt: "2026-10-01T08:00:00.000Z",
} as Program;

let database: NodeSqliteDatabase;
let planning: PlanningService;
let sessionService: SessionService;
let sessions: SqliteSessionRepository;
let referentials: ReferentialService;
let ids = 0;
/** Exécutions « Hors planification » (Historique). */
let everything: AgendaExecution[] = [];

beforeEach(async () => {
  setAgendaRoutineFilter(null);
  everything = [];
  resetDatabaseWriteTrackingForTests();
  trackDatabaseWrites();
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  await database.runAsync(
    `INSERT INTO movements (id, name, normalized_name, description, category_id, next_phase_id, created_at, updated_at)
     VALUES ('mv-squat', 'Squat', 'squat', NULL, 'cardio', 1, '2026-10-28T08:00:00.000Z', '2026-10-28T08:00:00.000Z')`,
  );
  await database.runAsync("INSERT INTO movement_body_zones (movement_id, body_zone_id) VALUES ('mv-squat', 'dos')");
  await new SqliteProgramRepository(database).save(PROGRAM);
  sessions = new SqliteSessionRepository(database);
  sessionService = new SessionService(sessions);
  referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
  planning = new PlanningService({
    repository: new SqliteRoutineRepository(database),
    occurrenceExecutions: async () => [],
    executions: async () => everything,
    newId: () => `routine-${++ids}`,
    now: () => new Date(2030, 0, 1, 12, 0),
    writeVersion: databaseWriteVersion,
  });
});

afterEach(() => {
  database.close();
  resetDatabaseWriteTrackingForTests();
});

const input = (name: string): StructuredSessionInput => ({
  name,
  labelId: null,
  initialCountdownSeconds: 10,
  finalPhaseSeconds: 5,
  structure: {
    elements: [
      {
        kind: "CIRCUIT" as const,
        circuit: {
          id: `${name}-circuit`,
          repeatCount: 1,
          nature: "TOURS" as const,
          exercises: [{ id: `${name}-0`, type: "EXERCISE" as const, executionParameters: durationParameters(30), postActivityRecoverySeconds: 0, sourceMovementId: "mv-squat" }],
        },
      },
    ],
    stopPoints: [],
  },
});
const entry = (sessionId: string) => ({ id: `entry-${sessionId}`, sessionId, frequency: EVERY_TIME });
async function plan(draft: Partial<RoutineDraft> & Pick<RoutineDraft, "entries">) {
  const result = await planning.createRoutine({ name: "Planification", startDate: MONDAY, time: "08:00", repetition: null, programId: PROGRAM.id, ...draft });
  if (result.status !== "SAVED") throw new Error(result.status);
  noteDatabaseWrite();
  return result.routine;
}

async function flush() {
  await act(async () => {
    for (let index = 0; index < 20; index += 1) await new Promise((resolve) => setImmediate(resolve));
  });
}

/** Réponse retenue jusqu'à `release`. */
function held<T>(value: T) {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { wait: () => gate.then(() => value), release: () => release() };
}

/** Double des programmes : paliers (Agenda, Routines), bas de cartes et programmes ; chaque réponse attend `gate` s'il est donné. */
function programsDouble(gate?: { readonly wait: () => Promise<unknown> }) {
  const after = <T,>(value: T) => (gate === undefined ? Promise.resolve(value) : gate.wait().then(() => value));
  const calls = { slotLevelsFor: 0, summariesFor: 0, cardPrograms: 0, listPrograms: 0 };
  const service = {
    today: () => MONDAY,
    currentStamp: () => `${MONDAY}T09:00:00.000Z`,
    listPrograms: () => {
      calls.listPrograms += 1;
      return after([PROGRAM]);
    },
    cardPrograms: () => {
      calls.cardPrograms += 1;
      return after(new Map([[PROGRAM.id, { name: "Préparation renfo", startDate: MONDAY, endDate: "2030-10-31", phases: [{ name: "Charge 1", start: MONDAY, days: 14 }] }]]));
    },
    routineLevels: {
      slotLevelsFor: (routines: readonly { readonly id: string }[]) => {
        calls.slotLevelsFor += 1;
        return after(new Map(routines.map((item) => [item.id, { count: 3, slots: new Map([[`${MONDAY}T08:00`, { rank: 1, assignments: new Map() }]]) }])));
      },
      summariesFor: (routines: readonly { readonly id: string }[]) => {
        calls.summariesFor += 1;
        return after(new Map(routines.map((item) => [item.id, { count: 3, activeRank: 1, nature: "MANUAL" }])));
      },
    },
  } as unknown as ProgramService;
  return { service, calls };
}

/**
 * Règle « Affichage en un temps » (Hermann, 27/12/2026 : « Ne peux tu pas appliquer des principes d'affichage et des tests automatiques
 * sur ce sujet ? ») : `display` relève chaque rendu de l'onglet (outil commun `expectDisplayedInOneStep`).
 */
function mount(screenElement: ReactElement, programs: ProgramService, display?: DisplayRecorder) {
  const tree = (
    <TestSafeAreaProvider>
      <SessionServiceContext.Provider value={sessionService}>
        <ReferentialServiceContext.Provider value={referentials}>
          <PlanningServiceContext.Provider value={planning}>
            <ProgramServiceContext.Provider value={programs}>{screenElement}</ProgramServiceContext.Provider>
          </PlanningServiceContext.Provider>
        </ReferentialServiceContext.Provider>
      </SessionServiceContext.Provider>
    </TestSafeAreaProvider>
  );
  return render(display === undefined ? tree : display.wrap(tree));
}
async function focus() {
  await act(async () => {
    focusEffectHarness.effect?.();
  });
}
const ownText = (testID: string) => {
  const children = screen.getByTestId(testID).props.children as unknown;
  return ([] as unknown[]).concat(children).filter((part): part is string => typeof part === "string").join("");
};


/** Séance faite hors planification le lundi (carte de l'Historique). */
const free = (sessionId: string): AgendaExecution => ({
  executionId: "free-1",
  sessionId,
  sessionName: "Développé",
  startedAt: new Date(2030, 7, 5, 9, 0).toISOString(),
  endedAt: new Date(2030, 7, 5, 9, 5).toISOString(),
  businessStatus: "COMPLETED",
  link: null,
});

const agendaCard = (routineId: string) => `calendar-item-${routineId}|${MONDAY}T08:00-card`;

describe("Agenda et Historique — affichage immédiat et en un seul temps", () => {
  it("cache froid : cartes montrées seulement avec le palier et le bas de carte ; cache chaud : complet dès le premier rendu ; après une écriture : relecture", async () => {
    const created = await sessions.createStructured(input("Développé"));
    const routine = await plan({ entries: [entry(created.id)] });
    everything = [free(created.id)];
    const gate = held(null);
    const cold = programsDouble(gate);
    const coldDisplay = recordDisplay();
    const first = mount(<CalendarWeekScreen initialDay={MONDAY} />, cold.service, coldDisplay);
    await focus();
    await flush();
    // Créneaux et catalogue lus, paliers et programmes retenus : aucune carte partielle.
    expect(screen.queryByTestId(agendaCard(routine.id))).toBeNull();
    gate.release();
    await flush();
    const id = agendaCard(routine.id);
    expect(ownText(`${id}-footer-mention`)).toBe(" · Palier 1/3");
    expect(ownText(`${id}-footer-program`)).toBe("Préparation renfo › Charge 1");
    const agendaFinal = [{ testID: id }, { testID: `${id}-footer-mention` }, /Palier 1\/3/, "Préparation renfo › Charge 1"];
    expectDisplayedInOneStep(coldDisplay, { final: agendaFinal, within: "calendar-week-list" });
    first.unmount();

    // Cache chaud : remonté (changement d'onglet, même service des programmes), complet au premier rendu, avant toute lecture.
    const before = { ...cold.calls };
    const warmDisplay = recordDisplay();
    const second = mount(<CalendarWeekScreen initialDay={MONDAY} />, cold.service, warmDisplay);
    expect(ownText(`${id}-footer-mention`)).toBe(" · Palier 1/3");
    expect(ownText(`${id}-footer-program`)).toBe("Préparation renfo › Charge 1");
    // Relecture au focus comme avant : paliers et bas de carte repris (aucun nouveau calcul ni lecture des programmes).
    await focus();
    await flush();
    expect(ownText(`${id}-footer-mention`)).toBe(" · Palier 1/3");
    expect(cold.calls.slotLevelsFor).toBe(before.slotLevelsFor);
    expect(cold.calls.cardPrograms).toBe(before.cardPrograms);
    expectDisplayedInOneStep(warmDisplay, { final: agendaFinal, warm: true });
    second.unmount();

    // Historique : même affichage gardé (mêmes données), sa liste dès le premier rendu.
    const history = mount(<CalendarWeekScreen initialDay={MONDAY} list="history" />, cold.service);
    expect(screen.getByTestId(`calendar-section-${MONDAY}`)).toBeTruthy();
    history.unmount();

    // Après une écriture : pas d'affichage gardé ; relecture, puis complet en une fois.
    noteDatabaseWrite();
    const written = { ...cold.calls };
    mount(<CalendarWeekScreen initialDay={MONDAY} />, cold.service);
    expect(screen.queryByTestId(id)).toBeNull();
    await focus();
    await flush();
    expect(ownText(`${id}-footer-mention`)).toBe(" · Palier 1/3");
    expect(cold.calls.slotLevelsFor).toBe(written.slotLevelsFor + 1);
    expect(cold.calls.cardPrograms).toBe(written.cardPrograms + 1);
  });

  it("Historique, cache froid : liste montrée une fois paliers et bas de cartes lus", async () => {
    const created = await sessions.createStructured(input("Développé"));
    await plan({ entries: [entry(created.id)] });
    everything = [free(created.id)];
    const gate = held(null);
    mount(<CalendarWeekScreen initialDay={MONDAY} list="history" />, programsDouble(gate).service);
    await focus();
    await flush();
    expect(screen.queryByTestId(`calendar-section-${MONDAY}`)).toBeNull();
    gate.release();
    await flush();
    expect(screen.getByTestId(`calendar-section-${MONDAY}`)).toBeTruthy();
  });
});

describe("Routines (Journal) — affichage immédiat et en un seul temps", () => {
  it("cache froid : cartes, compteurs, groupe et palier ensemble ; cache chaud : complets dès le premier rendu ; après une écriture : relecture", async () => {
    const created = await sessions.createStructured(input("Course"));
    const routine = await plan({ entries: [entry(created.id)] });
    const gate = held(null);
    const coldDisplay = recordDisplay();
    const first = mount(<JournalScreen onChangeView={() => undefined} />, programsDouble(gate).service, coldDisplay);
    await focus();
    await flush();
    // Routines et catalogue lus, programmes et paliers retenus : ni carte ni compteur.
    expect(screen.queryByTestId(`journal-card-${routine.id}`)).toBeNull();
    // D-725 (29/12/2026) : nombre de routines dans la recherche (« Rechercher (N routines)… »). [Compteur « Actives N » — remplacé.]
    expect(screen.getByTestId("journal-search").props.placeholder).toBe("Rechercher");
    gate.release();
    await flush();
    const card = `journal-card-${routine.id}`;
    expect(screen.getByTestId(`${card}-level`)).toBeTruthy();
    expect(ownText(`${card}-exercises-label`)).toBe("Squat");
    expect(screen.getByTestId(`journal-group-${PROGRAM.id}`)).toBeTruthy();
    const active = screen.getByTestId("journal-search").props.placeholder as string;
    expect(active).toBe("Rechercher (1 routine)…");
    const journalFinal = [{ testID: card }, { testID: `${card}-level` }, { testID: `journal-group-${PROGRAM.id}` }, "Squat"];
    expectDisplayedInOneStep(coldDisplay, { final: journalFinal, within: "journal-list" });
    first.unmount();

    // Cache chaud : complet au premier rendu (compteurs, exercices, palier, groupe), avant toute lecture.
    const warm = programsDouble();
    const warmDisplay = recordDisplay();
    const second = mount(<JournalScreen onChangeView={() => undefined} />, warm.service, warmDisplay);
    expect(screen.getByTestId("journal-search").props.placeholder).toBe(active);
    expect(ownText(`${card}-exercises-label`)).toBe("Squat");
    expect(screen.getByTestId(`${card}-level`)).toBeTruthy();
    expect(screen.getByTestId(`journal-group-${PROGRAM.id}`)).toBeTruthy();
    expectDisplayedInOneStep(warmDisplay, { final: journalFinal, warm: true });
    second.unmount();

    // Après une écriture : relecture (aucun affichage gardé), puis complet en une fois.
    noteDatabaseWrite();
    mount(<JournalScreen onChangeView={() => undefined} />, programsDouble().service);
    expect(screen.queryByTestId(card)).toBeNull();
    await focus();
    await flush();
    expect(screen.getByTestId(`${card}-level`)).toBeTruthy();
  });
});

describe("Plan — affichage immédiat et en un seul temps", () => {
  it("cache froid : bandes et routines ensemble ; cache chaud : complet dès le premier rendu ; après une écriture : relecture", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    await plan({ entries: [entry(created.id)] });
    const gate = held(null);
    const coldDisplay = recordDisplay();
    const first = mount(<PlanScreen initialDay={MONDAY} />, programsDouble(gate).service, coldDisplay);
    await focus();
    await flush();
    expect(screen.queryByTestId(`plan-group-${PROGRAM.id}-label`)).toBeNull();
    expect(screen.queryByTestId("plan-week-empty")).toBeNull();
    gate.release();
    await flush();
    const label = ownText(`plan-group-${PROGRAM.id}-label`);
    expect(label).toContain("Préparation renfo");
    const names = screen.queryAllByTestId(/^plan-row-.+-name$/).length;
    expect(names).toBeGreaterThan(0);
    const planFinal = [{ testID: `plan-group-${PROGRAM.id}-label` }, { testID: /^plan-row-.+-name$/ }, /Préparation renfo/];
    expectDisplayedInOneStep(coldDisplay, { final: planFinal, within: "plan-grid", except: ["plan-header-zone"] });
    first.unmount();

    const warmDisplay = recordDisplay();
    const second = mount(<PlanScreen initialDay={MONDAY} />, programsDouble().service, warmDisplay);
    expect(ownText(`plan-group-${PROGRAM.id}-label`)).toBe(label);
    expect(screen.queryAllByTestId(/^plan-row-.+-name$/)).toHaveLength(names);
    expectDisplayedInOneStep(warmDisplay, { final: planFinal, warm: true });
    second.unmount();

    noteDatabaseWrite();
    mount(<PlanScreen initialDay={MONDAY} />, programsDouble().service);
    expect(screen.queryByTestId(`plan-group-${PROGRAM.id}-label`)).toBeNull();
    await focus();
    await flush();
    expect(ownText(`plan-group-${PROGRAM.id}-label`)).toBe(label);
  });
});
