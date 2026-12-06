import { useEffect, useRef, type ReactNode } from "react";
import type { SharedValue } from "react-native-reanimated";
import { StyleSheet, TurboModuleRegistry, View } from "react-native";
import Reanimated, { cancelAnimation, Easing, useAnimatedProps, useSharedValue, withTiming } from "react-native-reanimated";

import { displayedFraction, MINOR_MARKS, pointAt, QUARTER_MARKS, RING, type RingMotion, type RingSegment } from "@/features/execution/timerRing";
import { MOTION_FADE_MS } from "@/shared/ui/motion";

/**
 * Fin de PRE-10 — chrono circulaire (Figma `1992:8132`) : anneau de fond, repères, anneau de progression à embouts
 * arrondis et pastille de position, dessinés avec `react-native-svg` ; le contenu (côté, chrono) est centré dedans.
 *
 * Recette x2 du 11/11/2026 (« le mouvement circulaire est saccadé, il doit être fluide et continu quelque soit la
 * durée ») : l'avancée est animée sur le fil d'affichage (Reanimated), à vitesse constante, entre deux projections ;
 * une projection ne relance l'animation que si l'anneau s'est écarté de la position réelle (Suivant, reprise, pause).
 * [Remplacé le 11/11/2026 — anneau redessiné à chaque rafraîchissement de l'écran, environ une fois par seconde.]
 *
 * `react-native-svg` vérifie son module natif dès son import : il n'est chargé que si la version installée de
 * l'application le contient (build du 11/11/2026). Sinon, le contenu est rendu seul, comme avant.
 */
export function hasSvg(): boolean {
  try {
    return TurboModuleRegistry.get("RNSVGSvgViewModule") != null;
  } catch {
    return false;
  }
}

/** Écart (en tours) au-delà duquel l'anneau est recalé sur la position réelle : un peu plus d'un degré. */
const RESYNC_TURNS = 0.004;
/** Horizon d'une animation de chronomètre : une heure, relancée bien avant son terme par les projections. */
const STOPWATCH_HORIZON_MS = 3_600_000;

type SvgModule = typeof import("react-native-svg");
function createAnimatedSvg(svg: SvgModule) {
  return { svg, Circle: Reanimated.createAnimatedComponent(svg.Circle) };
}
let animated: ReturnType<typeof createAnimatedSvg> | null = null;

function animatedSvg(): ReturnType<typeof createAnimatedSvg> {
  if (animated === null) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    animated = createAnimatedSvg(require("react-native-svg") as SvgModule);
  }
  return animated;
}

/** Fondu de l'anneau de couleur : celui des textes de l'écran (`FADE_OUT_MS` - 50). */
const ARC_FADE_MS = MOTION_FADE_MS; // Règle générale des mouvements (06/12/2026, motion.ts). [Avant : 450 — remplacé.]

/**
 * Recette du 12/11/2026 (Hermann : « Entre deux exercices le cercle gris disparaît aussi, il ne faut pas, seul le cercle
 * de couleur doit disparaître ») : `fading` efface l'anneau de couleur et sa pastille pendant la dernière demi-seconde
 * d'une étape, en même temps que les textes ; l'anneau gris et les repères restent affichés.
 */
