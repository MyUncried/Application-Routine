import { Section } from "@expo/ui/swift-ui";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import type { Program } from "@/domain/programs/Program";
import { DEFAULT_PHASE_THEME } from "@/domain/programs/phaseThemes";
import { ActiveProgramCard } from "@/features/programs/ProgramActiveCarousel";
import { ProgramDashboardScreen } from "@/features/programs/ProgramDashboardScreen";
import type { ProgramDashboardReads, ProgramService, ProgramSummary } from "@/features/programs/ProgramService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import { at, DONE, NOW, r1, r2, r3, readsOf } from "@/test-utils/programDashboardFixtures";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { expectDisplayedInOneStep, recordDisplay } from "@/test-utils/displayInOneStep";

/**
 * Tableau de bord d'un programme — écran (D-722, DSF du 28/12/2026 ; Figma `16019:30399`). Demande de Hermann (27-28/12/2026) : ouverture
 * par un appui sur la carte du carrousel « Programmes en cours » ; DSF § 2 à § 9 sans la rangée des quatre tuiles ; menu natif de changement
 * de programme ; Replanifier → Planifier pré-rempli ; orange réservé au manqué ; affichage en un temps. Une suite verte ne remplace pas la
 * recette sur iPhone.
 */

const mockPush = jest.fn();
const mockSetParams = jest.fn();
const mockBack = jest.fn();
jest.mock("expo-router", () => ({
  useRouter: () => ({ push: mockPush, setParams: mockSetParams, back: mockBack }),
  useFocusEffect: (effect: () => (() => void) | void) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require("react") as typeof import("react")).useEffect(effect, []);
  },
}));

const projection = (id: string, name: string, patch: Partial<SessionCatalogueProjection> = {}) =>
  ({
    id,
    name,
    status: "ACTIVE",
    categories: [],
    bodyZoneIds: [],
    zoneNames: [],
    specialtyIds: [],
    mosaic: [],
    duration: { kind: "exact", seconds: 2700 },
    ...patch,
  }) as unknown as SessionCatalogueProjection;

const mockProjections = [
  projection("sA", "Mobilité genou", { categories: [{ id: "c1", name: "Mobilité", color: "#8B5CF6" }], bodyZoneIds: ["z1", "z2"], zoneNames: ["Genou", "Hanche"] }),
  projection("sB", "Renfo", { categories: [{ id: "c2", name: "Renforcement", color: "#2E9E5B" }], bodyZoneIds: ["z1"], zoneNames: ["Genou"], duration: { kind: "estimated", seconds: 1800 } }),
];
jest.mock("@/features/sessions/useSessionCatalogue", () => {
  const reload = () => undefined;
  let state: unknown = null;
  return {
    useSessionCatalogue: () => {
      state ??= { status: "ready", sessions: mockProjections };
      return { state, reload, cancelPending: reload };
    },
  };
});

const program = (id: string, name: string): Program => ({
  id,
  name,
  objective: null,
  startDate: "2030-08-05",
  endDate: "2030-08-25",
  endFixed: false,
  painTracking: false,
  phaseTheme: DEFAULT_PHASE_THEME,
  durationUnit: null,
  format: "FREE",
  terminatedAt: null,
  createdAt: "2030-07-01T00:00:00.000Z",
  updatedAt: "2030-07-01T00:00:00.000Z",
});

const SUMMARIES: readonly ProgramSummary[] = [
  {
    program: program("p1", "Rééducation genou droit"),
    routineCount: 2,
    sessionCount: 2,
    phases: [
      { id: "ph1", name: "Phase 1", start: "2030-08-05", days: 7, color: "#C7CCF5" },
      { id: "ph2", name: "Phase 2", start: "2030-08-12", days: 14, color: "#C7CCF5" },
    ],
    format: "FREE",
    progress: null,
  },
  { program: program("p2", "Course 10 km"), routineCount: 0, sessionCount: 0, phases: [], format: "FREE", progress: null },
];

function fakeService(reads: ProgramDashboardReads): ProgramService {
  return {
    dashboardReads: async () => reads,
    listSummaries: async () => SUMMARIES,
  } as unknown as ProgramService;
}

const anyNode = { includeHiddenElements: true } as const;
const MISSED = "#E58C26";

const tick = () =>
  act(async () => {
    await new Promise((resolve) => setImmediate(resolve));
  });

