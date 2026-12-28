import { Section } from "@expo/ui/swift-ui";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { StyleSheet } from "react-native";
import { Polyline, Rect, Text as SvgText } from "react-native-svg";
import { SafeAreaProvider } from "react-native-safe-area-context";

import type { Program } from "@/domain/programs/Program";
import { DEFAULT_PHASE_THEME } from "@/domain/programs/phaseThemes";
import { ActiveProgramCard } from "@/features/programs/ProgramActiveCarousel";
import { chartBandsOf, ProgramDashboardScreen } from "@/features/programs/ProgramDashboardScreen";
import type { ProgramDashboardReads, ProgramService, ProgramSummary } from "@/features/programs/ProgramService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import { at, DONE, NOW, r1, r2, r3, readsOf } from "@/test-utils/programDashboardFixtures";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { expectDisplayedInOneStep, recordDisplay } from "@/test-utils/displayInOneStep";

/**
 * Tableau de bord d'un programme — écran (D-722, DSF du 28/12/2026 ; Figma `16019:30399`). Demande de Hermann (27-28/12/2026) : ouverture
 * par un appui sur la carte du carrousel « Programmes en cours » ; DSF § 2 à § 9 ; tuile Programme (28/12/2026) ; menu natif de changement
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
      { id: "ph1", name: "Phase 1", start: "2030-08-05", days: 7, color: "#E6E1FA" },
      { id: "ph2", name: "Phase 2", start: "2030-08-12", days: 14, color: "#D5F0E3" },
    ],
    format: "FREE",
    progress: null,
  },
  { program: program("p2", "Course 10 km"), routineCount: 0, sessionCount: 0, phases: [], format: "FREE", progress: null },
];

function fakeService(reads: ProgramDashboardReads, summaries: readonly ProgramSummary[] = SUMMARIES): ProgramService {
  return {
    dashboardReads: async () => reads,
    listSummaries: async () => summaries,
  } as unknown as ProgramService;
}

/** Même programme, suivi de la douleur actif (D-551). */
const PAIN_SUMMARIES: readonly ProgramSummary[] = SUMMARIES.map((summary) => (summary.program.id === "p1" ? { ...summary, program: { ...summary.program, painTracking: true } } : summary));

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

