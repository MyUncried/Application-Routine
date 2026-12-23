import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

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
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { colors } from "@/shared/ui/tokens";

/**
 * PRE-9 CAT.1 (spécification « Zones de contexte des Catalogues » du 30/10/2026 ; CE-CAT-CTX-01 ;
 * Figma `10266:20575`, `10465:23141`, `10495:24099`, `1992:9910`, `4549:6742`) — zones de contexte
 * dans l'écran : géométrie de la bande, ligne « Tous (N) · Familles (N) · catégories » des Mouvements (nouvelle
 * présentation du 23/12/2026 ; compteurs « N familles · N mouvements » — remplacés sur cet écran), « Un exercice N | Plusieurs N » informatifs, « N résultats » en état filtré ou archivé,
 * recherche combinée, données réelles (Mouvements sur une base SQLite réelle).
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

function renderScreen(sessions: readonly CatalogueSessionRecord[] = SESSIONS) {
  const service = { listCatalogueSessions: jest.fn(async () => sessions) } as unknown as SessionService;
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

const sessionsShown = () =>
  screen.queryAllByTestId(/^catalogue-session-item-(?!.*-content$)/).map((node) => (node.props.testID as string).replace("catalogue-session-item-", ""));
const movementsShown = () => screen.queryAllByTestId(/^movement-card-name-/).map((node) => node.props.children as string);
const text = (testID: string) => screen.getByTestId(testID).props.children as string;
const searchWidth = (testID: string) => StyleSheet.flatten(screen.getByTestId(`${testID}-field`).props.style).width;
/** UI-FAB-01 (D-558) : sans Créer dans la zone, le champ Rechercher s'élargit jusqu'aux commandes. [216 — remplacé.] */
const expectWidenedSearch = (testID: string) =>
  expect(StyleSheet.flatten(screen.getByTestId(`${testID}-field`).props.style)).toMatchObject({ flexGrow: 1, flexBasis: 0 });
/**
 * Recette iPhone du 30/10/2026 (Hermann, cat-commandes : « le champ de la zone de recherche est trop
 * raccourci, il faut qu'il conserve le même espace qu'entre deux boutons d'action ») : en état filtré
 * ou archivé, le champ s'étend jusqu'à la commande Filtre, à l'écart 12 des commandes, sans descendre
 * sous 107.
 */
function expectSearchFillsToFilter(testID: string) {
  // Recette CAT.1 du 31/10 (cat1r-champ) : la pilule Filtre garde sa largeur, le champ prend le reste.
  expect(StyleSheet.flatten(screen.getByTestId(`${testID}-field`).props.style)).toMatchObject({ flexGrow: 1, flexBasis: 0, minWidth: 0 });
  expect(StyleSheet.flatten(screen.getByTestId("catalogue-context-commands").props.style).flexShrink).toBe(0);
  expect(searchWidth(testID)).toBeUndefined();
  expect(StyleSheet.flatten(screen.getByTestId("catalogue-command-row").props.style).gap).toBe(12);
  expect(StyleSheet.flatten(screen.getByTestId("catalogue-context-commands").props.style).gap).toBe(12);
}

beforeEach(async () => {
  mockPush.mockClear();
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
});

afterEach(() => {
  database.close();
});

