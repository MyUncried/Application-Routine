import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { Activity } from "@/domain/sessions/Session";
import type { CatalogueSessionRecord } from "@/domain/sessions/SessionRepository";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { PendingFilterSheet } from "@/features/activities/FilterSheetRoute";
import { releaseFilterSheet } from "@/features/activities/filterSheetRelay";
import { CatalogueScreen } from "@/features/sessions/CatalogueScreen";
import type { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * PRE-8 (epic E, story E.6) — filtres du segment Séances dans l'écran : application, annulation,
 * réinitialisation (vue conservée), archives, combinaison avec les vues, aucun résultat.
 */

const focusEffectHarness: { effect: (() => (() => void) | void) | null } = { effect: null };
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return {
    ...actual,
    useFocusEffect: (effect: () => (() => void) | void) => {
      focusEffectHarness.effect = effect;
    },
    useRouter: () => ({ push: jest.fn(), setParams: jest.fn() }),
    useLocalSearchParams: () => ({}),
  };
});

let sequence = 0;
const exercise = (categoryId: string, bodyZoneIds: readonly string[]): Activity => ({
  id: `ex-${++sequence}`,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  position: 0,
  name: "Ex",
  executionParameters: durationParameters(30),
  postActivityRecoverySeconds: null,
  instruction: null,
  bodyZoneIds,
  categoryId,
  media: [],
});

const record = (id: string, exercises: readonly Activity[], status: "ACTIVE" | "ARCHIVED" = "ACTIVE"): CatalogueSessionRecord => ({
  id,
  name: `Séance ${id}`,
  color: "#3B82F6",
  labelId: null,
  status,
  archivedAt: null,
  updatedAt: "2026-10-28T08:00:00.000Z",
  structure: { elements: exercises.map((item) => ({ kind: "EXERCISE" as const, exercise: item })), stopPoints: [] },
});

const RECORDS = [
  record("genou", [exercise("mobilite", ["dos"]), exercise("renfo", ["genoux"]), exercise("renfo", ["genoux"])]),
  record("seul", [exercise("renfo", ["dos"])]),
  record("archivee", [exercise("mobilite", ["genoux"])], "ARCHIVED"),
];