async function mount(reads: ProgramDashboardReads = readsOf([r1, r2], DONE, new Map([["x3", 2_000_000_000]])), summaries: readonly ProgramSummary[] = SUMMARIES) {
  const display = recordDisplay();
  const view = render(
    display.wrap(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } }}>
        <ProgramServiceContext.Provider value={fakeService(reads, summaries)}>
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
  it("affichage en un temps : en-tête, puis tout le contenu d'un coup, tuile Programme et axes des ordonnées compris", async () => {
    const { display } = await mount();
    expectDisplayedInOneStep(display, {
      within: "program-dashboard-content",
      final: ["Rééducation genou droit", "S2 / 3 · Phase 2/2", "Programme", "30 %", "3 / 10", "2 h 15", "CUMUL À CE JOUR", "1 SÉANCE MANQUÉE", "ÉVOLUTION GLOBALE", "100%", "RÉPARTITION DANS LE TEMPS"],
    });
    expect(screen.getByText("Tableau de bord")).toBeTruthy();
  });

  /**
   * Hermann, 28/12/2026 : « il manque les quatre tuiles en haut de la page avec les indicateurs », puis les règles d'Adhérence, de Complètes
   * et de Douleur. Programme 3 / 10 ; Adhérence 3 réalisées, 1 manquée (le créneau rattrapable du 14 n'est pas compté) ; Complètes 2 terminées
   * sur 3 réalisées (une partielle). Suivi de la douleur inactif : pas de tuile Douleur.
   */
  it("tuiles Programme (sélectionnée) 30 %, Adhérence 75 % « 3 / 4 », Complètes 67 % « 2 / 3 », dans cet ordre ; sans suivi : pas de Douleur", async () => {
    await mount();
    expect(screen.getByTestId("program-dashboard-tile-program-value")).toHaveTextContent("30 %");
    expect(screen.getByTestId("program-dashboard-tile-program-note")).toHaveTextContent("3 / 10");
    expect(screen.getByTestId("program-dashboard-tile-program").props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByTestId("program-dashboard-tile-adherence-value")).toHaveTextContent("75 %");
    expect(screen.getByTestId("program-dashboard-tile-adherence-note")).toHaveTextContent("3 / 4");
    expect(screen.getByTestId("program-dashboard-tile-adherence").props.accessibilityState).toEqual({ selected: false });
    expect(screen.getByTestId("program-dashboard-tile-complete-value")).toHaveTextContent("67 %");
    expect(screen.getByTestId("program-dashboard-tile-complete-note")).toHaveTextContent("2 / 3");
    expect(screen.queryByTestId("program-dashboard-tile-pain")).toBeNull();
    const tiles = screen.getByTestId("program-dashboard-tiles");
    expect(tiles.children.map((child) => (typeof child === "string" ? child : child.props.testID))).toEqual(["program-dashboard-tile-program", "program-dashboard-tile-adherence", "program-dashboard-tile-complete"]);
    // Trois tuiles de même largeur.
    for (const id of ["program", "adherence", "complete"]) expect(StyleSheet.flatten(screen.getByTestId(`program-dashboard-tile-${id}`).props.style)).toMatchObject({ flex: 1 });
    expect(colorsOf(tiles)).not.toContain(MISSED);
  });

  it("aucune séance réalisée ni manquée : Adhérence et Complètes « — », jamais de division par zéro", async () => {
    jest.setSystemTime(new Date(2030, 7, 5, 6, 0));
    await mount(readsOf([r1, r2], []));
    expect(screen.getByTestId("program-dashboard-tile-adherence-value")).toHaveTextContent("—");
    expect(screen.getByTestId("program-dashboard-tile-adherence-note")).toHaveTextContent("0 / 0");
    expect(screen.getByTestId("program-dashboard-tile-complete-value")).toHaveTextContent("—");
    expect(screen.getByTestId("program-dashboard-tile-complete-note")).toHaveTextContent("0 / 0");
  });

  /**
   * Tuile Douleur (Hermann, 28/12/2026, harmonisation) : moyenne des 8 derniers relevés avant la séance (4, 4, 2, 7, 3, 2 → 3,7) ; flèche :
   * 3 derniers (4,0) contre 3 précédents (3,3) → « ↑ 0,7 pt » en orange. [Moyenne de la semaine en cours — remplacé.]
   */
  it("Douleur : « 3,7 / 10 », « ↑ 0,7 pt » en orange, quatrième tuile ; ↓ en vert ; rien si moins de 2 de chaque côté ; « — / 10 » sans relevé", async () => {
    const pain = (id: string, start: Date, value: number) => ({ programId: "p1", executionId: id, startedAt: start.toISOString(), value });
    const week = [pain("a1", at(5), 4), pain("a2", at(7), 4), pain("b1", at(12), 2), pain("b2", at(12, 18), 7), pain("b3", at(13, 18), 3), pain("b4", at(14), 2)];
    const { view } = await mount(readsOf([r1, r2], DONE, new Map(), week), PAIN_SUMMARIES);
    expect(screen.getByTestId("program-dashboard-tiles").children.length).toBe(4);
    expect(screen.getByTestId("program-dashboard-tile-pain-value")).toHaveTextContent("3,7 / 10");
    expect(screen.getByTestId("program-dashboard-tile-pain-note")).toHaveTextContent("↑ 0,7 pt");
    expect(colorsOf(screen.getByTestId("program-dashboard-tile-pain-note"))).toEqual([MISSED]);
    view.unmount();

    const down = await mount(readsOf([r1, r2], DONE, new Map(), [pain("a1", at(5), 6), pain("a2", at(6), 6), pain("b1", at(12), 2), pain("b2", at(13), 2)]), PAIN_SUMMARIES);
    expect(screen.getByTestId("program-dashboard-tile-pain-value")).toHaveTextContent("4,0 / 10");
    expect(screen.getByTestId("program-dashboard-tile-pain-note")).toHaveTextContent("↓ 4,0 pt");
    expect(colorsOf(screen.getByTestId("program-dashboard-tile-pain-note"))).toEqual(["#087751"]);
    down.view.unmount();

    const few = await mount(readsOf([r1, r2], DONE, new Map(), [pain("a1", at(6), 3), pain("b1", at(13), 5)]), PAIN_SUMMARIES);
    expect(screen.getByTestId("program-dashboard-tile-pain-value")).toHaveTextContent("4,0 / 10");
    expect(screen.queryByTestId("program-dashboard-tile-pain-note")).toBeNull();
    few.view.unmount();

    await mount(readsOf([r1, r2], DONE, new Map(), []), PAIN_SUMMARIES);
    expect(screen.getByTestId("program-dashboard-tile-pain-value")).toHaveTextContent("— / 10");
    // Hermann, 28/12/2026 : « ne pas mettre de texte dans ce cas ».
    expect(screen.queryByTestId("program-dashboard-tile-pain-note")).toBeNull();
  });

  it("affichage en un temps avec les quatre tuiles, Douleur comprise", async () => {
    const { display } = await mount(readsOf([r1, r2], DONE, new Map(), [{ programId: "p1", executionId: "b1", startedAt: at(12).toISOString(), value: 2 }]), PAIN_SUMMARIES);
    expectDisplayedInOneStep(display, {
      within: "program-dashboard-content",
      final: ["Programme", "30 %", "Adhérence", "75 %", "3 / 4", "Complètes", "67 %", "2 / 3", "Douleur", "2,0 / 10", "CUMUL À CE JOUR", "ÉVOLUTION GLOBALE"],
    });
  });

  /** Hermann, 28/12/2026 : « Les Graphiques : il manque l'ordonnée du tableau ». */
  it("axes des ordonnées gradués dans les 4 combinaisons (Évolution / Répartition × Séances / Durée), filets de grille compris", async () => {
    await mount();
    const labels = (testID: string) => screen.getAllByTestId(new RegExp(`^${testID}-\\d+$`)).map((node) => node.props.children as string);
    const grid = (testID: string) => screen.getAllByTestId(new RegExp(`^${testID}-\\d+$`), anyNode).length;
    // Séances : avancement 0 à 100 % ; séances par semaine (2, 1, 0) → 0, 1, 2 (nombres seuls, DSF § 7).
    expect(labels("program-dashboard-evolution-y")).toEqual(["0%", "25%", "50%", "75%", "100%"]);
    expect(grid("program-dashboard-evolution-grid")).toBe(5);
    expect(labels("program-dashboard-distribution-y")).toEqual(["0", "1", "2"]);
    expect(grid("program-dashboard-distribution-grid")).toBe(3);
    fireEvent.press(screen.getByTestId("program-dashboard-evolution-unit-DURATION"));
    // Durée : 2 h 15 cumulées → 0 à 3 h ; minutes par semaine (75, 60, 0) → 0 à 80 par 20.
    expect(labels("program-dashboard-evolution-y")).toEqual(["0", "1 h", "2 h", "3 h"]);
    expect(grid("program-dashboard-evolution-grid")).toBe(4);
    expect(labels("program-dashboard-distribution-y")).toEqual(["0", "20", "40", "60", "80"]);
    expect(grid("program-dashboard-distribution-grid")).toBe(5);
    // Tracé rapporté au maximum de l'axe : dernier point à 2 h 15 / 3 h de la hauteur utile (104) → y = 120 − 78 = 42.
    const done = screen.UNSAFE_getAllByType(Polyline).find((line) => line.props.testID === "program-dashboard-evolution-done")!;
    expect(String(done.props.points).split(" ").at(-1)?.split(",")[1]).toBe("42");
    fireEvent.press(screen.getByTestId("program-dashboard-evolution-unit-SESSIONS"));
  });

  /**
   * Hermann, 28/12/2026 : « pas de cadre coloré ; l'option active en gras et bleu, les autres en noir regular ; les options séparées par
   * une barre verticale ; séance et durée doivent apparaître sur les trois graphiques […], les trois contrôles sont dépendants ».
   */
  it("contrôles au format texte : Séances | Durée sur les trois cartes, liés ; Catégories | Zones sans Spécialités", async () => {
    await mount();
    const style = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style) as { color?: string; fontFamily?: string; fontSize?: number };
    for (const card of ["cumul", "evolution", "distribution"]) {
      const id = `program-dashboard-${card}-unit`;
      expect(style(`${id}-SESSIONS-label`)).toMatchObject({ color: "#0508E5", fontFamily: "Inter_600SemiBold", fontSize: 13 });
      expect(style(`${id}-DURATION-label`)).toMatchObject({ color: "#141414", fontFamily: "Inter_400Regular", fontSize: 13 });
      expect(screen.getByTestId(`${id}-separator-1`)).toBeTruthy();
      expect(StyleSheet.flatten(screen.getByTestId(id).props.style)).not.toHaveProperty("backgroundColor");
      expect(screen.queryByTestId(`${id}-indicator`)).toBeNull();
      expect(screen.getByTestId(`${id}-SESSIONS`).props.accessibilityState).toMatchObject({ selected: true });
    }
    fireEvent.press(screen.getByTestId("program-dashboard-distribution-unit-DURATION"));
    for (const card of ["cumul", "evolution", "distribution"]) {
      expect(screen.getByTestId(`program-dashboard-${card}-unit-DURATION`).props.accessibilityState).toMatchObject({ selected: true });
      expect(style(`program-dashboard-${card}-unit-DURATION-label`)).toMatchObject({ color: "#0508E5" });
    }
    expect(screen.getByTestId("program-dashboard-evolution-title")).toHaveTextContent("Temps cumulé · 2 h 15");
    fireEvent.press(screen.getByTestId("program-dashboard-cumul-unit-SESSIONS"));
    expect(screen.getByTestId("program-dashboard-evolution-title")).toHaveTextContent("Avancement · 3 / 10 séances");
    // Répartition : Catégories | Zones, au même format ; plus d'option Spécialités.
    expect(screen.getByTestId("program-dashboard-distribution-dimension-CATEGORY")).toBeTruthy();
    expect(screen.getByTestId("program-dashboard-distribution-dimension-ZONE")).toBeTruthy();
    expect(screen.queryByTestId("program-dashboard-distribution-dimension-SPECIALTY")).toBeNull();
    expect(screen.queryByText("Spécialités")).toBeNull();
    fireEvent.press(screen.getByTestId("program-dashboard-distribution-dimension-ZONE"));
    expect(style("program-dashboard-distribution-dimension-ZONE-label")).toMatchObject({ color: "#0508E5", fontFamily: "Inter_600SemiBold" });
    expect(screen.getByTestId("program-dashboard-distribution-note")).toHaveTextContent("Séances réalisées par semaine et par zone");
  });

  /**
   * Hermann, 28/12/2026 (second retour) : fonds neutres de Figma, plus les couleurs de phase du programme. [« chaque phase doit avoir
   * la couleur de fond utilisée dans le programme » — remplacé.]
   */
  it("bandes de phase des deux graphiques aux teintes neutres de Figma, phase en cours plus soutenue", async () => {
    await mount();
    const bands = screen.UNSAFE_getAllByType(Rect).filter((rect) => /^program-dashboard-band-\d+$/.test(String(rect.props.testID)));
    const fills = bands.map((band) => String(band.props.fill).toUpperCase());
    expect(fills).toHaveLength(4);
    // « Il faut une différence de ton entre les phases / les cycles » : deux bandes voisines n'ont jamais la même teinte.
    // Teintes de Figma (`16084:30673`, `16084:30675`), alternées.
    expect(fills).toEqual(["#F9FAFC", "#F0F2FA", "#F9FAFC", "#F0F2FA"]);
  });

  /** Hermann, 28/12/2026 : programme en cycles — séparation entre les cycles plutôt qu'entre charge et allègement. */
  it("programme en cycles : une bande par cycle (charge puis allègement), « Cycle n », en cours si l'une de ses phases l'est", () => {
    const band = (from: number, to: number, current = false) => ({ name: "Rééducation", from, to, current });
    const cycles = chartBandsOf([band(0, 3), band(3, 4), band(4, 7, true), band(7, 8)], ["LOAD", "DELOAD", "LOAD", "DELOAD"]);
    expect(cycles.map((c) => [c.name, c.shortName, c.from, c.to, c.current])).toEqual([
      ["Cycle 1", "C1", 0, 4, false],
      ["Cycle 2", "C2", 4, 8, true],
    ]);
    // Sans cycles : bandes de phase inchangées.
    const plain = [band(0, 4), band(4, 8)];
    expect(chartBandsOf(plain, [undefined, undefined])).toBe(plain);
  });

  /** Hermann, 28/12/2026 : « Retire le nom du programme de l'intérieur des graphiques » (phase sans nom propre, P-2). */
  it("bandes : aucun libellé pour une phase qui porte le nom du programme ; les noms de phase saisis restent", async () => {
    const [first, ...rest] = SUMMARIES;
    const named = { ...first!, phases: [{ ...first!.phases[0]!, name: "Rééducation genou droit" }, first!.phases[1]!] };
    await mount(undefined, [named, ...rest]);
    const labels = screen.UNSAFE_getAllByType(SvgText).map((text) => text.props.children);
    expect(labels).not.toContain("Rééducation genou droit");
    expect(labels.filter((label) => label === "Phase 2")).toHaveLength(2);
  });

  it("Synthèse : 3 réalisées · 1 manquée · 10 en fin de programme ; cette semaine 60 min −20 % (sans orange) ; distance 2 km", async () => {
    await mount();
    expect(screen.getByTestId("program-dashboard-counts")).toHaveTextContent("3 réalisées · 1 manquée · 10 en fin de programme");
    expect(screen.getByTestId("program-dashboard-duration-week")).toHaveTextContent("1 h cette semaine −20 %");
    expect(colorsOf(screen.getByTestId("program-dashboard-duration-variation"))).not.toContain(MISSED);
    expect(screen.getByTestId("program-dashboard-distance-value")).toHaveTextContent("2 km");
  });

  it("distance cumulée au dixième de kilomètre (Hermann, 28/12/2026) : 97,455 km → « 97,5 km »", async () => {
    await mount(readsOf([r1, r2], DONE, new Map([["x3", 97_455_000_000]])));
    expect(screen.getByTestId("program-dashboard-distance-value")).toHaveTextContent("97,5 km");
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
    expect(screen.UNSAFE_getByProps({ testID: "program-dashboard-cumul-categories-ring-c1-label" }).props.children).toBe("3");
    expect(screen.getByTestId("program-dashboard-evolution-title")).toHaveTextContent("Avancement · 3 / 10 séances");
    expect(screen.getByTestId("program-dashboard-distribution-note")).toHaveTextContent("Séances réalisées par semaine et par catégorie");
    // Hermann, 28/12/2026 : légende de la Répartition avec les noms seuls, sans totaux.
    expect(screen.getByTestId("program-dashboard-distribution-legend-c1")).toHaveTextContent(/^Mobilité$/);
    // Contrôle Séances | Durée de l'Évolution : le choix vaut pour tout l'écran (DSF § 8). [Pastille à un segment — remplacé, 28/12/2026.]
    fireEvent.press(screen.getByTestId("program-dashboard-evolution-unit-DURATION"));
    expect(screen.UNSAFE_getByProps({ testID: "program-dashboard-cumul-categories-ring-c1-label" }).props.children).toBe("2h15");
    expect(screen.getByTestId("program-dashboard-evolution-title")).toHaveTextContent("Temps cumulé · 2 h 15");
    expect(screen.getByTestId("program-dashboard-distribution-note")).toHaveTextContent("Séances réalisées par semaine et par catégorie, en minutes");
    expect(screen.getByTestId("program-dashboard-distribution-legend-c1")).toHaveTextContent(/^Mobilité$/);
    // DSF § 8 : dernier choix conservé — rouvert, l'écran garde la Durée ; retour aux Séances pour les cas suivants.
    view.unmount();
    await mount();
    expect(screen.getByTestId("program-dashboard-evolution-title")).toHaveTextContent("Temps cumulé · 2 h 15");
    fireEvent.press(screen.getByTestId("program-dashboard-cumul-unit-SESSIONS"));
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
    // Cumul : « (N) » orange à côté du nom de la ligne qui a des manquées, seulement elle.
    expect(screen.getByTestId("program-dashboard-cumul-categories-c1-missed")).toHaveTextContent("(1)");
    expect(colorsOf(screen.getByTestId("program-dashboard-cumul-categories-c1-missed"))).toContain(MISSED);
    expect(screen.queryByTestId("program-dashboard-cumul-categories-c2-missed")).toBeNull();
  });

  /** Hermann, 28/12/2026 : Cumul en anneaux ; « Agrandir » agrandit la carte sur place pour ce graphique, « Réduire » revient. */
  it("Cumul : légende sans valeur, (N) dans les deux modes ; Agrandir puis Réduire, sans modale", async () => {
    await mount();
    expect(screen.getByTestId("program-dashboard-cumul-categories-c1")).toHaveTextContent("Mobilité (1)");
    expect(screen.queryByTestId("program-dashboard-cumul-categories-c1-value")).toBeNull();
    fireEvent.press(screen.getByTestId("program-dashboard-cumul-unit-DURATION"));
    expect(screen.getByTestId("program-dashboard-cumul-categories-c1-missed")).toHaveTextContent("(1)");
    fireEvent.press(screen.getByTestId("program-dashboard-cumul-unit-SESSIONS"));
    fireEvent.press(screen.getByTestId("program-dashboard-cumul-categories-expand"));
    expect(screen.queryByTestId("program-dashboard-cumul-zones")).toBeNull();
    expect(screen.getByTestId("program-dashboard-cumul-categories-c1-value")).toHaveTextContent("· 3");
    expect(screen.getByTestId("program-dashboard-cumul-categories-ring").props.width).toBe(140);
    fireEvent.press(screen.getByTestId("program-dashboard-cumul-categories-collapse"));
    expect(screen.getByTestId("program-dashboard-cumul-zones")).toBeTruthy();
    expect(screen.queryByTestId("program-dashboard-cumul-categories-c1-value")).toBeNull();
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
    // Tuile Programme sur toute la durée du programme : 3 réalisées sur 10.
    expect(screen.getByTestId("program-dashboard-tile-program-value")).toHaveTextContent("30 %");
    expect(screen.getByTestId("program-dashboard-tile-program-note")).toHaveTextContent("3 / 10");
    // Adhérence et Complètes sur toute la durée (Hermann, 28/12/2026) : 3 réalisées sur 3 + 7 manquées ; 2 terminées sur 3.
    expect(screen.getByTestId("program-dashboard-tile-adherence-value")).toHaveTextContent("30 %");
    expect(screen.getByTestId("program-dashboard-tile-adherence-note")).toHaveTextContent("3 / 10");
    expect(screen.getByTestId("program-dashboard-tile-complete-value")).toHaveTextContent("67 %");
    expect(screen.getByTestId("program-dashboard-counts")).toHaveTextContent("3 réalisées · 7 manquées");
    expect(screen.getByTestId("program-dashboard-counts")).not.toHaveTextContent("en fin de programme");
    expect(screen.getByTestId("program-dashboard-duration-value")).toHaveTextContent("2 h 15");
    expect(screen.queryByTestId("program-dashboard-duration-week")).toBeNull();
    expect(screen.queryByTestId("program-dashboard-distance-week")).toBeNull();
    expect(screen.queryByTestId("program-dashboard-evolution-now")).toBeNull();
    // Cumul et Évolution sur toute la durée : Mobilité 3 / 9 (orange : manquées), Renforcement 0 / 1 ; 3 / 10 séances, écart −7.
    expect(screen.UNSAFE_getByProps({ testID: "program-dashboard-cumul-categories-ring-c1-label" }).props.children).toBe("3");
    expect(screen.getByTestId("program-dashboard-cumul-categories-c1-missed")).toHaveTextContent("(6)");
    expect(screen.getByTestId("program-dashboard-cumul-categories-c2-missed")).toHaveTextContent("(1)");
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
