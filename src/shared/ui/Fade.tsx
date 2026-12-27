import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type ComponentType, type ReactNode } from "react";
import { Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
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
 * Hermann, 27/12/2026 : « la fenêtre des filtres doit apparaître et disparaître en fondu ». Contenu ouvert et fermé par une clé
 * (`contentKey` ; `null` : fermé) : apparition et disparition avec le fondu standard (`MOTION_FADE_MS`, même courbe que
 * `FADE_ENTERING`), par l'opacité sur le fil UI, comme l'arrivée d'un écran d'onglet. À la fermeture, le dernier contenu reste
 * affiché, sans toucher, le temps du fondu, puis il est retiré. Nouvelle clé pendant l'ouverture : l'ancien contenu est retiré
 * aussitôt et le nouveau apparaît en fondu (règle des transitions d'écran : « nouveau contenu en fondu, ancien retiré aussitôt »).
 * « Réduire les animations » : opacité posée sans fondu.
 */
export function FadePresence({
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
  // `content` : dernier contenu ouvert, affiché pendant le fondu de sortie.
  const [phase, setPhase] = useState<{ readonly key: string; readonly leaving: boolean; readonly content: ReactNode } | null>(() =>
    contentKey === null ? null : { key: contentKey, leaving: false, content: children },
  );
  let current = phase;
  if (contentKey !== null && (phase === null || phase.key !== contentKey || phase.leaving || phase.content !== children)) {
    current = { key: contentKey, leaving: false, content: children };
    setPhase(current);
  } else if (contentKey === null && phase !== null && !phase.leaving) {
    current = { ...phase, leaving: true };
    setPhase(current);
  }
  const opacity = useSharedValue(0);
  const key = current?.key;
  const leaving = current?.leaving === true;
  useLayoutEffect(() => {
    if (key === undefined) return undefined;
    if (!leaving) {
      opacity.value = 0;
      opacity.value = withTiming(1, TAB_SCREEN_FADE);
      return undefined;
    }
    opacity.value = withTiming(0, TAB_SCREEN_FADE);
    const timer = setTimeout(() => setPhase((value) => (value !== null && value.leaving ? null : value)), MOTION_FADE_MS);
    return () => clearTimeout(timer);
  }, [key, leaving, opacity]);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  if (current === null) return null;
  return (
    <Animated.View key={current.key} style={[style, animatedStyle]} pointerEvents={leaving ? "none" : "box-none"} testID={testID}>
      {current.content}
    </Animated.View>
  );
}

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
 */
export function FadeOnKeyChange({
  contentKey,
  children,
  style,
  testID,
}: {
  readonly contentKey: string;
  readonly children: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}) {
  const opacity = useSharedValue(1);
  const shownKey = useRef(contentKey);
  useLayoutEffect(() => {
    if (shownKey.current === contentKey) return;
    shownKey.current = contentKey;
    opacity.value = 0;
    opacity.value = withTiming(1, TAB_SCREEN_FADE);
  }, [contentKey, opacity]);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View key={contentKey} style={[style, animatedStyle]} pointerEvents="box-none" testID={testID}>
      {children}
    </Animated.View>
  );
}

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
 * fondu standard (`FADE_ENTERING`, `MOTION_FADE_MS`) ; l'ancien disparaît aussitôt, sans fondu de sortie ni superposition. Un seul
 * fondu par transition. Règle générale des mouvements du 06/12/2026 (« un composant fondu appliqué partout »).
 */

/** Mémoire de transition d'un écran d'onglet (`TabScreenTransition`), lue par les `ScreenTransitionFade` qu'il contient. */
type ScreenTransitionSlot = {
  /** Fondu d'arrivée de l'écran en cours : un contenu qui change en même temps n'a pas de fondu propre (un seul fondu). */
  readonly arriving: boolean;
  /** Dernière clé affichée dans l'écran : une vue rendue par un autre composant (Calendrier) garde la clé précédente. */
  readonly lastKey: () => string | undefined;
  readonly rememberKey: (key: string) => void;
};

const ScreenTransitionSlotContext = createContext<ScreenTransitionSlot | null>(null);

const fadeStyles = StyleSheet.create({ fill: { flex: 1 } });

function isNewKey(lastKey: string | undefined, key: string): boolean {
  return lastKey !== undefined && lastKey !== key;
}

/**
 * Fondu de transition d'écran (27/12/2026), repris à l'identique du changement de segment du Catalogue : une nouvelle clé remonte
 * le contenu, qui entre avec `FADE_ENTERING` ; l'ancien contenu est retiré aussitôt (`skipExiting` : ni sa sortie ni celle de ses
 * éléments). Même clé qu'avant (remontage sans changement de vue, par exemple l'Agenda revenu au jour) : aucun fondu. Pendant le
 * fondu d'arrivée de l'écran d'onglet : aucun fondu propre. À l'ouverture d'un écran, rien ne fond (`FadeScope`).
 */
export function ScreenTransitionFade({
  transitionKey,
  children,
  style,
  testID,
}: {
  readonly transitionKey: string;
  readonly children: ReactNode;
  /** Cadre du contenu ; absent : toute la place restante (`flex: 1`). */
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}) {
  const slot = useContext(ScreenTransitionSlotContext);
  const arriving = slot?.arriving === true;
  const [shown, setShown] = useState(() => ({
    key: transitionKey,
    fade: slot === null ? true : isNewKey(slot.lastKey(), transitionKey) && !arriving,
  }));
  let current = shown;
  if (shown.key !== transitionKey) {
    current = { key: transitionKey, fade: !arriving };
    setShown(current);
  }
  useEffect(() => {
    slot?.rememberKey(transitionKey);
  }, [slot, transitionKey]);
  return (
    <LayoutAnimationConfig key={current.key} skipExiting>
      <Animated.View entering={current.fade ? FADE_ENTERING : undefined} style={style ?? fadeStyles.fill} testID={testID}>
        {children}
      </Animated.View>
    </LayoutAnimationConfig>
  );
}

/** Première ouverture de l'application : l'écran d'onglet affiché d'emblée n'a pas de fondu d'arrivée. */
const TabScreenOpeningContext = createContext<(() => boolean) | null>(null);

/** Posé autour du navigateur à onglets (`app/(tabs)/_layout.tsx`) : distingue l'ouverture de l'application des changements d'écran. */
export function ScreenTransitionsHost({ children }: { readonly children: ReactNode }) {
  const opening = useRef(true);
  useEffect(() => {
    opening.current = false;
  }, []);
  const isOpening = useCallback(() => opening.current, []);
  return <TabScreenOpeningContext value={isOpening}>{children}</TabScreenOpeningContext>;
}

const TAB_SCREEN_FADE = { duration: MOTION_FADE_MS, reduceMotion: ReduceMotion.System } as const;

/**
 * Écran de la barre d'onglets du bas (routes cachées comprises) : chaque fois qu'il devient l'écran affiché, sauf à l'ouverture de
 * l'application, son contenu apparaît avec le fondu standard (même durée et même courbe que `FADE_ENTERING`), par l'opacité sur le
 * fil UI. L'écran quitté est masqué aussitôt par le navigateur, sans fondu ; son opacité est remise à zéro pour son prochain
 * affichage. Aucun démontage : état et position de défilement conservés. Une feuille ou une modale posée par-dessus ne change pas
 * l'écran affiché des onglets : aucun fondu à sa fermeture. [Fondu croisé natif (`animation: "fade"` des onglets) écarté :
 * l'écran quitté s'y efface pendant que le nouveau apparaît.]
 */
function TabScreenTransition({ active, testID, children }: { readonly active: boolean; readonly testID: string; readonly children: ReactNode }) {
  const isOpening = useContext(TabScreenOpeningContext);
  const [phase, setPhase] = useState(() => ({ active, arriving: active && isOpening !== null && !isOpening() }));
  let current = phase;
  if (phase.active !== active) {
    current = { active, arriving: active };
    setPhase(current);
  }
  const shownKey = useRef<string | undefined>(undefined);
  const lastKey = useCallback(() => shownKey.current, []);
  const rememberKey = useCallback((key: string) => {
    shownKey.current = key;
  }, []);
  const opacity = useSharedValue(current.arriving ? 0 : 1);
  useLayoutEffect(() => {
    if (!current.active) {
      cancelAnimation(opacity);
      opacity.value = 0;
      return undefined;
    }
    if (!current.arriving) return undefined;
    opacity.value = 0;
    opacity.value = withTiming(1, TAB_SCREEN_FADE);
    const timer = setTimeout(() => setPhase((value) => (value.arriving ? { ...value, arriving: false } : value)), MOTION_FADE_MS);
    return () => clearTimeout(timer);
  }, [current.active, current.arriving, opacity]);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const slot = useMemo(() => ({ arriving: current.arriving, lastKey, rememberKey }), [current.arriving, lastKey, rememberKey]);
  return (
    <ScreenTransitionSlotContext value={slot}>
      <Animated.View style={[fadeStyles.fill, animatedStyle]} testID={testID}>
        {children}
      </Animated.View>
    </ScreenTransitionSlotContext>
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
      <TabScreenTransition active={state.routes[state.index]?.key === route.key} testID={`tab-screen-transition-${route.name}`}>
        {children}
      </TabScreenTransition>
    </FadeScope>
  );
}
