import { seriesRowsOf, type ExecutionMode, type SeriesRow } from "@/domain/activities/ExecutionParameters";
import type { MediaView } from "@/domain/media/MediaAsset";
import type { Activity } from "@/domain/sessions/Session";
import { circuitMemberViews } from "@/domain/sessions/nestedFormats";
import type { SessionStructure, StructureCircuit } from "@/domain/sessions/structure";
import { firstMediaPreviewSource } from "@/features/activities/MediaPreview";

/**
 * Volume prévu de chaque exercice d'une séance (D-692, 13/12/2026, essai ; spec `_bmad-output/programmes-vues-descriptives/`, choix 5).
 * Fonctions pures.
 *
 * - Un exercice = un Mouvement (copies comprises) dans une unité : répétitions, durée (secondes) ou distance (micromètres). Le même
 *   Mouvement prescrit dans deux unités fait deux exercices.
 * - Somme des cibles chiffrées de ses séries ; Circuit en Tours : × compte ; Circuit de Séries : série i au passage i ; Cycle : × compte ;
 *   Format posé dans un Circuit : joué à chaque passage.
 * - Série « à l'échec » ou non renseignée, AMRAP et Death by (tours indéterminés ou progressifs) : volume minimal (`partial`).
 */

export type VolumeUnit = "REPETITIONS" | "DURATION" | "DISTANCE";

export type ExercisePhoto = { readonly uri: string; readonly isVideo: boolean; readonly view: MediaView | null };

export type ExerciseVolume = {
  /** Mouvement et unité : identité de la ligne. */
  readonly key: string;
  /** Mouvement de l'exercice (fiche ouverte au toucher de la photo, Hermann, 13/12/2026) ; null pour une occurrence sans Mouvement. */
  readonly movementId: string | null;
  readonly name: string;
  readonly photo: ExercisePhoto | null;
  readonly unit: VolumeUnit;
  /** Répétitions, secondes ou micromètres. */
  readonly amount: number;
  /** Au moins une part non chiffrée : le volume est un minimum (« ≥ »). */
  readonly partial: boolean;
  /** Distance : unité de l'exercice (système métrique ou impérial). */
  readonly distanceUnit?: string;
};

const UNIT_OF: Readonly<Record<ExecutionMode, VolumeUnit>> = { REPETITIONS: "REPETITIONS", DURATION: "DURATION", DISTANCE: "DISTANCE" };

const movementKeyOf = (exercise: Activity) => exercise.sourceMovementId ?? `occurrence:${exercise.id}`;

/** Somme des cibles chiffrées de `rows` ; `partial` si une cible ne l'est pas. */
function sumRows(rows: readonly SeriesRow[]): { readonly amount: number; readonly partial: boolean } {
  let amount = 0;
  let partial = false;
  for (const row of rows) {
    if (row.target.kind === "NUMBER") amount += row.target.value;
    else partial = true;
  }
  return { amount, partial };
}

type Accumulator = Map<string, { movementId: string | null; name: string; photo: ExercisePhoto | null; unit: VolumeUnit; amount: number; partial: boolean; distanceUnit?: string }>;

function add(acc: Accumulator, exercise: Activity, rows: readonly SeriesRow[], multiplier: number, uncertain: boolean): void {
  if (exercise.type === "RECOVERY") return;
  const mode = exercise.executionParameters?.mode;
  if (mode === undefined || mode === null) return;
  const unit = UNIT_OF[mode];
  const key = `${movementKeyOf(exercise)}|${unit}`;
  const { amount, partial } = sumRows(rows);
  const known = acc.get(key);
  if (known !== undefined) {
    known.amount += amount * multiplier;
    known.partial = known.partial || partial || uncertain;
    return;
  }
  const first = exercise.media?.[0];
  const source = firstMediaPreviewSource(exercise.media);
  acc.set(key, {
    movementId: exercise.sourceMovementId ?? null,
    name: exercise.name,
    photo: first !== undefined && source !== null ? { uri: source.uri, isVideo: source.isVideo, view: first.asset.view ?? null } : null,
    unit,
    amount: amount * multiplier,
    partial: partial || uncertain,
    ...(unit === "DISTANCE" ? { distanceUnit: exercise.executionParameters.distance?.unit ?? "m" } : {}),
  });
}

/** Lignes jouées par un exercice de Circuit de Séries : la série i au passage i (la dernière se répète si elles manquent). */
function passageRows(rows: readonly SeriesRow[], passages: number): readonly SeriesRow[] {
  if (rows.length === 0) return rows;
  return Array.from({ length: passages }, (_, index) => rows[Math.min(index, rows.length - 1)]!);
}

function circuit(acc: Accumulator, value: StructureCircuit<Activity>, multiplier: number): void {
  const format = value.format?.key ?? null;
  const uncertain = format === "AMRAP" || format === "DEATH_BY";
  for (const member of circuitMemberViews(value)) {
    if (member.kind === "FORMAT") {
      // D-631 : un Format posé dans le Circuit est joué à chaque passage du Circuit.
      circuit(acc, member.format, multiplier * value.repeatCount);
      continue;
    }
    const exercise = member.exercise;
    if (exercise.type === "RECOVERY" || exercise.executionParameters === undefined) continue;
    const rows = seriesRowsOf(exercise.executionParameters);
    const progressive = exercise.format?.key === "DEATH_BY" || exercise.format?.key === "AMRAP";
    if (value.nature === "SERIES") add(acc, exercise, passageRows(rows, value.repeatCount), multiplier, uncertain || progressive);
    else add(acc, exercise, rows, multiplier * value.repeatCount, uncertain || progressive);
  }
}

function single(acc: Accumulator, exercise: Activity, multiplier: number): void {
  if (exercise.type === "RECOVERY" || exercise.executionParameters === undefined) return;
  const progressive = exercise.format?.key === "DEATH_BY" || exercise.format?.key === "AMRAP";
  add(acc, exercise, seriesRowsOf(exercise.executionParameters), multiplier, progressive);
}

/** Volumes prévus des exercices d'une séance, dans l'ordre de la composition. */
export function sessionExerciseVolumes(structure: Pick<SessionStructure<Activity>, "elements">): readonly ExerciseVolume[] {
  const acc: Accumulator = new Map();
  for (const element of structure.elements) {
    if (element.kind === "EXERCISE") single(acc, element.exercise, 1);
    else if (element.kind === "CIRCUIT") circuit(acc, element.circuit, 1);
    else
      for (const member of element.cycle.members) {
        if (member.kind === "EXERCISE") single(acc, member.exercise, element.cycle.repeatCount);
        else circuit(acc, member.circuit, element.cycle.repeatCount);
      }
  }
  return [...acc.entries()].map(([key, value]) => ({ key, ...value }));
}
