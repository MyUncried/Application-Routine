import { expect } from "@jest/globals";
import { screen } from "@testing-library/react-native";
import type { ReactTestInstance } from "react-test-renderer";
import { LayoutAnimationConfig } from "react-native-reanimated";

import { FadeOnKeyChange } from "@/shared/ui/Fade";

/**
 * Règle permanente « Animation des listes » (`.claude/rules/animation-des-listes.md`), décision de Hermann du 27/12/2026 (« oui » à
 * « Fondu commun quand le filtre ou la recherche change ; glissement réservé à l'ajout ou au retrait d'une seule carte ») puis « Je veux
 * une bonne fois pour toute une transition standard. Ça change à chaque fois. ».
 *
 * Outil de test commun : la liste est portée par un seul `FadeOnKeyChange` (repéré par son `testID`) ; sa clé change quand l'ensemble
 * change ; aucune carte n'y joue d'entrée, de sortie ou de glissement non neutralisé.
 */
export function listFade(testID: string): ReactTestInstance {
  const fades = screen.UNSAFE_getAllByType(FadeOnKeyChange).filter((instance) => instance.props.testID === testID);
  expect(fades).toHaveLength(1);
  return fades[0]!;
}

export function listFadeKey(testID: string): string {
  return listFade(testID).props.contentKey as string;
}

/** Vrai : `node` est sous une `LayoutAnimationConfig` qui neutralise entrées et sorties, à l'intérieur de `fade`. */
function neutralized(node: ReactTestInstance, fade: ReactTestInstance): boolean {
  let current: ReactTestInstance | null = node.parent;
  while (current !== null && current !== fade) {
    if (current.type === LayoutAnimationConfig && current.props.skipEntering === true && current.props.skipExiting === true) return true;
    current = current.parent;
  }
  return false;
}

/**
 * Cartes de la liste (`cardTestID`) : aucune ne reçoit d'`entering`, d'`exiting` ou de `layout` actif — absent, ou neutralisé par le
 * remontage de `FadeOnKeyChange` (`LayoutAnimationConfig` `skipEntering` / `skipExiting`). Seuls les cadres des cartes et leurs
 * descendants sont examinés.
 */
export function expectNoCardMotion(testID: string, cardTestID: RegExp): void {
  const fade = listFade(testID);
  const cards = fade.findAll((node) => typeof node.type === "string" && typeof node.props.testID === "string" && cardTestID.test(node.props.testID));
  expect(cards.length).toBeGreaterThan(0);
  for (const card of cards) {
    const moving = [card, ...card.findAll((node) => typeof node.type === "string")].filter(
      (node) => node.props.entering !== undefined || node.props.exiting !== undefined || node.props.layout !== undefined,
    );
    for (const node of moving) {
      expect({ testID: card.props.testID, neutralized: neutralized(node, fade) }).toEqual({ testID: card.props.testID, neutralized: true });
    }
  }
}

/**
 * Décision de Hermann du 28/12/2026 (« La liste se mets à jour sans fondu pendant la frappe, le cartes disparaissent;, et les autres
 * remontent ») : pendant la frappe, la clé ne change pas ; les cartes portent les animations de la recherche (`searchListMotion.tsx`).
 * Jest ne joue aucune animation : on appelle les fonctions d'animation confiées aux vues, avec une carte visible à l'écran.
 */
const ON_SCREEN = {
  targetOriginX: 0,
  targetOriginY: 200,
  targetWidth: 300,
  targetHeight: 80,
  targetGlobalOriginX: 0,
  targetGlobalOriginY: 300,
  targetBorderRadius: 0,
  currentOriginX: 0,
  currentOriginY: 300,
  currentWidth: 300,
  currentHeight: 80,
  currentGlobalOriginX: 0,
  currentGlobalOriginY: 400,
  currentBorderRadius: 0,
  windowWidth: 390,
  windowHeight: 844,
};
/** Même carte, hors de l'écran (au-dessous). */
const OFF_SCREEN = { ...ON_SCREEN, targetGlobalOriginY: 2000, currentGlobalOriginY: 2000 };

type Animation = { readonly initialValues: Record<string, unknown>; readonly animations: Record<string, unknown> };
type Animated = Pick<ReactTestInstance, "props">;
function run(node: Animated, prop: "entering" | "exiting" | "layout", offscreen = false): Animation {
  const animation = node.props[prop] as ((values: typeof ON_SCREEN) => Animation) | undefined;
  expect(typeof animation).toBe("function");
  return animation!(offscreen ? OFF_SCREEN : ON_SCREEN);
}

/** La carte retirée par la recherche (props lues avant son retrait) disparaît en fondu, à sa place (opacité 1 → 0) ; hors de l'écran, sans animation. */
export function expectSearchFadeOut(node: Animated): void {
  const exit = run(node, "exiting");
  expect(exit.initialValues.opacity).toBe(1);
  expect(exit.animations.opacity).toBeDefined();
  expect(exit.animations.originY).toBeUndefined();
  expect(run(node, "exiting", true).animations).toEqual({});
}

/** La carte revenue par la recherche apparaît en fondu à sa place (opacité 0 → 1) ; hors de l'écran, sans animation. */
export function expectSearchFadeIn(node: Animated): void {
  const enter = run(node, "entering");
  expect(enter.initialValues.opacity).toBe(0);
  expect(enter.animations.opacity).toBeDefined();
  expect(enter.animations.transform).toBeUndefined();
  expect(run(node, "entering", true).animations).toEqual({});
}

/** La carte restante glisse de son ancienne place vers la nouvelle (`layout` ou `itemLayoutAnimation`). */
export function expectSearchSlide(node: Animated, prop: "layout" = "layout"): void {
  const slide = run(node, prop);
  expect(slide.initialValues.originY).toBe(ON_SCREEN.currentOriginY);
  expect(slide.animations.originY).toBeDefined();
}

/** Hors d'un changement de recherche : la sortie n'est pas celle de la recherche (animation propre, ou aucune). */
export function expectNoSearchFadeOut(node: Animated): void {
  const exiting = node.props.exiting as ((values: typeof ON_SCREEN) => Animation) | undefined;
  if (exiting === undefined) return;
  expect(exiting(ON_SCREEN).initialValues.opacity).not.toBe(1);
}

/**
 * Vrai : la vue porte une animation propre (hors recherche) pour `prop`. Les cartes d'une liste en recherche animée portent toujours
 * des fonctions d'animation (une carte retirée doit avoir la sienne avant son retrait) : au repos, elles ne jouent rien (entrée et
 * sortie vides, transition de place réduite à la place cible), sauf animation propre de la carte.
 */
export function hasOwnMotion(node: Animated, prop: "entering" | "exiting" | "layout"): boolean {
  const animation = node.props[prop] as ((values: typeof ON_SCREEN) => Animation) | { build: () => (values: typeof ON_SCREEN) => Animation } | undefined;
  if (animation === undefined || animation === null) return false;
  const fn = typeof animation === "function" ? animation : animation.build();
  const result = fn(ON_SCREEN);
  if (Object.keys(result.animations ?? {}).length === 0) return false;
  if (prop === "layout" && result.initialValues.originY === ON_SCREEN.targetOriginY && result.initialValues.originX === ON_SCREEN.targetOriginX) return false;
  return true;
}