function renderScreen() {
  const service = { listCatalogueSessions: jest.fn(async () => RECORDS) } as unknown as SessionService;
  const activityService = {
    listActivityDefinitions: jest.fn(async () => []),
    // D-722 (27/12/2026) : référentiels des pastilles (mêmes valeurs que la feuille).
    listCategories: jest.fn(async () => [
      { id: "mobilite", name: "Mobilité", color: "#2E9B62", isActive: true },
      { id: "renfo", name: "Renforcement", color: "#E5484D", isActive: true },
    ]),
    listBodyZones: jest.fn(async () => [
      { id: "dos", name: "Dos", isActive: true, createdAt: "x" },
      { id: "genoux", name: "Genoux", isActive: true, createdAt: "x" },
    ]),
  } as unknown as ActivityDefinitionService;
  const referentials = {
    listCategories: jest.fn(async () => [
      { id: "mobilite", name: "Mobilité", color: "#2E9B62", isActive: true },
      { id: "renfo", name: "Renforcement", color: "#E5484D", isActive: true },
    ]),
    listBodyZones: jest.fn(async () => [
      { id: "dos", name: "Dos", isActive: true, createdAt: "x" },
      { id: "genoux", name: "Genoux", isActive: true, createdAt: "x" },
    ]),
    listLabels: jest.fn(async () => []),
  } as unknown as ReferentialService;
  releaseFilterSheet();
  render(
    <TestSafeAreaProvider>
      <SessionServiceContext.Provider value={service}>
        <ReferentialServiceContext.Provider value={referentials}>
          <ActivityDefinitionServiceContext.Provider value={activityService}>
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

async function flush() {
  await act(async () => {
    for (let index = 0; index < 6; index += 1) await Promise.resolve();
  });
}

async function focus() {
  await act(async () => {
    focusEffectHarness.effect?.();
  });
  await flush();
}

const shown = () =>
  screen.queryAllByTestId(/^catalogue-session-item-(?!.*-content$)/).map((node) => (node.props.testID as string).replace("catalogue-session-item-", ""));

async function openSheet() {
  fireEvent.press(screen.getByTestId("catalogue-filter-action"));
  await flush();
}

// D-734, compléments § 4 (Hermann, 02/01/2027) : grande fenêtre Filtres — « Voir les N séances » applique et ferme (plus de ✓) ;
// Zones et Spécialité en bandes (toucher la bande, puis la pastille).
describe("PRE-8 E.6 — filtres dans l'écran", () => {
  it("Filtrer actif sur le segment Séances : ouvre le panneau ; ✕ ferme sans appliquer", async () => {
    renderScreen();
    await focus();
    expect(shown()).toEqual(["genou", "seul"]);
    await openSheet();
    fireEvent.press(screen.getByTestId("session-filter-status-archived"));
    fireEvent.press(screen.getByTestId("session-filter-close"));
    expect(screen.queryByTestId("session-filter-sheet")).toBeNull();
    expect(shown()).toEqual(["genou", "seul"]);
  });

  it("Statut Archivées : seules les archivées ; résumé dans la commande étendue", async () => {
    renderScreen();
    await focus();
    await openSheet();
    fireEvent.press(screen.getByTestId("session-filter-status-archived"));
    fireEvent.press(screen.getByTestId("session-filter-results"));
    expect(shown()).toEqual(["archivee"]);
    // D-722 / D-723 (27/12/2026) : bouton rond plein dès qu'un filtre est actif (le Statut reste dans la feuille, sans pastille).
    // [Résumé « Archivées » dans la commande étendue — remplacé.]
    expect(screen.getByTestId("catalogue-filter-action").props.accessibilityLabel).toBe("Effacer tous les filtres");
  });

  // D-723 (27/12/2026) : étiquettes de nombre retirées ; le bouton rond plein efface tous les filtres en un toucher.
  // [« réinitialiser en un toucher conserve les étiquettes » — remplacé.]
  it("Catégorie Mobilité ET Zone Genoux (exercices différents) ; le bouton rond plein efface tout en un toucher", async () => {
    renderScreen();
    await focus();
    await openSheet();
    fireEvent.press(screen.getByTestId("session-filter-section-CATEGORIES-toggle"));
    fireEvent.press(screen.getByTestId("session-filter-category-mobilite"));
    fireEvent.press(screen.getByTestId("session-filter-section-BODY_ZONES-band-bas-toggle"));
    fireEvent.press(screen.getByTestId("session-filter-section-BODY_ZONES-option-genoux"));
    fireEvent.press(screen.getByTestId("session-filter-results"));
    expect(shown()).toEqual(["genou"]);
    // Pastilles actives : « Mobilité », « Genoux ».
    expect(screen.getByTestId("session-dimension-filters-pill-categories-label")).toHaveTextContent("Mobilité");
    expect(screen.getByTestId("session-dimension-filters-pill-bodyZones-label")).toHaveTextContent("Genoux");

    fireEvent.press(screen.getByTestId("catalogue-filter-action"));
    expect(screen.getByTestId("session-dimension-filters-pill-categories-label")).toHaveTextContent("Catégorie");
    expect(shown()).toEqual(["genou", "seul"]);
  });

  // [« filtres combinés aux étiquettes » — étiquettes retirées le 27/12/2026 (D-723) ; même message, filtres combinés entre eux.]
  it("filtres combinés : aucun résultat, message distinct (Q-E6)", async () => {
    renderScreen();
    await focus();
    await openSheet();
    fireEvent.press(screen.getByTestId("session-filter-section-CATEGORIES-toggle"));
    fireEvent.press(screen.getByTestId("session-filter-category-mobilite"));
    fireEvent.press(screen.getByTestId("session-filter-section-BODY_ZONES-band-tronc-toggle"));
    fireEvent.press(screen.getByTestId("session-filter-section-BODY_ZONES-option-dos"));
    fireEvent.press(screen.getByTestId("session-filter-section-BODY_ZONES-band-bas-toggle"));
    fireEvent.press(screen.getByTestId("session-filter-section-BODY_ZONES-option-genoux"));
    fireEvent.press(screen.getByTestId("session-filter-section-SPECIALTIES-band-sante-toggle"));
    fireEvent.press(screen.getByTestId("session-filter-section-SPECIALTIES-option-yoga"));
    fireEvent.press(screen.getByTestId("session-filter-results"));
    expect(shown()).toEqual([]);
    expect(screen.getByTestId("catalogue-session-no-match")).toHaveTextContent("Aucune séance ne correspond aux filtres.");
  });

  // D-722 § 1 (27/12/2026) : filtre actif, le bouton rond efface tout au lieu d'ouvrir la feuille (accès à la feuille dans ce cas :
  // DSF § 7, À clarifier). [« réouverture : les sections portant un filtre sont ouvertes » — inaccessible, remplacé.]
  it("filtre actif : le bouton rond efface tous les filtres sans ouvrir la feuille", async () => {
    renderScreen();
    await focus();
    await openSheet();
    fireEvent.press(screen.getByTestId("session-filter-section-BODY_ZONES-band-tronc-toggle"));
    fireEvent.press(screen.getByTestId("session-filter-section-BODY_ZONES-option-dos"));
    fireEvent.press(screen.getByTestId("session-filter-results"));
    await flush();
    expect(shown()).toEqual(["genou", "seul"]);
    fireEvent.press(screen.getByTestId("catalogue-filter-action"));
    await flush();
    expect(screen.queryByTestId("session-filter-sheet")).toBeNull();
    expect(screen.getByTestId("catalogue-filter-action").props.accessibilityLabel).toBe("Filtres");
  });
});
