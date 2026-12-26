import type { ExecutionMode, SeriesRow, SeriesTarget } from "@/domain/activities/ExecutionParameters";
import type { ResultChange, StepResult } from "@/domain/execution/kernel";
import { compileExecutablePlan } from "@/domain/execution/plan";
import { planLeafOf, planLeavesOf } from "@/domain/execution/projection";
import { occurrenceResults } from "@/domain/execution/results";
import { mapStructure } from "@/domain/sessions/structure";
import { parseExecutionSnapshot, type SessionSnapshot, type SessionSnapshotExercise } from "@/domain/sessions/sessionSnapshot";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { capturedValues, seriesKeyOf, type CapturedCell, type CapturedValue } from "@/features/execution/endSession";
import { COMPACT_LIST_SEPARATOR, formatCompactDuration, OCCURRENCE_SUMMARY_MAX_VALUES } from "@/features/sessions/compositionPresentation";
import type { CatalogueTreeLine, ExecutedVolume } from "@/features/sessions/sessionCatalogueProjection";
import { strings } from "@/shared/i18n";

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

/** Série d'un exercice : valeur réalisée (`null` : non faite) et cible prévue ; durées en secondes. */
export type ExecutedSeries = { readonly done: number | null; readonly planned: SeriesTarget };
export type ExecutedExercise = { readonly mode: ExecutionMode; readonly series: readonly ExecutedSeries[] };

/**
 * D-714 précisé (registre ch. 07, commit 33bcb8af7 ; Hermann, 26/12/2026 : « chaque valeur s'affiche « réalisé / prévu », le prévu en
 * gris (valeur du palier appliqué à la séance) ») : séries prévues de chaque exercice, dans l'ordre du plan de l'instantané (palier
 * appliqué au lancement), avec la valeur réalisée de chacune ; une série jamais atteinte (séance partielle ou abandonnée) n'a pas de
 * valeur. Répétitions et durées seulement ; un exercice dont une série exécutée n'est pas dans le plan (tours de boucle AMRAP) est laissé
 * de côté (valeurs exécutées seules, comme avant).
 */
export function executedComparison(snapshotJson: string, results: readonly ResultChange[]): ReadonlyMap<string, ExecutedExercise> {
  const plan = compileExecutablePlan(parseExecutionSnapshot(JSON.parse(snapshotJson)));
  const steps = results.flatMap((change) => (change.type === "STEP" ? [change.result as StepResult] : []));
  const values = capturedValues(plan, occurrenceResults(steps), partialRepetitionsOf(results), (key) => planLeafOf(plan, key));
  const planned = new Map<string, { mode: ExecutionMode; keys: string[]; targets: Map<string, SeriesTarget> }>();
  for (const leaf of planLeavesOf(plan)) {
    if (leaf.kind !== "ACTIVITY" || leaf.exerciseId === undefined || leaf.occurrenceKey === undefined || leaf.target === undefined) continue;
    if (leaf.mode !== "REPETITIONS" && leaf.mode !== "DURATION") continue;
    const entry = planned.get(leaf.exerciseId) ?? { mode: leaf.mode, keys: [] as string[], targets: new Map<string, SeriesTarget>() };
    const key = seriesKeyOf(leaf.occurrenceKey, leaf.series ?? 1);
    if (!entry.targets.has(key)) {
      entry.keys.push(key);
      entry.targets.set(key, leaf.target);
    }
    planned.set(leaf.exerciseId, entry);
  }
  const doneOf = new Map<string, ReadonlyMap<string, CapturedCell>>(values.map((value) => [value.exerciseId, new Map(value.cells.map((cell) => [cell.seriesKey, cell] as const))] as const));
  const found = new Map<string, ExecutedExercise>();
  for (const [exerciseId, entry] of planned) {
    const cells = doneOf.get(exerciseId) ?? new Map<string, CapturedCell>();
    if ([...cells.keys()].some((key) => !entry.targets.has(key))) continue;
    found.set(exerciseId, {
      mode: entry.mode,
      series: entry.keys.map((key) => {
        const cell = cells.get(key);
        const value = cell === undefined || cell.value === null || cell.mode !== entry.mode ? null : cell.mode === "DURATION" ? Math.round(cell.value / 1000) : cell.value;
        return { done: value, planned: entry.targets.get(key)! };
      }),
    });
  }
  return found;
}

const card = strings.screens.sessions.catalogueCard;

/** Valeur d'une série telle que la composition l'écrit (« 12 », « 45″ », « à l'échec »). */
function seriesValue(mode: ExecutionMode, target: SeriesTarget): string {
  if (target.kind !== "NUMBER") return strings.screens.composition.exerciseRow.toFailure;
  return mode === "DURATION" ? formatCompactDuration(target.value) : String(target.value);
}

/** Texte d'une ligne « réalisé / prévu » (accessibilité et volume de la ligne). */
export function executedVolumeText(volume: ExecutedVolume): string {
  const values = volume.values.map(({ done, planned }) => {
    const shown = done ?? card.executedMissing;
    return planned === null ? shown : fillTemplate(card.executedValue, { done: shown, planned });
  });
  return `${values.join(COMPACT_LIST_SEPARATOR)}${volume.overflow}${volume.unit}`;
}

/**
 * D-714 précisé (Hermann, 26/12/2026) : lignes d'exercice de la composition avec leurs valeurs « réalisé / prévu » — réalisé égal au
 * prévu : la valeur seule ; série non faite : « — / prévu » ; exercice sans aucune série faite : ligne en gris (`missed`). Mêmes
 * séparateur, nombre de valeurs et unité que le volume de la composition. Exercice absent de `comparison` : ligne inchangée.
 */
export function withExecutedComparison(tree: readonly CatalogueTreeLine[], comparison: ReadonlyMap<string, ExecutedExercise>): readonly CatalogueTreeLine[] {
  return tree.map((line) => {
    if (line.kind !== "EXERCISE") return line;
    const exercise = comparison.get(line.key);
    if (exercise === undefined || exercise.series.length === 0) return line;
    const shown = exercise.series.slice(0, OCCURRENCE_SUMMARY_MAX_VALUES);
    const executed: ExecutedVolume = {
      values: shown.map(({ done, planned }) => {
        const plannedText = seriesValue(exercise.mode, planned);
        const doneText = done === null ? null : seriesValue(exercise.mode, { kind: "NUMBER", value: done });
        return { done: doneText, planned: doneText === plannedText ? null : plannedText };
      }),
      overflow: exercise.series.length > OCCURRENCE_SUMMARY_MAX_VALUES ? ` ${strings.screens.composition.occurrenceCard.valuesOverflow}` : "",
      unit: exercise.mode === "REPETITIONS" ? ` ${strings.executionParameters.sheet.repetitionsUnit}` : "",
      missed: exercise.series.every((series) => series.done === null),
    };
    return { ...line, volume: executedVolumeText(executed), executed };
  });
}
