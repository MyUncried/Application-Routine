/**
 * PRE-9 (story B.4) — pièces du glisser-déposer d'une disposition générale :
 * - `useBlockDragGesture` : geste d'un bloc saisi par son en-tête (Circuit, Cycle) — appui long (porté
 *   par l'en-tête, `Pressable`), puis suivi du doigt par le système de répondeurs natif, comme la carte
 *   d'occurrence (`CompositionActivityRow`) : mêmes primitives, même défilement automatique ;
 * - `VanishingBlock` : retrait progressif d'un conteneur vidé par une dépose (précision de Hermann du
 *   30/10/2026, ch07 « Retrait d'un Circuit » : « effacement progressif et lent du Circuit retiré, puis
 *   remontée douce des éléments suivants ») — fondu, PUIS fermeture de sa place ;
 * - [`LayoutDropLine` : repère d'insertion de la destination (éclairage, COMP §6) — retiré par la
 *   recette iPhone n° 2 du 31/10/2026 (Hermann : « Je ne veux pas d'encadré bleu et de trait
 *   d'insertion ») : la destination est montrée par le déplacement des voisins et des bords des
 *   conteneurs, `layoutDragShifts.ts`] ;
 * - `CardMotionBlock` (B.5) : carte supprimée (fondu puis fermeture de sa place) ou copie qui apparaît
 *   (ouverture de sa place et fondu), aux durées de l'ancien modèle (D-441, D-442, D-443).
 * Le dernier membre supprimé d'un conteneur emporte le conteneur, retiré par `VanishingBlock` (B.5).
 */

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent, type ViewProps } from "react-native";
import Reanimated, { Easing as ReanimatedEasing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { CIRCUIT_REVEAL_DURATION_MS } from "@/features/sessions/CircuitHeader";
import { LONG_PRESS_DELAY_MS, TOUCH_SLOP } from "@/features/sessions/compositionGesture";
import {
  MOTION_APPEAR_DURATION_MS,
  MOTION_FADE_DURATION_MS,
  MOTION_FADE_TO_SLIDE_DELAY_MS,
  MOTION_SHIFT_DURATION_MS,
} from "@/features/sessions/compositionMotion";
import { deferFingerReset } from "@/features/sessions/useAnimatedShift";
import type { DragAutoScroll } from "@/features/sessions/useDragAutoScroll";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";
import { MOTION_FADE_MS } from "@/shared/ui/motion";

/**
 * Durées du retrait d'un conteneur vidé (valeurs de conception, Figma muet), alignées sur les
 * mouvements du Circuit de la contre-recette du 30/10 : fondu à la durée du repli (900 ms), puis
 * fermeture de la place à la durée du déploiement (700 ms). « Réduire les animations » : immédiat.
 */
export const LAYOUT_VANISH_FADE_MS = MOTION_FADE_MS; // Règle générale des mouvements (06/12/2026, motion.ts). [Avant : CIRCUIT_HIDE_DURATION_MS — remplacé.]
export const LAYOUT_VANISH_CLOSE_MS = CIRCUIT_REVEAL_DURATION_MS;
const VANISH_EASING = ReanimatedEasing.bezier(0.4, 0, 0.2, 1);

type BlockDragCallbacks = {
  /** Début du glisser ; `false` : refusé (un autre élément est saisi, géométrie incomplète). */
  readonly onStart: () => boolean;
  /**
   * Translation du bloc (doigt et défilement accumulé). Recette du 04/12/2026 : un nombre rendu est la translation à afficher
   * (bornée au haut de l'emplacement le plus haut) ; sinon, celle du doigt.
   */
  readonly onMove: (translationY: number) => number | void;
  readonly onEnd: (translationY: number) => void;
  /** Recette n° 2 du 31/10 : translation atteinte, d'où le bloc revient à sa place. */
  readonly onCancel: (translationY: number) => void;
  readonly autoScroll: DragAutoScroll;
  /**
   * Recette iPhone n° 3 du 03/11/2026 (autres constats, Hermann : « l'appui long doit être actif sur toute
   * la surface du circuit ») — appui long sur la SURFACE du bloc (marges, écarts entre cartes, ligne des
   * noms du Circuit replié, textes non interactifs de l'en-tête) : appelé après `LONG_PRESS_DELAY_MS`
   * sans mouvement au-delà de `TOUCH_SLOP`. Le bloc ne devient répondeur que pour un toucher qu'aucun
   * descendant n'a pris (le système de répondeurs interroge d'abord le plus profond) : une carte
   * d'Exercice, les cibles de l'en-tête et le défilement gardent leurs gestes. Absent : inchangé.
   */
  readonly onSurfaceLongPress?: () => void;
};

/**
 * Geste d'un bloc saisi par appui long : `begin` est appelé par l'appui long de l'en-tête ; les
 * gestionnaires (`handlers`) sont posés sur la vue du bloc, qui reçoit les touchers de ses
 * descendants (`onTouch*` sont dispatchés aux ancêtres) et capte le répondeur une fois le glisser
 * engagé. `translation` : valeur animée à appliquer au bloc.
 */
export function useBlockDragGesture({ onStart, onMove, onEnd, onCancel, autoScroll, onSurfaceLongPress }: BlockDragCallbacks) {
  const [translation] = useState(() => new Animated.Value(0));
  const originRef = useRef<number | null>(null);
  const fingerDyRef = useRef(0);
  const translationRef = useRef(0);
  const draggingRef = useRef(false);
  const callbacks = useRef({ onMove, onEnd, onCancel, onSurfaceLongPress });
  useEffect(() => {
    callbacks.current = { onMove, onEnd, onCancel, onSurfaceLongPress };
  }, [onCancel, onEnd, onMove, onSurfaceLongPress]);
  /** Recette n° 3 du 03/11 : appui long de surface en attente (minuterie) et point de départ du toucher. */
  const surfaceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const surfaceStartRef = useRef<{ readonly x: number; readonly y: number } | null>(null);
  const clearSurfaceTimer = useCallback(() => {
    if (surfaceTimerRef.current !== null) clearTimeout(surfaceTimerRef.current);
    surfaceTimerRef.current = null;
    surfaceStartRef.current = null;
  }, []);
  useEffect(() => clearSurfaceTimer, [clearSurfaceTimer]);
  // Bloc démonté pendant son glisser : geste annulé.
  useEffect(
    () => () => {
      if (draggingRef.current) {
        draggingRef.current = false;
        callbacks.current.onCancel(translationRef.current);
      }
    },
    [],
  );

  const apply = useCallback(
    (value: number) => {
      // Recette du 04/12/2026 (« soubresaut au déplacement ») : le bloc affiche la translation rendue par l'écran, et la dépose
      // part de celle-ci. [Translation du doigt posée telle quelle avant l'appel — remplacé.]
      const shown = callbacks.current.onMove(value);
      const next = typeof shown === "number" ? shown : value;
      translationRef.current = next;
      translation.setValue(next);
    },
    [translation],
  );

  const begin = useCallback(() => {
    if (draggingRef.current || !onStart()) return;
    draggingRef.current = true;
    autoScroll.attach((scrollDelta) => apply(fingerDyRef.current + scrollDelta));
    if (originRef.current !== null) autoScroll.track(originRef.current + fingerDyRef.current);
  }, [apply, autoScroll, onStart]);

  const track = useCallback(
    (event: GestureResponderEvent) => {
      if (originRef.current === null) return;
      fingerDyRef.current = event.nativeEvent.pageY - originRef.current;
      if (draggingRef.current) apply(fingerDyRef.current + autoScroll.track(event.nativeEvent.pageY));
    },
    [apply, autoScroll],
  );

  const finish = useCallback(
    (event?: GestureResponderEvent) => {
      if ((event?.nativeEvent.touches?.length ?? 0) > 0) return;
      originRef.current = null;
      if (!draggingRef.current) return;
      draggingRef.current = false;
      const value = translationRef.current;
      // Recette n° 2 du 31/10 : l'écran pose d'abord la translation du registre qui relaie celle du
      // doigt (retour ou mise en place animés), puis celle-ci est remise à 0, dans la même tâche.
      // e4-deplacement@v5 : remise à 0 juste après la pose du registre (`deferFingerReset`).
      const flushReset = deferFingerReset(() => translation.setValue(0));
      callbacks.current.onEnd(value);
      flushReset();
    },
    [translation],
  );

  const cancel = useCallback(() => {
    originRef.current = null;
    if (!draggingRef.current) return;
    draggingRef.current = false;
    callbacks.current.onCancel(translationRef.current);
    translation.setValue(0);
  }, [translation]);

  const handlers: ViewProps = {
    onTouchStart: (event) => {
      if (draggingRef.current) return;
      originRef.current = event.nativeEvent.pageY;
      fingerDyRef.current = 0;
      translationRef.current = 0;
    },
    onTouchMove: track,
    onTouchEnd: finish,
    onTouchCancel: cancel,
    onMoveShouldSetResponderCapture: () => draggingRef.current,
    onResponderMove: (event) => {
      // Recette n° 3 : un mouvement au-delà de la tolérance avant le délai n'est pas un appui long.
      const start = surfaceStartRef.current;
      if (
        start !== null &&
        Math.max(Math.abs(event.nativeEvent.pageX - start.x), Math.abs(event.nativeEvent.pageY - start.y)) > TOUCH_SLOP
      ) {
        clearSurfaceTimer();
      }
      track(event);
    },
    onResponderRelease: (event) => {
      clearSurfaceTimer();
      finish(event);
    },
    onResponderTerminationRequest: () => !draggingRef.current,
    onResponderTerminate: () => {
      clearSurfaceTimer();
      cancel();
    },
    ...(onSurfaceLongPress === undefined
      ? {}
      : {
          // Recette n° 3 : toucher non pris par un descendant — le bloc le garde pour l'appui long de surface.
          // Toujours vrai : déjà répondeur pendant le glisser, le bloc le reste (aucun transfert).
          onStartShouldSetResponder: () => true,
          onResponderGrant: (event: GestureResponderEvent) => {
            clearSurfaceTimer();
            if (draggingRef.current) return;
            surfaceStartRef.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY };
            surfaceTimerRef.current = setTimeout(() => {
              surfaceTimerRef.current = null;
              surfaceStartRef.current = null;
              callbacks.current.onSurfaceLongPress?.();
            }, LONG_PRESS_DELAY_MS);
          },
        }),
  };
  return { begin, handlers, translation };
}

