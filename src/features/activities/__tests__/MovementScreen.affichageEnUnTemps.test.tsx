import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, render } from "@testing-library/react-native";

import type { Movement } from "@/domain/activities/Movement";
import type { Category } from "@/domain/categories/Category";
import type { CategoryRepository } from "@/domain/categories/CategoryRepository";
import type { LabelRepository } from "@/domain/labels/LabelRepository";
import type { Equipment } from "@/domain/equipment/Equipment";
import { createDefaultProfile } from "@/domain/preferences/Profile";
import { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import { MOVEMENT_EDIT_MODE_PARAM, MovementScreen } from "@/features/activities/MovementScreen";
import { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteBodyZoneRepository } from "@/infrastructure/database/repositories/SqliteBodyZoneRepository";
import { SqliteEquipmentRepository } from "@/infrastructure/database/repositories/SqliteEquipmentRepository";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { SqliteProfileRepository } from "@/infrastructure/database/repositories/SqliteProfileRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { resetDatabaseWriteTrackingForTests, trackDatabaseWrites } from "@/shared/utils/writeVersion";
import { expectDisplayedInOneStep, frameShows, recordDisplay, type DisplayRecorder } from "@/test-utils/displayInOneStep";

/**
 * Règle permanente « Affichage en un temps » (`.claude/rules/affichage-en-un-temps.md`, Hermann, 27/12/2026 : « Ne peux tu pas
 * appliquer des principes d'affichage et des tests automatiques sur ce sujet ? » ; « Tu peux lancer l'inventaire ») — lot 1, fiche
 * mouvement : ouverte depuis le Catalogue (`mode=edit`), elle s'affiche en une fois, directement en modification, avec son matériel,
 * sa catégorie et ses zones ; jamais chargement, puis consultation, puis modification, puis matériel. Base SQLite réelle (`node:sqlite`).
 */

jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn<() => Promise<void>>().mockResolvedValue(undefined) }));
jest.mock("@/infrastructure/media/VideoPoster", () => ({ generateVideoPoster: jest.fn(async () => null) }));
let mockUuid = 0;
jest.mock("expo-crypto", () => ({ randomUUID: jest.fn(() => `uuid-${++mockUuid}`) }));
let mockSearchParams: Record<string, string> = {};
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return { ...actual, useRouter: () => ({ back: jest.fn(), push: jest.fn(), replace: jest.fn(), dismiss: jest.fn() }), useLocalSearchParams: () => mockSearchParams };
});
jest.mock("@/features/sessions/useCompositionExitGuard", () => ({
  useCompositionExitGuard: () => ({ isPendingExit: false, cancelExit: jest.fn(), confirmExit: jest.fn() }),
}));

const NOW = "2026-12-27T09:00:00.000Z";
const CARDIO: Category = {
  id: "cardio",
  name: "Cardio",
  canonicalKey: "cardio",
  color: "#3B82F6",
  isPredefined: true,
  displayOrder: 1,
  isActive: true,
  createdAt: "2026-01-01T00:00:00.000Z",
};

let database: NodeSqliteDatabase;
let service: ActivityDefinitionService;

const movement = (id: string, name: string): Movement => ({
  id,
  name,
  description: null,
  media: [],
  categoryId: "cardio",
  bodyZoneIds: ["cuisses"],
  equipmentIds: ["tapis"],
  phases: [],
  nextPhaseId: 1,
  aliases: [],
  levelGroup: null,
});

/** Lecture retenue : libérée par le test, pour exhiber tout état intermédiaire. */
function held<T>() {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { release: () => release(), wrap: (read: () => Promise<T>) => async () => {
    await gate;
    return read();
  } };
}

/** Une tâche à la fois, comme l'application. */
const tick = () =>
  act(async () => {
    await new Promise((resolve) => setImmediate(resolve));
  });

beforeEach(async () => {
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  let sequence = 0;
  const movements = new SqliteMovementRepository(database, () => `grp-${++sequence}`, () => NOW);
  await movements.create(movement("m1", "Pompes"));
  service = new ActivityDefinitionService(undefined, new SqliteBodyZoneRepository(database), undefined, undefined, movements);
  mockSearchParams = { movementId: "m1", mode: MOVEMENT_EDIT_MODE_PARAM };
});

