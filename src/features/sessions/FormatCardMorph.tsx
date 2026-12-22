import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { type LayoutChangeEvent, StyleSheet, View } from "react-native";
import Reanimated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { CIRCUIT_REVEAL_BEZIER } from "@/features/sessions/CircuitHeader";
import { RAIL_COLOR, RAIL_WIDTH } from "@/features/sessions/CompositionSequence";
import { MOTION_MORPH_MS, MOTION_ZONE_MS } from "@/shared/ui/motion";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";

/**
 * Transition de pliage de la carte de format (spec « Composition — formats dans le rail » §2, « Transition de pliage (un seul mouvement
 * fluide) », Hermann, 22/12/2026 ; prompt `docs/PROMPT-CLAUDE-CODE-CARTE-FORMAT-REPLIEE-TRANSITIONS-2026-12-22.md`) :
 *
 * - une avancée par zone, sur le fil UI (valeurs partagées Reanimated et styles animés, aucun LayoutAnimation) : `compact` (seconde
 *   partie compacte), `region` (zone dépliée : tiroir global et mouvements), `movements` (mouvements dans la zone, tiroir global ouvert) ;
 *   l'appui sur la carte les anime ENSEMBLE, sur la même durée et la même courbe : un seul mouvement ;
 * - l'avancée est proportionnelle au TEMPS (linéaire) : les fondus se répartissent vraiment sur le premier tiers et les deux derniers
 *   tiers du mouvement, dans les deux sens ; la hauteur suit la courbe de sortie appliquée au temps, dans les deux sens (`zoneFactor`) ;
 * - hauteurs mesurées (`onLayout`) avant d'animer : une zone qui apparaît est montée hors du flux (position absolue, invisible) ; pendant le
 *   mouvement, hauteur fixée par l'avancée et contenu rogné ; au repos, hauteur automatique (contenu dynamique libre) ;
 * - superposition : la seconde partie compacte est posée SUR la zone des mouvements (marge négative de la hauteur courante de celle-ci) —
 *   la carte passe continûment de la hauteur compacte à celle de la liste ;
 * - début et fin de mouvement basculés sur le fil UI en une seule fois (contenu hors du flux, fond, hauteur libre ou nulle) : aucune image
 *   où React et le fil UI ne sont pas d'accord (zone vide un instant, photos qui ressurgissent ou disparaissent un instant) ;
 * - interruptible : un nouvel appui repart de la hauteur courante ; aucun rendu React pendant le mouvement (seulement au départ et à la fin) ;
 * - « réduire les animations » : changement immédiat.
 * Le tiroir global ouvert ou fermé seul (bouton Réglages, mouvements repliés) garde le mouvement de tiroir existant (durée de zone, courbe
 * des tiroirs, contenu qui glisse avec le bord bas).
 */

/** Hauteur maximale « libre » au repos (valeur numérique : un style animé ne retire jamais une propriété). */
const FREE_HEIGHT = 100000;
/** Délai de secours d'une mesure qui n'arrive pas (temps d'attente, pas une durée de mouvement). */
const MEASURE_FALLBACK_MS = 200;
/** Décalage vertical léger des contenus qui s'estompent ou apparaissent. */
const SHIFT = 8;
/** Courbe du pliage : bézier standard de sortie (décélération). */
const MORPH_CURVE = 0;
/** Courbe des tiroirs (tiroir global seul). */
const DRAWER_CURVE = 1;

/** Bézier cubique (0,0)–(x1,y1)–(x2,y2)–(1,1) évaluée en `x` (abscisse = temps). */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number, x: number): number {
  "worklet";
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let lo = 0;
  let hi = 1;
  let s = x;
  for (let step = 0; step < 24; step += 1) {
    s = (lo + hi) / 2;
    const at = 3 * (1 - s) * (1 - s) * s * x1 + 3 * (1 - s) * s * s * x2 + s * s * s;
    if (at < x) lo = s;
    else hi = s;
  }
  return 3 * (1 - s) * (1 - s) * s * y1 + 3 * (1 - s) * s * s * y2 + s * s * s;
}

/**
 * Part ouverte d'une zone (0 fermée, 1 ouverte) selon son avancée linéaire `t`, son sens (`opening` 1 : vers l'ouverture) et sa courbe :
 * la courbe s'applique au temps écoulé depuis le départ, dans les deux sens (rapide puis douce, qu'on ouvre ou qu'on ferme).
 */
