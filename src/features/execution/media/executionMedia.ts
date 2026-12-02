import type { SessionSnapshot, SessionSnapshotExercise } from "@/domain/sessions/sessionSnapshot";
import type { MediaAsset } from "@/domain/media/MediaAsset";
import type { StructureCircuit, StructureElement } from "@/domain/sessions/structure";

/**
 * Média de l'exercice pendant l'Exécution — état pur (D-203, D-216, D-611, D-627 ; CONCEPTION-EXECUTION-MEDIA § 3 à 11).
 *
 * - Médias de l'exercice : ceux de son Instantané d'Exercice, dans l'ordre exact de la galerie (`position`), sans
 *   réordonnancement par type (§ 5).
 * - Mémoire de séance (§ 4, § 11) : vue (informations ou média) et index du média courant, par exercice, pour
 *   l'Exécution en cours seulement ; une nouvelle Exécution repart de la vue informations. Rien n'est persisté.
 * - Galerie bornée et non circulaire (§ 5, D-611 (3)) : une flèche change d'un seul média ; à la borne, la flèche
 *   correspondante est inactive.
 */

export type ExecutionMediaItem = {
  /** URI de stockage (relative pour un média interne) ; résolue à l'affichage. */
  readonly uri: string;
  readonly isVideo: boolean;
};

export type ExecutionMediaView = "INFO" | "MEDIA";

export type ExerciseMediaMemory = { readonly view: ExecutionMediaView; readonly index: number };

/** Mémoire d'une Exécution : `executionId` + état par exercice. Une autre Exécution = mémoire vierge. */
export type ExecutionMediaMemory = {
  readonly executionId: string | null;
  readonly byExercise: Readonly<Record<string, ExerciseMediaMemory>>;
};

export const DEFAULT_EXERCISE_MEDIA: ExerciseMediaMemory = { view: "INFO", index: 0 };

export function emptyMediaMemory(executionId: string | null): ExecutionMediaMemory {
  return { executionId, byExercise: {} };
}

/** Mémoire valable pour `executionId` : celle reçue si elle lui appartient, sinon une mémoire vierge (§ 4). */
export function memoryForExecution(memory: ExecutionMediaMemory, executionId: string | null): ExecutionMediaMemory {
  return memory.executionId === executionId ? memory : emptyMediaMemory(executionId);
}

/** État de l'exercice, borné au nombre de médias (vue informations sans média, index dans la galerie). */
export function exerciseMediaOf(memory: ExecutionMediaMemory, exerciseId: string, count: number): ExerciseMediaMemory {
  if (count <= 0) return DEFAULT_EXERCISE_MEDIA;
  const stored = memory.byExercise[exerciseId] ?? DEFAULT_EXERCISE_MEDIA;
  return { view: stored.view, index: clampIndex(stored.index, count) };
}

export function withExerciseMedia(memory: ExecutionMediaMemory, exerciseId: string, next: ExerciseMediaMemory): ExecutionMediaMemory {
  return { ...memory, byExercise: { ...memory.byExercise, [exerciseId]: next } };
}

export function clampIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return Math.min(Math.max(0, Math.trunc(index)), count - 1);
}

/** Flèche : un seul média par appui, sans boucle ; `null` à la borne (flèche inactive). */
export function stepIndex(index: number, delta: -1 | 1, count: number): number | null {
  const next = index + delta;
  return next < 0 || next >= count ? null : next;
}

/** Vue atteinte par un glissé horizontal (gauche ou droite) : permutation infos ↔ média (D-611 (1)). */
export function toggledView(view: ExecutionMediaView): ExecutionMediaView {
  return view === "INFO" ? "MEDIA" : "INFO";
}

/** Distance horizontale minimale d'un glissé, et dominante horizontale exigée (un geste vertical n'est pas un glissé). */
export const SWIPE_MIN_DX = 40;

export function isHorizontalSwipe(dx: number, dy: number): boolean {
  return Math.abs(dx) >= SWIPE_MIN_DX && Math.abs(dx) > Math.abs(dy) * 1.5;
}

function isVideoAsset(asset: Pick<MediaAsset, "kind" | "mimeType">): boolean {
  if (asset.kind !== null && asset.kind !== undefined) return asset.kind === "VIDEO";
  return typeof asset.mimeType === "string" && asset.mimeType.toLowerCase().startsWith("video/");
}

type Exercise = SessionSnapshotExercise;

function circuitExercises(circuit: StructureCircuit<Exercise>): Exercise[] {
  return [...circuit.exercises];
}

function exercisesOf(elements: readonly StructureElement<Exercise>[]): Exercise[] {
  return elements.flatMap((element) =>
    element.kind === "EXERCISE"
      ? [element.exercise]
      : element.kind === "CIRCUIT"
        ? circuitExercises(element.circuit)
        : element.cycle.members.flatMap((member) => (member.kind === "EXERCISE" ? [member.exercise] : circuitExercises(member.circuit))),
  );
}

/**
 * Médias de chaque exercice de l'Instantané, par identifiant d'exercice, dans l'ordre de la galerie. Un exercice sans
 * média n'a pas d'entrée (aucune vue média, § 3).
 */
export function mediaByExercise(snapshot: SessionSnapshot): ReadonlyMap<string, readonly ExecutionMediaItem[]> {
  const map = new Map<string, readonly ExecutionMediaItem[]>();
  for (const exercise of exercisesOf(snapshot.structure.elements)) {
    const media = [...(exercise.exercise?.media ?? [])].sort((a, b) => a.position - b.position);
    if (media.length > 0) map.set(exercise.id, media.map((item) => ({ uri: item.asset.uri, isVideo: isVideoAsset(item.asset) })));
  }
  return map;
}
