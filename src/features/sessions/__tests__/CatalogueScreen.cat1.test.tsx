import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { StyleSheet, View, type ViewStyle } from "react-native";
import * as Reanimated from "react-native-reanimated";

import type { Movement } from "@/domain/activities/Movement";
import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { Activity } from "@/domain/sessions/Session";
import type { CatalogueSessionRecord } from "@/domain/sessions/SessionRepository";
import { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { PendingFilterSheet } from "@/features/activities/FilterSheetRoute";
import { releaseFilterSheet } from "@/features/activities/filterSheetRelay";
import { CatalogueScreen } from "@/features/sessions/CatalogueScreen";
import type { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteBodyZoneRepository } from "@/infrastructure/database/repositories/SqliteBodyZoneRepository";
import { SqliteCategoryRepository } from "@/infrastructure/database/repositories/SqliteCategoryRepository";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { MASK, PILLS_FRAME_START, veilPath } from "@/shared/ui/CatalogueDimensionFilters";
import { catalogueColors } from "@/shared/ui/catalogueContext";
import { MOTION_FADE_MS } from "@/shared/ui/motion";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { colors, dimensions, layout } from "@/shared/ui/tokens";

/**
 * PRE-9 CAT.1 (spécification « Zones de contexte des Catalogues » du 30/10/2026 ; CE-CAT-CTX-01 ;
 * Figma `10266:20575`, `10465:23141`, `10495:24099`, `1992:9910`, `4549:6742`) — zones de contexte
 * dans l'écran : géométrie de la bande, ligne « Tous (N) · Familles (N) · catégories » des Mouvements (nouvelle
 * présentation du 23/12/2026 ; compteurs « N familles · N mouvements » — remplacés sur cet écran), étiquettes des Séances (24/12/2026),
 * recherche combinée, données réelles (Mouvements sur une base SQLite réelle).
 * [Lignes « Tous / Familles / catégories » et étiquettes des Séances — remplacées le 27/12/2026 par les pastilles de dimension
 * (D-722, D-723), testées ci-dessous.]
 */

jest.mock("@/infrastructure/media/VideoPoster", () => ({ generateVideoPoster: jest.fn(async () => null) }));

const focusEffectHarness: { effect: (() => (() => void) | void) | null } = { effect: null };
const mockPush = jest.fn();
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return {
    ...actual,
    useFocusEffect: (effect: () => (() => void) | void) => {
      focusEffectHarness.effect = effect;
    },
    useRouter: () => ({ push: mockPush, setParams: jest.fn() }),
    useLocalSearchParams: () => ({}),
  };
});

const NOW = "2026-10-30T09:00:00.000Z";
let database: NodeSqliteDatabase;
let sequence = 0;
const movements = () => new SqliteMovementRepository(database, () => `grp-${++sequence}`, () => NOW);
const activityService = () =>
  new ActivityDefinitionService(
    new SqliteCategoryRepository(database),
    new SqliteBodyZoneRepository(database),
    undefined,
    undefined,
    movements(),
  );

const movement = (id: string, name: string): Movement => ({
  id,
  name,
  description: null,
  media: [],
  categoryId: "cardio",
  bodyZoneIds: ["cuisses"],
  phases: [],
  nextPhaseId: 1,
  aliases: [],
  levelGroup: null,
});

/** Famille Squats assistés (1) / Squats (2) / Squats sautés (3) ; Fentes avant et Gainage indépendants. */
async function seedMovements() {
  const repository = movements();
  await repository.create(movement("squat", "Squats"));
  await repository.create(movement("fentes", "Fentes avant"));
  await repository.create(movement("gainage", "Gainage"));
  await repository.createVariant(movement("assist", "Squats assistés"), "squat", "BEFORE_ORIGIN");
  await repository.createVariant(movement("jump", "Squats sautés"), "squat", "AFTER_ORIGIN");
}

const exercise = (): Activity => ({
  id: `ex-${++sequence}`,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  position: 0,
  name: "Ex",
  executionParameters: durationParameters(30),
  postActivityRecoverySeconds: null,
  instruction: null,
  bodyZoneIds: [],
  categoryId: null,
  media: [],
});

const record = (id: string, name: string, count: number, status: "ACTIVE" | "ARCHIVED" = "ACTIVE"): CatalogueSessionRecord => ({
  id,
  name,
  color: "#3B82F6",
  labelId: null,
  status,
  archivedAt: null,
  updatedAt: "2026-10-30T08:00:00.000Z",
  structure: { elements: Array.from({ length: count }, () => ({ kind: "EXERCISE" as const, exercise: exercise() })), stopPoints: [] },
});

const SESSIONS = [
  record("genou", "Renforcement du genou", 5),
  record("emom", "EMOM du matin", 1),
  record("tabata", "Tabata gainage", 1),
  record("mobilite", "Mobilité du matin", 3, "ARCHIVED"),
  record("etirements", "Étirements après course", 1, "ARCHIVED"),
];

const referentials = {
  listCategories: jest.fn(async () => []),
  listBodyZones: jest.fn(async () => []),
  listLabels: jest.fn(async () => []),
} as unknown as ReferentialService;

function renderScreen(sessions: readonly CatalogueSessionRecord[] = SESSIONS, extra: Partial<Record<keyof SessionService, unknown>> = {}) {
  const service = { listCatalogueSessions: jest.fn(async () => sessions), ...extra } as unknown as SessionService;
  releaseFilterSheet();
  render(
    <TestSafeAreaProvider>
      <SessionServiceContext.Provider value={service}>
        <ReferentialServiceContext.Provider value={referentials}>
          <ActivityDefinitionServiceContext.Provider value={activityService()}>
            <CatalogueScreen />
            {/* Demande de Hermann du 04/11/2026 (« Afficher en mode modale iOS […] Filtres ») : la feuille de filtres est
                la route `catalogue-filters` ; son contenu est rendu ici, comme la route le rendrait au-dessus. */}
            <PendingFilterSheet onLeave={() => releaseFilterSheet()} />
          </ActivityDefinitionServiceContext.Provider>
        </ReferentialServiceContext.Provider>
      </SessionServiceContext.Provider>
    </TestSafeAreaProvider>,
  );
}

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

