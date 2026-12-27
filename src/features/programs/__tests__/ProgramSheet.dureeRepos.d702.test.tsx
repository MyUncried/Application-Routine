/**
 * D-702, « Durée et fin d'un programme avec repos insérés » (Hermann, 22/12/2026, « je valide ») : durée réelle de Début à Fin, repos
 * insérés compris ; ligne grise « dont N … de repos » dans la carte des dates ; en-tête sans ligne grise. D-704 (22/12/2026) : libellés
 * des cartes de création, ordre et libellés de la carte « Cycles avec allègement ».
 */
import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { Picker as SwiftUIPicker } from "@expo/ui/swift-ui";

import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import type { CalendarSetting, RestSetting } from "@/domain/programs/ProgramStructure";
import { createDefaultProfile } from "@/domain/preferences/Profile";
import { PlanningService } from "@/features/planning/PlanningService";
import type { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import { ProgramService } from "@/features/programs/ProgramService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import { ProgramSheetScreen } from "@/features/programs/ProgramSheetScreen";
import { periodDayCount } from "@/features/programs/programPeriod";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

const focusEffects: (() => (() => void) | void)[] = [];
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
    useRouter: () => ({ push: jest.fn(), back: jest.fn(), dismiss: jest.fn(), navigate: jest.fn(), canGoBack: () => true }),
  };
});

let database: NodeSqliteDatabase;
let programs: ProgramService;
let ids = 0;
const NOW = new Date(2030, 7, 10, 12, 0);
const START = "2030-08-05";
const profiles = { getProfile: jest.fn(async () => createDefaultProfile("profile-1", NOW.toISOString())) } as unknown as ProfileService;

beforeEach(async () => {
  focusEffects.length = 0;
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  const planning = new PlanningService({ repository: new SqliteRoutineRepository(database), newId: () => `r-${++ids}`, now: () => NOW, occurrenceExecutions: async () => [] });
  programs = new ProgramService({ transaction: sqliteProgramTransaction(database), repository: new SqliteProgramRepository(database), planning, newId: () => `p-${++ids}`, now: () => NOW });
});
afterEach(() => database.close());