describe("PRE-9 CAT.1 — géométrie de la zone de contexte (référence 402 × 874)", () => {
  // D-503 (Hermann, 06/11/2026 ; KODJO-Catalogues-cartes-modales-2026-11-06 §4 ; Figma `10266:20575`, `1992:9910`) :
  // hauteur inchangée ; ligne 1 à 21 sous le haut (y = 113) ; cibles de 44 à 22 du bas (y = 141..185), visuels 34 à y = 146.
  // [Avant : ligne 1 à 26 (y = 118), cibles à 8 du bas (y = 155) — remplacé.]
  it("bande de 115, ligne 1 à 21 sous son haut (y = 113) et retrait de 8 (x = 24) ; ligne 2 de 44 à 22 du bas (y = 141) ; titre masqué", async () => {
    renderScreen();
    await focus();
    const band = StyleSheet.flatten(screen.getByTestId("screen-context-band").props.style);
    expect(band).toMatchObject({ height: 115, paddingTop: 21, paddingBottom: 22, paddingHorizontal: 16 });
    expect(StyleSheet.flatten(screen.getByTestId("catalogue-context-zone").props.style)).toMatchObject({
      flex: 1,
      justifyContent: "space-between",
    });
    expect(StyleSheet.flatten(screen.getByTestId("catalogue-context-line1").props.style)).toMatchObject({
      height: 17,
      paddingHorizontal: 8,
    });
    expect(StyleSheet.flatten(screen.getByTestId("catalogue-command-row").props.style)).toMatchObject({ height: 44, gap: 12 });
    expect(screen.queryByText("Catalogue des séances")).toBeNull();
    expect(within(screen.getByTestId("screen-header")).getByTestId("catalogue-content-type-row")).toBeTruthy();
  });

  it("champ Rechercher élargi (UI-FAB-01) × 44, placeholder « Rechercher » 15 pt #7A7A80 ; Filtre, Tri 34 avec cibles 44 × 44", async () => {
    renderScreen();
    await focus();
    expectWidenedSearch("session-catalogue-search");
    const field = screen.getByTestId("session-catalogue-search");
    expect(field.props.placeholder).toBe("Rechercher");
    expect(field.props.placeholderTextColor).toBe("#7A7A80");
    expect(StyleSheet.flatten(field.props.style)).toMatchObject({ fontSize: 15, height: 44 });
    expect(StyleSheet.flatten(screen.getByTestId("session-catalogue-search-field").props.style).height).toBe(44);
    // D-503 : dessin du champ de 34, comme Filtre, Tri et Créer, centré dans la cible de 44 (5 de part et d'autre).
    expect(StyleSheet.flatten(screen.getByTestId("session-catalogue-search-surface").props.style)).toMatchObject({
      position: "absolute",
      top: 5,
      height: 34,
      borderRadius: 12,
    });
    for (const testID of ["catalogue-filter-action", "catalogue-sort-action"]) {
      const action = screen.getByTestId(testID);
      const style = StyleSheet.flatten(action.props.style);
      expect(style).toMatchObject({ width: 34, height: 34 });
      expect(style.width + action.props.hitSlop.left + action.props.hitSlop.right).toBe(44);
      expect(style.height + action.props.hitSlop.top + action.props.hitSlop.bottom).toBe(44);
    }
    // Écart 12 entre commandes = 2 × 5 de débord de cible + 2 : aucun recouvrement des cibles voisines.
    expect(StyleSheet.flatten(screen.getByTestId("catalogue-context-commands").props.style).gap).toBe(12);
  });
});

describe("PRE-9 CAT.1 — Catalogue des Séances", () => {
  it("« Un exercice N · Plusieurs N » : nombres réels, informatifs, hors de la cible ; bascule et désélection inchangées", async () => {
    renderScreen();
    await focus();
    expect(text("catalogue-session-view-SINGLE-count")).toBe("2");
    expect(text("catalogue-session-view-MULTIPLE-count")).toBe("1");
    // Les nombres ne sont pas des commandes : texte simple, hors du `Pressable` du libellé.
    const count = screen.getByTestId("catalogue-session-view-SINGLE-count");
    expect(count.props.onPress).toBeUndefined();
    expect(count.props.accessibilityRole).toBeUndefined();
    expect(within(screen.getByTestId("catalogue-session-view-SINGLE")).queryByTestId("catalogue-session-view-SINGLE-count")).toBeNull();
    expect(StyleSheet.flatten(count.props.style)).toMatchObject({ fontSize: 14, color: "#333333" });
    const label = () => screen.getByTestId("catalogue-session-view-SINGLE");
    expect(StyleSheet.flatten(within(label()).getByText("Un exercice").props.style)).toMatchObject({ fontSize: 14, color: "#595E66" });
    // D-503 : séparateur « · » #333333 à 8 pt de part et d'autre. [Avant : « | » #9499A8 à 10 — remplacé.]
    const separator = screen.getByTestId("catalogue-session-view-separator");
    expect(separator.props.children).toBe("·");
    expect(StyleSheet.flatten(separator.props.style)).toMatchObject({ color: "#333333", marginHorizontal: 8 });

    await press("catalogue-session-view-SINGLE");
    expect(sessionsShown()).toEqual(["emom", "tabata"]);
    expect(label().props.accessibilityState).toEqual({ selected: true });
    expect(StyleSheet.flatten(within(label()).getByText("Un exercice").props.style)).toMatchObject({
      color: colors.primary,
      fontFamily: "Inter_600SemiBold",
    });
    // Le choix de vue ne change pas les nombres ; aucun « N résultats » sans filtre.
    expect(text("catalogue-session-view-SINGLE-count")).toBe("2");
    expect(screen.queryByTestId("catalogue-results")).toBeNull();
    await press("catalogue-session-view-MULTIPLE");
    expect(sessionsShown()).toEqual(["genou"]);
    await press("catalogue-session-view-MULTIPLE");
    expect(sessionsShown()).toEqual(["genou", "emom", "tabata"]);
  });

  it("recherche combinée à la vue ; les nombres suivent la collection recherchée", async () => {
    renderScreen();
    await focus();
    await act(async () => {
      fireEvent.changeText(screen.getByTestId("session-catalogue-search"), "matin");
    });
    expect(sessionsShown()).toEqual(["emom"]);
    expect(text("catalogue-session-view-SINGLE-count")).toBe("1");
    expect(text("catalogue-session-view-MULTIPLE-count")).toBe("0");
    await press("catalogue-session-view-MULTIPLE");
    expect(screen.getByTestId("catalogue-session-no-match")).toHaveTextContent("Aucune séance ne correspond à la recherche.");
  });

  it("archivées : champ étendu jusqu'à Filtre (≥ 107) et « N résultats » recalculé en direct après recherche et vue (2, 1, 0)", async () => {
    renderScreen();
    await focus();
    await press("catalogue-filter-action");
    // Demande de Hermann du 04/11/2026 (« Afficher en mode modale iOS […] Catalogue des séances : Filtres ») : route en feuille native.
    expect(mockPush).toHaveBeenLastCalledWith("/catalogue-filters");
    fireEvent.press(screen.getByTestId("session-filter-status-archived"));
    await press("session-filter-apply");
    expect(sessionsShown()).toEqual(["mobilite", "etirements"]);
    expectSearchFillsToFilter("session-catalogue-search");
    expect(text("catalogue-results")).toBe("2 résultats");
    expect(StyleSheet.flatten(screen.getByTestId("catalogue-results").props.style)).toMatchObject({ fontSize: 14, color: "#333333" });
    await press("catalogue-session-view-SINGLE");
    expect(text("catalogue-results")).toBe("1 résultat");
    await act(async () => {
      fireEvent.changeText(screen.getByTestId("session-catalogue-search"), "zzz");
    });
    expect(text("catalogue-results")).toBe("0 résultat");
    // Réinitialiser les filtres : champ pleine largeur, plus de « N résultats » ; recherche et vue conservées.
    await press("catalogue-filter-action-clear");
    expect(screen.queryByTestId("catalogue-results")).toBeNull();
    expectWidenedSearch("session-catalogue-search");
    expect(screen.getByTestId("session-catalogue-search").props.value).toBe("zzz");
  });

  it("Catalogue vide : nombres à 0", async () => {
    renderScreen([]);
    await focus();
    expect(text("catalogue-session-view-SINGLE-count")).toBe("0");
    expect(text("catalogue-session-view-MULTIPLE-count")).toBe("0");
  });
});

