import { rankMovements } from "@/domain/activities/movementSuggestion";

import { familyPositionOf, groupFamilies, type MovementCatalogueEntry } from "./MovementCatalogueService";

/**
 * PRE-8 (stories B.5 et B.7) — vue du Catalogue des Mouvements : piles, recherche et filtres,
 * selon les arbitrages de Hermann du 27/10/2026 (Q1, Q2, Q4 ; Q3 définitif). Module pur.
 *
 * 1. **Statut d'abord.** Aucun statut choisi ou Actifs seul : Mouvements actifs ; Archivés seul :
 *    archivés ; les deux : les deux. Aucun autre filtre ne rend visible un archivé.
 * 2. **Recherche et autres filtres ensuite** (ET entre groupes, OU dans un groupe ; Catégories et
 *    Zones : au moins une valeur commune). Une famille dont AU MOINS UN membre autorisé correspond
 *    est affichée ; un Mouvement indépendant est filtré seul. Recette A/B du 27/10 (b7-5) : avec la
 *    Recherche seule, la pile garde TOUS ses membres autorisés ; dès qu'un autre filtre est choisi,
 *    elle n'affiche que les membres autorisés qui correspondent à ces filtres.
 * 3. **Ordre de la famille.** Les piles suivent l'ordre de la famille complète, archivés compris
 *    (`familyPositionOf`) ; le rang affiché est celui du service (`entry.level`, b8-3).
 *
 * Présentation : une famille d'au moins deux membres affichés forme une pile, rang le plus haut
 * en tête (arbitrage Q-B2) ; un seul membre affiché est une carte simple, qui garde sa pastille.
 */

export type MovementStatusFilter = "ACTIVE" | "ARCHIVED";
export type MovementPresenceFilter = "WITH" | "WITHOUT";

export type MovementCatalogueFilters = {
  /** Vide : Actifs seul (comportement par défaut, Q2). */
  readonly statuses: ReadonlySet<MovementStatusFilter>;
  /** Niveaux : avec niveaux (famille d'au moins deux membres) / sans niveau. */
  readonly levels: ReadonlySet<MovementPresenceFilter>;
  /** Utilisation : avec / sans Exercice lié. */
  readonly usage: ReadonlySet<MovementPresenceFilter>;
  readonly categoryIds: ReadonlySet<string>;
  readonly bodyZoneIds: ReadonlySet<string>;
  /**
   * D-722 (Hermann, 27/12/2026 : « Mouvements : Catégorie, Zones, Famille gestuelle (seulement si une zone est choisie ; retirer une zone
   * retire ses familles), Spécialité, Matériel ») : spécialités (référentiel des 18), familles gestuelles (clé `catalogueId` + `id` des
   * fiches importées) et matériel (14 emplacements). Absents : aucun critère. Valeurs des mouvements : `MovementDimensionData`.
   */
  readonly specialtyIds?: ReadonlySet<string>;
  readonly gesturalFamilyKeys?: ReadonlySet<string>;
  readonly equipmentIds?: ReadonlySet<string>;
};

export const EMPTY_MOVEMENT_FILTERS: MovementCatalogueFilters = {
  statuses: new Set(),
  levels: new Set(),
  usage: new Set(),
  categoryIds: new Set(),
  bodyZoneIds: new Set(),
};

/** Nombre de valeurs choisies, tous groupes confondus (« Filtres actifs »). */
export function countActiveFilters(filters: MovementCatalogueFilters): number {
  return (
    filters.statuses.size +
    filters.levels.size +
    filters.usage.size +
    filters.categoryIds.size +
    filters.bodyZoneIds.size +
    (filters.specialtyIds?.size ?? 0) +
    (filters.gesturalFamilyKeys?.size ?? 0) +
    (filters.equipmentIds?.size ?? 0)
  );
}

/** Valeurs d'un Mouvement pour les dimensions lues hors du Catalogue (D-722) ; absent : aucune valeur (Mouvement personnel). */
export type MovementDimensionValues = {
  readonly specialties: readonly string[];
  readonly gesturalFamilies: readonly string[];
  readonly equipment: readonly string[];
};

