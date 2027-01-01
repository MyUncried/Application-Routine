import { Section } from "@expo/ui/swift-ui";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { ScrollView, StyleSheet } from "react-native";
import { Polyline, Rect, Text as SvgText } from "react-native-svg";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { NO_COMPLETION_DATA } from "@/domain/execution/completionData";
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

const mockIgnoreMissed = jest.fn(async (_slot: unknown) => undefined);
const mockReplanNow = jest.fn(async (_input: unknown) => ({ routineId: "rNow", occurrenceKey: "2030-08-14T12:00", date: "2030-08-14" }));

function fakeService(reads: ProgramDashboardReads, summaries: readonly ProgramSummary[] = SUMMARIES): ProgramService {
  return {
    dashboardReads: async () => reads,
    listSummaries: async () => summaries,
    ignoreMissedSession: mockIgnoreMissed,
    replanMissedNow: mockReplanNow,
    // D-729 : données de l'écran Complètes, lues en arrière-plan.
    completionReads: async () => ({ data: NO_COMPLETION_DATA, actions: [] }),
  } as unknown as ProgramService;
}

/** Même programme, suivi de la douleur actif (D-551). */
const PAIN_SUMMARIES: readonly ProgramSummary[] = SUMMARIES.map((summary) => (summary.program.id === "p1" ? { ...summary, program: { ...summary.program, painTracking: true } } : summary));

const anyNode = { includeHiddenElements: true } as const;
const MISSED = "#E58C26";
/** Hermann, 29/12/2026 (DSF § 9) : textes du manqué en orange foncé ; les barres gardent `MISSED`. */
const MISSED_TEXT = "#B45309";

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

