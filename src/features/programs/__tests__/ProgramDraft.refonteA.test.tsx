import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { Button as SwiftUIButton, Image as SwiftUIImage, Menu } from "@expo/ui/swift-ui";
import { useState } from "react";
import { Alert, View } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { deloadSetting } from "@/domain/programs/programFormats";
import { newProgramSetting } from "@/domain/programs/ProgramStructure";
import type { StructuredSessionInput } from "@/domain/sessions/structuredInput";
import { PlanningScreen } from "@/features/planning/PlanningScreen";
import { PlanningService } from "@/features/planning/PlanningService";
import { PlanningServiceContext } from "@/features/planning/PlanningServiceContext";
import { ProgramService } from "@/features/programs/ProgramService";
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
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { ProgramSheetScreen } from "@/features/programs/ProgramSheetScreen";
import { createDefaultProfile } from "@/domain/preferences/Profile";
import type { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";

import { ProgramPlan } from "@/features/programs/ProgramPlan";
import { RoutineLevelsSheet } from "@/features/programs/RoutineLevelsSheet";
import { RoutineLevelService, type LevelMatrixInput } from "@/features/programs/RoutineLevelService";
import { programDraftStructure, routineLevelsDraft, setPendingRoutineLevels } from "@/features/programs/programSheetRelay";
import { addSchemaLevel, draftOf, matrixInput, setPassValue, startCycleSchema } from "@/features/programs/levelMatrixDraft";
import { SqliteRoutineLevelRepository, sqliteLevelTransaction } from "@/infrastructure/database/repositories/SqliteRoutineLevelRepository";
import { EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import { PROGRAM_END } from "@/domain/programs/programMilestones";
import { resetDatabaseWriteTrackingForTests, trackDatabaseWrites } from "@/shared/utils/writeVersion";

/**
 * D-711 (registre ch. 07 ; Hermann, 20/12/2026 ; Figma « P-Planifier une séance — Format en lignes, Semaines allégées ») : création d'une
 * routine depuis la vue Plan d'un programme « Cycles avec allègement » — Début « Début de Charge 1 », Pendant et Jusqu'au « Fin du
 * programme », grisés et non modifiables ; phrase grise sous le cadre Répétition ; ligne « Semaines allégées » (menu natif, −50 % par
 * défaut) ; paliers créés d'office. Jest n'exerce ni le menu SwiftUI réel ni la mise en page : vérification sur iPhone nécessaire.
 */

const mockBack = jest.fn();
jest.mock("expo-crypto", () => {
  let counter = 0;
  return { randomUUID: jest.fn(() => `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`) };
});
const mockPush = jest.fn();
const focusEffects: (() => (() => void) | void)[] = [];
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return {
    ...actual,
    useRouter: () => ({ push: mockPush, back: mockBack, navigate: jest.fn(), canGoBack: () => true }),
    useNavigation: () => ({ setOptions: jest.fn() }),
    useFocusEffect: (effect: () => (() => void) | void) => {
      focusEffects.push(effect);
    },
  };
});
jest.mock("@/shared/ui/useReduceMotion", () => ({ useReduceMotion: () => true }));
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));

const START = "2030-08-05"; // lundi
const names = { load: (n: number) => `Charge ${n}`, deload: (n: number) => `Allégée ${n}` };
const setting = deloadSetting(newProgramSetting(28), 3, 3, names, (index) => `ph${index}`);

let database: NodeSqliteDatabase;
let dbFile = "";
let planning: PlanningService;
let sessions: SqliteSessionRepository;
let ids = 0;

beforeEach(async () => {
  mockBack.mockClear();
  // Connexion dédiée aux transactions, comme sur l'iPhone (le brouillon y est calculé).
  dbFile = join(mkdtempSync(join(tmpdir(), "kodjo-brouillon-")), "kodjo.db");
  database = NodeSqliteDatabase.openFileWithDedicatedTransactions(dbFile);
  await migrateDatabase(database);
  await database.runAsync(
    `INSERT INTO movements (id, name, normalized_name, description, category_id, next_phase_id, created_at, updated_at)
     VALUES ('mv-squat', 'Squat', 'squat', NULL, 'cardio', 1, '2026-10-28T08:00:00.000Z', '2026-10-28T08:00:00.000Z')`,
  );
  await database.runAsync("INSERT INTO movement_body_zones (movement_id, body_zone_id) VALUES ('mv-squat', 'dos')");
  sessions = new SqliteSessionRepository(database);
  planning = new PlanningService({
    repository: new SqliteRoutineRepository(database),
    reminders: { refresh: async () => undefined, ensurePermission: async () => true, isPermitted: async () => true, permissionStatus: async () => "granted" as const },
    newId: () => `routine-${String(++ids).padStart(4, "0")}`,
    now: () => new Date(2030, 0, 1),
  });
  jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation((...args: unknown[]) => {
    (args[0] as (x: number, y: number, width: number, height: number) => void)(100, 300, 40, 32);
  });
});

