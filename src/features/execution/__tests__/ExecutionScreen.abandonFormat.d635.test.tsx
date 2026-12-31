import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { AppState, StyleSheet, type AppStateStatus } from "react-native";

import { durationParameters, repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteProfileRepository } from "@/infrastructure/database/repositories/SqliteProfileRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { ExecutionSignalAdapter } from "@/infrastructure/haptics/ExecutionSignalAdapter";
import { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

import { ExecutionScreen } from "../ExecutionScreen";
import { ExecutionService } from "../ExecutionService";
import { ExecutionServiceContext } from "../ExecutionServiceContext";

/**
 * D-635 (ex-D-623 de la branche docs/planification-grille-creneaux), décision de Hermann du 02/12/2026 — abandon d'un format pendant
 * l'exécution. Dans l'état En pause d'un Format (Death by, AMRAP, For time, EMOM) : Pause désactivé, Arrêt à gauche (inchangé),
 * « Abandon format » à droite, qui clôt le Format avec son résultat partiel (incomplet) par sa feuille de fin, puis lance l'élément
 * suivant ; absent sur le dernier élément ; exercice libre inchangé.
 *
 * [L'état En pause atteint par la seule commande de Pause du noyau (Pause des Formats désactivée les 16/11 et 18/11/2026) — remplacé le
 * 02/12/2026 : réponse de Hermann « Réactiver la Pause » — le bouton Pause des Formats redevient actif et ouvre l'état En pause.]
 * Réponse « Pas pour Tabata » : Tabata inchangé.
 */

jest.mock("expo-router", () => ({
  useRouter: () => ({ back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() }),
  useFocusEffect: (effect: () => void | (() => void)) => jest.requireActual<typeof import("react")>("react").useEffect(effect, [effect]),
}));
jest.mock("expo-haptics", () => ({ impactAsync: jest.fn(() => Promise.resolve()), selectionAsync: jest.fn(() => Promise.resolve()), ImpactFeedbackStyle: { Light: "light", Medium: "medium", Heavy: "heavy" } }));

const S = 1000;
const T0 = Date.UTC(2026, 11, 2, 19, 0, 0);

type FormatCase = { readonly key: "DEATH_BY" | "AMRAP" | "FOR_TIME" | "EMOM"; readonly settings: Record<string, number>; readonly closureTitle: string; readonly skipLabel: string };

const FORMATS: readonly FormatCase[] = [
  { key: "DEATH_BY", settings: { intervalSeconds: 60, incrementPerRound: 2 }, closureTitle: "Fin du Death by", skipLabel: "Passer le reste du bloc et continuer" },
  { key: "AMRAP", settings: { durationSeconds: 120, incrementPerRound: 0 }, closureTitle: "Fin du bloc", skipLabel: "Passer le reste du bloc et continuer" },
  { key: "FOR_TIME", settings: { timeCapSeconds: 600 }, closureTitle: "Arrêt du For Time", skipLabel: "Passer le reste du bloc et continuer" },
  { key: "EMOM", settings: { intervalSeconds: 60 }, closureTitle: "Fin de l’EMOM", skipLabel: "Passer cet effort" },
];

/** D-635 « Passer » (03/12/2026) : Death by, AMRAP et For time closent le bloc par leur feuille de fin ; l'EMOM saute un effort. */
const BLOCK_FORMATS: readonly FormatCase[] = FORMATS.filter((format) => format.key !== "EMOM");

/** Précision de Hermann du 04/12/2026 sur D-623 : EMOM « Dans l'intervalle » (Circuit porteur, E et F dans chaque intervalle, 2 tours). */
const EMOM_SHARED_INTERVAL = {
  kind: "CIRCUIT" as const,
  circuit: {
    id: "c",
    repeatCount: 2,
    nature: "TOURS" as const,
    format: { key: "EMOM" as const, settings: { windowSeconds: 60 } },
    exercises: [exerciseActivity("E", repetitionParameters(10, 2, 0), { format: { key: "EMOM", settings: {} } }), exerciseActivity("F", repetitionParameters(10, 2, 0), { format: { key: "EMOM", settings: {} } })],
  },
};

/** Recette du 04/12/2026 : « Passer » au-dessus du voile de la Pause (`zIndex` 2) seulement s'il est actif. */
function aboveVeil(testID: string): boolean {
  return (StyleSheet.flatten(screen.getByTestId(testID).props.style) as { zIndex?: number } | undefined)?.zIndex === 2;
}

async function setup(format: FormatCase | null, withNext: boolean, sharedInterval = false) {
  jest.spyOn(AppState, "addEventListener").mockImplementation(((_type: string, _listener: (state: AppStateStatus) => void) => ({ remove: () => undefined })) as never);
  const database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  const session = structuredSession(
    {
      elements: [
        sharedInterval
          ? EMOM_SHARED_INTERVAL
          : { kind: "EXERCISE" as const, exercise: exerciseActivity("E", repetitionParameters(10, 3, 0), format === null ? {} : { format: { key: format.key, settings: format.settings } }) },
        ...(withNext ? [{ kind: "EXERCISE" as const, exercise: exerciseActivity("B", durationParameters(30, 1, 0)) }] : []),
      ],
      stopPoints: [],
    },
    { name: "Abandon format D-635" },
  );
  const clock = { ms: T0, nowMs: () => clock.ms };
  const timers: { at: number; callback: () => void; id: number }[] = [];
  let timerId = 0;
  const scheduler = {
    setTimeout: (callback: () => void, delayMs: number) => {
      timerId += 1;
      timers.push({ at: clock.ms + delayMs, callback, id: timerId });
      return timerId;
    },
    clearTimeout: (handle: unknown) => {
      const index = timers.findIndex((timer) => timer.id === handle);
      if (index >= 0) timers.splice(index, 1);
    },
  };
  const repository = new SqliteExecutionRepository(database);
  const service = new ExecutionService({ repository, clock, scheduler, newId: () => "exec-abandon", loadSession: async () => session });
  const profileService = new ProfileService(new SqliteProfileRepository(database));
  const value = { service, signals: new ExecutionSignalAdapter(), screenAwake: { keepAwake: () => undefined } };

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <TestSafeAreaProvider>
        <ProfileServiceContext.Provider value={profileService}>
          <ExecutionServiceContext.Provider value={value}>{children}</ExecutionServiceContext.Provider>
        </ProfileServiceContext.Provider>
      </TestSafeAreaProvider>
    );
  }

  async function at(seconds: number) {
    const target = T0 + seconds * S;
    for (;;) {
      timers.sort((a, b) => a.at - b.at);
      const due = timers[0];
      if (due === undefined || due.at > target) break;
      timers.shift();
      clock.ms = Math.max(clock.ms, due.at);
      await act(async () => {
        due.callback();
        await Promise.resolve();
      });
    }
    clock.ms = target;
    await act(async () => {
      await service.dispatch({ type: "TICK" });
    });
  }

  render(<ExecutionScreen sessionId={session.id} />, { wrapper: Wrapper });
  await act(async () => {
    await new Promise((resolve) => setImmediate(resolve));
  });
  await press("execution-start");
  return { service, at };
}

