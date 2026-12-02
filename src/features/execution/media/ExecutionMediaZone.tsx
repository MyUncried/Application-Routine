import { Image } from "expo-image";
import type { VideoPlayer, VideoView as ExpoVideoView } from "expo-video";
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, View, type GestureResponderEvent, type StyleProp, type ViewStyle } from "react-native";

import { useMediaUriResolver } from "@/features/activities/MediaPreview";
import { isVoiceSpeaking, subscribeVoiceSpeaking } from "@/infrastructure/speech/ExecutionVoice";
import { strings } from "@/shared/i18n";

import {
  exerciseMediaOf,
  isHorizontalSwipe,
  memoryForExecution,
  emptyMediaMemory,
  stepIndex,
  toggledView,
  withExerciseMedia,
  type ExecutionMediaItem,
  type ExecutionMediaMemory,
  type ExerciseMediaMemory,
} from "./executionMedia";

/**
 * Zone du bas de l'Exécution d'un exercice à deux vues, informations et média (D-203, D-216, D-611, D-627 ;
 * CONCEPTION-EXECUTION-MEDIA § 3 à 10 ; Figma `4997:6113`, `5588:4363`, `5009:6069`).
 *
 * - La zone garde ses enfants (informations) en place : la vue média se superpose à toute la zone, sur le même fond.
 *   La permutation ne change aucune dimension, donc ne déplace pas le reste de l'écran (§ 3).
 * - Permutation par glissé horizontal sur la zone, dans les deux sens ; aucun bouton ⇄ (D-611 (1)(2)). Sans média
 *   (ou hors exercice) : informations seules, aucun glissé.
 * - Un média à la fois, dans l'ordre de la galerie ; flèches gauche/droite (un média par appui), inactives à la borne,
 *   galerie non circulaire ; le glissé ne change jamais de média (D-611 (3)) ; pagination discrète (§ 5).
 * - Photo et vidéo entières, ratio conservé (`contain`), sans recadrage ni vue retenue (§ 5).
 * - Vidéo : lecteur natif `expo-video` (exception à AD-17 autorisée par Hermann le 02/12/2026 pour l'Exécution), sans
 *   contrôles natifs dans la zone ; jamais de lecture automatique ; bouton Lecture central, masqué pendant la lecture ;
 *   son actif, abaissé pendant une annonce vocale puis restauré ; pause au retour aux informations et au changement de
 *   média, le média atteint ne démarre pas (§ 6, D-216).
 * - Plein écran : ouvert uniquement par le bouton d'extension (coin bas droit du média), jamais par un appui sur le
 *   média ; `Modal` plein écran natif, fond `#0A0A0C`, orientations autorisées sans rotation forcée ; flèches ;
 *   contrôles vidéo Lecture/Pause, progression, Fermer ; cadre flottant d'Exécution superposé (§ 7, § 8). Le MÊME
 *   lecteur sert les deux vues : une vidéo en lecture continue sans coupure à l'ouverture et garde son état à la
 *   fermeture ; une vidéo à l'arrêt le reste (D-627). Fermer revient au même média.
 * - Fin de l'exercice (`exerciseId` change ou devient `null`) : média et plein écran fermés, lecteur libéré ; la
 *   transition du moteur n'attend rien (§ 9).
 * - Mémoire de la vue et du média par exercice, pour l'Exécution courante seulement (§ 4).
 * - Média illisible : erreur discrète à sa place, flèches conservées, Exécution inchangée (§ 10).
 */

const t = strings.execution.media;

/** Volume d'une vidéo pendant une annonce vocale KODJO (§ 6) ; restauré à 1 ensuite. [Hypothèse technique, 02/12/2026.] */
export const DUCKED_VIDEO_VOLUME = 0.25;
/** Fond du plein écran (Figma `5009:6069`). */
export const FULLSCREEN_BACKGROUND = "#0A0A0C";

