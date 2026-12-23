import { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

import { MOTION_PRESS_POP_MS, MOTION_PRESS_POP_SCALE } from "@/shared/ui/motion";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";

/**
 * Retour d'appui des boutons − / + de tous les steppers (Hermann, 23/12/2026 : « Il faudrait que lorsqu'on appuie dessus ils grossissent
 * et reviennent à leur taille immédiatement » ; « Tu peux standardiser cet effet à tous les écrans ou un stepper est utilisé »).
 * `pop()` à l'appui : le bouton grossit puis revient à sa taille (`MOTION_PRESS_POP_*`). « Réduire les animations » : aucun effet.
 */
export function usePressPop() {
  const reduceMotion = useReduceMotion();
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const pop = () => {
    if (reduceMotion) return;
    scale.value = withSequence(
      withTiming(MOTION_PRESS_POP_SCALE, { duration: MOTION_PRESS_POP_MS }),
      withTiming(1, { duration: MOTION_PRESS_POP_MS }),
    );
  };
  return { style, pop };
}
