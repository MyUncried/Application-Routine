import type { CatalogueMovementFormat, SessionCatalogueProjection } from "./sessionCatalogueProjection";
import type { SessionFormatKey } from "./sessionFormats";

/**
 * PRE-8 (epic E, story E.6) — filtres du segment Séances. Module pur, prédicats propres aux Séances
 * (les règles de piles des Mouvements ne s'appliquent pas).
 *
 * Sémantique Q-E3, option B (Hermann, 28/10) : caractéristiques AGRÉGÉES de la Séance.
 * - Statut d'abord : il détermine les Séances admissibles ; aucun statut choisi = Actives (CE-T03-01
 *   révisé, Figma `4168:11149`, comme Q3 pour les Mouvements). Aucun autre filtre ne rend visible une
 *   Séance archivée.
 * - OU entre les valeurs d'une section ; ET entre les sections.
 * - Catégories et Zones corporelles : agrégées sur tous les Exercices de la Séance (via leurs
 *   Mouvements), éventuellement portées par des Exercices différents.
 * - Étiquette et Format : ceux de la Séance (aucun format persisté : toute Séance est Libre, Q-E5).
 * - La bascule Un exercice / Plusieurs se combine avec ces filtres et n'en fait pas partie :
 *   réinitialiser les filtres ne la touche pas.
 */

export type SessionStatusFilter = "ACTIVE" | "ARCHIVED";

export type SessionCatalogueFilters = {
  /** Vide : Actives seules. */
  readonly statuses: ReadonlySet<SessionStatusFilter>;
  readonly categoryIds: ReadonlySet<string>;
  readonly bodyZoneIds: ReadonlySet<string>;
  readonly labelIds: ReadonlySet<string>;
  readonly formats: ReadonlySet<SessionFormatKey>;
  /**
   * Recette du 26/12/2026 (Hermann, filtre par routine de l'Agenda : « Format : remplacer les symboles carrés par des pastilles ;
   * activer ce filtre » ; « ajouter les options de filtre : spécialité, famille gestuelle, matériel ») : critères de la feuille
   * ouverte depuis ce filtre seulement ; absents : aucun critère. Format des mouvements de la séance (celui de leur Format, sinon
   * Libre) ; Spécialités : les 18 du référentiel, portées par un mouvement via la correspondance des catalogues (Hermann, 27/12/2026 :
   * « Oui » ; [clé `catalogueId` + `id` des fiches importées — remplacé le 27/12/2026]) ; Familles gestuelles des fiches importées
   * (clé `catalogueId` + `id`) ; Matériel par nom.
   */
  readonly movementFormats?: ReadonlySet<CatalogueMovementFormat>;
  /**
   * D-731 (Hermann, 31/12/2026 : « Uniquement ces formats » — « activé : formats de la séance ⊆ formats cochés, avec au moins un format
   * coché ») : séances faites seulement des formats cochés (`matchesMovementFormats`). N'a d'effet qu'avec au moins un format coché ;
   * absent ou faux : règle d'avant (au moins un format coché).
   */
  readonly onlyMovementFormats?: boolean;
  readonly specialties?: ReadonlySet<string>;
  readonly gesturalFamilies?: ReadonlySet<string>;
  readonly equipment?: ReadonlySet<string>;
  /**
   * Hermann, 26/12/2026 : « ajoute le critère du Programme (actifs) dans la liste des filtre du catalogue des routines de l'agenda et de l'historique » : programmes (non terminés) proposés par la feuille du filtre par routine ; une routine est retenue si elle
   * est rattachée à l'un des programmes choisis. Absent : aucun critère.
   */
  readonly programIds?: ReadonlySet<string>;
  /**
   * D-723 (Hermann, 27/12/2026 : « Séances : Spécialité, Catégorie, Zones, Format, Matériel » ; « Le filtre Spécialité des Séances et la
   * pastille de la carte s'appuient sur ce calcul ») : spécialités de la Séance (référentiel des 18, calculées ou figées,
   * `projection.specialtyIds`) et matériel de ses mouvements (14 emplacements, `projection.equipmentIds`). Le Format des Séances reprend
   * `movementFormats` (arbitrage D : « Le format d'une séance = les formats de ses mouvements »). Absents : aucun critère.
   */
  readonly specialtyIds?: ReadonlySet<string>;
  readonly equipmentIds?: ReadonlySet<string>;
};