afterEach(() => {
  database.close();
  jest.restoreAllMocks();
});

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

async function flush() {
  await act(async () => {
    for (let index = 0; index < 20; index += 1) await new Promise((resolve) => setImmediate(resolve));
  });
}


const profiles = { getProfile: async () => createDefaultProfile("profile-1", "2030-01-01T00:00:00.000Z") } as unknown as ProfileService;

async function runFocus() {
  await act(async () => {
    for (const effect of focusEffects.splice(0)) effect();
  });
  await flush();
}

/**
 * Refonte A (Hermann, 26/12/2026) : un seul objet « brouillon du programme », calculé par la même logique que l'enregistrement ; tous les
 * lecteurs de l'écran le lisent. Écrans réels (programme, planification) ; la fenêtre Paliers est remplacée par ce que sa coche dépose
 * (`setPendingRoutineLevels`), comme depuis la planification. Rien n'est écrit avant « Enregistrer ».
 */
const CLOCK = new Date(2030, 7, 10, 12, 0);

function services() {
  const routines = new SqliteRoutineRepository(database);
  const programRepository = new SqliteProgramRepository(database);
  const levels = new RoutineLevelService({
    levels: new SqliteRoutineLevelRepository(database),
    transaction: sqliteLevelTransaction(database),
    routine: (id) => routines.get(id),
    calendarVersions: (id) => programRepository.calendarVersions(id),
    occurrenceExecutions: async () => [],
    loadSession: (sessionId) => new SessionService(sessions).getSessionForConsultation(sessionId),
  });
  const programs = new ProgramService({ transaction: sqliteProgramTransaction(database), repository: programRepository, planning, levels, newId: () => `prog-${++ids}`, now: () => CLOCK });
  return { programs, levels };
}

async function mount(programs: ProgramService, programId: string | null, sessionId: string) {
  const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
  let open: ((params: Record<string, string> | null) => void) | null = null;
  let openLevels: ((routineId: string | null) => void) | null = null;
  // D-727 : « Ajouter des paliers » de la carte ouvre la fenêtre Paliers en création (`create=1`).
  let setCreate: ((create: boolean) => void) | null = null;
  mockCloseLevels = () => openLevels?.(null);
  const levelService = programs.routineLevels!;
  function Stack() {
    const [planningParams, setPlanningParams] = useState<Record<string, string> | null>(null);
    const [levelsRoutineId, setLevelsRoutineId] = useState<string | null>(null);
    const [create, setCreateState] = useState(false);
    open = setPlanningParams;
    openLevels = setLevelsRoutineId;
    setCreate = setCreateState;
    return (
      <>
        <ProgramSheetScreen params={programId === null ? { format: "FREE" } : { programId }} />
        {planningParams !== null ? <PlanningScreen params={planningParams} /> : null}
        {levelsRoutineId !== null ? (
          <RoutineLevelsSheet service={levelService} routineId={levelsRoutineId} today={programs.today()} now={() => programs.currentStamp()} newId={() => programs.nextId()} onClose={() => openLevels?.(null)} create={create} />
        ) : null}
      </>
    );
  }
  mockPush.mockImplementation((route: unknown) => {
    const target = route as { pathname: string; params: Record<string, string> };
    if (target.pathname === "/planning") act(() => open!({ ...target.params, sessionId }));
    if (target.pathname === "/routine-levels")
      act(() => {
        setCreate!(target.params.create === "1");
        openLevels!(target.params.routineId!);
      });
  });
  mockBack.mockImplementation(() => open?.(null));
  render(
    <TestSafeAreaProvider>
      <ProfileServiceContext.Provider value={profiles}>
        <SessionServiceContext.Provider value={new SessionService(sessions)}>
          <ReferentialServiceContext.Provider value={referentials}>
            <PlanningServiceContext.Provider value={planning}>
              <ProgramServiceContext.Provider value={programs}>
                <Stack />
              </ProgramServiceContext.Provider>
            </PlanningServiceContext.Provider>
          </ReferentialServiceContext.Provider>
        </SessionServiceContext.Provider>
      </ProfileServiceContext.Provider>
    </TestSafeAreaProvider>,
  );
  await flush();
  await runFocus();
}

