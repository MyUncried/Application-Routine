import { describe, expect, it } from "@jest/globals";

import { endOnRhythm } from "@/features/planning/programWindow";

/**
 * Hermann, 19/12/2026 (autres constats, b) : « Pendant » en mois dans un programme — fin ramenée au multiple du rythme des phases le
 * plus proche (égalité : le plus long). Affichage et enregistrement : PlanningScreen.integration.
 */
describe("Pendant en mois dans un programme : fin au rythme des phases", () => {
  it("depuis le 19/12, rythme 7 : 1 mois (31 j) → 28 j, fin le 15/01 ; 2 mois (62 j) → 63 j, fin le 19/02", () => {
    expect(endOnRhythm("2026-12-19", "2027-01-18", 7)).toBe("2027-01-15");
    expect(endOnRhythm("2026-12-19", "2027-02-18", 7)).toBe("2027-02-19");
  });

  it("égalité : le plus long ; personnalisé : multiple de N jours ; au moins un rythme", () => {
    // 15 jours, rythme 10 : 1 ou 2 rythmes à égale distance — 20 jours.
    expect(endOnRhythm("2030-01-01", "2030-01-15", 10)).toBe("2030-01-20");
    expect(endOnRhythm("2030-01-01", "2030-01-31", 10)).toBe("2030-01-30");
    expect(endOnRhythm("2030-01-01", "2030-01-02", 7)).toBe("2030-01-07");
  });
});