export const EMPTY_SESSION_FILTERS: SessionCatalogueFilters = {
  statuses: new Set(),
  categoryIds: new Set(),
  bodyZoneIds: new Set(),
  labelIds: new Set(),
  formats: new Set(),
};

export type SessionFilterSection = "STATUS" | "CATEGORIES" | "BODY_ZONES" | "LABELS" | "FORMAT" | "SPECIALTIES" | "GESTURAL_FAMILIES" | "EQUIPMENT" | "PROGRAMS";

/** Nombre de valeurs choisies, toutes sections confondues. */
export function countActiveSessionFilters(filters: SessionCatalogueFilters): number {
  return (
    filters.statuses.size +
    filters.categoryIds.size +
    filters.bodyZoneIds.size +
    filters.labelIds.size +
    filters.formats.size +
    (filters.movementFormats?.size ?? 0) +
    (filters.specialties?.size ?? 0) +
    (filters.gesturalFamilies?.size ?? 0) +
    (filters.equipment?.size ?? 0) +
    (filters.programIds?.size ?? 0) +
    (filters.specialtyIds?.size ?? 0) +
    (filters.equipmentIds?.size ?? 0)
  );
}

/** Spécification §6 : sections ouvertes à l'ouverture — celles qui portent un filtre ; sans filtre, Statut seul. */
export function initiallyOpenSections(filters: SessionCatalogueFilters): ReadonlySet<SessionFilterSection> {
  const open = new Set<SessionFilterSection>();
  if (filters.statuses.size > 0) open.add("STATUS");
  if (filters.categoryIds.size > 0) open.add("CATEGORIES");
  if (filters.bodyZoneIds.size > 0) open.add("BODY_ZONES");
  if (filters.labelIds.size > 0) open.add("LABELS");
  if (filters.formats.size > 0 || (filters.movementFormats?.size ?? 0) > 0) open.add("FORMAT");
  if ((filters.specialties?.size ?? 0) > 0 || (filters.specialtyIds?.size ?? 0) > 0) open.add("SPECIALTIES");
  if ((filters.gesturalFamilies?.size ?? 0) > 0) open.add("GESTURAL_FAMILIES");
  if ((filters.equipment?.size ?? 0) > 0 || (filters.equipmentIds?.size ?? 0) > 0) open.add("EQUIPMENT");
  if ((filters.programIds?.size ?? 0) > 0) open.add("PROGRAMS");
  if (open.size === 0) open.add("STATUS");
  return open;
}

function isStatusAllowed(projection: SessionCatalogueProjection, statuses: ReadonlySet<SessionStatusFilter>): boolean {
  const effective = statuses.size === 0 ? new Set<SessionStatusFilter>(["ACTIVE"]) : statuses;
  return effective.has(projection.status);
}

const anyOf = (selected: ReadonlySet<string>, values: readonly string[]) =>
  selected.size === 0 || values.some((value) => selected.has(value));

export function matchesSessionFilters(projection: SessionCatalogueProjection, filters: SessionCatalogueFilters): boolean {
  return (
    isStatusAllowed(projection, filters.statuses) &&
    anyOf(filters.categoryIds, projection.categories.map((category) => category.id)) &&
    anyOf(filters.bodyZoneIds, projection.bodyZoneIds) &&
    anyOf(filters.labelIds, projection.labelId === null ? [] : [projection.labelId]) &&
    (filters.formats.size === 0 || filters.formats.has(projection.format)) &&
    // D-723 : Spécialité, Format et Matériel du catalogue des Séances — OU dans la dimension, ET entre les dimensions.
    anyOf(filters.specialtyIds ?? NO_VALUE, projection.specialtyIds ?? []) &&
    matchesMovementFormats(projection, filters.movementFormats, filters.onlyMovementFormats) &&
    anyOf(filters.equipmentIds ?? NO_VALUE, projection.equipmentIds ?? [])
  );
}

