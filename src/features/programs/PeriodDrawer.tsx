import { useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { StyleSheet, useWindowDimensions, type View } from "react-native";
import Reanimated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { CIRCUIT_HIDE_DURATION_MS, CIRCUIT_REVEAL_BEZIER, CIRCUIT_REVEAL_DURATION_MS } from "@/features/sessions/CircuitHeader";
import { DrawerMotionContext } from "@/features/sessions/DrawerReveal";
import { DATE_PANEL_WIDTH } from "@/features/planning/PlanningControls";
import { MOTION_FADE_MS } from "@/shared/ui/motion";
import { RevealScrollContext } from "@/shared/ui/RevealScrollView";
import { layout, spacing } from "@/shared/ui/tokens";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";

const EASING = Easing.bezier(...CIRCUIT_REVEAL_BEZIER);

// Dimensions des tiroirs des cartes de la période et de la structure (recette du 12/12/2026 ; D-690, PROG 13c et 13d).
/** Recette du 12/12/2026 : roue de la durée resserrée (trois lignes visibles environ) ; unités écrites en entier. */
export const WHEEL_HEIGHT = 132;
export const UNIT_WHEEL_WIDTH = 116;
export const CALENDAR_SIDE_INSET = 6;
/**
 * Recette du 12/12/2026 (vidéo 12-18) : hauteur imposée aux calendriers de la carte — mois, jours de la semaine et cinq semaines à
 * l'espacement de la première ouverture (≈ 372 relevés avec la sixième semaine réservée, moins une rangée de ≈ 49). Un mois de six
 * semaines y tient, rangées un peu resserrées. Valeur relevée sur la capture, à ajuster sur l'iPhone.
 */
export const CALENDAR_HEIGHT = 324;
/** Zone du calendrier : calendrier, puis 8 sous la dernière semaine (capture de 12 h 42 : pastille du jour collée à la barre). */
export const CALENDAR_ZONE_HEIGHT = CALENDAR_HEIGHT + 8;

/**
 * Largeur des calendriers des cartes. Recette du 12/12/2026 (capture de 12 h 08 : « à gauche et à droite les textes ne sont pas
 * alignés : Début, Décembre, LUN. ») : le calendrier est rentré de 6 de chaque côté — ses marges internes (≈ 18 sous les jours de la
 * semaine) rejoignent alors celles des lignes de la carte (16 + 8 du panneau). Valeur relevée sur la capture, à confirmer sur l'iPhone.
 */
export function usePeriodCalendarWidth(): number {
  const windowSize = useWindowDimensions();
  return Math.min(DATE_PANEL_WIDTH, windowSize.width - layout.screenGutter * 2 - spacing[8] * 2) - CALENDAR_SIDE_INSET * 2;
}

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
  heightDurationMs,
  contentAtTop = false,
  revealAnchor,
  children,
}: {
  readonly open: boolean;
  /**
   * Recette du 27/12/2026 (Hermann : « corrige le défilé du thème de couleur ») : contenu calé sur le haut de la zone — la liste se
   * découvre de haut en bas sans que ses lignes défilent. Défaut : contenu calé sur le bas (il sort de sous la ligne du dessus).
   */
  readonly contentAtTop?: boolean;
  /**
   * Recette du 27/12/2026 (Hermann, réponse « A » à l'analyse du défilement) : ligne qui ouvre le tiroir. Dans une `RevealScrollView`,
   * l'ouverture l'amène en haut de la zone visible, le tiroir entier dessous, et la fermeture ramène tout à sa place — d'un seul
   * mouvement avec le tiroir. Absente : le tiroir s'ouvre sans faire défiler.
   */
  readonly revealAnchor?: RefObject<View | null>;
  /** Hauteur du contenu, fixe. */
  readonly height: number;
  /**
   * Recette du 14/12/2026 (Hermann, constat k — Fin : « la transition entre la roulette et le calendrier doit se faire en fondu
   * lentement ») : durée du changement de hauteur d'une zone ouverte dont le contenu change (zone et contenu suivent la même
   * hauteur).
   * Hermann, 16/12/2026 (« Quand on change d'option du contrôle segmenté Fréquence, la fenêtre change brusquement de taille […] pas
   * […] de changement brusque de taille ») : règle générale des mouvements (`motion.ts`) appliquée à tous les tiroirs — un changement de
   * hauteur se fait toujours en mouvement, au rythme du fondu du contenu (`MOTION_FADE_MS` par défaut). [Absent : la hauteur changeait
   * sans mouvement — remplacé.]
   */
  readonly heightDurationMs?: number;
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
  const reveal = useContext(RevealScrollContext);
  const first = useRef(true);
  // Effet de mise en page : la demande de dévoilement (bas de la carte figé, `PlanningPopover`) est posée avant l'affichage.
  useLayoutEffect(() => {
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
    // Recette du 27/12/2026 (mesure : une image sur trois pendant le mouvement) : dans une `RevealScrollView`, le tiroir s'ouvre d'un
    // coup et la zone mène le mouvement par déplacements seulement ; sinon il grandit lui-même, comme avant.
    if (reveal !== null && revealAnchor !== undefined && reveal.run({ open, height, anchor: revealAnchor, duration, easing: EASING, drawer: progress, onDone: finish })) return;
    progress.set(
      withTiming(open ? 1 : 0, { duration, easing: EASING }, (finished) => {
        if (finished === true) scheduleOnRN(finish, open);
      }),
    );
    // `height` lu à l'ouverture et à la fermeture seulement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, progress, reduceMotion, reveal, revealAnchor]);
  const heightMs = heightDurationMs ?? MOTION_FADE_MS;
  const heightValue = useSharedValue(height);
  const shownHeight = useRef(height);
  useEffect(() => {
    if (shownHeight.current === height) return;
    shownHeight.current = height;
    if (reduceMotion || heightMs === 0) {
      heightValue.set(height);
      return;
    }
    // Le panneau de la modale garde ses mesures pendant le mouvement (aucun rendu React par image).
    // Fonction définie côté React Native et passée par référence (scheduleOnRN refuse une fonction créée dans le worklet).
    const heightDone = () => reportRef.current?.(false);
    reportRef.current?.(true);
    heightValue.set(
      withTiming(height, { duration: heightMs, easing: EASING }, (finished) => {
        if (finished === true) scheduleOnRN(heightDone);
      }),
    );
  }, [height, heightMs, heightValue, reduceMotion]);
  const zoneStyle = useAnimatedStyle(() => ({ height: progress.value * heightValue.value }));
  const contentStyle = useAnimatedStyle(() => ({ height: heightValue.value }));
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
        <Reanimated.View style={[styles.content, contentAtTop ? styles.contentTop : null, contentStyle]}>{children}</Reanimated.View>
      </Reanimated.View>
    </>
  );
}

const styles = StyleSheet.create({
  zone: { overflow: "hidden" },
  content: { position: "absolute", left: 0, right: 0, bottom: 0 },
  contentTop: { top: 0, bottom: undefined },
});
