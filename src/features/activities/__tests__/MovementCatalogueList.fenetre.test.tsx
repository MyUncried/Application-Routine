import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import type { Movement } from "@/domain/activities/Movement";
import { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import { CARD_WINDOW_INITIAL_ITEMS } from "@/features/activities/cardWindow";
import { MovementCatalogueList, PLACE_DWELL_MS } from "@/features/activities/MovementCatalogueList";
import { EMPTY_MOVEMENT_FILTERS } from "@/features/activities/movementCatalogueView";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { fireSwipeReveal } from "@/shared/gestures/testing/fireSwipeReveal";

/**
 * Règle « Performance des listes » (Hermann, 27/12/2026, règle 10) et décisions de Hermann du 27/12/2026 (« Il est plus
 * important que le défilement et que l'affichage du catalogue soit fluide. » ; « Le glisse est déposé doit être fluide aussi » ;
 * « Et je ne suis pas d'accord pour que tu changes le comportement sans me dire ») : fenêtre de rendu des cartes du catalogue
 * des Mouvements (`cardWindow.ts`) sur une base SQLite réelle de 150 Mouvements.
 *
 * Défilement automatique simulé : le contrôleur partagé (`useDragAutoScroll`) est remplacé par un double dont le test fixe le
 * défilement accumulé et appelle le rappel de trame, comme le ferait la boucle d'images sur l'appareil.
 */

jest.mock("@/infrastructure/media/VideoPoster", () => ({ generateVideoPoster: jest.fn(async () => null) }));

type FakeAutoScroll = {
  delta: number;
  listener: ((delta: number) => void) | null;
  begin(): void;
  attach(listener: ((delta: number) => void) | null): void;
  track(pageY: number): number;
  end(): void;
  handleScroll(offset: number): void;
  handleLayout(height: number): void;
  handleContentSize(height: number): void;
};
jest.mock("@/features/sessions/useDragAutoScroll", () => {
  const fake = {
    delta: 0,
    listener: null as unknown,
    begin() {
      this.delta = 0;
    },
    attach(listener: unknown) {
      this.listener = listener;
    },
    track() {
      return this.delta;
    },
    end() {
      this.listener = null;
      this.delta = 0;
    },
    handleScroll() {},
    handleLayout() {},
    handleContentSize() {},
  };
  return { useDragAutoScroll: () => fake, fakeAutoScroll: fake };
});
const fakeAutoScroll = (jest.requireMock("@/features/sessions/useDragAutoScroll") as { fakeAutoScroll: FakeAutoScroll }).fakeAutoScroll;

const NOW = "2026-12-27T09:00:00.000Z";
const COUNT = 150;
const ROW = 84; // carte de 72 + écart de 12 entre entrées
const VIEWPORT = 800;
let database: NodeSqliteDatabase;
let sequence = 0;
const movements = () => new SqliteMovementRepository(database, () => `grp-${++sequence}`, () => NOW);
const id = (index: number) => `m${String(index).padStart(3, "0")}`;
const movement = (movementId: string, name: string): Movement => ({
  id: movementId,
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
  sequence = 0;
  const repository = movements();
  for (let index = 0; index < COUNT; index += 1) await repository.create(movement(id(index), `Mvt ${String(index).padStart(3, "0")}`));
});

afterEach(() => {
  database.close();
});

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

async function renderList(query = "") {
  const service = new ActivityDefinitionService(undefined, undefined, undefined, undefined, movements());
  const element = (text: string) => (
    <ActivityDefinitionServiceContext.Provider value={service}>
      <MovementCatalogueList reloadToken={0} query={text} filters={EMPTY_MOVEMENT_FILTERS} onOpenMovement={jest.fn()} onCreateVariant={jest.fn()} />
    </ActivityDefinitionServiceContext.Provider>
  );
  const view = render(element(query));
  await settle();
  return { search: async (text: string) => { view.rerender(element(text)); await settle(); } };
}

const layoutEvent = (y: number, height: number) => ({ nativeEvent: { layout: { x: 0, y, width: 370, height } } });
/** Entrées dans l'ordre affiché ; une pile dépliée : n cartes de 72 et n − 1 écarts de 4 (membres mesurés dans leur pile). */
const itemKeys = () =>
  screen
    .queryAllByTestId(/^movement-item-/)
    .map((node) => String(node.props.testID).slice("movement-item-".length))
    .filter((key) => !key.endsWith("-shift") && !key.endsWith("-content"));
async function layOut(piles: Readonly<Record<string, readonly string[]>> = {}) {
  await act(async () => {
    fireEvent(screen.getByTestId("movement-catalogue-list"), "layout", layoutEvent(0, VIEWPORT));
    let y = 0;
    for (const key of itemKeys()) {
      const members = piles[key] ?? [];
      const height = members.length > 0 ? members.length * 72 + (members.length - 1) * 4 + 12 : ROW;
      fireEvent(screen.getByTestId(`movement-item-${key}`), "layout", layoutEvent(y, height));
      members.forEach((member, index) => {
        fireEvent(screen.getByTestId(`movement-pile-${key}-member-${member}`), "layout", layoutEvent(index === 0 ? 0 : index * 76 - 4, index === 0 ? 72 : 76));
      });
      y += height;
    }
  });
}
const scrollTo = async (y: number) => {
  await act(async () => {
    fireEvent.scroll(screen.getByTestId("movement-catalogue-list"), { nativeEvent: { contentOffset: { x: 0, y } } });
  });
};
const mountedCards = () => screen.queryAllByTestId(/^movement-card-surface-/).length;
const mounted = (movementId: string) => screen.queryByTestId(`movement-card-surface-${movementId}`) !== null;

const START_Y = 500;
async function grab(movementId: string) {
  await act(async () => {
    fireEvent(screen.getByTestId("movement-catalogue-items"), "touchStart", { nativeEvent: { pageX: 100, pageY: START_Y } });
    fireEvent(screen.getByTestId(`movement-card-${movementId}-card`), "longPress");
  });
}
async function moveBy(dy: number) {
  await act(async () => {
    fireEvent(screen.getByTestId("movement-catalogue-items"), "touchMove", { nativeEvent: { pageX: 100, pageY: START_Y + dy } });
  });
}
async function release() {
  await act(async () => {
    fireEvent(screen.getByTestId("movement-catalogue-items"), "touchEnd", { nativeEvent: { pageX: 100, pageY: 0 } });
  });
  await settle();
}
const rest = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, PLACE_DWELL_MS + 50));
  });
