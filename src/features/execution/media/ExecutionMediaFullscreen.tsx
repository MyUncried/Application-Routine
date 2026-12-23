import { Host, Slider } from "@expo/ui/swift-ui";
import type { VideoPlayer } from "expo-video";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Platform, Pressable, StatusBar, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Reanimated, { cancelAnimation, ReduceMotion, runOnJS, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { strings } from "@/shared/i18n";
import {
  clampTop,
  FLOATING_DRAG_THRESHOLD,
  FLOATING_FOLLOW_SPRING,
  FLOATING_MOMENTUM_SECONDS,
  FLOATING_SETTLE_SPRING,
  type FloatingBounds,
} from "@/shared/ui/floatingCreatePosition";
import { colors } from "@/shared/ui/tokens";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";

import { ExecutionMediaStage } from "./ExecutionMediaStage";
import { PauseGlyph, PlayGlyph } from "./mediaGlyphs";
import type { ExecutionMediaController } from "./useExecutionMedia";

const t = strings.execution.media;

/** Fond du plein écran média (décision 1 de Hermann du 02/12/2026). */
export const FULLSCREEN_BACKGROUND = "#0A0A0C";

/** Contenu du cadre flottant (CONCEPTION § 8), lu dans l'état courant du moteur par l'écran d'exécution. */
export type FloatingFrameInfo = {
  readonly title: string;
  /** Côté courant et phase, séparés par un point centré (« 1er côté · Contracter ») ; `null` sans l'un ni l'autre. */
  readonly context: string | null;
  readonly clock: string;
  /** « Série 1/3 · Tour 0/3 », Tour seulement s'il existe ; `null` sans compteur. */
  readonly counters: string | null;
};

/**
 * Commandes d'Exécution reprises dans le cadre flottant : les MÊMES éléments que la barre de l'écran. Son (`leading`) et
 * Voix (`trailing`) sont posés aux bords du cadre, les commandes centrales (`center`) restent groupées au milieu.
 */
export type FloatingFrameCommands = {
  readonly leading: ReactNode;
  readonly center: ReactNode;
  readonly trailing: ReactNode;
};

/** Hauteur de la barre média et écarts autour d'elle. */
const MEDIA_BAR_HEIGHT = 48;
const MEDIA_BAR_GAP = 12;
/** Écart du cadre flottant au haut de la zone sûre (place de départ) et à la barre média (butée basse). */
const FRAME_GAP = 8;
/**
 * Recette du 04/12/2026 (Hermann : « le cadre flottant doit être un peu transparent pour deviner la vidéo derrière ») : fond du cadre
 * (`#F4F4F6`) à 80 %, textes et commandes opaques. Valeur d'appréciation, jugée par Hermann en direct. [Fond opaque — remplacé.]
 */
export const FLOATING_FRAME_BACKGROUND = "rgba(244, 244, 246, 0.8)";

/**
 * Plein écran média de l'Exécution (CONCEPTION § 7 et § 8, D-611 (4), D-627 ; décision 1 de Hermann du 02/12/2026) : écran KODJO
 * plein écran, fond #0A0A0C, qui CONTIENT la vue native `VideoView` du même lecteur que le demi-écran (aucun lecteur ni plein
 * écran réimplémentés), pour pouvoir lui superposer le cadre flottant d'Exécution.
 *
 * - Recette du 02/12/2026 (me-plein-ecran a et d, Hermann : « cadre flottant : il n'est pas flottant, mais au dessus du
 *   média » ; « la vidéo n'est pas en plein écran ») : le média occupe tout l'écran (ratio conservé, marges sur le fond
 *   #0A0A0C) ; le cadre flottant et la barre média sont superposés au média. [Cadre, média et barre empilés — remplacé.]
 * - Ouvert seulement par le bouton d'extension ; fermé par « Fermer » (retour à la face Média, même média) ou par la fin de
 *   l'exercice (`useExecutionMedia`).
 * - Vidéo : contrôles limités à Lecture/Pause, barre de progression et Fermer, plus les flèches de changement de média.
 *   L'ouverture et la fermeture ne changent jamais l'état de lecture (D-627). Toucher la vidéo : Lecture/Pause (me-plein-ecran
 *   h). La barre de progression se déplace au doigt (me-plein-ecran g) : curseur natif SwiftUI (`Slider` d'`@expo/ui`) qui
 *   positionne le lecteur (`currentTime`, documentation expo-video SDK 57) ; hors iOS, piste en lecture seule.
 * - Cadre flottant (couche distincte de la barre média) : nom, côté · phase, chrono, Série / Tour, commandes d'Exécution et
 *   interrupteurs Son / Voix — les MÊMES commandes que la barre de l'écran (`commands`), qui pilotent le moteur. Son et Voix
 *   sont posés aux bords du cadre (me-plein-ecran c, Hermann : « les boutons annonce vocale et bip doivent être décalés vers
 *   les bords »). [Cinq commandes groupées au centre — remplacé.]
 * - Superposé à l'écran d'exécution (pas un `Modal` : les dialogues d'Exécution, eux-mêmes en `Modal`, et les feuilles restent
 *   au-dessus). Orientation : celle de l'application (portrait, `app.json`) ; la rotation (D-627 « rotation suivie ») demande
 *   `expo-screen-orientation` et une nouvelle version installée, hors de cette correction (rapport EXEC-MEDIA-RECETTE-LOT39-CORRECTIONS).
 * - Recette du 04/12/2026 (Hermann) : cadre flottant un peu transparent, déplaçable par simple glisser vers le haut et vers le bas,
 *   avec la mécanique du bouton flottant des catalogues (`FloatingCreateButton`, D-594) — voir `FloatingFrameDrag`.
 */
export function ExecutionMediaFullscreen({ media, frame, commands }: { media: ExecutionMediaController; frame: FloatingFrameInfo; commands: FloatingFrameCommands }) {
  const insets = useSafeAreaInsets();
  if (!media.fullscreen || media.item === null) return null;
  const isVideo = media.item.kind === "VIDEO";
  const barBottom = insets.bottom + MEDIA_BAR_GAP;
  return (
    <View style={styles.screen} accessibilityViewIsModal testID="execution-media-fullscreen">
      <StatusBar barStyle="light-content" animated />
      <ExecutionMediaStage
        item={media.item}
        index={media.index}
        count={media.count}
        video={media.video}
        attachVideo
        variant="full"
        onStep={media.step}
        onPlay={media.play}
        onTogglePlay={media.togglePlay}
        onFullscreen={media.closeFullscreen}
        chromeBottom={barBottom + MEDIA_BAR_HEIGHT}
        testID="execution-media-full"
      />
      <FloatingFrameDrag minTop={insets.top + FRAME_GAP} bottomReserve={barBottom + MEDIA_BAR_HEIGHT + FRAME_GAP}>
        <View style={styles.frameRow}>
          <View style={styles.frameText}>
            <Text style={styles.frameTitle} numberOfLines={1} testID="execution-floating-title">
              {frame.title}
            </Text>
            {frame.context !== null ? (
              <Text style={styles.frameCaption} numberOfLines={1} testID="execution-floating-context">
                {frame.context}
              </Text>
            ) : null}
          </View>
          <View style={styles.frameValues}>
            <Text style={styles.frameClock} numberOfLines={1} testID="execution-floating-clock">
              {frame.clock}
            </Text>
            {frame.counters !== null ? (
              <Text style={styles.frameCaption} numberOfLines={1} testID="execution-floating-counters">
                {frame.counters}
              </Text>
            ) : null}
          </View>
        </View>
        <View style={styles.frameCommands} testID="execution-floating-commands">
          <View style={styles.frameEdge} testID="execution-floating-leading">
            {commands.leading}
          </View>
          <View style={styles.frameCenter}>{commands.center}</View>
          <View style={styles.frameEdge} testID="execution-floating-trailing">
            {commands.trailing}
          </View>
        </View>
      </FloatingFrameDrag>
      <View style={[styles.mediaBar, { bottom: barBottom }]} testID="execution-media-bar">
        {isVideo && media.video.player !== null && !media.video.failed ? (
          <>
            <Pressable
              onPress={media.togglePlay}
              accessibilityRole="button"
              accessibilityLabel={media.video.playing ? t.pause : t.play}
              hitSlop={12}
              style={styles.barButton}
              testID={media.video.playing ? "execution-media-full-pause" : "execution-media-full-play"}
            >
              {media.video.playing ? <PauseGlyph color={colors.background} /> : <PlayGlyph color={colors.background} />}
            </Pressable>
            <VideoProgress player={media.video.player} />
          </>
        ) : null}
      </View>
    </View>
  );
}

/**
 * Recette du 04/12/2026 (Hermann : « pouvoir déplacer ce cadre exactement par simple glisser, vers le haut et vers le bas, avec la
 * même fluidité que le bouton flottant déplaçable ») : geste et physique du bouton flottant des catalogues (`FloatingCreateButton`,
 * D-594, constantes de `floatingCreatePosition`), sur l'axe vertical seulement :
 * - saisie dès 10 pt de glissement (`FLOATING_DRAG_THRESHOLD`), sans appui long ; en deçà, les commandes du cadre reçoivent le toucher ;
 * - suivi du doigt par le ressort de suivi (`FLOATING_FOLLOW_SPRING`), sur le fil d'interface (Reanimated) ;
 * - relâchement : hauteur prolongée par l'élan (`FLOATING_MOMENTUM_SECONDS`), bornée entre le haut de la zone sûre et la barre
 *   média (`clampTop`), ressort de pose (`FLOATING_SETTLE_SPRING`) partant de la vitesse du doigt ;
 * - rattrapage en vol ; « Réduire les animations » : pose directe.
 * Place de départ : en haut (comme avant) ; conservée tant que le plein écran reste ouvert.
 */
function FloatingFrameDrag({ minTop, bottomReserve, children }: { readonly minTop: number; readonly bottomReserve: number; readonly children: ReactNode }) {
  // Couche mesurée ; avant la mesure, la fenêtre (la couche couvre l’écran entier), comme le bouton flottant.
  const window = useWindowDimensions();
  const [measuredHeight, setLayerHeight] = useState(0);
  const layerHeight = measuredHeight > 0 ? measuredHeight : window.height;
  const [frameHeight, setFrameHeight] = useState(0);
  // Place de repos choisie par le dernier glisser (`null` : place de départ), ramenée dans les limites courantes, comme le bouton
  // flottant (`FloatingCreateButton` : place de repos tenue par l'état React, valeurs animées parties de cette place).
  const [chosenTop, setChosenTop] = useState<number | null>(null);
  // Butée basse : le cadre entier reste au-dessus de la barre média (hauteur du cadre comptée dès sa mesure).
  const maxTop = layerHeight > 0 ? layerHeight - bottomReserve - frameHeight : minTop;
  const rest = clampTop(chosenTop ?? minTop, { width: 0, minTop, maxTop });
  const y = useSharedValue(rest);
  const startY = useSharedValue(rest);
  const limits = useSharedValue<FloatingBounds>({ width: 0, minTop, maxTop });
  useEffect(() => {
    limits.set({ width: 0, minTop, maxTop });
    // Place enregistrée au relâchement et toujours dans les limites : la pose en cours n'est pas coupée.
    if (chosenTop !== null && Math.abs(rest - chosenTop) < 0.5) return;
    // Aucune place choisie : le cadre reste où il est tant qu'il est dans les limites (mesures successives).
    if (chosenTop === null) {
      const current = y.get();
      if (current >= minTop && current <= Math.max(minTop, maxTop)) return;
    }
    // Cadre ramené dans l'écran (limites changées).
    y.set(rest);
  }, [minTop, maxTop, rest, chosenTop, limits, y]);
  const reduceMotion = useReduceMotion() ? ReduceMotion.Always : ReduceMotion.Never;
  const follow = { ...FLOATING_FOLLOW_SPRING, reduceMotion };
  const settle = { ...FLOATING_SETTLE_SPRING, reduceMotion };
  const pan = Gesture.Pan()
    .withTestId("execution-floating-frame-pan")
    .minDistance(FLOATING_DRAG_THRESHOLD)
    .onBegin(() => {
      cancelAnimation(y);
    })
    .onStart(() => {
      startY.set(y.get());
    })
    .onUpdate((event) => {
      y.set(withSpring(startY.get() + event.translationY, follow));
    })
    .onEnd((event) => {
      const target = clampTop(y.get() + event.velocityY * FLOATING_MOMENTUM_SECONDS, limits.get());
      y.set(withSpring(target, { ...settle, velocity: event.velocityY }));
      runOnJS(setChosenTop)(target);
    });
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return (
    <GestureHandlerRootView
      pointerEvents="box-none"
      style={StyleSheet.absoluteFill}
      onLayout={(event: LayoutChangeEvent) => setLayerHeight(event.nativeEvent.layout.height)}
      testID="execution-floating-layer"
    >
      <GestureDetector gesture={pan}>
        <Reanimated.View
          style={[styles.frame, animatedStyle]}
          onLayout={(event: LayoutChangeEvent) => setFrameHeight(event.nativeEvent.layout.height)}
          testID="execution-floating-frame"
        >
          {children}
        </Reanimated.View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

/**
 * Barre de progression de la vidéo, alimentée par les événements `timeUpdate` et `sourceLoad` du lecteur natif. iOS : curseur
 * natif SwiftUI déplaçable (me-plein-ecran g) ; le lecteur suit le doigt (`currentTime`) et la position du lecteur n'écrase pas
 * le curseur pendant le geste. Hors iOS : piste en lecture seule.
 */
function VideoProgress({ player }: { player: VideoPlayer }) {
  const [time, setTime] = useState(() => ({ current: player.currentTime, duration: player.duration }));
  const editing = useRef(false);
  useEffect(() => {
    // Cadence de l'événement réglée à la création du lecteur (`useExecutionVideoPlayer`).
    const subscriptions = [
      player.addListener("timeUpdate", ({ currentTime }) => {
        if (!editing.current) setTime({ current: currentTime, duration: player.duration });
      }),
      player.addListener("sourceLoad", ({ duration }) => setTime((previous) => ({ ...previous, duration }))),
    ];
    return () => {
      for (const subscription of subscriptions) subscription.remove();
    };
  }, [player]);
  const ratio = time.duration > 0 ? Math.min(1, Math.max(0, time.current / time.duration)) : 0;
  if (Platform.OS === "ios" && time.duration > 0) {
    return (
      <Host style={styles.sliderHost} colorScheme="dark" seedColor="#FFFFFF" testID="execution-media-progress">
        <Slider
          value={Math.min(time.duration, Math.max(0, time.current))}
          min={0}
          max={time.duration}
          onEditingChanged={(isEditing) => {
            editing.current = isEditing;
          }}
          onValueChange={(value) => {
            try {
              player.currentTime = value;
            } catch {
              // Lecteur libéré : rien à faire.
            }
            setTime({ current: value, duration: time.duration });
          }}
        />
      </Host>
    );
  }
  return (
    <View
      style={styles.track}
      accessibilityRole="progressbar"
      accessibilityLabel={t.progress}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}
      testID="execution-media-progress"
    >
      <View style={[styles.trackFill, { width: `${Math.round(ratio * 1000) / 10}%` }]} />
    </View>
  );
}

// Valeurs lues dans Figma (`5009:6069`) ; jugement visuel : Hermann, en direct.
const COMMAND_SCALE = 0.7;
const styles = StyleSheet.create({
  // Au-dessus du voile (1), des commandes (2) et des calques du Point d'arrêt (3) ; sous les feuilles d'Exécution (10).
  screen: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 5, backgroundColor: FULLSCREEN_BACKGROUND },
  // Recette du 04/12/2026 : fond un peu transparent ; position verticale portée par le geste (`FloatingFrameDrag`). [`#F4F4F6` opaque,
  // `top` fixe sous la zone sûre — remplacés.]
  frame: { position: "absolute", top: 0, left: 16, right: 16, borderRadius: 20, backgroundColor: FLOATING_FRAME_BACKGROUND, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  frameRow: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  frameText: { flexShrink: 1 },
  frameValues: { alignItems: "flex-end" },
  frameTitle: { fontFamily: "RobotoCondensed_600SemiBold", fontWeight: "600", fontSize: 18, color: colors.textPrimary },
  frameClock: { fontFamily: "RobotoCondensed_600SemiBold", fontWeight: "600", fontSize: 20, color: colors.textPrimary },
  frameCaption: { fontSize: 13, color: colors.textSecondary },
  // Barre de commandes de l'écran reprise telle quelle, réduite (×0,7) : Son et Voix aux bords, le reste groupé au centre.
  frameCommands: { height: 80, marginVertical: -8, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  frameEdge: { transform: [{ scale: COMMAND_SCALE }] },
  frameCenter: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 30, transform: [{ scale: COMMAND_SCALE }] },
  mediaBar: {
    position: "absolute",
    left: 16,
    right: 16,
    height: MEDIA_BAR_HEIGHT,
    borderRadius: 24,
    backgroundColor: "#16161A",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 14,
  },
  barButton: { width: 24, height: 24, alignItems: "center", justifyContent: "center" },
  sliderHost: { flex: 1, height: 32 },
  track: { flex: 1, height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.3)", overflow: "hidden" },
  trackFill: { height: 3, backgroundColor: "#FFFFFF" },
});
