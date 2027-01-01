import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react-native";
import { takeRoutineOpening } from "@/features/planning/routineOpeningRelay";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { useState } from "react";
import { ActionSheetIOS, Alert, Animated, Dimensions, Keyboard, ScrollView, StyleSheet, View } from "react-native";

import { addDays, EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import type { LevelMatrixInput } from "@/features/programs/RoutineLevelService";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import type { ProgramDraft, ProgramStatus } from "@/domain/programs/Program";
import { createDefaultProfile, type Silhouette } from "@/domain/preferences/Profile";
import { PlanningService } from "@/features/planning/PlanningService";
import { ProgramPlan } from "@/features/programs/ProgramPlan";
import type { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import { formatPhoto } from "@/features/programs/ProgramNewScreen";
import { createRoutineBeforeStart } from "@/features/planning/testing/createRoutineBeforeStart";
import { ProgramCatalogueBody, ProgramContext, programSwipeActions, useProgramSummaries } from "@/features/programs/ProgramCatalogue";
import { programCounts, visiblePrograms } from "@/features/programs/programPresentation";
import { PrivacyScreen } from "@/features/programs/PrivacyScreen";
import { ProgramService } from "@/features/programs/ProgramService";
import { RoutineLevelService } from "@/features/programs/RoutineLevelService";
import { SqliteRoutineLevelRepository, sqliteLevelTransaction } from "@/infrastructure/database/repositories/SqliteRoutineLevelRepository";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import { settingAsPhaseSum } from "@/domain/programs/phaseSumMigration";
import { ProgramSheetScreen } from "@/features/programs/ProgramSheetScreen";
import { CIRCUIT_HIDE_DURATION_MS } from "@/features/sessions/CircuitHeader";
import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { StructuredSessionInput } from "@/domain/sessions/structuredInput";
import { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { DateCalendar } from "@/features/planning/PlanningControls";
import { DatePicker, Picker as SwiftUIPicker } from "@expo/ui/swift-ui";
import * as relay from "@/features/programs/programSheetRelay";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { expectSwipeRevealRule } from "@/shared/gestures/testing/fireSwipeReveal";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { colors } from "@/shared/ui/tokens";
import { valueFieldColors } from "@/shared/ui/valueField";
import type { EngineState } from "@/domain/execution/kernel";

/**
 * PROG-CAT-01 — rendu des écrans par rapport aux contrats CE-PROG-01 à 03 et CE-PRF-01, sur SQLite réelle. Jest n'exerce
 * ni la mise en page ni le geste de glissement : recette sur iPhone nécessaire.
 */

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockNavigate = jest.fn();
const focusEffects: (() => (() => void) | void)[] = [];
// Tiroir des options du repos (`DrawerReveal`) : mouvement réduit, sans mesure ni animation à attendre dans les tests.
jest.mock("@/shared/ui/useReduceMotion", () => ({ useReduceMotion: () => true }));
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));

jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return {
    ...actual,
    useFocusEffect: (effect: () => (() => void) | void) => {
      focusEffects.push(effect);
    },
    useNavigation: () => ({ setOptions: jest.fn() }),
    useRouter: () => ({ push: mockPush, back: mockBack, navigate: mockNavigate, canGoBack: () => true }),
  };
});

let database: NodeSqliteDatabase;
let planning: PlanningService;
let programs: ProgramService;
let ids = 0;
const NOW = new Date(2030, 7, 10, 12, 0);

const routineDraft = (patch: Partial<RoutineDraft> = {}): RoutineDraft => ({
  name: "Routine du soir",
  startDate: "2030-08-05",
  time: "14:00",
  repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: "2030-08-29" } },
  entries: [
    { id: `e-${++ids}`, sessionId: "s-a", frequency: EVERY_TIME },
    { id: `e-${++ids}`, sessionId: "s-b", frequency: EVERY_TIME },
  ],
  reminderMinutes: null,
  ...patch,
});

const programDraft = (patch: Partial<ProgramDraft> = {}): ProgramDraft => ({
  name: "Rééducation genou",
  objective: "Retrouver mobilité",
  startDate: "2030-08-01",
  endDate: "2030-09-30",
  painTracking: false,
  ...patch,
});

async function createProgram(patch: Partial<ProgramDraft> = {}) {
  const result = await programs.createProgram(programDraft(patch));
  if (result.status !== "SAVED") throw new Error(result.status);
  return result.program;
}

// Refonte A : chaque calcul du brouillon rend de nouveau l'écran du programme — tests longs plus lents en Jest.
jest.setTimeout(120000);

