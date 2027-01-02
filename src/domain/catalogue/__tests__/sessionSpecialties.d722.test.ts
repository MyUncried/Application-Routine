import { describe, expect, it } from "@jest/globals";

import {
  EQUIPMENT_GROUPS,
  equipmentSlotOfName,
  equipmentSlotsOfText,
  equipmentValueOf,
  groupBodyZones,
  groupEquipment,
  SPECIALTY_GROUPS,
  specialtyDisplayLabels,
  specialtyIdForImported,
  specialtyIdsOfImported,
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
  // Liste du matériel de Hermann du 27/12/2026 : 16 valeurs en 4 familles, libellés exacts. [« 14 matériels en 4 familles » — remplacé.]
  // D-734, compléments (Hermann, 02/01/2027) : 19 spécialités en 5 familles. [« 18 spécialités en 4 familles » — remplacé.]
  it("19 spécialités en 5 familles ; 16 matériels en 4 familles, libellés exacts de la liste de Hermann", () => {
    expect(SPECIALTY_GROUPS).toHaveLength(5);
    expect(SPECIALTY_GROUPS.flatMap((group) => group.values)).toHaveLength(19);
    expect(SPECIALTY_GROUPS.slice(3).map((group) => [group.label, group.values.map((value) => value.label)])).toEqual([
      ["Sports d'endurance & plein air", ["Course à pied / Trail", "Cyclisme", "Natation", "Glisse"]],
      ["Sports d'opposition", ["Sports collectifs", "Sports de combat", "Sports de raquette"]],
    ]);
    expect(EQUIPMENT_GROUPS.map((group) => [group.label, group.values.map((value) => value.label)])).toEqual([
      ["Sans matériel & Supports", ["Poids du corps", "Tapis / Sol", "Chaise / Banc / Mur"]],
      ["Poids libres & Charges", ["Haltères", "Kettlebell", "Barre & Disques", "Medecine ball / Sandbag", "Traîneau (Sled)"]],
      ["Élastiques & Suspension", ["Élastiques", "Sangles (TRX)", "Barre de traction"]],
      ["Petit matériel & Cardio", ["Corde à sauter", "Box / Step", "Swiss ball", "Rouleau / Balle", "Ergomètre"]],
    ]);
  });

  it("valeurs fusionnées et rattachements déduits (Rameur, SkiErg → Ergomètre ; Aucun → Poids du corps)", () => {
    expect(["Mur / Banc", "Chaise", "Mur", "Banc"].map(equipmentSlotOfName)).toEqual(["banc", "banc", "banc", "banc"]);
    expect(["Médecine ball", "Médecine-ball", "Sandbag"].map(equipmentSlotOfName)).toEqual(["medecine-ball", "medecine-ball", "medecine-ball"]);
    expect(equipmentSlotOfName("Traîneau")).toBe("traineau");
    expect(equipmentSlotOfName("Corde à sauter")).toBe("corde-a-sauter");
    expect(["Rameur", "SkiErg"].map(equipmentSlotOfName)).toEqual(["ergometre", "ergometre"]);
    expect(equipmentSlotOfName("Aucun")).toBe("poids-du-corps");
  });

  it("matériel créé par l'utilisateur : valeur propre, en fin de liste et hors famille (comme les zones)", () => {
    expect(equipmentValueOf({ id: "u-1", name: "Anneaux" })).toBe("u-1");
    expect(equipmentValueOf({ id: "chaise", name: "Chaise" })).toBe("banc");
    const groups = groupEquipment([{ id: "tapis", name: "Tapis / Sol" }, { id: "u-1", name: "Anneaux" }]);
    expect(groups.map((group) => group.label)).toEqual([...EQUIPMENT_GROUPS.map((group) => group.label), ""]);
    expect(groups.at(-1)?.values).toEqual([{ id: "u-1", label: "Anneaux" }]);
    expect(groupEquipment([{ id: "tapis", name: "Tapis / Sol" }])).toBe(EQUIPMENT_GROUPS);
  });

  // Hermann, 27/12/2026 : Stretching « n'est pas une spécialité » → « Postural & Dos » (« Ok »). [Stretching non rattachée — remplacé.]
  it("spécialités importées rattachées par nom ; Stretching → Postural & Dos", () => {
    expect(specialtyIdForImported("HYROX")).toBe("hyrox");
    expect(specialtyIdForImported("Pilates")).toBe("pilates");
    expect(specialtyIdForImported("Yoga")).toBe("yoga");
    expect(specialtyIdForImported("Rééducation / kinésithérapie")).toBe("kinesitherapie");
    expect(specialtyIdForImported("CrossFit")).toBe("cross-training");
    expect(specialtyIdForImported("Stretching")).toBe("postural-dos");
    expect(specialtyIdForImported("Inconnue")).toBeNull();
  });

  // Hermann, 27/12/2026 (« Faut-il afficher les 18 spécialités dans la ligne Spécialité de la fiche Mouvement et dans le filtre par
  // routine de l'Agenda ? » — « Oui ») : même correspondance pour l'affichage et pour le filtre.
  it("libellés affichés : ceux des 18 par la correspondance, sans doublon ; valeur sans correspondance telle quelle", () => {
    expect(specialtyDisplayLabels(["HYROX", "Stretching", "CrossFit", "Rééducation / kinésithérapie"])).toEqual(["Hyrox", "Postural & Dos", "Cross-training", "Kinésithérapie"]);
    expect(specialtyDisplayLabels(["Stretching", "Postural & Dos"])).toEqual(["Postural & Dos"]);
    expect(specialtyDisplayLabels(["Mobilité douce"])).toEqual(["Mobilité douce"]);
    expect(specialtyIdsOfImported(["CrossFit", "Inconnue", "Cross-training"])).toEqual(["cross-training"]);
  });

  it("matériel libre des fiches : rattaché par nom, orphelins signalés", () => {
    expect(equipmentSlotsOfText("Tapis (facultatif)")).toEqual({ slots: ["tapis"], orphans: [] });
    expect(equipmentSlotsOfText("Barre ou haltères")).toEqual({ slots: ["barre", "halteres"], orphans: [] });
    expect(equipmentSlotsOfText("Barre, disques")).toEqual({ slots: ["barre"], orphans: [] });
    // Liste de Hermann du 27/12/2026 (déductions à confirmer). [Rameur, Aucun orphelins — remplacé.]
    expect(equipmentSlotsOfText("Rameur")).toEqual({ slots: ["ergometre"], orphans: [] });
    expect(equipmentSlotsOfText("Aucun")).toEqual({ slots: ["poids-du-corps"], orphans: [] });
    expect(equipmentSlotsOfText("Traîneau, corde")).toEqual({ slots: ["traineau"], orphans: ["corde"] });
    expect(equipmentSlotsOfText("Chaise ou mur (appui facultatif)")).toEqual({ slots: ["banc"], orphans: [] });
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
