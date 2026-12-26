import { act, fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { router as appRouter, Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, type ReactNode } from "react";
import { Alert, Pressable, Text, type AlertButton } from "react-native";

import { EVERY_TIME } from "@/domain/planning/Routine";
import { createDefaultProfile } from "@/domain/preferences/Profile";
import type { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import { PlanningService } from "@/features/planning/PlanningService";
import { PlanningServiceContext } from "@/features/planning/PlanningServiceContext";
import { useProgramSummaries } from "@/features/programs/ProgramCatalogue";
import { ProgramService } from "@/features/programs/ProgramService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import { takeProgramRoutineEdit } from "@/features/programs/programSheetRelay";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { NATIVE_SHEET_OPTIONS } from "@/shared/ui/nativeSheet";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Recette de Hermann du 20/12/2026 — création de programme abandonnée puis rattachement d'une routine, sur le vrai routeur (pile et
 * focus réels d'expo-router) et SQLite réelle : programme créé depuis un format, routine planifiée depuis son bouton flottant, croix ;
 * puis nouveau programme et « Rattacher une routine existante ». La planification est simulée (elle enregistre la routine et se ferme).
 * Une suite verte ne remplace pas la vérification sur iPhone.
 */

jest.mock("@/shared/ui/useReduceMotion", () => ({ useReduceMotion: () => true }));
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));

let database: NodeSqliteDatabase;
let planning: PlanningService;
let programs: ProgramService;
let ids = 0;
const NOW = new Date(2030, 7, 10, 12, 0);

beforeEach(async () => {
  ids = 0;
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(database);
  planning = new PlanningService({
    repository: new SqliteRoutineRepository(database),
    newId: () => `r-${++ids}`,
    now: () => NOW,
    occurrenceExecutions: () => occurrenceExecutions.list(),
    reminders: { refresh: async () => undefined, ensurePermission: async () => true, isPermitted: async () => true },
  });
  programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, newId: () => `p-${++ids}`, now: () => NOW });
});

// D-716 (Hermann, 26/12/2026) : croix d'un programme avec du travail non enregistré — « Enregistrer » ou « Abandonner » ; ces
// scénarios abandonnent. [Croix sans question — remplacé.]
let alertSpy: ReturnType<typeof jest.spyOn>;
beforeEach(() => {
  alertSpy = jest.spyOn(Alert, "alert").mockImplementation((_title: string, _message?: string, buttons?: AlertButton[]) => {
    buttons?.find((button) => button.text === "Abandonner")?.onPress?.();
  });
});

afterEach(() => {
  alertSpy.mockRestore();
  database.close();
});

const profiles = { getProfile: jest.fn(async () => createDefaultProfile("profile-1", NOW.toISOString())) } as unknown as ProfileService;

function Wrapper({ children }: { readonly children: ReactNode }) {
  return (
    <TestSafeAreaProvider>
      <SessionServiceContext.Provider value={new SessionService(new SqliteSessionRepository(database))}>
        <ProfileServiceContext.Provider value={profiles}>
          <PlanningServiceContext.Provider value={planning}>
            <ProgramServiceContext.Provider value={programs}>{children}</ProgramServiceContext.Provider>
          </PlanningServiceContext.Provider>
        </ProfileServiceContext.Provider>
      </SessionServiceContext.Provider>
    </TestSafeAreaProvider>
  );
}

/** Pile racine : mêmes présentations que `app/_layout.tsx` pour les écrans du parcours. */
function RootStack() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="program-new" options={{ presentation: "fullScreenModal" }} />
      <Stack.Screen
        name="program-sheet"
        options={({ route }) =>
          (route.params as { format?: string } | undefined)?.format !== undefined
            ? { presentation: "transparentModal", animation: "fade", contentStyle: { backgroundColor: "transparent" } }
            : { presentation: "fullScreenModal" }
        }
      />
      <Stack.Screen name="planning" options={NATIVE_SHEET_OPTIONS} />
      <Stack.Screen name="program-attach" options={NATIVE_SHEET_OPTIONS} />
    </Stack>
  );
}