async function focus() {
  await act(async () => {
    focusEffectHarness.effect?.();
  });
  await settle();
}

/**
 * Refonte du 27/12/2026 (un seul composant pour le panneau) : la fenêtre s'ouvre sur la mesure de la rangée (`measureInWindow`) et la
 * mise en page des pastilles. Mesures simulées : rangée en (16, 200), pastille d'une carte en (250, 300, 110 × 22) ; pastilles de 80,
 * écart 6, à leur place de repos (36 dans la bande défilante), sauf mise en page imposée par le test (`layoutPill`).
 */
const ROW_ORIGIN = { x: 16, y: 200 };
const laidOut = new Set<string>();
function layoutPill(slot: string, x: number, width: number) {
  laidOut.add(slot);
  fireEvent(screen.getByTestId(slot), "layout", { nativeEvent: { layout: { x, y: 0, width, height: 34 } } });
}
function layoutPills() {
  for (const prefix of ["session-dimension-filters", "movement-dimension-filters"]) {
    const slots = screen.queryAllByTestId(new RegExp(`^${prefix}-pill-[a-zA-Z]+-slot$`)).map((node) => node.props.testID as string);
    slots.forEach((slot, index) => {
      if (!laidOut.has(slot)) layoutPill(slot, 36 + index * 86, 80);
    });
  }
}
beforeEach(() => {
  laidOut.clear();
  jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation(function (this: { props: { testID?: string } }, ...args: unknown[]) {
    const callback = args[0] as (x: number, y: number, width: number, height: number) => void;
    const id = this.props.testID ?? "";
    if (/-dimension-filters$/.test(id)) callback(ROW_ORIGIN.x, ROW_ORIGIN.y, 343, 44);
    else if (/^session-card-.+-specialty$/.test(id)) callback(250, 300, 110, 22);
    else callback(0, 0, 0, 0);
  });
});
afterEach(() => {
  jest.restoreAllMocks();
});

const press = async (testID: string) => {
  await act(async () => {
    layoutPills();
  });
  await act(async () => {
    fireEvent.press(screen.getByTestId(testID));
  });
  await settle();
};

/** Hors du menu ancré : zone extérieure masquée à l'accessibilité (`accessibilityViewIsModal` du panneau). */
const pressOutside = async (testID: string) => {
  await act(async () => {
    fireEvent.press(screen.getByTestId(testID, { includeHiddenElements: true }));
  });
  await settle();
};

/**
 * Hermann, 27/12/2026 : « la fenêtre des filtres doit apparaître et disparaître en fondu ». Fermeture : le menu reste affiché, sans
 * toucher, le temps du fondu (`MOTION_FADE_MS`), puis il est retiré.
 */
const expectClosed = async (testID: string) => {
  // Fondu enchaîné (27/12/2026) : tous les panneaux encore montés sont en sortie.
  for (const layer of screen.getAllByTestId("catalogue-dimension-panel-content", { includeHiddenElements: true })) expect(layer.props.pointerEvents).toBe("none");
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, MOTION_FADE_MS + 20));
  });
  expect(screen.queryByTestId(testID, { includeHiddenElements: true })).toBeNull();
};

/** Couches voilées de tout l'arbre : toute forme ou vue peinte de la couleur du voile (une seule attendue, `veilPath`). */
const veilShapes = () =>
  screen.UNSAFE_root.findAll(
    (node) =>
      typeof node.type !== "string" &&
      ((node.props as { fill?: unknown }).fill === "rgba(0, 0, 0, 0.27)" || StyleSheet.flatten((node.props as { style?: ViewStyle }).style)?.backgroundColor === "rgba(0, 0, 0, 0.27)"),
    { deep: true },
  ).filter((node, index, all) => all.findIndex((other) => other.props === node.props) === index);
/** Forme du voile (simulacre : propriétés animées calculées au rendu, défilement 0). */
const veilShape = () => {
  const node = screen.UNSAFE_root.find((candidate) => (candidate.props as { testID?: string; animatedProps?: unknown }).testID === "catalogue-dimension-panel-veil-shape" && (candidate.props as { animatedProps?: unknown }).animatedProps !== undefined);
  return { d: (node.props as { animatedProps: { d: string } }).animatedProps.d, fillRule: (node.props as { fillRule: string }).fillRule };
};
const sessionsShown = () =>
  screen.queryAllByTestId(/^catalogue-session-item-(?!.*-content$)/).map((node) => (node.props.testID as string).replace("catalogue-session-item-", ""));
const movementsShown = () => screen.queryAllByTestId(/^movement-card-name-/).map((node) => node.props.children as string);
const text = (testID: string) => screen.getByTestId(testID).props.children as string;

beforeEach(async () => {
  mockPush.mockClear();
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
});

afterEach(() => {
  database.close();
});

