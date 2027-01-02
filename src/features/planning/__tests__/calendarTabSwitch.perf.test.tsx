import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import { Profiler, type ReactNode } from "react";

import CalendarScreen from "../../../../app/(tabs)/calendar";
import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { addDays, EVERY_TIME, formatLocalDate, mondayOf, type LocalDate, type RoutineDraft, type Weekday } from "@/domain/planning/Routine";
import { deloadSetting } from "@/domain/programs/programFormats";
import { PROGRAM_END } from "@/domain/programs/programMilestones";
import { newProgramSetting } from "@/domain/programs/ProgramStructure";
import type { StructuredSessionInput } from "@/domain/sessions/structuredInput";
import { PlanningService } from "@/features/planning/PlanningService";
import { PlanningServiceContext } from "@/features/planning/PlanningServiceContext";
import { draftOf, matrixInput, startCycleSchema } from "@/features/programs/levelMatrixDraft";
import { ProgramService } from "@/features/programs/ProgramService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import { RoutineLevelService } from "@/features/programs/RoutineLevelService";
import { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import type { Database } from "@/infrastructure/database/Database";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { SqliteBodyZoneRepository } from "@/infrastructure/database/repositories/SqliteBodyZoneRepository";
import { SqliteCategoryRepository } from "@/infrastructure/database/repositories/SqliteCategoryRepository";
import { SqliteEquipmentRepository } from "@/infrastructure/database/repositories/SqliteEquipmentRepository";
import { SqliteExecutionFeedbackRepository } from "@/infrastructure/database/repositories/SqliteExecutionFeedbackRepository";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteLabelRepository } from "@/infrastructure/database/repositories/SqliteLabelRepository";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineLevelRepository, sqliteLevelTransaction } from "@/infrastructure/database/repositories/SqliteRoutineLevelRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { databaseWriteVersion, noteDatabaseWrite, resetDatabaseWriteTrackingForTests, trackDatabaseWrites } from "@/shared/utils/writeVersion";
import { expectDisplayedInOneStep, recordDisplay, type DisplayMarker, type DisplayRecorder } from "@/test-utils/displayInOneStep";

/**
 * Constat de Hermann du 27/12/2026 : « la performance n'est pas au rendez-vous, et il n'y a pas des milliers d'enregistrements... j'estime
 * à 0,8s la transition entre les écrans Routine, Historique, Agenda par exemple ». Banc de la bascule entre les onglets du Calendrier
 * (Routines · Historique · Agenda · Plan), tels qu'`app/(tabs)/calendar.tsx` les rend : base SQLite réelle (`node:sqlite`), services
 * branchés comme `SessionServiceProvider`, 30 routines (la moitié dans deux programmes en cycles, avec paliers), 20 séances, un historique
 * d'exécutions. Mesures : rendu React (Profiler, `actualDuration`), nombre de rendus, requêtes SQL par bascule, à froid (après une
 * écriture) et à chaud (rien d'écrit). Jest n'exerce ni la mise en page ni le montage natif : ordre de grandeur du travail JavaScript.
 */

jest.mock("expo-crypto", () => {
  let counter = 0;
  return { randomUUID: jest.fn(() => `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`) };
});
jest.mock("@/infrastructure/media/VideoPoster", () => ({ generateVideoPoster: jest.fn(async () => null) }));
const navigation = { addListener: () => () => undefined, isFocused: () => true };
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  const { useEffect } = jest.requireActual("react") as typeof import("react");
  return {
    ...actual,
    // Écran affiché : l'effet de focus joue au montage, comme dans l'application.
    useFocusEffect: (effect: () => (() => void) | void) => useEffect(effect, [effect]),
    useRouter: () => ({ push: jest.fn(), back: jest.fn(), setParams: jest.fn() }),
    useLocalSearchParams: () => ({}),
    useNavigation: () => navigation,
  };
});

/** Requêtes envoyées (toutes connexions) ; les écritures changent la version, comme `ExpoDatabase`. */
const stats = { queries: 0, byKind: new Map<string, number>() };
function counting(inner: Database): Database {
  const note = (sql: string) => {
    stats.queries += 1;
    const key = sql.replace(/\s+/g, " ").trim().slice(0, 70);
    stats.byKind.set(key, (stats.byKind.get(key) ?? 0) + 1);
  };
  return {
    execAsync: (s) => (note(s), inner.execAsync(s).finally(noteDatabaseWrite)),
    runAsync: (s, p) => (note(s), inner.runAsync(s, p).finally(noteDatabaseWrite)),
    getFirstAsync: (s, p) => (note(s), inner.getFirstAsync(s, p)),
    getAllAsync: <T,>(s: string, p?: Parameters<Database["getAllAsync"]>[1]) => (note(s), inner.getAllAsync<T>(s, p)),
    withExclusiveTransactionAsync: (task) => inner.withExclusiveTransactionAsync((tx) => task(counting(tx))),
  } as Database;
}

