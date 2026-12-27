import { describe, expect, it } from "@jest/globals";

import type { Movement } from "@/domain/activities/Movement";
import type { ClassificationValue } from "@/domain/catalogue/catalogueFilters";
import { buildMovementDimensionData } from "@/features/catalogue/movementDimensionData";
import { movementDimensionMenu, movementDimensionPills, toggledSelection } from "@/features/catalogue/catalogueDimensionMenus";
import type { MovementCatalogueEntry } from "@/features/activities/MovementCatalogueService";
import {
  EMPTY_MOVEMENT_FILTERS,
  clearedMovementFilters,
  countActiveFilters,
  gesturalFamilyGroups,
  movementOptionCounts,
  movementResultCount,
  prunedGesturalFamilies,
  visibleMovementItems,
  withMovementDimension,
  type MovementCatalogueFilters,
  type MovementDimensionData,
} from "@/features/activities/movementCatalogueView";

/**
 * D-722 (DSF « Filtres des catalogues en pastilles », demande de Hermann du 27/12/2026 : « la logique de filtrage existe déjà. Tu la
 * vérifies, tu la réutilises, tu la complètes ») — dimensions Spécialité, Famille gestuelle et Matériel ajoutées au filtre existant :
 * OU dans une dimension, ET entre les dimensions ; chiffres des options ; familles gestuelles sous les zones choisies (arbitrage E).
 */
const entry = (id: string, zones: readonly string[], options: { categoryId?: string; group?: string; rank?: number; archived?: boolean } = {}): MovementCatalogueEntry => ({
  movement: {
    id,
    name: id,
    description: null,
    media: [],
    categoryId: options.categoryId ?? "renfo",
    bodyZoneIds: [...zones],
    phases: [],
    nextPhaseId: 1,
    aliases: [],
    levelGroup: options.group !== undefined ? { groupId: options.group, sortKey: (options.rank ?? 1) - 1 } : null,
  } as Movement,
  level: options.group !== undefined ? { rank: options.rank ?? 1, total: 2 } : null,
  exerciseCount: 0,
  archived: options.archived ?? false,
});

const ENTRIES = [
  entry("squat", ["cuisses"], { group: "g", rank: 1 }),
  entry("squat-saute", ["cuisses"], { group: "g", rank: 2 }),
  entry("pompe", ["pectoraux"]),
  entry("planche", ["abdos-core"], { categoryId: "mobilite" }),
  entry("archive", ["cuisses"], { archived: true }),
];

const family = (id: string, label: string) => ({ catalogueId: "pilote", id, label });
const DATA: MovementDimensionData = buildMovementDimensionData({
  classifications: new Map<string, Readonly<Record<"specialties" | "gesturalFamilies" | "clinicalProblems" | "anatomicalTargets", readonly ClassificationValue[]>>>([
    ["squat", { specialties: [{ catalogueId: "pilote", id: "crossfit", label: "CrossFit" }], gesturalFamilies: [family("flexion", "Flexion de jambes")], clinicalProblems: [], anatomicalTargets: [] }],
    ["squat-saute", { specialties: [{ catalogueId: "pilote", id: "hyrox", label: "HYROX" }], gesturalFamilies: [family("saut", "Sauts")], clinicalProblems: [], anatomicalTargets: [] }],
    ["pompe", { specialties: [{ catalogueId: "pilote", id: "crossfit", label: "CrossFit" }, { catalogueId: "pilote", id: "stretching", label: "Stretching" }], gesturalFamilies: [family("poussee", "Poussée")], clinicalProblems: [], anatomicalTargets: [] }],
  ]),
  equipmentNames: new Map([["tapis", "Tapis"], ["chaise", "Chaise"], ["u-anneaux", "Anneaux"]]),
  movementEquipment: new Map([["planche", ["tapis", "chaise", "u-anneaux"]]]),
  importedEquipment: new Map([["squat", "Barre ou haltères"], ["pompe", "Aucun"], ["planche", "Kettlebell"]]),
});
const key = (id: string) => `pilote\u0000${id}`;
const with_ = (partial: Partial<MovementCatalogueFilters>): MovementCatalogueFilters => ({ ...EMPTY_MOVEMENT_FILTERS, ...partial });
const ids = (filters: MovementCatalogueFilters) =>
  visibleMovementItems(ENTRIES, "", filters, DATA).flatMap((item) => (item.kind === "PILE" ? item.members.map((member) => member.movement.id) : [item.entry.movement.id]));

