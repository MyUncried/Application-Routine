import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { Button as SwiftUIButton } from "@expo/ui/swift-ui";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { Alert, AppState, Linking, ScrollView, StyleSheet, View } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { EVERY_TIME } from "@/domain/planning/Routine";
import type { StructuredSessionInput } from "@/domain/sessions/structuredInput";
import { formatShortDate, PlanningScreen } from "@/features/planning/PlanningScreen";
import { DurationWheelPicker } from "@/features/sessions/DurationWheelPicker";
import { NumberWheelPicker } from "@/features/sessions/NumberWheelPicker";
import { pendingPlanningSheet, releasePlanningSheet } from "@/features/planning/planningSheetRelay";
import { primeRoutineOpening } from "@/features/planning/routineOpeningRelay";
import { takePlanningNotice } from "@/features/planning/planningNotice";
import { PlanningService } from "@/features/planning/PlanningService";
import { createRoutineBeforeStart } from "@/features/planning/testing/createRoutineBeforeStart";
import { PlanningServiceContext } from "@/features/planning/PlanningServiceContext";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { ProgramService } from "@/features/programs/ProgramService";
import { releaseProgramDraftStructure, routineLevelsDraft, setPendingRoutineLevels, shareProgramDraftStructure, requestProgramRoutineEdit, type ProgramRoutineChange } from "@/features/programs/programSheetRelay";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import type { RoutineLevelService } from "@/features/programs/RoutineLevelService";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { swipeRevealSteps } from "@/shared/gestures/testing/fireSwipeReveal";
import { colors } from "@/shared/ui/tokens";

/**
 * Planifier un parcours / une séance (CE-UI-12, D-519 à D-526, RM-253 à RM-264) sur SQLite réelle : nom, synthèse, quatre
 * cartes, Répétition sans interrupteur, grille créneaux × rotation, roulettes natives en popover, Rappel sans interrupteur.
 * Jest n'exerce ni la roulette SwiftUI réelle ni la mise en page : vérification sur iPhone nécessaire.
 * [Tests de l'écran CE-UI-05 / CE-UI-11 (interrupteurs, stepper, liste réordonnable, feuille « Fréquence ») — retirés avec
 * ces écrans le 18/11/2026, D-523. « pendant » rétabli par la recette du 19/11/2026 (d4).]
 * D-697 (Hermann, 13/12/2026) : format en lignes — sections grises, une ligne par réglage, une seule ligne dépliée, roulettes, calendrier
 * et segmenté natifs dans la ligne. [Tests des phrases en pastilles, des popovers près du champ et de la rangée de boutons du Rappel —
 * remplacés par leurs équivalents au format en lignes.]
 */

const mockBack = jest.fn();
const mockPush = jest.fn();
jest.mock("expo-crypto", () => {
  let counter = 0;
  return { randomUUID: jest.fn(() => `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`) };
});
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return { ...actual, useRouter: () => ({ push: mockPush, back: mockBack }), useFocusEffect: () => undefined };
});

let database: NodeSqliteDatabase;
let planning: PlanningService;
let permission: "granted" | "denied" | "undetermined";
const refresh = jest.fn(async () => undefined);
let sessions: SqliteSessionRepository;
let ids = 0;
const START = "2030-08-05";

