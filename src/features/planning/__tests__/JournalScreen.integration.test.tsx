import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { takeRoutineOpening } from "@/features/planning/routineOpeningRelay";
import { listFadeKey } from "@/test-utils/listFade";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { StyleSheet, View } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import type { OccurrenceExecution } from "@/domain/planning/occurrenceExecutions";
import * as filterSheetRelay from "@/features/activities/filterSheetRelay";
import type { StructuredSessionInput } from "@/domain/sessions/structuredInput";
import { JournalScreen } from "@/features/planning/JournalScreen";
import { postPlanningNotice, removedSlotsNotice, takePlanningNotice } from "@/features/planning/planningNotice";
import { PlanningService } from "@/features/planning/PlanningService";
import { createRoutineBeforeStart } from "@/features/planning/testing/createRoutineBeforeStart";
import { PlanningServiceContext } from "@/features/planning/PlanningServiceContext";
import type { Program } from "@/domain/programs/Program";
import type { ProgramService } from "@/features/programs/ProgramService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { expectSwipeRevealRule } from "@/shared/gestures/testing/fireSwipeReveal";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { strings } from "@/shared/i18n";

/**
 * Journal des routines (D-535, DSF Journal) sur SQLite réelle : une carte par routine, ordre, compteurs, déployé,
 * crayon, recherche, onglets. Jest n'exerce pas la mise en page : vérification sur iPhone nécessaire.
 */

const mockPush = jest.fn();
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
    useRouter: () => ({ push: mockPush, back: jest.fn(), setParams: jest.fn() }),
    useLocalSearchParams: () => ({}),
  };
});

let database: NodeSqliteDatabase;
let planning: PlanningService;
let sessions: SqliteSessionRepository;
let ids = 0;
let clock = 0;
/** Exécutions liées aux occurrences (D-536 : une occurrence liée est commencée). */
let linked: OccurrenceExecution[] = [];
const onChangeView = jest.fn();

beforeEach(async () => {
  mockPush.mockClear();
  onChangeView.mockClear();
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  await database.runAsync(
    `INSERT INTO movements (id, name, normalized_name, description, category_id, next_phase_id, created_at, updated_at)
     VALUES ('mv-squat', 'Squat', 'squat', NULL, 'cardio', 1, '2026-10-28T08:00:00.000Z', '2026-10-28T08:00:00.000Z')`,
  );
  await database.runAsync("INSERT INTO movement_body_zones (movement_id, body_zone_id) VALUES ('mv-squat', 'dos')");
  sessions = new SqliteSessionRepository(database);
  clock = 0;
  linked = [];
  // Horloge du service : chaque écriture est postérieure à la précédente (dates de création distinctes).
  planning = new PlanningService({
    repository: new SqliteRoutineRepository(database),
    newId: () => `routine-${++ids}`,
    now: () => new Date(Date.UTC(2026, 10, 1 + clock++, 9, 0)),
    occurrenceExecutions: () => Promise.resolve(linked),
  });
});

afterEach(() => {
  database.close();
  jest.restoreAllMocks();
});

const input = (name: string, movementId = "mv-squat"): StructuredSessionInput => ({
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
          exercises: [
            { id: `${name}-0`, type: "EXERCISE" as const, executionParameters: durationParameters(30), postActivityRecoverySeconds: 0, sourceMovementId: movementId },
          ],
        },
      },
    ],
    stopPoints: [],
  },
});

async function flush() {
  await act(async () => {
    for (let index = 0; index < 20; index += 1) await new Promise((resolve) => setImmediate(resolve));
  });
}

async function renderJournal(programs: ProgramService | null = null, referentialDouble: object = { listCategories: jest.fn(async () => []) }) {
  const referentials = referentialDouble as unknown as ReferentialService;
  render(
    <TestSafeAreaProvider>
      <SessionServiceContext.Provider value={new SessionService(sessions)}>
        <ReferentialServiceContext.Provider value={referentials}>
          <ProgramServiceContext.Provider value={programs}>
            <PlanningServiceContext.Provider value={planning}>
              <JournalScreen onChangeView={onChangeView} />
            </PlanningServiceContext.Provider>
          </ProgramServiceContext.Provider>
        </ReferentialServiceContext.Provider>
      </SessionServiceContext.Provider>
    </TestSafeAreaProvider>,
  );
  await act(async () => {
    focusEffectHarness.effect?.();
  });
  await flush();
}

const plan = async (draft: Partial<RoutineDraft> & Pick<RoutineDraft, "entries" | "name">) => {
  const full = { startDate: "2030-08-05", time: "08:00", repetition: null, ...draft };
  const result = await (full.startDate < "2030-01-01" ? createRoutineBeforeStart(planning, full) : planning.createRoutine(full));
  if (result.status !== "SAVED") throw new Error(result.status);
  return result.routine;
};
const entry = (sessionId: string, id = `entry-${sessionId}`) => ({ id, sessionId, frequency: EVERY_TIME });
const cards = () => screen.queryAllByTestId(/^journal-card-[^-]+-\d+$/).map((node) => node.props.testID as string);
/** D-725 : ouvre le panneau d'une pastille (mise en page de la pastille, puis appui ; mesure de la rangée simulée). */
function openPill(key: string) {
  jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation((...args: unknown[]) => {
    (args[0] as (x: number, y: number, width: number, height: number) => void)(16, 200, 343, 44);
  });
  fireEvent(screen.getByTestId(`journal-dimension-filters-pill-${key}-slot`), "layout", { nativeEvent: { layout: { x: 36, y: 0, width: 80, height: 34 } } });
  fireEvent.press(screen.getByTestId(`journal-dimension-filters-pill-${key}-open`));
}
const pillOrder = () =>
  screen.queryAllByTestId(/^journal-dimension-filters-pill-[a-zA-Z]+$/).map((node) => String(node.props.testID).replace("journal-dimension-filters-pill-", ""));
const text = (testID: string) => {
  const children = screen.getByTestId(testID).props.children as unknown;
  return Array.isArray(children) ? children.join("") : String(children);
};