// D-723 (DSF « Carte de séance du catalogue — révision » § 2, demande de Hermann du 27/12/2026) : ligne 1 = recherche « Rechercher
// (N séances)… » et Tri ; ligne 2 = bouton rond du filtre global puis les pastilles Spécialité, Catégorie, Zones, Format, Matériel.
// [Présentation du 24/12/2026 : « Toutes (N) », étiquettes de nombre et de format, Filtre sur la ligne 1 — remplacée ; ses cas de test
// sont remplacés par ceux-ci.]
describe("Catalogue des Séances — pastilles de filtre (D-723, 27/12/2026)", () => {
  const pillLabel = (key: string) => text(`session-dimension-filters-pill-${key}-label`);
  const formatted = (id: string, count: number, key: "TABATA" | "AMRAP"): CatalogueSessionRecord => ({
    ...record(id, id, 0),
    structure: {
      elements: [{ kind: "CIRCUIT", circuit: { id: `c-${id}`, repeatCount: 1, nature: "TOURS", format: { key, settings: {} }, exercises: Array.from({ length: count }, exercise) } }],
      stopPoints: [],
    } as unknown as CatalogueSessionRecord["structure"],
  });
  const option = (id: string) => screen.getByTestId(`session-dimension-menu-option-${id}`);
  const optionLabel = (id: string) => text(`session-dimension-menu-option-${id}-label`);

  it("géométrie : recherche et Tri sur la ligne 1 ; bouton rond puis cinq pastilles sur la ligne 2 ; plus de « Toutes » ni d'étiquettes", async () => {
    renderScreen();
    await focus();
    expect(StyleSheet.flatten(screen.getByTestId("screen-context-band").props.style)).toMatchObject({ height: 115, paddingHorizontal: 16 });
    const line1 = screen.getByTestId("session-catalogue-context-line1");
    expect(within(line1).getByTestId("session-catalogue-search")).toBeTruthy();
    expect(within(line1).getByTestId("catalogue-sort-action")).toBeTruthy();
    expect(within(line1).queryByTestId("catalogue-filter-action")).toBeNull();
    // N = total de la liste (Actives par défaut).
    expect(screen.getByTestId("session-catalogue-search").props.placeholder).toBe("Rechercher (3 séances)…");
    const row = screen.getByTestId("session-dimension-filters");
    expect(within(row).getByTestId("catalogue-filter-action")).toBeTruthy();
    const pills = within(row).queryAllByTestId(/^session-dimension-filters-pill-[a-zA-Z]+$/).map((node) => (node.props.testID as string).replace("session-dimension-filters-pill-", ""));
    // Hermann, 27/12/2026 : « ordre des pastilles : séances : format, spécialités, catégories, zones, matériel ».
    expect(pills).toEqual(["formats", "specialties", "categories", "bodyZones", "equipment"]);
    expect(StyleSheet.flatten(screen.getByTestId("session-dimension-filters-pill-formats").props.style)).toMatchObject({ height: 34, borderRadius: 15 });
    expect(["formats", "specialties", "categories", "bodyZones", "equipment"].map(pillLabel)).toEqual(["Format", "Spécialité", "Catégorie", "Zones", "Matériel"]);
    expect(screen.queryByTestId("session-catalogue-chip-all")).toBeNull();
  });

  it("Format : 11 formats et Libre, « Nom · N » ; OU dans la dimension ; puce à 0 grisée, non sélectionnable ; pied et « Effacer (N) »", async () => {
    renderScreen([formatted("a", 3, "AMRAP"), formatted("t1", 1, "TABATA"), formatted("t3", 3, "TABATA"), record("libre", "Libre", 3)]);
    await focus();
    await press("session-dimension-filters-pill-formats-open");
    const options = screen.queryAllByTestId(/^session-dimension-menu-option-[A-Z_0-9]+$/).map((node) => (node.props.testID as string).replace("session-dimension-menu-option-", ""));
    expect(options).toEqual(["TABATA", "INTERVALS_30_30", "HIIT", "EMOM", "AMRAP", "FOR_TIME", "DEATH_BY", "STRENGTH", "SUPERSET", "PROGRESSION", "UNTIL_FAILURE", "FREE"]);
    expect(optionLabel("TABATA")).toBe("Tabata · 2");
    expect(optionLabel("AMRAP")).toBe("AMRAP · 1");
    expect(optionLabel("FREE")).toBe("Libre · 1");
    expect(optionLabel("EMOM")).toBe("EMOM · 0");
    expect(option("EMOM").props.accessibilityState).toMatchObject({ disabled: true });
    // Hermann, 27/12/2026 : « mettre les textes des pastilles en noir, et ajouter un cercle plein de couleur à gauche de chaque texte »
    // (Tabata #E32626). [Texte de la couleur du format (arbitrage D) — remplacé.]
    expect(StyleSheet.flatten(screen.getByTestId("session-dimension-menu-option-TABATA-label").props.style).color).toBe(colors.textPrimary);
    expect(StyleSheet.flatten(screen.getByTestId("session-dimension-menu-option-TABATA-dot").props.style)).toMatchObject({ width: 12, height: 12, backgroundColor: "#E32626" });
    // Puce à 0 grisée, cercle compris (opacité de toute la puce).
    expect(StyleSheet.flatten(option("EMOM").props.style).opacity).toBe(0.4);
    // D-734 (02/01/2027) : bouton « Voir les N séances » à la place du pied « N séances correspondantes ».
    expect(screen.getByTestId("session-dimension-menu-results")).toHaveTextContent("Voir les 4 séances");
    await press("session-dimension-menu-option-EMOM");
    expect(sessionsShown()).toHaveLength(4);
    await press("session-dimension-menu-option-TABATA");
    expect(sessionsShown()).toEqual(["t1", "t3"]);
    await press("session-dimension-menu-option-AMRAP");
    expect(sessionsShown()).toEqual(["a", "t1", "t3"]);
    expect(screen.getByTestId("session-dimension-menu-results")).toHaveTextContent("Voir les 3 séances");
    // Comptage par facettes (Hermann, 27/12/2026, à la question « Faut-il que chaque pastille affiche toujours ses propres séances […]
    // dans toutes les familles des trois catalogues ? » : « oui ») : chaque option, cochée ou non, compte ses propres séances, les
    // options cochées de la même pastille ignorées ; EMOM reste grisée. [Option non cochée : union avec les options cochées (Libre · 4) ;
    // option cochée : « Contribution propre » (point 8) ; option cochée : total courant — remplacés.]
    expect(optionLabel("TABATA")).toBe("Tabata · 2");
    expect(optionLabel("AMRAP")).toBe("AMRAP · 1");
    expect(optionLabel("FREE")).toBe("Libre · 1");
    expect(optionLabel("EMOM")).toBe("EMOM · 0");
    expect(pillLabel("formats")).toBe("Tabata +1");
    // D-734 : « Effacer » aligné sur le titre, à la place de « Effacer (N) » du pied.
    expect(screen.getByTestId("session-dimension-menu-clear")).toHaveTextContent("Effacer");
    await press("session-dimension-menu-clear");
    expect(sessionsShown()).toHaveLength(4);
    expect(pillLabel("formats")).toBe("Format");
    // Appui hors du menu : fermé, choix gardé.
    await press("session-dimension-menu-option-FREE");
    await pressOutside("catalogue-dimension-panel-close-below");
    await expectClosed("session-dimension-menu");
    expect(sessionsShown()).toEqual(["libre"]);
    expect(screen.getByTestId("session-catalogue-search").props.placeholder).toBe("Rechercher (1 séance)…");
  });

  // Recette du 27/12/2026 (Hermann : « Mettre une pastille "sans spécialité" sur la carte. ») : séance sans spécialité calculable →
  // pastille « Sans spécialité » ; son appui ouvre le menu des spécialités de la séance ; un choix les fige (enregistrées) ; pas de
  // « Recalculer » tant qu'elles ne sont pas figées.
  it("pastille « Sans spécialité » : ouvre le menu des spécialités ; un choix manuel les fige", async () => {
    const setSessionSpecialties = jest.fn(async () => undefined);
    renderScreen([record("libre", "Libre", 2)], { setSessionSpecialties });
    await focus();
    expect(text("session-card-libre-specialty-label-main")).toBe("Sans spécialité");
    await press("session-card-libre-specialty");
    expect(screen.getByTestId("session-specialties-menu")).toBeTruthy();
    expect(screen.queryByTestId("session-specialties-menu-action")).toBeNull();
    await press("session-specialties-menu-option-yoga");
    expect(setSessionSpecialties).toHaveBeenCalledWith("libre", ["yoga"]);
  });

  // Hermann, 27/12/2026 : « Il faut un voile pour le second menu » — même voile noir à 27 % ; un appui le ferme sans rien enregistrer de
  // plus (chaque choix est enregistré à l'appui). Puis « voile gris : il doit tout recouvrir sauf la fenêtre et la pastille
  // sélectionnée » : la pastille de la carte est hors du voile (trou à sa forme, mesures simulées). [Voile sur tout l'écran, pastille
  // comprise — remplacé.]
  it("menu des spécialités d'une carte : voile à 27 % sur tout l'écran sauf la pastille de la carte ; un appui sur le voile ferme le menu", async () => {
    const setSessionSpecialties = jest.fn(async () => undefined);
    renderScreen([record("libre", "Libre", 2)], { setSessionSpecialties });
    await focus();
    await press("session-card-libre-specialty");
    // Hermann, 27/12/2026 : « Catalogue séance : le voile n'est pas bien positionné par rapport à la pastille » — trou exactement au
    // cadre mesuré de la pastille (measureInWindow : 250, 300, 110 × 22), coins de 11 ; une seule forme de voile.
    expect(veilShapes()).toHaveLength(1);
    const shape = veilShape();
    expect(shape.d).toBe(veilPath(750, 1334, [{ key: "card", x: 250, y: 300, width: 110, height: 22, radius: 16 }], null));
    expect(shape.d).toContain("M261 300A11 11 0 0 0 250 311V311A11 11 0 0 0 261 322H349A11 11 0 0 0 360 311V311A11 11 0 0 0 349 300Z");
    // Un appui partout (pastille comprise) ferme le menu.
    expect(StyleSheet.flatten(screen.getByTestId("catalogue-dimension-panel-close-all", { includeHiddenElements: true }).props.style)).toMatchObject({ left: 0, top: 0, width: 750, height: 1334 });
    await pressOutside("catalogue-dimension-panel-close-all");
    await expectClosed("session-specialties-menu");
    expect(setSessionSpecialties).not.toHaveBeenCalled();
  });

  it("croix de la pastille : sa dimension seule ; bouton rond plein : tous les filtres ; option choisie passée à 0 reste décochable", async () => {
    renderScreen([formatted("a", 3, "AMRAP"), formatted("t1", 1, "TABATA"), record("libre", "Libre", 3)]);
    await focus();
    await press("session-dimension-filters-pill-formats-open");
    await press("session-dimension-menu-option-TABATA");
    await press("session-dimension-filters-pill-formats-open");
    await expectClosed("session-dimension-menu");
    expect(screen.getByTestId("catalogue-filter-action").props.accessibilityLabel).toBe("Effacer tous les filtres");
    await press("session-dimension-filters-pill-formats-clear");
    expect(sessionsShown()).toHaveLength(3);
    expect(screen.queryByTestId("session-dimension-filters-pill-formats-clear")).toBeNull();
    expect(screen.getByTestId("catalogue-filter-action").props.accessibilityLabel).toBe("Filtres");
    // Deux dimensions puis le bouton rond.
    await press("session-dimension-filters-pill-formats-open");
    await press("session-dimension-menu-option-AMRAP");
    await pressOutside("catalogue-dimension-panel-close-below");
    await act(async () => {
      fireEvent.changeText(screen.getByTestId("session-catalogue-search"), "zzz");
    });
    await settle();
    await press("session-dimension-filters-pill-formats-open");
    // AMRAP choisi, à 0 avec la recherche : grisé mais décochable.
    expect(optionLabel("AMRAP")).toBe("AMRAP · 0");
    expect(option("AMRAP").props.accessibilityState).toMatchObject({ disabled: false, checked: true });
    await press("session-dimension-menu-option-AMRAP");
    expect(pillLabel("formats")).toBe("Format");
    await press("session-dimension-menu-option-FREE");
    expect(pillLabel("formats")).toBe("Format");
    await act(async () => {
      fireEvent.changeText(screen.getByTestId("session-catalogue-search"), "");
    });
    await settle();
    await press("session-dimension-menu-option-FREE");
    await pressOutside("catalogue-dimension-panel-close-below");
    await press("catalogue-filter-action");
    expect(pillLabel("formats")).toBe("Format");
    expect(sessionsShown()).toHaveLength(3);
  });

  it("feuille globale : Statut, Spécialité, Catégories, Zones corporelles, Format, Matériel ; plus d'Étiquettes ; pied « N séances correspondantes » ; même état que les pastilles", async () => {
    renderScreen([formatted("a", 3, "AMRAP"), formatted("t1", 1, "TABATA"), record("libre", "Libre", 3), record("archivee", "Archivée", 1, "ARCHIVED")]);
    await focus();
    await press("catalogue-filter-action");
    expect(mockPush).toHaveBeenLastCalledWith("/catalogue-filters");
    const sections = screen.queryAllByTestId(/^session-filter-section-[A-Z_]+$/).map((node) => (node.props.testID as string).replace("session-filter-section-", ""));
    expect(sections).toEqual(["STATUS", "SPECIALTIES", "CATEGORIES", "BODY_ZONES", "FORMAT", "EQUIPMENT"]);
    // D-734, compléments § 4 (Hermann, 02/01/2027) : « Voir les N séances » à la place de « N … correspondantes » et « Réinitialiser » ;
    // il applique et ferme. [Pied « N séances correspondantes » et ✓ — remplacés.]
    expect(screen.getByTestId("session-filter-results")).toHaveTextContent("Voir les 3 séances");
    expect(screen.queryByTestId("session-filter-reset")).toBeNull();
    expect(screen.queryByTestId("session-filter-apply")).toBeNull();
    fireEvent.press(screen.getByTestId("session-filter-section-FORMAT-toggle"));
    await press("session-filter-format-TABATA");
    expect(screen.getByTestId("session-filter-results")).toHaveTextContent("Voir 1 séance");
    await press("session-filter-results");
    expect(sessionsShown()).toEqual(["t1"]);
    expect(pillLabel("formats")).toBe("Tabata");
  });
});

