import { normalizeSearchText } from "@/domain/activities/movementSuggestion";
import { FORMAT_MODEL_KEYS, type FormatModelKey } from "@/domain/sessions/formatModels";

import { countActiveSessionFilters, EMPTY_SESSION_FILTERS, matchesSessionFilters, type SessionCatalogueFilters } from "./sessionCatalogueFilters";
import type { SessionCatalogueProjection } from "./sessionCatalogueProjection";
import { matchesView, type SessionCatalogueView } from "./sessionCatalogueView";

/**
 * PRE-9 CAT.1 (spécification « Zones de contexte des Catalogues » du 30/10/2026 §2, §4, §5 ;
 * CE-CAT-CTX-01) — liste et nombres de la zone de contexte du Catalogue des Séances. Module pur :
 * la liste affichée, les nombres « Un exercice N | Plusieurs N » et « N résultats » sortent de la
 * même dérivation.
 *
 * - Recherche : nom de la Séance, sans casse ni diacritiques (normalisation R02 déjà utilisée par
 *   les Mouvements), sous-chaîne. Elle se cumule aux filtres et à la vue.
 * - Chaque `N` de vue = Séances de cette vue dans la collection courante, APRÈS recherche et filtres
 *   du panneau (avant le choix de la vue, sinon la vue non choisie vaudrait toujours 0).
 * - « N résultats » = Séances réellement affichées (recherche + filtres + vue).
 */

/**
 * Recette iPhone CAT.1 du 30/10/2026 (Hermann : « Séance : recherche sur le nom de la séance et sur
 * le nom des exercices de la séance ») : sous-chaîne, sans casse ni accents, sur le nom de la Séance
 * ou celui de l'un de ses Exercices (lignes de l'arbre de la carte, toute profondeur).
 */
export function matchesSessionQuery(projection: SessionCatalogueProjection, query: string): boolean {
  const needle = normalizeSearchText(query);
  if (needle.length === 0) return true;
  if (normalizeSearchText(projection.name).includes(needle)) return true;
  return projection.tree.some((line) => line.kind === "EXERCISE" && normalizeSearchText(line.name).includes(needle));
}

/**
 * Étiquettes du catalogue des séances (Hermann, 24/12/2026) : un nombre de mouvements distincts et un format, combinables. Remplacent la
 * bascule « Un exercice | Plusieurs », conservée par la sélection de la Planification.
 */
export type SessionSizeChip = "FEW" | "MANY";
export type SessionChips = { readonly size: SessionSizeChip | null; readonly format: FormatModelKey | null };
export const NO_SESSION_CHIPS: SessionChips = { size: null, format: null };

/** « 1-2 mouv. » / « 3+ mouv. » ; une séance sans mouvement n'est dans aucun des deux. */
function matchesSize(session: SessionCatalogueProjection, size: SessionSizeChip): boolean {
  const count = session.movements?.length ?? session.movementNames.length;
  return size === "FEW" ? count === 1 || count === 2 : count >= 3;
}

const hasFormat = (session: SessionCatalogueProjection, format: FormatModelKey) => session.movements?.some((movement) => movement.format === format) === true;

const matchesChips = (session: SessionCatalogueProjection, { size, format }: SessionChips) =>
  (size === null || matchesSize(session, size)) && (format === null || hasFormat(session, format));

export type SessionCatalogueContext = {
  /** Séances après recherche et filtres, avant les étiquettes : nombre de « Toutes ». */
  readonly all: number;
  /** Formats des séances du catalogue ayant le statut affiché, dans l'ordre des Formats, et celui de l'étiquette active. */
  readonly formats: readonly FormatModelKey[];
  readonly visible: readonly SessionCatalogueProjection[];
  readonly singleCount: number;
  readonly multipleCount: number;
};

