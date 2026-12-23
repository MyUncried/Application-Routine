import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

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
 * - Avec média : les marges intérieures de la zone ne s'appliquent qu'aux informations ; le média occupe tout le cadre gris,
 *   coins arrondis de la zone compris (recette du 02/12/2026, me-glisse c, Hermann : « L'image doit prendre au maximum la
 *   surface du cadre gris, alors que là il y a une marge en haut et en bas. ») ; il reste entier, ratio conservé (D-203).
 *   [Média dans les marges intérieures de la zone — remplacé le 03/12/2026.]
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
  const { frame, inner } = splitPadding(style);
  return (
    <SwipeBetweenViews
      style={[frame, styles.clip]}
      showing={media.showsMedia ? 1 : 0}
      onSwitch={media.switchView}
      switchLabel={media.showsMedia ? t.showInfo : t.showMedia}
      first={
        <View style={[inner, styles.info]} testID="execution-zone-info">
          {children}
        </View>
      }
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

const PADDING_KEYS = [
  "padding",
  "paddingTop",
  "paddingBottom",
  "paddingLeft",
  "paddingRight",
  "paddingHorizontal",
  "paddingVertical",
  "paddingStart",
  "paddingEnd",
] as const;

/** Style de la zone sans ses marges intérieures (`frame`), et ces marges seules (`inner`), portées par les informations. */
function splitPadding(style: StyleProp<ViewStyle>): { frame: ViewStyle; inner: ViewStyle } {
  const frame: Record<string, unknown> = { ...(StyleSheet.flatten(style) ?? {}) };
  const inner: Record<string, unknown> = {};
  for (const key of PADDING_KEYS) {
    if (frame[key] !== undefined) inner[key] = frame[key];
    delete frame[key];
  }
  return { frame: frame as ViewStyle, inner: inner as ViewStyle };
}

const styles = StyleSheet.create({
  // Le média est découpé aux coins arrondis de la zone.
  clip: { overflow: "hidden" },
  info: { flexShrink: 1 },
});
