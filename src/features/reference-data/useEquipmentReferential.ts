import { useContext, useEffect, useState } from "react";

import type { Equipment } from "@/domain/equipment/Equipment";
import { ReferentialServiceContext, useEquipmentReferentialVersion } from "@/features/reference-data/ReferentialServiceContext";

/**
 * Référentiel du Matériel (24/12/2026), relu après chaque création, renommage ou retrait. Même dégradation que
 * `useBodyZonesReferential` : liste vide quand le service n'est pas fourni ou ne le lit pas (tests).
 */
export function useEquipmentReferential(): readonly Equipment[] {
  const service = useContext(ReferentialServiceContext);
  const version = useEquipmentReferentialVersion();
  const [equipment, setEquipment] = useState<readonly Equipment[]>([]);
  useEffect(() => {
    if (!service || typeof service.listEquipment !== "function") return;
    let cancelled = false;
    service.listEquipment().then(
      (result) => {
        if (!cancelled) setEquipment(result);
      },
      (error: unknown) => {
        if (!cancelled) console.error("Impossible de charger le matériel.", error);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [service, version]);
  return equipment;
}

/** Noms du matériel d'un mouvement, dans l'ordre du référentiel ; `null` s'il n'en a pas. */
export function equipmentNamesOf(ids: readonly string[] | undefined, equipment: readonly Equipment[]): string | null {
  if (ids === undefined || ids.length === 0) return null;
  const names = equipment.filter((item) => ids.includes(item.id)).map((item) => item.name);
  return names.length > 0 ? names.join(", ") : null;
}