/**
 * Conteneur vidé par une dépose, encore rendu à sa place : fondu jusqu'à transparence
 * (`LAYOUT_VANISH_FADE_MS`), puis fermeture de sa hauteur et de l'écart qui le suit (`gap`) —
 * les éléments suivants remontent sans saut (`LAYOUT_VANISH_CLOSE_MS`) ; `onDone` à la fin.
 */
export function VanishingBlock({ gap, onDone, testID, children }: { gap: number; onDone: () => void; testID: string; children: ReactNode }) {
  const reduceMotion = useReduceMotion();
  const opacity = useSharedValue(1);
  const closing = useSharedValue(0);
  const height = useSharedValue(0);
  const [phase, setPhase] = useState<"FADE" | "CLOSE">("FADE");
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);
  useEffect(() => {
    if (reduceMotion) {
      done.current();
      return;
    }
    const finishClose = () => done.current();
    const startClose = () => {
      setPhase("CLOSE");
      closing.set(withTiming(1, { duration: LAYOUT_VANISH_CLOSE_MS, easing: VANISH_EASING }, (finished) => {
        if (finished === true) scheduleOnRN(finishClose);
      }));
    };
    opacity.set(withTiming(0, { duration: LAYOUT_VANISH_FADE_MS, easing: VANISH_EASING }, (finished) => {
      if (finished === true) scheduleOnRN(startClose);
    }));
  }, [closing, opacity, reduceMotion]);
  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    maxHeight: closing.value <= 0 || height.value <= 0 ? undefined : (1 - closing.value) * height.value,
    marginBottom: -closing.value * gap,
  }));
  const onLayout = useCallback(
    (event: LayoutChangeEvent) => {
      if (closing.get() <= 0) height.set(event.nativeEvent.layout.height);
    },
    [closing, height],
  );
  return (
    <Reanimated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[phase === "CLOSE" ? styles.clip : null, style]}
      onLayout={onLayout}
      testID={testID}
    >
      {children}
    </Reanimated.View>
  );
}