async function flush() {
  // Refonte A : le brouillon du programme est recalculé après chaque rendu qui change l'édition — trois tours.
  for (let round = 0; round < 3; round += 1)
    await act(async () => {
      for (let index = 0; index < 8; index += 1) await Promise.resolve();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
}

/**
 * D-716, complément du 26/12/2026 (registre c5f9fc6df) : coche de la planification ouverte depuis l'écran du programme — la routine,
 * telle qu'elle sera, et ses paliers sont rendus au brouillon du programme (comme `PlanningScreen.validateInProgram`) ; rien n'est
 * écrit. `routineId` `null` : « + Planifier une séance » (routine créée à l'enregistrement, identifiant `newId`).
 */
async function validateFromPlanning(routineId: string | null, draft: RoutineDraft, levels: LevelMatrixInput | null = null, newId = "routine-du-brouillon") {
  const editing = relay.takeProgramRoutineEdit(routineId);
  if (editing === null) throw new Error("aucune planification ouverte depuis le programme");
  const isNew = routineId === null || editing.change?.isNew === true;
  const target = routineId ?? newId;
  const written = isNew ? { ...draft, programId: editing.programId } : draft;
  const preview = isNew ? await planning.previewCreation(written, target) : await planning.previewUpdate(target, draft);
  if (preview.status !== "SAVED") throw new Error(preview.status);
  act(() => editing.onValidate({ routineId: target, isNew, draft: written, routine: preview.routine, levels, keptCollisions: [] }));
  await flush();
}

async function runFocus() {
  await act(async () => {
    for (const effect of focusEffects.splice(0)) effect();
  });
  await flush();
}

beforeEach(async () => {
  mockPush.mockClear();
  mockBack.mockClear();
  mockNavigate.mockClear();
  focusEffects.length = 0;
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(database);
  planning = new PlanningService({
    repository: new SqliteRoutineRepository(database),
    newId: () => `r-${++ids}`,
    now: () => NOW,
    occurrenceExecutions: () => occurrenceExecutions.list(),
  });
  programs = new ProgramService({ transaction: sqliteProgramTransaction(database), repository: new SqliteProgramRepository(database), planning, newId: () => `p-${++ids}`, now: () => NOW });
});

afterEach(() => {
  database.close();
});

/** Segment Programmes tel que `CatalogueScreen` l'assemble (zone de contexte et corps). */
function CatalogueHarness() {
  const catalogue = useProgramSummaries(programs);
  const [status, setStatus] = useState<ProgramStatus>("ACTIVE");
  const [query, setQuery] = useState("");
  const today = programs.today();
  const [loaded, setLoaded] = useState(false);
  if (!loaded) {
    setLoaded(true);
    catalogue.reload();
  }
  return (
    <View>
      <ProgramContext
        status={status}
        onChangeStatus={setStatus}
        counts={catalogue.summaries === null ? null : programCounts(catalogue.summaries.map((item) => item.program), today)}
        query={query}
        onChangeQuery={setQuery}
        widenSearch
      />
      <ProgramCatalogueBody
        service={programs}
        summaries={catalogue.summaries}
        visible={catalogue.summaries === null ? [] : visiblePrograms(catalogue.summaries, status, query, today)}
        failed={catalogue.failed}
        today={today}
        topInset={0}
        bottomInset={0}
        onOpen={(programId) => mockPush({ pathname: "/program-sheet", params: { programId } })}
        onChanged={catalogue.reload}
        onRetry={catalogue.reload}
      />
    </View>
  );
}

let silhouette: Silhouette | null = null;
const profiles = { getProfile: async () => ({ ...createDefaultProfile("profile-1", NOW.toISOString()), silhouette }) } as unknown as ProfileService;

const withService = (children: React.ReactNode) => (
  <TestSafeAreaProvider>
    <ProfileServiceContext.Provider value={profiles}>
      <ProgramServiceContext.Provider value={programs}>{children}</ProgramServiceContext.Provider>
    </ProfileServiceContext.Provider>
  </TestSafeAreaProvider>
);

/** Frise au jour (Hermann, 13/12/2026) : la liste des routines est retirée ; une routine se choisit par sa barre, sa carte s'affiche dessous. */
function showDayStrip(): void {
  const day = screen.queryByTestId("program-plan-view-DAY");
  if (day !== null) fireEvent.press(day);
}
function openRoutineCard(routineId: string): void {
  showDayStrip();
  fireEvent.press(screen.getByTestId(`program-plan-routine-${routineId}`));
}

describe("CE-PROG-01 — catalogue des programmes", () => {
  it("état vide : « Actifs 0 · Terminés 0 », contrôles visibles, texte d'état vide", async () => {
    render(withService(<CatalogueHarness />));
    await flush();
    expect(screen.getByTestId("program-status-ACTIVE-count").props.children).toBe("0");
    expect(screen.getByTestId("program-status-TERMINATED-count").props.children).toBe("0");
    expect(screen.getByTestId("program-catalogue-search")).toBeTruthy();
    expect(screen.getByTestId("program-filter-action")).toBeTruthy();
    expect(screen.getByTestId("catalogue-sort-action")).toBeTruthy();
    expect(screen.getByTestId("program-catalogue-empty")).toBeTruthy();
    // UI-FAB-01 (D-558) : plus de Créer dans la zone de contexte (bouton flottant du catalogue, `CatalogueScreen`).
    expect(screen.queryByTestId("catalogue-create-action")).toBeNull();
  });

  it("liste des actifs par défaut, aucun terminé ; carte « bloc photo en coin » (PROG 7f, 24/12/2026) : photo, statut, durée, séances faites, dates, frise des phases", async () => {
    const active = await createProgram();
    const finished = await createProgram({ name: "Ancien", startDate: "2030-06-01", endDate: "2030-07-31" });
    await createRoutineBeforeStart(planning, { ...routineDraft(), programId: active.id });
    render(withService(<CatalogueHarness />));
    await flush();
    expect(screen.getByTestId("program-status-ACTIVE").props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId(`program-card-${active.id}-status`).props.children).toBe("En cours");
    expect(screen.getByTestId(`program-card-${active.id}-period`).props.children).toBe("1er août – 30 sept.");
    expect(screen.getByTestId(`program-card-${active.id}-duration`).props.children).toBe("9 sem.");
    // 25 créneaux de deux séances, du 5 au 29 août ; aucune faite : barre vide.
    expect(screen.getByTestId(`program-card-${active.id}-progress`).props.children).toBe("0/50");
    expect(StyleSheet.flatten(screen.getByTestId(`program-card-${active.id}-progress-bar`).props.style)).toMatchObject({ width: 0 });
    // Créé sans format : photo et nom du programme libre (Hermann, 24/12/2026 : « mets "Programme Libre" lorsqu'il n'y a pas de format »).
    expect(screen.getByTestId(`program-card-${active.id}-photo`).props.source).toEqual(expect.anything());
    expect(screen.getByTestId(`program-card-${active.id}-format`).props.children).toBe("Programme libre");
    // La pastille du statut est sur la ligne des dates, sous le nom, plus sur la photo.
    const statusLine = within(screen.getByTestId(`program-card-${active.id}-status-line`));
    expect(statusLine.getByTestId(`program-card-${active.id}-status`)).toBeTruthy();
    expect(statusLine.getByTestId(`program-card-${active.id}-period`)).toBeTruthy();
    fireEvent(screen.getByTestId(`program-card-${active.id}-frieze`), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 338, height: 26 } } });
    const phase = screen.getByTestId(`program-card-${active.id}-phase-phase-1`);
    expect(StyleSheet.flatten(phase.props.style)).toMatchObject({ backgroundColor: "#E6E1FA", width: 338 });
    expect(screen.getByTestId(`program-card-${active.id}-phase-phase-1-duration`).props.children).toBe("61J");
    expect(screen.getByTestId(`program-card-${active.id}-today`)).toBeTruthy();
    expect(screen.queryByTestId(`program-card-${finished.id}`)).toBeNull();
    fireEvent.press(screen.getByTestId("program-status-TERMINATED"));
    expect(screen.getByTestId(`program-card-${finished.id}`)).toBeTruthy();
    expect(screen.getByTestId(`program-card-${finished.id}-status`).props.children).toBe("Terminé");
    expect(screen.queryByTestId(`program-card-${finished.id}-progress`)).toBeNull();
    expect(screen.queryByTestId(`program-card-${active.id}`)).toBeNull();
  });

  it("carte « PROG 7f » : photo du format selon la silhouette du profil, ligne « Format utilisé » ; programme à venir sans séances faites", async () => {
    silhouette = "femme";
    try {
      const program = await createProgram({ name: "Trail", format: "TARGET_DATE", startDate: "2030-09-02", endDate: "2030-10-13" });
      await createRoutineBeforeStart(planning, { ...routineDraft({ startDate: "2030-09-02", repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: "2030-09-10" } } }), programId: program.id });
      render(withService(<CatalogueHarness />));
      await flush();
      const card = `program-card-${program.id}`;
      expect(within(screen.getByTestId(card)).getByText("Objectif date")).toBeTruthy();
      const source = screen.getByTestId(`${card}-photo`).props.source as unknown;
      expect([formatPhoto("TARGET_DATE", "femme"), [formatPhoto("TARGET_DATE", "femme")]]).toContainEqual(source);
      expect(screen.getByTestId(`${card}-status`).props.children).toBe("À venir");
      expect(screen.queryByTestId(`${card}-progress`)).toBeNull();
      expect(screen.queryByTestId(`${card}-today`)).toBeNull();
    } finally {
      silhouette = null;
    }
  });

  it("actions glissées dans l'ordre : Enregistrer comme modèle (grisé, inactif), Dupliquer, Terminer (13/12/2026, comme les routines) ; aucune action Archiver", async () => {
    const program = await createProgram();
    render(withService(<CatalogueHarness />));
    await flush();
    const actions = programSwipeActions({ onDuplicate: () => undefined, onDelete: () => undefined });
    expect(actions.map((action) => [action.key, action.label, action.backgroundColor, action.disabled === true])).toEqual([
      ["template", "Enregistrer comme modèle", "#5F60EE", true],
      ["duplicate", "Dupliquer", "#8C8C94", false],
      ["delete", "Terminer", "#D92D20", false],
    ]);
    // L'action grisée n'est pas proposée à VoiceOver ; les deux autres le sont, dans l'ordre.
    const card = screen.getByTestId(`program-item-${program.id}-swipe-card`);
    expect(card.props.accessibilityActions.map((action: { name: string }) => action.name)).toEqual(["duplicate", "delete"]);
    // D-696 : « Dupliquer » ouvre la feuille « Dupliquer le programme » au-dessus du catalogue (plus la modale du programme).
    fireEvent(card, "accessibilityAction", { nativeEvent: { actionName: "duplicate" } });
    await flush();
    expect(mockPush).not.toHaveBeenCalled();
    expect(screen.getByTestId("program-copy-sheet")).toBeTruthy();
  });

  it("D-696 : feuille « Dupliquer le programme » — nom « (2) », début aujourd'hui au plus tôt, Pendant et Fin grisés, thème d'origine ; la coche crée la copie", async () => {
    programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, transaction: sqliteProgramTransaction(database), newId: () => `p-${++ids}`, now: () => NOW });
    const program = await createProgram({ phaseTheme: "NATURE" });
    const created = await createRoutineBeforeStart(planning, { ...routineDraft(), programId: program.id });
    if (created.status !== "SAVED") throw new Error(created.status);
    render(withService(<CatalogueHarness />));
    await flush();
    fireEvent(screen.getByTestId(`program-item-${program.id}-swipe-card`), "accessibilityAction", { nativeEvent: { actionName: "duplicate" } });
    await flush();
    expect(screen.getByTestId("program-copy-title").props.children).toBe("Dupliquer le programme");
    expect(screen.getByTestId("program-copy-name").props.value).toBe("Rééducation genou (2)");
    // Début prérempli avec aujourd'hui (10 août 2030), calendrier borné à aujourd'hui.
    expect(within(screen.getByTestId("program-copy-start")).getByText("10 août 2030")).toBeTruthy();
    const calendar = screen.UNSAFE_getAllByType(DateCalendar).find((node) => node.props.testID === "program-copy-date-panel")!;
    expect(calendar.props.minimum).toBe("2030-08-10");
    // Durée d'origine : 1er août – 30 sept. (61 jours) ; copie du 10 août au 9 oct.
    expect(screen.getByTestId("program-copy-during-value").props.children).toBe("61 jours");
    expect(screen.getByTestId("program-copy-end-value").props.children).toBe("9 oct. 2030");
    expect(StyleSheet.flatten(screen.getByTestId("program-copy-end-value").props.style)).toMatchObject({ color: "#9E9EA6" });
    expect(screen.getByTestId("program-copy-theme").props.accessibilityLabel).toBe("Thème de couleurs, Nature");
    expect(screen.getByText("Les routines sont recréées à partir de la nouvelle date de début. L’historique n’est pas copié.")).toBeTruthy();
    // Nouveau début choisi dans le calendrier : la fin suit (même durée).
    act(() => calendar.props.onChange("2030-09-01"));
    expect(screen.getByTestId("program-copy-end-value").props.children).toBe("31 oct. 2030");
    fireEvent.press(screen.getByTestId("program-copy-validate"));
    await flush();
    expect(screen.queryByTestId("program-copy-sheet")).toBeNull();
    const copy = (await programs.listPrograms()).find((item) => item.id !== program.id)!;
    expect(copy).toMatchObject({ name: "Rééducation genou (2)", startDate: "2030-09-01", endDate: "2030-10-31", phaseTheme: "NATURE" });
    const copiedRoutines = await programs.routinesOf(copy.id);
    expect(copiedRoutines).toHaveLength(1);
    // Décalage de 31 jours (1er août → 1er sept.) ; nom gardé ; routine d'origine intacte.
    expect(copiedRoutines[0]).toMatchObject({ name: "Routine du soir", startDate: "2030-09-05", repetition: { end: { kind: "UNTIL", date: "2030-09-29" } } });
    expect(await planning.getRoutine(created.routine.id)).toMatchObject({ programId: program.id, startDate: "2030-08-05" });
  });

  it("D-696 : la croix ferme la feuille sans rien créer ; nom vide : coche inactive", async () => {
    programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, transaction: sqliteProgramTransaction(database), newId: () => `p-${++ids}`, now: () => NOW });
    const program = await createProgram();
    render(withService(<CatalogueHarness />));
    await flush();
    fireEvent(screen.getByTestId(`program-item-${program.id}-swipe-card`), "accessibilityAction", { nativeEvent: { actionName: "duplicate" } });
    await flush();
    fireEvent.changeText(screen.getByTestId("program-copy-name"), "  ");
    expect(screen.getByTestId("program-copy-validate").props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(screen.getByTestId("program-copy-cancel"));
    await flush();
    expect(screen.queryByTestId("program-copy-sheet")).toBeNull();
    expect(await programs.listPrograms()).toHaveLength(1);
  });

  it("recette du 26/11/2026 (après-midi) : règle unique du glisser-pour-options — geste court, lancer, diagonale, sans rebond", async () => {
    const program = await createProgram();
    render(withService(<CatalogueHarness />));
    await flush();
    expectSwipeRevealRule(`program-item-${program.id}-swipe`);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("CE-PROG-03 (13/12/2026, « Terminer un programme ») : titre sur la ligne de la croix, sans message ni « Annuler » ; sans créneau à venir, pas de « En gardant ses routines » ; « Avec ses routines » supprime (sans historique)", async () => {
    const program = await createProgram();
    render(withService(<CatalogueHarness />));
    await flush();
    fireEvent(screen.getByTestId(`program-item-${program.id}-swipe-card`), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    await flush();
    expect(within(screen.getByTestId("program-delete-header")).getByText("Terminer ce programme ?")).toBeTruthy();
    expect(screen.queryByText("Le programme sera supprimé.")).toBeNull();
    expect(screen.queryByTestId("program-delete-secondary")).toBeNull();
    expect(screen.queryByTestId("program-delete-cancel")).toBeNull();
    expect(screen.getByTestId("program-delete-close").props.accessibilityLabel).toBe("Annuler");
    expect(screen.getByTestId("program-delete-confirm").props.accessibilityLabel).toBe("Avec ses routines");
    fireEvent.press(screen.getByTestId("program-delete-confirm"));
    await flush();
    expect(await programs.getProgram(program.id)).toBeNull();
    expect(screen.getByTestId("program-catalogue-empty")).toBeTruthy();
  });

  it("CE-PROG-03 : avec historique et créneaux à venir, message, bouton violet ; Garder détache les routines", async () => {
    const program = await createProgram();
    const created = await createRoutineBeforeStart(planning, { ...routineDraft(), programId: program.id });
    if (created.status !== "SAVED") throw new Error(created.status);
    await new SqliteExecutionRepository(database).create(
      {
        id: "x1",
        origin: "SESSION",
        sessionId: null,
        snapshotJson: "{}",
        snapshotVersion: 1,
        planVersion: 1,
        engineVersion: 1,
        state: { status: "RUNNING" } as unknown as EngineState,
        startedAt: "2030-08-05T14:00:00.000Z",
        clockWallMs: 0,
        occurrence: { routineId: created.routine.id, occurrenceKey: "2030-08-05T14:00", rank: 1 },
      },
      [],
    );
    render(withService(<CatalogueHarness />));
    await flush();
    fireEvent(screen.getByTestId(`program-item-${program.id}-swipe-card`), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    await flush();
    // 13/12/2026 : plus de message (« 24 créneaux non commencés seront supprimés. Le programme sera terminé. » — retiré).
    expect(screen.queryByText("24 créneaux non commencés seront supprimés. Le programme sera terminé.")).toBeNull();
    expect(screen.getByText("En gardant ses routines")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-delete-secondary"));
    await flush();
    expect((await programs.getProgram(program.id))?.terminatedAt).not.toBeNull();
    expect((await planning.getRoutine(created.routine.id))?.programId).toBeUndefined();
    expect(screen.queryByTestId(`program-card-${program.id}`)).toBeNull();
    expect(screen.getByTestId("program-status-TERMINATED-count").props.children).toBe("1");
  });
});

/** Lot 3 des programmes : écran plein écran (D-633, CE-PROG-02-C) ; « + » ouvre le menu (ajouter une phase, une routine, planifier). */
const openMenu = () => fireEvent.press(screen.getByTestId("program-floating-create"));
// Hermann, 13/12/2026 : bouton invisible et hors de VoiceOver tant qu'il est désactivé ; ses états restent vérifiés.
const saveButton = () => screen.getByLabelText("Enregistrer le programme", { includeHiddenElements: true });
/** Roue native de la durée (D-633) : colonnes nombre et unité ; dans la carte de la période (recette du 12/12/2026). */
const durationWheel = () =>
  screen.UNSAFE_root.findAll((node) => Array.isArray(node.props.columns) && (node.props.columns as { testID?: string }[])[0]?.testID === "program-period-count-wheel")[0]!;
/** Recette du 12/12/2026 : la carte de la période est une modale ; un toucher sur le fond grisé la ferme. */
// Hermann, 18/12/2026 : la modale des dates se ferme par la coche (un toucher en dehors ne fait rien). [Fond grisé — remplacé.]
const closePeriod = () => fireEvent.press(screen.getByTestId("program-period-validate"));
/**
 * Recette du 15/12/2026 (Hermann) : la modale de la période s'ouvre lignes repliées. Recette du 27/12/2026 (n° 752) : elles le restent
 * une fois la modale affichée (`Modal.onShow`, simulé ici) ; le parcours déplie ensuite la ligne voulue en la touchant dans la modale.
 * [La ligne touchée se déplie une fois la modale affichée — remplacé.]
 */
/** D-633, 20/12/2026 : cadenas de « Date de fin » dans la carte — ouvert = fin libre, fermé = fin fixe ; le toucher bascule. */
/** D-633 : couleur du cadenas de « Date de fin » (corps du `LockGlyph` de l'écran du programme, réutilisé). */
const lockTint = (testID: string): unknown => {
  const body = screen.getByTestId(testID).children[1];
  return typeof body === "string" ? undefined : (StyleSheet.flatten(body?.props.style) as { backgroundColor?: unknown } | undefined)?.backgroundColor;
};

function setEndFixed(fixed: boolean): void {
  const lock = screen.getByTestId("program-end-lock");
  if ((lock.props.accessibilityLabel === "Date de fin fixe") !== fixed) fireEvent.press(lock);
}

function openPeriod(testID: "program-start-date" | "program-end-date" | "program-duration"): void {
  const opening = screen.queryByTestId("program-period-popover", { includeHiddenElements: true }) === null;
  fireEvent.press(screen.getByTestId(testID));
  if (!opening) return;
  const modal = screen.getByTestId("program-period-popover", { includeHiddenElements: true });
  // Lignes repliées tant que la modale n'est pas affichée.
  const drawers = screen.UNSAFE_root.findAll((node) => typeof node.props.open === "boolean" && /^program-period-.*-drawer$/.test(String(node.props.testID)));
  expect(drawers.length).toBeGreaterThan(0);
  expect(drawers.filter((node) => node.props.open === true)).toHaveLength(0);
  fireEvent(modal, "show");
  // Toujours repliées une fois la modale affichée (27/12/2026).
  expect(drawers.filter((node) => node.props.open === true)).toHaveLength(0);
  const rowID = { "program-start-date": "program-period-start", "program-end-date": "program-period-end", "program-duration": "program-period-duration" }[testID];
  fireEvent.press(screen.getByTestId(rowID));
}

describe("CE-PROG-02-C — créer ou configurer un programme (lot 3)", () => {
  it("création : plein écran, « Créer un programme », période par défaut (D-701 : lundi suivant aujourd’hui, 4 semaines) ; « Enregistrer » actif dès qu'il y a un nom (A-E1)", async () => {
    render(withService(<ProgramSheetScreen params={{}} />));
    await runFocus();
    expect(screen.getByText("Créer un programme")).toBeTruthy();
    expect(screen.getByTestId("screen-header")).toBeTruthy();
    expect(within(screen.getByTestId("program-start-date")).getByText("12 août 2030")).toBeTruthy();
    expect(within(screen.getByTestId("program-duration")).getByText("4 semaines")).toBeTruthy();
    expect(within(screen.getByTestId("program-end-date")).getByText("8 sept. 2030")).toBeTruthy();
    // L'objectif n'est plus affiché ni saisi (D-633) ; état vide (CE-PROG-02-C).
    expect(screen.queryByTestId("program-objective")).toBeNull();
    // Recette du 12/12/2026 : aucune invitation sous le plan vide.
    expect(screen.queryByText("Ajoute une routine ou planifie une séance avec +")).toBeNull();
    // D-633, 20/12/2026 : plus de ligne « Suivi de la douleur » sur l'écran du programme ; désactivé, la phrase n'en dit rien.
    expect(screen.queryByTestId("program-pain")).toBeNull();
    expect(screen.queryByTestId("program-setting-pain")).toBeNull();
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: true });
    // Hermann, 13/12/2026 : désactivé, le bouton est invisible et hors de VoiceOver ; il apparaît (fondu lent) une fois activé.
    expect(screen.getByTestId("program-save-fade", { includeHiddenElements: true }).props.accessibilityElementsHidden).toBe(true);
    expect(screen.queryByLabelText("Enregistrer le programme")).toBeNull();
    // Champ Nom de la phase au-dessus du clavier, avec lui : réserve du clavier ajustée par iOS.
    expect(screen.getByTestId("program-form").props.automaticallyAdjustKeyboardInsets).toBe(true);
    fireEvent.changeText(screen.getByTestId("program-name"), "Genou");
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
    expect(screen.getByTestId("program-save-fade").props.accessibilityElementsHidden).toBe(false);
    fireEvent.press(saveButton());
    await flush();
    const [saved] = await programs.listPrograms();
    expect(saved).toMatchObject({ name: "Genou", startDate: "2030-08-12", endDate: "2030-09-08", endFixed: false });
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("« + » : ajouter une routine existante, planifier une séance (D-633) ; D-703 : plus d'« Ajouter une phase » [option — remplacée]", async () => {
    const program = await createProgram();
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openMenu();
    expect(screen.queryByText("Ajouter une phase")).toBeNull();
    expect(screen.queryByTestId("program-add-phase")).toBeNull();
    expect(screen.getByText("Rattacher une routine existante")).toBeTruthy();
    expect(screen.getByText("Planifier une séance")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-plan"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/planning", params: { programId: program.id } });
  });

  it("configuration : « Modifier le programme » ; Début, Durée, Fin ; « Enregistrer » grisé tant que rien ne change (A-E1) ; carte de la routine (frise au jour) ; glisser retire après confirmation", async () => {
    const program = await createProgram();
    const created = await createRoutineBeforeStart(planning, { ...routineDraft(), programId: program.id });
    if (created.status !== "SAVED") throw new Error(created.status);
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    expect(screen.getByText("Modifier le programme")).toBeTruthy();
    expect(screen.getByTestId("program-name").props.value).toBe("Rééducation genou");
    expect(screen.getByText("1er août 2030")).toBeTruthy();
    expect(screen.getByText("61 jours")).toBeTruthy();
    expect(screen.getByText("30 sept. 2030")).toBeTruthy();
    openRoutineCard(created.routine.id);
    expect(screen.getByTestId("program-routine-card")).toBeTruthy();
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent(screen.getByTestId("program-routine-card-swipe-card"), "accessibilityAction", { nativeEvent: { actionName: "detach" } });
    await flush();
    expect(screen.getByText("Retirer « Routine du soir » du programme ?")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-detach-cancel"));
    await flush();
    expect(screen.getByTestId("program-routine-card")).toBeTruthy();
    fireEvent(screen.getByTestId("program-routine-card-swipe-card"), "accessibilityAction", { nativeEvent: { actionName: "detach" } });
    await flush();
    fireEvent.press(screen.getByTestId("program-detach-confirm"));
    await flush();
    // p4-croix : le retrait n'est écrit qu'à l'enregistrement ; il rend « Enregistrer » actif.
    expect(screen.queryByTestId("program-routine-card")).toBeNull();
    expect(screen.queryByTestId(`program-plan-routine-${created.routine.id}`)).toBeNull();
    expect((await planning.getRoutine(created.routine.id))?.programId).toBe(program.id);
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
    fireEvent.press(saveButton());
    await flush();
    expect((await planning.getRoutine(created.routine.id))?.programId).toBeUndefined();
  });

  it("Hermann, 19/12/2026 (autres constats, c) : glisser la carte de la routine — « Supprimer » rouge après « Retirer » ; confirmation native ; suppression écrite par « Enregistrer » (test 764, 26/12/2026)", async () => {
    const program = await createProgram();
    const created = await createRoutineBeforeStart(planning, { ...routineDraft(), programId: program.id });
    if (created.status !== "SAVED") throw new Error(created.status);
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    openRoutineCard(created.routine.id);
    const actions = screen.UNSAFE_root.findAll((node) => node.props.testID === "program-routine-card-swipe" && Array.isArray(node.props.actions))[0]!.props.actions as { key: string; label: string; backgroundColor: string }[];
    expect(actions.map((action) => [action.key, action.label])).toEqual([["detach", "Retirer"], ["delete", "Supprimer"]]);
    expect(actions[1]!.backgroundColor).toBe(colors.danger);
    let answer = 1;
    const sheet = jest.spyOn(ActionSheetIOS, "showActionSheetWithOptions").mockImplementation((_options, callback) => callback(answer));
    // Toucher en dehors (annulation de la feuille) : rien n'est supprimé.
    fireEvent(screen.getByTestId("program-routine-card-swipe-card"), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    await flush();
    expect(sheet.mock.calls[0]![0]).toMatchObject({
      title: "Supprimer la routine Routine du soir ?",
      message: "Ses créneaux à venir sont supprimés. Les séances réalisées sont conservées.",
      options: ["Supprimer", "Annuler"],
      destructiveButtonIndex: 0,
      cancelButtonIndex: 1,
    });
    expect(await planning.getRoutine(created.routine.id)).not.toBeNull();
    expect(screen.getByTestId("program-routine-card")).toBeTruthy();
    answer = 0;
    fireEvent(screen.getByTestId("program-routine-card-swipe-card"), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    await flush();
    sheet.mockRestore();
    // Test 764 (Hermann, 26/12/2026) : la suppression est une modification du brouillon — carte retirée, « Enregistrer » actif, rien
    // d'écrit avant la coche. [Suppression aussitôt — remplacé.]
    expect(screen.queryByTestId("program-routine-card")).toBeNull();
    expect(await planning.getRoutine(created.routine.id)).not.toBeNull();
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
    fireEvent.press(saveButton());
    await flush();
    expect(await planning.getRoutine(created.routine.id)).toBeNull();
  });

  it("test 764 (26/12/2026) : routine supprimée puis croix — la suppression est annulée", async () => {
    const program = await createProgram();
    const created = await createRoutineBeforeStart(planning, { ...routineDraft(), programId: program.id });
    if (created.status !== "SAVED") throw new Error(created.status);
    const view = render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    openRoutineCard(created.routine.id);
    const sheet = jest.spyOn(ActionSheetIOS, "showActionSheetWithOptions").mockImplementation((_options, callback) => callback(0));
    fireEvent(screen.getByTestId("program-routine-card-swipe-card"), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    await flush();
    sheet.mockRestore();
    expect(screen.queryByTestId("program-routine-card")).toBeNull();
    fireEvent.press(screen.getByLabelText("Fermer sans enregistrer"));
    view.unmount();
    await flush();
    expect((await planning.getRoutine(created.routine.id))?.programId).toBe(program.id);
  });

  it("Hermann, 26/12/2026 : routine commencée — « Terminer la routine ? », terminée à la date du jour, toujours dans le programme", async () => {
    const program = await createProgram();
    const created = await createRoutineBeforeStart(planning, { ...routineDraft(), programId: program.id });
    if (created.status !== "SAVED") throw new Error(created.status);
    // Refonte A : le plan est lu dans le brouillon du programme (`draft`).
    const original = programs.draft.bind(programs);
    const realized = { executionId: "x-1", sessionId: "s-1", sessionName: "Séance", startedAt: "2030-08-01T08:00:00.000Z", endedAt: "2030-08-01T08:30:00.000Z", businessStatus: "COMPLETED" as const, link: { routineId: created.routine.id, occurrenceKey: "2030-08-01T08:00", rank: 1 } };
    const planData = jest.spyOn(programs, "draft").mockImplementation(async (edit, start, end) => {
      const data = await original(edit, start, end);
      return data === null || data.plan === null ? data : { ...data, plan: { ...data.plan, allExecutions: [...data.plan.allExecutions, realized] } };
    });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    openRoutineCard(created.routine.id);
    const sheet = jest.spyOn(ActionSheetIOS, "showActionSheetWithOptions").mockImplementation((_options, callback) => callback(0));
    fireEvent(screen.getByTestId("program-routine-card-swipe-card"), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    await flush();
    expect(sheet.mock.calls[0]![0]).toMatchObject({ title: "Terminer la routine ?", message: "Ses séances réalisées restent dans le programme.", options: ["Terminer", "Annuler"] });
    sheet.mockRestore();
    // Test 764 (Hermann, 26/12/2026) : terminaison écrite par « Enregistrer » seulement — routine arrêtée à la date du jour, toujours dans
    // le programme.
    expect((await planning.getRoutine(created.routine.id))?.repetition?.end).toEqual(created.routine.repetition?.end);
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
    // Séance réalisée simulée par l'affichage seulement : l'écriture est vérifiée par l'appel (la date du jour est fixée par le service).
    // Refonte A : la suppression est écrite dans la transaction de l'enregistrement (`edit.remove`), arrêtée à la date du jour.
    const ending = jest.spyOn(PlanningService.prototype, "deleteRoutine");
    fireEvent.press(saveButton());
    await flush();
    expect(ending).toHaveBeenCalledWith(created.routine.id, expect.objectContaining({ endOn: expect.any(String) }));
    ending.mockRestore();
    planData.mockRestore();
  });

  it("p4-croix : la croix annule tout — retrait non écrit, routine planifiée depuis l'écran jamais créée (D-716, 26/12/2026)", async () => {
    const program = await createProgram();
    const kept = await createRoutineBeforeStart(planning, { ...routineDraft(), programId: program.id });
    if (kept.status !== "SAVED") throw new Error(kept.status);
    const view = render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    openRoutineCard(kept.routine.id);
    fireEvent(screen.getByTestId("program-routine-card-swipe-card"), "accessibilityAction", { nativeEvent: { actionName: "detach" } });
    // D-727 : le bouton « + » revient quand la routine est désélectionnée.
    if (screen.queryByTestId("program-routine-card") !== null) fireEvent.press(screen.getByTestId(`program-plan-routine-${kept.routine.id}`));
    openMenu();
    fireEvent.press(screen.getByTestId("program-plan"));
    // D-716 (26/12/2026) : la coche de la planification rend la routine au brouillon, sans l'écrire. [Routine créée par la planification,
    // supprimée par la croix — remplacé.]
    await validateFromPlanning(null, routineDraft({ name: "Planifiée", startDate: "2030-08-12" }));
    await runFocus();
    expect(await planning.getRoutine("routine-du-brouillon")).toBeNull();
    // A-E1 : la routine planifiée depuis l'écran est une modification.
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
    fireEvent.press(screen.getByLabelText("Fermer sans enregistrer"));
    view.unmount();
    await flush();
    expect(await planning.getRoutine("routine-du-brouillon")).toBeNull();
    expect((await planning.getRoutine(kept.routine.id))?.programId).toBe(program.id);
    expect(await programs.getProgram(program.id)).not.toBeNull();
  });

  // Recette du 26/12/2026 (Hermann : « je créé des paliers à une routine, valide les paliers et la planification. Les paliers n'apparaissent
  // pas. Je sauvegarde et réouvre, ils apparaissent dans la frise ») : paliers du brouillon (D-716) sur la frise, avant l'enregistrement.
  it("recette du 26/12/2026 : paliers validés depuis le programme — sur la frise aussitôt, rien n'est écrit", async () => {
    const levels = new RoutineLevelService({
      levels: new SqliteRoutineLevelRepository(database),
      transaction: sqliteLevelTransaction(database),
      routine: (routineId) => planning.getRoutine(routineId),
      calendarVersions: (programId) => new SqliteProgramRepository(database).calendarVersions(programId),
      occurrenceExecutions: async () => [],
    });
    programs = new ProgramService({ transaction: sqliteProgramTransaction(database), repository: new SqliteProgramRepository(database), planning, levels, newId: () => `p-${++ids}`, now: () => NOW });
    const program = await createProgram();
    const created = await createRoutineBeforeStart(planning, { ...routineDraft(), programId: program.id });
    if (created.status !== "SAVED") throw new Error(created.status);
    const routineId = created.routine.id;
    const level = (position: number) => ({ id: `l${position}`, routineId, position, name: null, passValue: position === 1 ? 0 : 3, passUnit: "SESSION" as const });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    openRoutineCard(routineId);
    expect(screen.queryByTestId(`program-plan-level-${routineId}-1`)).toBeNull();
    fireEvent.press(screen.getByTestId("program-routine-card-planning")); // D-727 : la ligne Planification ouvre la planification.
    await validateFromPlanning(routineId, { ...routineDraft(), startDate: created.routine.startDate, entries: created.routine.entries }, { levels: [level(1), level(2)], parameters: [], values: new Map(), nature: "SESSIONS" });
    await runFocus();
    await flush();
    expect(screen.getByTestId(`program-plan-level-${routineId}-1`)).toBeTruthy();
    expect(screen.getByTestId(`program-plan-level-${routineId}-2`)).toBeTruthy();
    expect((await levels.summary(routineId, "2030-08-10"))?.count ?? 0).toBe(0);
  });

  it("recette du 17/12/2026 (autres remarques, a) : paliers modifiés depuis le programme — « Enregistrer » présent ; « Abandonner » : rien n'a été écrit (D-716, 26/12/2026)", async () => {
    const levels = new RoutineLevelService({
      levels: new SqliteRoutineLevelRepository(database),
      transaction: sqliteLevelTransaction(database),
      routine: (routineId) => planning.getRoutine(routineId),
      calendarVersions: (programId) => new SqliteProgramRepository(database).calendarVersions(programId),
      occurrenceExecutions: async () => [],
    });
    programs = new ProgramService({ transaction: sqliteProgramTransaction(database), repository: new SqliteProgramRepository(database), planning, levels, newId: () => `p-${++ids}`, now: () => NOW });
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const program = await createProgram();
    const created = await createRoutineBeforeStart(planning, { ...routineDraft(), programId: program.id });
    if (created.status !== "SAVED") throw new Error(created.status);
    const routineId = created.routine.id;
    const level = (position: number) => ({ id: `l${position}`, routineId, position, name: null, passValue: null, passUnit: null });
    await levels.saveMatrix(routineId, { levels: [level(1)], parameters: [], values: new Map(), nature: "MANUAL" }, "2030-08-10T10:00:00.000Z");
    const view = render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: true });
    // Programme > routine > Paliers : un palier ajouté, validé (Paliers puis planification) ; retour au programme. D-716 : rien n'est écrit.
    // [Paliers écrits par la feuille, instantané rétabli par la croix — remplacé.]
    openRoutineCard(routineId);
    fireEvent.press(screen.getByTestId("program-routine-card-planning")); // D-727 : la ligne Planification ouvre la planification.
    await validateFromPlanning(routineId, { ...routineDraft(), startDate: created.routine.startDate, entries: created.routine.entries }, { levels: [level(1), level(2)], parameters: [], values: new Map(), nature: "MANUAL" });
    await runFocus();
    expect((await levels.summary(routineId, "2030-08-10"))?.count).toBe(1);
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
    fireEvent.press(screen.getByLabelText("Fermer sans enregistrer"));
    expect(mockBack).not.toHaveBeenCalled();
    const [title, message, buttons] = alertSpy.mock.calls[alertSpy.mock.calls.length - 1] as [string, string, { text: string; onPress?: () => void }[]];
    expect([title, message]).toEqual(["Modifications non enregistrées", "Confirmer rétablit le programme, ses routines et leurs paliers tels qu’ils étaient à l’ouverture."]); // D-716 (26/12/2026). [« Annuler les modifications ? » — remplacé.]
    expect(buttons.map((button) => button.text)).toEqual(["Confirmer", "Annuler"]); // D-716. [« Continuer », « Annuler les modifications » — remplacé.]
    act(() => buttons[0]!.onPress?.());
    expect(mockBack).toHaveBeenCalledTimes(1);
    view.unmount();
    await flush();
    expect((await levels.summary(routineId, "2030-08-10"))?.count).toBe(1);
    alertSpy.mockRestore();
  });

  it("Hermann, 18/12/2026 : planification d'une routine modifiée depuis le programme — « Enregistrer » présent ; « Abandonner » : rien n'a été écrit (D-716, 26/12/2026)", async () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const program = await createProgram();
    const created = await createRoutineBeforeStart(planning, { ...routineDraft(), programId: program.id });
    if (created.status !== "SAVED") throw new Error(created.status);
    const routineId = created.routine.id;
    const view = render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: true });
    // Programme > routine > Planifier : heure changée, coche de la planification ; retour au programme. D-716 : validée dans le brouillon.
    openRoutineCard(routineId);
    fireEvent.press(screen.getByTestId("program-routine-card-planning")); // D-727 : la ligne Planification ouvre la planification.
    await validateFromPlanning(routineId, { ...routineDraft(), startDate: created.routine.startDate, entries: created.routine.entries, time: "18:30" });
    await runFocus();
    expect((await planning.getRoutine(routineId))?.time).toBe(created.routine.time);
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
    fireEvent.press(screen.getByLabelText("Fermer sans enregistrer"));
    expect(mockBack).not.toHaveBeenCalled();
    const [title, message, buttons] = alertSpy.mock.calls[alertSpy.mock.calls.length - 1] as [string, string, { text: string; onPress?: () => void }[]];
    expect([title, message]).toEqual(["Modifications non enregistrées", "Confirmer rétablit le programme, ses routines et leurs paliers tels qu’ils étaient à l’ouverture."]); // D-716 (26/12/2026). [« Annuler les modifications ? » — remplacé.]
    act(() => buttons[0]!.onPress?.());
    expect(mockBack).toHaveBeenCalledTimes(1);
    view.unmount();
    await flush();
    expect((await planning.getRoutine(routineId))?.time).toBe(created.routine.time);
    alertSpy.mockRestore();
  });

  it("D-716 (26/12/2026) : planification validée depuis le programme puis « Enregistrer » — la routine est écrite par l'enregistrement du programme", async () => {
    const program = await createProgram();
    const created = await createRoutineBeforeStart(planning, { ...routineDraft(), programId: program.id });
    if (created.status !== "SAVED") throw new Error(created.status);
    const routineId = created.routine.id;
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    openRoutineCard(routineId);
    fireEvent.press(screen.getByTestId("program-routine-card-planning")); // D-727 : la ligne Planification ouvre la planification.
    await validateFromPlanning(routineId, { ...routineDraft(), startDate: created.routine.startDate, entries: created.routine.entries, time: "18:30" });
    await runFocus();
    fireEvent.press(saveButton());
    await flush();
    await flush();
    expect((await planning.getRoutine(routineId))?.time).toBe("18:30");
  });

  // D-716 (Hermann, 26/12/2026) : « Quitter le programme avec des modifications non enregistrées demande « Enregistrer » ou « Abandonner »
  // (même principe que A07) ».
  it("D-716 : croix après une modification du programme — « Abandonner » : rien n'est enregistré", async () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const program = await createProgram();
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.changeText(screen.getByTestId("program-name"), "Genou 2");
    fireEvent.press(screen.getByLabelText("Fermer sans enregistrer"));
    expect(mockBack).not.toHaveBeenCalled();
    const [title, , buttons] = alertSpy.mock.calls[alertSpy.mock.calls.length - 1] as [string, string, { text: string; onPress?: () => void }[]];
    expect([title, buttons.map((button) => button.text)]).toEqual(["Modifications non enregistrées", ["Confirmer", "Annuler"]]);
    act(() => buttons[0]!.onPress?.());
    await flush();
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect((await programs.getProgram(program.id))?.name).toBe(program.name);
    alertSpy.mockRestore();
  });

  // Recette du 26/12/2026 (r2512-routine-rattachee-croix) : plus d'« Enregistrer » dans le dialogue de la croix ; « Annuler » reste sur
  // le programme, rien n'est écrit. [« Enregistrer » enregistre le programme (D-716) — remplacé.]
  it("r2512-routine-rattachee-croix : croix après une modification — « Confirmer » / « Annuler » ; « Annuler » reste, rien n'est écrit", async () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const program = await createProgram();
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.changeText(screen.getByTestId("program-name"), "Genou 2");
    fireEvent.press(screen.getByLabelText("Fermer sans enregistrer"));
    const [, , buttons] = alertSpy.mock.calls[alertSpy.mock.calls.length - 1] as [string, string, { text: string; style?: string; onPress?: () => void }[]];
    expect(buttons.map((button) => [button.text, button.style])).toEqual([["Confirmer", "destructive"], ["Annuler", "cancel"]]);
    act(() => buttons[1]!.onPress?.());
    await flush();
    expect(mockBack).not.toHaveBeenCalled();
    expect(screen.getByTestId("program-name").props.value).toBe("Genou 2");
    expect((await programs.getProgram(program.id))?.name).toBe(program.name);
    alertSpy.mockRestore();
  });

  it("D-716 : croix sans modification — fermeture directe, sans question", async () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const program = await createProgram();
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(screen.getByLabelText("Fermer sans enregistrer"));
    expect(alertSpy).not.toHaveBeenCalled();
    await flush();
    expect(mockBack).toHaveBeenCalledTimes(1);
    alertSpy.mockRestore();
  });

  it("Hermann, 18/12/2026 : une coche de la planification sans changement ne fait pas apparaître « Enregistrer »", async () => {
    const program = await createProgram();
    const created = await createRoutineBeforeStart(planning, { ...routineDraft(), programId: program.id });
    if (created.status !== "SAVED") throw new Error(created.status);
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await planning.updateRoutine(created.routine.id, { ...routineDraft(), programId: program.id });
    await runFocus();
    await flush();
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: true });
  });

  it("p4-rattacher : plusieurs routines rendues par la feuille, écrites à l'enregistrement ; « Ajuster les dates » retire les créneaux hors période (lot 2, D-635)", async () => {
    const requests: relay.ProgramSheetRequest[] = [];
    const spy = jest.spyOn(relay, "requestProgramSheet").mockImplementation((request) => {
      requests.push(request);
    });
    const program = await createProgram();
    const first = await createRoutineBeforeStart(planning, routineDraft({ name: "Hanche" }));
    const second = await createRoutineBeforeStart(planning, 
      routineDraft({ name: "Dos", repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: "2030-10-10" } } }),
    );
    if (first.status !== "SAVED" || second.status !== "SAVED") throw new Error("routine");
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    showDayStrip();
    openMenu();
    fireEvent.press(screen.getByTestId("program-attach"));
    expect(mockPush).toHaveBeenCalledWith("/program-attach");
    const request = requests[0];
    if (request?.kind !== "attach") throw new Error("attach");
    expect(request.period).toEqual({ start: "2030-08-01", end: "2030-09-30" });
    act(() =>
      request.onAttach([
        { routine: first.routine, period: request.period },
        { routine: second.routine, period: request.period },
      ]),
    );
    await flush();
    expect(screen.getByTestId(`program-plan-routine-${first.routine.id}`)).toBeTruthy();
    expect(screen.getByTestId(`program-plan-routine-${second.routine.id}`)).toBeTruthy();
    expect((await planning.getRoutine(first.routine.id))?.programId).toBeUndefined();
    fireEvent.press(saveButton());
    await flush();
    expect((await planning.getRoutine(first.routine.id))?.programId).toBe(program.id);
    expect((await planning.getRoutine(second.routine.id))?.programId).toBe(program.id);
    const counts = await planning.periodSlotCountsFor([(await planning.getRoutine(second.routine.id))!], "2030-08-01", "2030-09-30");
    expect(counts.get(second.routine.id)?.outside).toBe(0);
    spy.mockRestore();
  });

  it("« Enregistrer » enregistre ; la croix ferme sans enregistrer", async () => {
    const program = await createProgram();
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.changeText(screen.getByTestId("program-name"), "Genou 2");
    fireEvent.press(screen.getByLabelText("Fermer sans enregistrer"));
    expect((await programs.getProgram(program.id))?.name).toBe("Rééducation genou");
    fireEvent.press(saveButton());
    await flush();
    expect((await programs.getProgram(program.id))?.name).toBe("Genou 2");
    // L'objectif enregistré est conservé sans affichage (D-633).
    expect((await programs.getProgram(program.id))?.objective).toBe("Retrouver mobilité");
    expect(mockBack).toHaveBeenCalled();
  });

  // [« Dupliquer : copie sans dates (« Enregistrer » grisé), nom « (copie) », suivi repris » (`duplicateOf`) — remplacé par D-696 :
  // feuille « Dupliquer le programme » du catalogue, testée plus haut.]

  it("suivi de la douleur sans accord : fenêtre de consentement dans l'écran (contre-recette du 23/11, a) ; Annuler laisse désactivé, Autoriser active", async () => {
    const program = await createProgram();
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    // D-633, 20/12/2026 : la ligne est dans la modale des dates.
    openPeriod("program-start-date");
    fireEvent(screen.getByTestId("program-pain-switch"), "valueChange", true);
    await flush();
    expect(mockPush).not.toHaveBeenCalled();
    expect(mockBack).not.toHaveBeenCalled();
    expect(screen.getByTestId("wheel-picker-overlay")).toBeTruthy();
    expect(screen.getByTestId("pain-consent")).toBeTruthy();
    // Recette du 20/12/2026 : fenêtre présentée par la modale des dates (une seconde `Modal` à la racine n'apparaît pas sur iOS).
    expect(within(screen.getByTestId("program-period-popover")).getByTestId("pain-consent")).toBeTruthy();
    fireEvent.press(screen.getByTestId("pain-consent-cancel"));
    await flush();
    expect(screen.queryByTestId("pain-consent")).toBeNull();
    expect(screen.getByTestId("program-pain-switch").props.value).toBe(false);
    expect(await programs.painConsentAt()).toBeNull();
    fireEvent(screen.getByTestId("program-pain-switch"), "valueChange", true);
    await flush();
    fireEvent.press(screen.getByTestId("pain-consent-allow"));
    await flush();
    expect(screen.queryByTestId("pain-consent")).toBeNull();
    expect(screen.getByTestId("program-pain-switch").props.value).toBe(true);
    expect(await programs.painConsentAt()).toBe(NOW.toISOString());
    fireEvent(screen.getByTestId("program-pain-switch"), "valueChange", false);
    fireEvent(screen.getByTestId("program-pain-switch"), "valueChange", true);
    await flush();
    expect(screen.queryByTestId("pain-consent")).toBeNull();
    expect(screen.getByTestId("program-pain-switch").props.value).toBe(true);
    expect(mockPush).not.toHaveBeenCalled();
  });

  // [La croix gardait la modification de la routine rattachée dans la modale — remplacé le 25/12/2026 (M, Hermann : « Oui, la croix
  // d'un programme doit annuler tout ce qui a été fait depuis l'ouverture du programme »).]
  it("contre-recette du 23/11 (l) : toucher la ligne d'une routine l'ouvre en modification ; une routine rattachée dans l'écran est relue au retour ; recette du 25/12 (M) : elle s'ouvre rattachée, la croix annule sa modification", async () => {
    const requests: relay.ProgramSheetRequest[] = [];
    const spy = jest.spyOn(relay, "requestProgramSheet").mockImplementation((request) => {
      requests.push(request);
    });
    const program = await createProgram();
    const own = await createRoutineBeforeStart(planning, { ...routineDraft({ name: "Genou" }), programId: program.id });
    const free = await createRoutineBeforeStart(planning, routineDraft({ name: "Hanche" }));
    if (own.status !== "SAVED" || free.status !== "SAVED") throw new Error("routine");
    const view = render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    openRoutineCard(own.routine.id);
    fireEvent.press(screen.getByTestId("program-routine-card-planning")); // D-727 : la ligne Planification ouvre la planification.
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/planning", params: { routineId: own.routine.id } });
    // Le bouton « + » reste utilisable avec une routine sélectionnée (Hermann, 02/01/2027, cahier 914).
    fireEvent.press(screen.getByTestId(`program-plan-routine-${own.routine.id}`));
    openMenu();
    fireEvent.press(screen.getByTestId("program-attach"));
    const request = requests[0];
    if (request?.kind !== "attach") throw new Error("attach");
    act(() => request.onAttach([{ routine: free.routine, period: request.period }]));
    await flush();
    openRoutineCard(free.routine.id);
    fireEvent.press(screen.getByTestId("program-routine-card-planning")); // D-727 : la ligne Planification ouvre la planification.
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/planning", params: { routineId: free.routine.id } });
    // Ouverte déjà rattachée à ce programme (ligne Paliers), sans rien écrire.
    expect(takeRoutineOpening(free.routine.id)?.routine.programId).toBe(program.id);
    expect((await planning.getRoutine(free.routine.id))?.programId ?? null).toBeNull();
    // D-716 (26/12/2026) : la coche de la planification valide la modification dans le brouillon, sans l'écrire. [Modification écrite
    // par la planification, rétablie par la croix — remplacé.]
    await validateFromPlanning(free.routine.id, { ...routineDraft({ name: "Hanche droite" }), startDate: free.routine.startDate, entries: free.routine.entries });
    await runFocus();
    expect(screen.getByTestId("program-routine-card-name").props.children).toBe("Hanche droite");
    expect((await planning.getRoutine(free.routine.id))?.name).toBe("Hanche");
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    fireEvent.press(screen.getByLabelText("Fermer sans enregistrer"));
    const [, message, buttons] = alertSpy.mock.calls[alertSpy.mock.calls.length - 1] as [string, string, { text: string; onPress?: () => void }[]];
    expect(message).toBe("Confirmer rétablit le programme, ses routines et leurs paliers tels qu’ils étaient à l’ouverture."); // D-716. [« Les routines modifiées depuis le programme… » — remplacé.]
    act(() => buttons[0]!.onPress?.());
    alertSpy.mockRestore();
    view.unmount();
    await flush();
    expect((await planning.getRoutine(free.routine.id))?.name).toBe("Hanche");
    expect((await planning.getRoutine(free.routine.id))?.programId ?? null).toBeNull();
    expect(await planning.getRoutine(own.routine.id)).not.toBeNull();
    spy.mockRestore();
  });
});

