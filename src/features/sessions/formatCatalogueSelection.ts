import type { MovementCatalogueItem } from "@/features/activities/movementCatalogueView";

/**
 * Recette du 04/12/2026 (cf2-modifier-mvts, Hermann : « à la modification de la liste des mouvements déjà sélectionnés dans un format,
 * la modale du catalogue doit s'afficher avec les mouvements déjà sélectionnés en première position, figés ») : identifiants des
 * mouvements de la section d'un format déplié en place remis, par « + Modifier », à la modale de sélection (`/movement-selection`), qui
 * les relit dans le Catalogue — route hors du brouillon du format, d'où ce relais en mémoire. Lu à l'ouverture de la modale
 * (`movementsPinnedForSelection`), effacé dès qu'elle est montée.
 */
let pinnedForSelection: readonly string[] | null = null;

/** Remet à la modale de sélection qui va s'ouvrir les mouvements à figer en tête ; `null` : aucun, sélection habituelle. */
export function markMovementsPinnedForSelection(movementIds: readonly string[] | null): void {
  pinnedForSelection = movementIds === null ? null : [...movementIds];
}

/** Lecture (sans consommation) des mouvements à figer ; `null` : sélection habituelle (« + Ajouter »). */
export function movementsPinnedForSelection(): readonly string[] | null {
  return pinnedForSelection;
}

/** La modale montée a lu les mouvements à figer : la prochaine ouverture repart d'une sélection habituelle. */
export function clearMovementsPinnedForSelection(): void {
  pinnedForSelection = null;
}

/**
 * Catalogue d'un format en modification (D-572, Hermann, 25/11/2026 ; Formats § 9.9) : les mouvements sélectionnés sont figés en haut,
 * dans leur propre zone ; la liste qui défile dessous ne les montre plus. Une pile dont il ne reste qu'un membre devient une carte
 * seule ; une pile vidée disparaît. Désélectionner une carte figée la rend à la liste (elle n'est plus dans `pinned`).
 */
export function withoutPinned(items: readonly MovementCatalogueItem[], pinned: ReadonlySet<string>): readonly MovementCatalogueItem[] {
  if (pinned.size === 0) return items;
  return items.flatMap((item): MovementCatalogueItem[] => {
    if (item.kind === "SINGLE") return pinned.has(item.entry.movement.id) ? [] : [item];
    const members = item.members.filter((entry) => !pinned.has(entry.movement.id));
    if (members.length === item.members.length) return [item];
    if (members.length === 0) return [];
    if (members.length === 1) return [{ kind: "SINGLE", key: item.key, entry: members[0]! }];
    return [{ ...item, members }];
  });
}