export function ExecutionTimerRing({
  motion,
  fading = false,
  color = RING.progressColor,
  segments = NO_SEGMENTS,
  marks = NO_MARKS,
  fill,
  inner,
  children,
  testID,
}: {
  readonly motion: RingMotion;
  readonly fading?: boolean;
  /** Couleur de la phase en cours : portion qui avance et pastille (recette du 13/11/2026, `ringColorOf`). */
  readonly color?: string;
  /**
   * PRE-11, précision FT-15 (For time) : portions terminées de la minute, chacune dans la couleur de sa phase
   * (`ringSegmentsOf`), dessinées par-dessus la portion en cours ; masquées dès que la minute est révolue.
   */
  readonly segments?: readonly RingSegment[];
  /**
   * Constat e) de la recette du 18/11/2026 (ligne n° 50, Circuit EMOM « dans chaque intervalle ») : positions (part du tour) où un cercle
   * est figé sur l'anneau, à l'instant du changement de mouvement — la pastille de position, laissée sur place.
   */
  readonly marks?: readonly number[];
  /** For time, exercice en durée (16/11/2026) : fond du cercle (gris, vert, orange) ; aucun par défaut. */
  readonly fill?: string;
  /** For time, exercice en durée : anneau fin du compte à rebours, à l'intérieur de l'anneau gris (voir `InnerCountdown`). */
  readonly inner?: InnerCountdown | null;
  readonly children: ReactNode;
  readonly testID?: string;
}) {
  if (!hasSvg()) return <View testID={testID === undefined ? undefined : `${testID}-plain`}>{children}</View>;
  return (
    <AnimatedRing motion={motion} fading={fading} color={color} segments={segments} marks={marks} fill={fill} inner={inner ?? null} testID={testID}>
      {children}
    </AnimatedRing>
  );
}

const NO_SEGMENTS: readonly RingSegment[] = [];
const NO_MARKS: readonly number[] = [];

/**
 * Registre ch07 (16/11/2026), Hermann : « le cercle vert […] doit être à l'intérieur juste à sa bordure », « ses deux bouts
 * doivent être arrondis », « pendant la pause » il reste, figé (Figma `12514:27223`, `12514:27329`). `fraction` : part restante
 * du compte à rebours ; `ratePerMs` : vitesse de décompte (0 quand l'exercice est retenu).
 */
export type InnerCountdown = { readonly fraction: number; readonly ratePerMs: number };

/**
 * Figma « Compte à rebours exercice — progression » : diamètre 256,8, vert. Recette du 17/11/2026 (ft-encours : « Le cercle
 * vert qui défile peut être plus épais ») : trait 10, bord extérieur inchangé. [Trait 6 du Figma — remplacé.]
 */
const INNER = { radius: 128.4 - 5, width: 10, color: "#29AD5C" } as const;

