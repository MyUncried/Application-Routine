import { useCallback } from "react";

import type { Movement } from "@/domain/activities/Movement";
import { useActivityDefinitionService } from "@/features/activities/ActivityDefinitionServiceContext";
import { useBodyZonesReferential } from "@/features/activities/useBodyZonesReferential";
import { useCategoriesReferential } from "@/features/activities/useCategoriesReferential";

/** Repères d'une carte du catalogue des Mouvements : catégorie (nom, couleur) et zones corporelles, dans l'ordre de la fiche. */
export type MovementLabels = {
  readonly category: { readonly name: string; readonly color: string | null } | null;
  readonly zones: readonly string[];
};

/** Nouvelle présentation du catalogue (Hermann, 23/12/2026) : repères lus une fois par liste, jamais par carte. */
export function useMovementLabels(reloadToken: number): (movement: Movement) => MovementLabels {
  const categories = useCategoriesReferential(useActivityDefinitionService(), reloadToken);
  const bodyZones = useBodyZonesReferential(reloadToken);
  return useCallback(
    (movement: Movement) => ({
      category: categories.find((category) => category.id === movement.categoryId) ?? null,
      zones: movement.bodyZoneIds.flatMap((id) => bodyZones.find((zone) => zone.id === id)?.name ?? []),
    }),
    [categories, bodyZones],
  );
}
