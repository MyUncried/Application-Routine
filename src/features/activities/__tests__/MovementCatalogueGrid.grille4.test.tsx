import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Dimensions, FlatList, StyleSheet } from "react-native";

import type { Movement } from "@/domain/activities/Movement";
import { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import { MOVEMENT_GRID, MovementCatalogueGrid, movementGridCardWidth } from "@/features/activities/MovementCatalogueGrid";
import { EMPTY_MOVEMENT_FILTERS } from "@/features/activities/movementCatalogueView";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteBodyZoneRepository } from "@/infrastructure/database/repositories/SqliteBodyZoneRepository";
import { SqliteCategoryRepository } from "@/infrastructure/database/repositories/SqliteCategoryRepository";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { colors } from "@/shared/ui/tokens";

/**
 * Grille du catalogue des Mouvements à deux colonnes — nouvelle présentation de Hermann du 23/12/2026 (ch07 et ch13,
 * CE-MVT-03 ; Figma `12530:27177`, carte `15780:31060`) [quatre colonnes, 16/11/2026 — remplacées] : dimensions, étiquette
 * de catégorie, nom et zones sans niveau ni description, feuille unique de la pile repliée, pile déployée dans le flux, badge « New » réduit à 62 %. Le rendu se
 * juge sur iPhone (Hermann) ; ici, la structure et les valeurs.
 */

jest.mock("@/infrastructure/media/VideoPoster", () => ({ generateVideoPoster: jest.fn(async () => null) }));

const NOW = "2026-11-16T09:00:00.000Z";
let database: NodeSqliteDatabase;
let sequence = 0;
const movements = () => new SqliteMovementRepository(database, () => `grp-${++sequence}`, () => NOW);
const service = () =>
  new ActivityDefinitionService(new SqliteCategoryRepository(database), new SqliteBodyZoneRepository(database), undefined, undefined, movements());
/** Largeur d'une carte dans la fenêtre du test. */
const WIDTH = movementGridCardWidth(Dimensions.get("window").width);

const movement = (id: string, name: string): Movement => ({
  id,
  name,
  description: "Première étape",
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
  sequence = 0;
  jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
});

afterEach(() => {
  jest.restoreAllMocks();
  database.close();
});

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

const onOpen = jest.fn();
async function renderGrid(props: Partial<Parameters<typeof MovementCatalogueGrid>[0]> = {}) {
  onOpen.mockClear();
  render(
    <ActivityDefinitionServiceContext.Provider value={service()}>
      <MovementCatalogueGrid reloadToken={0} query="" filters={EMPTY_MOVEMENT_FILTERS} onOpenMovement={onOpen} {...props} />
    </ActivityDefinitionServiceContext.Provider>,
  );
  await settle();
}

/** Famille Squats assistés (1) / Squats (2) / Squats sautés (3) ; Fentes avant et Gainage indépendants. */
async function seed() {
  const repository = movements();
  await repository.create(movement("squat", "Squats"));
  await repository.create(movement("fentes", "Fentes avant"));
  await repository.create(movement("gainage", "Gainage sur les genoux"));
  await repository.createVariant(movement("assist", "Squats assistés"), "squat", "BEFORE_ORIGIN");
  await repository.createVariant(movement("jump", "Squats sautés"), "squat", "AFTER_ORIGIN");
}

const style = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style) as Record<string, unknown>;
const press = async (testID: string) => {
  await act(async () => {
    fireEvent.press(screen.getByTestId(testID));
  });
  await settle();
};