/**
 * PRE-9 (story B.5) — durées et courbes de la carte supprimée ou dupliquée dans une disposition
 * générale : celles de l'ancien modèle (story 7.6 / 7.7, D-441, D-442, D-443, `compositionMotion.ts`).
 * Suppression : fondu de 450 ms, la place se referme à partir de 200 ms en 320 ms (les éléments
 * suivants remontent pendant la fin du fondu) ; duplication : la place s'ouvre en 320 ms pendant que la
 * copie apparaît en fondu de 450 ms. « Réduire les animations » : immédiat.
 */
const CARD_SHIFT_EASING = ReanimatedEasing.bezier(0.33, 1, 0.68, 1);
const CARD_FADE_EASING = ReanimatedEasing.bezier(0.4, 0, 0.2, 1);
/** Recette iPhone du 09/12/2026 (Dupliquer) : délai au-delà duquel la copie s'ouvre même sans mesure reçue (voir `CardMotionBlock`). */
const APPEARING_MEASURE_FALLBACK_MS = 150;
/** Hauteur maximale « libre » d'une carte au repos (aucune contrainte ; `undefined` n'est pas appliqué par Reanimated). */
const CARD_MOTION_UNCONSTRAINED_HEIGHT = 100000;

/** Mouvement d'une carte : au repos, en disparition (suppression), en apparition (copie). */
export type CardMotionMode = "IDLE" | "LEAVING" | "APPEARING";

