import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { NO_COMPLETION_DATA } from "@/domain/execution/completionData";
import type { Program } from "@/domain/programs/Program";
import type { ProgramCompletionAction } from "@/domain/programs/ProgramRepository";
import { DEFAULT_PHASE_THEME } from "@/domain/programs/phaseThemes";
import { addDays, mondayOf } from "@/domain/planning/Routine";
import { computeCompletions, type CompletionSession } from "@/features/programs/programCompletions";
import { ProgramCompletesView } from "@/features/programs/ProgramCompletesView";
import { ProgramDashboardScreen } from "@/features/programs/ProgramDashboardScreen";
import type { ProgramService, ProgramSummary } from "@/features/programs/ProgramService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { expectDisplayedInOneStep, recordDisplay } from "@/test-utils/displayInOneStep";
import { DONE, NOW, r1, r2, readsOf } from "@/test-utils/programDashboardFixtures";

/**
 * Écran Complètes (D-729 ; demande de Hermann du 31/12/2026) — comportements : tuile Complètes ↔ Programme dans le même écran (en-tête et
 * tuiles figés) ; sous le seuil, encart neutre ; un arrêt douleur 7 → carte Douleur avec Priorité ; « Réduire la cible » enregistré
 * (horodaté) puis carte en observation. Séances préparées : `completionSessionsOf` remplacé par des séances écrites ici (calculs purs
 * éprouvés par `programCompletions.test.ts`). Aucun rendu iPhone n'est prouvé ici.
 */

const mockPush = jest.fn();
jest.mock("expo-router", () => ({
  useRouter: () => ({ push: mockPush, setParams: jest.fn(), back: jest.fn() }),
  useFocusEffect: (effect: () => (() => void) | void) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require("react") as typeof import("react")).useEffect(effect, []);
  },
}));

jest.mock("@/features/sessions/useSessionCatalogue", () => {
  const reload = () => undefined;
  const state = {
    status: "ready",
    sessions: [{ id: "sA", name: "Mobilité genou", status: "ACTIVE", categories: [], bodyZoneIds: [], zoneNames: [], specialtyIds: [], mosaic: [], duration: { kind: "exact", seconds: 2700 } }] as unknown as SessionCatalogueProjection[],
  };
  return { useSessionCatalogue: () => ({ state, reload, cancelPending: reload }) };
});

let mockSessions: CompletionSession[] = [];
jest.mock("@/features/programs/programCompletionsData", () => {
  const actual = jest.requireActual<typeof import("@/features/programs/programCompletionsData")>("@/features/programs/programCompletionsData");
  return { ...actual, completionSessionsOf: () => mockSessions };
});

const program: Program = {
  id: "p1",
  name: "Reprise de la course",
  objective: null,
  startDate: "2030-08-05",
  endDate: "2030-08-25",
  endFixed: false,
  painTracking: true,
  phaseTheme: DEFAULT_PHASE_THEME,
  durationUnit: null,
  format: "FREE",
  terminatedAt: null,
  createdAt: "2030-07-01T00:00:00.000Z",
  updatedAt: "2030-07-01T00:00:00.000Z",
};
const SUMMARIES: readonly ProgramSummary[] = [{ program, routineCount: 2, sessionCount: 2, phases: [], format: "FREE", progress: null }];

let day = 0;
function session(patch: Partial<CompletionSession> = {}): CompletionSession {
  day += 1;
  const date = `2030-08-${String(4 + day).padStart(2, "0")}`;
  return {
    executionId: `e${day}`,
    routineId: "r1",
    sessionId: "sA",
    routineName: "Mobilité",
    sessionName: "Course fractionnée",
    date,
    startedAt: `${date}T06:00:00.000Z`,
    status: "COMPLETED",
    plannedSeconds: 2700,
    realizedSeconds: 2700,
    stopReason: null,
    exercises: [{ key: "x", movementId: "mv-sprint", name: "Accélérations", families: [{ key: "f", label: "Sprints" }], category: "Cardio", mode: "REPETITIONS", done: 6, planned: 6, loadKg: null, unfinished: false, reason: null }],
    painBefore: null,
    painAfter: 2,
    painMovementIds: [],
    feeling: "GOOD",
    effort: null,
    level: null,
    routineHasLevels: false,
    ...patch,
  };
}
const stopped = (patch: Partial<CompletionSession> = {}) =>
  session({
    status: "INTERRUPTED",
    exercises: [{ key: "x", movementId: "mv-sprint", name: "Accélérations", families: [{ key: "f", label: "Sprints" }], category: "Cardio", mode: "REPETITIONS", done: 3, planned: 6, loadKg: null, unfinished: true, reason: null }],
    ...patch,
  });

