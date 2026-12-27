import { useContext, useEffect, useState } from "react";

import type { BodyZone } from "@/domain/body-zones/BodyZone";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";

/**
 * Référentiel des Zones corporelles lu par le service des Mouvements (même mécanisme que la carte du
 * Catalogue, `ActivityCard`) : `useContext` brut, dégradation silencieuse vers un référentiel vide
 * quand le service n'est pas fourni (tests) ou ne le lit pas. `refreshToken` : toute nouvelle valeur relit le référentiel.
 * `fromMemory` (décision de Hermann du 27/12/2026, affichage immédiat du catalogue des Mouvements déjà en mémoire) : référentiel
 * déjà lu et toujours valable rendu dès le premier rendu (`cachedBodyZones`). Absent : vide jusqu'à la lecture, comme avant.
 */
export function useBodyZonesReferential(refreshToken: number | string = 0, fromMemory = false): readonly BodyZone[] {
  const service = useContext(ActivityDefinitionServiceContext);
  const [zones, setZones] = useState<readonly BodyZone[]>(() =>
    fromMemory && service && typeof service.cachedBodyZones === "function" ? (service.cachedBodyZones() ?? []) : [],
  );
  useEffect(() => {
    if (!service || typeof service.listBodyZones !== "function") return;
    let cancelled = false;
    service.listBodyZones().then(
      (result) => {
        if (!cancelled) setZones(result);
      },
      (error: unknown) => {
        if (!cancelled) console.error("Impossible de charger les Zones corporelles.", error);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [service, refreshToken]);
  return zones;
}
