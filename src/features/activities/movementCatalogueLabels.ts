import { useCallback, useMemo } from "react";

import type { Movement } from "@/domain/activities/Movement";
import type { Category } from "@/domain/categories/Category";
import { useActivityDefinitionService } from "@/features/activities/ActivityDefinitionServiceContext";
import { useBodyZonesReferential } from "@/features/activities/useBodyZonesReferential";
import { useCategoriesReferential } from "@/features/activities/useCategoriesReferential";

/** Repères d'une carte du catalogue des Mouvements : catégorie (nom, couleur) et zones corporelles, dans l'ordre de la fiche. */
export type MovementLabels = {
  readonly category: { readonly name: string; readonly color: string | null } | null;
  readonly zones: readonly string[];
};

/**
 * Nouvelle présentation du catalogue (Hermann, 23/12/2026) : repères lus une fois par liste, jamais par carte.
 *
 * Règle « Performance des listes » (Hermann, 27/12/2026, règles 6 et 11) : recherche par `Map`, et repères d'un même Mouvement
 * rendus sous la même référence tant que les référentiels ne changent pas (cartes mémoïsées). [`find` dans les référentiels pour
 * chaque carte et nouvel objet à chaque rendu — remplacé. Classe D.]
 *
 * `fromMemory` (décision de Hermann du 27/12/2026 : affichage immédiat du catalogue des Mouvements déjà en mémoire) : catégories
 * et zones déjà lues rendues dès le premier rendu.
 */
export function useMovementLabels(reloadToken: number, fromMemory = false): (movement: Movement) => MovementLabels {
  const categories = useCategoriesReferential(useActivityDefinitionService(), reloadToken, fromMemory);
  const bodyZones = useBodyZonesReferential(reloadToken, fromMemory);
  const lookup = useMemo(() => {
    const categoryById = new Map<string, Category>();
    // Premier trouvé, comme `find`.
    for (const category of categories) if (!categoryById.has(category.id)) categoryById.set(category.id, category);
    const zoneNameById = new Map<string, string>();
    for (const zone of bodyZones) if (!zoneNameById.has(zone.id)) zoneNameById.set(zone.id, zone.name);
    return { categoryById, zoneNameById, byMovement: new WeakMap<Movement, MovementLabels>() };
  }, [categories, bodyZones]);
  return useCallback(
    (movement: Movement) => {
      const known = lookup.byMovement.get(movement);
      if (known !== undefined) return known;
      const labels: MovementLabels = {
        category: lookup.categoryById.get(movement.categoryId) ?? null,
        zones: movement.bodyZoneIds.flatMap((id) => lookup.zoneNameById.get(id) ?? []),
      };
      lookup.byMovement.set(movement, labels);
      return labels;
    },
    [lookup],
  );
}