const mockRecord = jest.fn(async (_action: Omit<ProgramCompletionAction, "appliedAt">) => undefined);
let mockActions: ProgramCompletionAction[] = [];

function fakeService(): ProgramService {
  return {
    dashboardReads: async () => readsOf([r1, r2], DONE),
    listSummaries: async () => SUMMARIES,
    ignoreMissedSession: async () => undefined,
    completionReads: async () => ({ data: NO_COMPLETION_DATA, actions: mockActions }),
    recordCompletionAction: mockRecord,
  } as unknown as ProgramService;
}

const tick = () =>
  act(async () => {
    await new Promise((resolve) => setImmediate(resolve));
  });

async function mount() {
  const display = recordDisplay();
  render(
    display.wrap(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } }}>
      <ProgramServiceContext.Provider value={fakeService()}>
        <ProgramDashboardScreen programId="p1" />
      </ProgramServiceContext.Provider>
    </SafeAreaProvider>,
    ),
  );
  await tick();
  await tick();
  await tick();
  return display;
}

beforeEach(() => {
  jest.useFakeTimers({ now: NOW, doNotFake: ["nextTick", "setImmediate", "clearImmediate", "setTimeout", "clearTimeout", "setInterval", "clearInterval", "queueMicrotask", "requestAnimationFrame", "cancelAnimationFrame", "performance", "hrtime"] });
  mockPush.mockClear();
  mockRecord.mockClear();
  mockActions = [];
  day = 0;
});
afterEach(() => {
  jest.useRealTimers();
});

