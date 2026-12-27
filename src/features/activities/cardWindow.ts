import { useCallback, useSyncExternalStore } from "react";
import { Dimensions } from "react-native";

/**
 * Règle « Performance des listes » (Hermann, 27/12/2026, règle 10) et décision de Hermann du 27/12/2026 sur le catalogue des
 * Mouvements : « le mouvement de glisser déposé du catalogue des mouvements devrait être assez marginal, ce n'est pas une
 * opération que l'on devrait faire tous les jours. Il est plus important que le défilement et que l'affichage du catalogue soit
 * fluide. » ; « Le glisse est déposé doit être fluide aussi » ; « Et je ne suis pas d'accord pour que tu changes le comportement
 * sans me dire ».
 *
 * Fenêtre de rendu des cartes d'une longue liste : seules les cartes proches de la zone visible sont montées (rangée à actions
 * glissées, photo, textes) ; les autres sont remplacées par une place vide de même hauteur. Toute la structure de la liste
 * (entrées, piles, filets, cadres animés) reste montée : mises en page, animations d'entrée, de sortie et de place, mesures des
 * emplacements de dépose et suivi du doigt sont ceux d'avant, à l'identique. Rien n'est écrit dans l'état de l'écran à chaque
 * défilement : chaque place s'abonne à sa propre entrée et n'est redessinée que lorsqu'elle entre dans la fenêtre ou en sort.
 * Classe D (aucun effet visible attendu).
 */

/** Entrées montées avant toute mesure (premier affichage) : de quoi remplir l'écran. */
export const CARD_WINDOW_INITIAL_ITEMS = 20;
/** Une entrée entre dans la fenêtre à moins de deux hauteurs d'écran de la zone visible… */
const ENTER_SCREENS = 2;
/** … et n'en sort qu'au-delà de trois (écart : aucun montage / démontage répété au même endroit). */
const LEAVE_SCREENS = 3;

type Box = { readonly y: number; readonly height: number };

export class CardWindow {
  private readonly boxes = new Map<string, Box>();
  private readonly near = new Set<string>();
  private readonly listeners = new Map<string, Set<() => void>>();
  private offset = 0;
  private origin = 0;
  private viewport = Dimensions.get("window").height;

  /** Place mesurée d'une entrée, dans le repère du conteneur des entrées. */
  setBox(key: string, y: number, height: number): void {
    const previous = this.boxes.get(key);
    if (previous !== undefined && previous.y === y && previous.height === height) return;
    this.boxes.set(key, { y, height });
    this.update(previous === undefined ? key : null);
  }

  /** Haut du conteneur des entrées dans le contenu défilant (réserve de tête). */
  setOrigin(y: number): void {
    if (y === this.origin) return;
    this.origin = y;
    this.update(null);
  }

  /** Décalage de défilement du contenu. */
  setOffset(offset: number): void {
    if (!Number.isFinite(offset) || offset === this.offset) return;
    this.offset = offset;
    this.update(null);
  }

  currentOffset(): number {
    return this.offset;
  }

  /** Hauteur de la zone visible. */
  setViewport(height: number): void {
    if (!(height > 0) || height === this.viewport) return;
    this.viewport = height;
    this.update(null);
  }

  /** Vrai : entrée dans la fenêtre ; `null` : pas encore mesurée. */
  isNear(key: string): boolean | null {
    if (!this.boxes.has(key)) return null;
    return this.near.has(key);
  }

  subscribe(key: string, listener: () => void): () => void {
    let set = this.listeners.get(key);
    if (set === undefined) {
      set = new Set();
      this.listeners.set(key, set);
    }
    set.add(listener);
    return () => {
      set.delete(listener);
      if (set.size === 0) this.listeners.delete(key);
    };
  }

  private update(measured: string | null): void {
    const top = this.offset - this.origin;
    const bottom = top + this.viewport;
    const changed: string[] = measured === null ? [] : [measured];
    for (const [key, box] of this.boxes) {
      const was = this.near.has(key);
      const margin = (was ? LEAVE_SCREENS : ENTER_SCREENS) * this.viewport;
      const is = box.y + box.height >= top - margin && box.y <= bottom + margin;
      if (is === was) continue;
      if (is) this.near.add(key);
      else this.near.delete(key);
      if (key !== measured) changed.push(key);
    }
    for (const key of changed) {
      const set = this.listeners.get(key);
      if (set !== undefined) for (const listener of [...set]) listener();
    }
  }
}

/**
 * Vrai : la carte de l'entrée `key` (rang `index`) est montée. Avant la première mesure, les `CARD_WINDOW_INITIAL_ITEMS`
 * premières entrées le sont.
 */
export function useCardWindowNear(cardWindow: CardWindow, key: string, index: number): boolean {
  const subscribe = useCallback((listener: () => void) => cardWindow.subscribe(key, listener), [cardWindow, key]);
  const getSnapshot = useCallback(() => cardWindow.isNear(key), [cardWindow, key]);
  const near = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return near ?? index < CARD_WINDOW_INITIAL_ITEMS;
}
