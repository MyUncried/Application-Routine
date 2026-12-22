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
 * - une progression par zone, sur le fil UI (valeurs partagées Reanimated et styles animés, aucun LayoutAnimation) : `compact` (seconde
 *   partie compacte), `region` (zone dépliée : tiroir global et mouvements), `movements` (mouvements dans la zone, tiroir global ouvert) ;
 *   l'appui sur la carte les anime ENSEMBLE, sur la même durée et la même courbe : un seul mouvement ;
 * - hauteurs mesurées (`onLayout`) avant d'animer : une zone qui apparaît est montée hors du flux (position absolue, invisible) ; pendant le
 *   mouvement, hauteur fixée par la progression et contenu rogné ; au repos, hauteur automatique (contenu dynamique libre) ;
 * - superposition : la seconde partie compacte est posée SUR la zone des mouvements (marge négative de la hauteur courante de celle-ci) —
 *   la hauteur de la seconde partie passe ainsi continûment de la hauteur compacte à celle de la liste ; contenu compact estompé sur le
 *   premier tiers (léger décalage vers le haut), liste révélée sur les deux derniers tiers (léger décalage depuis le bas) ;
 * - interruptible : un nouvel appui repart des valeurs courantes ; aucun rendu React pendant le mouvement (seulement au départ et à la fin) ;
 * - « réduire les animations » : changement immédiat.
 * Le tiroir global ouvert ou fermé seul (bouton Réglages, mouvements repliés) garde le mouvement de tiroir existant (durée de zone,
 * contenu qui glisse avec le bord bas).
 */

/** Bézier standard de sortie (décélération). */
const MORPH_EASING = Easing.bezier(0, 0, 0.2, 1);
const DRAWER_EASING = Easing.bezier(...CIRCUIT_REVEAL_BEZIER);
/** Hauteur maximale « libre » au repos (valeur numérique : un style animé ne retire jamais une propriété). */
const FREE_HEIGHT = 100000;
/** Délai de secours d'une mesure qui n'arrive pas (temps d'attente, pas une durée de mouvement). */
const MEASURE_FALLBACK_MS = 200;
/** Décalage vertical léger des contenus qui s'estompent ou apparaissent. */
const SHIFT = 8;

/** Contenu compact : estompé sur le premier tiers du dépliage (1 → 2/3), léger décalage vers le haut. */
export function compactOverlapOpacity(progress: number): number {
  "worklet";
  return Math.min(1, Math.max(0, (progress - 2 / 3) * 3));
}

/** Liste (ou seconde partie réapparaissant seule) : révélée sur les deux derniers tiers, avec un court recouvrement (0,28 → 1). */
export function revealOpacity(progress: number): number {
  "worklet";
  return Math.min(1, Math.max(0, (progress - 0.28) / 0.72));
}

/**
 * Seconde partie posée sur la zone des mouvements : elle remonte de la hauteur courante de celle-ci (`under`) et s'étend sur cette hauteur
 * plus sa propre part — la carte grandit de `under + compact × hauteur compacte` : de la hauteur compacte (dépliage à 0) à celle de la
 * liste (dépliage à 1), sans saut.
 */
export function compactZoneGeometry(under: number, compact: number, compactHeight: number): { readonly marginTop: number; readonly height: number } {
  "worklet";
  return { marginTop: -under, height: under + compact * compactHeight };
}

type Zone = "compact" | "region" | "movements";
type Flags = Readonly<Record<Zone, boolean>>;

/** Mouvements dans la zone dépliée (tiroir global ouvert) : progression transmise par la carte à `FormatModelScreen`. */
export type FormatMorphMovements = {
  readonly mounted: boolean;
  readonly moving: boolean;
  readonly progress: SharedValue<number>;
  readonly height: SharedValue<number>;
  readonly onMeasured: () => void;
};