const TODAY: LocalDate = formatLocalDate(new Date());
const START: LocalDate = addDays(mondayOf(TODAY), -42);
const END: LocalDate = addDays(mondayOf(TODAY), 55);
const names = { load: (n: number) => `Charge ${n}`, deload: (n: number) => `Allégée ${n}` };
const setting = deloadSetting(newProgramSetting(28), 3, 3, names, (index) => `ph${index}`);
const LOADS = [setting.phases[0]!.id, setting.phases[2]!.id, setting.phases[4]!.id];
const ROUTINES = 30;
const SESSIONS = 20;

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
          repeatCount: 3,
          nature: "TOURS" as const,
          exercises: [0, 1, 2].map((index) => ({
            id: `${name}-${index}`,
            type: "EXERCISE" as const,
            executionParameters: durationParameters(30 + index * 10),
            postActivityRecoverySeconds: 15,
            sourceMovementId: "mv-squat",
          })),
        },
      },
    ],
    stopPoints: [],
  },
});

type World = Awaited<ReturnType<typeof world>>;
async function world() {
  const raw = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(raw);
  await raw.runAsync(
    `INSERT INTO movements (id, name, normalized_name, description, category_id, next_phase_id, created_at, updated_at)
     VALUES ('mv-squat', 'Squat', 'squat', NULL, 'cardio', 1, '2026-10-28T08:00:00.000Z', '2026-10-28T08:00:00.000Z')`,
  );
  await raw.runAsync("INSERT INTO movement_body_zones (movement_id, body_zone_id) VALUES ('mv-squat', 'dos')");
  const database = counting(raw);
  let ids = 0;
  // Préparation datée du début des routines (créneaux passés écrits comme dans l'application), puis heure réelle.
  let clock = () => new Date(`${START}T00:00:00`);
  const newId = () => `id-${String(++ids).padStart(5, "0")}`;
  const sessionRepository = new SqliteSessionRepository(database);
  const sessionService = new SessionService(sessionRepository, new SqliteCategoryRepository(database), newId);
  const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(database);
  const routineRepository = new SqliteRoutineRepository(database);
  const programRepository = new SqliteProgramRepository(database);
  const movementRepository = new SqliteMovementRepository(database);
  const executions = new SqliteExecutionRepository(database);
  const planning = new PlanningService({
    repository: routineRepository,
    occurrenceExecutions: () => occurrenceExecutions.list(),
    executions: () => executions.listForAgenda(),
    executionSnapshots: (list) => executions.snapshotsFor(list),
    executionResults: (id) => executions.listResults(id),
    writeVersion: databaseWriteVersion,
    reminders: { refresh: async () => undefined, ensurePermission: async () => true, isPermitted: async () => true },
    newId,
    now: () => clock(),
  });
  const levels = new RoutineLevelService({
    levels: new SqliteRoutineLevelRepository(database),
    transaction: sqliteLevelTransaction(database),
    routine: (id) => routineRepository.get(id),
    calendarVersions: (id) => programRepository.calendarVersions(id),
    calendarVersionsMany: (list) => programRepository.calendarVersionsMany(list),
    occurrenceExecutions: () => occurrenceExecutions.list(),
    loadSession: (id) => sessionService.getSessionForConsultation(id),
    programName: async (id) => (await programRepository.get(id))?.name ?? null,
    movement: (id) => movementRepository.findById(id),
    movementFamily: (id) => movementRepository.listGroup(id),
  });
  const programs = new ProgramService({
    repository: programRepository,
    levels,
    feedback: new SqliteExecutionFeedbackRepository(database),
    planning,
    sessionNames: async () => new Map((await sessionService.listCatalogueSessionHeads()).map((record) => [record.id, record.name])),
    archivedSessionIds: async () => new Set((await sessionService.listCatalogueSessionHeads()).filter((record) => record.status === "ARCHIVED").map((record) => record.id)),
    transaction: sqliteProgramTransaction(database),
    newId,
    now: () => clock(),
  });
  const referentials = new ReferentialService(
    new SqliteCategoryRepository(database),
    new SqliteBodyZoneRepository(database),
    new SqliteLabelRepository(database),
    new SqliteEquipmentRepository(database),
    movementRepository,
  );

  // Séances, programmes en cycles, routines (la moitié dans les programmes, avec paliers), historique d'exécutions.
  const sessionIds: string[] = [];
  for (let index = 0; index < SESSIONS; index += 1) sessionIds.push((await sessionRepository.createStructured(input(`Séance ${index}`))).id);
  const programIds: string[] = [];
  for (const name of ["Prépa", "Force"]) {
    const saved = await programs.commitEdit({
      programId: null,
      draft: { name, objective: "", startDate: START, endDate: END, painTracking: false, endFixed: false },
      attach: [],
      adjust: false,
      fingerprint: null,
      setting,
    });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    programIds.push(saved.program.id);
  }
  const weekdays: Weekday[][] = [[1, 4], [2, 5], [3, 6], [1, 3, 5]];
  for (let index = 0; index < ROUTINES; index += 1) {
    const programId = index % 2 === 0 ? programIds[(index / 2) % 2]! : null;
    const draft: RoutineDraft = {
      name: `R${index}`,
      startDate: START,
      time: `${String(7 + (index % 12)).padStart(2, "0")}:00`,
      repetition: { unit: "WEEK", every: 1, weekdays: weekdays[index % weekdays.length]!, end: { kind: "UNTIL", date: END } },
      entries: [{ id: `e-${index}`, sessionId: sessionIds[index % SESSIONS]!, frequency: EVERY_TIME }],
      reminderMinutes: null,
      programId,
      ...(programId === null ? {} : { deload: [{ from: START, mode: 50 as const }], endMilestone: PROGRAM_END }),
    };
    const created = await planning.createRoutine(draft);
    if (created.status !== "SAVED") throw new Error(created.status);
    if (programId !== null) {
      const editor = await levels.editor(created.routine.id, START);
      if (editor === null) throw new Error("editor");
      const references = new Map(editor.sessions[0]!.parameters.filter((p) => p.parameterKey !== "MOVEMENT").map((p) => [p.elementId, p.reference] as const));
      await levels.saveMatrix(created.routine.id, matrixInput(startCycleSchema(draftOf(editor, START), newId, LOADS, references)), clock().toISOString());
    }
    // Historique : séances faites sur les trois semaines passées.
    const days = weekdays[index % weekdays.length]!;
    for (let week = 1; week <= 3; week += 1) {
      for (const weekday of days) {
        const date = addDays(mondayOf(TODAY), -7 * week + (weekday - 1));
        const key = `${date}T${draft.time}`;
        const id = `x-${index}-${key}`;
        const startedAt = new Date(`${key}:00`).toISOString();
        await raw.runAsync(
          `INSERT INTO executions (id, origin, session_id, snapshot_json, snapshot_version, plan_version, engine_version, status, business_status, checkpoint_json, checkpoint_revision, started_at, ended_at, last_saved_at, clock_wall_ms)
           VALUES (?, 'SESSION', ?, '{"name":"Séance"}', 1, 1, 1, 'FINISHED', 'COMPLETED', '{}', 1, ?, ?, 't', 0)`,
          [id, sessionIds[index % SESSIONS]!, startedAt, startedAt],
        );
        await raw.runAsync("INSERT INTO occurrence_executions (execution_id, routine_id, occurrence_key, session_rank) VALUES (?, ?, ?, 1)", [id, created.routine.id, key]);
      }
    }
  }
  clock = () => new Date();
  noteDatabaseWrite();
  return { raw, planning, programs, sessionService, referentials };
}