let mockCloseLevels: () => void = () => undefined;

const saveButton = () => screen.getByLabelText("Enregistrer le programme", { includeHiddenElements: true });
const planProps = () => screen.UNSAFE_getByType(ProgramPlan).props as { readonly levelStarts: ReadonlyMap<string, readonly { rank: number; date: string }[]>; readonly model: { readonly routines: readonly { routineId: string; marks: readonly { day: string }[] }[] } };

function openRoutine(routineId: string) {
  const day = screen.queryByTestId("program-plan-view-DAY");
  if (day !== null) fireEvent.press(day);
  // Routine déjà sélectionnée (carte affichée) : la toucher de nouveau la désélectionnerait.
  if (screen.queryByTestId("program-routine-card-swipe-card") === null) fireEvent.press(screen.getByTestId(`program-plan-routine-${routineId}`));
  fireEvent.press(screen.getByTestId("program-routine-card-planning")); // D-727 : la ligne Planification ouvre la planification.
}

/** Planification ouverte : « Paliers », coche de la fenêtre Paliers (matrice déposée), retour, coche de la planification. */
async function validateLevels(routineId: string, matrix: LevelMatrixInput) {
  await flush();
  fireEvent.press(screen.getByTestId("planning-levels"));
  await flush();
  // Ce que la coche de la fenêtre Paliers dépose ; la fenêtre est ensuite fermée.
  setPendingRoutineLevels(routineId, matrix);
  act(() => mockCloseLevels());
  await runFocus();
  fireEvent.press(screen.getByTestId("screen-header-validate"));
  await flush();
  await runFocus();
}

/** Vraie fenêtre Paliers ouverte depuis la planification : `count` paliers ajoutés, « Après N séances », coche ; puis coche de la planification. */
async function validateRealLevels(count: number) {
  await flush();
  fireEvent.press(screen.getByTestId("planning-levels"));
  await flush();
  // Un paramètre suivi (la coche l'exige) : premier élément de la séance, son premier paramètre coché.
  fireEvent.press(screen.getByTestId("routine-levels-add-parameter"));
  fireEvent.press(screen.getAllByTestId(/^tracked-element-/)[0]!);
  const parameter = screen.getAllByTestId(/^tracked-parameter-/)[0]!;
  if (parameter.props.accessibilityState?.checked !== true) fireEvent.press(parameter);
  fireEvent.press(screen.getAllByTestId("screen-header-validate").at(-1)!);
  for (let index = 0; index < count; index += 1) fireEvent.press(screen.getByTestId("routine-levels-add-level"));
  const sessionsChoice = screen.UNSAFE_getAllByType(SwiftUIButton).find((node) => node.props.testID === "routine-levels-nature-SESSIONS");
  if (sessionsChoice !== undefined) act(() => sessionsChoice.props.onPress());
  await act(async () => {
    fireEvent.press(screen.getAllByTestId("screen-header-validate").at(-1)!);
  });
  await flush();
  await runFocus();
  fireEvent.press(screen.getAllByTestId("screen-header-validate").at(-1)!);
  await flush();
  await runFocus();
}

const dailyDraft = (programId: string, sessionId: string, startDate: string, until: string): RoutineDraft => ({
  name: "Gainage",
  startDate,
  time: "08:00",
  repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: until } },
  entries: [{ id: "e-1", sessionId, frequency: EVERY_TIME }],
  reminderMinutes: null,
  programId,
});

