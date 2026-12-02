import { useEffect, useState, type ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";

import { strings } from "@/shared/i18n";

import { ExecutionMediaStage } from "./ExecutionMediaStage";
import {
  boundedMemory,
  INITIAL_MEDIA_MEMORY,
  mediaSessionMemory,
  stepMediaIndex,
  type ExecutionMediaItem,
  type ExerciseMediaMemory,
} from "./executionMedia";
import { SwipeBetweenViews } from "./SwipeBetweenViews";
import { useExecutionVideoPlayer } from "./useExecutionVideoPlayer";

const t = strings.execution.media;

/**
 * Zone du bas de l'écran d'exécution d'un exercice, à deux vues (D-611 (1)) : informations (contenu existant de la zone,
 * rendu tel quel) ↔ média de l'exercice, permutées par glissé horizontal (`SwipeBetweenViews`), sans bouton (D-611 (2)).
 *
 * - Sans média (ou hors d'un exercice) : la zone est rendue EXACTEMENT comme avant (même vue, même contenu, aucun geste).
 * - Vue et média courant mémorisés par exercice pendant l'Exécution courante (`mediaSessionMemory`, CONCEPTION § 4) ;
 *   nouvelle Exécution : vue Informations.
 * - Vidéo : jamais de lecture automatique ; retour aux informations ⇒ pause ; changement de média ou d'exercice ⇒ lecteur
 *   précédent arrêté et libéré, le média atteint ne démarre pas (CONCEPTION § 6). La consultation ne touche jamais au moteur.
 */
export function ExecutionMediaZone({
  executionId,
  exerciseId,
  media,
  style,
  children,
}: {
  /** Exécution en cours (borne la mémoire à la séance). */
  readonly executionId: string | null;
  /** Exercice dont le média peut être consulté (`mediaExerciseIdOf`), ou `null`. */
  readonly exerciseId: string | null;
  /** Médias de l'exercice, dans l'ordre de sa galerie. */
  readonly media: readonly ExecutionMediaItem[];
  /** Style de la zone du bas (inchangé). */
  readonly style: StyleProp<ViewStyle>;
  /** Vue des informations : contenu existant de la zone du bas. */
  readonly children: ReactNode;
}) {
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

  // Vidéo : lecteur créé dès que la vue Média a été montrée pendant ce passage sur l'exercice, conservé au retour aux
  // informations (« un retour immédiat sur la face Média […] permet de reprendre la lecture », CONCEPTION § 6).
  const [visited, setVisited] = useState<string | null>(null);
  const visitKey = memoryKey === null ? null : `${memoryKey}\u0000${current.index}`;
  const shown = current.view === "MEDIA";
  if (shown && visitKey !== null && visited !== visitKey) setVisited(visitKey);
  const item = active ? media[current.index] : undefined;
  const videoSource = item !== undefined && item.kind === "VIDEO" && (shown || visited === visitKey) ? item : null;
  const video = useExecutionVideoPlayer(videoSource);

  // Retour aux informations pendant la lecture : pause (jamais de reprise automatique).
  useEffect(() => {
    if (!shown && video.player !== null) {
      try {
        video.player.pause();
      } catch {
        // Lecteur libéré : rien à faire.
      }
    }
  }, [shown, video.player]);

  if (!active || item === undefined || executionId === null || exerciseId === null) {
    return <View style={style}>{children}</View>;
  }

  const remember = (next: ExerciseMediaMemory) => {
    mediaSessionMemory.write(executionId, exerciseId, next);
    setMemory({ key: memoryKey, value: next });
  };
  const play = () => {
    try {
      video.player?.play();
    } catch {
      // Lecteur libéré entre-temps : sans effet.
    }
  };

  return (
    <SwipeBetweenViews
      style={style}
      showing={shown ? 1 : 0}
      onSwitch={() => remember({ ...current, view: shown ? "INFO" : "MEDIA" })}
      switchLabel={shown ? t.showInfo : t.showMedia}
      first={children}
      second={
        <ExecutionMediaStage
          item={item}
          index={current.index}
          count={count}
          video={video}
          attachVideo
          variant="half"
          onStep={(delta) => remember({ ...current, index: stepMediaIndex(current.index, delta, count) })}
          onPlay={play}
          testID="execution-media"
        />
      }
      testID="execution-zone"
    />
  );
}