/**
 * Carte d'une disposition générale, toujours enveloppée (aucun remontage quand le mouvement commence
 * ou se termine) : au repos, transparent pour la mise en page ; en disparition, fondu puis fermeture
 * de sa hauteur et de l'écart qui la suit (`gap`) ; en apparition (au montage de la copie), ouverture
 * de sa place depuis 0 et fondu entrant. `onDone` à la fin du mouvement. La hauteur naturelle est
 * relevée sur la vue intérieure (non contrainte par la hauteur bornée de l'enveloppe). `style` et
 * `onLayout` : ceux de l'enveloppe, élément de la liste (sa position y est mesurée).
 */
export function CardMotionBlock({
  mode,
  gap,
  onDone,
  style: outerStyle,
  onLayout,
  testID,
  children,
}: {
  mode: CardMotionMode;
  gap: number;
  onDone: () => void;
  style?: ViewProps["style"];
  onLayout?: (event: LayoutChangeEvent) => void;
  testID: string;
  children: ReactNode;
}) {
  const reduceMotion = useReduceMotion();
  const opacity = useSharedValue(mode === "APPEARING" ? 0 : 1);
  /** 0 : place ouverte ; 1 : place refermée. */
  const closing = useSharedValue(mode === "APPEARING" ? 1 : 0);
  const height = useSharedValue(0);
  /**
   * Recette iPhone n° 2 du 31/10/2026 (b6-supprimer, Hermann : « dupliquer l'exercice le positionne sur
   * le point d'arrêt, les deux se chevauchent. Le cadre du cycle ne s'allonge pas, et la copie de
   * l'exercice se retrouve aussi à cheval avec l'exercice après le cycle ») — cause : l'ouverture de la
   * place de la copie partait au montage, sur le fil UI, avant la mesure de sa hauteur (rappel
   * `onLayout`, fil JS, en retard quand l'écran est chargé) : la hauteur bornée restait 0 pendant toute
   * l'ouverture, puis la fin posait `maxHeight: undefined`, que Reanimated n'applique pas (la dernière
   * valeur, 0, reste) ; la découpe retirée, la copie débordait de sa place nulle sur ce qui suit.
   * Désormais l'ouverture attend la mesure (`measured`), et la fin pose une hauteur libre explicite.
   */
  const [measured, setMeasured] = useState(mode !== "APPEARING");
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);
  useEffect(() => {
    if (mode === "IDLE") return;
    const finish = () => done.current();
    if (reduceMotion) {
      opacity.set(mode === "APPEARING" ? 1 : 0);
      closing.set(mode === "APPEARING" ? 0 : 1);
      finish();
      return;
    }
    // Copie : l'ouverture commence quand sa hauteur naturelle est connue.
    if (mode === "APPEARING" && !measured) return;
    if (mode === "LEAVING") {
      opacity.set(withTiming(0, { duration: MOTION_FADE_DURATION_MS, easing: CARD_FADE_EASING }));
      closing.set(
        withDelay(
          MOTION_FADE_TO_SLIDE_DELAY_MS,
          withTiming(1, { duration: MOTION_SHIFT_DURATION_MS, easing: CARD_SHIFT_EASING }, (finished) => {
            if (finished === true) scheduleOnRN(finish);
          }),
        ),
      );
      return;
    }
    closing.set(withTiming(0, { duration: MOTION_SHIFT_DURATION_MS, easing: CARD_SHIFT_EASING }));
    opacity.set(
      withTiming(1, { duration: MOTION_APPEAR_DURATION_MS, easing: CARD_FADE_EASING }, (finished) => {
        if (finished === true) scheduleOnRN(finish);
      }),
    );
  }, [closing, measured, mode, opacity, reduceMotion]);
  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    // [B.5 : `maxHeight: undefined` place ouverte — remplacé (recette n° 2) par une hauteur libre explicite.]
    maxHeight: closing.value <= 0 ? CARD_MOTION_UNCONSTRAINED_HEIGHT : height.value <= 0 ? 0 : (1 - closing.value) * height.value,
    marginBottom: -closing.value * gap,
  }));
  const onInnerLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const measuredHeight = event.nativeEvent.layout.height;
      height.set(measuredHeight);
      if (measuredHeight > 0) setMeasured(true);
    },
    [height],
  );
  /*
   * Recette iPhone du 09/12/2026 (Hermann : « appuyer sur Dupliquer ne fait rien, rien ne se passe à l'écran. Mais le bouton Fermer
   * devient Enregistrer, et si on enregistre et qu'on ouvre de nouveau la séance, les copies sont bien présentes » ; vidéo
   * `ScreenRecording_12-09-2026_12-49-41`, copie de SkiErg, exercice direct de la Séance) — la copie attendait sa mesure (`onLayout` de
   * la vue intérieure) pour s'ouvrir ; sur l'appareil, cette mesure n'arrivait pas pour une carte posée dans sa place fermée (hauteur 0,
   * découpée) : la copie restait invisible, sans place. Si aucune mesure n'est reçue à l'image suivante, la hauteur est lue sur la mise
   * en page (`measure`) ; à défaut, l'ouverture part quand même (`APPEARING_MEASURE_FALLBACK_MS`) : la copie n'est jamais laissée cachée.
   * [Attente de la seule mesure `onLayout` — complété.]
   */
  const innerRef = useRef<View>(null);
  useEffect(() => {
    if (mode !== "APPEARING" || measured) return undefined;
    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      innerRef.current?.measure((_x, _y, _width, measuredHeight) => {
        if (cancelled || !(measuredHeight > 0)) return;
        height.set(measuredHeight);
        setMeasured(true);
      });
    });
    const fallback = setTimeout(() => {
      if (!cancelled) setMeasured(true);
    }, APPEARING_MEASURE_FALLBACK_MS);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      clearTimeout(fallback);
    };
  }, [height, measured, mode]);
  const leaving = mode === "LEAVING";
  return (
    <Reanimated.View
      pointerEvents={leaving ? "none" : "auto"}
      accessibilityElementsHidden={leaving}
      importantForAccessibility={leaving ? "no-hide-descendants" : "auto"}
      style={[outerStyle, mode === "IDLE" ? null : styles.clip, style]}
      onLayout={onLayout}
      testID={testID}
    >
      <View ref={innerRef} onLayout={onInnerLayout}>
        {children}
      </View>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
});
