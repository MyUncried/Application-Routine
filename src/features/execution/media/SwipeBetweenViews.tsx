import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";

import { SWIPE_FLICK_VELOCITY } from "@/shared/gestures/swipeReveal";
import { useSwipeRevealPan } from "@/shared/gestures/useSwipeRevealPan";
import { MOTION_MOVE_MS } from "@/shared/ui/motion";

/**
 * Permutation de deux vues par glissé horizontal (D-611 (1), décision 5 de Hermann du 02/12/2026 : « glissement horizontal qui
 * suit le doigt, pas de retournement 3D »). Composant réutilisable : zone du bas (informations ↔ média) dans ce lot ; conçu
 * pour servir aussi à la zone du haut (cadran ↔ gros chiffres), hors lot (décision 2).
 *
 * - Geste natif `Pan` de react-native-gesture-handler (`useSwipeRevealPan`, seuils de la règle unique `swipeReveal`) : la vue
 *   courante suit le doigt, l'autre entre du côté opposé.
 * - Deux pages côte à côte (recette du 02/12/2026, me-glisse b, Hermann : « Une seule photo, mais le glissé droit passe de la
 *   photo à l'information, à la photo, etc. ») : la première vue est à gauche, la seconde à droite. Glisser vers la gauche
 *   passe de la première à la seconde ; vers la droite, de la seconde à la première ; dans l'autre sens, rien ne bouge.
 *   [Un glissé à gauche OU à droite permutait depuis chaque vue — remplacé le 03/12/2026.]
 * - Au relâchement : au-delà du quart de la largeur, ou lancé assez vite dans le sens du glissé, la permutation se termine ;
 *   sinon la vue revient en place. Aucun bouton (D-611 (2)).
 * - Les deux vues occupent la même place : la première, dans le flux, fixe la taille ; la seconde la recouvre. La
 *   permutation ne déplace rien d'autre à l'écran (CONCEPTION § 3).
 * - Tant que la largeur n'est pas mesurée, la vue cachée est transparente (recette du 02/12/2026, me-glisse a : « la photo
 *   s'affiche puis disparait au profit de l'écran d'information ») : avant la mesure, elle n'était décalée que d'un point et
 *   recouvrait la vue affichée.
 * - Accessibilité : action nommée (`switchView`) qui permute sans geste ; la vue cachée est retirée de l'accessibilité et
 *   des touchers.
 * - Recette du 04/12/2026 (me-glisse@v2 KO, Hermann : « Premier glissé gauche ok pour l'affichage de la photo. Ensuite problème
 *   après le glissé droit ») : une seule position animée, celle de la piste des deux pages (0 : informations ; −largeur :
 *   média), dont chaque page se déduit par un décalage fixe. La permutation se termine sur la place de repos de la nouvelle vue :
 *   aucune remise à zéro ni échange de valeurs animées entre les deux pages, aucune interpolation recréée à chaque rendu. Le geste
 *   tourne sur le fil JavaScript : l'animation aussi (`useNativeDriver: false`), une seule source pour la position.
 *   [Translation de la vue courante remise à 0 après chaque permutation, autre vue placée par une interpolation à double
 *   point 0 (`[-w, 0, 0, w]`), animations sur le pilote natif alternant avec les positions posées par le geste en JavaScript —
 *   remplacé le 04/12/2026.]
 */
export const SWITCH_VIEW_ACTION = "switchView";

/** Part de la largeur au-delà de laquelle un glissé relâché permute. */
const SWITCH_RATIO = 0.25;
const SETTLE_MS = MOTION_MOVE_MS; // Règle générale des mouvements (06/12/2026, motion.ts). [Avant : 180 — remplacé.]