beforeEach(async () => {
  mockBack.mockClear();
  mockPush.mockClear();
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  await database.runAsync(
    `INSERT INTO movements (id, name, normalized_name, description, category_id, next_phase_id, created_at, updated_at)
     VALUES ('mv-squat', 'Squat', 'squat', NULL, 'cardio', 1, '2026-10-28T08:00:00.000Z', '2026-10-28T08:00:00.000Z')`,
  );
  await database.runAsync("INSERT INTO movement_body_zones (movement_id, body_zone_id) VALUES ('mv-squat', 'dos')");
  sessions = new SqliteSessionRepository(database);
  permission = "granted";
  refresh.mockClear();
  planning = new PlanningService({
    repository: new SqliteRoutineRepository(database),
    reminders: {
      refresh,
      ensurePermission: async () => permission === "granted",
      isPermitted: async () => permission === "granted",
      permissionStatus: async () => permission,
    },
    // Identités à largeur fixe : l'ordre de création (`ORDER BY created_at, id`) ne dépend pas du nombre de tests précédents.
    newId: () => `routine-${String(++ids).padStart(4, "0")}`,
    now: () => new Date(2030, 0, 1),
  });
  // Popovers : position du champ dans la fenêtre.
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

async function renderPlanning(params: Parameters<typeof PlanningScreen>[0]["params"]) {
  const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
  render(
    <TestSafeAreaProvider>
      <SessionServiceContext.Provider value={new SessionService(sessions)}>
        <ReferentialServiceContext.Provider value={referentials}>
          <PlanningServiceContext.Provider value={planning}>
            <PlanningScreen params={params} />
          </PlanningServiceContext.Provider>
        </ReferentialServiceContext.Provider>
      </SessionServiceContext.Provider>
    </TestSafeAreaProvider>,
  );
  await flush();
}

/** Sélection initiale, dans la feuille « Planifier » : cases touchées dans l'ordre, puis la coche. */
async function validateSelection(selected: readonly string[]) {
  expect(screen.getByText("Catalogue des séances")).toBeTruthy();
  for (const id of selected) fireEvent.press(screen.getByTestId(`planning-selection-${id}`));
  fireEvent.press(screen.getByTestId("screen-header-validate"));
  await flush();
}

/** Cran de la roulette native SwiftUI (`Picker`, `pickerStyle("wheel")`). */
function turnWheel(testID: string, value: number) {
  fireEvent(screen.getByTestId(testID), "selectionChange", { nativeEvent: { selection: value } });
}

/** D-697 : libellés des options d'une roulette (textes SwiftUI), sans doublon. */
function wheelLabels(testID: string): string[] {
  const texts = screen.getByTestId(testID).findAll((node) => typeof node.props.text === "string").map((node) => node.props.text as string);
  return [...new Set(texts)];
}
/**
 * Recette du 14/12/2026 (constat b) : colonne de roulette effacée en fondu — modificateurs SwiftUI `opacity` (0 : effacée) et
 * `animation` portés par la colonne. `null` : colonne sans fondu.
 */
function columnOpacity(testID: string): number | null {
  let node = screen.getByTestId(testID, { includeHiddenElements: true }).parent;
  while (node !== null) {
    const modifiers = node.props.modifiers as { $type: string; value?: number }[] | undefined;
    const found = modifiers?.find((modifier) => modifier.$type === "opacity");
    if (found !== undefined) {
      expect(modifiers!.some((modifier) => modifier.$type === "animation")).toBe(true);
      return found.value ?? null;
    }
    node = node.parent;
  }
  return null;
}
/** D-697 : valeur bleue d'une ligne (texte affiché dans la ligne). */
const rowText = (testID: string, text: string | RegExp) => within(screen.getByTestId(testID)).getByText(text);
const expanded = (testID: string) => screen.getByTestId(testID, { includeHiddenElements: true }).props.accessibilityState?.expanded === true;
/**
 * Recette du 14/12/2026 (constat b, 14 h) : segmenté natif « Aucune | Programmée » du tiroir Répétition (ligne dépliée au besoin).
 * [Colonne gauche de la roulette (« Aucune » / « Toutes les ») — remplacé.]
 */
function chooseRepetition(value: "NONE" | "ON") {
  if (!expanded("planning-repetition-row")) fireEvent.press(screen.getByTestId("planning-repetition-row"));
  const picker = screen.getByTestId("planning-repetition-segmented").findAll((node) => typeof node.type === "string" && typeof node.props.onSelectionChange === "function")[0]!;
  fireEvent(picker, "selectionChange", { nativeEvent: { selection: value } });
}
/** D-698 : segmenté natif « À une date | À une échéance » des lignes Début et Fin (routine rattachée). */
function boundPicker(testID: string) {
  return screen.getByTestId(testID).findAll((node) => typeof node.type === "string" && typeof node.props.onSelectionChange === "function")[0]!;
}
function chooseBound(testID: string, value: "DATE" | "MILESTONE") {
  fireEvent(boundPicker(testID), "selectionChange", { nativeEvent: { selection: value } });
}
/** Répétition « Programmée », ligne repliée ensuite. */
function enableRepetition() {
  chooseRepetition("ON");
  fireEvent.press(screen.getByTestId("planning-repetition-row"));
}
// [D-697 : `chooseEndKind`, segmenté « Pendant | Jusqu'au » de la ligne Fin — remplacé par PLANIF-PENDANT-JUSQUAU (14/12/2026).]
/** PLANIF-PENDANT-JUSQUAU : date choisie dans le calendrier de la ligne « Jusqu'au » (dépliée au besoin). */
function pickUntilDate(date: Date) {
  if (!expanded("planning-until-row")) fireEvent.press(screen.getByTestId("planning-until-row"));
  const calendar = screen.getByTestId("planning-end-calendar").findAll((node) => typeof node.props.onDateChange === "function")[0]!;
  act(() => calendar.props.onDateChange(date));
}

const validateEnabled = () => screen.getByTestId("screen-header-validate").props.accessibilityState?.disabled !== true;
const synthesis = () => screen.getByTestId("planning-synthesis").props.children as string;
const mention = (row: number) => screen.getByTestId(`planning-row-${row}-mention`).props.children as string;
const played = (row: number, column: number) => screen.getByTestId(`planning-point-${row}-${column}`).props.accessibilityState?.checked === true;
const save = async () => {
  fireEvent.press(screen.getByTestId("screen-header-validate"));
  await flush();
  // Modification depuis le Journal (D-536, constat E du 20/11/2026) : confirmation « N créneaux à venir seront modifiés. ».
  const confirm = screen.queryByTestId("planning-modify-confirm");
  if (confirm !== null) {
    fireEvent.press(confirm);
    await flush();
  }
  // Lot 2b (B15) : collision incidente (même séance, même jour qu'une routine du test) — « Garder les deux ». La fenêtre elle-même
  // est vérifiée par le test « lot 2b » ci-dessous.
  const keep = screen.queryByTestId("planning-collision-confirm");
  if (keep !== null) {
    fireEvent.press(keep);
    await flush();
  }
};

/** Recette du 27/12/2026 : bouton « Supprimer le créneau » du menu contextuel natif d'un titre de colonne. */
const removeSlotButton = (column: number) => screen.UNSAFE_getAllByType(SwiftUIButton).find((button) => button.props.testID === `planning-column-${column}-remove`)!;

describe("Planifier (CE-UI-12)", () => {
  it("test 756 suite (26/12/2026) : routine terminée ouverte depuis le programme — planification en consultation seule, sans coche, valeurs non modifiables", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const saved = await planning.createRoutine({ name: "Matin", startDate: START, time: "07:00", repetition: null, entries: [{ id: "x-matin", sessionId: a.id, frequency: EVERY_TIME }] });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    jest.spyOn(planning, "routineActivity").mockResolvedValue(new Map([[saved.routine.id, false]]));
    // Ouverte depuis le programme (n° 764) ; depuis le Journal, la réactivation reste possible (DSF Journal).
    requestProgramRoutineEdit({ programId: "prog", routineId: saved.routine.id, change: null, onValidate: () => undefined });
    await renderPlanning({ routineId: saved.routine.id });
    expect(screen.queryByTestId("screen-header-validate")).toBeNull();
    // Test 764 v2 (Hermann, 27/12/2026) : « Changer le titre de la modale de planification et écrire "Routine terminée" ».
    expect(screen.getAllByText("Routine terminée").length).toBeGreaterThan(0);
    expect(screen.queryByText("Planifier une séance")).toBeNull();
    expect(screen.getByTestId("planning-name").props.editable).toBe(false);
    expect(screen.getByTestId("planning-start-date-locked")).toBeTruthy();
    expect(screen.getByTestId("planning-repetition-row").props.accessibilityState?.disabled).toBe(true);
    expect(screen.getByTestId("planning-start-time").props.accessibilityState?.disabled).toBe(true);
    expect(screen.getByTestId("planning-grid-consultation").props.pointerEvents).toBe("none");
  });

  it("recette du 27/12/2026 : en-tête abaissé (marge haute = marge latérale), fond en dégradé sans zone de contexte, nom et synthèse dans un cadre", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    await renderPlanning({ date: START });
    await validateSelection([b.id, a.id]);
    // Haut du cercle de 38 à 16 du bord (11 + (48 − 38) / 2), comme ses marges gauche et droite.
    expect(StyleSheet.flatten(screen.getByTestId("screen-header").props.style).paddingTop).toBe(11);
    expect(screen.queryByTestId("screen-context-band")).toBeNull();
    const frame = screen.getByTestId("planning-name-frame");
    expect(within(frame).getByTestId("planning-name")).toBeTruthy();
    expect(within(frame).getByTestId("planning-synthesis")).toBeTruthy();
    expect(StyleSheet.flatten(frame.props.style)).toMatchObject({ borderRadius: 12 });
    // Dégradé dessiné dès que la feuille est mesurée : fond complet et haut fixe, repeint à l'identique.
    fireEvent(screen.getByTestId("sheet-gradient-host"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 800 } } });
    expect(screen.getByTestId("sheet-gradient", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId("sheet-fixed-top-gradient", { includeHiddenElements: true })).toBeTruthy();
  });

  it("lot 2b (B15, B16 ; arbitrage du 12/12/2026) : même séance le même jour qu'une autre routine — « Modifier » n'enregistre rien, « Garder les deux » enregistre", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const existing = await planning.createRoutine({ name: "Matin", startDate: START, time: "07:00", repetition: null, entries: [{ id: "x-matin", sessionId: a.id, frequency: EVERY_TIME }] });
    expect(existing.status).toBe("SAVED");
    await renderPlanning({ sessionId: a.id, date: START });
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    expect(screen.getByText("1 séance en double avec « Matin »")).toBeTruthy();
    expect(screen.getByText("5 août")).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId("planning-collision-confirm").props.style).backgroundColor).toBe("#0508E5");
    fireEvent.press(screen.getByTestId("planning-collision-cancel"));
    await flush();
    expect(screen.queryByText("1 séance en double avec « Matin »")).toBeNull();
    expect(await planning.listRoutines()).toHaveLength(1);
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    fireEvent.press(screen.getByTestId("planning-collision-confirm"));
    await flush();
    expect(await planning.listRoutines()).toHaveLength(2);
  });

  it("séance seule depuis « Planifier » : nom copié (RM-258), quatre cartes, synthèse sans majuscule ni point final (RM-259), 15' si autorisé", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    await renderPlanning({ sessionId: created.id, date: START });
    expect(screen.getByText("Planifier une séance")).toBeTruthy();
    expect(screen.getByTestId("planning-name").props.value).toBe("Gainage");
    for (const card of ["planning-slot", "planning-repetition", "planning-grid", "planning-reminder"]) expect(screen.getByTestId(card)).toBeTruthy();
    expect(within(screen.getByTestId("planning-slot")).getByText("Programme")).toBeTruthy();
    expect(within(screen.getByTestId("planning-slot")).getByText("Début")).toBeTruthy();
    expect(synthesis()).toMatch(/ le 5 août 2030, à 8h$/);
    expect(synthesis()).not.toMatch(/^[A-Z]|\.$/);
    expect(screen.queryByText(/Prochain créneau/)).toBeNull();
    // D-524 : notifications déjà autorisées → 15 min présélectionnées (D-697 : valeur de la ligne Rappel).
    expect(rowText("planning-reminder-row", "15 min")).toBeTruthy();
    await save();
    const [routine] = await planning.listRoutines();
    expect(routine).toMatchObject({ name: "Gainage", startDate: START, time: "08:00", repetition: null, reminderMinutes: 15 });
    // Recette du 27/12/2026 : deux créneaux par défaut, tous pointés (« à chaque fois »). [`EVERY_TIME` (1 sur 1) — remplacé.]
    expect(routine?.entries).toEqual([expect.objectContaining({ sessionId: created.id, frequency: { x: 2, n: 2, positions: [1, 2] } })]);
    expect(mockBack).toHaveBeenCalled();
  });

  it("D-697 : Répétition en ligne — roulette à trois colonnes, préfixe accordé automatiquement, « Aucune » masque Fin et Jours, Jours pour les semaines seulement", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    await renderPlanning({ sessionId: created.id, date: START });
    expect(screen.queryByTestId("planning-repetition-switch")).toBeNull();
    // Sans phrase en pastilles : libellé à gauche, valeur à droite.
    expect(within(screen.getByTestId("planning-repetition")).getByText("Répétition")).toBeTruthy();
    expect(rowText("planning-repetition-row", "Aucune")).toBeTruthy();
    expect(screen.queryByTestId("planning-for-row")).toBeNull();
    expect(screen.queryByTestId("planning-until-row")).toBeNull();
    expect(screen.queryByTestId("planning-weekdays-row")).toBeNull();
    fireEvent.press(screen.getByTestId("planning-repetition-row"));
    expect(expanded("planning-repetition-row")).toBe(true);
    // Recette du 14/12/2026 (constats a et b, 14 h) : segmenté natif « Aucune | Programmée » ; sous « Aucune », la roulette est hors
    // du tiroir (ni touchers ni VoiceOver). [« Aucune » dans la colonne gauche de la roulette, nombre et unité effacés en fondu —
    // remplacé.]
    const segmented = screen.getByTestId("planning-repetition-segmented");
    expect(JSON.stringify(segmented.findAll((node) => node.props.modifiers !== undefined).map((node) => node.props.modifiers))).toContain("segmented");
    expect(wheelLabels("planning-repetition-segmented")).toEqual(["Aucune", "Programmée"]);
    expect(screen.getByTestId("planning-repetition-wheel-zone", { includeHiddenElements: true }).props.accessibilityElementsHidden).toBe(true);
    chooseRepetition("ON");
    expect(rowText("planning-repetition-row", "Toutes les semaines")).toBeTruthy();
    expect(screen.getByTestId("planning-repetition-wheel-zone").props.accessibilityElementsHidden).toBe(false);
    // Roulette : le préfixe accordé seul à gauche, sans « Aucune ».
    expect(wheelLabels("planning-repetition-kind-wheel")).toEqual(["Toutes les"]);
    expect(columnOpacity("planning-every-wheel")).toBeNull();
    expect(columnOpacity("planning-unit-wheel")).toBeNull();
    expect(screen.getByTestId("planning-every-wheel").props.selection).toBe(1);
    // Unités du modèle seulement (D-526 : pas de mois).
    expect(wheelLabels("planning-unit-wheel")).toEqual(["jour", "semaine"]);
    expect(screen.getByTestId("planning-for-row")).toBeTruthy();
    expect(screen.getByTestId("planning-until-row")).toBeTruthy();
    expect(screen.getByTestId("planning-weekdays")).toBeTruthy();
    // Constat b : Jours et fin dans un cadre en fondu ; constat a : Jours avant la fin ; PLANIF-PENDANT-JUSQUAU : « Pendant » puis
    // « Jusqu'au ».
    const group = screen.getByTestId("planning-end-and-days");
    const ids = ["planning-weekdays-row", "planning-for-row", "planning-until-row"];
    const order = group.findAll((node) => ids.includes(node.props.testID as string)).map((node) => node.props.testID as string);
    expect([...new Set(order)]).toEqual(ids);
    // Constat d : aucun jour coché à l'apparition de la ligne ; la coche est grisée tant qu'aucun jour n'est choisi.
    for (const day of [1, 2, 3, 4, 5, 6, 7]) expect(screen.getByTestId(`planning-weekday-${day}`).props.accessibilityState).toMatchObject({ checked: false });
    expect(validateEnabled()).toBe(false);
    fireEvent.press(screen.getByTestId("planning-weekday-1"));
    expect(validateEnabled()).toBe(true);
    fireEvent.press(screen.getByTestId("planning-weekday-4"));
    expect(synthesis()).toMatch(/ toutes les semaines, les lundis et jeudis, à 8h, jusqu’au 1 septembre 2030$/);
    turnWheel("planning-every-wheel", 2);
    expect(rowText("planning-repetition-row", "Toutes les 2 semaines")).toBeTruthy();
    expect(wheelLabels("planning-unit-wheel")).toEqual(["jours", "semaines"]);
    // Jours : l'accord suit l'unité (« Tous les »), la ligne Jours se replie en tiroir (constat c), la ligne Fin reste.
    turnWheel("planning-unit-wheel", 0);
    expect(wheelLabels("planning-repetition-kind-wheel")).toEqual(["Tous les"]);
    expect(rowText("planning-repetition-row", "Tous les 2 jours")).toBeTruthy();
    expect(screen.queryByTestId("planning-weekdays-row")).toBeNull();
    expect(screen.getByTestId("planning-weekdays-drawer", { includeHiddenElements: true }).props.accessibilityElementsHidden).toBe(true);
    expect(screen.getByTestId("planning-until-row")).toBeTruthy();
    // Retour aux semaines : la ligne revient (tiroir ouvert), sans jour coché (constat d).
    turnWheel("planning-unit-wheel", 1);
    expect(screen.getByTestId("planning-weekdays-row")).toBeTruthy();
    for (const day of [1, 2, 3, 4, 5, 6, 7]) expect(screen.getByTestId(`planning-weekday-${day}`).props.accessibilityState).toMatchObject({ checked: false });
    expect(validateEnabled()).toBe(false);
    turnWheel("planning-unit-wheel", 0);
    turnWheel("planning-every-wheel", 1);
    expect(rowText("planning-repetition-row", "Tous les jours")).toBeTruthy();
    expect(screen.queryByText("Mois")).toBeNull();
    expect(synthesis()).toMatch(/ tous les jours, à 8h, jusqu’au 1 septembre 2030$/);
    // « Aucune » masque de nouveau Fin et Jours ; « Toutes les » / « Tous les » les rend.
    chooseRepetition("NONE");
    expect(rowText("planning-repetition-row", "Aucune")).toBeTruthy();
    expect(screen.queryByTestId("planning-until-row")).toBeNull();
    chooseRepetition("ON");
    turnWheel("planning-every-wheel", 3);
    await save();
    const [routine] = await planning.listRoutines();
    expect(routine?.repetition).toEqual({ unit: "DAY", every: 3, weekdays: [], end: { kind: "UNTIL", date: "2030-09-01" } });
  });

  it("D-697 : une seule ligne dépliée à la fois ; roulettes natives SwiftUI dans la ligne, sans popover ni stepper (REWORK06)", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    await renderPlanning({ sessionId: created.id, date: START });
    enableRepetition();
    // Recette du 14/12/2026 (constat d) : aucun jour présélectionné.
    fireEvent.press(screen.getByTestId("planning-weekday-1"));
    fireEvent.press(screen.getByTestId("planning-repetition-row"));
    const wheel = screen.getByTestId("planning-every-wheel");
    // Primitive native : `Picker` SwiftUI (`selection` / `onSelectionChange`, `pickerStyle("wheel")`), jamais un ScrollView.
    expect(wheel.props.selection).toBe(1);
    expect(wheel.props.onSelectionChange).toBeInstanceOf(Function);
    expect(JSON.stringify(wheel.props.modifiers)).toContain("wheel");
    expect(screen.getByTestId("planning-repetition-drawer").findAllByType(ScrollView)).toHaveLength(0);
    expect(screen.UNSAFE_queryAllByType(NumberWheelPicker)).toHaveLength(0);
    expect(screen.queryByTestId("planning-every-popover-panel")).toBeNull();
    expect(screen.queryByTestId("planning-every-stepper")).toBeNull();
    // Toucher une autre ligne replie la première.
    fireEvent.press(screen.getByTestId("planning-start-time"));
    expect(expanded("planning-start-time")).toBe(true);
    expect(expanded("planning-repetition-row")).toBe(false);
    expect(screen.queryByTestId("planning-every-wheel")).toBeNull();
    fireEvent.press(screen.getByTestId("planning-reminder-row"));
    expect(expanded("planning-reminder-row")).toBe(true);
    expect(expanded("planning-start-time")).toBe(false);
    expect(screen.queryByTestId("planning-time-hours")).toBeNull();
    // Toucher la ligne dépliée la replie.
    fireEvent.press(screen.getByTestId("planning-reminder-row"));
    expect(expanded("planning-reminder-row")).toBe(false);
    expect(screen.queryByTestId("planning-reminder-wheel")).toBeNull();
    fireEvent.press(screen.getByTestId("planning-repetition-row"));
    turnWheel("planning-every-wheel", 2);
    expect(synthesis()).toMatch(/ toutes les 2 semaines, les lundis, à 8h, /);
  });

  // D-553 (21/11/2026) : nom généré « Bravo + Alpha » ; nom vidé bloquant (« Nom obligatoire ») ; nom saisi = personnalisé.
  // D-695 (Hermann, 13/12/2026) : homonymes autorisés — un nom porté par une autre routine n'est ni signalé ni bloquant. [D-563
  // nom (23/11/2026) : « Ce nom est déjà utilisé », rien n'est enregistré — remplacé.]
  it("parcours : nom généré, nom vidé bloquant, homonyme accepté, nom saisi personnalisé (D-553, D-695)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    const existing = await planning.createRoutine({ name: "Matin", startDate: START, time: "07:00", repetition: null, entries: [{ id: "x", sessionId: a.id, frequency: EVERY_TIME }] });
    expect(existing.status).toBe("SAVED");
    await renderPlanning({ date: START });
    await validateSelection([b.id, a.id]);
    expect(screen.getByText("Planifier un parcours")).toBeTruthy();
    expect(screen.getByTestId("planning-name").props.value).toBe("Bravo + Alpha");
    expect(screen.queryByTestId("planning-name-error")).toBeNull();
    expect(validateEnabled()).toBe(true);
    fireEvent.changeText(screen.getByTestId("planning-name"), "");
    expect(screen.getByTestId("planning-name-error").props.children).toBe("Nom obligatoire");
    expect(validateEnabled()).toBe(false);
    fireEvent.changeText(screen.getByTestId("planning-name"), "Matin");
    expect(screen.queryByTestId("planning-name-error")).toBeNull();
    expect(validateEnabled()).toBe(true);
    await save();
    const routines = await planning.listRoutines();
    expect(routines).toHaveLength(2);
    expect(routines[1]).toMatchObject({ name: "Matin" });
    expect(routines[1]?.nameGenerated).toBeUndefined();
    // D-519 : ordre des lignes = ordre de sélection.
    expect(routines[1]?.entries.map((entry) => entry.sessionId)).toEqual([b.id, a.id]);
  });

  it("nom généré enregistré comme tel ; à la modification il suit la composition (D-553)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    await renderPlanning({ date: START });
    await validateSelection([a.id, b.id]);
    await save();
    const [created] = await planning.listRoutines();
    expect(created).toMatchObject({ name: "Alpha + Bravo", nameGenerated: true });
  });

  // D-695 (Hermann, 13/12/2026) : « aucun suffixe ni index » — le nom par défaut reste celui de la séance, même porté par une
  // autre routine, et reste généré. [D-563 nom : premier nom libre « Alpha (3) » — remplacé.]
  it("création : nom par défaut déjà porté par une routine active → gardé tel quel, généré (D-695)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const first = await planning.createRoutine({ name: "Alpha", startDate: START, time: "07:00", repetition: null, entries: [{ id: "x-alpha", sessionId: a.id, frequency: EVERY_TIME }] });
    expect(first.status).toBe("SAVED");
    await renderPlanning({ sessionId: a.id, date: START });
    expect(screen.getByTestId("planning-name").props.value).toBe("Alpha");
    expect(screen.queryByTestId("planning-name-error")).toBeNull();
    expect(validateEnabled()).toBe(true);
    await save();
    const routines = await planning.listRoutines();
    expect(routines.map((routine) => routine.name)).toEqual(["Alpha", "Alpha"]);
    expect(routines[1]?.nameGenerated).toBe(true);
  });

  // D-695 : « Retire le « (2) » ajouté aux routines dupliquées. » [D-563 nom : la copie proposait « Alpha (2) » — remplacé.]
  it("duplication d'une routine active : la copie garde le nom, sans « (2) » (D-695)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const source = await planning.createRoutine({ name: "Alpha", nameGenerated: true, startDate: START, time: "07:00", repetition: null, entries: [{ id: "x", sessionId: a.id, frequency: EVERY_TIME }] });
    if (source.status !== "SAVED") throw new Error(source.status);
    await renderPlanning({ duplicateOf: source.routine.id });
    expect(screen.getByTestId("planning-name").props.value).toBe("Alpha");
    await save();
    expect((await planning.listRoutines()).map((routine) => routine.name)).toEqual(["Alpha", "Alpha"]);
  });

  // Hermann, 23/12/2026 : pas de planification dans le passé ; la copie commence aujourd'hui (ici à une heure déjà passée).
  it("copie d'une séance unique à une heure passée : message, formulaire ouvert, rien d'enregistré", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const old = await createRoutineBeforeStart(planning, { name: "Alpha", nameGenerated: true, startDate: "2029-11-05", time: "07:00", repetition: null, entries: [{ id: "x-old", sessionId: a.id, frequency: EVERY_TIME }] });
    if (old.status !== "SAVED") throw new Error(old.status);
    (planning as unknown as { readonly deps: { now: () => Date } }).deps.now = () => new Date(2030, 0, 1, 12, 0);
    await renderPlanning({ duplicateOf: old.routine.id });
    await save();
    expect(screen.getByTestId("planning-save-error").props.children).toBe("Il n’est pas possible de planifier une séance dans le passé. Choisissez une date ou une heure à venir.");
    expect(mockBack).not.toHaveBeenCalled();
    expect(await planning.listRoutines()).toHaveLength(1);
  });

  // D-695 : une routine réactivée garde son nom, même porté par une routine active. [D-563 nom : écran ouvert, « Matin (2) » et
  // « Ce nom est déjà utilisé » — remplacé.]
  it("réactivation depuis le Journal : homonyme d'une active → enregistrée sous son nom (D-695)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const old = await createRoutineBeforeStart(planning, {
      name: "Matin",
      startDate: "2029-11-05",
      time: "07:00",
      repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "FOR", count: 2 } },
      entries: [{ id: "x-old", sessionId: a.id, frequency: EVERY_TIME }],
    });
    if (old.status !== "SAVED") throw new Error(old.status);
    expect((await planning.createRoutine({ name: "Matin", startDate: START, time: "07:00", repetition: null, entries: [{ id: "x", sessionId: a.id, frequency: EVERY_TIME }] })).status).toBe("SAVED");
    await renderPlanning({ routineId: old.routine.id });
    expect(screen.getByTestId("planning-name").props.value).toBe("Matin");
    fireEvent.press(screen.getByTestId("planning-for-row"));
    turnWheel("planning-end-count-wheel", 20);
    fireEvent.press(screen.getByTestId("planning-for-row"));
    await save();
    expect(screen.queryByTestId("planning-name-error")).toBeNull();
    expect(await planning.getRoutine(old.routine.id)).toMatchObject({ name: "Matin", repetition: { end: { kind: "FOR", count: 20 } } });
    expect(mockBack).toHaveBeenCalled();
  });

  // D-695 : en modification, le nom d'une autre routine active n'est ni signalé ni bloquant. [D-563 nom (réponse 3 : « pendant la
  // saisie ») : signalé, coche désactivée — remplacé.]
  it("modification d'une routine active : nom d'une autre routine saisi, coche disponible (D-695)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const edited = await planning.createRoutine({ name: "Soir", startDate: START, time: "19:00", repetition: null, entries: [{ id: "x-soir", sessionId: a.id, frequency: EVERY_TIME }] });
    if (edited.status !== "SAVED") throw new Error(edited.status);
    expect((await planning.createRoutine({ name: "Matin", startDate: START, time: "07:00", repetition: null, entries: [{ id: "x", sessionId: a.id, frequency: EVERY_TIME }] })).status).toBe("SAVED");
    await renderPlanning({ routineId: edited.routine.id });
    fireEvent.changeText(screen.getByTestId("planning-name"), "Matin");
    expect(screen.queryByTestId("planning-name-error")).toBeNull();
    expect(validateEnabled()).toBe(true);
  });

  // D-718 (Hermann, 27/12/2026) : la séance archivée d'un parcours reste dans la routine (restaurée, elle redevient disponible) ;
  // l'avertissement est lisible, en style d'alerte. [Séance archivée retirée à l'enregistrement, avertissement gris — remplacé.]
  it("parcours avec une séance archivée : avertissement d'alerte, séance gardée à l'enregistrement (D-718)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    const saved = await planning.createRoutine({
      name: "Parcours",
      startDate: START,
      time: "07:00",
      repetition: null,
      entries: [
        { id: "x-a", sessionId: a.id, frequency: EVERY_TIME },
        { id: "x-b", sessionId: b.id, frequency: EVERY_TIME },
      ],
    });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    await new SessionService(sessions).archiveSession(a.id);
    await renderPlanning({ routineId: saved.routine.id });
    const notice = screen.getByTestId("planning-archived");
    expect(notice.props.children).toBe("1 séance archivée : sautée au lancement, elle reste dans la routine.");
    expect(StyleSheet.flatten(notice.props.style)).toMatchObject({ color: colors.danger });
    expect(screen.queryByTestId("planning-unavailable")).toBeNull();
    fireEvent.changeText(screen.getByTestId("planning-name"), "Parcours du soir");
    await save();
    expect((await planning.getRoutine(saved.routine.id))?.entries.map((item) => item.sessionId)).toEqual([a.id, b.id]);
  });

  it("une seule séance cochée dans la sélection : son nom est copié (RM-258)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    await renderPlanning({ date: START });
    await validateSelection([a.id]);
    expect(screen.getByTestId("planning-name").props.value).toBe("Alpha");
  });

  // Recette du 27/12/2026 (Hermann : « Séances par créneau : réduire le nombre de colonnes par défaut à 2, les aligner à droite, par
  // défaut les deux colonnes et tous leurs points sont sélectionnées » ; « Ajouter un texte d'action "+ Ajouter un créneau" »).
  // [« #1 seul actif au départ ; toucher #3 règle le cycle » (RM-253, RM-260) — remplacé.]
  it("grille : deux créneaux pointés au départ ; « + Ajouter un créneau » ajoute une colonne pointée ; mention calculée ; au moins un point par ligne et par colonne (RM-254 à RM-256, RM-260)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    await renderPlanning({ date: START });
    await validateSelection([a.id, b.id]);
    fireEvent.changeText(screen.getByTestId("planning-name"), "Genou");
    expect(screen.getByTestId("planning-change")).toBeTruthy();
    expect(screen.getByTestId("planning-add-slot")).toHaveTextContent("+ Ajouter un créneau");
    expect(screen.getByTestId("planning-column-1")).toBeTruthy();
    expect(screen.getByTestId("planning-column-2")).toBeTruthy();
    expect(screen.queryByTestId("planning-column-3")).toBeNull();
    expect([1, 2].every((column) => played(0, column) && played(1, column))).toBe(true);
    expect(mention(0)).toBe("(à chaque fois)");
    // Toucher un numéro ne règle plus le cycle (hors cycle existant de plus de 7).
    fireEvent.press(screen.getByTestId("planning-column-1"));
    expect(screen.getByTestId("planning-column-2")).toBeTruthy();
    // RM-260 : allonger → la nouvelle colonne est pointée pour toutes les séances.
    fireEvent.press(screen.getByTestId("planning-add-slot"));
    expect(screen.getByTestId("planning-column-3")).toBeTruthy();
    expect([1, 2, 3].every((column) => played(0, column) && played(1, column))).toBe(true);
    fireEvent.press(screen.getByTestId("planning-point-1-3"));
    expect(mention(1)).toBe("(2 fois sur 3)");
    expect(mention(0)).toBe("(à chaque fois)");
    // Colonne 3 : Alpha y reste seul — son point ne peut pas être retiré.
    fireEvent.press(screen.getByTestId("planning-point-0-3"));
    expect(played(0, 3)).toBe(true);
    await save();
    const [routine] = await planning.listRoutines();
    expect(routine?.entries.map((entry) => entry.frequency)).toEqual([
      { x: 3, n: 3, positions: [1, 2, 3] },
      { x: 2, n: 3, positions: [1, 2] },
    ]);
  });

  it("grille : « + Ajouter un créneau » grisé à 7 créneaux (RM-253)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    await renderPlanning({ date: START });
    await validateSelection([a.id]);
    for (let count = 3; count <= 7; count += 1) fireEvent.press(screen.getByTestId("planning-add-slot"));
    expect(screen.getByTestId("planning-column-7")).toBeTruthy();
    expect(screen.getByTestId("planning-add-slot").props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(screen.getByTestId("planning-add-slot"));
    expect(screen.queryByTestId("planning-column-8")).toBeNull();
  });

  it("tableau : réordonner les séances avec leurs points (recette du 19/11 au soir, q19-deplacement)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    await renderPlanning({ date: START });
    await validateSelection([a.id, b.id]);
    fireEvent.press(screen.getByTestId("planning-column-2"));
    fireEvent.press(screen.getByTestId("planning-point-1-1"));
    expect(mention(1)).toBe("(1 fois sur 2)");
    fireEvent(screen.getByTestId("planning-row-0-name"), "accessibilityAction", { nativeEvent: { actionName: "moveDown" } });
    expect(within(screen.getByTestId("planning-row-0")).getByText("Bravo")).toBeTruthy();
    expect(mention(0)).toBe("(1 fois sur 2)");
    fireEvent.changeText(screen.getByTestId("planning-name"), "Ordre");
    await save();
    const [routine] = await planning.listRoutines();
    expect(routine?.entries.map((item) => item.sessionId)).toEqual([b.id, a.id]);
  });

  // Recette du 27/12/2026 (Hermann : « un appui long sur le titre d'un colonne permet de la supprimer via un popover, les deux premières
  // colonnes ne peuvent être supprimées »). [Raccourcir en touchant un numéro de colonne (RM-260) — remplacé.]
  it("grille : appui long sur le titre d'une colonne, menu natif « Supprimer le créneau » ; #1 et #2 sans menu ; une séance restée sans point est jouée partout (RM-260)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    await renderPlanning({ date: START });
    await validateSelection([a.id, b.id]);
    fireEvent.press(screen.getByTestId("planning-add-slot"));
    fireEvent.press(screen.getByTestId("planning-add-slot"));
    expect(screen.queryByTestId("planning-column-1-menu")).toBeNull();
    expect(screen.queryByTestId("planning-column-2-menu")).toBeNull();
    expect(screen.getByTestId("planning-column-3-menu")).toBeTruthy();
    expect(removeSlotButton(3).props.label).toBe("Supprimer le créneau");
    // Bravo n'est plus joué qu'au créneau 3 ; le créneau 4 reste pointé pour Alpha.
    fireEvent.press(screen.getByTestId("planning-point-1-1"));
    fireEvent.press(screen.getByTestId("planning-point-1-2"));
    fireEvent.press(screen.getByTestId("planning-point-1-4"));
    expect(mention(1)).toBe("(1 fois sur 4)");
    act(() => removeSlotButton(3).props.onPress());
    expect(screen.queryByTestId("planning-column-4")).toBeNull();
    expect([1, 2, 3].every((column) => played(1, column))).toBe(true);
    expect(mention(1)).toBe("(à chaque fois)");
    expect(mention(0)).toBe("(à chaque fois)");
  });

  it("grille : supprimer un créneau du milieu décale les suivants avec leurs points", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    await renderPlanning({ date: START });
    await validateSelection([a.id, b.id]);
    fireEvent.press(screen.getByTestId("planning-add-slot"));
    fireEvent.press(screen.getByTestId("planning-add-slot"));
    fireEvent.press(screen.getByTestId("planning-point-0-4"));
    act(() => removeSlotButton(3).props.onPress());
    expect(played(0, 3)).toBe(false);
    expect(played(1, 3)).toBe(true);
    expect(mention(0)).toBe("(2 fois sur 3)");
  });

  // Recette du 27/12/2026 (Hermann : « Planifier une séance, deux séances A et B, A tout le temps, B uniquement sur le premier créneau, on
  // supprime A de la planification : B reste avec deux créneau dont un pas utilisé (une fois sur deux). Ca ne doit pas arriver. » ;
  // « il y a toujours au minimum deux créneaux » ; « un créneau a au moins un cercle actif parmi les séances » ; « si une séance reste
  // seule elle a toujours deux créneau pleins »).
  it("grille : A partout, B en #1 seul, A retirée par « Changer » → B jouée en #1 et #2, deux créneaux, enregistrée « à chaque fois »", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    await renderPlanning({ date: START });
    await validateSelection([a.id, b.id]);
    fireEvent.press(screen.getByTestId("planning-point-1-2"));
    expect(mention(1)).toBe("(1 fois sur 2)");
    fireEvent.press(screen.getByTestId("planning-change"));
    act(() => pendingPlanningSheet("selection")!.onValidate([b.id]));
    expect(within(screen.getByTestId("planning-row-0")).getByText("Bravo")).toBeTruthy();
    expect(screen.getByTestId("planning-column-2")).toBeTruthy();
    expect(screen.queryByTestId("planning-column-3")).toBeNull();
    expect(played(0, 1) && played(0, 2)).toBe(true);
    expect(mention(0)).toBe("(à chaque fois)");
    // Séance seule : aucun de ses points ne peut être retiré (le créneau resterait vide).
    fireEvent.press(screen.getByTestId("planning-point-0-2"));
    expect(played(0, 2)).toBe(true);
    await save();
    const [routine] = await planning.listRoutines();
    expect(routine?.entries.map((entry) => [entry.sessionId, entry.frequency])).toEqual([[b.id, { x: 2, n: 2, positions: [1, 2] }]]);
  });

  it("grille : un créneau vidé par le retrait d'une séance est retiré (il en reste au moins deux)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    const c = await sessions.createStructured(input("Charlie"));
    await renderPlanning({ date: START });
    await validateSelection([a.id, b.id, c.id]);
    fireEvent.press(screen.getByTestId("planning-add-slot"));
    // Créneau 3 : Charlie seule ; Alpha et Bravo en #1 et #2.
    fireEvent.press(screen.getByTestId("planning-point-0-3"));
    fireEvent.press(screen.getByTestId("planning-point-1-3"));
    fireEvent.press(screen.getByTestId("planning-change"));
    act(() => pendingPlanningSheet("selection")!.onValidate([a.id, b.id]));
    expect(screen.getByTestId("planning-column-2")).toBeTruthy();
    expect(screen.queryByTestId("planning-column-3")).toBeNull();
    expect(mention(0)).toBe("(à chaque fois)");
    expect(mention(1)).toBe("(à chaque fois)");
  });

  it("grille : une routine existante s'ouvre avec ses créneaux et ses points enregistrés (un créneau, trois créneaux)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    const single = await planning.createRoutine({ name: "Un", startDate: START, time: "08:00", repetition: null, entries: [{ id: "e1", sessionId: a.id, frequency: EVERY_TIME }] });
    if (single.status !== "SAVED") throw new Error(single.status);
    await renderPlanning({ routineId: single.routine.id });
    expect(screen.getByTestId("planning-column-1")).toBeTruthy();
    expect(screen.queryByTestId("planning-column-2")).toBeNull();
    screen.unmount();
    const three = await planning.createRoutine({
      name: "Trois",
      startDate: START,
      time: "08:00",
      repetition: null,
      entries: [
        { id: "e2", sessionId: a.id, frequency: { x: 1, n: 3, positions: [2] } },
        { id: "e3", sessionId: b.id, frequency: EVERY_TIME },
      ],
    });
    if (three.status !== "SAVED") throw new Error(three.status);
    await renderPlanning({ routineId: three.routine.id });
    expect(screen.getByTestId("planning-column-3")).toBeTruthy();
    expect(screen.queryByTestId("planning-column-4")).toBeNull();
    expect([played(0, 1), played(0, 2), played(0, 3)]).toEqual([false, true, false]);
    expect(mention(0)).toBe("(1 fois sur 3)");
  });

  it("occurrence seule depuis l'Agenda (D-536, point 4) : nom figé, sans répétition, seul le créneau ouvert se modifie, sans confirmation", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    const created = await planning.createRoutine({
      name: "Genou",
      startDate: START,
      time: "08:00",
      repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2030-08-26" } },
      entries: [
        { id: "ea", sessionId: a.id, frequency: { x: 1, n: 2, positions: [1] } },
        { id: "eb", sessionId: b.id, frequency: EVERY_TIME },
      ],
      reminderMinutes: null,
    });
    if (created.status !== "SAVED") throw new Error(created.status);
    // 12 août : deuxième occurrence, colonne #2 du cycle (Alpha n'y joue pas).
    await renderPlanning({ routineId: created.routine.id, occurrenceKey: "2030-08-12T08:00" });
    expect(screen.getByTestId("planning-name").props.editable).toBe(false);
    expect(screen.queryByTestId("planning-repetition")).toBeNull();
    expect(screen.getByTestId("planning-column-1-muted")).toBeTruthy();
    expect(screen.queryByTestId("planning-column-2-muted")).toBeNull();
    expect(screen.getByTestId("planning-point-0-1").props.accessibilityState).toMatchObject({ disabled: true });
    // Recette du 21/11/2026 (c22-6) : les lignes se réordonnent aussi pour un créneau seul.
    expect(screen.getByTestId("planning-row-0-name").props.accessibilityActions).toEqual([{ name: "moveDown", label: "Descendre" }]);
    // Activer Alpha dans ce créneau, puis désactiver Bravo.
    fireEvent.press(screen.getByTestId("planning-point-0-2"));
    fireEvent.press(screen.getByTestId("planning-point-1-2"));
    expect([played(0, 2), played(1, 2)]).toEqual([true, false]);
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    expect(screen.queryByTestId("planning-modify-confirm")).toBeNull();
    const occurrences = await planning.rangeOccurrences("2030-08-01", "2030-08-31", () => true);
    expect(occurrences.map((occurrence) => occurrence.contents.map((content) => content.sessionId))).toEqual([[a.id, b.id], [a.id], [a.id, b.id], [b.id]]);
    // La routine elle-même est inchangée.
    expect((await planning.getRoutine(created.routine.id))?.entries.map((entry) => entry.frequency.positions)).toEqual([[1], [1]]);
  });

  // D-554 / RM-273 (DSF Plan § 7) : case vide du Plan — modale du créneau avec la date touchée et l'heure habituelle de la
  // routine ; parcours entier (rotation non appliquée) ; Enregistrer ajoute un créneau sans modifier la répétition.
  it("créneau ajouté depuis le Plan : date et heure pré-remplies, parcours entier, répétition inchangée (D-554)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    const created = await planning.createRoutine({
      name: "Genou",
      startDate: START,
      time: "08:00",
      repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2030-08-26" } },
      entries: [
        { id: "ea", sessionId: a.id, frequency: { x: 1, n: 2, positions: [1] } },
        { id: "eb", sessionId: b.id, frequency: EVERY_TIME },
      ],
      reminderMinutes: null,
    });
    if (created.status !== "SAVED") throw new Error(created.status);
    await renderPlanning({ addTo: created.routine.id, date: "2030-08-07" });
    expect(screen.getByTestId("planning-start-date").props.accessibilityLabel).toContain("7");
    expect(screen.getByTestId("planning-start-time").props.accessibilityLabel).toContain("08:00");
    expect(screen.queryByTestId("planning-repetition")).toBeNull();
    expect(screen.getByTestId("planning-name").props.editable).toBe(false);
    expect([played(0, 1), played(1, 1)]).toEqual([true, true]);
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    const routine = await planning.getRoutine(created.routine.id);
    expect(routine?.repetition).toEqual({ unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2030-08-26" } });
    expect(routine?.overrides).toMatchObject([{ key: "2030-08-07T08:00+A1", date: "2030-08-07", time: "08:00", sessions: null, added: true }]);
    const occurrences = await planning.rangeOccurrences("2030-08-07", "2030-08-07", () => true);
    expect(occurrences.map((occurrence) => occurrence.contents.map((content) => content.sessionId))).toEqual([[a.id, b.id]]);
  });

  // Recette du 21/11/2026 (c22-5, c22-6) : désactiver dans un créneau seul la seule pastille d'une séance reste enregistrable ;
  // l'ordre choisi est conservé pour ce créneau seulement, et relu à la réouverture.
  it("créneau seul : séance sans autre pastille désactivable, ordre conservé pour ce créneau (recette du 21/11/2026)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    const c = await sessions.createStructured(input("Charlie"));
    const created = await planning.createRoutine({
      name: "Genou",
      startDate: START,
      time: "08:00",
      repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2030-08-26" } },
      entries: [
        { id: "ea", sessionId: a.id, frequency: { x: 1, n: 2, positions: [1] } },
        { id: "eb", sessionId: b.id, frequency: EVERY_TIME },
        { id: "ec", sessionId: c.id, frequency: EVERY_TIME },
      ],
      reminderMinutes: null,
    });
    if (created.status !== "SAVED") throw new Error(created.status);
    // 5 août : colonne #1, Alpha n'a de pastille que là.
    await renderPlanning({ routineId: created.routine.id, occurrenceKey: "2030-08-05T08:00" });
    fireEvent.press(screen.getByTestId("planning-point-0-1"));
    expect(played(0, 1)).toBe(false);
    expect(validateEnabled()).toBe(true);
    // Charlie remonte en tête (deux montées).
    fireEvent(screen.getByTestId("planning-row-2-name"), "accessibilityAction", { nativeEvent: { actionName: "moveUp" } });
    fireEvent(screen.getByTestId("planning-row-1-name"), "accessibilityAction", { nativeEvent: { actionName: "moveUp" } });
    await save();
    const occurrences = await planning.rangeOccurrences("2030-08-05", "2030-08-12", () => true);
    expect(occurrences.map((occurrence) => occurrence.contents.map((content) => content.sessionId))).toEqual([
      [c.id, b.id],
      [b.id, c.id],
    ]);
    // La routine est inchangée.
    expect((await planning.getRoutine(created.routine.id))?.entries.map((entry) => entry.id)).toEqual(["ea", "eb", "ec"]);
    // Réouverture : l'ordre du créneau est relu.
    screen.unmount();
    await renderPlanning({ routineId: created.routine.id, occurrenceKey: "2030-08-05T08:00" });
    expect(screen.getByTestId("planning-row-0-name").props.accessibilityLabel).toContain("Charlie");
  });

  it("modification depuis le Journal sans changement : ni confirmation ni enregistrement (recette du 21/11/2026)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const created = await planning.createRoutine({
      name: "Genou",
      startDate: START,
      time: "08:00",
      repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2030-08-26" } },
      entries: [{ id: "ea", sessionId: a.id, frequency: EVERY_TIME }],
      reminderMinutes: null,
    });
    if (created.status !== "SAVED") throw new Error(created.status);
    const before = (await planning.getRoutine(created.routine.id))?.updatedAt;
    await renderPlanning({ routineId: created.routine.id });
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    expect(screen.queryByTestId("planning-modify-confirm")).toBeNull();
    expect((await planning.getRoutine(created.routine.id))?.updatedAt).toBe(before);
  });

  it("modification depuis le Journal : confirmation « N créneaux à venir seront modifiés. » (constat E du 20/11/2026)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const created = await planning.createRoutine({
      name: "Genou",
      startDate: START,
      time: "08:00",
      repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2030-08-26" } },
      entries: [{ id: "ea", sessionId: a.id, frequency: EVERY_TIME }],
      reminderMinutes: null,
    });
    if (created.status !== "SAVED") throw new Error(created.status);
    await renderPlanning({ routineId: created.routine.id });
    // Recette du 21/11/2026 : la confirmation suit une modification réelle.
    fireEvent.changeText(screen.getByTestId("planning-name"), "Genou droit");
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    expect(screen.getByText("4 créneaux à venir seront modifiés.")).toBeTruthy();
    fireEvent.press(screen.getByTestId("planning-modify-cancel"));
    await flush();
    expect(screen.queryByTestId("planning-modify-confirm")).toBeNull();
  });

  it("planification existante : nom vide à compléter (RM-264), « pendant » conservé, motifs n différents ramenés à un cycle commun (RM-263), retraits conservés", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    const now = new Date().toISOString();
    await database.runAsync(
      `INSERT INTO routines (id, owner_id, name, start_date, start_time, repeat_unit, repeat_every, repeat_weekdays, end_kind, end_date, end_count, reminder_minutes, created_at, updated_at)
       SELECT 'legacy', id, '', '${START}', '08:00', 'WEEK', 1, '1', 'FOR', NULL, 6, NULL, '${now}', '${now}' FROM users`,
    );
    await database.runAsync(`INSERT INTO routine_entries VALUES ('l1', 'legacy', 0, '${a.id}', 2, 2, '1,2'), ('l2', 'legacy', 1, '${b.id}', 2, 3, '1,3')`);
    // Retrait existant (données antérieures, sans trace — D-568 : aucune reprise rétroactive). [Retrait par `excludeOccurrence` —
    // remplacé le 23/11/2026 : depuis D-568, une suppression depuis l'Agenda d'un créneau de la répétition laisse une trace.]
    await database.runAsync("INSERT INTO routine_exclusions (routine_id, occurrence_key, created_at) VALUES ('legacy', '2030-08-12T08:00', ?)", [now]);
    await renderPlanning({ routineId: "legacy" });
    expect(screen.getByTestId("planning-name").props.value).toBe("");
    expect(validateEnabled()).toBe(false);
    // Recette du 19/11/2026 (d4) : « pendant 6 semaines » reste une durée.
    // PLANIF-PENDANT-JUSQUAU : valeur de la ligne « Pendant ». [D-697 : ligne Fin « Pendant 6 semaines » — remplacé.]
    expect(rowText("planning-for-row", "6 semaines")).toBeTruthy();
    expect(screen.getByTestId("planning-column-6")).toBeTruthy();
    expect(mention(0)).toBe("(à chaque fois)");
    expect(mention(1)).toBe("(4 fois sur 6)");
    fireEvent.changeText(screen.getByTestId("planning-name"), "Ancienne");
    await save();
    const routine = await planning.getRoutine("legacy");
    expect(routine).toMatchObject({ name: "Ancienne", exclusions: ["2030-08-12T08:00"] });
    expect(routine?.repetition?.end).toEqual({ kind: "FOR", count: 6 });
    expect(routine?.entries.map((entry) => entry.frequency.positions)).toEqual([
      [1, 2, 3, 4, 5, 6],
      [1, 3, 4, 6],
    ]);
  });

  it("cycle enregistré au-delà de 7 : la modification demande de le ramener à 7 au plus (RM-263)", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    const now = new Date().toISOString();
    await database.runAsync(
      `INSERT INTO routines (id, owner_id, name, start_date, start_time, repeat_unit, repeat_every, repeat_weekdays, end_kind, end_date, end_count, reminder_minutes, created_at, updated_at)
       SELECT 'long', id, 'Long', '${START}', '08:00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '${now}', '${now}' FROM users`,
    );
    await database.runAsync(`INSERT INTO routine_entries VALUES ('l1', 'long', 0, '${a.id}', 1, 4, '1'), ('l2', 'long', 1, '${b.id}', 1, 3, '2')`);
    await renderPlanning({ routineId: "long" });
    expect(screen.getByTestId("planning-cycle-too-long")).toBeTruthy();
    expect(validateEnabled()).toBe(false);
    fireEvent.press(screen.getByTestId("planning-column-4"));
    expect(screen.queryByTestId("planning-cycle-too-long")).toBeNull();
    // Recette du 27/12/2026 (Hermann : « un créneau a au moins un cercle actif parmi les séances ») : les colonnes 3 et 4, restées
    // vides, sont retirées ; il reste deux créneaux, enregistrables. [Colonnes 3 et 4 gardées vides, à pointer avant l’enregistrement
    // (RM-254) — remplacé.]
    expect(screen.getByTestId("planning-column-2")).toBeTruthy();
    expect(screen.queryByTestId("planning-column-3")).toBeNull();
    expect(played(0, 1) && !played(0, 2) && !played(1, 1) && played(1, 2)).toBe(true);
    expect(validateEnabled()).toBe(true);
  });

  it("recette du 14/12/2026 (KO « Rappel ») : roulette Sans, 5 min, 15 min, 30 min, 1 h, 2 h, 4 h, 24 h — ni « Autre… » ni roulette heures / minutes", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    await renderPlanning({ sessionId: created.id, date: START });
    expect(screen.queryByTestId("planning-reminder-switch")).toBeNull();
    // [Rangée de boutons Sans / 15' / 30' / 1h / Autre (D-524) — remplacée par la roulette (D-697).]
    expect(screen.queryByTestId("planning-reminder-options")).toBeNull();
    fireEvent.press(screen.getByTestId("planning-reminder-row"));
    expect(wheelLabels("planning-reminder-wheel")).toEqual(["Sans", "5 min", "15 min", "30 min", "1 h", "2 h", "4 h", "24 h"]);
    expect(screen.queryByText("Autre…")).toBeNull();
    expect(screen.getByTestId("planning-reminder-wheel").props.selection).toBe(15);
    expect(screen.queryByTestId("planning-reminder-hours", { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByTestId("planning-reminder-custom", { includeHiddenElements: true })).toBeNull();
    expect(screen.UNSAFE_queryAllByType(DurationWheelPicker)).toHaveLength(0);
    turnWheel("planning-reminder-wheel", 240);
    await flush();
    expect(rowText("planning-reminder-row", "4 h")).toBeTruthy();
    turnWheel("planning-reminder-wheel", 1440);
    await flush();
    expect(rowText("planning-reminder-row", "24 h")).toBeTruthy();
    turnWheel("planning-reminder-wheel", 60);
    await flush();
    expect(rowText("planning-reminder-row", "1 h")).toBeTruthy();
    turnWheel("planning-reminder-wheel", 5);
    await flush();
    expect(rowText("planning-reminder-row", "5 min")).toBeTruthy();
    turnWheel("planning-reminder-wheel", 1440);
    await flush();
    await save();
    const [routine] = await planning.listRoutines();
    expect(routine?.reminderMinutes).toBe(1440);
  });

  it("recette du 14/12/2026 (KO « Rappel ») : délai enregistré hors de la liste (ancien « Autre ») — la ligne l'affiche tel quel, la roulette l'ajoute à sa place", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    const saved = await planning.createRoutine({ name: "Gainage", startDate: START, time: "08:00", repetition: null, entries: [{ id: "e1", sessionId: created.id, frequency: EVERY_TIME }], reminderMinutes: 45 });
    if (saved.status !== "SAVED") throw new Error("setup");
    await renderPlanning({ routineId: saved.routine.id });
    expect(rowText("planning-reminder-row", "45 min")).toBeTruthy();
    fireEvent.press(screen.getByTestId("planning-reminder-row"));
    expect(screen.getByTestId("planning-reminder-wheel").props.selection).toBe(45);
    expect(wheelLabels("planning-reminder-wheel")).toEqual(["Sans", "5 min", "15 min", "30 min", "45 min", "1 h", "2 h", "4 h", "24 h"]);
  });

  it("notifications jamais demandées : la demande système a lieu au choix d'un délai ; refusée, le rappel reste « Sans » sans texte (RM-052, RM-053)", async () => {
    permission = "undetermined";
    const created = await sessions.createStructured(input("Gainage"));
    await renderPlanning({ sessionId: created.id, date: START });
    expect(rowText("planning-reminder-row", "Sans")).toBeTruthy();
    const alert = jest.spyOn(Alert, "alert");
    fireEvent.press(screen.getByTestId("planning-reminder-row"));
    turnWheel("planning-reminder-wheel", 30);
    await flush();
    expect(alert).not.toHaveBeenCalled();
    expect(rowText("planning-reminder-row", "Sans")).toBeTruthy();
    expect(screen.getByTestId("planning-reminder-wheel").props.selection).toBe(0);
    expect(screen.queryByTestId("planning-reminder-denied")).toBeNull();
    await save();
    const [routine] = await planning.listRoutines();
    expect(routine?.reminderMinutes).toBeNull();
  });

  it("notifications refusées : choisir un délai ouvre le message natif ; « Autoriser » mène à Réglages et le délai s'applique au retour (recette du 19/11, k14)", async () => {
    permission = "denied";
    const listeners: ((state: string) => void)[] = [];
    jest.spyOn(AppState, "addEventListener").mockImplementation(((_type: string, listener: (state: string) => void) => {
      listeners.push(listener);
      return { remove: () => undefined };
    }) as never);
    const openSettings = jest.spyOn(Linking, "openSettings").mockResolvedValue(undefined);
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const created = await sessions.createStructured(input("Gainage"));
    await renderPlanning({ sessionId: created.id, date: START });
    fireEvent.press(screen.getByTestId("planning-reminder-row"));
    turnWheel("planning-reminder-wheel", 30);
    await flush();
    expect(alert).toHaveBeenCalledWith("Notifications désactivées", expect.any(String), expect.any(Array));
    expect(rowText("planning-reminder-row", "Sans")).toBeTruthy();
    expect(screen.queryByTestId("planning-reminder-denied")).toBeNull();
    const buttons = alert.mock.calls[0]![2] as { text: string; onPress?: () => void }[];
    act(() => buttons.find((button) => button.text === "Autoriser")!.onPress!());
    expect(openSettings).toHaveBeenCalled();
    permission = "granted";
    act(() => listeners.forEach((listener) => listener("active")));
    await flush();
    expect(rowText("planning-reminder-row", "30 min")).toBeTruthy();
  });

  it("notifications retirées dans Réglages : un rappel enregistré revient à « Sans », sans texte sous la carte (e3, k14)", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    const saved = await planning.createRoutine({ name: "Gainage", startDate: START, time: "08:00", repetition: null, entries: [{ id: "e1", sessionId: created.id, frequency: EVERY_TIME }], reminderMinutes: 15 });
    if (saved.status !== "SAVED") throw new Error("setup");
    permission = "denied";
    await renderPlanning({ routineId: saved.routine.id });
    expect(rowText("planning-reminder-row", "Sans")).toBeTruthy();
    expect(screen.queryByTestId("planning-reminder-denied")).toBeNull();
  });

  it("D-697 : Début — date et heure touchables séparément, calendrier intégré et roulette dans la ligne ; valeurs en bleu KODJO (recette du 19/11, k8, k19)", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    await renderPlanning({ sessionId: created.id, date: START });
    // k8 : date et heure dans le style des autres valeurs (bleu KODJO).
    const valueColor = (testID: string, text: string) => StyleSheet.flatten(within(screen.getByTestId(testID)).getByText(text).props.style).color;
    expect(valueColor("planning-start-time", "08:00")).toBe(valueColor("planning-repetition-row", "Aucune"));
    expect(valueColor("planning-start-time", "08:00")).toBe("#0508E5");
    fireEvent.press(screen.getByTestId("planning-start-time"));
    expect(expanded("planning-start-time")).toBe(true);
    expect(expanded("planning-start-date")).toBe(false);
    expect(screen.queryByTestId("wheel-picker-overlay")).toBeNull();
    expect(screen.UNSAFE_queryAllByType(DurationWheelPicker)).toHaveLength(0);
    expect(screen.getByTestId("planning-time-hours-unit").props.text).toBe("heures");
    turnWheel("planning-time-hours", 9);
    turnWheel("planning-time-minutes", 30);
    expect(rowText("planning-start-time", "09:30")).toBeTruthy();
    expect(within(screen.getByTestId("planning-start-time-drawer")).queryByText(/Valider|Annuler/)).toBeNull();
    // La date se déplie à la place de l'heure (une seule ligne dépliée).
    fireEvent.press(screen.getByTestId("planning-start-date"));
    expect(expanded("planning-start-time")).toBe(false);
    expect(screen.queryByTestId("planning-time-hours")).toBeNull();
    const panel = screen.getByTestId("planning-start-calendar");
    expect(panel.findAll((node) => node.props.colorScheme === "light").length).toBeGreaterThan(0);
    const calendar = panel.findAll((node) => typeof node.props.onDateChange === "function")[0]!;
    act(() => calendar.props.onDateChange(new Date(2030, 7, 7, 12, 0)));
    expect(synthesis()).toContain("le 7 août 2030, à 9h30");
    fireEvent.press(screen.getByTestId("planning-start-date"));
    expect(screen.queryByTestId("planning-start-calendar")).toBeNull();
    expect(screen.queryByTestId("planning-date-popover-panel")).toBeNull();
  });

  // [D-697 : Fin — segmenté natif « Pendant | Jusqu'au » ; recette du 14/12/2026 (KO « Fin ») : unité propre du « pendant » ;
  // unité jours, bascule — remplacés par PLANIF-PENDANT-JUSQUAU (14/12/2026).]
  it("PLANIF-PENDANT-JUSQUAU (D-520, RM-047a) : semaines — deux lignes liées toujours affichées, une seule dépliée ; chaque ligne met l'autre à jour", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    await renderPlanning({ sessionId: created.id, date: START });
    enableRepetition();
    fireEvent.press(screen.getByTestId("planning-weekday-1"));
    // Ni ligne « Fin » ni segmenté ; « Pendant » puis « Jusqu'au », valeurs affichées (Hermann, 18/12/2026 : défaut 4 semaines de
    // 7 jours, lundi 5 août → 1er septembre 2030). [2 septembre, 5 semaines civiles — remplacé.]
    expect(screen.queryByTestId("planning-end-row")).toBeNull();
    expect(screen.queryByTestId("planning-end-kind-segmented")).toBeNull();
    expect(within(screen.getByTestId("planning-for-row")).getByText("Pendant")).toBeTruthy();
    expect(within(screen.getByTestId("planning-until-row")).getByText("Jusqu’au")).toBeTruthy();
    expect(rowText("planning-for-row", "4 semaines")).toBeTruthy();
    expect(rowText("planning-until-row", /^1 sept\.? 2030$/)).toBeTruthy();
    expect(synthesis()).toContain("jusqu’au 1 septembre 2030");
    // « Pendant » : roulette native, dépliée sous la ligne — recette du 14/12/2026, 15 h 45 : nombre (1 à 52 en semaines) et unité
    // (jours, semaines, mois). [Nombre seul, sans unité — remplacé.]
    fireEvent.press(screen.getByTestId("planning-for-row"));
    expect(expanded("planning-for-row")).toBe(true);
    expect(screen.getByTestId("planning-end-count-wheel").props.selection).toBe(4);
    expect(wheelLabels("planning-end-count-wheel")).toEqual(Array.from({ length: 52 }, (_, index) => String(index + 1)));
    expect(wheelLabels("planning-end-unit-wheel")).toEqual(["jours", "semaines", "mois"]);
    expect(screen.getByTestId("planning-end-unit-wheel").props.selection).toBe(1);
    expect(screen.queryByTestId("planning-end-calendar")).toBeNull();
    // Roulette tournée : la date suit aussitôt, ligne toujours dépliée (dimanche de la 3e semaine).
    turnWheel("planning-end-count-wheel", 3);
    expect(expanded("planning-for-row")).toBe(true);
    expect(rowText("planning-for-row", "3 semaines")).toBeTruthy();
    expect(rowText("planning-until-row", /^25 août 2030$/)).toBeTruthy();
    expect(synthesis()).toContain("jusqu’au 25 août 2030");
    // « Jusqu'au » : le calendrier se déplie, « Pendant » se replie (une seule ligne dépliée).
    fireEvent.press(screen.getByTestId("planning-until-row"));
    expect(expanded("planning-until-row")).toBe(true);
    expect(expanded("planning-for-row")).toBe(false);
    expect(screen.getByTestId("planning-end-calendar")).toBeTruthy();
    expect(screen.queryByTestId("planning-end-count-wheel")).toBeNull();
    // Jeudi 22 août : durée exacte, 18 jours (Hermann, 18/12/2026) ; la date reste celle choisie. [3 semaines civiles — remplacé.]
    pickUntilDate(new Date(2030, 7, 22, 12, 0));
    expect(expanded("planning-until-row")).toBe(true);
    expect(rowText("planning-for-row", "18 jours")).toBeTruthy();
    expect(rowText("planning-until-row", /^22 août 2030$/)).toBeTruthy();
    expect(synthesis()).toContain("jusqu’au 22 août 2030");
    pickUntilDate(new Date(2030, 7, 25, 12, 0));
    expect(rowText("planning-for-row", "3 semaines")).toBeTruthy();
    pickUntilDate(new Date(2030, 7, 26, 12, 0));
    expect(rowText("planning-for-row", "22 jours")).toBeTruthy();
    await save();
    const [routine] = await planning.listRoutines();
    expect(routine?.repetition).toMatchObject({ unit: "WEEK", end: { kind: "UNTIL", date: "2030-08-26" } });
  });

  // Recette du 14/12/2026, 15 h 45 : unité propre du « pendant » (jours, semaines, mois ; 31, 52, 18 au plus). [RM-257 : unité de
  // la répétition, recomptée à son changement — remplacé.]
  it("« Pendant » : unité choisie dans la roulette (jours 31, semaines 52, mois 18) ; début compris ; enregistré et relu", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    await renderPlanning({ sessionId: created.id, date: START });
    fireEvent.press(screen.getByTestId("planning-repetition-row"));
    chooseRepetition("ON");
    turnWheel("planning-unit-wheel", 0);
    expect(rowText("planning-repetition-row", "Tous les jours")).toBeTruthy();
    // L'unité de la répétition ne change pas la borne.
    expect(rowText("planning-until-row", /^1 sept\.? 2030$/)).toBeTruthy();
    expect(rowText("planning-for-row", "4 semaines")).toBeTruthy();
    fireEvent.press(screen.getByTestId("planning-for-row"));
    // Mois : « Jusqu'au » gardé (1er septembre), nombre recompté depuis le début (1 mois du 5 août : jusqu'au 4 septembre) ; 18
    // valeurs. Hermann, 19/12/2026 : mois comptés depuis le début. [Mois civils (août, septembre : 2 mois ; 1 mois → 31 août) — remplacé.]
    turnWheel("planning-end-unit-wheel", 2);
    expect(rowText("planning-for-row", "1 mois")).toBeTruthy();
    expect(rowText("planning-until-row", /^1 sept\.? 2030$/)).toBeTruthy();
    expect(wheelLabels("planning-end-count-wheel")).toHaveLength(18);
    turnWheel("planning-end-count-wheel", 1);
    expect(rowText("planning-until-row", /^4 sept\.? 2030$/)).toBeTruthy();
    // Jours : 31 valeurs ; 5 août → 4 septembre, début compris.
    turnWheel("planning-end-unit-wheel", 0);
    expect(rowText("planning-for-row", "31 jours")).toBeTruthy();
    expect(wheelLabels("planning-end-count-wheel")).toHaveLength(31);
    turnWheel("planning-end-count-wheel", 10);
    // 10 jours depuis le 5 août compris : 14 août.
    expect(rowText("planning-for-row", "10 jours")).toBeTruthy();
    expect(rowText("planning-until-row", /^14 août 2030$/)).toBeTruthy();
    expect(synthesis()).toContain("jusqu’au 14 août 2030");
    pickUntilDate(new Date(2030, 7, 9, 12, 0));
    expect(rowText("planning-for-row", "5 jours")).toBeTruthy();
    fireEvent.press(screen.getByTestId("planning-for-row"));
    turnWheel("planning-end-count-wheel", 10);
    await save();
    const [routine] = await planning.listRoutines();
    expect(routine?.repetition).toMatchObject({ unit: "DAY", end: { kind: "FOR", count: 10 } });
    screen.unmount();
    await renderPlanning({ routineId: routine!.id });
    expect(rowText("planning-for-row", "10 jours")).toBeTruthy();
    expect(rowText("planning-until-row", /^14 août 2030$/)).toBeTruthy();
  });

  it("jours qui ne tiennent pas : « X jours par semaine » (RM-259)", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    await renderPlanning({ sessionId: created.id, date: START });
    enableRepetition();
    for (const day of [1, 2, 3, 4, 5]) fireEvent.press(screen.getByTestId(`planning-weekday-${day}`));
    fireEvent(screen.getByTestId("planning-synthesis"), "textLayout", { nativeEvent: { lines: [{}, {}, {}] } });
    expect(synthesis()).toContain("toutes les semaines, 5 jours par semaine, à 8h");
  });

  it("« Changer » ouvre la sélection en feuille avec la liste actuelle ; une séance ajoutée est jouée dans tous les créneaux", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    await renderPlanning({ sessionId: a.id, date: START });
    fireEvent.press(screen.getByTestId("planning-column-2"));
    fireEvent.press(screen.getByTestId("planning-change"));
    expect(mockPush).toHaveBeenLastCalledWith("/planning-selection");
    const request = pendingPlanningSheet("selection");
    expect(request).toMatchObject({ initial: [a.id] });
    act(() => request!.onValidate([a.id, b.id]));
    expect(played(1, 1) && played(1, 2)).toBe(true);
    // D-553 : le nom généré suit la composition. [Nom vidé à plusieurs séances (RM-258) — remplacé.]
    expect(screen.getByTestId("planning-name").props.value).toBe("Alpha + Bravo");
  });

  it("fermer la sélection initiale sans contenu ferme Planifier sans rien écrire", async () => {
    await sessions.createStructured(input("Alpha"));
    await renderPlanning({ date: START });
    fireEvent.press(screen.getByTestId("screen-header-back"));
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(await planning.listRoutines()).toEqual([]);
  });

  // Recette du 14/12/2026, 15 h 40 (Hermann : « Le problème de la page blanche n'est pas résolu », KO `d697-format`) : routine et
  // programme déposés par le Journal — formulaire rendu dès la première image, sans lire la routine.
  it("ouverture depuis le Journal : formulaire dès la première image, sans relire la routine ; rien ne change ensuite", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    const service = new SessionService(sessions);
    const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
    const tree = (params: Parameters<typeof PlanningScreen>[0]["params"]) => (
      <TestSafeAreaProvider>
        <SessionServiceContext.Provider value={service}>
          <ReferentialServiceContext.Provider value={referentials}>
            <PlanningServiceContext.Provider value={planning}>
              <PlanningScreen params={params} />
            </PlanningServiceContext.Provider>
          </ReferentialServiceContext.Provider>
        </SessionServiceContext.Provider>
      </TestSafeAreaProvider>
    );
    render(tree({ sessionId: created.id, date: START }));
    await flush();
    await save();
    screen.unmount();
    const [routine] = await planning.listRoutines();
    const getRoutine = jest.spyOn(planning, "getRoutine");
    primeRoutineOpening({ routine: routine!, program: null, startedOn: null });
    render(tree({ routineId: routine!.id }));
    // Première image, avant toute lecture : le formulaire est là.
    expect(screen.getByTestId("planning-repetition-row")).toBeTruthy();
    const before = synthesis();
    await flush();
    expect(synthesis()).toBe(before);
    expect(getRoutine).not.toHaveBeenCalled();
    // Relais repris une seule fois : une autre ouverture lit la routine.
    screen.unmount();
    render(tree({ routineId: routine!.id }));
    await flush();
    expect(getRoutine).toHaveBeenCalled();
    getRoutine.mockRestore();
  });
});

