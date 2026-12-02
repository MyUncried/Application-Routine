import type { VideoPlayer } from "expo-video";
import { useEffect, useState, type ReactNode } from "react";
import { Pressable, StatusBar, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { strings } from "@/shared/i18n";
import { colors } from "@/shared/ui/tokens";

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
 * Plein écran média de l'Exécution (CONCEPTION § 7 et § 8, D-611 (4), D-627 ; décision 1 de Hermann du 02/12/2026) : écran KODJO
 * plein écran, fond #0A0A0C, qui CONTIENT la vue native `VideoView` du même lecteur que le demi-écran (aucun lecteur ni plein
 * écran réimplémentés), pour pouvoir lui superposer le cadre flottant d'Exécution.
 *
 * - Ouvert seulement par le bouton d'extension ; fermé par « Fermer » (retour à la face Média, même média) ou par la fin de
 *   l'exercice (`useExecutionMedia`).
 * - Vidéo : contrôles limités à Lecture/Pause, barre de progression et Fermer, plus les flèches de changement de média.
 *   L'ouverture et la fermeture ne changent jamais l'état de lecture (D-627).
 * - Cadre flottant (couche distincte de la barre média) : nom, côté · phase, chrono, Série / Tour, commandes d'Exécution et
 *   interrupteurs Son / Voix — les MÊMES commandes que la barre de l'écran (`commands`), qui pilotent le moteur.
 * - Superposé à l'écran d'exécution (pas un `Modal` : les dialogues d'Exécution, eux-mêmes en `Modal`, et les feuilles restent
 *   au-dessus). Orientation : celle de l'application (portrait, `app.json`) ; la rotation demande une évolution de
 *   configuration hors lot (rapport EXEC-MEDIA-IMPLEMENTATION).
 */
export function ExecutionMediaFullscreen({ media, frame, commands }: { media: ExecutionMediaController; frame: FloatingFrameInfo; commands: ReactNode }) {
  const insets = useSafeAreaInsets();
  if (!media.fullscreen || media.item === null) return null;
  const isVideo = media.item.kind === "VIDEO";
  return (
    <View style={styles.screen} accessibilityViewIsModal testID="execution-media-fullscreen">
      <StatusBar barStyle="light-content" animated />
      <View style={[styles.frame, { marginTop: insets.top + 8 }]} testID="execution-floating-frame">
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
          {commands}
        </View>
      </View>
      <ExecutionMediaStage
        item={media.item}
        index={media.index}
        count={media.count}
        video={media.video}
        attachVideo
        variant="full"
        onStep={media.step}
        onPlay={media.play}
        onFullscreen={media.closeFullscreen}
        testID="execution-media-full"
      />
      <View style={[styles.mediaBar, { marginBottom: insets.bottom + 12 }]} testID="execution-media-bar">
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

/** Barre de progression de la vidéo (lecture seule), alimentée par l'événement `timeUpdate` du lecteur natif. */
function VideoProgress({ player }: { player: VideoPlayer }) {
  const [time, setTime] = useState(() => ({ current: player.currentTime, duration: player.duration }));
  useEffect(() => {
    // Cadence de l'événement réglée à la création du lecteur (`useExecutionVideoPlayer`).
    const subscription = player.addListener("timeUpdate", ({ currentTime }) => setTime({ current: currentTime, duration: player.duration }));
    return () => subscription.remove();
  }, [player]);
  const ratio = time.duration > 0 ? Math.min(1, Math.max(0, time.current / time.duration)) : 0;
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
const styles = StyleSheet.create({
  // Au-dessus du voile (1), des commandes (2) et des calques du Point d'arrêt (3) ; sous les feuilles d'Exécution (10).
  screen: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 5, backgroundColor: FULLSCREEN_BACKGROUND },
  frame: { marginHorizontal: 16, borderRadius: 20, backgroundColor: "#F4F4F6", paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  frameRow: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  frameText: { flexShrink: 1 },
  frameValues: { alignItems: "flex-end" },
  frameTitle: { fontFamily: "RobotoCondensed_600SemiBold", fontWeight: "600", fontSize: 18, color: colors.textPrimary },
  frameClock: { fontFamily: "RobotoCondensed_600SemiBold", fontWeight: "600", fontSize: 20, color: colors.textPrimary },
  frameCaption: { fontSize: 13, color: colors.textSecondary },
  // Barre de commandes de l'écran reprise telle quelle, réduite.
  frameCommands: { height: 80, marginVertical: -8, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 30, transform: [{ scale: 0.7 }] },
  mediaBar: { height: 48, marginHorizontal: 16, borderRadius: 24, backgroundColor: "#16161A", flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 14 },
  barButton: { width: 24, height: 24, alignItems: "center", justifyContent: "center" },
  track: { flex: 1, height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.3)", overflow: "hidden" },
  trackFill: { height: 3, backgroundColor: "#FFFFFF" },
});