/** Liste des programmes (écran d'origine) : « Créer un programme » ouvre la page des formats, comme le catalogue. */
function ProgramList() {
  const router = useRouter();
  // Liste relue au retour au premier plan, comme le catalogue (`CatalogueScreen`).
  const { summaries, reload } = useProgramSummaries(programs);
  useFocusEffect(useCallback(() => reload(), [reload]));
  return (
    <>
      <Pressable onPress={() => router.push("/program-new")} testID="list-create">
        <Text>Programmes</Text>
      </Pressable>
      {(summaries ?? []).map((summary) => (
        <Text key={summary.program.id} testID={`list-program-${summary.program.id}`}>
          {summary.program.name}
        </Text>
      ))}
    </>
  );
}

/**
 * Planification simulée : sa coche rend la routine au brouillon du programme, puis la feuille se ferme. D-716, complément du 26/12/2026
 * (registre c5f9fc6df) : rien n'est écrit. [Routine enregistrée dans le programme par la planification — remplacé.]
 */
function PlanningStub() {
  const router = useRouter();
  const { programId } = useLocalSearchParams<{ programId: string }>();
  useEffect(() => {
    const editing = takeProgramRoutineEdit(null);
    const draft = {
      name: "Routine du programme abandonné",
      startDate: "2030-08-12",
      time: "08:00",
      repetition: { unit: "DAY" as const, every: 1, weekdays: [], end: { kind: "UNTIL" as const, date: "2030-09-01" } },
      entries: [{ id: "e1", sessionId: "s-a", frequency: EVERY_TIME }],
      reminderMinutes: null,
      programId,
    };
    void planning.previewCreation(draft, "r-brouillon").then((result) => {
      if (editing !== null && result.status === "SAVED")
        editing.onValidate({ routineId: "r-brouillon", isNew: true, draft, routine: result.routine, levels: null, cycleLevels: false, keptCollisions: [] });
      router.back();
    });
  }, [programId, router]);
  return null;
}

/** `renderRouter` installe des minuteurs simulés : promesses vidées et minuteurs avancés à chaque tour. */
async function flush() {
  for (let index = 0; index < 12; index += 1)
    await act(async () => {
      for (let step = 0; step < 6; step += 1) await Promise.resolve();
      jest.advanceTimersByTime(700);
    });
}

function renderApp() {
  return renderRouter(
    {
      _layout: RootStack,
      index: ProgramList,
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      "program-new": require("../../../../app/program-new").default,
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      "program-sheet": require("../../../../app/program-sheet").default,
      planning: PlanningStub,
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      "program-attach": require("../../../../app/program-attach").default,
    },
    { initialUrl: "/", wrapper: Wrapper },
  );
}

/** Liste → « Créer un programme » → format Libre → carte validée → nom saisi. */
async function openNewProgram(name: string) {
  fireEvent.press(screen.getByTestId("list-create"));
  await flush();
  fireEvent.press(screen.getByTestId("program-new-format-FREE"));
  await flush();
  fireEvent.changeText(screen.getByTestId("program-format-name"), name);
  fireEvent.press(screen.getByTestId("program-format-header-validate"));
  await flush();
  fireEvent.changeText(screen.getByTestId("program-name"), name);
  await flush();
}

/** Programme créé depuis un format, routine planifiée depuis son bouton flottant (la planification simulée l'enregistre). */
async function planFromProgram() {
  fireEvent.press(screen.getByTestId("program-floating-create"));
  fireEvent.press(screen.getByTestId("program-plan"));
  await flush();
  await flush();
}

