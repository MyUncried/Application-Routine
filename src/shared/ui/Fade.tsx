import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type ComponentType, type ReactNode } from "react";
import { Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  cancelAnimation,
  FadeIn,
  FadeOut,
  LayoutAnimationConfig,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { runOnUISync } from "react-native-worklets";

import { useTheme } from "expo-router";

import { MOTION_FADE_MS, MOTION_TAB_FADE_MS } from "@/shared/ui/motion";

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

/*
 * [`FadePresence` (fondu d'ouverture et de fermeture du voile et des panneaux de filtre, Hermann, 27/12/2026 : « la fenêtre des
 * filtres doit apparaître et disparaître en fondu ») — remplacé le 27/12/2026 par le fondu du voile de `DimensionPanelLayer`
 * (`CatalogueDimensionFilters.tsx`), seul utilisateur : refonte « Un seul composant pour le panneau de filtre ».]
 */

/**
 * Portée d'un écran : les éléments présents à son ouverture apparaissent sans fondu ; ceux qui apparaissent ensuite fondent.
 * Posée sur chaque écran par les navigateurs (`screenLayout` de `app/_layout.tsx`, `app/(tabs)/_layout.tsx`,
 * `app/(creation)/_layout.tsx`).
 */
/**
 * Fondu enchaîné entre contenus successifs : à chaque changement de `contentKey`, l'ancien contenu disparaît en fondu pendant que le
 * nouveau apparaît en fondu, au même endroit et en même temps ; `null` : le dernier contenu disparaît en fondu. Hermann, 27/12/2026 :
 * « La transition entre les fenêtre n'est pas très propre : disparition / apparition, perte de voile. Il faut que le voile reste et que
 * les deux fenêtres transitionnent sans couture. » [Passage d'une fenêtre de filtre à une autre par `FadePresence` — ancienne retirée
 * aussitôt, nouvelle en fondu — remplacé.]
 */
/**
 * Contenu remplacé en fondu standard quand `contentKey` change : le contenu est remonté (ancien retiré aussitôt) et le nouveau apparaît
 * en fondu. Aucun fondu au premier affichage (règle « Affichage en un temps »). Hermann, 27/12/2026 (vidéo 23:05) : « L'apparition des
 * cartes n'est pas le standard attendu » — liste filtrée : cartes qui glissaient et se chevauchaient (effets d'entrée et de
 * déplacement de chaque carte), remplacées par le fondu commun de toute la liste.
 *
 * Règle « Animation des listes » (`.claude/rules/animation-des-listes.md`, Hermann, 27/12/2026 : « Je veux une bonne fois pour toute une
 * transition standard. Ça change à chaque fois. ») : SEUL fondu des changements d'ensemble d'une liste (filtre, recherche, tri,
 * segment, vue), clé construite par `listContentKey` (`src/shared/ui/listContentKey.ts`). Au remontage, aucune carte ne joue son
 * entrée, ni l'ancienne sa sortie (`LayoutAnimationConfig` `skipEntering` / `skipExiting`, monté et démonté avec la clé) ; l'ajout ou
 * le retrait d'UNE carte (même clé) garde son animation propre. `remount={false}` : liste sans effet par carte dont la vue doit
 * rester montée (position de défilement, ancrage natif `maintainVisibleContentPosition`) — même fondu, sans remontage.
 * Durée : `MOTION_FADE_MS` (fondu de contenu, indépendant du fondu des onglets du haut).
 *
 * Vidéo iPhone de Hermann du 28/12/2026 (00:29, catalogue des Mouvements en liste, filtre « Cross-training +1 » effacé par sa croix ;
 * réponse du même jour : « Il y a une réapparition du contenu. ») : la nouvelle liste s'affichait nette, puis disparaissait et
 * réapparaissait en fondu. Cause : l'opacité était remise à 0 dans un `useLayoutEffect`, donc APRÈS la validation du rendu ; le fil UI
 * montait et peignait le nouveau contenu à l'opacité courante (1) pendant que le fil JS exécutait encore les effets des cartes, puis
 * recevait l'opacité 0 et le fondu (et, au remontage, la nouvelle vue animée n'était rattachée à son style animé qu'à son
 * `componentDidMount`). Correction, une fois pour toutes les listes : l'opacité 0 est posée sur le fil UI de façon synchrone
 * (`runOnUISync`) pendant le rendu qui porte la nouvelle clé — avant que ce rendu ne soit validé et monté — puis le fondu monte de 0 à
 * 1 depuis l'effet qui suit. La vue animée n'est plus remontée : seul son contenu l'est (`LayoutAnimationConfig` à la clé du contenu).
 * Aucune image du nouveau contenu n'est peinte à une opacité supérieure à 0 avant le fondu. [Opacité remise à 0 dans l'effet, vue
 * animée remontée avec la clé — remplacé.]
 */
export function FadeOnKeyChange({
  contentKey,
  children,
  style,
  testID,
  remount = true,
}: {
  readonly contentKey: string;
  readonly children: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
  readonly remount?: boolean;
}) {
  const opacity = useSharedValue(1);
  // Clé du contenu affiché et numéro du fondu. Une clé différente pendant le rendu : nouveau contenu, masqué avant d'être monté
  // (état ajusté pendant le rendu, sans image intermédiaire).
  const [shown, setShown] = useState({ key: contentKey, fade: 0 });
  if (shown.key !== contentKey) {
    // Le fil UI passe à 0 avant le montage du nouveau contenu.
    runOnUISync(() => {
      "worklet";
      cancelAnimation(opacity);
      opacity.value = 0;
    });
    setShown({ key: contentKey, fade: shown.fade + 1 });
  }
  useLayoutEffect(() => {
    if (shown.fade === 0) return;
    opacity.value = withTiming(1, CONTENT_FADE);
  }, [shown.fade, opacity]);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={[style, animatedStyle]} pointerEvents="box-none" testID={testID}>
      {remount ? (
        // Un seul enfant sous `LayoutAnimationConfig` : avec plusieurs enfants, Reanimated enveloppe chacun dans sa propre
        // `LayoutAnimationConfig skipExiting`, et une carte retirée seule (archivage, recherche) perdait sa sortie. Le cadre
        // (`collapsable={false}`, vue réelle) porte le retrait de tout l'ancien contenu à la nouvelle clé.
        <LayoutAnimationConfig key={contentKey} skipEntering skipExiting>
          <View style={fadeStyles.content} collapsable={false} pointerEvents="box-none">
            {children}
          </View>
        </LayoutAnimationConfig>
      ) : (
        children
      )}
    </Animated.View>
  );
}

