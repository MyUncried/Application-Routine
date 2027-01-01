import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import type { ComponentType, ReactNode } from "react";

import { routineOccurrences, withExpiry } from "@/domain/planning/occurrences";
import { addDays, EVERY_TIME, formatLocalDate } from "@/domain/planning/Routine";
import { setAgendaRoutineFilter } from "@/features/planning/agendaRoutineFilter";
import { CalendarWeekScreen } from "@/features/planning/CalendarWeekScreen";
import { effectiveName, initialDraft, toRoutineDraft } from "@/features/planning/planningDraft";
import { PlanningService } from "@/features/planning/PlanningService";
import { PlanningServiceContext } from "@/features/planning/PlanningServiceContext";
import { releasePlanningSheet, requestPlanningSheet } from "@/features/planning/planningSheetRelay";
import { createDemoPrograms } from "@/features/programs/demo/createDemoPrograms";
import { ProgramService } from "@/features/programs/ProgramService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { projectSessionForCatalogue } from "@/features/sessions/sessionCatalogueProjection";
import { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteBodyZoneRepository } from "@/infrastructure/database/repositories/SqliteBodyZoneRepository";
import { SqliteCategoryRepository } from "@/infrastructure/database/repositories/SqliteCategoryRepository";
import { SqliteEquipmentRepository } from "@/infrastructure/database/repositories/SqliteEquipmentRepository";
import { SqliteExecutionFeedbackRepository } from "@/infrastructure/database/repositories/SqliteExecutionFeedbackRepository";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteLabelRepository } from "@/infrastructure/database/repositories/SqliteLabelRepository";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Plantage signalé par Hermann le 01/01/2027 à 18:51 (recette Routine BMAD) : tableau de bord du « Programme libre — 8 semaines »,
 * « Séances manquées » → Replanifier « Force — bas du corps » au lendemain 19:00, « Garder les deux », puis Agenda → filtre par routine
 * sur ce nom. Parcours rejoué sur base SQLite réelle (générateur des programmes de test, services et dépôts réels) : brouillon de la
 * feuille Planifier (`initialDraft` / `toRoutineDraft`), collisions gardées, route réelle du filtre (recherche saisie lettre par lettre,
 * carte cochée, validation), puis Agenda filtré. Le plantage n'est pas reproduit en Jest (ni exception ni `console.error`) : ce test garde
 * le parcours sous contrôle ; la vérification sur iPhone reste nécessaire (couche native non exercée ici).
 */

const focusEffectHarness: { effect: (() => (() => void) | void) | null } = { effect: null };
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return {
    ...actual,
    useFocusEffect: (effect: () => (() => void) | void) => {
      focusEffectHarness.effect = effect;
    },
    useRouter: () => ({ push: jest.fn(), back: jest.fn(), setParams: jest.fn(), canGoBack: () => true }),
    useLocalSearchParams: () => ({}),
    Stack: { Screen: () => null },
  };
});

const NOW = new Date(2027, 0, 1, 18, 51);
const NAME = "Force — bas du corps";

async function settle() {
  await act(async () => {
    for (let index = 0; index < 40; index += 1) await new Promise((resolve) => setImmediate(resolve));
  });
}

afterEach(() => {
  setAgendaRoutineFilter(null);
  releasePlanningSheet();
});