/** Valeurs par Mouvement et libellés des familles gestuelles (fiches importées, matériel). */
export type MovementDimensionData = {
  readonly byMovement: ReadonlyMap<string, MovementDimensionValues>;
  readonly familyLabels: ReadonlyMap<string, string>;
  /**
   * Matériel actif du référentiel `equipment` (identifiant, nom), lu avec les liens : les matériels créés par l'utilisateur sont
   * proposés en fin de liste, hors famille (liste de Hermann du 27/12/2026). Absent : aucun.
   */
  readonly equipment?: readonly { readonly id: string; readonly name: string }[];
};

export const NO_MOVEMENT_DIMENSIONS: MovementDimensionData = { byMovement: new Map(), familyLabels: new Map() };

export type MovementCatalogueItem =
  | {
      readonly kind: "PILE";
      /** Identifiant du groupe de Niveaux. */
      readonly key: string;
      /** Membres affichés, rang décroissant : le premier est la carte du dessus. */
      readonly members: readonly MovementCatalogueEntry[];
    }
  | { readonly kind: "SINGLE"; readonly key: string; readonly entry: MovementCatalogueEntry };

function isStatusAllowed(entry: MovementCatalogueEntry, statuses: ReadonlySet<MovementStatusFilter>): boolean {
  const effective = statuses.size === 0 ? new Set<MovementStatusFilter>(["ACTIVE"]) : statuses;
  return effective.has(entry.archived ? "ARCHIVED" : "ACTIVE");
}

function presence(set: ReadonlySet<MovementPresenceFilter>, present: boolean): boolean {
  return set.size === 0 || set.has(present ? "WITH" : "WITHOUT");
}

function intersects(selected: ReadonlySet<string>, values: readonly string[]): boolean {
  return selected.size === 0 || values.some((value) => selected.has(value));
}

/** Filtres autres que Statut, pour un membre (ET entre groupes, OU dans un groupe). */
export function matchesMovementFilters(
  entry: MovementCatalogueEntry,
  filters: MovementCatalogueFilters,
  dimensions: MovementDimensionData = NO_MOVEMENT_DIMENSIONS,
): boolean {
  const values = dimensions.byMovement.get(entry.movement.id);
  return (
    presence(filters.levels, entry.level !== null) &&
    presence(filters.usage, entry.exerciseCount > 0) &&
    (filters.categoryIds.size === 0 || filters.categoryIds.has(entry.movement.categoryId)) &&
    intersects(filters.bodyZoneIds, entry.movement.bodyZoneIds) &&
    // D-722 : OU dans la dimension, ET entre les dimensions, comme les autres groupes.
    intersects(filters.specialtyIds ?? NONE, values?.specialties ?? []) &&
    intersects(filters.gesturalFamilyKeys ?? NONE, values?.gesturalFamilies ?? []) &&
    intersects(filters.equipmentIds ?? NONE, values?.equipment ?? [])
  );
}

const NONE: ReadonlySet<string> = new Set();

/** Un filtre autre que Statut est choisi (b7-5). */
function hasMemberFilters(filters: MovementCatalogueFilters): boolean {
  return countActiveFilters(filters) - filters.statuses.size > 0;
}

/**
 * Éléments affichés. Requête vide : ordre des familles du Catalogue (`groupFamilies`) ; sinon
 * ordre R02 (`rankMovements`, nom et alias) du meilleur membre correspondant de chaque famille.
 */
export function visibleMovementItems(
  entries: readonly MovementCatalogueEntry[],
  query: string,
  filters: MovementCatalogueFilters,
  dimensions: MovementDimensionData = NO_MOVEMENT_DIMENSIONS,
): readonly MovementCatalogueItem[] {
  const families = groupFamilies(entries)
    .map((family) => ({ ...family, members: family.members.filter((entry) => isStatusAllowed(entry, filters.statuses)) }))
    .filter((family) => family.members.length > 0);
  const matchesQuery = (() => {
    if (query.trim().length === 0) return null;
    const allowed = families.flatMap((family) => family.members);
    const order = new Map<string, number>();
    rankMovements(
      query,
      allowed.map((entry) => entry.movement),
    ).forEach((ranked, index) => order.set(ranked.id, index));
    return order;
  })();

  const kept: { readonly order: number; readonly item: MovementCatalogueItem }[] = [];
  families.forEach((family, familyIndex) => {
    const matching = family.members.filter(
      (entry) => matchesMovementFilters(entry, filters, dimensions) && (matchesQuery === null || matchesQuery.has(entry.movement.id)),
    );
    if (matching.length === 0) return;
    const order =
      matchesQuery === null ? familyIndex : Math.min(...matching.map((entry) => matchesQuery.get(entry.movement.id)!));
    // b7-5 : Recherche seule, tous les membres autorisés ; autres filtres, seuls les correspondants.
    const members = hasMemberFilters(filters)
      ? family.members.filter((entry) => matchesMovementFilters(entry, filters, dimensions))
      : family.members;
    const shown = [...members].sort(
      (left, right) => (familyPositionOf(right)?.rank ?? 0) - (familyPositionOf(left)?.rank ?? 0),
    );
    kept.push({
      order,
      item:
        shown.length >= 2
          ? { kind: "PILE", key: family.key, members: shown }
          : { kind: "SINGLE", key: shown[0]!.movement.id, entry: shown[0]! },
    });
  });
  return kept.sort((left, right) => left.order - right.order).map((entry) => entry.item);
}

