import { useContext, useEffect, useState } from "react";

import type { MovementGesturalFamily } from "@/domain/activities/Movement";
import type { MovementClassification } from "@/domain/catalogue/catalogueFilters";
import { NO_MOVEMENT_DIMENSIONS, type MovementDimensionData } from "@/features/activities/movementCatalogueView";
import { importedMovementClassifications, importedMovementEquipment } from "@/features/catalogue/importedMovements";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { databaseWriteVersion } from "@/shared/utils/writeVersion";

import { buildMovementDimensionData } from "./movementDimensionData";

/**
 * D-722 (Hermann, 27/12/2026) : lecture des valeurs Spécialité, Famille gestuelle et Matériel des Mouvements (registre des catalogues,
 * référentiel `equipment`), pour les pastilles et la feuille des filtres. Une lecture en échec laisse sa donnée vide, sans bloquer.
 */
export async function readMovementDimensionData(referentials: ReferentialService | null): Promise<MovementDimensionData> {
  const safely = async <T,>(read: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await read();
    } catch (error) {
      console.error("Les spécialités, familles gestuelles ou le matériel des mouvements n'ont pas pu être lus.", error);
      return fallback;
    }
  };
  const has = (name: keyof ReferentialService) => referentials !== null && typeof referentials[name] === "function";
  // Hermann, 27/12/2026 (« Tu peux lancer la saisie manuelle des spécialités des mouvements personnels dans la fiche mouvement. ») :
  // spécialités saisies des mouvements personnels, lues avec le reste (une requête de plus, gardée jusqu'à la prochaine écriture).
  const [classifications, equipment, movementEquipment, importedEquipment, movementSpecialties, movementGesturalFamilies] = await Promise.all([
    safely(async () => (await importedMovementClassifications()).byMovement, new Map<string, MovementClassification>() as ReadonlyMap<string, MovementClassification>),
    has("listEquipment") ? safely(() => referentials!.listEquipment(), []) : [],
    has("listMovementEquipment") ? safely(() => referentials!.listMovementEquipment(), new Map<string, readonly string[]>()) : new Map<string, readonly string[]>(),
    safely(() => importedMovementEquipment(), new Map<string, string>()),
    has("listMovementSpecialties") ? safely(() => referentials!.listMovementSpecialties(), new Map<string, readonly string[]>()) : new Map<string, readonly string[]>(),
    // Familles gestuelles saisies des mouvements personnels (Hermann, 31/12/2026), lues avec le reste.
    has("listMovementGesturalFamilies") ? safely(() => referentials!.listMovementGesturalFamilies(), new Map<string, readonly MovementGesturalFamily[]>()) : new Map<string, readonly MovementGesturalFamily[]>(),
  ]);
  return {
    ...buildMovementDimensionData({
      classifications,
      equipmentNames: new Map(equipment.map((item) => [item.id, item.name])),
      movementEquipment,
      importedEquipment,
      movementSpecialties,
      movementGesturalFamilies,
    }),
    // Liste de Hermann du 27/12/2026 : matériels créés par l'utilisateur proposés en fin de liste (même lecture, aucune requête de plus).
    equipment: equipment.filter((item) => item.isActive !== false).map(({ id, name }) => ({ id, name })),
  };
}

/**
 * Règle « Performance des listes » (Hermann, 27/12/2026) : dernière lecture gardée en mémoire et réutilisée tant qu'aucune écriture n'a
 * eu lieu en base (`writeVersion`) ; sans suivi des écritures (tests), relue à chaque fois.
 */
let lastRead: { readonly version: number; readonly referentials: ReferentialService | null; readonly data: MovementDimensionData } | null = null;

/** Valeurs des dimensions, relues au changement de `reloadToken` (retour au premier plan du Catalogue) si une écriture a eu lieu. */
export function useMovementDimensions(reloadToken: number): MovementDimensionData {
  const referentials = useContext(ReferentialServiceContext);
  const [data, setData] = useState<MovementDimensionData>(() => (lastRead !== null && lastRead.referentials === referentials ? lastRead.data : NO_MOVEMENT_DIMENSIONS));
  useEffect(() => {
    let cancelled = false;
    const version = databaseWriteVersion();
    // Lecture gardée (aucune écriture depuis) : l'état initial l'a déjà rendue.
    if (version !== null && lastRead !== null && lastRead.version === version && lastRead.referentials === referentials) return undefined;
    void readMovementDimensionData(referentials).then((next) => {
      if (version !== null) lastRead = { version, referentials, data: next };
      if (!cancelled) setData(next);
    });
    return () => {
      cancelled = true;
    };
  }, [referentials, reloadToken]);
  return data;
}
