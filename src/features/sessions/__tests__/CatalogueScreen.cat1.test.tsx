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

/**
 * PRE-9 CAT.1 (spécification « Zones de contexte des Catalogues » du 30/10/2026 ; CE-CAT-CTX-01 ;
 * Figma `10266:20575`, `10465:23141`, `10495:24099`, `1992:9910`, `4549:6742`) — zones de contexte
 * dans l'écran : géométrie de la bande, ligne « Tous (N) · Familles (N) · catégories » des Mouvements (nouvelle
 * présentation du 23/12/2026 ; compteurs « N familles · N mouvements » — remplacés sur cet écran), étiquettes des Séances (24/12/2026),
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

beforeEach(async () => {
  mockPush.mockClear();
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
});

afterEach(() => {
  database.close();
});

// Nouvelle présentation du catalogue des séances (Hermann, 24/12/2026) : recherche, Filtre et Tri à y = 106 ; étiquettes à y = 147.
// [Bascule « Un exercice N · Plusieurs N », « N résultats » et rangée de commandes à y = 141 (CE-CAT-CTX-01) — remplacés sur cet écran,
// conservés par la sélection de la Planification (`SessionCommandRow`).]
describe("Catalogue des Séances — zone de contexte (24/12/2026)", () => {
  const chipLabel = (chip: string) => text(`session-catalogue-chip-${chip}-label`);
  const active = (chip: string) => screen.getByTestId(`session-catalogue-chip-${chip}`).props.accessibilityState.selected as boolean;
  const chips = () => screen.queryAllByTestId(/^session-catalogue-chip-(?!.*-label$)/).map((node) => (node.props.testID as string).replace("session-catalogue-chip-", ""));
  const formatted = (id: string, count: number, key: "TABATA" | "AMRAP"): CatalogueSessionRecord => ({
    ...record(id, id, 0),
    structure: {
      elements: [{ kind: "CIRCUIT", circuit: { id: `c-${id}`, repeatCount: 1, nature: "TOURS", format: { key, settings: {} }, exercises: Array.from({ length: count }, exercise) } }],
      stopPoints: [],
    } as unknown as CatalogueSessionRecord["structure"],
  });

  it("géométrie : bande inchangée ; recherche, Filtre, Tri sur la ligne 1 ; étiquettes de 30 sur la ligne 2 ; ni bascule ni « N résultats »", async () => {
    renderScreen();
    await focus();
    expect(StyleSheet.flatten(screen.getByTestId("screen-context-band").props.style)).toMatchObject({ height: 115, paddingHorizontal: 16 });
    const line1 = screen.getByTestId("session-catalogue-context-line1");
    expect(StyleSheet.flatten(line1.props.style)).toMatchObject({ top: 9, height: 44, gap: 10 });
    for (const testID of ["session-catalogue-search", "catalogue-filter-action", "catalogue-sort-action"]) expect(within(line1).getByTestId(testID)).toBeTruthy();
    expect(screen.getByTestId("session-catalogue-search").props.placeholder).toBe("Rechercher une séance…");
    expect(StyleSheet.flatten(screen.getByTestId("session-catalogue-chip-all").props.style)).toMatchObject({ height: 30, borderRadius: 15 });
    expect(screen.queryByTestId("catalogue-session-view-SINGLE")).toBeNull();
    expect(screen.queryByTestId("catalogue-results")).toBeNull();
  });

  it("« Toutes (N) », « 1-2 mouv. », « 3+ mouv. » : une étiquette de nombre à la fois ; touchée de nouveau, ou « Toutes », elle se retire", async () => {
    renderScreen();
    await focus();
    expect(["all", "FEW", "MANY"].map(chipLabel)).toEqual(["Toutes (3)", "1-2 mouv.", "3+ mouv."]);
    expect(active("all")).toBe(true);
    await press("session-catalogue-chip-FEW");
    expect(sessionsShown()).toEqual(["emom", "tabata"]);
    expect(chipLabel("all")).toBe("Toutes (3)");
    await press("session-catalogue-chip-MANY");
    expect(active("FEW")).toBe(false);
    expect(sessionsShown()).toEqual(["genou"]);
    await press("session-catalogue-chip-MANY");
    expect(active("all")).toBe(true);
    await press("session-catalogue-chip-FEW");
    await press("session-catalogue-chip-all");
    expect(sessionsShown()).toEqual(["genou", "emom", "tabata"]);
  });

  it("formats : seuls ceux des séances affichables, dans l'ordre des Formats ; un format et un nombre se combinent", async () => {
    renderScreen([formatted("a", 3, "AMRAP"), formatted("t1", 1, "TABATA"), formatted("t3", 3, "TABATA"), record("libre", "Libre", 3)]);
    await focus();
    expect(chips()).toEqual(["all", "FEW", "MANY", "TABATA", "AMRAP"]);
    await press("session-catalogue-chip-TABATA");
    expect(sessionsShown()).toEqual(["t1", "t3"]);
    await press("session-catalogue-chip-MANY");
    expect(sessionsShown()).toEqual(["t3"]);
    expect([active("TABATA"), active("MANY"), active("all")]).toEqual([true, true, false]);
    await press("session-catalogue-chip-AMRAP");
    expect(active("TABATA")).toBe(false);
    expect(sessionsShown()).toEqual(["a"]);
    await press("session-catalogue-chip-all");
    expect(sessionsShown()).toHaveLength(4);
  });

  it("pastille d'un format : teinte du format au repos, sa teinte foncée sélectionnée ; « Toutes » et les nombres inchangés (24/12/2026)", async () => {
    renderScreen([formatted("a", 3, "AMRAP"), formatted("t1", 1, "TABATA")]);
    await focus();
    const background = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style).backgroundColor;
    expect(background("session-catalogue-chip-AMRAP")).toBe("#D0DAF7");
    expect(background("session-catalogue-chip-TABATA")).toBe("#F8C6C6");
    expect(background("session-catalogue-chip-FEW")).toBe(background("session-catalogue-chip-MANY"));
    await press("session-catalogue-chip-AMRAP");
    expect(background("session-catalogue-chip-AMRAP")).toBe("#4D5898");
  });

  it("recherche et filtre cumulés aux étiquettes ; « Toutes » suit la recherche ; champ « Rechercher… » avec un filtre", async () => {
    renderScreen();
    await focus();
    await act(async () => {
      fireEvent.changeText(screen.getByTestId("session-catalogue-search"), "matin");
    });
    expect(chipLabel("all")).toBe("Toutes (1)");
    await press("session-catalogue-chip-MANY");
    expect(screen.getByTestId("catalogue-session-no-match")).toHaveTextContent("Aucune séance ne correspond à la recherche.");
    await press("catalogue-filter-action");
    expect(mockPush).toHaveBeenLastCalledWith("/catalogue-filters");
    fireEvent.press(screen.getByTestId("session-filter-status-archived"));
    await press("session-filter-apply");
    expect(sessionsShown()).toEqual(["mobilite"]);
    expect(screen.getByTestId("session-catalogue-search").props.placeholder).toBe("Rechercher…");
    await press("catalogue-filter-action-clear");
    expect(active("MANY")).toBe(true);
    expect(screen.getByTestId("session-catalogue-search").props.value).toBe("matin");
  });

  it("Catalogue vide : « Toutes (0) », aucun format", async () => {
    renderScreen([]);
    await focus();
    expect(chipLabel("all")).toBe("Toutes (0)");
    expect(chips()).toEqual(["all", "FEW", "MANY"]);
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
