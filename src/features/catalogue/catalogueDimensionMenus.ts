import { groupBodyZones, groupEquipment, SPECIALTY_GROUPS, type DimensionGroup } from "@/domain/catalogue/dimensionReferentials";
import { FORMAT_MODEL_KEYS } from "@/domain/sessions/formatModels";
import {
  gesturalFamilyGroups,
  movementDimensionSelection,
  movementOptionCounts,
  type MovementCatalogueFilters,
  type MovementDimension,
  type MovementDimensionData,
} from "@/features/activities/movementCatalogueView";
import type { MovementCatalogueEntry } from "@/features/activities/MovementCatalogueService";
import { specialtyFamilyColorsOfGroup } from "@/domain/catalogue/specialtyFamilyColors";
import { catalogueFormatColor } from "@/features/sessions/catalogueFormatColors";
import {
  isOnlyMovementFormats,
  sessionDimensionSelection,
  sessionOptionCounts,
  withOnlyMovementFormats,
  type SessionDimension,
} from "@/features/sessions/sessionCatalogueContext";
import type { SessionCatalogueFilters } from "@/features/sessions/sessionCatalogueFilters";
import { movementFormatLabel, type CatalogueMovementFormat, type SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import type { DimensionMenuGroup, DimensionPillSpec, OnlyFormatsPillTexts } from "@/shared/ui/CatalogueDimensionFilters";
import { dimensionPillLabel, formatPillLabel } from "@/shared/ui/CatalogueDimensionFilters";

/**
 * D-722 / D-723 (DSF « Filtres des catalogues en pastilles » § 2 et § 3, DSF carte § 3 ; demande de Hermann du 27/12/2026) — contenu
 * des pastilles et des menus ancrés, dérivé des filtres existants (`movementCatalogueView`, `sessionCatalogueFilters`) : aucune
 * seconde logique de filtrage. Groupes et options dans l'ordre des référentiels.
 */

type Named = { readonly id: string; readonly name: string };

/** Référentiels des menus : catégories et zones lues par l'écran (ordre du référentiel). */
export type DimensionReferentials = {
  readonly categories: readonly Named[];
  readonly bodyZones: readonly Named[];
  /**
   * Matériel du référentiel (actif) : les matériels créés par l'utilisateur sont proposés après les 4 familles, sans titre (liste de
   * Hermann du 27/12/2026 : « Les matériels créés par l'utilisateur sont conservés, en fin de liste et hors famille, comme les zones »).
   */
  readonly equipment?: readonly Named[];
};

const flatGroup = (values: readonly Named[]): DimensionGroup[] =>
  values.length === 0 ? [] : [{ id: "all", label: "", values: values.map((value) => ({ id: value.id, label: value.name })) }];

/** Format : liste plate, les 11 formats puis Libre (arbitrage D). */
export const CATALOGUE_FORMATS: readonly CatalogueMovementFormat[] = [...FORMAT_MODEL_KEYS, "FREE"];
const FORMAT_GROUP: DimensionGroup = {
  id: "all",
  label: "",
  values: CATALOGUE_FORMATS.map((format) => ({ id: format, label: movementFormatLabel(format) })),
};

function movementGroups(
  dimension: MovementDimension,
  referentials: DimensionReferentials,
  entries: readonly MovementCatalogueEntry[],
  filters: MovementCatalogueFilters,
  data: MovementDimensionData,
): readonly DimensionGroup[] {
  switch (dimension) {
    case "categories":
      return flatGroup(referentials.categories);
    case "bodyZones":
      return groupBodyZones(referentials.bodyZones);
    case "gesturalFamilies": {
      // Arbitrage E : sous chaque zone choisie, les familles des mouvements qui portent cette zone (titre du groupe = la zone).
      const zoneNames = new Map(referentials.bodyZones.map((zone) => [zone.id, zone.name]));
      return gesturalFamilyGroups(entries, filters, data, referentials.bodyZones.map((zone) => zone.id)).map((group) => ({
        id: group.zoneId,
        label: zoneNames.get(group.zoneId) ?? "",
        values: group.families.map((family) => ({ id: family.key, label: family.label })),
      }));
    }
    case "specialties":
      return SPECIALTY_GROUPS;
    case "equipment":
      return groupEquipment(referentials.equipment ?? []);
  }
}

function sessionGroups(dimension: SessionDimension, referentials: DimensionReferentials): readonly DimensionGroup[] {
  switch (dimension) {
    case "specialties":
      return SPECIALTY_GROUPS;
    case "categories":
      return flatGroup(referentials.categories);
    case "bodyZones":
      return groupBodyZones(referentials.bodyZones);
    case "formats":
      return [FORMAT_GROUP];
    case "equipment":
      return groupEquipment(referentials.equipment ?? []);
  }
}

/**
 * D-725 (Hermann, 29/12/2026 : onglet Routines « comme le catalogue des Séances ») : groupes d'une dimension du catalogue des Séances,
 * pour les menus de l'onglet Routines (mêmes valeurs, chiffres en routines).
 */
export function sessionDimensionGroups(dimension: SessionDimension, referentials: DimensionReferentials): readonly DimensionGroup[] {
  return sessionGroups(dimension, referentials);
}

/** Libellés des options choisies, dans l'ordre des groupes (première option de la pastille). */
function selectedLabels(groups: readonly DimensionGroup[], selection: ReadonlySet<string>): readonly string[] {
  // Une famille gestuelle présente sous deux zones n'est comptée qu'une fois.
  return [...new Set(groups.flatMap((group) => group.values.filter((value) => selection.has(value.id)).map((value) => value.label)))];
}

const pill = (key: string, label: string, groups: readonly DimensionGroup[], selection: ReadonlySet<string>, clearLabel: string): DimensionPillSpec => ({
  key,
  label,
  activeLabel: dimensionPillLabel(selectedLabels(groups, selection)),
  clearLabel,
});

export type DimensionTexts = {
  readonly labels: Readonly<Record<MovementDimension | SessionDimension, string>>;
  readonly clearPill: (label: string) => string;
  /** D-731 : pastille Format, option « Uniquement ces formats » active ; absent : libellé d'avant. */
  readonly onlyFormats?: OnlyFormatsPillTexts;
};

/**
 * Pastilles des Mouvements : Spécialité, Catégorie, Zones, Famille gestuelle (seulement si une zone est choisie), Matériel. Hermann,
 * 27/12/2026 : « ordre des pastilles : mouvements : spécialités, catégories, zones, matériel » ; Famille gestuelle, non citée, reste
 * juste après Zones. [Catégorie, Zones, (Famille gestuelle), Spécialité, Matériel — remplacé.] Pastilles avec filtre ensuite placées en
 * tête par la rangée (`orderedPillKeys`).
 */
export function movementDimensionPills(
  referentials: DimensionReferentials,
  entries: readonly MovementCatalogueEntry[],
  filters: MovementCatalogueFilters,
  data: MovementDimensionData,
  texts: DimensionTexts,
): readonly DimensionPillSpec[] {
  const dimensions: MovementDimension[] = ["specialties", "categories", "bodyZones", ...(filters.bodyZoneIds.size > 0 ? (["gesturalFamilies"] as const) : []), "equipment"];
  return dimensions.map((dimension) =>
    pill(
      dimension,
      texts.labels[dimension],
      movementGroups(dimension, referentials, entries, filters, data),
      movementDimensionSelection(filters, dimension),
      texts.clearPill(texts.labels[dimension]),
    ),
  );
}

/** Menu d'une dimension des Mouvements : groupes, puces « Nom · N ». */
export function movementDimensionMenu(
  dimension: MovementDimension,
  referentials: DimensionReferentials,
  entries: readonly MovementCatalogueEntry[],
  query: string,
  filters: MovementCatalogueFilters,
  data: MovementDimensionData,
): readonly DimensionMenuGroup[] {
  const groups = movementGroups(dimension, referentials, entries, filters, data);
  const counts = movementOptionCounts(entries, query, filters, data, dimension, [...new Set(groups.flatMap((group) => group.values.map((value) => value.id)))]);
  // D-732 étendue (Hermann, 31/12/2026, « Oui ») : pastille de la famille devant les titres du menu Spécialité des Mouvements.
  return groups.map((group) => ({
    id: group.id,
    label: group.label,
    ...familyDot(dimension, group.id),
    options: group.values.map((value) => ({ id: value.id, label: value.label, count: counts.get(value.id) ?? 0 })),
  }));
}

/**
 * Pastilles des Séances : Format, Spécialité, Catégorie, Zones, Matériel. Hermann, 27/12/2026 : « ordre des pastilles : séances :
 * format, spécialités, catégories, zones, matériel ». [Spécialité, Catégorie, Zones, Format, Matériel — remplacé.]
 */
export function sessionDimensionPills(referentials: DimensionReferentials, filters: SessionCatalogueFilters, texts: DimensionTexts): readonly DimensionPillSpec[] {
  const dimensions: readonly SessionDimension[] = ["formats", "specialties", "categories", "bodyZones", "equipment"];
  return dimensions.map((dimension) => {
    const spec = pill(dimension, texts.labels[dimension], sessionGroups(dimension, referentials), sessionDimensionSelection(filters, dimension), texts.clearPill(texts.labels[dimension]));
    // D-731 : « <format> seul » / « N formats seuls » quand l'option « Uniquement ces formats » est active.
    if (dimension !== "formats" || !isOnlyMovementFormats(filters)) return spec;
    return { ...spec, activeLabel: formatPillLabel(selectedLabels(sessionGroups(dimension, referentials), sessionDimensionSelection(filters, dimension)), true, texts.onlyFormats) };
  });
}

/** D-732 (Hermann, 31/12/2026) : dimension Spécialité — pastille ronde de la couleur de la famille devant son titre. */
export function familyDot(dimension: string, groupId: string): { readonly dot?: string } {
  const family = dimension === "specialties" ? specialtyFamilyColorsOfGroup(groupId) : null;
  return family === null ? {} : { dot: family.text };
}

/** Menu d'une dimension des Séances : puces « Nom · N » ; Format : texte de la couleur du format (arbitrage D). */
export function sessionDimensionMenu(
  dimension: SessionDimension,
  referentials: DimensionReferentials,
  sessions: readonly SessionCatalogueProjection[],
  query: string,
  filters: SessionCatalogueFilters,
): readonly DimensionMenuGroup[] {
  const groups = sessionGroups(dimension, referentials);
  const counts = sessionOptionCounts(sessions, query, filters, dimension, groups.flatMap((group) => group.values.map((value) => value.id)));
  return groups.map((group) => ({
    id: group.id,
    label: group.label,
    ...familyDot(dimension, group.id),
    options: group.values.map((value) => ({
      id: value.id,
      label: value.label,
      count: counts.get(value.id) ?? 0,
      ...(dimension === "formats" ? { color: catalogueFormatColor(value.id as CatalogueMovementFormat) } : {}),
    })),
  }));
}

/** Sélection après un appui sur une option (OU dans la dimension) ; option à 0 non choisie : sans effet. */
export function toggledSelection(selection: ReadonlySet<string>, id: string, count: number | null): ReadonlySet<string> {
  if (selection.has(id)) {
    const next = new Set(selection);
    next.delete(id);
    return next;
  }
  if (count === 0) return selection;
  return new Set([...selection, id]);
}

/**
 * Filtre par routine de l'Agenda et de l'Historique — Hermann, 28/12/2026 : « Appliquer les deux lignes de recherche / tri et des filtres
 * du catalogue des séances à la place de la ligne de recherche et de filtre actuelle ». Pastilles du catalogue des Séances (Format,
 * Spécialité, Catégorie, Zones, Matériel), portées par les critères que la feuille savait déjà filtrer : Format des mouvements
 * (`movementFormats`), Spécialités des mouvements (`specialties`, les 18), Catégories, Zones, Matériel par nom (`equipment`).
 * Hermann, 28/12/2026 (« Les filtres Programmes et Familles gestuelles n'ont pas de pastille dans « Filtrer par routine », ils passent par
 * le bouton rond. On ajoute une pastille Programmes ? » — « oui une pastille Programme ») : pastille Programmes (`programs`), même critère
 * que la section « Programmes » de la feuille globale (`programIds`, programmes proposés par l'appelant), placée en tête de rangée — le
 * filtre propre à cette feuille ; absente sans programme, comme Matériel sans valeur. Familles gestuelles reste dans la feuille globale
 * (bouton rond), sans pastille. [Programmes et Familles gestuelles sans pastille, dans la feuille globale seulement — remplacé le
 * 28/12/2026 pour Programmes.]
 */
export type RoutineDimension = "programs" | "formats" | "specialties" | "categories" | "bodyZones" | "equipment";
export const ROUTINE_DIMENSIONS: readonly RoutineDimension[] = ["programs", "formats", "specialties", "categories", "bodyZones", "equipment"];

/** Programme proposé par la feuille du filtre par routine (programmes non terminés de l'appelant). */
export type RoutineFilterProgram = { readonly id: string; readonly name: string };

const ROUTINE_DIMENSION_FIELD = {
  programs: "programIds",
  formats: "movementFormats",
  specialties: "specialties",
  categories: "categoryIds",
  bodyZones: "bodyZoneIds",
  equipment: "equipment",
} as const satisfies Readonly<Record<RoutineDimension, keyof SessionCatalogueFilters>>;

const NO_ROUTINE_SELECTION: ReadonlySet<string> = new Set();

/** Valeurs choisies d'une dimension du filtre par routine. */
export function routineDimensionSelection(filters: SessionCatalogueFilters, dimension: RoutineDimension): ReadonlySet<string> {
  return (filters[ROUTINE_DIMENSION_FIELD[dimension]] as ReadonlySet<string> | undefined) ?? NO_ROUTINE_SELECTION;
}

/** Filtres avec la sélection d'une dimension remplacée (vide : dimension effacée). */
export function withRoutineDimension(filters: SessionCatalogueFilters, dimension: RoutineDimension, selection: ReadonlySet<string>): SessionCatalogueFilters {
  const next = { ...filters, [ROUTINE_DIMENSION_FIELD[dimension]]: selection };
  // D-731 étendue (Hermann, 31/12/2026 : « Cet interrupteur doit exister dans les autres filtres de format (routine, agenda,
  // historique) ») : tout décocher désactive « Uniquement ces formats », comme au catalogue des Séances.
  return dimension === "formats" && selection.size === 0 ? withOnlyMovementFormats(next, false) : next;
}

/**
 * Groupes d'une dimension : ceux du catalogue des Séances ; Matériel : les noms proposés par la feuille du filtre par routine ;
 * Programmes : liste plate des programmes de la section « Programmes » de la feuille globale, dans son ordre, sans groupe.
 */
export function routineDimensionGroups(
  dimension: RoutineDimension,
  referentials: DimensionReferentials,
  equipmentNames: readonly string[],
  programs: readonly RoutineFilterProgram[] = [],
): readonly DimensionGroup[] {
  if (dimension === "equipment") return flatGroup(equipmentNames.map((name) => ({ id: name, name })));
  if (dimension === "programs") return flatGroup(programs);
  return sessionGroups(dimension, referentials);
}

/**
 * Pastilles du filtre par routine : Programmes en tête (28/12/2026), puis l'ordre du catalogue des Séances ; Matériel absent sans valeur
 * (comme sa section), Programmes absent sans programme (comme sa section). Libellé de Programmes : `programs.label`, titre de la section
 * de la feuille globale.
 */
export function routineDimensionPills(
  referentials: DimensionReferentials,
  equipmentNames: readonly string[],
  filters: SessionCatalogueFilters,
  texts: DimensionTexts,
  programs: { readonly values: readonly RoutineFilterProgram[]; readonly label: string } = { values: [], label: "" },
): readonly DimensionPillSpec[] {
  return ROUTINE_DIMENSIONS.filter(
    (dimension) => (dimension !== "equipment" || equipmentNames.length > 0) && (dimension !== "programs" || programs.values.length > 0),
  ).map((dimension) => {
    const label = dimension === "programs" ? programs.label : texts.labels[dimension];
    const groups = routineDimensionGroups(dimension, referentials, equipmentNames, programs.values);
    const spec = pill(dimension, label, groups, routineDimensionSelection(filters, dimension), texts.clearPill(label));
    // D-731 étendue : « <format> seul » / « N formats seuls » quand l'option « Uniquement ces formats » est active.
    if (dimension !== "formats" || !isOnlyMovementFormats(filters)) return spec;
    return { ...spec, activeLabel: formatPillLabel(selectedLabels(groups, routineDimensionSelection(filters, dimension)), true, texts.onlyFormats) };
  });
}

/** Menu d'une dimension du filtre par routine : puces « Nom · N » (N : routines, `counts`) ; Format : couleur du format. */
export function routineDimensionMenu(groups: readonly DimensionGroup[], dimension: RoutineDimension, counts: ReadonlyMap<string, number>): readonly DimensionMenuGroup[] {
  // D-732 étendue (Hermann, 31/12/2026, « Oui ») : pastille de la famille devant les titres Spécialité du filtre par routine
  // (Agenda, Historique).
  return groups.map((group) => ({
    id: group.id,
    label: group.label,
    ...familyDot(dimension, group.id),
    options: group.values.map((value) => ({
      id: value.id,
      label: value.label,
      count: counts.get(value.id) ?? 0,
      ...(dimension === "formats" ? { color: catalogueFormatColor(value.id as CatalogueMovementFormat) } : {}),
    })),
  }));
}
