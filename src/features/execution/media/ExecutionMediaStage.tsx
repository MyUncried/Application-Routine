import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { strings } from "@/shared/i18n";
import { colors } from "@/shared/ui/tokens";

import { canStepMedia, type ExecutionMediaItem } from "./executionMedia";
import { ChevronGlyph, FullscreenGlyph, PlayGlyph } from "./mediaGlyphs";
import { loadExecutionVideo, type ExecutionVideoState } from "./useExecutionVideoPlayer";
import { FadePressable } from "@/shared/ui/Fade";

const t = strings.execution.media;

/**
 * Média courant de l'exercice (CONCEPTION § 5 à 7, § 10 ; D-611 (3) (4) ; D-216), en demi-écran (zone du bas) ou en plein
 * écran :
 * - un seul média, affiché entier, ratio conservé (`contain` : marges admises, jamais de recadrage) — photo par `expo-image`,
 *   vidéo par la vue native `VideoView` d'`expo-video`, sans contrôles natifs ;
 * - flèches gauche / droite : un média par appui, ordre de la galerie, non circulaire, flèche inactive à la borne ;
 * - pagination discrète (position annoncée) ;
 * - vidéo à l'arrêt : bouton Lecture central (demi-écran), qui disparaît dès que la lecture commence (D-216) ;
 * - bouton d'extension (coin bas droit) : ouvre le plein écran en demi-écran, le ferme en plein écran (« Fermer ») ;
 * - plein écran (recette du 02/12/2026, me-plein-ecran a et d) : le média occupe tout l'écran, ratio conservé ; Fermer et la
 *   pagination restent au-dessus de la barre média (`chromeBottom`). Toucher la vidéo la met en pause ou la relance (me-plein-ecran
 *   h, Hermann : « appuyer sur la vidéo devrait l'arrêter, appuyer de nouveau devrait la relancer ») ;
 * - analyse d'image d'iOS désactivée sur la vidéo (`allowsVideoFrameAnalysis`, « Texte en direct ») : son bouton, en bas à
 *   droite de la vidéo à l'arrêt, n'est pas une commande KODJO (me-plein-ecran f) ;
 * - média illisible : état d'erreur discret à sa place ; flèches et pagination restent disponibles (§ 10).
 */
export function ExecutionMediaStage({
  item,
  index,
  count,
  video,
  attachVideo,
  variant,
  onStep,
  onPlay,
  onTogglePlay,
  onFullscreen,
  chromeBottom = 0,
  testID,
}: {
  readonly item: ExecutionMediaItem;
  readonly index: number;
  readonly count: number;
  readonly video: ExecutionVideoState;
  /** Vue vidéo branchée sur le lecteur : une seule vue à la fois (le demi-écran la cède au plein écran, D-627). */
  readonly attachVideo: boolean;
  readonly variant: "half" | "full";
  readonly onStep: (delta: -1 | 1) => void;
  readonly onPlay: () => void;
  /** Plein écran : toucher la vidéo met en pause ou relance. */
  readonly onTogglePlay?: () => void;
  /** Absent : pas de bouton d'extension. */
  readonly onFullscreen?: () => void;
  /** Plein écran : hauteur occupée en bas par la barre média superposée (Fermer et pagination restent au-dessus). */
  readonly chromeBottom?: number;
  readonly testID: string;
}) {
  const label = item.kind === "VIDEO" ? t.video(index + 1, count) : t.photo(index + 1, count);
  const full = variant === "full";
  return (
    <View style={full ? styles.fullStage : styles.halfStage} testID={testID}>
      <View style={full ? styles.fullFrame : styles.halfFrame} testID={`${testID}-frame`}>
        {item.kind === "PHOTO" ? (
          <PhotoContent key={item.key} uri={item.uri} label={label} testID={`${testID}-photo`} />
        ) : (
          <VideoContent video={video} attach={attachVideo} label={label} testID={`${testID}-video`} />
        )}
        {item.kind === "VIDEO" && full && onTogglePlay !== undefined && !video.failed && video.player !== null ? (
          // Toucher la vidéo : Lecture/Pause (même action que la barre média, qui porte le libellé accessible).
          <FadePressable onPress={onTogglePlay} accessible={false} style={StyleSheet.absoluteFill} testID={`${testID}-toggle`} />
        ) : null}
        {item.kind === "VIDEO" && !full && !video.failed && video.player !== null && !video.playing ? (
          <FadePressable
            onPress={onPlay}
            accessibilityRole="button"
            accessibilityLabel={t.play}
            style={styles.playCenter}
            testID={`${testID}-play`}
          >
            <View style={styles.playCircle}>
              <PlayGlyph color={colors.background} size={22} />
            </View>
          </FadePressable>
        ) : null}
        <StepArrow direction={-1} enabled={canStepMedia(index, -1, count)} onPress={() => onStep(-1)} testID={`${testID}-previous`} />
        <StepArrow direction={1} enabled={canStepMedia(index, 1, count)} onPress={() => onStep(1)} testID={`${testID}-next`} />
        {onFullscreen !== undefined ? (
          <Pressable
            onPress={onFullscreen}
            accessibilityRole="button"
            accessibilityLabel={full ? t.close : t.expand}
            hitSlop={8}
            style={[styles.cornerButton, styles.extend, full ? { bottom: chromeBottom + EDGE } : null]}
            testID={full ? `${testID}-close` : `${testID}-expand`}
          >
            <FullscreenGlyph mode={full ? "collapse" : "expand"} color={colors.textPrimary} />
          </Pressable>
        ) : null}
        {!full ? <Pagination index={index} count={count} testID={`${testID}-pagination`} /> : null}
      </View>
      {full ? <Pagination index={index} count={count} bottom={chromeBottom + EDGE + (CIRCLE - DOT) / 2} testID={`${testID}-pagination`} /> : null}
    </View>
  );
}

