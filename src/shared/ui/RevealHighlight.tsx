import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { FADE_ENTERING, FADE_EXITING } from "@/shared/ui/Fade";
import { MOTION_FADE_MS, MOTION_MOVE_MS } from "@/shared/ui/motion";

/**
 * Mise en évidence brève d'un élément à l'arrivée sur un écran — réponses de Hermann du 31/12/2026 (écran Complètes) : « Changer de
 * mouvement → » ouvre la composition « défilée jusqu'à l'exercice concerné et mis en évidence brièvement » ; une ligne des séances non
 * terminées ouvre le Calendrier au jour de la séance, « avec la séance concernée mise en évidence brièvement (défilement jusqu'à elle si
 * besoin) ».
 *
 * L'écran fournit la cible (`RevealProvider`) et la façon d'amener un élément à l'écran ; l'élément visé (`useRevealFlash`) demande le
 * défilement une fois mis en page, puis affiche un voile teinté (`RevealFlash`) qui apparaît et disparaît en fondu commun.
 */

/** Durée d'affichage du voile entre son apparition et sa disparition (durée d'affichage, pas une durée de mouvement : voir `motion.ts`). */
export const REVEAL_HOLD_MS = 1200;
/** Attente avant la mise en évidence : l'écran a fini d'apparaître en fondu et sa liste est placée (temps d'attente, voir `motion.ts`). */
export const REVEAL_DELAY_MS = MOTION_FADE_MS;
/** Marge entre l'élément amené à l'écran et le bord de la zone visible. */
export const REVEAL_MARGIN = 16;
/** Teinte du voile : bleu KODJO très léger. */
const REVEAL_TINT = "rgba(5, 8, 229, 0.12)";

type Reveal = {
  /** Clé de l'élément à mettre en évidence ; `null` : aucun. */
  readonly target: string | null;
  /** Amène l'élément à l'écran, puis appelle `done` (après le défilement éventuel). */
  readonly reveal: (node: View | null, done: () => void) => void;
};

const RevealContext = createContext<Reveal | null>(null);

export function RevealProvider({ target, reveal, children }: { readonly target: string | null; readonly reveal: Reveal["reveal"]; readonly children: ReactNode }) {
  // Valeur stable tant que la cible ne change pas ; la fonction de défilement la plus récente est appelée.
  const latest = useRef(reveal);
  useEffect(() => {
    latest.current = reveal;
  });
  const value = useMemo<Reveal>(() => ({ target, reveal: (node, done) => latest.current(node, done) }), [target]);
  return <RevealContext.Provider value={value}>{children}</RevealContext.Provider>;
}

/** Vrai pendant la mise en évidence de l'élément `key` (une fois par écran) ; `ref` : l'élément à amener à l'écran. */
export function useRevealFlash(key: string, ref: RefObject<View | null>): boolean {
  const context = useContext(RevealContext);
  const [flash, setFlash] = useState(false);
  const done = useRef(false);
  const active = context !== null && context.target === key;
  useEffect(() => {
    if (!active || context === null) return undefined;
    let hold: ReturnType<typeof setTimeout> | null = null;
    // Après l'apparition de l'écran et sa mise en page (défilement initial compris), une seule fois.
    const start = setTimeout(() => {
      if (done.current) return;
      done.current = true;
      context.reveal(ref.current, () => {
        setFlash(true);
        hold = setTimeout(() => setFlash(false), MOTION_FADE_MS + REVEAL_HOLD_MS);
      });
    }, REVEAL_DELAY_MS);
    return () => {
      clearTimeout(start);
      if (hold !== null) clearTimeout(hold);
    };
  }, [active, context, ref]);
  return flash;
}

/** Voile teinté de la mise en évidence, posé sur toute la surface de l'élément (fondus communs). */
export function RevealFlash({ visible, radius = 0, testID }: { readonly visible: boolean; readonly radius?: number; readonly testID?: string }) {
  if (!visible) return null;
  return (
    <Animated.View
      entering={FADE_ENTERING}
      exiting={FADE_EXITING}
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.flash, { borderRadius: radius }]}
      testID={testID}
    />
  );
}

type Measurable = { measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => void };

/**
 * Défilement qui amène un élément dans la zone visible d'une liste : aucun défilement s'il y est déjà ; sinon, juste assez pour le
 * montrer (sous `topInset`, la part couverte par un en-tête), puis `done` à la fin du mouvement.
 */
export function scrollReveal(viewport: () => Measurable | null, offset: () => number, scrollTo: (y: number) => void, topInset = 0): Reveal["reveal"] {
  return (node, done) => {
    const frame = viewport();
    if (node === null || frame === null) {
      done();
      return;
    }
    frame.measureInWindow((_x, top, _width, height) => {
      node.measureInWindow((_nx, y, _nwidth, nodeHeight) => {
        const visibleTop = top + topInset + REVEAL_MARGIN;
        const visibleBottom = top + height - REVEAL_MARGIN;
        const delta = y < visibleTop ? y - visibleTop : y + nodeHeight > visibleBottom ? Math.min(y + nodeHeight - visibleBottom, y - visibleTop) : 0;
        if (delta === 0) {
          done();
          return;
        }
        scrollTo(Math.max(0, offset() + delta));
        setTimeout(done, MOTION_MOVE_MS);
      });
    });
  };
}

const styles = StyleSheet.create({
  flash: { backgroundColor: REVEAL_TINT },
});

/** Enveloppe d'un élément de liste qui peut être visé (cartes rendues par une fonction, sans composant propre). */
export function RevealTarget({ revealKey, radius = 0, testID, children }: { readonly revealKey: string; readonly radius?: number; readonly testID?: string; readonly children: ReactNode }) {
  const ref = useRef<View>(null);
  const flash = useRevealFlash(revealKey, ref);
  return (
    <View ref={ref} collapsable={false}>
      {children}
      <RevealFlash visible={flash} radius={radius} {...(testID === undefined ? {} : { testID })} />
    </View>
  );
}
