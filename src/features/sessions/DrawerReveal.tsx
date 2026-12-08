import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Reanimated from "react-native-reanimated";

import { useCircuitCardsReveal } from "@/features/sessions/CircuitHeader";

/**
 * Recette iPhone du 08/12/2026 (Hermann, paramètres avancés : « L'animation n'a pas du tout changé […] La cible est déjà réalisée sur
 * d'autres objets, ne peux tu pas reprendre la même solution ? ») — même solution que la carte d'exercice libre
 * (`2026-12-08_TIROIR-SAUTS-OUVERTURE.md`, complément) : la carte qui contient un tiroir mesure sa hauteur à chaque image et en faisait
 * un rendu React par image ; ces rendus, validés pendant que Reanimated anime la hauteur de la zone, la ramenaient à sa valeur React
 * (bord en retard sur le contenu, qui glisse par translation). Un tiroir prévient ici son conteneur de son mouvement (vrai au départ,
 * faux à la fin) ; le conteneur garde ses mesures pendant ce temps et les pose à la fin. `null` : aucun conteneur à prévenir.
 */
export const DrawerMotionContext = createContext<((moving: boolean) => void) | null>(null);

/**
 * Recette iPhone du 08/12/2026 (Hermann : « La même animation doit être appliquée pour les mouvements suivants : Déploiement et repli
 * des paramètres d'un mouvement ; Déploiement et repli des paramètres avancés ; […] » ; « Paramètres d'un mouvement : Dans un format
 * déplié, cliquer sur un mouvement pour faire apparaître ses paramètres, ou les cacher. ») — zone en tiroir, comme la carte d'exercice
 * libre et la carte de format dépliées (`useCircuitCardsReveal`, mode tiroir) : à l'ouverture, la zone s'étend de haut en bas, lentement,
 * et son contenu sort de sous l'élément du dessus en descendant avec elle ; à la fermeture, la zone se raccourcit de bas en haut et le
 * contenu disparaît sous l'élément du dessus. Le dernier contenu reste affiché pendant la fermeture. La mise en page suit la zone : ce
 * qui est dessous glisse avec son bord bas.
 */
export function DrawerReveal({
  open,
  onClosed,
  testID,
  children,
}: {
  readonly open: boolean;
  /** Appelé une fois la fermeture terminée (zone démontée). */
  readonly onClosed?: () => void;
  readonly testID?: string;
  readonly children: ReactNode;
}) {
  const lastChildrenRef = useRef<ReactNode>(children);
  if (open) lastChildrenRef.current = children;
  // Recette iPhone du 08/12/2026 (Hermann : « Paramètre des mouvements : Déploiement : KO, il n'y a pas d'effet tiroir, juste une
  // apparition très rapide ») : une zone montée déjà ouverte (paramètres d'un mouvement, montés au toucher) était posée ouverte, sans
  // mouvement. Elle est d'abord vue fermée, puis s'ouvre au rendu suivant.
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    setArmed(true);
  }, []);
  const drawer = useCircuitCardsReveal(!(open && armed), 0, 0, true, undefined, true);
  // Le conteneur n'est prévenu qu'aux changements (départ, fin) : aucun rendu du conteneur au montage ni au démontage d'un tiroir immobile.
  const reportMotion = useContext(DrawerMotionContext);
  const reportedRef = useRef(false);
  useEffect(() => {
    if (reportedRef.current === drawer.animating) return;
    reportedRef.current = drawer.animating;
    reportMotion?.(drawer.animating);
  }, [drawer.animating, reportMotion]);
  useEffect(
    () => () => {
      if (reportedRef.current) reportMotion?.(false);
    },
    [reportMotion],
  );
  const onClosedRef = useRef(onClosed);
  useEffect(() => {
    onClosedRef.current = onClosed;
  });
  const wasMountedRef = useRef(drawer.mounted);
  useEffect(() => {
    if (wasMountedRef.current && !drawer.mounted) onClosedRef.current?.();
    wasMountedRef.current = drawer.mounted;
  }, [drawer.mounted]);
  if (!drawer.mounted) return null;
  return (
    <Reanimated.View style={drawer.style} onLayout={drawer.onLayout} {...(testID !== undefined ? { testID } : {})}>
      <Reanimated.View onLayout={drawer.onContentLayout} style={[drawer.contentStyle, drawer.contentAnimatedStyle]}>
        {open ? children : lastChildrenRef.current}
      </Reanimated.View>
    </Reanimated.View>
  );
}
