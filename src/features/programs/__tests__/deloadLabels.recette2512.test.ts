import { describe, expect, it } from "@jest/globals";

import { strings } from "@/shared/i18n";

/**
 * Recette du 25/12/2026, point G (Hermann : « popover semaine allégée : remplacer Pause par Aucune séance, même chose pour le texte de
 * synthèse. » ; « Oui tous les deux pour être cohérent. ») : description de la routine dans l'écran du programme et rappel de l'écran
 * Paliers. Libellés seulement (réglage `PAUSE` inchangé).
 */
describe("Recette du 25/12/2026, point G — « Aucune séance »", () => {
  it("carte de la routine et rappel des Paliers", () => {
    expect(strings.programs.plan.routineCard.deloadPause).toBe("aucune séance pendant les phases Allégée");
    expect(strings.programs.levels.deloadPause).toBe("Semaines allégées : aucune séance.");
    expect(strings.planning.form.deloadChoices.PAUSE).toBe("Aucune séance");
  });
});
