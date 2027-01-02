import { useSyncExternalStore } from "react";

import type { DimensionValue } from "@/domain/catalogue/dimensionReferentials";
import type { MovementCatalogueFilters } from "@/features/activities/movementCatalogueView";
import type { SessionCatalogueFilters } from "@/features/sessions/sessionCatalogueFilters";

/**
 * Demande de Hermann du 04/11/2026 (« Afficher en mode modale iOS […] Catalogue des mouvements : Filtres […] Catalogue
 * des séances : Filtres ») : la feuille de filtres est une route en feuille native iOS (`catalogue-filters`, et
 * `selection-filters` dans le parcours de création). Les filtres courants et l'application des filtres choisis passent
 * par ce relais de module (même principe que `handMovementsToFormat`), l'écran appelant gardant ses filtres.
 */
export type FilterSheetRequest = (
  | {
      readonly kind: "movements";
      readonly filters: MovementCatalogueFilters;
      /** `otherLabels` : libellés hors catégories (le Catalogue montre celles-ci dans leur propre ligne, 23/12/2026). */
      readonly onApply: (filters: MovementCatalogueFilters, labels: readonly string[], otherLabels?: readonly string[]) => void;
      /** D-722 (27/12/2026) : feuille du catalogue des Mouvements — total de la liste pour le brouillon (pied « N … correspondants »). */
      readonly countOf?: (filters: MovementCatalogueFilters) => number;
      /** Liste de Hermann du 27/12/2026 : matériels créés par l'utilisateur, après les 16 emplacements (feuille du catalogue). */
      readonly userEquipment?: readonly DimensionValue[];
      /** D-734, compléments § 4 (Hermann, 02/01/2027) : grande fenêtre Filtres du catalogue (bouton rond) ; absent : feuille d'avant. */
      readonly aligned?: boolean;
    }
  | {
      readonly kind: "sessions";
      readonly filters: SessionCatalogueFilters;
      readonly onApply: (filters: SessionCatalogueFilters, labels: readonly string[]) => void;
      /** D-540 (20/11/2026) : libellés du statut pour les routines du Journal (« Actives », « Terminées ») ; absent : séances. */
      readonly statusLabels?: { readonly active: string; readonly archived: string };
      /** Recette du 26/12/2026 : feuille du filtre par routine de l'Agenda (`SessionFilterSheet`, `routines`) ; absent : séances. */
      readonly routines?: boolean;
      /** Hermann, 26/12/2026 : « ajoute le critère du Programme (actifs) dans la liste des filtre du catalogue des routines de l'agenda et de l'historique » : programmes non terminés proposés (feuille du filtre par routine) ; absent : aucun. */
      readonly programs?: readonly { readonly id: string; readonly name: string }[];
      /** D-723 (27/12/2026) : feuille du catalogue des Séances — total de la liste pour le brouillon ; absent : autres feuilles. */
      readonly countOf?: (filters: SessionCatalogueFilters) => number;
      /**
       * D-725 (Hermann, 29/12/2026 : « même bouton filtre » que le catalogue des Séances, pour l'onglet Routines) : pied « N routines
       * correspondantes » ; absent : « N séances correspondantes », comme avant.
       */
      readonly countTexts?: { readonly one: string; readonly many: string };
      /** Liste de Hermann du 27/12/2026 : matériels créés par l'utilisateur, après les 16 emplacements (feuille du catalogue). */
      readonly userEquipment?: readonly DimensionValue[];
      /** D-734, compléments § 4 (Hermann, 02/01/2027) : grande fenêtre Filtres du catalogue (bouton rond) ; absent : feuille d'avant. */
      readonly aligned?: boolean;
    }
) & {
  /**
   * Recette du 06/11/2026 (x-dedans, Hermann : « L'arrêter en fait sous le bouton Annuler de la fenêtre du questionnaire ») :
   * ordonnée (fenêtre) du haut de la feuille, quand elle s'ouvre par-dessus une autre feuille ; absente : hauteur plafonnée
   * sous le titre de l'écran ouvert dessous (`useTitleCappedSheetDetent`).
   */
  readonly sheetTop?: number;
};

let current: FilterSheetRequest | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

/** Dépose la demande lue par la feuille qui va s'ouvrir (avant `router.push`). */
export function requestFilterSheet(request: FilterSheetRequest): void {
  current = request;
  notify();
}

/** Retire la demande (feuille démontée, fin de la descente) ; sans effet si une autre demande l'a remplacée. */
export function releaseFilterSheet(request: FilterSheetRequest | null = current): void {
  if (request === null || current !== request) return;
  current = null;
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useFilterSheetRequest(): FilterSheetRequest | null {
  return useSyncExternalStore(subscribe, () => current, () => current);
}
