import type { SeriesTarget } from "@/domain/activities/ExecutionParameters";
import type { ElementFormat } from "@/domain/sessions/formats/elementFormat";
import { memberKeyOf } from "@/domain/sessions/nestedFormats";
import type { Activity } from "@/domain/sessions/Session";
import type { StructureCircuit, StructureCycleMember, StructureElement, StructureNestedFormat } from "@/domain/sessions/structure";

/*
 * D-720 (Hermann, 26/12/2026, commit ccaca9938 de la documentation) : semaine allégée — réduction du volume de l'extérieur vers
 * l'intérieur. Remplace la réduction de D-711 (chaque niveau réduit du pourcentage : « Tabata dans un circuit de 4 tours réduit à la fois
 * à 2 tours de circuit ET 4 tours de Tabata », « objectif de 23 rép. d'une série unique jamais réduit »).
 *
 * 1. Pour chaque élément de premier niveau : volume cible = volume normal × (100 % − X %).
 * 2. Niveaux, de l'extérieur vers l'intérieur : cycle (passages) → circuit (tours) → format (Tabata, 30/30, HIIT : tours ; AMRAP, EMOM :
 *    durée totale ; For time : tours, temps limite inchangé ; Death by : non réduit) → séries d'un exercice → objectif (répétitions,
 *    distance, durée continue).
 * 3. Le niveau le plus extérieur qui compte plus de 1 est réduit, arrondi à l'entier supérieur, au moins 1. Tant que le volume dépasse la
 *    cible de plus de 10 points, le reste de la réduction passe au niveau inférieur. Ce qui est sous un niveau suffisant reste intact.
 * 4. Jamais de réduction de la durée d'effort ou de repos d'un intervalle : ces formats s'arrêtent aux tours (EMOM : durée totale).
 * 5. Jamais de réduction de la charge, de l'allure ni de la cadence.
 */

/** Écart toléré entre le volume obtenu et la cible, en part du volume normal (10 points). */
const TOLERANCE = 0.1;
const EPSILON = 1e-9;

/** Modèles d'intervalles (durées d'effort et de repos fixes) : tours seulement. */
const INTERVAL_MODELS = new Set(["TABATA", "INTERVALS_30_30", "HIIT", "EMOM"]);

const ceilCount = (value: number) => Math.max(1, Math.ceil(value - EPSILON));
/** Nouveau compte d'un niveau pour le facteur restant `factor` (arrondi au supérieur, au moins 1). */
const reducedTo = (count: number, factor: number) => ceilCount(count * factor);

type Volume = { readonly ratio: number; readonly target: number };
const enough = (volume: Volume) => volume.ratio - volume.target <= TOLERANCE + EPSILON;
const factorOf = (volume: Volume) => volume.target / volume.ratio;
const after = (volume: Volume, achieved: number): Volume => ({ ...volume, ratio: volume.ratio * achieved });

function seriesCountOf(activity: Activity): number {
  const series = activity.executionParameters.series;
  return series.kind === "UNIFORM" ? series.count : series.rows.length;
}

/** Séries ramenées à `count` (séries identiques : compte ; variables : premières lignes). */
function withSeriesCount(activity: Activity, count: number): Activity {
  const parameters = activity.executionParameters;
  const series = parameters.series;
  if (seriesCountOf(activity) <= count) return activity;
  const next = series.kind === "UNIFORM" ? { ...series, count } : { ...series, rows: series.rows.slice(0, count) };
  return { ...activity, executionParameters: { ...parameters, series: next } };
}

/** Réglages en liste (un intervalle par série ou par tour) ramenés à `count`. */
function trimmedFormat(format: ElementFormat | null | undefined, keys: readonly string[], count: number): ElementFormat | null | undefined {
  if (format == null) return format;
  let settings = format.settings;
  for (const key of keys) {
    const value = settings[key];
    if (Array.isArray(value) && value.length > count) settings = { ...settings, [key]: value.slice(0, count) };
  }
  return settings === format.settings ? format : { ...format, settings };
}