/** `null` hors carte de format (écran du format) : tiroir de mouvements d'origine. */
export const FormatMorphContext = createContext<FormatMorphMovements | null>(null);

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
  const compact = useSharedValue(targets.compact);
  const region = useSharedValue(targets.region);
  const movements = useSharedValue(targets.movements);
  const compactHeight = useSharedValue(0);
  const regionHeight = useSharedValue(0);
  const movementsHeight = useSharedValue(0);
  /** Recouvrement de la seconde partie : 0 aucun, 1 sur la zone dépliée, 2 sur les mouvements de la zone. */
  const overlap = useSharedValue(0);
  /** 1 : la zone dépliée bouge en tiroir (tiroir global seul) ; 0 : elle se révèle (mouvements). */
  const regionSlides = useSharedValue(0);
  const movingCompact = useSharedValue(0);
  const movingRegion = useSharedValue(0);
  const movingMovements = useSharedValue(0);
  const [mounted, setMounted] = useState<Flags>({ compact: targets.compact === 1, region: targets.region === 1, movements: targets.movements === 1 });
  const [moving, setMoving] = useState<Flags>({ compact: false, region: false, movements: false });
  const last = useRef({ expanded, settingsOpen, ...targets });
  const generation = useRef(0);
  const targetsRef = useRef(targets);
  targetsRef.current = targets;
  const pending = useRef<{ readonly needs: Set<Zone>; readonly start: () => void } | null>(null);
  const fallback = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(mounted);
  mountedRef.current = mounted;
  const movingRef = useRef(moving);
  movingRef.current = moving;

  const finish = useCallback(
    (at: number) => {
      if (at !== generation.current) return;
      const target = targetsRef.current;
      movingCompact.set(0);
      movingRegion.set(0);
      movingMovements.set(0);
      overlap.set(0);
      setMoving({ compact: false, region: false, movements: false });
      setMounted({ compact: target.compact === 1, region: target.region === 1, movements: target.movements === 1 });
    },
    [movingCompact, movingMovements, movingRegion, overlap],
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
    const anyMoving = movingRef.current.compact || movingRef.current.region || movingRef.current.movements;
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
    if (!movementsMove) movements.set(targets.movements);
    const nextMoving = {
      compact: movingRef.current.compact || compactMoves,
      region: movingRef.current.region || regionMoves,
      movements: movingRef.current.movements || movementsMove,
    };
    movingCompact.set(nextMoving.compact ? 1 : 0);
    movingRegion.set(nextMoving.region ? 1 : 0);
    movingMovements.set(nextMoving.movements ? 1 : 0);
    setMoving(nextMoving);
    setMounted({
      compact: was.compact || targets.compact === 1,
      region: was.region || targets.region === 1,
      movements: was.movements || targets.movements === 1,
    });
    const morph = { duration: reduceMotion ? 0 : MOTION_MORPH_MS, easing: MORPH_EASING };
    const drawer = { duration: reduceMotion ? 0 : MOTION_ZONE_MS, easing: DRAWER_EASING };
    const start = () => {
      if (at !== generation.current) return;
      pending.current = null;
      if (fallback.current !== null) clearTimeout(fallback.current);
      fallback.current = null;
      if (reduceMotion) {
        compact.set(targets.compact);
        region.set(targets.region);
        movements.set(targets.movements);
        finish(at);
        return;
      }
      let running = 0;
      const done = () => {
        running -= 1;
        if (running === 0) finish(at);
      };
      const run = (value: SharedValue<number>, to: number, config: typeof morph, then: () => void) => {
        running += 1;
        value.set(
          withTiming(to, config, (finished) => {
            if (finished === true) scheduleOnRN(then);
          }),
        );
      };
      if (sequential) {
        run(region, targets.region, morph, () => {
          if (at !== generation.current) return;
          run(compact, targets.compact, morph, done);
          done();
        });
        return;
      }
      const config = movementGesture ? morph : drawer;
      if (compactMoves) run(compact, targets.compact, config, done);
      if (regionMoves) run(region, targets.region, config, done);
      if (movementsMove) run(movements, targets.movements, config, done);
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
    () => ({ mounted: mounted.movements, moving: moving.movements, progress: movements, height: movementsHeight, onMeasured: () => measured("movements") }),
    [measured, mounted.movements, moving.movements, movements, movementsHeight],
  );

  return {
    mounted,
    moving,
    values: { compact, region, movements, compactHeight, regionHeight, movementsHeight, overlap, regionSlides, movingCompact, movingRegion },
    measured,
    movementsContext,
  };
}

export type FormatCardMorph = ReturnType<typeof useFormatCardMorph>;

/** Rail de la séance et fond de la zone, sous un contenu en mouvement (le rail reste continu). */
function RailBackdrop({ railX, backgroundColor, style }: { readonly railX: number; readonly backgroundColor: string; readonly style?: object }) {
  return (
    <Reanimated.View pointerEvents="none" style={[styles.backdrop, { backgroundColor }, style]}>
      <View style={[styles.rail, { left: railX }]} />
    </Reanimated.View>
  );
}

