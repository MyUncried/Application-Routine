import { useContext, useEffect, useState } from "react";

import type { Equipment } from "@/domain/equipment/Equipment";
import { ReferentialServiceContext, useEquipmentReferentialVersion } from "@/features/reference-data/ReferentialServiceContext";

/**
 * Référentiel du Matériel (24/12/2026), relu après chaque création, renommage ou retrait. Même dégradation que
 * `useBodyZonesReferential` : liste vide quand le service n'est pas fourni ou ne le lit pas (tests).
 */
export function useEquipmentReferential(): readonly Equipment[] {
  return useEquipmentReferentialState().equipment;
}

/**
 * Règle permanente « Affichage en un temps » (Hermann, 27/12/2026, « Tu peux lancer l'inventaire ») : même référentiel, pris en
 * mémoire dès le premier rendu (`cachedEquipment`), et `loaded` vrai une fois la liste connue (lue, en échec, ou sans service) — un
 * écran qui l'affiche attend `loaded` avant son contenu, au lieu d'ajouter le matériel après coup.
 */
export function useEquipmentReferentialState(): { readonly equipment: readonly Equipment[]; readonly loaded: boolean } {
  const service = useContext(ReferentialServiceContext);
  const version = useEquipmentReferentialVersion();
  const readable = service != null && typeof service.listEquipment === "function";
  const [state, setState] = useState<{ readonly equipment: readonly Equipment[]; readonly loaded: boolean }>(() => {
    const known = readable && typeof service.cachedEquipment === "function" ? service.cachedEquipment() : undefined;
    return known !== undefined ? { equipment: known, loaded: true } : { equipment: [], loaded: !readable };
  });
  useEffect(() => {
    if (!service || typeof service.listEquipment !== "function") return;
    let cancelled = false;
    service.listEquipment().then(
      (result) => {
        if (!cancelled) setState((current) => (current.loaded && current.equipment === result ? current : { equipment: result, loaded: true }));
      },
      (error: unknown) => {
        if (cancelled) return;
        console.error("Impossible de charger le matériel.", error);
        setState((current) => (current.loaded ? current : { ...current, loaded: true }));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [service, version]);
  return state;
}

/** Noms du matériel d'un mouvement, dans l'ordre du référentiel ; `null` s'il n'en a pas. */
export function equipmentNamesOf(ids: readonly string[] | undefined, equipment: readonly Equipment[]): string | null {
  if (ids === undefined || ids.length === 0) return null;
  const names = equipment.filter((item) => ids.includes(item.id)).map((item) => item.name);
  return names.length > 0 ? names.join(", ") : null;
}
