import { describe, expect, it } from "@jest/globals";

import { SPECIALTY_GROUPS } from "@/domain/catalogue/dimensionReferentials";
import { specialtyFamilyColors, specialtyFamilyColorsOfGroup } from "@/domain/catalogue/specialtyFamilyColors";

// D-732 (Hermann, 31/12/2026) : une couleur par famille de spécialités ; inconnue ou absente : pastille neutre.
describe("specialtyFamilyColors", () => {
  it("une couleur par famille", () => {
    expect(specialtyFamilyColors("musculation")).toEqual({ background: "#E6ECF5", text: "#2F4A6B" });
    expect(specialtyFamilyColors("cross-training")).toEqual({ background: "#FCE8E6", text: "#9B2C2C" });
    expect(specialtyFamilyColors("yoga")).toEqual({ background: "#E3F2EA", text: "#2E6B4A" });
    expect(specialtyFamilyColors("course-trail")).toEqual(specialtyFamilyColorsOfGroup("sports"));
    expect(specialtyFamilyColorsOfGroup("sports")).toEqual({ background: "#F6EEDC", text: "#7A5A1E" });
  });

  it("toutes les spécialités du référentiel ont la couleur de leur famille", () => {
    for (const group of SPECIALTY_GROUPS) {
      for (const value of group.values) expect(specialtyFamilyColors(value.id)).toEqual(specialtyFamilyColorsOfGroup(group.id));
    }
  });

  it("inconnue ou absente : null", () => {
    expect(specialtyFamilyColors("inconnue")).toBeNull();
    expect(specialtyFamilyColors(null)).toBeNull();
    expect(specialtyFamilyColors(undefined)).toBeNull();
    expect(specialtyFamilyColorsOfGroup("autre")).toBeNull();
  });
});