describe("Journal des routines (D-535)", () => {
  it("une carte par routine — une routine à deux séances donne une seule carte ; plus récente en haut ; aucun bouton d'action", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    const first = await plan({ name: "Matin", entries: [entry(a.id)] });
    const second = await plan({ name: "Genou", entries: [entry(a.id, "x1"), entry(b.id, "x2")] });
    await renderJournal();
    expect(cards()).toEqual([`journal-card-${second.id}`, `journal-card-${first.id}`]);
    expect(text(`journal-card-${second.id}-name`)).toBe("Genou");
    // D-695 (14/12/2026) : ligne 2 = exercices (de toutes les séances, sans doublon), ligne 3 = fréquence, plus de « N créneaux »
    // ni de pastille du programme ; routines non rattachées dans le groupe « Sans programme ». [13/12/2026 : pastille « Sans
    // programme » sur la carte — remplacé. r20-j-deploye : créneaux à venir — remplacé.] Repère « P » d'un parcours (constat A).
    expect(screen.queryByTestId(`journal-card-${second.id}-slots`)).toBeNull();
    expect(text(`journal-card-${second.id}-exercises-label`)).toBe("Squat");
    expect(screen.queryByTestId(`journal-card-${second.id}-program-label`)).toBeNull();
    expect(screen.getByTestId("journal-group-no-program-name").props.accessibilityLabel).toBe("Sans programme");
    expect(screen.queryByTestId("journal-group-no-program-dot")).toBeNull();
    expect(screen.queryByTestId("journal-group-no-program-dates")).toBeNull();
    expect(text(`journal-card-${second.id}-repetition`)).toBe("Une seule fois");
    expect(screen.getByTestId(`journal-card-${second.id}-parcours`)).toBeTruthy();
    expect(screen.queryByTestId(`journal-card-${first.id}-parcours`)).toBeNull();
    // Recette du 20/11/2026 : « P » après le nom, cercle affiné (1), comme l'Agenda.
    const titleLine = screen.getByTestId(`journal-card-${second.id}-name`).parent!.parent!;
    const order = titleLine.findAll((node) => typeof node.type === "string" && /-(name|parcours)$/.test(String(node.props.testID ?? ""))).map((node) => String(node.props.testID).replace(/^.*-/, ""));
    expect(order.indexOf("name")).toBeLessThan(order.indexOf("parcours"));
    expect(StyleSheet.flatten(screen.getByTestId(`journal-card-${second.id}-parcours`).props.style).borderWidth).toBe(1);
    // D-695 : date de début et « au » + date de fin (année d'une autre année que l'année en cours). [Date de création et année
    // — remplacé.]
    expect(text(`journal-card-${second.id}-date`)).toBe("5 août");
    expect(screen.getByTestId(`journal-card-${second.id}-end`)).toHaveTextContent("au 5 août");
    expect(screen.queryByTestId(`journal-card-${second.id}-year`)).toBeNull();
    expect(screen.queryByText("Démarrer")).toBeNull();
    expect(screen.queryByText("Terminer")).toBeNull();
    // D-695 : tri par date de début — une date de début plus récente passe en tête. [Création / modification — remplacé.]
    await planning.updateRoutine(first.id, { name: "Matin", startDate: "2030-08-12", time: "09:00", repetition: null, entries: [entry(a.id)] });
    await act(async () => {
      focusEffectHarness.effect?.();
    });
    await flush();
    expect(cards()[0]).toBe(`journal-card-${first.id}`);
  });

  it("D-695 (14/12/2026) : groupes par programme — date de début la plus récente d'abord, « Sans programme » en dernier, groupe vide absent ; en-têtes", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const programs = new SqliteProgramRepository(database);
    const program = (id: string, name: string, startDate: string, endDate: string, phaseTheme: Program["phaseTheme"] = "OCEAN"): Program => ({
      id,
      name,
      objective: null,
      startDate,
      endDate,
      endFixed: false,
      painTracking: false,
      phaseTheme,
      durationUnit: null,
      terminatedAt: null,
      createdAt: "2026-10-01T08:00:00.000Z",
      updatedAt: "2026-10-01T08:00:00.000Z",
    });
    await programs.save(program("p-old", "Rééducation genou", "2030-07-01", "2030-09-30", "ARDOISE"));
    await programs.save(program("p-new", "Préparation trail", "2030-08-01", "2030-10-31"));
    await programs.save(program("p-empty", "Vide", "2030-09-01", "2030-12-31"));
    const free = await plan({ name: "Libre", startDate: "2030-08-20", entries: [entry(a.id, "g1")] });
    const oldEarly = await plan({ name: "Ancien tôt", startDate: "2030-08-05", programId: "p-old", entries: [entry(a.id, "g2")] });
    const oldLate = await plan({ name: "Ancien tard", startDate: "2030-08-19", programId: "p-old", entries: [entry(a.id, "g3")] });
    const recent = await plan({ name: "Récent", startDate: "2030-08-06", programId: "p-new", entries: [entry(a.id, "g4")] });
    await renderJournal({ listPrograms: () => programs.list() } as unknown as ProgramService);
    // Ordre de la liste : en-têtes et cartes.
    const order = screen
      .queryAllByTestId(/^(journal-group-[^-]+(-[^-]+)?|journal-card-[^-]+-\d+)$/)
      .map((node) => String(node.props.testID))
      .filter((id) => /^journal-group-(p-[a-z]+|no-program)$/.test(id) || /^journal-card-[^-]+-\d+$/.test(id));
    expect(order).toEqual([
      "journal-group-p-new",
      `journal-card-${recent.id}`,
      "journal-group-p-old",
      `journal-card-${oldLate.id}`,
      `journal-card-${oldEarly.id}`,
      "journal-group-no-program",
      `journal-card-${free.id}`,
    ]);
    // Un groupe vide n'est pas affiché.
    expect(screen.queryByTestId("journal-group-p-empty")).toBeNull();
    // D-638 (14/12/2026) : bande pleine largeur de 42, couleur 1 du thème en aplat ; barres de 6 à la teinte foncée (saturation ≥ 60 %,
    // luminosité 28 %) ; plus de pastille. Océan : #D3E6F5 / #1A4D74 (exemple du DSF) ; Ardoise (thème pâle et gris) : #EEF0F3 / #1D3F72.
    const flat = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style);
    expect(flat("journal-group-p-new")).toMatchObject({ height: 42, backgroundColor: "#D3E6F5" });
    expect(flat("journal-group-p-new").borderRadius).toBeUndefined();
    expect(flat("journal-group-p-new").borderWidth).toBeUndefined();
    expect(flat("journal-group-p-new-bar-left")).toMatchObject({ position: "absolute", left: 0, width: 6, backgroundColor: "#1A4D74" });
    expect(flat("journal-group-p-new-bar-right")).toMatchObject({ right: 0, width: 6, backgroundColor: "#1A4D74" });
    expect(flat("journal-group-p-old")).toMatchObject({ backgroundColor: "#EEF0F3" });
    expect(flat("journal-group-p-old-bar-left")).toMatchObject({ backgroundColor: "#1D3F72" });
    expect(screen.queryByTestId("journal-group-p-new-dot")).toBeNull();
    // « Sans programme » : bande argent (dégradé), barres argent foncé (dégradé), sans aplat.
    expect(flat("journal-group-no-program").backgroundColor).toBeUndefined();
    expect(screen.getByTestId("journal-group-no-program-silver")).toBeTruthy();
    expect(flat("journal-group-no-program-bar-left").backgroundColor).toBeUndefined();
    expect(screen.getByTestId("journal-group-no-program-bar-left-silver")).toBeTruthy();
    // Nom en petites capitales imitées : majuscules, initiales en 15, le reste en 12, Semi Bold, +6 % ; dates (12 gris) à droite.
    const title = screen.getByTestId("journal-group-p-new-name");
    expect(title.props.accessibilityLabel).toBe("Préparation trail");
    expect(StyleSheet.flatten(title.props.style)).toMatchObject({ fontSize: 12, fontFamily: "Inter_600SemiBold", letterSpacing: 0.72 });
    expect(screen.getAllByTestId("journal-group-p-new-name-initial").map((node) => [String(node.props.children), StyleSheet.flatten(node.props.style).fontSize])).toEqual([["P", 15], ["T", 15]]);
    expect(text("journal-group-p-new-dates")).toBe("1er août – 31 oct.");
    expect(StyleSheet.flatten(screen.getByTestId("journal-group-p-new-dates").props.style).fontSize).toBe(12);
    // Écarts (recette du 14/12/2026 après D-638) : 12 au-dessus de la première bande, 20 au-dessus des suivantes, 12 au-dessous ;
    // cartes de 86 (3 + 80 + 3), 6 entre deux cadres (recette du 14/12/2026, 15 h 40). [1 + 84 + 1 ; 28 et 3 + 84 + 3 — remplacés.]
    expect(flat("journal-group-p-new-block")).toMatchObject({ paddingTop: 12, paddingBottom: 12 });
    expect(flat("journal-group-p-old-block")).toMatchObject({ paddingTop: 20, paddingBottom: 12 });
    expect(flat("journal-group-no-program-block")).toMatchObject({ paddingTop: 20, paddingBottom: 12 });
    expect(flat(`journal-item-${oldLate.id}`)).toMatchObject({ paddingTop: 3, paddingBottom: 3 });
    expect(flat(`journal-card-${oldLate.id}`).minHeight).toBe(80);
    // Cartes en verre ; traits à la teinte foncée du programme (argent foncé sans programme).
    expect(screen.getByTestId(`journal-card-${oldLate.id}-glass-frame`)).toBeTruthy();
    // Verre posé sur un fond plein : les actions glissées ne transparaissent pas (recette du 14/12/2026).
    expect(flat(`journal-card-${oldLate.id}`).backgroundColor).toBe("#FFFFFF");
    expect(flat(`journal-card-${oldLate.id}-accent-left`)).toMatchObject({ backgroundColor: "#1D3F72" });
    expect(flat(`journal-card-${recent.id}-accent-right`)).toMatchObject({ backgroundColor: "#1A4D74" });
    expect(screen.getByTestId(`journal-card-${free.id}-accent-left-silver`)).toBeTruthy();
    // Recherche inchangée : un groupe sans routine retenue disparaît.
    const opened = listFadeKey("journal-list-fade");
    fireEvent.changeText(screen.getByTestId("journal-search"), "Récent");
    expect(screen.getByTestId("journal-group-p-new")).toBeTruthy();
    expect(screen.queryByTestId("journal-group-p-old")).toBeNull();
    expect(screen.queryByTestId("journal-group-no-program")).toBeNull();
    // Décision de Hermann du 28/12/2026 (« La liste se mets à jour sans fondu pendant la frappe, le cartes disparaissent;, et les autres
    // remontent ») : la recherche ne change pas la clé du fondu ; les cartes sont animées une par une. [Fondu commun — remplacé.]
    expect(listFadeKey("journal-list-fade")).toBe(opened);
  });

  it("suivi de la douleur (Hermann, 20/12/2026) : symbole après le nom du programme dans l'en-tête de groupe (20, à 8), seulement si suivi ; dates toujours à droite", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const programs = new SqliteProgramRepository(database);
    const base = { objective: null, endFixed: false, phaseTheme: "OCEAN" as const, durationUnit: null, terminatedAt: null, createdAt: "2026-10-01T08:00:00.000Z", updatedAt: "2026-10-01T08:00:00.000Z" };
    await programs.save({ ...base, id: "p-pain", name: "Genou", startDate: "2030-08-01", endDate: "2030-10-31", painTracking: true } as Program);
    await programs.save({ ...base, id: "p-free", name: "Dos", startDate: "2030-07-01", endDate: "2030-09-30", painTracking: false } as Program);
    await plan({ name: "R1", startDate: "2030-08-05", programId: "p-pain", entries: [entry(a.id, "g1")] });
    await plan({ name: "R2", startDate: "2030-08-06", programId: "p-pain", entries: [entry(a.id, "g2")] });
    await plan({ name: "R3", startDate: "2030-08-07", programId: "p-free", entries: [entry(a.id, "g3")] });
    await renderJournal({ listPrograms: () => programs.list() } as unknown as ProgramService);
    const symbol = screen.getByTestId("journal-group-p-pain-pain");
    expect(symbol.props.accessibilityLabel).toBe("Suivi de la douleur activé");
    expect(StyleSheet.flatten(screen.getByTestId("journal-group-p-pain-pain-icon").props.style)).toMatchObject({ width: 20, height: 20 });
    expect(screen.getAllByTestId(/-pain-icon$/)).toHaveLength(1);
    expect(screen.queryByTestId("journal-group-p-free-pain")).toBeNull();
    expect(StyleSheet.flatten(screen.getByTestId("journal-group-p-pain").props.style)).toMatchObject({ flexDirection: "row", justifyContent: "space-between" });
    const program = screen.getByTestId("journal-group-p-pain-program");
    expect(StyleSheet.flatten(program.props.style)).toMatchObject({ flexDirection: "row", gap: 8 });
    expect(within(program).getByTestId("journal-group-p-pain-pain")).toBeTruthy();
    expect(within(program).queryByTestId("journal-group-p-pain-dates")).toBeNull();
  });

  it("D-695 : barre d'avancement — vide sans créneau complété ; créneau complété (Exécution liée) → remplie", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const routine = await plan({
      name: "Matin",
      repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "FOR", count: 4 } },
      entries: [entry(a.id)],
    });
    await renderJournal();
    const fill = () => StyleSheet.flatten(screen.getByTestId(`journal-card-${routine.id}-progress-fill`).props.style).width;
    expect(fill()).toBe("0%");
    expect(text(`journal-card-${routine.id}-repetition`)).toBe("1 fois par semaine");
    linked = [
      { routineId: routine.id, occurrenceKey: "2030-08-05T08:00", rank: 1, executionId: "x1", sessionId: a.id, startedAt: "2030-08-05T08:01:00.000Z", businessStatus: "COMPLETED" },
      { routineId: routine.id, occurrenceKey: "2030-08-12T08:00", rank: 1, executionId: "x2", sessionId: a.id, startedAt: "2030-08-12T08:01:00.000Z", businessStatus: "PARTIAL" },
    ];
    await act(async () => {
      focusEffectHarness.effect?.();
    });
    await flush();
    // 1 complété sur 4 planifiés ; le partiel ne compte pas.
    expect(fill()).toBe("25%");
  });

  it("recette iPhone du 08/12/2026 (Agenda <> Routines) : routines et Exécutions liées lues une seule fois par chargement, même affichage", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const routine = await plan({ name: "Matin", entries: [entry(a.id)] });
    const repository = new SqliteRoutineRepository(database);
    const list = jest.spyOn(repository, "list");
    const executions = jest.fn(() => Promise.resolve(linked));
    planning = new PlanningService({ repository, newId: () => `routine-${++ids}`, now: () => new Date(Date.UTC(2026, 10, 1, 9, 0)), occurrenceExecutions: executions });
    await renderJournal();
    expect(cards()).toEqual([`journal-card-${routine.id}`]);
    // Avant : trois lectures en parallèle (`listRoutines`, `routineActivity`, `occurrenceStartedTest`) — routines lues deux
    // fois, Exécutions liées deux fois.
    expect(list).toHaveBeenCalledTimes(1);
    expect(executions).toHaveBeenCalledTimes(1);
    // Même état que les trois lectures séparées.
    const data = await planning.journalData();
    expect(data.routines).toEqual(await planning.listRoutines());
    expect(data.activity).toEqual(await planning.routineActivity());
  });

  it("D-725 (29/12/2026) : pastille Statut — Actives par défaut, sans croix ; « Rechercher (N routines)… » ; Terminées → seules les terminées", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    await plan({ name: "Avenir", entries: [entry(a.id, "c1")] });
    await plan({ name: "Passée", startDate: "2020-01-06", entries: [entry(a.id, "c2")] });
    await plan({
      name: "Récurrente",
      startDate: "2020-01-06",
      repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2030-12-30" } },
      entries: [entry(a.id, "c3")],
    });
    await renderJournal();
    // Plus de compteurs « Actives N · Terminées N » dans la bande.
    expect(screen.queryByTestId("journal-count-active")).toBeNull();
    expect(screen.queryByTestId("context-counters")).toBeNull();
    // Statut : valeur choisie en style actif, sans croix ; liste par défaut = routines actives.
    expect(screen.getByTestId("journal-dimension-filters-pill-status-label")).toHaveTextContent("Actives");
    expect(screen.getByTestId("journal-dimension-filters-pill-status-open").props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.queryByTestId("journal-dimension-filters-pill-status-clear")).toBeNull();
    expect(screen.getByTestId("journal-search").props.placeholder).toBe("Rechercher (2 routines)…");
    expect(screen.queryByText("Passée")).toBeNull();
    expect(screen.getByText("Avenir")).toBeTruthy();
    // Pastilles dans l'ordre de D-725 (Statut renseigné en tête).
    expect(pillOrder()).toEqual(["status", "programs", "specialties", "categories", "bodyZones", "formats", "equipment"]);
    // Panneau : choix unique avec leur nombre (en routines).
    openPill("status");
    expect(screen.getByTestId("journal-dimension-panel-veil")).toBeTruthy();
    expect(screen.getByTestId("journal-dimension-menu-title")).toHaveTextContent("Statut");
    expect(screen.getByTestId("journal-dimension-menu-option-ACTIVE")).toHaveTextContent("Actives · 2");
    expect(screen.getByTestId("journal-dimension-menu-option-ARCHIVED")).toHaveTextContent("Terminées · 1");
    fireEvent.press(screen.getByTestId("journal-dimension-menu-option-ARCHIVED"));
    expect(screen.queryByText("Avenir")).toBeNull();
    expect(screen.getByText("Passée")).toBeTruthy();
    expect(screen.getByTestId("journal-dimension-filters-pill-status-label")).toHaveTextContent("Terminées");
    expect(screen.getByTestId("journal-dimension-menu-count")).toHaveTextContent("1 routine correspondante");
    // Toujours renseigné : retoucher la valeur choisie ne l'enlève pas ; aucune action « Effacer ».
    fireEvent.press(screen.getByTestId("journal-dimension-menu-option-ARCHIVED"));
    expect(screen.getByTestId("journal-dimension-filters-pill-status-label")).toHaveTextContent("Terminées");
    expect(screen.queryByTestId("journal-dimension-menu-action")).toBeNull();
    // Bouton filtre inactif avec le seul Statut.
    expect(screen.getByTestId("journal-filter").props.accessibilityLabel).toBe("Filtres");
  });

  it("D-725 : pastille Programme — programmes des routines affichées et « Sans programme » ; bouton filtre actif ; bouton plein : tout effacé sauf le Statut", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const repository = new SqliteProgramRepository(database);
    const base = { objective: null, endFixed: false, painTracking: false, phaseTheme: "OCEAN" as const, durationUnit: null, terminatedAt: null, createdAt: "2026-10-01T08:00:00.000Z", updatedAt: "2026-10-01T08:00:00.000Z" };
    await repository.save({ ...base, id: "p-genou", name: "Genou", startDate: "2030-08-01", endDate: "2030-10-31" } as Program);
    await repository.save({ ...base, id: "p-vide", name: "Sans routine", startDate: "2030-09-01", endDate: "2030-10-31" } as Program);
    const attached = await plan({ name: "Rattachée", programId: "p-genou", entries: [entry(a.id, "g1")] });
    const free = await plan({ name: "Libre", startDate: "2030-08-06", entries: [entry(a.id, "g2")] });
    const free2 = await plan({ name: "Libre 2", startDate: "2030-08-07", entries: [entry(a.id, "g3")] });
    await renderJournal({ listPrograms: () => repository.list() } as unknown as ProgramService);
    openPill("programs");
    expect(screen.getByTestId("journal-dimension-menu-title")).toHaveTextContent("Programmes");
    expect(screen.getByTestId("journal-dimension-menu-option-p-genou")).toHaveTextContent("Genou · 1");
    expect(screen.getByTestId("journal-dimension-menu-option-no-program")).toHaveTextContent("Sans programme · 2");
    // Programme sans routine affichée : non proposé.
    expect(screen.queryByTestId("journal-dimension-menu-option-p-vide")).toBeNull();
    fireEvent.press(screen.getByTestId("journal-dimension-menu-option-no-program"));
    expect(cards()).toEqual([`journal-card-${free2.id}`, `journal-card-${free.id}`]);
    expect(screen.getByTestId("journal-dimension-filters-pill-programs-label")).toHaveTextContent("Sans programme");
    expect(screen.getByTestId("journal-search").props.placeholder).toBe("Rechercher (2 routines)…");
    // Un filtre autre que le Statut : bouton filtre plein ; il efface tout, le Statut reste.
    expect(screen.getByTestId("journal-filter").props.accessibilityState).toMatchObject({ selected: true });
    fireEvent.press(screen.getByTestId("journal-filter"));
    expect(cards()).toContain(`journal-card-${attached.id}`);
    expect(screen.getByTestId("journal-filter").props.accessibilityLabel).toBe("Filtres");
    expect(screen.getByTestId("journal-dimension-filters-pill-status-label")).toHaveTextContent("Actives");
  });

  it("D-725 : une catégorie → les routines dont une séance a cette catégorie ; nombres en routines ; croix de la pastille", async () => {
    await database.runAsync(
      `INSERT INTO movements (id, name, normalized_name, description, category_id, next_phase_id, created_at, updated_at)
       VALUES ('mv-planche', 'Planche', 'planche', NULL, 'mobilite', 1, '2026-10-28T08:00:00.000Z', '2026-10-28T08:00:00.000Z')`,
    );
    await database.runAsync("INSERT INTO movement_body_zones (movement_id, body_zone_id) VALUES ('mv-planche', 'dos')");
    const alpha = await sessions.createStructured(input("Alpha"));
    const bravo = await sessions.createStructured(input("Bravo"));
    const planche = await sessions.createStructured(input("Planche", "mv-planche"));
    const parcours = await plan({ name: "Parcours", entries: [entry(alpha.id, "p1"), entry(bravo.id, "p2"), entry(planche.id, "p3")] });
    const simple = await plan({ name: "Simple", startDate: "2030-08-04", entries: [entry(alpha.id, "s1")] });
    const categories = [
      { id: "cardio", name: "Cardio", isActive: true },
      { id: "mobilite", name: "Mobilité", isActive: true },
    ];
    await renderJournal(null, { listCategories: jest.fn(async () => categories) });
    openPill("categories");
    // Cardio : 3 séances, mais 2 routines.
    expect(screen.getByTestId("journal-dimension-menu-option-cardio")).toHaveTextContent("Cardio · 2");
    expect(screen.getByTestId("journal-dimension-menu-option-mobilite")).toHaveTextContent("Mobilité · 1");
    fireEvent.press(screen.getByTestId("journal-dimension-menu-option-mobilite"));
    expect(cards()).toEqual([`journal-card-${parcours.id}`]);
    expect(screen.getByTestId("journal-dimension-menu-count")).toHaveTextContent("1 routine correspondante");
    // Pastille choisie : libellé de la valeur, croix ; la croix efface ce filtre.
    expect(screen.getByTestId("journal-dimension-filters-pill-categories-label")).toHaveTextContent("Mobilité");
    fireEvent.press(screen.getByTestId("journal-dimension-filters-pill-categories-clear"));
    expect(cards()).toEqual([`journal-card-${parcours.id}`, `journal-card-${simple.id}`]);
  });

  it("D-725 : bouton filtre — feuille du catalogue des Séances, pied en routines ; le Statut de la feuille devient celui de la pastille", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    await plan({ name: "Avenir", entries: [entry(a.id, "c1")] });
    await plan({ name: "Passée", startDate: "2020-01-06", entries: [entry(a.id, "c2")] });
    const sheet = jest.spyOn(filterSheetRelay, "requestFilterSheet");
    await renderJournal();
    fireEvent.press(screen.getByTestId("journal-filter"));
    expect(mockPush).toHaveBeenLastCalledWith("/catalogue-filters");
    const request = sheet.mock.calls.at(-1)![0];
    if (request.kind !== "sessions") throw new Error(request.kind);
    expect([...request.filters.statuses]).toEqual(["ACTIVE"]);
    expect(request.countTexts).toEqual({ one: "{count} routine correspondante", many: "{count} routines correspondantes" });
    // Hermann, 29/12/2026 (« ajouter le programme ») : section Programme de la feuille, avec « Sans programme ».
    expect(request.programs?.at(-1)?.name).toBe("Sans programme");
    expect(request.countOf?.({ ...request.filters, statuses: new Set(["ARCHIVED"]) })).toBe(1);
    expect(request.countOf?.({ ...request.filters, statuses: new Set(["ACTIVE"]), categoryIds: new Set(["mobilite"]) })).toBe(0);
    await act(async () => {
      request.onApply({ ...request.filters, statuses: new Set(["ARCHIVED"]) }, ["Terminées"]);
    });
    sheet.mockRestore();
    expect(screen.getByText("Passée")).toBeTruthy();
    expect(screen.queryByText("Avenir")).toBeNull();
    expect(screen.getByTestId("journal-dimension-filters-pill-status-label")).toHaveTextContent("Terminées");
    // Statut seul : bouton filtre inactif.
    expect(screen.getByTestId("journal-filter").props.accessibilityLabel).toBe("Filtres");
  });

  it("toucher la carte la déploie (récapitulation puis composition) ; plus de crayon (recette du 20/11/2026)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    const routine = await plan({ name: "Genou", entries: [entry(a.id), entry(b.id)] });
    await renderJournal();
    expect(screen.queryByTestId(`journal-item-${routine.id}-expanded`)).toBeNull();
    fireEvent.press(screen.getByTestId(`journal-card-${routine.id}-toggle`));
    expect(screen.getByTestId(`journal-card-${routine.id}-chevron-open`)).toBeTruthy();
    expect(screen.getByTestId(`journal-item-${routine.id}-session-0`)).toBeTruthy();
    expect(screen.getByTestId(`journal-item-${routine.id}-composition-1`)).toBeTruthy();
    expect(mockPush).not.toHaveBeenCalled();
    // r20-j-navigation, r20-j-deploye : « Retirer le crayon » ; plus de ligne « occurrences à venir » au déployé.
    expect(screen.queryByTestId(`journal-card-${routine.id}-edit`)).toBeNull();
    expect(screen.queryByTestId(`journal-item-${routine.id}-info`)).toBeNull();
    // Recette du 14/12/2026 (Routines, tiroir) : zone dépliée dans le tiroir, collée à la carte, accessible tant qu'elle est ouverte.
    const drawer = screen.getByTestId(`journal-item-${routine.id}-drawer`);
    expect(drawer).toContainElement(screen.getByTestId(`journal-item-${routine.id}-expanded`));
    expect(screen.getByTestId(`journal-item-${routine.id}-drawer-host`)).toContainElement(drawer);
    expect(screen.getByTestId(`journal-item-${routine.id}-drawer-host`).props.accessibilityElementsHidden).toBe(false);
    fireEvent.press(screen.getByTestId(`journal-card-${routine.id}-toggle`));
    // Repli : le tiroir se ferme (contenu gardé sous la carte pendant le mouvement), retiré de l'accessibilité, puis démonté.
    expect(screen.getByTestId(`journal-card-${routine.id}-chevron`)).toBeTruthy();
    const host = screen.getByTestId(`journal-item-${routine.id}-drawer-host`, { includeHiddenElements: true });
    expect(host.props.accessibilityElementsHidden).toBe(true);
    expect(host.props.importantForAccessibility).toBe("no-hide-descendants");
    expect(screen.queryByTestId(`journal-item-${routine.id}-session-0`)).toBeNull();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1200));
    });
    expect(screen.queryByTestId(`journal-item-${routine.id}-expanded`, { includeHiddenElements: true })).toBeNull();
  });

  // Recette du 14/12/2026 (Hermann, Routines : « le nom de la routine ne doit pas être rappelé lorsqu'il est identique à celui
  // affiché sur la carte »).
  it("zone dépliée : nom de la séance omis quand il est celui de la carte, conservé quand il diffère (parcours, nom personnalisé)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    const single = await plan({ name: "Alpha", nameGenerated: true, entries: [entry(a.id, "e-single")] });
    const custom = await plan({ name: "Genou", entries: [entry(a.id, "e-custom")] });
    const parcours = await plan({ name: "Alpha + Bravo", nameGenerated: true, entries: [entry(a.id, "e-p1"), entry(b.id, "e-p2")] });
    await renderJournal();
    for (const routine of [single, custom, parcours]) fireEvent.press(screen.getByTestId(`journal-card-${routine.id}-toggle`));
    // Une séance, nom généré = nom de la séance : non rappelé ; sa composition reste affichée.
    expect(text(`journal-card-${single.id}-name`)).toBe("Alpha");
    expect(screen.queryByTestId(`journal-item-${single.id}-session-0-name`)).toBeNull();
    expect(screen.getByTestId(`journal-item-${single.id}-composition-0`)).toBeTruthy();
    // Nom personnalisé différent : rappelé.
    expect(text(`journal-item-${custom.id}-session-0-name`)).toBe("Alpha");
    // Parcours : chaque séance nommée.
    expect(text(`journal-item-${parcours.id}-session-0-name`)).toBe("Alpha");
    expect(text(`journal-item-${parcours.id}-session-1-name`)).toBe("Bravo");
    // Recette du 14/12/2026 (constat d, 14 h) : filet entre deux séances au-dessus du nom, plus en tête de la composition.
    const second = screen.getByTestId(`journal-item-${parcours.id}-session-1`);
    const ids = second.findAll((node) => typeof node.type === "string" && typeof node.props.testID === "string").map((node) => node.props.testID as string);
    expect(ids.indexOf(`journal-item-${parcours.id}-session-1-divider`)).toBeLessThan(ids.indexOf(`journal-item-${parcours.id}-session-1-name`));
    expect(ids.indexOf(`journal-item-${parcours.id}-session-1-divider`)).toBeGreaterThanOrEqual(0);
    expect(screen.queryByTestId(`journal-item-${parcours.id}-composition-1-divider`)).toBeNull();
    expect(screen.queryByTestId(`journal-item-${parcours.id}-session-0-divider`)).toBeNull();
    // Recette du 14/12/2026 (marge du bas égale à celle du haut) : composition en tête (8 + 4 au-dessus) → 4 + 8 au-dessous ;
    // nom en tête (8 au-dessus) → 0 + 8 au-dessous.
    const contentStyle = (id: string) => StyleSheet.flatten(screen.getByTestId(`journal-item-${id}-expanded-content`).props.style);
    // Recette du 14/12/2026, 15 h 40 (« déployées aussi ») : 2 de moins en haut et en bas — composition en tête 10 / 10 (6 + 4 ;
    // 2 + 8), nom en tête 6 / 6 (marge propre de 8 de la composition reprise de 2).
    expect(contentStyle(single.id)).toMatchObject({ paddingTop: 6, paddingBottom: 2 });
    expect(contentStyle(custom.id)).toMatchObject({ paddingTop: 6, paddingBottom: 0, marginBottom: -2 });
    expect(contentStyle(parcours.id)).toMatchObject({ paddingTop: 6, paddingBottom: 0, marginBottom: -2 });
  });

  it("recette du 26/11/2026 (après-midi) : règle unique du glisser-pour-options — geste court, lancer, diagonale, sans rebond", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const routine = await plan({ name: "Genou", entries: [entry(a.id)] });
    await renderJournal();
    expectSwipeRevealRule(`journal-item-${routine.id}-swipe`);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("recette du 19/11 au soir : cadre → planification, récapitulation et occurrences à venir au déployé, couleur, glissé Dupliquer / Supprimer (constats A, B, C, E)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const routine = await plan({ name: "Genou", entries: [entry(a.id)] });
    await renderJournal();
    fireEvent.press(screen.getByTestId(`journal-card-${routine.id}-frame`));
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/planning", params: { routineId: routine.id } });
    // Recette du 14/12/2026, 15 h 40 (page blanche) : routine déjà lue, déposée pour « Planifier ».
    expect(takeRoutineOpening(routine.id)?.routine.id).toBe(routine.id);
    fireEvent.press(screen.getByTestId(`journal-card-${routine.id}-toggle`));
    // r21-j-deploye (20/11/2026) : sans répétition, ni ligne vierge ni filet ; le nom de la séance est toujours affiché.
    expect(screen.queryByTestId(`journal-item-${routine.id}-summary`)).toBeNull();
    expect(text(`journal-item-${routine.id}-session-0-name`)).toBe("Alpha");
    expect(screen.queryByTestId(`journal-item-${routine.id}-composition-0-divider`)).toBeNull();
    // D-695 (13/12/2026) : ligne 3 = exercices, « sans symbole ». [r21-j-carte : symbole du calendrier devant « N créneaux » —
    // remplacé.]
    expect(screen.queryByTestId(`journal-card-${routine.id}-slots-badge`)).toBeNull();
    expect(text(`journal-card-${routine.id}-exercises-label`)).toBe("Squat");
    // D-638 : traits de la carte en verre, sans code d'état (sans programme : argent foncé). [Repère « planned » / « idle » — remplacé.]
    expect(screen.getByTestId(`journal-card-${routine.id}-accent-left-silver`)).toBeTruthy();
    fireEvent(screen.getByTestId(`journal-item-${routine.id}-swipe-card`), "accessibilityAction", { nativeEvent: { actionName: "duplicate" } });
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/planning", params: { duplicateOf: routine.id } });
    fireEvent(screen.getByTestId(`journal-item-${routine.id}-swipe-card`), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    await flush();
    // Constat D (20/11/2026) : le Journal supprime la routine et tous ses créneaux.
    expect(screen.getByText("Terminer cette routine")).toBeTruthy();
    // Recette du 20/11/2026 : « Annuler » à côté de « Confirmer », même format.
    expect(within(screen.getByTestId("journal-delete-actions")).getByTestId("journal-delete-cancel")).toBeTruthy();
    expect(within(screen.getByTestId("journal-delete-actions")).getByLabelText("Annuler")).toBeTruthy();
    expect(screen.getByText("La routine et son créneau seront supprimés.")).toBeTruthy();
    fireEvent.press(within(screen.getByTestId("journal-delete-actions")).getByLabelText("Confirmer"));
    await flush();
    expect(await planning.listRoutines()).toEqual([]);
  });

  it("D-537, D-540 et r21-j-supprimer : avec historique, seuls les créneaux non commencés sont comptés et supprimés, la routine devient terminée", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const routine = await plan({
      name: "Genou",
      entries: [entry(a.id)],
      repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2030-08-26" } },
    });
    // Première occurrence commencée (lancée depuis l'Agenda).
    linked = [{ executionId: "x", routineId: routine.id, occurrenceKey: "2030-08-05T08:00", rank: 1, startedAt: "2030-08-05T08:01:00.000Z", businessStatus: "COMPLETED" }];
    await renderJournal();
    fireEvent(screen.getByTestId(`journal-item-${routine.id}-swipe-card`), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    await flush();
    expect(screen.getByText("Terminer cette routine")).toBeTruthy();
    // D-540 : « … La routine sera terminée. » (plus d'archivage).
    expect(screen.getByText("3 créneaux non commencés seront supprimés. La routine sera terminée.")).toBeTruthy();
    fireEvent.press(within(screen.getByTestId("journal-delete-actions")).getByLabelText("Confirmer"));
    await flush();
    const finished = await planning.getRoutine(routine.id);
    expect(finished?.archivedAt ?? null).toBeNull();
    expect(finished?.overrides?.map((item) => [item.key, item.startedAt !== null])).toEqual([["2030-08-05T08:00", true]]);
    // Seule l'occurrence commencée reste (historique, Agenda passé).
    expect((await planning.rangeOccurrences("2030-08-01", "2030-08-31", () => true)).map((item) => item.key)).toEqual(["2030-08-05T08:00"]);
    // Terminée : hors de la liste par défaut (Statut « Actives », D-725).
    expect(cards()).toEqual([]);
    expect(screen.getByTestId("journal-dimension-filters-pill-status-label")).toHaveTextContent("Actives");
  });

  it("r21-j-supprimer : aucun créneau à supprimer — titre « La routine <nom> sera supprimée », sans message", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const routine = await plan({ name: "Genou", entries: [entry(a.id)] });
    linked = [{ executionId: "x", routineId: routine.id, occurrenceKey: "2030-08-05T08:00", rank: 1, startedAt: "2030-08-05T08:01:00.000Z", businessStatus: "PARTIAL" }];
    const sheet = jest.spyOn(filterSheetRelay, "requestFilterSheet");
    await renderJournal();
    // D-540 : son seul créneau est commencé — routine terminée, absente de la liste par défaut ; statut « Terminées » du filtre.
    expect(screen.queryByTestId(`journal-item-${routine.id}-swipe-card`)).toBeNull();
    fireEvent.press(screen.getByTestId("journal-filter"));
    const request = sheet.mock.calls.at(-1)![0];
    if (request.kind !== "sessions") throw new Error(request.kind);
    expect(request.statusLabels).toEqual({ active: "Actives", archived: "Terminées" });
    await act(async () => {
      request.onApply({ ...request.filters, statuses: new Set(["ARCHIVED"]) }, ["Terminées"]);
    });
    await flush();
    sheet.mockRestore();
    fireEvent(screen.getByTestId(`journal-item-${routine.id}-swipe-card`), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    await flush();
    expect(screen.getByText("La routine Genou sera supprimée")).toBeTruthy();
    expect(within(screen.getByTestId("journal-delete-card")).queryByText(/créneau/)).toBeNull();
  });

  it("recherche : nom de la routine ou de ses séances, sans casse ni accents", async () => {
    const a = await sessions.createStructured(input("Étirements"));
    const b = await sessions.createStructured(input("Gainage"));
    const one = await plan({ name: "Matin", entries: [entry(a.id)] });
    const two = await plan({ name: "Soir", entries: [entry(b.id)] });
    await renderJournal();
    fireEvent.changeText(screen.getByTestId("journal-search"), "etire");
    expect(cards()).toEqual([`journal-card-${one.id}`]);
    fireEvent.changeText(screen.getByTestId("journal-search"), "SOIR");
    expect(cards()).toEqual([`journal-card-${two.id}`]);
    fireEvent.changeText(screen.getByTestId("journal-search"), "zzz");
    expect(screen.getByTestId("journal-no-result")).toBeTruthy();
  });

  // UI-FAB-01 (D-558, D-559) : Planifier quitte la zone de contexte ; bouton flottant calendrier « + », créer une routine.
  it("zone de contexte : filtre du Catalogue des séances, tri inactif ; bouton flottant Créer une routine ; onglet Agenda", async () => {
    await renderJournal();
    expect(screen.getByTestId("journal-empty")).toBeTruthy();
    fireEvent.press(screen.getByTestId("journal-filter"));
    expect(mockPush).toHaveBeenLastCalledWith("/catalogue-filters");
    expect(screen.getByTestId("catalogue-sort-action").props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.queryByTestId("journal-plan")).toBeNull();
    expect(screen.queryByTestId("catalogue-create-action")).toBeNull();
    // D-725 : bande du catalogue des Séances (deux lignes). [Champ élargi de la zone de contexte du Journal — remplacé.]
    expect(screen.getByTestId("journal-context")).toBeTruthy();
    expect(screen.getByTestId("floating-create-glyph-calendar")).toBeTruthy();
    fireEvent.press(screen.getByLabelText(strings.shared.floatingCreate.createRoutine));
    expect(mockPush).toHaveBeenLastCalledWith(expect.objectContaining({ pathname: "/planning" }));
    expect(screen.getByTestId("calendar-view-row-day").props.accessibilityState).toMatchObject({ selected: true });
    // D-542 : deux onglets seulement.
    expect(screen.queryByTestId("calendar-view-row-month")).toBeNull();
    fireEvent.press(screen.getByTestId("calendar-view-row-week"));
    expect(onChangeView).toHaveBeenCalledWith("agenda");
  });

  it("d3 (recette du 23/11/2026) : au retour de « Planifier », le nombre de créneaux supprimés s'affiche en snackbar", async () => {
    postPlanningNotice(removedSlotsNotice(3));
    await renderJournal();
    expect(screen.getByText("3 créneaux supprimés")).toBeTruthy();
    // Lu une seule fois : un nouveau focus ne le réaffiche pas.
    expect(takePlanningNotice()).toBeNull();
    expect(removedSlotsNotice(1)).toBe("1 créneau supprimé");
  });
});