function withSeries(activity: Activity, count: number): Activity {
  const reduced = withSeriesCount(activity, count);
  if (reduced === activity) return activity;
  const format = trimmedFormat(activity.format, ["intervalsSeconds"], count);
  return format === activity.format ? reduced : { ...reduced, format };
}

/** Niveau « séries » : compte réduit, part obtenue. */
function reduceSeries(activity: Activity, volume: Volume): [Activity, Volume] {
  const count = seriesCountOf(activity);
  if (count <= 1 || enough(volume)) return [activity, volume];
  const next = reducedTo(count, factorOf(volume));
  return [withSeries(activity, next), after(volume, next / count)];
}

/** Objectif chiffré réduit ; distance arrondie au mètre supérieur (micromètres entiers). */
function reducedTarget(target: SeriesTarget, factor: number, distance: boolean): SeriesTarget {
  if (target.kind !== "NUMBER" || target.value <= (distance ? 1_000_000 : 1)) return target;
  if (!distance) return { kind: "NUMBER", value: reducedTo(target.value, factor) };
  return { kind: "NUMBER", value: Math.max(1, Math.ceil((target.value * factor) / 1_000_000 - EPSILON)) * 1_000_000 };
}

/** Niveau « objectif » (répétitions, distance, durée continue). */
function reduceObjective(activity: Activity, volume: Volume): [Activity, Volume] {
  if (enough(volume)) return [activity, volume];
  const parameters = activity.executionParameters;
  const series = parameters.series;
  const distance = parameters.mode === "DISTANCE";
  const factor = factorOf(volume);
  const targets = series.kind === "UNIFORM" ? [series.target] : series.rows.map((row) => row.target);
  const before = targets.reduce((sum, target) => sum + (target.kind === "NUMBER" ? target.value : 0), 0);
  if (before === 0) return [activity, volume];
  const next =
    series.kind === "UNIFORM"
      ? { ...series, target: reducedTarget(series.target, factor, distance) }
      : { ...series, rows: series.rows.map((row) => ({ ...row, target: reducedTarget(row.target, factor, distance) })) };
  const afterTargets = next.kind === "UNIFORM" ? [next.target] : next.rows.map((row) => row.target);
  const achieved = afterTargets.reduce((sum, target) => sum + (target.kind === "NUMBER" ? target.value : 0), 0) / before;
  if (achieved >= 1 - EPSILON) return [activity, volume];
  return [{ ...activity, executionParameters: { ...parameters, series: next } }, after(volume, achieved)];
}

/** Exercice : séries puis objectif ; formats portés par l'exercice selon leurs niveaux. */
function reduceActivity(activity: Activity, volume: Volume, intervals = false): Activity {
  if (activity.type === "RECOVERY" || enough(volume)) return activity;
  const key = activity.format?.key;
  if (key === "DEATH_BY") return activity;
  if (key === "AMRAP") {
    // Durée totale de l'AMRAP (durée de l'exercice).
    const duration = activity.format!.settings.durationSeconds;
    if (typeof duration !== "number" || duration <= 1) return activity;
    return { ...activity, format: { ...activity.format!, settings: { ...activity.format!.settings, durationSeconds: reducedTo(duration, factorOf(volume)) } } };
  }
  const [series, rest] = reduceSeries(activity, volume);
  // EMOM et modèles d'intervalles : on s'arrête aux tours (séries) — durées d'effort et de repos jamais réduites.
  if (intervals || key === "EMOM") return series;
  return reduceObjective(series, rest)[0];
}

type CircuitLike = StructureCircuit<Activity> | StructureNestedFormat<Activity>;

/** Tours d'un format porteur (For time, EMOM) : une série par tour pour ses mouvements en tour. */
function withRounds<C extends CircuitLike>(circuit: C, rounds: number, perRound: boolean): C {
  const previous = circuit.repeatCount;
  const trim = (exercise: Activity) => (perRound && exercise.type !== "RECOVERY" && seriesCountOf(exercise) === previous ? withSeries(exercise, rounds) : exercise);
  const format = trimmedFormat(circuit.format, ["windowsSeconds"], rounds);
  return {
    ...circuit,
    repeatCount: rounds,
    ...(format === circuit.format ? {} : { format }),
    exercises: (circuit.exercises as readonly Activity[]).map(trim),
  };
}

