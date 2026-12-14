import { describe, expect, it } from "@jest/globals";

import { PHASE_THEME_COLORS, PHASE_THEMES, phaseDeepColor } from "@/domain/programs/phaseThemes";
import { journalGroupColor, journalGroupDeepColor } from "@/features/planning/journal";
import { smallCapsParts } from "@/features/planning/JournalScreen";

/**
 * D-638 (Hermann, 14/12/2026 ; DSF Routines — couleurs des programmes § 2) : bande = couleur 1 du thème (aplat) ; barres = même
 * teinte, saturation max(saturation, 60 %), luminosité 28 % ; nom en petites capitales imitées.
 */
function hsl(hex: string): readonly [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) h = max === r ? 60 * (((g - b) / d) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  return [(h + 360) % 360, s, l];
}

describe("D-638 — teinte foncée du programme", () => {
  it("exemples du DSF : Océan #D3E6F5 → #1A4D74, Nature #D3E2CC → #38721D", () => {
    expect(phaseDeepColor("#D3E6F5")).toBe("#1A4D74");
    expect(phaseDeepColor("#D3E2CC")).toBe("#38721D");
  });

  it("thème pâle (Doux) et Ardoise : couleur 1 du thème pour la bande, teinte foncée pour les barres", () => {
    expect(journalGroupColor({ phaseTheme: "DOUX" })).toBe("#E6E1FA");
    expect(journalGroupDeepColor({ phaseTheme: "DOUX" })).toBe("#29147A");
    expect(journalGroupColor({ phaseTheme: "ARDOISE" })).toBe("#EEF0F3");
    expect(journalGroupDeepColor({ phaseTheme: "ARDOISE" })).toBe("#1D3F72");
  });

  it("tous les thèmes : même teinte, saturation ≥ 60 %, luminosité 28 % (couleur 1, quelle que soit la phase)", () => {
    for (const theme of PHASE_THEMES) {
      const base = PHASE_THEME_COLORS[theme][0];
      expect(journalGroupColor({ phaseTheme: theme })).toBe(base);
      const [h, s] = hsl(base);
      const [dh, ds, dl] = hsl(journalGroupDeepColor({ phaseTheme: theme }));
      expect(Math.abs(dh - h) < 3 || Math.abs(dh - h) > 357).toBe(true);
      expect(ds).toBeGreaterThanOrEqual(Math.max(s, 0.6) - 0.02);
      expect(Math.abs(dl - 0.28)).toBeLessThan(0.01);
    }
  });
});

describe("D-638 — petites capitales imitées", () => {
  it("tout en majuscules, première lettre de chaque mot à part (taille 15), le reste en majuscules réduites", () => {
    expect(smallCapsParts("Préparation trail")).toEqual([
      { text: "P", initial: true },
      { text: "RÉPARATION", initial: false },
      { text: " ", initial: false },
      { text: "T", initial: true },
      { text: "RAIL", initial: false },
    ]);
    expect(smallCapsParts("Sans programme").filter((part) => part.initial).map((part) => part.text)).toEqual(["S", "P"]);
    expect(smallCapsParts("A")).toEqual([{ text: "A", initial: true }]);
  });
});