describe("écran Complètes (D-729)", () => {
  it("tuile Complètes ↔ Programme : sélection et contenu dans le même écran ; en-tête et tuiles restent", async () => {
    mockSessions = [session(), stopped(), session()];
    await mount();
    expect(screen.queryByTestId("program-dashboard-completes")).toBeNull();
    fireEvent.press(screen.getByTestId("program-dashboard-tile-complete"));
    await tick();
    expect(screen.getByTestId("program-dashboard-tile-complete").props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByTestId("program-dashboard-tile-program").props.accessibilityState).toEqual({ selected: false });
    expect(screen.getByTestId("program-dashboard-completes")).toBeTruthy();
    expect(screen.getByTestId("program-dashboard-fixed")).toBeTruthy();
    expect(screen.queryByTestId("program-dashboard-completes-nature-count")).toBeNull();
    fireEvent.press(screen.getByTestId("program-dashboard-tile-program"));
    await tick();
    expect(screen.queryByTestId("program-dashboard-completes")).toBeNull();
    expect(screen.getByTestId("program-dashboard-tile-program").props.accessibilityState).toEqual({ selected: true });
  });

  it("affichage en un temps : à l'appui sur la tuile, l'écran Complètes apparaît complet (Nature, encart, liste)", async () => {
    mockSessions = [session(), stopped({ painAfter: 3 }), session()];
    const display = await mount();
    fireEvent.press(screen.getByTestId("program-dashboard-tile-complete"));
    await tick();
    expectDisplayedInOneStep(display, {
      within: "program-dashboard-completes",
      final: ["NATURE DES INTERRUPTIONS", "1 abandonnée", { testID: "program-dashboard-completes-neutral" }, "SÉANCES NON TERMINÉES"],
    });
  });

  // Hermann, 01/01/2027 (D-729) : sous le seuil, constat en tête ; les quatre analyses repliées « Pas encore assez de séances pour comparer », dépliables.
  it("moins de 5 arrêts sans douleur forte : constat en tête (« C'est beaucoup… » si N/M ≥ 1/3 et N ≥ 2), quatre analyses repliées et dépliables, liste", async () => {
    mockSessions = [session(), stopped({ painAfter: 3 }), session(), stopped({ status: "PARTIAL", painAfter: 4 })];
    await mount();
    fireEvent.press(screen.getByTestId("program-dashboard-tile-complete"));
    await tick();
    expect(screen.getByTestId("program-dashboard-completes-neutral")).toHaveTextContent(
      "2 séances sur 4 non terminées. C’est beaucoup, mais trop peu pour en identifier la cause : la comparaison commence à 5.",
    );
    expect(screen.queryByTestId("program-dashboard-completes-pain")).toBeNull();
    expect(screen.queryByTestId("program-dashboard-completes-duration")).toBeNull();
    for (const track of ["pain", "duration", "progression", "fatigue"])
      expect(screen.getByTestId(`program-dashboard-completes-${track}-quiet-verdict`)).toHaveTextContent("Pas encore assez de séances pour comparer");
    fireEvent.press(screen.getByTestId("program-dashboard-completes-duration-quiet-toggle"));
    expect(screen.getByTestId("program-dashboard-completes-duration-quiet-body")).toHaveTextContent("Pas encore assez de séances pour comparer");
    expect(screen.queryByTestId("program-dashboard-completes-duration-quiet-verdict")).toBeNull();
    expect(screen.queryByText("Réduire la cible →")).toBeNull();
    expect(screen.getByTestId("program-dashboard-completes-list")).toBeTruthy();
  });

  it("sous le seuil, peu d'arrêts : « Trop peu pour en identifier la cause : la comparaison commence à 5. »", async () => {
    mockSessions = [session(), stopped({ painAfter: 3 }), session(), session()];
    await mount();
    fireEvent.press(screen.getByTestId("program-dashboard-tile-complete"));
    await tick();
    expect(screen.getByTestId("program-dashboard-completes-neutral")).toHaveTextContent("1 séance sur 4 non terminée. Trop peu pour en identifier la cause : la comparaison commence à 5.");
  });

  it("au-delà du seuil, carte sans signal : repliée (verdict gris), un toucher la déplie (graphique et constat, sans pastille ni action) puis la replie", async () => {
    mockSessions = [stopped(), session(), stopped(), session(), stopped(), session(), stopped(), session(), stopped(), session()];
    await mount();
    fireEvent.press(screen.getByTestId("program-dashboard-tile-complete"));
    await tick();
    expect(screen.queryByTestId("program-dashboard-completes-neutral")).toBeNull();
    expect(screen.queryByTestId("program-dashboard-completes-quiet")).toBeNull();
    expect(screen.queryByText(/Rien de marquant côté/)).toBeNull();
    const verdict = "Rien de marquant : les arrêts ne sont pas plus fréquents quand la douleur dépasse 5.";
    expect(screen.getByTestId("program-dashboard-completes-pain-quiet-verdict")).toHaveTextContent(verdict);
    expect(screen.queryByTestId("program-dashboard-completes-pain-low")).toBeNull();
    fireEvent.press(screen.getByTestId("program-dashboard-completes-pain-quiet-toggle"));
    expect(screen.getByTestId("program-dashboard-completes-pain-low")).toBeTruthy();
    expect(screen.getByTestId("program-dashboard-completes-pain-quiet-body")).toHaveTextContent(/Rien de marquant : les arrêts ne sont pas plus fréquents quand la douleur dépasse 5\. 5 séances arrêtées, dont 0 pour douleur\./);
    expect(screen.queryByTestId("program-dashboard-completes-pain-priority")).toBeNull();
    expect(screen.queryByTestId("program-dashboard-completes-pain-secondary")).toBeNull();
    fireEvent.press(screen.getByTestId("program-dashboard-completes-pain-quiet-toggle"));
    expect(screen.queryByTestId("program-dashboard-completes-pain-low")).toBeNull();
    expect(screen.getByTestId("program-dashboard-completes-pain-quiet-verdict")).toHaveTextContent(verdict);
  });

  it("un arrêt douleur 7 sur un exercice désigné : carte Douleur avec Priorité ; « Réduire la cible » enregistré puis composition ouverte", async () => {
    mockSessions = [session(), stopped({ painAfter: 7, painMovementIds: ["mv-sprint"] }), session()];
    await mount();
    fireEvent.press(screen.getByTestId("program-dashboard-tile-complete"));
    await tick();
    expect(screen.getByTestId("program-dashboard-completes-pain-priority")).toHaveTextContent("Priorité");
    expect(screen.getByTestId("program-dashboard-completes-pain-exception")).toHaveTextContent(/Accélérations interrompu, désigné douloureux.*Douleur 7 \/ 10/);
    expect(screen.getByTestId("program-dashboard-completes-neutral")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-dashboard-completes-pain-exercise-mv-sprint-target"));
    expect(mockRecord).toHaveBeenCalledWith({ programId: "p1", track: "PAIN", action: "TARGET", subject: "Accélérations" });
    expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({ pathname: "/composition" }));
  });

  it("action appliquée : pastille « En observation », pied daté, « Encore N séances », sans liens", async () => {
    mockSessions = [session(), stopped({ painAfter: 7, painMovementIds: ["mv-sprint"] }), session()];
    mockActions = [{ programId: "p1", track: "PAIN", action: "TARGET", subject: "Accélérations", appliedAt: "2030-08-06T12:00:00.000Z" }];
    await mount();
    fireEvent.press(screen.getByTestId("program-dashboard-tile-complete"));
    await tick();
    expect(screen.getByTestId("program-dashboard-completes-pain-observing")).toHaveTextContent("En observation");
    expect(screen.queryByTestId("program-dashboard-completes-pain-priority")).toBeNull();
    expect(screen.getByTestId("program-dashboard-completes-pain-observation")).toHaveTextContent(/Cible d’Accélérations réduite le 6 août\. On observe les 6 prochaines séances avant de proposer autre chose\./);
    expect(screen.getByTestId("program-dashboard-completes-pain-remaining")).toHaveTextContent("Encore 5 séances");
    expect(screen.queryByTestId("program-dashboard-completes-pain-exercise-mv-sprint-target")).toBeNull();
  });

  // Réponses de Hermann du 31/12/2026 : « Réduire la cible » ouvre la matrice des paliers (sur la colonne du palier en cours, réglage
  // existant de la feuille) ; « Changer de mouvement → » ouvre la composition défilée jusqu'à l'exercice ; une ligne ouvre le Calendrier
  // au jour de la séance, la séance mise en évidence.
  it("« Réduire la cible » avec paliers : matrice des paliers de la routine", async () => {
    mockSessions = [session(), stopped({ painAfter: 7, painMovementIds: ["mv-sprint"], routineHasLevels: true }), session()];
    await mount();
    fireEvent.press(screen.getByTestId("program-dashboard-tile-complete"));
    await tick();
    fireEvent.press(screen.getByTestId("program-dashboard-completes-pain-exercise-mv-sprint-target"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/routine-levels", params: { routineId: "r1" } });
  });

  it("« Changer de mouvement → » : composition de la séance avec l'exercice à mettre en évidence", async () => {
    mockSessions = [session(), stopped({ painAfter: 7, painMovementIds: ["mv-sprint"] }), session()];
    await mount();
    fireEvent.press(screen.getByTestId("program-dashboard-tile-complete"));
    await tick();
    expect(screen.getByTestId("program-dashboard-completes-pain-exercise-mv-sprint-variant")).toHaveTextContent("Changer de mouvement →");
    fireEvent.press(screen.getByTestId("program-dashboard-completes-pain-exercise-mv-sprint-variant"));
    expect(mockRecord).toHaveBeenCalledWith({ programId: "p1", track: "PAIN", action: "VARIANT", subject: "Accélérations" });
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/composition", params: expect.objectContaining({ sessionId: "sA", reveal: "x" }) });
  });

  it("ligne d'une séance non terminée : Calendrier au jour de la séance, séance visée", async () => {
    mockSessions = [session(), stopped({ painAfter: 3 }), session()];
    await mount();
    fireEvent.press(screen.getByTestId("program-dashboard-tile-complete"));
    await tick();
    const stoppedEntry = mockSessions[1]!;
    fireEvent.press(screen.getByTestId(`program-dashboard-completes-list-${stoppedEntry.executionId}`));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/calendar", params: expect.objectContaining({ day: stoppedEntry.date, execution: stoppedEntry.executionId }) });
  });

  it("Fatigue, semaine type : rangée L…D, « 0/6 » et « 6/6 », lendemain de séance, mardi en alerte et conclusion nommant les jours", () => {
    const monday = mondayOf("2030-08-07");
    const at = (offset: number, patch: Partial<CompletionSession> = {}) => {
      const date = addDays(monday, offset);
      return { date, startedAt: `${date}T06:00:00.000Z`, ...patch };
    };
    const sessions: CompletionSession[] = [];
    for (let week = 0; week < 6; week += 1) sessions.push(session(at(week * 7)), stopped(at(week * 7 + 1)), session(at(week * 7 + 4)));
    const completions = computeCompletions({ sessions, painTracked: false, actions: [], programStart: monday, currentWeek: 7, now: new Date(`${addDays(monday, 45)}T12:00:00.000Z`) });
    const noop = () => undefined;
    render(
      <ProgramCompletesView
        completions={completions}
        width={308}
        navigation={{ openLevels: noop, openComposition: noop, openRepetition: noop, openSession: noop, openProgramOptions: noop }}
        onAction={noop}
      />,
    );
    expect(screen.getByText("Arrêts sur séances, par jour · 7 dernières semaines")).toBeTruthy();
    expect(screen.getByTestId("program-dashboard-completes-fatigue-day-1")).toHaveTextContent("0/6");
    expect(screen.getByTestId("program-dashboard-completes-fatigue-day-2-alert")).toHaveTextContent("6/6");
    expect(screen.getByTestId("program-dashboard-completes-fatigue-day-3-none")).toBeTruthy();
    expect(screen.getByTestId("program-dashboard-completes-fatigue-band-2")).toBeTruthy();
    expect(screen.getAllByText("lendemain de séance")).toHaveLength(1);
    expect(screen.getByText("Les arrêts tombent le mardi, lendemain de la séance du lundi.")).toBeTruthy();
    expect(screen.queryByText("manque de temps")).toBeNull();
  });
});
