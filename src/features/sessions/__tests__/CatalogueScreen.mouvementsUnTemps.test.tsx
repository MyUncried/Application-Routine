import { afterEach, beforeEach, describe, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import type { Movement } from "@/domain/activities/Movement";
import type { BodyZone } from "@/domain/body-zones/BodyZone";
import type { BodyZoneRepository } from "@/domain/body-zones/BodyZoneRepository";
import type { Category } from "@/domain/categories/Category";
import type { CategoryRepository } from "@/domain/categories/CategoryRepository";
import type { CatalogueSessionRecord } from "@/domain/sessions/SessionRepository";
import { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import { MovementCatalogueGrid } from "@/features/activities/MovementCatalogueGrid";
import { MovementCatalogueList } from "@/features/activities/MovementCatalogueList";
import { EMPTY_MOVEMENT_FILTERS } from "@/features/activities/movementCatalogueView";
import { releaseFilterSheet } from "@/features/activities/filterSheetRelay";
import { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CatalogueScreen } from "@/features/sessions/CatalogueScreen";
import type { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import type { Database } from "@/infrastructure/database/Database";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { SqliteProfileRepository } from "@/infrastructure/database/repositories/SqliteProfileRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { noteDatabaseWrite, resetDatabaseWriteTrackingForTests, trackDatabaseWrites } from "@/shared/utils/writeVersion";
import { type DisplayRecorder, expectDisplayedInOneStep, recordDisplay } from "@/test-utils/displayInOneStep";

/**
 * Règle permanente « Affichage en un temps » (`.claude/rules/affichage-en-un-temps.md`) — constat de Hermann du 27/12/2026 (vidéo
 * iPhone, catalogue des Mouvements) : « Le contenu des écrans du catalogue des séances et des mouvements ne s'affichent pas en une fois,
 * je pensais que c'était réglé. » À chaque bascule Liste ↔ Grille, les cartes arrivaient avec leur photo et leur nom, puis la pastille
 * de catégorie et la ligne des zones. Cause : la bascule enregistre la vue dans le Profil (écriture en base), ce qui périme les lectures
 * gardées ; la vue montée ensuite relisait entrées, catégories et zones, et montrait les cartes dès les entrées lues.
 *
 * Écritures notées comme `ExpoDatabase` (base suivie). Catégories et zones lues après un délai, pour exhiber tout état intermédiaire.
 */

jest.mock("@/infrastructure/media/VideoPoster", () => ({ generateVideoPoster: jest.fn(async () => null) }));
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

const NOW = "2026-12-27T09:00:00.000Z";
const CATEGORY: Category = {
  id: "cardio",
  name: "Mobilité",
  canonicalKey: "mobilite",
  color: "#3B82F6",
  isPredefined: true,
  displayOrder: 1,
  isActive: true,
  createdAt: NOW,
};
const ZONE = { id: "cuisses", name: "Hanches et bassin" } as BodyZone;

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

/** Base suivie : chaque écriture change la version, comme `ExpoDatabase`. */
function tracked(database: NodeSqliteDatabase): Database {
  return new Proxy(database, {
    get(target, property, receiver) {
      const value = Reflect.get(target, property, receiver) as unknown;
      if ((property === "runAsync" || property === "execAsync") && typeof value === "function")
        return async (...args: unknown[]) => {
          try {
            return await (value as (...a: unknown[]) => Promise<unknown>).apply(target, args);
          } finally {
            noteDatabaseWrite();
          }
        };
      return typeof value === "function" ? (value as (...a: unknown[]) => unknown).bind(target) : value;
    },
  }) as unknown as Database;
}

let database: NodeSqliteDatabase;
let activities: ActivityDefinitionService;
let profile: ProfileService;

const later = <T,>(value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), 5));

beforeEach(async () => {
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  let sequence = 0;
  const movements = new SqliteMovementRepository(database, () => `grp-${++sequence}`, () => NOW);
  await movements.create(movement("fentes", "Fentes avant"));
  await movements.create(movement("pont", "Pont fessier"));
  const categories = { listAll: () => later([CATEGORY]) } as unknown as CategoryRepository;
  const zones = { listAll: () => later([ZONE]) } as unknown as BodyZoneRepository;
  activities = new ActivityDefinitionService(categories, zones, undefined, undefined, movements);
  profile = new ProfileService(new SqliteProfileRepository(tracked(database), () => NOW));
  trackDatabaseWrites();
});

afterEach(() => {
  jest.restoreAllMocks();
  resetDatabaseWriteTrackingForTests();
  database.close();
});

const referentials = {
  listCategories: async () => [],
  listBodyZones: async () => [],
  listLabels: async () => [],
} as unknown as ReferentialService;
const sessions = { listCatalogueSessions: async (): Promise<readonly CatalogueSessionRecord[]> => [] } as unknown as SessionService;

const settle = async () => {
  for (let index = 0; index < 6; index += 1)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 4));
    });
};