describe("recette du 20/12/2026 — création de programme abandonnée", () => {
  it("croix après une routine planifiée depuis le programme : rien n'est conservé, ni le programme ni la routine", async () => {
    renderApp();
    await flush();
    await openNewProgram("Abandonné");
    await planFromProgram();
    // D-716 (26/12/2026) : la routine planifiée reste dans le brouillon du programme. [Enregistrée dans le programme — remplacé.]
    expect(await planning.listRoutines()).toEqual([]);
    expect(screen.getByText("Routine du programme abandonné")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Fermer sans enregistrer"));
    expect(alertSpy.mock.calls.at(-1)?.[0]).toBe("Modifications non enregistrées");
    await flush();
    await flush();
    expect(await programs.listSummaries()).toEqual([]);
    // [Avant correction : routine conservée, détachée (programId vide), donc proposée par « Rattacher une routine existante ».]
    expect(await planning.listRoutines()).toEqual([]);
  });

  it("scénario complet : nouveau programme, « Rattacher une routine existante » ne propose pas la routine abandonnée ; croix : liste des programmes, sans bouton flottant ni menu", async () => {
    const router = renderApp();
    await flush();
    await openNewProgram("Abandonné");
    await planFromProgram();
    fireEvent.press(screen.getByLabelText("Fermer sans enregistrer"));
    await flush();
    await flush();
    expect(router.getPathname()).toBe("/");
    await openNewProgram("Nouveau");
    fireEvent.press(screen.getByTestId("program-floating-create"));
    fireEvent.press(screen.getByTestId("program-attach"));
    await flush();
    expect(router.getPathname()).toBe("/program-attach");
    expect(screen.queryByText("Routine du programme abandonné")).toBeNull();
    expect(await programs.attachChoices({ start: "2030-08-12", end: "2030-09-08" }, new Set(), new Set())).toEqual([]);
    act(() => appRouter.back());
    await flush();
    expect(router.getPathname()).toBe("/program-sheet");
    fireEvent.press(screen.getByLabelText("Fermer sans enregistrer"));
    await flush();
    expect(router.getPathname()).toBe("/");
    expect(screen.getByTestId("list-create")).toBeTruthy();
    expect(screen.queryByTestId("program-new-list")).toBeNull();
    expect(screen.queryByTestId("program-floating-create")).toBeNull();
    expect(screen.queryByTestId("program-attach")).toBeNull();
    expect(screen.queryByTestId("program-plan")).toBeNull();
  });

  // Recette du 25/12/2026 (Hermann : « Création d'un programme de type cycle, création d'une routine, annulation de la création du programme
  // avec la croix : […] le programme apparaît dans la liste des programmes actifs ; sortir et revenir de l'écran […] fait disparaître le
  // programme »).
  it("croix après une routine planifiée : la liste des programmes, relue à son retour, ne montre pas le programme abandonné", async () => {
    const router = renderApp();
    await flush();
    await openNewProgram("Abandonné");
    await planFromProgram();
    fireEvent.press(screen.getByLabelText("Fermer sans enregistrer"));
    await flush();
    await flush();
    expect(router.getPathname()).toBe("/");
    expect(await programs.listSummaries()).toEqual([]);
    expect(screen.queryByText("Abandonné")).toBeNull();
  });

  it("croix de la carte de création (avant validation) : retour à la page des formats, inchangé", async () => {
    const router = renderApp();
    await flush();
    fireEvent.press(screen.getByTestId("list-create"));
    await flush();
    fireEvent.press(screen.getByTestId("program-new-format-FREE"));
    await flush();
    fireEvent.press(screen.getByTestId("program-format-header-cancel"));
    await flush();
    expect(router.getPathname()).toBe("/program-new");
    expect(screen.queryByTestId("program-floating-create")).toBeNull();
    expect(screen.queryByTestId("program-plan")).toBeNull();
  });

  it("croix : retour à l'écran d'origine (liste des programmes), jamais à la page des formats", async () => {
    const router = renderApp();
    await flush();
    await openNewProgram("Abandonné");
    fireEvent.press(screen.getByLabelText("Fermer sans enregistrer"));
    await flush();
    expect(router.getPathname()).toBe("/");
    expect(screen.queryByTestId("program-new-list")).toBeNull();
    expect(screen.queryByTestId("program-floating-create")).toBeNull();
    expect(screen.queryByTestId("program-plan")).toBeNull();
  });
});