/** Fondu standard de contenu (`FadeOnKeyChange`) : durée commune `MOTION_FADE_MS`, « Réduire les animations » respecté. */
const CONTENT_FADE = { duration: MOTION_FADE_MS, reduceMotion: ReduceMotion.System } as const;

export function FadeCrossPresence({
  contentKey,
  children,
  style,
  testID,
}: {
  readonly contentKey: string | null;
  readonly children: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}) {
  type Layer = { readonly key: string; readonly leaving: boolean; readonly content: ReactNode };
  const [layers, setLayers] = useState<readonly Layer[]>(() => (contentKey === null ? [] : [{ key: contentKey, leaving: false, content: children }]));
  const active = layers.find((layer) => !layer.leaving);
  let shown = layers;
  if (contentKey === null) {
    if (active !== undefined) shown = layers.map((layer) => (layer.leaving ? layer : { ...layer, leaving: true }));
  } else if (active === undefined || active.key !== contentKey) {
    shown = [...layers.filter((layer) => layer.key !== contentKey).map((layer) => (layer.leaving ? layer : { ...layer, leaving: true })), { key: contentKey, leaving: false, content: children }];
  } else if (active.content !== children) {
    shown = layers.map((layer) => (layer === active ? { ...layer, content: children } : layer));
  }
  if (shown !== layers) setLayers(shown);
  const remove = useCallback((key: string) => setLayers((value) => value.filter((layer) => !(layer.key === key && layer.leaving))), []);
  return (
    <>
      {shown.map((layer) => (
        <CrossFadeLayer key={layer.key} layerKey={layer.key} leaving={layer.leaving} onGone={remove} style={style} testID={testID}>
          {layer.content}
        </CrossFadeLayer>
      ))}
    </>
  );
}

function CrossFadeLayer({
  layerKey,
  leaving,
  onGone,
  style,
  testID,
  children,
}: {
  readonly layerKey: string;
  readonly leaving: boolean;
  readonly onGone: (key: string) => void;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
  readonly children: ReactNode;
}) {
  const opacity = useSharedValue(0);
  useLayoutEffect(() => {
    if (!leaving) {
      opacity.value = withTiming(1, TAB_SCREEN_FADE);
      return undefined;
    }
    opacity.value = withTiming(0, TAB_SCREEN_FADE);
    const timer = setTimeout(() => onGone(layerKey), MOTION_FADE_MS);
    return () => clearTimeout(timer);
  }, [leaving, layerKey, onGone, opacity]);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={[style, animatedStyle]} pointerEvents={leaving ? "none" : "box-none"} testID={testID}>
      {children}
    </Animated.View>
  );
}

