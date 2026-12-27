import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { StyleSheet, View } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { Activity } from "@/domain/sessions/Session";
import type { CatalogueSessionRecord } from "@/domain/sessions/SessionRepository";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import { CatalogueScreen } from "@/features/sessions/CatalogueScreen";
import { SessionCommandRow } from "@/features/sessions/SessionCommandRow";
import type { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * PRE-8 (epic E, story E.4) — écran du segment Séances : bascule « Un exercice | Plusieurs »,
 * désélection, état vide réel et liste sans résultat (Q-E6), conservation au retour, réinitialisation
 * à la relance, rangée responsive (Q-E4).
 */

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

let sequence = 0;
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

const record = (id: string, count: number, status: "ACTIVE" | "ARCHIVED" = "ACTIVE"): CatalogueSessionRecord => ({
  id,
  name: `Séance ${id}`,
  color: "#3B82F6",
  labelId: null,
  status,
  archivedAt: null,
  updatedAt: "2026-10-28T08:00:00.000Z",
  structure: { elements: Array.from({ length: count }, () => ({ kind: "EXERCISE" as const, exercise: exercise() })), stopPoints: [] },
});

function renderScreen(records: readonly CatalogueSessionRecord[]) {
  const listCatalogueSessions = jest.fn(async () => records);
  const service = { listCatalogueSessions } as unknown as SessionService;
  const activityService = { listActivityDefinitions: jest.fn(async () => []) } as unknown as ActivityDefinitionService;
  const utils = render(
    <TestSafeAreaProvider>
      <SessionServiceContext.Provider value={service}>
        <ActivityDefinitionServiceContext.Provider value={activityService}>
          <CatalogueScreen />
        </ActivityDefinitionServiceContext.Provider>
      </SessionServiceContext.Provider>
    </TestSafeAreaProvider>,
  );
  return { ...utils, listCatalogueSessions };
}

async function focus() {
  await act(async () => {
    focusEffectHarness.effect?.();
    for (let index = 0; index < 4; index += 1) await Promise.resolve();
  });
}

const shown = () => screen.queryAllByTestId(/^catalogue-session-item-(?!.*-content$)/).map((node) => node.props.testID as string);

beforeEach(() => {
  mockPush.mockClear();
});

// 24/12/2026 : étiquettes. [Bascule « Un exercice | Plusieurs » — remplacée dans le catalogue des séances.]
describe("PRE-8 E.4 — étiquettes du segment Séances", () => {
  // D-723 (Hermann, 27/12/2026) : « Toutes (N) » et la rangée des étiquettes sont retirées ; les pastilles de dimension les remplacent.
  // [« aucune étiquette : collection complète ; 1-2 mouv. ; 3+ mouv. ; toucher l'étiquette active la retire » — remplacé.]
  it("aucune étiquette : collection complète ; ni « Toutes » ni étiquettes de nombre ; pastilles des dimensions", async () => {
    renderScreen([record("un", 1), record("deux", 3), record("vide", 0)]);
    await focus();
    expect(shown()).toEqual(["catalogue-session-item-un", "catalogue-session-item-deux", "catalogue-session-item-vide"]);
    expect(screen.queryByTestId("session-catalogue-chip-all")).toBeNull();
    expect(screen.queryByTestId("session-catalogue-chip-FEW")).toBeNull();
    expect(screen.queryByTestId("session-catalogue-chip-MANY")).toBeNull();
    for (const key of ["specialties", "categories", "bodyZones", "formats", "equipment"]) {
      expect(screen.getByTestId(`session-dimension-filters-pill-${key}`)).toBeTruthy();
    }
  });

  it("Catalogue réellement vide : message existant ; liste sans résultat : message distinct (Q-E6)", async () => {
    const { unmount } = renderScreen([]);
    await focus();
    expect(screen.getByText("Vous verrez ici la liste de vos séances dès que vous aurez commencé à les créer.")).toBeTruthy();
    unmount();
  });

  it("une Séance archivée n'apparaît pas par défaut (Statut Actives)", async () => {
    renderScreen([record("active", 1), record("archivee", 1, "ARCHIVED")]);
    await focus();
    expect(shown()).toEqual(["catalogue-session-item-active"]);
  });

  it("retour d'un parcours : vue conservée, liste relue sans état de chargement ; relance : collection complète", async () => {
    const { listCatalogueSessions, unmount } = renderScreen([record("un", 1), record("deux", 3)]);
    await focus();
    // [Étiquette « 3+ mouv. » — retirée le 27/12/2026 (D-723) ; recherche à la place, conservée de même.]
    fireEvent.changeText(screen.getByTestId("session-catalogue-search"), "deux");
    await focus();
    const list = screen.getByTestId("catalogue-session-list");
    await focus();
    expect(listCatalogueSessions).toHaveBeenCalledTimes(3);
    expect(screen.getByTestId("catalogue-session-list")).toBe(list);
    expect(shown()).toEqual(["catalogue-session-item-deux"]);
    unmount();
    renderScreen([record("un", 1), record("deux", 3)]);
    await focus();
    expect(screen.getByTestId("session-catalogue-search").props.value).toBe("");
    expect(shown()).toHaveLength(2);
  });

  it("la vue ne modifie aucune donnée (seule la lecture est appelée)", async () => {
    const { listCatalogueSessions } = renderScreen([record("un", 1)]);
    await focus();
    // D-723 : ouvrir un menu de pastille et y choisir une option n'écrit rien. Le panneau s'ouvre sur la mesure de la rangée et la
    // mise en page de la pastille (refonte du 27/12/2026), simulées.
    jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation((...args: unknown[]) => {
      (args[0] as (x: number, y: number, width: number, height: number) => void)(16, 200, 343, 44);
    });
    fireEvent(screen.getByTestId("session-dimension-filters-pill-formats-slot"), "layout", { nativeEvent: { layout: { x: 36, y: 0, width: 80, height: 34 } } });
    fireEvent.press(screen.getByTestId("session-dimension-filters-pill-formats-open"));
    fireEvent.press(screen.getByTestId("session-dimension-menu-option-FREE"));
    expect(listCatalogueSessions).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });
});

describe("PRE-8 E.4 — commande Filtre étendue ; PRE-9 CAT.1 — zone de contexte (CE-CAT-CTX-01)", () => {
  const layout = (width: number) => ({ nativeEvent: { layout: { width, height: 44, x: 0, y: 0 } } });
  const renderRow = (summary: string | null, count: string | null = summary === null ? null : "1 filtre") =>
    render(
      <SessionCommandRow
        view={null}
        onToggleView={() => undefined}
        counts={{ SINGLE: 2, MULTIPLE: 3 }}
        results={summary === null ? null : "2 résultats"}
        query=""
        onChangeQuery={() => undefined}
        filterSummary={summary}
        filterCount={count}
        onOpenFilters={() => undefined}
        onResetFilters={() => undefined}
        widenSearch
      />,
    );
  const measure = (available: number, extended?: number) => {
    fireEvent(screen.getByTestId("catalogue-command-row"), "layout", layout(available));
    if (extended !== undefined) fireEvent(screen.getByTestId("catalogue-filter-measure", { includeHiddenElements: true }), "layout", layout(extended));
  };

  it("deuxième ligne de 44 de haut ; commandes et champ centrés sur la même ligne", () => {
    renderRow(null);
    const row = StyleSheet.flatten(screen.getByTestId("catalogue-command-row").props.style);
    expect(row).toMatchObject({ height: 44, alignItems: "center", flexDirection: "row" });
    expect(StyleSheet.flatten(screen.getByTestId("catalogue-context-commands").props.style).alignItems).toBe("center");
  });

  // UI-FAB-01 (D-558, 24/11/2026) : Créer quitte la zone de contexte (bouton flottant). [Filtre, Tri, Créer — remplacé.]
  it("ordre Rechercher, puis Filtre, Tri ; plus de Créer dans la zone", () => {
    renderRow(null);
    const ids = (testID: string) =>
      screen.getByTestId(testID).children.map((child) => (typeof child === "string" ? child : child.props.testID));
    expect(ids("catalogue-command-row")).toEqual(["session-catalogue-search", "catalogue-context-commands"]);
    expect(ids("catalogue-context-commands")).toEqual(["catalogue-filter-action", "catalogue-sort-action"]);
  });

  it("filtre actif : toujours étendu, sur une ligne ; nom du critère s'il tient à côté du champ réduit (107), sinon « 1 filtre » ; aucune croix", () => {
    renderRow("Archivées");
    // 402 pt : 370 disponibles ; UI-FAB-01 : Tri seul après le Filtre — 107 + 12 + pilule + (12 + 34) ≤ disponible.
    // [2 × (12 + 34), Tri et Créer — remplacé.]
    measure(370, 132);
    expect(screen.getByTestId("catalogue-filter-action-summary")).toHaveTextContent("Archivées");
    expect(screen.getByTestId("catalogue-filter-action-edit").props.accessibilityLabel).toBe("Modifier les filtres, Archivées");
    expect(screen.getByTestId("catalogue-filter-action-clear").props.accessibilityLabel).toBe("Réinitialiser les filtres");

    for (const available of [297, 296]) {
      measure(available, 132);
      expect(screen.getByTestId("catalogue-filter-action-summary")).toHaveTextContent(available === 297 ? "Archivées" : "1 filtre");
    }
    measure(370, 206);
    expect(screen.getByTestId("catalogue-filter-action-summary")).toHaveTextContent("1 filtre");
    expect(screen.getByTestId("catalogue-filter-action-edit").props.accessibilityLabel).toBe("Modifier les filtres, 1 filtre");
    // Plus de forme compacte : un seul rond de réinitialisation, celui de la pilule étendue.
    expect(screen.getAllByTestId("catalogue-filter-action-clear")).toHaveLength(1);
  });

  it("plusieurs filtres : « N filtres » dans tous les cas", () => {
    renderRow("3 filtres", "3 filtres");
    measure(328, 132);
    expect(screen.getByTestId("catalogue-filter-action-summary")).toHaveTextContent("3 filtres");
  });

  it("filtre inactif : bouton rond, champ Rechercher élargi (UI-FAB-01 ; [216 — remplacé]) ; filtre actif : champ étendu jusqu'à Filtre (≥ 107, recette du 30/10) et « N résultats »", () => {
    const view = renderRow(null);
    measure(328);
    expect(screen.queryByTestId("catalogue-filter-action-clear")).toBeNull();
    expect(StyleSheet.flatten(screen.getByTestId("session-catalogue-search-field").props.style)).toMatchObject({ flexGrow: 1, flexBasis: 0 });
    expect(screen.queryByTestId("catalogue-results")).toBeNull();
    view.unmount();
    renderRow("Archivées");
    // Recette CAT.1 du 31/10 (cat1r-champ) : la pilule Filtre garde sa largeur, le champ prend le reste.
    expect(StyleSheet.flatten(screen.getByTestId("session-catalogue-search-field").props.style)).toMatchObject({ flexGrow: 1, flexBasis: 0, minWidth: 0 });
    expect(StyleSheet.flatten(screen.getByTestId("catalogue-context-commands").props.style).flexShrink).toBe(0);
    expect(screen.getByTestId("catalogue-results")).toHaveTextContent("2 résultats");
  });
});