async function flush() {
  await act(async () => {
    for (let index = 0; index < 8; index += 1) await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
async function runFocus() {
  await act(async () => {
    for (const effect of focusEffects.splice(0)) effect();
  });
  await flush();
}
const wrap = (children: React.ReactNode) => (
  <TestSafeAreaProvider>
    <ProfileServiceContext.Provider value={profiles}>
      <ProgramServiceContext.Provider value={programs}>{children}</ProgramServiceContext.Provider>
    </ProfileServiceContext.Provider>
  </TestSafeAreaProvider>
);
const label = (testID: string) => String(screen.getByTestId(testID).props.accessibilityLabel);

/** Programme enregistré sans phases (Programme libre), 12 semaines ou 84 jours d'entraînement, avec le repos donné. */
async function programWith(setting: CalendarSetting) {
  const versions = [{ effectiveFrom: START, anchorDate: START, setting }];
  const calendar = computeProgramCalendar(versions);
  const created = await programs.createProgram({ name: "Genou", objective: "", startDate: START, endDate: calendar.end, painTracking: false });
  if (created.status !== "SAVED") throw new Error(created.status);
  await new SqliteProgramRepository(database).saveWithCalendar(created.program, versions);
  render(wrap(<ProgramSheetScreen params={{ programId: created.program.id }} />));
  await flush();
  await runFocus();
  const inserted = calendar.days.filter((day) => day.restMode === "INSERTED").length;
  return { end: calendar.end, total: periodDayCount(START, calendar.end), inserted };
}
const weekly = (rests: RestSetting[]): CalendarSetting => ({
  periodMode: "CALENDAR",
  periodDays: 7,
  prescribedDays: 84,
  rests,
  phases: [{ id: "phase-1", periods: 12, adjustDays: 0 }],
  phasesHidden: true,
});
// Sur cette base, un repos d’une semaine toutes les 2 semaines passe par « Autre » (rythme CUSTOM) ; intégré : 2 jours.
const restEveryTwoWeeks = (mode: "INSERTED" | "INTEGRATED"): RestSetting =>
  mode === "INSERTED"
    ? { id: "rest-1", mode, durationDays: 7, durationUnit: "WEEK", cadenceDays: 14, cadenceUnit: "WEEK", rhythm: "CUSTOM", firstDate: "2030-08-12" }
    : { id: "rest-1", mode, durationDays: 2, cadenceDays: 14, rhythm: "PERIOD_END", everyPeriods: 2 };
function openCard() {
  fireEvent.press(screen.getByTestId("program-start-date"));
  const modal = screen.queryByTestId("program-period-popover", { includeHiddenElements: true });
  if (modal !== null) fireEvent(modal, "show");
}

describe("D-702 — durée du programme repos compris", () => {
  it("hebdomadaire, repos inséré d'une semaine une semaine sur 2 : durée réelle de Début à Fin dans l'en-tête et la carte ; « dont N semaines de repos » dans la carte seulement", async () => {
    const { total, inserted } = await programWith(weekly([restEveryTwoWeeks("INSERTED")]));
    expect(inserted).toBeGreaterThan(0);
    expect(total % 7).toBe(0);
    const weeks = `${total / 7} semaines`;
    expect(total / 7).toBeGreaterThan(12);
    expect(label("program-duration")).toContain(weeks);
    expect(screen.queryByTestId("program-period-duration-rests")).toBeNull();
    openCard();
    expect(label("program-period-duration")).toBe(`Durée, ${weeks}`);
    expect(screen.getByTestId("program-period-duration-rests").props.children).toBe(`dont ${inserted / 7} semaine${inserted / 7 > 1 ? "s" : ""} de repos`);
  });

  it("repos intégré : durée d'entraînement (12 semaines), aucune ligne « dont »", async () => {
    await programWith(weekly([restEveryTwoWeeks("INTEGRATED")]));
    expect(label("program-duration")).toContain("12 semaines");
    openCard();
    expect(label("program-period-duration")).toBe("Durée, 12 semaines");
    expect(screen.queryByTestId("program-period-duration-rests")).toBeNull();
  });

  it("sans repos : durée inchangée, aucune ligne « dont »", async () => {
    await programWith(weekly([]));
    openCard();
    expect(label("program-period-duration")).toBe("Durée, 12 semaines");
    expect(screen.queryByTestId("program-period-duration-rests")).toBeNull();
  });

  it("période personnalisée de 10 jours, repos inséré de 3 jours à chaque fin de période : durée réelle, « dont N jours de repos »", async () => {
    const setting: CalendarSetting = {
      periodMode: "ROLLING",
      periodDays: 10,
      prescribedDays: 80,
      rests: [{ id: "rest-1", mode: "INSERTED", durationDays: 3, cadenceDays: 10, rhythm: "PERIOD_END", everyPeriods: 1 }],
      phases: [{ id: "phase-1", periods: 8, adjustDays: 0 }],
      phasesHidden: true,
    };
    const { total, inserted } = await programWith(setting);
    expect(inserted).toBeGreaterThan(0);
    const shown = total % 7 === 0 ? `${total / 7} semaines` : `${total} jours`;
    expect(label("program-duration")).toContain(shown);
    openCard();
    expect(label("program-period-duration")).toBe(`Durée, ${shown}`);
    expect(screen.getByTestId("program-period-duration-rests").props.children).toBe(`dont ${inserted} jours de repos`);
  });

  it("Programme libre sans phases, repos insérés : la durée saisie est la durée totale, repos compris", async () => {
    const { end } = await programWith(weekly([restEveryTwoWeeks("INSERTED")]));
    openCard();
    fireEvent.press(screen.getByTestId("program-period-duration"));
    const pickers = () => within(screen.getByTestId("program-period-duration-drawer", { includeHiddenElements: true })).UNSAFE_getAllByType(SwiftUIPicker);
    // 11 semaines, repos compris (la 11e est une semaine d’entraînement).
    await act(async () => pickers()[0]!.props.onSelectionChange(11));
    expect(label("program-period-duration")).toBe("Durée, 11 semaines");
    expect(label("program-duration")).toContain("11 semaines");
    // Fin inchangée dans son calcul : 10 semaines finiraient sur une semaine de repos, le programme s’arrête à la 9e.
    await act(async () => pickers()[0]!.props.onSelectionChange(10));
    expect(label("program-period-duration")).toBe("Durée, 9 semaines");
    expect(label("program-end-date")).not.toContain(end);
  });
});

describe("D-704 — libellés des cartes de création (22/12/2026)", () => {
  it.each(["FREE", "RECOVERY", "BLOCKS", "TARGET_DATE", "DELOAD"] as const)("%s : « Durée du programme » et « Fin du programme »", async (format) => {
    render(wrap(<ProgramSheetScreen params={{ format }} />));
    await flush();
    const durationId = format === "RECOVERY" || format === "BLOCKS" ? "program-format-span" : "program-period-duration";
    expect(label(durationId).startsWith("Durée du programme, ")).toBe(true);
    expect(label("program-period-end").startsWith("Fin du programme, ")).toBe(true);
    expect(screen.queryByText("Date de fin")).toBeNull();
  });

  it("Cycles avec allègement, hebdomadaire : Début, Période, Semaines de charge, Nombre de cycles, Durée du programme, Fin du programme ; aucune « phase »", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "DELOAD" }} />));
    await flush();
    const order = ["program-period-start", "program-period-period", "program-format-load", "program-format-cycles", "program-period-duration", "program-period-end", "program-pain"];
    const ids = screen.UNSAFE_root.findAll((node) => typeof node.type === "string" && order.includes(String(node.props.testID))).map((node) => node.props.testID);
    expect([...new Set(ids)]).toEqual(order);
    expect(label("program-period-period")).toBe("Période, Semaine");
    expect(screen.getByTestId("program-period-period-hint").props.children).toBe("Unité de durée des cycles.");
    expect(label("program-format-load")).toBe("Semaines de charge, 3");
    expect(screen.getByTestId("program-format-load-hint").props.children).toBe("Puis 1 semaine allégée.");
    expect(screen.queryAllByText(/phase/i)).toHaveLength(0);
  });

  it("Cycles avec allègement, période personnalisée de 10 jours : « 10 jours », « Périodes de charge », « Puis 1 période allégée. »", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "DELOAD" }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-period-period"));
    const pickers = () => within(screen.getByTestId("program-period-period-drawer", { includeHiddenElements: true })).UNSAFE_getAllByType(SwiftUIPicker);
    act(() => pickers()[0]!.props.onSelectionChange("ROLLING"));
    act(() => pickers()[1]!.props.onSelectionChange(10));
    expect(label("program-period-period")).toBe("Période, 10 jours");
    expect(label("program-format-load")).toBe("Périodes de charge, 3");
    expect(screen.getByTestId("program-format-load-hint").props.children).toBe("Puis 1 période allégée.");
  });

  it("Programme libre : « Rythme des phases » garde son libellé avec des phases", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "FREE" }} />));
    await flush();
    fireEvent(screen.getByTestId("program-phases-switch"), "valueChange", true);
    expect(label("program-period-period").startsWith("Rythme des phases, ")).toBe(true);
  });
});