// D-722 (DSF « Filtres des catalogues en pastilles » § 1, demande de Hermann du 27/12/2026) : ligne 1 = recherche, Tri, bascule 78 × 34 ;
// ligne 2 = bouton rond puis Catégorie, Zones, (Famille gestuelle), Spécialité, Matériel. [« Tous (N) », « Familles (N) » et la ligne des
// catégories (23/12/2026) — remplacés ; leurs cas de test sont remplacés par ceux-ci.]
describe("Catalogue des Mouvements — pastilles de filtre (D-722, 27/12/2026)", () => {
  async function openMovements() {
    await seedMovements();
    renderScreen();
    await focus();
    await press("catalogue-content-type-row-movements");
  }
  const pills = () =>
    screen.queryAllByTestId(/^movement-dimension-filters-pill-[a-zA-Z]+$/).map((node) => (node.props.testID as string).replace("movement-dimension-filters-pill-", ""));
  const placeholder = () => screen.getByTestId("movement-catalogue-search").props.placeholder as string;

  it("géométrie et ordre : recherche, Tri, bascule ; bouton rond ; Famille gestuelle absente sans zone choisie", async () => {
    await openMovements();
    const line1 = screen.getByTestId("movement-catalogue-context-line1");
    for (const testID of ["movement-catalogue-search", "catalogue-sort-action", "movement-catalogue-view-toggle"]) expect(within(line1).getByTestId(testID)).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId("movement-catalogue-view-toggle").props.style)).toMatchObject({ width: 78, height: 34 });
    expect(pills()).toEqual(["specialties", "categories", "bodyZones", "equipment"]);
    expect(screen.queryByTestId("movement-catalogue-chip-all")).toBeNull();
    expect(screen.queryByTestId("movement-catalogue-chip-families")).toBeNull();
    // Membres des piles repliées compris (même total que la liste).
    expect(placeholder()).toBe("Rechercher (5 mouvements)…");
    expect(movementsShown()).toEqual(["Fentes avant", "Gainage", "Squats sautés"]);
  });

  it("Zones : chiffres par option, choix → Famille gestuelle proposée ; croix : zone et familles retirées ; pied « N mouvements correspondants »", async () => {
    await openMovements();
    await press("movement-dimension-filters-pill-bodyZones-open");
    // D-734 (registre : Zones en bandes) : sans choix, la première bande (Haut du corps) est dépliée ; Cuisses et Dos sont dans les bandes
    // Bas du corps et Tronc, dépliées l'une après l'autre.
    await press("movement-dimension-menu-band-bas-toggle");
    expect(text("movement-dimension-menu-option-cuisses-label")).toBe("Cuisses · 5");
    await press("movement-dimension-menu-band-tronc-toggle");
    expect(text("movement-dimension-menu-option-dos-label")).toBe("Dos · 0");
    expect(screen.getByTestId("movement-dimension-menu-option-dos").props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getByTestId("movement-dimension-menu-results")).toHaveTextContent("Voir les 5 mouvements");
    await press("movement-dimension-menu-band-bas-toggle");
    await press("movement-dimension-menu-option-cuisses");
    expect(pills()).toEqual(["specialties", "categories", "bodyZones", "gesturalFamilies", "equipment"]);
    expect(text("movement-dimension-filters-pill-bodyZones-label")).toBe("Cuisses");
    await pressOutside("catalogue-dimension-panel-close-below");
    await press("movement-dimension-filters-pill-bodyZones-clear");
    expect(pills()).toEqual(["specialties", "categories", "bodyZones", "equipment"]);
    expect(placeholder()).toBe("Rechercher (5 mouvements)…");
  });

  it("feuille globale : Spécialité et Matériel ajoutés, pied « N mouvements correspondants » suivant le brouillon", async () => {
    await openMovements();
    await press("catalogue-filter-action");
    const sections = screen.queryAllByTestId(/^movement-filter-section-[A-Z_]+$/).map((node) => (node.props.testID as string).replace("movement-filter-section-", ""));
    expect(sections).toEqual(["STATUS", "LEVELS", "USAGE", "CATEGORIES", "BODY_ZONES", "SPECIALTIES", "EQUIPMENT"]);
    // D-734, compléments § 4 : bouton « Voir les N mouvements », au singulier à zéro. [Pied « N mouvements correspondants » — remplacé.]
    expect(screen.getByTestId("movement-filter-results")).toHaveTextContent("Voir les 5 mouvements");
    await press("movement-filter-status-archived");
    expect(screen.getByTestId("movement-filter-results")).toHaveTextContent("Voir 0 mouvement");
  });
});