describe("Lot 3 — période du programme (D-633, D-673)", () => {
  it("carte unique (PROG 13c) : Début ouvre le calendrier de la planification dans la carte ; nouveau début, durée gardée ; Fin bornée par le début", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    expect(screen.queryByTestId("program-period")).toBeNull();
    expect(within(screen.getByTestId("program-duration")).getByText("13 semaines")).toBeTruthy();
    openPeriod("program-start-date");
    expect(screen.getByTestId("program-period")).toBeTruthy();
    // Hermann, 18/12/2026 : « Pendant » devient « Durée ». [« Pendant » — remplacé.]
    expect(within(screen.getByTestId("program-period-duration")).getByText("Durée")).toBeTruthy();
    // D-633, 20/12/2026 : « Fin » devient « Date de fin » ; plus de ligne « Date de fin fixe ».
    expect(within(screen.getByTestId("program-period-end")).getByText("Date de fin")).toBeTruthy();
    expect(screen.queryByText("Date de fin fixe")).toBeNull();
    // Recette du 12/12/2026 : un calendrier par tiroir (Début, Fin), créés à l'ouverture de la modale et seulement découverts ; seul
    // celui de la ligne choisie est ouvert (les autres, fermés, sont masqués à VoiceOver et ne reçoivent pas les touchers).
    expect(screen.UNSAFE_getAllByType(DateCalendar)).toHaveLength(2);
    expect(screen.getByTestId("program-period-start-drawer", { includeHiddenElements: true }).props.accessibilityElementsHidden).toBe(false);
    expect(screen.getByTestId("program-period-end-drawer", { includeHiddenElements: true }).props.accessibilityElementsHidden).toBe(true);
    expect(screen.getByTestId("program-period-duration-drawer", { includeHiddenElements: true }).props.pointerEvents).toBe("none");
    let picker = within(screen.getByTestId("program-period-start-drawer")).UNSAFE_getByType(DatePicker);
    expect(picker.props.range).toBeUndefined();
    act(() => picker.props.onDateChange(new Date(2030, 9, 1, 12, 0)));
    // Sans fin fixe : la durée est gardée, la fin suit (D-633, D-673).
    expect(within(screen.getByTestId("program-start-date")).getByText("1er oct. 2030")).toBeTruthy();
    expect(within(screen.getByTestId("program-end-date")).getByText("30 déc. 2030")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-period-end"));
    // Recette du 12/12/2026 : calendrier dans le tiroir de la ligne choisie.
    expect(screen.getByTestId("program-period-end-drawer").props.accessibilityElementsHidden).toBe(false);
    picker = within(screen.getByTestId("program-period-end-drawer")).UNSAFE_getByType(DatePicker);
    expect((picker.props.range as { start: Date }).start.getDate()).toBe(1);
    act(() => picker.props.onDateChange(new Date(2030, 11, 2, 12, 0)));
    // 63 jours : 9 semaines.
    expect(within(screen.getByTestId("program-duration")).getByText("9 semaines")).toBeTruthy();
    // Recette du 12/12/2026 : un toucher sur le fond grisé ferme la modale. [Nouveau toucher du bloc — remplacé.]
    expect(screen.getByTestId("program-period-popover")).toBeTruthy();
    closePeriod();
    expect(screen.queryByTestId("program-period")).toBeNull();
  });

  it("D-673 : « Date de fin fixe » — cadenas dans le résumé ; nouveau début : la fin reste, la durée devient la variable ; enregistrée", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openPeriod("program-start-date");
    expect(screen.queryByTestId("program-end-fixed-lock")).toBeNull();
    expect(saveButton()).toBeDisabled();
    // D-633, 20/12/2026 : cadenas bleu devant la date — ouvert (fin libre), le toucher le ferme (fin fixe).
    expect(screen.getByTestId("program-end-lock").props.accessibilityLabel).toBe("Date de fin libre");
    expect(screen.getByTestId("program-end-lock-open")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-end-lock"));
    expect(screen.getByTestId("program-end-lock").props.accessibilityLabel).toBe("Date de fin fixe");
    expect(screen.getByTestId("program-end-lock-closed")).toBeTruthy();
    expect(screen.getByTestId("program-end-fixed-lock")).toBeTruthy();
    act(() => within(screen.getByTestId("program-period-start-drawer")).UNSAFE_getByType(DatePicker).props.onDateChange(new Date(2030, 9, 1, 12, 0)));
    expect(within(screen.getByTestId("program-end-date")).getByText("14 déc. 2030")).toBeTruthy();
    expect(within(screen.getByTestId("program-duration")).getByText("75 jours")).toBeTruthy();
    // Recette du 12/12/2026 : « Enregistrer » ne change pas tant que la modale est ouverte ; à sa fermeture, il devient actif ; rouverte,
    // elle montre les choix faits.
    expect(saveButton()).toBeDisabled();
    closePeriod();
    expect(saveButton()).toBeEnabled();
    openPeriod("program-start-date");
    expect(screen.getByTestId("program-end-lock").props.accessibilityLabel).toBe("Date de fin fixe");
    expect(within(screen.getByTestId("program-period-start")).getByText("1er oct. 2030")).toBeTruthy();
    closePeriod();
    fireEvent.press(saveButton());
    await flush();
    expect(await programs.getProgram(program.id)).toMatchObject({ startDate: "2030-10-01", endDate: "2030-12-14", endFixed: true });
  });

  it("D-694 (PROG 13e) : dernière ligne « Thème de couleurs » — six pastilles ; liste des 9 thèmes, choisi en bleu coché ; appliqué tout de suite ; enregistré", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    expect(screen.queryByTestId("program-period-theme")).toBeNull();
    openPeriod("program-start-date");
    const row = screen.getByTestId("program-period-theme");
    expect(within(row).getByText("Thème de couleurs")).toBeTruthy();
    // Valeur : les six pastilles du thème choisi (Doux par défaut), sans son nom.
    expect(within(row).queryByText("Doux")).toBeNull();
    const dot = (index: number) => StyleSheet.flatten(screen.getByTestId(`program-period-theme-dots-${index}`).props.style).backgroundColor;
    expect([0, 1, 2, 3, 4, 5].map(dot)).toEqual(["#E6E1FA", "#D5F0E3", "#FCE3D3", "#D7E9F8", "#F4EBCF", "#F7DCE6"]);
    // Fermée tant que la ligne n'est pas touchée ; un toucher la déploie comme les autres lignes (Début se referme).
    expect(screen.getByTestId("program-period-theme-drawer", { includeHiddenElements: true }).props.accessibilityElementsHidden).toBe(true);
    fireEvent.press(row);
    expect(screen.getByTestId("program-period-theme-drawer").props.accessibilityElementsHidden).toBe(false);
    expect(screen.getByTestId("program-period-start-drawer", { includeHiddenElements: true }).props.accessibilityElementsHidden).toBe(true);
    const list = screen.getByTestId("program-period-theme-list");
    for (const name of ["Doux", "Nature", "Océan", "Bleu", "Violet", "Rose", "Sauge", "Ardoise", "Terracotta"]) expect(within(list).getByText(name)).toBeTruthy();
    expect(screen.getByTestId("program-period-theme-DOUX-check")).toBeTruthy();
    expect(screen.queryByTestId("program-period-theme-OCEAN-check")).toBeNull();
    fireEvent.press(screen.getByTestId("program-period-theme-OCEAN"));
    // Hermann, 20/12/2026 : le choix d'un thème referme directement la liste des couleurs.
    expect(screen.getByTestId("program-period-theme-drawer", { includeHiddenElements: true }).props.accessibilityElementsHidden).toBe(true);
    // Appliqué tout de suite : coche et pastilles du nouveau thème.
    expect(screen.getByTestId("program-period-theme-OCEAN-check", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId("program-period-theme-DOUX-check", { includeHiddenElements: true })).toBeNull();
    expect(StyleSheet.flatten(within(list).getByText("Océan", { includeHiddenElements: true }).props.style).color).toBe(colors.primary);
    expect(dot(0)).toBe("#D3E6F5");
    closePeriod();
    expect(saveButton()).toBeEnabled();
    fireEvent.press(saveButton());
    await flush();
    expect((await programs.getProgram(program.id))!.phaseTheme).toBe("OCEAN");
  });

  // Hermann, 22/12/2026 (« Modale des dates — ligne Thème de couleurs », PROG 13e) : la ligne monte en haut de la carte, la liste entière
  // dessous ; elle redescend à sa place à la sélection d'un thème ou à un nouvel appui. Une suite verte ne valide pas le rendu.
  it("recette du 27/12/2026 : modale des dates ouverte depuis le programme — en-tête (croix, « Programme », coche) hors de la zone qui défile", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openPeriod("program-start-date");
    const scroll = screen.getByTestId("program-period-popover-scroll");
    expect(within(scroll).queryByTestId("program-period-validate")).toBeNull();
    expect(screen.getByTestId("program-period-validate")).toBeTruthy();
    expect(within(scroll).getByTestId("program-period-theme")).toBeTruthy();
  });

  // Recette du 27/12/2026 (réponse « A » à l'analyse du défilement) : la ligne du thème monte en haut de la carte d'un seul mouvement avec
  // la liste — porté par `RevealScrollView` et `PeriodDrawer` (`revealAnchor`), testés dans `src/shared/ui/__tests__/RevealScrollView.test.tsx`
  // et `revealPlan.test.ts`. [Test du défilement mené par l'écran (`scrollTo` différé puis valeur animée) — remplacé.]
  it("thème de couleurs : la liste des thèmes est dévoilée depuis la ligne du thème, dans la zone qui défile de la carte", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openPeriod("program-start-date");
    const scroll = screen.getByTestId("program-period-popover-scroll");
    expect(within(scroll).getByTestId("program-period-theme")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-period-theme"));
    expect(within(scroll).getByTestId("program-period-theme-drawer").props.accessibilityElementsHidden).toBe(false);
    fireEvent.press(screen.getByTestId("program-period-theme-OCEAN"));
    expect(screen.getByTestId("program-period-theme-drawer", { includeHiddenElements: true }).props.accessibilityElementsHidden).toBe(true);
  });

  it("thème de couleurs : carte entièrement visible — aucun défilement", async () => {
    const scrollTo = jest.spyOn(ScrollView.prototype, "scrollTo").mockImplementation(() => undefined);
    try {
      const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
      render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
      await flush();
      openPeriod("program-start-date");
      const scroll = screen.getByTestId("program-period-popover-scroll");
      fireEvent(scroll, "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 800 } } });
      fireEvent(scroll, "contentSizeChange", 360, 380);
      fireEvent(screen.getByTestId("program-period-theme"), "layout", { nativeEvent: { layout: { x: 0, y: 330, width: 360, height: 44 } } });
      scrollTo.mockClear();
      fireEvent.press(screen.getByTestId("program-period-theme"));
      expect(scrollTo).not.toHaveBeenCalled();
    } finally {
      scrollTo.mockRestore();
    }
  });

  // Recette du 27/12/2026 (Hermann : « Création d'un programme, affichage de la modale, la photo est là. Enregistrement du programme,
  // ouverture du programme, ouverture de la modale : pas de photo » ; « corrige le défilé du thème de couleur »). Rendu non validé ici.
  it("recette du 27/12/2026 : programme enregistré avec un format — photo du format en tête de la modale ; liste des thèmes calée en haut", async () => {
    const program = await createProgram({ format: "DELOAD" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openPeriod("program-start-date");
    expect(screen.getByTestId("program-period-photo")).toBeTruthy();
    expect(screen.getByTestId("program-period-validate")).toBeTruthy();
    const drawer = screen.getByTestId("program-period-theme-drawer", { includeHiddenElements: true });
    const content = StyleSheet.flatten((drawer.children[0] as unknown as { props: { style: unknown } }).props.style as never) as { top?: number };
    expect(content.top).toBe(0);
  });

  // Recette du 25/12/2026 (Hermann : « Modale Date du programme, appui sur thème couleur : le bas de la modale ne doit pas bouger, seul
  // le haut s'élève en tiroir et redescend lorsque le thème est sélectionné »). Une suite verte ne valide pas le rendu.
  it("thème de couleurs : bas de la carte fixe pendant le choix, de nouveau centrée une fois la liste refermée", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openPeriod("program-start-date");
    const layerStyle = () => StyleSheet.flatten(screen.getByTestId("program-period-popover-layer").props.style);
    // Calque de 844, carte centrée de 140 à 640 : 204 sous la carte.
    fireEvent(screen.getByTestId("program-period-popover-layer"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 844 } } });
    fireEvent(screen.getByTestId("program-period-popover-panel"), "layout", { nativeEvent: { layout: { x: 16, y: 140, width: 358, height: 500 } } });
    expect(layerStyle().justifyContent).toBe("center");
    jest.useFakeTimers();
    try {
      fireEvent.press(screen.getByTestId("program-period-theme"));
      // Bas fixe : la carte grandit par le haut.
      expect(layerStyle()).toEqual(expect.objectContaining({ justifyContent: "flex-end", paddingBottom: 204 }));
      fireEvent.press(screen.getByTestId("program-period-theme-OCEAN"));
      // Liste en train de se refermer : bas toujours fixe, la carte redescend par le haut.
      expect(layerStyle()).toEqual(expect.objectContaining({ justifyContent: "flex-end", paddingBottom: 204 }));
      act(() => jest.advanceTimersByTime(CIRCUIT_HIDE_DURATION_MS));
      expect(layerStyle().justifyContent).toBe("center");
    } finally {
      jest.useRealTimers();
    }
  });

  // Recette du 26/12/2026, écart d (constat maintenu) : carte ouverte depuis une date, calendrier déplié refermé par l'appui sur le thème —
  // la carte ne retrouve pas sa hauteur du moment où le bas a été figé ; elle n'est pas recentrée (son bas remonterait d'un coup).
  it("thème de couleurs : la carte plus basse après le choix garde son bas ; recentrée seulement à sa hauteur d'avant", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openPeriod("program-start-date");
    const layer = () => screen.getByTestId("program-period-popover-layer");
    const layerStyle = () => StyleSheet.flatten(layer().props.style);
    const panelAt = (y: number, height: number) =>
      fireEvent(screen.getByTestId("program-period-popover-panel"), "layout", { nativeEvent: { layout: { x: 16, y, width: 358, height } } });
    fireEvent(layer(), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 844 } } });
    panelAt(140, 500);
    jest.useFakeTimers();
    try {
      fireEvent.press(screen.getByTestId("program-period-theme"));
      expect(layerStyle()).toEqual(expect.objectContaining({ justifyContent: "flex-end", paddingBottom: 204 }));
      fireEvent.press(screen.getByTestId("program-period-theme-OCEAN"));
      // Calendrier du Début refermé pendant le mouvement : carte de 380 ; liste refermée, bas toujours au même endroit.
      panelAt(260, 380);
      act(() => jest.advanceTimersByTime(CIRCUIT_HIDE_DURATION_MS));
      expect(layerStyle()).toEqual(expect.objectContaining({ justifyContent: "flex-end", paddingBottom: 204 }));
      // Revenue à sa hauteur d'avant, fin du mouvement : de nouveau centrée, sans saut.
      panelAt(140, 500);
      act(() => jest.advanceTimersByTime(CIRCUIT_HIDE_DURATION_MS));
      expect(layerStyle().justifyContent).toBe("center");
    } finally {
      jest.useRealTimers();
    }
  });

  it("Durée : roue native à deux colonnes, nombre et jours | semaines (D-633) ; l'unité convertit la valeur ; Fin recalculée", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-15" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    // 92 jours : la durée s'affiche en jours.
    expect(within(screen.getByTestId("program-duration")).getByText("92 jours")).toBeTruthy();
    openPeriod("program-duration");
    expect(screen.getByTestId("program-period")).toBeTruthy();
    const wheel = durationWheel();
    expect(wheel.props.columns).toHaveLength(2);
    expect(wheel.props.columns[0].selected).toBe(92);
    // Hermann, 18/12/2026 : jours | semaines | mois.
    expect(wheel.props.columns[1].values).toEqual([0, 1, 2]);
    act(() => wheel.props.columns[1].onChange(1));
    // 92 jours → 14 semaines (plus petite durée qui couvre la période).
    expect(within(screen.getByTestId("program-duration")).getByText("14 semaines")).toBeTruthy();
    expect(within(screen.getByTestId("program-end-date")).getByText("21 déc. 2030")).toBeTruthy();
    act(() => durationWheel().props.columns[0].onChange(13));
    expect(within(screen.getByTestId("program-end-date")).getByText("14 déc. 2030")).toBeTruthy();
    closePeriod();
    fireEvent.press(saveButton());
    await flush();
    expect((await programs.getProgram(program.id))?.endDate).toBe("2030-12-14");
  });

  it("Durée en mois (Hermann, 18/12/2026) : l'unité convertit la valeur ; fin au même quantième moins un jour", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-15" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openPeriod("program-duration");
    act(() => durationWheel().props.columns[1].onChange(2));
    // 15/09 → 15/12 : 4 mois couvrent la période (3 mois finissent le 14/12).
    expect(durationWheel().props.columns[1].selected).toBe(2);
    expect(durationWheel().props.columns[0].selected).toBe(4);
    expect(within(screen.getByTestId("program-end-date")).getByText("14 janv. 2031")).toBeTruthy();
    act(() => durationWheel().props.columns[0].onChange(3));
    expect(within(screen.getByTestId("program-end-date")).getByText("14 déc. 2030")).toBeTruthy();
    expect(durationWheel().props.columns[0].selected).toBe(3);
    // Hermann, 19/12/2026 : choix en mois et période d'un nombre exact de mois → « 3 mois » dans la ligne Durée.
    expect(within(screen.getByTestId("program-duration")).getByText("3 mois")).toBeTruthy();
    // Choix en semaines : durée réelle (13 semaines et 1 jour → en jours).
    act(() => durationWheel().props.columns[1].onChange(1));
    expect(within(screen.getByTestId("program-duration")).queryByText("3 mois")).toBeNull();
  });

  it("Hermann, 19/12/2026 (« Oui ») : l'unité choisie en mois est enregistrée avec le programme — « 3 mois » retrouvé à la réouverture", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-15" });
    const view = render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openPeriod("program-duration");
    act(() => durationWheel().props.columns[1].onChange(2));
    act(() => durationWheel().props.columns[0].onChange(3));
    closePeriod();
    await flush();
    fireEvent.press(saveButton());
    await flush();
    expect((await programs.getProgram(program.id))?.durationUnit).toBe("MONTH");
    view.unmount();
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    expect(within(screen.getByTestId("program-duration")).getByText("3 mois")).toBeTruthy();
  });

  it("D-543 : raccourcir la période demande « N créneaux seront supprimés » ; Annuler n'enregistre rien, Confirmer enregistre et supprime", async () => {
    const program = await createProgram({ startDate: "2030-08-01", endDate: "2030-09-30" });
    const created = await createRoutineBeforeStart(planning, { ...routineDraft(), programId: program.id });
    if (created.status !== "SAVED") throw new Error(created.status);
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    openPeriod("program-duration");
    act(() => durationWheel().props.columns[0].onChange(24));
    expect(within(screen.getByTestId("program-end-date")).getByText("24 août 2030")).toBeTruthy();
    // Recette du lot 2 (l2-raccourcir) : la question s'ouvre dès la roue fermée, avant l'enregistrement.
    await flush();
    expect(screen.queryByText("5 créneaux seront supprimés")).toBeNull();
    closePeriod();
    await flush();
    expect(screen.getByText("5 créneaux seront supprimés")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-period-check-cancel"));
    await flush();
    expect(within(screen.getByTestId("program-end-date")).getByText("30 sept. 2030")).toBeTruthy();
    expect(screen.queryByText("5 créneaux seront supprimés")).toBeNull();
    expect((await programs.getProgram(program.id))?.endDate).toBe("2030-09-30");
    openPeriod("program-duration");
    act(() => durationWheel().props.columns[0].onChange(24));
    closePeriod();
    await flush();
    fireEvent.press(screen.getByTestId("program-period-check-confirm"));
    await flush();
    expect((await programs.getProgram(program.id))?.endDate).toBe("2030-09-30");
    fireEvent.press(saveButton());
    await flush();
    expect(screen.queryByTestId("program-shortened-card")).toBeNull();
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect((await programs.getProgram(program.id))?.endDate).toBe("2030-08-24");
    const stored = await planning.getRoutine(created.routine.id);
    if (stored === null) throw new Error("routine");
    expect((await planning.periodSlotCountsFor([stored], "2030-08-25", "2030-09-30")).get(stored.id)?.inside).toBe(0);
    expect((await planning.periodSlotCountsFor([stored], "2030-08-10", "2030-08-24")).get(stored.id)?.inside).toBe(15);
  });

  it("recette du lot 2 (11/12/2026, l2-allonger) : la fin d'une routine liée n'est écrite qu'à l'enregistrement (liste des routines retirée le 13/12/2026)", async () => {
    const program = await createProgram({ startDate: "2030-08-01", endDate: "2030-08-29" });
    const created = await createRoutineBeforeStart(planning, { ...routineDraft(), programId: program.id });
    if (created.status !== "SAVED") throw new Error(created.status);
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    openPeriod("program-duration");
    act(() => durationWheel().props.columns[0].onChange(41));
    await flush();
    expect(screen.queryByText("1 créneau sera supprimé")).toBeNull();
    expect((await planning.getRoutine(created.routine.id))?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-29" });
  });

  it("lot 2 (D-635, A-E3) : routine qui déborde déjà — « Ajuster les dates » / « Annuler » à l'enregistrement", async () => {
    const program = await createProgram({ startDate: "2030-08-01", endDate: "2030-08-31" });
    const created = await createRoutineBeforeStart(planning, {
      ...routineDraft(),
      repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: "2030-09-10" } },
    });
    if (created.status !== "SAVED") throw new Error(created.status);
    await programs.attachRoutine(created.routine.id, program.id);
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    // A-E1 : rien n'a changé — « Enregistrer » grisé ; un changement (nom) l'active.
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.changeText(screen.getByTestId("program-name"), "Genou");
    fireEvent.press(saveButton());
    await flush();
    expect(screen.getByText("10 créneaux sont en dehors de la période du programme")).toBeTruthy();
    expect(screen.getByText("Ajuster les dates")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-outside-cancel"));
    await flush();
    expect(mockBack).not.toHaveBeenCalled();
    expect((await planning.getRoutine(created.routine.id))?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-09-10" });
    fireEvent.press(saveButton());
    await flush();
    fireEvent.press(screen.getByTestId("program-outside-confirm"));
    await flush();
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect((await planning.getRoutine(created.routine.id))?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-31" });
  });

  it("x5 : fenêtre de consentement — titre centré au token des modales (18), texte de Hermann recopié tel quel", async () => {
    const program = await createProgram();
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openPeriod("program-start-date");
    fireEvent(screen.getByTestId("program-pain-switch"), "valueChange", true);
    await flush();
    const title = screen.getAllByText("Suivi de la douleur").find((node) => node.props.accessibilityRole === "header")!;
    expect(Object.assign({}, ...[title.props.style].flat())).toMatchObject({ fontSize: 18, fontWeight: "600", textAlign: "center" });
    expect(
      screen.getByText("Une échelle de douleur et la zone concernée vous seront demandés avant et après chaque séance exécutée dans ce programme"),
    ).toBeTruthy();
  });
});

/** Texte complet d'un `Text` et de ses valeurs imbriquées. */
function textOf(node: { props: { children?: unknown } }): string {
  const walk = (value: unknown): string => {
    if (value === null || value === undefined || typeof value === "boolean") return "";
    if (typeof value === "string" || typeof value === "number") return String(value);
    if (Array.isArray(value)) return value.map(walk).join("");
    if (typeof value === "object" && "props" in (value as object)) {
      const props = (value as { props: { children?: unknown; label?: unknown } }).props;
      // « Valeur modifiable » de la phrase : son libellé.
      return typeof props.label === "string" ? props.label : walk(props.children);
    }
    return "";
  };
  return walk(node.props.children);
}
const phrase = () => textOf(screen.getByTestId("program-setting-phrase"));

/** D-690 : carte des repos (carte centrée). */
const openStructure = () => fireEvent.press(screen.getByTestId("program-setting"));
// Hermann, 16/12/2026 : la coche ferme en gardant les changements (un toucher en dehors ne ferme plus). [Fond grisé — remplacé.]
const closeStructure = () => fireEvent.press(screen.getByTestId("program-structure-header-validate"));
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));
/**
 * D-702 : « Ajouter un repos » — le repos ajouté est déplié ; ses tiroirs (`DrawerReveal`) terminent leur ouverture avant la suite.
 * [Interrupteur « Repos » (D-690) — remplacé.]
 */
