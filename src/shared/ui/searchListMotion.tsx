import { createContext, useContext, useEffect, useMemo, useState, type ComponentProps, type ReactNode, type Ref } from "react";
import type { FlatList } from "react-native";
import Reanimated, {
  type FlatListPropsWithLayout,
  ReduceMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type EntryAnimationsValues,
  type ExitAnimationsValues,
  type LayoutAnimation,
  type LayoutAnimationsValues,
  type SharedValue,
} from "react-native-reanimated";
import { runOnUISync, scheduleOnUI } from "react-native-worklets";

import { MOTION_FADE_MS, MOTION_MOVE_MS } from "@/shared/ui/motion";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";

/**
 * Règle « Animation des listes » (`.claude/rules/animation-des-listes.md`) — décision de Hermann du 28/12/2026. Question : « Recherche :
 * la liste refait son fondu à chaque lettre tapée. On garde ça, ou bien la liste se met à jour sans fondu pendant la frappe ? » ;
 * réponse : « La liste se mets à jour sans fondu pendant la frappe, le cartes disparaissent;, et les autres remontent ». [Recherche :
 * fondu de toute la liste à chaque lettre (`FadeOnKeyChange`, recherche dans `listContentKey`, 27/12/2026) — remplacé.]
 *
 * Pendant la frappe (et à l'effacement de la recherche par ✕, traité comme la frappe), la liste reste affichée ; seules les cartes qui
 * changent s'animent, une seule fois et dans un ordre fixe, pour qu'aucune carte n'en recouvre une autre et qu'aucun trou ne reste :
 * 1. les cartes qui ne correspondent plus disparaissent en fondu, à leur place (`MOTION_FADE_MS`) — les autres ne bougent pas encore ;
 * 2. puis les cartes restantes glissent vers leur nouvelle place (`MOTION_MOVE_MS`) : elles remontent dans la place libérée, ou
 *    s'écartent pour faire la place des cartes qui reviennent ;
 * 3. puis les cartes qui reviennent apparaissent en fondu à leur place (`MOTION_FADE_MS`).
 * Une étape sans objet est sautée (frappe qui ne fait que retirer : 1 puis 2 ; lettre effacée qui ne fait que rajouter : 2 puis 3).
 * Rien de brusque (règle générale des mouvements du 06/12/2026) : chaque apparition et disparition est un fondu, chaque déplacement un
 * glissement. Une carte hors de l'écran (au-dessus ou au-dessous) ne s'anime pas. « Réduire les animations » : immédiat.
 *
 * Filtre, tri, statut, segment, vue, effacement des filtres : inchangés — fondu de toute la liste (`FadeOnKeyChange`). Une carte
 * ajoutée ou retirée par une action (duplication, archivage, pile dépliée…) garde son animation propre : hors d'un changement de
 * recherche, les animations de ce module rendent la main aux animations propres de la liste (ou à aucune).
 *
 * Mise en œuvre (choix technique) : la phase de recherche est posée sur le fil UI de façon synchrone (`runOnUISync`) pendant le rendu
 * qui porte la nouvelle recherche, avant son montage ; les animations d'entrée, de sortie et de place (`entering`, `exiting`, `layout`,
 * `itemLayoutAnimation`) la lisent au moment où elles démarrent. Elle retombe après la durée de l'enchaînement, ou au premier rendu
 * qui n'est pas un changement de recherche.
 */

type SearchPhase = {
  /** Faux : hors d'un changement de recherche — animations propres de la liste. */
  readonly on: boolean;
  /** Attente avant le glissement des cartes restantes (fondu de sortie d'abord, s'il y a des cartes retirées). */
  readonly moveDelay: number;
  /** Attente avant le fondu d'entrée des cartes qui reviennent (après le glissement). */
  readonly enterDelay: number;
  /** Numéro du changement de recherche (relance la durée de la phase). */
  readonly run: number;
};

const OFF: SearchPhase = { on: false, moveDelay: 0, enterDelay: 0, run: 0 };

const FADE_TIMING = { duration: MOTION_FADE_MS, reduceMotion: ReduceMotion.System } as const;
const MOVE_TIMING = { duration: MOTION_MOVE_MS, reduceMotion: ReduceMotion.System } as const;
/**
 * Hors recherche, liste sans transition de place propre : la carte est posée à sa place, par une valeur constante tenue quelques trames
 * (même procédé que `followDrawerLayout`, `SheetMotion.tsx` : une animation de durée nulle peut laisser la vue à son ancienne place).
 */
const HOLD_TIMING = { duration: 100 } as const;

export type SearchListMotion = {
  readonly phase: SharedValue<SearchPhase>;
};

type EnteringFn = (values: EntryAnimationsValues) => LayoutAnimation;
type ExitingFn = (values: ExitAnimationsValues) => LayoutAnimation;
type LayoutFn = (values: LayoutAnimationsValues) => LayoutAnimation;

const SearchMotionContext = createContext<SearchListMotion | null>(null);