type Sample = { commits: number; renderMs: number; first: number };
const sample: Sample = { commits: 0, renderMs: 0, first: 0 };
function profiled(children: ReactNode) {
  return (
    <Profiler
      id="calendar"
      onRender={(_id, _phase, actualDuration) => {
        if (sample.commits === 0) sample.first = actualDuration;
        sample.commits += 1;
        sample.renderMs += actualDuration;
      }}
    >
      {children}
    </Profiler>
  );
}
function reset() {
  sample.commits = 0;
  sample.renderMs = 0;
  sample.first = 0;
  stats.queries = 0;
  stats.byKind.clear();
}
async function settle() {
  await act(async () => {
    for (let index = 0; index < 40; index += 1) await new Promise((resolve) => setImmediate(resolve));
  });
}

function mount(w: World, display?: DisplayRecorder) {
  const tree = (
    <TestSafeAreaProvider>
      <SessionServiceContext.Provider value={w.sessionService}>
        <ReferentialServiceContext.Provider value={w.referentials}>
          <PlanningServiceContext.Provider value={w.planning}>
            <ProgramServiceContext.Provider value={w.programs}>{profiled(<CalendarScreen />)}</ProgramServiceContext.Provider>
          </PlanningServiceContext.Provider>
        </ReferentialServiceContext.Provider>
      </SessionServiceContext.Provider>
    </TestSafeAreaProvider>
  );
  return render(display === undefined ? tree : display.wrap(tree));
}