// Hermann, 27/12/2026 (classe D) : « Catalogue (Séances, Mouvements, Programmes) — panneau d'un filtre ouvert : voile noir 25-30 % sur
// l'écran derrière le panneau, rangée de filtres exceptée ; un appui sur le voile ferme le panneau ; ombre du panneau plus marquée que
// celle des cartes ; pastille du filtre ouvert mise en évidence (bleue) tant que son panneau est ouvert. Rangée de pastilles : elle ne
// passe plus sous le bouton rond des filtres » ; « Pointe du panneau […] Placée sous le centre de la pastille du filtre ouvert » ;
// « augmenter l'espace avant et après chaque titre de section de 4px ».
describe("Panneau d'un filtre ouvert — voile, pastille ouverte, pointe, rangée (27/12/2026)", () => {
  const style = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID, { includeHiddenElements: true }).props.style);
  const ARROW_SQUARE = 16 / Math.SQRT2;
  /** Pastilles des Séances au repos : Format 56..136, Spécialité 142..222, Catégorie 228..308, Zones 314..394, Matériel 400..480 (y 205..239). */
  const SESSION_HOLES = ["formats", "specialties", "categories", "bodyZones", "equipment"].map((key, index) => ({ key, x: 56 + index * 86, y: 205, width: 80, height: 34, radius: 15 }));
  const ROUND_MASK = { cx: 33, cy: 222, r: 22 };
  /** Gauche attendue du carré de la pointe, pour une pastille centrée en `center` (repère de la fenêtre). */
  const arrowLeftFor = (center: number) => center - 8 - layout.screenGutter + (16 - ARROW_SQUARE) / 2;
  const translateX = (testID: string) => (style(testID).transform as { translateX?: number }[])[0]!.translateX;

  it("un seul voile, d'une seule forme : percé exactement aux pastilles, revoilé par le cache rond du bouton ; aucune autre couche", async () => {
    renderScreen([record("libre", "Libre", 3)]);
    await focus();
    expect(veilShapes()).toHaveLength(0);
    await press("session-dimension-filters-pill-formats-open");
    expect(screen.getByTestId("session-dimension-menu")).toBeTruthy();
    // Une seule couche voilée dans tout l'arbre : la forme du voile (une bande ajoutée ferait échouer ce test).
    expect(veilShapes()).toHaveLength(1);
    const shape = veilShape();
    expect(shape.fillRule).toBe("nonzero");
    expect(shape.d).toBe(veilPath(750, 1334, SESSION_HOLES, ROUND_MASK));
    // Rien de voilé dans la rangée elle-même : bande, cache rond et bouton seulement.
    const row = screen.getByTestId("session-dimension-filters");
    const children = row.findAll((node) => typeof node.props.testID === "string" && node.parent === row).map((node) => node.props.testID as string);
    expect(children).toEqual(["session-dimension-filters-pills", "session-dimension-filters-mask"]);
    // Ombre du panneau plus marquée que celle des cartes (0 / 2 / 10 à 8 %) : 0 / 12 / 24 à 28 %, portée aussi par la pointe.
    const shadows = screen
      .getByTestId("session-dimension-menu", { includeHiddenElements: true })
      .findAll((node) => typeof node.type === "string" && StyleSheet.flatten((node.props as { style?: ViewStyle }).style)?.boxShadow !== undefined)
      .map((node) => StyleSheet.flatten((node.props as { style?: ViewStyle }).style).boxShadow);
    expect(shadows).toEqual(["0px 12px 24px rgba(10, 20, 79, 0.28)", "0px 12px 24px rgba(10, 20, 79, 0.28)"]);
  });

  it("appuis : la bande des pastilles reste touchable ; au-dessus, au-dessous et sur le bouton rond, un appui ferme en gardant les choix", async () => {
    renderScreen([record("libre", "Libre", 3)]);
    await focus();
    await press("session-dimension-filters-pill-formats-open");
    // Zones de fermeture dans le repère du voile : tout sauf la bande des pastilles (y 205..239 à droite du cache rond).
    expect(style("catalogue-dimension-panel-close-above")).toMatchObject({ left: 0, top: 0, width: 750, height: 205 });
    expect(style("catalogue-dimension-panel-close-below")).toMatchObject({ left: 0, top: 239, width: 750, height: 1334 - 239 });
    expect(style("catalogue-dimension-panel-close-round")).toMatchObject({ left: 0, top: 205, width: 55, height: 34 });
    await press("session-dimension-menu-option-FREE");
    await pressOutside("catalogue-dimension-panel-close-below");
    await expectClosed("session-dimension-menu");
    expect(sessionsShown()).toEqual(["libre"]);
    expect(text("session-dimension-filters-pill-formats-label")).toBe("Libre");
    // Bouton rond voilé : ferme sans ouvrir la feuille.
    await press("session-dimension-filters-pill-formats-open");
    await pressOutside("catalogue-dimension-panel-close-round");
    await expectClosed("session-dimension-menu");
    expect(mockPush).not.toHaveBeenCalled();
    await press("session-dimension-filters-pill-formats-open");
    await pressOutside("catalogue-dimension-panel-close-above");
    await expectClosed("session-dimension-menu");
  });

  it("la rangée reste touchable : une autre pastille ouvre son panneau ; la même le ferme ; pastille ouverte en bleu, même sans choix", async () => {
    renderScreen([record("libre", "Libre", 3)]);
    await focus();
    const pill = "session-dimension-filters-pill-formats";
    expect(style(pill).borderColor).toBe(colors.cardsBorder);
    await press(`${pill}-open`);
    expect(style(pill)).toMatchObject({ borderColor: colors.primary, backgroundColor: colors.filterPillActiveSurface });
    expect(style(`${pill}-label`).color).toBe(colors.primary);
    expect(screen.queryByTestId(`${pill}-clear`)).toBeNull();
    await press("session-dimension-filters-pill-equipment-open");
    // D-734 : titre en question.
    expect(screen.getAllByTestId("session-dimension-menu-title").at(-1)!).toHaveTextContent("Avec quoi t'entraînes-tu ?");
    expect(style(pill).borderColor).toBe(colors.cardsBorder);
    expect(style("session-dimension-filters-pill-equipment").borderColor).toBe(colors.primary);
    await press("session-dimension-filters-pill-equipment-open");
    await expectClosed("session-dimension-menu");
    expect(style("session-dimension-filters-pill-equipment").borderColor).toBe(colors.cardsBorder);
  });

  // Hermann, 27/12/2026 : « Il faut que le voile reste et que les deux fenêtres transitionnent sans couture ».
  it("d'une pastille à l'autre : le voile reste le même (non remonté, même forme, aucun fondu), les deux fenêtres en fondu enchaîné", async () => {
    const timing = jest.spyOn(Reanimated, "withTiming");
    renderScreen([record("libre", "Libre", 3)]);
    await focus();
    await press("session-dimension-filters-pill-formats-open");
    const veil = screen.getByTestId("catalogue-dimension-panel-veil", { includeHiddenElements: true });
    const before = veilShape().d;
    expect(timing).toHaveBeenCalledWith(1, expect.objectContaining({ duration: MOTION_FADE_MS }));
    timing.mockClear();
    await press("session-dimension-filters-pill-equipment-open");
    expect(screen.getByTestId("catalogue-dimension-panel-veil", { includeHiddenElements: true })).toBe(veil);
    expect(veilShapes()).toHaveLength(1);
    expect(veilShape().d).toBe(before);
    // Fondu enchaîné des fenêtres : l'ancienne vers 0, la nouvelle vers 1 ; aucun fondu de sortie du voile (seule l'ancienne fenêtre
    // part vers 0). Le simulacre de Reanimated recrée les valeurs partagées à chaque rendu : l'appel vers 1 du voile n'y est pas probant.
    expect(timing.mock.calls.filter((call) => call[0] === 0)).toHaveLength(1);
    expect(timing.mock.calls.filter((call) => call[0] === 1).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByTestId("session-dimension-menu-title").map((node) => node.props.children)).toEqual(["Quel format te tente ?", "Avec quoi t'entraînes-tu ?"]);
    timing.mockRestore();
  });

  it("pointe : carré tourné, fond, liseré et ombre du panneau, sous le centre de la pastille ouverte (mesure de la rangée)", async () => {
    renderScreen([record("libre", "Libre", 3)]);
    await focus();
    await press("session-dimension-filters-pill-formats-open");
    expect(translateX("session-dimension-menu-arrow")).toBeCloseTo(arrowLeftFor(96));
    expect(style("session-dimension-menu-arrow")).toMatchObject({ backgroundColor: colors.background, borderTopWidth: 1, borderLeftWidth: 1, borderColor: colors.cardsBorder, top: -ARROW_SQUARE / 2 });
    expect(style("session-dimension-menu-arrow").transform).toContainEqual({ rotate: "45deg" });
    expect(translateX("session-dimension-menu-arrow-shadow")).toBeCloseTo(arrowLeftFor(96));
    // Fenêtre sous la pastille : bas de la pastille (239) + pointe (8).
    expect(style("session-dimension-menu").top).toBe(247);
  });

  it("la rangée défile sous le bouton rond, derrière un cache rond centré sur lui ; au repos la première pastille reste après lui ; groupes en texte normal, +6 avant et +4 après", async () => {
    renderScreen([record("libre", "Libre", 3)]);
    await focus();
    const visual = dimensions.catalogueCommand.visual;
    // Contenu défilant : commence sous le bouton (4 de son bord gauche), première pastille à 34 + 6 au repos.
    expect(PILLS_FRAME_START).toBe(4);
    expect(style("session-dimension-filters-pills")).toMatchObject({ marginLeft: PILLS_FRAME_START, marginRight: -layout.screenGutter });
    const pills = screen.getByTestId("session-dimension-filters-pills");
    expect(PILLS_FRAME_START + ((StyleSheet.flatten(pills.props.contentContainerStyle) as ViewStyle).paddingLeft as number)).toBe(visual + 6);
    // Cache rond : Ø 44 (bouton + 5 de marge), centré sur le centre du bouton (17, 22), de la couleur de la bande, au-dessus des pastilles.
    const mask = style("session-dimension-filters-mask");
    expect(MASK).toBe(44);
    expect(mask).toMatchObject({ position: "absolute", width: 44, height: 44, borderRadius: 22, backgroundColor: catalogueColors("sessions").context });
    expect((mask.left as number) + 22).toBe(visual / 2);
    expect((mask.top as number) + 22).toBe(dimensions.catalogueCommand.touchTarget / 2);
    // Le bord du cache coupe le haut et le bas des pastilles (demi-hauteur 17) à gauche du début de la bande : disparition en cercle.
    expect(visual / 2 - Math.sqrt(22 ** 2 - 17 ** 2)).toBeLessThan(PILLS_FRAME_START);
    await press("session-dimension-filters-pill-specialties-open");
    // D-734 (Hermann, 02/01/2027) : titre en question, 17 Semi Bold, à gauche ; familles en bandes (carré de la couleur de la famille,
    // D-732), la première dépliée sans choix ; bouton « Voir les N séances ». [Titre « Spécialités » centré, titres de famille en texte
    // normal (+6 avant, +4 après) et pied « N séances correspondantes » au nombre en gras — remplacés.]
    const title = screen.getAllByTestId("session-dimension-menu-title").at(-1)!;
    expect(title).toHaveTextContent("Vers quoi veux-tu progresser ?");
    expect(StyleSheet.flatten(title.props.style)).toMatchObject({ fontFamily: "Inter_600SemiBold", fontSize: 17 });
    expect(StyleSheet.flatten(title.props.style).textAlign).toBeUndefined();
    // Compléments du 02/01/2027 : familles illustrées (images Figma). [Carré de la couleur de la famille (D-732) — remplacé.]
    expect(StyleSheet.flatten(screen.getByTestId("session-dimension-menu-band-force-image").props.style)).toMatchObject({ width: 48, height: 48, borderRadius: 10 });
    expect(screen.getByTestId("session-dimension-menu-band-force-options")).toBeTruthy();
    expect(screen.queryByTestId("session-dimension-menu-band-conditionnement-options")).toBeNull();
    expect(screen.getByTestId("session-dimension-menu-results")).toHaveTextContent("Voir 1 séance");
  });
});