/** Zone dépliée (tiroir global et mouvements) : hauteur et contenu pilotés par la progression `region`. */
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
  const { region, regionHeight, regionSlides, movingRegion } = morph.values;
  const moving = morph.moving.region;
  const outer = useAnimatedStyle(() => {
    const height = region.value * regionHeight.value;
    return movingRegion.value === 1 ? { minHeight: height, maxHeight: height } : { minHeight: 0, maxHeight: FREE_HEIGHT };
  });
  const inner = useAnimatedStyle(() => {
    if (movingRegion.value !== 1) return { opacity: 1, transform: [{ translateY: 0 }] };
    if (regionSlides.value === 1) return { opacity: 1, transform: [{ translateY: -(1 - region.value) * regionHeight.value }] };
    const opacity = revealOpacity(region.value);
    return { opacity, transform: [{ translateY: (1 - opacity) * SHIFT }] };
  });
  const onLayout = (event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    if (height <= 0) return;
    regionHeight.set(height);
    morph.measured("region");
  };
  return (
    <Reanimated.View style={[styles.clip, outer]} testID={testID}>
      {moving ? <RailBackdrop railX={railX} backgroundColor={backgroundColor} /> : null}
      <Reanimated.View onLayout={onLayout} style={[moving ? styles.floating : null, inner]} testID={`${testID}-content`}>
        {children}
      </Reanimated.View>
    </Reanimated.View>
  );
}

/**
 * Seconde partie compacte, posée après la zone dépliée (ordre des zones, Hermann, 22/12/2026) : pendant un appui sur la carte, elle
 * recouvre la zone des mouvements (marge négative de sa hauteur courante), et sa hauteur propre suit la progression `compact`.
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
  const { compact, compactHeight, region, regionHeight, movements, movementsHeight, overlap, movingCompact } = morph.values;
  const moving = morph.moving.compact;
  const covered = (): number => {
    "worklet";
    if (overlap.value === 1) return region.value * regionHeight.value;
    if (overlap.value === 2) return movements.value * movementsHeight.value;
    return 0;
  };
  const outer = useAnimatedStyle(() => {
    if (movingCompact.value !== 1) return { marginTop: 0, minHeight: 0, maxHeight: FREE_HEIGHT };
    const { marginTop, height } = compactZoneGeometry(covered(), compact.value, compactHeight.value);
    return { marginTop, minHeight: height, maxHeight: height };
  });
  // Fond et rail sous la seule part propre de la seconde partie (la zone recouverte garde les siens).
  const backdrop = useAnimatedStyle(() => ({ top: movingCompact.value === 1 ? covered() : 0 }));
  const inner = useAnimatedStyle(() => {
    if (movingCompact.value !== 1) return { opacity: 1, transform: [{ translateY: 0 }] };
    const opacity = overlap.value === 0 ? revealOpacity(compact.value) : compactOverlapOpacity(compact.value);
    return { opacity, transform: [{ translateY: -(1 - opacity) * (SHIFT - 2) }] };
  });
  const onLayout = (event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    if (height <= 0) return;
    compactHeight.set(height);
    morph.measured("compact");
  };
  return (
    <Reanimated.View pointerEvents="none" style={[styles.clip, outer]} testID={testID}>
      {moving ? <RailBackdrop railX={railX} backgroundColor={backgroundColor} style={backdrop} /> : null}
      <Reanimated.View onLayout={onLayout} style={[moving ? styles.floating : null, inner]} testID={`${testID}-content`}>
        {children}
      </Reanimated.View>
    </Reanimated.View>
  );
}

/** Mouvements dans la zone dépliée, tiroir global ouvert (`FormatModelScreen`) : hauteur et contenu pilotés par `movements`. */
export function MorphMovements({ railX, backgroundColor, children }: { readonly railX: number; readonly backgroundColor: string; readonly children: ReactNode }) {
  const morph = useContext(FormatMorphContext)!;
  const { progress, height: naturalHeight, moving } = morph;
  const movingValue = useSharedValue(moving ? 1 : 0);
  useLayoutEffect(() => {
    movingValue.set(moving ? 1 : 0);
  }, [moving, movingValue]);
  const outer = useAnimatedStyle(() => {
    const height = progress.value * naturalHeight.value;
    return movingValue.value === 1 ? { minHeight: height, maxHeight: height } : { minHeight: 0, maxHeight: FREE_HEIGHT };
  });
  const inner = useAnimatedStyle(() => {
    if (movingValue.value !== 1) return { opacity: 1, transform: [{ translateY: 0 }] };
    const opacity = revealOpacity(progress.value);
    return { opacity, transform: [{ translateY: (1 - opacity) * SHIFT }] };
  });
  const onLayout = (event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    if (height <= 0) return;
    naturalHeight.set(height);
    morph.onMeasured();
  };
  return (
    <Reanimated.View style={[styles.clip, outer]} testID="format-inline-movements">
      {moving ? <RailBackdrop railX={railX} backgroundColor={backgroundColor} /> : null}
      <Reanimated.View onLayout={onLayout} style={[moving ? styles.floating : null, inner]} testID="format-inline-movements-content">
        {children}
      </Reanimated.View>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
  floating: { position: "absolute", top: 0, left: 0, right: 0 },
  backdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  rail: { position: "absolute", top: 0, bottom: 0, width: RAIL_WIDTH, backgroundColor: RAIL_COLOR },
});
