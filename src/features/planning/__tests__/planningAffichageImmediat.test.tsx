import { act, render, screen } from "@testing-library/react-native";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { ReactElement } from "react";
import { View } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { EVERY_TIME, type Routine } from "@/domain/planning/Routine";
import type { StructuredSessionInput } from "@/domain/sessions/structuredInput";
import { PlanningScreen } from "@/features/planning/PlanningScreen";
import { PlanningService } from "@/features/planning/PlanningService";
import { PlanningServiceContext } from "@/features/planning/PlanningServiceContext";
import { primeOccurrenceOpening, primeRoutineOpening } from "@/features/planning/routineOpeningRelay";
import { ProgramService } from "@/features/programs/ProgramService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import { requestProgramRoutineEdit } from "@/features/programs/programSheetRelay";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { databaseWriteVersion, noteDatabaseWrite, resetDatabaseWriteTrackingForTests, trackDatabaseWrites } from "@/shared/utils/writeVersion";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Vidéo iPhone de Hermann du 27/12/2026, 19:00 (« Corriger l'affichage, une page blanche, puis des informations affichées dans un drôle
 * d'ordre ») ; décision du 27/12/2026 (« quand les données sont en mémoire, l'écran s'affiche aussitôt, complet, sans écran vide ; [les
 * informations] sont calculées avant l'affichage, et non ajoutées ensuite ») : routine terminée ouverte depuis l'écran du programme —
 * « Routine terminée » en lecture seule dès la première image (données en mémoire), jamais l'état modifiable d'abord (lecture à froid).
 * Jest n'exerce pas la mise en page : vérification sur iPhone nécessaire.
 */

const mockBack = jest.fn();
const mockPush = jest.fn();
jest.mock("expo-crypto", () => {
  let counter = 0;
  return { randomUUID: jest.fn(() => `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`) };
});
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return { ...actual, useRouter: () => ({ push: mockPush, back: mockBack }), useFocusEffect: () => undefined };
});

const START = "2030-08-05";
let database: NodeSqliteDatabase;
let sessions: SqliteSessionRepository;
let sessionService: SessionService;
let planning: PlanningService;
let programs: ProgramService;
let clock: Date;
let ids = 0;

beforeEach(async () => {
  trackDatabaseWrites();
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  await database.runAsync(
    `INSERT INTO movements (id, name, normalized_name, description, category_id, next_phase_id, created_at, updated_at)
     VALUES ('mv-squat', 'Squat', 'squat', NULL, 'cardio', 1, '2026-10-28T08:00:00.000Z', '2026-10-28T08:00:00.000Z')`,
  );
  await database.runAsync("INSERT INTO movement_body_zones (movement_id, body_zone_id) VALUES ('mv-squat', 'dos')");
  sessions = new SqliteSessionRepository(database);
  sessionService = new SessionService(sessions);
  clock = new Date(2030, 0, 1);
  planning = new PlanningService({
    repository: new SqliteRoutineRepository(database),
    newId: () => `routine-${String(++ids).padStart(4, "0")}`,
    now: () => clock,
    writeVersion: databaseWriteVersion,
  });
  programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, newId: () => `prog-${++ids}`, now: () => clock });
  jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation((...args: unknown[]) => {
    (args[0] as (x: number, y: number, width: number, height: number) => void)(100, 300, 40, 32);
  });
});

afterEach(() => {
  database.close();
  resetDatabaseWriteTrackingForTests();
  jest.restoreAllMocks();
});

const input = (name: string): StructuredSessionInput => ({
  name,
  labelId: null,
  initialCountdownSeconds: 10,
  finalPhaseSeconds: 5,
  structure: {
    elements: [
      {
        kind: "CIRCUIT" as const,
        circuit: {
          id: `${name}-circuit`,
          repeatCount: 1,
          nature: "TOURS" as const,
          exercises: [{ id: `${name}-0`, type: "EXERCISE" as const, executionParameters: durationParameters(30), postActivityRecoverySeconds: 0, sourceMovementId: "mv-squat" }],
        },
      },
    ],
    stopPoints: [],
  },
});

/** Une étape de résolution des lectures (une seule boucle d'événements). */
async function step() {
  await act(async () => {
    await new Promise((resolve) => setImmediate(resolve));
  });
}

function tree(element: ReactElement) {
  const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
  return (
    <TestSafeAreaProvider>
      <SessionServiceContext.Provider value={sessionService}>
        <ReferentialServiceContext.Provider value={referentials}>
          <PlanningServiceContext.Provider value={planning}>
            <ProgramServiceContext.Provider value={programs}>{element}</ProgramServiceContext.Provider>
          </PlanningServiceContext.Provider>
        </ReferentialServiceContext.Provider>
      </SessionServiceContext.Provider>
    </TestSafeAreaProvider>
  );
}

/** Routine d'un programme, sans répétition, au 5 août 2030 ; l'horloge passe ensuite en 2031 : routine terminée (D-540). */
async function finishedProgramRoutine(): Promise<{ readonly routine: Routine; readonly programId: string }> {
  const saved = await programs.createProgram({ name: "Rééducation genou droit", objective: "", startDate: "2030-08-01", endDate: "2030-10-31", painTracking: false });
  if (saved.status !== "SAVED") throw new Error(saved.status);
  const session = await sessions.createStructured(input("Course Demi-Fond 3×400"));
  const created = await planning.createRoutine({
    name: "Course Demi-Fond 3×400",
    startDate: START,
    time: "08:00",
    repetition: null,
    entries: [{ id: "e1", sessionId: session.id, frequency: EVERY_TIME }],
    reminderMinutes: null,
    programId: saved.program.id,
  });
  if (created.status !== "SAVED") throw new Error(created.status);
  clock = new Date(2031, 0, 1);
  return { routine: created.routine, programId: saved.program.id };
}