describe("valeurs des dimensions", () => {
  it("spécialités rattachées aux 18 (Stretching → Postural & Dos) ; familles des fiches ; matériel : liens du référentiel, sinon texte libre", () => {
    expect(DATA.byMovement.get("squat")).toEqual({ specialties: ["cross-training"], gesturalFamilies: [key("flexion")], equipment: ["barre", "halteres"] });
    // Hermann, 27/12/2026 : Stretching → Postural & Dos ; « Aucun » → Poids du corps (déduction à confirmer). [Stretching ignoré ; Aucun
    // orphelin — remplacés.]
    expect(DATA.byMovement.get("pompe")).toEqual({ specialties: ["cross-training", "postural-dos"], gesturalFamilies: [key("poussee")], equipment: ["poids-du-corps"] });
    // Liens `movement_equipment` prioritaires sur le texte libre ; « Chaise » → « Chaise / Banc / Mur » ; matériel créé par
    // l'utilisateur : sa propre valeur (liste de Hermann du 27/12/2026). [« Chaise » orphelin — remplacé.]
    expect(DATA.byMovement.get("planche")?.equipment).toEqual(["tapis", "banc", "u-anneaux"]);
    expect(DATA.familyLabels.get(key("saut"))).toBe("Sauts");
  });
});

describe("OU dans une dimension, ET entre les dimensions", () => {
  it("Spécialité : OU ; Spécialité ET Zones ; Matériel", () => {
    expect(ids(with_({ specialtyIds: new Set(["cross-training"]) }))).toEqual(["squat", "pompe"]);
    expect(ids(with_({ specialtyIds: new Set(["cross-training", "hyrox"]) }))).toEqual(["squat-saute", "squat", "pompe"]); // pile : rang le plus haut en tête (Q-B2)
    expect(ids(with_({ specialtyIds: new Set(["cross-training"]), bodyZoneIds: new Set(["pectoraux"]) }))).toEqual(["pompe"]);
    expect(ids(with_({ equipmentIds: new Set(["tapis", "halteres"]) }))).toEqual(["squat", "planche"]);
    expect(ids(with_({ equipmentIds: new Set(["tapis"]), categoryIds: new Set(["renfo"]) }))).toEqual([]);
    expect(countActiveFilters(with_({ specialtyIds: new Set(["yoga"]), equipmentIds: new Set(["tapis"]), gesturalFamilyKeys: new Set(["x"]) }))).toBe(3);
  });

  it("total de la liste : membres des piles compris, Statut appliqué", () => {
    expect(movementResultCount(ENTRIES, "", EMPTY_MOVEMENT_FILTERS, DATA)).toBe(4);
    expect(movementResultCount(ENTRIES, "", with_({ statuses: new Set(["ARCHIVED"]) }), DATA)).toBe(1);
  });
});

