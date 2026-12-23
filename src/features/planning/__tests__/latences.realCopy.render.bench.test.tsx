import { copyFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { act, fireEvent, render } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import { Profiler, type ReactNode } from "react";

import { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import { MovementCatalogueList } from "@/features/activities/MovementCatalogueList";
import { EMPTY_MOVEMENT_FILTERS } from "@/features/activities/movementCatalogueView";
import { CalendarWeekScreen } from "@/features/planning/CalendarWeekScreen";
import { JournalScreen } from "@/features/planning/JournalScreen";
import { PlanningService } from "@/features/planning/PlanningService";
import { PlanningServiceContext } from "@/features/planning/PlanningServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { SessionCatalogueList } from "@/features/sessions/SessionCatalogueList";
import { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { projectSessionForCatalogue } from "@/features/sessions/sessionCatalogueProjection";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Mission PERFORMANCE-LATENCES (recette iPhone du 08/12/2026) — banc FACULTATIF : temps de rendu React (Profiler, `actualDuration`)
 * et nombre de rendus des quatre parcours signalés par Hermann, sur une COPIE de base réelle (`KODJO_DB_COPY`, jamais committée).
 * Jest n'exerce ni la mise en page ni le montage natif : ordre de grandeur du travail JavaScript seulement, pas une mesure iPhone.
 *
 * PowerShell : `$env:KODJO_DB_COPY = "C:\chemin\kodjo.db"; npx jest latences.realCopy.render --maxWorkers=1`
 */
const source = process.env.KODJO_DB_COPY;
const run = source !== undefined && existsSync(source) ? it : it.skip;

const focusEffectHarness: { effects: (() => (() => void) | void)[] } = { effects: [] };
jest.mock("@/infrastructure/media/VideoPoster", () => ({ generateVideoPoster: jest.fn(async () => null) }));
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return {
    ...actual,
    useFocusEffect: (effect: () => (() => void) | void) => {
      focusEffectHarness.effects.push(effect);
    },
    useRouter: () => ({ push: jest.fn(), back: jest.fn(), setParams: jest.fn() }),
    useLocalSearchParams: () => ({}),
  };
});

type Sample = { commits: number; renderMs: number; each: number[] };
const sample: Sample = { commits: 0, renderMs: 0, each: [] };
const reset = () => {
  sample.commits = 0;
  sample.renderMs = 0;
  sample.each = [];
};
const profiled = (children: ReactNode) => (
  <Profiler
    id="bench"
    onRender={(_id, _phase, actualDuration) => {
      sample.commits += 1;
      sample.renderMs += actualDuration;
      sample.each.push(Math.round(actualDuration));
    }}
  >
    {children}
  </Profiler>
);
const settle = () =>
  act(async () => {
    for (let index = 0; index < 30; index += 1) await new Promise((resolve) => setImmediate(resolve));
  });
const report = (label: string, wallMs: number) =>
  console.log(`${label} : ${sample.commits} rendus, rendu React ${sample.renderMs.toFixed(0)} ms [${sample.each.join(", ")}], total ${wallMs.toFixed(0)} ms`);

describe("rendu des écrans signalés sur une copie de base réelle (KODJO_DB_COPY)", () => {
  run("Mouvements, Séances, Routines, Agenda", async () => {
    const work = mkdtempSync(join(tmpdir(), "kodjo-latences-render-"));
    const path = join(work, "kodjo.db");
    copyFileSync(source!, path);
    const database = NodeSqliteDatabase.openFile(path);
    try {
      await migrateDatabase(database);
      const sessionRepository = new SqliteSessionRepository(database);
      const sessionService = new SessionService(sessionRepository);
      const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(database);
      const planning = new PlanningService({
        repository: new SqliteRoutineRepository(database),
        occurrenceExecutions: () => occurrenceExecutions.list(),
        executions: () => new SqliteExecutionRepository(database).listForAgenda(),
        executionSnapshots: (ids) => new SqliteExecutionRepository(database).snapshotsFor(ids),
        newId: () => "x",
        now: () => new Date(),
      });
      const referentials = { listCategories: jest.fn(async () => []) } as unknown as ReferentialService;
      const providers = (children: ReactNode) => (
        <TestSafeAreaProvider>
          <SessionServiceContext.Provider value={sessionService}>
            <ReferentialServiceContext.Provider value={referentials}>
              <PlanningServiceContext.Provider value={planning}>
                <ActivityDefinitionServiceContext.Provider
                  value={new ActivityDefinitionService(undefined, undefined, undefined, undefined, new SqliteMovementRepository(database))}
                >
                  {profiled(children)}
                </ActivityDefinitionServiceContext.Provider>
              </PlanningServiceContext.Provider>
            </ReferentialServiceContext.Provider>
          </SessionServiceContext.Provider>
        </TestSafeAreaProvider>
      );
      const mount = async (label: string, element: ReactNode, after?: (view: ReturnType<typeof render>) => Promise<void>) => {
        for (let round = 0; round < 3; round += 1) {
          focusEffectHarness.effects = [];
          reset();
          const start = performance.now();
          const view = render(providers(element));
          await act(async () => {
            for (const effect of focusEffectHarness.effects) effect();
          });
          await settle();
          if (round === 2) report(`${label} — ouverture`, performance.now() - start);
          if (round === 2 && after) await after(view);
          view.unmount();
        }
      };

      await mount(
        "Catalogue des mouvements (liste)",
        <MovementCatalogueList reloadToken={0} query="" filters={EMPTY_MOVEMENT_FILTERS} onOpenMovement={() => undefined} onCreateVariant={() => undefined} />,
      );
      const projections = (await sessionService.listCatalogueSessions()).map((record) => projectSessionForCatalogue(record, new Map()));
      await mount(
        `Catalogue des séances (${projections.length} cartes)`,
        <SessionCatalogueList
          sessions={projections}
          emptyMessage={null}
          resetToken={0}
          bottomInset={0}
          onOpenSession={() => undefined}
          onStartSession={() => undefined}
          onPlanSession={() => undefined}
          onChanged={() => undefined}
        />,
      );
      await mount("Routines (Journal)", <JournalScreen onChangeView={() => undefined} />);
      await mount("Agenda", <CalendarWeekScreen onChangeView={() => undefined} />, async (view) => {
        const days = view.queryAllByTestId(/^calendar-day-\d{4}-\d{2}-\d{2}$/);
        console.log(
          `Agenda : ${view.queryAllByTestId(/^calendar-item-.*-swipe$/).length} cartes sur ${view.queryAllByTestId(/^calendar-section-\d{4}-\d{2}-\d{2}$/).length} jours`,
        );
        for (const index of [1, 4]) {
          reset();
          const start = performance.now();
          fireEvent.press(days[index]!);
          await settle();
          report(`Agenda — toucher d'un jour (${index})`, performance.now() - start);
        }
      });
      expect(true).toBe(true);
    } finally {
      database.close();
      try {
        rmSync(work, { recursive: true, force: true });
      } catch {
        // Fichier encore ouvert : dossier temporaire laissé au nettoyage du système.
      }
    }
  });
});