function AnimatedRing({
  motion,
  fading,
  color = RING.progressColor,
  segments,
  marks,
  fill,
  inner,
  children,
  testID,
}: {
  readonly motion: RingMotion;
  readonly fading: boolean;
  readonly segments: readonly RingSegment[];
  readonly marks: readonly number[];
  readonly fill?: string | undefined;
  readonly inner: InnerCountdown | null;
  /** Couleur de l'anneau qui tourne et de sa trace (`ringColorOf`). */
  readonly color?: string;
  readonly children: ReactNode;
  readonly testID?: string | undefined;
}) {
  const { svg: Svg, Circle: AnimatedCircle } = animatedSvg();
  const canvas = RING.size + 2 * RING.outset;
  const center = canvas / 2;
  const circumference = 2 * Math.PI * RING.progressRadius;
  const turns = useSharedValue(motion.turns);
  const wrap = motion.wrap;
  // Vitesse et mode de l'animation en cours (`null` : immobile).
  const runningKey = useRef<string | null>(null);
  // Opacité de l'anneau de couleur : fondu à la fin d'une étape, retour immédiat à l'étape suivante (anneau vide).
  const arcOpacity = useSharedValue(1);
  // PRE-11, correction 4 (14/11/2026, Hermann : « l'arc garde la même couleur quand on enchaîne pause et exercice ») : la
  // couleur passe par les propriétés animées, comme la position ; un changement de `stroke` statique d'un cercle déjà animé
  // n'était pas réappliqué (cause plausible, non démontrée sur iPhone). Changement immédiat, sans fondu.
  const tint = useSharedValue(color);
  useEffect(() => {
    tint.value = color;
  }, [color, tint]);
  useEffect(() => {
    cancelAnimation(arcOpacity);
    arcOpacity.value = fading ? withTiming(0, { duration: ARC_FADE_MS }) : 1;
  }, [fading, arcOpacity]);

  useEffect(() => {
    const key = motion.ratePerMs > 0 ? `${wrap}:${motion.ratePerMs}` : null;
    if (key !== null && key === runningKey.current && Math.abs(turns.value - motion.turns) < RESYNC_TURNS) return;
    cancelAnimation(turns);
    turns.value = motion.turns;
    runningKey.current = key;
    if (key === null) return;
    const target = wrap ? motion.turns + STOPWATCH_HORIZON_MS * motion.ratePerMs : 1;
    const duration = Math.max(0, (target - motion.turns) / motion.ratePerMs);
    turns.value = withTiming(target, { duration, easing: Easing.linear });
  }, [motion.turns, motion.ratePerMs, wrap, turns]);

  const arcProps = useAnimatedProps(() => {
    const fraction = displayedFraction(turns.value, wrap);
    return { strokeDashoffset: circumference * (1 - fraction), strokeOpacity: fraction > 0.0005 ? arcOpacity.value : 0, stroke: tint.value };
  });
  const knobProps = useAnimatedProps(() => {
    const point = pointAt(displayedFraction(turns.value, wrap), RING.progressRadius, center);
    return { cx: point.x, cy: point.y, opacity: arcOpacity.value, fill: tint.value };
  });

  const radial = (fraction: number, inner: number, outer: number) => {
    const from = pointAt(fraction, inner, center);
    const to = pointAt(fraction, outer, center);
    return { x1: from.x, y1: from.y, x2: to.x, y2: to.y };
  };
  const start = pointAt(0, RING.progressRadius, center);
  return (
    <View style={[styles.frame, { width: canvas, height: canvas }]} testID={testID}>
      <Svg.default width={canvas} height={canvas} style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg.Circle cx={center} cy={center} r={RING.trackRadius} stroke={RING.trackColor} strokeWidth={RING.trackWidth} fill={fill ?? "none"} />
        {inner !== null ? <InnerArc countdown={inner} center={center} /> : null}
        {MINOR_MARKS.map((mark) => (
          <Svg.Line key={mark} {...radial(mark, RING.minorMark.inner, RING.minorMark.outer)} stroke={RING.minorMark.color} strokeOpacity={RING.minorMark.opacity} strokeWidth={RING.minorMark.width} strokeLinecap="round" />
        ))}
        {QUARTER_MARKS.map((mark) => (
          <Svg.Line key={mark} {...radial(mark, RING.quarterMark.inner, RING.quarterMark.outer)} stroke={RING.quarterMark.color} strokeWidth={RING.quarterMark.width} strokeLinecap="round" />
        ))}
        <Svg.Line {...radial(0, RING.startMark.inner, RING.startMark.outer)} stroke={RING.startMark.color} strokeWidth={RING.startMark.width} strokeLinecap="round" />
        {/* Anneau de progression : cercle tracé depuis le haut, dans le sens horaire, longueur animée. */}
        <AnimatedCircle
          cx={center}
          cy={center}
          r={RING.progressRadius}
          stroke={color}
          strokeWidth={RING.progressWidth}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          fill="none"
          rotation={-90}
          origin={`${center}, ${center}`}
          animatedProps={arcProps}
        />
        {segments.map((segment) => (
          <RingPortion key={`${segment.from}:${segment.color}`} segment={segment} turns={turns} wrap={wrap} opacity={arcOpacity} center={center} circumference={circumference} />
        ))}
        {marks.map((mark) => {
          const point = pointAt(mark, RING.progressRadius, center);
          return <Svg.Circle key={`mark:${mark}`} cx={point.x} cy={point.y} r={RING.knobRadius} fill={RING.progressColor} stroke="#FFFFFF" strokeWidth={RING.knobStroke} testID="execution-ring-move-mark" />;
        })}
        <AnimatedCircle cx={start.x} cy={start.y} r={RING.knobRadius} fill={color} stroke="#FFFFFF" strokeWidth={RING.knobStroke} animatedProps={knobProps} />
      </Svg.default>
      <View style={styles.content}>{children}</View>
    </View>
  );
}

