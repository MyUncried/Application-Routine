import { describe, expect, it } from "@jest/globals";

import type { LayoutStopPoint } from "@/domain/sessions/layoutStopPoints";
import type { SessionStructure } from "@/domain/sessions/structure";
import { layoutDropCandidates, layoutHeaderKey, layoutItemKey, type LayoutBox } from "@/features/sessions/layoutDrop";
import { layoutHighestLanding, layoutSettleOffset } from "@/features/sessions/layoutDragShifts";

/**
 * Recette iPhone du 04/12/2026 (Composition, déplacement d'une carte, « soubresaut au déplacement ») : amenée tout en haut, la
 * carte soulevée recouvrait la rangée « Compte à rebours initial » (≈ 25 pt au-dessus de son emplacement final) puis sautait vers
 * le bas au lâcher. Attendu : la carte flottante ne dépasse pas le haut de son emplacement possible le plus haut. Haut le plus
 * haut où l'élément saisi peut se poser (`layoutHighestLanding`) : borne de sa translation ; posé là, aucun saut au lâcher.
 */

type Layout = SessionStructure<string, LayoutStopPoint>;
const id = (exercise: string) => exercise;
const gapOf = (container: { kind: string }) => (container.kind === "SESSION" ? 8 : 9);
const box = (top: number, height: number): LayoutBox => ({ top, height });

/** e0, Circuit A [a1, a2], Circuit B [b1], e9 — mesures du test d'écran B.4. */
const twoCircuits: Layout = {
  elements: [
    { kind: "EXERCISE", exercise: "e0" },
    { kind: "CIRCUIT", circuit: { id: "ca", repeatCount: 1, nature: "TOURS", exercises: ["a1", "a2"] } },
    { kind: "CIRCUIT", circuit: { id: "cb", repeatCount: 2, nature: "SERIES", exercises: ["b1"] } },
    { kind: "EXERCISE", exercise: "e9" },
  ],
  stopPoints: [],
};
const boxes = new Map<string, LayoutBox>([
  [layoutItemKey({ kind: "EXERCISE", id: "e0" }), box(0, 80)],
  [layoutItemKey({ kind: "CIRCUIT", id: "ca" }), box(100, 220)],
  [layoutHeaderKey("CIRCUIT", "ca"), box(114, 18)],
  [layoutItemKey({ kind: "EXERCISE", id: "a1" }), box(141, 80)],
  [layoutItemKey({ kind: "EXERCISE", id: "a2" }), box(230, 80)],
  [layoutItemKey({ kind: "CIRCUIT", id: "cb" }), box(340, 130)],
  [layoutHeaderKey("CIRCUIT", "cb"), box(354, 18)],
  [layoutItemKey({ kind: "EXERCISE", id: "b1" }), box(381, 80)],
  [layoutItemKey({ kind: "EXERCISE", id: "e9" }), box(490, 80)],
]);

describe("Recette du 04/12/2026 — haut le plus haut où l'élément saisi peut se poser", () => {
  it("carte de la Séance : haut du premier élément ; posée là, aucun décalage au lâcher", () => {
    const source = { kind: "EXERCISE", id: "e9" } as const;
    const lifted = { boxKey: layoutItemKey(source), gap: 8 };
    const candidates = layoutDropCandidates(twoCircuits, source, boxes, id, gapOf);
    expect(layoutHighestLanding(boxes, lifted, candidates)).toBe(0);
    const top = candidates.find((candidate) => candidate.container.kind === "SESSION" && candidate.index === 0)!;
    // Translation bornée : 0 − 490.
    expect(layoutSettleOffset(boxes, lifted, { ...top, gap: 8 }, -490)).toBe(0);
  });

  it("Circuit saisi : haut du premier élément de la Séance", () => {
    const source = { kind: "CIRCUIT", id: "cb" } as const;
    const lifted = { boxKey: layoutItemKey(source), gap: 8 };
    expect(layoutHighestLanding(boxes, lifted, layoutDropCandidates(twoCircuits, source, boxes, id, gapOf))).toBe(0);
  });

  it("premier élément saisi : l'emplacement de tête, calculé comme sa mise en place au lâcher (`layoutSettleOffset`)", () => {
    const source = { kind: "EXERCISE", id: "e0" } as const;
    const lifted = { boxKey: layoutItemKey(source), gap: 8 };
    // Emplacement de tête : haut de ca (100), place de e0 refermée (80 + 8).
    expect(layoutHighestLanding(boxes, lifted, layoutDropCandidates(twoCircuits, source, boxes, id, gapOf))).toBe(12);
  });

  it("élément non mesuré ou aucun emplacement : pas de borne", () => {
    expect(layoutHighestLanding(boxes, { boxKey: "item:EXERCISE:inconnu", gap: 8 }, [{ insertTop: 0 }])).toBeNull();
    expect(layoutHighestLanding(boxes, { boxKey: layoutItemKey({ kind: "EXERCISE", id: "e9" }), gap: 8 }, [])).toBeNull();
  });
});