/**
 * PROG-CAT-01 (D-549 ; Hermann, 21/11/2026, points 1 et 5) : « + Planifier une séance » depuis un programme — programme
 * présélectionné et non modifiable, dates bornées par la période, « pendant N » plafonné ; la routine enregistrée est rattachée.
 */
describe("Planifier depuis un programme (PROG-CAT-01)", () => {
  it("programme présélectionné, début ramené dans la période, fin bornée ; routine rattachée", async () => {
    const programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, newId: () => "prog-1", now: () => new Date(2030, 0, 1) });
    const saved = await programs.createProgram({ name: "Genou", objective: "", startDate: "2030-08-10", endDate: "2030-08-31", painTracking: false });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const created = await sessions.createStructured(input("Gainage"));
    const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
    render(
      <TestSafeAreaProvider>
        <SessionServiceContext.Provider value={new SessionService(sessions)}>
          <ReferentialServiceContext.Provider value={referentials}>
            <PlanningServiceContext.Provider value={planning}>
              <ProgramServiceContext.Provider value={programs}>
                <PlanningScreen params={{ sessionId: created.id, date: START, programId: "prog-1" }} />
              </ProgramServiceContext.Provider>
            </PlanningServiceContext.Provider>
          </ReferentialServiceContext.Provider>
        </SessionServiceContext.Provider>
      </TestSafeAreaProvider>,
    );
    await flush();
    expect(within(screen.getByTestId("planning-program")).getByText("Genou")).toBeTruthy();
    // La ligne Programme n'est pas une commande (non modifiable ici).
    expect(screen.getByTestId("planning-program").props.accessibilityRole).toBeUndefined();
    expect(synthesis()).toMatch(/ le 10 août 2030, à 8h$/);
    enableRepetition();
    fireEvent.press(screen.getByTestId("planning-weekday-6"));
    await flush();
    // Défaut « jusqu'au + 4 semaines » ramené à la fin du programme.
    expect(synthesis()).toMatch(/jusqu’au 31 août 2030$/);
    // Hermann, 18/12/2026 : durée exacte, 10 → 31 août = 22 jours ; la roulette ne dépasse pas la fin du programme. [4 semaines
    // civiles — remplacé.]
    expect(rowText("planning-for-row", "22 jours")).toBeTruthy();
    // D-698 : fin par défaut « À une échéance, Fin du programme ». Recette du 15/12/2026 : Pendant reste modifiable ; le tourner fait
    // passer la fin « À une date », à la date exacte.
    expect(rowText("planning-until-row", "Fin du programme")).toBeTruthy();
    fireEvent.press(screen.getByTestId("planning-for-row"));
    expect(wheelLabels("planning-end-count-wheel")).toEqual(Array.from({ length: 22 }, (_, index) => String(index + 1)));
    turnWheel("planning-end-count-wheel", 9);
    expect(synthesis()).toMatch(/jusqu’au 18 août 2030$/);
    turnWheel("planning-end-count-wheel", 22);
    expect(synthesis()).toMatch(/jusqu’au 31 août 2030$/);
    await save();
    const [routine] = await planning.listRoutines();
    expect(routine).toMatchObject({ programId: "prog-1", startDate: "2030-08-10" });
    expect(routine?.endMilestone ?? null).toBeNull();
  });

  /**
   * D-721 (Hermann, 28/12/2026 : « si une séance est manquée, on ne peut que la replanifier, pas l'exécuter ») — « Replanifier » depuis le
   * tableau de bord du programme : Planifier pré-rempli (séance, programme, sans répétition) ; la séance enregistrée est liée au créneau
   * manqué qu'elle remplace.
   */
  it("Replanifier : séance et programme pré-remplis, sans répétition ; routine liée au créneau manqué", async () => {
    const programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, newId: () => "prog-1", now: () => new Date(2030, 0, 1) });
    const saved = await programs.createProgram({ name: "Genou", objective: "", startDate: "2030-08-10", endDate: "2030-08-31", painTracking: false });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const created = await sessions.createStructured(input("Gainage"));
    const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
    const slot = { routineId: "r-origine", occurrenceKey: "2030-08-04T08:00", sessionId: created.id };
    render(
      <TestSafeAreaProvider>
        <SessionServiceContext.Provider value={new SessionService(sessions)}>
          <ReferentialServiceContext.Provider value={referentials}>
            <PlanningServiceContext.Provider value={planning}>
              <ProgramServiceContext.Provider value={programs}>
                <PlanningScreen params={{ sessionId: created.id, date: START, programId: "prog-1", replaces: slot }} />
              </ProgramServiceContext.Provider>
            </PlanningServiceContext.Provider>
          </ReferentialServiceContext.Provider>
        </SessionServiceContext.Provider>
      </TestSafeAreaProvider>,
    );
    await flush();
    expect(within(screen.getByTestId("planning-program")).getByText("Genou")).toBeTruthy();
    expect(synthesis()).toMatch(/ le 10 août 2030, à 8h$/);
    // Hermann, 02/01/2027 (test 964, option 1) : date du créneau manqué écrite au-dessus du calendrier de Début.
    await act(async () => fireEvent.press(screen.getByTestId("planning-start-date")));
    expect(screen.getByTestId("planning-start-missed-date").props.children).toBe("Séance manquée le dim. 4 août");
    await save();
    const [routine] = await planning.listRoutines();
    expect(routine).toMatchObject({ programId: "prog-1", repetition: null, replacesSlot: slot, entries: [expect.objectContaining({ sessionId: created.id })] });
  });

  /**
   * D-698 (Hermann, 14/12/2026 ; Figma 14821:26824, 14820:26788) : Début et Fin « À une date | À une échéance » ; échéance choisie
   * dans une roulette (noms seuls) ; Heure séparée ; Pendant et Jusqu'au calculés, grisés ; défaut de la fin : « Fin du programme ».
   */
  it("échéances : défaut « Fin du programme », début à une échéance avec Heure, enregistrées comme références", async () => {
    const programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, newId: () => "prog-1", now: () => new Date(2030, 0, 1) });
    const saved = await programs.createProgram({ name: "Genou", objective: "", startDate: "2030-08-10", endDate: "2030-08-31", painTracking: false });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const created = await sessions.createStructured(input("Gainage"));
    const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
    render(
      <TestSafeAreaProvider>
        <SessionServiceContext.Provider value={new SessionService(sessions)}>
          <ReferentialServiceContext.Provider value={referentials}>
            <PlanningServiceContext.Provider value={planning}>
              <ProgramServiceContext.Provider value={programs}>
                <PlanningScreen params={{ sessionId: created.id, date: START, programId: "prog-1" }} />
              </ProgramServiceContext.Provider>
            </PlanningServiceContext.Provider>
          </ReferentialServiceContext.Provider>
        </SessionServiceContext.Provider>
      </TestSafeAreaProvider>,
    );
    await flush();
    // Recette du 15/12/2026 : une seule ligne Début (date ou échéance, puis l'heure) ; la première valeur déplie le segmenté, en
    // haut, puis le calendrier ou la roulette. Début « À une date » par défaut.
    expect(rowText("planning-start-date", /\d{4}$/)).toBeTruthy();
    expect(rowText("planning-start-time", "08:00")).toBeTruthy();
    fireEvent.press(screen.getByTestId("planning-start-date"));
    expect(boundPicker("planning-start-date-drawer").props.selection).toBe("DATE");
    expect(screen.getByTestId("planning-start-calendar")).toBeTruthy();
    fireEvent.press(screen.getByTestId("planning-start-date"));
    // Sans répétition : aucune ligne Fin.
    expect(screen.queryByTestId("planning-until-row")).toBeNull();
    enableRepetition();
    // Recette du 15/12/2026 : une seule ligne « Fin » (date ou échéance) ; son tiroir : segmenté en haut, puis roulette ou calendrier.
    expect(within(screen.getByTestId("planning-until-row")).getByText("Fin")).toBeTruthy();
    expect(rowText("planning-until-row", "Fin du programme")).toBeTruthy();
    expect(screen.queryByTestId("planning-end-milestone-row")).toBeNull();
    fireEvent.press(screen.getByTestId("planning-until-row"));
    expect(boundPicker("planning-until-drawer").props.selection).toBe("MILESTONE");
    // Phase unique : seulement « Fin du programme ».
    expect(wheelLabels("planning-end-milestone-wheel")).toEqual(["Fin du programme"]);
    expect(screen.queryByTestId("planning-end-calendar")).toBeNull();
    // « À une date » : le tiroir reste ouvert, le calendrier remplace la roulette ; retour à l'échéance.
    chooseBound("planning-until-drawer", "DATE");
    expect(expanded("planning-until-row")).toBe(true);
    expect(screen.getByTestId("planning-end-calendar")).toBeTruthy();
    expect(rowText("planning-until-row", "31 août 2030")).toBeTruthy();
    chooseBound("planning-until-drawer", "MILESTONE");
    expect(rowText("planning-until-row", "Fin du programme")).toBeTruthy();
    fireEvent.press(screen.getByTestId("planning-until-row"));
    // Recette du 15/12/2026 : Pendant avant Fin, dans le cadre de Programme et Début ; Pendant actif à une échéance — le changer
    // recalcule la Fin à la date exacte (« À une date »), puis l'échéance se choisit de nouveau.
    const order = screen.getAllByTestId(/^planning-(program|start-date|repetition-row|for-row|until-row)$/).map((node) => node.props.testID);
    expect(order).toEqual(["planning-program", "planning-start-date", "planning-repetition-row", "planning-for-row", "planning-until-row"]);
    expect(within(screen.getByTestId("planning-slot")).getByTestId("planning-until-row")).toBeTruthy();
    fireEvent.press(screen.getByTestId("planning-for-row"));
    turnWheel("planning-end-count-wheel", 9);
    expect(rowText("planning-until-row", /^18 août 2030$/)).toBeTruthy();
    fireEvent.press(screen.getByTestId("planning-until-row"));
    expect(boundPicker("planning-until-drawer").props.selection).toBe("DATE");
    chooseBound("planning-until-drawer", "MILESTONE");
    fireEvent.press(screen.getByTestId("planning-until-row"));

    fireEvent.press(screen.getByTestId("planning-start-date"));
    chooseBound("planning-start-date-drawer", "MILESTONE");
    // Le tiroir reste ouvert : la roulette des échéances remplace le calendrier.
    expect(expanded("planning-start-date")).toBe(true);
    expect(screen.queryByTestId("planning-start-calendar")).toBeNull();
    expect(rowText("planning-start-date", "Début du programme")).toBeTruthy();
    expect(wheelLabels("planning-start-milestone-wheel")).toEqual(["Début du programme"]);
    expect(rowText("planning-start-time", "08:00")).toBeTruthy();
    expect(screen.queryByTestId("planning-start-bound-row")).toBeNull();
    fireEvent.press(screen.getByTestId("planning-weekday-6"));
    await save();
    const [routine] = await planning.listRoutines();
    expect(routine).toMatchObject({ programId: "prog-1", startDate: "2030-08-10", startMilestone: { kind: "PROGRAM_START" }, endMilestone: { kind: "PROGRAM_END" } });
    expect(routine?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-31" });
  });

  /**
   * Recette du 15/12/2026 (Hermann) : « la modale Fin n'affiche que les phases postérieures à celle choisie dans début » ; une fin
   * devenue incompatible s'affiche « À redéfinir » sans ouvrir la modale, et l'enregistrement attend un nouveau choix.
   */
  it("fin : phases à partir de celle du début ; fin incompatible « À redéfinir » aussitôt, enregistrement bloqué", async () => {
    const programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, newId: () => "prog-1", now: () => new Date(2030, 0, 1) });
    const saved = await programs.createProgram({ name: "Genou", objective: "", startDate: "2030-08-05", endDate: "2030-08-25", painTracking: false });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    jest.spyOn(programs, "calendarVersions").mockImplementation(async () => [
      {
        effectiveFrom: "2030-08-05",
        anchorDate: "2030-08-05",
        setting: {
          periodMode: "ROLLING",
          periodDays: 7,
          prescribedDays: 21,
          rests: [],
          phases: [
            { id: "a", periods: 1, adjustDays: 0, name: "Mobilité" },
            { id: "b", periods: 1, adjustDays: 0, name: "Renforcement" },
            { id: "c", periods: 1, adjustDays: 0, name: "Course" },
          ],
        },
      },
    ]);
    const created = await sessions.createStructured(input("Gainage"));
    const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
    render(
      <TestSafeAreaProvider>
        <SessionServiceContext.Provider value={new SessionService(sessions)}>
          <ReferentialServiceContext.Provider value={referentials}>
            <PlanningServiceContext.Provider value={planning}>
              <ProgramServiceContext.Provider value={programs}>
                <PlanningScreen params={{ sessionId: created.id, date: START, programId: "prog-1" }} />
              </ProgramServiceContext.Provider>
            </PlanningServiceContext.Provider>
          </ReferentialServiceContext.Provider>
        </SessionServiceContext.Provider>
      </TestSafeAreaProvider>,
    );
    await flush();
    enableRepetition();
    fireEvent.press(screen.getByTestId("planning-weekday-1"));
    fireEvent.press(screen.getByTestId("planning-until-row"));
    expect(wheelLabels("planning-end-milestone-wheel")).toEqual(["Fin de Mobilité", "Fin de Renforcement", "Fin du programme"]);
    turnWheel("planning-end-milestone-wheel", 0);
    expect(rowText("planning-until-row", "Fin de Mobilité")).toBeTruthy();
    fireEvent.press(screen.getByTestId("planning-until-row"));
    // Début « Début de Renforcement » : la fin de Mobilité n'est plus compatible — « À redéfinir » sans ouvrir la modale.
    fireEvent.press(screen.getByTestId("planning-start-date"));
    chooseBound("planning-start-date-drawer", "MILESTONE");
    expect(wheelLabels("planning-start-milestone-wheel")).toEqual(["Début du programme", "Début de Renforcement", "Début de Course"]);
    turnWheel("planning-start-milestone-wheel", 1);
    expect(rowText("planning-start-date", "Début de Renforcement")).toBeTruthy();
    fireEvent.press(screen.getByTestId("planning-start-date"));
    expect(rowText("planning-until-row", "À redéfinir")).toBeTruthy();
    expect(validateEnabled()).toBe(false);
    // La modale Fin ne propose que Renforcement et la suite, après « À redéfinir ».
    fireEvent.press(screen.getByTestId("planning-until-row"));
    expect(wheelLabels("planning-end-milestone-wheel")).toEqual(["À redéfinir", "Fin de Renforcement", "Fin du programme"]);
    turnWheel("planning-end-milestone-wheel", 0);
    expect(rowText("planning-until-row", "Fin de Renforcement")).toBeTruthy();
    expect(validateEnabled()).toBe(true);
  });

  it("Hermann, 19/12/2026 (autres constats, b) : Pendant en mois dans un programme — fin au rythme des phases, puis durée réelle", async () => {
    const programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, newId: () => "prog-1", now: () => new Date(2030, 0, 1) });
    const saved = await programs.createProgram({ name: "Genou", objective: "", startDate: "2030-08-05", endDate: "2030-12-29", painTracking: false });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    jest.spyOn(programs, "calendarVersions").mockImplementation(async () => [
      { effectiveFrom: "2030-08-05", anchorDate: "2030-08-05", setting: { periodMode: "ROLLING", periodDays: 7, prescribedDays: 147, rests: [], phases: [{ id: "a", periods: 21, adjustDays: 0, name: "Mobilité" }] } },
    ]);
    const created = await sessions.createStructured(input("Gainage"));
    const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
    render(
      <TestSafeAreaProvider>
        <SessionServiceContext.Provider value={new SessionService(sessions)}>
          <ReferentialServiceContext.Provider value={referentials}>
            <PlanningServiceContext.Provider value={planning}>
              <ProgramServiceContext.Provider value={programs}>
                <PlanningScreen params={{ sessionId: created.id, date: START, programId: "prog-1" }} />
              </ProgramServiceContext.Provider>
            </PlanningServiceContext.Provider>
          </ReferentialServiceContext.Provider>
        </SessionServiceContext.Provider>
      </TestSafeAreaProvider>,
    );
    await flush();
    enableRepetition();
    fireEvent.press(screen.getByTestId("planning-weekday-1"));
    fireEvent.press(screen.getByTestId("planning-for-row"));
    turnWheel("planning-end-unit-wheel", 2);
    // 1 mois depuis le 5 août (31 jours, jusqu'au 4 septembre) → 4 semaines, jusqu'au 1er septembre.
    turnWheel("planning-end-count-wheel", 1);
    expect(rowText("planning-for-row", "4 semaines")).toBeTruthy();
    expect(rowText("planning-until-row", /^1 sept\.? 2030$/)).toBeTruthy();
    // La roulette reste en mois : 2 mois (61 jours, jusqu'au 4 octobre) → 9 semaines (63 jours), jusqu'au 6 octobre.
    expect(screen.getByTestId("planning-end-unit-wheel").props.selection).toBe(2);
    turnWheel("planning-end-count-wheel", 2);
    expect(rowText("planning-for-row", "9 semaines")).toBeTruthy();
    expect(rowText("planning-until-row", /^6 oct\.? 2030$/)).toBeTruthy();
    await save();
    const [routine] = await planning.listRoutines();
    expect(routine?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-10-06" });
  });

  /**
   * Recette du 15/12/2026, point 101 (Hermann : « La nouvelle phase n'apparaît pas dans la modale de planification de la séance tant
   * qu'on n'a pas enregistré le programme ») : ouverte depuis la modale du programme, la planification lit la structure du brouillon.
   */
  it("depuis la modale du programme : échéances de la structure en cours de modification (phase non enregistrée)", async () => {
    const programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, newId: () => "prog-1", now: () => new Date(2030, 0, 1) });
    const saved = await programs.createProgram({ name: "Genou", objective: "", startDate: "2030-08-05", endDate: "2030-08-25", painTracking: false });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const phases = [
      { id: "a", periods: 1, adjustDays: 0, name: "Mobilité" },
      { id: "n", periods: 1, adjustDays: 0, name: "Gainage" },
      { id: "b", periods: 1, adjustDays: 0, name: "Renforcement" },
    ];
    const draft = { periodMode: "ROLLING" as const, periodDays: 7, prescribedDays: 21, rests: [], phases };
    const calendar = computeProgramCalendar([{ effectiveFrom: "2030-08-05", anchorDate: "2030-08-05", setting: draft }]);
    shareProgramDraftStructure({ programId: "prog-1", period: { start: "2030-08-05", end: calendar.end }, calendar, phases });
    try {
      const created = await sessions.createStructured(input("Gainage"));
      const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
      render(
        <TestSafeAreaProvider>
          <SessionServiceContext.Provider value={new SessionService(sessions)}>
            <ReferentialServiceContext.Provider value={referentials}>
              <PlanningServiceContext.Provider value={planning}>
                <ProgramServiceContext.Provider value={programs}>
                  <PlanningScreen params={{ sessionId: created.id, date: START, programId: "prog-1" }} />
                </ProgramServiceContext.Provider>
              </PlanningServiceContext.Provider>
            </ReferentialServiceContext.Provider>
          </SessionServiceContext.Provider>
        </TestSafeAreaProvider>,
      );
      await flush();
      fireEvent.press(screen.getByTestId("planning-start-date"));
      chooseBound("planning-start-date-drawer", "MILESTONE");
      // Écart du 17/12/2026 : le début de la première phase se confond avec « Début du programme » (une seule ligne).
      expect(wheelLabels("planning-start-milestone-wheel")).toEqual(["Début du programme", "Début de Gainage", "Début de Renforcement"]);
    } finally {
      releaseProgramDraftStructure("prog-1");
    }
  });

  it("hors programme : aucun segmenté ni échéance (D-698)", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    await renderPlanning({ sessionId: created.id, date: START });
    enableRepetition();
    expect(screen.queryByTestId("planning-start-bound")).toBeNull();
    fireEvent.press(screen.getByTestId("planning-start-date"));
    expect(screen.queryByTestId("planning-start-bound")).toBeNull();
    expect(screen.getByTestId("planning-start-calendar")).toBeTruthy();
    expect(within(screen.getByTestId("planning-until-row")).getByText("Jusqu’au")).toBeTruthy();
    fireEvent.press(screen.getByTestId("planning-until-row"));
    expect(screen.queryByTestId("planning-end-bound")).toBeNull();
    expect(screen.getByTestId("planning-for-row").props.accessibilityRole).toBe("button");
  });
});

