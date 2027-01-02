import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { Pressable } from "react-native";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";

import type { EngineState } from "@/domain/execution/kernel";
import { EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import { createDefaultProfile } from "@/domain/preferences/Profile";
import type { Program, ProgramStatus } from "@/domain/programs/Program";
import type { ProgramExecutionFeedback } from "@/domain/programs/ProgramRepository";
import { DEFAULT_PHASE_THEME } from "@/domain/programs/phaseThemes";
import { painColor } from "@/features/execution/beforeSession";
import { PlanningService } from "@/features/planning/PlanningService";
import { createRoutineBeforeStart } from "@/features/planning/testing/createRoutineBeforeStart";
import type { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import { ActiveProgramCard, carouselCardScale, DEFAULT_PROGRAM_VIEW, ProgramActiveCarousel, ProgramViewToggle, useProgramViewByStatus } from "@/features/programs/ProgramActiveCarousel";
import { dashboardTracking, evolutionLabel, evolutionTone, FEELING_COLORS, nextSessionWhen, progressPercent } from "@/features/programs/programCarousel";
import { ProgramService, type ProgramCarouselDetails, type ProgramSummary } from "@/features/programs/ProgramService";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteExecutionFeedbackRepository } from "@/infrastructure/database/repositories/SqliteExecutionFeedbackRepository";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";


/**
 * D-721 (24/12/2026) — carrousel des programmes actifs (DSF « Programmes actifs en carrousel », Figma « PROG 7g ») : données de la carte,
 * ressenti à la place de la douleur, programme non commencé. Une suite verte ne remplace pas la recette sur iPhone.
 */

// 10 août 2030, midi.
const NOW = new Date(2030, 7, 10, 12, 0);
const TODAY = "2030-08-10";

const program = (patch: Partial<Program> = {}): Program => ({
  id: "p1",
  name: "Rééducation genou droit",
  objective: null,
  startDate: "2030-08-01",
  endDate: "2030-10-30",
  endFixed: false,
  painTracking: true,
  phaseTheme: DEFAULT_PHASE_THEME,
  durationUnit: null,
  format: "FREE",
  terminatedAt: null,
  createdAt: "2030-07-01T00:00:00.000Z",
  updatedAt: "2030-07-01T00:00:00.000Z",
  ...patch,
});

const summary = (value: Program): ProgramSummary => ({ program: value, routineCount: 1, sessionCount: 2, phases: [], format: value.format ?? null, progress: null });

const feedback = (index: number, painAfter: number | null, feeling: ProgramExecutionFeedback["feeling"] = "GOOD"): ProgramExecutionFeedback => ({
  executionId: `x${index}`,
  startedAt: `2030-08-0${index}T08:00:00.000Z`,
  feeling,
  painAfter,
});

function renderCard(value: Program, details: ProgramCarouselDetails) {
  return render(
    <ActiveProgramCard summary={summary(value)} details={details} today={TODAY} now={NOW} silhouette={null} width={354} position={{ index: 1, total: 2 }} onManage={() => undefined} />,
  );
}

const ID = "program-carousel-card-p1";

describe("D-721 — calculs du cadre « Tableau de bord & suivi »", () => {
  it("douleur : 8 colonnes au plus (les plus récentes), couleur de l'échelle, moyenne des colonnes et évolution depuis la première colonne", () => {
    const feedbacks = [7, 5, 4, 4, 3, 3, 3, 2, 2].map((value, index) => feedback(index, value));
    const tracking = dashboardTracking(true, [...feedbacks, feedback(9, null)]);
    expect(tracking.kind).toBe("PAIN");
    if (tracking.kind !== "PAIN") return;
    expect(tracking.columns).toHaveLength(8);
    expect(tracking.columns.map((column) => column.color)).toEqual([5, 4, 4, 3, 3, 3, 2, 2].map(painColor));
    expect(tracking.columns[0]!.height).toBeGreaterThan(tracking.columns[7]!.height);
    // Hermann, 28/12/2026 (harmonisation) : moyenne des 8 colonnes (5, 4, 4, 3, 3, 3, 2, 2 → 3,3). [Dernière mesure — remplacé.]
    expect(tracking.value).toBe(3.3);
    expect(tracking.evolution).toBe(-3);
    expect([evolutionTone(-3), evolutionTone(2), evolutionTone(0)]).toEqual(["DOWN", "UP", "STABLE"]);
    expect([evolutionLabel(-3), evolutionLabel(2), evolutionLabel(0)]).toEqual(["-3 pts", "+2 pts", "0 pt"]);
  });

  it("douleur non suivie : ressenti, une colonne par séance de la couleur du niveau, sans évolution", () => {
    const tracking = dashboardTracking(false, [feedback(1, null, "VERY_BAD"), feedback(2, null, "NEUTRAL"), feedback(3, null, "VERY_GOOD")]);
    // Moyenne (Très mal, Neutre, Très bien → 3) : Neutre. [Ressenti de la dernière séance — remplacé.]
    expect(tracking).toMatchObject({ kind: "FEELING", value: "NEUTRAL" });
    expect(tracking.columns.map((column) => column.color)).toEqual([FEELING_COLORS.VERY_BAD, FEELING_COLORS.NEUTRAL, FEELING_COLORS.VERY_GOOD]);
    expect(FEELING_COLORS).toEqual({ VERY_GOOD: "#2EA85C", GOOD: "#80B74B", NEUTRAL: "#FACC33", BAD: "#EE8F31", VERY_BAD: "#DB332E" });
  });

  it("pourcentage réalisé et date de la prochaine séance", () => {
    expect(progressPercent({ done: 9, total: 39 })).toBe(23);
    expect(progressPercent({ done: 0, total: 0 })).toBe(0);
    expect(nextSessionWhen({ date: "2030-08-10", time: "18:00" }, NOW)).toBe("aujourd’hui à 18 h");
    expect(nextSessionWhen({ date: "2030-08-11", time: "08:00" }, NOW)).toBe("demain à 8 h");
    expect(nextSessionWhen({ date: "2030-08-12", time: "07:30" }, NOW)).toBe("lundi 12 août à 7 h 30");
  });
});

describe("D-721 — carte du carrousel", () => {
  it("programme en cours qui suit la douleur : séances, pourcentage, douleur, pastille, colonnes, prochaine séance, semaine", () => {
    const details: ProgramCarouselDetails = {
      progress: { done: 9, total: 39 },
      feedbacks: [5, 4, 4, 3, 3, 3, 2, 2].map((value, index) => feedback(index, value)),
      next: { date: "2030-08-11", time: "08:00", sessionName: "Mobilité genou" },
    };
    renderCard(program(), details);
    expect(screen.getByTestId(`${ID}-status`)).toHaveTextContent("En cours");
    // Hermann, 24/12/2026 : la douleur est déjà dans les indicateurs ; plus de symbole sur la photo.
    expect(screen.queryByTestId(`${ID}-pain`)).toBeNull();
    expect(screen.getByTestId(`${ID}-progress-line`)).toBeTruthy();
    // Hermann, 24/12/2026 : durée après les dates ; semaine en cours en pastille sur la photo.
    expect(screen.getByTestId(`${ID}-subtitle`).props.children).toBe("1er août – 30 oct. · 13 sem.");
    expect(screen.getByTestId(`${ID}-week`)).toHaveTextContent("Semaine 2 sur 13");
    expect(screen.getByTestId(`${ID}-format`)).toHaveTextContent("Programme libre");
    expect(screen.getByTestId(`${ID}-sessions-count`)).toHaveTextContent("9 / 39 séances");
    expect(screen.getByTestId(`${ID}-sessions-percent`)).toHaveTextContent("23 % réalisé");
    expect(screen.getByTestId(`${ID}-ring-done`)).toBeTruthy();
    expect(screen.getByTestId(`${ID}-tracking-label`)).toHaveTextContent("Douleur : 3,3/10");
    expect(screen.getByTestId(`${ID}-evolution`)).toHaveTextContent("-3 pts");
    expect(screen.getAllByTestId(`${ID}-column`)).toHaveLength(8);
    expect(screen.getByTestId(`${ID}-next-when`)).toHaveTextContent("Prochaine séance · demain à 8 h");
    expect(screen.getByTestId(`${ID}-next-name`)).toHaveTextContent("Mobilité genou");
    expect(screen.getByText("Gérer le plan et les phases")).toBeTruthy();
  });

  it("douleur non suivie : bloc du ressenti, colonnes du ressenti, sans pastille ni symbole de la douleur", () => {
    renderCard(program({ painTracking: false }), {
      progress: { done: 2, total: 20 },
      feedbacks: [feedback(1, null, "BAD"), feedback(2, null, "GOOD")],
      next: null,
    });
    expect(screen.getByTestId(`${ID}-feeling-block`)).toBeTruthy();
    // Mal et Bien → moyenne 3 : Neutre (harmonisation du 28/12/2026).
    expect(screen.getByTestId(`${ID}-tracking-label`)).toHaveTextContent("Ressenti : Neutre");
    expect(screen.queryByTestId(`${ID}-evolution`)).toBeNull();
    expect(screen.queryByTestId(`${ID}-pain`)).toBeNull();
    expect(screen.getAllByTestId(`${ID}-column`).map((column) => column.props.style)).toEqual([
      expect.arrayContaining([expect.objectContaining({ backgroundColor: FEELING_COLORS.BAD })]),
      expect.arrayContaining([expect.objectContaining({ backgroundColor: FEELING_COLORS.GOOD })]),
    ]);
    // Colonnes sans mesure : grises, pour huit colonnes en tout.
    expect(screen.getAllByTestId(`${ID}-empty-column`)).toHaveLength(6);
    expect(screen.getByTestId(`${ID}-next-when`).props.children).toBe("Prochaine séance");
    expect(screen.getByTestId(`${ID}-next-name`)).toHaveTextContent("Aucune séance planifiée");
  });

  it("mêmes blocs que le programme ait commencé ou non (Hermann, 24/12/2026)", () => {
    const blocks = ["photo", "status", "week", "name", "subtitle", "sessions", "ring", "tracking-label", "columns", "next-when", "next-name", "manage"];
    for (const startDate of ["2030-08-01", "2030-09-01"]) {
      const view = renderCard(program({ startDate }), { progress: { done: 0, total: 0 }, feedbacks: [], next: null });
      for (const block of blocks) expect(screen.getByTestId(`${ID}-${block}`)).toBeTruthy();
      expect(screen.getAllByTestId(`${ID}-empty-column`)).toHaveLength(8);
      expect(screen.getByTestId(`${ID}-next-name`)).toHaveTextContent("Aucune séance planifiée");
      view.unmount();
    }
  });

  it("type de programme en blanc sur la photo (Hermann, 24/12/2026) ; type inconnu : ligne absente", () => {
    const empty = { progress: { done: 0, total: 0 }, feedbacks: [], next: null };
    const view = renderCard(program({ format: "RECOVERY" }), empty);
    expect(screen.getByTestId(`${ID}-format`)).toHaveTextContent("Reprise");
    expect(screen.getByTestId(`${ID}-format`).props.style).toMatchObject({ color: "#FFFFFF" });
    view.unmount();
    renderCard(program({ format: null }), empty);
    expect(screen.queryByTestId(`${ID}-format`)).toBeNull();
    expect(screen.getByTestId(`${ID}-week`)).toBeTruthy();
  });

  it("données en cours de lecture : bloc présent, sans annoncer l'absence de séance", () => {
    render(<ActiveProgramCard summary={summary(program())} details={null} today={TODAY} now={NOW} silhouette={null} width={354} position={{ index: 1, total: 2 }} onManage={() => undefined} />);
    expect(screen.getByTestId(`${ID}-next-name`)).toHaveTextContent("—");
  });

  it("programme non commencé : « À venir », anneau vide, 0 / N séances, colonnes grises, « Semaine 0 sur N », sans trait de progression", () => {
    renderCard(program({ startDate: "2030-09-01", endDate: "2030-11-23" }), {
      progress: { done: 0, total: 36 },
      // Exécution antérieure au début : jamais de colonne pour un programme non commencé.
      feedbacks: [feedback(1, 3)],
      next: { date: "2030-09-02", time: "07:30", sessionName: "Force bas du corps" },
    });
    expect(screen.getByTestId(`${ID}-status`)).toHaveTextContent("À venir");
    expect(screen.getByTestId(`${ID}-sessions-count`)).toHaveTextContent("0 / 36 séances");
    expect(screen.getByTestId(`${ID}-sessions-percent`)).toHaveTextContent("0 % réalisé");
    expect(screen.queryByTestId(`${ID}-ring-done`)).toBeNull();
    expect(screen.getByTestId(`${ID}-tracking-label`)).toHaveTextContent("Douleur : —");
    expect(screen.queryByTestId(`${ID}-column`)).toBeNull();
    expect(screen.getAllByTestId(`${ID}-empty-column`)).toHaveLength(8);
    expect(screen.queryByTestId(`${ID}-progress-line`)).toBeNull();
    expect(screen.getByTestId(`${ID}-week`)).toHaveTextContent("Semaine 0 sur 12");
    expect(screen.getByTestId(`${ID}-next-when`)).toHaveTextContent("Prochaine séance · lundi 2 sept. à 7 h 30");
  });
});

describe("D-721 — bascule « Liste | Carrousel » (Hermann, 24/12/2026 ; recette du 25/12/2026)", () => {
  const left = (testID: string) => screen.getByTestId(testID).props.style;
  it("recette du 25/12/2026 (c) : Carrousel toujours en premier, Liste ensuite ; la pastille suit l'option sélectionnée", () => {
    const onChange = jest.fn();
    const { rerender } = render(<ProgramViewToggle value="CAROUSEL" onChange={onChange} />);
    expect(left("program-view-toggle-carousel")).toEqual(expect.arrayContaining([expect.objectContaining({ left: 3 })]));
    expect(left("program-view-toggle-list")).toEqual(expect.arrayContaining([expect.objectContaining({ left: 39 })]));
    expect(left("program-view-toggle-pill")).toEqual(expect.arrayContaining([expect.objectContaining({ left: 3, width: 36 })]));
    expect(screen.getByTestId("program-view-toggle-carousel").props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByTestId("program-view-toggle-list").props.accessibilityState).toEqual({ selected: false });
    fireEvent.press(screen.getByTestId("program-view-toggle-list"));
    expect(onChange).toHaveBeenLastCalledWith("LIST");
    rerender(<ProgramViewToggle value="LIST" onChange={onChange} />);
    // Même ordre dans la vue en liste (Carrousel à gauche, Liste à droite) : seule la pastille change de côté.
    expect(left("program-view-toggle-carousel")).toEqual(expect.arrayContaining([expect.objectContaining({ left: 3 })]));
    expect(left("program-view-toggle-list")).toEqual(expect.arrayContaining([expect.objectContaining({ left: 39 })]));
    expect(left("program-view-toggle-pill")).toEqual(expect.arrayContaining([expect.objectContaining({ left: 39, width: 36 })]));
    expect(screen.getByTestId("program-view-toggle-list").props.accessibilityState).toEqual({ selected: true });
    fireEvent.press(screen.getByTestId("program-view-toggle-carousel"));
    expect(onChange).toHaveBeenLastCalledWith("CAROUSEL");
  });

  /** Onglet et vue tels que `CatalogueScreen` les assemble. */
  function ViewHarness() {
    const [status, setStatus] = useState<ProgramStatus>("ACTIVE");
    const [view, setView] = useProgramViewByStatus(status);
    return (
      <>
        <Pressable testID="status-ACTIVE" onPress={() => setStatus("ACTIVE")} />
        <Pressable testID="status-TERMINATED" onPress={() => setStatus("TERMINATED")} />
        <Pressable testID={`shown-${status}-${view}`} />
        <ProgramViewToggle value={view} onChange={setView} />
      </>
    );
  }

  it("recette du 25/12/2026 (b) : carrousel par défaut pour les actifs, liste pour les terminés", () => {
    expect(DEFAULT_PROGRAM_VIEW).toEqual({ ACTIVE: "CAROUSEL", TERMINATED: "LIST" });
    render(<ViewHarness />);
    expect(screen.getByTestId("shown-ACTIVE-CAROUSEL")).toBeTruthy();
    fireEvent.press(screen.getByTestId("status-TERMINATED"));
    expect(screen.getByTestId("shown-TERMINATED-LIST")).toBeTruthy();
  });

  it("recette du 25/12/2026 (a) : changer de vue ne change pas d'onglet ; le choix d'un onglet ne modifie pas l'autre", () => {
    render(<ViewHarness />);
    // Terminés en carrousel : l'onglet reste « Terminés ».
    fireEvent.press(screen.getByTestId("status-TERMINATED"));
    fireEvent.press(screen.getByTestId("program-view-toggle-carousel"));
    expect(screen.getByTestId("shown-TERMINATED-CAROUSEL")).toBeTruthy();
    // Retour aux actifs : leur vue (carrousel par défaut) ; liste choisie, l'onglet reste « Actifs ».
    fireEvent.press(screen.getByTestId("status-ACTIVE"));
    expect(screen.getByTestId("shown-ACTIVE-CAROUSEL")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-view-toggle-list"));
    expect(screen.getByTestId("shown-ACTIVE-LIST")).toBeTruthy();
    // Chaque onglet garde sa vue.
    fireEvent.press(screen.getByTestId("status-TERMINATED"));
    expect(screen.getByTestId("shown-TERMINATED-CAROUSEL")).toBeTruthy();
    fireEvent.press(screen.getByTestId("status-ACTIVE"));
    expect(screen.getByTestId("shown-ACTIVE-LIST")).toBeTruthy();
  });

  it("recette du 25/12/2026 (a) : le carrousel montre les programmes de l'onglet affiché, terminés compris", async () => {
    const terminated = program({ id: "p9", name: "Épaule", startDate: "2030-06-01", endDate: "2030-07-31" });
    // Performance des listes (27/12/2026) : données communes lues une fois (`carouselSource`), cartes calculées à l'affichage.
    const service = { carouselSource: async () => ({ details: () => ({ progress: { done: 3, total: 4 }, feedbacks: [], next: null }) }) } as unknown as ProgramService;
    const profiles = { getProfile: async () => createDefaultProfile("profile-1", NOW.toISOString()) } as unknown as ProfileService;
    const onOpen = jest.fn();
    render(
      <ProfileServiceContext.Provider value={profiles}>
        <ProgramActiveCarousel service={service} summaries={[summary(terminated)]} emptyLabel="Aucun programme." today={TODAY} topInset={0} bottomInset={0} onOpen={onOpen} />
      </ProfileServiceContext.Provider>,
    );
    await act(async () => undefined);
    expect(screen.getByTestId("program-carousel-card-p9-status")).toHaveTextContent("Terminé");
    expect(screen.getByTestId("program-carousel-card-p9-next-name")).toHaveTextContent("Aucune séance planifiée");
    fireEvent.press(screen.getByTestId("program-carousel-card-p9-manage"));
    expect(onOpen).toHaveBeenCalledWith("p9");
  });

  it("onglet sans programme : texte d'état vide fourni par l'écran", async () => {
    // Performance des listes (27/12/2026) : données communes lues une fois (`carouselSource`), cartes calculées à l'affichage.
    const service = { carouselSource: async () => ({ details: () => ({ progress: { done: 0, total: 0 }, feedbacks: [], next: null }) }) } as unknown as ProgramService;
    const profiles = { getProfile: async () => createDefaultProfile("profile-1", NOW.toISOString()) } as unknown as ProfileService;
    render(
      <ProfileServiceContext.Provider value={profiles}>
        <ProgramActiveCarousel service={service} summaries={[]} emptyLabel="Aucun programme." today={TODAY} topInset={0} bottomInset={0} onOpen={() => undefined} />
      </ProfileServiceContext.Provider>,
    );
    await act(async () => undefined);
    expect(screen.getByTestId("program-carousel-empty")).toHaveTextContent("Aucun programme.");
  });
});

describe("D-721 — « Prochaine séance » calculée à l'affichage (PERF-PROGRAMMES, 27/12/2026)", () => {
  // Règle de Hermann du 27/12/2026 (« je ne suis pas d'accord pour que tu changes le comportement sans me dire ») : comme avant, le libellé
  // dépend de l'heure du rendu, pas de l'heure de la dernière lecture des données.
  it("même lecture, rendu un autre jour : « demain » devient « aujourd'hui »", async () => {
    jest.useFakeTimers({ now: new Date(2030, 7, 10, 12, 0), doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });
    try {
      const next = { date: "2030-08-11", time: "18:00", sessionName: "Force" };
      const service = { carouselSource: async () => ({ details: () => ({ progress: { done: 1, total: 4 }, feedbacks: [], next }) }) } as unknown as ProgramService;
      const profiles = { getProfile: async () => createDefaultProfile("profile-1", NOW.toISOString()) } as unknown as ProfileService;
      const summaries = [summary(program())];
      const view = (day: string) => (
        <ProfileServiceContext.Provider value={profiles}>
          <ProgramActiveCarousel service={service} summaries={summaries} today={day} topInset={0} bottomInset={0} onOpen={() => undefined} />
        </ProfileServiceContext.Provider>
      );
      const { rerender } = render(view(TODAY));
      await act(async () => undefined);
      const label = () => screen.getByTestId("program-carousel-card-p1-next-when").props.children as string;
      const before = label();
      expect(before).toContain(nextSessionWhen(next, new Date(2030, 7, 10, 12, 0)).split(" ")[0]!);
      jest.setSystemTime(new Date(2030, 7, 11, 9, 0));
      rerender(view("2030-08-11"));
      await act(async () => undefined);
      expect(label()).not.toBe(before);
      expect(label()).toContain(nextSessionWhen(next, new Date(2030, 7, 11, 9, 0)).split(" ")[0]!);
    } finally {
      jest.useRealTimers();
    }
  });
});

describe("D-721 — données lues par le service", () => {
  let database: NodeSqliteDatabase;
  let programs: ProgramService;
  let executions: SqliteExecutionRepository;
  let planning: PlanningService;
  let ids = 0;

  beforeEach(async () => {
    database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database);
    ids = 0;
    const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(database);
    executions = new SqliteExecutionRepository(database);
    planning = new PlanningService({ repository: new SqliteRoutineRepository(database), newId: () => `id-${++ids}`, now: () => NOW, occurrenceExecutions: () => occurrenceExecutions.list() });
    programs = new ProgramService({
      repository: new SqliteProgramRepository(database),
      planning,
      feedback: new SqliteExecutionFeedbackRepository(database),
      sessionNames: async () => new Map([["s-a", "Mobilité genou"], ["s-b", "Gainage"]]),
      newId: () => `p-${++ids}`,
      now: () => NOW,
    });
  });

  async function setUp(): Promise<{ readonly program: Program; readonly routineId: string }> {
    const created = await programs.createProgram({ name: "Genou", objective: "", startDate: "2030-08-01", endDate: "2030-09-30", painTracking: false });
    if (created.status !== "SAVED") throw new Error(created.status);
    const draft: RoutineDraft = {
      name: "Genou",
      startDate: "2030-08-05",
      time: "08:00",
      // Lundis et jeudis du 5 au 29 août 2030 : 8 créneaux de deux séances.
      repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2030-08-29" } },
      entries: [
        { id: "e-a", sessionId: "s-a", frequency: EVERY_TIME },
        { id: "e-b", sessionId: "s-b", frequency: EVERY_TIME },
      ],
      reminderMinutes: null,
      programId: created.program.id,
    } as RoutineDraft;
    const routine = await createRoutineBeforeStart(planning, draft);
    if (routine.status !== "SAVED") throw new Error(routine.status);
    return { program: created.program, routineId: routine.routine.id };
  }

  async function launch(routineId: string | null, occurrenceKey: string, executionId: string, startedAt = `${occurrenceKey}:00.000Z`): Promise<void> {
    await executions.create(
      {
        id: executionId,
        origin: "SESSION",
        sessionId: null,
        snapshotJson: "{}",
        snapshotVersion: 1,
        planVersion: 1,
        engineVersion: 1,
        state: { status: "RUNNING" } as unknown as EngineState,
        startedAt,
        clockWallMs: 0,
        ...(routineId === null ? {} : { occurrence: { routineId, occurrenceKey, rank: 1 } }),
      },
      [],
    );
  }

  const finish = (id: string, status = "COMPLETED") => database.runAsync("UPDATE executions SET business_status = ?, status = 'FINISHED' WHERE id = ?", [status, id]);

  it("séances prévues dans la période, ressenti des séances comptées (de la plus ancienne à la plus récente), prochaine séance", async () => {
    const { program: created, routineId } = await setUp();
    await launch(routineId, "2030-08-08T08:00", "x2");
    await launch(routineId, "2030-08-05T08:00", "x1");
    await finish("x1");
    await finish("x2", "PARTIAL");
    await programs.finalizeExecution({ executionId: "x1", feeling: "BAD", comment: null, painAfter: 4 });
    await programs.finalizeExecution({ executionId: "x2", feeling: "GOOD", comment: null, painAfter: null });
    const details = await programs.carouselDetails(created);
    expect(details.progress).toEqual({ done: 2, total: 16 });
    expect(details.feedbacks.map(({ executionId, feeling, painAfter }) => ({ executionId, feeling, painAfter }))).toEqual([
      { executionId: "x1", feeling: "BAD", painAfter: 4 },
      { executionId: "x2", feeling: "GOOD", painAfter: null },
    ]);
    // Au 10 août à midi : prochain créneau le lundi 12 août à 8 h, première séance du créneau.
    expect(details.next).toEqual({ date: "2030-08-12", time: "08:00", sessionName: "Mobilité genou" });
  });

  // Décision de Hermann du 26/12/2026 : « Ressenti » et « x / N séances » comptent le même ensemble.
  it("26/12/2026 : séance relancée deux fois avec deux ressentis — une seule colonne, avec le dernier", async () => {
    const { program: created, routineId } = await setUp();
    await launch(routineId, "2030-08-05T08:00", "x1", "2030-08-05T08:00:00.000Z");
    await launch(routineId, "2030-08-05T08:00", "x1b", "2030-08-05T09:00:00.000Z");
    await finish("x1");
    await finish("x1b");
    await programs.finalizeExecution({ executionId: "x1", feeling: "BAD", comment: null, painAfter: null });
    await programs.finalizeExecution({ executionId: "x1b", feeling: "GOOD", comment: null, painAfter: null });
    const details = await programs.carouselDetails(created);
    expect(details.progress.done).toBe(1);
    expect(details.feedbacks.map(({ executionId, feeling }) => [executionId, feeling])).toEqual([["x1b", "GOOD"]]);
  });

  it("26/12/2026 : dernière exécution sans ressenti, exécution sans séance prévue, routine retirée — aucune colonne", async () => {
    const { program: created, routineId } = await setUp();
    // Séance du 5 août : relancée, la dernière exécution n'a pas de ressenti.
    await launch(routineId, "2030-08-05T08:00", "a1", "2030-08-05T08:00:00.000Z");
    await launch(routineId, "2030-08-05T08:00", "a2", "2030-08-05T09:00:00.000Z");
    await finish("a1");
    await finish("a2");
    await programs.finalizeExecution({ executionId: "a1", feeling: "BAD", comment: null, painAfter: null });
    // Exécution du programme sans séance prévue.
    await launch(null, "2030-08-09T08:00", "c1");
    await finish("c1");
    await database.runAsync("UPDATE executions SET program_id = ? WHERE id = ?", [created.id, "c1"]);
    await programs.finalizeExecution({ executionId: "c1", feeling: "BAD", comment: null, painAfter: null });
    expect((await programs.carouselDetails(created)).feedbacks).toEqual([]);
    // Séance du 12 août terminée avec un ressenti, puis routine retirée du programme.
    await launch(routineId, "2030-08-12T08:00", "d1");
    await finish("d1");
    await programs.finalizeExecution({ executionId: "d1", feeling: "GOOD", comment: null, painAfter: null });
    expect((await programs.carouselDetails(created)).feedbacks.map((item) => item.executionId)).toEqual(["d1"]);
    // Hermann, 02/01/2027 (D-721, réponse 1 : « « Retirer » : même traitement que « Supprimer / Terminer » […] les séances faites
    // (initiales ou replanifiées) restent ») : routine commencée retirée — terminée dans le programme, sa séance faite reste.
    // [Routine retirée : plus de colonne — remplacé le 02/01/2027.]
    await programs.detachRoutine(routineId);
    expect((await programs.carouselDetails(created)).feedbacks.map((item) => item.executionId)).toEqual(["d1"]);
  });

  // D-717 (Hermann, 26/12/2026) : « Abandonner une séance du programme avec un ressenti : x augmente de 1 et le Ressenti montre sa colonne. »
  it("D-717 : séance abandonnée avec un ressenti — comptée dans x, avec sa colonne", async () => {
    const { program: created, routineId } = await setUp();
    await launch(routineId, "2030-08-08T08:00", "b1");
    await finish("b1", "INTERRUPTED");
    await programs.finalizeExecution({ executionId: "b1", feeling: "BAD", comment: null, painAfter: null });
    const details = await programs.carouselDetails(created);
    expect(details.progress.done).toBe(1);
    expect(details.feedbacks.map((item) => item.executionId)).toEqual(["b1"]);
  });

  it("programme sans planification : 0 / 0, aucune donnée, aucune prochaine séance", async () => {
    const created = await programs.createProgram({ name: "Vide", objective: "", startDate: "2030-09-01", endDate: "2030-09-30", painTracking: false });
    if (created.status !== "SAVED") throw new Error(created.status);
    expect(await programs.carouselDetails(created.program)).toEqual({ progress: { done: 0, total: 0 }, feedbacks: [], next: null });
  });
});

describe("carrousel : cartes qui grossissent au centre, retour haptique (Hermann, 30/12/2026)", () => {
  it("carte centrale pleine, voisine à 90 %, taille linéaire entre les deux", async () => {
    const service = { carouselSource: async () => ({ details: () => ({ progress: { done: 3, total: 4 }, feedbacks: [], next: null }) }) } as unknown as ProgramService;
    const profiles = { getProfile: async () => createDefaultProfile("profile-1", NOW.toISOString()) } as unknown as ProfileService;
    render(
      <ProfileServiceContext.Provider value={profiles}>
        <ProgramActiveCarousel service={service} summaries={[summary(program({ id: "p1" })), summary(program({ id: "p2", name: "Épaule" }))]} today={TODAY} topInset={0} bottomInset={0} onOpen={() => undefined} />
      </ProfileServiceContext.Provider>,
    );
    await act(async () => undefined);
    expect(carouselCardScale(0, 0, 366)).toBe(1);
    expect(carouselCardScale(0, 1, 366)).toBeCloseTo(0.9);
    expect(carouselCardScale(183, 1, 366)).toBeCloseTo(0.95);
    expect(carouselCardScale(0, 3, 366)).toBeCloseTo(0.9);
    expect(screen.getByTestId("program-carousel-scale-1")).toBeTruthy();
    // Retour haptique et point actif : gestionnaire de défilement sur le fil UI, non exécuté par Jest — contrôle sur iPhone.
  });
});