describe("PRE-9 CAT.1 — Catalogue des Mouvements", () => {
  async function openMovements() {
    await seedMovements();
    renderScreen();
    await focus();
    await press("catalogue-content-type-row-movements");
  }

  const chipLabel = (chip: string) => text(`movement-catalogue-chip-${chip}-label`);
  const active = (chip: string) => screen.getByTestId(`movement-catalogue-chip-${chip}`).props.accessibilityState.selected as boolean;
  const placeholder = () => screen.getByTestId("movement-catalogue-search").props.placeholder as string;

  it("géométrie : recherche, filtre et bascule à y = 106 ; pastilles de 30 et Tri à y = 147 ; bande inchangée", async () => {
    await openMovements();
    expect(StyleSheet.flatten(screen.getByTestId("screen-context-band").props.style)).toMatchObject({ height: 115, paddingHorizontal: 16 });
    // Cible de 44 autour d'un visuel de 34 : le visuel commence à 14 sous le haut de la bande.
    expect(StyleSheet.flatten(screen.getByTestId("movement-catalogue-context-line1").props.style)).toMatchObject({ top: 9, height: 44, gap: 10 });
    expect(StyleSheet.flatten(screen.getByTestId("movement-catalogue-chip-all").props.style)).toMatchObject({ height: 30, borderRadius: 15 });
    expect(screen.getByTestId("catalogue-sort-action")).toBeTruthy();
    expect(screen.queryByTestId("movement-catalogue-counters")).toBeNull();
  });

  it("« Tous (N) », « Familles (N) » et la recherche comptent les Mouvements masqués des piles (recette du 30/10) ; déplier une pile ne les change pas", async () => {
    await openMovements();
    expect(movementsShown()).toEqual(["Fentes avant", "Gainage", "Squats sautés"]);
    expect(chipLabel("all")).toBe("Tous (5)");
    expect(chipLabel("families")).toBe("Familles (1)");
    expect(placeholder()).toBe("Rechercher (5 mouvements)…");
    expect(active("all")).toBe(true);
    await press("movement-card-jump-card");
    expect(movementsShown()).toHaveLength(5);
    expect(chipLabel("all")).toBe("Tous (5)");
  });

  it("« Familles » : même filtre qu'avant, désélectionnable ; « Tous » le retire sans déplier les piles et garde son nombre", async () => {
    await openMovements();
    await press("movement-catalogue-chip-families");
    expect(active("families")).toBe(true);
    expect(active("all")).toBe(false);
    expect(movementsShown()).toEqual(["Squats sautés"]);
    expect(chipLabel("all")).toBe("Tous (5)");
    await press("movement-catalogue-chip-all");
    expect(active("all")).toBe(true);
    expect(movementsShown()).toEqual(["Fentes avant", "Gainage", "Squats sautés"]);
    expect(screen.queryAllByTestId(/^movement-pile-.+-expanded$/)).toHaveLength(0);
    await press("movement-catalogue-chip-families");
    await press("movement-catalogue-chip-families");
    expect(active("all")).toBe(true);
  });

  it("catégories : une seule à la fois dans la ligne, touchée de nouveau elle se retire, cumulée à « Familles » ; bouton Filtre inchangé", async () => {
    await movements().create({ ...movement("tirage", "Tirage"), categoryId: "renforcement" });
    await openMovements();
    await press("movement-catalogue-chip-renforcement");
    expect(movementsShown()).toEqual(["Tirage"]);
    expect(chipLabel("all")).toBe("Tous (6)");
    expect(text("catalogue-results")).toBe("1 résultat");
    expect(screen.queryByTestId("catalogue-filter-action-summary")).toBeNull();
    await press("movement-catalogue-chip-cardio");
    expect(active("renforcement")).toBe(false);
    expect(movementsShown()).toEqual(["Fentes avant", "Gainage", "Squats sautés"]);
    await press("movement-catalogue-chip-families");
    expect(movementsShown()).toEqual(["Squats sautés"]);
    expect(active("cardio")).toBe(true);
    await press("movement-catalogue-chip-cardio");
    expect(active("cardio")).toBe(false);
    expect(active("families")).toBe(true);
    await press("movement-catalogue-chip-all");
    expect(movementsShown()).toHaveLength(4);
  });

  it("panneau Filtrer : choix multiple conservé, toutes les catégories choisies actives ; toucher l'une d'elles ne garde qu'elle", async () => {
    (referentials.listCategories as unknown as jest.Mock<() => Promise<unknown>>).mockImplementation(() => new SqliteCategoryRepository(database).listAll());
    await movements().create({ ...movement("tirage", "Tirage"), categoryId: "renforcement" });
    await openMovements();
    await press("catalogue-filter-action");
    fireEvent.press(screen.getByTestId("movement-filter-category-cardio"));
    fireEvent.press(screen.getByTestId("movement-filter-category-renforcement"));
    fireEvent.press(screen.getByTestId("movement-filter-status-active"));
    await press("movement-filter-apply");
    expect(active("cardio")).toBe(true);
    expect(active("renforcement")).toBe(true);
    expect(movementsShown()).toHaveLength(4);
    // Le résumé du bouton Filtre ne répète pas les catégories, visibles dans leur ligne.
    expect(text("catalogue-filter-action-summary")).toBe("Actifs");
    await press("movement-catalogue-chip-renforcement");
    expect(active("cardio")).toBe(false);
    expect(movementsShown()).toEqual(["Tirage"]);
    await press("catalogue-filter-action-clear");
    expect(active("all")).toBe(true);
    (referentials.listCategories as unknown as jest.Mock<() => Promise<unknown>>).mockImplementation(async () => []);
  });

  it("recherche cumulée à « Familles », sans la réinitialiser ; nombres recalculés", async () => {
    await openMovements();
    await press("movement-catalogue-chip-families");
    await act(async () => {
      fireEvent.changeText(screen.getByTestId("movement-catalogue-search"), "fentes");
    });
    await settle();
    expect(movementsShown()).toEqual([]);
    expect(chipLabel("families")).toBe("Familles (0)");
    expect(chipLabel("all")).toBe("Tous (1)");
    await press("movement-catalogue-chip-families");
    expect(movementsShown()).toEqual(["Fentes avant"]);
    expect(screen.getByTestId("movement-catalogue-search").props.value).toBe("fentes");
    expect(screen.queryByTestId("catalogue-results")).toBeNull();
  });

  it("filtre du panneau actif : « N résultats » = cartes affichées, recalculé avec « Familles », les piles et la recherche", async () => {
    await openMovements();
    await press("catalogue-filter-action");
    // Demande de Hermann du 04/11/2026 (« […] Catalogue des mouvements : Filtres ») : même route en feuille native.
    expect(mockPush).toHaveBeenLastCalledWith("/catalogue-filters");
    fireEvent.press(screen.getByTestId("movement-filter-status-active"));
    await press("movement-filter-apply");
    expect(text("catalogue-results")).toBe("3 résultats");
    await press("movement-catalogue-chip-families");
    expect(text("catalogue-results")).toBe("1 résultat");
    await press("movement-card-jump-card");
    expect(text("catalogue-results")).toBe("3 résultats");
    await act(async () => {
      fireEvent.changeText(screen.getByTestId("movement-catalogue-search"), "zzz");
    });
    await settle();
    expect(text("catalogue-results")).toBe("0 résultat");
  });
});
