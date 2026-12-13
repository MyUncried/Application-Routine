import { describe, expect, it } from "@jest/globals";

import { headingTravels, stickyRange } from "@/features/programs/stickyScroll";

/** Hermann, 13/12/2026 : ligne de vue figée après le suivi de la douleur ; plan et calendrier figés ; liste : intertitre de phase figé. */
describe("éléments figés pendant le défilement", () => {
  it("translation nulle avant le point de blocage, égale au défilement au-delà ; bornée par la fin de la section", () => {
    expect(stickyRange(300, null)).toEqual({ inputRange: [300, 301], outputRange: [0, 1], extrapolateLeft: "clamp", extrapolateRight: "extend" });
    expect(stickyRange(300, 500)).toEqual({ inputRange: [300, 800], outputRange: [0, 500], extrapolate: "clamp" });
    expect(stickyRange(300, -20)).toEqual({ inputRange: [300, 301], outputRange: [0, 0], extrapolate: "clamp" });
  });

  it("intertitres de la liste : chacun figé jusqu'à ce que le suivant le pousse ; le dernier jusqu'à la fin de la liste", () => {
    // Intertitres à 0, 400 et 1000 ; 29 de haut ; liste de 1500.
    expect(headingTravels([0, 400, 1000], 29, 1500)).toEqual([371, 571, 471]);
    expect(headingTravels([0], 29, 20)).toEqual([0]);
  });
});