beforeEach(() => {
  jest.useFakeTimers({ now: NOW, doNotFake: ["nextTick", "setImmediate", "clearImmediate", "setTimeout", "clearTimeout", "setInterval", "clearInterval", "queueMicrotask", "requestAnimationFrame", "cancelAnimationFrame", "performance", "hrtime"] });
  mockPush.mockClear();
  mockSetParams.mockClear();
});
afterEach(() => {
  jest.useRealTimers();
});

async function mount(reads: ProgramDashboardReads = readsOf([r1, r2], DONE, new Map([["x3", 2_000_000_000]]))) {
  const display = recordDisplay();
  const view = render(
    display.wrap(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } }}>
        <ProgramServiceContext.Provider value={fakeService(reads)}>
          <ProgramDashboardScreen programId="p1" />
        </ProgramServiceContext.Provider>
      </SafeAreaProvider>,
    ),
  );
  await tick();
  await tick();
  return { display, view };
}

/** Couleurs de texte et de fond d'un sous-arbre. */
function colorsOf(node: ReturnType<typeof screen.getByTestId>): string[] {
  const found: string[] = [];
  const visit = (current: typeof node) => {
    const style = StyleSheet.flatten(current.props.style ?? {}) as { color?: string; backgroundColor?: string };
    for (const value of [style.color, style.backgroundColor, current.props.fill as string | undefined, current.props.stroke as string | undefined]) if (typeof value === "string") found.push(value.toUpperCase());
    for (const child of current.children) if (typeof child !== "string") visit(child);
  };
  visit(node);
  return found;
}

describe("Ouverture depuis le carrousel « Programmes en cours »", () => {
  it("un appui sur la carte ouvre le tableau de bord ; « Gérer le plan et les phases » garde sa destination", () => {
    const onOpenDashboard = jest.fn();
    const onManage = jest.fn();
    render(
      <ActiveProgramCard summary={SUMMARIES[0]!} details={null} today="2030-08-14" now={NOW} silhouette={null} width={354} position={{ index: 1, total: 1 }} onManage={onManage} onOpenDashboard={onOpenDashboard} />,
    );
    fireEvent.press(screen.getByTestId("program-carousel-card-p1-open"));
    expect(onOpenDashboard).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByTestId("program-carousel-card-p1-manage"));
    expect(onManage).toHaveBeenCalledTimes(1);
    expect(onOpenDashboard).toHaveBeenCalledTimes(1);
  });
});

