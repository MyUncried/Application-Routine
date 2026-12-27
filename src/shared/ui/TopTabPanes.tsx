import { useFocusEffect } from "expo-router";
import { ResourceSavingView } from "expo-router/react-navigation";
import { createContext, isValidElement, memo, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type EffectCallback, type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { cancelAnimation, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { useTabScreenArriving } from "@/shared/ui/Fade";
import { MOTION_TAB_FADE_MS } from "@/shared/ui/motion";

/*
 * Onglets du haut gardés en mémoire — décision de Hermann du 27/12/2026. Question : « Les onglets déjà ouverts restent en mémoire (retour
 * presque immédiat, mais chacun garde sa recherche, ses filtres, sa position et ses cartes dépliées) ? » ; réponse : « ok ». Et : « Pour les
 * seuls onglets du haut (Calendrier, Catalogues, Profil), on passe le fondu de 600 à 300 ms ? » ; réponse : « ok » (`MOTION_TAB_FADE_MS`).
 *
 * - Montage paresseux : un onglet n'est monté qu'à sa première ouverture ; ensuite il reste monté, masqué quand un autre est affiché.
 * - Onglet masqué (`ResourceSavingView`, le mécanisme des écrans de la barre du bas) : hors de l'écran, sans appui, ignoré par VoiceOver ;
 *   il n'est pas redessiné tant qu'il reste masqué ; ses effets de premier plan (`useVisibleFocusEffect`) sont arrêtés comme à la sortie
 *   de l'écran, et rejoués à son affichage (relecture seulement après une écriture : lectures gardées par version).
 * - Onglet réaffiché : déjà complet, il apparaît en fondu de `MOTION_TAB_FADE_MS` ; l'onglet quitté disparaît aussitôt.
 * - Clé React du contenu d'un onglet changée (remise à zéro voulue par l'écran, par exemple l'Agenda revenu au jour) : l'onglet affiché est
 *   remonté sur place, sans fondu ; un onglet masqué est retiré et sera monté à neuf à sa prochaine ouverture.
 * [Onglet remonté à chaque changement d'onglet, recherche, filtres, défilement et cartes dépliées repartant de zéro ; fondu de
 * `MOTION_FADE_MS` — remplacé le 27/12/2026.]
 */

/** Affichage de l'onglet, lu par le fondu de sa région (`TopTabFade`). */
type PaneFade = {
  /** Onglet affiché (et tous ses parents). */
  readonly active: boolean;
  /** Numéro d'affichage, augmenté à chaque fois que l'onglet redevient affiché. */
  readonly arrival: number;
  /** Cet affichage est en fondu (changement d'onglet) ; faux : affiché d'emblée (ouverture, arrivée d'un écran de la barre du bas). */
  readonly fade: boolean;
  /** Fondu d'arrivée en cours. */
  readonly fading: boolean;
};

const PaneFadeContext = createContext<PaneFade | null>(null);

/**
 * Onglet affiché ou masqué, lu sans redessiner l'écran qu'il contient (`useVisibleFocusEffect`) : afficher ou masquer un onglet ne redessine
 * que son cadre et son fondu, jamais son contenu.
 */
type PaneVisibility = {
  readonly active: () => boolean;
  readonly subscribe: (listener: () => void) => () => void;
};

const PaneVisibilityContext = createContext<PaneVisibility | null>(null);

function createPaneVisibility(initial: boolean, parent: PaneVisibility | null) {
  let own = initial;
  const listeners = new Set<() => void>();
  const notify = () => {
    for (const listener of [...listeners]) listener();
  };
  return {
    active: () => own && (parent === null || parent.active()),
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      const fromParent = parent?.subscribe(listener);
      return () => {
        listeners.delete(listener);
        fromParent?.();
      };
    },
    set: (next: boolean) => {
      if (next === own) return;
      own = next;
      notify();
    },
  };
}

/**
 * `useFocusEffect` limité à l'onglet du haut affiché : un onglet masqué n'exécute pas ses effets de premier plan (relecture, message
 * laissé par une feuille, bouton flottant) ; le quitter les arrête comme une sortie de l'écran, l'afficher les rejoue comme un retour.
 * Hors de tout onglet du haut : `useFocusEffect`, inchangé.
 */
export function useVisibleFocusEffect(effect: EffectCallback): void {
  const pane = useContext(PaneVisibilityContext);
  useFocusEffect(
    useCallback(() => {
      if (pane === null) return effect();
      let cleanup: (() => void) | undefined;
      let running = false;
      const apply = () => {
        const active = pane.active();
        if (active && !running) {
          running = true;
          const result = effect();
          cleanup = typeof result === "function" ? (result as () => void) : undefined;
        } else if (!active && running) {
          running = false;
          cleanup?.();
          cleanup = undefined;
        }
      };
      apply();
      const unsubscribe = pane.subscribe(apply);
      return () => {
        unsubscribe();
        if (running) cleanup?.();
      };
    }, [pane, effect]),
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });

type Kept<T extends string> = {
  /** Onglets montés et clé React de leur contenu, dans l'ordre de leur première ouverture. */
  readonly panes: readonly (readonly [T, string])[];
  readonly value: T;
  /** Onglet monté à la suite d'un changement d'onglet (en fondu à son montage). */
  readonly changedTo: T | null;
};

function keyOf(node: ReactNode): string {
  return isValidElement(node) && node.key !== null ? node.key : "";
}

/**
 * Onglets du haut d'un écran, gardés en mémoire. `panes` : contenu de chaque onglet ; `fade` : l'onglet lui-même apparaît en fondu
 * (Catalogues) ; faux : le fondu est celui du corps de l'écran d'onglet (`TopTabFade` de `TabbedScreen`, Calendrier : en-tête et zone de
 * contexte affichés d'emblée).
 */
export function TopTabPanes<T extends string>({
  value,
  panes,
  fade,
  testID,
}: {
  readonly value: T;
  readonly panes: Readonly<Record<T, ReactNode>>;
  readonly fade: boolean;
  readonly testID?: string;
}) {
  const [kept, setKept] = useState<Kept<T>>(() => ({ panes: [[value, keyOf(panes[value])]], value, changedTo: null }));
  let current = kept;
  const stale = kept.value !== value || kept.panes.some(([tab, key]) => key !== keyOf(panes[tab])) || !kept.panes.some(([tab]) => tab === value);
  if (stale) {
    const next: (readonly [T, string])[] = [];
    for (const [tab, key] of kept.panes) {
      if (tab === value) next.push([tab, keyOf(panes[tab])]);
      else if (key === keyOf(panes[tab])) next.push([tab, key]);
    }
    if (!next.some(([tab]) => tab === value)) next.push([value, keyOf(panes[value])]);
    current = { panes: next, value, changedTo: kept.value !== value ? value : null };
    setKept(current);
  }
  return (
    <View style={styles.fill} testID={testID}>
      {current.panes.map(([tab, key]) => (
        <TopTabPane key={`${tab}|${key}`} active={tab === value} fadeOnMount={current.changedTo === tab} fade={fade} testID={testID === undefined ? undefined : `${testID}-${tab}`}>
          {panes[tab]}
        </TopTabPane>
      ))}
    </View>
  );
}

type PaneProps = {
  readonly active: boolean;
  readonly fadeOnMount: boolean;
  readonly fade: boolean;
  readonly testID: string | undefined;
  readonly children: ReactNode;
};

/** Onglet masqué : pas redessiné tant qu'il le reste (son contenu le sera à son affichage, avec les dernières valeurs). */
const TopTabPane = memo(TopTabPaneView, (previous, next) => !previous.active && !next.active);

function TopTabPaneView({ active, fadeOnMount, fade, testID, children }: PaneProps) {
  const parentFade = useContext(PaneFadeContext);
  const parentVisibility = useContext(PaneVisibilityContext);
  const arriving = useTabScreenArriving();
  const [visibility] = useState(() => createPaneVisibility(active, parentVisibility));
  const [shown, setShown] = useState(() => ({ active, arrival: 0, fade: fadeOnMount && !arriving, fading: fadeOnMount && !arriving }));
  let current = shown;
  if (shown.active !== active) {
    const fades = active && !arriving;
    current = { active, arrival: active ? shown.arrival + 1 : shown.arrival, fade: fades, fading: fades };
    setShown(current);
  }
  // Effets de premier plan de l'onglet arrêtés ou rejoués après l'affichage (comme `useFocusEffect` à la sortie ou au retour d'un écran).
  useEffect(() => visibility.set(active), [visibility, active]);
  useLayoutEffect(() => {
    if (!current.fading) return undefined;
    const timer = setTimeout(() => setShown((value) => (value.fading ? { ...value, fading: false } : value)), MOTION_TAB_FADE_MS);
    return () => clearTimeout(timer);
  }, [current.fading, current.arrival]);
  const visible = active && (parentFade?.active ?? true);
  const paneFade = useMemo<PaneFade>(
    () => ({ active: visible, arrival: current.arrival, fade: current.fade, fading: current.fading }),
    [visible, current.arrival, current.fade, current.fading],
  );
  return (
    <ResourceSavingView visible={active} style={StyleSheet.absoluteFill}>
      <View
        style={styles.fill}
        accessibilityElementsHidden={!active}
        importantForAccessibility={active ? "auto" : "no-hide-descendants"}
        pointerEvents={active ? "box-none" : "none"}
        testID={testID}
      >
        <PaneVisibilityContext value={visibility}>
          <PaneFadeContext value={paneFade}>
            {fade ? <TopTabFade {...(testID !== undefined ? { testID: `${testID}-fade` } : {})}>{children}</TopTabFade> : children}
          </PaneFadeContext>
        </PaneVisibilityContext>
      </View>
    </ResourceSavingView>
  );
}

/**
 * Région qui apparaît en fondu (`MOTION_TAB_FADE_MS`) quand l'onglet du haut qui la contient devient l'onglet affiché ; masquée, son opacité
 * est remise à zéro pour son prochain affichage. Hors d'un onglet du haut : affichée telle quelle.
 */
export function TopTabFade({ children, style, testID }: { readonly children: ReactNode; readonly style?: StyleProp<ViewStyle>; readonly testID?: string }) {
  const pane = useContext(PaneFadeContext);
  const active = pane?.active ?? true;
  const fade = pane?.fade === true;
  const arrival = pane?.arrival ?? 0;
  const opacity = useSharedValue(active && !(fade && pane?.fading === true) ? 1 : 0);
  useLayoutEffect(() => {
    if (!active) {
      cancelAnimation(opacity);
      opacity.value = 0;
      return;
    }
    if (!fade) {
      opacity.value = 1;
      return;
    }
    opacity.value = 0;
    opacity.value = withTiming(1, { duration: MOTION_TAB_FADE_MS, reduceMotion: ReduceMotion.System });
  }, [active, fade, arrival, opacity]);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={[style ?? styles.fill, animatedStyle]} testID={testID}>
      {children}
    </Animated.View>
  );
}