export function SwipeBetweenViews({
  showing,
  onSwitch,
  first,
  second,
  style,
  switchLabel,
  testID,
}: {
  /** Vue affichée : 0 = `first`, 1 = `second`. */
  readonly showing: 0 | 1;
  /** Permutation demandée (geste terminé ou action d'accessibilité). L'appelant met `showing` à jour. */
  readonly onSwitch: () => void;
  readonly first: ReactNode;
  readonly second: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  /** Libellé de l'action d'accessibilité de permutation. */
  readonly switchLabel: string;
  readonly testID: string;
}) {
  const [width, setWidth] = useState(0);
  // Position de la piste : 0 (informations affichées) ou −largeur (média affiché), plus le glissé en cours.
  const [track] = useState(() => new Animated.Value(0));
  const settling = useRef(false);
  const callbacks = useRef({ onSwitch });
  const showingRef = useRef(showing);
  useLayoutEffect(() => {
    callbacks.current = { onSwitch };
    showingRef.current = showing;
  });

  // Nouvelle vue affichée (geste terminé, action, ou changement venu de l'appelant) ou nouvelle largeur : la piste se pose sur la
  // place de repos de la vue affichée (déjà atteinte au terme d'un glissé : aucun saut).
  useLayoutEffect(() => {
    track.stopAnimation();
    track.setValue(restOf(showing, width));
    settling.current = false;
  }, [showing, width, track]);

  // Largeur lue par référence (mise à jour à la mesure) : le geste natif garde des rappels à jour avant le prochain rendu.
  const widthRef = useRef(0);
  const pan = useSwipeRevealPan({
    enabled: true,
    testID: `${testID}-pan`,
    onBegin: () => {
      if (!settling.current) track.stopAnimation();
    },
    onUpdate: (dx) => {
      const span = widthRef.current;
      if (!settling.current && span > 0) track.setValue(restOf(showingRef.current, span) + towardOther(dx, showingRef.current, span));
    },
    onRelease: (rawDx, vx) => {
      const span = widthRef.current;
      if (settling.current || span <= 0) return;
      // Seul le sens qui mène à l'autre vue compte : glissé dans l'autre sens, rien n'a bougé.
      const dx = towardOther(rawDx, showingRef.current, span);
      const flick = Math.abs(vx) >= SWIPE_FLICK_VELOCITY && Math.sign(vx) === Math.sign(dx);
      const commit = dx !== 0 && (Math.abs(dx) >= span * SWITCH_RATIO || flick);
      const rest = restOf(showingRef.current, span);
      if (!commit) {
        Animated.timing(track, { toValue: rest, duration: SETTLE_MS, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
        return;
      }
      settling.current = true;
      Animated.timing(track, { toValue: rest + Math.sign(dx) * span, duration: SETTLE_MS, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(() => {
        callbacks.current.onSwitch();
      });
    },
  });

  // Deux pages côte à côte sur la piste : informations à sa position, média une largeur à droite.
  const firstX = track;
  const secondX = useMemo(() => Animated.add(track, width), [track, width]);
  // Vue cachée transparente tant que la largeur n'est pas mesurée (sinon elle recouvre la vue affichée, décalée d'un point).
  const hidden = width > 0 ? null : styles.unmeasured;

  return (
    <GestureHandlerRootView style={style ?? styles.root}>
      <GestureDetector gesture={pan}>
        <View
          style={styles.clip}
          onLayout={(event) => {
            widthRef.current = event.nativeEvent.layout.width;
            setWidth(event.nativeEvent.layout.width);
          }}
          accessibilityActions={[{ name: SWITCH_VIEW_ACTION, label: switchLabel }]}
          onAccessibilityAction={(event) => {
            if (event.nativeEvent.actionName === SWITCH_VIEW_ACTION) callbacks.current.onSwitch();
          }}
          testID={testID}
        >
          <Animated.View
            style={[styles.first, { transform: [{ translateX: firstX }] }, showing === 0 ? null : hidden]}
            pointerEvents={showing === 0 ? "auto" : "none"}
            accessibilityElementsHidden={showing !== 0}
            importantForAccessibility={showing === 0 ? "auto" : "no-hide-descendants"}
            testID={`${testID}-first`}
          >
            {first}
          </Animated.View>
          <Animated.View
            style={[StyleSheet.absoluteFill, { transform: [{ translateX: secondX }] }, showing === 1 ? null : hidden]}
            pointerEvents={showing === 1 ? "auto" : "none"}
            accessibilityElementsHidden={showing !== 1}
            importantForAccessibility={showing === 1 ? "auto" : "no-hide-descendants"}
            testID={`${testID}-second`}
          >
            {second}
          </Animated.View>
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  // Racine des gestes sans mise en page propre : la zone de l'appelant (`style`) garde ses marges et sa taille.
  root: {},
  clip: { overflow: "hidden", flexShrink: 1 },
  first: { flexShrink: 1 },
  unmeasured: { opacity: 0 },
});

/** Place de repos de la piste : informations (0) ou média (une largeur à gauche). */
function restOf(showing: 0 | 1, span: number): number {
  return showing === 1 ? -span : 0;
}

/** Déplacement retenu : seulement vers l'autre vue (vers la gauche depuis la première, vers la droite depuis la seconde), borné à la largeur. */
function towardOther(dx: number, showing: 0 | 1, span: number): number {
  return showing === 0 ? Math.max(-span, Math.min(0, dx)) : Math.max(0, Math.min(span, dx));
}