const addRest = async () => {
  fireEvent.press(screen.getByTestId("program-structure-add-rest"));
  await settle();
};
/**
 * Hermann, 16/12/2026 : un repos ajouté est « Une fois », 1 jour, à la date du jour (ou le premier jour possible), intégré. Les tests
 * des repos périodiques partent du réglage par défaut d'avant (2 jours, fin de période, chaque période), réglé ici à la main.
 */
const enableRest = async () => {
  await addRest();
  // « Fin de semaine » (ou de période) dans le segmenté : repos périodique, chaque période.
  fireEvent.press(screen.getByTestId("program-structure-cadence"));
  fireEvent.press(screen.getByTestId("program-structure-rhythm-segmented-period_end", { includeHiddenElements: true }));
  fireEvent.press(screen.getByTestId("program-structure-cadence"));
  act(() => structureWheel("program-structure-rest-count-wheel")[0]!.onChange(2));
  await settle();
};
/** D-702 : toucher la synthèse d'un repos le déplie (ou le replie). */
const toggleRestRow = async (id: string) => {
  fireEvent.press(screen.getByTestId(`program-structure-rest-${id}-swipe-card`));
  await settle();
};
const restTitle = (id: string) => textOf(screen.getByTestId(`program-structure-rest-${id}-title`));
const restDetail = (id: string) => textOf(screen.getByTestId(`program-structure-rest-${id}-detail`));
const structureRow = (key: string) => screen.getByTestId(`program-structure-${key}`);
/** Récurrence : segmenté sur mesure ; la ligne est ouverte avant de toucher. */
const rhythmOption = (value: string) => screen.getByTestId(`program-structure-rhythm-segmented-${value.toLowerCase()}`, { includeHiddenElements: true });
const chooseRhythm = async (value: "PERIOD_START" | "CUSTOM" | "PERIOD_END") => {
  if (!structureRow("cadence").props.accessibilityState.selected) fireEvent.press(structureRow("cadence"));
  fireEvent.press(rhythmOption(value));
  // Premier repos en tiroir : son mouvement se termine avant la suite.
  await settle();
};
const customRhythm = () => chooseRhythm("CUSTOM");
const structureHint = (key: string) => textOf(screen.getByTestId(`program-structure-${key}-hint`));
const segmented = (drawer: string) => within(screen.getByTestId(`program-structure-${drawer}-drawer`, { includeHiddenElements: true })).UNSAFE_getByType(SwiftUIPicker);
const structureWheel = (firstColumn: string) =>
  screen.UNSAFE_root.findAll((node) => Array.isArray(node.props.columns) && (node.props.columns as { testID?: string }[])[0]?.testID === firstColumn)[0]!.props.columns as {
    onChange: (value: number) => void;
  }[];
/** D-698 : segmenté « À une date | À une échéance » en tête du tiroir du premier ou du dernier repos (avant la roulette). */
const bound = (drawer: string) => within(screen.getByTestId(`program-structure-${drawer}-drawer`, { includeHiddenElements: true })).UNSAFE_getAllByType(SwiftUIPicker)[0]!;
const structureCalendar = (drawer: string) => within(screen.getByTestId(`program-structure-${drawer}-drawer`, { includeHiddenElements: true })).UNSAFE_getByType(DatePicker);
const lastSetting = async (programId: string) => {
  const versions = await programs.calendarVersions(programId);
  return versions[versions.length - 1]!.setting;
};
/** D-702 : premier repos de la liste, sans son identité ni son placement (forme d'avant la liste). */
const firstRest = async (programId: string) => {
  const rest = (await lastSetting(programId)).rests[0];
  if (rest === undefined) return null;
  const { id: _id, mode: _mode, ...kept } = rest;
  return kept;
};
/** D-701 : ligne « Période » de la carte des dates ; segmenté natif en tête de son tiroir, roulette « N jours » dessous. */
const openPeriodRow = () => {
  openPeriod("program-start-date");
  fireEvent.press(screen.getByTestId("program-period-period"));
};
const periodSegmented = () => within(screen.getByTestId("program-period-period-drawer", { includeHiddenElements: true })).UNSAFE_getAllByType(SwiftUIPicker)[0]!;
const periodValue = () => textOf(screen.getByTestId("program-period-period-value"));
const periodHint = () => textOf(screen.getByTestId("program-period-period-hint"));

describe("D-690, D-702 — carte des repos du programme", () => {
  it("16/12/2026 : croix en haut à gauche (rétablit le réglage de l'ouverture), coche en haut à droite (garde) ; un toucher en dehors ne ferme pas", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    const before = phrase();
    openStructure();
    expect(screen.getByTestId("program-structure-header-cancel")).toBeTruthy();
    expect(textOf(screen.getByTestId("program-structure-header-title"))).toBe("Repos");
    // D-702 (Hermann, 22/12/2026) : en-tête de la carte de création — photo, titre en blanc, croix et coche sur la photo, hors de la zone
    // qui défile ; plus de titre texte ni de séparateur au-dessus de la liste.
    expect(screen.getByTestId("program-structure-header-photo")).toBeTruthy();
    expect(within(screen.getByTestId("program-structure-popover-scroll")).queryByTestId("program-structure-header")).toBeNull();
    expect(screen.queryByTestId("program-structure-header-header")).toBeNull();
    await enableRest();
    fireEvent.press(screen.getByTestId("program-structure-popover-scrim", { includeHiddenElements: true }));
    expect(screen.getByTestId("program-structure")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-structure-header-cancel"));
    await settle();
    expect(screen.queryByTestId("program-structure")).toBeNull();
    expect(phrase()).toBe(before);
    openStructure();
    await enableRest();
    closeStructure();
    await settle();
    expect(screen.queryByTestId("program-structure")).toBeNull();
    expect(phrase()).not.toBe(before);
  });

  it("16/12/2026 : valeurs par défaut d'un repos ajouté — Date du jour (ou premier jour possible), 1 jour, Une fois, intégré ; le suivant au premier jour libre", async () => {
    // Programme qui commence plus tard qu'aujourd'hui : premier jour possible = début du programme.
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openStructure();
    await addRest();
    expect(textOf(structureRow("date"))).toContain("15 sept. 2030");
    expect(textOf(structureRow("rest_length"))).toContain("1 jour");
    // D-702 (Hermann, 22/12/2026) : repos unique — Placement, Durée, Fréquence, Date. [Fréquence, Date, Durée, Placement (18/12) — remplacé.]
    const onceRows = screen.UNSAFE_root.findAll((node) => typeof node.props.testID === "string" && /^program-structure-(date|rest_length|cadence|placement)$/.test(node.props.testID) && typeof node.type !== "string");
    expect([...new Set(onceRows.map((node) => node.props.testID as string))]).toEqual(["placement", "rest_length", "cadence", "date"].map((key) => `program-structure-${key}`));
    expect(textOf(structureRow("cadence"))).toContain("Une fois");
    expect(textOf(structureRow("placement"))).toContain("Intégrés");
    expect(restDetail("rest-1")).toBe("Une fois");
    // Le suivant : mêmes valeurs, au premier jour libre.
    await addRest();
    expect(textOf(structureRow("date"))).toContain("16 sept. 2030");
    expect(textOf(structureRow("rest_length"))).toContain("1 jour");
    closeStructure();
    fireEvent.press(saveButton());
    await flush();
    expect((await lastSetting(program.id)).rests.map((rest) => [rest.once === true, rest.firstDate, rest.durationDays, rest.mode])).toEqual([
      [true, "2030-09-15", 1, "INTEGRATED"],
      [true, "2030-09-16", 1, "INTEGRATED"],
    ]);
  });

  it("la phrase ouvre la carte : titre « Repos », aucune ligne, « Ajouter un repos » ; repos réglé à 2 jours en fin de période, chaque période, déplié ; « Enregistrer » figé tant que la carte est ouverte", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    expect(phrase()).toBe("Par périodes glissantes de 7 jours, sans repos programmé.");
    openStructure();
    expect(textOf(screen.getByTestId("program-structure-header-title"))).toBe("Repos");
    // D-701 : la période a quitté cette carte ; D-702 : plus d'interrupteur.
    for (const key of ["period", "mode", "rest-switch"]) expect(screen.queryByTestId(`program-structure-${key}`)).toBeNull();
    expect(screen.queryByTestId("program-structure-rest_length")).toBeNull();
    expect(textOf(screen.getByTestId("program-structure-add-rest"))).toContain("Ajouter un repos");
    await enableRest();
    expect(phrase()).toBe("Par périodes glissantes de 7 jours, avec 2 jours de repos en fin de période, intégrés aux périodes.");
    expect(restTitle("rest-1")).toBe("2 jours chaque période");
    expect(restDetail("rest-1")).toBe("Fin de période");
    expect(screen.getByTestId("program-structure-rest-rest-1-swipe-card").props.accessibilityState).toMatchObject({ expanded: true });
    expect(textOf(structureRow("rest_length"))).toContain("2 jours");
    // Recette du 16/12/2026 : Premier repos aussi en rythme de période, « Début du programme » par défaut. [Absent (RP-3) — remplacé.]
    expect(textOf(structureRow("first"))).toContain("Début du programme");
    expect(textOf(structureRow("cadence"))).toContain("FréquenceChaque fin de période");
    expect(textOf(structureRow("last"))).toContain("Fin du programme");
    expect(structureHint("placement")).toBe("Les périodes de repos sont comptées dans la durée du programme, sa date de fin ne change pas.");
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: true });
    // Ligne touchée : déployée et surlignée ; la toucher de nouveau la referme.
    fireEvent.press(structureRow("cadence"));
    expect(structureRow("cadence").props.accessibilityState).toMatchObject({ selected: true });
    fireEvent.press(structureRow("cadence"));
    expect(structureRow("cadence").props.accessibilityState).toMatchObject({ selected: false });
    // Toucher la synthèse replie le repos.
    await toggleRestRow("rest-1");
    expect(screen.queryByTestId("program-structure-rest_length")).toBeNull();
    closeStructure();
    expect(screen.queryByTestId("program-structure")).toBeNull();
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
    fireEvent.press(saveButton());
    await flush();
    const saved = await lastSetting(program.id);
    expect(saved).toMatchObject({ rests: [{ id: "rest-1", mode: "INTEGRATED", durationDays: 2, cadenceDays: 10, rhythm: "PERIOD_END", everyPeriods: 1 }], prescribedDays: 91 });
    expect(saved.rests[0]).not.toHaveProperty("firstDate");
  });

  it("premier et dernier repos choisis au calendrier ; récurrence : le premier repos par défaut suit, une date choisie reste (C1)", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openStructure();
    await enableRest();
    await customRhythm();
    // Personnalisé : premier repos par défaut S + c − r ; « Tous les » avant la valeur.
    expect(textOf(structureRow("first"))).toContain("23 sept. 2030");
    expect(textOf(structureRow("cadence"))).toContain("Tous les 10 jours");
    act(() => structureWheel("program-structure-cadence-count-wheel")[0]!.onChange(7));
    expect(textOf(structureRow("first"))).toContain("20 sept. 2030");
    act(() => structureCalendar("first").props.onDateChange(new Date(2030, 8, 18, 12, 0)));
    expect(textOf(structureRow("first"))).toContain("18 sept. 2030");
    act(() => structureWheel("program-structure-cadence-count-wheel")[0]!.onChange(10));
    expect(textOf(structureRow("first"))).toContain("18 sept. 2030");
    // D-698 : dernier repos « À une échéance, Fin du programme » par défaut ; « À une date » ouvre le calendrier.
    act(() => bound("last").props.onSelectionChange("DATE"));
    act(() => structureCalendar("last").props.onDateChange(new Date(2030, 10, 1, 12, 0)));
    expect(textOf(structureRow("last"))).toContain("1er nov. 2030");
    // D-702 : bornes dans la synthèse.
    expect(restTitle("rest-1")).toBe("2 jours tous les 10 jours");
    expect(restDetail("rest-1")).toBe("Personnalisé · 18 sept. → 1er nov.");
    // Unité de la durée du repos : semaines (la récurrence est agrandie pour rester au-dessus).
    act(() => structureWheel("program-structure-rest-count-wheel")[1]!.onChange(1));
    expect(textOf(structureRow("rest_length"))).toContain("1 semaine");
    // Récurrence en semaines : « Toutes les » (recette du 12/12/2026).
    act(() => structureWheel("program-structure-cadence-count-wheel")[1]!.onChange(1));
    expect(textOf(structureRow("cadence"))).toMatch(/Toutes les \d+ semaines?/);
    closeStructure();
    fireEvent.press(saveButton());
    await flush();
    expect(await firstRest(program.id)).toEqual({ durationDays: 7, durationUnit: "WEEK", cadenceDays: 14, cadenceUnit: "WEEK", firstDate: "2030-09-22", lastDate: "2030-11-01", rhythm: "CUSTOM", everyPeriods: 1 }); // 18 sept. = défaut pour 7 j tous les 10 j : il suit (C1)
  });

  // [Q-D690-1 : bouton « Fin du programme » sous le calendrier du dernier repos — remplacé par l'échéance (D-698, 15/12/2026).]
  it("D-698 : dernier repos « À une échéance » (Fin du programme par défaut) ; « À une date » puis retour à l'échéance efface la date", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openStructure();
    await enableRest();
    expect(bound("last").props.selection).toBe("MILESTONE");
    // Phase unique : seulement « Fin du programme ».
    const column = structureWheel("program-structure-last-milestone-wheel")[0] as unknown as { values: number[]; format: (value: number) => string };
    expect(column.values.map(column.format)).toEqual(["Fin du programme"]);
    act(() => bound("last").props.onSelectionChange("DATE"));
    expect(textOf(structureRow("last"))).toContain("14 déc. 2030");
    act(() => structureCalendar("last").props.onDateChange(new Date(2030, 10, 1, 12, 0)));
    expect(textOf(structureRow("last"))).toContain("1er nov. 2030");
    act(() => bound("last").props.onSelectionChange("MILESTONE"));
    expect(textOf(structureRow("last"))).toContain("Fin du programme");
    closeStructure();
    fireEvent.press(saveButton());
    await flush();
    expect(await firstRest(program.id)).not.toHaveProperty("lastDate");
  });

  it("D-698 : premier repos (Personnalisé) « À une échéance » : « Début du programme », enregistré comme référence", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openStructure();
    await enableRest();
    await customRhythm();
    expect(bound("first").props.selection).toBe("DATE");
    act(() => bound("first").props.onSelectionChange("MILESTONE"));
    expect(textOf(structureRow("first"))).toContain("Début du programme");
    closeStructure();
    fireEvent.press(saveButton());
    await flush();
    expect(await firstRest(program.id)).toMatchObject({ rhythm: "CUSTOM", firstMilestone: { kind: "PROGRAM_START" } });
    expect(await firstRest(program.id)).not.toHaveProperty("lastMilestone");
  });

  it("insérés entre les périodes : « sa date de fin est décalée » ; la fin du programme est reportée", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openStructure();
    await enableRest();
    act(() => segmented("placement").props.onSelectionChange("INSERTED"));
    const expected = computeProgramCalendar([
      {
        effectiveFrom: "2030-09-15",
        anchorDate: "2030-09-15",
        // D-702, « Durée d'un repos » (22/12/2026) : période personnalisée — durée libre, le repos de 2 jours reste de 2 jours.
        setting: { periodMode: "ROLLING", periodDays: 7, prescribedDays: 91, rests: [{ id: "rest-1", mode: "INSERTED", durationDays: 2, cadenceDays: 10, rhythm: "PERIOD_END", everyPeriods: 1 }], phases: [] },
      },
    ]);
    expect(structureHint("placement")).toBe("Les périodes de repos sont ajoutées à la durée du programme, sa date de fin est décalée.");
    expect(phrase()).toContain("insérés entre les périodes.");
    expect(restDetail("rest-1")).toBe("Fin de période · insérés entre les périodes");
    expect(restTitle("rest-1")).toBe("2 jours chaque période");
    closeStructure();
    fireEvent.press(saveButton());
    await flush();
    expect((await programs.getProgram(program.id))?.endDate).toBe(expected.end);
  });

  it("D-673 : fin fixe — « Insérés » refusé, sa raison à la place de l'explication ; D-632 : hebdomadaire — « Insérés » refusé hors semaines entières ; vocabulaire « semaine » (D-701)", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openPeriod("program-start-date");
    setEndFixed(true);
    closePeriod();
    openStructure();
    await enableRest();
    act(() => segmented("placement").props.onSelectionChange("INSERTED"));
    expect(structureHint("placement")).toBe("Avec une date de fin fixe, les repos ne peuvent pas être insérés : ils reporteraient la fin.");
    expect(phrase()).toContain("intégrés aux périodes.");
    closeStructure();
    openPeriod("program-start-date");
    setEndFixed(false);
    // D-701 : « Hebdomadaire » dans la carte des dates.
    fireEvent.press(screen.getByTestId("program-period-period"));
    act(() => periodSegmented().props.onSelectionChange("CALENDAR"));
    closePeriod();
    expect(phrase()).toBe("Par semaines calendaires, avec 2 jours de repos en fin de semaine, intégrés aux semaines.");
    openStructure();
    await toggleRestRow("rest-1");
    expect(restTitle("rest-1")).toBe("2 jours chaque semaine");
    expect(restDetail("rest-1")).toBe("Fin de semaine");
    expect(textOf(structureRow("cadence"))).toContain("Chaque fin de semaine");
    expect(textOf(structureRow("placement"))).toContain("Intégrés aux semaines");
    // Hermann, 16/12/2026 : « début de » et « fin de » sur la première ligne. [« Début\nde semaine », « Fin\nde semaine » — remplacé.]
    expect(["PERIOD_START", "PERIOD_END"].map((value) => textOf(rhythmOption(value)))).toEqual(["Début de\nsemaine", "Fin de\nsemaine"]);
    // Une semaine sur 2 : « Toutes les 2 semaines ».
    act(() => structureWheel("program-structure-every-periods-wheel")[0]!.onChange(2));
    expect(restTitle("rest-1")).toBe("2 jours toutes les 2 semaines");
    expect(phrase()).toBe("Par semaines calendaires, avec 2 jours de repos en fin de semaine, une semaine sur 2, intégrés aux semaines.");
    // D-702 (Hermann, 22/12/2026) : « Insérés » accepté — durée ramenée à une semaine, écart conservé. [Refusé hors semaines entières
    // (D-632) — remplacé.]
    act(() => segmented("placement").props.onSelectionChange("INSERTED"));
    expect(textOf(structureRow("placement"))).toContain("Insérés");
    expect(restTitle("rest-1")).toBe("1 semaine toutes les 2 semaines");
  });

  it("M8 (D-701) : une séance du programme passée ou commencée — « Hebdomadaire » refusé, sa raison sous la ligne Période", async () => {
    const program = await createProgram();
    const created = await createRoutineBeforeStart(planning, { ...routineDraft(), programId: program.id });
    if (created.status !== "SAVED") throw new Error(created.status);
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    openPeriodRow();
    act(() => periodSegmented().props.onSelectionChange("CALENDAR"));
    expect(periodHint()).toBe("Le type de périodes ne change plus une fois une séance passée ou commencée.");
    expect(periodValue()).toBe("7 jours");
    closePeriod();
    expect(phrase()).toContain("glissantes");
  });

  it("nouveau début après le premier repos : la série garde son rythme (premier repos de la série postérieur au début)", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openStructure();
    await enableRest();
    await customRhythm();
    closeStructure();
    openPeriod("program-start-date");
    act(() => within(screen.getByTestId("program-period-start-drawer")).UNSAFE_getByType(DatePicker).props.onDateChange(new Date(2030, 8, 25, 12, 0)));
    closePeriod();
    openStructure();
    await toggleRestRow("rest-1");
    expect(textOf(structureRow("first"))).toContain("3 oct. 2030");
    closeStructure();
    fireEvent.press(saveButton());
    await flush();
    expect((await firstRest(program.id))?.firstDate).toBe("2030-10-03");
  });

  it("récurrence (D-690 mis à jour) : ordre des lignes, segmenté Début | Personnalisé | Fin, roulette « Toutes les N périodes », Premier repos en personnalisé seulement", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openStructure();
    await enableRest();
    // Hermann, 18/12/2026 (« Mettre la ligne fréquence avant la ligne date » ; « Les deux ») : Fréquence, Date (premier repos), Durée,
    // Dernier repos, Placement. [Choix B du 16/12/2026 : Date, Durée, Fréquence… — remplacé.]
    // D-702 (Hermann, 22/12/2026 : « la durée dépend du placement ») : Placement, Durée, Fréquence, Premier repos, Dernier repos.
    const order = ["placement", "rest_length", "cadence", "first", "last"].map((key) => screen.getByTestId(`program-structure-${key}`));
    const all = screen.UNSAFE_root.findAll((node) => typeof node.props.testID === "string" && /^program-structure-(first|rest_length|cadence|last|placement)$/.test(node.props.testID) && typeof node.type !== "string");
    expect(textOf(structureRow("first"))).toMatch(/^Date/);
    const seen = [...new Set(all.map((node) => node.props.testID as string))];
    expect(seen).toEqual(order.map((node) => node.props.testID));
    // Segmenté à trois options, « Fin de période » sélectionnée, toutes disponibles.
    expect(rhythmOption("PERIOD_END").props.accessibilityState).toMatchObject({ selected: true });
    expect(rhythmOption("CUSTOM").props.accessibilityState).toMatchObject({ selected: false });
    // Hermann, 16/12/2026 : quatre options — Début, Fin, Une fois, Autre. [Début, Fin, Personnalisé — remplacé.]
    const options = screen.UNSAFE_root.findAll((node) => typeof node.props.testID === "string" && node.props.testID.startsWith("program-structure-rhythm-segmented-") && typeof node.type !== "string");
    expect([...new Set(options.map((node) => node.props.testID as string))]).toEqual(["period_start", "period_end", "once", "custom"].map((value) => `program-structure-rhythm-segmented-${value}`));
    expect(["PERIOD_START", "PERIOD_END", "ONCE", "CUSTOM"].map((value) => textOf(rhythmOption(value)))).toEqual(["Début de\npériode", "Fin de\npériode", "Une fois", "Autre"]);
    // Taille minimale (recette du 12/12/2026 : « réduire la taille des contrôles segment au maximum »).
    expect(JSON.stringify(segmented("placement").props.modifiers)).toContain("mini");
    // Récurrence : segmenté sur mesure, aucun segmenté natif dans son tiroir.
    expect(within(screen.getByTestId("program-structure-cadence-drawer", { includeHiddenElements: true })).UNSAFE_queryAllByType(SwiftUIPicker).filter((node) => JSON.stringify(node.props.modifiers).includes("segmented"))).toHaveLength(0);
    // Recette du 15/12/2026, point 85 : texte entier par valeur. [« Toutes les » et « période » fixes autour du nombre — remplacé.]
    expect(within(screen.getByTestId("program-structure-cadence-drawer", { includeHiddenElements: true })).queryByTestId("program-structure-every-periods-wheel-prefix", { includeHiddenElements: true })).toBeNull();
    expect(structureWheel("program-structure-every-periods-wheel")).toHaveLength(1);
    const every = structureWheel("program-structure-every-periods-wheel")[0] as unknown as { values: number[]; format: (value: number) => string };
    // 16/12/2026 : « Une fois » a quitté la roulette (segmenté). [0 = « Une fois » — remplacé.]
    expect(every.values.slice(0, 2).map((value) => every.format(value))).toEqual(["Chaque période", "Toutes les 2 périodes"]);
    act(() => structureWheel("program-structure-every-periods-wheel")[0]!.onChange(2));
    expect(textOf(structureRow("cadence"))).toContain("Fin de période, 1 fois sur 2");
    expect(phrase()).toBe("Par périodes glissantes de 7 jours, avec 2 jours de repos en fin de 2ᵉ période, intégrés aux périodes.");
    // Début de période.
    await chooseRhythm("PERIOD_START");
    expect(textOf(structureRow("cadence"))).toContain("Début de période, 1 fois sur 2");
    expect(textOf(structureRow("first"))).toContain("Début du programme");
    // Personnalisé : Premier repos visible, roulettes nombre et unité ; retour : N conservé (CP-4).
    await customRhythm();
    expect(screen.getByTestId("program-structure-first")).toBeTruthy();
    expect(structureWheel("program-structure-cadence-count-wheel")).toHaveLength(2);
    await chooseRhythm("PERIOD_END");
    expect(textOf(structureRow("cadence"))).toContain("Fin de période, 1 fois sur 2");
    closeStructure();
    fireEvent.press(saveButton());
    await flush();
    expect(await firstRest(program.id)).toMatchObject({ durationDays: 2, rhythm: "PERIOD_END", everyPeriods: 2 });
  });

  it("recette du 16/12/2026 : premier repos en début de période, à une date — la ligne montre le premier créneau à partir de ce jour ; enregistré", async () => {
    // Programme du dimanche 15/09/2030, périodes glissantes de 7 jours (du dimanche au samedi).
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openStructure();
    await enableRest();
    await chooseRhythm("PERIOD_START");
    expect(textOf(structureRow("first"))).toContain("Début du programme");
    act(() => bound("first").props.onSelectionChange("DATE"));
    // Mercredi 18 : premier début de période ensuite, dimanche 22.
    act(() => structureCalendar("first").props.onDateChange(new Date(2030, 8, 18, 12, 0)));
    expect(textOf(structureRow("first"))).toContain("22 sept. 2030");
    expect(restDetail("rest-1")).toBe("Début de période · 22 sept. → Fin du programme");
    // Retour à « Début du programme » par l'échéance.
    act(() => bound("first").props.onSelectionChange("MILESTONE"));
    expect(textOf(structureRow("first"))).toContain("Début du programme");
    act(() => bound("first").props.onSelectionChange("DATE"));
    act(() => structureCalendar("first").props.onDateChange(new Date(2030, 8, 18, 12, 0)));
    closeStructure();
    fireEvent.press(saveButton());
    await flush();
    expect(await firstRest(program.id)).toMatchObject({ rhythm: "PERIOD_START", periodFirstDate: "2030-09-18" });
  });

  it("récurrence : repos inséré sans début / fin de période (D-702, 22/12/2026) ; durée de la période sous la durée du repos refusée (CP-6, ligne Période, D-701)", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openStructure();
    await enableRest();
    // D-702 (Hermann, 22/12/2026) : inséré — roulette « Toutes les N périodes » seule. [« Début de période » disponible en inséré — remplacé.]
    act(() => segmented("placement").props.onSelectionChange("INSERTED"));
    expect(screen.queryByTestId("program-structure-rhythm-segmented", { includeHiddenElements: true })).toBeNull();
    expect(textOf(structureRow("cadence"))).toContain("Chaque période");
    // Retour en intégré : durée valide (inférieure à l'intervalle), inchangée.
    act(() => segmented("placement").props.onSelectionChange("INTEGRATED"));
    expect(restTitle("rest-1")).toBe("2 jours chaque période");
    closeStructure();
    openPeriodRow();
    act(() => structureWheel("program-period-days-wheel")[0]!.onChange(2));
    expect(periodValue()).toBe("7 jours");
    expect(periodHint()).toBe("La durée du repos doit rester inférieure à la durée de la période.");
  });

  it("RP-6 : la carte tient entre l'en-tête et le bas de l'écran, hauteur symétrique, et défile à l'intérieur", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openStructure();
    const panel = screen.getByTestId("program-structure-popover-panel");
    const style = StyleSheet.flatten(panel.props.style) as { maxHeight: number };
    const { height } = Dimensions.get("window");
    expect(style.maxHeight).toBeGreaterThan(0);
    expect(style.maxHeight).toBeLessThanOrEqual(height - 2 * 48);
    expect(within(panel).getByTestId("program-structure-popover-scroll")).toBeTruthy();
  });

  it("haut de la carte fixe après l'ouverture : changer d'option ne le déplace pas (recette du 12/12/2026)", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openStructure();
    await enableRest();
    const layer = () => StyleSheet.flatten(screen.getByTestId("program-structure-popover-layer").props.style) as { justifyContent?: string; paddingTop?: number };
    expect(layer().justifyContent).toBe("center");
    fireEvent(screen.getByTestId("program-structure-popover-panel"), "layout", { nativeEvent: { layout: { x: 16, y: 210, width: 360, height: 500 } } });
    expect(layer()).toMatchObject({ justifyContent: "flex-start", paddingTop: 210 });
    await customRhythm();
    expect(screen.getByTestId("program-structure-first")).toBeTruthy();
    await chooseRhythm("PERIOD_END");
    expect(layer()).toMatchObject({ justifyContent: "flex-start", paddingTop: 210 });
    const { height } = Dimensions.get("window");
    expect((StyleSheet.flatten(screen.getByTestId("program-structure-popover-panel").props.style) as { maxHeight: number }).maxHeight).toBeLessThan(height - 210);
    // Option A : contenu plus haut que la place sous le haut — la carte remonte juste assez, jusqu'à la limite haute au plus.
    fireEvent(screen.getByTestId("program-structure-popover-scroll"), "contentSizeChange", 360, height - 300);
    const raised = layer().paddingTop!;
    expect(raised).toBeLessThan(210);
    const maxHeight = (StyleSheet.flatten(screen.getByTestId("program-structure-popover-panel").props.style) as { maxHeight: number }).maxHeight;
    expect(raised + maxHeight).toBeLessThan(height);
    fireEvent(screen.getByTestId("program-structure-popover-scroll"), "contentSizeChange", 360, 10 * height);
    expect(layer().paddingTop).toBeGreaterThan(0);
    expect(layer().paddingTop).toBeLessThan(raised);
    // Contenu revenu court : le haut retrouve sa position.
    fireEvent(screen.getByTestId("program-structure-popover-scroll"), "contentSizeChange", 360, 300);
    expect(layer().paddingTop).toBe(210);
    // Recette du 22/12/2026 : l'en-tête photo (fixe, hors défilement) compte — un contenu qui tient seul sous le haut, à 50 près, fait
    // remonter la carte de la hauteur de l'en-tête moins 50 (80 − 50) ; elle s'agrandit au lieu de défiler.
    // Limite basse lue sur la carte : hauteur maximale sous le haut fixe = écran − haut − marge.
    const clearance = height - 210 - (StyleSheet.flatten(screen.getByTestId("program-structure-popover-panel").props.style) as { maxHeight: number }).maxHeight;
    fireEvent(screen.getByTestId("program-structure-popover-scroll"), "contentSizeChange", 360, height - 210 - clearance - 16 - 50);
    expect(layer().paddingTop).toBe(210);
    fireEvent(screen.getByTestId("program-structure-popover-fixed-header"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 80 } } });
    expect(layer().paddingTop).toBe(210 - 30);
  });

  it("D-702 : plusieurs repos — le second (ajouté) est un repos unique au premier jour libre ; un seul déplié ; phrase « avec 2 repos » ; supprimé d'un glisser, sans confirmation", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openStructure();
    await enableRest();
    await customRhythm();
    // Premier repos le 23 sept. 2030 (S + c − r), tous les 10 jours : 23-24 sept., 3-4 oct., …
    await enableRest();
    // Un seul repos déplié : le nouveau.
    expect(screen.getByTestId("program-structure-rest-rest-1-swipe-card").props.accessibilityState).toMatchObject({ expanded: false });
    expect(screen.getByTestId("program-structure-rest-rest-2-swipe-card").props.accessibilityState).toMatchObject({ expanded: true });
    expect(screen.getAllByTestId("program-structure-cadence")).toHaveLength(1);
    expect(textOf(structureRow("cadence"))).toContain("Une fois");
    expect(textOf(structureRow("date"))).toContain("15 sept. 2030");
    expect(screen.queryByTestId("program-structure-first")).toBeNull();
    expect(screen.queryByTestId("program-structure-last")).toBeNull();
    expect(restTitle("rest-2")).toMatch(/^2 jours le dim\.? 15 sept\.$/);
    expect(restDetail("rest-2")).toBe("Une fois");
    expect(phrase()).toBe("Par périodes glissantes de 7 jours, avec 2 repos.");
    // Pas sur un autre repos : le 23 sept. est refusé, sa raison sous la ligne ; la date ne change pas.
    act(() => structureCalendar("date").props.onDateChange(new Date(2030, 8, 23, 12, 0)));
    expect(structureHint("date")).toBe("Ce repos chevaucherait un autre repos.");
    expect(textOf(structureRow("date"))).toContain("15 sept. 2030");
    // Dans une période qui a déjà des repos, mais sur aucun de leurs jours : permis.
    act(() => structureCalendar("date").props.onDateChange(new Date(2030, 8, 27, 12, 0)));
    expect(textOf(structureRow("date"))).toContain("27 sept. 2030");
    // Toucher l'autre repos replie celui-ci.
    await toggleRestRow("rest-1");
    expect(screen.getByTestId("program-structure-rest-rest-2-swipe-card").props.accessibilityState).toMatchObject({ expanded: false });
    expect(textOf(structureRow("first"))).toContain("23 sept. 2030");
    closeStructure();
    fireEvent.press(saveButton());
    await flush();
    expect((await lastSetting(program.id)).rests.map((rest) => [rest.id, rest.once === true, rest.firstDate])).toEqual([
      ["rest-1", false, "2030-09-23"],
      ["rest-2", true, "2030-09-27"],
    ]);
    // Glisser à gauche : « Supprimer », sans confirmation — action de la rangée à glisser partagée (`SwipeActionsRow`, son geste est
    // vérifié par ses propres tests), déclenchée ici par son action d’accessibilité.
    openStructure();
    fireEvent(screen.getByTestId("program-structure-rest-rest-1-swipe-card"), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    await settle();
    expect(screen.queryByTestId("program-structure-rest-rest-1")).toBeNull();
    expect(phrase()).toBe("Par périodes glissantes de 7 jours, avec 2 jours de repos le ven. 27 sept., intégrés aux périodes.");
  });

  it("16/12/2026 : fréquence « Autre » — « Tous les » devant le nombre en jours, « Toutes les » en semaines ; « Une fois » absent de la roulette", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openStructure();
    await enableRest();
    await customRhythm();
    fireEvent.press(structureRow("cadence"));
    const count = () => structureWheel("program-structure-cadence-count-wheel")[0] as unknown as { prefix?: string; values: number[] };
    expect(count().prefix).toBe("Tous les");
    act(() => structureWheel("program-structure-cadence-count-wheel")[1]!.onChange(1));
    expect(count().prefix).toBe("Toutes les");
    // « Une fois » est dans le segmenté (16/12/2026) : la roulette commence au nombre.
    expect(count().values[0]).toBe(1);
  });

  it("16/12/2026 : « Une fois » dans le segmenté de la fréquence (plus dans la roulette) — ligne Date ; retour à « Fin de période » : Date et Dernier repos", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openStructure();
    await enableRest();
    fireEvent.press(structureRow("cadence"));
    const column = structureWheel("program-structure-every-periods-wheel")[0] as unknown as { values: number[]; format: (value: number) => string };
    expect(column.format(column.values[0]!)).toBe("Chaque période");
    fireEvent.press(rhythmOption("ONCE"));
    await settle();
    expect(rhythmOption("ONCE").props.accessibilityState).toMatchObject({ selected: true });
    expect(textOf(structureRow("cadence"))).toContain("Une fois");
    expect(screen.getByTestId("program-structure-date")).toBeTruthy();
    expect(screen.queryByTestId("program-structure-last")).toBeNull();
    expect(restDetail("rest-1")).toBe("Une fois");
    fireEvent.press(rhythmOption("PERIOD_END"));
    await settle();
    expect(screen.queryByTestId("program-structure-date")).toBeNull();
    expect(textOf(structureRow("last"))).toContain("Fin du programme");
    closeStructure();
    fireEvent.press(saveButton());
    await flush();
    const saved = await firstRest(program.id);
    expect(saved).not.toHaveProperty("once");
    expect(saved).not.toHaveProperty("firstDate");
  });

  it("Hermann, 18/12/2026 : modale des dates — titre « Programme », croix et coche ; un toucher en dehors ne fait rien ; la croix rétablit", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openPeriod("program-start-date");
    expect(textOf(screen.getByTestId("program-period-title"))).toBe("Programme");
    setEndFixed(true);
    fireEvent.press(screen.getByTestId("program-period-popover-scrim", { includeHiddenElements: true }));
    expect(screen.getByTestId("program-period")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-period-cancel"));
    expect(screen.queryByTestId("program-period")).toBeNull();
    expect(screen.queryByTestId("program-end-fixed-lock")).toBeNull();
    expect(saveButton()).toBeDisabled();
    openPeriod("program-start-date");
    setEndFixed(true);
    closePeriod();
    expect(screen.getByTestId("program-end-fixed-lock")).toBeTruthy();
    expect(saveButton()).toBeEnabled();
  });

  it("D-701 : ligne « Période » de la carte des dates, sous « Structuré par phases » (Hermann, 18/12/2026) ; « Rythme des phases » avec des phases ; Hebdomadaire | Personnalisée, roulette « N jours »", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openPeriod("program-start-date");
    const ids = screen.UNSAFE_root
      .findAll((node) => typeof node.props.testID === "string" && ["program-phases-switch", "program-period-period", "program-period-duration", "program-end-lock", "program-pain-switch", "program-period-theme"].includes(node.props.testID) && typeof node.type !== "string")
      .map((node) => node.props.testID as string);
    // D-633, 20/12/2026 : cadenas dans « Date de fin » ; « Suivi de la douleur » juste avant « Thème de couleurs ».
    expect([...new Set(ids)]).toEqual(["program-phases-switch", "program-period-period", "program-period-duration", "program-end-lock", "program-pain-switch", "program-period-theme"]);
    expect(textOf(screen.getByTestId("program-phases-label"))).toBe("Structuré par phases");
    // Sans phases : « Période », phrases d'avant. Programme existant en 7 jours glissants : 7 jours.
    expect(textOf(screen.getByTestId("program-period-period-label"))).toBe("Période");
    expect(periodValue()).toBe("7 jours");
    expect(periodHint()).toBe("Comptées à partir du début du programme.");
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", true);
    expect(textOf(screen.getByTestId("program-period-period-label"))).toBe("Rythme des phases");
    expect(periodHint()).toBe("Chaque phase dure un multiple de 7 jours.");
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", false);
    fireEvent.press(screen.getByTestId("program-period-period"));
    expect(periodSegmented().props.selection).toBe("ROLLING");
    // Segmenté inchangé : « Hebdomadaire | Personnalisée ».
    expect(screen.UNSAFE_root.findAll((node) => node.props.children === "Personnalisée").length).toBeGreaterThan(0);
    expect(JSON.stringify(periodSegmented().props.modifiers)).toContain("segmented");
    act(() => structureWheel("program-period-days-wheel")[0]!.onChange(10));
    expect(periodValue()).toBe("10 jours");
    expect(phrase()).toBe("Par périodes glissantes de 10 jours, sans repos programmé.");
    act(() => periodSegmented().props.onSelectionChange("CALENDAR"));
    expect(periodValue()).toBe("Hebdomadaire");
    expect(periodHint()).toBe("Du lundi au dimanche, selon le calendrier.");
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", true);
    expect(periodHint()).toBe("Chaque phase dure un multiple d’une semaine, du lundi au dimanche.");
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", false);
    expect(screen.queryByTestId("program-period-days-wheel-zone")).toBeNull();
    expect(phrase()).toBe("Par semaines calendaires, sans repos programmé.");
    closePeriod();
    fireEvent.press(saveButton());
    await flush();
    expect(await lastSetting(program.id)).toMatchObject({ periodMode: "CALENDAR", periodDays: 7 });
  });
});

