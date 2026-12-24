import { describe, expect, it } from "@jest/globals";

import { PHASE_THEME_COLORS, phaseColorMap, phaseLightColor } from "@/domain/programs/phaseThemes";
import { catalogueFriezeLayout } from "@/features/programs/catalogueFriezeLayout";
import { phaseDurationMark } from "@/features/programs/programPresentation";

/**
 * Cycles avec allègement (Hermann, 24/12/2026) : seules les charges portent un nom dans la frise du catalogue ; l'allègement prend la
 * couleur de sa charge en plus clair (thème à couleurs différentes) ou la couleur claire du thème (thème monochrome).
 */

const ids = ["c1", "a1", "c2", "a2", "c3", "a3"];
const roles = new Map(ids.map((id) => [id, id.startsWith("c") ? ("LOAD" as const) : ("DELOAD" as const)]));

describe("cycles avec allègement — couleurs", () => {
  it("thème à couleurs différentes : chaque charge a sa couleur, l'allègement la même en plus clair", () => {
    const map = phaseColorMap("DOUX", ids, roles);
    const theme = PHASE_THEME_COLORS.DOUX;
    expect([map.get("c1"), map.get("c2"), map.get("c3")]).toEqual([theme[0], theme[1], theme[2]]);
    expect(map.get("a1")).toBe(phaseLightColor(theme[0]));
    expect(map.get("a2")).toBe(phaseLightColor(theme[1]));
    expect(phaseLightColor("#000000")).toBe("#808080");
  });

  it("thème monochrome : une couleur pour les charges, une plus claire pour les allègements", () => {
    const map = phaseColorMap("BLEU", ids, roles);
    const theme = PHASE_THEME_COLORS.BLEU;
    expect(new Set([map.get("c1"), map.get("c2"), map.get("c3")])).toEqual(new Set([theme[3]]));
    expect(new Set([map.get("a1"), map.get("a2"), map.get("a3")])).toEqual(new Set([theme[1]]));
  });

  it("autres formats : une couleur par phase, inchangé", () => {
    const map = phaseColorMap("BLEU", ids);
    expect(ids.map((id) => map.get(id))).toEqual([...PHASE_THEME_COLORS.BLEU]);
  });
});

describe("cycles avec allègement — noms dans la frise du catalogue", () => {
  it("les charges sont nommées, jamais les allègements", () => {
    const phases = ids.map((id, index) => ({ id, name: id.startsWith("c") ? `Charge ${index / 2 + 1}` : `Allègement ${(index + 1) / 2}`, days: id.startsWith("c") ? 21 : 7, color: "#D3E2CC", cycle: roles.get(id)! }));
    const cells = catalogueFriezeLayout(phases, 338, phaseDurationMark);
    expect(cells.filter((cell) => cell.showName).map((cell) => cell.name)).toEqual(["Charge 1", "Charge 2", "Charge 3"]);
  });
});
