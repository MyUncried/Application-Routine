import { useEffect, useState, type ReactNode } from "react";
import { View } from "react-native";

import { listAssignableBodyZones, type BodyZone } from "@/domain/body-zones/BodyZone";
import type { Category } from "@/domain/categories/Category";
import { useReferentialService } from "@/features/reference-data/ReferentialServiceContext";
import { strings } from "@/shared/i18n";

import { EQUIPMENT_GROUPS, EQUIPMENT_SLOTS, groupBodyZones, SPECIALTIES, SPECIALTY_GROUPS, type DimensionValue } from "@/domain/catalogue/dimensionReferentials";
import { BODY_ZONE_BANDS, EQUIPMENT_FAMILY_BANDS, SPECIALTY_FAMILY_BANDS } from "@/features/catalogue/catalogueDimensionBands";
import { filtersWindowGroups, FiltersWindowBandSection, type FiltersWindowExpandedBand } from "@/features/catalogue/FiltersWindowBands";
import { countLabel } from "@/shared/ui/catalogueContext";
import { FilterResultButton } from "@/shared/ui/CatalogueDimensionFilters";
import { spacing } from "@/shared/ui/tokens";

import { FilterChip, FilterSectionToggle, FilterSectionValues, FilterSheetCountFooter, FilterSheetFrame, ResetFiltersButton, filterSheetStyles } from "./FilterSheetPrimitives";

import {
  EMPTY_MOVEMENT_FILTERS,
  type MovementCatalogueFilters,
  type MovementPresenceFilter,
  type MovementStatusFilter,
} from "./movementCatalogueView";

/**
 * PRE-8 (story B.7, Figma `10462:23370`) — feuille des filtres du Catalogue des Mouvements :
 * Statut, Niveaux, Utilisation, Catégories, Zones corporelles. Choix multiples dans chaque
 * groupe ; validation explicite par ✓ (ch06, « filtres = validation explicite »), ✕ ferme sans
 * rien appliquer, « Réinitialiser » vide le brouillon (comportement par défaut : Actifs).
 * Catégories et Zones : référentiels actifs, dans leur ordre. Aucune écriture : état d'interface,
 * conservé pendant la session par l'écran du Catalogue.
 *
 * Recette A/B du 27/10 :
 * - D07 : Zones corporelles = valeurs PROPOSÉES par le référentiel (`listAssignableBodyZones`, même
 *   règle que le sélecteur de la fiche), jamais une liste statique ; une Zone retirée n'est plus
 *   proposée (les Mouvements qui la portent la gardent) ;
 * - D06 : « Réinitialiser » selon `Action — Réinitialiser les filtres` (`10460:23176`) : 150 × 32,
 *   rayon 16, bordure bleue 1, icône 28 à gauche ;
 * - D05 : `onApply` transmet aussi les libellés des critères choisis (résumé de la commande).
 *
 * PRE-8 (epic E, E.6) : cadre, pastilles et « Réinitialiser » mutualisés avec le panneau des Séances
 * (`FilterSheetPrimitives`), à l'identique ; les critères et leurs règles restent propres aux Mouvements.
 *
 * Recette iPhone CAT.1 du 30/10/2026 (Hermann, cat-resultats : « il manque les chevrons aux titres de
 * section ») : sections repliables au patron des Séances (titre = bouton, chevron accolé,
 * `FilterSectionToggle`). À l'ouverture, toutes les sections sont dépliées, comme dans Figma
 * (`10462:23370`, aucune règle d'ouverture partielle décidée pour les Mouvements). « Réinitialiser »
 * est fixé en pied, hors défilement, comme dans Figma (`10460:23176` sous la « Zone défilable ») et
 * dans la feuille des Séances : il reste atteignable quelle que soit la longueur des sections.
 */

/**
 * D-722 § 5 (DSF « Filtres des catalogues en pastilles », demande de Hermann du 27/12/2026) : dans le catalogue des Mouvements
 * (`catalogue`), la feuille porte aussi Spécialité et Matériel (une section par famille, puces à plat dans l'ordre du référentiel) et
 * un pied fixe « N mouvements correspondants » à gauche (même total que la liste), « Réinitialiser » à droite. Même état que les
 * pastilles (brouillon pris des filtres de l'écran). Hors du catalogue (Format) : feuille inchangée.
 */
type MovementFilterSection = "STATUS" | "LEVELS" | "USAGE" | "CATEGORIES" | "BODY_ZONES" | "SPECIALTIES" | "EQUIPMENT";
const ALL_SECTIONS: readonly MovementFilterSection[] = ["STATUS", "LEVELS", "USAGE", "CATEGORIES", "BODY_ZONES", "SPECIALTIES", "EQUIPMENT"];
const tDimensions = strings.screens.catalogueContext.dimensions;