/**
 * Recette A/B (B08, MFN-05, D-445) : ordre complet de la famille après un réordonnancement dans
 * une pile déployée. `familyAscending` : tous les membres, rang croissant, archivés compris ;
 * `shownDescending` : membres affichés dans leur nouvel ordre (rang décroissant, carte du dessus
 * en premier). Les membres masqués (archivés hors filtre de Statut) gardent leur place : seules
 * les places des membres affichés sont redistribuées. Identités inchangées, rangs dérivés.
 */
export function reorderedFamilyIds(
  familyAscending: readonly string[],
  shownDescending: readonly string[],
): readonly string[] {
  const shown = new Set(shownDescending);
  const incoming = [...shownDescending].reverse();
  let next = 0;
  return familyAscending.map((id) => (shown.has(id) ? incoming[next++]! : id));
}

/** Recette A/B (B08) : place `from` → `to` dans une liste (copie). */
export function movedTo<T>(list: readonly T[], from: number, to: number): readonly T[] {
  const next = [...list];
  const [moved] = next.splice(from, 1);
  if (moved === undefined) return list;
  next.splice(to, 0, moved);
  return next;
}

/**
 * D-722 (DSF « Filtres des catalogues en pastilles », demande de Hermann du 27/12/2026) — dimensions des pastilles du catalogue des
 * Mouvements, dans leur ordre : Catégorie, Zones, Famille gestuelle (seulement si une zone est choisie), Spécialité, Matériel.
 */
export type MovementDimension = "categories" | "bodyZones" | "gesturalFamilies" | "specialties" | "equipment";
export const MOVEMENT_DIMENSIONS: readonly MovementDimension[] = ["categories", "bodyZones", "gesturalFamilies", "specialties", "equipment"];

const DIMENSION_FIELD = {
  categories: "categoryIds",
  bodyZones: "bodyZoneIds",
  gesturalFamilies: "gesturalFamilyKeys",
  specialties: "specialtyIds",
  equipment: "equipmentIds",
} as const satisfies Readonly<Record<MovementDimension, keyof MovementCatalogueFilters>>;

/** Valeurs choisies d'une dimension. */
export function movementDimensionSelection(filters: MovementCatalogueFilters, dimension: MovementDimension): ReadonlySet<string> {
  return filters[DIMENSION_FIELD[dimension]] ?? NONE;
}

/** Filtres avec la sélection d'une dimension remplacée (vide : dimension effacée — croix de la pastille, « Effacer (N) »). */
export function withMovementDimension(
  filters: MovementCatalogueFilters,
  dimension: MovementDimension,
  selection: ReadonlySet<string>,
): MovementCatalogueFilters {
  return { ...filters, [DIMENSION_FIELD[dimension]]: selection };
}

/**
 * Bouton rond (D-722 § 1 : « Le bouton rond est plein dès qu'un filtre est actif ; un appui l'efface alors tous les filtres ») : tous les
 * filtres retirés, Statut compris (comportement par défaut : Actifs).
 */
export function clearedMovementFilters(): MovementCatalogueFilters {
  return EMPTY_MOVEMENT_FILTERS;
}

/**
 * Familles gestuelles proposées sous chaque zone choisie (arbitrage E de Hermann, 27/12/2026 : « déduite des mouvements. Sous une zone
 * choisie, on montre les familles des mouvements qui portent cette zone (titre du groupe = la zone) »). Mouvements admis par le Statut,
 * familles dans l'ordre alphabétique de leur libellé ; une zone dont aucun mouvement n'a de famille n'a pas de groupe.
 */
