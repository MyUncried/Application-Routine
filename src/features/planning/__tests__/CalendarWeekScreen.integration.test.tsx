import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react-native";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ScrollView, StyleSheet } from "react-native";

import { durationParameters, repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { planOf, Simulation } from "@/domain/execution/testing/simulation";
import { createExecutionSnapshot } from "@/domain/sessions/sessionSnapshot";
import { ProgramService as RealProgramService } from "@/features/programs/ProgramService";
import { RoutineLevelService } from "@/features/programs/RoutineLevelService";
import { SqliteRoutineLevelRepository, sqliteLevelTransaction } from "@/infrastructure/database/repositories/SqliteRoutineLevelRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { addDays, EVERY_TIME, mondayOf, type RoutineDraft } from "@/domain/planning/Routine";
import { deloadSetting } from "@/domain/programs/programFormats";
import { newProgramSetting } from "@/domain/programs/ProgramStructure";
import type { AgendaExecution, OccurrenceExecution } from "@/domain/planning/occurrenceExecutions";
import type { StructuredSessionInput } from "@/domain/sessions/structuredInput";
import { DatePicker } from "@expo/ui/swift-ui";
import type { ProgramService } from "@/features/programs/ProgramService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import { CalendarWeekScreen } from "@/features/planning/CalendarWeekScreen";
import { setAgendaRoutineFilter } from "@/features/planning/agendaRoutineFilter";
import { pendingPlanningSheet, releasePlanningSheet } from "@/features/planning/planningSheetRelay";
import { PlanningService } from "@/features/planning/PlanningService";
import { createRoutineBeforeStart } from "@/features/planning/testing/createRoutineBeforeStart";
import { PlanningServiceContext } from "@/features/planning/PlanningServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { expectNoCardMotion, listFadeKey } from "@/test-utils/listFade";
import { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { expectSwipeRevealRule } from "@/shared/gestures/testing/fireSwipeReveal";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { initialDraft } from "@/features/planning/planningDraft";
import { strings } from "@/shared/i18n";
import { colors } from "@/shared/ui/tokens";

/**
 * Calendrier — vue Agenda (ancienne vue Semaine ; D-532 à D-534, CE-UI-15) sur SQLite réelle (`node:sqlite`) : écran,
 * `PlanningService`, `SessionService` et dépôts réels. Semaine consultée fixée en 2030 ; « maintenant » injecté au service.
 * Jest n'exerce pas la mise en page : vérification sur iPhone nécessaire.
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

const MONDAY = mondayOf("2030-08-05");
const THURSDAY = addDays(MONDAY, 3);
let database: NodeSqliteDatabase;
let planning: PlanningService;
let sessions: SqliteSessionRepository;
let ids = 0;
let linked: OccurrenceExecution[] = [];
/** D-553 : toutes les Exécutions lues par l'Agenda (liées ou « Hors planification »). */
let everything: AgendaExecution[] = [];

beforeEach(async () => {
  mockPush.mockClear();
  setAgendaRoutineFilter(null);
  releasePlanningSheet();
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  await database.runAsync(
    `INSERT INTO movements (id, name, normalized_name, description, category_id, next_phase_id, created_at, updated_at)
     VALUES ('mv-squat', 'Squat', 'squat', NULL, 'cardio', 1, '2026-10-28T08:00:00.000Z', '2026-10-28T08:00:00.000Z')`,
  );
  await database.runAsync("INSERT INTO movement_body_zones (movement_id, body_zone_id) VALUES ('mv-squat', 'dos')");
  sessions = new SqliteSessionRepository(database);
  linked = [];
  everything = [];
  planning = new PlanningService({
    repository: new SqliteRoutineRepository(database),
    occurrenceExecutions: async () => linked,
    executions: async () => everything,
    newId: () => `routine-${++ids}`,
    now: () => new Date(2030, 0, 1, 12, 0),
  });
});

afterEach(() => {
  database.close();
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
          exercises: [
            { id: `${name}-0`, type: "EXERCISE" as const, executionParameters: durationParameters(30), postActivityRecoverySeconds: 0, sourceMovementId: "mv-squat" },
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

async function renderCalendar(list: "agenda" | "history" = "agenda", programs: ProgramService | null = null) {
  const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
  render(
    <TestSafeAreaProvider>
      <SessionServiceContext.Provider value={new SessionService(sessions)}>
        <ReferentialServiceContext.Provider value={referentials}>
          <PlanningServiceContext.Provider value={planning}>
            <ProgramServiceContext.Provider value={programs}>
              <CalendarWeekScreen initialDay={MONDAY} list={list} />
            </ProgramServiceContext.Provider>
          </PlanningServiceContext.Provider>
        </ReferentialServiceContext.Provider>
      </SessionServiceContext.Provider>
    </TestSafeAreaProvider>,
  );
  await act(async () => {
    focusEffectHarness.effect?.();
  });
  await flush();
}

let planned = 0;
const plan = async (draft: Partial<RoutineDraft> & Pick<RoutineDraft, "entries">) => {
  planned += 1;
  const full = { name: `Planification ${planned}`, startDate: MONDAY, time: "08:00", repetition: null, ...draft };
  const result = await (full.startDate < "2030-01-01" ? createRoutineBeforeStart(planning, full) : planning.createRoutine(full));
  if (result.status !== "SAVED") throw new Error(result.status);
  return result.routine;
};

const entry = (sessionId: string) => ({ id: `entry-${sessionId}`, sessionId, frequency: EVERY_TIME });
const allSectionDays = () => screen.queryAllByTestId(/^calendar-section-\d{4}-\d{2}-\d{2}$/).map((node) => (node.props.testID as string).slice("calendar-section-".length));
/** Sections de la semaine du carrousel (la liste continue sur les semaines suivantes depuis le 20/11/2026, constat C). */
const sectionDays = () => {
  const week = new Set(screen.queryAllByTestId(/^calendar-day-\d{4}-\d{2}-\d{2}$/).map((node) => (node.props.testID as string).slice("calendar-day-".length)));
  return allSectionDays().filter((day) => week.has(day));
};
const items = () => screen.queryAllByTestId(/^calendar-item-[^]*-swipe$/).map((node) => node.props.testID as string);
const swipeCard = (routineId: string, day: string) => screen.getByTestId(new RegExp(`^calendar-item-${routineId}\\|${day}T\\d{2}:\\d{2}-swipe-card$`));
/** Carte d'une occurrence de routine (D-534) : `calendar-item-<routine>|<date>T<heure>-card`. */
/**
 * D-560 (22/11/2026), développé le 23/11/2026 : heure affichée d'une carte, suivie de « * » quand elle porte l'astérisque des
 * séances hors de la répétition (créneau unique compris : les routines de ces tests sont, par défaut, sans répétition).
 */
const timeOf = (testID: string) => {
  const children: unknown = screen.getByTestId(testID).props.children;
  const time = Array.isArray(children) ? children[0] : children;
  return `${String(time)}${screen.queryByTestId(`${testID}-mark`) !== null ? "*" : ""}`;
};
const card = (routineId: string, day: string, time = "08:00") => `calendar-item-${routineId}|${day}T${time}-card`;

describe("Calendrier Semaine", () => {
  // Recette du 23/12/2026 (Hermann : « Le défilement est saccadé »).
  it("fin de liste approchée : une seule lecture à la fois, même si le défilement continue", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    await plan({ entries: [entry(created.id)] });
    await renderCalendar();
    const list = screen.getByTestId("calendar-week-list");
    const spy = jest.spyOn(planning, "agendaData");
    fireEvent(list, "scrollBeginDrag");
    for (let step = 0; step < 5; step += 1) {
      fireEvent.scroll(list, { nativeEvent: { contentOffset: { x: 0, y: 400 + step }, contentSize: { width: 400, height: 900 }, layoutMeasurement: { width: 400, height: 600 } } });
    }
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(MONDAY, addDays(MONDAY, 6 * 7 - 1));
    await flush();
    spy.mockRestore();
  });

  it("liste longue : les premiers jours d'abord, les suivants un par un jusqu'au dernier", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    await plan({ entries: [entry(created.id)], repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: addDays(MONDAY, 13) } } });
    await renderCalendar();
    expect(allSectionDays().slice(0, 3)).toEqual([MONDAY, addDays(MONDAY, 1), addDays(MONDAY, 2)]);
    await waitFor(() => expect(allSectionDays()).toHaveLength(14));
  });

  it("catalogue pas encore lu : ni séance déjà faite montrée seule, ni message « semaine vide »", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    const routine = await plan({ entries: [entry(created.id)] });
    linked = [{ executionId: "x1", sessionId: created.id, routineId: routine.id, occurrenceKey: `${MONDAY}T08:00`, rank: 1, startedAt: new Date(2030, 7, 5, 8, 5).toISOString(), businessStatus: "COMPLETED" }];
    const service = SessionService.prototype;
    const real = service.listCatalogueSessions;
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const spy = jest.spyOn(service, "listCatalogueSessions").mockImplementation(async function (this: SessionService) {
      await gate;
      return real.call(this);
    });
    await renderCalendar("history");
    expect(allSectionDays()).toEqual([]);
    expect(screen.queryByTestId("calendar-week-empty")).toBeNull();
    await act(async () => release());
    await flush();
    expect(allSectionDays()).toEqual([MONDAY]);
    spy.mockRestore();
  });

  it("recette du 20/11/2026 : pas de message « semaine vide » tant que la semaine n'est pas chargée", async () => {
    let release: () => void = () => undefined;
    const real = planning.agendaData.bind(planning);
    const spy = jest.spyOn(planning, "agendaData").mockImplementation((from, to) => new Promise((resolve) => {
      release = () => resolve(real(from, to));
    }));
    await renderCalendar();
    expect(screen.queryByTestId("calendar-week-empty")).toBeNull();
    await act(async () => {
      release();
    });
    await flush();
    expect(screen.getByTestId("calendar-week-empty")).toBeTruthy();
    spy.mockRestore();
  });

  // D-714 (23/12/2026) : cas de l'Historique (passé, date réelle). [Agenda (D-553) — remplacé.]
  it("D-540 : créneau manqué au-delà du délai de rattrapage — cadre rouge, étiquette « Expirée », ni Rattraper ni Démarrer", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    // Lundi de la semaine en cours (heure passée pour l'écran) ; le service est au 1er janvier 2030 : plus de 10 jours après.
    const now = new Date();
    const monday = mondayOf(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`);
    const routine = await plan({ entries: [entry(created.id)], startDate: monday, time: "00:01" });
    await renderCalendar("history");
    fireEvent.press(screen.getByTestId("calendar-today"));
    await flush();
    const id = card(routine.id, monday, "00:01");
    expect(screen.getByTestId(`${id}-status-EXPIRED`)).toBeTruthy();
    // D-599 (24/11/2026) : icône horloge (libellé d'accessibilité « Expirée ») à la place de l'étiquette.
    expect(screen.getByTestId(`${id}-status-icon`).props.accessibilityLabel).toBe("Expirée");
    expect(screen.queryByTestId(`${id}-status-tag`)).toBeNull();
    expect(screen.queryByTestId(`${id}-start`)).toBeNull();
  });

  it("D-539 : filtre par routine — icône, liste et points filtrés, conservé en changeant de semaine et avec « Aujourd'hui », icône bleue = filtre désactivé sans modale", async () => {
    const a = await sessions.createStructured(input("Gainage"));
    const b = await sessions.createStructured(input("Étirements"));
    const weekly = { unit: "WEEK" as const, every: 1, weekdays: [1, 4] as (1 | 4)[], end: { kind: "UNTIL" as const, date: addDays(MONDAY, 30) } };
    const one = await plan({ entries: [entry(a.id)], repetition: weekly });
    const two = await plan({ entries: [entry(b.id)], repetition: { ...weekly, weekdays: [1] } });
    await renderCalendar();
    expect(screen.getByTestId("calendar-routine-filter-inactive")).toBeTruthy();
    expect(screen.getAllByTestId(`calendar-day-${MONDAY}-dot`)).toHaveLength(2);
    const unfiltered = listFadeKey("calendar-week-list-fade");
    fireEvent.press(screen.getByTestId("calendar-routine-filter"));
    expect(mockPush).toHaveBeenLastCalledWith("/agenda-routine-filter");
    const request = pendingPlanningSheet("routineFilter");
    expect(request).not.toBeNull();
    await act(async () => {
      request!.onValidate([two.id]);
    });
    await flush();
    // Filtre actif : icône pleine bleue ; seuls les créneaux de la routine choisie ; le jeudi (routine 1 seule) disparaît.
    expect(screen.getByTestId("calendar-routine-filter-active")).toBeTruthy();
    expect(sectionDays()).toEqual([MONDAY]);
    expect(items().every((id) => id.includes(two.id))).toBe(true);
    // Règle « Animation des listes » (Hermann, 27/12/2026) : changement d'ensemble = un seul fondu commun, aucune carte animée.
    expect(listFadeKey("calendar-week-list-fade")).not.toBe(unfiltered);
    expectNoCardMotion("calendar-week-list-fade", /^calendar-item-[^]*-swipe$/);
    expect(screen.getAllByTestId(`calendar-day-${MONDAY}-dot`)).toHaveLength(1);
    expect(screen.queryAllByTestId(`calendar-day-${THURSDAY}-dot`)).toHaveLength(0);
    // Conservé : semaine suivante, « Aujourd'hui ».
    fireEvent.press(screen.getByTestId("calendar-next-week"));
    await flush();
    expect(sectionDays()).toEqual([addDays(MONDAY, 7)]);
    fireEvent.press(screen.getByTestId("calendar-today"));
    await flush();
    expect(screen.getByTestId("calendar-routine-filter-active")).toBeTruthy();
    // D-539 mis à jour le 20/11/2026 : toucher l'icône bleue désactive le filtre sans ouvrir la modale.
    mockPush.mockClear();
    releasePlanningSheet();
    fireEvent.press(screen.getByTestId("calendar-routine-filter"));
    await flush();
    expect(mockPush).not.toHaveBeenCalled();
    expect(pendingPlanningSheet("routineFilter")).toBeNull();
    expect(screen.getByTestId("calendar-routine-filter-inactive")).toBeTruthy();
    // Rouvrir : la modale est de nouveau proposée.
    fireEvent.press(screen.getByTestId("calendar-routine-filter"));
    expect(mockPush).toHaveBeenLastCalledWith("/agenda-routine-filter");
    expect(one.id).not.toBe(two.id);
  });

  it("D-539 : vue filtrée — semaine sans créneau de la routine choisie : état vide ; suppression d'un créneau (D-537) inchangée", async () => {
    const a = await sessions.createStructured(input("Gainage"));
    const b = await sessions.createStructured(input("Étirements"));
    const one = await plan({ entries: [entry(a.id)] });
    const later = await plan({ entries: [entry(b.id)], startDate: addDays(MONDAY, 14) });
    await renderCalendar();
    fireEvent.press(screen.getByTestId("calendar-routine-filter"));
    await act(async () => {
      pendingPlanningSheet("routineFilter")!.onValidate([later.id]);
    });
    await flush();
    expect(screen.getByTestId("calendar-week-empty")).toBeTruthy();
    expect(items().some((id) => id.includes(one.id))).toBe(false);
    // Pour changer de filtre : désactiver (icône bleue), puis rouvrir.
    fireEvent.press(screen.getByTestId("calendar-routine-filter"));
    await flush();
    fireEvent.press(screen.getByTestId("calendar-routine-filter"));
    await act(async () => {
      pendingPlanningSheet("routineFilter")!.onValidate([one.id]);
    });
    await flush();
    fireEvent(swipeCard(one.id, MONDAY), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    expect(screen.getByText("Supprimer ce créneau")).toBeTruthy();
    fireEvent.press(screen.getByText("Confirmer"));
    await flush();
    expect((await planning.getRoutine(one.id))?.exclusions).toEqual([`${MONDAY}T08:00`]);
  });

  it("statut et navigation de la carte (recette du 19/11 au soir : constats B, D, G ; s19-passees)", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    const routine = await plan({ entries: [entry(created.id)] });
    await renderCalendar();
    // À venir, non exécutée : bleue, avec Démarrer.
    expect(screen.getByTestId(`${card(routine.id, MONDAY)}-status-UPCOMING`)).toBeTruthy();
    expect(screen.getByTestId(`${card(routine.id, MONDAY)}-start`)).toBeTruthy();
    // Centre : déployer ; cadre de gauche : ouvrir la planification.
    fireEvent.press(screen.getByTestId(`${card(routine.id, MONDAY)}-disclosure`));
    expect(screen.getByTestId(`${card(routine.id, MONDAY)}-disclosure`).props.accessibilityState).toEqual({ expanded: true });
    // Constat A : la récapitulation des jours planifiés n'est plus dans l'Agenda.
    expect(screen.queryByTestId(`calendar-item-${routine.id}|${MONDAY}T08:00-recurrence`)).toBeNull();
    fireEvent.press(screen.getByTestId(`${card(routine.id, MONDAY)}-frame`));
    // D-536, point 4 (20/11/2026) : depuis l'Agenda, seule l'occurrence se modifie.
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/planning", params: { routineId: routine.id, occurrenceKey: `${MONDAY}T08:00` } });
    // Exécutée et complète : verte, « Complétée », plus de Démarrer.
    linked = [{ executionId: "x", routineId: routine.id, occurrenceKey: `${MONDAY}T08:00`, rank: 1, startedAt: "2030-08-05T08:00:00.000Z", businessStatus: "COMPLETED" }];
    await act(async () => {
      focusEffectHarness.effect?.();
    });
    await flush();
    expect(screen.getByTestId(`${card(routine.id, MONDAY)}-status-COMPLETED`)).toBeTruthy();
    expect(screen.getByTestId(`${card(routine.id, MONDAY)}-status-icon`).props.accessibilityLabel).toBe("Complétée"); // D-599
    expect(screen.queryByTestId(`${card(routine.id, MONDAY)}-start`)).toBeNull();
    // Occurrence commencée : ni modification (D-536, point 1) ni suppression (D-537, point 1) ; la zone de la pastille ne
    // fait rien (recette du 20/11/2026 : trois zones tactiles).
    mockPush.mockClear();
    fireEvent.press(screen.getByTestId(`${card(routine.id, MONDAY)}-frame`));
    fireEvent.press(screen.getByTestId(`${card(routine.id, MONDAY)}-action-zone`));
    expect(mockPush).not.toHaveBeenCalled();
    fireEvent(swipeCard(routine.id, MONDAY), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    expect(screen.queryByText("Supprimer ce créneau")).toBeNull();
    // Arrêtée : grise, « Arrêtée ».
    linked = [{ ...linked[0]!, businessStatus: "INTERRUPTED" }];
    await act(async () => {
      focusEffectHarness.effect?.();
    });
    await flush();
    expect(screen.getByTestId(`${card(routine.id, MONDAY)}-status-icon`).props.accessibilityLabel).toBe("Arrêtée"); // D-599
  });


  it("semaine vide : message, aucune carte fictive", async () => {
    await renderCalendar();
    expect(screen.getByTestId("calendar-week-empty")).toBeTruthy();
    expect(items()).toEqual([]);
    // Maquette du 23/12/2026 : semaine affichée. [Mois (D-538) — remplacé.]
    expect(screen.getByTestId("calendar-week-label").props.children).toBe("Semaine du 5 au 11 août 2030");
    expect(screen.queryByTestId("calendar-month-label")).toBeNull();
    expect(screen.getByTestId("calendar-day-2030-08-05")).toBeTruthy();
    expect(screen.getByTestId("calendar-day-2030-08-11")).toBeTruthy();
  });

  it("créneau unique : une seule carte, au bon jour, à la bonne heure", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    const routine = await plan({ startDate: THURSDAY, time: "14:30", entries: [entry(created.id)] });
    await renderCalendar();
    expect(sectionDays()).toEqual([THURSDAY]);
    expect(screen.getByText("Jeudi 8 août")).toBeTruthy();
    // D-533 : heure « 14h30 », durée sous l'heure. D-553 (21/11/2026) : titre = nom de la Séance, jamais celui de la Routine.
    // [Nom de la routine en titre — remplacé.]
    expect(timeOf(`${card(routine.id, THURSDAY, "14:30")}-time`)).toBe("14h30*");
    expect(screen.getByTestId(`${card(routine.id, THURSDAY, "14:30")}-name`).props.children).toBe("Gainage");
    expect(routine.name).not.toBe("Gainage");
    expect(screen.getByTestId(`${card(routine.id, THURSDAY, "14:30")}-duration`).props.children).not.toBe("");
    expect(screen.queryByTestId(`calendar-section-${THURSDAY}-count`)).toBeNull();
    expect(screen.getAllByTestId(`calendar-day-${THURSDAY}-dot`)).toHaveLength(1);
  });

  it("répétition hebdomadaire sur plusieurs jours, semaine suivante, fin de répétition", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    await plan({
      entries: [entry(created.id)],
      repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: addDays(MONDAY, 10) } },
    });
    await renderCalendar();
    expect(sectionDays()).toEqual([MONDAY, THURSDAY]);
    fireEvent.press(screen.getByTestId("calendar-next-week"));
    await flush();
    // Semaine suivante : seul le lundi est dans la borne (jusqu'au jeudi exclu : MONDAY + 10 = jeudi suivant inclus).
    expect(screen.getByTestId("calendar-day-2030-08-12")).toBeTruthy();
    expect(sectionDays()).toEqual([addDays(MONDAY, 7), addDays(MONDAY, 10)]);
    fireEvent.press(screen.getByTestId("calendar-next-week"));
    await flush();
    expect(sectionDays()).toEqual([]);
    expect(screen.getByTestId("calendar-week-empty")).toBeTruthy();
    fireEvent.press(screen.getByTestId("calendar-previous-week"));
    fireEvent.press(screen.getByTestId("calendar-previous-week"));
    await flush();
    expect(sectionDays()).toEqual([MONDAY, THURSDAY]);
  });

  it("liste continue : après la fin de la semaine, la semaine suivante ; le carrousel suit le défilement (recette du 20/11/2026, constat C)", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    await plan({
      entries: [entry(created.id)],
      repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: addDays(MONDAY, 10) } },
    });
    await renderCalendar();
    // Jours dessinés un par un après les premiers (recette du 23/12/2026).
    await waitFor(() => expect(allSectionDays()).toEqual([MONDAY, THURSDAY, addDays(MONDAY, 7), addDays(MONDAY, 10)]));
    allSectionDays().forEach((day, index) => {
      fireEvent(screen.getByTestId(`calendar-section-${day}`), "layout", { nativeEvent: { layout: { x: 0, y: index * 200, width: 400, height: 200 } } });
    });
    // Défilement de l'utilisateur (recette du 22/11/2026 : il remplace le placement initial sur le jour choisi).
    fireEvent(screen.getByTestId("calendar-week-list"), "scrollBeginDrag");
    fireEvent.scroll(screen.getByTestId("calendar-week-list"), {
      nativeEvent: { contentOffset: { x: 0, y: 400 }, contentSize: { width: 400, height: 3000 }, layoutMeasurement: { width: 400, height: 600 } },
    });
    await flush();
    expect(screen.getByTestId("calendar-day-2030-08-18")).toBeTruthy();
    expect(screen.getByTestId(`calendar-day-${addDays(MONDAY, 7)}`).props.accessibilityState).toEqual({ selected: true });
    // La liste n'est ni rechargée ni replacée : la semaine précédente reste au-dessus.
    expect(allSectionDays()[0]).toBe(MONDAY);
  });

  // D-553 (21/11/2026, Figma `12906:47`) : une carte par Séance ; parcours = ligne « Ⓟ nom de la Routine » et lien ; Routine à
  // une Séance : ni ligne ni lien ; déployé = composition seule, sans répéter le nom. [Repère « P » après le nom de la routine
  // sur la carte, nom de la séance au déployé (r20-recap) — remplacés.]
  it("parcours : une carte, ligne « Ⓟ nom de la Routine », rail et repères ; Routine à une Séance sans ligne ; déployé sans nom (D-553)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    const single = await plan({ name: "Matin", entries: [{ ...entry(a.id), id: "entry-single" }] });
    const parcours = await plan({ name: "Mobilité du matin", time: "10:00", entries: [entry(a.id), entry(b.id)] });
    await renderCalendar();
    const group = `${parcours.id}|${MONDAY}T10:00`;
    expect(screen.getByTestId(`calendar-parcours-${group}-name`).props.children).toBe("Mobilité du matin");
    // Contre-recette du 23/11/2026, lot 4 (constat e — « mettre la couleur du nom des parcours en gris, et pas en gras »).
    expect(StyleSheet.flatten(screen.getByTestId(`calendar-parcours-${group}-name`).props.style)).toMatchObject({
      fontFamily: "Inter_400Regular",
      fontWeight: "400",
      fontSize: 15,
      color: "#595E66",
    });
    expect(screen.getByTestId(`calendar-parcours-${group}-badge`)).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId(`calendar-parcours-${group}-link`).props.style)).toMatchObject({ width: 1, left: 22.5, backgroundColor: "#A5A9B4" });
    // Une carte pour le parcours ; rail jusqu'au milieu de la dernière photo, un repère au milieu de chacune (23/12/2026).
    expect(within(screen.getByTestId(`calendar-parcours-${group}`)).getAllByTestId(/-card-photo$/)).toHaveLength(2);
    expect(StyleSheet.flatten(screen.getByTestId(`calendar-parcours-${group}-step-1-rail`).props.style)).toMatchObject({ top: 0, bottom: 0 });
    expect(StyleSheet.flatten(screen.getByTestId(`calendar-parcours-${group}-step-2-rail`).props.style)).toMatchObject({ top: 0, height: 32 });
    expect(StyleSheet.flatten(screen.getByTestId(`calendar-parcours-${group}-step-2-dot`).props.style)).toMatchObject({ top: 28, width: 8, left: 19 });
    expect(screen.queryAllByTestId(/^calendar-parcours-.*-name$/)).toHaveLength(1);
    expect(screen.queryByTestId(`${card(single.id, MONDAY)}-parcours`)).toBeNull();
    // Titres : noms des Séances ; heure prévue pour la première, « — » pour la suivante.
    expect(screen.getByTestId(`calendar-item-${group}|1-card-name`).props.children).toBe("Alpha");
    expect(screen.getByTestId(`calendar-item-${group}|2-card-name`).props.children).toBe("Bravo");
    expect(timeOf(`calendar-item-${group}|1-card-time`)).toBe("10h00*");
    expect(screen.getByTestId(`calendar-item-${group}|2-card-time`).props.children).toBe("—");
    // Déployé : composition seule.
    fireEvent.press(screen.getByTestId(`${card(single.id, MONDAY)}-disclosure`));
    expect(screen.getByTestId(`calendar-item-${single.id}|${MONDAY}T08:00-composition`)).toBeTruthy();
    expect(screen.queryByTestId(`calendar-item-${single.id}|${MONDAY}T08:00-session-0-name`)).toBeNull();
  });

  // Contre-recette du 23/11/2026 (Hermann) — constat i : « Un parcours avec deux séances, une séance exécutée une fois sur deux.
  // […] Il faut afficher le parcours à chaque fois, une fois sur deux avec une séance et l'autre fois avec deux séances. » ;
  // constat j : « marquer un peu plus le trait horizontal de séparation des dates » ; constat k : « séance déployée dans un
  // parcours : étendre les deux traits verticaux de couleur de la séance à gauche et à droite ».
  it("parcours dont la rotation ne joue qu'une Séance : parcours à chaque créneau ; séance déployée dans la carte", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    const routine = await plan({
      name: "Alterné",
      repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: addDays(MONDAY, 10) } },
      entries: [entry(a.id), { id: "entry-b", sessionId: b.id, frequency: { x: 1, n: 2, positions: [1] } }],
    });
    await renderCalendar();
    const full = `${routine.id}|${MONDAY}T08:00`;
    const reduced = `${routine.id}|${THURSDAY}T08:00`;
    // Lundi : deux Séances ; jeudi : une seule, toujours sous la ligne « Ⓟ » du parcours.
    expect(screen.getByTestId(`calendar-parcours-${full}-name`).props.children).toBe("Alterné");
    expect(screen.getByTestId(`calendar-item-${full}|2-card-name`).props.children).toBe("Bravo");
    expect(screen.getByTestId(`calendar-parcours-${reduced}-name`).props.children).toBe("Alterné");
    expect(screen.getByTestId(`calendar-item-${reduced}|1-card-name`).props.children).toBe("Alpha");
    expect(screen.queryByTestId(`calendar-item-${reduced}|2-card`)).toBeNull();
    fireEvent.press(screen.getByTestId(`calendar-item-${full}|2-card-disclosure`));
    expect(within(screen.getByTestId(`calendar-parcours-${full}`)).getByTestId(`calendar-item-${full}|2-composition`)).toBeTruthy();
  });

  // D-553 (21/11/2026) : une carte par Séance, dans l'ordre de la liste ; « Démarrer » sur la première lance toute la chaîne
  // (D-534, inchangé) ; la suivante d'un parcours non lancé n'a aucune action (arbitrage 5). [Une carte par occurrence — remplacé.]
  it("routine à deux séances : une carte par Séance ; Démarrer la première lance la chaîne ; la suivante sans action (D-553, D-534)", async () => {
    const first = await sessions.createStructured(input("Zeta"));
    const second = await sessions.createStructured(input("Alpha"));
    const routine = await plan({ name: "Genou", entries: [entry(first.id), entry(second.id)] });
    await renderCalendar();
    const group = `${routine.id}|${MONDAY}T08:00`;
    expect(items()).toEqual([`calendar-item-${group}|1-swipe`, `calendar-item-${group}|2-swipe`]);
    expect(screen.getByTestId(`calendar-item-${group}|1-card-name`).props.children).toBe("Zeta");
    expect(screen.getByTestId(`calendar-item-${group}|2-card-name`).props.children).toBe("Alpha");
    // Un point par séance du jour.
    expect(screen.getAllByTestId(`calendar-day-${MONDAY}-dot`)).toHaveLength(2);
    // Statut par Séance : aucun statut de parcours.
    expect(screen.getByTestId(`calendar-item-${group}|1-card-status-UPCOMING`)).toBeTruthy();
    expect(screen.getByTestId(`calendar-item-${group}|2-card-status-UPCOMING`)).toBeTruthy();
    expect(screen.queryByTestId(`calendar-item-${group}|2-card-start`)).toBeNull();
    mockPush.mockClear();
    fireEvent.press(screen.getByTestId(`calendar-item-${group}|2-card-action-zone`));
    expect(mockPush).not.toHaveBeenCalled();
    fireEvent.press(screen.getByTestId(`calendar-item-${group}|1-card-start`));
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/execution", params: { sessionId: first.id, chain: `${first.id},${second.id}`, rank: "1", routineId: routine.id, occurrence: `${MONDAY}T08:00`, occurrenceDate: MONDAY } });
    // Le cadre gauche de n'importe quelle Séance ouvre la modification de tout le créneau (arbitrage 9).
    fireEvent.press(screen.getByTestId(`calendar-item-${group}|2-card-frame`));
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/planning", params: { routineId: routine.id, occurrenceKey: `${MONDAY}T08:00` } });
  });

  it("parcours commencé : Séance exécutée à son heure réelle, statut individuel ; la suivante « Rattraper » seule ; créneau non modifiable (D-553, arbitrage 8)", async () => {
    const first = await sessions.createStructured(input("Échauffement"));
    const second = await sessions.createStructured(input("Étirement"));
    const routine = await plan({ name: "Mobilité du matin", time: "14:00", entries: [entry(first.id), entry(second.id)] });
    const started = new Date(2030, 7, 5, 14, 7).toISOString();
    linked = [{ executionId: "x1", routineId: routine.id, occurrenceKey: `${MONDAY}T14:00`, rank: 1, sessionId: first.id, startedAt: started, businessStatus: "COMPLETED" }];
    everything = [
      {
        executionId: "x1",
        sessionId: first.id,
        sessionName: "Échauffement",
        startedAt: started,
        endedAt: new Date(2030, 7, 5, 14, 13, 10).toISOString(),
        businessStatus: "COMPLETED",
        link: { routineId: routine.id, occurrenceKey: `${MONDAY}T14:00`, rank: 1 },
      },
    ];
    await renderCalendar();
    const group = `${routine.id}|${MONDAY}T14:00`;
    expect(timeOf(`calendar-item-${group}|1-card-time`)).toBe("14h07*");
    expect(screen.getByTestId(`calendar-item-${group}|1-card-duration`).props.children).toBe(" · 6 min 10");
    expect(screen.getByTestId(`calendar-item-${group}|1-card-status-COMPLETED`)).toBeTruthy();
    expect(screen.getByTestId(`calendar-item-${group}|2-card-time`).props.children).toBe("—");
    // D-599 : icône de lecture, libellé d'accessibilité « Rattraper ».
    expect(screen.getByTestId(`calendar-item-${group}|2-card-start`).props.accessibilityLabel).toBe("Rattraper");
    fireEvent.press(screen.getByTestId(`calendar-item-${group}|2-card-start`));
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: "/execution",
      params: { sessionId: second.id, routineId: routine.id, occurrence: `${MONDAY}T14:00`, occurrenceRank: "2", occurrenceDate: MONDAY },
    });
    // Créneau commencé : le cadre gauche ne modifie rien ; la Séance exécutée ne se supprime pas.
    mockPush.mockClear();
    fireEvent.press(screen.getByTestId(`calendar-item-${group}|2-card-frame`));
    expect(mockPush).not.toHaveBeenCalled();
    fireEvent(screen.getByTestId(`calendar-item-${group}|1-swipe-card`), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    expect(screen.queryByText("Supprimer cette séance")).toBeNull();
  });

  // D-714 (23/12/2026) : cas de l'Historique (passé, date réelle). [Agenda (D-553) — remplacé.]
  it("Séance seule rattrapée plus tard : carte à sa date et heure réelles, même si le créneau est avant la période (D-553, § 3)", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    const routine = await plan({ startDate: addDays(MONDAY, -3), time: "08:00", entries: [entry(created.id)] });
    const key = `${addDays(MONDAY, -3)}T08:00`;
    const started = new Date(2030, 7, 6, 18, 20).toISOString();
    linked = [{ executionId: "c1", routineId: routine.id, occurrenceKey: key, rank: 1, sessionId: created.id, startedAt: started, businessStatus: "COMPLETED" }];
    everything = [
      { executionId: "c1", sessionId: created.id, sessionName: "Gainage", startedAt: started, endedAt: new Date(2030, 7, 6, 18, 30).toISOString(), businessStatus: "COMPLETED", link: { routineId: routine.id, occurrenceKey: key, rank: 1 } },
    ];
    await renderCalendar("history");
    expect(sectionDays()).toEqual([addDays(MONDAY, 1)]);
    expect(timeOf(`calendar-item-${routine.id}|${key}-card-time`)).toBe("18h20*");
    expect(screen.getByTestId(`calendar-item-${routine.id}|${key}-card-status-COMPLETED`)).toBeTruthy();
  });

  it("supprimer une Séance de parcours : elle seule ; la dernière supprime le créneau, sans ligne Ⓟ seule (D-553, arbitrage 9)", async () => {
    const first = await sessions.createStructured(input("Alpha"));
    const second = await sessions.createStructured(input("Bravo"));
    const routine = await plan({ name: "Genou", entries: [entry(first.id), entry(second.id)] });
    await renderCalendar();
    const group = `${routine.id}|${MONDAY}T08:00`;
    fireEvent(screen.getByTestId(`calendar-item-${group}|2-swipe-card`), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    expect(screen.getByText("Supprimer cette séance")).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByText("Confirmer"));
    });
    await flush();
    expect(screen.queryByTestId(`calendar-item-${group}|2-card`)).toBeNull();
    expect(screen.getByTestId(`calendar-item-${group}|1-card-name`).props.children).toBe("Alpha");
    // L'occurrence a encore deux séances dans la routine (l'une désactivée) : elle reste un parcours avec sa ligne Ⓟ.
    expect(screen.getByTestId(`calendar-parcours-${group}-name`)).toBeTruthy();
    fireEvent(screen.getByTestId(`calendar-item-${group}|1-swipe-card`), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    await act(async () => {
      fireEvent.press(screen.getByText("Confirmer"));
    });
    await flush();
    expect(screen.queryByTestId(/^calendar-parcours-/)).toBeNull();
    expect(items()).toEqual([]);
    expect((await planning.getRoutine(routine.id))?.exclusions).toEqual([`${MONDAY}T08:00`]);
  });

  // D-560 (22/11/2026), développé le 23/11/2026 : l'Exécution hors planification porte la spécialité comme les autres cartes et une
  // astérisque à l'heure. [« Hors planification » en ligne 2 (D-553) — remplacé.]
  // D-714 (23/12/2026) : cas de l'Historique (passé, date réelle). [Agenda (D-553) — remplacé.]
  it("Exécution hors planification : carte à l'heure réelle, « Hors planification » en bas, zones comme les autres cartes ; masquée par un filtre actif (D-553, § 4 et § 5 ; D-560)", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    const other = await sessions.createStructured(input("Dos"));
    const routine = await plan({ entries: [entry(other.id)] });
    const at = (hours: number, minutes: number) => new Date(2030, 7, 5, hours, minutes).toISOString();
    everything = [
      { executionId: "f1", sessionId: created.id, sessionName: "Gainage", startedAt: at(17, 5), endedAt: at(17, 20), businessStatus: "COMPLETED", link: null },
      // Deux Exécutions de la même Séance restent distinctes.
      { executionId: "f2", sessionId: created.id, sessionName: "Gainage", startedAt: at(19, 0), endedAt: at(19, 5), businessStatus: "PARTIAL", link: null },
      // Exécution non terminée : pas de carte.
      { executionId: "f3", sessionId: created.id, sessionName: "Gainage", startedAt: at(20, 0), endedAt: null, businessStatus: null, link: null },
    ];
    await renderCalendar("history");
    // 23/12/2026 : « Hors planification » en bas de carte. [Astérisque (D-560) — remplacé.]
    expect(timeOf("calendar-item-free|f1-card-time")).toBe("17h05");
    expect(screen.getByTestId("calendar-item-free|f1-card-footer-mention").props.children).toBe("Hors planification");
    expect(screen.getByTestId("calendar-item-free|f1-card-name").props.children).toBe("Gainage");
    // D-714 : le créneau à venir de la routine n'est pas dans l'Historique.
    expect(screen.queryByTestId(`${card(routine.id, MONDAY)}-detail`)).toBeNull();
    expect(screen.getByTestId("calendar-item-free|f1-swipe-card").props.accessibilityLabel).toContain(", hors planification");
    expect(screen.getByTestId("calendar-item-free|f2-card-status-PARTIAL")).toBeTruthy();
    expect(screen.queryByTestId("calendar-item-free|f3-card")).toBeNull();
    // Ordre chronologique, comme l'Agenda (Hermann, 23/12/2026). [Du plus récent au plus ancien — remplacé.]
    expect(items()).toEqual(["calendar-item-free|f1-swipe", "calendar-item-free|f2-swipe"]);
    // Ni modification, ni action glissée.
    mockPush.mockClear();
    fireEvent.press(screen.getByTestId("calendar-item-free|f1-card-frame"));
    expect(mockPush).not.toHaveBeenCalled();
    // Filtre actif : seules les Séances des routines choisies.
    setAgendaRoutineFilter(new Set([routine.id]));
    await renderCalendar("history");
    expect(screen.queryAllByTestId("calendar-item-free|f1-swipe")).toHaveLength(0);
  });

  // D-560 (22/11/2026), développé le 23/11/2026 : créneau ajouté à la main hors répétition (RM-273) et créneau unique (D-559 ;
  // Hermann, 23/11/2026 : « Oui. C'est le même concept ») — astérisque à l'heure, « ajouté hors répétition » au lecteur d'écran ;
  // créneau de la répétition sans marque. [Créneau unique non marqué (D-560, choix de Claude) — remplacé le 23/11/2026]
  it("D-560 : créneau ajouté et créneau unique marqués d'une astérisque (9 pour 12) ; créneau de la répétition non marqué", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    const other = await sessions.createStructured(input("Dos"));
    const weekly = await plan({ entries: [entry(created.id)], repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "FOR", count: 1 } } });
    const single = await plan({ entries: [entry(other.id)], time: "18:30", startDate: THURSDAY });
    const added = await planning.addOccurrence(weekly.id, {
      date: MONDAY,
      time: "17:05",
      sessions: [{ sessionId: created.id, entryId: `entry-${created.id}`, origin: "ROUTINE", active: true }],
      reminderMinutes: null,
    });
    expect(added.status).toBe("SAVED");
    await renderCalendar();
    const regular = card(weekly.id, MONDAY);
    const extra = `${card(weekly.id, MONDAY, "17:05+A1")}-time`;
    expect(timeOf(`${regular}-time`)).toBe("8h00");
    expect(timeOf(extra)).toBe("17h05*");
    expect(timeOf(`${card(single.id, THURSDAY, "18:30")}-time`)).toBe("18h30*");
    const mark = screen.getByTestId(`${extra}-mark`);
    expect(mark.props.children).toBe("*");
    // Même couleur que l'heure (héritée du texte de l'heure), plus petite : 9 pour 12.
    expect(StyleSheet.flatten(mark.props.style)).toEqual({ fontSize: 9 });
    expect(StyleSheet.flatten(screen.getByTestId(extra).props.style)).toMatchObject({ fontSize: 12 });
    // Lecteur d'écran.
    expect(screen.getByTestId(`calendar-item-${weekly.id}|${MONDAY}T08:00-swipe-card`).props.accessibilityLabel).not.toMatch(/hors/);
    expect(screen.getByTestId(extra.replace(/-card-time$/, "-swipe-card")).props.accessibilityLabel).toContain(", ajouté hors répétition");
    expect(screen.getByTestId(`calendar-item-${single.id}|${THURSDAY}T18:30-swipe-card`).props.accessibilityLabel).toContain(", ajouté hors répétition");
  });

  it("Démarrer ouvre l'Exécution PRE-10 ; la carte ouvre la modification ; Dupliquer ouvre un brouillon", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    const routine = await plan({ entries: [entry(created.id)] });
    await renderCalendar();
    fireEvent.press(screen.getByTestId(`${card(routine.id, MONDAY)}-start`));
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/execution", params: { sessionId: created.id, routineId: routine.id, occurrence: `${MONDAY}T08:00`, occurrenceDate: MONDAY } });
    fireEvent.press(swipeCard(routine.id, MONDAY));
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/planning", params: { routineId: routine.id, occurrenceKey: `${MONDAY}T08:00` } });
    fireEvent(swipeCard(routine.id, MONDAY), "accessibilityAction", { nativeEvent: { actionName: "duplicate" } });
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/planning", params: { duplicateOf: routine.id } });
  });

  // Recette iPhone du 26/11/2026 (soir), remarque d — « Agenda, glissé gauche : doit aussi être actif pour les planifications de
  // l'agenda » ; arbitrage de Hermann du 27/11/2026 (option B) : ligne Ⓟ glissée, « Dupliquer » et « Supprimer » (tout le créneau).
  it("ligne Ⓟ d'un parcours : règle unique du glisser ; Dupliquer la routine ; Supprimer tout le créneau, trace par Séance (27/11/2026)", async () => {
    const first = await sessions.createStructured(input("Alpha"));
    const second = await sessions.createStructured(input("Bravo"));
    const routine = await plan({
      name: "Genou",
      entries: [entry(first.id), entry(second.id)],
      repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: addDays(MONDAY, 30) } },
    });
    await renderCalendar();
    const group = `${routine.id}|${MONDAY}T08:00`;
    const row = `calendar-parcours-${group}-swipe`;
    expectSwipeRevealRule(row);
    expect(mockPush).not.toHaveBeenCalled();
    fireEvent(screen.getByTestId(`${row}-card`), "accessibilityAction", { nativeEvent: { actionName: "duplicate" } });
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/planning", params: { duplicateOf: routine.id } });
    fireEvent(screen.getByTestId(`${row}-card`), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    expect(screen.getByText("Supprimer ce créneau")).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByText("Confirmer"));
    });
    await flush();
    // D-568 : les deux Séances restent à leur heure, « Supprimées » ; le jeudi est intact.
    expect(screen.getByTestId(`calendar-item-${group}|s0-card-status-DELETED`)).toBeTruthy();
    expect(screen.getByTestId(`calendar-item-${group}|s1-card-status-DELETED`)).toBeTruthy();
    expect(screen.getByTestId(`calendar-item-${routine.id}|${THURSDAY}T08:00|1-card-start-slot`)).toBeTruthy();
    // Plus rien à supprimer : la ligne Ⓟ ne propose plus que « Dupliquer ».
    fireEvent(screen.getByTestId(`${row}-card`), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    expect(screen.queryByText("Supprimer ce créneau")).toBeNull();
  });

  it("ligne Ⓟ d'un parcours commencé : « Supprimer » absent, « Dupliquer » présent (D-537, 27/11/2026)", async () => {
    const first = await sessions.createStructured(input("Échauffement"));
    const second = await sessions.createStructured(input("Étirement"));
    const routine = await plan({ name: "Mobilité du matin", time: "14:00", entries: [entry(first.id), entry(second.id)] });
    const started = new Date(2030, 7, 5, 14, 7).toISOString();
    linked = [{ executionId: "x1", routineId: routine.id, occurrenceKey: `${MONDAY}T14:00`, rank: 1, sessionId: first.id, startedAt: started, businessStatus: "COMPLETED" }];
    everything = [
      {
        executionId: "x1",
        sessionId: first.id,
        sessionName: "Échauffement",
        startedAt: started,
        endedAt: new Date(2030, 7, 5, 14, 13, 10).toISOString(),
        businessStatus: "COMPLETED",
        link: { routineId: routine.id, occurrenceKey: `${MONDAY}T14:00`, rank: 1 },
      },
    ];
    await renderCalendar();
    const row = `calendar-parcours-${routine.id}|${MONDAY}T14:00-swipe`;
    fireEvent(screen.getByTestId(`${row}-card`), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    expect(screen.queryByText("Supprimer ce créneau")).toBeNull();
    fireEvent(screen.getByTestId(`${row}-card`), "accessibilityAction", { nativeEvent: { actionName: "duplicate" } });
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/planning", params: { duplicateOf: routine.id } });
  });

  it("recette du 26/11/2026 (après-midi) : règle unique du glisser-pour-options — geste court, lancer, diagonale, sans rebond", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    const routine = await plan({ entries: [entry(created.id)] });
    await renderCalendar();
    expectSwipeRevealRule(swipeCard(routine.id, MONDAY).props.testID.replace(/-card$/, ""));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("supprimer depuis l'Agenda : seule l'occurrence est retirée, la routine reste (recette du 20/11/2026, constat D)", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    const routine = await plan({ entries: [entry(created.id)] });
    await renderCalendar();
    fireEvent(swipeCard(routine.id, MONDAY), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    // r21-supprimer : « Supprimer ce créneau » ; recette du 20/11/2026 : « Annuler » et « Confirmer » côte à côte, même format.
    expect(screen.getByText("Supprimer ce créneau")).toBeTruthy();
    expect(within(screen.getByTestId("planning-delete-occurrence-actions")).getByTestId("planning-delete-occurrence-cancel")).toBeTruthy();
    expect(within(screen.getByTestId("planning-delete-occurrence-actions")).getByLabelText("Annuler")).toBeTruthy();
    expect(within(screen.getByTestId("planning-delete-occurrence-actions")).getByLabelText("Confirmer")).toBeTruthy();
    fireEvent.press(screen.getByText("Annuler"));
    expect(sectionDays()).toEqual([MONDAY]);
    fireEvent(swipeCard(routine.id, MONDAY), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    fireEvent.press(screen.getByText("Confirmer"));
    await flush();
    expect(sectionDays()).toEqual([]);
    // La routine reste (au Journal) ; son unique créneau est retiré. La Séance source est conservée (RM-050).
    expect((await planning.getRoutine(routine.id))?.exclusions).toEqual([`${MONDAY}T08:00`]);
    expect(await sessions.findById(created.id)).not.toBeNull();
  });

  it("planification périodique : un seul choix, l'occurrence ; les autres restent (constat D)", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    const routine = await plan({
      entries: [entry(created.id)],
      repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: addDays(MONDAY, 30) } },
    });
    await renderCalendar();
    fireEvent(swipeCard(routine.id, MONDAY), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    expect(screen.queryByText("Toutes les occurrences à venir")).toBeNull();
    fireEvent.press(screen.getByText("Confirmer"));
    await flush();
    // D-568 / RM-276 (23/11/2026) : l'occurrence prévue par la répétition reste à son heure, « Supprimée » (trace), sans retrait.
    // [Occurrence retirée (`exclusions`), lundi vide — remplacé.]
    expect(sectionDays()).toEqual([MONDAY, THURSDAY]);
    expect(screen.getByTestId(`${card(routine.id, MONDAY)}-status-DELETED`)).toBeTruthy();
    expect((await planning.getRoutine(routine.id))?.exclusions).toEqual([]);
    fireEvent.press(screen.getByTestId("calendar-next-week"));
    await flush();
    expect(sectionDays()).toEqual([addDays(MONDAY, 7), addDays(MONDAY, 10)]);
  });

  // D-568 / RM-276 (Hermann, 23/11/2026 ; Figma `12906:124`, « Dos et mobilité » du mardi 17) : trace d'une occurrence supprimée.
  it("occurrence supprimée avec trace : carte grise « Supprimée » à l'heure prévue, sans point ; le glisser propose « Rétablir » seul (D-568)", async () => {
    const created = await sessions.createStructured(input("Dos et mobilité"));
    const routine = await plan({
      time: "18:30",
      entries: [entry(created.id)],
      repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: addDays(MONDAY, 30) } },
    });
    await renderCalendar();
    const id = `${card(routine.id, MONDAY, "18:30")}`;
    fireEvent(swipeCard(routine.id, MONDAY), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    fireEvent.press(screen.getByText("Confirmer"));
    await flush();
    expect(screen.getByTestId(`${id}-status-DELETED`)).toBeTruthy();
    expect(screen.getByTestId(`${id}-time`).props.children).toBe("18h30");
    expect(screen.getByTestId(`${id}-status-icon`).props.accessibilityLabel).toBe("Supprimée"); // D-599
    expect(screen.queryByTestId(`${id}-start`)).toBeNull();
    // Photo atténuée et texte gris. [Cadre teinté — remplacé le 23/12/2026.]
    expect(StyleSheet.flatten(screen.getByTestId(`${id}-photo`).props.style)).toMatchObject({ opacity: 0.5 });
    expect(StyleSheet.flatten(screen.getByTestId(`${id}-name`).props.style)).toMatchObject({ color: "#8F949E" });
    expect(StyleSheet.flatten(screen.getByTestId(`${id}-time`).props.style)).toMatchObject({ color: "#8F949E" });
    // Figma `12906:184` : une Séance supprimée n'a pas de point dans la rangée des jours.
    expect(screen.queryAllByTestId(`calendar-day-${MONDAY}-dot`)).toHaveLength(0);
    // Le cadre n'ouvre rien ; le glisser ne propose que « Rétablir ».
    mockPush.mockClear();
    fireEvent.press(screen.getByTestId(`${id}-frame`));
    expect(mockPush).not.toHaveBeenCalled();
    const actions = (swipeCard(routine.id, MONDAY).props.accessibilityActions as readonly { name: string }[]).map((action) => action.name);
    expect(actions).toContain("restore");
    expect(actions).not.toContain("delete");
    expect(actions).not.toContain("duplicate");
    fireEvent(swipeCard(routine.id, MONDAY), "accessibilityAction", { nativeEvent: { actionName: "restore" } });
    await flush();
    expect(screen.getByTestId(`${id}-status-UPCOMING`)).toBeTruthy();
    expect(screen.getAllByTestId(`calendar-day-${MONDAY}-dot`)).toHaveLength(1);
    expect((await planning.getRoutine(routine.id))?.overrides ?? []).toEqual([]);
  });

  it("parcours prévu par la répétition : trace par Séance ; toutes supprimées, le créneau entier reste visible, supprimé (D-568)", async () => {
    const first = await sessions.createStructured(input("Alpha"));
    const second = await sessions.createStructured(input("Bravo"));
    const routine = await plan({
      name: "Genou",
      entries: [entry(first.id), entry(second.id)],
      repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: addDays(MONDAY, 14) } },
    });
    await renderCalendar();
    const group = `${routine.id}|${MONDAY}T08:00`;
    fireEvent(screen.getByTestId(`calendar-item-${group}|2-swipe-card`), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    await act(async () => {
      fireEvent.press(screen.getByText("Confirmer"));
    });
    await flush();
    // Bravo : trace grise à son rang ; Alpha reste prévue.
    expect(screen.getByTestId(`calendar-item-${group}|s1-card-status-DELETED`)).toBeTruthy();
    expect(screen.getByTestId(`calendar-item-${group}|s1-card-time`).props.children).toBe("—");
    expect(screen.getByTestId(`calendar-item-${group}|1-card-status-UPCOMING`)).toBeTruthy();
    fireEvent(screen.getByTestId(`calendar-item-${group}|1-swipe-card`), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    await act(async () => {
      fireEvent.press(screen.getByText("Confirmer"));
    });
    await flush();
    // Toutes supprimées : le créneau reste visible (ligne « Ⓟ », deux cartes « Supprimée »). [« La dernière Séance supprimée
    // supprime le créneau » — remplacé pour un créneau de la répétition.]
    expect(screen.getByTestId(`calendar-parcours-${group}-name`)).toBeTruthy();
    expect(screen.getByTestId(`calendar-item-${group}|s0-card-status-DELETED`)).toBeTruthy();
    expect(screen.getByTestId(`calendar-item-${group}|s1-card-status-DELETED`)).toBeTruthy();
    expect(screen.getByTestId(`calendar-item-${group}|s0-card-time`).props.children).toBe("8h00");
    expect((await planning.getRoutine(routine.id))?.exclusions).toEqual([]);
    // Rétablir une Séance : elle redevient prévue, l'autre reste supprimée.
    fireEvent(screen.getByTestId(`calendar-item-${group}|s0-swipe-card`), "accessibilityAction", { nativeEvent: { actionName: "restore" } });
    await flush();
    expect(screen.getByTestId(`calendar-item-${group}|1-card-status-UPCOMING`)).toBeTruthy();
    expect(screen.getByTestId(`calendar-item-${group}|s1-card-status-DELETED`)).toBeTruthy();
  });

  // D-718 (Hermann, 27/12/2026 : « Routine à séance unique : terminée à la confirmation. Les créneaux à venir sont retirés. ») :
  // l'archivage confirmé termine la routine (`endRoutine`, appelé par le Catalogue). [Séance archivée : occurrences masquées, routine
  // laissée active — remplacé.]
  it("Séance archivée seule d'une routine : routine terminée, ses créneaux à venir ne sont plus proposés", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    const routine = await plan({ entries: [entry(created.id)] });
    await new SessionService(sessions).archiveSession(created.id);
    await planning.endRoutine(routine.id);
    await renderCalendar();
    expect(sectionDays()).toEqual([]);
    expect(await planning.getRoutine(routine.id)).not.toBeNull();
  });

  // D-718 : « la séance archivée reste dans les créneaux à venir, grisée, avec la mention « archivée ». Au lancement du parcours,
  // elle est sautée » ; restaurée, elle redevient disponible.
  it("parcours : séance archivée grisée « archivée », sautée au lancement ; restaurée, de nouveau jouée", async () => {
    const first = await sessions.createStructured(input("Air squat"));
    const second = await sessions.createStructured(input("Renforcement"));
    const routine = await plan({ entries: [entry(first.id), entry(second.id)] });
    const service = new SessionService(sessions);
    await service.archiveSession(first.id);
    await renderCalendar();
    const key = `${routine.id}|${MONDAY}T08:00`;
    expect(screen.getByTestId(`calendar-item-${key}|a0-card-name`).props.children).toBe("Air squat");
    expect(String(screen.getByTestId(`calendar-item-${key}|a0-card-date`).props.children)).toBe(" · archivée");
    expect(StyleSheet.flatten(screen.getByTestId(`calendar-item-${key}|a0-card-photo`).props.style)).toMatchObject({ opacity: 0.5 });
    expect(screen.queryByTestId(`calendar-item-${key}|a0-card-start`)).toBeNull();
    fireEvent.press(screen.getByTestId(`calendar-item-${key}|1-card-start`));
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/execution", params: expect.objectContaining({ sessionId: second.id }) });
    expect((mockPush.mock.calls.at(-1)![0] as { params: { chain?: string } }).params.chain).toBeUndefined();
    screen.unmount();
    await service.restoreSession(first.id);
    await renderCalendar();
    expect(screen.queryByTestId(`calendar-item-${key}|a0-card`)).toBeNull();
    fireEvent.press(screen.getByTestId(`calendar-item-${key}|1-card-start`));
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/execution", params: expect.objectContaining({ sessionId: first.id, chain: `${first.id},${second.id}` }) });
  });

  // Recette iPhone du 04/12/2026 (remarque q, Hermann : « Agenda, passage d'un jour à l'autre : décalage entre le moment où on
  // appuie et le moment où la liste défile ») : toucher un jour ne redessine pas les sections de la liste (même élément mémoïsé,
  // même gestionnaire de mise en page) ; le jour touché reste placé en tête quand sa section se remet en page. Jest n'exerce ni
  // la mise en page ni la latence : vérification sur iPhone nécessaire.
  it("toucher un jour : sections de la liste inchangées, jour touché placé en tête à la mise en page de sa section", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    await plan({ entries: [entry(created.id)], repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: addDays(MONDAY, 6) } } });
    await renderCalendar();
    expect(sectionDays()).toEqual([MONDAY, THURSDAY]);
    const handlers = () => [MONDAY, THURSDAY].map((day) => screen.getByTestId(`calendar-section-${day}`).props.onLayout as unknown);
    const before = handlers();
    const scrollTo = jest.spyOn(screen.UNSAFE_getByType(ScrollView).instance as { scrollTo: (options: object) => void }, "scrollTo");
    fireEvent.press(screen.getByTestId(`calendar-day-${THURSDAY}`));
    expect(screen.getByTestId(`calendar-day-${THURSDAY}`).props.accessibilityState).toMatchObject({ selected: true });
    handlers().forEach((handler, index) => expect(handler).toBe(before[index]));
    // Mise en page de la section du jeudi après le toucher : elle passe en tête (sous la part fondue de la bande).
    fireEvent(screen.getByTestId(`calendar-section-${THURSDAY}`), "layout", { nativeEvent: { layout: { x: 0, y: 600, width: 400, height: 200 } } });
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ animated: false }));
    expect((scrollTo.mock.calls.at(-1)![0] as { y: number }).y).toBeGreaterThan(0);
    scrollTo.mockRestore();
  });

  it("sélection d'un jour : il devient le jour sélectionné", async () => {
    await renderCalendar();
    fireEvent.press(screen.getByTestId(`calendar-day-${THURSDAY}`));
    expect(screen.getByTestId(`calendar-day-${THURSDAY}`).props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId(`calendar-day-${MONDAY}`).props.accessibilityState).toMatchObject({ selected: false });
  });

  // UI-FAB-01 (D-559) : bouton flottant calendrier « + » — créer un créneau unique au jour sélectionné : planification
  // pré-remplie à ce jour, sans répétition (répétition « Aucune » par défaut). Le créneau porte l'astérisque « hors routine »
  // (D-560, inchangé : `agendaCards` et `RoutineAgendaCard`, tests du 23/11/2026).
  it("bouton flottant : créer un créneau unique au jour sélectionné, sans répétition (D-559)", async () => {
    await renderCalendar();
    expect(screen.getByTestId("floating-create-glyph-calendar")).toBeTruthy();
    fireEvent.press(screen.getByTestId(`calendar-day-${THURSDAY}`));
    fireEvent.press(screen.getByLabelText(strings.shared.floatingCreate.createSlot));
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/planning", params: { date: THURSDAY } });
    expect(initialDraft(THURSDAY, [], new Date()).repetitionOn).toBe(false);
  });

  // Maquette du 23/12/2026. [Mois et doubles flèches (D-538, q23-mois, c33-agenda-mois) — remplacés par la semaine et le calendrier.]
  it("navigation : « Semaine du … » entre deux flèches ; la toucher ouvre le calendrier natif ; bouton « Aujourd'hui »", async () => {
    await renderCalendar();
    expect(screen.queryByTestId("calendar-next-month")).toBeNull();
    expect(screen.queryByTestId("calendar-date-panel")).toBeNull();
    fireEvent.press(screen.getByTestId("calendar-week-choose"));
    expect(screen.UNSAFE_getByType(DatePicker).props.range).toBeUndefined();
    act(() => screen.UNSAFE_getByType(DatePicker).props.onDateChange!(new Date(2030, 8, 1, 12, 0)));
    await flush();
    expect(screen.queryByTestId("calendar-date-panel")).toBeNull();
    expect(screen.getByTestId("calendar-week-label").props.children).toBe("Semaine du 26 au 1er sept. 2030");
    expect(screen.getByTestId("calendar-day-2030-09-01").props.accessibilityState).toMatchObject({ selected: true });
    // D-538 : « Aujourd'hui » est une icône calendrier portant le numéro du jour courant ; bleue sur un autre jour, grise sur
    // le jour courant ; elle ramène au jour courant et à sa semaine.
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    expect(screen.getByTestId("calendar-today").props.accessibilityLabel).toBe("Aujourd’hui");
    expect(screen.getByTestId("calendar-today-icon-number").props.children).toBe(now.getDate());
    expect(screen.getByTestId("calendar-today-icon-other")).toBeTruthy();
    fireEvent.press(screen.getByTestId("calendar-today"));
    await flush();
    expect(screen.getByTestId("calendar-today-icon-current")).toBeTruthy();
    expect(screen.getByTestId(`calendar-day-${today}`).props.accessibilityState).toMatchObject({ selected: true });
    // Jours de 44 × 54 ; jour choisi blanc dans l'Agenda, texte noir ; autres sans fond.
    expect(StyleSheet.flatten(screen.getByTestId(`calendar-day-${today}`).props.style)).toMatchObject({ width: 44, height: 54, borderRadius: 10, backgroundColor: "#FFFFFF" });
    const otherDay = addDays(mondayOf(today), mondayOf(today) === today ? 1 : 0);
    expect(StyleSheet.flatten(screen.getByTestId(`calendar-day-${otherDay}`).props.style).backgroundColor).toBeUndefined();
  });

  // D-554 (21/11/2026) : trois onglets Journal · Agenda · Plan, emplacements égaux de la barre (x = 16, 139, 262). [D-542 : deux
  // onglets d'un tiers, centrés — remplacé.]
  it("barre de titre à onglets : Journal · Agenda · Plan (D-554), Agenda actif, composant partagé des Catalogues (D-532)", async () => {
    const onChangeView = jest.fn();
    const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
    render(
      <TestSafeAreaProvider>
        <SessionServiceContext.Provider value={new SessionService(sessions)}>
          <ReferentialServiceContext.Provider value={referentials}>
            <PlanningServiceContext.Provider value={planning}>
              <CalendarWeekScreen initialDay={MONDAY} onChangeView={onChangeView} />
            </PlanningServiceContext.Provider>
          </ReferentialServiceContext.Provider>
        </SessionServiceContext.Provider>
      </TestSafeAreaProvider>,
    );
    await flush();
    const tab = (value: string) => screen.getByTestId(`calendar-view-row-${value}`);
    expect(screen.getByTestId("calendar-view-row").props.accessibilityRole).toBe("tablist");
    // [« Journal » — remplacé le 02/12/2026 (Hermann : « Routines »).]
    expect(screen.getByTestId("calendar-view-row-day-label").props.children).toBe("Routines");
    expect(screen.getByTestId("calendar-view-row-week-label").props.children).toBe("Agenda");
    expect(screen.getByTestId("calendar-view-row-plan-label").props.children).toBe("Plan");
    // D-714 (23/12/2026) : Routines · Historique · Agenda · Plan.
    expect(screen.getByTestId("calendar-view-row-history-label").props.children).toBe("Historique");
    const order = screen
      .getByTestId("calendar-view-row")
      .findAll((node) => typeof node.props.testID === "string" && /^calendar-view-row-[a-z]+-label$/u.test(node.props.testID))
      .map((node) => node.props.children as string)
      .filter((label, index, all) => all.indexOf(label) === index);
    expect(order).toEqual(["Routines", "Historique", "Agenda", "Plan"]);
    expect(screen.queryByText("Vue d’ensemble")).toBeNull();
    // Largeur selon le libellé (maquette du 23/12/2026). [Emplacements égaux — remplacé pour le Calendrier.]
    expect(StyleSheet.flatten(screen.getByTestId("calendar-view-row").props.style).justifyContent).toBeUndefined();
    const slot = StyleSheet.flatten(screen.getByTestId("calendar-view-row-plan-slot").props.style);
    expect(slot).toMatchObject({ flexGrow: 1, flexBasis: "auto" });
    expect(tab("week").props.accessibilityState).toMatchObject({ selected: true });
    expect(tab("plan").props.accessibilityState).toMatchObject({ selected: false });
    fireEvent.press(tab("plan"));
    expect(onChangeView).toHaveBeenLastCalledWith("plan");
    fireEvent.press(tab("day"));
    expect(onChangeView).toHaveBeenLastCalledWith("journal");
    fireEvent.press(tab("history"));
    expect(onChangeView).toHaveBeenLastCalledWith("history");
  });

  // Figma `15714:28800` (23/12/2026). [Zone à flèches de part et d'autre des jours (D-555, D-559) — remplacée.]
  it("bande pleine : semaine centrée, entonnoir en miroir d'Aujourd'hui, sept jours sur toute la largeur, deux filets", async () => {
    await renderCalendar();
    expect(screen.queryByTestId("screen-context-band-fade")).toBeNull();
    const nav = StyleSheet.flatten(screen.getByTestId("calendar-week-navigation").props.style);
    expect(nav.left).toBe(nav.right);
    expect(StyleSheet.flatten(screen.getByTestId("calendar-day-bar").props.style)).toMatchObject({ left: 0, right: 0, justifyContent: "space-between" });
    expect(StyleSheet.flatten(screen.getByTestId("calendar-week-separator").props.style)).toMatchObject({ top: 44, height: 1, left: -16, right: -16 });
    expect(StyleSheet.flatten(screen.getByTestId("calendar-band-separator").props.style)).toMatchObject({ bottom: 0, height: 1 });
    const today = StyleSheet.flatten(screen.getByTestId("calendar-today").props.style);
    const filter = StyleSheet.flatten(screen.getByTestId("calendar-routine-filter").props.style);
    expect(today.left).toBe(filter.right);
    expect(filter.top).toBe(today.top);
    expect(filter.top + filter.height / 2).toBe(nav.top + nav.height / 2);
    expect(screen.queryByTestId("calendar-plan")).toBeNull();
    expect(screen.getByTestId("calendar-routine-filter-inactive")).toBeTruthy();
    // Icône sans filtre : contour bleu #0508E5 (composant Figma `icon/filtre-routine`, État=Inactif). [Contour gris #333333 — remplacé.]
    const svg = readFileSync(join(__dirname, "../../../../assets/icons/icon-filtre-routine.svg"), "utf8");
    expect(svg).toContain('stroke="#0508E5"');
    expect(svg).not.toContain("fill=\"#0508E5\"");
  });

  // Maquettes du 23/12/2026 (Figma `15714:28800`, `15714:29221`).
  it("Historique : même tri et même défilement que l'Agenda, sans « + » ; semaine précédente par la flèche, sur son lundi", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    const free = (id: string, day: string) => {
      const [year, month, date] = day.split("-").map(Number) as [number, number, number];
      return {
        executionId: id,
        sessionId: created.id,
        sessionName: "Gainage",
        startedAt: new Date(year, month - 1, date, 9, 0).toISOString(),
        endedAt: new Date(year, month - 1, date, 9, 5).toISOString(),
        businessStatus: "COMPLETED" as const,
        link: null,
      };
    };
    everything = [free("a", MONDAY), free("b", THURSDAY), free("c", addDays(MONDAY, -3)), free("d", addDays(MONDAY, -20))];
    await renderCalendar("history");
    expect(screen.queryByTestId("floating-create-glyph-calendar")).toBeNull();
    // Même logique que l'Agenda (Hermann, 23/12/2026) : depuis la semaine affichée, ordre chronologique. [Inversé — remplacé.]
    expect(allSectionDays()).toEqual([MONDAY, THURSDAY]);
    expect(StyleSheet.flatten(screen.getByTestId(`calendar-day-${MONDAY}`).props.style)).toMatchObject({ backgroundColor: "#CCEDD9" });
    expect(StyleSheet.flatten(screen.getByTestId(`calendar-day-${THURSDAY}-dot`).props.style)).toMatchObject({ backgroundColor: "#1A995C" });
    // Semaine précédente : la flèche, qui choisit le lundi, comme l'Agenda ; la liste continue vers les semaines suivantes.
    fireEvent.press(screen.getByTestId("calendar-previous-week"));
    await flush();
    expect(allSectionDays()).toEqual([addDays(MONDAY, -3), MONDAY, THURSDAY]);
    expect(screen.getByTestId(`calendar-day-${addDays(MONDAY, -7)}`).props.accessibilityState).toMatchObject({ selected: true });
  });

  // Hermann, 23/12/2026 : « Je ne vois plus les paliers qui étaient affichés et ni les phases. »
  it("Agenda : programme, phase et palier en bas de carte", async () => {
    const created = await sessions.createStructured(input("Push press"));
    const routine = await plan({ entries: [entry(created.id)] });
    const agendaData = planning.agendaData.bind(planning);
    const spy = jest.spyOn(planning, "agendaData").mockImplementation(async (start, end) => {
      const data = await agendaData(start, end);
      return { ...data, routines: data.routines.map((item) => ({ ...item, programId: "p" })) };
    });
    const programs = {
      // D-714 précisé (26/12/2026) : palier et valeurs d'un créneau en un seul calcul. [`projectedRanks`, `summary`, `projectedAssignments` — remplacé.]
      // Règle de performance (27/12/2026) : paliers de toutes les routines en un lot (`slotLevelsFor`). [`slotLevels` par routine — remplacé.]
      routineLevels: { slotLevelsFor: async (routines: readonly { readonly id: string }[]) => new Map(routines.map((item) => [item.id, { count: 3, slots: new Map([[`${MONDAY}T08:00`, { rank: 2, assignments: new Map() }]]) }])) },
      today: () => MONDAY,
      cardPrograms: async () => new Map([["p", { name: "Prépa Hyrox", startDate: MONDAY, endDate: addDays(MONDAY, 60), phases: [{ name: "Intensité", start: MONDAY, days: 14 }] }]]),
    } as unknown as ProgramService;
    await renderCalendar("agenda", programs);
    const id = card(routine.id, MONDAY);
    await waitFor(() => expect(screen.getByTestId(`${id}-footer-mention`).props.children).toBe(" · Palier 2/3"));
    expect(screen.getByTestId(`${id}-footer-program`).props.children).toBe("Prépa Hyrox › Intensité");
    spy.mockRestore();
  });

  // Hermann, 23/12/2026 : « continuer le mouvement de glissement doit continuer de faire défiler la liste ».
  it.each(["agenda", "history"] as const)("%s : remonter la liste ajoute les semaines précédentes, même au-delà de semaines vides, et la bande suit", async (list) => {
    const created = await sessions.createStructured(input("Gainage"));
    const free = (id: string, day: string) => {
      const [year, month, date] = day.split("-").map(Number) as [number, number, number];
      const at = (minutes: number) => new Date(year, month - 1, date, 9, minutes).toISOString();
      return { executionId: id, sessionId: created.id, sessionName: "Gainage", startedAt: at(0), endedAt: at(5), businessStatus: "COMPLETED" as const, link: null };
    };
    const near = addDays(MONDAY, -3);
    const far = addDays(MONDAY, -80);
    everything = [free("a", MONDAY), free("c", near), free("d", far)];
    if (list === "agenda") {
      // L'Agenda ne montre pas le passé « hors planification » : un créneau par jour.
      everything = [];
      for (const day of [MONDAY, near, far]) await plan({ name: day, startDate: day, entries: [entry((await sessions.createStructured(input(day))).id)] });
    }
    await renderCalendar(list);
    const reads = jest.spyOn(planning, "agendaData");
    const view = screen.getByTestId("calendar-week-list");
    const scrollTo = async (y: number) => {
      fireEvent.scroll(view, { nativeEvent: { contentOffset: { x: 0, y }, contentSize: { width: 400, height: 5000 }, layoutMeasurement: { width: 400, height: 600 } } });
      await flush();
    };
    expect(allSectionDays()).toEqual([MONDAY]);
    expect(view.props.maintainVisibleContentPosition).toEqual({ minIndexForVisible: 0 });
    fireEvent(view, "scrollBeginDrag");
    await scrollTo(-20);
    // Jours dessinés un par image.
    await waitFor(() => expect(allSectionDays()).toEqual([near, MONDAY]));
    // Les quatre semaines d'avant sont vides : une seule lecture de plus va jusqu'à la séance suivante.
    await scrollTo(-40);
    await waitFor(() => expect(allSectionDays()).toEqual([far, near, MONDAY]));
    expect(reads.mock.calls.length).toBeLessThanOrEqual(3);
    // Jour en tête de liste : la bande passe à sa semaine.
    [far, near, MONDAY].forEach((day, index) =>
      fireEvent(screen.getByTestId(`calendar-section-${day}`), "layout", { nativeEvent: { layout: { x: 0, y: index * 300, width: 400, height: 300 } } }),
    );
    await scrollTo(310);
    expect(screen.getByTestId(`calendar-day-${near}`).props.accessibilityState).toMatchObject({ selected: true });
    reads.mockRestore();
  });

  it("séance d'un programme : nom et phase en bas de carte ; faite en avance : carte atténuée à l'heure prévue, « Faite le … »", async () => {
    const created = await sessions.createStructured(input("Push press"));
    const routine = await plan({ entries: [entry(created.id)] });
    const agendaData = planning.agendaData.bind(planning);
    jest.spyOn(planning, "agendaData").mockImplementation(async (start, end) => {
      const data = await agendaData(start, end);
      return { ...data, routines: data.routines.map((item) => ({ ...item, programId: "p" })) };
    });
    const programs = {
      routineLevels: null,
      today: () => MONDAY,
      cardPrograms: async () => new Map([["p", { name: "Prépa Hyrox", startDate: MONDAY, endDate: addDays(MONDAY, 60), phases: [{ name: "Intensité", start: MONDAY, days: 14 }] }]]),
    } as unknown as ProgramService;
    await renderCalendar("agenda", programs);
    const id = card(routine.id, MONDAY);
    expect(screen.getByTestId(`${id}-footer-program`).props.children).toBe("Prépa Hyrox › Intensité");
    expect(screen.queryByTestId(`${id}-footer-mention`)).toBeNull();
    linked = [{ executionId: "x", routineId: routine.id, occurrenceKey: `${MONDAY}T08:00`, rank: 1, startedAt: new Date(2030, 7, 3, 10, 42).toISOString(), businessStatus: "COMPLETED" }];
    await act(async () => {
      focusEffectHarness.effect?.();
    });
    await flush();
    expect(timeOf(`${id}-time`)).toBe("8h00*");
    expect(StyleSheet.flatten(screen.getByTestId(`${id}-photo`).props.style)).toMatchObject({ opacity: 0.5 });
    // Deuxième ligne, sans l'heure ; la phase reste en bas de carte.
    expect(String(screen.getByTestId(`${id}-date`).props.children)).toMatch(/^ · Faite le 3 août( 2030)?$/);
    expect(screen.getByTestId(`${id}-footer-program`).props.children).toBe("Prépa Hyrox › Intensité");
    expect(screen.queryByTestId(`${id}-footer-mention`)).toBeNull();
  });
});

/**
 * D-714 précisé (registre ch. 07, 26/12/2026, commit 8a200e84e ; Hermann : « Reprends l'affichage existant du détail ; seule la source des
 * valeurs change ») : Agenda — valeurs du palier en vigueur à la date du créneau (D-707), celui de l'étiquette « Palier N » ; Historique —
 * séance exécutée : valeurs réellement exécutées, série par série, et palier appliqué ; séance manquée : valeurs prévues de son palier.
 */
describe("D-714 précisé — détail déplié, palier et valeurs exécutées", () => {
  const clock = { now: new Date(2030, 7, 5, 7, 0) };
  async function levelled(startDate: string, days: number) {
    const created = await sessions.createStructured(input("Push"));
    const routines = new SqliteRoutineRepository(database);
    const programRepository = new SqliteProgramRepository(database);
    const levels = new RoutineLevelService({ levels: new SqliteRoutineLevelRepository(database), transaction: sqliteLevelTransaction(database), routine: (id) => routines.get(id), calendarVersions: (id) => programRepository.calendarVersions(id), occurrenceExecutions: async () => linked });
    clock.now = new Date(`${startDate}T07:00:00`);
    const programs = new RealProgramService({ repository: programRepository, planning, transaction: sqliteProgramTransaction(database), levels, newId: () => `p-${++ids}`, now: () => clock.now });
    const program = await programs.createProgram({ name: "Genou", objective: "", startDate, endDate: addDays(startDate, 60), painTracking: false });
    if (program.status !== "SAVED") throw new Error(program.status);
    const routine = await plan({ startDate, entries: [entry(created.id)], programId: program.program.id, repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: addDays(startDate, days) } } });
    // P1 : 2 tours ; P2 (après 3 jours) : 5 tours.
    const level = (position: number, passValue: number) => ({ id: `L${position}`, routineId: routine.id, position, name: null, passValue, passUnit: "DAY" as const });
    const parameter = { id: "p1", routineId: routine.id, sessionId: created.id, elementId: "Push-circuit", parameterKey: "ROUNDS", addedOn: startDate, lastReference: 1, position: 1 };
    await levels.saveMatrix(routine.id, { levels: [level(1, 0), level(2, 3)], parameters: [parameter], values: new Map([["L1", new Map([["p1", 2]])], ["L2", new Map([["p1", 5]])]]), nature: "DURATION" }, `${startDate}T06:00:00.000Z`);
    return { created, routine, programs };
  }
  async function renderAt(day: string, list: "agenda" | "history", programs: ProgramService | null) {
    const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
    render(
      <TestSafeAreaProvider>
        <SessionServiceContext.Provider value={new SessionService(sessions)}>
          <ReferentialServiceContext.Provider value={referentials}>
            <PlanningServiceContext.Provider value={planning}>
              <ProgramServiceContext.Provider value={programs}>
                <CalendarWeekScreen initialDay={day} list={list} />
              </ProgramServiceContext.Provider>
            </PlanningServiceContext.Provider>
          </ReferentialServiceContext.Provider>
        </SessionServiceContext.Provider>
      </TestSafeAreaProvider>,
    );
    await act(async () => {
      focusEffectHarness.effect?.();
    });
    await flush();
    await flush();
  }
  const volumeOf = (id: string, element: string) => {
    const line = screen.getByTestId(`${id.replace(/-card$/, "")}-composition-line-${element}`);
    return within(line).queryAllByText(/./).map((node) => node.props.children as string).at(-1);
  };
  /** D-714 précisé (26/12/2026) : texte « réalisé / prévu » d'un exercice exécuté (segments imbriqués mis bout à bout). */
  type Rendered = { readonly children: readonly (string | Rendered)[] };
  const flatten = (node: Rendered): string => node.children.map((child) => (typeof child === "string" ? child : flatten(child))).join("");
  const executedOf = (id: string, element: string) => screen.getByTestId(`${id.replace(/-card$/, "")}-composition-line-${element}-executed`);
  const executedText = (id: string, element: string) => flatten(executedOf(id, element) as unknown as Rendered);
  const colorOf = (node: { props: { style?: unknown } }) => (StyleSheet.flatten(node.props.style as never) as { color?: string } | undefined)?.color;

  it("recette 1 — Agenda, routine à 2 paliers, créneau à venir en P2 : le détail affiche les valeurs de P2, comme l'étiquette « Palier 2/2 »", async () => {
    const { routine, programs } = await levelled(MONDAY, 10);
    await renderAt(MONDAY, "agenda", programs);
    const p1 = card(routine.id, addDays(MONDAY, 1));
    const p2 = card(routine.id, addDays(MONDAY, 4));
    expect(screen.getByTestId(`${p2}-footer-mention`).props.children).toBe(" · Palier 2/2");
    fireEvent.press(screen.getByTestId(`${p1}-disclosure`));
    fireEvent.press(screen.getByTestId(`${p2}-disclosure`));
    await flush();
    expect(volumeOf(p1, "Push-circuit")).toBe("2 tours");
    expect(volumeOf(p2, "Push-circuit")).toBe("5 tours");
  });

  it("recette 3 — Historique, créneau expiré non fait : « Palier 2/2 » et valeurs prévues de son palier (D-707)", async () => {
    const start = "2025-03-03";
    const { routine, programs } = await levelled(start, 10);
    clock.now = new Date(2025, 2, 20, 12, 0);
    await renderAt(start, "history", programs);
    const missed = card(routine.id, addDays(start, 4));
    expect(screen.getByTestId(`${missed}-footer-mention`).props.children).toBe(" · Palier 2/2");
    fireEvent.press(screen.getByTestId(`${missed}-disclosure`));
    await flush();
    expect(volumeOf(missed, "Push-circuit")).toBe("5 tours");
    const earlier = card(routine.id, addDays(start, 1));
    fireEvent.press(screen.getByTestId(`${earlier}-disclosure`));
    await flush();
    expect(volumeOf(earlier, "Push-circuit")).toBe("2 tours");
  });

  it("recette 2 — Historique, séance exécutée avec des valeurs saisies différentes du prévu : le détail affiche les valeurs saisies, série par série", async () => {
    const created = await sessions.createStructured({
      ...input("Squat"),
      structure: { elements: [{ kind: "EXERCISE" as const, exercise: { id: "Squat-0", type: "EXERCISE" as const, executionParameters: repetitionParameters(10, 3, 60), postActivityRecoverySeconds: 0, sourceMovementId: "mv-squat" } }], stopPoints: [] },
    });
    const routine = await plan({ entries: [entry(created.id)] });
    const session = await sessions.findForConsultation(created.id);
    if (session === null) throw new Error("séance");
    const sim = Simulation.libre(planOf(session));
    sim.send({ type: "START" }, 0);
    for (let index = 0; index < 30 && sim.state.status !== "FINISHED"; index += 1) sim.send({ type: "NEXT" }, (index + 1) * 1000);
    // Répétitions corrigées sur l'écran de fin (« Valeurs saisies ») : 12, 9, 8.
    const done = [12, 9, 8];
    let series = 0;
    const results = [...sim.results.values()].map((change) => (change.type === "STEP" && change.result.leafKind === "ACTIVITY" ? { ...change, result: { ...change.result, repetitionsDone: done[series++]! } } : change));
    const startedAt = new Date(2030, 7, 5, 8, 5).toISOString();
    linked = [{ executionId: "x1", sessionId: created.id, routineId: routine.id, occurrenceKey: `${MONDAY}T08:00`, rank: 1, startedAt, businessStatus: "COMPLETED" }];
    everything = [{ executionId: "x1", sessionId: created.id, sessionName: "Squat", startedAt, endedAt: new Date(2030, 7, 5, 8, 20).toISOString(), businessStatus: "COMPLETED", link: { routineId: routine.id, occurrenceKey: `${MONDAY}T08:00`, rank: 1 } }];
    const json = JSON.stringify(createExecutionSnapshot(session, null));
    planning = new PlanningService({
      repository: new SqliteRoutineRepository(database),
      occurrenceExecutions: async () => linked,
      executions: async () => everything,
      executionSnapshots: async (executionIds) => new Map(executionIds.map((id) => [id, json] as const)),
      executionResults: async () => results,
      newId: () => `routine-${++ids}`,
      now: () => new Date(2030, 0, 1, 12, 0),
    });
    await renderAt(MONDAY, "history", null);
    const id = card(routine.id, MONDAY);
    fireEvent.press(screen.getByTestId(`${id}-disclosure`));
    await flush();
    // D-714 précisé (Hermann, 26/12/2026, commit 33bcb8af7) : « réalisé / prévu ». [« 12 · 9 · 8 rép. » — remplacé.]
    expect(executedText(id, "Squat-0")).toBe("12 / 10 · 9 / 10 · 8 / 10 rép.");
  });

  it("D-714 précisé, recette — séance abandonnée pendant la 2e série du 2e exercice : « 12 », « 10 / 12 » puis « — / 12 », 3e exercice en gris", async () => {
    const element = (index: number) => ({ kind: "EXERCISE" as const, exercise: { id: `Rec-${index}`, type: "EXERCISE" as const, executionParameters: repetitionParameters(12, 3), postActivityRecoverySeconds: 0, sourceMovementId: "mv-squat" } });
    const created = await sessions.createStructured({ ...input("Rec"), structure: { elements: [element(1), element(2), element(3)], stopPoints: [] } });
    const routine = await plan({ entries: [entry(created.id)] });
    const session = await sessions.findForConsultation(created.id);
    if (session === null) throw new Error("séance");
    const sim = Simulation.libre(planOf(session));
    sim.send({ type: "START" }, 0);
    let at = 0;
    while (!(sim.state.leaf?.spec.exerciseId === "Rec-2" && sim.state.leaf.spec.series === 2)) sim.send({ type: "NEXT" }, (at += 1000));
    sim.send({ type: "PAUSE" }, (at += 1000));
    sim.send({ type: "STOP" }, (at += 1000));
    // 10 répétitions faites à la 1re série du 2e exercice.
    const results = [...sim.results.values()].map((change) =>
      change.type === "STEP" && change.result.leafKind === "ACTIVITY" && change.result.exerciseId === "Rec-2" && change.result.series === 1 ? { ...change, result: { ...change.result, repetitionsDone: 10 } } : change,
    );
    const startedAt = new Date(2030, 7, 5, 8, 5).toISOString();
    linked = [{ executionId: "x1", sessionId: created.id, routineId: routine.id, occurrenceKey: `${MONDAY}T08:00`, rank: 1, startedAt, businessStatus: "INTERRUPTED" }];
    everything = [{ executionId: "x1", sessionId: created.id, sessionName: "Rec", startedAt, endedAt: new Date(2030, 7, 5, 8, 20).toISOString(), businessStatus: "INTERRUPTED", link: { routineId: routine.id, occurrenceKey: `${MONDAY}T08:00`, rank: 1 } }];
    const json = JSON.stringify(createExecutionSnapshot(session, null));
    planning = new PlanningService({
      repository: new SqliteRoutineRepository(database),
      occurrenceExecutions: async () => linked,
      executions: async () => everything,
      executionSnapshots: async (executionIds) => new Map(executionIds.map((id) => [id, json] as const)),
      executionResults: async () => results,
      newId: () => `routine-${++ids}`,
      now: () => new Date(2030, 0, 1, 12, 0),
    });
    await renderAt(MONDAY, "history", null);
    const id = card(routine.id, MONDAY);
    fireEvent.press(screen.getByTestId(`${id}-disclosure`));
    await flush();
    expect(executedText(id, "Rec-1")).toBe("12 · 12 · 12 rép.");
    expect(executedText(id, "Rec-2")).toBe("10 / 12 · — / 12 · — / 12 rép.");
    expect(executedText(id, "Rec-3")).toBe("— / 12 · — / 12 · — / 12 rép.");
    const prefix = `${id.replace(/-card$/, "")}-composition-line`;
    // Prévu en gris ; exercice commencé : réalisé en noir ; exercice non fait : ligne en gris.
    expect(colorOf(screen.getByTestId(`${prefix}-Rec-2-planned-0`))).toBe(colors.textSecondary);
    expect(colorOf(executedOf(id, "Rec-2"))).toBe(colors.textPrimary);
    expect(screen.queryByTestId(`${prefix}-Rec-1-planned-0`)).toBeNull();
    expect(colorOf(executedOf(id, "Rec-3"))).toBe(colors.textSecondary);
    expect(colorOf(within(screen.getByTestId(`${prefix}-Rec-3`)).getByText("Rec-3".replace(/^Rec-3$/, (session.structure.elements[2] as { exercise: { name: string } }).exercise.name)))).toBe(colors.textSecondary);
  });
});

/**
 * D-719 (registre ch. 07, commit 92642d3c5 ; Hermann, 26/12/2026 : « aucun palier par défaut […] la routine se répète à chaque cycle avec
 * ses valeurs de référence, la semaine allégée réduisant ces valeurs ») : Agenda, routine sans palier d'un programme en cycles — détail
 * déplié d'un créneau de semaine allégée réduit (séries −50 %), valeurs de référence en charge.
 */
describe("D-719 — routine sans palier d'un programme en cycles : semaine allégée réduite dans l'Agenda", () => {
  it("séance de référence à 4 tours ; semaine allégée : 2 tours ; aucune étiquette de palier", async () => {
    const base = input("Push");
    const circuit = base.structure.elements[0] as Extract<(typeof base.structure.elements)[number], { kind: "CIRCUIT" }>;
    const created = await sessions.createStructured({ ...base, structure: { ...base.structure, elements: [{ ...circuit, circuit: { ...circuit.circuit, repeatCount: 4 } }] } });
    const routines = new SqliteRoutineRepository(database);
    const programRepository = new SqliteProgramRepository(database);
    const levels = new RoutineLevelService({ levels: new SqliteRoutineLevelRepository(database), transaction: sqliteLevelTransaction(database), routine: (id) => routines.get(id), calendarVersions: (id) => programRepository.calendarVersions(id), occurrenceExecutions: async () => linked });
    const programs = new RealProgramService({ repository: programRepository, planning, transaction: sqliteProgramTransaction(database), levels, newId: () => `p-${++ids}`, now: () => new Date(2030, 7, 1, 8, 0) });
    const setting = deloadSetting(newProgramSetting(28), 3, 3, { load: (n) => `Charge ${n}`, deload: (n) => `Allégée ${n}` }, (index) => `ph${index}`);
    const saved = await programs.commitEdit({ programId: null, draft: { name: "Force", objective: "", startDate: MONDAY, endDate: addDays(MONDAY, 83), painTracking: false, endFixed: false }, detach: [], attach: [], adjust: false, fingerprint: null, setting });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const routine = await plan({ entries: [entry(created.id)], programId: saved.program.id, deload: [{ from: MONDAY, mode: 50 }], repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: addDays(MONDAY, 27) } } });
    const day = addDays(MONDAY, 21);
    render(
      <TestSafeAreaProvider>
        <SessionServiceContext.Provider value={new SessionService(sessions)}>
          <ReferentialServiceContext.Provider value={{ listCategories: jest.fn(async () => []) } as unknown as ReferentialService}>
            <PlanningServiceContext.Provider value={planning}>
              <ProgramServiceContext.Provider value={programs}>
                <CalendarWeekScreen initialDay={day} list="agenda" />
              </ProgramServiceContext.Provider>
            </PlanningServiceContext.Provider>
          </ReferentialServiceContext.Provider>
        </SessionServiceContext.Provider>
      </TestSafeAreaProvider>,
    );
    await act(async () => {
      focusEffectHarness.effect?.();
    });
    await flush();
    await flush();
    const deload = card(routine.id, day);
    expect(screen.queryByTestId(`${deload}-footer-mention`)).toBeNull();
    fireEvent.press(screen.getByTestId(`${deload}-disclosure`));
    await flush();
    const volume = (id: string) => within(screen.getByTestId(`${id.replace(/-card$/, "")}-composition-line-Push-circuit`)).queryAllByText(/./).map((node) => node.props.children as string).at(-1);
    expect(volume(deload)).toBe("2 tours");
  });
});
