import { afterEach, beforeEach, describe, it, jest } from "@jest/globals";
import { act, render } from "@testing-library/react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { Activity } from "@/domain/sessions/Session";
import type { CatalogueSessionRecord } from "@/domain/sessions/SessionRepository";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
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
import { noteDatabaseWrite, resetDatabaseWriteTrackingForTests, trackDatabaseWrites } from "@/shared/utils/writeVersion";
import { expectDisplayedInOneStep, recordDisplay } from "@/test-utils/displayInOneStep";

/**
 * Règle permanente « Affichage en un temps » (`.claude/rules/affichage-en-un-temps.md`, Hermann, 27/12/2026 : « Ne peux tu pas appliquer
 * des principes d'affichage et des tests automatiques sur ce sujet ? » ; « Tu peux lancer l'inventaire ») — lot 1, Catalogue, onglet
 * Séances (accueil) : déjà lu sans écriture depuis, il s'affiche complet dès le premier rendu (ni roue, ni liste puis repères) ; sinon,
 * roue puis liste complète d'un coup, comme avant.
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

let sequence = 0;
const exercise = (zone: string): Activity => ({
  id: `ex-${++sequence}`,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  position: 0,
  name: "Ex",
  executionParameters: durationParameters(30),
  postActivityRecoverySeconds: null,
  instruction: null,
  bodyZoneIds: [zone],
  categoryId: null,
  media: [],
});

const record = (id: string, name: string): CatalogueSessionRecord => ({
  id,
  name,
  color: "#3B82F6",
  labelId: null,
  status: "ACTIVE",
  archivedAt: null,
  updatedAt: "2026-12-27T08:00:00.000Z",
  structure: { elements: [{ kind: "EXERCISE" as const, exercise: exercise("cuisses") }], stopPoints: [] },
});

const RECORDS = [record("s1", "Jambes du lundi"), record("s2", "Gainage express")];

let database: NodeSqliteDatabase;

beforeEach(async () => {
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
});

afterEach(() => {
  resetDatabaseWriteTrackingForTests();
  database.close();
});

const tick = () =>
  act(async () => {
    await new Promise((resolve) => setImmediate(resolve));
  });

function services(listCatalogueSessions: () => Promise<readonly CatalogueSessionRecord[]>) {
  return {
    sessions: { listCatalogueSessions } as unknown as SessionService,
    referentials: {
      listCategories: async () => [],
      listBodyZones: async () => [{ id: "cuisses", name: "Cuisses" }],
      listLabels: async () => [],
      listEquipment: async () => [],
      listMovementEquipment: async () => new Map(),
    } as unknown as ReferentialService,
    activities: { listActivityDefinitions: async () => [] } as unknown as ActivityDefinitionService,
    profile: new ProfileService(new SqliteProfileRepository(database, () => "2026-12-27T08:00:00.000Z")),
  };
}

function mount(given: ReturnType<typeof services>) {
  const display = recordDisplay();
  const view = render(
    display.wrap(
      <TestSafeAreaProvider>
        <ProfileServiceContext.Provider value={given.profile}>
          <SessionServiceContext.Provider value={given.sessions}>
            <ReferentialServiceContext.Provider value={given.referentials}>
              <ActivityDefinitionServiceContext.Provider value={given.activities}>
                <CatalogueScreen />
              </ActivityDefinitionServiceContext.Provider>
            </ReferentialServiceContext.Provider>
          </SessionServiceContext.Provider>
        </ProfileServiceContext.Provider>
      </TestSafeAreaProvider>,
    ),
  );
  return { display, unmount: () => view.unmount() };
}

async function focus() {
  await act(async () => {
    focusEffectHarness.effect?.();
  });
  for (let index = 0; index < 10; index += 1) await tick();
}

/**
 * État final : les deux séances, avec leur ligne du bas. Hermann, 28/12/2026 : zones corporelles retirées de la carte. [Repère de
 * zone « Cuisses » — remplacé par la ligne du bas (pastille, matériel) le 28/12/2026.]
 */
const FINAL = ["Jambes du lundi", "Gainage express", { testID: "catalogue-session-item-s1" }, { testID: "session-card-s1-details" }] as const;

describe("Catalogue, onglet Séances — affichage en un temps (27/12/2026)", () => {
  it("à froid : roue, puis la liste complète d'un coup", async () => {
    trackDatabaseWrites();
    const given = services(async () => RECORDS);
    const { display } = mount(given);
    await focus();
    expectDisplayedInOneStep(display, { final: FINAL, within: "catalogue-body" });
  });

  it("à chaud (lu sans écriture depuis) : liste complète dès le premier rendu, sans roue ; après une écriture : roue, puis liste", async () => {
    trackDatabaseWrites();
    const given = services(async () => RECORDS);
    await given.profile.getProfile();
    const first = mount(given);
    await focus();
    first.unmount();
    const { display, unmount } = mount(given);
    await focus();
    expectDisplayedInOneStep(display, { final: FINAL, warm: true, within: "catalogue-body" });
    unmount();
    noteDatabaseWrite();
    const after = mount(given);
    await focus();
    expectDisplayedInOneStep(after.display, { final: FINAL, within: "catalogue-body" });
  });
});