function mount() {
  const display = recordDisplay();
  releaseFilterSheet();
  render(
    display.wrap(
      <TestSafeAreaProvider>
        <ProfileServiceContext.Provider value={profile}>
          <SessionServiceContext.Provider value={sessions}>
            <ReferentialServiceContext.Provider value={referentials}>
              <ActivityDefinitionServiceContext.Provider value={activities}>
                <CatalogueScreen />
              </ActivityDefinitionServiceContext.Provider>
            </ReferentialServiceContext.Provider>
          </SessionServiceContext.Provider>
        </ProfileServiceContext.Provider>
      </TestSafeAreaProvider>,
    ),
  );
  return display;
}

async function focus() {
  await act(async () => {
    focusEffectHarness.effect?.();
  });
  await settle();
}

/** Rendus relevés à partir de maintenant (étape suivante du parcours). */
function from(display: DisplayRecorder): DisplayRecorder {
  const start = display.frames.length;
  return { wrap: display.wrap, frames: display.frames.slice(start), framesWithin: (testID, except) => display.framesWithin(testID, except).slice(start) };
}

async function press(testID: string) {
  await act(async () => {
    fireEvent.press(screen.getByTestId(testID));
  });
  await settle();
}

const LIST_FINAL = ["Fentes avant", "Pont fessier", { testID: "movement-card-category-name-fentes" }, { testID: "movement-card-category-name-pont" }, /Hanches et bassin/] as const;
const GRID_FINAL = ["Fentes avant", "Pont fessier", { testID: "movement-grid-category-fentes" }, { testID: "movement-grid-category-pont" }, /Hanches et bassin/] as const;

describe("Catalogue des Mouvements — affichage en un temps (constat du 27/12/2026)", () => {
  it("après une écriture ailleurs (lectures gardées périmées) : la liste arrive complète d'un coup", async () => {
    const display = mount();
    await focus();
    // Une écriture ailleurs (séance modifiée) périme les lectures gardées avant l'arrivée sur les Mouvements.
    noteDatabaseWrite();
    const step = from(display);
    await press("catalogue-content-type-row-movements");
    expectDisplayedInOneStep(step, { final: LIST_FINAL, within: "movement-catalogue" });
  });

  it("à chaud : premier affichage, puis bascules Liste ↔ Grille, chacune complète dès son premier rendu", async () => {
    const display = mount();
    await focus();
    const arrival = from(display);
    await press("catalogue-content-type-row-movements");
    expectDisplayedInOneStep(arrival, { final: LIST_FINAL, warm: true, within: "movement-catalogue" });

    const toGrid = from(display);
    await press("movement-catalogue-view-toggle-grid");
    expectDisplayedInOneStep(toGrid, { final: GRID_FINAL, warm: true, within: "movement-catalogue-grid" });

    // La bascule précédente a écrit la vue dans le Profil : les lectures gardées sont périmées.
    const toList = from(display);
    await press("movement-catalogue-view-toggle-list");
    expectDisplayedInOneStep(toList, { final: LIST_FINAL, warm: true, within: "movement-catalogue" });

    const backToGrid = from(display);
    await press("movement-catalogue-view-toggle-grid");
    expectDisplayedInOneStep(backToGrid, { final: GRID_FINAL, warm: true, within: "movement-catalogue-grid" });
  });

  it("retour sur l'onglet (relecture au premier plan) : la grille reste complète pendant et après la relecture", async () => {
    const display = mount();
    await focus();
    await press("catalogue-content-type-row-movements");
    await press("movement-catalogue-view-toggle-grid");
    const back = from(display);
    await focus();
    expectDisplayedInOneStep(back, { final: GRID_FINAL, warm: true, within: "movement-catalogue-grid" });
  });

  it("à froid (rien en mémoire) : liste puis grille, roue puis cartes complètes d'un coup", async () => {
    for (const grid of [false, true]) {
      resetDatabaseWriteTrackingForTests();
      trackDatabaseWrites();
      noteDatabaseWrite();
      const display = recordDisplay();
      const view = render(
        display.wrap(
          <ActivityDefinitionServiceContext.Provider value={activities}>
            {grid ? (
              <MovementCatalogueGrid fromMemory reloadToken={0} query="" filters={EMPTY_MOVEMENT_FILTERS} onOpenMovement={jest.fn()} />
            ) : (
              <MovementCatalogueList fromMemory reloadToken={0} query="" filters={EMPTY_MOVEMENT_FILTERS} onOpenMovement={jest.fn()} onCreateVariant={jest.fn()} />
            )}
          </ActivityDefinitionServiceContext.Provider>,
        ),
      );
      await settle();
      expectDisplayedInOneStep(display, grid ? { final: GRID_FINAL } : { final: LIST_FINAL });
      view.unmount();
    }
  });
});
