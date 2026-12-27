import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { StyleSheet, type ViewStyle } from "react-native";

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

const press = async (testID: string) => {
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
  expect(screen.getByTestId("catalogue-dimension-menu-fade", { includeHiddenElements: true }).props.pointerEvents).toBe("none");
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, MOTION_FADE_MS + 20));
  });
  expect(screen.queryByTestId(testID, { includeHiddenElements: true })).toBeNull();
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
    expect(pills).toEqual(["specialties", "categories", "bodyZones", "formats", "equipment"]);
    expect(StyleSheet.flatten(screen.getByTestId("session-dimension-filters-pill-formats").props.style)).toMatchObject({ height: 34, borderRadius: 15 });
    expect(["specialties", "categories", "bodyZones", "formats", "equipment"].map(pillLabel)).toEqual(["Spécialité", "Catégorie", "Zones", "Format", "Matériel"]);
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
    expect(text("session-dimension-menu-count")).toBe("4 séances correspondantes");
    await press("session-dimension-menu-option-EMOM");
    expect(sessionsShown()).toHaveLength(4);
    await press("session-dimension-menu-option-TABATA");
    expect(sessionsShown()).toEqual(["t1", "t3"]);
    await press("session-dimension-menu-option-AMRAP");
    expect(sessionsShown()).toEqual(["a", "t1", "t3"]);
    expect(text("session-dimension-menu-count")).toBe("3 séances correspondantes");
    // Comptage par facettes (Hermann, 27/12/2026, à la question « Faut-il que chaque pastille affiche toujours ses propres séances […]
    // dans toutes les familles des trois catalogues ? » : « oui ») : chaque option, cochée ou non, compte ses propres séances, les
    // options cochées de la même pastille ignorées ; EMOM reste grisée. [Option non cochée : union avec les options cochées (Libre · 4) ;
    // option cochée : « Contribution propre » (point 8) ; option cochée : total courant — remplacés.]
    expect(optionLabel("TABATA")).toBe("Tabata · 2");
    expect(optionLabel("AMRAP")).toBe("AMRAP · 1");
    expect(optionLabel("FREE")).toBe("Libre · 1");
    expect(optionLabel("EMOM")).toBe("EMOM · 0");
    expect(pillLabel("formats")).toBe("Tabata +1");
    expect(screen.getByTestId("session-dimension-menu-action")).toHaveTextContent("Effacer (2)");
    await press("session-dimension-menu-action");
    expect(sessionsShown()).toHaveLength(4);
    expect(pillLabel("formats")).toBe("Format");
    // Appui hors du menu : fermé, choix gardé.
    await press("session-dimension-menu-option-FREE");
    await pressOutside("session-dimension-menu-outside");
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

  // Hermann, 27/12/2026 : « Il faut un voile pour le second menu » — même voile noir à 27 %, sur tout l'écran ; un appui le ferme sans
  // rien enregistrer de plus (chaque choix est enregistré à l'appui).
  it("menu des spécialités d'une carte : voile à 27 % sur tout l'écran ; un appui sur le voile ferme le menu", async () => {
    const setSessionSpecialties = jest.fn(async () => undefined);
    renderScreen([record("libre", "Libre", 2)], { setSessionSpecialties });
    await focus();
    await press("session-card-libre-specialty");
    const veil = StyleSheet.flatten(screen.getByTestId("session-specialties-menu-outside", { includeHiddenElements: true }).props.style);
    expect(veil).toMatchObject({ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, backgroundColor: "rgba(0, 0, 0, 0.27)" });
    expect(screen.queryByTestId("session-specialties-menu-outside-below", { includeHiddenElements: true })).toBeNull();
    await pressOutside("session-specialties-menu-outside");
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
    await pressOutside("session-dimension-menu-outside");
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
    await pressOutside("session-dimension-menu-outside");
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
    expect(text("session-filter-count-footer-count")).toBe("3 séances correspondantes");
    fireEvent.press(screen.getByTestId("session-filter-section-FORMAT-toggle"));
    await press("session-filter-format-TABATA");
    expect(text("session-filter-count-footer-count")).toBe("1 séance correspondante");
    await press("session-filter-apply");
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
    expect(pills()).toEqual(["categories", "bodyZones", "specialties", "equipment"]);
    expect(screen.queryByTestId("movement-catalogue-chip-all")).toBeNull();
    expect(screen.queryByTestId("movement-catalogue-chip-families")).toBeNull();
    // Membres des piles repliées compris (même total que la liste).
    expect(placeholder()).toBe("Rechercher (5 mouvements)…");
    expect(movementsShown()).toEqual(["Fentes avant", "Gainage", "Squats sautés"]);
  });

  it("Zones : chiffres par option, choix → Famille gestuelle proposée ; croix : zone et familles retirées ; pied « N mouvements correspondants »", async () => {
    await openMovements();
    await press("movement-dimension-filters-pill-bodyZones-open");
    expect(text("movement-dimension-menu-option-cuisses-label")).toBe("Cuisses · 5");
    expect(text("movement-dimension-menu-option-dos-label")).toBe("Dos · 0");
    expect(screen.getByTestId("movement-dimension-menu-option-dos").props.accessibilityState).toMatchObject({ disabled: true });
    expect(text("movement-dimension-menu-count")).toBe("5 mouvements correspondants");
    await press("movement-dimension-menu-option-cuisses");
    expect(pills()).toEqual(["categories", "bodyZones", "gesturalFamilies", "specialties", "equipment"]);
    expect(text("movement-dimension-filters-pill-bodyZones-label")).toBe("Cuisses");
    await pressOutside("movement-dimension-menu-outside");
    await press("movement-dimension-filters-pill-bodyZones-clear");
    expect(pills()).toEqual(["categories", "bodyZones", "specialties", "equipment"]);
    expect(placeholder()).toBe("Rechercher (5 mouvements)…");
  });

  it("feuille globale : Spécialité et Matériel ajoutés, pied « N mouvements correspondants » suivant le brouillon", async () => {
    await openMovements();
    await press("catalogue-filter-action");
    const sections = screen.queryAllByTestId(/^movement-filter-section-[A-Z_]+$/).map((node) => (node.props.testID as string).replace("movement-filter-section-", ""));
    expect(sections).toEqual(["STATUS", "LEVELS", "USAGE", "CATEGORIES", "BODY_ZONES", "SPECIALTIES", "EQUIPMENT"]);
    expect(text("movement-filter-count-footer-count")).toBe("5 mouvements correspondants");
    await press("movement-filter-status-archived");
    expect(text("movement-filter-count-footer-count")).toBe("0 mouvement correspondant");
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
  const openAt = async (pill: string, pageX: number, width: number) => {
    await act(async () => {
      fireEvent(screen.getByTestId(pill), "layout", { nativeEvent: { layout: { x: 0, y: 0, width, height: 34 } } });
    });
    await act(async () => {
      fireEvent.press(screen.getByTestId(`${pill}-open`), { nativeEvent: { pageX: pageX + 10, locationX: 10, pageY: 200 + 5, locationY: 5 } });
    });
    await settle();
  };
  /** Gauche attendue du carré de la pointe, pour une pastille centrée en `center` (repère de la fenêtre). */
  const arrowLeftFor = (center: number) => center - 8 - layout.screenGutter + (16 - ARROW_SQUARE) / 2;

  it("voile noir à 27 % au-dessus et au-dessous de la rangée, qui reste hors du voile ; un appui sur le voile ferme en gardant les choix", async () => {
    renderScreen([record("libre", "Libre", 3)]);
    await focus();
    await openAt("session-dimension-filters-pill-formats", 150, 80);
    expect(screen.getByTestId("session-dimension-menu")).toBeTruthy();
    const above = style("session-dimension-menu-outside");
    const below = style("session-dimension-menu-outside-below");
    expect(above.backgroundColor).toBe("rgba(0, 0, 0, 0.27)");
    expect(below.backgroundColor).toBe("rgba(0, 0, 0, 0.27)");
    // Bande de la rangée (zone tactile de 44 centrée sur la pastille, y = 200..234) : ni l'un ni l'autre ne la couvre.
    const rowTop = 200 + 17 - dimensions.catalogueCommand.touchTarget / 2;
    expect(above).toMatchObject({ top: 0, height: rowTop });
    expect(below).toMatchObject({ top: rowTop + dimensions.catalogueCommand.touchTarget, bottom: 0 });
    // Ombre du panneau plus marquée que celle des cartes (0 / 2 / 10 à 8 %) : 0 / 12 / 24 à 28 %, portée aussi par la pointe.
    const shadows = screen
      .getByTestId("session-dimension-menu", { includeHiddenElements: true })
      .findAll((node) => typeof node.type === "string" && StyleSheet.flatten((node.props as { style?: ViewStyle }).style)?.boxShadow !== undefined)
      .map((node) => StyleSheet.flatten((node.props as { style?: ViewStyle }).style).boxShadow);
    expect(shadows).toEqual(["0px 12px 24px rgba(10, 20, 79, 0.28)", "0px 12px 24px rgba(10, 20, 79, 0.28)"]);
    await press("session-dimension-menu-option-FREE");
    await pressOutside("session-dimension-menu-outside-below");
    await expectClosed("session-dimension-menu");
    expect(sessionsShown()).toEqual(["libre"]);
    expect(text("session-dimension-filters-pill-formats-label")).toBe("Libre");
  });

  it("la rangée reste touchable : une autre pastille ouvre son panneau ; la même le ferme ; pastille ouverte en bleu, même sans choix", async () => {
    renderScreen([record("libre", "Libre", 3)]);
    await focus();
    const pill = "session-dimension-filters-pill-formats";
    expect(style(pill).borderColor).toBe(colors.cardsBorder);
    await openAt(pill, 150, 80);
    expect(style(pill)).toMatchObject({ borderColor: colors.primary, backgroundColor: colors.filterPillActiveSurface });
    expect(style(`${pill}-label`).color).toBe(colors.primary);
    expect(screen.queryByTestId(`${pill}-clear`)).toBeNull();
    await openAt("session-dimension-filters-pill-equipment", 260, 90);
    expect(screen.getByTestId("session-dimension-menu-title")).toHaveTextContent("Matériels");
    expect(style(pill).borderColor).toBe(colors.cardsBorder);
    expect(style("session-dimension-filters-pill-equipment").borderColor).toBe(colors.primary);
    await openAt("session-dimension-filters-pill-equipment", 260, 90);
    await expectClosed("session-dimension-menu");
    expect(style("session-dimension-filters-pill-equipment").borderColor).toBe(colors.cardsBorder);
  });

  it("pointe : carré tourné, fond, liseré et ombre du panneau, sous le centre de la pastille ouverte ; elle suit la rangée qui défile", async () => {
    renderScreen([record("libre", "Libre", 3)]);
    await focus();
    await openAt("session-dimension-filters-pill-formats", 150, 80);
    const menu = style("session-dimension-menu-arrow");
    expect(menu.left).toBeCloseTo(arrowLeftFor(190));
    expect(menu).toMatchObject({ backgroundColor: colors.background, borderTopWidth: 1, borderLeftWidth: 1, borderColor: colors.cardsBorder, transform: [{ rotate: "45deg" }] });
    expect(style("session-dimension-menu-arrow-shadow").left).toBeCloseTo(arrowLeftFor(190));
    await act(async () => {
      fireEvent.scroll(screen.getByTestId("session-dimension-filters-pills"), { nativeEvent: { contentOffset: { x: 30, y: 0 } } });
    });
    expect(style("session-dimension-menu-arrow").left).toBeCloseTo(arrowLeftFor(160));
  });

  it("la rangée commence après le bouton rond : plus de masque ni de défilement sous lui ; titres de groupe +4 avant et après", async () => {
    renderScreen([record("libre", "Libre", 3)]);
    await focus();
    expect(screen.queryByTestId("session-dimension-filters-mask")).toBeNull();
    expect(style("session-dimension-filters-pills")).toMatchObject({ marginLeft: dimensions.catalogueCommand.visual + 6, marginRight: -layout.screenGutter });
    await openAt("session-dimension-filters-pill-specialties", 150, 80);
    const title = screen.queryAllByTestId(/^session-dimension-menu-group-.+-title$/)[0]!;
    expect(StyleSheet.flatten(title.props.style)).toMatchObject({ marginTop: 4, marginBottom: 4 });
  });
});
