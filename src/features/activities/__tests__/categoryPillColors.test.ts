import { describe, expect, it } from "@jest/globals";

import { categoryPillColors } from "@/features/activities/categoryPillColors";

describe("Pastille de Catégorie (Figma 15780:31050)", () => {
  it("fond à 14 % de la couleur, texte de cette couleur × 0,7", () => {
    expect(categoryPillColors("#20B2AA")).toEqual({ surface: "rgba(32, 178, 170, 0.14)", text: "#167D77" });
  });

  it("couleur illisible : texte dans cette valeur, sans fond", () => {
    expect(categoryPillColors("red")).toEqual({ surface: "transparent", text: "red" });
  });
});
