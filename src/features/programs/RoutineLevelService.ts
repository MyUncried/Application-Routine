import { occurrenceExecutionStatus, type OccurrenceExecution } from "@/domain/planning/occurrenceExecutions";
import type { LocalDate, Routine } from "@/domain/planning/Routine";
import type { RoutineLevelRepository, RoutineLevelState, StoredLevelPassage, TrackedParameter } from "@/domain/planning/RoutineLevelRepository";
import {
  deriveLevelPassages,
  firstLevelActivation,
  natureOn,
  pastLevelIds,
  type LevelCalendarDay,
  type LevelCompletion,
  type LevelDerivation,
  type LevelNature,
  type RoutineLevel,
} from "@/domain/planning/routineLevels";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import type { CalendarVersion } from "@/domain/programs/ProgramStructure";

/**
 * Paliers d'une routine — lecture et consolidation (lot 5, étape 5A ; plan détaillé § 2.1, § 2.5). Lecture sans écriture partout
 * (Agenda, Journal, écran du programme, préparation d'une séance) ; les passages dérivés ne sont enregistrés qu'aux points
 * d'écriture (lancement, modification des paliers ou de la nature, passage manuel, calendrier), dans la transaction de l'écriture
 * (T3). Consolidation idempotente : un passage est identifié par (routine, palier). Aucune tâche de fond.
 */

export type LevelTransaction = <T>(work: (levels: RoutineLevelRepository) => Promise<T>) => Promise<T>;

export type RoutineLevelServiceDependencies = {
  readonly levels: RoutineLevelRepository;
  readonly transaction: LevelTransaction;
  readonly routine: (routineId: string) => Promise<Routine | null>;
  readonly calendarVersions: (programId: string) => Promise<readonly CalendarVersion[]>;
  readonly occurrenceExecutions: () => Promise<readonly OccurrenceExecution[]>;
  /** Valeurs de référence des paramètres suivis (référence d'époque, § 2.4) ; `null` si elles ne sont pas relevées. */
  readonly referenceOf?: (routine: Routine, parameters: readonly TrackedParameter[]) => Promise<unknown>;
};

export type RoutineLevelView = {
  readonly state: RoutineLevelState;
  readonly derivation: LevelDerivation;
  readonly activeLevel: RoutineLevel | null;
  readonly nature: LevelNature;
  /** Paliers passés (lecture seule, grisés). */
  readonly pastIds: ReadonlySet<string>;
};

export type LevelMatrixInput = {
  readonly levels: readonly RoutineLevel[];
  readonly parameters: readonly TrackedParameter[];
  readonly values: ReadonlyMap<string, ReadonlyMap<string, unknown>>;
  readonly nature: LevelNature;
};

/** Date locale de l'appareil d'un instant ISO. */
export function localDateOf(iso: string): LocalDate {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Créneaux complétés de la routine (A09 : partiels, arrêtés, manqués, supprimés exclus), datés de leur exécution réelle (C25) et
 * portant le palier appliqué (`executions.level_id`).
 */
export function levelCompletions(
  routine: Routine,
  executions: readonly OccurrenceExecution[],
  levelOfExecution: ReadonlyMap<string, string>,
): LevelCompletion[] {
  const byKey = new Map<string, OccurrenceExecution[]>();
  for (const execution of executions) {
    if (execution.routineId !== routine.id) continue;
    byKey.set(execution.occurrenceKey, [...(byKey.get(execution.occurrenceKey) ?? []), execution]);
  }
  const completions: LevelCompletion[] = [];
  for (const [key, list] of byKey) {
    const override = routine.overrides?.find((saved) => saved.key === key);
    const sessionCount = override?.sessions?.length ?? routine.entries.length;
    if (occurrenceExecutionStatus(sessionCount, list) !== "COMPLETED") continue;
    const latest = [...list].sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0]!;
    completions.push({ date: localDateOf(latest.startedAt), levelId: levelOfExecution.get(latest.executionId) ?? null });
  }
  return completions.sort((a, b) => a.date.localeCompare(b.date));
}

export class RoutineLevelService {
  constructor(private readonly dependencies: RoutineLevelServiceDependencies) {}

  /** État, palier actif et passages dérivés (lecture sans écriture). */
  async view(routineId: string, today: LocalDate, levels: RoutineLevelRepository = this.dependencies.levels): Promise<RoutineLevelView | null> {
    const routine = await this.dependencies.routine(routineId);
    if (routine === null) return null;
    const state = await levels.load(routineId);
    const calendar = routine.programId != null ? computeProgramCalendar(await this.dependencies.calendarVersions(routine.programId)) : null;
    const days = new Map<string, LevelCalendarDay>((calendar?.days ?? []).map((day) => [day.date, { rest: day.rest, restMode: day.restMode, phaseId: day.phaseId }]));
    const hasPhases = calendar !== null && calendar.phases.length > 0;
    const completions = levelCompletions(routine, await this.dependencies.occurrenceExecutions(), await levels.executionLevels(routineId));
    const derivation = deriveLevelPassages({
      levels: state.levels,
      natures: state.natures,
      passages: state.passages,
      dayOf: (date) => (calendar === null ? undefined : days.get(date)),
      lastDay: calendar?.end ?? null,
      hasPhases,
      completions,
      today,
    });
    const activeLevel = state.levels.find((level) => level.id === derivation.activeLevelId) ?? null;
    return { state, derivation, activeLevel, nature: natureOn(state.natures, today, hasPhases), pastIds: pastLevelIds(state.levels, derivation.activeLevelId) };
  }