const NO_VALUE: ReadonlySet<string> = new Set();

/**
 * Format des mouvements de la Séance (recette du 26/12/2026, filtre par routine de l'Agenda ; repris pour le catalogue des Séances,
 * arbitrage D du 27/12/2026) : au moins un mouvement joué dans l'un des formats choisis. Aucun format choisi : retenue.
 * D-731 (Hermann, 31/12/2026), option « Uniquement ces formats » (`only`) : en plus, tous les mouvements de la Séance sont joués dans
 * l'un des formats choisis (formats de la séance ⊆ formats cochés ; Libre = mouvement sans format). « Libre seul → séances 100 % libres ;
 * Tabata + Libre → séances faites de Tabata et/ou de libre uniquement. » Séance sans mouvement : aucun format, jamais retenue (comme
 * sans l'option).
 */
export function matchesMovementFormats(
  projection: SessionCatalogueProjection,
  formats: ReadonlySet<CatalogueMovementFormat> | undefined,
  only = false,
): boolean {
  if (formats === undefined || formats.size === 0) return true;
  const movements = projection.movements ?? [];
  const inFormats = (movement: (typeof movements)[number]) => formats.has(movement.format);
  return movements.some(inFormats) && (!only || movements.every(inFormats));
}

/** Clé d'une valeur de classification (Spécialité, Famille gestuelle) : catalogue et identifiant. */
export function classificationKey(value: { readonly catalogueId: string; readonly id: string }): string {
  return `${value.catalogueId}\u0000${value.id}`;
}

/**
 * Spécialités (identifiants des 18, 27/12/2026) et Familles gestuelles (clés `classificationKey`) d'un Mouvement importé ; absent :
 * Mouvement personnel. [Spécialités en clés `classificationKey` — remplacé le 27/12/2026.]
 */
export type MovementClassificationKeys = { readonly specialties: ReadonlySet<string>; readonly gesturalFamilies: ReadonlySet<string> };

/**
 * Recette du 26/12/2026 (filtre par routine de l'Agenda) : critères propres à cette feuille, sur une Séance — OU entre les valeurs
 * d'une section, ET entre les sections, comme les autres. Aucun critère : la Séance est retenue.
 */
export function matchesRoutineFilterCriteria(
  projection: SessionCatalogueProjection,
  filters: SessionCatalogueFilters,
  classifications: ReadonlyMap<string, MovementClassificationKeys>,
): boolean {
  const movements = projection.movements ?? [];
  const some = (selected: ReadonlySet<string> | undefined, keysOf: (movementKey: string) => ReadonlySet<string> | undefined) =>
    selected === undefined ||
    selected.size === 0 ||
    movements.some((movement) => [...(keysOf(movement.key) ?? [])].some((key) => selected.has(key)));
  return (
    matchesMovementFormats(projection, filters.movementFormats, filters.onlyMovementFormats) &&
    some(filters.specialties, (key) => classifications.get(key)?.specialties) &&
    some(filters.gesturalFamilies, (key) => classifications.get(key)?.gesturalFamilies) &&
    (filters.equipment === undefined || filters.equipment.size === 0 || (projection.equipmentNames ?? []).some((name) => filters.equipment!.has(name)))
  );
}

/**
 * Filtres qui changent réellement la liste : « Uniquement ces formats » sans format coché est retiré (aucun effet, D-731). Sert de clé au
 * fondu de la liste : basculer l'interrupteur sans effet ne refait pas disparaître puis réapparaître la liste (Hermann, 31/12/2026 :
 * « Au changement de statut de l'interrupteur la liste du fond d'écran disparaît et réapparaît »).
 */
export function effectiveSessionFilters(filters: SessionCatalogueFilters): SessionCatalogueFilters {
  if (filters.onlyMovementFormats !== true || (filters.movementFormats?.size ?? 0) > 0) return filters;
  const { onlyMovementFormats: _ignored, ...rest } = filters;
  return rest;
}