/** Fournit l'animation de la recherche aux cartes de la liste (`SearchMotionItem`, `useSearchComposedMotion`). */
export function SearchMotionProvider({ motion, children }: { readonly motion: SearchListMotion | null; readonly children: ReactNode }) {
  return <SearchMotionContext value={motion}>{children}</SearchMotionContext>;
}

export function useSearchMotion(): SearchListMotion | null {
  return useContext(SearchMotionContext);
}

function sameIds(left: ReadonlySet<string>, right: readonly string[]): boolean {
  if (left.size !== right.length) return false;
  return right.every((id) => left.has(id));
}

/**
 * Phase de recherche d'une liste. `query` : recherche affichée par la liste ; `contentKey` : clé de son fondu d'ensemble
 * (`listContentKey`, sans la recherche) ; `ids` : clés des cartes affichées, dans l'ordre. Un changement de recherche à clé égale qui
 * change les cartes affichées déclenche l'enchaînement ; tout le reste le laisse inactif. `null` sous « Réduire les animations ».
 */
export function useSearchListMotion({
  query,
  contentKey,
  ids,
}: {
  readonly query: string;
  readonly contentKey: string;
  readonly ids: readonly string[];
}): SearchListMotion | null {
  const reduceMotion = useReduceMotion();
  const phase = useSharedValue<SearchPhase>(OFF);
  const trimmed = query.trim();
  // Dernier état validé (affiché) de la liste : la comparaison se fait toujours avec lui (rendus répétés d'une même mise à jour).
  const [shown, setShown] = useState(() => ({ query: trimmed, contentKey, ids: new Set(ids) }));
  const [uiPhase, setUiPhase] = useState<SearchPhase>(OFF);
  // État ajusté pendant le rendu (aucune image intermédiaire) : la phase du rendu qui va être monté.
  if (shown.query !== trimmed || shown.contentKey !== contentKey || !sameIds(shown.ids, ids)) {
    let next: SearchPhase = OFF;
    if (!reduceMotion && shown.contentKey === contentKey && shown.query !== trimmed && !sameIds(shown.ids, ids)) {
      const current = new Set(ids);
      const removed = [...shown.ids].some((id) => !current.has(id));
      const added = ids.some((id) => !shown.ids.has(id));
      const moveDelay = removed ? MOTION_FADE_MS : 0;
      // Chaque changement de recherche relance la durée de la phase (`run`).
      next = { on: true, moveDelay, enterDelay: added ? moveDelay + MOTION_MOVE_MS : 0, run: uiPhase.run + 1 };
    }
    if (next.on || uiPhase.on) {
      // Avant le montage de ce rendu : les animations des cartes lisent la phase au moment où elles démarrent.
      runOnUISync(() => {
        "worklet";
        phase.value = next;
      });
      setUiPhase(next);
    }
    setShown({ query: trimmed, contentKey, ids: new Set(ids) });
  }
  // La phase retombe à la fin de l'enchaînement : une carte montée ensuite (défilement) n'a pas l'animation de la recherche.
  useEffect(() => {
    if (!uiPhase.on) return undefined;
    const timer = setTimeout(() => {
      scheduleOnUI(() => {
        "worklet";
        phase.value = OFF;
      });
      setUiPhase(OFF);
    }, uiPhase.enterDelay + MOTION_FADE_MS + uiPhase.moveDelay + MOTION_MOVE_MS);
    return () => clearTimeout(timer);
  }, [phase, uiPhase]);
  return useMemo(() => (reduceMotion ? null : { phase }), [phase, reduceMotion]);
}

/** Vrai : la carte est entièrement hors de l'écran (au-dessus ou au-dessous). */
function offscreen(globalY: number, height: number, windowHeight: number): boolean {
  "worklet";
  return globalY + height <= 0 || globalY >= windowHeight;
}

const NONE: LayoutAnimation = { initialValues: {}, animations: {} };

function searchEntering(phase: SharedValue<SearchPhase>, own: EnteringFn | undefined, secondary: boolean): EnteringFn {
  return (values) => {
    "worklet";
    const current = phase.value;
    if (!current.on) return own === undefined ? NONE : own(values);
    if (secondary || offscreen(values.targetGlobalOriginY, values.targetHeight, values.windowHeight)) return NONE;
    return { initialValues: { opacity: 0 }, animations: { opacity: withDelay(current.enterDelay, withTiming(1, FADE_TIMING)) } };
  };
}

function searchExiting(phase: SharedValue<SearchPhase>, own: ExitingFn | undefined, secondary: boolean): ExitingFn {
  return (values) => {
    "worklet";
    const current = phase.value;
    if (!current.on) return own === undefined ? NONE : own(values);
    if (secondary || offscreen(values.currentGlobalOriginY, values.currentHeight, values.windowHeight)) return NONE;
    return { initialValues: { opacity: 1 }, animations: { opacity: withTiming(0, FADE_TIMING) } };
  };
}