/** Dialogues natifs (D-670) : le dernier appel à `Alert.alert` et ses boutons. */
function lastAlert(spy: { mock: { calls: unknown[][] } }) {
  const call = spy.mock.calls[spy.mock.calls.length - 1] as [string, string, { text: string; onPress?: () => void }[]];
  return { title: call[0], message: call[1], buttons: call[2] };
}

/**
 * Programme déjà découpé en phases depuis son début (enregistré directement : ajoutées à l'écran après le démarrage, les phases
 * commencent demain, P8).
 */
async function programWithPhases(patch: Partial<ProgramDraft>, phases: readonly { id: string; periods: number; name: string; cycle?: "LOAD" | "DELOAD" }[]) {
  const program = await createProgram(patch);
  const versions = await programs.calendarVersions(program.id);
  const { phasesHidden: _hidden, ...base } = versions[versions.length - 1]!.setting;
  // D-703 : réglage cohérent, durée = somme des phases (la dernière garde les jours jusqu'à la fin, comme après la migration 064).
  const setting = settingAsPhaseSum({ ...base, phases: phases.map((phase) => ({ ...phase, adjustDays: 0 })) }, program.startDate);
  await new SqliteProgramRepository(database).saveWithCalendar(program, [{ effectiveFrom: program.startDate, anchorDate: program.startDate, setting }]);
  return program;
}