export function sessionCatalogueContext(
  sessions: readonly SessionCatalogueProjection[],
  criteria: { readonly query: string; readonly filters: SessionCatalogueFilters; readonly view: SessionCatalogueView | null; readonly chips?: SessionChips },
): SessionCatalogueContext {
  const base = sessions.filter(
    (session) => matchesSessionFilters(session, criteria.filters) && matchesSessionQuery(session, criteria.query),
  );
  const chips = criteria.chips ?? NO_SESSION_CHIPS;
  const shownStatus = sessions.filter((session) => matchesSessionFilters(session, { ...EMPTY_SESSION_FILTERS, statuses: criteria.filters.statuses }));
  return {
    all: base.length,
    formats: FORMAT_MODEL_KEYS.filter((format) => format === chips.format || shownStatus.some((session) => hasFormat(session, format))),
    visible: base.filter((session) => matchesView(session, criteria.view) && matchesChips(session, chips)),
    singleCount: base.filter((session) => matchesView(session, "SINGLE")).length,
    multipleCount: base.filter((session) => matchesView(session, "MULTIPLE")).length,
  };
}

/** État filtré ou archivé (§5) : au moins un critère du panneau Filtre, Statut Archivées compris. */
export function isSessionCatalogueFiltered(filters: SessionCatalogueFilters): boolean {
  return countActiveSessionFilters(filters) > 0;
}

/**
 * D-723 (DSF carte § 2 et § 3 ; demande de Hermann du 27/12/2026) — dimensions des pastilles du catalogue des Séances, dans leur ordre :
 * Spécialité, Catégorie, Zones, Format, Matériel. Le Statut (Actives / Archivées) reste dans la feuille globale.
 */
export type SessionDimension = "specialties" | "categories" | "bodyZones" | "formats" | "equipment";
export const SESSION_DIMENSIONS: readonly SessionDimension[] = ["specialties", "categories", "bodyZones", "formats", "equipment"];

const SESSION_DIMENSION_FIELD = {
  specialties: "specialtyIds",
  categories: "categoryIds",
  bodyZones: "bodyZoneIds",
  formats: "movementFormats",
  equipment: "equipmentIds",
} as const satisfies Readonly<Record<SessionDimension, keyof SessionCatalogueFilters>>;

const NO_SELECTION: ReadonlySet<string> = new Set();

/** Valeurs choisies d'une dimension. */
export function sessionDimensionSelection(filters: SessionCatalogueFilters, dimension: SessionDimension): ReadonlySet<string> {
  return (filters[SESSION_DIMENSION_FIELD[dimension]] as ReadonlySet<string> | undefined) ?? NO_SELECTION;
}

/** Filtres avec la sélection d'une dimension remplacée (vide : dimension effacée — croix, « Effacer (N) »). */
export function withSessionDimension(filters: SessionCatalogueFilters, dimension: SessionDimension, selection: ReadonlySet<string>): SessionCatalogueFilters {
  const next = { ...filters, [SESSION_DIMENSION_FIELD[dimension]]: selection };
  // D-731 : « tout décocher désactive l'option » (croix, « Effacer (N) », dernière puce décochée).
  return dimension === "formats" && selection.size === 0 ? withOnlyMovementFormats(next, false) : next;
}

/**
 * D-731 (Hermann, 31/12/2026) — option « Uniquement ces formats », partagée par le menu Format, la feuille Filtres, l'onglet Routines et
 * le filtre par routine (Agenda, Historique). Recette du 31/12/2026 (Hermann : « afficher l'interrupteur par défaut (non actif) ») :
 * activable même sans format coché ; elle n'agit qu'avec au moins un format coché (`isOnlyMovementFormats`). [« activable seulement avec
 * au moins un format coché (« La ligne n'apparaît que si au moins un format est coché ») » — remplacé le 31/12/2026.]
 */
export function withOnlyMovementFormats(filters: SessionCatalogueFilters, only: boolean): SessionCatalogueFilters {
  const { onlyMovementFormats: _previous, ...rest } = filters;
  return only ? { ...rest, onlyMovementFormats: true } : rest;
}

