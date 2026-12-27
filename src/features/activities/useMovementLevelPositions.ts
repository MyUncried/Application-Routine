import { useEffect, useState } from "react";

import type { MovementLevelPosition } from "@/domain/activities/movementSuggestion";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";

const NO_POSITIONS: ReadonlyMap<string, MovementLevelPosition> = new Map();

/**
 * PRE-7 (R-6, D-445 C06, v7 l.69, MFN-10 l.426) : positions de niveau des mouvements groupés, par
 * identifiant de mouvement — suffixe « - Nn » des cartes d'occurrence de la Composition, qui n'ont
 * pas de pastille. Même dégradation silencieuse que `useCategoriesReferential` : table VIDE si le
 * service n'expose pas la lecture ou échoue (cartes sans suffixe). `refreshToken` : toute nouvelle
 * valeur relit les positions (retour au premier plan après un réordonnancement ou un niveau ajouté).
 */
export function useMovementLevelPositions(
  activityDefinitionService: ActivityDefinitionService,
  refreshToken: number | string = 0,
): ReadonlyMap<string, MovementLevelPosition> {
  return useMovementLevelPositionsState(activityDefinitionService, refreshToken).positions;
}

/**
 * Règle permanente « Affichage en un temps » (Hermann, 27/12/2026, « Tu peux lancer l'inventaire ») : mêmes positions, prises en mémoire
 * dès le premier rendu (`cachedMovementLevelPositions`, lecture gardée jusqu'à la prochaine écriture) ; `loaded` vrai une fois la table
 * connue (lue, en échec, ou sans lecture) — la Composition attend `loaded` avant ses cartes, au lieu d'ajouter « - Nn » après coup.
 */
export function useMovementLevelPositionsState(
  activityDefinitionService: ActivityDefinitionService,
  refreshToken: number | string = 0,
): { readonly positions: ReadonlyMap<string, MovementLevelPosition>; readonly loaded: boolean } {
  const readable = typeof activityDefinitionService.listMovementLevelPositions === "function";
  const [state, setState] = useState<{ readonly positions: ReadonlyMap<string, MovementLevelPosition>; readonly loaded: boolean }>(() => {
    const known =
      readable && typeof activityDefinitionService.cachedMovementLevelPositions === "function"
        ? activityDefinitionService.cachedMovementLevelPositions()
        : undefined;
    return known !== undefined ? { positions: known, loaded: true } : { positions: NO_POSITIONS, loaded: !readable };
  });
  useEffect(() => {
    if (typeof activityDefinitionService.listMovementLevelPositions !== "function") {
      return;
    }
    let cancelled = false;
    activityDefinitionService.listMovementLevelPositions().then(
      (result) => {
        if (!cancelled) {
          setState((current) => (current.loaded && current.positions === result ? current : { positions: result, loaded: true }));
        }
      },
      (error: unknown) => {
        if (!cancelled) {
          console.error("Impossible de charger les niveaux des mouvements.", error);
          // Relecture en échec : aucun suffixe périmé ne reste affiché.
          setState({ positions: NO_POSITIONS, loaded: true });
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [activityDefinitionService, refreshToken]);
  return state;
}