describe("Lot 3 — phases (D-633, D-670, A07)", () => {
  let alertSpy: ReturnType<typeof jest.spyOn>;
  beforeEach(() => {
    alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
  });
  afterEach(() => alertSpy.mockRestore());

  it("constat d (19/12/2026) : frise au jour, toucher du champ Nom de la phase — le plan suit le clavier (décidé au toucher, avant l'annonce du clavier) et redescend avec lui", async () => {
    const listeners = new Map<string, (event: unknown) => void>();
    jest.spyOn(Keyboard, "addListener").mockImplementation(((name: string, listener: (event: unknown) => void) => {
      listeners.set(name, listener);
      return { remove: () => listeners.delete(name) };
    }) as unknown as typeof Keyboard.addListener);
    const timing = jest.spyOn(Animated, "timing");
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
    openPeriod("program-start-date");
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", true);
    closePeriod();
    const lifts = () => timing.mock.calls.filter((call) => (call[1] as { easing?: unknown }).easing !== undefined && typeof (call[1] as { toValue: unknown }).toValue === "number").map((call) => (call[1] as { toValue: number }).toValue);
    // Annonce du clavier sans toucher du champ Nom : rien ne bouge.
    act(() => listeners.get("keyboardWillShow")?.({ endCoordinates: { height: 336, screenY: 500 }, duration: 250 }));
    expect(lifts()).not.toContain(336);
    act(() => listeners.get("keyboardWillHide")?.({ endCoordinates: { height: 0, screenY: 874 }, duration: 250 }));
    // Toucher du champ, puis annonce du clavier (avant l'événement « focus »).
    fireEvent(screen.getByTestId("program-phase-name"), "pressIn");
    act(() => listeners.get("keyboardWillShow")?.({ endCoordinates: { height: 336, screenY: 500 }, duration: 250 }));
    expect(lifts()).toContain(336);
    act(() => listeners.get("keyboardWillHide")?.({ endCoordinates: { height: 0, screenY: 874 }, duration: 250 }));
    expect(lifts().at(-1)).toBe(0);
  });

  it("Hermann, 19/12/2026 : le cadre de la phase ne glisse sous le plan que s'il chevauche « Enregistrer » affiché, sinon le bas de l'écran (réserve basse)", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    const reserve = () => (StyleSheet.flatten(screen.getByTestId("program-form").props.contentContainerStyle) as { paddingBottom: number }).paddingBottom;
    // Aucun changement : « Enregistrer » absent, réserve nulle (bas de l'écran). [D-634 : bouton « + » et espacement compris — remplacé.]
    expect(reserve()).toBe(0);
    openPeriod("program-start-date");
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", true);
    closePeriod();
    // Changement : « Enregistrer » affiché, réserve jusqu'à son haut (zone d'action moins sa marge haute).
    expect(reserve()).toBeGreaterThan(0);
    // « Tu as bloqué le défilement vertical jusqu'au contrôle segmenté » : la page défile toujours au moins jusqu'au plan figé.
    fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
    fireEvent(screen.getByTestId("program-form"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 874 } } });
    fireEvent(screen.getByTestId("program-plan-layer"), "layout", { nativeEvent: { layout: { x: 0, y: 300, width: 390, height: 400 } } });
    const container = StyleSheet.flatten(screen.getByTestId("program-form").props.contentContainerStyle) as { minHeight: number; paddingTop: number };
    // Point où le plan se fige : haut du plan moins la zone fixe du haut (paddingTop = zone fixe + 8).
    expect(container.minHeight).toBe(874 + 300 - (container.paddingTop - 8));
    // « quand tout tient on n'a pas besoin de ce rebond » : contenu à sa hauteur minimale → aucun rebond ; plus haut → rebond.
    fireEvent(screen.getByTestId("program-form"), "contentSizeChange", 390, container.minHeight);
    expect(screen.getByTestId("program-form").props.bounces).toBe(false);
    fireEvent(screen.getByTestId("program-form"), "contentSizeChange", 390, container.minHeight + 200);
    expect(screen.getByTestId("program-form").props.bounces).toBe(true);
  });

  it("D-703 : interrupteur « Phases » — sans phases, aucun cadre ; activé plus tard, la phase 1 garde la durée du programme, sélectionnée, carte ouverte (Nom vide, libellé gris « Phase 1 », Durée grisée : « Pendant » la règle, P-3)", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-plan-view-DAY")); // 13 semaines : liste à l'ouverture (D-692).
    expect(screen.queryByTestId("program-phases")).toBeNull();
    expect(screen.queryByTestId("program-phases-sole")).toBeNull();
    openPeriod("program-start-date");
    expect(screen.getByTestId("program-phases-switch").props.value).toBe(false);
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", true);
    closePeriod();
    expect(screen.getByTestId("program-phases")).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Phase 1, 91 jours/ })).toBeTruthy();
    expect(screen.getByTestId("program-phase-card")).toBeTruthy();
    expect(screen.getByTestId("program-phase-name").props.value).toBe("");
    expect(screen.getByTestId("program-phase-name").props.placeholder).toBe("Phase 1");
    expect(screen.getByTestId("program-phase-name").props.placeholderTextColor).not.toBe("#0508E5");
    // Hermann, 18/12/2026 : la durée de la phase unique se règle dans sa carte ; Durée et Fin de la modale grisées. [Durée de la carte
    // grisée, « Pendant » qui la règle (P-3) — remplacé.]
    expect(screen.getByTestId("program-phase-duration").props.accessibilityState).toEqual({ disabled: false });
    expect(textOf(screen.getByTestId("program-phase-duration"))).toBe("Durée13 semaines");
    expect(screen.queryByTestId("program-phase-delete")).toBeNull();
    expect(screen.queryByTestId("program-phase-terminate")).toBeNull();
    openPeriod("program-start-date");
    expect(screen.getByTestId("program-period-duration").props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getByTestId("program-period-end").props.accessibilityState).toMatchObject({ disabled: true });
    closePeriod();
    fireEvent.changeText(screen.getByTestId("program-phase-name"), "Remise en route");
    expect(screen.getByRole("button", { name: /^Remise en route,/ })).toBeTruthy();
    fireEvent.press(saveButton());
    await flush();
    const versions = await programs.calendarVersions(program.id);
    const saved = versions[versions.length - 1]!.setting;
    expect(saved.phases).toEqual([expect.objectContaining({ name: "Remise en route", periods: 13 })]);
    expect(saved.phasesHidden).toBeUndefined();
    expect((await programs.getProgram(program.id))?.endDate).toBe("2030-12-14");
  });

  it("D-703 : « + » ajoute une phase de même durée que la précédente, sélectionnée ; fin libre : le programme s'allonge ; Pendant et Fin grisés [P-4, P5 — remplacés]", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
    openPeriod("program-start-date");
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", true);
    closePeriod();
    fireEvent.press(screen.getByTestId("program-phases-add"));
    expect(screen.getByRole("button", { name: /^Phase 2, 91 jours/ })).toBeTruthy();
    expect(screen.getByTestId("program-phase-name").props.placeholder).toBe("Phase 2");
    expect(screen.getByTestId("program-phase-delete")).toBeTruthy();
    openPeriod("program-start-date");
    expect(screen.getByTestId("program-period-duration").props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getByTestId("program-period-end").props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getByTestId("program-phases-switch").props.disabled).toBe(true);
    closePeriod();
    fireEvent.changeText(screen.getByTestId("program-phase-name"), "Mobilité");
    fireEvent.press(screen.getByTestId("program-phases-add"));
    expect(screen.getByRole("button", { name: /^Phase 3, 91 jours/ })).toBeTruthy();
    fireEvent.press(saveButton());
    await flush();
    const versions = await programs.calendarVersions(program.id);
    expect(versions[versions.length - 1]!.setting.phases.map((phase) => [phase.name, phase.periods])).toEqual([
      [undefined, 13],
      ["Mobilité", 13],
      ["Phase 3", 13],
    ]);
    expect((await programs.getProgram(program.id))?.endDate).toBe(addDays("2030-09-15", 39 * 7 - 1));
  });

  it("D-703 (PROG 19c) : « + » de la phase sélectionnée — insère juste après elle ; un seul « + » ; aucun sans sélection ; toucher la phase sélectionnée la désélectionne", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
    openPeriod("program-start-date");
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", true);
    closePeriod();
    // Phase 1 sélectionnée : « + » sur son bord ; la phase ajoutée est sélectionnée et porte le « + ».
    fireEvent.press(screen.getByTestId("program-phases-add"));
    fireEvent.changeText(screen.getByTestId("program-phase-name"), "Course");
    expect(screen.getAllByTestId("program-phases-add")).toHaveLength(1);
    // Toucher la phase sélectionnée la désélectionne : ni carte ni « + ».
    fireEvent.press(screen.getAllByRole("button", { name: /^Course,/ })[0]!);
    expect(screen.queryByTestId("program-phase-card")).toBeNull();
    expect(screen.queryByTestId("program-phases-add")).toBeNull();
    // Sélectionner la phase 1 puis « + » : la nouvelle phase s'insère entre la phase 1 et « Course ».
    fireEvent.press(screen.getAllByRole("button", { name: /^Phase 1,/ })[0]!);
    fireEvent.press(screen.getByTestId("program-phases-add"));
    expect(screen.getByTestId("program-phase-name").props.placeholder).toBe("Phase 2");
    fireEvent.press(saveButton());
    await flush();
    const versions = await programs.calendarVersions(program.id);
    expect(versions[versions.length - 1]!.setting.phases.map((phase) => [phase.name, phase.periods])).toEqual([
      [undefined, 13],
      ["Phase 2", 13],
      ["Course", 13],
    ]);
  });

  /**
   * Recette du 15/12/2026 (Hermann : « Fin de routine : option Fin = Fin de phase, déplacer la date de la fin de phase ne change pas la
   * date de fin de routine. À vérifier aussi pour le repos, et pour les dates de début ») : la routine affichée suit la phase dès la
   * modification, puis la coche l'enregistre.
   */
  it("D-698 : fin « Fin de phase 1 » et début « Début de phase 2 » suivent la phase allongée, dans le plan puis à l'enregistrement", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    const first = render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
    openPeriod("program-start-date");
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", true);
    closePeriod();
    fireEvent.press(screen.getByTestId("program-phases-add"));
    fireEvent.press(saveButton());
    await flush();
    first.unmount();
    const versions = await programs.calendarVersions(program.id);
    const bands = computeProgramCalendar(versions).phases;
    const [one, two] = versions[versions.length - 1]!.setting.phases;
    const ending = await createRoutineBeforeStart(planning, {
      ...routineDraft({ startDate: "2030-09-15", repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: bands[0]!.bandEnd! } } }),
      programId: program.id,
      endMilestone: { kind: "PHASE_END", phaseId: one!.id },
    });
    const starting = await createRoutineBeforeStart(planning, {
      // D-703 : la phase ajoutée allonge le programme (fin libre) ; « Fin du programme » est sa nouvelle fin.
      ...routineDraft({ name: "Phase 2", startDate: bands[1]!.bandStart!, repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: computeProgramCalendar(versions).end } } }),
      programId: program.id,
      startMilestone: { kind: "PHASE_START", phaseId: two!.id },
      endMilestone: { kind: "PROGRAM_END" },
    });
    if (ending.status !== "SAVED" || starting.status !== "SAVED") throw new Error("routine");
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    showDayStrip();
    const span = (id: string) => StyleSheet.flatten(screen.getByTestId(`program-plan-bar-${id}`).props.style);
    const before = [span(ending.routine.id), span(starting.routine.id)];
    jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation((...args: unknown[]) => {
      (args[0] as (x: number, y: number, width: number, height: number) => void)(0, 400, 300, 44);
    });
    const wheel = () => screen.UNSAFE_root.findAll((node) => node.props.testID === "program-phase-duration-popover" && Array.isArray(node.props.columns))[0]!;
    fireEvent.press(screen.getAllByTestId(`program-phase-${one!.id}`)[0]!);
    fireEvent.press(screen.getByTestId("program-phase-duration"));
    act(() => wheel().props.columns[0].onChange(one!.periods + 1));
    act(() => wheel().props.onDismiss());
    await flush();
    // D-703, fin libre : sans question. Avant la coche : les barres de la routine suivent la phase allongée d'une semaine.
    expect(alertSpy).not.toHaveBeenCalled();
    expect(span(ending.routine.id)).not.toEqual(before[0]);
    expect(span(starting.routine.id)).not.toEqual(before[1]);
    fireEvent.press(saveButton());
    await flush();
    const saved = await planning.listRoutines();
    const end = saved.find((routine) => routine.id === ending.routine.id)!;
    const start = saved.find((routine) => routine.id === starting.routine.id)!;
    expect(end.repetition?.end).toEqual({ kind: "UNTIL", date: addDays(bands[0]!.bandEnd!, 7) });
    expect(start.startDate).toBe(addDays(bands[1]!.bandStart!, 7));
  });

  /**
   * Recette du 15/12/2026, point 101 d (Hermann : « Programme trois phases A, B et C de 2 semaines, routine avec début lié au début de
   * la phase B, fin liée à la fin de la phase B. Je réduis la durée de la phase A d'une semaine > ok la routine avance d'une semaine.
   * Je reporte la durée de la phase A de 2 semaines > KO la routine se décale d'une semaine. »).
   */
  it.each([
    ["7 jours glissants, début un lundi", "2030-09-16", "2030-09-29", false, [14, 7, 21, 28]],
    ["Hebdomadaire, début un lundi (D-701 : plus de début un mardi)", "2030-09-16", "2030-09-29", true, [14, 7, 21, 28]],
  ] as [string, string, string, boolean, number[]][])("D-703 : la routine liée à la phase B suit chaque changement de durée de la phase A (%s), dans le plan puis à l'enregistrement", async (_label, startDate, endDate, weekly, days) => {
    const program = await createProgram({ startDate, endDate });
    const first = render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
    openPeriod("program-start-date");
    if (weekly) {
      fireEvent.press(screen.getByTestId("program-period-period"));
      act(() => periodSegmented().props.onSelectionChange("CALENDAR"));
    }
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", true);
    closePeriod();
    fireEvent.press(screen.getByTestId("program-phases-add"));
    fireEvent.press(screen.getByTestId("program-phases-add"));
    fireEvent.press(saveButton());
    await flush();
    first.unmount();
    const versions = await programs.calendarVersions(program.id);
    const [one, two] = versions[versions.length - 1]!.setting.phases;
    expect(versions[versions.length - 1]!.setting.phases.map((phase) => phase.periods)).toEqual([2, 2, 2]);
    const bands = computeProgramCalendar(versions).phases;
    const linked = await createRoutineBeforeStart(planning, {
      ...routineDraft({ startDate: bands[1]!.bandStart!, repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: bands[1]!.bandEnd! } } }),
      programId: program.id,
      startMilestone: { kind: "PHASE_START", phaseId: two!.id },
      endMilestone: { kind: "PHASE_END", phaseId: two!.id },
    });
    if (linked.status !== "SAVED") throw new Error("routine");
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    showDayStrip();
    jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation((...args: unknown[]) => {
      (args[0] as (x: number, y: number, width: number, height: number) => void)(0, 400, 300, 44);
    });
    const wheel = () => screen.UNSAFE_root.findAll((node) => node.props.testID === "program-phase-duration-popover" && Array.isArray(node.props.columns))[0]!;
    // Début de la barre en jours depuis le début du programme (la largeur des jours change avec la durée du programme ; la barre
    // couvre les 14 jours de la phase B).
    const startDay = () => {
      showDayStrip();
      const bar = StyleSheet.flatten(screen.getByTestId(`program-plan-bar-${linked.routine.id}`).props.style) as { left: number; width: number };
      return Math.round(bar.left / (bar.width / 14));
    };
    expect(startDay()).toBe(days[0]);
    fireEvent.press(screen.getAllByTestId(`program-phase-${one!.id}`)[0]!);
    const resize = async (periods: number) => {
      fireEvent.press(screen.getByTestId("program-phase-duration"));
      act(() => wheel().props.columns[0].onChange(periods));
      act(() => wheel().props.onDismiss());
      await flush();
    };
    await resize(1);
    expect(startDay()).toBe(days[1]);
    await resize(3);
    expect(startDay()).toBe(days[2]);
    await resize(4);
    expect(startDay()).toBe(days[3]);
    fireEvent.press(saveButton());
    await flush();
    const saved = (await planning.listRoutines()).find((routine) => routine.id === linked.routine.id)!;
    expect(saved.startDate).toBe(addDays(bands[1]!.bandStart!, 14));
    expect(saved.repetition?.end).toEqual({ kind: "UNTIL", date: addDays(bands[1]!.bandEnd!, 14) });
  });

  it.each([
    ["7 jours glissants", "2030-09-16", false],
    ["Hebdomadaire, début un lundi (D-701)", "2030-09-16", true],
  ] as [string, string, boolean][])("points 101 et 104 (recette du 16/12/2026, %s) : routine planifiée depuis la modale ouverte, liée au début et à la fin de B ; allonger B puis A la déplace avant enregistrement", async (_label, startDate, weekly) => {
    const program = await createProgram({ startDate, endDate: "2030-09-29" });
    const first = render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
    openPeriod("program-start-date");
    if (weekly) {
      fireEvent.press(screen.getByTestId("program-period-period"));
      act(() => periodSegmented().props.onSelectionChange("CALENDAR"));
    }
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", true);
    closePeriod();
    fireEvent.press(screen.getByTestId("program-phases-add"));
    fireEvent.press(screen.getByTestId("program-phases-add"));
    fireEvent.press(saveButton());
    await flush();
    first.unmount();
    const versions = await programs.calendarVersions(program.id);
    const [one, two] = versions[versions.length - 1]!.setting.phases;
    const bands = computeProgramCalendar(versions).phases;
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    // « + Planifier une séance » depuis la modale ouverte : la planification enregistre la routine, puis la modale reprend le focus.
    const linked = await createRoutineBeforeStart(planning, {
      ...routineDraft({ startDate: bands[1]!.bandStart!, repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: bands[1]!.bandEnd! } } }),
      programId: program.id,
      startMilestone: { kind: "PHASE_START", phaseId: two!.id },
      endMilestone: { kind: "PHASE_END", phaseId: two!.id },
    });
    if (linked.status !== "SAVED") throw new Error("routine");
    await runFocus();
    showDayStrip();
    jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation((...args: unknown[]) => {
      (args[0] as (x: number, y: number, width: number, height: number) => void)(0, 400, 300, 44);
    });
    const wheel = () => screen.UNSAFE_root.findAll((node) => node.props.testID === "program-phase-duration-popover" && Array.isArray(node.props.columns))[0]!;
    const bar = () => {
      showDayStrip();
      return StyleSheet.flatten(screen.getByTestId(`program-plan-bar-${linked.routine.id}`).props.style) as { left: number; width: number };
    };
    const day = bar().width / 14;
    const resize = async (periods: number) => {
      fireEvent.press(screen.getByTestId("program-phase-duration"));
      act(() => wheel().props.columns[0].onChange(periods));
      act(() => wheel().props.onDismiss());
      await flush();
    };
    const startDay = Math.round(bar().left / day);
    fireEvent.press(screen.getAllByTestId(`program-phase-${two!.id}`)[0]!);
    await resize(3);
    expect(Math.round(bar().width / day)).toBe(21);
    fireEvent.press(screen.getAllByTestId(`program-phase-${one!.id}`)[0]!);
    await resize(3);
    expect(Math.round(bar().left / day)).toBe(startDay + 7);
    expect(Math.round(bar().width / day)).toBe(21);
  });

  it.each([
    ["Hebdomadaire", true, null],
    ["7 jours glissants", false, null],
    ["Hebdomadaire, 2 repos intégrés", true, "INTEGRATED"],
  ] as [string, boolean, string | null][])("points 101 et 104 (vidéos de Hermann du 16/12/2026, %s) : programme commencé, fin fixe ; routine liée au début et à la fin de B ; allonger A puis raccourcir B la déplace avant enregistrement", async (_label, weekly, restMode) => {
    // Comme sur les vidéos : programme commencé (aujourd'hui samedi 10 août, dans A), fin fixe, phases A 3, B 3, C 2 semaines.
    const program = await programWithPhases({ startDate: "2030-08-05", endDate: "2030-09-29", endFixed: true }, [
      { id: "ph-a", periods: 3, name: "A" },
      { id: "ph-b", periods: 3, name: "B" },
      { id: "ph-c", periods: 2, name: "C" },
    ]);
    {
      // Programme déjà modifié depuis son début (comme sur les vidéos) : une seconde version, en vigueur depuis aujourd'hui.
      const versions = await programs.calendarVersions(program.id);
      const rests =
        restMode === null
          ? versions[0]!.setting.rests
          : [
              { id: "rest-1", mode: restMode as "INSERTED" | "INTEGRATED", durationDays: 1, cadenceDays: 21, rhythm: "PERIOD_END" as const, everyPeriods: 3 },
              { id: "rest-2", mode: restMode as "INSERTED" | "INTEGRATED", durationDays: 1, cadenceDays: 28, rhythm: "PERIOD_START" as const, everyPeriods: 4 },
            ];
      const setting = weekly ? { ...versions[0]!.setting, periodMode: "CALENDAR" as const, periodDays: 7, rests } : versions[0]!.setting;
      await new SqliteProgramRepository(database).saveWithCalendar(program, [
        { ...versions[0]!, setting },
        { effectiveFrom: "2030-08-10", anchorDate: program.startDate, setting },
      ]);
    }
    const bands = computeProgramCalendar(await programs.calendarVersions(program.id)).phases;
    expect(bands.map((band) => band.bandStart)).toEqual(["2030-08-05", "2030-08-26", "2030-09-16"]);
    const linked = await createRoutineBeforeStart(planning, {
      ...routineDraft({ name: "Test", startDate: bands[1]!.bandStart!, repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: bands[1]!.bandEnd! } } }),
      programId: program.id,
      startMilestone: { kind: "PHASE_START", phaseId: "ph-b" },
      endMilestone: { kind: "PHASE_END", phaseId: "ph-b" },
    });
    if (linked.status !== "SAVED") throw new Error("routine");
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    showDayStrip();
    jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation((...args: unknown[]) => {
      (args[0] as (x: number, y: number, width: number, height: number) => void)(0, 400, 300, 44);
    });
    const wheel = () => screen.UNSAFE_root.findAll((node) => node.props.testID === "program-phase-duration-popover" && Array.isArray(node.props.columns))[0]!;
    const span = () => {
      showDayStrip();
      const style = StyleSheet.flatten(screen.getByTestId(`program-plan-bar-${linked.routine.id}`).props.style) as { left: number; width: number };
      return style;
    };
    const day = span().width / 21;
    const startDay = Math.round(span().left / day);
    const resize = async (id: string, periods: number) => {
      fireEvent.press(screen.getAllByTestId(`program-phase-${id}`)[0]!);
      fireEvent.press(screen.getByTestId("program-phase-duration"));
      act(() => wheel().props.columns[0].onChange(periods));
      act(() => wheel().props.onDismiss());
      await flush();
    };
    await resize("ph-a", 4);
    expect([Math.round(span().left / day), Math.round(span().width / day)]).toEqual([startDay + 7, 14]);
    await resize("ph-b", 1);
    expect([Math.round(span().left / day), Math.round(span().width / day)]).toEqual([startDay + 7, 7]);
    // Correction acceptée le 17/12/2026 : toucher la routine, avant d'enregistrer le programme, l'ouvre telle qu'elle sera.
    openRoutineCard(linked.routine.id);
    fireEvent.press(screen.getByTestId("program-routine-card-planning")); // D-727 : la ligne Planification ouvre la planification.
    const opening = takeRoutineOpening(linked.routine.id);
    expect(opening?.routine.startDate).toBe("2030-09-02");
    expect(opening?.routine.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-09-08" });
  });

  it("D-703, fin fixe, programme futur (22/12/2026) : un seul choix appliqué sans feuille ; sinon feuille d'actions ; la fin ne bouge pas [confirmations de report ou d'avancement de la fin — remplacées]", async () => {
    type Sheet = { title?: string; options: string[]; cancelButtonIndex?: number };
    const shown: { options: Sheet; choose: (index: number) => void }[] = [];
    const sheetSpy = jest.spyOn(ActionSheetIOS, "showActionSheetWithOptions").mockImplementation((options, callback) => {
      shown.push({ options: options as Sheet, choose: (index) => act(() => callback(index)) });
    });
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
    jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation((...args: unknown[]) => {
      (args[0] as (x: number, y: number, width: number, height: number) => void)(0, 400, 300, 44);
    });
    openPeriod("program-start-date");
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", true);
    closePeriod();
    openPeriod("program-end-date");
    setEndFixed(true);
    closePeriod();
    // « + » de la dernière phase : pas de phase suivante, seul « Avancer le début du programme » — appliqué sans feuille.
    fireEvent.press(screen.getByTestId("program-phases-add"));
    expect(shown).toHaveLength(0);
    expect(screen.getByRole("button", { name: /^Phase 2, 7 jours/ })).toBeTruthy();
    const wheel = () => screen.UNSAFE_root.findAll((node) => node.props.testID === "program-phase-duration-popover" && Array.isArray(node.props.columns))[0]!;
    const resize = (name: RegExp | null, periods: number) => {
      if (name !== null) fireEvent.press(screen.getAllByRole("button", { name })[0]!);
      fireEvent.press(screen.getByTestId("program-phase-duration"));
      act(() => wheel().props.columns[0].onChange(periods));
      act(() => wheel().props.onDismiss());
      return shown[shown.length - 1]!;
    };
    // Raccourcir la 1re : « Allonger Phase 2 » ou « Retarder le début du programme ».
    let sheet = resize(/^Phase 1,/, 11);
    expect(sheet.options.options).toEqual(["Allonger Phase 2", "Retarder le début du programme", "Annuler"]);
    sheet.choose(0);
    expect(screen.getByRole("button", { name: /^Phase 2, 21 jours/ })).toBeTruthy();
    // Allonger la 1re (déjà sélectionnée : la toucher à nouveau la désélectionnerait) : « Raccourcir Phase 2 » ou « Avancer le début ».
    sheet = resize(null, 12);
    expect(sheet.options.options).toEqual(["Raccourcir Phase 2", "Avancer le début du programme", "Annuler"]);
    sheet.choose(0);
    expect(screen.getByRole("button", { name: /^Phase 2, 14 jours/ })).toBeTruthy();
    // Raccourcir la dernière : « Allonger Phase 1 » ou « Retarder le début » ; toucher en dehors annule.
    sheet = resize(/^Phase 2,/, 1);
    expect(sheet.options.options).toEqual(["Allonger Phase 1", "Retarder le début du programme", "Annuler"]);
    expect(sheet.options.cancelButtonIndex).toBe(2);
    sheet.choose(2);
    expect(screen.getByRole("button", { name: /^Phase 2, 14 jours/ })).toBeTruthy();
    sheet = resize(null, 1);
    sheet.choose(1);
    expect(screen.getByRole("button", { name: /^Phase 2, 7 jours/ })).toBeTruthy();
    expect(alertSpy).not.toHaveBeenCalled();
    fireEvent.press(saveButton());
    await flush();
    const versions = await programs.calendarVersions(program.id);
    expect(versions[versions.length - 1]!.setting.phases.map((phase) => phase.periods)).toEqual([12, 1]);
    // Début avancé d'une semaine par le « + », retardé d'une semaine à la fin : la fin n'a jamais bougé.
    expect(await programs.getProgram(program.id)).toMatchObject({ endFixed: true, startDate: "2030-09-15", endDate: "2030-12-14" });
    sheetSpy.mockRestore();
  });

  it("D-703, fin fixe, programme commencé : aucun choix possible — alerte native, rien ne change", async () => {
    // Commencé le lundi 5 août (aujourd'hui samedi 10 août, dans A) : le début ne bouge plus ; « + » sans phase suivante.
    const program = await programWithPhases({ startDate: "2030-08-05", endDate: "2030-09-29", endFixed: true }, [
      { id: "ph-a", periods: 4, name: "Phase 1" },
      { id: "ph-b", periods: 4, name: "Phase 2" },
    ]);
    const sheetSpy = jest.spyOn(ActionSheetIOS, "showActionSheetWithOptions").mockImplementation(() => undefined);
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
    jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation((...args: unknown[]) => {
      (args[0] as (x: number, y: number, width: number, height: number) => void)(0, 400, 300, 44);
    });
    const before = screen.getAllByRole("button", { name: /^Phase \d,/ }).map((node) => node.props.accessibilityLabel as string);
    // « + » de la phase sélectionnée, la dernière (PROG 19c).
    fireEvent.press(screen.getAllByRole("button", { name: /^Phase 2,/ })[0]!);
    fireEvent.press(screen.getByTestId("program-phases-add"));
    expect(sheetSpy).not.toHaveBeenCalled();
    expect(lastAlert(alertSpy).title).toBe("La date de fin est fixe. Désactivez « Date de fin fixe » pour allonger le programme.");
    expect(screen.getAllByRole("button", { name: /^Phase \d,/ }).map((node) => node.props.accessibilityLabel as string)).toEqual(before);
    sheetSpy.mockRestore();
  });

  // D-703 (Hermann, 18/12/2026 : « une phase supprimée devrait raccourcir la durée du programme »). [P-5 : à deux phases, la restante
  // couvre tout le programme — remplacé.]
  it("D-703, fin libre : supprimer une phase raccourcit le programme d'autant, sans question ; la restante garde sa durée et son nom", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    const sheet = jest.spyOn(ActionSheetIOS, "showActionSheetWithOptions").mockImplementation(() => undefined);
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
    openPeriod("program-start-date");
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", true);
    closePeriod();
    fireEvent.changeText(screen.getByTestId("program-phase-name"), "Mobilité");
    const kept = screen.getByRole("button", { name: /^Mobilité,/ }).props.accessibilityLabel as string;
    fireEvent.press(screen.getByTestId("program-phases-add"));
    fireEvent.press(screen.getByTestId("program-phase-delete"));
    expect(sheet).not.toHaveBeenCalled();
    expect(alertSpy).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /^Mobilité,/ }).props.accessibilityLabel).toBe(kept);
    expect(screen.queryByRole("button", { name: /^Phase 2,/ })).toBeNull();
    expect(screen.queryByTestId("program-phase-card")).toBeNull();
    fireEvent.press(saveButton());
    await flush();
    const versions = await programs.calendarVersions(program.id);
    expect(versions[versions.length - 1]!.setting.phases).toEqual([expect.objectContaining({ name: "Mobilité" })]);
    expect(await programs.getProgram(program.id)).toMatchObject({ endDate: "2030-12-14" });
  });

  /** D-703 (Hermann, 18/12/2026), fin fixe : feuille d'actions native ; un choix sans objet absent ; toucher en dehors annule. */
  it("D-703, fin fixe : supprimer une phase — allonger la précédente, la suivante, ou retarder le début (programme futur) [« Avancer la fin du programme » — remplacé le 22/12/2026]", async () => {
    type Sheet = { title?: string; options: string[]; cancelButtonIndex?: number };
    const shown: { options: Sheet; choose: (index: number) => void }[] = [];
    jest.spyOn(ActionSheetIOS, "showActionSheetWithOptions").mockImplementation((options, callback) => {
      shown.push({ options: options as Sheet, choose: (index) => act(() => callback(index)) });
    });
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    const durations = () => screen.getAllByRole("button", { name: /^Phase \d,/ }).map((node) => node.props.accessibilityLabel as string);
    const setup = async () => {
      render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
      await flush();
      fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
      jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation((...args: unknown[]) => {
        (args[0] as (x: number, y: number, width: number, height: number) => void)(0, 400, 300, 44);
      });
      openPeriod("program-start-date");
      fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", true);
      closePeriod();
      fireEvent.press(screen.getByTestId("program-phases-add"));
      fireEvent.press(screen.getByTestId("program-phases-add"));
      openPeriod("program-end-date");
      setEndFixed(true);
      closePeriod();
    };
    const remove = (name: RegExp) => {
      fireEvent.press(screen.getAllByRole("button", { name })[0]!);
      fireEvent.press(screen.getByTestId("program-phase-delete"));
      return shown[shown.length - 1]!;
    };
    await setup();
    const before = durations();
    expect(before).toHaveLength(3);
    // Phase du milieu : les trois choix ; toucher en dehors (annulation) ne change rien.
    let sheet = remove(/^Phase 2,/);
    expect(sheet.options.title).toBe("Supprimer la phase Phase 2 ?");
    expect(sheet.options.options).toEqual(["Allonger Phase 1", "Allonger Phase 3", "Retarder le début du programme", "Annuler"]);
    expect(sheet.options.cancelButtonIndex).toBe(3);
    sheet.choose(3);
    expect(durations()).toEqual(before);
    sheet.choose(0);
    const weeks = (label: string) => Number(/, (\d+) semaines?/.exec(label)?.[1]);
    expect(durations().map((label) => label.split(",")[0])).toEqual(["Phase 1", "Phase 3"]);
    expect(weeks(durations()[0]!)).toBe(weeks(before[0]!) + weeks(before[1]!));
    expect(alertSpy).not.toHaveBeenCalled();
    screen.unmount();
    await setup();
    remove(/^Phase 2,/).choose(1);
    expect(durations()[0]).toBe(before[0]);
    expect(weeks(durations()[1]!)).toBe(weeks(before[1]!) + weeks(before[2]!));
    screen.unmount();
    // Première et dernière : le choix sans objet n'apparaît pas.
    await setup();
    sheet = remove(/^Phase 1,/);
    expect(sheet.options.options).toEqual(["Allonger Phase 2", "Retarder le début du programme", "Annuler"]);
    sheet.choose(2);
    sheet = remove(/^Phase 3,/);
    expect(sheet.options.options).toEqual(["Allonger Phase 2", "Retarder le début du programme", "Annuler"]);
    sheet.choose(2);
    screen.unmount();
    // Retarder le début : aucune autre phase ne s'étend ; enregistré, la fin ne bouge pas.
    await setup();
    openPeriod("program-end-date");
    const endBefore = screen.getByTestId("program-period-end").props.accessibilityLabel as string;
    closePeriod();
    remove(/^Phase 2,/).choose(2);
    openPeriod("program-end-date");
    expect(screen.getByTestId("program-period-end").props.accessibilityLabel).toBe(endBefore);
    closePeriod();
    expect(durations()).toEqual([before[0], before[2]]);
    fireEvent.press(saveButton());
    await flush();
    const versions = await programs.calendarVersions(program.id);
    const saved = versions[versions.length - 1]!.setting;
    expect(saved.phases).toHaveLength(2);
    expect(saved.prescribedDays).toBe(saved.phases.reduce((total, phase) => total + phase.periods * 7 + phase.adjustDays, 0));
    const savedProgram = await programs.getProgram(program.id);
    expect(savedProgram).toMatchObject({ endFixed: true });
    expect(savedProgram!.startDate > "2030-09-15").toBe(true);
  });

  it("D-703 : programme court — « + » disponible, la nouvelle phase reprend la durée de la précédente", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-09-24" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    showDayStrip();
    openPeriod("program-start-date");
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", true);
    closePeriod();
    expect(screen.getByTestId("program-phases-add").props.accessibilityState).toMatchObject({ disabled: false });
    fireEvent.press(screen.getByTestId("program-phases-add"));
    expect(screen.getByRole("button", { name: /^Phase 2, 14 jours/ })).toBeTruthy();
    expect(screen.queryByTestId("program-phase-notice")).toBeNull();
  });

  // D-703 (Hermann, 22/12/2026, registre 50eefe8ea) : dernière phase en fin fixe, « Terminer le programme » (PROG 7c) ; les autres phases
  // gardent « Terminer la phase ». [Entrée non proposée (blocage provisoire) — remplacé.]
  it("D-703, fin fixe : dernière phase en cours — « Terminer le programme », confirmation de la liste des programmes ; aucune phase allongée, fin inchangée", async () => {
    const program = await programWithPhases({ endFixed: true }, [
      { id: "ph-a", periods: 1, name: "Mobilité" },
      { id: "ph-b", periods: 7, name: "Force" },
    ]);
    const routine = await createRoutineBeforeStart(planning, { ...routineDraft(), programId: program.id });
    if (routine.status !== "SAVED") throw new Error(routine.status);
    // Historique : le programme est terminé, pas supprimé (D-547).
    await new SqliteExecutionRepository(database).create(
      {
        id: "exec-fin",
        origin: "SESSION",
        sessionId: null,
        snapshotJson: "{}",
        snapshotVersion: 1,
        planVersion: 1,
        engineVersion: 1,
        state: { status: "RUNNING" } as unknown as EngineState,
        startedAt: "2030-08-05T14:00:00.000Z",
        clockWallMs: 0,
        occurrence: { routineId: routine.routine.id, occurrenceKey: "2030-08-05T14:00", rank: 1 },
      },
      [],
    );
    const versionsBefore = await programs.calendarVersions(program.id);
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
    fireEvent.press(screen.getByTestId("program-phase-ph-b"));
    expect(within(screen.getByTestId("program-phase-terminate")).getByText("Terminer le programme")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-phase-terminate"));
    await flush();
    expect(within(screen.getByTestId("program-delete-header")).getByText("Terminer ce programme ?")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-delete-close"));
    expect(screen.queryByTestId("program-delete-header")).toBeNull();
    fireEvent.press(screen.getByTestId("program-phase-terminate"));
    await flush();
    fireEvent.press(screen.getByTestId("program-delete-confirm"));
    await flush();
    expect(mockBack).toHaveBeenCalled();
    expect(await programs.getProgram(program.id)).toMatchObject({ endDate: program.endDate, endFixed: true });
    expect((await programs.getProgram(program.id))?.terminatedAt).not.toBeNull();
    expect(await programs.calendarVersions(program.id)).toEqual(versionsBefore);
  });

  it("D-703, fin fixe : phase en cours suivie d'une autre — « Terminer la phase », inchangé", async () => {
    const program = await programWithPhases({ endFixed: true }, [
      { id: "ph-a", periods: 4, name: "Mobilité" },
      { id: "ph-b", periods: 4, name: "Force" },
    ]);
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
    fireEvent.press(screen.getByTestId("program-phase-ph-a"));
    expect(within(screen.getByTestId("program-phase-terminate")).getByText("Terminer la phase")).toBeTruthy();
  });

  it("« Terminer la phase » en cours (P7) : choix dans la fenêtre, écrit aussitôt, l'écran reste ouvert ; la phase suivante commence demain", async () => {
    // 1er août – 30 sept. (61 jours, 8 périodes) ; aujourd'hui 10 août : la première phase est en cours.
    const program = await programWithPhases({}, [
      { id: "ph-a", periods: 4, name: "Mobilité" },
      { id: "ph-b", periods: 4, name: "Force" },
    ]);
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-plan-view-DAY")); // Programme commencé : vue calendrier, sans cadres des phases (recette du 12/12/2026).
    fireEvent.press(screen.getByTestId("program-phase-ph-a"));
    expect(screen.queryByTestId("program-phase-delete")).toBeNull();
    fireEvent.press(screen.getByTestId("program-phase-terminate"));
    const dialog = lastAlert(alertSpy);
    expect(dialog.title).toBe("Terminer « Mobilité » ?");
    expect(dialog.message).toBe("La phase se termine ce soir ; la suivante commence demain.");
    // D-703 : fin libre, la fin avance, sans choix. [Choix « Avancer la fin » / « Allonger la phase suivante » (D-670) — remplacé.]
    expect(dialog.buttons.map((button) => button.text)).toEqual(["Terminer la phase", "Annuler"]);
    act(() => dialog.buttons[0]!.onPress!());
    await flush();
    expect(mockBack).not.toHaveBeenCalled();
    const versions = await programs.calendarVersions(program.id);
    expect(versions[versions.length - 1]!.effectiveFrom).toBe("2030-08-11");
    const calendar = computeProgramCalendar(versions);
    expect(calendar.phases.find((phase) => phase.id === "ph-b")?.bandStart).toBe("2030-08-11");
    // ph-b garde ses 33 jours (fixture convertie comme par la migration 064) : la fin avance de 18 jours.
    expect(calendar.end).toBe("2030-09-12");
  });

  /**
   * Recette du 15/12/2026, point 95 (Hermann : « après confirmation de la terminaison de la phase, rien de particulier ne se passe ») :
   * une phase en cours qui finit déjà au moment où elle se terminerait n'a pas « Terminer la phase » (carte ni appui long).
   */
  // Point 105, arbitrage de Hermann du 16/12/2026 : option gardée, message. [« absent quand il ne changerait rien » — remplacé.]
  it("« Terminer la phase » quand il ne changerait rien : « La phase se termine déjà ce soir. », sans dialogue de confirmation", async () => {
    // 4 – 24 août ; aujourd'hui samedi 10 août : la phase « Mobilité » (4 – 10 août) finit ce soir.
    const program = await programWithPhases({ startDate: "2030-08-04", endDate: "2030-08-24" }, [
      { id: "ph-a", periods: 1, name: "Mobilité" },
      { id: "ph-b", periods: 2, name: "Force" },
    ]);
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
    fireEvent.press(screen.getAllByTestId("program-phase-ph-a")[0]!);
    expect(screen.getByTestId("program-phase-card")).toBeTruthy();
    expect(screen.queryByTestId("program-phase-delete")).toBeNull();
    fireEvent.press(screen.getByTestId("program-phase-terminate"));
    expect(lastAlert(alertSpy).title).toBe("La phase se termine déjà ce soir.");
    expect(alertSpy.mock.calls.some((call: unknown[]) => String(call[0]).startsWith("Terminer"))).toBe(false);
  });

  // Recette du 25/12/2026, test 718 (Hermann : « je termine une phase qui doit se terminer dans la semaine. Lorsque je fais un appui long,
  // le popover affiche toujours l'option de terminer la phase, au lieu de mentionner que le cycle est déjà terminé »).
  it("phase qui finit d'elle-même : après « La phase se termine déjà ce soir. », « Phase terminée manuellement » grisée (carte et appui long), dates inchangées", async () => {
    const program = await programWithPhases({ startDate: "2030-08-04", endDate: "2030-08-24" }, [
      { id: "ph-a", periods: 1, name: "Mobilité" },
      { id: "ph-b", periods: 2, name: "Force" },
    ]);
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
    expect(screen.getAllByTestId("program-phase-ph-a-menu-terminate")).not.toHaveLength(0);
    fireEvent.press(screen.getAllByTestId("program-phase-ph-a")[0]!);
    fireEvent.press(screen.getByTestId("program-phase-terminate"));
    const notice = lastAlert(alertSpy);
    expect(notice.title).toBe("La phase se termine déjà ce soir.");
    act(() => notice.buttons[0]!.onPress!());
    await flush();
    const versions = await programs.calendarVersions(program.id);
    const phases = versions[versions.length - 1]!.setting.phases;
    expect(phases.find((phase) => phase.id === "ph-a")?.terminated).toBe(true);
    expect(phases.map((phase) => [phase.id, phase.periods, phase.adjustDays])).toEqual([["ph-a", 1, 0], ["ph-b", 2, 0]]);
    expect((await programs.getProgram(program.id))?.endDate).toBe("2030-08-24");
    if (screen.queryByTestId("program-phase-card") === null) fireEvent.press(screen.getAllByTestId("program-phase-ph-a")[0]!);
    expect(screen.queryByTestId("program-phase-terminate")).toBeNull();
    expect(screen.getByTestId("program-phase-terminated")).toHaveTextContent("Phase terminée manuellement");
    expect(screen.queryAllByTestId("program-phase-ph-a-menu-terminate")).toHaveLength(0);
    expect(screen.getAllByTestId("program-phase-ph-a-menu-terminated")[0]!.props.label).toBe("Phase terminée manuellement");
  });

  it("A07 : modifications non enregistrées — « Terminer la phase » demande d'abord Enregistrer ou Annuler", async () => {
    const program = await programWithPhases({}, [
      { id: "ph-a", periods: 4, name: "Mobilité" },
      { id: "ph-b", periods: 4, name: "Force" },
    ]);
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.changeText(screen.getByTestId("program-name"), "Genou 2");
    fireEvent.press(screen.getByTestId("program-plan-view-DAY")); // Programme commencé : vue calendrier, sans cadres des phases (recette du 12/12/2026).
    fireEvent.press(screen.getByTestId("program-phase-ph-a"));
    fireEvent.press(screen.getByTestId("program-phase-terminate"));
    const draft = lastAlert(alertSpy);
    expect(draft.title).toBe("Modifications non enregistrées");
    expect(draft.buttons.map((button) => button.text)).toEqual(["Enregistrer", "Annuler les modifications", "Retour"]);
    act(() => draft.buttons[1]!.onPress!());
    expect(screen.getByTestId("program-name").props.value).toBe("Rééducation genou");
    expect(lastAlert(alertSpy).title).toBe("Terminer « Mobilité » ?");
  });

  // Recette du 25/12/2026, point F (Hermann : « quand on sélectionne la phase, l'option terminer la phase existe toujours alors qu'on a
  // déjà appuyé sur Terminer la phase. Il faut que l'option soit « Phase terminée manuellement », grisée et inactive »).
  it("phase déjà terminée : « Phase terminée manuellement », grisée et inactive (carte et appui long)", async () => {
    const program = await programWithPhases({}, [
      { id: "ph-a", periods: 4, name: "Mobilité" },
      { id: "ph-b", periods: 4, name: "Force" },
    ]);
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
    fireEvent.press(screen.getAllByTestId("program-phase-ph-a")[0]!);
    fireEvent.press(screen.getByTestId("program-phase-terminate"));
    act(() => lastAlert(alertSpy).buttons[0]!.onPress!());
    await flush();
    const versions = await programs.calendarVersions(program.id);
    expect(versions[versions.length - 1]!.setting.phases.find((phase) => phase.id === "ph-a")?.terminated).toBe(true);
    if (screen.queryByTestId("program-phase-card") === null) fireEvent.press(screen.getAllByTestId("program-phase-ph-a")[0]!);
    expect(screen.queryByTestId("program-phase-terminate")).toBeNull();
    const row = screen.getByTestId("program-phase-terminated");
    expect(row).toHaveTextContent("Phase terminée manuellement");
    expect(row.props.accessibilityState).toEqual({ disabled: true });
    expect(StyleSheet.flatten(within(row).getByText("Phase terminée manuellement").props.style).color).toBe(valueFieldColors.disabled);
    const calls = alertSpy.mock.calls.length;
    fireEvent.press(row);
    expect(alertSpy.mock.calls.length).toBe(calls);
    // Réponse de Hermann du 25/12/2026 (« Oui, si la phase est déjà terminée. ») : même option, grisée et inactive, dans l'appui long.
    expect(screen.queryAllByTestId("program-phase-ph-a-menu-terminate")).toHaveLength(0);
    const item = screen.getAllByTestId("program-phase-ph-a-menu-terminated")[0]!;
    expect(item.props.label).toBe("Phase terminée manuellement");
    expect(item.props.onPress).toBeUndefined();
    expect(JSON.stringify(item.props.modifiers)).toContain("disabled");
  });

  // Recette du 25/12/2026, point N (Hermann : « programme en cycle, appui long sur une phase pour ajouter un cycle : remplacer « une
  // phase » par « un cycle » dans le popover. »).
  // Recette du 26/12/2026, point N (Hermann : « remplacer « Supprimer la phase » par « Supprimer le cycle » dans le popover. »).
  it("appui long sur une phase : « Ajouter un cycle avant / après », « Supprimer le cycle » en cycles ; « … une phase … », « Supprimer la phase » sinon", async () => {
    const labels = async (phases: Parameters<typeof programWithPhases>[1]) => {
      const program = await programWithPhases({ startDate: "2030-09-16", endDate: "2030-12-15" }, phases);
      render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
      await flush();
      fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
      const found = ["before", "after", "delete"].map((key) => screen.getAllByTestId(`program-phase-ph-a-menu-${key}`)[0]!.props.label as string);
      screen.unmount();
      return found;
    };
    expect(await labels([{ id: "ph-a", periods: 3, name: "Charge 1", cycle: "LOAD" }, { id: "ph-b", periods: 1, name: "Allégée 1", cycle: "DELOAD" }, { id: "ph-c", periods: 3, name: "Charge 2", cycle: "LOAD" }, { id: "ph-d", periods: 1, name: "Allégée 2", cycle: "DELOAD" }])).toEqual([
      "Ajouter un cycle avant",
      "Ajouter un cycle après",
      "Supprimer le cycle",
    ]);
    expect(await labels([{ id: "ph-a", periods: 6, name: "Mobilité" }, { id: "ph-b", periods: 7, name: "Force" }])).toEqual(["Ajouter une phase avant", "Ajouter une phase après", "Supprimer la phase"]);
  });
});