describe("chiffres des options", () => {
  // Comptage par facettes (Hermann, 27/12/2026, à la question « Faut-il que chaque pastille affiche toujours ses propres séances […]
  // dans toutes les familles des trois catalogues ? » : « oui ») : chaque option, cochée ou non, compte les mouvements qui la portent,
  // les filtres des autres dimensions appliqués, les options cochées de sa dimension ignorées. [Option non cochée : union avec les
  // options cochées ; option cochée : « Contribution propre » (point 8) — remplacés le 27/12/2026.]
  it("chaque option compte ses propres mouvements, les autres dimensions appliquées ; 0 : grisée, choisie : décochable", () => {
    const zones = with_({ bodyZoneIds: new Set(["cuisses"]) });
    const counts = movementOptionCounts(ENTRIES, "", zones, DATA, "specialties", ["cross-training", "hyrox", "yoga"]);
    expect([...counts]).toEqual([["cross-training", 1], ["hyrox", 1], ["yoga", 0]]);
    // La dimension elle-même n'est pas comptée dans ses propres options : Zones = cuisses cochée, pectoraux garde ses 1, dos 0.
    const zoneCounts = movementOptionCounts(ENTRIES, "", zones, DATA, "bodyZones", ["cuisses", "pectoraux", "dos"]);
    expect([...zoneCounts]).toEqual([["cuisses", 2], ["pectoraux", 1], ["dos", 0]]);
    // Hyrox coché : Postural & Dos et Cross-training gardent leurs propres mouvements, Yoga reste à 0 (grisée).
    const hyrox = with_({ specialtyIds: new Set(["hyrox"]) });
    expect([...movementOptionCounts(ENTRIES, "", hyrox, DATA, "specialties", ["hyrox", "cross-training", "postural-dos", "yoga"])]).toEqual([
      ["hyrox", 1],
      ["cross-training", 2],
      ["postural-dos", 1],
      ["yoga", 0],
    ]);
    // Options cochées : chacune son propre compteur. Zones = cuisses + pectoraux (total 3) : cuisses 2, pectoraux 1 ; dos 0.
    const two = with_({ bodyZoneIds: new Set(["cuisses", "pectoraux"]) });
    expect(movementResultCount(ENTRIES, "", two, DATA)).toBe(3);
    expect([...movementOptionCounts(ENTRIES, "", two, DATA, "bodyZones", ["cuisses", "pectoraux", "dos"])]).toEqual([["cuisses", 2], ["pectoraux", 1], ["dos", 0]]);
    // Un filtre d'une autre dimension fait varier les compteurs : avec Spécialité = hyrox, cuisses ne compte que squat-saute, pectoraux 0.
    const withHyrox = with_({ bodyZoneIds: new Set(["cuisses", "pectoraux"]), specialtyIds: new Set(["hyrox"]) });
    expect([...movementOptionCounts(ENTRIES, "", withHyrox, DATA, "bodyZones", ["cuisses", "pectoraux"])]).toEqual([["cuisses", 1], ["pectoraux", 0]]);
    expect(movementOptionCounts(ENTRIES, "", EMPTY_MOVEMENT_FILTERS, DATA, "bodyZones", ["dos"]).get("dos")).toBe(0);
    expect(toggledSelection(new Set(), "dos", 0)).toEqual(new Set());
    expect(toggledSelection(new Set(["dos"]), "dos", 0)).toEqual(new Set());
    expect(toggledSelection(new Set(["cuisses"]), "pectoraux", 1)).toEqual(new Set(["cuisses", "pectoraux"]));
  });

  it("menu et pastilles : groupes du référentiel, « première option +N »", () => {
    const referentials = { categories: [{ id: "renfo", name: "Renforcement" }, { id: "mobilite", name: "Mobilité" }], bodyZones: [{ id: "cuisses", name: "Cuisses" }, { id: "pectoraux", name: "Pectoraux" }, { id: "abdos-core", name: "Abdos / Core" }] };
    const zonesMenu = movementDimensionMenu("bodyZones", referentials, ENTRIES, "", EMPTY_MOVEMENT_FILTERS, DATA);
    expect(zonesMenu.map((group) => group.label)).toEqual(["Tronc", "Bas du corps"]);
    expect(zonesMenu[0]!.options).toEqual([{ id: "pectoraux", label: "Pectoraux", count: 1 }, { id: "abdos-core", label: "Abdos / Core", count: 1 }]);
    const texts = { labels: { categories: "Catégorie", bodyZones: "Zones", gesturalFamilies: "Famille gestuelle", specialties: "Spécialité", equipment: "Matériel", formats: "Format" }, clearPill: (label: string) => label };
    const pills = movementDimensionPills(referentials, ENTRIES, with_({ bodyZoneIds: new Set(["abdos-core", "cuisses"]) }), DATA, texts);
    expect(pills.map((pill) => pill.key)).toEqual(["categories", "bodyZones", "gesturalFamilies", "specialties", "equipment"]);
    expect(pills[1]!.activeLabel).toBe("Abdos / Core +1");
    expect(movementDimensionPills(referentials, ENTRIES, EMPTY_MOVEMENT_FILTERS, DATA, texts).map((pill) => pill.key)).toEqual(["categories", "bodyZones", "specialties", "equipment"]);
  });

  // Liste de Hermann du 27/12/2026 : « Les matériels créés par l'utilisateur sont conservés, en fin de liste et hors famille, comme les
  // zones » ; 16 valeurs en 4 familles.
  it("menu Matériel : les 4 familles puis le matériel créé par l'utilisateur, sans titre", () => {
    const referentials = { categories: [], bodyZones: [], equipment: [{ id: "tapis", name: "Tapis / Sol" }, { id: "u-anneaux", name: "Anneaux" }] };
    const menu = movementDimensionMenu("equipment", referentials, ENTRIES, "", EMPTY_MOVEMENT_FILTERS, DATA);
    expect(menu.map((group) => group.label)).toEqual(["Sans matériel & Supports", "Poids libres & Charges", "Élastiques & Suspension", "Petit matériel & Cardio", ""]);
    expect(menu.flatMap((group) => group.options)).toHaveLength(17);
    expect(menu.at(-1)!.options).toEqual([{ id: "u-anneaux", label: "Anneaux", count: 1 }]);
    expect(menu[0]!.options.find((option) => option.id === "banc")).toEqual({ id: "banc", label: "Chaise / Banc / Mur", count: 1 });
  });
});