/**
 * Recette du 23/11/2026 (RECETTE-PROG-2311, retours d, h, g2 de Hermann) : modale Planifier en modification — dates non bornées
 * par le programme (d4, D-566), « Supprimer » qui raccourcit la routine (d6) avec snackbar (d3), compte de la confirmation sur
 * le brouillon (d7). Lot 4 (x17, D-545) : la ligne Programme ouvre la modale « Rattacher un programme » (route
 * `planning-program`, relais `program`) ; x18 : non modifiable depuis l'Agenda ; x9 / x10 : textes du dialogue hors période.
 * [Ligne Programme en menu natif (h, g2) — remplacée.] Jest n'exerce pas la feuille native réelle : vérification sur iPhone.
 */
describe("Recette du 23/11/2026 — programme d'une routine en modification", () => {
  let programs: ProgramService;
  let programIds = 0;

  beforeEach(() => {
    programIds = 0;
    programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, newId: () => `prog-${++programIds}`, now: () => new Date(2030, 0, 1) });
  });

  async function renderWithPrograms(params: Parameters<typeof PlanningScreen>[0]["params"]) {
    const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
    render(
      <TestSafeAreaProvider>
        <SessionServiceContext.Provider value={new SessionService(sessions)}>
          <ReferentialServiceContext.Provider value={referentials}>
            <PlanningServiceContext.Provider value={planning}>
              <ProgramServiceContext.Provider value={programs}>
                <PlanningScreen params={params} />
              </ProgramServiceContext.Provider>
            </PlanningServiceContext.Provider>
          </ReferentialServiceContext.Provider>
        </SessionServiceContext.Provider>
      </TestSafeAreaProvider>,
    );
    await flush();
  }

  async function program(name: string, startDate: string, endDate: string) {
    const saved = await programs.createProgram({ name, objective: "", startDate, endDate, painTracking: false });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    return saved.program;
  }

  /** Lundis du 5 août au 30 septembre 2030 (9 créneaux), à venir (aujourd'hui : 1er janvier 2030). */
  async function mondays() {
    const created = await sessions.createStructured(input("Gainage"));
    const saved = await planning.createRoutine({
      name: "Gainage",
      nameGenerated: true,
      startDate: START,
      time: "08:00",
      repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2030-09-30" } },
      entries: [{ id: "e1", sessionId: created.id, frequency: EVERY_TIME }],
      reminderMinutes: null,
    });
    if (saved.status !== "SAVED") throw new Error("setup");
    return saved.routine.id;
  }

  function chooseEndDate(date: Date) {
    fireEvent.press(screen.getByTestId("planning-until-row"));
    const calendar = screen.getByTestId("planning-end-calendar").findAll((node) => typeof node.props.onDateChange === "function")[0]!;
    act(() => calendar.props.onDateChange(date));
    const range = calendar.props.range as { start?: Date; end?: Date };
    fireEvent.press(screen.getByTestId("planning-until-row"));
    return range;
  }

  /**
   * Recette du 14/12/2026 (Hermann, KO « Format ») : toucher la ligne Programme déplie, sous elle, la liste des programmes
   * (« Aucun » puis une ligne par programme, le programme affiché coché) ; toucher une ligne la choisit et replie la liste.
   * Aucune route ouverte. [D-545 : modale « Rattacher un programme » (route `planning-program`, relais `program`) — remplacée.]
   */
  function openProgramChoice() {
    mockPush.mockClear();
    if (!expanded("planning-program")) fireEvent.press(screen.getByTestId("planning-program"));
    expect(mockPush).not.toHaveBeenCalledWith("/planning-program");
    expect(expanded("planning-program")).toBe(true);
    const options = screen.getByTestId("planning-program-list").findAll((node) => typeof node.type === "string" && node.props.accessibilityRole === "radio");
    const checked = options.find((node) => node.props.accessibilityState?.selected === true);
    const id = (checked?.props.testID as string | undefined)?.replace("planning-program-option-", "");
    return {
      selectedId: id === undefined || id === "none" ? null : id,
      onChoose: (choice: string | null) => fireEvent.press(screen.getByTestId(`planning-program-option-${choice ?? "none"}`)),
    };
  }
  function chooseProgram(id: string | null) {
    const request = openProgramChoice();
    act(() => request.onChoose(id));
  }
  const dates = async (routineId: string) =>
    (await planning.rangeOccurrences("2030-08-01", "2030-12-31", () => true)).filter((item) => item.routineId === routineId).map((item) => item.date);

  it("lot 2 (D-635 ; O2, B13, A-E3), d3, d6, d7, h : fin bornée par le programme ; routine qui déborde déjà — « Ajuster les dates » la raccourcit (snackbar), puis retirée et étendue, ses créneaux sont recréés", async () => {
    const genou = await program("Genou", "2030-08-01", "2030-08-31");
    // A-E3 : routine rattachée avant le bornage strict, qui déborde (lundis jusqu'au 30 septembre).
    const routineId = await mondays();
    await programs.attachRoutine(routineId, genou.id);
    await renderWithPrograms({ routineId });
    expect(within(screen.getByTestId("planning-program")).getByText("Genou")).toBeTruthy();
    // O2 / B13 : la date de fin est bornée par la fin du programme. [d4 : fin non bornée — remplacé.]
    const range = chooseEndDate(new Date(2030, 8, 23, 12, 0));
    expect(range.end).toBeDefined();
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    // Brouillon encore au-delà (routine qui débordait) : 2, 9, 16 et 23 septembre. « du programme » (Journal), sans point final ;
    // « Ajuster les dates » / « Annuler » (O6). [« Les supprimer », « Les garder dans le calendrier » — remplacés.]
    expect(screen.getByText("4 créneaux sont en dehors de la période du programme")).toBeTruthy();
    expect(screen.getByText("Ajuster les dates")).toBeTruthy();
    expect(screen.queryByText("Les garder dans le calendrier")).toBeNull();
    // Lot 6 (y2) : titre « Modifier la routine », la question en texte ; pas de seconde fenêtre « N créneaux à venir… ».
    expect(screen.getByText("Modifier la routine")).toBeTruthy();
    // Recette du lot 2 (12/12/2026) : « Ajuster les dates » en bleu dans la planification.
    expect(StyleSheet.flatten(screen.getByTestId("planning-outside-confirm").props.style).backgroundColor).toBe("#0508E5");
    fireEvent.press(screen.getByTestId("planning-outside-confirm"));
    await flush();
    expect(screen.queryByTestId("planning-modify-confirm")).toBeNull();
    expect(mockBack).toHaveBeenCalled();
    // d6 : la routine est ramenée à la fin du programme.
    expect((await planning.getRoutine(routineId))?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-31" });
    expect(await dates(routineId)).toEqual(["2030-08-05", "2030-08-12", "2030-08-19", "2030-08-26"]);
    // [d3 : snackbar du nombre de créneaux supprimés — remplacée le 11/12/2026 (recette du lot 2) : le nombre est dans la fenêtre.]
    expect(takePlanningNotice()).toBeNull();

    // h : la routine est retirée du programme depuis la modale, et sa fin étendue au 16 septembre.
    screen.unmount();
    mockBack.mockClear();
    await renderWithPrograms({ routineId });
    // D-545 : à l'ouverture, le programme actuel est sélectionné ; toucher sa carte rend « Aucun » (D-332).
    const request = openProgramChoice();
    expect(request.selectedId).toBe(genou.id);
    act(() => request.onChoose(null));
    expect(within(screen.getByTestId("planning-program")).getByText("Aucun")).toBeTruthy();
    expect(chooseEndDate(new Date(2030, 8, 16, 12, 0)).end).toBeUndefined();
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    // Plus de programme : aucune question D-566. d7 : le compte inclut les créneaux créés (4 actuels + 3 nouveaux).
    expect(screen.queryByTestId("planning-outside-confirm")).toBeNull();
    expect(screen.getByText("7 créneaux à venir seront modifiés.")).toBeTruthy();
    fireEvent.press(screen.getByTestId("planning-modify-confirm"));
    await flush();
    expect((await planning.getRoutine(routineId))?.programId).toBeUndefined();
    // d6 / d7 : les créneaux d'après l'ancienne fin sont recréés dès le premier enregistrement.
    expect(await dates(routineId)).toEqual(["2030-08-05", "2030-08-12", "2030-08-19", "2030-08-26", "2030-09-02", "2030-09-09", "2030-09-16"]);
    expect(takePlanningNotice()).toBeNull();
  });

  // Hermann, 02/01/2027 (classe B, point 3) : « Échéances liées au programme (Début à une échéance, Fin du programme) : converties en
  // dates fixes à la bascule sur « Aucun », lignes déverrouillées et modifiables avant enregistrement. »
  it("« Aucun » (02/01/2027) : Début à une échéance et Fin du programme deviennent leurs dates réelles, modifiables ; routine non commencée gardée", async () => {
    const genou = await program("Genou", START, "2030-08-31");
    const created = await sessions.createStructured(input("Gainage"));
    const saved = await planning.createRoutine({
      name: "Gainage",
      nameGenerated: true,
      startDate: START,
      time: "08:00",
      repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2030-08-31" } },
      entries: [{ id: "e1", sessionId: created.id, frequency: EVERY_TIME }],
      reminderMinutes: null,
      programId: genou.id,
      startMilestone: { kind: "PROGRAM_START" },
      endMilestone: { kind: "PROGRAM_END" },
    });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const routineId = saved.routine.id;
    await renderWithPrograms({ routineId });
    expect(rowText("planning-start-date", "Début du programme")).toBeTruthy();
    expect(rowText("planning-until-row", "Fin du programme")).toBeTruthy();
    chooseProgram(null);
    // Dates réelles actuelles, « À une date » : calendriers ouverts par les lignes (déverrouillées).
    expect(rowText("planning-start-date", /\d{4}$/)).toBeTruthy();
    expect(rowText("planning-until-row", "31 août 2030")).toBeTruthy();
    fireEvent.press(screen.getByTestId("planning-start-date"));
    expect(screen.getByTestId("planning-start-calendar")).toBeTruthy();
    fireEvent.press(screen.getByTestId("planning-start-date"));
    chooseEndDate(new Date(2030, 8, 16, 12, 0));
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    if (screen.queryByTestId("planning-modify-confirm") !== null) fireEvent.press(screen.getByTestId("planning-modify-confirm"));
    await flush();
    const kept = await planning.getRoutine(routineId);
    expect(kept).toMatchObject({ startDate: START, repetition: expect.objectContaining({ end: { kind: "UNTIL", date: "2030-09-16" } }) });
    expect(kept?.programId ?? null).toBeNull();
    expect(kept?.startMilestone ?? null).toBeNull();
    expect(kept?.endMilestone ?? null).toBeNull();
  });

  it("x17 / h, lot 2 (B03, B05) : seul le programme change — rattachement par la modale, sans confirmation de modification ; « Ajuster les dates » ramène la fin", async () => {
    const dos = await program("Dos", "2030-08-01", "2030-08-20");
    const routineId = await mondays();
    await renderWithPrograms({ routineId });
    expect(within(screen.getByTestId("planning-program")).getByText("Aucun")).toBeTruthy();
    // D-545 : la ligne est une commande qui ouvre la modale (plus de menu) ; aucun programme sélectionné à l'ouverture.
    expect(screen.getByTestId("planning-program").props.accessibilityRole).toBe("button");
    expect(openProgramChoice().selectedId).toBeNull();
    chooseProgram(dos.id);
    expect(within(screen.getByTestId("planning-program")).getByText("Dos")).toBeTruthy();
    // Rouverte, la modale présélectionne le programme choisi.
    expect(openProgramChoice().selectedId).toBe(dos.id);
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    // Créneaux à venir après le 20 août : 26 août, 2, 9, 16, 23, 30 septembre. x9 : rattachement — « de ce programme », sans
    // point final ; lot 2 : « Ajuster les dates » / « Annuler ». [« Les garder dans le calendrier » — remplacé.]
    expect(screen.getByText("6 créneaux sont en dehors de la période de ce programme")).toBeTruthy();
    expect(screen.getByText("Ajuster les dates")).toBeTruthy();
    expect(screen.queryByTestId("planning-outside-secondary")).toBeNull();
    fireEvent.press(screen.getByTestId("planning-outside-confirm"));
    await flush();
    expect(screen.queryByTestId("planning-modify-confirm")).toBeNull();
    expect(mockBack).toHaveBeenCalled();
    const routine = await planning.getRoutine(routineId);
    expect(routine?.programId).toBe(dos.id);
    expect(routine?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-20" });
    expect(await dates(routineId)).toEqual(["2030-08-05", "2030-08-12", "2030-08-19"]);
    expect(takePlanningNotice()).toBeNull();
  });

  it("r11 : rattachement d'une routine qui déborde — « Annuler » : rien n'est rattaché, le formulaire reste ouvert", async () => {
    const dos = await program("Dos", "2030-08-01", "2030-08-20");
    const routineId = await mondays();
    await renderWithPrograms({ routineId });
    chooseProgram(dos.id);
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    expect(screen.getByText("6 créneaux sont en dehors de la période de ce programme")).toBeTruthy();
    fireEvent.press(screen.getByTestId("planning-outside-cancel"));
    await flush();
    expect(screen.queryByTestId("planning-outside-confirm")).toBeNull();
    expect(mockBack).not.toHaveBeenCalled();
    expect((await planning.getRoutine(routineId))?.programId).toBeUndefined();
    expect(await dates(routineId)).toHaveLength(9);
  });

  it("lot 2 (D-635, B21) : routine sans aucune séance dans la période du programme choisi — « Modifier les dates » ramène le brouillon, rien n'est rattaché", async () => {
    const dos = await program("Dos", "2030-08-01", "2030-08-20");
    const created = await sessions.createStructured(input("Gainage"));
    const saved = await planning.createRoutine({
      name: "Septembre",
      nameGenerated: false,
      startDate: "2030-09-02",
      time: "08:00",
      repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: "2030-09-30" } },
      entries: [{ id: "e1", sessionId: created.id, frequency: EVERY_TIME }],
      reminderMinutes: null,
    });
    if (saved.status !== "SAVED") throw new Error("setup");
    const routineId = saved.routine.id;
    await renderWithPrograms({ routineId });
    chooseProgram(dos.id);
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    expect(screen.getByText("Aucune séance de cette routine ne tombe dans le programme")).toBeTruthy();
    expect(screen.getByText("Modifier les dates")).toBeTruthy();
    fireEvent.press(screen.getByTestId("planning-none-confirm"));
    await flush();
    expect(screen.queryByTestId("planning-none-confirm")).toBeNull();
    expect(mockBack).not.toHaveBeenCalled();
    // Brouillon ramené dans la période (jusqu'au 20 août) : l'enregistrement rattache, sans créneau hors période.
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    expect(screen.queryByTestId("planning-outside-confirm")).toBeNull();
    // D-536 : confirmation habituelle des créneaux modifiés (le 20 août).
    fireEvent.press(screen.getByTestId("planning-modify-confirm"));
    await flush();
    const routine = await planning.getRoutine(routineId);
    expect(routine?.programId).toBe(dos.id);
    expect(routine?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-20" });
  });

  it("x18 : depuis une occurrence de l'Agenda, le programme est visible mais non modifiable", async () => {
    const dos = await program("Dos", "2030-08-01", "2030-08-20");
    const routineId = await mondays();
    await programs.attachRoutine(routineId, dos.id);
    releasePlanningSheet();
    await renderWithPrograms({ routineId, occurrenceKey: "2030-08-12T08:00" });
    const line = screen.getByTestId("planning-program");
    expect(within(line).getByText("Dos")).toBeTruthy();
    expect(line.props.accessibilityRole).toBeUndefined();
    expect(line.props.onPress).toBeUndefined();
    mockPush.mockClear();
    fireEvent.press(line);
    expect(mockPush).not.toHaveBeenCalledWith("/planning-program");
    expect(pendingPlanningSheet("program")).toBeNull();
  });

  it("x10 (D-564) : une occurrence de l'Agenda hors de la période du programme affiche « Aucun »", async () => {
    const dos = await program("Dos", "2030-08-01", "2030-08-20");
    const routineId = await mondays();
    await programs.attachRoutine(routineId, dos.id);
    releasePlanningSheet();
    // 26 août : hors de la période (1er au 20 août) — la routine reste rattachée, l'occurrence n'appartient pas au programme.
    await renderWithPrograms({ routineId, occurrenceKey: "2030-08-26T08:00" });
    expect(within(screen.getByTestId("planning-program")).getByText("Aucun")).toBeTruthy();
    expect(within(screen.getByTestId("planning-program")).queryByText("Dos")).toBeNull();
    expect((await planning.getRoutine(routineId))?.programId).toBe(dos.id);
  });
  it("recette du 14/12/2026 (KO « Format ») : en création, la ligne Programme déplie « Aucun » + un programme par ligne, le choix est coché et rattaché ; valeur alignée à droite (constat i)", async () => {
    await program("Dos", "2030-08-01", "2030-08-31");
    const created = await sessions.createStructured(input("Gainage"));
    await renderWithPrograms({ sessionId: created.id, date: START });
    expect(StyleSheet.flatten(within(screen.getByTestId("planning-program")).getByText("Aucun").props.style).textAlign).toBe("right");
    const choice = openProgramChoice();
    expect(choice.selectedId).toBeNull();
    expect(within(screen.getByTestId("planning-program-list")).getByText("Dos")).toBeTruthy();
    expect(screen.getByTestId("planning-program-option-none-check")).toBeTruthy();
    choice.onChoose("prog-1");
    expect(expanded("planning-program")).toBe(false);
    expect(within(screen.getByTestId("planning-program")).getByText("Dos")).toBeTruthy();
    expect(openProgramChoice().selectedId).toBe("prog-1");
    expect(screen.getByTestId("planning-program-option-prog-1-check")).toBeTruthy();
    expect(mockPush).not.toHaveBeenCalled();
    await save();
    const [routine] = await planning.listRoutines();
    expect(routine?.programId).toBe("prog-1");
  });

  it("recette du 14/12/2026 (KO « Format ») : modification — formulaire rendu seulement une fois la routine lue, sans « Nom obligatoire » ; le message n'apparaît qu'après avoir vidé le nom", async () => {
    const routineId = await mondays();
    const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
    render(
      <TestSafeAreaProvider>
        <SessionServiceContext.Provider value={new SessionService(sessions)}>
          <ReferentialServiceContext.Provider value={referentials}>
            <PlanningServiceContext.Provider value={planning}>
              <ProgramServiceContext.Provider value={programs}>
                <PlanningScreen params={{ routineId }} />
              </ProgramServiceContext.Provider>
            </PlanningServiceContext.Provider>
          </ReferentialServiceContext.Provider>
        </SessionServiceContext.Provider>
      </TestSafeAreaProvider>,
    );
    // Pendant la lecture : rien du formulaire (ni nom vide, ni message, ni lignes provisoires).
    expect(screen.queryByTestId("planning-name")).toBeNull();
    expect(screen.queryByTestId("planning-name-error")).toBeNull();
    expect(screen.queryByTestId("planning-program")).toBeNull();
    await flush();
    expect(screen.getByTestId("planning-name").props.value).toBe("Gainage");
    expect(screen.queryByTestId("planning-name-error")).toBeNull();
    fireEvent.changeText(screen.getByTestId("planning-name"), "");
    expect(screen.getByTestId("planning-name-error").props.children).toBe("Nom obligatoire");
  });

  /**
   * D-706 (Hermann, 17/12/2026 : « on ne peut pas déplacer le début d'une routine qui a déjà commencé ») : routine avec une séance
   * réalisée — Début grisé, non modifiable, avec l'explication ; l'heure reste modifiable (Hermann : « Heure modifiable »).
   */
  it("D-706 : routine commencée — date de début grisée avec « La routine a commencé le … », heure modifiable", async () => {
    const routineId = await mondays();
    jest.spyOn(planning, "firstRealizedDate").mockResolvedValue(START);
    const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
    render(
      <TestSafeAreaProvider>
        <SessionServiceContext.Provider value={new SessionService(sessions)}>
          <ReferentialServiceContext.Provider value={referentials}>
            <PlanningServiceContext.Provider value={planning}>
              <ProgramServiceContext.Provider value={programs}>
                <PlanningScreen params={{ routineId }} />
              </ProgramServiceContext.Provider>
            </PlanningServiceContext.Provider>
          </ReferentialServiceContext.Provider>
        </SessionServiceContext.Provider>
      </TestSafeAreaProvider>,
    );
    await flush();
    expect(screen.queryByTestId("planning-start-date")).toBeNull();
    const locked = screen.getByTestId("planning-start-date-locked");
    expect(locked.props.accessibilityState).toEqual({ disabled: true });
    expect(within(locked).getByText(formatShortDate(START))).toBeTruthy();
    expect(screen.getByTestId("planning-start-locked-notice").props.children).toBe(`La routine a commencé le ${formatShortDate(START)}.`);
    fireEvent.press(screen.getByTestId("planning-start-time"));
    expect(expanded("planning-start-time")).toBe(true);
  });

  it("D-706 : enregistrement d'une routine commencée — début gardé, échéance de début retirée ; la fin reste modifiable", async () => {
    const routineId = await mondays();
    const stored = await planning.getRoutine(routineId);
    if (stored === null) throw new Error("setup");
    jest.spyOn(planning, "firstRealizedDate").mockResolvedValue(START);
    const repetition = { unit: "WEEK" as const, every: 1, weekdays: [1 as const], end: { kind: "UNTIL" as const, date: "2030-10-28" } };
    const saved = await planning.updateRoutine(routineId, {
      name: stored.name,
      startDate: "2030-08-12",
      time: stored.time,
      repetition,
      entries: stored.entries,
      reminderMinutes: null,
      startMilestone: { kind: "PROGRAM_START" },
    });
    expect(saved.status).toBe("SAVED");
    const after = await planning.getRoutine(routineId);
    expect(after?.startDate).toBe(START);
    expect(after?.startMilestone).toBeUndefined();
    expect(after?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-10-28" });
  });

  it("recette du 14/12/2026 (constats g, j, f) : parcours — « Séances par créneau », sans poignée devant les séances ; « Changer » transmet les séances déjà lues", async () => {
    const a = await sessions.createStructured(input("Alpha"));
    const b = await sessions.createStructured(input("Bravo"));
    await renderWithPrograms({ sessionId: a.id, date: START });
    expect(screen.getByTestId("planning-slots-title").props.children).toBe("Séance par créneau");
    fireEvent.press(screen.getByTestId("planning-change"));
    const request = pendingPlanningSheet("selection");
    expect(request?.sessions?.map((session) => session.id).sort()).toEqual([a.id, b.id].sort());
    act(() => request!.onValidate([a.id, b.id]));
    expect(screen.getByTestId("planning-slots-title").props.children).toBe("Séances par créneau");
    expect(screen.queryByTestId("planning-row-0-handle")).toBeNull();
    expect(screen.queryByTestId("planning-row-1-handle")).toBeNull();
    // Déplacement conservé : appui long sur la ligne ; VoiceOver : actions sur le nom.
    expect(screen.getByTestId("planning-row-0-name").props.accessibilityRole).toBe("adjustable");
  });
});