describe("D-727 — ligne Paliers de la carte de la routine (accès direct, brouillon du programme)", () => {
  it("sans palier : « Choisir les paramètres », « Valider » puis la matrice dans la même feuille ; sa coche valide dans le brouillon — « Enregistrer » écrit les paliers, rien avant", async () => {
    const { programs, levels } = services();
    const saved = await programs.createProgram({ name: "Libre", objective: "", startDate: "2030-08-12", endDate: "2030-09-29", painTracking: false });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const session = await sessions.createStructured(input("Gainage"));
    const routine = await planning.createRoutine(dailyDraft(saved.program.id, session.id, "2030-08-12", "2030-09-29"));
    if (routine.status !== "SAVED") throw new Error(routine.status);
    const routineId = routine.routine.id;
    await mount(programs, saved.program.id, session.id);
    const day = screen.queryByTestId("program-plan-view-DAY");
    if (day !== null) fireEvent.press(day);
    fireEvent.press(screen.getByTestId(`program-plan-routine-${routineId}`));
    expect(screen.getByTestId("program-routine-card-levels-add")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-routine-card-levels"));
    await flush();
    // Pas d'écran de planification : la fenêtre Paliers s'ouvre directement, sur « Choisir les paramètres ».
    expect(screen.queryByTestId("planning-levels")).toBeNull();
    expect(screen.getByTestId("routine-levels-choose")).toBeTruthy();
    expect(screen.getByTestId("routine-levels-choose-validate").props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(screen.getAllByTestId(/^tracked-parameter-/)[0]!);
    fireEvent.press(screen.getByTestId("routine-levels-choose-validate"));
    expect(screen.queryByTestId("routine-levels-choose")).toBeNull();
    expect(screen.getByTestId("routine-levels-sheet")).toBeTruthy();
    fireEvent.press(screen.getByTestId("routine-levels-add-level"));
    await act(async () => {
      fireEvent.press(screen.getAllByTestId("screen-header-validate").at(-1)!);
    });
    await flush();
    await runFocus();
    // D-716 : validés dans le brouillon du programme — « Enregistrer » actif, la carte montre les paliers, rien n'est écrit.
    expect(screen.queryByTestId("routine-levels-sheet")).toBeNull();
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
    expect(screen.queryByTestId("program-routine-card-levels-add")).toBeNull();
    expect(screen.getByTestId("program-routine-card-levels-current")).toBeTruthy();
    expect((await levels.summary(routineId, "2030-08-10"))?.count ?? 0).toBe(0);
    await act(async () => {
      fireEvent.press(saveButton());
    });
    await flush();
    expect((await levels.summary(routineId, "2030-08-10"))?.count).toBeGreaterThan(0);
    // Routine inchangée (paliers seuls) : elle n'est pas réécrite.
    expect((await planning.getRoutine(routineId))?.updatedAt).toBe(routine.routine.updatedAt);
  });

  it("avec paliers : la ligne Paliers ouvre directement la matrice", async () => {
    const { programs } = services();
    const saved = await programs.createProgram({ name: "Libre", objective: "", startDate: "2030-08-12", endDate: "2030-09-29", painTracking: false });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const session = await sessions.createStructured(input("Gainage"));
    const routine = await planning.createRoutine(dailyDraft(saved.program.id, session.id, "2030-08-12", "2030-09-29"));
    if (routine.status !== "SAVED") throw new Error(routine.status);
    const routineId = routine.routine.id;
    await mount(programs, saved.program.id, session.id);
    openRoutine(routineId);
    const level = (position: number) => ({ id: `l${position}`, routineId, position, name: null, passValue: position === 1 ? 0 : 3, passUnit: "SESSION" as const });
    await validateLevels(routineId, { levels: [level(1), level(2)], parameters: [], values: new Map(), nature: "SESSIONS" });
    mockPush.mockClear();
    fireEvent.press(screen.getByTestId("program-routine-card-levels"));
    await flush();
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/routine-levels", params: { routineId } });
    expect(screen.queryByTestId("routine-levels-choose")).toBeNull();
    expect(screen.getByTestId("routine-levels-sheet")).toBeTruthy();
  });
});

describe("Refonte A — brouillon du programme", () => {
  it("constat 1, fenêtre Paliers réelle : programme libre, routine enregistrée — « Enregistrer » apparaît et la frise montre les paliers", async () => {
    const { programs, levels } = services();
    const saved = await programs.createProgram({ name: "Libre", objective: "", startDate: "2030-08-12", endDate: "2030-09-29", painTracking: false });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const session = await sessions.createStructured(input("Gainage"));
    const routine = await planning.createRoutine(dailyDraft(saved.program.id, session.id, "2030-08-12", "2030-09-29"));
    if (routine.status !== "SAVED") throw new Error(routine.status);
    const routineId = routine.routine.id;
    await mount(programs, saved.program.id, session.id);
    openRoutine(routineId);
    await validateRealLevels(2);
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
    expect((planProps().levelStarts.get(routineId) ?? []).length).toBeGreaterThan(1);
    expect((await levels.summary(routineId, "2030-08-10"))?.count ?? 0).toBe(0);
  });

  it("constat 2, fenêtre Paliers réelle : programme en cycles — chaque cycle montre tous les paliers du schéma", async () => {
    const { programs } = services();
    const saved = await programs.commitEdit({
      programId: null,
      draft: { name: "Force", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false },
      attach: [],
      adjust: false,
      fingerprint: null,
      setting,
    });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const session = await sessions.createStructured(input("Force"));
    const routine = await planning.createRoutine({
      ...dailyDraft(saved.program.id, session.id, START, "2030-11-02"),
      repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2030-11-02" } },
      endMilestone: PROGRAM_END,
    });
    if (routine.status !== "SAVED") throw new Error(routine.status);
    const routineId = routine.routine.id;
    await mount(programs, saved.program.id, session.id);
    openRoutine(routineId);
    await validateRealLevels(2);
    const ranks = (planProps().levelStarts.get(routineId) ?? []).map((start) => start.rank);
    expect(ranks.filter((rank) => rank === 1)).toHaveLength(3);
    expect(ranks.filter((rank) => rank === 2)).toHaveLength(3);
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
  });

  it("Hermann, 27/12/2026 : programme en cycles — paliers d'une routine existante, puis jours et paliers d'une autre routine existante : « Enregistrer » reste affiché", async () => {
    const { programs } = services();
    const saved = await programs.commitEdit({
      programId: null,
      draft: { name: "Force", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false },
      attach: [],
      adjust: false,
      fingerprint: null,
      setting,
    });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const session = await sessions.createStructured(input("Force"));
    const routine = await planning.createRoutine({
      ...dailyDraft(saved.program.id, session.id, START, "2030-11-02"),
      repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2030-11-02" } },
      endMilestone: PROGRAM_END,
    });
    if (routine.status !== "SAVED") throw new Error(routine.status);
    const other = await planning.createRoutine({
      ...dailyDraft(saved.program.id, session.id, START, "2030-11-02"),
      name: "Mobilité",
      entries: [{ id: "e-2", sessionId: session.id, frequency: EVERY_TIME }],
      repetition: { unit: "WEEK", every: 1, weekdays: [2, 5], end: { kind: "UNTIL", date: "2030-11-02" } },
      endMilestone: PROGRAM_END,
    });
    if (other.status !== "SAVED") throw new Error(other.status);
    await mount(programs, saved.program.id, session.id);
    openRoutine(routine.routine.id);
    await validateRealLevels(2);
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
    // Autre routine existante : jours de la planification modifiés, paliers créés, coches.
    openRoutine(other.routine.id);
    await flush();
    fireEvent.press(screen.getByTestId("planning-weekday-3"));
    await validateRealLevels(2);
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
  });

  it("Hermann, 27/12/2026 : création d'un programme libre, nouvelle séance planifiée avec paliers — « Enregistrer » affiché", async () => {
    const { programs } = services();
    const session = await sessions.createStructured(input("Gainage"));
    await mount(programs, null, session.id);
    fireEvent.changeText(screen.getByTestId("program-format-name"), "Genou");
    fireEvent.press(screen.getByTestId("program-format-header-validate"));
    await flush();
    await runFocus();
    fireEvent.press(screen.getByTestId("program-floating-create"));
    fireEvent.press(screen.getByTestId("program-plan"));
    await flush();
    // Répétition « Programmée » (la ligne « Paliers » n'existe qu'avec une répétition, D-715).
    if (screen.getByTestId("planning-repetition-row").props.accessibilityState?.expanded !== true) fireEvent.press(screen.getByTestId("planning-repetition-row"));
    const picker = screen.getByTestId("planning-repetition-segmented").findAll((node) => typeof node.type === "string" && typeof node.props.onSelectionChange === "function")[0]!;
    fireEvent(picker, "selectionChange", { nativeEvent: { selection: "ON" } });
    await validateRealLevels(2);
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
  });

  it("constat 1 : programme libre, seuls les paliers d'une routine enregistrée changent — « Enregistrer » apparaît, la frise et la carte les montrent, rien n'est écrit", async () => {
    const { programs, levels } = services();
    const saved = await programs.createProgram({ name: "Libre", objective: "", startDate: "2030-08-12", endDate: "2030-09-29", painTracking: false });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const session = await sessions.createStructured(input("Gainage"));
    const routine = await planning.createRoutine(dailyDraft(saved.program.id, session.id, "2030-08-12", "2030-09-29"));
    if (routine.status !== "SAVED") throw new Error(routine.status);
    const routineId = routine.routine.id;
    await mount(programs, saved.program.id, session.id);
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: true });
    openRoutine(routineId);
    const level = (position: number) => ({ id: `l${position}`, routineId, position, name: null, passValue: position === 1 ? 0 : 3, passUnit: "SESSION" as const });
    await validateLevels(routineId, { levels: [level(1), level(2)], parameters: [], values: new Map(), nature: "SESSIONS" });
    // Bouton « Enregistrer » : le brouillon diffère de l'état enregistré.
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
    // Frise des paliers : P1 et P2.
    expect((planProps().levelStarts.get(routineId) ?? []).map((start) => start.rank)).toEqual([1, 2]);
    // Synthèse des paliers (carte de la routine).
    expect(within(screen.getByTestId("program-routine-card-levels")).getByText("Paramètres de référence")).toBeTruthy(); // Hermann, 29/12/2026 : avant le premier palier. [« 2 paliers » — remplacé.]
    // Rien n'est écrit avant « Enregistrer ».
    expect((await levels.summary(routineId, "2030-08-10"))?.count ?? 0).toBe(0);
    fireEvent.press(saveButton());
    await flush();
    expect((await levels.summary(routineId, "2030-08-10"))?.count).toBe(2);
  });

  it("constat 2 : programme en cycles — la frise montre tous les paliers du schéma dans chaque cycle, avant l'enregistrement", async () => {
    const { programs, levels } = services();
    const saved = await programs.commitEdit({
      programId: null,
      draft: { name: "Force", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false },
      attach: [],
      adjust: false,
      fingerprint: null,
      setting,
    });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const session = await sessions.createStructured(input("Force"));
    const routine = await planning.createRoutine({
      ...dailyDraft(saved.program.id, session.id, START, "2030-11-02"),
      repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2030-11-02" } },
      endMilestone: PROGRAM_END,
    });
    if (routine.status !== "SAVED") throw new Error(routine.status);
    const routineId = routine.routine.id;
    await levels.createCycleLevels(routineId, CLOCK.toISOString());
    const editor = await levels.editor(routineId, "2030-08-10");
    if (editor === null) throw new Error("editor");
    let next = addSchemaLevel(draftOf(editor, "2030-08-10"), () => `n-${++ids}`, null);
    next = setPassValue(next, next.levels[1]!.id, 2, "SESSION");
    await mount(programs, saved.program.id, session.id);
    openRoutine(routineId);
    await validateLevels(routineId, matrixInput(next));
    const ranks = (planProps().levelStarts.get(routineId) ?? []).map((start) => start.rank);
    expect(ranks.filter((rank) => rank === 1)).toHaveLength(3);
    expect(ranks.filter((rank) => rank === 2)).toHaveLength(3);
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
  });

  it("état « modifié » : planification validée sans changement — brouillon identique à l'état enregistré, « Enregistrer » grisé ; frise des séances inchangée", async () => {
    const { programs } = services();
    const saved = await programs.createProgram({ name: "Libre", objective: "", startDate: "2030-08-12", endDate: "2030-09-29", painTracking: false });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const session = await sessions.createStructured(input("Gainage"));
    const routine = await planning.createRoutine(dailyDraft(saved.program.id, session.id, "2030-08-12", "2030-08-18"));
    if (routine.status !== "SAVED") throw new Error(routine.status);
    const routineId = routine.routine.id;
    await mount(programs, saved.program.id, session.id);
    const marks = () => planProps().model.routines.find((item) => item.routineId === routineId)?.marks.length ?? 0;
    expect(marks()).toBe(7);
    openRoutine(routineId);
    await flush();
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    await runFocus();
    // Rien ne change : le brouillon est identique à l'état enregistré — « Enregistrer » reste grisé (même état « modifié » que la croix).
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: true });
    expect(marks()).toBe(7);
    expect(screen.getByTestId("program-routine-card-planning")).toBeTruthy();
  });

  it("recette du 27/12/2026, n°776 : trois cycles, un palier par cycle, cycle inséré entre le Cycle 1 et le Cycle 2 — carte, fenêtre Paliers et enregistrement", async () => {
    const { programs, levels } = services();
    const saved = await programs.commitEdit({
      programId: null,
      draft: { name: "Force", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false },
      attach: [],
      adjust: false,
      fingerprint: null,
      setting,
    });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const session = await sessions.createStructured(input("Force"));
    const routine = await planning.createRoutine({
      ...dailyDraft(saved.program.id, session.id, START, "2030-11-02"),
      repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2030-11-02" } },
      endMilestone: PROGRAM_END,
    });
    if (routine.status !== "SAVED") throw new Error(routine.status);
    const routineId = routine.routine.id;
    const editor = await levels.editor(routineId, "2030-08-10");
    if (editor === null) throw new Error("editor");
    const loads = setting.phases.filter((phase) => phase.cycle === "LOAD").map((phase) => phase.id);
    await levels.saveMatrix(routineId, matrixInput(startCycleSchema(draftOf(editor, "2030-08-10"), () => `n-${++ids}`, loads, new Map())), CLOCK.toISOString());
    expect((await levels.summary(routineId, "2030-08-10"))?.count).toBe(3);
    await mount(programs, saved.program.id, session.id);
    openRoutine(routineId);
    await flush();
    act(() => mockBack());
    await runFocus();
    const plan = screen.UNSAFE_getByType(ProgramPlan).props as { readonly dayPhases?: { readonly onAddAfter: (id: string) => void } };
    act(() => plan.dayPhases!.onAddAfter(loads[0]!));
    await flush();
    // D-727 : la carte montre le palier en cours (le nombre de paliers, 4, est vérifié dans le brouillon ci-dessous).
    expect(String(screen.getByTestId("program-routine-card-levels-current").props.children)).toBe("Palier 1 en cours");
    const read = programDraftStructure(saved.program.id)?.read;
    const shown = await read!((scope) => scope.levelService!.editor(routineId, "2030-08-10"));
    expect(shown?.cycleLoadIds).toHaveLength(4);
    expect(shown?.view.state.levels.map((level) => shown.cycleLoadIds!.indexOf(level.startPhaseId!))).toEqual([0, 1, 2, 3]);
    // Fenêtre Paliers réelle, ouverte depuis la planification de la routine : une colonne par cycle, « Cycle 1 » à « Cycle 4 ».
    openRoutine(routineId);
    await flush();
    fireEvent.press(screen.getByTestId("planning-levels"));
    await flush();
    const band = within(screen.getByTestId("levels-cycle-band"));
    expect(band.getAllByText(/^(Cycle|C)\s?\d$/).map((node) => String(node.props.children))).toEqual(["Cycle 1", "Cycle 2", "Cycle 3", "Cycle 4"]);
    act(() => mockCloseLevels());
    await runFocus();
    act(() => mockBack());
    await runFocus();
    await act(async () => {
      fireEvent.press(saveButton());
    });
    await flush();
    const state = await new SqliteRoutineLevelRepository(database).load(routineId);
    expect(state.levels.map((level) => level.startPhaseId)).toEqual([loads[0], shown!.cycleLoadIds![1], loads[1], loads[2]]);
  });

  it("recette du 27/12/2026, n°776 : trois cycles, un palier par cycle validé dans le brouillon, cycle inséré entre le Cycle 1 et le Cycle 2 — carte, fenêtre Paliers et enregistrement", async () => {
    const { programs, levels } = services();
    const saved = await programs.commitEdit({
      programId: null,
      draft: { name: "Force", objective: "", startDate: START, endDate: "2030-11-03", painTracking: false, endFixed: false },
      attach: [],
      adjust: false,
      fingerprint: null,
      setting,
    });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const session = await sessions.createStructured(input("Force"));
    const routine = await planning.createRoutine({
      ...dailyDraft(saved.program.id, session.id, START, "2030-11-02"),
      repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2030-11-02" } },
      endMilestone: PROGRAM_END,
    });
    if (routine.status !== "SAVED") throw new Error(routine.status);
    const routineId = routine.routine.id;
    const editor = await levels.editor(routineId, "2030-08-10");
    if (editor === null) throw new Error("editor");
    const loads = setting.phases.filter((phase) => phase.cycle === "LOAD").map((phase) => phase.id);
    await mount(programs, saved.program.id, session.id);
    openRoutine(routineId);
    await validateLevels(routineId, matrixInput(startCycleSchema(draftOf(editor, "2030-08-10"), () => `n-${++ids}`, loads, new Map())));
    // D-727 : la carte montre le palier en cours (le nombre de paliers, 3, est vérifié dans le brouillon ci-dessous).
    expect(String(screen.getByTestId("program-routine-card-levels-current").props.children)).toBe("Palier 1 en cours");
    const plan = screen.UNSAFE_getByType(ProgramPlan).props as { readonly dayPhases?: { readonly onAddAfter: (id: string) => void } };
    act(() => plan.dayPhases!.onAddAfter(loads[0]!));
    await flush();
    // D-727 : la carte montre le palier en cours (le nombre de paliers, 4, est vérifié dans le brouillon ci-dessous).
    expect(String(screen.getByTestId("program-routine-card-levels-current").props.children)).toBe("Palier 1 en cours");
    const read = programDraftStructure(saved.program.id)?.read;
    const shown = await read!((scope) => scope.levelService!.editor(routineId, "2030-08-10"));
    expect(shown?.cycleLoadIds).toHaveLength(4);
    expect(shown?.view.state.levels.map((level) => shown.cycleLoadIds!.indexOf(level.startPhaseId!))).toEqual([0, 1, 2, 3]);
    // Fenêtre Paliers réelle, ouverte depuis la planification de la routine : une colonne par cycle, « Cycle 1 » à « Cycle 4 ».
    openRoutine(routineId);
    await flush();
    fireEvent.press(screen.getByTestId("planning-levels"));
    await flush();
    const band = within(screen.getByTestId("levels-cycle-band"));
    expect(band.getAllByText(/^(Cycle|C)\s?\d$/).map((node) => String(node.props.children))).toEqual(["Cycle 1", "Cycle 2", "Cycle 3", "Cycle 4"]);
    // Coche de la fenêtre Paliers, puis de la planification : le schéma à quatre cycles est rendu au brouillon.
    await act(async () => {
      fireEvent.press(screen.getAllByTestId("screen-header-validate").at(-1)!);
    });
    await flush();
    await runFocus();
    fireEvent.press(screen.getAllByTestId("screen-header-validate").at(-1)!);
    await flush();
    await runFocus();
    // D-727 : la carte montre le palier en cours (le nombre de paliers, 4, est vérifié dans le brouillon ci-dessous).
    expect(String(screen.getByTestId("program-routine-card-levels-current").props.children)).toBe("Palier 1 en cours");
    await act(async () => {
      fireEvent.press(saveButton());
    });
    await flush();
    const state = await new SqliteRoutineLevelRepository(database).load(routineId);
    expect(state.levels.map((level) => level.startPhaseId)).toEqual([loads[0], shown!.cycleLoadIds![1], loads[1], loads[2]]);
  });

  it("planification et fenêtre Paliers rouvertes depuis le programme : paliers lus dans le brouillon (rien en base)", async () => {
    const { programs, levels } = services();
    const saved = await programs.createProgram({ name: "Libre", objective: "", startDate: "2030-08-12", endDate: "2030-09-29", painTracking: false });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const session = await sessions.createStructured(input("Gainage"));
    const routine = await planning.createRoutine(dailyDraft(saved.program.id, session.id, "2030-08-12", "2030-09-29"));
    if (routine.status !== "SAVED") throw new Error(routine.status);
    const routineId = routine.routine.id;
    await mount(programs, saved.program.id, session.id);
    openRoutine(routineId);
    const level = (position: number) => ({ id: `l${position}`, routineId, position, name: null, passValue: position === 1 ? 0 : 3, passUnit: "SESSION" as const });
    await validateLevels(routineId, { levels: [level(1), level(2)], parameters: [], values: new Map(), nature: "SESSIONS" });
    // Fenêtre Paliers : même lecture que la sienne (`read` de la structure partagée), dans le brouillon.
    const read = programDraftStructure(saved.program.id)?.read;
    expect(read).toBeDefined();
    const editor = await read!((scope) => scope.levelService!.editor(routineId, "2030-08-10"));
    expect(editor?.view.state.levels.map((item) => item.id)).toEqual(["l1", "l2"]);
    // Planification rouverte : sa ligne « Paliers » lit le brouillon.
    openRoutine(routineId);
    await flush();
    await runFocus();
    expect(screen.getByTestId("planning-levels").props.accessibilityLabel).toEqual(expect.stringContaining("2"));
    expect((await levels.summary(routineId, "2030-08-10"))?.count ?? 0).toBe(0);
  });

  /*
   * Performance des listes (décision de Hermann du 27/12/2026 ; audit F01) : à l'ouverture sans modification, un seul brouillon —
   * chargement du programme et premier passage au premier plan compris (écritures suivies, aucune écriture).
   */
  it("performance : ouverture sans modification — un seul brouillon, rien recalculé au premier plan sans écriture", async () => {
    trackDatabaseWrites();
    try {
      const { programs } = services();
      const saved = await programs.createProgram({ name: "Libre", objective: "", startDate: "2030-08-12", endDate: "2030-09-29", painTracking: false });
      if (saved.status !== "SAVED") throw new Error(saved.status);
      const session = await sessions.createStructured(input("Gainage"));
      const routine = await planning.createRoutine(dailyDraft(saved.program.id, session.id, "2030-08-12", "2030-08-18"));
      if (routine.status !== "SAVED") throw new Error(routine.status);
      const draft = jest.spyOn(programs, "draft");
      await mount(programs, saved.program.id, session.id);
      await runFocus();
      expect(draft).toHaveBeenCalledTimes(1);
      expect(planProps().model.routines.find((item) => item.routineId === routine.routine.id)?.marks.length ?? 0).toBe(7);
      expect(saveButton().props.accessibilityState).toMatchObject({ disabled: true });
    } finally {
      resetDatabaseWriteTrackingForTests();
    }
  });
});