function searchLayout(phase: SharedValue<SearchPhase>, own: LayoutFn | undefined): LayoutFn {
  return (values) => {
    "worklet";
    const current = phase.value;
    const still =
      offscreen(values.currentGlobalOriginY, values.currentHeight, values.windowHeight) &&
      offscreen(values.targetGlobalOriginY, values.targetHeight, values.windowHeight);
    if (current.on && !still) {
      return {
        initialValues: { originX: values.currentOriginX, originY: values.currentOriginY, width: values.targetWidth, height: values.targetHeight },
        animations: {
          originX: withDelay(current.moveDelay, withTiming(values.targetOriginX, MOVE_TIMING)),
          originY: withDelay(current.moveDelay, withTiming(values.targetOriginY, MOVE_TIMING)),
        },
      };
    }
    if (own !== undefined) return own(values);
    const target = { originX: values.targetOriginX, originY: values.targetOriginY, width: values.targetWidth, height: values.targetHeight };
    return {
      initialValues: { ...target },
      animations: {
        originX: withTiming(target.originX, HOLD_TIMING),
        originY: withTiming(target.originY, HOLD_TIMING),
        width: withTiming(target.width, HOLD_TIMING),
        height: withTiming(target.height, HOLD_TIMING),
      },
    };
  };
}

/** Animation de place propre d'une liste : fonction (worklet) ou constructeur Reanimated (`LinearTransition…`). */
type OwnLayout = LayoutFn | { readonly build: () => LayoutFn } | undefined;

function layoutFunction(own: OwnLayout): LayoutFn | undefined {
  if (own === undefined) return undefined;
  return typeof own === "function" ? own : own.build();
}

/**
 * Animations d'une carte d'une liste qui a déjà les siennes (révélation, glissement des voisines) : pendant un changement de recherche,
 * celles de la recherche ; sinon les siennes, inchangées. Sans liste en recherche animée (`SearchMotionProvider` absent) : les siennes.
 * `secondary` : vue intérieure d'une carte à deux vues (contenu d'un cadre de découpe) — aucune animation propre à la recherche (le
 * cadre la porte). `ownLayoutOnly` : la carte n'a de transition de place que la sienne — sans elle (geste en cours), aucune.
 */
export function useSearchComposedMotion({
  entering,
  exiting,
  layout,
  secondary = false,
  ownLayoutOnly = false,
}: {
  readonly entering?: EnteringFn;
  readonly exiting?: ExitingFn;
  readonly layout?: OwnLayout;
  readonly secondary?: boolean;
  readonly ownLayoutOnly?: boolean;
}): { readonly entering?: EnteringFn; readonly exiting?: ExitingFn; readonly layout?: OwnLayout } {
  const motion = useSearchMotion();
  return useMemo(() => {
    if (motion === null) return { entering, exiting, layout };
    return {
      entering: searchEntering(motion.phase, entering, secondary),
      exiting: searchExiting(motion.phase, exiting, secondary),
      layout: secondary || (ownLayoutOnly && layout === undefined) ? layout : searchLayout(motion.phase, layoutFunction(layout)),
    };
  }, [entering, exiting, layout, motion, ownLayoutOnly, secondary]);
}

/** Transition de place des cellules d'une liste virtualisée (`itemLayoutAnimation`) : celle de la recherche pendant la frappe. */
export function useSearchItemLayout(own?: OwnLayout): OwnLayout {
  const motion = useSearchMotion();
  return useMemo(() => (motion === null ? own : searchLayout(motion.phase, layoutFunction(own))), [motion, own]);
}

/**
 * Liste virtualisée sans transition de place propre (Journal) : `FlatList` de Reanimated (même liste native) dont les cellules glissent
 * pendant un changement de recherche ; sans `SearchMotionProvider` actif, aucune transition (comme une `FlatList`).
 */
export function SearchMotionFlatList<T>({ ref, ...props }: FlatListPropsWithLayout<T> & { readonly ref?: Ref<FlatList<T>> }) {
  const itemLayout = useSearchItemLayout(undefined);
  return <Reanimated.FlatList<T> {...props} ref={ref} itemLayoutAnimation={itemLayout as FlatListPropsWithLayout<T>["itemLayoutAnimation"]} />;
}

/**
 * Cadre d'une carte d'une liste sans animation propre (Journal, Programmes, feuilles de sélection) : pendant un changement de recherche,
 * sortie en fondu, glissement, entrée en fondu ; sinon aucune animation (carte posée à sa place). Sans `SearchMotionProvider` : une
 * vue simple.
 */
export function SearchMotionItem({ children, ...props }: ComponentProps<typeof Reanimated.View> & { readonly children?: ReactNode }) {
  const active = useSearchMotion() !== null;
  // Transition de place propre éventuelle (`layout`, par ex. glissement pendant un repli de pile) : gardée hors recherche.
  const motion = useSearchComposedMotion({ layout: props.layout as OwnLayout });
  if (!active) return <Reanimated.View {...props}>{children}</Reanimated.View>;
  return (
    <Reanimated.View {...props} entering={motion.entering} exiting={motion.exiting} layout={motion.layout as LayoutFn}>
      {children}
    </Reanimated.View>
  );
}
