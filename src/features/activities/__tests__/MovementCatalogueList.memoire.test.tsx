import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Animated, StyleSheet } from "react-native";

import type { Movement } from "@/domain/activities/Movement";
import type { BodyZone } from "@/domain/body-zones/BodyZone";
import type { BodyZoneRepository } from "@/domain/body-zones/BodyZoneRepository";
import type { Category } from "@/domain/categories/Category";
import type { CategoryRepository } from "@/domain/categories/CategoryRepository";
import { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import { MovementCatalogueContext } from "@/features/activities/MovementCatalogueContext";
import { MovementCatalogueGrid } from "@/features/activities/MovementCatalogueGrid";
import { MovementCatalogueList } from "@/features/activities/MovementCatalogueList";
import type { MovementCatalogueSummary } from "@/features/activities/movementCatalogueCounters";
import { EMPTY_MOVEMENT_FILTERS } from "@/features/activities/movementCatalogueView";
import { MOTION_FADE_DURATION_MS } from "@/features/sessions/compositionMotion";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { noteDatabaseWrite, resetDatabaseWriteTrackingForTests, trackDatabaseWrites } from "@/shared/utils/writeVersion";

/**
 * Décision de Hermann du 27/12/2026 (vidéo iPhone, passage Séances → Mouvements ; question : « Veux-tu que, lorsque le catalogue
 * des Mouvements est déjà en mémoire, la liste s'affiche immédiatement sans écran vide, sans roue de chargement et sans fondu
 * d'arrivée ? » ; réponse : « Oui ») — mission PERF-MOUVEMENTS-AFFICHAGE-IMMEDIAT :
 * - catalogue en mémoire : liste, repères des cartes, compteurs et catégories rendus dès le premier rendu, sans roue ni fondu ;
 * - catalogue non lu : roue puis liste, fondu d'apparition, comme avant ;
 * - après une écriture : relecture ; une liste montée garde son affichage pendant la relecture.
 * Les rendus vérifiés « dès le premier rendu » le sont sans attendre aucune promesse (aucun `await` entre le rendu et l'assertion).
 */

jest.mock("@/infrastructure/media/VideoPoster", () => ({ generateVideoPoster: jest.fn(async () => null) }));

const NOW = "2026-12-27T09:00:00.000Z";
const CATEGORY: Category = {
  id: "cardio",
  name: "Cardio",
  canonicalKey: "cardio",
  color: "#3B82F6",
  isPredefined: true,
  displayOrder: 1,
  isActive: true,
  createdAt: NOW,
};
const ZONE: BodyZone = { id: "cuisses", name: "Cuisses" } as BodyZone;

let database: NodeSqliteDatabase;
let movementRepository: SqliteMovementRepository;
let service: ActivityDefinitionService;
let searches: number;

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

beforeEach(async () => {
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  let sequence = 0;
  movementRepository = new SqliteMovementRepository(database, () => `grp-${++sequence}`, () => NOW);
  await movementRepository.create(movement("burpee", "Burpees"));
  await movementRepository.create(movement("squat", "Squats"));
  searches = 0;
  const search = movementRepository.search.bind(movementRepository);
  movementRepository.search = (query: string) => {
    searches += 1;
    return search(query);
  };
  const categories = { listAll: async () => [CATEGORY] } as unknown as CategoryRepository;
  const zones = { listAll: async () => [ZONE] } as unknown as BodyZoneRepository;
  service = new ActivityDefinitionService(categories, zones, undefined, undefined, movementRepository);
  // Rôle d'`ExpoDatabase` dans l'application : suivi des écritures actif.
  trackDatabaseWrites();
  jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
});

afterEach(() => {
  jest.restoreAllMocks();
  resetDatabaseWriteTrackingForTests();
  database.close();
});

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

/** Lecture préalable (autre écran, ou passage précédent sur le segment) : catalogue et référentiels en mémoire. */
async function warm() {
  await service.movementCatalogue!.listEntries();
  await service.listCategories();
  await service.listBodyZones();
}

const opacity = () => StyleSheet.flatten(screen.getByTestId("movement-catalogue-appear").props.style).opacity as number;

function renderList(onSummaryChange: (summary: MovementCatalogueSummary | null) => void = jest.fn(), fromMemory = true) {
  return render(
    <ActivityDefinitionServiceContext.Provider value={service}>
      <MovementCatalogueList
        fromMemory={fromMemory}
        reloadToken={0}
        query=""
        filters={EMPTY_MOVEMENT_FILTERS}
        onOpenMovement={jest.fn()}
        onCreateVariant={jest.fn()}
        onSummaryChange={onSummaryChange}
      />
    </ActivityDefinitionServiceContext.Provider>,
  );
}

describe("catalogue des Mouvements déjà en mémoire (décision du 27/12/2026)", () => {
  it("liste, repères et compteurs dès le premier rendu, sans roue de chargement ni fondu d'apparition", async () => {
    await warm();
    const timing = jest.spyOn(Animated, "timing");
    const onSummaryChange = jest.fn<(summary: MovementCatalogueSummary | null) => void>();
    const readsBefore = searches;
    renderList(onSummaryChange);
    // Aucune attente : premier rendu.
    expect(screen.queryByTestId("movement-catalogue-loading")).toBeNull();
    expect(screen.getByTestId("movement-catalogue-list")).toBeTruthy();
    expect(screen.getByTestId("movement-card-burpee-card")).toBeTruthy();
    expect(screen.getByTestId("movement-card-squat-card")).toBeTruthy();
    expect(screen.getByTestId("movement-card-category-name-burpee").props.children).toBe("Cardio");
    expect(screen.getAllByText("Cuisses", { exact: false })).toHaveLength(2);
    expect(onSummaryChange).toHaveBeenCalledTimes(1);
    expect(onSummaryChange.mock.calls[0][0]).toMatchObject({ movements: 2, all: 2 });
    // Aucun fondu ni montée : la liste est affichée à sa place.
    expect(opacity()).toBe(1);
    const transform = StyleSheet.flatten(screen.getByTestId("movement-catalogue-appear").props.style).transform as { translateY: unknown }[];
    expect(transform[0].translateY).toBe(0);
    await settle();
    expect(timing.mock.calls.some(([, config]) => config.duration === MOTION_FADE_DURATION_MS && config.toValue === 1)).toBe(false);
    expect(opacity()).toBe(1);
    // Lecture gardée : aucune nouvelle lecture en base, compteurs inchangés.
    expect(searches).toBe(readsBefore);
    expect(onSummaryChange).toHaveBeenCalledTimes(1);
  });

  it("catalogue non lu : roue de chargement puis liste, avec le fondu d'apparition, comme avant", async () => {
    const timing = jest.spyOn(Animated, "timing");
    const onSummaryChange = jest.fn<(summary: MovementCatalogueSummary | null) => void>();
    renderList(onSummaryChange);
    expect(screen.getByTestId("movement-catalogue-loading")).toBeTruthy();
    expect(screen.queryByTestId("movement-catalogue-list")).toBeNull();
    expect(onSummaryChange).toHaveBeenLastCalledWith(null);
    await settle();
    expect(screen.queryByTestId("movement-catalogue-loading")).toBeNull();
    expect(screen.getByTestId("movement-card-burpee-card")).toBeTruthy();
    expect(timing.mock.calls.some(([, config]) => config.duration === MOTION_FADE_DURATION_MS && config.toValue === 1)).toBe(true);
    expect(opacity()).toBe(0);
  });

  it("sans `fromMemory` (sélection, Bibliothèques) : roue de chargement même si le catalogue est en mémoire, comme avant", async () => {
    await warm();
    renderList(jest.fn(), false);
    expect(screen.getByTestId("movement-catalogue-loading")).toBeTruthy();
    await settle();
    expect(screen.getByTestId("movement-card-burpee-card")).toBeTruthy();
  });

  it("après une écriture : relecture au montage (roue), et une liste montée garde son affichage pendant la relecture", async () => {
    await warm();
    await movementRepository.create(movement("gainage", "Gainage"));
    noteDatabaseWrite();
    const readsBefore = searches;
    const { unmount } = renderList();
    // Lecture périmée : rien n'est montré depuis la mémoire.
    expect(screen.getByTestId("movement-catalogue-loading")).toBeTruthy();
    await settle();
    expect(searches).toBe(readsBefore + 1);
    expect(screen.getByTestId("movement-card-gainage-card")).toBeTruthy();
    unmount();

    // Nouveau montage sans écriture depuis : immédiat, nouvelle fiche comprise.
    renderList();
    expect(screen.queryByTestId("movement-catalogue-loading")).toBeNull();
    expect(screen.getByTestId("movement-card-gainage-card")).toBeTruthy();
    await settle();

    // Écriture pendant que la liste est montée, puis nouveau jeton : relecture, la liste reste affichée.
    await movementRepository.create(movement("pompes", "Pompes"));
    noteDatabaseWrite();
    screen.rerender(
      <ActivityDefinitionServiceContext.Provider value={service}>
        <MovementCatalogueList
          fromMemory
          reloadToken={1}
          query=""
          filters={EMPTY_MOVEMENT_FILTERS}
          onOpenMovement={jest.fn()}
          onCreateVariant={jest.fn()}
        />
      </ActivityDefinitionServiceContext.Provider>,
    );
    expect(screen.queryByTestId("movement-catalogue-loading")).toBeNull();
    expect(screen.getByTestId("movement-card-gainage-card")).toBeTruthy();
    await settle();
    expect(screen.getByTestId("movement-card-pompes-card")).toBeTruthy();
  });

  it("grille : catalogue en mémoire affiché dès le premier rendu, sans roue ; non lu : roue puis grille", async () => {
    const renderGrid = () =>
      render(
        <ActivityDefinitionServiceContext.Provider value={service}>
          <MovementCatalogueGrid fromMemory reloadToken={0} query="" filters={EMPTY_MOVEMENT_FILTERS} onOpenMovement={jest.fn()} />
        </ActivityDefinitionServiceContext.Provider>,
      );
    const cold = renderGrid();
    expect(screen.getByTestId("movement-catalogue-loading")).toBeTruthy();
    await settle();
    expect(screen.getByTestId("movement-catalogue-grid-list")).toBeTruthy();
    cold.unmount();

    await warm();
    renderGrid();
    expect(screen.queryByTestId("movement-catalogue-loading")).toBeNull();
    expect(screen.getByTestId("movement-catalogue-grid-list")).toBeTruthy();
    expect(screen.getByText("Burpees")).toBeTruthy();
  });

  it("zone de contexte : catégories présentes dès le premier rendu quand le référentiel est en mémoire", async () => {
    const renderContext = () =>
      render(
        <ActivityDefinitionServiceContext.Provider value={service}>
          <MovementCatalogueContext
            reloadToken={0}
            summary={{ families: 0, movements: 2, displayed: 2, all: 2 }}
            familiesActive={false}
            categoryIds={new Set()}
            onAll={jest.fn()}
            onToggleFamilies={jest.fn()}
            onChangeCategories={jest.fn()}
            query=""
            onChangeQuery={jest.fn()}
            filter={null}
            results={null}
            view="LIST"
            onChangeView={jest.fn()}
          />
        </ActivityDefinitionServiceContext.Provider>,
      );
    const cold = renderContext();
    expect(screen.queryByTestId("movement-catalogue-chip-cardio")).toBeNull();
    await settle();
    expect(screen.getByTestId("movement-catalogue-chip-cardio")).toBeTruthy();
    cold.unmount();

    renderContext();
    expect(screen.getByTestId("movement-catalogue-chip-cardio")).toBeTruthy();
  });
});