/**
 * Anneau du compte à rebours d'un exercice en durée (For time) : part restante depuis le haut, sens horaire, qui se vide à
 * vitesse constante sur le fil d'affichage ; figé quand l'exercice est retenu.
 */
function InnerArc({ countdown, center }: { readonly countdown: InnerCountdown; readonly center: number }) {
  const { Circle: AnimatedCircle } = animatedSvg();
  const circumference = 2 * Math.PI * INNER.radius;
  const left = useSharedValue(countdown.fraction);
  useEffect(() => {
    cancelAnimation(left);
    left.value = countdown.fraction;
    if (countdown.ratePerMs <= 0 || countdown.fraction <= 0) return;
    left.value = withTiming(0, { duration: countdown.fraction / countdown.ratePerMs, easing: Easing.linear });
  }, [countdown.fraction, countdown.ratePerMs, left]);
  const props = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - Math.max(0, Math.min(1, left.value))),
    strokeOpacity: left.value > 0.0005 ? 1 : 0,
  }));
  return (
    <AnimatedCircle
      cx={center}
      cy={center}
      r={INNER.radius}
      stroke={INNER.color}
      strokeWidth={INNER.width}
      strokeLinecap="round"
      strokeDasharray={`${circumference} ${circumference}`}
      fill="none"
      rotation={-90}
      origin={`${center}, ${center}`}
      animatedProps={props}
      testID="execution-duration-ring"
    />
  );
}

/**
 * PRE-11, précision FT-15 de Hermann du 14/11/2026 : portion terminée de l'anneau, fixe, dans la couleur de sa phase. Elle reste
 * affichée tant que la position courante l'a dépassée dans la minute ; à la minute révolue (position revenue avant sa fin), elle
 * disparaît : « tout l'arc revient au gris ». Bouts droits (les portions se touchent) ; la première, partie du haut, garde
 * l'embout arrondi du départ.
 */
function RingPortion({
  segment,
  turns,
  wrap,
  opacity,
  center,
  circumference,
}: {
  readonly segment: RingSegment;
  readonly turns: SharedValue<number>;
  readonly wrap: boolean;
  readonly opacity: SharedValue<number>;
  readonly center: number;
  readonly circumference: number;
}) {
  const { Circle: AnimatedCircle } = animatedSvg();
  const to = segment.to;
  const shown = useAnimatedProps(() => ({ strokeOpacity: displayedFraction(turns.value, wrap) + 0.0005 >= to ? opacity.value : 0 }));
  const dotShown = useAnimatedProps(() => ({ opacity: displayedFraction(turns.value, wrap) + 0.0005 >= to ? opacity.value : 0 }));
  const length = Math.max(0, segment.to - segment.from) * circumference;
  const start = pointAt(0, RING.progressRadius, center);
  return (
    <>
      <AnimatedCircle
        cx={center}
        cy={center}
        r={RING.progressRadius}
        stroke={segment.color}
        strokeWidth={RING.progressWidth}
        strokeLinecap="butt"
        strokeDasharray={`${length} ${circumference}`}
        fill="none"
        rotation={-90 + segment.from * 360}
        origin={`${center}, ${center}`}
        animatedProps={shown}
      />
      {segment.from === 0 ? <AnimatedCircle cx={start.x} cy={start.y} r={RING.progressWidth / 2} fill={segment.color} stroke="none" animatedProps={dotShown} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  frame: { alignSelf: "center", alignItems: "center", justifyContent: "center" },
  content: { alignItems: "center", justifyContent: "center", maxWidth: RING.trackRadius * 2 - RING.trackWidth * 2 },
});
