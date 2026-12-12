import { useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Reanimated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { CIRCUIT_HIDE_DURATION_MS, CIRCUIT_REVEAL_BEZIER, CIRCUIT_REVEAL_DURATION_MS } from "@/features/sessions/CircuitHeader";
import { DrawerMotionContext } from "@/features/sessions/DrawerReveal";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";

const EASING = Easing.bezier(...CIRCUIT_REVEAL_BEZIER);

/**
 * Tiroir de la carte de la période du programme (recette du 12/12/2026, vidéos 11-38 à 12-45).
 *
 * Même mouvement que les tiroirs de la composition (`DrawerReveal` : durée `MOTION_ZONE_MS`, même courbe) — à l'ouverture la zone
 * s'étend de haut en bas et son contenu sort de sous la ligne du dessus en descendant avec elle ; à la fermeture elle se raccourcit
 * de bas en haut. Séparateur immobile sous la ligne tant que la zone est visible.
 *
 * Différence voulue avec `DrawerReveal` : le contenu a une hauteur CONNUE (`height`) et reste MONTÉ, fermé ou ouvert. Analyse des
 * vidéos : le calendrier natif d'iOS fige l'espacement de ses semaines à sa création, d'après la taille qu'il voit à cet instant, et
 * ne le recalcule qu'à un changement d'environnement (passage par le sélecteur d'applications). `DrawerReveal` le recréait à chaque
 * ouverture, pendant la mesure et le mouvement de la zone : espacement différent d'une ouverture à l'autre (marges instables, semaines
 * étirées, dernière semaine coupée). Ici le contenu est créé une fois, à sa taille définitive, à l'ouverture de la modale ; seule la
 * zone qui le découvre bouge (aucune mesure, aucun recalcul du contenu).
 */
export function PeriodDrawer({
  open,
  height,
  separator,
  testID,
  children,
}: {
  readonly open: boolean;
  /** Hauteur du contenu, fixe. */
  readonly height: number;
  /** Séparateur sous la ligne du dessus, affiché tant que la zone est visible. */
  readonly separator: ReactNode;
  readonly testID: string;
  readonly children: ReactNode;
}) {
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(open ? 1 : 0);
  // Zone visible (ouverte, ou en train de se fermer) : porte le séparateur.
  const [visible, setVisible] = useState(open);
  const [seenOpen, setSeenOpen] = useState(open);
  if (seenOpen !== open) {
    setSeenOpen(open);
    if (open) setVisible(true);
  }
  // Le panneau de la modale garde ses mesures pendant le mouvement (`PlanningPopover`, `DrawerMotionContext`).
  const reportMotion = useContext(DrawerMotionContext);
  const reportRef = useRef(reportMotion);
  useEffect(() => {
    reportRef.current = reportMotion;
  });
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const duration = reduceMotion ? 0 : open ? CIRCUIT_REVEAL_DURATION_MS : CIRCUIT_HIDE_DURATION_MS;
    const finish = (opened: boolean) => {
      reportRef.current?.(false);
      if (!opened) setVisible(false);
    };
    reportRef.current?.(true);
    progress.set(
      withTiming(open ? 1 : 0, { duration, easing: EASING }, (finished) => {
        if (finished === true) scheduleOnRN(finish, open);
      }),
    );
  }, [open, progress, reduceMotion]);
  const zoneStyle = useAnimatedStyle(() => ({ height: progress.value * height }));
  return (
    <>
      {visible ? separator : null}
      <Reanimated.View
        style={[styles.zone, zoneStyle]}
        pointerEvents={open ? "auto" : "none"}
        accessibilityElementsHidden={!open}
        importantForAccessibility={open ? "auto" : "no-hide-descendants"}
        testID={testID}
      >
        {/* Contenu calé sur le bas de la zone : il sort de sous la ligne du dessus en descendant avec elle. */}
        <View style={[styles.content, { height }]}>{children}</View>
      </Reanimated.View>
    </>
  );
}

const styles = StyleSheet.create({
  zone: { overflow: "hidden" },
  content: { position: "absolute", left: 0, right: 0, bottom: 0 },
});