const ICONS = {
  round: require("../../../../assets/icons/execution-media-bouton-rond.svg"),
  previous: require("../../../../assets/icons/execution-media-precedent.svg"),
  next: require("../../../../assets/icons/execution-media-suivant.svg"),
  play: require("../../../../assets/icons/execution-media-lire.svg"),
  expand: require("../../../../assets/icons/execution-media-agrandir.svg"),
  collapse: require("../../../../assets/icons/execution-media-reduire.svg"),
} as const;

type ExpoVideoModule = typeof import("expo-video");

/** `expo-video` chargé à l'affichage du premier média (comme `MediaConsultation`) ; indisponible : `null`, sans exception. */
function loadExpoVideo(): ExpoVideoModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("expo-video") as ExpoVideoModule;
  } catch {
    return null;
  }
}

export type ExecutionMediaZoneProps = {
  /** Exécution en cours : une autre Exécution repart de la vue informations (§ 4). */
  readonly executionId: string | null;
  /** Exercice de l'étape en cours ; `null` hors exercice (récupération, compte à rebours, fin…). */
  readonly exerciseId: string | null;
  /** Médias de l'exercice, ordre de la galerie ; vide : aucune vue média. */
  readonly items: readonly ExecutionMediaItem[];
  /** Fond de la zone, repris par la vue média superposée. */
  readonly backgroundColor: string;
  /** Contenu du cadre flottant d'Exécution affiché en plein écran (§ 8). */
  readonly floating: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  /** Informations de la zone du bas, inchangées. */
  readonly children: ReactNode;
};

export function ExecutionMediaZone({ executionId, exerciseId, items, backgroundColor, floating, style, children }: ExecutionMediaZoneProps) {
  const [stored, setMemory] = useState<ExecutionMediaMemory>(() => emptyMediaMemory(executionId));
  const memory = memoryForExecution(stored, executionId);
  const [fullscreenOf, setFullscreenOf] = useState<string | null>(null);
  const start = useRef<{ readonly x: number; readonly y: number } | null>(null);

  const withMedia = exerciseId !== null && items.length > 0;
  const current: ExerciseMediaMemory = withMedia ? exerciseMediaOf(memory, exerciseId, items.length) : { view: "INFO", index: 0 };
  const showMedia = withMedia && current.view === "MEDIA";
  // § 9 : le plein écran appartient à l'exercice qui l'a ouvert ; un autre exercice (ou aucun) le ferme.
  const fullscreen = withMedia && fullscreenOf === exerciseId;

  // Changement d'exercice : le plein écran ouvert est oublié, il ne se rouvrira pas au retour sur l'exercice.
  const [shownExercise, setShownExercise] = useState(exerciseId);
  if (shownExercise !== exerciseId) {
    setShownExercise(exerciseId);
    setFullscreenOf(null);
  }

  const update = (next: ExerciseMediaMemory) => {
    if (exerciseId === null) return;
    setMemory((previous) => withExerciseMedia(memoryForExecution(previous, executionId), exerciseId, next));
  };

  const point = (event: GestureResponderEvent) => ({ x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });

  return (
    <View
      style={style}
      onTouchStart={(event) => {
        start.current = point(event);
      }}
      // Glissé horizontal capturé sur toute la zone (même au-dessus du média ou d'une flèche) ; un appui reste à l'élément touché.
      onMoveShouldSetResponderCapture={(event) => {
        if (!withMedia || start.current === null) return false;
        const { x, y } = point(event);
        const dx = x - start.current.x;
        return Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(y - start.current.y);
      }}
      onResponderTerminationRequest={() => true}
      onResponderRelease={(event) => {
        const from = start.current;
        start.current = null;
        if (!withMedia || from === null) return;
        const { x, y } = point(event);
        if (isHorizontalSwipe(x - from.x, y - from.y)) update({ ...current, view: toggledView(current.view) });
      }}
      accessibilityHint={withMedia ? t.zone : undefined}
      testID="execution-media-zone"
    >
      {children}
      {withMedia ? (
        <MediaLayer
          key={exerciseId}
          items={items}
          index={current.index}
          visible={showMedia}
          fullscreen={fullscreen}
          backgroundColor={backgroundColor}
          floating={floating}
          onIndex={(index) => update({ ...current, index })}
          onFullscreen={(open) => setFullscreenOf(open ? exerciseId : null)}
        />
      ) : null}
    </View>
  );
}

