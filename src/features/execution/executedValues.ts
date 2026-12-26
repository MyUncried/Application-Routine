import type { SeriesRow, SeriesTarget } from "@/domain/activities/ExecutionParameters";
import type { ResultChange, StepResult } from "@/domain/execution/kernel";
import { compileExecutablePlan } from "@/domain/execution/plan";
import { planLeafOf } from "@/domain/execution/projection";
import { occurrenceResults } from "@/domain/execution/results";
import { mapStructure } from "@/domain/sessions/structure";
import { parseExecutionSnapshot, type SessionSnapshot, type SessionSnapshotExercise } from "@/domain/sessions/sessionSnapshot";
import { capturedValues, type CapturedCell, type CapturedValue } from "@/features/execution/endSession";

/**
 * Répétitions saisies pour une série interrompue (Arrêt ou Durée maximum d'un For time, fenêtre EMOM ou Death by non terminée, bloc
 * AMRAP), par clé d'étape, lues dans les résultats de portée d'une Exécution (recette du 15/11/2026, g7 ; PRE-11 T2 à T4 ; D-531).
 */
export function partialRepetitionsOf(changes: Iterable<ResultChange>): ReadonlyMap<string, number> {
  const found = new Map<string, number>();
  for (const change of changes) {
    if (change.type !== "SCOPE") continue;
    const result = change.result as { readonly format?: string; readonly interruptedKey?: string | null; readonly partialRepetitions?: number | null };
    if ((result.format === "FOR_TIME" || result.format === "EMOM" || result.format === "AMRAP" || result.format === "DEATH_BY") && typeof result.interruptedKey === "string" && typeof result.partialRepetitions === "number") found.set(result.interruptedKey, result.partialRepetitions);
    const maxSeries = (result as { readonly maxSeries?: readonly { readonly key: string; readonly repetitions: number | null }[] }).maxSeries;
    if (result.format === "AMRAP" && maxSeries !== undefined) for (const entry of maxSeries) if (typeof entry.repetitions === "number") found.set(entry.key, entry.repetitions);
  }
  return found;
}

/**
 * D-714 précisé (registre ch. 07, 26/12/2026 ; Hermann : « Historique, séance exécutée : le détail déplié affiche les valeurs réellement
 * exécutées, série par série, celles des « Valeurs saisies » de la synthèse de séance ») : valeurs de chaque série d'une Exécution
 * terminée, relues dans ses résultats enregistrés (corrections de l'écran de fin comprises), comme l'écran de fin les calcule.
 */
export function executedValues(snapshotJson: string, results: readonly ResultChange[]): readonly CapturedValue[] {
  const plan = compileExecutablePlan(parseExecutionSnapshot(JSON.parse(snapshotJson)));
  const steps = results.flatMap((change) => (change.type === "STEP" ? [change.result as StepResult] : []));
  return capturedValues(plan, occurrenceResults(steps), partialRepetitionsOf(results), (key) => planLeafOf(plan, key));
}

const realized = (cell: CapturedCell): cell is CapturedCell & { readonly value: number } => cell.value !== null && (cell.mode === "REPETITIONS" || cell.mode === "DURATION");

/**
 * Séance telle qu'exécutée : chaque exercice qui a des valeurs réalisées en répétitions ou en durée reçoit une série par série exécutée,
 * dans l'ordre d'exécution (tours compris), avec la valeur réalisée pour cible ; pause et charge restent celles de l'instantané (palier
 * appliqué au lancement). Affichage seulement : l'instantané enregistré n'est pas modifié. Mode Distance : valeurs prévues (voir rapport).
 */
export function withExecutedValues(snapshot: SessionSnapshot, values: readonly CapturedValue[]): SessionSnapshot {
  const byExercise = new Map(values.map((value) => [value.exerciseId, value.cells] as const));
  const structure = mapStructure(snapshot.structure, (item: SessionSnapshotExercise): SessionSnapshotExercise => {
    const cells = (byExercise.get(item.id) ?? []).filter(realized);
    const parameters = item.executionParameters;
    if (cells.length === 0 || cells.some((cell) => cell.mode !== parameters.mode)) return item;
    const series = parameters.series;
    const planned = (index: number): Pick<SeriesRow, "pauseSeconds" | "loadKg"> =>
      series.kind === "UNIFORM" ? { pauseSeconds: series.pauseSeconds, loadKg: series.loadKg } : (series.rows[index] ?? series.rows[series.rows.length - 1] ?? { pauseSeconds: 0, loadKg: 0 });
    const ordered = [...cells].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    // Durée réalisée en millisecondes (`seriesLines`) ; cible d'une série en durée : secondes.
    const rows: SeriesRow[] = ordered.map((cell, index) => ({ target: { kind: "NUMBER", value: cell.mode === "DURATION" ? Math.round(cell.value / 1000) : cell.value } satisfies SeriesTarget, ...planned(index) }));
    return { ...item, executionParameters: { ...parameters, series: { kind: "VARIABLE", rows, workPhases: series.workPhases } } };
  });
  return { ...snapshot, structure };
}