export function FadeScope({ children }: { readonly children: ReactNode }) {
  return <LayoutAnimationConfig skipEntering>{children}</LayoutAnimationConfig>;
}

/** `screenLayout` des navigateurs : chaque écran dans sa `FadeScope`. */
export function fadeScreenLayout({ children }: { readonly children: ReactNode }) {
  return <FadeScope>{children}</FadeScope>;
}

/*
 * Transitions d'écran — décision de Hermann du 27/12/2026, à propos du fondu de changement de segment du Catalogue :
 * « l'animation est la parfaite, elle est à utiliser pour toutes les transitions d'écrans ». Le nouveau contenu apparaît avec le
 * fondu standard ; l'ancien disparaît aussitôt, sans fondu de sortie ni superposition. Un seul fondu par transition. Règle générale des
 * mouvements du 06/12/2026 (« un composant fondu appliqué partout »).
 * Onglets du haut (Catalogues, Calendrier, Profil) : fondu de `MOTION_TAB_FADE_MS` et onglets gardés en mémoire (`TopTabPanes`), décisions
 * de Hermann du 27/12/2026 (« ok », « ok »). [`ScreenTransitionFade` (corps remonté à chaque changement d'onglet, clé gardée par l'écran
 * d'onglet) — remplacé le 27/12/2026 par `TopTabPanes` et `TopTabFade`.]
 */

/** Écran d'onglet (`TabScreenTransition`) en cours d'arrivée : un onglet du haut qui change en même temps n'a pas de fondu propre (un seul fondu). */
const TabScreenArrivingContext = createContext(false);

/** Vrai pendant le fondu d'arrivée de l'écran de la barre du bas qui contient l'appelant. */
export function useTabScreenArriving(): boolean {
  return useContext(TabScreenArrivingContext);
}

const fadeStyles = StyleSheet.create({
  fill: { flex: 1 },
  /** Cadre du contenu remonté de `FadeOnKeyChange` : taille du contenu, ou toute la place du fondu quand elle est fixée. */
  content: { flexGrow: 1, flexShrink: 1 },
});

/** Fondu standard par l'opacité (même durée que `FADE_ENTERING`), des fondus enchaînés ci-dessus. */
const TAB_SCREEN_FADE = { duration: MOTION_FADE_MS, reduceMotion: ReduceMotion.System } as const;

type TabScreensMemory = {
  /** Première ouverture de l'application : l'écran d'onglet affiché d'emblée n'a pas de fondu d'arrivée. */
  readonly isOpening: () => boolean;
  /** Dernier écran affiché (nom de route), lu quand un autre écran arrive. */
  readonly lastShown: () => string | undefined;
  readonly noteShown: (route: string) => void;
  /** Deux routes qui sont des onglets du haut d'un même écran (Profil : Compte · Préférences · Confidentialité). */
  readonly sameScreen: (a: string, b: string) => boolean;
};

const TabScreensMemoryContext = createContext<TabScreensMemory | null>(null);

/**
 * Posé autour du navigateur à onglets (`app/(tabs)/_layout.tsx`) : distingue l'ouverture de l'application des changements d'écran, et un
 * changement d'onglet du haut du Profil (routes du même écran, `sameScreen`) d'un changement d'écran par la barre du bas.
 */
export function ScreenTransitionsHost({
  sameScreen,
  children,
}: {
  readonly sameScreen?: (a: string, b: string) => boolean;
  readonly children: ReactNode;
}) {
  const opening = useRef(true);
  const shown = useRef<string | undefined>(undefined);
  useEffect(() => {
    opening.current = false;
  }, []);
  const memory = useMemo<TabScreensMemory>(
    () => ({
      isOpening: () => opening.current,
      lastShown: () => shown.current,
      noteShown: (route) => {
        shown.current = route;
      },
      sameScreen: sameScreen ?? (() => false),
    }),
    [sameScreen],
  );
  return <TabScreensMemoryContext value={memory}>{children}</TabScreensMemoryContext>;
}