type LayerProps = {
  readonly items: readonly ExecutionMediaItem[];
  readonly index: number;
  readonly visible: boolean;
  readonly fullscreen: boolean;
  readonly backgroundColor: string;
  readonly floating: ReactNode;
  readonly onIndex: (index: number) => void;
  readonly onFullscreen: (open: boolean) => void;
};

/** Média de l'exercice : lecteur unique par exercice (créé ici, libéré au démontage, c'est-à-dire à la fin de l'exercice). */
function MediaLayer(props: LayerProps) {
  const [video] = useState(loadExpoVideo);
  return video === null ? <LayerBody {...props} player={null} VideoView={null} /> : <VideoLayer {...props} video={video} />;
}

function VideoLayer(props: LayerProps & { readonly video: ExpoVideoModule }) {
  const player = props.video.useVideoPlayer(null, (created) => {
    created.loop = false;
    created.timeUpdateEventInterval = 0.5;
  });
  return <LayerBody {...props} player={player} VideoView={props.video.VideoView} />;
}

type PlaybackState = { readonly uri: string; readonly playing: boolean; readonly progress: number; readonly failed: boolean };

/** Met en pause puis charge `source` sans la lancer ; toute erreur native devient un rejet (média indisponible, § 10). */
async function loadPaused(player: VideoPlayer, source: string | null): Promise<void> {
  player.pause();
  await player.replaceAsync(source);
}

/** Réglage du volume hors du rendu (lecteur natif, propriété impérative). */
function setPlayerVolume(player: VideoPlayer, volume: number): void {
  try {
    player.volume = volume;
  } catch {
    // lecteur libéré.
  }
}