export function gesturalFamilyGroups(
  entries: readonly MovementCatalogueEntry[],
  filters: MovementCatalogueFilters,
  dimensions: MovementDimensionData,
  zoneOrder: readonly string[],
): readonly { readonly zoneId: string; readonly families: readonly { readonly key: string; readonly label: string }[] }[] {
  const zones = zoneOrder.filter((zoneId) => filters.bodyZoneIds.has(zoneId));
  const allowed = entries.filter((entry) => isStatusAllowed(entry, filters.statuses));
  return zones
    .map((zoneId) => {
      const keys = new Set<string>();
      for (const entry of allowed) {
        if (!entry.movement.bodyZoneIds.includes(zoneId)) continue;
        for (const key of dimensions.byMovement.get(entry.movement.id)?.gesturalFamilies ?? []) keys.add(key);
      }
      const families = [...keys]
        .map((key) => ({ key, label: dimensions.familyLabels.get(key) ?? key }))
        .sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: "base" }));
      return { zoneId, families };
    })
    .filter((group) => group.families.length > 0);
}

/**
 * D-722 § 4 (« Famille gestuelle : une zone retirée du filtre retire ses familles du filtre ») : familles choisies gardées seulement si
 * elles restent proposées sous une zone encore choisie ; aucune zone : aucune famille.
 */
export function prunedGesturalFamilies(
  entries: readonly MovementCatalogueEntry[],
  filters: MovementCatalogueFilters,
  dimensions: MovementDimensionData,
): MovementCatalogueFilters {
  const selected = filters.gesturalFamilyKeys ?? NONE;
  if (selected.size === 0) return filters;
  const offered = new Set(gesturalFamilyGroups(entries, filters, dimensions, [...filters.bodyZoneIds]).flatMap((group) => group.families.map((family) => family.key)));
  const kept = new Set([...selected].filter((key) => offered.has(key)));
  return kept.size === selected.size ? filters : { ...filters, gesturalFamilyKeys: kept };
}

/**
 * Nombre de Mouvements de la liste (membres des piles compris, même règle que `visibleMovementItems` et le compteur « mouvements ») :
 * total affiché dans le placeholder de la recherche et au pied des menus (« N mouvements correspondants »).
 */
export function movementResultCount(
  entries: readonly MovementCatalogueEntry[],
  query: string,
  filters: MovementCatalogueFilters,
  dimensions: MovementDimensionData = NO_MOVEMENT_DIMENSIONS,
): number {
  return visibleMovementItems(entries, query, filters, dimensions).reduce((total, item) => total + (item.kind === "PILE" ? item.members.length : 1), 0);
}

/**
 * Comptage par facettes (Hermann, 27/12/2026, à la question « Faut-il que chaque pastille affiche toujours ses propres séances […] dans
 * toutes les familles des trois catalogues ? » : « oui ») : chiffre de chaque option, cochée ou non = Mouvements qui portent cette
 * option, la recherche, le Statut et les filtres des AUTRES dimensions appliqués ; les options cochées de sa propre dimension sont
 * ignorées. 0 : option grisée (non sélectionnable, décochable si déjà choisie). Le total « N mouvements correspondants » reste le vrai
 * résultat (`movementResultCount`). [« le OU s'appliquant dans une dimension, "ajouter" = union avec les options déjà choisies de cette
 * dimension (correction du 27/12/2026). Option non choisie : Mouvements de la liste avec les options choisies de la dimension plus
 * celle-ci » — remplacé le 27/12/2026 ; « Option déjà choisie : sa "Contribution propre" » (point 8 du 27/12/2026) — remplacé le
 * 27/12/2026 par la même règle pour toutes les options ; « cette seule option dans sa dimension » — remplacé le 27/12/2026 puis
 * rétabli le 27/12/2026 ; « option déjà choisie : total courant » — remplacé le 27/12/2026.]
 */
export function movementOptionCounts(
  entries: readonly MovementCatalogueEntry[],
  query: string,
  filters: MovementCatalogueFilters,
  dimensions: MovementDimensionData,
  dimension: MovementDimension,
  optionIds: readonly string[],
): ReadonlyMap<string, number> {
  return new Map(optionIds.map((id) => [id, movementResultCount(entries, query, withMovementDimension(filters, dimension, new Set([id])), dimensions)] as const));
}