function PhotoContent({ uri, label, testID }: { uri: string; label: string; testID: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Unavailable testID={`${testID}-unavailable`} />;
  return (
    <Image
      source={{ uri }}
      style={StyleSheet.absoluteFill}
      contentFit="contain"
      accessible
      accessibilityLabel={label}
      onError={() => setFailed(true)}
      testID={testID}
    />
  );
}

function VideoContent({ video, attach, label, testID }: { video: ExecutionVideoState; attach: boolean; label: string; testID: string }) {
  const module = loadExecutionVideo();
  if (video.failed || module === null) return <Unavailable testID={`${testID}-unavailable`} />;
  if (video.player === null || !attach) return <View style={StyleSheet.absoluteFill} accessible accessibilityLabel={label} testID={`${testID}-detached`} />;
  const { VideoView } = module;
  return (
    <VideoView
      player={video.player}
      nativeControls={false}
      contentFit="contain"
      allowsPictureInPicture={false}
      // Recette du 02/12/2026 (me-plein-ecran f) : pas de « Texte en direct » d'iOS sur la vidéo (vrai par défaut, iOS 16+).
      allowsVideoFrameAnalysis={false}
      fullscreenOptions={{ enable: false }}
      style={StyleSheet.absoluteFill}
      accessible
      accessibilityLabel={label}
      testID={testID}
    />
  );
}

/** Média illisible ou absent (CONCEPTION § 10) : état d'erreur discret à la place du média, jamais masqué. */
function Unavailable({ testID }: { testID: string }) {
  return (
    <View style={styles.unavailable} testID={testID}>
      <Text style={styles.unavailableText} accessibilityRole="text">
        {t.unavailable}
      </Text>
    </View>
  );
}

function StepArrow({ direction, enabled, onPress, testID }: { direction: -1 | 1; enabled: boolean; onPress: () => void; testID: string }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!enabled}
      accessibilityRole="button"
      accessibilityLabel={direction < 0 ? t.previous : t.next}
      accessibilityState={{ disabled: !enabled }}
      hitSlop={8}
      style={[styles.arrow, direction < 0 ? styles.arrowLeft : styles.arrowRight, enabled ? null : styles.inactive]}
      testID={testID}
    >
      <View style={styles.circle}>
        <ChevronGlyph direction={direction < 0 ? "left" : "right"} color={colors.textPrimary} />
      </View>
    </Pressable>
  );
}

function Pagination({ index, count, bottom, testID }: { index: number; count: number; bottom?: number; testID: string }) {
  return (
    <View style={[styles.pagination, bottom === undefined ? null : { bottom }]} accessible accessibilityLabel={t.position(index + 1, count)} testID={testID}>
      {Array.from({ length: count }, (_, rank) => (
        <View key={rank} style={[styles.dot, rank === index ? styles.dotActive : null]} testID={rank === index ? `${testID}-active` : undefined} />
      ))}
    </View>
  );
}

// Valeurs lues dans Figma (`4997:6113`, `5009:6069`) ; action circulaire d'exécution 32 × 32 (DSF-V2 lot 3 : fond #FDFDFE,
// liseré blanc, ombre rgba(26,26,38,0.08) rayon 10, décalage 0,2). Jugement visuel : Hermann, en direct.
const CIRCLE = 32;
const DOT = 6;
const EDGE = 8;
const styles = StyleSheet.create({
  halfStage: { flex: 1 },
  // Recette du 02/12/2026 (me-glisse c) : le cadre du média remplit la zone du bas, découpée à ses coins arrondis par la zone
  // (`ExecutionMediaZone`). [Rayon 16 dans les marges de la zone — remplacé.]
  halfFrame: { flex: 1, overflow: "hidden", backgroundColor: "#E8ECFB" },
  // Recette du 02/12/2026 (me-plein-ecran a et d) : média sur tout l'écran, cadre flottant et barre média superposés.
  // [Média entre le cadre et la barre (marges de 12) — remplacé.]
  fullStage: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  fullFrame: { flex: 1, overflow: "hidden" },
  playCenter: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  playCircle: { width: 52, height: 52, borderRadius: 26, backgroundColor: "rgba(20,20,20,0.55)", alignItems: "center", justifyContent: "center", paddingLeft: 3 },
  arrow: { position: "absolute", top: "50%", marginTop: -CIRCLE / 2 },
  arrowLeft: { left: 8 },
  arrowRight: { right: 8 },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    backgroundColor: "#FDFDFE",
    borderWidth: 1,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#1A1A26",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  inactive: { opacity: 0.35 },
  cornerButton: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: 8,
    backgroundColor: "#FDFDFE",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#1A1A26",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  extend: { position: "absolute", right: EDGE, bottom: EDGE },
  pagination: { position: "absolute", bottom: EDGE, left: 0, right: 0, flexDirection: "row", justifyContent: "center", gap: 6 },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: "rgba(255,255,255,0.5)" },
  dotActive: { backgroundColor: "#FFFFFF" },
  unavailable: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center", paddingHorizontal: 48 },
  unavailableText: { fontSize: 14, color: colors.textSecondary, textAlign: "center" },
});
