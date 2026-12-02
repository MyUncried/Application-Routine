import type { ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";

import { strings } from "@/shared/i18n";

import { ExecutionMediaStage } from "./ExecutionMediaStage";
import { SwipeBetweenViews } from "./SwipeBetweenViews";
import type { ExecutionMediaController } from "./useExecutionMedia";

const t = strings.execution.media;

/**
 * Zone du bas de l'écran d'exécution d'un exercice, à deux vues (D-611 (1)) : informations (contenu existant de la zone,
 * rendu tel quel) ↔ média de l'exercice, permutées par glissé horizontal (`SwipeBetweenViews`), sans bouton (D-611 (2)).
 *
 * - Sans média (ou hors d'un exercice) : la zone est rendue EXACTEMENT comme avant (même vue, même contenu, aucun geste).
 * - État (vue, média courant, lecteur, plein écran) : `useExecutionMedia`. La consultation ne touche jamais au moteur.
 * - Plein écran ouvert : la vue vidéo du demi-écran cède le lecteur à celle du plein écran (une seule vue à la fois, D-627).
 */
export function ExecutionMediaZone({
  media,
  style,
  children,
}: {
  readonly media: ExecutionMediaController;
  /** Style de la zone du bas (inchangé). */
  readonly style: StyleProp<ViewStyle>;
  /** Vue des informations : contenu existant de la zone du bas. */
  readonly children: ReactNode;
}) {
  if (!media.active || media.item === null) {
    return <View style={style}>{children}</View>;
  }
  return (
    <SwipeBetweenViews
      style={style}
      showing={media.showsMedia ? 1 : 0}
      onSwitch={media.switchView}
      switchLabel={media.showsMedia ? t.showInfo : t.showMedia}
      first={children}
      second={
        <ExecutionMediaStage
          item={media.item}
          index={media.index}
          count={media.count}
          video={media.video}
          attachVideo={!media.fullscreen}
          variant="half"
          onStep={media.step}
          onPlay={media.play}
          onFullscreen={media.openFullscreen}
          testID="execution-media"
        />
      }
      testID="execution-zone"
    />
  );
}