/** Position de l'interrupteur « Uniquement ces formats » (activé, avec ou sans format coché). */
export function isOnlyMovementFormatsOn(filters: SessionCatalogueFilters): boolean {
  return filters.onlyMovementFormats === true;
}

/** Option « Uniquement ces formats » en vigueur : activée, avec au moins un format coché. */
export function isOnlyMovementFormats(filters: SessionCatalogueFilters): boolean {
  return filters.onlyMovementFormats === true && (filters.movementFormats?.size ?? 0) > 0;
}

/**
 * Filtres du compteur de la puce `id` d'une dimension (`withSelection` : sélection de la dimension remplacée). Hors Format, et Format
 * interrupteur désactivé : D-723, la puce seule (« les options cochées de sa propre dimension sont ignorées »), sans l'option.
 * Recette du 31/12/2026 (Hermann : « les chiffres des pastilles doivent refléter l'activation ou pas de l'interrupteur ») : Format,
 * interrupteur activé — éléments qui resteraient si l'on cochait cette puce en plus des formats cochés, avec l'option (formats ⊆ cochés ∪
 * {cette puce}). [« compteurs des puces inchangés » par l'option — remplacé le 31/12/2026.]
 */
export function optionCountFilters(
  filters: SessionCatalogueFilters,
  dimension: string,
  id: string,
  selection: ReadonlySet<string>,
  withSelection: (filters: SessionCatalogueFilters, selection: ReadonlySet<string>) => SessionCatalogueFilters,
): SessionCatalogueFilters {
  if (dimension !== "formats") return withSelection(filters, new Set([id]));
  if (isOnlyMovementFormatsOn(filters)) return withOnlyMovementFormats(withSelection(filters, new Set([...selection, id])), true);
  return withOnlyMovementFormats(withSelection(filters, new Set([id])), false);
}

/** Séances de la liste : Statut, filtres et recherche (même dérivation que `sessionCatalogueContext`, sans étiquettes). */
export function sessionResultCount(sessions: readonly SessionCatalogueProjection[], query: string, filters: SessionCatalogueFilters): number {
  return sessions.filter((session) => matchesSessionFilters(session, filters) && matchesSessionQuery(session, query)).length;
}

/**
 * D-723 § 3 (« Les chiffres des puces comptent des séances ») — comptage par facettes (Hermann, 27/12/2026, à la question « Faut-il
 * que chaque pastille affiche toujours ses propres séances […] dans toutes les familles des trois catalogues ? » : « oui ») : chiffre
 * de chaque option, cochée ou non = Séances qui portent cette option, la recherche, le Statut et les filtres des AUTRES dimensions
 * appliqués ; les options cochées de sa propre dimension sont ignorées. 0 : option grisée. Le total « N séances correspondantes » reste
 * le vrai résultat (`sessionResultCount`). [« options déjà choisies de sa dimension plus celle-ci (union, OU dans la dimension) » —
 * remplacé le 27/12/2026 ; « Option déjà choisie : sa "Contribution propre" » (point 8 du 27/12/2026) — remplacé le 27/12/2026 par la
 * même règle pour toutes les options ; « option déjà choisie : total courant » — remplacé le 27/12/2026.]
 */
export function sessionOptionCounts(
  sessions: readonly SessionCatalogueProjection[],
  query: string,
  filters: SessionCatalogueFilters,
  dimension: SessionDimension,
  optionIds: readonly string[],
): ReadonlyMap<string, number> {
  const searched = sessions.filter((session) => matchesSessionQuery(session, query));
  return new Map(
    optionIds.map((id) => {
      const own = optionCountFilters(filters, dimension, id, sessionDimensionSelection(filters, dimension), (next, selection) => withSessionDimension(next, dimension, selection));
      return [id, searched.filter((session) => matchesSessionFilters(session, own)).length] as const;
    }),
  );
}