const t = strings.screens.movement.catalogue.filters;

type Draft = {
  statuses: Set<MovementStatusFilter>;
  levels: Set<MovementPresenceFilter>;
  usage: Set<MovementPresenceFilter>;
  categoryIds: Set<string>;
  bodyZoneIds: Set<string>;
  specialtyIds: Set<string>;
  gesturalFamilyKeys: Set<string>;
  equipmentIds: Set<string>;
};

function draftOf(filters: MovementCatalogueFilters): Draft {
  return {
    statuses: new Set(filters.statuses),
    levels: new Set(filters.levels),
    usage: new Set(filters.usage),
    categoryIds: new Set(filters.categoryIds),
    bodyZoneIds: new Set(filters.bodyZoneIds),
    specialtyIds: new Set(filters.specialtyIds ?? []),
    gesturalFamilyKeys: new Set(filters.gesturalFamilyKeys ?? []),
    equipmentIds: new Set(filters.equipmentIds ?? []),
  };
}

function toggled<T>(set: ReadonlySet<T>, value: T): Set<T> {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

export function MovementFilterSheet({
  filters,
  onApply,
  onClose,
  docked,
  native,
  catalogue,
}: {
  /** D-722 : feuille du catalogue des Mouvements — Spécialité, Matériel et pied « N mouvements correspondants » (`countOf`). */
  readonly catalogue?: {
    readonly countOf: (filters: MovementCatalogueFilters) => number;
    /** Liste de Hermann du 27/12/2026 : matériels créés par l'utilisateur, après les 16 emplacements, hors famille. */
    readonly userEquipment?: readonly DimensionValue[];
    /**
     * D-734, compléments § 4 (Hermann, 02/01/2027) : grande fenêtre Filtres du catalogue — titre « Que cherches-tu ? », « Effacer tout »
     * à la place du ✓, Zones / Spécialité / Matériel en bandes illustrées, bouton « Voir les N mouvements » qui applique et ferme, à la
     * place de « N … correspondants » et « Réinitialiser ». Absent : feuille d'avant.
     */
    readonly aligned?: boolean;
  };
  /** Mode catalogue d'un Format (recette du 04/11/2026) : feuille arrêtée sous la zone de contexte, montée et descente lentes. */
  readonly docked?: { readonly top: number };
  /** Demande de Hermann du 04/11/2026 : contenu d'une feuille native iOS (`FilterSheetFrame`, `native`). */
  readonly native?: { readonly onNeededHeight?: (height: number) => void };
  readonly filters: MovementCatalogueFilters;
  readonly onApply: (filters: MovementCatalogueFilters, labels: readonly string[], otherLabels: readonly string[]) => void;
  readonly onClose: () => void;
}) {
  const referentials = useReferentialService();
  const [draft, setDraft] = useState<Draft>(() => draftOf(filters));
  const [categories, setCategories] = useState<readonly Category[]>([]);
  const [bodyZones, setBodyZones] = useState<readonly BodyZone[]>([]);
  const [open, setOpen] = useState<ReadonlySet<MovementFilterSection>>(() => new Set(ALL_SECTIONS));
  const toggleSection = (section: MovementFilterSection) => setOpen((current) => toggled(current, section));
  const group = (section: MovementFilterSection, title: string) => ({
    section,
    title,
    open: open.has(section),
    onToggle: () => toggleSection(section),
  });

  useEffect(() => {
    let cancelled = false;
    referentials.listCategories().then(
      (list) => {
        if (!cancelled) setCategories(list.filter((category) => category.isActive));
      },
      (error: unknown) => console.error("Les catégories n'ont pas pu être chargées.", error),
    );
    referentials.listBodyZones().then(
      (list) => {
        if (!cancelled) setBodyZones(listAssignableBodyZones(list));
      },
      (error: unknown) => console.error("Les zones corporelles n'ont pas pu être chargées.", error),
    );
    return () => {
      cancelled = true;
    };
  }, [referentials]);

  const toggle = <K extends keyof Draft>(key: K, value: Draft[K] extends Set<infer V> ? V : never) =>
    setDraft((current) => ({ ...current, [key]: toggled(current[key] as Set<unknown>, value) }));
  const apply = () => onApply(draft, selectedLabels(draft, categories, bodyZones), selectedLabels(draft, [], bodyZones));
  const reset = () => setDraft(draftOf(EMPTY_MOVEMENT_FILTERS));
  // D-734, compléments § 4 : une seule bande dépliée dans toute la fenêtre, aucune à l'ouverture.
  const aligned = catalogue?.aligned === true;
  const [expandedBand, setExpandedBand] = useState<FiltersWindowExpandedBand>(null);
  const bandSection = (section: MovementFilterSection, title: string, groups: Parameters<typeof filtersWindowGroups>[0], bands: typeof BODY_ZONE_BANDS, selected: ReadonlySet<string>, key: "bodyZoneIds" | "specialtyIds" | "equipmentIds") => (
    <FiltersWindowBandSection
      section={section}
      title={title}
      groups={filtersWindowGroups(groups)}
      bands={bands}
      selected={selected}
      onToggle={(id) => toggle(key, id)}
      expanded={expandedBand}
      onExpand={setExpandedBand}
      testIDPrefix="movement-filter"
    />
  );

  if (aligned && catalogue !== undefined) {
    const userEquipment = catalogue.userEquipment ?? [];
    return (
      <FilterSheetFrame
        title={tDimensions.filtersWindowTitle}
        closeLabel={t.close}
        applyLabel={t.apply}
        onClose={onClose}
        onApply={apply}
        headerAction={{ label: tDimensions.filtersWindowClearAll, onPress: reset }}
        testIDPrefix="movement-filter"
        {...(docked === undefined ? {} : { docked })}
        {...(native === undefined ? {} : { native })}
        footer={
          <View style={{ alignSelf: "stretch", paddingHorizontal: spacing[16] }}>
            <FilterResultButton
              label={countLabel(catalogue.countOf(draft), { one: tDimensions.showMovementsOne, many: tDimensions.showMovementsMany })}
              onPress={apply}
              testID="movement-filter-results"
            />
          </View>
        }
      >
        <FilterGroup {...group("STATUS", t.status)}>
          <Chip label={t.active} selected={draft.statuses.has("ACTIVE")} onPress={() => toggle("statuses", "ACTIVE")} testID="movement-filter-status-active" />
          <Chip label={t.archivedValue} selected={draft.statuses.has("ARCHIVED")} onPress={() => toggle("statuses", "ARCHIVED")} testID="movement-filter-status-archived" />
        </FilterGroup>
        <FilterGroup {...group("LEVELS", t.levels)}>
          <Chip label={t.withLevels} selected={draft.levels.has("WITH")} onPress={() => toggle("levels", "WITH")} testID="movement-filter-levels-with" />
          <Chip label={t.withoutLevel} selected={draft.levels.has("WITHOUT")} onPress={() => toggle("levels", "WITHOUT")} testID="movement-filter-levels-without" />
        </FilterGroup>
        <FilterGroup {...group("USAGE", t.usage)}>
          <Chip label={t.withExercise} selected={draft.usage.has("WITH")} onPress={() => toggle("usage", "WITH")} testID="movement-filter-usage-with" />
          <Chip label={t.withoutExercise} selected={draft.usage.has("WITHOUT")} onPress={() => toggle("usage", "WITHOUT")} testID="movement-filter-usage-without" />
        </FilterGroup>
        <FilterGroup {...group("CATEGORIES", t.categories)}>
          {categories.map((category) => (
            <Chip
              key={category.id}
              label={category.name}
              dotColor={category.color}
              selected={draft.categoryIds.has(category.id)}
              onPress={() => toggle("categoryIds", category.id)}
              testID={`movement-filter-category-${category.id}`}
            />
          ))}
        </FilterGroup>
        {bandSection("BODY_ZONES", t.bodyZones, groupBodyZones(bodyZones), BODY_ZONE_BANDS, draft.bodyZoneIds, "bodyZoneIds")}
        {bandSection("SPECIALTIES", tDimensions.specialties, SPECIALTY_GROUPS, SPECIALTY_FAMILY_BANDS, draft.specialtyIds, "specialtyIds")}
        {bandSection(
          "EQUIPMENT",
          tDimensions.equipment,
          userEquipment.length > 0 ? [...EQUIPMENT_GROUPS, { id: "autres", label: "", values: userEquipment }] : EQUIPMENT_GROUPS,
          EQUIPMENT_FAMILY_BANDS,
          draft.equipmentIds,
          "equipmentIds",
        )}
      </FilterSheetFrame>
    );
  }

  return (
    <FilterSheetFrame
      title={t.title}
      closeLabel={t.close}
      applyLabel={t.apply}
      onClose={onClose}
      onApply={apply}
      testIDPrefix="movement-filter"
      {...(docked === undefined ? {} : { docked })}
      {...(native === undefined ? {} : { native })}
      footer={
        <FilterSheetCountFooter
          countLabel={
            catalogue === undefined ? null : countLabel(catalogue.countOf(draft), { one: tDimensions.movementsMatchingOne, many: tDimensions.movementsMatchingMany })
          }
          reset={<ResetFiltersButton label={t.reset} onPress={reset} testID="movement-filter-reset" />}
          testID="movement-filter-count-footer"
        />
      }
    >
      <FilterGroup {...group("STATUS", t.status)}>
        <Chip label={t.active} selected={draft.statuses.has("ACTIVE")} onPress={() => toggle("statuses", "ACTIVE")} testID="movement-filter-status-active" />
        <Chip label={t.archivedValue} selected={draft.statuses.has("ARCHIVED")} onPress={() => toggle("statuses", "ARCHIVED")} testID="movement-filter-status-archived" />
      </FilterGroup>
      <FilterGroup {...group("LEVELS", t.levels)}>
        <Chip label={t.withLevels} selected={draft.levels.has("WITH")} onPress={() => toggle("levels", "WITH")} testID="movement-filter-levels-with" />
        <Chip label={t.withoutLevel} selected={draft.levels.has("WITHOUT")} onPress={() => toggle("levels", "WITHOUT")} testID="movement-filter-levels-without" />
      </FilterGroup>
      <FilterGroup {...group("USAGE", t.usage)}>
        <Chip label={t.withExercise} selected={draft.usage.has("WITH")} onPress={() => toggle("usage", "WITH")} testID="movement-filter-usage-with" />
        <Chip label={t.withoutExercise} selected={draft.usage.has("WITHOUT")} onPress={() => toggle("usage", "WITHOUT")} testID="movement-filter-usage-without" />
      </FilterGroup>
      <FilterGroup {...group("CATEGORIES", t.categories)}>
        {categories.map((category) => (
          <Chip
            key={category.id}
            label={category.name}
            dotColor={category.color}
            selected={draft.categoryIds.has(category.id)}
            onPress={() => toggle("categoryIds", category.id)}
            testID={`movement-filter-category-${category.id}`}
          />
        ))}
      </FilterGroup>
      <FilterGroup {...group("BODY_ZONES", t.bodyZones)}>
        {bodyZones.map((zone) => (
          <Chip
            key={zone.id}
            label={zone.name}
            selected={draft.bodyZoneIds.has(zone.id)}
            onPress={() => toggle("bodyZoneIds", zone.id)}
            testID={`movement-filter-zone-${zone.id}`}
          />
        ))}
      </FilterGroup>
      {catalogue !== undefined ? (
        <>
          <FilterGroup {...group("SPECIALTIES", tDimensions.specialties)}>
            {SPECIALTIES.map((value) => (
              <Chip
                key={value.id}
                label={value.label}
                selected={draft.specialtyIds.has(value.id)}
                onPress={() => toggle("specialtyIds", value.id)}
                testID={`movement-filter-specialty-${value.id}`}
              />
            ))}
          </FilterGroup>
          <FilterGroup {...group("EQUIPMENT", tDimensions.equipment)}>
            {[...EQUIPMENT_SLOTS, ...(catalogue.userEquipment ?? [])].map((value) => (
              <Chip
                key={value.id}
                label={value.label}
                selected={draft.equipmentIds.has(value.id)}
                onPress={() => toggle("equipmentIds", value.id)}
                testID={`movement-filter-equipment-${value.id}`}
              />
            ))}
          </FilterGroup>
        </>
      ) : null}
    </FilterSheetFrame>
  );
}

/** D05 : libellés des valeurs choisies, dans l'ordre des groupes de la feuille. */
export function selectedLabels(
  draft: MovementCatalogueFilters,
  categories: readonly Category[],
  bodyZones: readonly BodyZone[],
): readonly string[] {
  const labels: string[] = [];
  if (draft.statuses.has("ACTIVE")) labels.push(t.active);
  if (draft.statuses.has("ARCHIVED")) labels.push(t.archivedValue);
  if (draft.levels.has("WITH")) labels.push(t.withLevels);
  if (draft.levels.has("WITHOUT")) labels.push(t.withoutLevel);
  if (draft.usage.has("WITH")) labels.push(t.withExercise);
  if (draft.usage.has("WITHOUT")) labels.push(t.withoutExercise);
  for (const category of categories) if (draft.categoryIds.has(category.id)) labels.push(category.name);
  for (const zone of bodyZones) if (draft.bodyZoneIds.has(zone.id)) labels.push(zone.name);
  return labels;
}

function FilterGroup({
  section,
  title,
  open,
  onToggle,
  children,
}: {
  readonly section: MovementFilterSection;
  readonly title: string;
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly children: ReactNode;
}) {
  return (
    <View style={filterSheetStyles.group} testID={`movement-filter-section-${section}`}>
      <FilterSectionToggle title={title} open={open} onPress={onToggle} testID={`movement-filter-section-${section}-toggle`} />
      {open ? <FilterSectionValues>{children}</FilterSectionValues> : null}
    </View>
  );
}

/** Pastille de la feuille : primitive partagée (`FilterChip`, E.6). */
const Chip = FilterChip;
