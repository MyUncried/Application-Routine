import { describe, expect, it } from "@jest/globals";

import {
  DEFAULT_PHASE_THEME,
  PHASE_TEXT_DARK,
  PHASE_TEXT_LIGHT,
  PHASE_THEME_COLORS,
  PHASE_THEMES,
  isPhaseTheme,
  phaseColor,
  phaseColorMap,
  phaseDarkColor,
  phaseTextColor,
  phaseTextTone,
} from "@/domain/programs/phaseThemes";

/** D-694 (Hermann, 13/12/2026) — thèmes de couleurs des phases : attribution par rang, reprise après 6, contraste du texte. */

const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

describe("D-694 — thèmes et attribution des couleurs", () => {
  it("9 thèmes de 6 couleurs, dans l'ordre de la décision ; Doux par défaut", () => {
    expect(PHASE_THEMES).toEqual(["DOUX", "NATURE", "OCEAN", "BLEU", "VIOLET", "ROSE", "SAUGE", "ARDOISE", "TERRACOTTA"]);
    expect(DEFAULT_PHASE_THEME).toBe("DOUX");
    expect(PHASE_THEME_COLORS.DOUX).toEqual(["#E6E1FA", "#D5F0E3", "#FCE3D3", "#D7E9F8", "#F4EBCF", "#F7DCE6"]);
    expect(PHASE_THEME_COLORS.TERRACOTTA).toEqual(["#FBEDE6", "#F6DACB", "#EEC2AA", "#E4A687", "#D78A66", "#C46E4A"]);
    for (const theme of PHASE_THEMES) expect(PHASE_THEME_COLORS[theme]).toHaveLength(6);
    expect(isPhaseTheme("OCEAN")).toBe(true);
    expect(isPhaseTheme("ocean")).toBe(false);
    expect(isPhaseTheme(null)).toBe(false);
  });

  it("la phase de rang n prend la couleur n ; après la 6e, le thème reprend au début (phase 7 = couleur 1)", () => {
    const colors = PHASE_THEME_COLORS.OCEAN;
    expect([0, 1, 2, 3, 4, 5].map((index) => phaseColor("OCEAN", index))).toEqual([...colors]);
    expect(phaseColor("OCEAN", 6)).toBe(colors[0]);
    expect(phaseColor("OCEAN", 7)).toBe(colors[1]);
    expect(phaseColor("OCEAN", 12)).toBe(colors[0]);
  });

  it("la couleur suit l'ordre des phases : redistribuée après ajout, suppression ou déplacement", () => {
    const [c1, c2, c3, c4] = PHASE_THEME_COLORS.DOUX;
    const initial = phaseColorMap("DOUX", ["a", "b", "c"]);
    expect([...initial.entries()]).toEqual([["a", c1], ["b", c2], ["c", c3]]);
    // Suppression de b : c prend la couleur 2.
    expect([...phaseColorMap("DOUX", ["a", "c"]).entries()]).toEqual([["a", c1], ["c", c2]]);
    // Ajout en tête : toutes les phases suivantes décalées d'une couleur.
    expect([...phaseColorMap("DOUX", ["x", "a", "b", "c"]).entries()]).toEqual([["x", c1], ["a", c2], ["b", c3], ["c", c4]]);
    // Déplacement : c passe en premier.
    expect([...phaseColorMap("DOUX", ["c", "a", "b"]).entries()]).toEqual([["c", c1], ["a", c2], ["b", c3]]);
    // Identifiant répété (phases du réglage puis du calendrier) : premier rang retenu.
    expect([...phaseColorMap("DOUX", ["a", "b", "a", "c"]).entries()]).toEqual([["a", c1], ["b", c2], ["c", c3]]);
    // Sept phases : la 7e reprend la couleur 1.
    expect(phaseColorMap("DOUX", ["1", "2", "3", "4", "5", "6", "7"]).get("7")).toBe(c1);
  });
});

describe("D-694 — texte posé sur une couleur de phase : foncé ou blanc, au meilleur contraste", () => {
  it("couleurs claires : texte foncé ; seule la plus soutenue du thème Violet passe en blanc (planche 14656:26238)", () => {
    const light = PHASE_THEMES.flatMap((theme) => PHASE_THEME_COLORS[theme]).filter((color) => phaseTextTone(color) === "LIGHT");
    expect(light).toEqual(["#8166CD"]);
    for (const color of ["#5B7BD6", "#CF6A93", "#739F62", "#C46E4A", "#E6E1FA"]) expect(phaseTextTone(color)).toBe("DARK");
    expect(phaseTextColor("#8166CD")).toBe(PHASE_TEXT_LIGHT);
    expect(phaseTextColor("#D5F0E3")).toBe(PHASE_TEXT_DARK);
    expect(phaseTextTone("#000000")).toBe("LIGHT");
    expect(phaseTextTone("#FFFFFF")).toBe("DARK");
  });

  it("hachures des repos : version foncée ton sur ton (PROG 21 : #E8D2BC → #9C7A5B)", () => {
    const dark = rgb(phaseDarkColor("#E8D2BC"));
    rgb("#9C7A5B").forEach((channel, index) => expect(Math.abs(dark[index]! - channel)).toBeLessThanOrEqual(4));
    // Même teinte, plus foncée, pour toutes les couleurs.
    for (const color of PHASE_THEMES.flatMap((theme) => PHASE_THEME_COLORS[theme])) {
      const sum = (hex: string) => rgb(hex).reduce((total, channel) => total + channel, 0);
      expect(sum(phaseDarkColor(color))).toBeLessThan(sum(color));
      expect(phaseDarkColor(color)).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });
});
