import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { Button as SwiftUIButton, Image as SwiftUIImage, Menu } from "@expo/ui/swift-ui";
import { useState } from "react";
import { Alert, View } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { routineOccurrences } from "@/domain/planning/occurrences";
import { deloadPercentOn } from "@/domain/planning/Routine";
import { deloadSetting } from "@/domain/programs/programFormats";
import { newProgramSetting } from "@/domain/programs/ProgramStructure";
import type { StructuredSessionInput } from "@/domain/sessions/structuredInput";
import { PlanningScreen } from "@/features/planning/PlanningScreen";
import { PlanningService } from "@/features/planning/PlanningService";
import { PlanningServiceContext } from "@/features/planning/PlanningServiceContext";
import { ProgramService } from "@/features/programs/ProgramService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import type { RoutineLevelService } from "@/features/programs/RoutineLevelService";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { ProgramSheetScreen } from "@/features/programs/ProgramSheetScreen";
import { createDefaultProfile } from "@/domain/preferences/Profile";
import type { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";

/**
 * D-711 (registre ch. 07 ; Hermann, 20/12/2026 ; Figma « P-Planifier une séance — Format en lignes, Semaines allégées ») : création d'une
 * routine depuis la vue Plan d'un programme « Cycles avec allègement » — Début « Début de Charge 1 », Pendant et Jusqu'au « Fin du
 * programme », grisés et non modifiables ; phrase grise sous le cadre Répétition ; ligne « Semaines allégées » (menu natif, −50 % par
 * défaut) ; paliers créés d'office. Jest n'exerce ni le menu SwiftUI réel ni la mise en page : vérification sur iPhone nécessaire.
 */

const mockBack = jest.fn();
jest.mock("expo-crypto", () => {
  let counter = 0;
  return { randomUUID: jest.fn(() => `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`) };
});
const mockPush = jest.fn();
const focusEffects: (() => (() => void) | void)[] = [];
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return {
    ...actual,
    useRouter: () => ({ push: mockPush, back: mockBack, navigate: jest.fn(), canGoBack: () => true }),
    useNavigation: () => ({ setOptions: jest.fn() }),
    useFocusEffect: (effect: () => (() => void) | void) => {
      focusEffects.push(effect);
    },
  };
});
jest.mock("@/shared/ui/useReduceMotion", () => ({ useReduceMotion: () => true }));
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));

const START = "2030-08-05"; // lundi
const names = { load: (n: number) => `Charge ${n}`, deload: (n: number) => `Allégée ${n}` };
const setting = deloadSetting(newProgramSetting(28), 3, 3, names, (index) => `ph${index}`);

let database: NodeSqliteDatabase;
let planning: PlanningService;
let sessions: SqliteSessionRepository;
let ids = 0;

beforeEach(async () => {
  mockBack.mockClear();
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  await database.runAsync(
    `INSERT INTO movements (id, name, normalized_name, description, category_id, next_phase_id, created_at, updated_at)
     VALUES ('mv-squat', 'Squat', 'squat', NULL, 'cardio', 1, '2026-10-28T08:00:00.000Z', '2026-10-28T08:00:00.000Z')`,
  );
  await database.runAsync("INSERT INTO movement_body_zones (movement_id, body_zone_id) VALUES ('mv-squat', 'dos')");
  sessions = new SqliteSessionRepository(database);
  planning = new PlanningService({
    repository: new SqliteRoutineRepository(database),
    reminders: { refresh: async () => undefined, ensurePermission: async () => true, isPermitted: async () => true, permissionStatus: async () => "granted" as const },
    newId: () => `routine-${String(++ids).padStart(4, "0")}`,
    now: () => new Date(2030, 0, 1),
  });
  jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation((...args: unknown[]) => {
    (args[0] as (x: number, y: number, width: number, height: number) => void)(100, 300, 40, 32);
  });
});

afterEach(() => {
  database.close();
  jest.restoreAllMocks();
});

const input = (name: string): StructuredSessionInput => ({
  name,
  labelId: null,
  initialCountdownSeconds: 10,
  finalPhaseSeconds: 5,
  structure: {
    elements: [{ kind: "CIRCUIT" as const, circuit: { id: `${name}-c`, repeatCount: 1, nature: "TOURS" as const, exercises: [{ id: `${name}-0`, type: "EXERCISE" as const, executionParameters: durationParameters(30), postActivityRecoverySeconds: 0, sourceMovementId: "mv-squat" }] } }],
    stopPoints: [],
  },
});

async function flush() {
  await act(async () => {
    for (let index = 0; index < 20; index += 1) await new Promise((resolve) => setImmediate(resolve));
  });
}


const profiles = { getProfile: async () => createDefaultProfile("profile-1", "2030-01-01T00:00:00.000Z") } as unknown as ProfileService;

async function runFocus() {
  await act(async () => {
    for (const effect of focusEffects.splice(0)) effect();
  });
  await flush();
}

describe("Recette du 26/12/2026 — deux séances planifiées depuis un programme", () => {
  it("« Enregistrer » du programme reste affiché après la deuxième séance planifiée", async () => {
    const programs = new ProgramService({ transaction: sqliteProgramTransaction(database), repository: new SqliteProgramRepository(database), planning, newId: () => `prog-${++ids}`, now: () => new Date(2030, 0, 1) });
    const saved = await programs.createProgram({ name: "Libre", objective: "", startDate: START, endDate: "2030-10-27", painTracking: false });
    if (saved.status !== "SAVED") throw new Error(saved.status);
    const programId = saved.program.id;
    const created = await sessions.createStructured(input("Gainage"));
    const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
    const wrap = (children: React.ReactNode) => (
      <TestSafeAreaProvider>
        <ProfileServiceContext.Provider value={profiles}>
          <SessionServiceContext.Provider value={new SessionService(sessions)}>
            <ReferentialServiceContext.Provider value={referentials}>
              <PlanningServiceContext.Provider value={planning}>
                <ProgramServiceContext.Provider value={programs}>{children}</ProgramServiceContext.Provider>
              </PlanningServiceContext.Provider>
            </ReferentialServiceContext.Provider>
          </SessionServiceContext.Provider>
        </ProfileServiceContext.Provider>
      </TestSafeAreaProvider>
    );
    let open: ((params: Record<string, string> | null) => void) | null = null;
    function Stack() {
      const [planningParams, setPlanningParams] = useState<Record<string, string> | null>(null);
      open = setPlanningParams;
      return (
        <>
          <ProgramSheetScreen params={{ programId }} />
          {planningParams !== null ? <PlanningScreen params={planningParams} /> : null}
        </>
      );
    }
    mockPush.mockImplementation((route: unknown) => {
      const target = route as { pathname: string; params: Record<string, string> };
      if (target.pathname === "/planning") act(() => open!({ ...target.params, sessionId: created.id }));
    });
    mockBack.mockImplementation(() => open?.(null));
    render(wrap(<Stack />));
    await flush();
    await runFocus();
    const save = () => screen.getByLabelText("Enregistrer le programme", { includeHiddenElements: true });
    const planOnce = async () => {
      fireEvent.press(screen.getByTestId("program-floating-create"));
      fireEvent.press(screen.getByTestId("program-plan"));
      await flush();
      expect(screen.getByTestId("screen-header-validate")).toBeTruthy();
      fireEvent.press(screen.getByTestId("screen-header-validate"));
      await flush();
      await runFocus();
    };
    await planOnce();
    expect(save().props.accessibilityState).toMatchObject({ disabled: false });
    await planOnce();
    expect(save().props.accessibilityState).toMatchObject({ disabled: false });
  });
});
