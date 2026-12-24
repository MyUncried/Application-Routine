import { describe, expect, it } from "@jest/globals";

import { FREE_EXERCISE_HEADER, formatModelColors, formatModelLightColor, formatModelTint, type FormatTintKey } from "@/features/sessions/FormatsWindow";

/**
 * D-646 (ex-D-629, Hermann, 03/12/2026) — jetons de teinte par format et de l'exercice libre (tableau du prompt « Formats —
 * couleurs », valeurs de la maquette). `background` et `band` existants inchangés. D-720 §2 (22/12/2026) : cinquième valeur, fond de la
 * surface Réglages tiroir ouvert (`settingsOpen`).
 */
const EXPECTED: readonly (readonly [FormatTintKey, string, string, string, string, string])[] = [
  ["AMRAP", "#F7F9FE", "#F1F4FD", "#D0DAF7", "#4D5898", "#93A8E6"],
  ["EMOM", "#F8FBFE", "#F3F8FD", "#D6E7F7", "#347AB2", "#95BFE6"],
  ["DEATH_BY", "#FDF7FB", "#FBF1F7", "#F2CFE4", "#B13D84", "#E9A2CD"],
  ["FOR_TIME", "#F9FCF7", "#F4FAF0", "#D9EFCC", "#66A343", "#B3DF9A"],
  ["TABATA", "#FEF6F6", "#FDEEEE", "#F8C6C6", "#B03636", "#E69595"],
  ["INTERVALS_30_30", "#F7FCFA", "#F0F9F5", "#CDEBDF", "#4F9679", "#95E6C6"],
  ["STRENGTH", "#FBF8FD", "#F8F2FC", "#E7D4F5", "#77479E", "#C395E6"],
  // Hermann, 21/12/2026 : orange du format. [params #FBF1F7, tint #F2CFE4, dark #A73E7C (teintes du Death by) — remplacé.]
  ["UNTIL_FAILURE", "#FDF7FB", "#FDF3EC", "#F9DCC8", "#B3622E", "#E6B695"],
  ["PROGRESSION", "#FEFBF6", "#FCF7EE", "#F6E6C8", "#A9843D", "#E6C995"],
  ["SUPERSET", "#F6FBFC", "#EFF8FA", "#C9E9ED", "#4E8D97", "#95DDE6"],
  ["HIIT", "#FAFCF5", "#F6F9ED", "#E1ECC2", "#89A442", "#D1E695"],
  // Hermann, 03/12/2026 : brun-taupe. [D-629 : #F8F9FC, #EEF0F5, #DDE4F8, #3B56AB — remplacé.]
  ["FREE_EXERCISE", "#FAF8F6", "#F4EFEA", "#E3D8CC", "#7A5C45", "#D2C0AE"],
];

describe("formatModelTint (D-646)", () => {
  it.each(EXPECTED)("%s : light %s, params %s, tint %s, dark %s, réglages ouverts %s", (key, light, params, tint, dark, settingsOpen) => {
    expect(formatModelTint(key)).toEqual({ light, params, tint, dark, settingsOpen });
    if (key !== "FREE_EXERCISE") expect(formatModelLightColor(key)).toBe(light);
  });

  it("en-tête de la carte d'exercice (brun-taupe, 03/12/2026)", () => {
    expect(FREE_EXERCISE_HEADER).toBe("#EEE7E0");
  });

  it("background et band existants inchangés (À l'échec reste pêche)", () => {
    expect(formatModelColors("UNTIL_FAILURE")).toEqual({ background: "#FDEFE6", band: "#F9DCC8" });
    expect(formatModelColors("DEATH_BY")).toEqual({ background: "#FAEAF3", band: "#F2CFE4" });
  });
});