describe("D-710 (18/12/2026) — palier retiré de la carte du Journal", () => {
  it("routine rattachée qui a des paliers : ni « Palier X sur Y » ni « Passer au palier suivant » dans le déplié", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    await new SqliteProgramRepository(database).save({ id: "p-1", name: "Genou", objective: null, startDate: "2030-08-01", endDate: "2030-10-31", endFixed: false, painTracking: false, phaseTheme: "OCEAN", durationUnit: null, terminatedAt: null, createdAt: "2026-10-01T08:00:00.000Z", updatedAt: "2026-10-01T08:00:00.000Z" } as Program);
    const routine = await plan({ name: "Avec paliers", startDate: "2030-08-05", programId: "p-1", entries: [entry(a.id, "g1")] });
    const programs = {
      listPrograms: async () => [],
      today: () => "2030-08-05",
      currentStamp: () => "2030-08-05T09:00:00.000Z",
      // Règle de performance (27/12/2026) : synthèses en un lot (`summariesFor`). [`summary` par routine — remplacé.]
      routineLevels: { summariesFor: jest.fn(async (routines: readonly { readonly id: string }[]) => new Map(routines.map((item) => [item.id, { count: 3, activeRank: 2, nature: "MANUAL" }]))), passManually: jest.fn() },
    } as unknown as ProgramService;
    await renderJournal(programs);
    fireEvent.press(screen.getByTestId(`journal-card-${routine.id}-toggle`));
    await flush();
    expect(screen.queryByTestId(`journal-item-${routine.id}-levels`)).toBeNull();
    expect(screen.queryByText("Palier 2 sur 3")).toBeNull();
    expect(screen.queryByText("Passer au palier suivant")).toBeNull();
  });
});