// Hermann, 27/12/2026 : « à modifier : les pastilles qui ont un filtre doivent glisser et s'aligner vers la gauche, les pastilles non
// sélectionnée restant à droite ». Ordre figé tant que le panneau est ouvert ; appliqué à la fermeture ou à l'effacement par la croix.
describe("Rangée : pastilles avec filtre en tête (27/12/2026)", () => {
  const order = () =>
    screen.queryAllByTestId(/^movement-dimension-filters-pill-[a-zA-Z]+$/).map((node) => (node.props.testID as string).replace("movement-dimension-filters-pill-", ""));

  it("aucun réordonnancement panneau ouvert ; à la fermeture la pastille filtrée passe en tête ; la croix la rend à sa place ; la rangée revient au début", async () => {
    const scrollTo = jest.spyOn(Reanimated, "scrollTo");
    await seedMovements();
    renderScreen();
    await focus();
    await press("catalogue-content-type-row-movements");
    expect(order()).toEqual(["specialties", "categories", "bodyZones", "equipment"]);
    await press("movement-dimension-filters-pill-bodyZones-open");
    await press("movement-dimension-menu-band-bas-toggle");
    await press("movement-dimension-menu-option-cuisses");
    // Panneau ouvert : la pastille ouverte reste sous sa pointe ; Famille gestuelle apparaît à sa place, après Zones.
    expect(order()).toEqual(["specialties", "categories", "bodyZones", "gesturalFamilies", "equipment"]);
    await press("movement-dimension-filters-pill-specialties-open");
    expect(order()).toEqual(["specialties", "categories", "bodyZones", "gesturalFamilies", "equipment"]);
    expect(scrollTo).not.toHaveBeenCalled();
    await press("movement-dimension-filters-pill-specialties-open");
    // Fermé : Zones (filtrée) en tête, les autres dans leur ordre d'origine ; la rangée revient au début.
    expect(order()).toEqual(["bodyZones", "specialties", "categories", "gesturalFamilies", "equipment"]);
    expect(scrollTo).toHaveBeenCalledWith(expect.anything(), 0, 0, true);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, MOTION_FADE_MS + 20));
    });
    // Croix, panneau fermé : retour à la place d'origine.
    await press("movement-dimension-filters-pill-bodyZones-clear");
    expect(order()).toEqual(["specialties", "categories", "bodyZones", "equipment"]);
    scrollTo.mockRestore();
  });
});

// D-734 (Hermann, 02/01/2027) : fenêtre Matériel du catalogue des Séances — titre en question, bandes de famille (la première dépliée
// sans choix), « Effacer » caché sans choix, bouton « Voir les N séances » qui ferme la fenêtre.
describe("Fenêtre Matériel en bandes (D-734)", () => {
  it("ouverture sans choix : première bande dépliée ; le bouton ferme et garde la liste", async () => {
    renderScreen([record("libre", "Libre", 3)]);
    await focus();
    await press("session-dimension-filters-pill-equipment-open");
    expect(screen.getAllByTestId("session-dimension-menu-title").at(-1)!).toHaveTextContent("Avec quoi t'entraînes-tu ?");
    expect(screen.queryByTestId("session-dimension-menu-clear")).toBeNull();
    expect(screen.getByTestId("session-dimension-menu-band-sans-materiel-options")).toBeTruthy();
    expect(screen.queryByTestId("session-dimension-menu-band-poids-libres-options")).toBeNull();
    expect(screen.getByTestId("session-dimension-menu-results")).toHaveTextContent("Voir 1 séance");
    await press("session-dimension-menu-results");
    await expectClosed("session-dimension-menu");
    expect(sessionsShown()).toEqual(["libre"]);
  });
});
