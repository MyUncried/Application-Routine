import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { Button as SwiftUIButton, Image as SwiftUIImage, Menu } from "@expo/ui/swift-ui";
import { Alert, View } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { routineOccurrences } from "@/domain/planning/occurrences";
import { deloadPercentOn } from "@/domain/planning/Routine";
import { deloadSetting } from "@/domain/programs/programFormats";
import { newProgramSetting } from "@/domain/programs/ProgramStructure";
import type { StructuredSessionInput } from "@/domain/sessions/structuredInput";
import { PlanningScreen } from "@/features/planning/PlanningScreen";
import { PlanningService } from "@/features/planning/PlanningService";
import { PlanningServiceContext } from "@/features/planning/PlanningServiceContext";
import { ProgramService } from "@/features/programs/ProgramService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import type { RoutineLevelService } from "@/features/programs/RoutineLevelService";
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
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return { ...actual, useRouter: () => ({ push: jest.fn(), back: mockBack }), useFocusEffect: () => undefined };
});

const START = "2030-08-05"; // lundi
const names = { load: (n: number) => `Charge ${n}`, deload: (n: number) => `Allégée ${n}` };
const setting = deloadSetting(newProgramSetting(28), 3, 3, names, (index) => `ph${index}`);

let database: NodeSqliteDatabase;
let planning: PlanningService;
let sessions: SqliteSessionRepository;
let ids = 0;

beforeEach(async () => {
  mockBack.mockClear();
  database = NodeSqliteDatabase.openInMemory();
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

async function setup() {
  let programIds = 0;
  const createCycleLevels = jest.fn(async () => undefined);
  const levels = { summary: jest.fn(async () => null), createCycleLevels, extendCycleLevels: jest.fn(async () => undefined) } as unknown as RoutineLevelService;
  const programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, levels, newId: () => `prog-${++programIds}`, now: () => new Date(2030, 0, 1) });
  const saved = await programs.commitEdit({
    programId: null,
    draft: { name: "Force", objective: "", startDate: START, endDate: "2030-10-27", painTracking: false, endFixed: false },
    attach: [],
    adjust: false,
    fingerprint: null,
    setting,
  });
  if (saved.status !== "SAVED") throw new Error(saved.status);
  const created = await sessions.createStructured(input("Gainage"));
  const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
  const tree = (params: Parameters<typeof PlanningScreen>[0]["params"]) => (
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
    </TestSafeAreaProvider>
  );
  const view = render(tree({ programId: saved.program.id, sessionId: created.id }));
  await flush();
  /** Réouverture d'une routine enregistrée (modification). */
  const reopen = async (routineId: string, extra: { readonly openRepetition?: boolean } = {}) => {
    view.unmount();
    render(tree({ routineId, ...extra }));
    await flush();
  };
  return { createCycleLevels, programId: saved.program.id, reopen };
}

/** Date choisie dans le calendrier d'une ligne (dépliée au besoin). */
function pickDate(rowID: string, calendarID: string, date: Date) {
  if (screen.queryByTestId(calendarID) === null || screen.getByTestId(rowID).props.accessibilityState?.expanded !== true) fireEvent.press(screen.getByTestId(rowID));
  const picker = screen.getByTestId(calendarID).findAll((node) => typeof node.props.onDateChange === "function")[0]!;
  act(() => picker.props.onDateChange(date));
}
const localDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
/** Bornes du calendrier d'une ligne. */
function calendarRange(rowID: string, calendarID: string) {
  fireEvent.press(screen.getByTestId(rowID));
  const picker = screen.getByTestId(calendarID).findAll((node) => typeof node.props.onDateChange === "function")[0]!;
  const range = picker.props.range as { start: Date; end: Date };
  fireEvent.press(screen.getByTestId(rowID));
  return [localDate(range.start), localDate(range.end)];
}
function chooseRepetition(value: "NONE" | "ON") {
  if (screen.getByTestId("planning-repetition-row").props.accessibilityState?.expanded !== true) fireEvent.press(screen.getByTestId("planning-repetition-row"));
  const picker = screen.getByTestId("planning-repetition-segmented").findAll((node) => typeof node.type === "string" && typeof node.props.onSelectionChange === "function")[0]!;
  fireEvent(picker, "selectionChange", { nativeEvent: { selection: value } });
}

