import { createContext, useCallback, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { StyleSheet, View, type ScrollViewProps } from "react-native";
import Reanimated, { scrollTo, useAnimatedRef, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming, type EasingFunction, type EasingFunctionFactory, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets";

import { closingPlan, openingPlan, revealFrame, settledPlan, type RevealMetrics, type RevealPlan } from "./revealPlan";

/**
 * Zone qui défile capable de « dévoiler » un tiroir — composant partagé (recette du 27/12/2026, Hermann : « Fait un composant propre
 * d'un point de vue de code et de sa structure, si possible réutilisable »).
 *
 * Un tiroir qui le demande (`PeriodDrawer` et sa prop `revealAnchor`) amène à son ouverture la ligne qui l'ouvre en haut de la zone
 * visible, le tiroir entier dessous, et ramène tout à sa place à la fermeture.
 *
 * Recette du 27/12/2026 (Hermann : « Ça n'a rien de fluide » ; mesure image par image et moniteur de performance : la mise en page
 * recalculée à chaque image faisait tomber l'affichage à une image sur trois) : animation par déplacements seulement. La mise en page
 * du tiroir ouvert est posée une seule fois — au début de l'ouverture, à la fin de la fermeture — dans la même image que les
 * déplacements qui la compensent ; pendant le mouvement, seuls des déplacements changent (haut de la zone, contenu et, via `lift`, ce
 * qui surmonte la zone), sur le fil de l'interface. [Hauteur et défilement menés image par image — remplacé.]
 *
 * Le bas de la zone est supposé fixe pendant le dévoilement (carte au bas figé : `PlanningPopover`, `onRevealChange`).
 * Sans demande de dévoilement, c'est la `ScrollView` habituelle (même primitive, version Reanimated) : rien ne change.
 */

/**
 * Demande d'un tiroir : ouverture ou fermeture, hauteur, ligne qui l'ouvre, durée et courbe de son mouvement, ouverture du tiroir
 * (0 fermé, 1 ouvert — posée par la zone dans la même image que ses déplacements) et fin du mouvement.
 */
export type RevealRequest = {
  readonly open: boolean;
  readonly height: number;
  readonly anchor: RefObject<View | null>;
  readonly duration: number;
  readonly easing: EasingFunction | EasingFunctionFactory;
  readonly drawer: SharedValue<number>;
  readonly onDone: (opened: boolean) => void;
};

/** Vrai : la zone mène le mouvement du tiroir ; faux : le tiroir s'anime seul. */
type RevealController = { readonly run: (request: RevealRequest) => boolean };

export const RevealScrollContext = createContext<RevealController | null>(null);

/** Hauteur « libre » de la zone visible (bornée seulement par son conteneur). */
const FREE = 1_000_000;
const IDLE: RevealPlan = { layoutViewport: 0, fromViewport: 0, toViewport: 0, fromOffset: 0, toOffset: 0 };

/**
 * État d'un dévoilement, partageable avec le conteneur de la zone : `lift` (décalage vers le bas du haut de la zone) s'applique aussi à
 * ce qui la surmonte (fond, en-tête), calculé dans la même image que les déplacements de la zone.
 */
export type RevealState = {
  readonly plan: SharedValue<RevealPlan>;
  readonly progress: SharedValue<number>;
  /** Mise en page du tiroir ouvert posée (vrai) ou zone libre (faux). */
  readonly active: SharedValue<boolean>;
  readonly lift: SharedValue<number>;
  readonly shift: SharedValue<number>;
};

export function useRevealState(): RevealState {
  const plan = useSharedValue<RevealPlan>(IDLE);
  const progress = useSharedValue(0);
  const active = useSharedValue(false);
  const lift = useDerivedValue(() => (active.value ? revealFrame(plan.value, progress.value).lift : 0));
  const shift = useDerivedValue(() => (active.value ? revealFrame(plan.value, progress.value).shift : 0));
  return useMemo(() => ({ plan, progress, active, lift, shift }), [plan, progress, active, lift, shift]);
}

export function RevealScrollView({
  maxViewportHeight,
  onRevealChange,
  state,
  children,
  style,
  onScroll,
  onLayout,
  onContentSizeChange,
  ...scrollProps
}: Omit<ScrollViewProps, "children"> & {
  /** Hauteur maximale de la zone visible au moment du dévoilement (lue à l'ouverture, après `onRevealChange(true)`). */
  readonly maxViewportHeight: () => number;
  /** Dévoilement en cours ou tiroir dévoilé ouvert (vrai), puis revenu à l'état d'avant (faux). */
  readonly onRevealChange?: (active: boolean) => void;
  /** État du dévoilement créé par le conteneur (`useRevealState`), pour déplacer avec la zone ce qui la surmonte. */
  readonly state?: RevealState;
  readonly children: ReactNode;
}) {
  const scrollRef = useAnimatedRef<Reanimated.ScrollView>();
  const contentRef = useRef<View>(null);
  const metrics = useRef<RevealMetrics>({ offset: 0, viewport: 0, content: 0 });
  /** État d'avant l'ouverture, rétabli à la fermeture. */
  const before = useRef<RevealMetrics | null>(null);
  const ownState = useRevealState();
  const { plan, progress, active, lift, shift } = state ?? ownState;
  const changeRef = useRef(onRevealChange);
  const maxRef = useRef(maxViewportHeight);
  useLayoutEffect(() => {
    changeRef.current = onRevealChange;
    maxRef.current = maxViewportHeight;
  });

  const clipStyle = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }] }));
  const scrollStyle = useAnimatedStyle(() => ({ maxHeight: active.value ? plan.value.layoutViewport : FREE, transform: [{ translateY: -lift.value }] }));
  const contentStyle = useAnimatedStyle(() => ({ transform: [{ translateY: shift.value }] }));

  const run = useCallback(
    ({ open, height, anchor, duration, easing, drawer, onDone }: RevealRequest) => {
      if (open) {
        const target = anchor.current;
        const container = contentRef.current;
        if (target === null || container === null) return false;
        if (before.current === null) before.current = metrics.current;
        changeRef.current?.(true);
        const opened = () => onDone(true);
        target.measureLayout(container, (_x, y) => {
          const next = openingPlan(metrics.current, height, y, maxRef.current());
          // Une seule image : tiroir ouvert, zone à sa hauteur d'arrivée, déplacements qui montrent encore l'état de départ.
          scheduleOnUI(() => {
            "worklet";
            plan.value = next;
            progress.value = 0;
            active.value = true;
            drawer.value = 1;
            progress.value = withTiming(1, { duration, easing }, (finished) => {
              if (finished !== true) return;
              // Arrivée : position d'arrivée posée, plus rien à décaler — même image.
              scrollTo(scrollRef, 0, next.toOffset, false);
              plan.value = settledPlan(next);
              scheduleOnRN(opened);
            });
          });
        });
        return true;
      }
      if (before.current === null) return false;
      const next = closingPlan(metrics.current, height, before.current, maxRef.current());
      const closed = () => {
        before.current = null;
        onDone(false);
        changeRef.current?.(false);
      };
      scheduleOnUI(() => {
        "worklet";
        plan.value = next;
        progress.value = 0;
        active.value = true;
        progress.value = withTiming(1, { duration, easing }, (finished) => {
          if (finished !== true) return;
          // Arrivée : tiroir fermé, zone libre, position d'arrivée posée — même image.
          drawer.value = 0;
          active.value = false;
          scrollTo(scrollRef, 0, next.toOffset, false);
          scheduleOnRN(closed);
        });
      });
      return true;
    },
    [active, plan, progress, scrollRef],
  );
  const controller = useMemo(() => ({ run }), [run]);

  return (
    <Reanimated.View style={[style, styles.clip, clipStyle]}>
      <Reanimated.ScrollView
        {...scrollProps}
        ref={scrollRef}
        style={[styles.scroll, scrollStyle]}
        scrollEventThrottle={16}
        onScroll={(event) => {
          metrics.current = { ...metrics.current, offset: event.nativeEvent.contentOffset.y };
          onScroll?.(event);
        }}
        onLayout={(event) => {
          metrics.current = { ...metrics.current, viewport: event.nativeEvent.layout.height };
          onLayout?.(event);
        }}
        onContentSizeChange={(width, height) => {
          metrics.current = { ...metrics.current, content: height };
          onContentSizeChange?.(width, height);
        }}
      >
        <Reanimated.View ref={contentRef} collapsable={false} style={contentStyle}>
          <RevealScrollContext.Provider value={controller}>{children}</RevealScrollContext.Provider>
        </Reanimated.View>
      </Reanimated.ScrollView>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  // Fenêtre de la zone : son haut descend avec `lift`, la `ScrollView` remonte d'autant (elle ne bouge pas à l'écran).
  clip: { overflow: "hidden" },
  scroll: { flexShrink: 1 },
});
