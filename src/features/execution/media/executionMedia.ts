import type { LeafSpec } from "@/domain/execution/plan";
import { structureExercises } from "@/domain/sessions/structure";
import type { SessionSnapshot } from "@/domain/sessions/sessionSnapshot";

/**
 * Média de l'écran d'exécution d'un exercice (D-203, D-216, D-611, D-627 ; `docs/CONCEPTION-EXECUTION-MEDIA.md`) — partie
 * pure : médias de l'exercice tirés de l'instantané figé au lancement, exercice courant, navigation bornée dans la galerie et
 * mémoire de séance (vue de la séance, média courant par exercice). Aucun React, aucun module natif.
 */

export type ExecutionMediaKind = "PHOTO" | "VIDEO";

export type ExecutionMediaItem = {
  /** Identité stable du média dans la galerie de l'exercice (asset). */
  readonly key: string;
  /** URI d'AFFICHAGE (URI interne résolue). */
  readonly uri: string;
  readonly kind: ExecutionMediaKind;
};

/** Vue affichée par la zone du bas (D-611 (1)) : informations ou média. */
export type ZoneView = "INFO" | "MEDIA";

/**
 * Médias de l'exercice, dans l'ordre exact de sa galerie (CONCEPTION § 5 : position de l'instantané, sans réordonnancement par
 * type). Lus dans l'instantané (jamais dans la Séance courante). Type inconnu : vidéo si le type MIME l'indique, sinon photo
 * (même règle que `MediaPreview`) ; un fichier illisible tombe alors en « média indisponible » (§ 10).
 */
export function exerciseMediaOf(
  snapshot: SessionSnapshot | null,
  exerciseId: string | null,
  resolveUri: (uri: string) => string = (uri) => uri,
): readonly ExecutionMediaItem[] {
  if (snapshot === null || exerciseId === null) return [];
  const exercise = structureExercises(snapshot.structure).find((item) => item.id === exerciseId);
  const media = exercise?.exercise?.media ?? [];
  return [...media]
    .map((item, index) => ({ item, index }))
    .sort((a, b) => a.item.position - b.item.position || a.index - b.index)
    .map(({ item, index }) => {
      const { kind, mimeType, uri, id } = item.asset;
      const isVideo = kind != null ? kind === "VIDEO" : typeof mimeType === "string" && mimeType.toLowerCase().startsWith("video/");
      return { key: `${id}#${index}`, uri: resolveUri(uri), kind: isVideo ? "VIDEO" : "PHOTO" } as const;
    });
}

/** Phases qui appartiennent encore à l'exercice : la Série, la pause entre Séries et la pause entre les côtés. */
const EXERCISE_PHASES: ReadonlySet<LeafSpec["kind"]> = new Set(["ACTIVITY", "SERIES_PAUSE", "SIDE_RECOVERY"]);

/**
 * Exercice dont le média peut être consulté, ou `null`. L'exercice « se termine » (CONCEPTION § 9) quand l'étape courante ne
 * lui appartient plus : autre exercice, récupération après l'exercice, repos de fenêtre ou de bloc, Point d'arrêt, compte à
 * rebours, fin. Interprétation technique de « fin de l'Exercice », consignée au rapport de mission.
 */
export function mediaExerciseIdOf(spec: Pick<LeafSpec, "kind" | "exerciseId"> | null | undefined): string | null {
  if (spec == null || spec.exerciseId === undefined || !EXERCISE_PHASES.has(spec.kind)) return null;
  return spec.exerciseId;
}

/** Média voisin : un média par appui, non circulaire (D-611 (3)). À la borne, l'index reste inchangé. */
export function stepMediaIndex(index: number, delta: -1 | 1, count: number): number {
  if (count <= 0) return 0;
  return Math.min(count - 1, Math.max(0, index + delta));
}

export function canStepMedia(index: number, delta: -1 | 1, count: number): boolean {
  return delta < 0 ? index > 0 && count > 0 : index < count - 1;
}

export type ExerciseMediaMemory = { readonly view: ZoneView; readonly index: number };

/** État initial (CONCEPTION § 4) : vue Informations, premier média. */
export const INITIAL_MEDIA_MEMORY: ExerciseMediaMemory = { view: "INFO", index: 0 };

/** Mémoire bornée au nombre de médias : sans média, toujours Informations. */
export function boundedMemory(memory: ExerciseMediaMemory, count: number): ExerciseMediaMemory {
  if (count <= 0) return INITIAL_MEDIA_MEMORY;
  const index = Math.min(count - 1, Math.max(0, memory.index));
  return index === memory.index ? memory : { ...memory, index };
}

/**
 * Mémoire de la séance courante (CONCEPTION § 4, § 11) : vue de la SÉANCE et média courant de chaque exercice déjà affiché,
 * pour l'Exécution en cours seulement. Une autre Exécution repart de zéro (vue Informations) ; rien n'est persisté.
 *
 * Remarque c) de la recette du 02/12/2026 (Hermann : « lorsqu'on sélectionne le mode photo pour un exercice d'une séance, les
 * exercices suivants doivent se dérouler avec le mode photo aussi. Et inversement avec le mode information. ») : la vue choisie
 * (Informations / Média) est celle de la séance ; elle s'applique aux exercices suivants qui ont un média ; un exercice sans
 * média reste sur les informations (zone sans média) ; l'index du média reste mémorisé par exercice. [Vue mémorisée par
 * exercice — remplacé le 03/12/2026.]
 */
export class MediaSessionMemory {
  private executionId: string | null = null;
  private view: ZoneView = INITIAL_MEDIA_MEMORY.view;
  private readonly indexByExercise = new Map<string, number>();

  private bind(executionId: string): void {
    if (this.executionId === executionId) return;
    this.executionId = executionId;
    this.view = INITIAL_MEDIA_MEMORY.view;
    this.indexByExercise.clear();
  }

  read(executionId: string, exerciseId: string): ExerciseMediaMemory {
    this.bind(executionId);
    return { view: this.view, index: this.indexByExercise.get(exerciseId) ?? INITIAL_MEDIA_MEMORY.index };
  }

  write(executionId: string, exerciseId: string, memory: ExerciseMediaMemory): void {
    this.bind(executionId);
    this.view = memory.view;
    this.indexByExercise.set(exerciseId, memory.index);
  }
}

/** Mémoire unique de l'application (une seule Exécution à la fois). */
export const mediaSessionMemory = new MediaSessionMemory();