describe("Grille à deux colonnes — dimensions (CE-MVT-03, Carte)", () => {
  it("deux colonnes séparées de 12, rangées séparées de 16 ; carte de 179 sur 402, photo de 115 sur toute la largeur", async () => {
    await seed();
    await renderGrid();
    const list = screen.UNSAFE_getByType(FlatList);
    expect(list.props.numColumns).toBe(2);
    expect(StyleSheet.flatten(list.props.columnWrapperStyle)).toMatchObject({ gap: 12 });
    expect(StyleSheet.flatten(list.props.contentContainerStyle)).toMatchObject({ paddingHorizontal: 16 });
    expect(movementGridCardWidth(402)).toBe(179);
    // La case porte l'écart de 16 sous sa carte ; sa hauteur suit la rangée (nom sur une ou deux lignes).
    expect(style("movement-grid-cell-fentes")).toMatchObject({ width: WIDTH, paddingBottom: MOVEMENT_GRID.rowGap });
    expect(style("movement-grid-surface-fentes")).toMatchObject({ flexGrow: 1, minHeight: 177, borderRadius: 12, backgroundColor: colors.background });
    expect(style("movement-grid-photo-fentes")).toMatchObject({ width: "100%", height: 115 });
  });

  it("étiquette de la catégorie en bas à gauche de la photo ; nom Semi Bold 15 sur deux lignes au plus ; zones ; ni niveau, ni description", async () => {
    await seed();
    await renderGrid();
    const name = screen.getByTestId("movement-grid-name-gainage");
    expect(name.props.numberOfLines).toBe(2);
    expect(name.props.children).toBe("Gainage sur les genoux");
    expect(StyleSheet.flatten(name.props.style)).toMatchObject({ fontFamily: "Inter_600SemiBold", fontSize: 15, marginTop: 8, marginHorizontal: 10 });
    expect(style("movement-grid-category-gainage")).toMatchObject({ position: "absolute", left: 6, bottom: 6, height: 19 });
    expect(screen.getByTestId("movement-grid-category-gainage")).toHaveTextContent("Cardio");
    expect(screen.getByTestId("movement-grid-zones-gainage").props).toMatchObject({ children: "Cuisses", numberOfLines: 1 });
    // Pile repliée (tête Squats sautés, niveau 3) et cartes seules : aucun niveau, aucune description.
    expect(screen.queryByText(/Niveau/)).toBeNull();
    expect(screen.queryByText("Première étape")).toBeNull();
  });
});

describe("Position sur une fiche nouvelle (D-510, règle 8)", () => {
  it("la grille se place sur la rangée de la fiche, sous la zone de contexte, puis la cible est rendue", async () => {
    await seed();
    const scrollToIndex = jest.spyOn(FlatList.prototype, "scrollToIndex").mockImplementation(() => undefined);
    const onScrollTargetHandled = jest.fn();
    // Fentes avant, Gainage sur les genoux / pile Squats sautés : la pile est sur la deuxième rangée.
    await renderGrid({ scrollTarget: "assist", onScrollTargetHandled, topInset: 31 });
    expect(scrollToIndex).toHaveBeenCalledWith({ index: 1, viewOffset: 35, animated: false });
    expect(onScrollTargetHandled).toHaveBeenCalledWith("assist");
  });
});