/** Catalogue des séances déjà lu (comme dans l'application, par l'écran précédent) : une ouverture, puis fermeture. */
async function warmCatalogue() {
  const first = render(tree(<PlanningScreen params={{ date: START }} />));
  for (let index = 0; index < 20; index += 1) await step();
  first.unmount();
}

const editable = () => screen.queryByText("Planifier une séance") !== null || screen.queryByTestId("screen-header-validate") !== null;
const finished = () => screen.queryAllByText("Routine terminée").length > 0;

describe("Planifier — affichage immédiat (vidéo du 27/12/2026, 19:00)", () => {
  it("routine terminée ouverte depuis le programme, données en mémoire : « Routine terminée » en lecture seule dès le premier rendu", async () => {
    const { routine, programId } = await finishedProgramRoutine();
    await warmCatalogue();
    // Écran du programme : programme, calendrier et état des routines déjà lus (aucune écriture depuis).
    await Promise.all([programs.getProgram(programId), programs.calendarVersions(programId), planning.routineActivity()]);
    // Ouverture : ni routines, ni programme, ni calendrier relus (lectures gardées).
    const routineList = jest.spyOn(SqliteRoutineRepository.prototype, "list");
    const routineGet = jest.spyOn(SqliteRoutineRepository.prototype, "get");
    const programGet = jest.spyOn(SqliteProgramRepository.prototype, "get");
    const calendarRead = jest.spyOn(SqliteProgramRepository.prototype, "calendarVersions");
    requestProgramRoutineEdit({ programId, routineId: routine.id, change: null, onValidate: () => undefined });
    primeRoutineOpening({ routine, program: undefined, startedOn: null });
    render(tree(<PlanningScreen params={{ routineId: routine.id }} />));
    // Premier rendu, avant toute lecture : état final complet.
    expect(finished()).toBe(true);
    expect(editable()).toBe(false);
    expect(screen.getByTestId("planning-name").props.editable).toBe(false);
    expect(screen.getByTestId("planning-name").props.value).toBe("Course Demi-Fond 3×400");
    for (let index = 0; index < 20; index += 1) {
      await step();
      expect(finished()).toBe(true);
      expect(editable()).toBe(false);
    }
    expect(routineList).not.toHaveBeenCalled();
    expect(routineGet).not.toHaveBeenCalled();
    expect(programGet).not.toHaveBeenCalled();
    expect(calendarRead).not.toHaveBeenCalled();
  });

  it("routine terminée, lecture à froid : rien n'est affiché avant l'état final, jamais l'état modifiable", async () => {
    const { routine, programId } = await finishedProgramRoutine();
    await warmCatalogue();
    // Écriture depuis les lectures : rien n'est en mémoire.
    noteDatabaseWrite();
    requestProgramRoutineEdit({ programId, routineId: routine.id, change: null, onValidate: () => undefined });
    primeRoutineOpening({ routine, program: undefined, startedOn: null });
    render(tree(<PlanningScreen params={{ routineId: routine.id }} />));
    expect(screen.queryByTestId("planning-name")).toBeNull();
    expect(editable()).toBe(false);
    let shown = false;
    for (let index = 0; index < 40; index += 1) {
      await step();
      expect(editable()).toBe(false);
      if (screen.queryByTestId("planning-name") !== null) {
        // Dès que le formulaire apparaît, il est dans son état final.
        expect(finished()).toBe(true);
        shown = true;
      }
    }
    expect(shown).toBe(true);
  });

  it("routine active ouverte depuis le programme : inchangée (« Planifier une séance », coche)", async () => {
    const { routine, programId } = await finishedProgramRoutine();
    clock = new Date(2030, 0, 1);
    await warmCatalogue();
    await Promise.all([programs.getProgram(programId), programs.calendarVersions(programId), planning.routineActivity()]);
    requestProgramRoutineEdit({ programId, routineId: routine.id, change: null, onValidate: () => undefined });
    primeRoutineOpening({ routine, program: undefined, startedOn: null });
    render(tree(<PlanningScreen params={{ routineId: routine.id }} />));
    expect(finished()).toBe(false);
    expect(screen.getByText("Planifier une séance")).toBeTruthy();
    expect(screen.getByTestId("screen-header-validate")).toBeTruthy();
    expect(screen.getByTestId("planning-name").props.editable).toBe(true);
  });

  it("créneau ouvert depuis l'Agenda, déjà lu : formulaire du créneau dès le premier rendu, sans relire le créneau", async () => {
    const session = await sessions.createStructured(input("Gainage"));
    const created = await planning.createRoutine({ name: "Gainage", startDate: START, time: "08:00", repetition: null, entries: [{ id: "e1", sessionId: session.id, frequency: EVERY_TIME }], reminderMinutes: null });
    if (created.status !== "SAVED") throw new Error(created.status);
    await warmCatalogue();
    const occurrence = (await planning.agendaData(START, START)).occurrences[0]!;
    const getOccurrence = jest.spyOn(planning, "getOccurrence");
    primeOccurrenceOpening({ routine: created.routine, occurrence });
    render(tree(<PlanningScreen params={{ routineId: created.routine.id, occurrenceKey: occurrence.key }} />));
    expect(screen.getByTestId("planning-name").props.value).toBe("Gainage");
    for (let index = 0; index < 20; index += 1) await step();
    expect(getOccurrence).not.toHaveBeenCalled();
    expect(mockBack).not.toHaveBeenCalled();
  });
});
