import { describe, expect, it } from "@jest/globals";

import { FRIEZE_GAP, FRIEZE_MIN_WIDTH, friezeLayout, friezeTodayX, friezeWidths, type FriezePhase } from "@/features/programs/cardFriezeLayout";
import { phaseDurationText } from "@/features/programs/programPresentation";

/**
 * D-694 (Hermann, 13/12/2026 ; Figma PROG 7 12848:47040) — frise des phases de la carte du catalogue : largeur proportionnelle, tient
 * toujours dans la carte ; durée abrégée, puis nom tronqué, puis texte masqué ; légende dès qu'un nom est tronqué ou masqué.
 */

const phase = (id: string, name: string, days: number): FriezePhase => ({ id, name, days, color: "#E6E1FA" });
const four = [phase("a", "Base", 28), phase("b", "Force", 28), phase("c", "Pic", 28), phase("d", "Test", 28)];
const texts = (width: number, phases: readonly FriezePhase[]) => friezeLayout(phases, width, phaseDurationText);

describe("D-694 — largeurs de la frise", () => {
  it("proportionnelles à la durée (repos compris), séparées de 2, somme égale à la largeur de la carte", () => {
    const widths = friezeWidths([28, 14, 42], 338);
    expect(widths.reduce((sum, width) => sum + width, 0) + 2 * FRIEZE_GAP).toBeCloseTo(338, 6);
    expect(widths[0]! / widths[1]!).toBeCloseTo(2, 6);
    expect(widths[2]! / widths[1]!).toBeCloseTo(3, 6);
  });

  it("largeur minimale d'un cadre : 6 ; la frise tient toujours dans la largeur, sans défilement", () => {
    const widths = friezeWidths([1, 90, 1, 90], 200);
    expect(widths[0]).toBe(FRIEZE_MIN_WIDTH);
    expect(widths[2]).toBe(FRIEZE_MIN_WIDTH);
    expect(widths.reduce((sum, width) => sum + width, 0) + 3 * FRIEZE_GAP).toBeCloseTo(200, 6);
    const cells = texts(200, [phase("a", "A", 1), phase("b", "B", 90)]).cells;
    expect(cells[1]!.left).toBeCloseTo(FRIEZE_MIN_WIDTH + FRIEZE_GAP, 6);
    expect(cells[1]!.left + cells[1]!.width).toBeCloseTo(200, 6);
  });
});

describe("D-694 — quand la place manque : durée abrégée, puis nom tronqué, puis texte masqué", () => {
  it("assez de place : nom et durée entière (« 4 semaines »), pas de légende", () => {
    const layout = texts(338, four);
    expect(layout.cells.map((cell) => cell.text)).toEqual(["FULL", "FULL", "FULL", "FULL"]);
    expect(layout.short).toBe(false);
    expect(layout.legend).toBe(false);
    expect(phaseDurationText(28, false)).toBe("4 semaines");
    expect(phaseDurationText(10, false)).toBe("10 jours");
  });

  it("durée entière trop longue : durée abrégée (« 4 sem. ») partout, noms entiers, pas de légende", () => {
    const layout = texts(200, four);
    expect(layout.short).toBe(true);
    expect(layout.cells.map((cell) => cell.text)).toEqual(["SHORT", "SHORT", "SHORT", "SHORT"]);
    expect(layout.legend).toBe(false);
    expect(phaseDurationText(28, true)).toBe("4 sem.");
    expect(phaseDurationText(10, true)).toBe("10 j");
  });

  it("nom trop long même avec la durée abrégée : nom tronqué, légende", () => {
    const layout = texts(200, [phase("a", "Renforcement", 28), ...four.slice(1)]);
    expect(layout.cells.map((cell) => cell.text)).toEqual(["TRUNCATED", "SHORT", "SHORT", "SHORT"]);
    expect(layout.legend).toBe(true);
  });

  it("cadre trop étroit même pour un nom tronqué ou la durée abrégée : texte masqué (la couleur reste), légende", () => {
    const layout = texts(338, [phase("a", "Base", 56), phase("b", "Décharge", 3), phase("c", "Force", 56)]);
    expect(layout.cells.map((cell) => cell.text)).toEqual(["SHORT", "HIDDEN", "SHORT"]);
    expect(layout.cells[1]!.width).toBeGreaterThanOrEqual(FRIEZE_MIN_WIDTH);
    expect(layout.cells[1]!.color).toBe("#E6E1FA");
    expect(layout.legend).toBe(true);
  });
});

describe("D-694 — aujourd'hui sous la frise", () => {
  it("milieu du jour dans le cadre de sa phase ; hors des phases : rien", () => {
    const cells = texts(338, four).cells;
    const b = cells[1]!;
    expect(friezeTodayX(cells, "b", 0)).toBeCloseTo(b.left + b.width / 56, 6);
    expect(friezeTodayX(cells, "b", 27)).toBeCloseTo(b.left + (b.width * 55) / 56, 6);
    expect(friezeTodayX(cells, "inconnue", 0)).toBeNull();
  });
});