export function zoneFactor(t: number, opening: number, curve: number): number {
  "worklet";
  const ease = (x: number) =>
    curve === DRAWER_CURVE
      ? cubicBezier(CIRCUIT_REVEAL_BEZIER[0], CIRCUIT_REVEAL_BEZIER[1], CIRCUIT_REVEAL_BEZIER[2], CIRCUIT_REVEAL_BEZIER[3], x)
      : cubicBezier(0, 0, 0.2, 1, x);
  return opening === 1 ? ease(t) : 1 - ease(1 - t);
}

/** Avancée `t` qui donne la part ouverte `factor` dans le sens et la courbe donnés (reprise d'un mouvement interrompu, sans saut). */
export function advanceFor(factor: number, opening: number, curve: number): number {
  if (factor <= 1e-6) return 0;
  if (factor >= 1 - 1e-6) return 1;
  let lo = 0;
  let hi = 1;
  for (let step = 0; step < 30; step += 1) {
    const mid = (lo + hi) / 2;
    if (zoneFactor(mid, opening, curve) < factor) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Contenu compact recouvrant la liste : visible sur le premier tiers du dépliage (avancée 1 → 2/3), léger décalage vers le haut. */
export function compactOverlapOpacity(advance: number): number {
  "worklet";
  return Math.min(1, Math.max(0, (advance - 2 / 3) * 3));
}

/** Liste (ou seconde partie réapparaissant seule) : révélée sur les deux derniers tiers, avec un court recouvrement (0,28 → 1). */
export function revealOpacity(advance: number): number {
  "worklet";
  return Math.min(1, Math.max(0, (advance - 0.28) / 0.72));
}

/**
 * Seconde partie posée sur la zone des mouvements : elle remonte de la hauteur courante de celle-ci (`under`) et s'étend sur cette hauteur
 * plus sa propre part — la carte mesure `under + part compacte` : de la hauteur compacte (dépliage à 0) à celle de la liste (dépliage
 * à 1), sans saut.
 */
export function compactZoneGeometry(under: number, compactFactor: number, compactHeight: number): { readonly marginTop: number; readonly height: number } {
  "worklet";
  return { marginTop: -under, height: under + compactFactor * compactHeight };
}

type Zone = "compact" | "region" | "movements";
type Flags = Readonly<Record<Zone, boolean>>;

/** Une zone animée : avancée linéaire, sens, courbe, hauteur mesurée, mouvement en cours (1). */
type ZoneValues = {
  readonly advance: SharedValue<number>;
  readonly opening: SharedValue<number>;
  readonly curve: SharedValue<number>;
  readonly height: SharedValue<number>;
  readonly moving: SharedValue<number>;
};

/** Mouvements dans la zone dépliée (tiroir global ouvert) : zone transmise par la carte à `FormatModelScreen`. */
export type FormatMorphMovements = {
  readonly mounted: boolean;
  readonly zone: ZoneValues;
  readonly onMeasured: () => void;
};

/** `null` hors carte de format (écran du format) : tiroir de mouvements d'origine. */
export const FormatMorphContext = createContext<FormatMorphMovements | null>(null);

function useZoneValues(open: number): ZoneValues {
  const advance = useSharedValue(open);
  const opening = useSharedValue(open);
  const curve = useSharedValue(MORPH_CURVE);
  const height = useSharedValue(0);
  const moving = useSharedValue(0);
  return useMemo(() => ({ advance, opening, curve, height, moving }), [advance, opening, curve, height, moving]);
}

export function useFormatCardMorph({
  expanded,
  settingsOpen,
  hasChildren,
  compactAvailable,
}: {
  readonly expanded: boolean;
  readonly settingsOpen: boolean;
  readonly hasChildren: boolean;
  readonly compactAvailable: boolean;
}) {
  const reduceMotion = useReduceMotion();
  const targets = {
    compact: compactAvailable && !expanded ? 1 : 0,
    region: hasChildren && (expanded || settingsOpen) ? 1 : 0,
    movements: expanded ? 1 : 0,
  };
  const zones = {
    compact: useZoneValues(targets.compact),
    region: useZoneValues(targets.region),
    movements: useZoneValues(targets.movements),
  };
  /** Recouvrement de la seconde partie : 0 aucun, 1 sur la zone dépliée, 2 sur les mouvements de la zone. */
  const overlap = useSharedValue(0);
  /** 1 : la zone dépliée bouge en tiroir (tiroir global seul) ; 0 : elle se révèle (mouvements). */
  const regionSlides = useSharedValue(0);
  const [mounted, setMounted] = useState<Flags>({ compact: targets.compact === 1, region: targets.region === 1, movements: targets.movements === 1 });
  const last = useRef({ expanded, settingsOpen, ...targets });
  const generation = useRef(0);
  const targetsRef = useRef(targets);
  targetsRef.current = targets;
  const zonesRef = useRef(zones);
  zonesRef.current = zones;
  const pending = useRef<{ readonly needs: Set<Zone>; readonly start: () => void } | null>(null);
  const fallback = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(mounted);
  mountedRef.current = mounted;

  const finish = useCallback(
    (at: number) => {
      if (at !== generation.current) return;
      const target = targetsRef.current;
      // Fin basculée sur le fil UI en une fois : hauteur libre (zone ouverte) ou nulle (zone fermée), contenu dans le flux, fond retiré ;
      // les zones fermées sont ensuite démontées par React, déjà invisibles et sans hauteur.
      for (const zone of ["compact", "region", "movements"] as const) zonesRef.current[zone].moving.set(0);
      overlap.set(0);
      setMounted({ compact: target.compact === 1, region: target.region === 1, movements: target.movements === 1 });
    },
    [overlap],
  );

  const measured = useCallback((zone: Zone) => {
    const plan = pending.current;
    if (plan === null) return;
    plan.needs.delete(zone);
    if (plan.needs.size === 0) plan.start();
  }, []);

  useLayoutEffect(() => {
    const before = last.current;
    last.current = { expanded, settingsOpen, ...targets };
    if (before.compact === targets.compact && before.region === targets.region && before.movements === targets.movements) return;
    generation.current += 1;
    const at = generation.current;
    const current = zonesRef.current;
    const anyMoving = current.compact.moving.get() === 1 || current.region.moving.get() === 1 || current.movements.moving.get() === 1;
    const movementGesture = before.expanded !== expanded;
    const compactMoves = before.compact !== targets.compact;
    const regionMoves = before.region !== targets.region;
    // Mouvements animés dans la zone : seulement quand la zone reste ouverte (tiroir global ouvert).
    const movementsMove = before.movements !== targets.movements && before.region === 1 && targets.region === 1 && !regionMoves;
    // Repli simultané des mouvements et du tiroir global (spec §2) : la seconde partie revient ensuite, dans un second temps.
    const sequential = !anyMoving && movementGesture && !expanded && before.settingsOpen && !settingsOpen && regionMoves && compactMoves;
    const was = mountedRef.current;
    const needs = new Set<Zone>();
    if (compactMoves && targets.compact === 1 && !was.compact) needs.add("compact");
    if (regionMoves && targets.region === 1 && !was.region) needs.add("region");
    if (movementsMove && targets.movements === 1 && !was.movements) needs.add("movements");
    overlap.set(movementGesture && compactMoves && !sequential ? (regionMoves ? 1 : movementsMove ? 2 : 0) : 0);
    regionSlides.set(regionMoves && !movementGesture ? 1 : 0);
    // Mouvements hors mouvement propre : affichés tant qu'ils sont montés (ils partent avec la zone qui se replie) ; un premier dépliage
    // dans la zone ouverte part de zéro.
    if (!movementsMove && current.movements.moving.get() !== 1) {
      current.movements.advance.set(1);
      current.movements.opening.set(1);
    }
    if (movementsMove && targets.movements === 1 && !was.movements) {
      current.movements.advance.set(0);
      current.movements.opening.set(1);
    }
    if (compactMoves) current.compact.moving.set(1);
    if (regionMoves) current.region.moving.set(1);
    if (movementsMove) current.movements.moving.set(1);
    setMounted({
      compact: was.compact || targets.compact === 1,
      region: was.region || targets.region === 1,
      movements: was.movements || targets.movements === 1,
    });
    const curve = movementGesture ? MORPH_CURVE : DRAWER_CURVE;
    const duration = reduceMotion ? 0 : movementGesture ? MOTION_MORPH_MS : MOTION_ZONE_MS;
    const start = () => {
      if (at !== generation.current) return;
      pending.current = null;
      if (fallback.current !== null) clearTimeout(fallback.current);
      fallback.current = null;
      let running = 0;
      const done = () => {
        running -= 1;
        if (running === 0) finish(at);
      };
      const run = (zone: ZoneValues, to: number, then: () => void) => {
        // Reprise sans saut : avancée recalculée pour garder la hauteur courante dans le nouveau sens et la nouvelle courbe.
        const shown = zoneFactor(zone.advance.get(), zone.opening.get(), zone.curve.get());
        const from = advanceFor(shown, to, curve);
        const length = Math.abs(to - from);
        zone.opening.set(to);
        zone.curve.set(curve);
        zone.advance.set(from);
        running += 1;
        if (duration === 0 || length < 0.001) {
          zone.advance.set(to);
          then();
          return;
        }
        zone.advance.set(
          withTiming(to, { duration: duration * length, easing: Easing.linear }, (finished) => {
            if (finished === true) scheduleOnRN(then);
          }),
        );
      };
      if (sequential) {
        run(current.region, targets.region, () => {
          if (at !== generation.current) return;
          run(current.compact, targets.compact, done);
          done();
        });
        return;
      }
      if (compactMoves) run(current.compact, targets.compact, done);
      if (regionMoves) run(current.region, targets.region, done);
      if (movementsMove) run(current.movements, targets.movements, done);
      if (running === 0) finish(at);
    };
    if (needs.size > 0 && !reduceMotion) {
      pending.current = { needs, start };
      if (fallback.current !== null) clearTimeout(fallback.current);
      fallback.current = setTimeout(start, MEASURE_FALLBACK_MS);
    } else {
      pending.current = null;
      start();
    }
    // Les cibles suffisent : le plan lit le reste dans des références.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targets.compact, targets.region, targets.movements]);

  useEffect(
    () => () => {
      generation.current += 1;
      if (fallback.current !== null) clearTimeout(fallback.current);
    },
    [],
  );

  const movementsContext = useMemo<FormatMorphMovements>(
    () => ({ mounted: mounted.movements, zone: zones.movements, onMeasured: () => measured("movements") }),
    [measured, mounted.movements, zones.movements],
  );

  return { mounted, zones, overlap, regionSlides, measured, movementsContext };
}

export type FormatCardMorph = ReturnType<typeof useFormatCardMorph>;

/** Hauteur d'une zone : fixée pendant le mouvement, libre au repos ouverte, nulle au repos fermée. */
function useZoneOuterStyle(zone: ZoneValues) {
  return useAnimatedStyle(() => {
    if (zone.moving.value === 1) {
      const height = zoneFactor(zone.advance.value, zone.opening.value, zone.curve.value) * zone.height.value;
      return { minHeight: height, maxHeight: height };
    }
    return { minHeight: 0, maxHeight: zone.advance.value === 0 ? 0 : FREE_HEIGHT };
  });
}

/** Fond et rail de la séance sous un contenu en mouvement (le rail reste continu) ; invisible au repos. */
function RailBackdrop({ railX, backgroundColor, style }: { readonly railX: number; readonly backgroundColor: string; readonly style: object }) {
  return (
    <Reanimated.View pointerEvents="none" style={[styles.backdrop, { backgroundColor }, style]}>
      <View style={[styles.rail, { left: railX }]} />
    </Reanimated.View>
  );
}

/** Contenu d'une zone : hors du flux pendant le mouvement (mesuré à sa hauteur naturelle), dans le flux au repos — basculé sur le fil UI. */
function floating(moving: number) {
  "worklet";
  return moving === 1 ? ("absolute" as const) : ("relative" as const);
}

/** Zone révélée (zone dépliée, mouvements dans la zone) : hauteur, fond et contenu pilotés par l'avancée de la zone. */
function RevealZone({
  zone,
  slides,
  railX,
  backgroundColor,
  onMeasured,
  testID,
  children,
}: {
  readonly zone: ZoneValues;
  readonly slides?: SharedValue<number>;
  readonly railX: number;
  readonly backgroundColor: string;
  readonly onMeasured: () => void;
  readonly testID: string;
  readonly children: ReactNode;
}) {
  const outer = useZoneOuterStyle(zone);
  const backdrop = useAnimatedStyle(() => ({ opacity: zone.moving.value === 1 ? 1 : 0 }));
  const inner = useAnimatedStyle(() => {
    const moving = zone.moving.value;
    if (moving !== 1) return { position: floating(0), opacity: zone.advance.value === 0 ? 0 : 1, transform: [{ translateY: 0 }] };
    const factor = zoneFactor(zone.advance.value, zone.opening.value, zone.curve.value);
    if (slides !== undefined && slides.value === 1) return { position: floating(1), opacity: 1, transform: [{ translateY: -(1 - factor) * zone.height.value }] };
    const opacity = revealOpacity(zone.advance.value);
    return { position: floating(1), opacity, transform: [{ translateY: (1 - opacity) * SHIFT }] };
  });
  const onLayout = (event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    if (height <= 0) return;
    zone.height.set(height);
    onMeasured();
  };
  return (
    <Reanimated.View style={[styles.clip, outer]} testID={testID}>
      <RailBackdrop railX={railX} backgroundColor={backgroundColor} style={backdrop} />
      <Reanimated.View onLayout={onLayout} style={[styles.content, inner]} testID={`${testID}-content`}>
        {children}
      </Reanimated.View>
    </Reanimated.View>
  );
}

/** Zone dépliée (tiroir global et mouvements). */
export function MorphRegion({
  morph,
  railX,
  backgroundColor,
  testID,
  children,
}: {
  readonly morph: FormatCardMorph;
  readonly railX: number;
  readonly backgroundColor: string;
  readonly testID: string;
  readonly children: ReactNode;
}) {
  return (
    <RevealZone zone={morph.zones.region} slides={morph.regionSlides} railX={railX} backgroundColor={backgroundColor} onMeasured={() => morph.measured("region")} testID={testID}>
      {children}
    </RevealZone>
  );
}

/** Mouvements dans la zone dépliée, tiroir global ouvert (`FormatModelScreen`). */
export function MorphMovements({ railX, backgroundColor, children }: { readonly railX: number; readonly backgroundColor: string; readonly children: ReactNode }) {
  const morph = useContext(FormatMorphContext)!;
  return (
    <RevealZone zone={morph.zone} railX={railX} backgroundColor={backgroundColor} onMeasured={morph.onMeasured} testID="format-inline-movements">
      {children}
    </RevealZone>
  );
}

/**
 * Seconde partie compacte, posée après la zone dépliée (ordre des zones, Hermann, 22/12/2026) : pendant un appui sur la carte, elle
 * recouvre la zone des mouvements (marge négative de sa hauteur courante), et sa part propre suit l'avancée `compact`.
 */
export function MorphCompact({
  morph,
  railX,
  backgroundColor,
  testID,
  children,
}: {
  readonly morph: FormatCardMorph;
  readonly railX: number;
  readonly backgroundColor: string;
  readonly testID: string;
  readonly children: ReactNode;
}) {
  const { overlap } = morph;
  const compact = morph.zones.compact;
  const region = morph.zones.region;
  const movements = morph.zones.movements;
  const covered = (): number => {
    "worklet";
    if (overlap.value === 1) return zoneFactor(region.advance.value, region.opening.value, region.curve.value) * region.height.value;
    if (overlap.value === 2) return zoneFactor(movements.advance.value, movements.opening.value, movements.curve.value) * movements.height.value;
    return 0;
  };
  const outer = useAnimatedStyle(() => {
    if (compact.moving.value !== 1) return { marginTop: 0, minHeight: 0, maxHeight: compact.advance.value === 0 ? 0 : FREE_HEIGHT };
    const own = zoneFactor(compact.advance.value, compact.opening.value, compact.curve.value);
    const { marginTop, height } = compactZoneGeometry(covered(), own, compact.height.value);
    return { marginTop, minHeight: height, maxHeight: height };
  });
  // Fond et rail sous la seule part propre de la seconde partie (la zone recouverte garde les siens).
  const backdrop = useAnimatedStyle(() => ({ top: compact.moving.value === 1 ? covered() : 0, opacity: compact.moving.value === 1 ? 1 : 0 }));
  const inner = useAnimatedStyle(() => {
    if (compact.moving.value !== 1) return { position: floating(0), opacity: compact.advance.value === 0 ? 0 : 1, transform: [{ translateY: 0 }] };
    const opacity = overlap.value === 0 ? revealOpacity(compact.advance.value) : compactOverlapOpacity(compact.advance.value);
    return { position: floating(1), opacity, transform: [{ translateY: -(1 - opacity) * (SHIFT - 2) }] };
  });
  const onLayout = (event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    if (height <= 0) return;
    compact.height.set(height);
    morph.measured("compact");
  };
  return (
    <Reanimated.View pointerEvents="none" style={[styles.clip, outer]} testID={testID}>
      <RailBackdrop railX={railX} backgroundColor={backgroundColor} style={backdrop} />
      <Reanimated.View onLayout={onLayout} style={[styles.content, inner]} testID={`${testID}-content`}>
        {children}
      </Reanimated.View>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
  // `top/left/right` sans effet dans le flux ; hors du flux (mouvement), contenu calé en haut, pleine largeur.
  content: { top: 0, left: 0, right: 0 },
  backdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  rail: { position: "absolute", top: 0, bottom: 0, width: RAIL_WIDTH, backgroundColor: RAIL_COLOR },
});