/** Hermann, 01/01/2027 (D-721) : « Vue Routines : les routines ponctuelles créées par « Replanifier » (replacesSlot) n'ont plus de carte. » */
describe("Vue Routines — séances replanifiées (01/01/2027)", () => {
  it("la routine ponctuelle d'une séance replanifiée n'a pas de carte ; la routine d'origine garde la sienne", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    await new SqliteProgramRepository(database).save({
      id: "p-1",
      name: "Genou",
      objective: null,
      startDate: "2030-08-01",
      endDate: "2030-09-30",
      endFixed: false,
      painTracking: false,
      phaseTheme: "OCEAN",
      durationUnit: null,
      terminatedAt: null,
      createdAt: "2026-10-01T08:00:00.000Z",
      updatedAt: "2026-10-01T08:00:00.000Z",
    } as Program);
    const origin = await plan({ name: "Genou", programId: "p-1", entries: [entry(a.id, "o1")] });
    const replacement = await plan({
      name: "Genou",
      startDate: "2030-08-12",
      programId: "p-1",
      entries: [entry(a.id, "o2")],
      replacesSlot: { routineId: origin.id, occurrenceKey: "2030-08-05T08:00", sessionId: a.id },
    });
    await renderJournal();
    expect(cards()).toContain(`journal-card-${origin.id}`);
    expect(cards()).not.toContain(`journal-card-${replacement.id}`);
  });
});