// Hermann, 27/12/2026 : « Mouvements personnels […] ce sera renseigné manuellement », puis « Tu peux lancer la saisie manuelle des
// spécialités des mouvements personnels dans la fiche mouvement. » Même source (`movementDimensionData`) pour la pastille, la feuille et
// leurs chiffres. [« Les mouvements personnels restent sans spécialité » — remplacé le 27/12/2026.]
describe("spécialités saisies d'un mouvement personnel", () => {
  const PERSONAL = [...ENTRIES, entry("gainage-perso", ["abdos-core"])];
  const WITH_OWN: MovementDimensionData = buildMovementDimensionData({
    classifications: new Map([
      ["squat", { specialties: [{ catalogueId: "pilote", id: "crossfit", label: "CrossFit" }], gesturalFamilies: [], clinicalProblems: [], anatomicalTargets: [] }],
    ]),
    equipmentNames: new Map(),
    movementEquipment: new Map(),
    importedEquipment: new Map(),
    movementSpecialties: new Map([["gainage-perso", ["pilates", "musculation"]]]),
  });
  const visible = (filters: MovementCatalogueFilters) =>
    visibleMovementItems(PERSONAL, "", filters, WITH_OWN).flatMap((item) => (item.kind === "PILE" ? item.members.map((member) => member.movement.id) : [item.entry.movement.id]));

  it("valeurs : celles saisies, dans l'ordre de la classification ; mouvement importé : celles de sa fiche, inchangées", () => {
    expect(WITH_OWN.byMovement.get("gainage-perso")?.specialties).toEqual(["musculation", "pilates"]);
    expect(WITH_OWN.byMovement.get("squat")?.specialties).toEqual(["cross-training"]);
  });

  it("filtre Spécialité : le mouvement personnel est trouvé ; chiffres du menu et pastille", () => {
    expect(visible(with_({ specialtyIds: new Set(["pilates"]) }))).toEqual(["gainage-perso"]);
    expect(visible(with_({ specialtyIds: new Set(["pilates", "cross-training"]) }))).toEqual(["squat", "gainage-perso"]);
    expect([...movementOptionCounts(PERSONAL, "", EMPTY_MOVEMENT_FILTERS, WITH_OWN, "specialties", ["pilates", "musculation", "cross-training", "yoga"])]).toEqual([
      ["pilates", 1],
      ["musculation", 1],
      ["cross-training", 1],
      ["yoga", 0],
    ]);
    const menu = movementDimensionMenu("specialties", { categories: [], bodyZones: [] }, PERSONAL, "", EMPTY_MOVEMENT_FILTERS, WITH_OWN);
    expect(menu.flatMap((group) => group.options).find((option) => option.id === "pilates")?.count).toBe(1);
    const texts = { labels: { categories: "Catégorie", bodyZones: "Zones", gesturalFamilies: "Famille gestuelle", specialties: "Spécialité", equipment: "Matériel", formats: "Format" }, clearPill: (label: string) => label };
    const pills = movementDimensionPills({ categories: [], bodyZones: [] }, PERSONAL, with_({ specialtyIds: new Set(["pilates"]) }), WITH_OWN, texts);
    expect(pills.find((pill) => pill.key === "specialties")?.activeLabel).toBe("Pilates");
  });
});

describe("famille gestuelle (arbitrage E)", () => {
  it("sous chaque zone choisie, les familles des mouvements qui la portent ; retirer une zone retire ses familles", () => {
    const filters = with_({ bodyZoneIds: new Set(["cuisses", "pectoraux"]), gesturalFamilyKeys: new Set([key("saut"), key("poussee")]) });
    expect(gesturalFamilyGroups(ENTRIES, filters, DATA, ["cuisses", "pectoraux"])).toEqual([
      { zoneId: "cuisses", families: [{ key: key("flexion"), label: "Flexion de jambes" }, { key: key("saut"), label: "Sauts" }] },
      { zoneId: "pectoraux", families: [{ key: key("poussee"), label: "Poussée" }] },
    ]);
    expect(ids(filters)).toEqual(["squat-saute", "pompe"]);
    const withoutChest = prunedGesturalFamilies(ENTRIES, withMovementDimension(filters, "bodyZones", new Set(["cuisses"])), DATA);
    expect(withoutChest.gesturalFamilyKeys).toEqual(new Set([key("saut")]));
    const noZone = prunedGesturalFamilies(ENTRIES, withMovementDimension(filters, "bodyZones", new Set()), DATA);
    expect(noZone.gesturalFamilyKeys).toEqual(new Set());
  });

  it("bouton rond : tous les filtres effacés (Statut compris)", () => {
    expect(clearedMovementFilters()).toBe(EMPTY_MOVEMENT_FILTERS);
  });
});