const membership = async (movementId: string) => (await movements().findById(movementId))?.levelGroup ?? null;
const notice = () => (screen.queryByTestId("movement-catalogue-notice-message")?.props.children as string | undefined) ?? null;

describe("Catalogue des Mouvements — fenêtre de rendu des cartes (27/12/2026)", () => {
  it("150 Mouvements : cartes montées bornées, avant et après mesure ; le défilement monte les cartes atteintes et démonte les lointaines", async () => {
    await renderList();
    // Toutes les entrées restent dans la liste (structure, mesures, animations) ; seules les cartes sont fenêtrées.
    expect(itemKeys()).toHaveLength(COUNT);
    expect(mountedCards()).toBe(CARD_WINDOW_INITIAL_ITEMS);
    await layOut();
    // Zone visible de 800 et deux hauteurs d'écran au-delà : entrées de 0 à 2 400.
    expect(mountedCards()).toBe(29);
    expect(mounted(id(0))).toBe(true);
    expect(mounted(id(140))).toBe(false);
    expect(screen.getByTestId(`movement-card-${id(140)}-placeholder`, { includeHiddenElements: true })).toBeTruthy();
    await scrollTo(140 * ROW);
    expect(mounted(id(140))).toBe(true);
    expect(mounted(id(0))).toBe(false);
    expect(mountedCards()).toBeLessThan(60);
    // Retour en tête : les cartes du début sont de nouveau là.
    await scrollTo(0);
    expect(mounted(id(0))).toBe(true);
    expect(mounted(id(140))).toBe(false);
  });

  it("une famille dépliée le reste après un défilement aller-retour ; ses cartes reviennent", async () => {
    await movements().createVariant(movement("m001b", "Mvt 001 b"), id(1), "AFTER_ORIGIN");
    await renderList();
    const group = (await membership(id(1)))!.groupId;
    await act(async () => {
      fireEvent.press(screen.getByTestId(`movement-card-m001b-card`));
    });
    await settle();
    expect(screen.getByTestId(`movement-pile-${group}-expanded`)).toBeTruthy();
    await layOut({ [group]: ["m001b", id(1)] });
    await scrollTo(120 * ROW);
    expect(mounted(id(1))).toBe(false);
    expect(screen.getByTestId(`movement-pile-${group}-expanded`)).toBeTruthy();
    await scrollTo(0);
    expect(screen.getByTestId(`movement-pile-${group}-expanded`)).toBeTruthy();
    expect(mounted(id(1))).toBe(true);
    expect(mounted("m001b")).toBe(true);
  });

  it("actions glissées : une carte ouverte reste montée et ouverte quand la liste défile loin d'elle", async () => {
    await renderList();
    await layOut();
    fireSwipeReveal(`movement-card-${id(2)}-pan`, -240, { translationY: 2 });
    await act(async () => {});
    expect(screen.getByTestId(`movement-card-${id(2)}-action-archive`)).toBeTruthy();
    await scrollTo(120 * ROW);
    expect(mounted(id(2))).toBe(true);
    expect(screen.getByTestId(`movement-card-${id(2)}-action-archive`)).toBeTruthy();
  });

  it("recherche : les résultats en tête de liste sont montés", async () => {
    await movements().create(movement("gain", "Gainage latéral"));
    const { search } = await renderList();
    await search("Gainage");
    expect(itemKeys()).toEqual(["gain"]);
    expect(mounted("gain")).toBe(true);
    // Recherche large : 150 résultats, cartes toujours bornées, la première est montée.
    await search("Mvt");
    expect(itemKeys().length).toBeGreaterThanOrEqual(COUNT);
    expect(mountedCards()).toBe(CARD_WINDOW_INITIAL_ITEMS);
    expect(mounted(itemKeys()[0]!)).toBe(true);
  });

  it("glisser vers une carte éloignée : le défilement automatique monte la cible, la carte portée reste rendue, la famille se forme", async () => {
    await renderList();
    await layOut();
    // « Mvt 002 » (centre 204) portée jusqu'à la moitié haute de « Mvt 120 » (10 080 à 10 152) : doigt 300, défilement 9 594.
    await grab(id(2));
    await moveBy(300);
    await act(async () => {
      fakeAutoScroll.delta = 9594;
      fakeAutoScroll.listener?.(9594);
    });
    expect(mounted(id(120))).toBe(true);
    expect(mounted(id(0))).toBe(false);
    // Carte portée : toujours montée, dans son enveloppe d'origine, au-dessus des autres.
    expect(screen.getByTestId(`movement-card-${id(2)}-lifted`)).toBeTruthy();
    expect(mounted(id(2))).toBe(true);
    await rest();
    expect(screen.getByTestId(`movement-card-${id(120)}-formation-rail`)).toBeTruthy();
    await release();
    expect(notice()).toBe("Nouvelle famille de niveaux créée");
    const created = await membership(id(2));
    expect(created).not.toBeNull();
    expect((await membership(id(120)))?.groupId).toBe(created!.groupId);
  });

  it("glisser dans une liste de 150 : réordonner dans une famille puis en sortir (cibles proches)", async () => {
    const repository = movements();
    await repository.createVariant(movement("m001b", "Mvt 001 b"), id(1), "AFTER_ORIGIN");
    await repository.createVariant(movement("m001c", "Mvt 001 c"), id(1), "BEFORE_ORIGIN");
    await renderList();
    const group = (await membership(id(1)))!.groupId;
    await act(async () => {
      fireEvent.press(screen.getByTestId(`movement-card-m001b-card`));
    });
    await settle();
    const members = (await movements().listGroup(group)).map((member) => member.id).reverse();
    await layOut({ [group]: members });
    // REORDER : la carte du dessus descend d'une place.
    await grab(members[0]!);
    await moveBy(84);
    await release();
    expect(notice()).toBeNull();
    expect((await movements().listGroup(group)).map((member) => member.id).reverse()).toEqual([members[1], members[0], members[2]]);
    // LEAVE : la carte du dessous sort par le bas, au-delà du filet.
    const reordered = (await movements().listGroup(group)).map((member) => member.id).reverse();
    await layOut({ [group]: reordered });
    await grab(reordered[2]!);
    await moveBy(100);
    await release();
    expect(notice()).toBe("Mouvement sorti de la famille");
    expect(await membership(reordered[2]!)).toBeNull();
  });

  it("fluidité du glisser : aucun nouveau rendu de la liste par mouvement du doigt tant que la place visée ne change pas", async () => {
    await renderList();
    await layOut();
    await grab(id(5));
    await moveBy(1);
    // Liste non redessinée : toutes les entrées et toutes les places de cartes gardent les mêmes propriétés rendues (seules les
    // valeurs animées de la carte portée bougent, hors rendu de la liste).
    const rendered = () => [
      ...screen.queryAllByTestId(/^movement-item-/),
      ...screen.queryAllByTestId(/^movement-card-.*-placeholder$/, { includeHiddenElements: true }),
    ].map((node) => node.props);
    const before = rendered();
    for (let step = 2; step <= 20; step += 1) await moveBy(step);
    const after = rendered();
    expect(after).toHaveLength(before.length);
    expect(after.every((props, index) => props === before[index])).toBe(true);
    await act(async () => {
      fireEvent(screen.getByTestId("movement-catalogue-items"), "touchCancel", { nativeEvent: { pageX: 100, pageY: 0 } });
    });
  });
});
