import type { ComponentProps, ComponentType, ReactNode } from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, { FadeIn, FadeOut, LayoutAnimationConfig, ReduceMotion } from "react-native-reanimated";

import { MOTION_FADE_MS } from "@/shared/ui/motion";

/**
 * Règle générale des mouvements (Hermann, 06/12/2026 : « rien ne doit jamais se faire brusquement mais toujours en fondu […] un
 * composant fondu appliqué partout ») — apparition et disparition en fondu à la durée de la règle (`MOTION_FADE_MS`).
 * « Réduire les animations » (iOS) : immédiat.
 */
export const FADE_ENTERING = FadeIn.duration(MOTION_FADE_MS).reduceMotion(ReduceMotion.System);
export const FADE_EXITING = FadeOut.duration(MOTION_FADE_MS).reduceMotion(ReduceMotion.System);

/**
 * Élément qui apparaît ou disparaît pendant l'usage : le rendre DANS `<Fade>`, monté et démonté avec sa condition
 * (`{visible ? <Fade>…</Fade> : null}`). Le cadre de `<Fade>` porte les propriétés de placement de l'élément (`style` : `flex`,
 * `alignSelf`, marges, position absolue…), l'élément garde son propre style.
 * À l'ouverture d'un écran, rien ne fond (`FadeScope`, posé sur chaque écran par les navigateurs) : seuls les changements d'état
 * pendant l'usage sont en fondu.
 */
export function Fade({
  children,
  style,
  testID,
  pointerEvents,
}: {
  readonly children: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
  readonly pointerEvents?: "auto" | "none" | "box-none" | "box-only";
}) {
  return (
    <Animated.View entering={FADE_ENTERING} exiting={FADE_EXITING} style={style} testID={testID} pointerEvents={pointerEvents}>
      {children}
    </Animated.View>
  );
}

/**
 * Même fondu, porté par l'élément lui-même (aucun cadre ajouté, mise en page et `testID` inchangés) :
 * `<FadeView>` au lieu de `<View>`, `<FadeText>` au lieu de `<Text>`, `<FadePressable>` au lieu de `<Pressable>`, quand
 * l'élément est monté et démonté avec sa condition.
 */
export const fadeProps = { entering: FADE_ENTERING, exiting: FADE_EXITING } as const;
export function FadeView(props: ComponentProps<typeof Animated.View>) {
  return <Animated.View {...fadeProps} {...props} />;
}
export function FadeText(props: ComponentProps<typeof Animated.Text>) {
  return <Animated.Text {...fadeProps} {...props} />;
}
// Typage de `createAnimatedComponent(Pressable)` trop large (clé animable) : ramené aux propriétés de `Pressable` et du fondu.
const AnimatedPressable = Animated.createAnimatedComponent(Pressable) as unknown as ComponentType<PressableProps & typeof fadeProps>;
export function FadePressable(props: PressableProps) {
  return <AnimatedPressable {...fadeProps} {...props} />;
}

/**
 * Portée d'un écran : les éléments présents à son ouverture apparaissent sans fondu ; ceux qui apparaissent ensuite fondent.
 * Posée sur chaque écran par les navigateurs (`screenLayout` de `app/_layout.tsx`, `app/(tabs)/_layout.tsx`,
 * `app/(creation)/_layout.tsx`).
 */
export function FadeScope({ children }: { readonly children: ReactNode }) {
  return <LayoutAnimationConfig skipEntering>{children}</LayoutAnimationConfig>;
}

/** `screenLayout` des navigateurs : chaque écran dans sa `FadeScope`. */
export function fadeScreenLayout({ children }: { readonly children: ReactNode }) {
  return <FadeScope>{children}</FadeScope>;
}