describe("Pile (CE-MVT-03) : une seule feuille repliée ; dépliée dans le flux, liseré, repli", () => {
  it("repliée : une seule feuille sous la tête, 4 plus bas, 5 de chaque côté ; appui : niveaux dans le flux, liseré, feuille retirée ; appui sur le liseré : repliée", async () => {
    await seed();
    await renderGrid();
    // Tête : rang le plus haut (Squats sautés).
    expect(screen.getByTestId("movement-grid-card-jump")).toBeTruthy();
    expect(screen.queryByTestId("movement-grid-card-squat")).toBeNull();
    expect(screen.queryAllByTestId(/^movement-grid-leaf-/)).toHaveLength(1);
    expect(style("movement-grid-leaf-jump")).toMatchObject({ position: "absolute", top: 4, left: 5, bottom: -4, right: 5 });
    expect(screen.getByTestId("movement-grid-card-jump").props.accessibilityLabel).toBe("Squats sautés, 3 niveaux affichés");

    await press("movement-grid-card-jump");
    expect(onOpen).not.toHaveBeenCalled();
    expect(screen.queryAllByTestId(/^movement-grid-leaf-/)).toHaveLength(0);
    const order = screen.getAllByTestId(/^movement-grid-card-/).map((node) => String(node.props.testID).replace("movement-grid-card-", ""));
    expect(order.slice(order.indexOf("jump"), order.indexOf("jump") + 3)).toEqual(["jump", "squat", "assist"]);
    // Liseré : sous chaque niveau, prolongé jusqu'au niveau suivant de la même rangée ; centré dans l'écart de 16.
    expect(style("movement-grid-rail-jump")).toMatchObject({ bottom: 6.5, height: 3, borderRadius: 2, backgroundColor: "rgba(5, 8, 229, 0.6)" });
    const rails = ["jump", "squat", "assist"].map((id) => style(`movement-grid-rail-${id}`).width);
    const firstIndex = order.indexOf("jump");
    rails.forEach((width, rank) => {
      const column = (firstIndex + rank) % 2;
      expect(width).toBe(rank < 2 && column < 1 ? WIDTH + 12 : WIDTH);
    });
    expect(screen.queryByTestId("movement-grid-rail-fentes")).toBeNull();

    // Un niveau s'ouvre ; un appui sur le liseré replie la pile.
    await press("movement-grid-card-squat");
    expect(onOpen).toHaveBeenCalledWith("squat");
    await press("movement-grid-rail-assist");
    expect(screen.queryByTestId("movement-grid-card-squat")).toBeNull();
    expect(screen.queryAllByTestId(/^movement-grid-leaf-/)).toHaveLength(1);
  });

  it("compteur « mouvements » : toutes les piles se déplient, comme en liste", async () => {
    await seed();
    await renderGrid({ counter: null });
    expect(screen.queryByTestId("movement-grid-card-squat")).toBeNull();
    screen.rerender(
      <ActivityDefinitionServiceContext.Provider value={service()}>
        <MovementCatalogueGrid reloadToken={0} query="" filters={EMPTY_MOVEMENT_FILTERS} onOpenMovement={onOpen} counter="MOVEMENTS" />
      </ActivityDefinitionServiceContext.Provider>,
    );
    await settle();
    expect(screen.getByTestId("movement-grid-card-squat")).toBeTruthy();
    expect(screen.queryAllByTestId(/^movement-grid-leaf-/)).toHaveLength(0);
  });
});

describe("Badge « New » (D-510) : en bas à droite, collé au coin, réduit à 62 %", () => {
  it("fiche nouvelle : onglet de 34,1 × 19,84 au coin bas droit, libellé 7,44 ; annoncé « nouveau »", async () => {
    await seed();
    await renderGrid({ newMovementIds: new Set(["fentes"]) });
    expect(style("movement-grid-new-fentes")).toMatchObject({ position: "absolute", right: 0, bottom: 0 });
    expect(style("movement-grid-new-fentes").width).toBeCloseTo(34.1, 5);
    expect(style("movement-grid-new-fentes").height).toBeCloseTo(19.84, 5);
    const label = screen.getByTestId("movement-grid-badge-label-fentes");
    expect(label.props.children).toBe("New");
    expect(StyleSheet.flatten(label.props.style).fontSize).toBeCloseTo(7.44, 5);
    expect(StyleSheet.flatten(label.props.style).left).toBeCloseTo(11.47, 5);
    expect(StyleSheet.flatten(label.props.style).top).toBeCloseTo(7.44, 5);
    expect(screen.getByTestId("movement-grid-card-fentes").props.accessibilityLabel).toBe("Fentes avant, nouveau");
    expect(screen.queryByTestId("movement-grid-new-gainage")).toBeNull();
  });

  it("pile repliée dont un niveau caché est nouveau : « New ↓ » sur la tête (69 × 62 %) ; dépliée : « New » sur ce niveau seul", async () => {
    await seed();
    await renderGrid({ newMovementIds: new Set(["assist"]) });
    expect(screen.getByTestId("movement-grid-badge-label-jump").props.children).toBe("New ↓");
    expect(style("movement-grid-new-jump").width).toBeCloseTo(69 * 0.62, 5);
    await press("movement-grid-card-jump");
    expect(screen.queryByTestId("movement-grid-new-jump")).toBeNull();
    expect(screen.getByTestId("movement-grid-badge-label-assist").props.children).toBe("New");
  });
});
