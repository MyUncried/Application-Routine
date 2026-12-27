import type { MovementClassification } from "@/domain/catalogue/catalogueFilters";
import { equipmentSlotsOfText, equipmentValueOf, movementSpecialtyIds } from "@/domain/catalogue/dimensionReferentials";
import type { MovementDimensionData, MovementDimensionValues } from "@/features/activities/movementCatalogueView";
import { classificationKey } from "@/features/sessions/sessionCatalogueFilters";

/**
 * D-722 (Hermann, 27/12/2026, point 2 et arbitrages A, B, E) : valeurs de chaque Mouvement pour les dimensions Spécialité, Famille
 * gestuelle et Matériel. Module pur, alimenté par les lectures existantes (registre des catalogues, référentiel `equipment`).
 *
 * - Spécialités : celles des fiches importées rattachées aux 18 par nom (`specialtyIdForImported` ; Stretching → Postural & Dos, 27/12/2026) ; non rattachées :
 *   ignorées. Mouvements personnels : celles saisies dans leur fiche (Hermann, 27/12/2026 : « Tu peux lancer la saisie manuelle des
 *   spécialités des mouvements personnels dans la fiche mouvement. »), règle `movementSpecialtyIds`. [« Mouvements personnels : aucune
 *   (« Les mouvements personnels restent sans spécialité ») » — remplacé le 27/12/2026.]
 * - Familles gestuelles : celles des fiches importées (clé `catalogueId` + `id`, même clé que le filtre par routine de l'Agenda).
 * - Matériel : emplacements des 16 des matériels liés au Mouvement (référentiel), sinon du texte libre de sa fiche importée. Un
 *   matériel lié créé par l'utilisateur garde sa propre valeur (liste de Hermann du 27/12/2026 : « Les matériels créés par
 *   l'utilisateur sont conservés, en fin de liste et hors famille, comme les zones »). [« emplacements des 14 » ; matériel créé
 *   ignoré — remplacé le 27/12/2026.]
 */
export function buildMovementDimensionData(input: {
  readonly classifications: ReadonlyMap<string, MovementClassification>;
  /** Matériel du référentiel : identifiant → nom. */
  readonly equipmentNames: ReadonlyMap<string, string>;
  /** Liens `movement_equipment` : Mouvement → identifiants de matériel. */
  readonly movementEquipment: ReadonlyMap<string, readonly string[]>;
  /** Texte libre du matériel des fiches importées : Mouvement → texte. */
  readonly importedEquipment: ReadonlyMap<string, string>;
  /** Spécialités saisies des mouvements personnels (`movement_specialties`) : Mouvement → identifiants des 18 ; absent : aucune. */
  readonly movementSpecialties?: ReadonlyMap<string, readonly string[]>;
}): MovementDimensionData {
  const byMovement = new Map<string, MovementDimensionValues>();
  const familyLabels = new Map<string, string>();
  const ownSpecialties = input.movementSpecialties ?? new Map<string, readonly string[]>();
  const ids = new Set([...input.classifications.keys(), ...input.movementEquipment.keys(), ...input.importedEquipment.keys(), ...ownSpecialties.keys()]);
  for (const movementId of ids) {
    const classification = input.classifications.get(movementId);
    const specialties = [...movementSpecialtyIds((classification?.specialties ?? []).map((value) => value.label), ownSpecialties.get(movementId))];
    const gesturalFamilies = (classification?.gesturalFamilies ?? []).map((value) => {
      const key = classificationKey(value);
      familyLabels.set(key, value.label);
      return key;
    });
    const linked = input.movementEquipment.get(movementId);
    const equipment =
      linked !== undefined && linked.length > 0
        ? [...new Set(linked.flatMap((id) => {
            const name = input.equipmentNames.get(id);
            return name === undefined ? [] : [equipmentValueOf({ id, name })];
          }))]
        : equipmentSlotsOfText(input.importedEquipment.get(movementId) ?? "").slots;
    byMovement.set(movementId, { specialties, gesturalFamilies, equipment });
  }
  return { byMovement, familyLabels };
}
