import { describe, expect, it } from "@jest/globals";

import type { MovementClassification } from "@/domain/catalogue/catalogueFilters";
import type { MovementCatalogueEntry } from "@/features/activities/MovementCatalogueService";
import { EMPTY_MOVEMENT_FILTERS, gesturalFamilyGroups } from "@/features/activities/movementCatalogueView";
import { buildMovementDimensionData } from "@/features/catalogue/movementDimensionData";
import { routineClassificationKeys } from "@/features/planning/RoutineFilterSheet";
import { classificationKey } from "@/features/sessions/sessionCatalogueFilters";

/**
 * Hermann, 31/12/2026 : « la famille gestuelle doit être renseignée pour une fiche créée aussi ». Les familles saisies d'un mouvement
 * personnel comptent dans les filtres Famille gestuelle comme celles d'une fiche importée (même clé `catalogueId` + `id`).
 */
const squat = { catalogueId: "kodjo.pilote-60", id: "squat", label: "Squat" };
const fente = { catalogueId: "kodjo.pilote-60", id: "fente", label: "Fente" };
const classification = (families: readonly (typeof squat)[]): MovementClassification => ({
  specialties: [],
  gesturalFamilies: families,
  anatomicalTargets: [],
  clinicalProblems: [],
});

describe("familles gestuelles saisies d'un mouvement personnel (31/12/2026)", () => {
  it("dimensions des Mouvements : le mouvement personnel porte ses familles saisies, mêmes clés et libellés que les catalogues", () => {
    const data = buildMovementDimensionData({
      classifications: new Map([["imp", classification([squat])]]),
      equipmentNames: new Map(),
      movementEquipment: new Map(),
      importedEquipment: new Map(),
      movementGesturalFamilies: new Map([["perso", [fente, squat]]]),
    });
    expect(data.byMovement.get("perso")?.gesturalFamilies).toEqual([classificationKey(fente), classificationKey(squat)]);
    expect(data.byMovement.get("imp")?.gesturalFamilies).toEqual([classificationKey(squat)]);
    expect(data.familyLabels.get(classificationKey(fente))).toBe("Fente");
  });

  it("fenêtre du filtre Famille gestuelle des Mouvements : la famille du mouvement personnel est proposée sous sa zone", () => {
    const data = buildMovementDimensionData({
      classifications: new Map(),
      equipmentNames: new Map(),
      movementEquipment: new Map(),
      importedEquipment: new Map(),
      movementGesturalFamilies: new Map([["perso", [fente]]]),
    });
    const entries = [{ movement: { id: "perso", bodyZoneIds: ["cuisses"], categoryId: "force", name: "Fente sautée" }, archived: false }] as unknown as MovementCatalogueEntry[];
    const groups = gesturalFamilyGroups(entries, { ...EMPTY_MOVEMENT_FILTERS, bodyZoneIds: new Set(["cuisses"]) }, data, ["cuisses"]);
    expect(groups).toEqual([{ zoneId: "cuisses", families: [{ key: classificationKey(fente), label: "Fente" }] }]);
  });

  it("filtre par routine : familles saisies d'un mouvement personnel, mêmes clés", () => {
    const keys = routineClassificationKeys(new Map([["imp", classification([squat])]]), new Map(), new Map([["perso", [fente]]]));
    expect([...(keys.get("perso")?.gesturalFamilies ?? [])]).toEqual([classificationKey(fente)]);
    expect([...(keys.get("imp")?.gesturalFamilies ?? [])]).toEqual([classificationKey(squat)]);
  });
});
