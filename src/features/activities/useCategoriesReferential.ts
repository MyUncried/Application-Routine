import { useEffect, useState } from "react";

import type { Category } from "@/domain/categories/Category";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";

/**
 * PRE-6 (story 2.2) : référentiel persistant des Catégories (nom et couleur de
 * pastille) des cartes d'Exercice — carte d'occurrence de la Composition et carte
 * « Choix composition ». Même service que les Zones corporelles
 * (`ActivityDefinitionService`), même dégradation silencieuse : référentiel VIDE si
 * le service n'expose pas `listCategories` ou échoue (cartes sans Catégorie).
 * `refreshToken` : toute nouvelle valeur relit le référentiel (retour au premier plan,
 * Catégorie créée, renommée ou recolorée ailleurs).
 *
 * `fromMemory` (décision de Hermann du 27/12/2026, catalogue des Mouvements : « Veux-tu que, lorsque le catalogue des Mouvements
 * est déjà en mémoire, la liste s'affiche immédiatement sans écran vide, sans roue de chargement et sans fondu d'arrivée ? » —
 * « Oui ») : référentiel déjà lu et toujours valable rendu dès le premier rendu (`cachedCategories`). Absent : vide jusqu'à la
 * lecture, comme avant.
 */
export function useCategoriesReferential(
  activityDefinitionService: ActivityDefinitionService,
  refreshToken: number | string = 0,
  fromMemory = false,
): readonly Category[] {
  return useCategoriesReferentialState(activityDefinitionService, refreshToken, fromMemory).categories;
}

/**
 * Règle permanente « Affichage en un temps » (Hermann, 27/12/2026, « Tu peux lancer l'inventaire ») : même référentiel ; `loaded` vrai
 * une fois la liste connue (prise en mémoire, lue, en échec, ou sans lecture) — un écran qui en compose ses cartes attend `loaded`.
 *
 * `given` — constat de Hermann du 27/12/2026 (vidéo iPhone, bascule Liste ↔ Grille du catalogue des Mouvements : « Le contenu des écrans
 * du catalogue des séances et des mouvements ne s'affichent pas en une fois, je pensais que c'était réglé. ») : référentiel déjà lu par
 * l'écran appelant (règle « Affichage en un temps », règle 4), pris comme état initial quand la mémoire est périmée ; relu ensuite comme
 * avant. Absent : comportement d'avant.
 */
export function useCategoriesReferentialState(
  activityDefinitionService: ActivityDefinitionService,
  refreshToken: number | string = 0,
  fromMemory = false,
  given?: readonly Category[],
): { readonly categories: readonly Category[]; readonly loaded: boolean } {
  const readable = typeof activityDefinitionService.listCategories === "function";
  const [state, setState] = useState<{ readonly categories: readonly Category[]; readonly loaded: boolean }>(() => {
    const known =
      (fromMemory && typeof activityDefinitionService.cachedCategories === "function" ? activityDefinitionService.cachedCategories() : undefined) ?? given;
    return known !== undefined ? { categories: known, loaded: true } : { categories: [], loaded: !readable };
  });
  useEffect(() => {
    if (typeof activityDefinitionService.listCategories !== "function") {
      return;
    }
    let cancelled = false;
    activityDefinitionService.listCategories().then(
      (result) => {
        if (!cancelled) {
          setState((current) => (current.loaded && current.categories === result ? current : { categories: result, loaded: true }));
        }
      },
      (error: unknown) => {
        if (!cancelled) {
          console.error("Impossible de charger les Catégories.", error);
          setState((current) => (current.loaded ? current : { ...current, loaded: true }));
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [activityDefinitionService, refreshToken]);
  return state;
}
