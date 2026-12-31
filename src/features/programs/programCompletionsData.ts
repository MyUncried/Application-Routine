import type { ExecutionParameters } from "@/domain/activities/ExecutionParameters";
import type { ExecutionCompletionData } from "@/domain/execution/completionData";
import type { StoredResult } from "@/domain/execution/ExecutionRepository";
import type { StepResult } from "@/domain/execution/kernel";
import { occurrenceResults } from "@/domain/execution/results";
import type { StopReason } from "@/domain/feedback/ExecutionFeedbackRepository";
import { formatLocalDate, routineDisplayName, type LocalDate } from "@/domain/planning/Routine";
import type { OccurrenceExecution } from "@/domain/planning/occurrenceExecutions";
import { readSessionSnapshot } from "@/domain/sessions/sessionSnapshot";
import { structureExercises } from "@/domain/sessions/structure";
import type { MovementDimensionData } from "@/features/activities/movementCatalogueView";
import { executedComparison } from "@/features/execution/executedValues";
import { periodItemsOf } from "@/features/planning/PlanningService";
import type { ProgramDashboardReads } from "@/features/programs/ProgramService";

import { exerciseUnfinished, type CompletionExercise, type CompletionSession } from "./programCompletions";

/**
 * Écran Complètes (D-729, Hermann, 31/12/2026) : séances réalisées d'un programme, prêtes pour les calculs (`programCompletions`). Mêmes
 * séances réalisées que la tuile Complètes (`periodItemsOf`, règle commune du « x / N », D-717). Lecture des instantanés et des résultats
 * déjà faite (`completionReads`) ; ce module ne lit rien.
 */

export type CompletionSessionInfo = { readonly name: string; readonly durationSeconds: number | null };

/** Exécutions réalisées du programme, dans l'ordre chronologique, une fois chacune. */
export function programRealizedExecutions(
  program: { readonly startDate: LocalDate; readonly endDate: LocalDate },
  programId: string,
  reads: ProgramDashboardReads,
): readonly { readonly execution: OccurrenceExecution; readonly sessionId: string }[] {
  const own = reads.routines.filter((routine) => routine.programId === programId);
  const { items } = periodItemsOf(own, program.startDate, program.endDate, (id) => reads.archived.has(id), reads.executions);
  const seen = new Set<string>();
  const found: { execution: OccurrenceExecution; sessionId: string }[] = [];
  for (const item of items) {
    const execution = item.execution;
    if (execution === undefined || execution.businessStatus === null || seen.has(execution.executionId)) continue;
    seen.add(execution.executionId);
    found.push({ execution, sessionId: execution.sessionId ?? item.sessionId });
  }
  return found.sort((a, b) => a.execution.startedAt.localeCompare(b.execution.startedAt));
}

/** Charge prévue d'un exercice (kg) : charge commune, ou la plus forte des séries variables ; `null` sans charge. */
export function plannedLoad(parameters: ExecutionParameters): number | null {
  if (!parameters.loadEnabled) return null;
  const load = parameters.series.kind === "UNIFORM" ? parameters.series.loadKg : Math.max(0, ...parameters.series.rows.map((row) => row.loadKg));
  return load > 0 ? load : null;
}

/**
 * Exercices commencés d'une séance réalisée (« exercices non commencés exclus »), dans l'ordre de la séance : fait et cible (somme des
 * séries, répétitions ou secondes), non terminé sous 80 % de la cible ; sans cible mesurable, un exercice écourté ou passé (une série
 * non menée à son terme) est non terminé. Instantané illisible : aucun exercice.
 */
