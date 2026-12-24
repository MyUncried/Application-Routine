import { describe, expect, it } from "@jest/globals";

import { catalogueFriezeLayout } from "@/features/programs/catalogueFriezeLayout";
import { phaseDurationMark } from "@/features/programs/programPresentation";

/** Frise de la carte « bloc photo en coin » : valeurs de la maquette PROG 7f (Figma `15819:29032`), largeur 338. */

const phases = (items: readonly (readonly [string, number])[]) => items.map(([name, weeks], index) => ({ id: `p${index}`, name, days: weeks * 7, color: "#D3E2CC" }));
const layout = (items: readonly (readonly [string, number])[], width = 338) => catalogueFriezeLayout(phases(items), width, phaseDurationMark);

describe("frise de la carte du catalogue des programmes (PROG 7f)", () => {
  it("bandes proportionnelles à la durée, séparées de 2, sur toute la largeur (Rééducation genou)", () => {
    const cells = layout([["Mobilité", 4], ["Renforcement", 6], ["Course", 3]]);
    expect(cells.map((cell) => Math.round(cell.width * 10) / 10)).toEqual([102.8, 154.2, 77.1]);
    expect(cells.map((cell) => Math.round(cell.left * 10) / 10)).toEqual([0, 104.8, 260.9]);
    expect(cells.every((cell) => cell.showName && cell.showDuration)).toBe(true);
  });

  it("noms entiers ou absents : omis s'ils touchent le précédent ou dépassent le bord (Saison triathlon)", () => {
    const cells = layout([["Base", 4], ["Force", 3], ["Vitesse", 2], ["Récupération", 1], ["Spécifique", 4], ["Affûtage", 1], ["Course", 1], ["Transition", 2]]);
    // Noms à la taille des dates (Hermann, 24/12/2026) : « Récupération » touche désormais « Vitesse » [maquette : Récupération affiché, Spécifique omis — remplacé].
    expect(cells.filter((cell) => cell.showName).map((cell) => cell.name)).toEqual(["Base", "Force", "Vitesse", "Spécifique", "Affûtage"]);
    expect(cells.every((cell) => cell.showDuration)).toBe(true);
  });

  it("bande trop étroite : durée omise ; première phase toujours nommée", () => {
    const cells = layout([["Une phase au nom beaucoup trop long pour tenir dans la frise", 1], ["Longue", 90]], 200);
    expect(cells[0]).toMatchObject({ showName: true, showDuration: false });
    expect(cells[1]!.showName).toBe(false);
  });
});
