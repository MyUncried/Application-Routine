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
