import { describe, expect, it } from "@jest/globals";

import { keyboardGlideFollows } from "@/features/sessions/CompositionScreen";

/**
 * Recette iPhone du 09/12/2026 au soir (r0912-clavier-synchro, Hermann : « Trois exemples d'échecs » ; vidéos `20-42-36`, `20-43-21`,
 * `20-44-19`) : case d'un tableau de format déplié (For time, Death by) ou passage d'une case à l'autre par ↓ — la liste ne défilait
 * jamais. La demande de défilement attendait une montée du clavier qui n'avait plus lieu. Le défilement porté image par image se juge sur
 * iPhone ; ici, la décision prise au moment d'armer.
 */
describe("Défilement de la Composition au clavier — décision à l'armement", () => {
  it("clavier en montée avec une course restante : la liste suit la course du clavier", () => {
    expect(keyboardGlideFollows(true, 120, 336)).toBe(true);
  });

  it("clavier « en montée » mais déjà à sa hauteur finale (fin de montée, annonce répétée au changement de case) : défilement aussitôt", () => {
    expect(keyboardGlideFollows(true, 336, 336)).toBe(false);
    expect(keyboardGlideFollows(true, 335.5, 336)).toBe(false);
  });

  it("clavier ouvert ou fermé : défilement aussitôt", () => {
    expect(keyboardGlideFollows(false, 336, 336)).toBe(false);
    expect(keyboardGlideFollows(false, 0, 336)).toBe(false);
  });
});