/** Lot 5, étape 5D (plan détaillé § 4) : ligne « Paliers [Aucun | synthèse] » d'une routine rattachée ; la toucher ouvre la matrice. */
describe("Lot 5 — ligne Paliers de la planification", () => {
  const levelsSaved = jest.fn(async () => undefined);
  beforeEach(() => {
    levelsSaved.mockClear();
  });
  async function setup(attached: boolean, creation = false, creationWithoutProgram = false, fromProgram?: (programId: string, routineId: string) => void, withRepetition = true) {
    let ids = 0;
    const summary = jest.fn(async () => ({ count: 4, activeRank: 2, nature: "MANUAL" as const }));
    const programs = new ProgramService({
      repository: new SqliteProgramRepository(database),
      planning,
      levels: { summary, saveMatrix: levelsSaved } as unknown as RoutineLevelService,
      newId: () => `prog-${++ids}`,
      now: () => new Date(2030, 0, 1),
    });
    const saved = await programs.createProgram({ name: "Genou", objective: "", startDate: "2030-08-01", endDate: "2030-10-31", painTracking: false });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const created = await sessions.createStructured(input("Gainage"));
    const routine = await planning.createRoutine({
      name: "Gainage",
      startDate: START,
      time: "08:00",
      // D-715 (26/12/2026) : « Paliers » seulement avec une répétition.
      repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2030-09-30" } },
      entries: [{ id: "e1", sessionId: created.id, frequency: EVERY_TIME }],
      reminderMinutes: null,
      ...(attached ? { programId: saved.program.id } : {}),
    });
    if (routine.status !== "SAVED") throw new Error("setup");
    const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
    fromProgram?.(saved.program.id, routine.routine.id);
    render(
      <TestSafeAreaProvider>
        <SessionServiceContext.Provider value={new SessionService(sessions)}>
          <ReferentialServiceContext.Provider value={referentials}>
            <PlanningServiceContext.Provider value={planning}>
              <ProgramServiceContext.Provider value={programs}>
                <PlanningScreen
                  params={creationWithoutProgram ? { sessionId: created.id, date: START } : creation ? { programId: saved.program.id, sessionId: created.id } : { routineId: routine.routine.id }}
                />
              </ProgramServiceContext.Provider>
            </PlanningServiceContext.Provider>
          </ReferentialServiceContext.Provider>
        </SessionServiceContext.Provider>
      </TestSafeAreaProvider>,
    );
    await flush();
    if ((creation || creationWithoutProgram) && withRepetition) {
      chooseRepetition("ON");
      fireEvent.press(screen.getByTestId("planning-repetition-row"));
      await flush();
    }
    return routine.routine.id;
  }

  // D-715 (Hermann, 26/12/2026) : « La ligne « Paliers » de l'écran de planification n'apparaît que si une répétition est définie ; avec
  // « Aucune » répétition, elle est masquée. »
  it("D-715 : sans répétition, pas de ligne « Paliers » ; une répétition définie la fait apparaître", async () => {
    await setup(false, false, true, undefined, false);
    expect(screen.queryByTestId("planning-levels")).toBeNull();
    chooseRepetition("ON");
    await flush();
    expect(screen.getByTestId("planning-levels")).toBeTruthy();
  });

  it("D-715 : routine avec paliers, répétition « Aucune » — confirmation ; Annuler garde tout ; Confirmer puis enregistrer supprime les paliers", async () => {
    const alert = jest.spyOn(Alert, "alert");
    const routineId = await setup(false);
    alert.mockImplementationOnce((_title, _message, buttons) => buttons?.[0]?.onPress?.());
    chooseRepetition("NONE");
    await flush();
    expect(alert.mock.calls[0]?.[0]).toBe("Les paliers de cette routine seront supprimés.");
    expect(alert.mock.calls[0]?.[2]?.map((button) => button.text)).toEqual(["Annuler", "Confirmer"]);
    expect(screen.getByTestId("planning-levels")).toBeTruthy();
    alert.mockImplementationOnce((_title, _message, buttons) => buttons?.[1]?.onPress?.());
    chooseRepetition("NONE");
    await flush();
    expect(screen.queryByTestId("planning-levels")).toBeNull();
    expect(levelsSaved).not.toHaveBeenCalled();
    await save();
    expect(levelsSaved).toHaveBeenCalledTimes(1);
    expect((levelsSaved.mock.calls[0] as unknown as [string, typeof matrix])[0]).toBe(routineId);
    expect((levelsSaved.mock.calls[0] as unknown as [string, typeof matrix])[1].levels).toEqual([]);
    expect((await planning.getRoutine(routineId))?.repetition).toBeNull();
  });

  it("routine rattachée : « Paliers » avec la synthèse ; toucher ouvre la matrice", async () => {
    mockPush.mockClear();
    const routineId = await setup(true);
    expect(screen.getByTestId("planning-levels")).toHaveTextContent("Paliers4 paliers définis · P2 actif · Manuellement"); // Constat f (15/12/2026) ; critère de déclenchement (17/12/2026). [« Palier 2 sur 4 » — remplacé.]
    fireEvent.press(screen.getByTestId("planning-levels"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/routine-levels", params: { routineId } });
    // Constat g (18/12/2026) : la routine telle que réglée dans la planification est transmise à l'écran Paliers.
    expect([routineLevelsDraft(routineId)?.isNew, routineLevelsDraft(routineId)?.routine.startDate]).toEqual([false, START]);
  });

  it("constat h (18/12/2026) : nouvelle routine d'un programme — ligne « Paliers » dès la création, écran Paliers sur la routine en cours", async () => {
    mockPush.mockClear();
    await setup(true, true);
    expect(screen.getByTestId("planning-levels")).toHaveTextContent("PaliersAucun");
    fireEvent.press(screen.getByTestId("planning-levels"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/routine-levels", params: { routineId: "planning-new-routine" } });
    expect(routineLevelsDraft("planning-new-routine")?.isNew).toBe(true);
  });

  // D-715 (Hermann, 26/12/2026) : « Paliers pour toute routine, avec ou sans programme ». [« routine sans programme : aucune ligne
  // Paliers » — remplacé.]
  it("D-715 : routine sans programme — « Paliers » avec la synthèse ; toucher ouvre la même fenêtre Paliers", async () => {
    mockPush.mockClear();
    const routineId = await setup(false);
    expect(screen.getByTestId("planning-levels")).toHaveTextContent("Paliers4 paliers définis · P2 actif · Manuellement");
    fireEvent.press(screen.getByTestId("planning-levels"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/routine-levels", params: { routineId } });
    expect(routineLevelsDraft(routineId)?.routine.programId).toBeNull();
  });

  it("D-715 : planifier une séance hors programme — ligne « Paliers » dès la création, écran Paliers sur la routine en cours, sans programme", async () => {
    mockPush.mockClear();
    await setup(false, false, true);
    expect(screen.getByTestId("planning-levels")).toHaveTextContent("PaliersAucun");
    fireEvent.press(screen.getByTestId("planning-levels"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/routine-levels", params: { routineId: "planning-new-routine" } });
    expect([routineLevelsDraft("planning-new-routine")?.isNew, routineLevelsDraft("planning-new-routine")?.routine.programId]).toEqual([true, null]);
  });

  // D-716 (Hermann, 26/12/2026) : « pour une routine hors programme, la coche de la fenêtre de planification » enregistre, paliers
  // compris ; « Croix sur la planification : paliers compris » abandonnés.
  const matrix = { levels: [{ id: "L1", routineId: "", position: 1, name: null, passValue: 0, passUnit: "SESSION" as const }], parameters: [], values: new Map(), nature: "SESSIONS" as const };
  it("D-716 : paliers validés dans la fenêtre Paliers — enregistrés par la coche de la planification", async () => {
    const routineId = await setup(false);
    fireEvent.press(screen.getByTestId("planning-levels"));
    setPendingRoutineLevels(routineId, matrix);
    expect(levelsSaved).not.toHaveBeenCalled();
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    expect(levelsSaved).toHaveBeenCalledTimes(1);
    expect((levelsSaved.mock.calls[0] as unknown as [string, typeof matrix])[0]).toBe(routineId);
    expect((levelsSaved.mock.calls[0] as unknown as [string, typeof matrix])[1].levels[0]?.routineId).toBe(routineId);
  });

  // D-716, complément du 26/12/2026 (registre c5f9fc6df ; Hermann : « Planification ouverte depuis un programme : sa coche n'écrit rien,
  // elle valide dans le brouillon du programme, paliers compris » ; « Hors programme : la coche de la planification reste
  // l'enregistrement, inchangée »).
  it("D-716 : ouverte depuis un programme — la coche rend la routine et ses paliers au brouillon du programme, sans rien écrire", async () => {
    const validated: ProgramRoutineChange[] = [];
    mockBack.mockClear();
    const routineId = await setup(true, false, false, (programId, id) =>
      requestProgramRoutineEdit({ programId, routineId: id, change: null, onValidate: (change) => validated.push(change) }),
    );
    const before = await planning.getRoutine(routineId);
    fireEvent.changeText(screen.getByTestId("planning-name"), "Gainage du soir");
    fireEvent.press(screen.getByTestId("planning-levels"));
    setPendingRoutineLevels(routineId, matrix);
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    const confirm = screen.queryByTestId("planning-modify-confirm");
    if (confirm !== null) {
      fireEvent.press(confirm);
      await flush();
    }
    expect(levelsSaved).not.toHaveBeenCalled();
    expect(await planning.getRoutine(routineId)).toEqual(before);
    expect(validated).toHaveLength(1);
    expect(validated[0]).toMatchObject({ routineId, isNew: false, routine: { id: routineId, name: "Gainage du soir" } });
    expect(validated[0]!.levels?.levels[0]?.routineId).toBe(routineId);
    expect(mockBack).toHaveBeenCalled();
  });

  it("D-716 : « + Planifier une séance » depuis un programme — la coche rend la nouvelle routine au brouillon, aucune routine créée", async () => {
    const validated: ProgramRoutineChange[] = [];
    await setup(true, true, false, (programId) => requestProgramRoutineEdit({ programId, routineId: null, change: null, onValidate: (change) => validated.push(change) }), false);
    const count = (await planning.listRoutines()).length;
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    expect((await planning.listRoutines()).length).toBe(count);
    expect(validated).toHaveLength(1);
    expect(validated[0]!.isNew).toBe(true);
    expect(validated[0]!.routine.programId).toBe(validated[0]!.draft!.programId);
    expect(validated[0]!.routine.id).toBe(validated[0]!.routineId);
  });

  it("D-716 : croix sur la planification — les paliers validés dans la fenêtre Paliers sont abandonnés, rien n'est écrit", async () => {
    const routineId = await setup(false);
    fireEvent.press(screen.getByTestId("planning-levels"));
    setPendingRoutineLevels(routineId, matrix);
    screen.unmount();
    await flush();
    expect(routineLevelsDraft(routineId)).toBeNull();
    expect(levelsSaved).not.toHaveBeenCalled();
  });
});

/**
 * D-721, demande de Hermann du 01/01/2027 (Figma « P-Planifier une séance — Séances replanifiées (proposition) ») : « « Modifier » ouvre
 * la fenêtre Planifier de la routine d'origine. Cadre « Séances replanifiées » entre « Séance par créneau » et « Paliers », affiché s'il
 * existe au moins une séance replanifiée non réalisée. Une ligne par séance : « Remplace le <date prévue> » à gauche, date et heure à
 * droite en bleu, touchables séparément comme la ligne Début (calendrier déplié dans la ligne, roulette, pas de modale). Balayer la
 * ligne vers la gauche (geste iOS) la supprime : le créneau redevient manqué. »
 */
describe("Planifier — séances replanifiées de la routine d'origine (01/01/2027)", () => {
  it("cadre entre « Séance par créneau » et le Rappel ; date changée dans le calendrier de la ligne ; « Supprimer » retire la séance replanifiée", async () => {
    const programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, newId: () => "prog-1", now: () => new Date(2030, 0, 1) });
    const program = await programs.createProgram({ name: "Genou", objective: "", startDate: "2030-08-05", endDate: "2030-08-31", painTracking: false });
    if (program.status !== "SAVED") throw new Error(program.status);
    const created = await sessions.createStructured(input("Gainage"));
    const origin = await planning.createRoutine({
      name: "Gainage",
      startDate: START,
      time: "08:00",
      repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: "2030-08-20" } },
      entries: [{ id: "e-origine", sessionId: created.id, frequency: EVERY_TIME }],
      programId: "prog-1",
    });
    if (origin.status !== "SAVED") throw new Error(origin.status);
    const slot = { routineId: origin.routine.id, occurrenceKey: "2030-08-06T08:00", sessionId: created.id };
    const replaced = await planning.createRoutine({
      name: "Gainage",
      startDate: "2030-08-13",
      time: "18:00",
      repetition: null,
      entries: [{ id: "e-rep", sessionId: created.id, frequency: EVERY_TIME }],
      programId: "prog-1",
      replacesSlot: slot,
    });
    if (replaced.status !== "SAVED") throw new Error(replaced.status);
    const replacementId = replaced.routine.id;

    await renderPlanning({ routineId: origin.routine.id });
    const section = screen.getByTestId("planning-replanned");
    expect(within(section).getByText("Séances replanifiées")).toBeTruthy();
    expect(within(section).getByText("Remplace le 6 août")).toBeTruthy();
    expect(within(screen.getByTestId(`planning-replanned-date-${replacementId}`)).getByText("mar. 13 août")).toBeTruthy();
    expect(within(screen.getByTestId(`planning-replanned-time-${replacementId}`)).getByText("18:00")).toBeTruthy();
    // Ordre : Séance par créneau, Séances replanifiées, puis Paliers / Rappel.
    const order = screen.UNSAFE_root.findAll((node) => ["planning-grid", "planning-replanned", "planning-reminder"].includes(node.props.testID as string) && typeof node.type === "string").map((node) => node.props.testID as string);
    expect([...new Set(order)]).toEqual(["planning-grid", "planning-replanned", "planning-reminder"]);

    // Date : calendrier déplié dans la ligne (pas de modale) ; le jour touché est enregistré aussitôt, liaison gardée.
    fireEvent.press(screen.getByTestId(`planning-replanned-date-${replacementId}`));
    expect(screen.getByTestId(`planning-replanned-date-${replacementId}`).props.accessibilityState).toMatchObject({ expanded: true });
    const picker = screen.getByTestId(`planning-replanned-calendar-${replacementId}`).findAll((node) => typeof node.props.onDateChange === "function")[0]!;
    act(() => picker.props.onDateChange(new Date(2030, 7, 15, 12, 0)));
    await flush();
    expect(await planning.getRoutine(replacementId)).toMatchObject({ startDate: "2030-08-15", time: "18:00", replacesSlot: slot });
    expect(within(screen.getByTestId(`planning-replanned-date-${replacementId}`)).getByText("jeu. 15 août")).toBeTruthy();

    // Heure : roulette de la ligne Début.
    fireEvent.press(screen.getByTestId(`planning-replanned-time-${replacementId}`));
    expect(screen.getByTestId(`planning-replanned-time-${replacementId}`).props.accessibilityState).toMatchObject({ expanded: true });

    // Balayage vers la gauche : action « Supprimer » — la séance replanifiée est supprimée, le cadre disparaît.
    const swipe = swipeRevealSteps(`planning-replanned-row-${replacementId}-pan`);
    swipe.begin();
    swipe.update(-40);
    swipe.end(-40);
    fireEvent.press(screen.getByTestId(`planning-replanned-row-${replacementId}-action-delete`));
    await flush();
    expect(await planning.getRoutine(replacementId)).toBeNull();
    expect(screen.queryByTestId("planning-replanned")).toBeNull();
  });

  it("aucune séance replanifiée non réalisée : pas de cadre", async () => {
    const created = await sessions.createStructured(input("Gainage"));
    const origin = await planning.createRoutine({ name: "Gainage", startDate: START, time: "08:00", repetition: null, entries: [{ id: "e1", sessionId: created.id, frequency: EVERY_TIME }] });
    if (origin.status !== "SAVED") throw new Error(origin.status);
    await renderPlanning({ routineId: origin.routine.id });
    expect(screen.queryByTestId("planning-replanned")).toBeNull();
  });
});