type Tab = "day" | "history" | "week" | "plan";
const LABEL: Record<Tab, string> = { day: "Routines", history: "Historique", week: "Agenda", plan: "Plan" };
/** Ordre cité par Hermann : Routines, Historique, Agenda (puis Plan). */
const ORDER: readonly Tab[] = ["day", "history", "week", "plan"];
type Measure = { readonly first: number; readonly renderMs: number; readonly commits: number; readonly queries: number; readonly wallMs: number };

async function switchTo(tab: Tab): Promise<Measure> {
  reset();
  const start = performance.now();
  fireEvent.press(screen.getByTestId(`calendar-view-row-${tab}`));
  await settle();
  return { first: sample.first, renderMs: sample.renderMs, commits: sample.commits, queries: stats.queries, wallMs: performance.now() - start };
}

/**
 * Règle « Affichage en un temps » : contenu de l'onglet ouvert (région `within`) complet dès son premier rendu — cartes, paliers, bas de
 * cartes, groupes, bandes du Plan.
 */
const CONTENT: Record<Tab, { readonly within: string; readonly except?: readonly string[]; readonly final: readonly DisplayMarker[] }> = {
  day: { within: "journal-list", final: [{ testID: /^journal-card-.+-level$/ }, { testID: /^journal-group-.+-name$/ }, "Squat"] },
  history: { within: "calendar-week-list", final: [{ testID: /^calendar-section-/ }, /Palier \d+\/\d+/] },
  week: { within: "calendar-week-list", final: [{ testID: /^calendar-item-.+-card$/ }, /Palier \d+\/\d+/, /(Prépa|Force) › / ] },
  plan: { within: "plan-grid", except: ["plan-header-zone"], final: [{ testID: /^plan-group-.+-label$/ }, { testID: /^plan-row-.+-name$/ }] },
};
/** Rendus relevés à partir de `from` (la bascule seule). */
function since(display: DisplayRecorder, from: number): DisplayRecorder {
  return { wrap: display.wrap, frames: display.frames.slice(from), framesWithin: (testID, except) => display.framesWithin(testID, except).slice(from) };
}

/**
 * Budget de requêtes d'une bascule après une écriture (règle 17) : lectures groupées, indépendantes du nombre de routines et de séances
 * (Routines 29, Plan 22, Agenda et Historique 45 au banc). Sans écriture : aucune.
 */
const COLD_BUDGET = 50;

let w: World;
beforeAll(async () => {
  resetDatabaseWriteTrackingForTests();
  trackDatabaseWrites();
  w = await world();
}, 60000);
afterAll(() => {
  w?.raw.close();
  resetDatabaseWriteTrackingForTests();
});