function LayerBody({
  items,
  index,
  visible,
  fullscreen,
  backgroundColor,
  floating,
  onIndex,
  onFullscreen,
  player,
  VideoView,
}: LayerProps & { readonly player: VideoPlayer | null; readonly VideoView: ComponentType<React.ComponentProps<typeof ExpoVideoView>> | null }) {
  const resolve = useMediaUriResolver();
  const item = items[index] ?? items[0];
  const uri = resolve(item.uri);
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  // État de lecture du média courant ; un autre média repart à l'arrêt (aucune remise à zéro dans un effet).
  const [stored, setPlayback] = useState<PlaybackState>({ uri, playing: false, progress: 0, failed: false });
  const playback: PlaybackState = stored.uri === uri ? stored : { uri, playing: false, progress: 0, failed: false };
  const currentUri = useRef(uri);
  useEffect(() => {
    currentUri.current = uri;
  }, [uri]);
  const patch = (change: Partial<PlaybackState>) =>
    setPlayback((previous) => ({
      ...(previous.uri === currentUri.current ? previous : { uri: currentUri.current, playing: false, progress: 0, failed: false }),
      ...change,
    }));
  const markFailed = (failedUri: string) => setFailed((previous) => new Set(previous).add(failedUri));

  // Changement de média : pause de la vidéo en cours, nouveau média chargé à l'arrêt (§ 6) ; une photo vide le lecteur.
  useEffect(() => {
    if (player === null) return;
    void loadPaused(player, item.isVideo ? uri : null).catch(() => markFailed(uri));
  }, [player, uri, item.isVideo]);

  // Retour à la vue informations : pause ; un retour immédiat sur le média permet de reprendre par Lecture (§ 6).
  useEffect(() => {
    if (!visible && player !== null) {
      try {
        player.pause();
      } catch {
        // lecteur déjà libéré : rien à mettre en pause.
      }
    }
  }, [visible, player]);

  // État du lecteur : lecture, progression, erreur de lecture (§ 10).
  useEffect(() => {
    if (player === null) return;
    const subscriptions = [
      player.addListener("playingChange", ({ isPlaying }) => patch({ playing: isPlaying })),
      player.addListener("timeUpdate", ({ currentTime }) => patch({ progress: player.duration > 0 ? Math.min(1, currentTime / player.duration) : 0 })),
      player.addListener("statusChange", ({ status }) => {
        if (status === "error") patch({ failed: true, playing: false });
      }),
    ];
    return () => {
      for (const subscription of subscriptions) subscription.remove();
    };
  }, [player]);

  // Son actif, abaissé pendant une annonce vocale puis restauré (§ 6).
  useEffect(() => {
    if (player === null) return;
    const apply = (speaking: boolean) => setPlayerVolume(player, speaking ? DUCKED_VIDEO_VOLUME : 1);
    apply(isVoiceSpeaking());
    return subscribeVoiceSpeaking(apply);
  }, [player]);

  const videoFailed = item.isVideo && (player === null || VideoView === null || playback.failed || failed.has(uri));
  const mediaFailed = item.isVideo ? videoFailed : failed.has(uri);
  const previous = stepIndex(index, -1, items.length);
  const next = stepIndex(index, 1, items.length);
  const play = () => player?.play();
  const pause = () => player?.pause();

  const content = (inFullscreen: boolean) =>
    mediaFailed ? (
      <View style={styles.error} testID={inFullscreen ? "execution-media-fullscreen-error" : "execution-media-error"}>
        <Text style={[styles.errorText, inFullscreen ? styles.errorTextDark : null]}>{t.unavailable}</Text>
      </View>
    ) : item.isVideo && player !== null && VideoView !== null ? (
      <>
        <VideoView
          player={player}
          nativeControls={false}
          contentFit="contain"
          style={StyleSheet.absoluteFill}
          testID={inFullscreen ? "execution-media-fullscreen-video" : "execution-media-video"}
        />
        {!playback.playing ? (
          <Pressable
            onPress={play}
            accessibilityRole="button"
            accessibilityLabel={t.play}
            style={styles.playButton}
            testID={inFullscreen ? "execution-media-fullscreen-play-center" : "execution-media-play"}
          >
            <Image source={ICONS.play} style={styles.playDisc} contentFit="contain" />
            <Text style={styles.playGlyph}>▶</Text>
          </Pressable>
        ) : null}
      </>
    ) : (
      <Image
        source={{ uri }}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        onError={() => markFailed(uri)}
        testID={inFullscreen ? "execution-media-fullscreen-photo" : "execution-media-photo"}
      />
    );

  const arrows = (suffix: string) =>
    items.length > 1 ? (
      <>
        <RoundButton
          icon={ICONS.previous}
          iconStyle={styles.chevron}
          label={t.previous}
          disabled={previous === null}
          onPress={() => previous !== null && onIndex(previous)}
          style={styles.previous}
          testID={`execution-media${suffix}-previous`}
        />
        <RoundButton
          icon={ICONS.next}
          iconStyle={styles.chevron}
          label={t.next}
          disabled={next === null}
          onPress={() => next !== null && onIndex(next)}
          style={styles.next}
          testID={`execution-media${suffix}-next`}
        />
      </>
    ) : null;

  const pagination = (dark: boolean, testID: string) =>
    items.length > 1 ? (
      <View style={styles.pagination} accessible accessibilityLabel={t.position(index + 1, items.length)} testID={testID}>
        {items.map((_, rank) => (
          <View
            key={rank}
            style={[styles.dot, dark ? styles.dotDark : null, rank === index ? (dark ? styles.dotActiveDark : styles.dotActive) : null]}
            testID={rank === index ? `${testID}-active-${rank}` : undefined}
          />
        ))}
      </View>
    ) : null;

  return (
    <>
      <View
        pointerEvents={visible ? "auto" : "none"}
        style={[styles.layer, { backgroundColor }, visible ? null : styles.hidden]}
        accessibilityViewIsModal={visible && !fullscreen}
        accessibilityElementsHidden={!visible}
        importantForAccessibility={visible ? "auto" : "no-hide-descendants"}
        testID="execution-media-layer"
      >
        <View style={styles.stage}>
          {/* Un seul lecteur natif rendu à la fois : la vue demi-écran cède sa place au plein écran (même lecteur, D-627). */}
          {fullscreen && item.isVideo ? null : content(false)}
          {arrows("")}
          <RoundButton
            icon={ICONS.expand}
            iconStyle={styles.expandIcon}
            label={t.expand}
            disabled={false}
            onPress={() => onFullscreen(true)}
            style={styles.expand}
            testID="execution-media-expand"
          />
        </View>
        {pagination(false, "execution-media-pagination")}
      </View>
      <Modal
        visible={fullscreen}
        animationType="fade"
        presentationStyle="fullScreen"
        supportedOrientations={["portrait", "portrait-upside-down", "landscape", "landscape-left", "landscape-right"]}
        statusBarTranslucent
        onRequestClose={() => onFullscreen(false)}
      >
        <View style={styles.fullscreen} testID="execution-media-fullscreen">
          <View style={styles.fullscreenStage}>
            {fullscreen ? content(true) : null}
            {arrows("-fullscreen")}
            <RoundButton
              icon={ICONS.collapse}
              iconStyle={styles.expandIcon}
              label={t.close}
              disabled={false}
              onPress={() => onFullscreen(false)}
              style={styles.expand}
              testID="execution-media-fullscreen-close"
            />
          </View>
          <View style={styles.fullscreenFooter}>
            {pagination(true, "execution-media-fullscreen-pagination")}
            {item.isVideo && !mediaFailed ? (
              <View style={styles.videoBar} testID="execution-media-fullscreen-bar">
                <Pressable
                  onPress={playback.playing ? pause : play}
                  accessibilityRole="button"
                  accessibilityLabel={playback.playing ? t.pause : t.play}
                  hitSlop={12}
                  testID="execution-media-fullscreen-play"
                >
                  <Text style={styles.barGlyph}>{playback.playing ? "❚❚" : "▶"}</Text>
                </Pressable>
                <View
                  style={styles.track}
                  accessibilityRole="progressbar"
                  accessibilityLabel={t.progress}
                  accessibilityValue={{ min: 0, max: 100, now: Math.round(playback.progress * 100) }}
                  testID="execution-media-fullscreen-progress"
                >
                  <View style={[styles.trackFill, { width: `${Math.round(playback.progress * 1000) / 10}%` }]} />
                </View>
              </View>
            ) : null}
          </View>
          <View pointerEvents="box-none" style={styles.floatingLayer}>
            <View style={styles.floating} testID="execution-media-floating">
              {floating}
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

function RoundButton({
  icon,
  iconStyle,
  label,
  disabled,
  onPress,
  style,
  testID,
}: {
  readonly icon: number;
  readonly iconStyle: StyleProp<object>;
  readonly label: string;
  readonly disabled: boolean;
  readonly onPress: () => void;
  readonly style: StyleProp<ViewStyle>;
  readonly testID: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      hitSlop={8}
      style={[styles.round, style, disabled ? styles.roundDisabled : null]}
      testID={testID}
    >
      <Image source={ICONS.round} style={styles.roundDisc} contentFit="contain" />
      <Image source={icon} style={iconStyle} contentFit="contain" />
    </Pressable>
  );
}

/**
 * Cadre flottant d'Exécution en plein écran (§ 8 ; Figma `5017:6045`) : nom, côté · phase, chrono, Série et Tour,
 * commandes. Les commandes sont celles de la barre de l'écran d'Exécution (mêmes actions), réduites.
 */
export function ExecutionFloatingFrame({
  name,
  subtitle,
  timer,
  counters,
  commands,
}: {
  readonly name: string;
  readonly subtitle: string;
  readonly timer: string;
  readonly counters: string;
  readonly commands: ReactNode;
}) {
  return (
    <>
      <View style={styles.floatingHead}>
        <View style={styles.floatingLeft}>
          <Text style={styles.floatingName} numberOfLines={1} testID="execution-media-floating-name">
            {name}
          </Text>
          <Text style={styles.floatingMeta} numberOfLines={1} testID="execution-media-floating-subtitle">
            {subtitle}
          </Text>
        </View>
        <View style={styles.floatingRight}>
          <Text style={styles.floatingTimer} numberOfLines={1} testID="execution-media-floating-timer">
            {timer}
          </Text>
          <Text style={styles.floatingMeta} numberOfLines={1} testID="execution-media-floating-counters">
            {counters}
          </Text>
        </View>
      </View>
      <View style={styles.floatingCommands}>{commands}</View>
    </>
  );
}

const styles = StyleSheet.create({
  // Vue média superposée à toute la zone (mêmes bords arrondis que la zone) : aucune dimension ne change.
  layer: { ...StyleSheet.absoluteFill, borderRadius: 24, paddingHorizontal: 12, paddingTop: 12, paddingBottom: 20 },
  hidden: { opacity: 0 },
  stage: { flex: 1, borderRadius: 16, overflow: "hidden", backgroundColor: "#EEF2FB" },
  error: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  errorText: { fontFamily: "Inter_400Regular", fontSize: 13, color: "#7A7A80" },
  errorTextDark: { color: "rgba(255,255,255,0.7)" },
  playButton: { position: "absolute", alignSelf: "center", top: "50%", marginTop: -28, width: 56, height: 56, alignItems: "center", justifyContent: "center" },
  playDisc: { position: "absolute", width: 56, height: 56 },
  playGlyph: { fontFamily: "Inter_400Regular", fontSize: 20, color: "#FFFFFF", marginLeft: 3 },
  round: { position: "absolute", width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  roundDisabled: { opacity: 0.35 },
  // Disque 52 × 52 de Figma (ombre comprise), décalé de −10 / −8 sur le bouton de 32.
  roundDisc: { position: "absolute", left: -10, top: -8, width: 52, height: 52 },
  chevron: { width: 7, height: 12 },
  expandIcon: { width: 14, height: 14 },
  previous: { left: 8, top: "50%", marginTop: -16 },
  next: { right: 8, top: "50%", marginTop: -16 },
  expand: { right: 8, bottom: 8 },
  pagination: { position: "absolute", bottom: 7, alignSelf: "center", flexDirection: "row", gap: 5 },
  dot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: "#D5D8E0" },
  dotActive: { backgroundColor: "#FFFFFF" },
  dotDark: { width: 8, height: 8, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.35)" },
  dotActiveDark: { backgroundColor: "#FFFFFF" },
  fullscreen: { flex: 1, backgroundColor: FULLSCREEN_BACKGROUND },
  fullscreenStage: { flex: 1 },
  fullscreenFooter: { paddingHorizontal: 16, paddingBottom: 34, paddingTop: 12, gap: 14, alignItems: "stretch", minHeight: 60 },
  videoBar: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "rgba(15,15,20,0.65)", borderRadius: 24, paddingLeft: 14, paddingRight: 16, paddingVertical: 10 },
  barGlyph: { fontFamily: "Inter_400Regular", fontSize: 14, color: "#FFFFFF", width: 20, textAlign: "center" },
  track: { flex: 1, height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.3)", overflow: "hidden" },
  trackFill: { height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.95)" },
  floatingLayer: { ...StyleSheet.absoluteFill, paddingTop: 48, paddingHorizontal: 16 },
  floating: {
    backgroundColor: "rgba(255,255,255,0.96)",
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 12,
    gap: 10,
    shadowColor: "#000000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  floatingHead: { flexDirection: "row", gap: 10 },
  floatingLeft: { flex: 1, gap: 2 },
  floatingRight: { alignItems: "flex-end", gap: 2 },
  floatingName: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: "#141414" },
  floatingTimer: { fontFamily: "Inter_600SemiBold", fontSize: 17, color: "#141414" },
  floatingMeta: { fontFamily: "Inter_400Regular", fontSize: 12, color: "#7A7A80" },
  floatingCommands: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
});
