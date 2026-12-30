import { afterEach, beforeEach, describe, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Image } from "expo-image";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { Activity } from "@/domain/sessions/Session";
import type { CatalogueSessionRecord } from "@/domain/sessions/SessionRepository";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import { releaseFilterSheet } from "@/features/activities/filterSheetRelay";
import { loadPhotoThumbnail, resetPhotoThumbnailsForTests } from "@/features/activities/photoThumbnails";
import { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CatalogueScreen } from "@/features/sessions/CatalogueScreen";
import type { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteProfileRepository } from "@/infrastructure/database/repositories/SqliteProfileRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { resetDatabaseWriteTrackingForTests, trackDatabaseWrites } from "@/shared/utils/writeVersion";
import { type DisplayRecorder, expectDisplayedInOneStep, recordDisplay } from "@/test-utils/displayInOneStep";

/**
 * Règle permanente « Affichage en un temps » (`.claude/rules/affichage-en-un-temps.md`) — constat de Hermann du 27/12/2026 : « Le
 * contenu des écrans du catalogue des séances et des mouvements ne s'affichent pas en une fois, je pensais que c'était réglé. »
 * Catalogue des Séances : nom, format (badge de la photo), spécialité et zones arrivent avec la lecture (une seule, lot 1) ; les
 * miniatures des photos, elles, étaient chargées après l'affichage (places réservées grises, puis les photos). Les cartes du premier
 * écran attendent désormais leurs miniatures ; déjà en mémoire, elles sont là dès le premier rendu. Changer de segment
 * (Mouvements → Séances) remonte la liste : elle revient complète dès son premier rendu.
 */

// Miniatures réelles (`photoThumbnails`, remplacé par `jest.setup.js` ailleurs) : `Image.loadAsync` retenu par le test.
jest.unmock("@/features/activities/photoThumbnails");
const PHOTO = "file:///photos/fentes.jpg";
type ImageWithLoad = { loadAsync?: (source: unknown, options?: unknown) => Promise<unknown> };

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

function held<T>(value: T) {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  return {
    release: () => release(),
    read: async () => {
      await gate;
      return value;
    },
  };
}

const exercise = (id: string): Activity => ({
  id,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  position: 0,
  name: "Fentes",
  executionParameters: durationParameters(30),
  postActivityRecoverySeconds: null,
  instruction: null,
  bodyZoneIds: ["cuisses"],
  categoryId: null,
  media: [{ asset: { kind: "PHOTO", uri: PHOTO, mimeType: "image/jpeg" } } as unknown as NonNullable<Activity["media"]>[number]],
});

const record = (id: string, name: string): CatalogueSessionRecord => ({
  id,
  name,
  color: "#3B82F6",
  labelId: null,
  status: "ACTIVE",
  archivedAt: null,
  updatedAt: "2026-12-27T08:00:00.000Z",
  structure: { elements: [{ kind: "EXERCISE" as const, exercise: exercise(`ex-${id}`) }], stopPoints: [] },
});

const RECORDS = [record("s1", "Jambes du lundi"), record("s2", "Gainage express")];

let database: NodeSqliteDatabase;

beforeEach(async () => {
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  trackDatabaseWrites();
});

afterEach(() => {
  resetPhotoThumbnailsForTests();
  delete (Image as unknown as ImageWithLoad).loadAsync;
  resetDatabaseWriteTrackingForTests();
  database.close();
});

const tick = () =>
  act(async () => {
    await new Promise((resolve) => setImmediate(resolve));
  });
const ticks = async (count = 10) => {
  for (let index = 0; index < count; index += 1) await tick();
};

function mount() {
  const display = recordDisplay();
  releaseFilterSheet();
  render(
    display.wrap(
      <TestSafeAreaProvider>
        <ProfileServiceContext.Provider value={new ProfileService(new SqliteProfileRepository(database, () => "2026-12-27T08:00:00.000Z"))}>
          <SessionServiceContext.Provider value={{ listCatalogueSessions: async () => RECORDS } as unknown as SessionService}>
            <ReferentialServiceContext.Provider
              value={
                {
                  listCategories: async () => [],
                  listBodyZones: async () => [{ id: "cuisses", name: "Cuisses" }],
                  listLabels: async () => [],
                  listEquipment: async () => [],
                  listMovementEquipment: async () => new Map(),
                } as unknown as ReferentialService
              }
            >
              <ActivityDefinitionServiceContext.Provider value={{ listActivityDefinitions: async () => [] } as unknown as ActivityDefinitionService}>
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
  await ticks();
}

function from(display: DisplayRecorder): DisplayRecorder {
  const start = display.frames.length;
  return { wrap: display.wrap, frames: display.frames.slice(start), framesWithin: (testID, except) => display.framesWithin(testID, except).slice(start) };
}

/**
 * Cartes complètes : noms, ligne du bas, spécialité, badge de format et photo. Hermann, 28/12/2026 : zones corporelles retirées de
 * la carte. [Repère de zone « Cuisses » — remplacé par la ligne du bas le 28/12/2026.]
 */
const FINAL = [
  "Jambes du lundi",
  "Gainage express",
  { testID: "session-card-s1-details" },
  { testID: "session-card-s1-specialty" },
  // Hermann, 30/12/2026 : format en étiquette à droite du nom, plus sur les photos. [`session-card-s1-photo-0-format` — remplacé.]
  { testID: "session-card-s1-format-label-0" },
  { testID: "session-card-s1-photo-0" },
  { testID: "session-card-s2-photo-0" },
] as const;
/** Place réservée grise de la photo : état provisoire. */
const FORBIDDEN = [{ testID: /^session-card-s\d-photo-0-fallback$/ }] as const;

describe("Catalogue, onglet Séances — affichage en un temps, miniatures (constat du 27/12/2026)", () => {
  it("à froid (miniature pas encore chargée) : roue, puis les cartes complètes avec leur photo, sans place réservée", async () => {
    const thumbnail = held({ width: 288, height: 236 });
    (Image as unknown as ImageWithLoad).loadAsync = jest.fn(thumbnail.read);
    const display = mount();
    await focus();
    thumbnail.release();
    await ticks();
    expectDisplayedInOneStep(display, { final: FINAL, forbidden: FORBIDDEN, within: "catalogue-body" });
  });

  it("miniature en mémoire : cartes complètes dès leur premier rendu ; retour depuis les Mouvements : complètes dès le premier rendu", async () => {
    (Image as unknown as ImageWithLoad).loadAsync = jest.fn(async () => ({ width: 288, height: 236 }));
    await loadPhotoThumbnail(PHOTO);
    const display = mount();
    await focus();
    expectDisplayedInOneStep(display, { final: FINAL, forbidden: FORBIDDEN, within: "catalogue-body" });
    await act(async () => {
      fireEvent.press(screen.getByTestId("catalogue-content-type-row-movements"));
    });
    await ticks();
    const back = from(display);
    await act(async () => {
      fireEvent.press(screen.getByTestId("catalogue-content-type-row-sessions"));
    });
    await ticks();
    expectDisplayedInOneStep(back, { final: FINAL, forbidden: FORBIDDEN, warm: true, within: "catalogue-body" });
  });
});