describe("Lot 4 — plan du programme (D-633, D-672)", () => {
  const view = (option: "DAY" | "LIST" | "TABLE" | "MONTH") => screen.getByTestId(`program-plan-view-${option}`);
  const title = () => screen.getByTestId("program-plan-title").props.children as string;

  it("vue par défaut : frise au jour jusqu'à 6 semaines (programme à venir) ; titre de la période ; sans flèches", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-10-26" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    expect(view("DAY").props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByTestId("program-plan-day")).toBeTruthy();
    expect(title()).toBe("15 sept. – 26 oct.");
    // Hermann, 13/12/2026 : pastille du contrôle qui glisse (une seule, sur l'option choisie) ; titre de la frise en gras.
    expect(screen.getByTestId("program-plan-view-thumb")).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId("program-plan-title").props.style)).toMatchObject({ fontFamily: "Inter_600SemiBold" });
    // Hermann, 13/12/2026 : défilement par glisser, sans flèches. [Flèches grisées aux bornes — remplacé.]
    expect(screen.queryByTestId("program-plan-previous")).toBeNull();
    expect(screen.queryByTestId("program-plan-next")).toBeNull();
  });

  it("au-delà de 6 semaines : frise au jour (Hermann, 18/12/2026) [liste (D-692) — remplacé] ; frise au jour : pas d'une semaine par glissement, arrêt à la fin", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    const first = render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    expect(view("DAY").props.accessibilityState).toEqual({ selected: true });
    first.unmount();
    // Frise au jour mémorisée : glissement depuis la plage d'ouverture.
    await programs.setPlanView(program.id, "DAY");
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    expect(title()).toBe("15 sept. – 26 oct.");
    // Défilement continu (Hermann, 13/12/2026) : arrêt après l'élan sur un début de semaine ; la plage visible devient celle du plan.
    const week = (7 * 354) / 42;
    const scroll = screen.getByTestId("program-plan-day-scroll");
    expect(scroll.props.snapToInterval).toBeCloseTo(week);
    // Retour haptique à chaque semaine franchie pendant le geste (Hermann, 13/12/2026), y compris plusieurs semaines d'un coup.
    const haptics = jest.requireMock<{ selectionAsync: jest.Mock }>("expo-haptics").selectionAsync;
    haptics.mockClear();
    fireEvent(scroll, "scrollBeginDrag", { nativeEvent: { contentOffset: { x: 0, y: 0 } } });
    for (const x of [0.4, 1, 1.6, 2, 3]) fireEvent(scroll, "scroll", { nativeEvent: { contentOffset: { x: x * week, y: 0 } } });
    expect(haptics).toHaveBeenCalledTimes(3);
    fireEvent(scroll, "momentumScrollEnd", { nativeEvent: { contentOffset: { x: week, y: 0 } } });
    expect(title()).toBe("22 sept. – 2 nov.");
    // Geste lent, sans élan : arrêt à la fin du glisser.
    fireEvent(scroll, "scrollEndDrag", { nativeEvent: { contentOffset: { x: 2 * week, y: 0 }, velocity: { x: 0, y: 0 } } });
    expect(title()).toBe("29 sept. – 9 nov.");
    // Dernière plage : la frise s'arrête à la fin du programme.
    fireEvent(scroll, "momentumScrollEnd", { nativeEvent: { contentOffset: { x: 7 * week, y: 0 } } });
    expect(title()).toBe("3 nov. – 14 déc.");
    fireEvent(scroll, "momentumScrollEnd", { nativeEvent: { contentOffset: { x: 6 * week, y: 0 } } });
    expect(title()).toBe("27 oct. – 7 déc.");
    expect(screen.queryByTestId("program-plan-next")).toBeNull();
  });

  it("vue choisie mémorisée aussitôt pour ce programme, hors brouillon : « Enregistrer » reste grisé ; retrouvée à la réouverture", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-10-26" });
    const first = render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(view("MONTH"));
    await flush();
    expect(screen.getByTestId("program-plan-month")).toBeTruthy();
    expect(title()).toBe("Septembre");
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: true });
    expect(await programs.planView(program.id)).toBe("MONTH");
    first.unmount();
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    expect(view("MONTH").props.accessibilityState).toEqual({ selected: true });
  });

  it("programme commencé : calendrier du mois en cours ; jour touché : carte du jour ; changement de vue sur la période du jour sélectionné", async () => {
    // 1er août – 30 sept. ; aujourd'hui 10 août. Hermann, 18/12/2026 : ouverture sur la frise au jour ; calendrier mémorisé ici.
    const program = await createProgram({});
    await programs.setPlanView(program.id, "MONTH");
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    expect(view("MONTH").props.accessibilityState).toEqual({ selected: true });
    expect(title()).toBe("Août");
    // Recette du 12/12/2026 : pas de cadres des phases dans la vue calendrier ; de retour dans les frises. Sans phase, le bandeau de la
    // phase unique (P-1) porte le nom du programme (P-2), écrit au premier jour (comme le bandeau d'une phase).
    expect(screen.queryByTestId("program-phases-sole")).toBeNull();
    const name = screen.getByTestId("program-name").props.value as string;
    // PROG 21 (13/12/2026) : le nom est dans la bande, une seule fois par mois, sur une couche de la semaine (il peut couvrir plusieurs jours).
    expect(within(screen.getByTestId("program-plan-band-name-2030-08-01")).getByLabelText(name)).toBeTruthy();
    expect(screen.getAllByLabelText(name)).toHaveLength(1);
    fireEvent.press(screen.getByTestId("program-plan-next"));
    expect(title()).toBe("Septembre");
    expect(screen.getByTestId("program-plan-next").props.accessibilityState).toEqual({ disabled: true });
    fireEvent.press(screen.getByTestId("program-plan-day-2030-09-14"));
    expect(within(screen.getByTestId("program-plan-day-card")).getByText("Samedi 14 septembre")).toBeTruthy();
    fireEvent.press(view("DAY"));
    // Semaine du programme contenant le 14 septembre, ramenée à la fin : 22 août – 30 sept.
    expect(title()).toBe("22 août – 30 sept.");
    expect(screen.queryByTestId("program-plan-day-card")).toBeNull();
    // D-703 : sans phases, aucun cadre de phase dans la frise. [Cadre de la phase unique (P-1) — remplacé.]
    expect(screen.queryByTestId("program-phases")).toBeNull();
  });

  it("toucher une barre sélectionne la routine : carte Planification / Paliers (D-727), la ligne Planification ouvre la planification ; frise au jour seulement ; une phase la remplace", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-10-26" });
    const created = await createRoutineBeforeStart(planning, { ...routineDraft({ startDate: "2030-09-16", repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2030-10-26" } } }), programId: program.id });
    if (created.status !== "SAVED") throw new Error(created.status);
    const id = created.routine.id;
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    fireEvent.press(screen.getByTestId(`program-plan-routine-${id}`));
    expect(screen.getByTestId("program-routine-card")).toBeTruthy();
    // D-727 (Hermann, 29/12/2026 ; PROG 18e) : rythme sans nom des jours, « Séance de … à … » ; sans palier, « Ajouter des paliers » ;
    // aucune phrase de synthèse (ni total sur la phase, ni semaines allégées) ; pas de mot « Modifier ».
    expect(screen.getByTestId("program-routine-card-planning-rhythm").props.children).toBe("2 jours par semaine");
    expect(String(screen.getByTestId("program-routine-card-planning-session").props.children)).toMatch(/^Séance (de .+ )?à \d+ h/);
    expect(screen.getByTestId("program-routine-card-levels-add").props.children).toBe("Ajouter des paliers");
    expect(screen.queryByTestId("program-routine-card-summary")).toBeNull();
    expect(within(screen.getByTestId("program-routine-card")).queryByText(/Modifier/)).toBeNull();
    expect(within(screen.getByTestId("program-routine-card")).queryByText(/sur la phase/)).toBeNull();
    // Hermann, 02/01/2027 (cahier 914) : le bouton « + » reste affiché et actif quand une routine est sélectionnée. [D-727 — remplacé.]
    expect(screen.getByTestId("program-floating-create-fade").props.pointerEvents).toBe("auto");
    // D-727 : sans palier, la ligne Paliers ouvre « Choisir les paramètres » (fenêtre Paliers en création).
    fireEvent.press(screen.getByTestId("program-routine-card-levels"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/routine-levels", params: { routineId: id, create: "1" } });
    fireEvent.press(screen.getByTestId("program-routine-card-planning")); // D-727 : la ligne Planification ouvre la planification.
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/planning", params: { routineId: id } });
    for (const option of ["LIST", "TABLE", "MONTH"] as const) {
      fireEvent.press(view(option));
      expect(screen.queryByTestId("program-routine-card")).toBeNull();
    }
    fireEvent.press(view("DAY"));
    expect(screen.getByTestId("program-routine-card")).toBeTruthy();
    openPeriod("program-start-date");
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", true);
    closePeriod();
    fireEvent.press(screen.getByTestId(`program-plan-routine-${id}`));
    fireEvent.press(screen.getAllByRole("button", { name: /^Phase 1,/ })[0]!);
    expect(screen.queryByTestId("program-routine-card")).toBeNull();
    expect(screen.getByTestId("program-phase-card")).toBeTruthy();
    // D-703 (PROG 19c) : toucher une routine déplace la sélection ; plus de « + » de phase.
    expect(screen.getByTestId("program-phases-add")).toBeTruthy();
    fireEvent.press(screen.getByTestId(`program-plan-routine-${id}`));
    expect(screen.queryByTestId("program-phase-card")).toBeNull();
    expect(screen.queryByTestId("program-phases-add")).toBeNull();
  });

  it("carte de phase : Volume (D-633, D-672)", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    fireEvent.press(view("DAY")); // 13 semaines : liste à l'ouverture (D-692) ; les cadres des phases sont dans la frise au jour.
    // D-703 : interrupteur « Phases » ; la phase 1 est sélectionnée, sa carte ouverte.
    openPeriod("program-start-date");
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", true);
    closePeriod();
    expect(within(screen.getByTestId("program-phase-volume")).getByText("Aucune séance prévue")).toBeTruthy();
  });
});

describe("D-692 — vues descriptives du plan : liste par semaine et tableau par phase (essai)", () => {
  const view = (option: "DAY" | "LIST" | "TABLE" | "MONTH") => screen.getByTestId(`program-plan-view-${option}`);
  const title = () => screen.getByTestId("program-plan-title").props.children as string;

  it("contrôle à quatre vues dans l'ordre (frise au jour, liste, tableau, calendrier), sans frise à la semaine", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    const tabs = within(screen.getByTestId("program-plan-view")).getAllByRole("tab");
    expect(tabs.map((tab) => tab.props.accessibilityLabel)).toEqual(["Frise au jour", "Liste par semaine", "Tableau par phase", "Calendrier"]);
    expect(screen.queryByTestId("program-plan-view-WEEK")).toBeNull();
  });

  it("liste : tout le programme, titre « Semaines planifiées », sans flèches ; une carte par semaine, intertitre de phase ; tableau : « Progression hebdo » ; choix mémorisé", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    const created = await createRoutineBeforeStart(planning, { ...routineDraft({ startDate: "2030-09-16", repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2030-12-14" } } }), programId: program.id });
    if (created.status !== "SAVED") throw new Error(created.status);
    // Hermann, 18/12/2026 : ouverture sur la frise au jour ; liste mémorisée ici.
    await programs.setPlanView(program.id, "LIST");
    const first = render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    // Hermann, 13/12/2026 : titres à la place des dates. [Période du programme — remplacé.]
    expect(title()).toBe("Semaines planifiées");
    // Hermann, 13/12/2026 : « Semaines planifiées » et « Progression hebdo » pas en gras.
    expect(StyleSheet.flatten(screen.getByTestId("program-plan-title").props.style)).toMatchObject({ fontFamily: "Inter_400Regular", fontWeight: "400" });
    expect(screen.queryByTestId("program-plan-previous")).toBeNull();
    expect(screen.queryByTestId("program-plan-next")).toBeNull();
    expect(screen.getByTestId("program-plan-week-card-0")).toBeTruthy();
    // D-701 : liste toujours par semaine calendaire — le programme (7 jours glissants) commence un dimanche : semaine 1 partielle.
    expect(screen.getByTestId("program-plan-week-card-13")).toBeTruthy();
    expect(within(screen.getByTestId("program-plan-week-card-0")).getByText("Semaine 1")).toBeTruthy();
    expect(within(screen.getByTestId("program-plan-week-card-0")).getByText("15 sept.")).toBeTruthy();
    expect(within(screen.getByTestId("program-plan-week-card-1")).getByText("16 – 22 sept.")).toBeTruthy();
    // Programme à venir : aucune semaine en cours.
    expect(screen.queryByTestId("program-plan-week-current-0")).toBeNull();
    // Phase unique : intertitre au nom du programme, en majuscules, et sa durée.
    const heading = screen.getByTestId("program-plan-phase-heading-0");
    expect(within(heading).getByText("RÉÉDUCATION GENOU")).toBeTruthy();
    expect(within(heading).getByText("14 semaines")).toBeTruthy();
    // Petites capitales (Hermann, 13/12/2026) : « R » à 16, le reste en capitales à 12,8.
    expect(within(heading).getByText("ÉÉDUCATION GENOU").props.style).toEqual({ fontSize: 12.8 });
    fireEvent.press(view("TABLE"));
    await flush();
    expect(screen.getByTestId("program-plan-table")).toBeTruthy();
    // D-701 : tableau par période ; période personnalisée : « Progression par période ».
    expect(title()).toBe("Progression par période");
    expect(await programs.planView(program.id)).toBe("TABLE");
    // 13 semaines dans une phase : défilement horizontal, colonne des exercices fixe.
    expect(screen.getByTestId("program-plan-table-scroll-0").props.horizontal).toBe(true);
    // Pied « Séances » et « Repos » (le décompte des séances est vérifié par le moteur, planDescription.test.ts).
    expect(screen.getByTestId("program-plan-table-sessions-0")).toBeTruthy();
    expect(screen.getByTestId("program-plan-table-rest-0").props.children).toBe("–");
    first.unmount();
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    expect(view("TABLE").props.accessibilityState).toEqual({ selected: true });
  });

  it("liste et tableau : ni carte de la phase sélectionnée ni liste des routines en fin de vue ; aucune vue n'a plus la liste des routines (Hermann, 13/12/2026)", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    const created = await createRoutineBeforeStart(planning, { ...routineDraft({ startDate: "2030-09-16", repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2030-12-14" } } }), programId: program.id });
    if (created.status !== "SAVED") throw new Error(created.status);
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    fireEvent.press(view("DAY"));
    // D-703 : phases affichées par l'interrupteur « Phases » (la phase 1 est alors sélectionnée).
    openPeriod("program-start-date");
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", true);
    closePeriod();
    expect(screen.getByTestId("program-phase-card")).toBeTruthy();
    expect(screen.queryByTestId("program-plannings")).toBeNull();
    for (const option of ["LIST", "TABLE"] as const) {
      fireEvent.press(view(option));
      expect(screen.queryByTestId("program-phase-card")).toBeNull();
      expect(screen.queryByTestId("program-plannings")).toBeNull();
    }
    fireEvent.press(view("DAY"));
    expect(screen.getByTestId("program-phase-card")).toBeTruthy();
    expect(screen.queryByTestId("program-plannings")).toBeNull();
    // Calendrier (Hermann, 13/12/2026 : « retirer la liste des routines sous la liste des séances »).
    fireEvent.press(view("MONTH"));
    expect(screen.queryByTestId("program-plannings")).toBeNull();
  });

  it("figés après le suivi de la douleur (Hermann, 13/12/2026) : frise au jour et calendrier, tout le plan ; liste, ligne de vue et intertitres ; tableau, ligne de vue seule", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    await programs.setPlanView(program.id, "LIST");
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    const transformOf = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style)?.transform;
    // Avant la mesure du plan : rien n'est figé.
    expect(transformOf("program-plan-title-row")).toBeUndefined();
    fireEvent(screen.getByTestId("program-plan-layer"), "layout", { nativeEvent: { layout: { x: 0, y: 400, width: 354, height: 900 } } });
    await flush();
    expect(screen.getByTestId("program-form").props.scrollEventThrottle).toBe(16);
    // Liste (13 semaines) : ligne de vue figée, plan non figé ; intertitre figé une fois la liste mesurée.
    expect(transformOf("program-plan-title-row")).toHaveLength(1);
    expect(transformOf("program-plan-board")).toBeUndefined();
    // Fond de la page entre la zone de contexte et la ligne figée, et marge figée de 12 dessous (Hermann, 13/12/2026).
    const row = screen.getByTestId("program-plan-title-row");
    expect(StyleSheet.flatten(within(row).getByTestId("program-plan-shield-bottom").props.style)).toMatchObject({ bottom: -12, height: 12, position: "absolute" });
    expect(within(row).getByTestId("program-plan-shield-top")).toBeTruthy();
    fireEvent(screen.getByTestId("program-plan-descriptive"), "layout", { nativeEvent: { layout: { x: 0, y: 44, width: 354, height: 3000 } } });
    fireEvent(screen.getByTestId("program-plan-phase-sticky-0"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 354, height: 29 } } });
    await flush();
    expect(transformOf("program-plan-phase-sticky-0")).toHaveLength(1);
    // Tableau : ligne de vue seule.
    fireEvent.press(view("TABLE"));
    await flush();
    expect(transformOf("program-plan-title-row")).toHaveLength(1);
    expect(transformOf("program-plan-board")).toBeUndefined();
    expect(screen.queryByTestId("program-plan-phase-sticky-0")).toBeNull();
    // Frise au jour et calendrier : tout le plan.
    for (const option of ["DAY", "MONTH"] as const) {
      fireEvent.press(view(option));
      await flush();
      expect(transformOf("program-plan-board")).toHaveLength(1);
      // Au premier plan : la carte du jour du calendrier défile dessous.
      expect(StyleSheet.flatten(screen.getByTestId("program-plan-board").props.style).zIndex).toBe(1);
      expect(transformOf("program-plan-title-row")).toBeUndefined();
      // Marge figée sous le plan (« conserver une marge sous le tableau »).
      expect(StyleSheet.flatten(screen.getByTestId("program-plan-shield-bottom").props.style)).toMatchObject({ bottom: -12, height: 12 });
      expect(within(screen.getByTestId("program-plan-title-row")).queryByTestId("program-plan-shield-bottom")).toBeNull();
    }
  });

  it("programme en cours, liste choisie : repère « Cette semaine » et la page défile jusqu'à la semaine en cours", async () => {
    // 1er août – 30 sept. ; aujourd'hui 10 août (deuxième semaine).
    const program = await createProgram({});
    await programs.setPlanView(program.id, "LIST");
    const scrollTo = jest.spyOn(ScrollView.prototype, "scrollTo").mockImplementation(() => undefined);
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    expect(screen.getByTestId("program-plan-week-current-1")).toBeTruthy();
    expect(within(screen.getByTestId("program-plan-week-card-1")).getByText("Cette semaine")).toBeTruthy();
    // Hermann, 13/12/2026 : pastille « Semaine prochaine » sur la semaine suivante, seule.
    expect(within(screen.getByTestId("program-plan-week-card-2")).getByText("Semaine prochaine")).toBeTruthy();
    expect(screen.getAllByText("Semaine prochaine")).toHaveLength(1);
    expect(screen.queryByTestId("program-plan-week-next-1")).toBeNull();
    fireEvent(screen.getByTestId("program-plan-layer"), "layout", { nativeEvent: { layout: { x: 0, y: 400, width: 354, height: 900 } } });
    fireEvent(screen.getByTestId("program-plan-descriptive"), "layout", { nativeEvent: { layout: { x: 0, y: 44, width: 354, height: 800 } } });
    fireEvent(screen.getByTestId("program-plan-week-card-1"), "layout", { nativeEvent: { layout: { x: 0, y: 250, width: 354, height: 200 } } });
    await flush();
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ y: expect.any(Number), animated: true }));
    const y = (scrollTo.mock.calls.at(-1)![0] as { y: number }).y;
    // Carte sous la ligne de vue et l'intertitre figés (Hermann, 13/12/2026) : 400 (plan) + 44 (vue) + 5 (marge) + 250 (carte)
    // − 29 (intertitre figé) − 44 (ligne de vue figée) − hauteur de la zone de contexte.
    expect(y).toBeLessThanOrEqual(400 + 44 + 5 + 250 - 29 - 44 - 12); // − 12 : marge figée sous la ligne de vue.
    expect(y).toBeGreaterThan(0);
    // Hermann, 13/12/2026 : liste ou tableau choisi au contrôle — la position verticale de la page ne change pas.
    scrollTo.mockClear();
    for (const option of ["TABLE", "DAY", "LIST"] as const) {
      fireEvent.press(view(option));
      await flush();
      if (option !== "DAY") {
        expect(screen.getByTestId(option === "TABLE" ? "program-plan-table" : "program-plan-list")).toBeTruthy();
        fireEvent(screen.getByTestId("program-plan-descriptive"), "layout", { nativeEvent: { layout: { x: 0, y: 44, width: 354, height: 800 } } });
        const anchor = option === "TABLE" ? "program-plan-table-0" : "program-plan-week-card-1";
        fireEvent(screen.getByTestId(anchor), "layout", { nativeEvent: { layout: { x: 0, y: 250, width: 354, height: 200 } } });
        await flush();
      }
    }
    expect(scrollTo).not.toHaveBeenCalled();
    scrollTo.mockRestore();
  });
});

