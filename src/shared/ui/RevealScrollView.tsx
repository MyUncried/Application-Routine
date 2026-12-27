import { createContext, useCallback, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { View, type ScrollViewProps } from "react-native";
import Reanimated, { scrollTo, useAnimatedReaction, useAnimatedRef, useAnimatedStyle, useSharedValue, withTiming, type EasingFunction, type EasingFunctionFactory } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { closingPlan, openingPlan, revealAt, type RevealMetrics, type RevealPlan } from "./revealPlan";

/**
 * Zone qui défile capable de « dévoiler » un tiroir — composant partagé (recette du 27/12/2026, Hermann : « Fait un composant propre
 * d'un point de vue de code et de sa structure, si possible réutilisable »).
 *
 * Un tiroir qui le demande (`useRevealScroll().run`, voir `PeriodDrawer` et sa prop `revealAnchor`) amène à son ouverture la ligne qui
 * l'ouvre en haut de la zone visible, le tiroir entier dessous, et ramène tout à sa place à la fermeture. Hauteur de la zone visible et
 * position de défilement sont menées par une seule progression, sur le fil de l'interface, avec la durée et la courbe du tiroir : un seul
 * mouvement, sans défilement animé d'iOS ni mesure posée après coup (analyse :
 * `.github/orchestration/reports/2026-12-27_ANALYSE-DEFILEMENT-MODALE.md`).
 *
 * Sans demande de dévoilement, c'est la `ScrollView` habituelle (même primitive, version Reanimated) : rien ne change.
 */

/** Demande d'un tiroir : son ouverture ou sa fermeture, sa hauteur, la ligne qui l'ouvre, la durée et la courbe de son mouvement. */
export type RevealRequest = {
  readonly open: boolean;
  readonly height: number;
  readonly anchor: RefObject<View | null>;
  readonly duration: number;
  readonly easing: EasingFunction | EasingFunctionFactory;
};

type RevealController = { readonly run: (request: RevealRequest) => void };

const RevealScrollContext = createContext<RevealController | null>(null);
export const RevealScrollProvider = RevealScrollContext.Provider;
export { RevealScrollContext };

/** Hauteur « libre » de la zone visible (bornée seulement par son conteneur). */
const FREE = 1_000_000;

export function RevealScrollView({
  maxViewportHeight,
  onRevealChange,
  children,
  onScroll,
  onLayout,
  onContentSizeChange,
  ...scrollProps
}: Omit<ScrollViewProps, "children"> & {
  /** Hauteur maximale de la zone visible au moment du dévoilement (lue à l'ouverture, après `onRevealChange(true)`). */
  readonly maxViewportHeight: () => number;
  /** Dévoilement en cours ou tiroir dévoilé ouvert (vrai), puis revenu à l'état d'avant (faux). */
  readonly onRevealChange?: (active: boolean) => void;
  readonly children: ReactNode;
}) {
  const scrollRef = useAnimatedRef<Reanimated.ScrollView>();
  const contentRef = useRef<View>(null);
  const metrics = useRef<RevealMetrics>({ offset: 0, viewport: 0, content: 0 });
  /** État d'avant l'ouverture, rétabli à la fermeture. */
  const before = useRef<RevealMetrics | null>(null);
  const plan = useSharedValue<RevealPlan>({ fromViewport: 0, toViewport: 0, fromOffset: 0, toOffset: 0 });
  const progress = useSharedValue(0);
  /** Zone visible menée par le plan (vrai) ou libre (faux). */
  const driving = useSharedValue(false);
  const changeRef = useRef(onRevealChange);
  const maxRef = useRef(maxViewportHeight);
  useLayoutEffect(() => {
    changeRef.current = onRevealChange;
    maxRef.current = maxViewportHeight;
  });

  useAnimatedReaction(
    () => progress.value,
    (t, previous) => {
      if (!driving.value || previous === null || t === previous) return;
      scrollTo(scrollRef, 0, revealAt(plan.value, t).offset, false);
    },
  );
  const viewportStyle = useAnimatedStyle(() => ({ maxHeight: driving.value ? revealAt(plan.value, progress.value).viewport : FREE }));

  const released = useCallback(() => {
    before.current = null;
    changeRef.current?.(false);
  }, []);

  const run = useCallback(
    ({ open, height, anchor, duration, easing }: RevealRequest) => {
      const start = (next: RevealPlan, onDone?: () => void) => {
        plan.set(next);
        driving.set(true);
        progress.set(0);
        progress.set(
          withTiming(1, { duration, easing }, (finished) => {
            if (finished === true && onDone !== undefined) scheduleOnRN(onDone);
          }),
        );
      };
      if (open) {
        if (before.current === null) before.current = metrics.current;
        changeRef.current?.(true);
        const target = anchor.current;
        const container = contentRef.current;
        if (target === null || container === null) return;
        target.measureLayout(container, (_x, y) => start(openingPlan(metrics.current, height, y, maxRef.current())));
        return;
      }
      const saved = before.current;
      if (saved === null) return;
      const current = { ...metrics.current, viewport: driving.value ? revealAt(plan.value, progress.value).viewport : metrics.current.viewport };
      start(closingPlan(current, height, saved, maxRef.current()), () => {
        driving.set(false);
        released();
      });
    },
    [driving, plan, progress, released],
  );
  const controller = useMemo(() => ({ run }), [run]);

  return (
    <Reanimated.ScrollView
      {...scrollProps}
      ref={scrollRef}
      style={[scrollProps.style, viewportStyle]}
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
      <View ref={contentRef} collapsable={false}>
        <RevealScrollProvider value={controller}>{children}</RevealScrollProvider>
      </View>
    </Reanimated.ScrollView>
  );
}