describe("D-711 — planification d'une routine d'un programme en cycles", () => {
  // D-719, position dans le cycle (registre ch. 07, commits cca97c05d et 9fa706da3 ; Hermann, 26/12/2026) : Début et Jusqu'au modifiables,
  // bornés par la charge du cycle affiché (le premier : programme pas commencé), par défaut début et fin de la charge. [Début « Début du
  // cycle » et Jusqu'au « Fin du cycle », grisés ; bornes : le cycle entier, allégée comprise — remplacé.]
  it("préréglée (D-719, 26/12/2026) : Début et Jusqu'au au début et à la fin du cycle, modifiables ; Pendant « 1 cycle · 4 semaines » grisé ; phrase grise ; Semaines allégées −50 %", async () => {
    await setup();
    expect(screen.getByTestId("planning-start-date")).toHaveTextContent(/5 août/);
    expect(screen.getByTestId("planning-for-row")).toHaveTextContent(/1 cycle · 4 semaines/);
    expect(screen.getByTestId("planning-for-row").props.accessibilityState).toEqual({ disabled: true });
    expect(screen.getByTestId("planning-until-row")).toHaveTextContent(/25 août/);
    // Bornes : la charge du cycle, pas la semaine allégée.
    expect(calendarRange("planning-start-date", "planning-start-calendar")).toEqual(["2030-08-05", "2030-08-25"]);
    expect(calendarRange("planning-until-row", "planning-end-calendar")).toEqual(["2030-08-05", "2030-08-25"]);
    expect(screen.getByTestId("planning-cycle-notice")).toHaveTextContent(/^Répétée à chaque cycle, du 5 août( 2030)? au 27 oct\.( 2030)?\.$/);
    expect(screen.getByTestId("planning-deload-row")).toHaveTextContent(/Semaines allégées.*Séries −50 %/);
    expect(screen.getByTestId("planning-synthesis").props.children).toMatch(/ ; semaines allégées : séries −50 %$/);
    // D-719 (26/12/2026) : aucun palier par défaut. [« 3 paliers » d'office (D-711) — remplacé.]
    expect(screen.getByTestId("planning-levels")).toHaveTextContent(/Paliers.*Aucun/);
  });

  it("menu natif : Séries −30 / −40 / −50 / −60 %, Pause ; coche sur le choix ; Pause enregistrée, aucun palier créé (D-719)", async () => {
    const { createCycleLevels } = await setup();
    const menu = within(screen.getByTestId("planning-deload-row")).UNSAFE_getByType(Menu);
    const buttons = menu.findAll((node) => node.type === SwiftUIButton);
    expect(buttons.map((button) => button.props.testID)).toEqual(["planning-deload-30", "planning-deload-40", "planning-deload-50", "planning-deload-60", "planning-deload-PAUSE"]);
    expect(buttons[2]!.findAll((node) => node.type === SwiftUIImage)).toHaveLength(1);
    act(() => buttons[4]!.props.onPress());
    expect(screen.getByTestId("planning-deload-row")).toHaveTextContent(/Aucune séance/); // Recette du 25/12/2026, point G. [« Pause » — remplacé.]
    expect(screen.getByTestId("planning-synthesis").props.children).toMatch(/ ; semaines allégées : aucune séance$/);
    // L'utilisateur choisit les jours (lundi).
    fireEvent.press(screen.getByTestId("planning-weekday-1"));
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    const routines = await planning.listRoutines();
    expect(routines).toHaveLength(1);
    const routine = routines[0]!;
    expect(routine.startDate).toBe(START);
    expect(routine.startMilestone).toEqual({ kind: "PHASE_START", phaseId: setting.phases[0]!.id });
    expect(routine.endMilestone).toEqual({ kind: "PROGRAM_END" });
    expect(routine.deload).toEqual([{ from: expect.any(String), mode: "PAUSE" }]);
    // Recette du 20/12/2026 : le brouillon du programme est transmis (programme en création enregistré sans ses phases).
    // D-719 (26/12/2026) : aucun palier par défaut. [Paliers créés d'office (D-711) — remplacé.]
    expect(createCycleLevels).not.toHaveBeenCalled();
  });

  // D-719, position dans le cycle (Hermann, 26/12/2026) : recette — programme à 3 cycles de 3 + 1 semaines, répétition « Aucune », Début
  // au 3e jour du cycle : une séance par cycle, au 3e jour ; la ligne « Paliers » est présente, sans confirmation de suppression.
  // Recette du 27/12/2026 (Hermann : « La ligne Paliers n'apparaît que lorsque Répétition n'est pas égal à Aucune ») : en cycles aussi.
  // [« Paliers » présente avec « Aucune » en cycles (D-719) — remplacé.]
  it("D-719 : « Aucune » répétition, Début au 3e jour du cycle — une séance par cycle au 3e jour ; ligne « Paliers » masquée (recette du 27/12/2026)", async () => {
    const alert = jest.spyOn(Alert, "alert");
    await setup();
    chooseRepetition("NONE");
    await flush();
    expect(alert).not.toHaveBeenCalled();
    expect(screen.queryByTestId("planning-levels")).toBeNull();
    expect(screen.getByTestId("planning-cycle-notice")).toHaveTextContent(/^Répétée à chaque cycle, du 5 août( 2030)? au 27 oct\.( 2030)?\.$/);
    pickDate("planning-start-date", "planning-start-calendar", new Date(2030, 7, 7, 12, 0));
    expect(screen.getByTestId("planning-start-date")).toHaveTextContent(/7 août/);
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    const routine = (await planning.listRoutines())[0]!;
    expect(routine.repetition).toBeNull();
    expect(routine.cycleWindow).toEqual({ start: 2, end: "CYCLE_END" });
    expect(routineOccurrences(routine).map((occurrence) => occurrence.date)).toEqual(["2030-08-07", "2030-09-04", "2030-10-02"]);
  });

  // Recette du 27/12/2026 (Hermann, test 797 : « changement de la répétition d'une routine à aucune, puis de aucune à répétition : la
  // durée de la routine se trouve réduite sans raison apparente ») : la répétition retrouve la fin du programme.
  it("D-728 (Hermann, 29/12/2026) : « Espacer les séances → » rouvre la routine avec la ligne Répétition dépliée", async () => {
    const { reopen } = await setup();
    // Sans le paramètre : ligne repliée à l'ouverture.
    expect(screen.getByTestId("planning-repetition-row").props.accessibilityState?.expanded).not.toBe(true);
    chooseRepetition("NONE");
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    const stored = (await planning.listRoutines())[0]!;
    await reopen(stored.id, { openRepetition: true });
    expect(screen.getByTestId("planning-repetition-row").props.accessibilityState?.expanded).toBe(true);
    expect(screen.getByTestId("planning-repetition-segmented")).toBeTruthy();
  });

  it("routine enregistrée « Aucune », rouverte, répétition remise : jusqu'à la fin du programme (recette du 27/12/2026)", async () => {
    const { reopen } = await setup();
    chooseRepetition("NONE");
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    const stored = (await planning.listRoutines())[0]!;
    expect(stored.repetition).toBeNull();
    await reopen(stored.id);
    chooseRepetition("ON");
    fireEvent.press(screen.getByTestId("planning-weekday-3"));
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    const confirm = screen.queryByTestId("planning-modify-confirm");
    if (confirm !== null) {
      fireEvent.press(confirm);
      await flush();
    }
    const routine = (await planning.listRoutines())[0]!;
    expect(routine.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-10-27" });
    expect(routine.endMilestone).toEqual({ kind: "PROGRAM_END" });
  });

  // D-719, commit 9fa706da3 : « Semaine allégée : ses séances découlent de la même planification (mêmes jours, même heure), selon
  // « Semaines allégées » ». [Séance placée dans la semaine allégée (bornes : le cycle entier) — remplacé.]
  it("D-719 : semaine allégée — mêmes jours, même heure, séries réduites ; Jusqu'au jamais avant Début", async () => {
    await setup();
    fireEvent.press(screen.getByTestId("planning-weekday-3"));
    pickDate("planning-start-date", "planning-start-calendar", new Date(2030, 7, 19, 12, 0));
    expect(calendarRange("planning-until-row", "planning-end-calendar")).toEqual(["2030-08-19", "2030-08-25"]);
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    await flush();
    const routine = (await planning.listRoutines())[0]!;
    expect(routine.cycleWindow).toEqual({ start: 14, end: "CYCLE_END" });
    const occurrences = routineOccurrences(routine);
    expect(occurrences.map((occurrence) => occurrence.date)).toEqual(["2030-08-21", "2030-08-28", "2030-09-18", "2030-09-25", "2030-10-16", "2030-10-23"]);
    expect(new Set(occurrences.map((occurrence) => occurrence.time)).size).toBe(1);
    expect(["2030-08-28", "2030-09-25", "2030-10-23"].every((date) => deloadPercentOn(routine, date) === 50)).toBe(true);
  });
});