export function completionExercisesOf(
  snapshotJson: string,
  results: readonly StoredResult[],
  reasons: ReadonlyMap<string, StopReason>,
  dimensions: MovementDimensionData,
  categoryNames: ReadonlyMap<string, string>,
): readonly CompletionExercise[] {
  let structure: ReturnType<typeof readSessionSnapshot>["structure"];
  let comparison: ReturnType<typeof executedComparison>;
  try {
    structure = readSessionSnapshot(JSON.parse(snapshotJson)).structure;
    comparison = executedComparison(snapshotJson, results);
  } catch {
    return [];
  }
  const steps = results.flatMap((change) => (change.type === "STEP" ? [change.result as StepResult] : []));
  const occurrences = occurrenceResults(steps);
  const exercises: CompletionExercise[] = [];
  const seen = new Set<string>();
  for (const item of structureExercises(structure)) {
    if (item.exercise === null || seen.has(item.id)) continue;
    const own = occurrences.filter((occurrence) => occurrence.exerciseId === item.id);
    if (own.length === 0) continue;
    seen.add(item.id);
    const compared = comparison.get(item.id);
    let done: number | null = null;
    let planned: number | null = null;
    if (compared !== undefined) {
      const targets = compared.series.flatMap((series) => (series.planned.kind === "NUMBER" ? [series.planned.value] : []));
      if (targets.length === compared.series.length && targets.length > 0) {
        planned = targets.reduce((sum, value) => sum + value, 0);
        done = compared.series.reduce((sum, series) => sum + (series.done ?? 0), 0);
      }
    }
    const shortened = own.some((occurrence) => occurrence.status === "PARTIAL" || occurrence.series.some((step) => step.completion === "SKIPPED"));
    const movementId = item.exercise.sourceMovementId === null || item.exercise.sourceMovementId === "" ? null : item.exercise.sourceMovementId;
    const familyKeys = movementId === null ? [] : (dimensions.byMovement.get(movementId)?.gesturalFamilies ?? []);
    const mode = item.executionParameters.mode === "REPETITIONS" || item.executionParameters.mode === "DURATION" ? item.executionParameters.mode : "OTHER";
    exercises.push({
      key: item.id,
      movementId,
      name: item.exercise.name,
      families: familyKeys.map((key) => ({ key, label: dimensions.familyLabels.get(key) ?? key })),
      category: item.exercise.categoryId === null ? null : (categoryNames.get(item.exercise.categoryId) ?? null),
      mode,
      done,
      planned,
      loadKg: plannedLoad(item.executionParameters),
      unfinished: exerciseUnfinished(done, planned, shortened),
      reason: reasons.get(item.id) ?? null,
    });
  }
  return exercises;
}

/** Séances réalisées du programme, prêtes pour `computeCompletions`. */
export function completionSessionsOf(input: {
  readonly program: { readonly startDate: LocalDate; readonly endDate: LocalDate };
  readonly programId: string;
  readonly reads: ProgramDashboardReads;
  readonly data: ExecutionCompletionData;
  readonly sessions: ReadonlyMap<string, CompletionSessionInfo>;
  readonly categoryNames: ReadonlyMap<string, string>;
  readonly dimensions: MovementDimensionData;
}): readonly CompletionSession[] {
  const { reads, data } = input;
  const realized = programRealizedExecutions(input.program, input.programId, reads);
  const routines = new Map(reads.routines.map((routine) => [routine.id, routine] as const));
  const nameOf = (sessionId: string) => input.sessions.get(sessionId)?.name;
  const painBefore = new Map(reads.painBefore.map((reading) => [reading.executionId, reading.value] as const));
  const feelings = new Map((reads.feelings.get(input.programId) ?? []).map((feedback) => [feedback.executionId, feedback.feeling] as const));
  // Routine à paliers : une de ses Exécutions porte un palier.
  const leveled = new Set(realized.filter(({ execution }) => data.levels.has(execution.executionId)).map(({ execution }) => execution.routineId));
  return realized.map(({ execution, sessionId }) => {
    const id = execution.executionId;
    const times = reads.times.get(id);
    const routine = routines.get(execution.routineId);
    const snapshot = data.snapshots.get(id);
    return {
      executionId: id,
      routineId: execution.routineId,
      sessionId,
      routineName: routine === undefined ? "" : routineDisplayName(routine, nameOf),
      sessionName: nameOf(sessionId) ?? times?.sessionName ?? "",
      date: formatLocalDate(new Date(execution.startedAt)),
      startedAt: execution.startedAt,
      status: execution.businessStatus ?? "COMPLETED",
      plannedSeconds: input.sessions.get(sessionId)?.durationSeconds ?? null,
      realizedSeconds:
        times === undefined || times.endedAt === null ? null : Math.max(0, Math.round((new Date(times.endedAt).getTime() - new Date(times.startedAt).getTime()) / 1000)),
      stopReason: data.stopReasons.get(id) ?? null,
      exercises: snapshot === undefined ? [] : completionExercisesOf(snapshot, data.results.get(id) ?? [], data.exerciseReasons.get(id) ?? new Map(), input.dimensions, input.categoryNames),
      painBefore: painBefore.get(id) ?? null,
      painAfter: data.painAfter.get(id) ?? null,
      painMovementIds: data.painMovements.get(id) ?? [],
      feeling: feelings.get(id) ?? null,
      effort: data.efforts.get(id) ?? null,
      level: data.levels.get(id) ?? null,
      routineHasLevels: leveled.has(execution.routineId),
    };
  });
}