function reduceCircuitLike<C extends CircuitLike>(circuit: C, volume: Volume): C {
  if (enough(volume)) return circuit;
  const key = circuit.format?.key ?? null;
  if (key === "DEATH_BY") return circuit;
  const perRound = key === "FOR_TIME" || key === "EMOM";
  let next = circuit;
  let rest = volume;
  if (circuit.repeatCount > 1) {
    const rounds = reducedTo(circuit.repeatCount, factorOf(rest));
    next = withRounds(circuit, rounds, perRound);
    rest = after(rest, rounds / circuit.repeatCount);
  }
  if (key === "AMRAP") {
    // Durée totale : nombre de blocs, puis durée de chaque bloc.
    const block = next.format!.settings.blockSeconds;
    if (enough(rest) || typeof block !== "number" || block <= 1) return next;
    return { ...next, format: { ...next.format!, settings: { ...next.format!.settings, blockSeconds: reducedTo(block, factorOf(rest)) } } };
  }
  // EMOM : durée totale = tours ; modèles d'intervalles : tours, puis séries des mouvements (tours d'un mouvement seul).
  if (key === "EMOM") return next;
  const intervals = key === null && circuit.originModel != null && INTERVAL_MODELS.has(circuit.originModel);
  if (enough(rest)) return next;
  const formats = "formats" in next ? (next.formats as readonly StructureNestedFormat<Activity>[] | undefined) : undefined;
  const reducedFormats = formats?.map((nested) => reduceCircuitLike(nested, rest));
  const anchored = new Map((reducedFormats ?? []).flatMap((nested) => (nested.exercises[0] !== undefined ? [[memberKeyOf(nested.exercises[0]), nested.exercises[0] as Activity] as const] : [])));
  const exercises = (next.exercises as readonly Activity[]).map((exercise) => {
    const anchor = anchored.get(memberKeyOf(exercise));
    if (anchor !== undefined) return anchor;
    // For time : les séries d'un mouvement en tour sont les tours — seul l'objectif reste à réduire.
    if (perRound && exercise.type !== "RECOVERY" && seriesCountOf(exercise) === next.repeatCount) return reduceObjective(exercise, rest)[0];
    return reduceActivity(exercise, rest, intervals);
  });
  return { ...next, exercises, ...(reducedFormats !== undefined ? { formats: reducedFormats } : {}) };
}

function reduceMember(member: StructureCycleMember<Activity>, volume: Volume): StructureCycleMember<Activity> {
  return member.kind === "EXERCISE" ? { kind: "EXERCISE", exercise: reduceActivity(member.exercise, volume) } : { kind: "CIRCUIT", circuit: reduceCircuitLike(member.circuit, volume) };
}

/** Élément de premier niveau réduit vers `100 − percent` % de son volume. */
export function reduceElementVolume(element: StructureElement<Activity>, percent: number): StructureElement<Activity> {
  const volume: Volume = { ratio: 1, target: (100 - percent) / 100 };
  if (element.kind === "EXERCISE") return { kind: "EXERCISE", exercise: reduceActivity(element.exercise, volume) };
  if (element.kind === "CIRCUIT") return { kind: "CIRCUIT", circuit: reduceCircuitLike(element.circuit, volume) };
  const cycle = element.cycle;
  if (enough(volume)) return element;
  let rest = volume;
  let repeatCount = cycle.repeatCount;
  if (repeatCount > 1) {
    repeatCount = reducedTo(cycle.repeatCount, factorOf(rest));
    rest = after(rest, repeatCount / cycle.repeatCount);
  }
  const members = enough(rest) ? cycle.members : cycle.members.map((member) => reduceMember(member, rest));
  return { kind: "CYCLE", cycle: { ...cycle, repeatCount, members } };
}