async function press(testID: string) {
  await act(async () => {
    fireEvent.press(screen.getByTestId(testID));
    await new Promise((resolve) => setImmediate(resolve));
  });
}

/** Mise en pause par le bouton Pause, actif pendant un Format (réponse de Hermann du 02/12/2026), ou par le noyau hors Format. */
async function pause(service: ExecutionService) {
  if (service.project()?.format != null) {
    await press("execution-pause");
    return;
  }
  await act(async () => {
    await service.dispatch({ type: "PAUSE", reason: "USER" });
  });
}

/** Le Format est en cours de travail, sur la première série en répétitions de « Mouvement E ». */
async function inFormatWork(service: ExecutionService, at: (seconds: number) => Promise<void>) {
  for (let second = 1; second <= 15 && !(service.project()?.format?.phase === "WORK" && service.project()?.phase === "ACTIVITY"); second += 1) await at(second);
  expect(service.project()?.format?.phase).toBe("WORK");
  expect(screen.getByTestId("execution-title")).toHaveTextContent("Mouvement E");
}

describe("D-635 — abandon d'un format pendant l'exécution", () => {
  // Réponse de Hermann du 02/12/2026 (« Réactiver la Pause ») : le bouton Pause des Formats redevient actif ; il ouvre l'état En pause
  // (Arrêt à gauche, Pause grisée, « Abandon format » à droite ou emplacement vide si dernier élément), sans reprise.
  it.each(FORMATS)("$key : Pause active pendant le Format → état En pause avec les bons boutons, sans reprise", async (format) => {
    const { service, at } = await setup(format, true);
    await inFormatWork(service, at);
    expect(screen.getByTestId("execution-pause").props.accessibilityState).toMatchObject({ disabled: false });
    await press("execution-pause");
    expect(service.project()?.status).toBe("PAUSED");
    expect(screen.getByTestId("execution-stop")).toBeTruthy();
    expect(screen.getByTestId("execution-pause").props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.queryByTestId("execution-resume")).toBeNull();
    expect(screen.getByTestId("execution-abandon-format")).toBeTruthy();
    // Appui sur la Pause grisée : aucune reprise.
    await press("execution-pause");
    expect(service.project()?.status).toBe("PAUSED");
  });

  // [Remplacé le 03/12/2026 (D-635 « Passer », recette af-pause de Hermann) : « Abandon format » masqué au dernier élément → « Passer », toujours présent, grisé s'il ne reste rien après.]
  it("dernier élément : Pause active → En pause, « Passer » grisé à droite", async () => {
    const { service, at } = await setup(FORMATS[1]!, false);
    await inFormatWork(service, at);
    await press("execution-pause");
    expect(service.project()?.status).toBe("PAUSED");
    expect(screen.getByTestId("execution-abandon-format").props.accessibilityState).toMatchObject({ disabled: true });
    // Recette du 04/12/2026 (Hermann : « Passer » inactif « derrière le voile ») : grisé, sous le voile ; Arrêt reste au-dessus.
    expect(screen.getByTestId("execution-stop-veil")).toBeTruthy();
    expect(aboveVeil("execution-abandon-format")).toBe(false);
    expect(aboveVeil("execution-stop")).toBe(true);
  });

  it.each(BLOCK_FORMATS)("$key dernier élément : « Passer » grisé sous le voile de la Pause", async (format) => {
    const { service, at } = await setup(format, false);
    await inFormatWork(service, at);
    await pause(service);
    expect(screen.getByTestId("execution-abandon-format").props.accessibilityState).toMatchObject({ disabled: true });
    expect(aboveVeil("execution-abandon-format")).toBe(false);
  });

  it("EMOM « Dans l'intervalle » en pause : « Passer » annoncé « Passer cet intervalle », actif au-dessus du voile", async () => {
    const { service, at } = await setup(FORMATS[3]!, false, true);
    await inFormatWork(service, at);
    await pause(service);
    const button = screen.getByTestId("execution-abandon-format");
    expect(button.props.accessibilityLabel).toBe("Passer cet intervalle");
    expect(button.props.accessibilityState).toMatchObject({ disabled: false });
    expect(aboveVeil("execution-abandon-format")).toBe(true);
    // Précision du 04/12/2026 : l'intervalle entier est sauté — E du tour 2, jamais F du tour 1.
    await press("execution-abandon-format");
    await at(20);
    expect(service.project()?.format?.emom?.window).toBe(2);
    expect(screen.getByTestId("execution-title")).toHaveTextContent("Mouvement E");
  });

  it.each(FORMATS)("$key en pause, suivi d'un élément : Arrêt à gauche, Pause désactivé, « Passer » à droite", async (format) => {
    const { service, at } = await setup(format, true);
    await inFormatWork(service, at);
    await pause(service);
    expect(service.project()?.status).toBe("PAUSED");
    expect(screen.getByTestId("execution-stop")).toBeTruthy();
    // Pas de reprise : Pause désactivé, aucun bouton Reprendre.
    expect(screen.getByTestId("execution-pause").props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.queryByTestId("execution-resume")).toBeNull();
    // « Passer » à la place du bouton de validation, annoncé avec son effet. [« Abandon format » sur deux lignes, « Abandonner le format
    // et passer à l'exercice suivant » — remplacé le 03/12/2026 (D-635 « Passer »).]
    const button = screen.getByTestId("execution-abandon-format");
    expect(button.props.accessibilityLabel).toBe(format.skipLabel);
    expect(button.props.accessibilityState).toMatchObject({ disabled: false });
    expect(button).toHaveTextContent("Passer");
    expect(screen.queryByTestId("execution-emom-next")).toBeNull();
    expect(screen.queryByTestId("execution-plus-tour")).toBeNull();
    expect(screen.queryByTestId("execution-for-time-next")).toBeNull();
    expect(screen.queryByTestId("execution-next-command")).toBeNull();
  });

  // [EMOM compris — remplacé le 03/12/2026 (D-635 « Passer ») : l'EMOM saute un effort, sans feuille (tests EMOM plus bas).]
  it.each(BLOCK_FORMATS)("$key : « Passer » → feuille de fin, résultat partiel incomplet, élément suivant lancé, sans retour", async (format) => {
    const { service, at } = await setup(format, true);
    await inFormatWork(service, at);
    const interruptedKey = service.project()?.target;
    await pause(service);
    await press("execution-abandon-format");
    expect(screen.getByTestId("execution-partial-title")).toHaveTextContent(format.closureTitle);
    expect(screen.getByTestId("execution-partial-name")).toHaveTextContent("Mouvement E");
    await press("execution-partial-value-2");
    await press("execution-partial-validate");
    expect(screen.queryByTestId("execution-partial")).toBeNull();
    // Élément suivant lancé, séance en cours.
    expect(service.project()?.status).toBe("RUNNING");
    expect(service.project()?.format).toBeNull();
    expect(screen.getByTestId("execution-title")).toHaveTextContent("Mouvement B");
    // Résultat partiel : répétitions saisies enregistrées par le Format (même enregistrement que l'Arrêt), exercice partiel.
    expect([...service.partialRepetitions().values()]).toContain(2);
    expect(typeof interruptedKey).toBe("string");
    expect(service.occurrences().filter((occurrence) => occurrence.exerciseId === "E").map((occurrence) => occurrence.status)).toContain("PARTIAL");
    // Aucun retour : plus aucun bouton d'abandon, même en pause.
    await pause(service);
    expect(screen.queryByTestId("execution-abandon-format")).toBeNull();
    expect(screen.getByTestId("execution-resume")).toBeTruthy();
  });

  it("la croix de la feuille de fin revient à la pause, sans rien changer", async () => {
    const { service, at } = await setup(FORMATS[0]!, true);
    await inFormatWork(service, at);
    await pause(service);
    await press("execution-abandon-format");
    await press("execution-partial-cancel");
    expect(screen.queryByTestId("execution-partial")).toBeNull();
    expect(service.project()?.status).toBe("PAUSED");
    expect(service.project()?.format?.kind).toBe("DEATH_BY");
    expect(screen.getByTestId("execution-abandon-format")).toBeTruthy();
  });

  it("Arrêt depuis la pause d'un Format : la séance s'arrête comme avant (feuille « Arrêt du Death by »)", async () => {
    const { service, at } = await setup(FORMATS[0]!, true);
    await inFormatWork(service, at);
    await pause(service);
    await press("execution-stop");
    // D-733 (31/12/2026) : fenêtre des raisons d'arrêt ; une tuile poursuit l'arrêt.
    if (screen.queryByTestId("execution-stop-reason-OTHER") !== null) await press("execution-stop-reason-OTHER");
    expect(screen.getByTestId("execution-partial-title")).toHaveTextContent("Arrêt du Death by");
    await press("execution-partial-value-1");
    await press("execution-partial-validate");
    expect(service.project()?.status).toBe("FINISHED");
  });

  // [Remplacé le 03/12/2026 (D-635 « Passer », recette af-pause de Hermann) : « Abandon format » masqué au dernier élément → « Passer », toujours présent, grisé s'il ne reste rien après.]
  it.each(BLOCK_FORMATS)("$key dernier élément de la séance : « Passer » grisé, inactif", async (format) => {
    const { service, at } = await setup(format, false);
    await inFormatWork(service, at);
    await pause(service);
    expect(screen.getByTestId("execution-stop")).toBeTruthy();
    expect(screen.getByTestId("execution-pause").props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.queryByTestId("execution-resume")).toBeNull();
    const button = screen.getByTestId("execution-abandon-format");
    expect(button.props.accessibilityState).toMatchObject({ disabled: true });
    await press("execution-abandon-format");
    expect(service.project()?.status).toBe("PAUSED");
    expect(screen.queryByTestId("execution-partial")).toBeNull();
  });

  it("EMOM dernier élément : « Passer » saute un effort (sans feuille) jusqu'au dernier, où il est grisé", async () => {
    const emom = FORMATS.find((format) => format.key === "EMOM")!;
    const { service, at } = await setup(emom, false);
    await inFormatWork(service, at);
    // Trois séries = trois fenêtres (efforts) : la première et la deuxième se passent, la troisième est la dernière.
    for (const window of [1, 2]) {
      await pause(service);
      expect(service.project()?.format?.emom?.window).toBe(window);
      expect(screen.getByTestId("execution-abandon-format").props.accessibilityState).toMatchObject({ disabled: false });
      await press("execution-abandon-format");
      expect(screen.queryByTestId("execution-partial")).toBeNull();
      expect(service.project()?.status).toBe("RUNNING");
    }
    expect(service.project()?.format?.emom?.window).toBe(3);
    await pause(service);
    expect(screen.getByTestId("execution-abandon-format").props.accessibilityState).toMatchObject({ disabled: true });
    // Recette du 04/12/2026 : grisé, sous le voile de la Pause.
    expect(aboveVeil("execution-abandon-format")).toBe(false);
  });

  it("EMOM suivi d'un élément : « Passer » sur le dernier effort lance l'élément suivant", async () => {
    const emom = FORMATS.find((format) => format.key === "EMOM")!;
    const { service, at } = await setup(emom, true);
    await inFormatWork(service, at);
    for (let skips = 0; skips < 3; skips += 1) {
      await pause(service);
      await press("execution-abandon-format");
    }
    expect(service.project()?.format).toBeNull();
    expect(screen.getByTestId("execution-title")).toHaveTextContent("Mouvement B");
  });

  // D-637 (ex-D-624 de la branche docs, 03/12/2026) : le bouton de validation porte le symbole « Fait », annoncé « Fait ».
  it("EMOM en cours : le bouton de validation est annoncé « Fait »", async () => {
    const emom = FORMATS.find((format) => format.key === "EMOM")!;
    const { service, at } = await setup(emom, true);
    await inFormatWork(service, at);
    expect(screen.getByTestId("execution-emom-next").props.accessibilityLabel).toBe("Fait");
  });

  it("hors pause, l'écran du Format en cours garde son bouton de droite (Suivant / Tour)", async () => {
    const { service, at } = await setup(FORMATS[0]!, true);
    await inFormatWork(service, at);
    expect(screen.getByTestId("execution-emom-next")).toBeTruthy();
    expect(screen.queryByTestId("execution-abandon-format")).toBeNull();
  });

  it("exercice libre suivi d'un élément : Suivant inchangé, jamais d'« Abandon format »", async () => {
    const { service, at } = await setup(null, true);
    await at(15);
    expect(service.project()?.format).toBeNull();
    expect(screen.getByTestId("execution-next-command")).toBeTruthy();
    expect(screen.queryByTestId("execution-abandon-format")).toBeNull();
    await press("execution-pause");
    expect(service.project()?.status).toBe("PAUSED");
    expect(screen.getByTestId("execution-resume")).toBeTruthy();
    expect(screen.getByTestId("execution-next-command")).toBeTruthy();
    expect(screen.queryByTestId("execution-abandon-format")).toBeNull();
  });
});