  /** Enregistre les passages dérivés dans la transaction fournie (point d'écriture, T3). Renvoie le palier actif. */
  async consolidateIn(levels: RoutineLevelRepository, routineId: string, now: string): Promise<RoutineLevel | null> {
    const view = await this.view(routineId, localDateOf(now), levels);
    if (view === null) return null;
    if (view.derivation.passages.length > 0) {
      const reference = await this.reference(routineId, view.state.parameters);
      await levels.recordPassages(
        routineId,
        view.derivation.passages.map((passage): StoredLevelPassage => ({ ...passage, notedAt: now, reference })),
      );
    }
    return view.activeLevel;
  }

  async consolidate(routineId: string, now: string): Promise<RoutineLevel | null> {
    return this.dependencies.transaction((levels) => this.consolidateIn(levels, routineId, now));
  }

  /**
   * Enregistre la matrice et la nature (modification des paliers, point d'écriture) : consolidation préalable (A-P2 : passages de
   * l'ancienne nature avant la modification), nature datée du jour (Q5-6 A), premier palier activé à l'enregistrement ou au début de
   * la routine (Q5-7 A), modification du palier actif tracée (§ 2.4).
   */
  async saveMatrix(routineId: string, input: LevelMatrixInput, now: string): Promise<void> {
    const today = localDateOf(now);
    await this.dependencies.transaction(async (levels) => {
      const routine = await this.dependencies.routine(routineId);
      if (routine === null) return;
      await this.consolidateIn(levels, routineId, now);
      const before = await this.view(routineId, today, levels);
      await levels.saveMatrix(routineId, input, now);
      if (before === null || before.nature !== input.nature) await levels.setNature(routineId, { effectiveFrom: today, nature: input.nature });
      const ordered = [...input.levels].sort((a, b) => a.position - b.position);
      if (ordered.length > 0 && (before?.state.passages.length ?? 0) === 0) {
        const reference = await this.reference(routineId, input.parameters);
        await levels.recordPassages(routineId, [
          { levelId: ordered[0]!.id, effectiveOn: firstLevelActivation(routine.startDate, today), origin: "START", notedAt: now, reference },
        ]);
      }
      const active = before?.activeLevel;
      if (active != null) {
        const previous = before!.state.values.get(active.id) ?? new Map();
        const next = input.values.get(active.id) ?? new Map();
        if (!sameValues(previous, next)) {
          await levels.recordEvent({
            id: `${routineId}:${now}:active`,
            routineId,
            kind: "ACTIVE_EDITED",
            executionId: null,
            payload: { levelId: active.id, before: Object.fromEntries(previous), after: Object.fromEntries(next) },
            at: now,
          });
        }
      }
    });
  }

  /** Passage manuel (« Passer au palier suivant », Journal) : consolidation, puis palier suivant actif aujourd'hui. */
  async passManually(routineId: string, now: string): Promise<RoutineLevel | null> {
    return this.dependencies.transaction(async (levels) => {
      const active = await this.consolidateIn(levels, routineId, now);
      if (active === null) return null;
      const state = await levels.load(routineId);
      const ordered = [...state.levels].sort((a, b) => a.position - b.position);
      const next = ordered[ordered.findIndex((level) => level.id === active.id) + 1];
      if (next === undefined) return active;
      const reference = await this.reference(routineId, state.parameters);
      await levels.recordPassages(routineId, [{ levelId: next.id, effectiveOn: localDateOf(now), origin: "MANUAL", notedAt: now, reference }]);
      return next;
    });
  }

  private async reference(routineId: string, parameters: readonly TrackedParameter[]): Promise<unknown> {
    if (this.dependencies.referenceOf === undefined || parameters.length === 0) return null;
    const routine = await this.dependencies.routine(routineId);
    return routine === null ? null : this.dependencies.referenceOf(routine, parameters);
  }
}

function sameValues(a: ReadonlyMap<string, unknown>, b: ReadonlyMap<string, unknown>): boolean {
  if (a.size !== b.size) return false;
  for (const [key, value] of a) if (!b.has(key) || JSON.stringify(b.get(key)) !== JSON.stringify(value)) return false;
  return true;
}