/**
 * Écran de la barre d'onglets du bas (routes cachées comprises) : chaque fois qu'il devient l'écran affiché, sauf à l'ouverture de
 * l'application, son contenu apparaît en fondu, par l'opacité sur le fil UI : `MOTION_FADE_MS` depuis un autre écran de la barre,
 * `MOTION_TAB_FADE_MS` depuis un onglet du haut du même écran (Profil, décision de Hermann du 27/12/2026). L'écran quitté est masqué
 * aussitôt par le navigateur, sans fondu ; son opacité est remise à zéro pour son prochain affichage. Aucun démontage : état et position de
 * défilement conservés. Une feuille ou une modale posée par-dessus ne change pas l'écran affiché des onglets : aucun fondu à sa fermeture.
 * [Fondu croisé natif (`animation: "fade"` des onglets) écarté : l'écran quitté s'y efface pendant que le nouveau apparaît.]
 *
 * Recette du 29/12/2026 (Hermann : l'effet d'appui du verre des boutons ronds manquait dans les écrans des onglets ; essai sans ce
 * fondu : « L'animation du bouton apparaît ») : l'écran n'est plus sous une vue dont l'opacité est animée — le verre natif y perdait
 * son effet d'appui. Le fondu est rendu par un voile de la couleur du fond des écrans d'onglet (thème du navigateur), posé par-dessus
 * et dont l'opacité va de 1 à 0, retiré à la fin de l'arrivée : même rendu (contenu × α + fond × (1 − α)), mêmes durées.
 * [Opacité animée sur la vue qui contient l'écran — remplacé.]
 */
function TabScreenTransition({
  active,
  route,
  testID,
  children,
}: {
  readonly active: boolean;
  readonly route: string;
  readonly testID: string;
  readonly children: ReactNode;
}) {
  const memory = useContext(TabScreensMemoryContext);
  const arrivalMs = () => {
    const previous = memory?.lastShown();
    return previous !== undefined && memory !== null && memory.sameScreen(previous, route) ? MOTION_TAB_FADE_MS : MOTION_FADE_MS;
  };
  const [phase, setPhase] = useState(() => {
    const arriving = active && memory !== null && !memory.isOpening();
    return { active, arriving, durationMs: arriving ? arrivalMs() : MOTION_FADE_MS };
  });
  let current = phase;
  if (phase.active !== active) {
    current = { active, arriving: active, durationMs: active ? arrivalMs() : phase.durationMs };
    setPhase(current);
  }
  const opacity = useSharedValue(current.arriving ? 0 : 1);
  useLayoutEffect(() => {
    if (current.active) memory?.noteShown(route);
  }, [current.active, memory, route]);
  useLayoutEffect(() => {
    if (!current.active) {
      cancelAnimation(opacity);
      opacity.value = 0;
      return undefined;
    }
    if (!current.arriving) return undefined;
    opacity.value = 0;
    opacity.value = withTiming(1, { duration: current.durationMs, reduceMotion: ReduceMotion.System });
    const timer = setTimeout(() => setPhase((value) => (value.arriving ? { ...value, arriving: false } : value)), current.durationMs);
    return () => clearTimeout(timer);
  }, [current.active, current.arriving, current.durationMs, opacity]);
  const { colors: theme } = useTheme();
  const veilStyle = useAnimatedStyle(() => ({ opacity: 1 - opacity.value }));
  return (
    <TabScreenArrivingContext value={current.arriving}>
      <View style={fadeStyles.fill} testID={testID}>
        {children}
        {current.arriving || !current.active ? (
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: theme.background }, veilStyle]} testID={`${testID}-veil`} />
        ) : null}
      </View>
    </TabScreenArrivingContext>
  );
}

/**
 * `screenLayout` du navigateur à onglets : `FadeScope` (éléments internes sans fondu à l'ouverture) et fondu d'arrivée de l'écran.
 * L'écran affiché est lu dans l'état des onglets (pas dans le focus, que retire aussi une feuille posée par-dessus).
 */
export function fadeTabScreenLayout({
  route,
  navigation,
  children,
}: {
  readonly route: { readonly key: string; readonly name: string };
  readonly navigation: { readonly getState: () => { readonly index: number; readonly routes: readonly { readonly key: string }[] } };
  readonly children: ReactNode;
}) {
  const state = navigation.getState();
  return (
    <FadeScope>
      <TabScreenTransition active={state.routes[state.index]?.key === route.key} route={route.name} testID={`tab-screen-transition-${route.name}`}>
        {children}
      </TabScreenTransition>
    </FadeScope>
  );
}