describe("D-633 — écran du programme : suivi de la douleur et date de fin (Hermann, 20/12/2026)", () => {
  it("symbole : jamais sur l'écran du programme ; liste des programmes : en haut à droite de la carte (22, à 12 du bord ; PROG 7f, 24/12/2026) seulement si le suivi est activé, annoncé par VoiceOver", async () => {
    await programs.grantPainConsent();
    const followed = await createProgram({ painTracking: true });
    const plain = await createProgram({ name: "Dos" });
    render(withService(<CatalogueHarness />));
    await flush();
    const symbol = screen.getByTestId(`program-card-${followed.id}-pain`);
    expect(symbol.props.accessibilityLabel).toBe("Suivi de la douleur activé");
    expect(StyleSheet.flatten(screen.getByTestId(`program-card-${followed.id}-pain-icon`).props.style)).toMatchObject({ width: 22, height: 22 });
    expect(StyleSheet.flatten(screen.getByTestId(`program-card-${followed.id}-pain-place`).props.style)).toMatchObject({ position: "absolute", right: 12, top: 10 });
    expect(screen.queryByTestId(`program-card-${plain.id}-pain`)).toBeNull();
    expect(screen.getByTestId(`program-item-${followed.id}-swipe`).props.accessibilityLabel ?? screen.getByTestId(`program-item-${followed.id}-swipe-card`).props.accessibilityLabel).toContain("Suivi de la douleur activé");
    screen.unmount();
    render(withService(<ProgramSheetScreen params={{ programId: followed.id }} />));
    await flush();
    expect(screen.queryAllByTestId(/pain(-symbol)?-icon$/, { includeHiddenElements: true })).toHaveLength(0);
    expect(phrase()).toMatch(/avec suivi de la douleur\.$/);
  });

  it("suivi activé : la phrase se termine par « avec suivi de la douleur » (valeur bleue) qui ouvre la modale des dates ; désactivé dans la modale, la mention disparaît", async () => {
    await programs.grantPainConsent();
    const program = await createProgram({ painTracking: true });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    expect(screen.queryByTestId("program-pain")).toBeNull();
    expect(phrase()).toMatch(/, avec suivi de la douleur\.$/);
    const mention = screen.getByTestId("program-setting-pain");
    expect(StyleSheet.flatten(mention.props.style)).toMatchObject({ color: colors.primary });
    fireEvent.press(mention);
    expect(screen.getByTestId("program-period")).toBeTruthy();
    expect(screen.queryByTestId("program-structure-header-validate")).toBeNull();
    expect(screen.getByTestId("program-pain-switch").props.value).toBe(true);
    fireEvent(screen.getByTestId("program-pain-switch"), "valueChange", false);
    closePeriod();
    expect(screen.queryByTestId("program-setting-pain")).toBeNull();
    expect(phrase()).not.toContain("douleur");
    fireEvent.press(saveButton());
    await flush();
    expect((await programs.getProgram(program.id))?.painTracking).toBe(false);
  });

  it("des repos insérés reportent la fin : cadenas ouvert, grisé, non touchable, message inchangé", async () => {
    const program = await createProgram({ startDate: "2030-09-15", endDate: "2030-12-14" });
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    openStructure();
    await enableRest();
    act(() => segmented("placement").props.onSelectionChange("INSERTED"));
    closeStructure();
    openPeriod("program-start-date");
    const lock = screen.getByTestId("program-end-lock");
    expect(lock.props.accessibilityLabel).toBe("Date de fin libre");
    expect(lock.props.accessibilityState).toMatchObject({ disabled: true });
    expect(lockTint("program-end-lock-open")).toBe(colors.textSecondary);
    fireEvent.press(lock);
    expect(screen.getByTestId("program-end-lock").props.accessibilityLabel).toBe("Date de fin libre");
    expect(screen.getByTestId("program-end-fixed-reason")).toBeTruthy();
  });
});

describe("CE-PRF-01 — Profil › Confidentialité", () => {
  it("symbole du suivi de la douleur juste après le titre de section (22, à 10, décoratif)", async () => {
    render(withService(<PrivacyScreen />));
    await runFocus();
    const symbol = screen.getByTestId("privacy-pain-symbol", { includeHiddenElements: true });
    expect(symbol.props.accessible).toBe(false);
    expect(StyleSheet.flatten(screen.getByTestId("privacy-pain-symbol-icon", { includeHiddenElements: true }).props.style)).toMatchObject({ width: 22, height: 22 });
    const row = screen.getByTestId("privacy-pain-title");
    expect(StyleSheet.flatten(row.props.style)).toMatchObject({ flexDirection: "row", gap: 10 });
    expect(within(row).getByText("Suivi de la douleur")).toBeTruthy();
  });

  it("sans accord : « Non utilisé », sans réglage ; Partage communautaire grisé avec la mention", async () => {
    render(withService(<PrivacyScreen />));
    await runFocus();
    expect(screen.getByTestId("privacy-pain-none")).toBeTruthy();
    expect(screen.queryByText("Retirer mon accord")).toBeNull();
    expect(screen.getByTestId("privacy-community").props.accessibilityState).toEqual({ disabled: true });
    expect(screen.getByText("Disponible avec la gestion des comptes")).toBeTruthy();
    expect(screen.getByText("@hermann — visible par tous")).toBeTruthy();
    expect(screen.getByTestId("profile-tabs-privacy").props.accessibilityState).toMatchObject({ selected: true });
  });

  it("avec accord : date, programmes concernés ; Effacer grisé sans relevé ; Retirer désactive partout", async () => {
    await programs.grantPainConsent();
    const program = await createProgram({ painTracking: true });
    render(withService(<PrivacyScreen />));
    await runFocus();
    expect(screen.getByText("Accordé le 10 août 2030")).toBeTruthy();
    expect(screen.getByText("Utilisé par 1 programme · Rééducation genou")).toBeTruthy();
    expect(screen.getByTestId("privacy-erase").props.accessibilityState).toEqual({ disabled: true });
    // Contre-recette du 23/11/2026 (constat b) : confirmation nommant les programmes concernés ; Annuler ne retire rien.
    fireEvent.press(screen.getByTestId("privacy-withdraw"));
    expect(screen.getByTestId("privacy-withdraw-confirm-card")).toBeTruthy();
    expect(
      screen.getByText(
        "L’information de douleur rapportée avant et après l’exécution d’une séance ne sera plus mesurée ni partagée dans les programmes suivants : Rééducation genou",
      ),
    ).toBeTruthy();
    fireEvent.press(screen.getByTestId("privacy-withdraw-confirm-cancel"));
    await flush();
    expect(screen.queryByTestId("privacy-withdraw-confirm-card")).toBeNull();
    expect(await programs.painConsentAt()).not.toBeNull();
    expect((await programs.getProgram(program.id))?.painTracking).toBe(true);
    fireEvent.press(screen.getByTestId("privacy-withdraw"));
    fireEvent.press(screen.getByTestId("privacy-withdraw-confirm-confirm"));
    await flush();
    await waitFor(() => expect(screen.getByTestId("privacy-pain-none")).toBeTruthy());
    expect(await programs.painConsentAt()).toBeNull();
    expect((await programs.getProgram(program.id))?.painTracking).toBe(false);
  });

  it("avec accord sans programme concerné : « Retirer mon accord » agit sans confirmation (question ouverte)", async () => {
    await programs.grantPainConsent();
    render(withService(<PrivacyScreen />));
    await runFocus();
    expect(screen.getByText("Utilisé par aucun programme")).toBeTruthy();
    fireEvent.press(screen.getByTestId("privacy-withdraw"));
    expect(screen.queryByTestId("privacy-withdraw-confirm-card")).toBeNull();
    await flush();
    await waitFor(() => expect(screen.getByTestId("privacy-pain-none")).toBeTruthy());
    expect(await programs.painConsentAt()).toBeNull();
  });
});

/** Recette du 25/12/2026 (Paliers, rattachement, défilement de l'écran du programme). */
describe("recette du 25/12/2026 — écran du programme", () => {
  const withLevels = () => {
    const levels = new RoutineLevelService({
      levels: new SqliteRoutineLevelRepository(database),
      transaction: sqliteLevelTransaction(database),
      routine: (routineId) => planning.getRoutine(routineId),
      calendarVersions: (programId) => new SqliteProgramRepository(database).calendarVersions(programId),
      occurrenceExecutions: async () => [],
    });
    programs = new ProgramService({ transaction: sqliteProgramTransaction(database), repository: new SqliteProgramRepository(database), planning, levels, newId: () => `p-${++ids}`, now: () => NOW });
    return levels;
  };

  // M (Hermann : « Rattacher une routine […] : pas de paliers sur la frise, 2 paliers déjà existants affichés dans le cadre de la routine ») :
  // la frise projette aussi les paliers d'une routine rattachée dans la modale, lue telle qu'elle sera (dans ce programme).
  it("M : routine rattachée dans la modale — ses paliers sont projetés sur la frise, routine lue dans ce programme ; rien n'est écrit", async () => {
    const levels = withLevels();
    const requests: relay.ProgramSheetRequest[] = [];
    const spy = jest.spyOn(relay, "requestProgramSheet").mockImplementation((request) => {
      requests.push(request);
    });
    const program = await createProgram();
    const free = await createRoutineBeforeStart(planning, routineDraft({ name: "Hanche" }));
    if (free.status !== "SAVED") throw new Error("routine");
    const routineId = free.routine.id;
    const level = (position: number) => ({ id: `l${position}`, routineId, position, name: null, passValue: position === 1 ? 0 : 3, passUnit: "DAY" as const });
    await levels.saveMatrix(routineId, { levels: [level(1), level(2)], parameters: [], values: new Map(), nature: "DURATION" }, "2030-08-10T10:00:00.000Z");
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    openMenu();
    fireEvent.press(screen.getByTestId("program-attach"));
    const request = requests[0];
    if (request?.kind !== "attach") throw new Error("attach");
    act(() => request.onAttach([{ routine: free.routine, period: request.period }]));
    await flush();
    // Refonte A : paliers projetés par le brouillon du programme (routine rattachée dans la transaction), lus par la frise.
    await flush();
    const planStarts = (screen.UNSAFE_getByType(ProgramPlan).props as { levelStarts: ReadonlyMap<string, readonly unknown[]> }).levelStarts;
    expect(planStarts.get(routineId)?.length ?? 0).toBeGreaterThan(0);
    expect((await planning.getRoutine(routineId))?.programId ?? null).toBeNull();
    spy.mockRestore();
  });

  // M (Hermann : « Oui, la croix d'un programme doit annuler tout ce qui a été fait depuis l'ouverture du programme »).
  it("M : paliers d'une routine rattachée dans la modale modifiés depuis là — « Enregistrer » actif ; « Abandonner » : ni le rattachement ni le palier ne restent (D-716, 26/12/2026)", async () => {
    const levels = withLevels();
    const requests: relay.ProgramSheetRequest[] = [];
    const spy = jest.spyOn(relay, "requestProgramSheet").mockImplementation((request) => {
      requests.push(request);
    });
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const program = await createProgram();
    const free = await createRoutineBeforeStart(planning, routineDraft({ name: "Hanche" }));
    if (free.status !== "SAVED") throw new Error("routine");
    const routineId = free.routine.id;
    const level = (position: number) => ({ id: `l${position}`, routineId, position, name: null, passValue: null, passUnit: null });
    await levels.saveMatrix(routineId, { levels: [level(1)], parameters: [], values: new Map(), nature: "MANUAL" }, "2030-08-10T10:00:00.000Z");
    const view = render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    openMenu();
    fireEvent.press(screen.getByTestId("program-attach"));
    const request = requests[0];
    if (request?.kind !== "attach") throw new Error("attach");
    act(() => request.onAttach([{ routine: free.routine, period: request.period }]));
    await flush();
    // Routine > Paliers : un palier ajouté, validé (Paliers puis planification), retour au programme. D-716 : rien n'est écrit.
    openRoutineCard(routineId);
    fireEvent.press(screen.getByTestId("program-routine-card-planning")); // D-727 : la ligne Planification ouvre la planification.
    await validateFromPlanning(routineId, { ...routineDraft({ name: "Hanche" }), startDate: free.routine.startDate, entries: free.routine.entries }, { levels: [level(1), level(2)], parameters: [], values: new Map(), nature: "MANUAL" });
    await runFocus();
    expect((await new SqliteRoutineLevelRepository(database).load(routineId)).levels).toHaveLength(1);
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
    fireEvent.press(screen.getByLabelText("Fermer sans enregistrer"));
    const [title, message, buttons] = alertSpy.mock.calls[alertSpy.mock.calls.length - 1] as [string, string, { text: string; onPress?: () => void }[]];
    expect([title, message]).toEqual(["Modifications non enregistrées", "Confirmer rétablit le programme, ses routines et leurs paliers tels qu’ils étaient à l’ouverture."]); // D-716 (26/12/2026). [« Annuler les modifications ? » — remplacé.]
    act(() => buttons[0]!.onPress?.());
    view.unmount();
    await flush();
    expect((await new SqliteRoutineLevelRepository(database).load(routineId)).levels).toHaveLength(1);
    expect((await planning.getRoutine(routineId))?.programId ?? null).toBeNull();
    alertSpy.mockRestore();
    spy.mockRestore();
  });

  // D-716, complément du 26/12/2026 (constat de Hermann : routine existante ajoutée → « Enregistrer » apparaît ; palier modifié, Paliers
  // puis planification validés → il disparaissait).
  it("D-716 : routine existante rattachée, palier modifié, Paliers puis planification validés — « Enregistrer » reste affiché ; l'enregistrement écrit le rattachement et le palier", async () => {
    const levels = withLevels();
    const requests: relay.ProgramSheetRequest[] = [];
    const spy = jest.spyOn(relay, "requestProgramSheet").mockImplementation((request) => {
      requests.push(request);
    });
    const program = await createProgram();
    const free = await createRoutineBeforeStart(planning, routineDraft({ name: "Hanche" }));
    if (free.status !== "SAVED") throw new Error("routine");
    const routineId = free.routine.id;
    const level = (position: number) => ({ id: `l${position}`, routineId, position, name: null, passValue: null, passUnit: null });
    await levels.saveMatrix(routineId, { levels: [level(1)], parameters: [], values: new Map(), nature: "MANUAL" }, "2030-08-10T10:00:00.000Z");
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: true });
    openMenu();
    fireEvent.press(screen.getByTestId("program-attach"));
    const request = requests[0];
    if (request?.kind !== "attach") throw new Error("attach");
    act(() => request.onAttach([{ routine: free.routine, period: request.period }]));
    await flush();
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
    openRoutineCard(routineId);
    fireEvent.press(screen.getByTestId("program-routine-card-planning")); // D-727 : la ligne Planification ouvre la planification.
    await validateFromPlanning(routineId, { ...routineDraft({ name: "Hanche" }), startDate: free.routine.startDate, entries: free.routine.entries }, { levels: [level(1), level(2)], parameters: [], values: new Map(), nature: "MANUAL" });
    await runFocus();
    await flush();
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
    expect((await planning.getRoutine(routineId))?.programId ?? null).toBeNull();
    fireEvent.press(saveButton());
    await flush();
    await flush();
    expect((await planning.getRoutine(routineId))?.programId).toBe(program.id);
    expect((await new SqliteRoutineLevelRepository(database).load(routineId)).levels).toHaveLength(2);
    spy.mockRestore();
  });

  // L (Hermann : « Le contenu de l'écran ne doit pas défiler si tout le contenu tient sur l'écran »).
  it("L : tout le contenu tient dans la hauteur visible — ni défilement ni rebond ; contenu plus haut — défilement rétabli", async () => {
    const program = await createProgram();
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    const form = () => screen.getByTestId("program-form");
    act(() => fireEvent(form(), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 402, height: 700 } } }));
    act(() => fireEvent(screen.getByTestId("program-form-end", { includeHiddenElements: true }), "layout", { nativeEvent: { layout: { x: 0, y: 420, width: 370, height: 0 } } }));
    expect(form().props.scrollEnabled).toBe(false);
    expect(form().props.bounces).toBe(false);
    act(() => fireEvent(screen.getByTestId("program-form-end", { includeHiddenElements: true }), "layout", { nativeEvent: { layout: { x: 0, y: 1200, width: 370, height: 0 } } }));
    expect(form().props.scrollEnabled).toBe(true);
    // Régression du 01/01/2027 : « Enregistrer » masqué, contenu qui finit sous la zone basse (dégradé toujours posé) — pas visible,
    // donc défilement jusqu'au plan figé (hauteur minimale), puis sous la frise.
    expect(screen.queryByTestId("program-save")?.props.accessibilityState?.disabled ?? true).toBe(true);
    act(() => fireEvent(screen.getByTestId("program-form-end", { includeHiddenElements: true }), "layout", { nativeEvent: { layout: { x: 0, y: 690, width: 370, height: 0 } } }));
    expect(form().props.scrollEnabled).toBe(true);
    const layer = screen.queryByTestId("program-plan-layer");
    if (layer !== null) {
      act(() => fireEvent(layer, "layout", { nativeEvent: { layout: { x: 0, y: 300, width: 370, height: 300 } } }));
      expect(StyleSheet.flatten(form().props.contentContainerStyle).minHeight).toBeGreaterThan(700);
    }
  });

  // L (classe D) : sous une feuille (Planifier, Paliers), le clavier de la feuille ne fait plus défiler la page du programme.
  it("L : réserve au clavier de la page seulement au premier plan (feuille posée dessus : aucune)", async () => {
    const program = await createProgram();
    render(withService(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    expect(screen.getByTestId("program-form").props.automaticallyAdjustKeyboardInsets).toBe(true);
    const cleanups: (() => void)[] = [];
    await act(async () => {
      for (const effect of focusEffects.splice(0)) {
        const cleanup = effect();
        if (typeof cleanup === "function") cleanups.push(cleanup);
      }
    });
    act(() => cleanups.forEach((cleanup) => cleanup()));
    expect(screen.getByTestId("program-form").props.automaticallyAdjustKeyboardInsets).toBe(false);
  });
});

/**
 * Recette du 26/12/2026 (frise pause, Hermann : « si on change la semaine allégée en mode Aucune séance, les séances restent affichées.
 * Si j'enregistre le programme et que je l'ouvre, les séances en trop ont disparu de la frise ») : la frise du brouillon montre la
 * routine telle qu'elle sera (D-716 ; D-711 : Pause — aucun créneau pendant une phase allégée).
 */
describe("recette du 26/12/2026 — frise du brouillon, semaines allégées « Aucune séance »", () => {
  const phases = [
    { id: "ph-c1", periods: 1, name: "Charge 1", cycle: "LOAD" as const },
    { id: "ph-a1", periods: 1, name: "Allégée 1", cycle: "DELOAD" as const },
    { id: "ph-c2", periods: 1, name: "Charge 2", cycle: "LOAD" as const },
    { id: "ph-a2", periods: 1, name: "Allégée 2", cycle: "DELOAD" as const },
  ];
  const daily = { unit: "DAY" as const, every: 1, weekdays: [], end: { kind: "UNTIL" as const, date: "2030-09-08" } };
  const dot = (routineId: string, date: string) => screen.queryByTestId(`program-plan-occurrence-${routineId}-${date}`);
  // Créneaux affichés seulement pour une séance active du catalogue (projections) : séance réelle et service des séances.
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
  const withSessions = (children: React.ReactNode) => (
    <SessionServiceContext.Provider value={new SessionService(new SqliteSessionRepository(database, () => `uuid-${++ids}`))}>{withService(children)}</SessionServiceContext.Provider>
  );
  const courseEntries = async () => {
    await database.runAsync(
      `INSERT INTO movements (id, name, normalized_name, description, category_id, next_phase_id, created_at, updated_at)
       VALUES ('mv-squat', 'Squat', 'squat', NULL, 'cardio', 1, '2026-10-28T08:00:00.000Z', '2026-10-28T08:00:00.000Z')`,
    );
    await database.runAsync("INSERT INTO movement_body_zones (movement_id, body_zone_id) VALUES ('mv-squat', 'dos')");
    const session = await new SqliteSessionRepository(database, () => `uuid-${++ids}`).createStructured(input("Course"));
    return [{ id: `e-${++ids}`, sessionId: session.id, frequency: EVERY_TIME }];
  };

  it("routine existante rattachée dans le brouillon, puis « Aucune séance » : plus de créneau sur les semaines allégées", async () => {
    const requests: relay.ProgramSheetRequest[] = [];
    const spy = jest.spyOn(relay, "requestProgramSheet").mockImplementation((request) => {
      requests.push(request);
    });
    const program = await programWithPhases({ startDate: "2030-08-12", endDate: "2030-09-08" }, phases);
    const free = await createRoutineBeforeStart(planning, routineDraft({ name: "Course", startDate: "2030-08-12", repetition: daily, entries: await courseEntries() }));
    if (free.status !== "SAVED") throw new Error(free.status);
    render(withSessions(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    openMenu();
    fireEvent.press(screen.getByTestId("program-attach"));
    const request = requests[0];
    if (request?.kind !== "attach") throw new Error("attach");
    act(() => request.onAttach([{ routine: free.routine, period: request.period }]));
    await flush();
    fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
    await flush();
    openRoutineCard(free.routine.id);
    fireEvent.press(screen.getByTestId("program-routine-card-planning")); // D-727 : la ligne Planification ouvre la planification.
    const opened = takeRoutineOpening(free.routine.id)?.routine;
    if (opened === undefined) throw new Error("ouverture");
    await validateFromPlanning(free.routine.id, { ...routineDraft({ name: "Course", startDate: opened.startDate, repetition: opened.repetition }), entries: free.routine.entries, programId: program.id, deload: [{ from: "2030-08-10", mode: "PAUSE" }] });
    await runFocus();
    expect(dot(free.routine.id, "2030-08-13")).toBeTruthy();
    expect(dot(free.routine.id, "2030-08-20")).toBeNull();
    expect(dot(free.routine.id, "2030-08-27")).toBeTruthy();
    expect(dot(free.routine.id, "2030-09-03")).toBeNull();
    spy.mockRestore();
  });

  it("routine déjà rattachée passée à « Aucune séance » dans le brouillon : plus de créneau sur les semaines allégées", async () => {
    const program = await programWithPhases({ startDate: "2030-08-12", endDate: "2030-09-08" }, phases);
    const own = await createRoutineBeforeStart(planning, { ...routineDraft({ name: "Course", startDate: "2030-08-12", repetition: daily, entries: await courseEntries() }), programId: program.id, deload: [{ from: "2030-08-10", mode: 50 }] });
    if (own.status !== "SAVED") throw new Error(own.status);
    render(withSessions(<ProgramSheetScreen params={{ programId: program.id }} />));
    await flush();
    await runFocus();
    fireEvent.press(screen.getByTestId("program-plan-view-DAY"));
    await flush();
    expect(dot(own.routine.id, "2030-08-20")).toBeTruthy();
    openRoutineCard(own.routine.id);
    fireEvent.press(screen.getByTestId("program-routine-card-planning")); // D-727 : la ligne Planification ouvre la planification.
    await validateFromPlanning(own.routine.id, { ...routineDraft({ name: "Course", startDate: "2030-08-12", repetition: daily }), entries: own.routine.entries, programId: program.id, deload: [{ from: "2030-08-10", mode: "PAUSE" }] });
    await runFocus();
    expect(dot(own.routine.id, "2030-08-13")).toBeTruthy();
    expect(dot(own.routine.id, "2030-08-20")).toBeNull();
    expect(dot(own.routine.id, "2030-09-03")).toBeNull();
  });
});
