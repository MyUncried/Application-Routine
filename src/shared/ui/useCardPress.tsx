import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { ViewStyle } from "react-native";
import { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";

import {
  MOTION_CARD_PRESS_IN_MS,
  MOTION_CARD_PRESS_SCALE,
  MOTION_GENTLE_SPRING,
  MOTION_PRESS_EASE_IN_BEZIER,
  MOTION_PRESS_REDUCED_IN_MS,
  MOTION_PRESS_REDUCED_OPACITY,
  MOTION_PRESS_REDUCED_OUT_MS,
} from "@/shared/ui/motion";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";

/**
 * Animation d'appui des cartes de catalogue — D-726 (Hermann, 29/12/2026 : « Lorsque j'appuie sur une fiche mouvement du catalogue (mode
 * liste ou carrousel) j'aimerais une animation standard qui marque l'appui sur la carte »), famille « Carte » de D-237. Un seul hook pour
 * toutes les cartes des catalogues (Mouvements en liste et en grille, Séances, Programmes en liste et en carrousel) : même animation partout.
 *
 * - `onPressIn` (contact) : la carte entière se réduit à `MOTION_CARD_PRESS_SCALE`, centrée, en `MOTION_CARD_PRESS_IN_MS` ease-in ;
 * - `onPressOut` (relâchement, doigt sorti de la carte, défilement ou glissement qui prend le toucher) : retour à 100 % avec le ressort
 *   Gentle. L'action reste celle du `Pressable` (`onPress`, au relâchement) : elle n'attend jamais la fin de l'animation ;
 * - appui rapide : chaque animation repart de l'état courant (interruption du ressort, D-237) ;
 * - « Réduire les animations » : opacité seule (100 % → 55 % → 100 %), sans mise à l'échelle.
 *
 * `style` se pose sur la vue qui porte la carte entière (vue Reanimated) ; `handlers.onPressIn` / `handlers.onPressOut` sur le `Pressable`
 * de la carte (`handlers` : objet stable, transmissible à `CardPressProvider`).
 */
export type CardPressHandlers = {
  readonly onPressIn: () => void;
  readonly onPressOut: () => void;
};

export type CardPress = { readonly style: ReturnType<typeof useAnimatedStyle<ViewStyle>>; readonly handlers: CardPressHandlers };

export function useCardPress(): CardPress {
  return useCardPressMotion(useReduceMotion());
}

/** Même animation, « Réduire les animations » déjà lu par l'appelant (rangées de liste : un seul abonnement au réglage par rangée). */
export function useCardPressMotion(reduceMotion: boolean): CardPress {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const style = useAnimatedStyle<ViewStyle>(() => (reduceMotion ? { opacity: opacity.value } : { transform: [{ scale: scale.value }] }));
  const handlers = useMemo<CardPressHandlers>(() => {
    const easeIn = Easing.bezier(...MOTION_PRESS_EASE_IN_BEZIER);
    return {
      onPressIn: () => {
        if (reduceMotion) {
          scale.set(1);
          opacity.set(withTiming(MOTION_PRESS_REDUCED_OPACITY, { duration: MOTION_PRESS_REDUCED_IN_MS, easing: easeIn }));
          return;
        }
        opacity.set(1);
        scale.set(withTiming(MOTION_CARD_PRESS_SCALE, { duration: MOTION_CARD_PRESS_IN_MS, easing: easeIn }));
      },
      onPressOut: () => {
        if (reduceMotion) {
          opacity.set(withTiming(1, { duration: MOTION_PRESS_REDUCED_OUT_MS, easing: Easing.linear }));
          return;
        }
        scale.set(withSpring(1, MOTION_GENTLE_SPRING));
      },
    };
  }, [reduceMotion, scale, opacity]);
  return { style, handlers };
}

/**
 * Relais de l'appui de la carte vers un `Pressable` intérieur qui fait la même chose que la carte (photos d'une carte de Séance, qui
 * ouvrent la Séance) : ce toucher-là anime aussi la carte entière. Hors carte animée : `null`.
 */
const CardPressContext = createContext<CardPressHandlers | null>(null);

export function CardPressProvider({ handlers, children }: { readonly handlers: CardPressHandlers | null; readonly children: ReactNode }) {
  return <CardPressContext.Provider value={handlers}>{children}</CardPressContext.Provider>;
}

export function useCardPressRelay(): CardPressHandlers | null {
  return useContext(CardPressContext);
}