describe("Calendrier — bascule entre les onglets (constat de Hermann du 27/12/2026)", () => {
  it("sans écriture : aucune requête, onglet complet dès son premier rendu", async () => {
    const display = recordDisplay();
    const view = mount(w, display);
    await settle();
    // Première visite de chaque onglet (lectures depuis l'ouverture), puis deux tours sans écriture.
    for (const tab of ORDER) await switchTo(tab);
    for (let round = 0; round < 2; round += 1)
      for (const tab of ORDER) {
        const from = display.frames.length;
        const measured = await switchTo(tab);
        expect({ tab: LABEL[tab], queries: measured.queries, byKind: [...stats.byKind.keys()] }).toEqual({ tab: LABEL[tab], queries: 0, byKind: [] });
        expectDisplayedInOneStep(since(display, from), { ...CONTENT[tab], warm: true });
      }
    view.unmount();
  }, 120000);

  it("après une écriture : relu en lectures groupées, puis affiché en une fois", async () => {
    const display = recordDisplay();
    const view = mount(w, display);
    await settle();
    for (const tab of ["day", "history", "plan", "week"] as const) {
      noteDatabaseWrite();
      const from = display.frames.length;
      const measured = await switchTo(tab);
      expect({ tab: LABEL[tab], read: measured.queries > 0, withinBudget: measured.queries <= COLD_BUDGET }).toEqual({ tab: LABEL[tab], read: true, withinBudget: true });
      expectDisplayedInOneStep(since(display, from), CONTENT[tab]);
    }
    view.unmount();
  }, 120000);

  /**
   * Décision de Hermann du 27/12/2026 (« Les onglets déjà ouverts restent en mémoire (retour presque immédiat, mais chacun garde sa recherche,
   * ses filtres, sa position et ses cartes dépliées) ? » — « ok ») : l'onglet revisité est le même écran (liste non remontée), sa recherche
   * est conservée, et le retour sans écriture ne relit rien.
   */
  it("onglet revisité : pas remonté, recherche conservée, aucune requête sans écriture", async () => {
    const view = mount(w);
    await settle();
    await switchTo("day");
    const list = screen.getByTestId("journal-list");
    fireEvent.changeText(screen.getByTestId("journal-search"), "R1");
    await settle();
    await switchTo("week");
    expect(screen.queryByTestId("journal-list")).toBeNull();
    const back = await switchTo("day");
    expect(screen.getByTestId("journal-list")).toBe(list);
    expect(screen.getByTestId("journal-search").props.value).toBe("R1");
    expect(back.queries).toBe(0);
    view.unmount();
  }, 120000);

  it("séances des paliers lues en une lecture groupée : mêmes séances qu'une à une", async () => {
    const ids = (await w.sessionService.listCatalogueSessions()).map((record) => record.id).slice(0, 5);
    const one = new Map(await Promise.all(ids.map(async (id) => [id, await w.sessionService.getSessionForConsultation(id)] as const)));
    reset();
    const grouped = await w.sessionService.getSessionsForConsultation([...ids, "inconnue", ids[0]!]);
    expect(stats.queries).toBeLessThanOrEqual(14);
    expect(new Map(ids.map((id) => [id, grouped.get(id) ?? null]))).toEqual(one);
    expect(grouped.has("inconnue")).toBe(false);
  });

  /**
   * Banc (affiché, sans seuil de durée) : médiane de cinq bascules par onglet. Rendu React (`actualDuration`) du premier rendu de l'onglet et
   * de tous ses rendus, nombre de rendus, requêtes, durée totale jusqu'au calme. Jest : ordre de grandeur du travail JavaScript seulement.
   */
  it("banc : rendu et requêtes par bascule, à froid et à chaud", async () => {
    const view = mount(w);
    await settle();
    const median = (values: readonly number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]!;
    const summary = (list: readonly Measure[]): Measure => ({
      first: median(list.map((m) => m.first)),
      renderMs: median(list.map((m) => m.renderMs)),
      commits: median(list.map((m) => m.commits)),
      queries: median(list.map((m) => m.queries)),
      wallMs: median(list.map((m) => m.wallMs)),
    });
    const cold = new Map<Tab, Measure[]>();
    const warm = new Map<Tab, Measure[]>();
    for (let round = 0; round < 6; round += 1) {
      // À froid : chaque onglet ouvert juste après une écriture ; à chaud : un tour sans écriture (chaque onglet déjà vu à cette
      // version), puis le tour mesuré.
      for (const tab of ["day", "history", "plan", "week"] as const) {
        noteDatabaseWrite();
        const m = await switchTo(tab);
        if (round > 0) cold.set(tab, [...(cold.get(tab) ?? []), m]);
      }
      for (const tab of ORDER) await switchTo(tab);
      for (const tab of ORDER) {
        const m = await switchTo(tab);
        if (round > 0) warm.set(tab, [...(warm.get(tab) ?? []), m]);
      }
    }
    const line = (tab: Tab, phase: string, m: Measure) =>
      `| ${LABEL[tab]} | ${phase} | ${m.first.toFixed(0)} | ${m.renderMs.toFixed(0)} | ${m.commits} | ${m.queries} | ${m.wallMs.toFixed(0)} |`;
    process.stdout.write(
      [
        `\n=== Bascule entre onglets du Calendrier (${ROUTINES} routines, ${SESSIONS} séances, médiane de 5)`,
        "| Onglet | Cache | 1er rendu (ms) | Rendus (ms) | Rendus | Requêtes | Jusqu'au calme (ms) |",
        ...ORDER.map((tab) => line(tab, "froid", summary(cold.get(tab)!))),
        ...ORDER.map((tab) => line(tab, "chaud", summary(warm.get(tab)!))),
        "",
      ].join("\n"),
    );
    view.unmount();
    expect(warm.size).toBe(4);
  }, 240000);
});
