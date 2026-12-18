import { describe, expect, it } from "@jest/globals";

import { Animated } from "react-native";

import { headingTravels, stickyRange, stickyTranslate } from "@/features/programs/stickyScroll";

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

describe("constat d (18/12/2026) — le plan figé suit le clavier pendant la saisie du nom de la phase", () => {
  it("le point de blocage recule de la hauteur du clavier : le plan défile avec la carte au lieu de rester figé", () => {
    const scroll = new Animated.Value(0);
    const lift = new Animated.Value(0);
    const translate = stickyTranslate({ scrollY: Animated.subtract(scroll, lift), start: 300 }, 0, null) as unknown as { __getValue: () => number };
    scroll.setValue(400);
    expect(translate.__getValue()).toBe(100);
    lift.setValue(344);
    expect(translate.__getValue()).toBe(0);
    lift.setValue(0);
    expect(translate.__getValue()).toBe(100);
  });
});