afterEach(() => {
  resetDatabaseWriteTrackingForTests();
  database.close();
});

function renderSheet(referential: ReferentialService, profile: ProfileService) {
  const display = recordDisplay();
  const view = render(
    display.wrap(
      <TestSafeAreaProvider>
        <ActivityDefinitionServiceContext.Provider value={service}>
          <ReferentialServiceContext.Provider value={referential}>
            <ProfileServiceContext.Provider value={profile}>
              <MovementScreen />
            </ProfileServiceContext.Provider>
          </ReferentialServiceContext.Provider>
        </ActivityDefinitionServiceContext.Provider>
      </TestSafeAreaProvider>,
    ),
  );
  return { display, unmount: () => view.unmount() };
}

/** État final du contenu (sous l'en-tête, cadre permanent) : catégorie, zone et matériel. */
const FINAL = ["Cardio", "Cuisses", "Tapis / Sol", { testID: "movement-row-equipment" }] as const;
const CONTENT = { except: ["movement-header"] } as const;

/**
 * Fiche ouverte en modification : la coche de l'en-tête arrive avec le contenu, jamais avant ni après ; le crayon de la consultation
 * n'est jamais affiché.
 */
function expectEditHeaderWithContent(display: DisplayRecorder) {
  const steps = display.frames.map((frame) => ({
    content: frameShows(frame, "Tapis / Sol"),
    validate: frameShows(frame, { testID: "screen-header-validate" }),
  }));
  expect(steps.filter((step) => step.content !== step.validate)).toEqual([]);
  expect(steps.some((step) => step.content)).toBe(true);
}

describe("fiche mouvement — affichage en un temps (27/12/2026)", () => {
  it("à froid : rien, puis la fiche complète en modification d'un coup, même si le matériel arrive en dernier", async () => {
    const equipment = held<readonly Equipment[]>();
    const zones = held<Awaited<ReturnType<ReferentialService["listBodyZones"]>>>();
    const referential = {
      listBodyZones: zones.wrap(async () => new SqliteBodyZoneRepository(database).listAll()),
      listCategories: async () => [CARDIO],
      listEquipment: equipment.wrap(async () => new SqliteEquipmentRepository(database).listAll()),
      isBodyZoneUsed: async () => false,
    } as unknown as ReferentialService;
    const profile = { getProfile: async () => createDefaultProfile("profile-1", NOW) } as unknown as ProfileService;
    const { display } = renderSheet(referential, profile);
    for (let i = 0; i < 10; i += 1) await tick();
    zones.release();
    for (let i = 0; i < 10; i += 1) await tick();
    equipment.release();
    for (let i = 0; i < 10; i += 1) await tick();
    expectDisplayedInOneStep(display, { final: FINAL, ...CONTENT });
    expectEditHeaderWithContent(display);
  });

  it("à chaud (fiche déjà ouverte, référentiels et Profil en mémoire, aucune écriture depuis) : complète dès le premier rendu", async () => {
    trackDatabaseWrites();
    const referential = new ReferentialService(
      { listAll: async () => [CARDIO] } as unknown as CategoryRepository,
      new SqliteBodyZoneRepository(database),
      {} as LabelRepository,
      new SqliteEquipmentRepository(database),
    );
    const profile = new ProfileService(new SqliteProfileRepository(database));
    // Première ouverture (lectures réelles), puis fermeture.
    const first = renderSheet(referential, profile);
    for (let i = 0; i < 20; i += 1) await tick();
    expectDisplayedInOneStep(first.display, { final: FINAL, ...CONTENT });
    first.unmount();
    // Réouverture.
    const { display } = renderSheet(referential, profile);
    for (let i = 0; i < 10; i += 1) await tick();
    expectDisplayedInOneStep(display, { final: FINAL, warm: true, ...CONTENT });
    expectEditHeaderWithContent(display);
  });
});