/** Écran Adhérence (Hermann, 01/01/2027 : les séances manquées se traitent dans sa carte Par routine). */
const openAdherence = () => fireEvent.press(screen.getByTestId("program-dashboard-tile-adherence"));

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
/** Texte et couleur d'un texte SVG (react-native-svg : pas de texte hôte). */
const svgText = (testID: string) => screen.UNSAFE_getByProps({ testID }).props as { children: unknown; fill: string };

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
      final: ["Rééducation genou droit", "S2 / 3 · Phase 2/2", "Programme", "30 %", "3 / 10", "2 h 15", "CUMUL À CE JOUR", "PAR ROUTINE", "3 / 9", "ÉVOLUTION GLOBALE", "100%", "RÉPARTITION DANS LE TEMPS"],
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
   * Tuile Douleur (Hermann, 28/12/2026, harmonisation) : moyenne des 8 derniers relevés d'après séance (4, 4, 2, 7, 3, 2 → 3,7) ; flèche :
   * 3 derniers (4,0) contre 3 précédents (3,3) → « ↑ 0,7 pt » en orange. [Moyenne de la semaine en cours — remplacé.]
   */
  it("Douleur : « 3,7 / 10 », « ↑ 0,7 pt » en orange, quatrième tuile ; ↓ en vert ; rien si moins de 2 de chaque côté ; « — / 10 » sans relevé", async () => {
    // Hermann, 28/12/2026 : douleur notée après la séance (comme les colonnes de la carte).
    const pain = (id: string, start: Date, value: number) => ({ executionId: id, startedAt: start.toISOString(), feeling: "GOOD" as const, painAfter: value });
    const reads = (items: ReturnType<typeof pain>[]) => readsOf([r1, r2], DONE, new Map(), [], new Map([["p1", items]]));
    const week = [pain("a1", at(5), 4), pain("a2", at(7), 4), pain("b1", at(12), 2), pain("b2", at(12, 18), 7), pain("b3", at(13, 18), 3), pain("b4", at(14), 2)];
    const { view } = await mount(reads(week), PAIN_SUMMARIES);
    expect(screen.getByTestId("program-dashboard-tiles").children.length).toBe(4);
    expect(screen.getByTestId("program-dashboard-tile-pain-value")).toHaveTextContent("3,7 / 10");
    expect(screen.getByTestId("program-dashboard-tile-pain-note")).toHaveTextContent("↑ 0,7 pt");
    expect(colorsOf(screen.getByTestId("program-dashboard-tile-pain-note"))).toEqual([MISSED_TEXT]);
    view.unmount();

    const down = await mount(reads([pain("a1", at(5), 6), pain("a2", at(6), 6), pain("b1", at(12), 2), pain("b2", at(13), 2)]), PAIN_SUMMARIES);
    expect(screen.getByTestId("program-dashboard-tile-pain-value")).toHaveTextContent("4,0 / 10");
    expect(screen.getByTestId("program-dashboard-tile-pain-note")).toHaveTextContent("↓ 4,0 pt");
    expect(colorsOf(screen.getByTestId("program-dashboard-tile-pain-note"))).toEqual(["#087751"]);
    down.view.unmount();

    const few = await mount(reads([pain("a1", at(6), 3), pain("b1", at(13), 5)]), PAIN_SUMMARIES);
    expect(screen.getByTestId("program-dashboard-tile-pain-value")).toHaveTextContent("4,0 / 10");
    expect(screen.queryByTestId("program-dashboard-tile-pain-note")).toBeNull();
    few.view.unmount();

    await mount(reads([]), PAIN_SUMMARIES);
    expect(screen.getByTestId("program-dashboard-tile-pain-value")).toHaveTextContent("— / 10");
    // Hermann, 28/12/2026 : « ne pas mettre de texte dans ce cas ».
    expect(screen.queryByTestId("program-dashboard-tile-pain-note")).toBeNull();
  });

  it("affichage en un temps avec les quatre tuiles, Douleur comprise", async () => {
    const feedback = { executionId: "b1", startedAt: at(12).toISOString(), feeling: "GOOD" as const, painAfter: 2 };
    const { display } = await mount(readsOf([r1, r2], DONE, new Map(), [], new Map([["p1", [feedback]]])), PAIN_SUMMARIES);
    expectDisplayedInOneStep(display, {
      within: "program-dashboard-content",
      final: ["Programme", "30 %", "Adhérence", "3 / 4", "Complètes", "67 %", "2 / 3", "Douleur", "2,0 / 10", "CUMUL À CE JOUR", "ÉVOLUTION GLOBALE"],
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
    expect(screen.getByTestId("program-dashboard-cumul-c1-value")).toHaveTextContent("2 h 15");
    fireEvent.press(screen.getByTestId("program-dashboard-cumul-unit-SESSIONS"));
    expect(screen.getByTestId("program-dashboard-cumul-c1-value")).toHaveTextContent(/^3$/);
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
    openAdherence();
    const row = screen.getByTestId("program-dashboard-missed-r1-2030-08-09T08:00-sA");
    expect(within(row).getByText("5 jours de retard")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-dashboard-replan-sA"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/planning", params: { sessionId: "sA", programId: "p1", replaces: "r1|2030-08-09T08:00|sA" } });
  });

  it("séance replanifiée réalisée : la ligne du créneau manqué disparaît, 4 réalisées sur 10", async () => {
    await mount(readsOf([r1, r2, r3], [...DONE, { id: "x4", routineId: "r3", key: "2030-08-13T18:00", sessionId: "sA", start: at(13, 18), minutes: 40 }]));
    expect(screen.getByTestId("program-dashboard-counts")).toHaveTextContent("4 réalisées · 10 en fin de programme");
    openAdherence();
    expect(screen.queryByTestId("program-dashboard-missed-r1-2030-08-09T08:00-sA")).toBeNull();
    expect(screen.queryByTestId("program-dashboard-adherence-verdict-link")).toBeNull();
  });

  it("bascule d'unité Séances / Durée commune aux trois cartes (Cumul, Évolution, Répartition)", async () => {
    const { view } = await mount();
    expect(svgText("program-dashboard-cumul-ring-c1-label").children).toBe("3");
    expect(screen.getByTestId("program-dashboard-distribution-note")).toHaveTextContent("Séances réalisées par semaine et par catégorie");
    // Hermann, 28/12/2026 : légende de la Répartition avec les noms seuls, sans totaux.
    expect(screen.getByTestId("program-dashboard-distribution-legend-c1")).toHaveTextContent(/^Mobilité$/);
    // Contrôle Séances | Durée de l'Évolution : le choix vaut pour tout l'écran (DSF § 8). [Pastille à un segment — remplacé, 28/12/2026.]
    fireEvent.press(screen.getByTestId("program-dashboard-evolution-unit-DURATION"));
    expect(svgText("program-dashboard-cumul-ring-c1-label").children).toBe("2h15");
    expect(screen.getByTestId("program-dashboard-distribution-note")).toHaveTextContent("Séances réalisées par semaine et par catégorie, en minutes");
    expect(screen.getByTestId("program-dashboard-distribution-legend-c1")).toHaveTextContent(/^Mobilité$/);
    // DSF § 8 : dernier choix conservé — rouvert, l'écran garde la Durée ; retour aux Séances pour les cas suivants.
    view.unmount();
    await mount();
    expect(screen.getByTestId("program-dashboard-distribution-unit-DURATION").props.accessibilityState).toMatchObject({ selected: true });
    fireEvent.press(screen.getByTestId("program-dashboard-cumul-unit-SESSIONS"));
    expect(screen.getByTestId("program-dashboard-distribution-unit-SESSIONS").props.accessibilityState).toMatchObject({ selected: true });
  });

  it("orange seulement sur le manqué : ligne réalisée sans manquée et barre réalisée jamais orange", async () => {
    await mount();
    expect(colorsOf(screen.getByTestId("program-dashboard-cumul-c2"))).not.toContain(MISSED);
    expect(screen.getAllByTestId("program-dashboard-bar-done").flatMap(colorsOf)).not.toContain(MISSED);
    expect(screen.getAllByTestId("program-dashboard-bar-missed").flatMap(colorsOf)).toContain(MISSED);
    expect(colorsOf(screen.getByTestId("program-dashboard-distribution-chart"))).not.toContain(MISSED);
    // Écart « −3 séances » : il compte des séances encore rattrapables (non manquées) — pas d'orange.
    // Hermann, 28/12/2026 : l'écart passe dans le graphique, en gris, après le dernier point du réalisé.
    expect(svgText("program-dashboard-evolution-gap")).toMatchObject({ children: "−3 séances", fill: "#566173" });
    // Cumul : « (N) » orange à côté du nom de la ligne qui a des manquées, seulement elle.
    expect(screen.getByTestId("program-dashboard-cumul-c1-missed")).toHaveTextContent("(1)");
    expect(colorsOf(screen.getByTestId("program-dashboard-cumul-c1-missed"))).toContain(MISSED_TEXT);
    expect(screen.queryByTestId("program-dashboard-cumul-c2-missed")).toBeNull();
  });

  /** Hermann, 28/12/2026 (corrections consolidées) : un seul anneau ; Catégories | Zones et Séances | Durée sous le titre. */
  it("Cumul : un anneau de 110, légende avec (N) orange et valeur ; Zones : (N) sur les zones de la séance manquée ; sans Agrandir", async () => {
    await mount();
    expect(screen.getByTestId("program-dashboard-cumul-ring").props.width).toBe(110);
    expect(screen.getByTestId("program-dashboard-cumul-c1")).toHaveTextContent("Mobilité (1)3");
    expect(screen.queryByTestId("program-dashboard-cumul-categories-expand")).toBeNull();
    fireEvent.press(screen.getByTestId("program-dashboard-cumul-unit-DURATION"));
    expect(screen.getByTestId("program-dashboard-cumul-c1-missed")).toHaveTextContent("(1)");
    fireEvent.press(screen.getByTestId("program-dashboard-cumul-dimension-ZONE"));
    expect(screen.queryByTestId("program-dashboard-cumul-c1")).toBeNull();
    expect(screen.getByTestId("program-dashboard-cumul-z1-missed")).toHaveTextContent("(1)");
    expect(screen.getByTestId("program-dashboard-cumul-z2-missed")).toHaveTextContent("(1)");
    expect(colorsOf(screen.getByTestId("program-dashboard-cumul-ring"))).not.toContain(MISSED);
    // Dernier choix d'unité conservé (DSF § 8) : retour aux Séances pour les cas suivants.
    fireEvent.press(screen.getByTestId("program-dashboard-cumul-unit-SESSIONS"));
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
      final: ["Rééducation genou droit", "Terminé", "2 h 15", "CUMUL À CE JOUR", "PAR ROUTINE", "3 / 9", "ÉVOLUTION GLOBALE", "RÉPARTITION DANS LE TEMPS"],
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
    expect(svgText("program-dashboard-cumul-ring-c1-label").children).toBe("3");
    expect(screen.getByTestId("program-dashboard-cumul-c1-missed")).toHaveTextContent("(6)");
    expect(screen.getByTestId("program-dashboard-cumul-c2-missed")).toHaveTextContent("(1)");
    expect(svgText("program-dashboard-evolution-gap").children).toBe("−7 séances");
    expect(screen.getAllByTestId("program-dashboard-bar-done").flatMap(colorsOf)).not.toContain(MISSED);
    expect(colorsOf(screen.getByTestId("program-dashboard-distribution-chart"))).not.toContain(MISSED);
  });

  it("séances manquées en lecture (carte Par routine de l'Adhérence) : date du créneau, sans action", async () => {
    await mount();
    openAdherence();
    const row = screen.getByTestId("program-dashboard-missed-r2-2030-08-06T18:00-sB");
    expect(within(row).getByText("mar. 6 août")).toBeTruthy();
    expect(within(row).queryAllByRole("button")).toHaveLength(0);
    expect(within(screen.getByTestId("program-dashboard-missed-r1-2030-08-09T08:00-sA")).getByText("ven. 9 août")).toBeTruthy();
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

/**
 * Écran Adhérence (D-728, DSF § 10 ; Figma `16187:30749`) et compléments de l'écran Programme — demande de Hermann du 29/12/2026. Recette
 * iPhone : appui Adhérence ↔ Programme ; routine à 1 / 3 avec 2 manquées → « Modifier la séance » et « Espacer les séances » ; jour avec 2 manquées → « Déplacer » ;
 * aucune action si tout est ≥ 80 % ; séance rattrapable non comptée ; semaine en cours avec séances restantes en gris.
 */
describe("Tableau de bord — écran Adhérence (Hermann, 29/12/2026)", () => {
  const PENDING = "#D6DBE5";
  /** Mercredi 21 août, midi (semaine 3) : r1 3 / 7 (4 manquées, dont 2 le vendredi), S1 et S2 sous 80 %. */
  const LATER = new Date(2030, 7, 21, 12, 0);

  it("un appui sur Adhérence la sélectionne et remplace le contenu ; ligne du programme et tuiles restent ; un appui sur Programme revient", async () => {
    await mount();
    fireEvent.press(screen.getByTestId("program-dashboard-tile-adherence"));
    expect(screen.getByTestId("program-dashboard-tile-adherence").props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByTestId("program-dashboard-tile-program").props.accessibilityState).toEqual({ selected: false });
    expect(screen.getByTestId("program-dashboard-adherence")).toBeTruthy();
    expect(screen.queryByTestId("program-dashboard-synthesis")).toBeNull();
    expect(screen.getByTestId("program-dashboard-program")).toBeTruthy();
    // Ordre des cartes (Hermann, 29/12/2026, D-728) : Adhérence par semaine, Par jour de la semaine, Par routine ; aucune bascule
    // Séances | Durée. [Par routine, Par jour de la semaine, Adhérence par semaine — remplacé.]
    expect(screen.getAllByTestId(/^program-dashboard-adherence-(routines|weekdays|weeks)$/).map((node) => node.props.testID)).toEqual([
      "program-dashboard-adherence-weeks",
      "program-dashboard-adherence-weekdays",
      "program-dashboard-adherence-routines",
    ]);
    expect(screen.queryByTestId("program-dashboard-evolution-unit-SESSIONS")).toBeNull();
    // Hermann, 31/12/2026 (D-729) : la tuile Complètes ouvre l'écran Complètes (`ProgramDashboardScreen.completes.test.tsx`).
    // [Complètes non touchable (29/12/2026) — remplacé.]
    fireEvent.press(screen.getByTestId("program-dashboard-tile-program"));
    expect(screen.getByTestId("program-dashboard-synthesis")).toBeTruthy();
    expect(screen.queryByTestId("program-dashboard-adherence")).toBeNull();
  });

  it("aucune action quand rien n'atteint les seuils ; la séance rattrapable n'est pas comptée ; semaine en cours : restantes en gris", async () => {
    await mount();
    fireEvent.press(screen.getByTestId("program-dashboard-tile-adherence"));
    // r1 : 3 / 4 (le créneau du 14, rattrapable, n'est pas compté) — 75 % en orange foncé, 1 seule manquée : pas d'action.
    const row = screen.getByTestId("program-dashboard-adherence-routine-r1");
    expect(row).toHaveTextContent("Mobilité(3/4)75 %");
    expect(colorsOf(screen.getByTestId("program-dashboard-adherence-routine-r1-rate"))).toEqual([MISSED_TEXT]);
    expect(screen.queryByTestId("program-dashboard-adherence-routine-action")).toBeNull();
    expect(screen.queryByTestId("program-dashboard-adherence-weekday-action")).toBeNull();
    expect(screen.queryByTestId("program-dashboard-adherence-week-action")).toBeNull();
    // Jours : lundi 100 %, mardi sans séance échue « — », vendredi 0 %.
    expect(screen.getByTestId("program-dashboard-adherence-day-1-rate")).toHaveTextContent("100 %");
    expect(screen.getByTestId("program-dashboard-adherence-day-2-rate")).toHaveTextContent("—");
    expect(screen.getByTestId("program-dashboard-adherence-day-5-rate")).toHaveTextContent("0 %");
    // Semaine en cours (S2) : 1 réalisée, 2 restantes en gris ; S3 à venir : vide.
    expect(screen.UNSAFE_getByProps({ testID: "program-dashboard-adherence-week-2-pending" }).props.fill).toBe(PENDING);
    expect(screen.UNSAFE_getByProps({ testID: "program-dashboard-adherence-week-2-done" }).props.fill).toBe("#0508E5");
    expect(screen.queryByTestId("program-dashboard-adherence-week-3-pending")).toBeNull();
    expect(screen.getByTestId("program-dashboard-adherence-weeks-note")).toHaveTextContent("Séances réalisées, manquées et à venir, sur les séances prévues de la semaine");
  });

  it("actions : « Modifier la séance » et « Espacer les séances », « Déplacer les séances du vendredi », « Alléger le programme » ouvrent leur écran", async () => {
    jest.setSystemTime(LATER);
    await mount(readsOf([r1, r2], DONE));
    fireEvent.press(screen.getByTestId("program-dashboard-tile-adherence"));
    // Hermann, 29/12/2026 (D-728) : chaque carte garde son pied d'action.
    expect(within(screen.getByTestId("program-dashboard-adherence-weeks")).getByTestId("program-dashboard-adherence-week-action")).toBeTruthy();
    expect(within(screen.getByTestId("program-dashboard-adherence-weekdays")).getByTestId("program-dashboard-adherence-weekday-action")).toBeTruthy();
    expect(within(screen.getByTestId("program-dashboard-adherence-routines")).getByTestId("program-dashboard-adherence-routine-action")).toBeTruthy();
    expect(screen.getByTestId("program-dashboard-adherence-routine-r1")).toHaveTextContent("Mobilité(3/7)43 %");
    expect(screen.getByTestId("program-dashboard-adherence-routine-action")).toHaveTextContent("Mobilité n’est suivie qu’à 43 %.Modifier la séance →Espacer les séances →");
    expect(StyleSheet.flatten(screen.getByTestId("program-dashboard-adherence-routine-action").props.style)).toMatchObject({ backgroundColor: "#F4F3FF" });
    // Hermann, 29/12/2026 (D-728) : composition de la séance de la routine ; planification avec la ligne Répétition dépliée.
    fireEvent.press(screen.getByTestId("program-dashboard-adherence-routine-action-session"));
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/composition", params: { sessionId: "sA", presentation: "modal" } });
    fireEvent.press(screen.getByTestId("program-dashboard-adherence-routine-action-space"));
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/planning", params: { routineId: "r1", open: "repetition" } });
    expect(screen.getByTestId("program-dashboard-adherence-weekday-action")).toHaveTextContent("Vendredi à 0 % : Mobilité souvent manquée.Déplacer les séances du vendredi →");
    fireEvent.press(screen.getByTestId("program-dashboard-adherence-weekday-action-link"));
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/planning", params: { routineId: "r1" } });
    expect(screen.getByTestId("program-dashboard-adherence-week-action")).toHaveTextContent("L’adhérence baisse depuis 2 semaines.Alléger le programme →");
    fireEvent.press(screen.getByTestId("program-dashboard-adherence-week-action-link"));
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/program-sheet", params: { programId: "p1" } });
    // Revue du 01/01/2027 (Hermann, DSF § 10) : ligne de routine de lecture, sans chevron ni navigation. [Toute la ligne ouvrait sa
    // planification — remplacé.]
    const routineRow = screen.getByTestId("program-dashboard-adherence-routine-r1");
    expect(routineRow.props.accessibilityRole).toBeUndefined();
    expect(routineRow.props.onPress).toBeUndefined();
    expect(within(routineRow).queryAllByRole("button")).toHaveLength(0);
  });

  it("routines à 100 % regroupées sur une ligne repliable, dépliée d'office si toutes le sont", async () => {
    const all = [5, 7, 9, 12].map((day) => ({ id: `d${day}`, routineId: "r1", key: `2030-08-${String(day).padStart(2, "0")}T08:00`, sessionId: "sA", start: at(day), minutes: 30 }));
    await mount(readsOf([r1, r2], all));
    fireEvent.press(screen.getByTestId("program-dashboard-tile-adherence"));
    expect(screen.getByTestId("program-dashboard-adherence-full-toggle")).toHaveTextContent("1 routine suivie à 100 %");
    expect(screen.getByTestId("program-dashboard-adherence-full-toggle").props.accessibilityState).toMatchObject({ expanded: true });
    expect(screen.getByTestId("program-dashboard-adherence-routine-r1")).toHaveTextContent("Mobilité(4/4)100 %");
    fireEvent.press(screen.getByTestId("program-dashboard-adherence-full-toggle"));
    expect(screen.queryByTestId("program-dashboard-adherence-routine-r1")).toBeNull();
    expect(screen.queryByTestId("program-dashboard-adherence-routine-action")).toBeNull();
  });
});

describe("Tableau de bord — écran Programme, compléments du 29/12/2026", () => {
  it("« Ignorer » à gauche de « Replanifier » : la séance quitte la liste, reste comptée comme manquée, et l'ignorance est enregistrée", async () => {
    mockIgnoreMissed.mockClear();
    await mount();
    openAdherence();
    const row = screen.getByTestId("program-dashboard-missed-r1-2030-08-09T08:00-sA");
    // Hermann, 01/01/2027 : « Ignorer » (gris), « Replanifier », « Faire maintenant » (12 Semi Bold, bleu).
    const actions = within(row).getAllByRole("button").map((button) => button.props.testID);
    expect(actions).toEqual(["program-dashboard-ignore-sA", "program-dashboard-replan-sA", "program-dashboard-do-now-sA"]);
    expect(StyleSheet.flatten(within(row).getByText("Ignorer").props.style)).toMatchObject({ fontSize: 12, color: "#949EAD" });
    expect(StyleSheet.flatten(within(row).getByText("Faire maintenant").props.style)).toMatchObject({ fontSize: 12, fontWeight: "600", color: "#0508E5" });
    expect(colorsOf(within(row).getByText("5 jours de retard"))).toEqual([MISSED_TEXT]);
    fireEvent.press(screen.getByTestId("program-dashboard-ignore-sA"));
    expect(mockIgnoreMissed).toHaveBeenCalledWith({ routineId: "r1", occurrenceKey: "2030-08-09T08:00", sessionId: "sA" });
    expect(screen.queryByTestId("program-dashboard-missed-r1-2030-08-09T08:00-sA")).toBeNull();
    // « Ignorer » = toujours comptée comme manquée : la ligne de la routine garde son taux.
    expect(screen.getByTestId("program-dashboard-adherence-routine-r1")).toHaveTextContent("Mobilité(3/4)75 %");
    fireEvent.press(screen.getByTestId("program-dashboard-tile-program"));
    // Toujours manquée : Synthèse et tuile Adhérence inchangées.
    expect(screen.getByTestId("program-dashboard-counts")).toHaveTextContent("3 réalisées · 1 manquée · 10 en fin de programme");
    expect(screen.getByTestId("program-dashboard-tile-adherence-value")).toHaveTextContent("75 %");
    expect(screen.getByTestId("program-dashboard-tile-adherence-note")).toHaveTextContent("3 / 4");
  });

  it("séance déjà ignorée (lue avec le reste) : absente de la liste à la réouverture", async () => {
    await mount({ ...readsOf([r1, r2], DONE), ignoredMissed: new Set(["r1|2030-08-09T08:00|sA"]) });
    openAdherence();
    expect(screen.queryByTestId("program-dashboard-missed-r1-2030-08-09T08:00-sA")).toBeNull();
    expect(screen.getByTestId("program-dashboard-adherence-routine-r1")).toBeTruthy();
    expect(screen.getByTestId("program-dashboard-tile-adherence-value")).toHaveTextContent("75 %");
    expect(screen.getByTestId("program-dashboard-tile-adherence-note")).toHaveTextContent("3 / 4");
  });

  it("Évolution : mot « prévu » (gris 9) au bout de la ligne pointillée ; textes orange en orange foncé", async () => {
    await mount();
    expect(svgText("program-dashboard-evolution-planned-label")).toMatchObject({ children: "prévu", fill: "#566173" });
    expect(screen.UNSAFE_getByProps({ testID: "program-dashboard-evolution-planned-label" }).props.fontSize).toBe(9);
    expect(colorsOf(screen.getByTestId("program-dashboard-counts"))).toContain(MISSED_TEXT);
    expect(colorsOf(screen.getByTestId("program-dashboard-counts"))).not.toContain(MISSED);
  });
});

/**
 * Hermann, 01/01/2027 (D-721, DSF § 5) : « Carte Séances manquées, créneau déjà replanifié mais pas encore réalisé : « N jours de retard »
 * est remplacé par « Replanifiée · jeu. 7 janv. » ; « Ignorer » est retiré ; « Replanifier » devient « Modifier ». On ne peut plus créer
 * de doublon. […] Si la séance replanifiée est à son tour manquée, la ligne revient en retard et « Replanifier » modifie cette même
 * séance. » « « Modifier » ouvre la fenêtre Planifier de la routine d'origine. »
 */
describe("Tableau de bord — séances manquées replanifiées (01/01/2027)", () => {
  it("créneau replanifié, séance à venir : « Replanifiée · ven. 16 août », sans « Ignorer », « Modifier » ouvre la routine d'origine", async () => {
    mockPush.mockClear();
    await mount(readsOf([r1, r2, { ...r3, startDate: "2030-08-16" }], DONE));
    openAdherence();
    const row = screen.getByTestId("program-dashboard-missed-r1-2030-08-09T08:00-sA");
    expect(within(row).getByText("Replanifiée · ven. 16 août")).toBeTruthy();
    expect(within(row).queryByText("5 jours de retard")).toBeNull();
    expect(within(row).getAllByRole("button").map((button) => button.props.testID)).toEqual(["program-dashboard-replan-sA"]);
    expect(within(row).getByText("Modifier")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-dashboard-replan-sA"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/planning", params: { routineId: "r1" } });
  });

  it("séance replanifiée à son tour manquée : la ligne revient en retard, « Replanifier » modifie cette même séance (routine d'origine)", async () => {
    mockPush.mockClear();
    await mount(readsOf([r1, r2, { ...r3, startDate: "2030-08-02" }], DONE));
    openAdherence();
    const row = screen.getByTestId("program-dashboard-missed-r1-2030-08-09T08:00-sA");
    expect(within(row).getByText("5 jours de retard")).toBeTruthy();
    expect(within(row).getByText("Replanifier")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-dashboard-replan-sA"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/planning", params: { routineId: "r1" } });
    // « Faire maintenant » déplace cette même séance replanifiée à maintenant (aucune autre créée).
    mockReplanNow.mockClear();
    fireEvent.press(screen.getByTestId("program-dashboard-do-now-sA"));
    expect(mockReplanNow).toHaveBeenCalledWith(expect.objectContaining({ replacementRoutineId: "r3" }));
  });
});

/**
 * Séances manquées déplacées dans l'écran Adhérence — demande de Hermann du 01/01/2027 (D-721, D-728, DSF § 5 et § 10 ; Figma
 * « Programme · Suivi — Adhérence (proposition) » et « — Programme (proposition) »).
 */
describe("Séances manquées dans l'écran Adhérence ; Par routine en lecture seule dans l'écran Programme (01/01/2027)", () => {
  it("écran Programme : plus de carte des manquées ; Par routine sous Cumul, « réalisées / planifiées », barre, aucune action ; routines terminées repliées", async () => {
    // r2 : sa seule séance (mardi 6) réalisée.
    await mount(readsOf([r1, r2], [...DONE, { id: "x9", routineId: "r2", key: "2030-08-06T18:00", sessionId: "sB", start: at(6, 18), minutes: 30 }]));
    expect(screen.queryByTestId("program-dashboard-missed")).toBeNull();
    expect(screen.queryByText("Replanifier")).toBeNull();
    expect(screen.queryByText("Faire maintenant")).toBeNull();
    const ids = screen.getAllByTestId(/^program-dashboard-(cumul|routines|evolution)$/).map((node) => node.props.testID);
    expect(ids).toEqual(["program-dashboard-cumul", "program-dashboard-routines", "program-dashboard-evolution"]);
    const card = screen.getByTestId("program-dashboard-routines");
    expect(within(card).getByText("PAR ROUTINE")).toBeTruthy();
    // r1 : 9 prévues, 3 réalisées, 1 manquée, 5 à venir (le 14, rattrapable, compris).
    expect(screen.getByTestId("program-dashboard-routines-r1-ratio")).toHaveTextContent("3 / 9");
    expect(StyleSheet.flatten(screen.getByTestId("program-dashboard-routines-r1-done").props.style)).toMatchObject({ width: `${(3 / 9) * 100}%`, backgroundColor: "#0508E5" });
    expect(StyleSheet.flatten(screen.getByTestId("program-dashboard-routines-r1-missed").props.style)).toMatchObject({ width: `${(1 / 9) * 100}%`, backgroundColor: MISSED });
    expect(within(card).getAllByRole("button").map((button) => button.props.testID)).toEqual(["program-dashboard-routines-finished-toggle"]);
    expect(within(card).queryByText(/%/)).toBeNull();
    // r2 : sa seule séance est passée et réalisée — « 1 routine terminée ⌄ », repliée, dépliée sur place.
    expect(screen.getByTestId("program-dashboard-routines-finished-toggle")).toHaveTextContent("1 routine terminée");
    expect(screen.queryByTestId("program-dashboard-routines-r2")).toBeNull();
    fireEvent.press(screen.getByTestId("program-dashboard-routines-finished-toggle"));
    expect(screen.getByTestId("program-dashboard-routines-r2-ratio")).toHaveTextContent("1 / 1");
    expect(within(card).getByText("Séances réalisées, manquées et à venir, sur tout le programme")).toBeTruthy();
  });

  it("Adhérence : verdict en tête ; lien « 1 séance manquée à traiter → » ; créneau sous sa routine, en retrait de 12", async () => {
    await mount();
    openAdherence();
    const ids = screen.getAllByTestId(/^program-dashboard-adherence-(verdict|routines|weekdays|weeks)$/).map((node) => node.props.testID);
    expect(ids).toEqual(["program-dashboard-adherence-verdict", "program-dashboard-adherence-weeks", "program-dashboard-adherence-weekdays", "program-dashboard-adherence-routines"]);
    // r1 75 % et vendredi 0 %, une seule manquée : aucune règle déclenchée.
    expect(screen.getByTestId("program-dashboard-adherence-verdict-text")).toHaveTextContent("Rien à corriger : Mobilité est à 75 % et le vendredi à 0 %, mais pour une seule séance manquée.");
    expect(screen.getByTestId("program-dashboard-adherence-verdict-link")).toHaveTextContent("1 séance manquée à traiter →");
    const routines = screen.getByTestId("program-dashboard-adherence-routines");
    const row = within(routines).getByTestId("program-dashboard-missed-r1-2030-08-09T08:00-sA");
    expect(within(row).getByText("ven. 9 août")).toBeTruthy();
    expect(StyleSheet.flatten(within(row).getByText("ven. 9 août").props.style)).toMatchObject({ fontSize: 12 });
    expect(StyleSheet.flatten(within(row).getByText("5 jours de retard").props.style)).toMatchObject({ fontSize: 11, color: MISSED_TEXT });
    expect(StyleSheet.flatten(within(routines).getByTestId("program-dashboard-adherence-slots-r1").props.style)).toMatchObject({ marginLeft: 12 });
  });

  it("verdict « À corriger » : constat et cartes concernées ; lien du nombre de manquées ni ignorées ni replanifiées", async () => {
    jest.setSystemTime(new Date(2030, 7, 21, 12, 0));
    await mount(readsOf([r1, r2, { ...r3, startDate: "2030-08-23" }], DONE));
    openAdherence();
    expect(screen.getByTestId("program-dashboard-adherence-verdict-text")).toHaveTextContent(
      "À corriger : Mobilité n’est suivie qu’à 43 %, surtout le vendredi. L’adhérence baisse depuis 2 semaines. Voir Adhérence par semaine, Par jour de la semaine et Par routine.",
    );
    // 5 manquées (Renfo le 6 ; Mobilité les 9, 14, 16, 19), dont celle du 9 replanifiée (à venir) : 4 à traiter.
    expect(screen.getByTestId("program-dashboard-adherence-verdict-link")).toHaveTextContent("4 séances manquées à traiter →");
    // La plus en retard en premier, sous sa routine.
    const routines = screen.getByTestId("program-dashboard-adherence-routines");
    expect(within(routines).getAllByTestId(/^program-dashboard-missed-r1-/).map((node) => node.props.testID)).toEqual([
      "program-dashboard-missed-r1-2030-08-09T08:00-sA",
      "program-dashboard-missed-r1-2030-08-14T08:00-sA",
      "program-dashboard-missed-r1-2030-08-16T08:00-sA",
      "program-dashboard-missed-r1-2030-08-19T08:00-sA",
    ]);
    expect(within(routines).getByTestId("program-dashboard-missed-r2-2030-08-06T18:00-sB")).toBeTruthy();
  });

  it("le lien du verdict fait défiler l'écran jusqu'à la carte Par routine", async () => {
    await mount();
    openAdherence();
    const scroll = screen.UNSAFE_getByType(ScrollView);
    const scrollTo = jest.fn();
    (scroll.instance as { scrollTo: unknown }).scrollTo = scrollTo;
    fireEvent(screen.getByTestId("program-dashboard-adherence"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 378, height: 1200 } } });
    fireEvent(screen.getByTestId("program-dashboard-adherence-routines"), "layout", { nativeEvent: { layout: { x: 0, y: 640, width: 378, height: 300 } } });
    fireEvent.press(screen.getByTestId("program-dashboard-adherence-verdict-link"));
    expect(scrollTo).toHaveBeenCalledWith({ y: 640, animated: true });
  });

  it("« Faire maintenant » : séance enregistrée comme replanifiée aujourd'hui, liée au créneau, puis lancée rattachée à ce créneau", async () => {
    mockReplanNow.mockClear();
    mockPush.mockClear();
    await mount();
    openAdherence();
    fireEvent.press(screen.getByTestId("program-dashboard-do-now-sA"));
    await tick();
    expect(mockReplanNow).toHaveBeenCalledWith({
      slot: { routineId: "r1", occurrenceKey: "2030-08-09T08:00", sessionId: "sA" },
      programId: "p1",
      name: "Mobilité genou",
      replacementRoutineId: null,
    });
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/execution", params: { sessionId: "sA", routineId: "rNow", occurrence: "2030-08-14T12:00", occurrenceDate: "2030-08-14" } });
  });

  it("créneau replanifié non réalisé : « Replanifiée · <date> » gris et « Modifier » seul", async () => {
    await mount(readsOf([r1, r2, { ...r3, startDate: "2030-08-16" }], DONE));
    openAdherence();
    const row = screen.getByTestId("program-dashboard-missed-r1-2030-08-09T08:00-sA");
    expect(StyleSheet.flatten(within(row).getByText("Replanifiée · ven. 16 août").props.style)).toMatchObject({ fontSize: 11, color: "#566173" });
    expect(within(row).getAllByRole("button").map((button) => button.props.testID)).toEqual(["program-dashboard-replan-sA"]);
    expect(screen.queryByTestId("program-dashboard-adherence-verdict-link")).toBeNull();
  });
});
