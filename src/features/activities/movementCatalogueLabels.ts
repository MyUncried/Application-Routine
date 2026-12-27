import { useCallback, useMemo } from "react";

import type { Movement } from "@/domain/activities/Movement";
import type { BodyZone } from "@/domain/body-zones/BodyZone";
import type { Category } from "@/domain/categories/Category";
import { useActivityDefinitionService } from "@/features/activities/ActivityDefinitionServiceContext";
import { useBodyZonesReferentialState } from "@/features/activities/useBodyZonesReferential";
import { useCategoriesReferentialState } from "@/features/activities/useCategoriesReferential";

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
  return useMovementLabelsState(reloadToken, fromMemory).labelsOf;
}

/** Référentiels déjà lus par l'écran appelant (catégories, zones), pris comme état initial des repères. */
export type KnownMovementReferentials = {
  readonly categories?: readonly Category[];
  readonly bodyZones?: readonly BodyZone[];
};

/**
 * Constat de Hermann du 27/12/2026 (vidéo iPhone, catalogue des Mouvements, bascule Liste ↔ Grille : « Le contenu des écrans du
 * catalogue des séances et des mouvements ne s'affichent pas en une fois, je pensais que c'était réglé. ») — règle « Affichage en un
 * temps » : mêmes repères ; `loaded` vrai quand catégories et zones sont connues, pour que la liste ou la grille n'affiche ses cartes
 * qu'avec leur pastille de catégorie et leur ligne de zones. `given` : référentiels déjà lus par l'écran appelant (règle 4).
 * [Cartes affichées dès les entrées lues, catégorie et zones ajoutées ensuite — remplacé.]
 */
export function useMovementLabelsState(
  reloadToken: number,
  fromMemory = false,
  given?: KnownMovementReferentials,
): { readonly labelsOf: (movement: Movement) => MovementLabels; readonly loaded: boolean } {
  const categoriesState = useCategoriesReferentialState(useActivityDefinitionService(), reloadToken, fromMemory, given?.categories);
  const zonesState = useBodyZonesReferentialState(reloadToken, fromMemory, given?.bodyZones);
  const categories = categoriesState.categories;
  const bodyZones = zonesState.zones;
  const lookup = useMemo(() => {
    const categoryById = new Map<string, Category>();
    // Premier trouvé, comme `find`.
    for (const category of categories) if (!categoryById.has(category.id)) categoryById.set(category.id, category);
    const zoneNameById = new Map<string, string>();
    for (const zone of bodyZones) if (!zoneNameById.has(zone.id)) zoneNameById.set(zone.id, zone.name);
    return { categoryById, zoneNameById, byMovement: new WeakMap<Movement, MovementLabels>() };
  }, [categories, bodyZones]);
  const labelsOf = useCallback(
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
  return { labelsOf, loaded: categoriesState.loaded && zonesState.loaded };
}
