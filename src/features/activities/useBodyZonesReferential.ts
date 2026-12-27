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
  return useBodyZonesReferentialState(refreshToken, fromMemory).zones;
}

/**
 * Constat de Hermann du 27/12/2026 (vidéo iPhone, bascule Liste ↔ Grille du catalogue des Mouvements : « Le contenu des écrans du
 * catalogue des séances et des mouvements ne s'affichent pas en une fois, je pensais que c'était réglé. ») — règle « Affichage en un
 * temps » : même référentiel ; `loaded` vrai une fois la liste connue (prise en mémoire, donnée par l'appelant, lue, en échec, ou sans
 * lecture), pour qu'un écran qui en compose ses cartes l'attende. `given` : référentiel déjà lu par l'écran appelant (règle 4), pris comme
 * état initial quand la mémoire est périmée ; relu ensuite comme avant.
 */
export function useBodyZonesReferentialState(
  refreshToken: number | string = 0,
  fromMemory = false,
  given?: readonly BodyZone[],
): { readonly zones: readonly BodyZone[]; readonly loaded: boolean } {
  const service = useContext(ActivityDefinitionServiceContext);
  const readable = !!service && typeof service.listBodyZones === "function";
  const [state, setState] = useState<{ readonly zones: readonly BodyZone[]; readonly loaded: boolean }>(() => {
    const known = (fromMemory && service && typeof service.cachedBodyZones === "function" ? service.cachedBodyZones() : undefined) ?? given;
    return known !== undefined ? { zones: known, loaded: true } : { zones: [], loaded: !readable };
  });
  useEffect(() => {
    if (!service || typeof service.listBodyZones !== "function") return;
    let cancelled = false;
    service.listBodyZones().then(
      (result) => {
        if (!cancelled) setState((current) => (current.loaded && current.zones === result ? current : { zones: result, loaded: true }));
      },
      (error: unknown) => {
        if (!cancelled) {
          console.error("Impossible de charger les Zones corporelles.", error);
          setState((current) => (current.loaded ? current : { ...current, loaded: true }));
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [service, refreshToken]);
  return state;
}