describe("Tableau de bord — écran", () => {
  it("affichage en un temps : en-tête, puis tout le contenu d'un coup ; pas de rangée de tuiles", async () => {
    const { display } = await mount();
    expectDisplayedInOneStep(display, {
      within: "program-dashboard-content",
      final: ["Rééducation genou droit", "S2 / 3 · Phase 2/2", "2 h 15", "CUMUL À CE JOUR", "1 SÉANCE MANQUÉE", "ÉVOLUTION GLOBALE", "RÉPARTITION DANS LE TEMPS"],
    });
    expect(screen.getByText("Tableau de bord")).toBeTruthy();
    expect(screen.queryByTestId("program-dashboard-tiles")).toBeNull();
  });

  it("Synthèse : 3 réalisées · 1 manquée · 10 en fin de programme ; cette semaine 60 min −20 % (sans orange) ; distance 2 km", async () => {
    await mount();
    expect(screen.getByTestId("program-dashboard-counts")).toHaveTextContent("3 réalisées · 1 manquée · 10 en fin de programme");
    expect(screen.getByTestId("program-dashboard-duration-week")).toHaveTextContent("1 h cette semaine −20 %");
    expect(colorsOf(screen.getByTestId("program-dashboard-duration-variation"))).not.toContain(MISSED);
    expect(screen.getByTestId("program-dashboard-distance-value")).toHaveTextContent("2 km");
  });

  it("menu natif des programmes en cours : programme courant coché ; un choix affiche l'autre programme", async () => {
    await mount();
    const current = screen.getByTestId("program-dashboard-menu-p1", anyNode);
    expect([current.props.label, current.props.systemImage]).toEqual(["Rééducation genou droit", "checkmark"]);
    const other = screen.getByTestId("program-dashboard-menu-p2", anyNode);
    expect(other.props.systemImage ?? null).toBeNull();
    act(() => fireEvent(other, "buttonPress"));
    expect(mockSetParams).toHaveBeenCalledWith({ programId: "p2" });
  });

  it("Replanifier ouvre Planifier pré-rempli : séance, programme, créneau manqué lié", async () => {
    await mount();
    fireEvent.press(screen.getByTestId("program-dashboard-missed-toggle"));
    const row = screen.getByTestId("program-dashboard-missed-r1-2030-08-09T08:00-sA");
    expect(within(row).getByText("5 jours de retard")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-dashboard-replan-sA"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/planning", params: { sessionId: "sA", programId: "p1", replaces: "r1|2030-08-09T08:00|sA" } });
  });

  it("séance replanifiée réalisée : la carte des manquées disparaît, 4 réalisées sur 10", async () => {
    await mount(readsOf([r1, r2, r3], [...DONE, { id: "x4", routineId: "r3", key: "2030-08-13T18:00", sessionId: "sA", start: at(13, 18), minutes: 40 }]));
    expect(screen.queryByTestId("program-dashboard-missed")).toBeNull();
    expect(screen.getByTestId("program-dashboard-counts")).toHaveTextContent("4 réalisées · 10 en fin de programme");
  });

  it("bascule d'unité Séances / Durée commune aux trois cartes (Cumul, Évolution, Répartition)", async () => {
    const { view } = await mount();
    expect(screen.getByTestId("program-dashboard-cumul-categories-c1-value")).toHaveTextContent("3 / 9");
    expect(screen.getByTestId("program-dashboard-evolution-title")).toHaveTextContent("Avancement · 3 / 10 séances");
    expect(screen.getByTestId("program-dashboard-distribution-note")).toHaveTextContent("Séances réalisées par semaine et par catégorie");
    expect(screen.getByTestId("program-dashboard-distribution-legend-c1")).toHaveTextContent("Mobilité · 3");
    // Pastille à un segment de l'Évolution : un appui bascule l'unité de tout l'écran (DSF § 6, § 8).
    fireEvent.press(screen.getByTestId("program-dashboard-evolution-unit-SESSIONS"));
    expect(screen.getByTestId("program-dashboard-cumul-categories-c1-value")).toHaveTextContent("2 h 15");
    expect(screen.getByTestId("program-dashboard-evolution-title")).toHaveTextContent("Temps cumulé · 2 h 15");
    expect(screen.getByTestId("program-dashboard-distribution-note")).toHaveTextContent("Séances réalisées par semaine et par catégorie, en minutes");
    expect(screen.getByTestId("program-dashboard-distribution-legend-c1")).toHaveTextContent("Mobilité · 2 h 15");
    // DSF § 8 : dernier choix conservé — rouvert, l'écran garde la Durée ; retour aux Séances pour les cas suivants.
    view.unmount();
    await mount();
    expect(screen.getByTestId("program-dashboard-evolution-title")).toHaveTextContent("Temps cumulé · 2 h 15");
    fireEvent.press(screen.getByTestId("program-dashboard-cumul-unit-DURATION"));
    expect(screen.getByTestId("program-dashboard-evolution-title")).toHaveTextContent("Avancement · 3 / 10 séances");
  });

  it("orange seulement sur le manqué : ligne réalisée sans manquée et barre réalisée jamais orange", async () => {
    await mount();
    expect(colorsOf(screen.getByTestId("program-dashboard-cumul-categories-c2"))).not.toContain(MISSED);
    expect(colorsOf(screen.getByTestId("program-dashboard-bar-done"))).not.toContain(MISSED);
    expect(colorsOf(screen.getByTestId("program-dashboard-bar-missed"))).toContain(MISSED);
    expect(colorsOf(screen.getByTestId("program-dashboard-distribution-chart"))).not.toContain(MISSED);
    // Écart « −3 séances » : il compte des séances encore rattrapables (non manquées) — pas d'orange.
    expect(screen.getByTestId("program-dashboard-evolution-gap")).toHaveTextContent("−3 séances");
    expect(colorsOf(screen.getByTestId("program-dashboard-evolution-gap"))).not.toContain(MISSED);
    // Cumul : la ligne qui a une manquée est en orange.
    expect(colorsOf(screen.getByTestId("program-dashboard-cumul-categories-c1-value"))).toContain(MISSED);
  });
});

