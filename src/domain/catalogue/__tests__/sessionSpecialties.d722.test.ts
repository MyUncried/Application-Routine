import { describe, expect, it } from "@jest/globals";

import {
  EQUIPMENT_GROUPS,
  equipmentSlotsOfText,
  groupBodyZones,
  SPECIALTY_GROUPS,
  specialtyIdForImported,
} from "@/domain/catalogue/dimensionReferentials";
import {
  computeSessionSpecialties,
  effectiveSessionSpecialties,
  frozenSpecialtiesAfterEdit,
  toggledSessionSpecialty,
} from "@/domain/catalogue/sessionSpecialties";

/**
 * D-722 § 6 / D-723 — demande de Hermann du 27/12/2026, point 5 : « Calculées à la lecture : présentes dans au moins la moitié des
 * mouvements, trois au plus. Principale = la plus représentée. À égalité, l'ordre de la classification. Si elles sont figées, la
 * première. Une modification manuelle les fige et les stocke. « Recalculer », ou une sélection vidée, les rend au calcul. » ; point 6 et
 * arbitrages A, B, C (référentiels).
 */
describe("spécialités d'une séance", () => {
  it("au moins la moitié des mouvements ; un mouvement sans spécialité compte dans le total", () => {
    expect(computeSessionSpecialties([["yoga"], ["yoga"], [], []])).toEqual(["yoga"]);
    expect(computeSessionSpecialties([["yoga"], [], [], []])).toEqual([]);
    expect(computeSessionSpecialties([])).toEqual([]);
  });

  it("trois au plus ; principale la plus représentée ; égalité : ordre de la classification", () => {
    const movements = [
      ["yoga", "pilates", "musculation", "hyrox"],
      ["yoga", "pilates", "musculation", "hyrox"],
      ["yoga", "pilates", "musculation", "hyrox"],
      ["yoga"],
    ];
    // yoga 4 ; pilates, musculation, hyrox 3 : ordre de la classification (Musculation, Hyrox, Pilates).
    expect(computeSessionSpecialties(movements)).toEqual(["yoga", "musculation", "hyrox"]);
    expect(computeSessionSpecialties([["pilates", "musculation"], ["pilates", "musculation"]])).toEqual(["musculation", "pilates"]);
  });

  it("figées prioritaires, la première principale ; modification → figées ; sélection vidée ou Recalculer → calculées", () => {
    expect(effectiveSessionSpecialties(["pilates", "yoga"], ["yoga"])).toEqual(["pilates", "yoga"]);
    expect(effectiveSessionSpecialties(null, ["yoga"])).toEqual(["yoga"]);
    expect(effectiveSessionSpecialties([], ["yoga"])).toEqual(["yoga"]);
    expect(frozenSpecialtiesAfterEdit(toggledSessionSpecialty(["yoga"], "pilates"))).toEqual(["yoga", "pilates"]);
    expect(frozenSpecialtiesAfterEdit(toggledSessionSpecialty(["yoga"], "yoga"))).toBeNull();
  });
});

describe("référentiels (arbitrages A, B, C)", () => {
  it("18 spécialités en 4 familles ; 14 matériels en 4 familles", () => {
    expect(SPECIALTY_GROUPS).toHaveLength(4);
    expect(SPECIALTY_GROUPS.flatMap((group) => group.values)).toHaveLength(18);
    expect(EQUIPMENT_GROUPS).toHaveLength(4);
    expect(EQUIPMENT_GROUPS.flatMap((group) => group.values)).toHaveLength(14);
  });

  it("spécialités importées rattachées par nom ; Stretching non rattachée", () => {
    expect(specialtyIdForImported("HYROX")).toBe("hyrox");
    expect(specialtyIdForImported("Pilates")).toBe("pilates");
    expect(specialtyIdForImported("Yoga")).toBe("yoga");
    expect(specialtyIdForImported("Rééducation / kinésithérapie")).toBe("kinesitherapie");
    expect(specialtyIdForImported("CrossFit")).toBe("cross-training");
    expect(specialtyIdForImported("Stretching")).toBeNull();
  });

  it("matériel libre des fiches : rattaché par nom, orphelins signalés", () => {
    expect(equipmentSlotsOfText("Tapis (facultatif)")).toEqual({ slots: ["tapis"], orphans: [] });
    expect(equipmentSlotsOfText("Barre ou haltères")).toEqual({ slots: ["barre", "halteres"], orphans: [] });
    expect(equipmentSlotsOfText("Barre, disques")).toEqual({ slots: ["barre"], orphans: [] });
    expect(equipmentSlotsOfText("Rameur")).toEqual({ slots: [], orphans: ["Rameur"] });
    expect(equipmentSlotsOfText("Aucun")).toEqual({ slots: [], orphans: ["Aucun"] });
  });

  it("zones groupées Haut du corps, Tronc, Bas du corps ; zone sans famille après, sans titre", () => {
    const groups = groupBodyZones([
      { id: "cuisses", name: "Cuisses" },
      { id: "epaules", name: "Épaules" },
      { id: "pectoraux", name: "Pectoraux" },
      { id: "abdos-core", name: "Abdos / Core" },
      { id: "perso", name: "Avant-bras gauche" },
    ]);
    expect(groups.map((group) => group.label)).toEqual(["Haut du corps", "Tronc", "Bas du corps", ""]);
    expect(groups.map((group) => group.values.map((value) => value.id))).toEqual([["epaules"], ["pectoraux", "abdos-core"], ["cuisses"], ["perso"]]);
  });
});
