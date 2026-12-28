import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import type { Program } from "@/domain/programs/Program";
import { createDefaultProfile } from "@/domain/preferences/Profile";
import { DEFAULT_PHASE_THEME } from "@/domain/programs/phaseThemes";
import { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import type { ProgramService, ProgramSummary } from "@/features/programs/ProgramService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CatalogueScreen } from "@/features/sessions/CatalogueScreen";
import type { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Hermann, 28/12/2026 : « Le tableau de bord de suivi du programme doit rester actif pour les programmes terminés ». Catalogue des
 * programmes, vue carrousel : un appui sur la carte d'un programme terminé (onglet « Terminés ») ouvre le même Tableau de bord, par la même
 * route que pour un programme en cours ; « Gérer le plan et les phases » garde sa destination. Une suite verte ne remplace pas la recette
 * sur iPhone.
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

const TODAY = "2030-08-14";

const program = (id: string, name: string, startDate: string, endDate: string): Program => ({
  id,
  name,
  objective: null,
  startDate,
  endDate,
  endFixed: false,
  painTracking: false,
  phaseTheme: DEFAULT_PHASE_THEME,
  durationUnit: null,
  format: "FREE",
  terminatedAt: null,
  createdAt: "2030-01-01T00:00:00.000Z",
  updatedAt: "2030-01-01T00:00:00.000Z",
});

const summary = (value: Program): ProgramSummary => ({ program: value, routineCount: 1, sessionCount: 1, phases: [], format: "FREE", progress: null });
const SUMMARIES = [summary(program("p-active", "Programme libre", "2030-08-05", "2030-09-29")), summary(program("p-done", "Marathon", "2030-02-18", "2030-06-09"))];

const programs = {
  today: () => TODAY,
  listSummaries: async () => SUMMARIES,
  onProgramsChanged: () => () => undefined,
  carouselSource: async () => ({ details: () => null }),
} as unknown as ProgramService;

const profiles = { getProfile: async () => createDefaultProfile("profile-1", "2030-08-14T09:00:00.000Z") } as unknown as ProfileService;

let database: NodeSqliteDatabase;
let sequence = 0;
const referentials = {
  listCategories: jest.fn(async () => []),
  listBodyZones: jest.fn(async () => []),
  listLabels: jest.fn(async () => []),
} as unknown as ReferentialService;

function renderScreen() {
  const definitions = new ActivityDefinitionService(undefined, undefined, undefined, undefined, new SqliteMovementRepository(database, () => `grp-${++sequence}`, () => "2030-08-14T09:00:00.000Z"));
  const service = { listCatalogueSessions: jest.fn(async () => []) } as unknown as SessionService;
  render(
    <TestSafeAreaProvider>
      <SessionServiceContext.Provider value={service}>
        <ReferentialServiceContext.Provider value={referentials}>
          <ActivityDefinitionServiceContext.Provider value={definitions}>
            <ProfileServiceContext.Provider value={profiles}>
              <ProgramServiceContext.Provider value={programs}>
                <CatalogueScreen />
              </ProgramServiceContext.Provider>
            </ProfileServiceContext.Provider>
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

beforeEach(async () => {
  mockPush.mockClear();
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
});

afterEach(() => {
  database.close();
});

describe("Tableau de bord des programmes terminés (Hermann, 28/12/2026)", () => {
  it("onglet « Terminés », carrousel : un appui sur la carte ouvre le tableau de bord (même route que les programmes en cours)", async () => {
    renderScreen();
    await focus();
    await press("catalogue-content-type-row-programs");
    // Programme en cours : inchangé.
    await press("program-carousel-card-p-active-open");
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/program-dashboard", params: { programId: "p-active" } });
    await press("program-status-TERMINATED");
    await press("program-view-toggle-carousel");
    mockPush.mockClear();
    await press("program-carousel-card-p-done-open");
    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/program-dashboard", params: { programId: "p-done" } });
    // « Gérer le plan et les phases » : destination inchangée (configuration du programme), pas le tableau de bord.
    mockPush.mockClear();
    await press("program-carousel-card-p-done-manage");
    expect(mockPush).not.toHaveBeenCalledWith({ pathname: "/program-dashboard", params: { programId: "p-done" } });
  });
});