/**
 * Programme terminé — Hermann, 28/12/2026 : « Le tableau de bord de suivi du programme doit rester actif pour les programmes terminés ».
 * Même programme (fin le dimanche 25 août 2030), lu le mardi 10 septembre : 3 réalisées, 7 manquées sur 10.
 */
describe("Tableau de bord — programme terminé (Hermann, 28/12/2026)", () => {
  const AFTER = new Date(2030, 8, 10, 12, 0);
  beforeEach(() => {
    jest.setSystemTime(AFTER);
  });

  it("affichage en un temps ; pastille « Terminé » ; réalisées et manquées sans « en fin de programme » ; ni « cette semaine » ni repère", async () => {
    const { display } = await mount();
    expectDisplayedInOneStep(display, {
      within: "program-dashboard-content",
      final: ["Rééducation genou droit", "Terminé", "2 h 15", "CUMUL À CE JOUR", "7 SÉANCES MANQUÉES", "ÉVOLUTION GLOBALE", "RÉPARTITION DANS LE TEMPS"],
    });
    expect(screen.getByTestId("program-dashboard-week")).toHaveTextContent("Terminé");
    expect(screen.getByTestId("program-dashboard-counts")).toHaveTextContent("3 réalisées · 7 manquées");
    expect(screen.getByTestId("program-dashboard-counts")).not.toHaveTextContent("en fin de programme");
    expect(screen.getByTestId("program-dashboard-duration-value")).toHaveTextContent("2 h 15");
    expect(screen.queryByTestId("program-dashboard-duration-week")).toBeNull();
    expect(screen.queryByTestId("program-dashboard-distance-week")).toBeNull();
    expect(screen.queryByTestId("program-dashboard-evolution-now")).toBeNull();
    // Cumul et Évolution sur toute la durée : Mobilité 3 / 9 (orange : manquées), Renforcement 0 / 1 ; 3 / 10 séances, écart −7.
    expect(screen.getByTestId("program-dashboard-cumul-categories-c1-value")).toHaveTextContent("3 / 9");
    expect(screen.getByTestId("program-dashboard-cumul-categories-c2-value")).toHaveTextContent("0 / 1");
    expect(screen.getByTestId("program-dashboard-evolution-title")).toHaveTextContent("Avancement · 3 / 10 séances");
    expect(screen.getByTestId("program-dashboard-evolution-gap")).toHaveTextContent("−7 séances");
    expect(colorsOf(screen.getByTestId("program-dashboard-bar-done"))).not.toContain(MISSED);
    expect(colorsOf(screen.getByTestId("program-dashboard-distribution-chart"))).not.toContain(MISSED);
  });

  it("séances manquées en lecture : date du créneau, sans « Replanifier »", async () => {
    await mount();
    const toggle = screen.getByTestId("program-dashboard-missed-toggle");
    if (toggle.props.accessibilityState?.expanded !== true) fireEvent.press(toggle);
    const row = screen.getByTestId("program-dashboard-missed-r2-2030-08-06T18:00-sB");
    expect(within(row).getByText("6 août")).toBeTruthy();
    expect(within(screen.getByTestId("program-dashboard-missed-r1-2030-08-09T08:00-sA")).getByText("9 août")).toBeTruthy();
    expect(screen.queryAllByText(/jours? de retard/)).toHaveLength(0);
    expect(screen.queryByText("Replanifier")).toBeNull();
    expect(screen.queryByTestId("program-dashboard-replan-sA")).toBeNull();
  });

  it("menu natif : programmes terminés dans une section « Terminés », programme courant coché", async () => {
    await mount();
    const current = screen.getByTestId("program-dashboard-menu-p1", anyNode);
    expect([current.props.label, current.props.systemImage]).toEqual(["Rééducation genou droit", "checkmark"]);
    const sections = screen.UNSAFE_getAllByType(Section);
    expect(sections.map((section) => section.props.title)).toEqual(["Terminés"]);
    expect(within(sections[0]!).getByTestId("program-dashboard-menu-p2", anyNode)).toBeTruthy();
    act(() => fireEvent(screen.getByTestId("program-dashboard-menu-p2", anyNode), "buttonPress"));
    expect(mockSetParams).toHaveBeenCalledWith({ programId: "p2" });
  });
});
