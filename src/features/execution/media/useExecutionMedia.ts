import { useEffect, useState } from "react";

import {
  boundedMemory,
  INITIAL_MEDIA_MEMORY,
  mediaSessionMemory,
  stepMediaIndex,
  type ExecutionMediaItem,
  type ExerciseMediaMemory,
} from "./executionMedia";
import { startVideoPlayback, useExecutionVideoPlayer, type ExecutionVideoState } from "./useExecutionVideoPlayer";

/**
 * État de consultation du média de l'exercice courant (CONCEPTION § 4 à 9, § 11 ; D-611 ; D-627), partagé par la zone du bas
 * (`ExecutionMediaZone`) et le plein écran (`ExecutionMediaFullscreen`) :
 * - vue (Informations / Média) de la séance et média courant de chaque exercice, mémorisés pendant l'Exécution courante
 *   (remarque c de la recette du 02/12/2026 : la vue s'applique aux exercices suivants) ;
 * - lecteur vidéo du média courant, le même pour le demi-écran et le plein écran (D-627) ;
 * - plein écran ouvert seulement par le bouton d'extension, rattaché à l'exercice : il se ferme de lui-même quand l'exercice
 *   se termine (CONCEPTION § 9), sans rien demander au moteur.
 * Aucune action ne touche au moteur d'Exécution.
 */
export type ExecutionMediaController = {
  /** L'exercice courant a au moins un média consultable. */
  readonly active: boolean;
  readonly item: ExecutionMediaItem | null;
  readonly index: number;
  readonly count: number;
  readonly showsMedia: boolean;
  readonly fullscreen: boolean;
  readonly video: ExecutionVideoState;
  readonly switchView: () => void;
  readonly step: (delta: -1 | 1) => void;
  readonly play: () => void;
  readonly togglePlay: () => void;
  readonly openFullscreen: () => void;
  readonly closeFullscreen: () => void;
};

export function useExecutionMedia({
  executionId,
  exerciseId,
  media,
}: {
  readonly executionId: string | null;
  readonly exerciseId: string | null;
  readonly media: readonly ExecutionMediaItem[];
}): ExecutionMediaController {
  const count = media.length;
  const active = executionId !== null && exerciseId !== null && count > 0;
  const memoryKey = active ? `${executionId}\u0000${exerciseId}` : null;

  // Mémoire de l'exercice affiché, relue à chaque changement d'exercice (ou d'Exécution).
  const [memory, setMemory] = useState<{ readonly key: string | null; readonly value: ExerciseMediaMemory }>(() => ({
    key: memoryKey,
    value: active ? boundedMemory(mediaSessionMemory.read(executionId, exerciseId), count) : INITIAL_MEDIA_MEMORY,
  }));
  const current =
    memory.key === memoryKey
      ? boundedMemory(memory.value, count)
      : active
        ? boundedMemory(mediaSessionMemory.read(executionId, exerciseId), count)
        : INITIAL_MEDIA_MEMORY;
  if (memory.key !== memoryKey) setMemory({ key: memoryKey, value: current });

  // Plein écran rattaché à l'exercice : un autre exercice (ou aucun) le ferme (CONCEPTION § 9).
  const [fullscreenKey, setFullscreenKey] = useState<string | null>(null);
  // Fermé pour de bon : revenir plus tard sur l'exercice ne le rouvre pas.
  if (fullscreenKey !== null && fullscreenKey !== memoryKey) setFullscreenKey(null);
  const fullscreen = memoryKey !== null && fullscreenKey === memoryKey && current.view === "MEDIA";

  // Vidéo : lecteur créé dès que la vue Média a été montrée pendant ce passage sur l'exercice, conservé au retour aux
  // informations (« un retour immédiat sur la face Média […] permet de reprendre la lecture », CONCEPTION § 6).
  const [visited, setVisited] = useState<string | null>(null);
  const visitKey = memoryKey === null ? null : `${memoryKey}\u0000${current.index}`;
  const showsMedia = active && current.view === "MEDIA";
  if (showsMedia && visitKey !== null && visited !== visitKey) setVisited(visitKey);
  const item = active ? (media[current.index] ?? null) : null;
  const videoSource = item !== null && item.kind === "VIDEO" && (showsMedia || visited === visitKey) ? item : null;
  const video = useExecutionVideoPlayer(videoSource);

  // Retour aux informations pendant la lecture : pause (jamais de reprise automatique).
  useEffect(() => {
    if (!showsMedia && video.player !== null) {
      try {
        video.player.pause();
      } catch {
        // Lecteur libéré : rien à faire.
      }
    }
  }, [showsMedia, video.player]);

  const remember = (next: ExerciseMediaMemory) => {
    if (executionId === null || exerciseId === null || !active) return;
    mediaSessionMemory.write(executionId, exerciseId, next);
    setMemory({ key: memoryKey, value: next });
  };
  const command = (run: () => void) => {
    try {
      run();
    } catch {
      // Lecteur libéré entre-temps : sans effet.
    }
  };
  return {
    active,
    item,
    index: current.index,
    count,
    showsMedia,
    fullscreen,
    video,
    switchView: () => {
      if (current.view === "MEDIA") setFullscreenKey(null);
      remember({ ...current, view: current.view === "MEDIA" ? "INFO" : "MEDIA" });
    },
    step: (delta) => remember({ ...current, index: stepMediaIndex(current.index, delta, count) }),
    // Recette du 02/12/2026 (me-plein-ecran i) : au bout de la vidéo, Lecture repart du début (`startVideoPlayback`).
    play: () => command(() => startVideoPlayback(video)),
    togglePlay: () => command(() => (video.playing ? video.player?.pause() : startVideoPlayback(video))),
    // D-627 : ouvrir ou fermer le plein écran ne lance ni n'arrête jamais la lecture.
    openFullscreen: () => {
      if (showsMedia) setFullscreenKey(memoryKey);
    },
    closeFullscreen: () => setFullscreenKey(null),
  };
}