describe("Replanifier une séance manquée puis filtrer l'Agenda sur la routine (plantage du 01/01/2027)", () => {
  it("collision gardée, recherche du nom dans le filtre, validation, Agenda filtré : ni exception ni erreur", async () => {
    const raw = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(raw);
    let ids = 0;
    await createDemoPrograms(raw, { now: NOW, newId: () => `id-${String(++ids).padStart(5, "0")}` });
    const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(raw);
    const planning = new PlanningService({
      repository: new SqliteRoutineRepository(raw),
      newId: () => `new-${++ids}`,
      now: () => NOW,
      occurrenceExecutions: () => occurrenceExecutions.list(),
      reminders: { refresh: async () => undefined, ensurePermission: async () => true, isPermitted: async () => true },
    });
    const sessions = new SessionService(new SqliteSessionRepository(raw));
    const categories = new Map((await new SqliteCategoryRepository(raw).listAll()).map((category) => [category.id, { id: category.id, name: category.name, color: category.color }] as const));
    const force = (await sessions.listCatalogueSessions()).map((record) => projectSessionForCatalogue(record, categories)).find((projection) => projection.name === NAME)!;
    const executed = new Set((await occurrenceExecutions.list()).map((execution) => `${execution.routineId}|${execution.occurrenceKey}`));
    const today = formatLocalDate(NOW);
    // Créneau manqué de « Force — bas du corps », 15 jours de retard, dans le programme libre.
    const missed = (await planning.listRoutines())
      .filter((routine) => routine.programId != null && routine.repetition !== null && routine.entries.some((entry) => entry.sessionId === force.id))
      .flatMap((routine) => withExpiry(routineOccurrences(routine), NOW).map((occurrence) => ({ routine, occurrence })))
      .find(({ routine, occurrence }) => occurrence.date === addDays(today, -15) && !executed.has(`${routine.id}|${occurrence.key}`))!;
    expect(missed).toBeDefined();

    // Feuille « Planifier une séance » : lendemain, 19:00 ; brouillon tel que l'écran l'écrit, lié au créneau remplacé. Replanifiée
    // plusieurs fois (Hermann a répété le parcours).
    let replanned = "";
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const form = initialDraft(addDays(today, 1), [{ id: `entry-${attempt}`, sessionId: force.id, frequency: EVERY_TIME }], NOW, 15);
      const draft = {
        ...toRoutineDraft({ ...form, time: "19:00" }, effectiveName(form, (id) => (id === force.id ? force.name : undefined))),
        programId: missed.routine.programId!,
        replacesSlot: { routineId: missed.routine.id, occurrenceKey: missed.occurrence.key, sessionId: force.id },
      };
      const collisions = await planning.draftCollisions(null, draft);
      // « 1 séance en double avec « Force — bas du corps » » : la séance replanifiée par le générateur, le même jour.
      expect(collisions.collisions.length).toBeGreaterThan(0);
      const created = await planning.createRoutine(draft);
      if (created.status !== "SAVED") throw new Error(created.status);
      // « Garder les deux ».
      await planning.acceptCollisions(
        collisions.collisions.flatMap((entry) => entry.pairs),
        created.routine.id,
      );
      replanned = created.routine.id;
    }

    const executions = new SqliteExecutionRepository(raw);
    const programs = new ProgramService({
      repository: new SqliteProgramRepository(raw),
      planning,
      feedback: new SqliteExecutionFeedbackRepository(raw),
      executionTimes: () => executions.listForAgenda(),
      newId: () => "unused",
      now: () => NOW,
    });
    const referentials = new ReferentialService(
      new SqliteCategoryRepository(raw),
      new SqliteBodyZoneRepository(raw),
      new SqliteLabelRepository(raw),
      new SqliteEquipmentRepository(raw),
      new SqliteMovementRepository(raw),
    );
    const providers = (node: ReactNode) => (
      <TestSafeAreaProvider>
        <SessionServiceContext.Provider value={sessions}>
          <ReferentialServiceContext.Provider value={referentials}>
            <PlanningServiceContext.Provider value={planning}>
              <ProgramServiceContext.Provider value={programs}>{node}</ProgramServiceContext.Provider>
            </PlanningServiceContext.Provider>
          </ReferentialServiceContext.Provider>
        </SessionServiceContext.Provider>
      </TestSafeAreaProvider>
    );
    const errors = jest.spyOn(console, "error");

    // Agenda → filtre par routine (route réelle) : nom saisi lettre par lettre, carte cochée, validation.
    const selected = jest.fn<(ids: readonly string[]) => void>();
    requestPlanningSheet({ kind: "routineFilter", onValidate: selected });
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Route = (require("../../../../app/agenda-routine-filter") as { default: ComponentType }).default;
    render(providers(<Route />));
    await settle();
    for (let length = 1; length <= NAME.length; length += 1) {
      await act(async () => {
        fireEvent.changeText(screen.getByTestId("routine-filter-search"), NAME.slice(0, length));
      });
    }
    expect(screen.getByTestId(`routine-filter-card-${replanned}`)).toBeTruthy();
    fireEvent.press(screen.getByTestId(`routine-filter-card-${replanned}`));
    fireEvent.press(screen.getByTestId("routine-filter-apply"));
    expect(selected).toHaveBeenCalledWith([replanned]);
    screen.unmount();

    // Agenda filtré sur la routine replanifiée : sa carte du lendemain, 19:00.
    setAgendaRoutineFilter(new Set([replanned]));
    render(providers(<CalendarWeekScreen initialDay={today} list="agenda" />));
    await act(async () => {
      focusEffectHarness.effect?.();
    });
    await settle();
    expect(screen.getByTestId(`calendar-item-${replanned}|${addDays(today, 1)}T19:00-card`)).toBeTruthy();
    screen.unmount();

    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
    raw.close();
  }, 60000);
});
