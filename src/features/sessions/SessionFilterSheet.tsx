import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { listAssignableBodyZones, type BodyZone } from "@/domain/body-zones/BodyZone";
import type { Category } from "@/domain/categories/Category";
import type { Label } from "@/domain/labels/Label";
import type { ClassificationValue } from "@/domain/catalogue/catalogueFilters";
import { FORMAT_MODEL_KEYS } from "@/domain/sessions/formatModels";
import { EQUIPMENT_GROUPS, EQUIPMENT_SLOTS, groupBodyZones, SPECIALTIES, SPECIALTY_GROUPS, type DimensionValue } from "@/domain/catalogue/dimensionReferentials";
import { BODY_ZONE_BANDS, EQUIPMENT_FAMILY_BANDS, SPECIALTY_FAMILY_BANDS } from "@/features/catalogue/catalogueDimensionBands";
import { filtersWindowGroups, FiltersWindowBandSection, type FiltersWindowExpandedBand } from "@/features/catalogue/FiltersWindowBands";
import { specialtyFamilyColorsOfGroup } from "@/domain/catalogue/specialtyFamilyColors";
import { CATALOGUE_FORMATS } from "@/features/catalogue/catalogueDimensionMenus";
import { catalogueFormatColor } from "@/features/sessions/catalogueFormatColors";
import { countLabel } from "@/shared/ui/catalogueContext";
import { FilterResultButton, formatPillLabel, GroupTitle, OnlyFormatsSwitchRow, type DimensionBandVisual } from "@/shared/ui/CatalogueDimensionFilters";
import {
  FilterChip,
  FilterSectionToggle,
  FilterSectionValues,
  FilterSheetCountFooter,
  FilterSheetFrame,
  ResetFiltersButton,
  filterSheetStyles,
} from "@/features/activities/FilterSheetPrimitives";
import { importedMovementClassifications, importedMovementEquipment } from "@/features/catalogue/importedMovements";
import { useReferentialService } from "@/features/reference-data/ReferentialServiceContext";
import { formatModelTint } from "@/features/sessions/FormatsWindow";
import { movementFormatLabel, type CatalogueMovementFormat } from "@/features/sessions/sessionCatalogueProjection";
import { strings } from "@/shared/i18n";
import { spacing } from "@/shared/ui/tokens";

import {
  classificationKey,
  EMPTY_SESSION_FILTERS,
  initiallyOpenSections,
  type SessionCatalogueFilters,
  type SessionFilterSection,
  type SessionStatusFilter,
} from "./sessionCatalogueFilters";
import { isOnlyMovementFormats, isOnlyMovementFormatsOn } from "./sessionCatalogueContext";
import { FREE_SESSION_FORMAT, SESSION_FORMATS, sessionFormatOf, type SessionFormatKey } from "./sessionFormats";

/**
 * PRE-8 (epic E, story E.6 ; spécification du 27/10 §6 ; Figma `4168:11149`) — panneau de filtres du
 * segment Séances, au cadre standard des feuilles (B.11, `FilterSheetFrame`).
 *
 * - Sections, dans l'ordre : Statut des séances (ligne compacte, pastilles à droite du titre),
 *   Catégories, Zones corporelles, Étiquettes, Format ; chevron accolé au titre, le titre étant le
 *   bouton qui ouvre ou ferme la section placée dessous.
 * - À l'ouverture : sections portant un filtre ouvertes, les autres repliées ; sans filtre, Statut
 *   seul (règle dynamique, l'état illustratif de Figma n'est pas figé).
 * - Réinitialiser fixé en pied, hors défilement ; ✓ applique, ✕ ferme sans appliquer.
 * - Format : les 11 formats et Libre en puces au titre de la couleur du format, critère `movementFormats` (arbitrage « A » de
 *   Hermann, 27/12/2026). [Q-E5, option A : vignettes de Figma, Libre seul sélectionnable — remplacé le 27/12/2026.]
 * - Référentiels : Catégories et Étiquettes actives, Zones proposées (`listAssignableBodyZones`), dans
 *   leur ordre ; aucune écriture.
 */

const t = strings.screens.sessions.catalogueFilters;

type Draft = {
  statuses: Set<SessionStatusFilter>;
  categoryIds: Set<string>;
  bodyZoneIds: Set<string>;
  labelIds: Set<string>;
  formats: Set<SessionFormatKey>;
  movementFormats: Set<CatalogueMovementFormat>;
  /** D-731 : « Uniquement ces formats » — faux dès qu'aucun format n'est coché. */
  onlyMovementFormats: boolean;
  specialties: Set<string>;
  gesturalFamilies: Set<string>;
  equipment: Set<string>;
  programIds: Set<string>;
  specialtyIds: Set<string>;
  equipmentIds: Set<string>;
};

function draftOf(filters: SessionCatalogueFilters): Draft {
  return {
    statuses: new Set(filters.statuses),
    categoryIds: new Set(filters.categoryIds),
    bodyZoneIds: new Set(filters.bodyZoneIds),
    labelIds: new Set(filters.labelIds),
    formats: new Set(filters.formats),
    movementFormats: new Set(filters.movementFormats ?? []),
    onlyMovementFormats: isOnlyMovementFormatsOn(filters),
    specialties: new Set(filters.specialties ?? []),
    gesturalFamilies: new Set(filters.gesturalFamilies ?? []),
    equipment: new Set(filters.equipment ?? []),
    programIds: new Set(filters.programIds ?? []),
    specialtyIds: new Set(filters.specialtyIds ?? []),
    equipmentIds: new Set(filters.equipmentIds ?? []),
  };
}

/**
 * Recette du 26/12/2026 (filtre par routine de l'Agenda, Hermann : « Format : remplacer les symboles carrés par des pastilles ») :
 * formats proposés en pastilles — ceux des Formats, dans leur ordre, puis Libre ; point du ton foncé du format (jetons D-646 ; Libre :
 * celui de l'exercice libre, comme l'étiquette des photos du catalogue).
 */
export const ROUTINE_FILTER_FORMATS: readonly { readonly key: CatalogueMovementFormat; readonly label: string; readonly color: string }[] = [
  ...FORMAT_MODEL_KEYS.map((key) => ({ key, label: strings.screens.sessionModels.cards[key].title, color: formatModelTint(key).dark })),
  { key: "FREE" as const, label: sessionFormatOf(FREE_SESSION_FORMAT).label, color: formatModelTint("FREE_EXERCISE").dark },
];

/**
 * Valeurs proposées par les sections propres au filtre par routine (fiches importées, matériel). Spécialités : les 18 du référentiel
 * (Hermann, 27/12/2026 : « Oui »), non lues ici. [Spécialités des fiches importées, libellés bruts — remplacé le 27/12/2026.]
 */
export type RoutineFilterOptions = {
  readonly gesturalFamilies: readonly ClassificationValue[];
  readonly equipment: readonly string[];
};

const NO_ROUTINE_OPTIONS: RoutineFilterOptions = { gesturalFamilies: [], equipment: [] };

function toggled<T>(set: ReadonlySet<T>, value: T): Set<T> {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

/** Libellés des valeurs choisies, dans l'ordre des sections (résumé de la commande étendue). */
export function selectedSessionFilterLabels(
  draft: SessionCatalogueFilters,
  categories: readonly Pick<Category, "id" | "name">[],
  bodyZones: readonly Pick<BodyZone, "id" | "name">[],
  labels: readonly Pick<Label, "id" | "name">[],
  statusLabels: { readonly active: string; readonly archived: string } = { active: t.active, archived: t.archived },
): readonly string[] {
  const result: string[] = [];
  if (draft.statuses.has("ACTIVE")) result.push(statusLabels.active);
  if (draft.statuses.has("ARCHIVED")) result.push(statusLabels.archived);
  for (const category of categories) if (draft.categoryIds.has(category.id)) result.push(category.name);
  for (const zone of bodyZones) if (draft.bodyZoneIds.has(zone.id)) result.push(zone.name);
  for (const label of labels) if (draft.labelIds.has(label.id)) result.push(label.name);
  for (const format of SESSION_FORMATS) if (draft.formats.has(format.key)) result.push(format.label);
  // Hermann, 27/12/2026 (« A ») : formats des mouvements choisis (Journal, sélection de la Planification), dans l'ordre des puces.
  const formats = CATALOGUE_FORMATS.filter((format) => draft.movementFormats?.has(format) === true).map(movementFormatLabel);
  // D-731 (Hermann, 31/12/2026, « Oui » : interrupteur aussi dans la feuille Filtres du catalogue ouvert depuis Planifier) : option
  // active, un seul libellé « <format> seul » / « N formats seuls », comme la pastille Format.
  if (isOnlyMovementFormats(draft)) result.push(formatPillLabel(formats, true, { one: tDimensions.onlyFormatsPillOne, many: tDimensions.onlyFormatsPillMany })!);
  else result.push(...formats);
  return result;
}

/** Libellés choisis de la feuille du filtre par routine, dans l'ordre de ses sections. */
export function selectedRoutineFilterLabels(
  draft: SessionCatalogueFilters,
  categories: readonly Pick<Category, "id" | "name">[],
  bodyZones: readonly Pick<BodyZone, "id" | "name">[],
  options: RoutineFilterOptions,
  programs: readonly { readonly id: string; readonly name: string }[] = [],
): readonly string[] {
  const result: string[] = [];
  for (const program of programs) if (draft.programIds?.has(program.id) === true) result.push(program.name);
  for (const category of categories) if (draft.categoryIds.has(category.id)) result.push(category.name);
  for (const zone of bodyZones) if (draft.bodyZoneIds.has(zone.id)) result.push(zone.name);
  for (const format of ROUTINE_FILTER_FORMATS) if (draft.movementFormats?.has(format.key) === true) result.push(format.label);
  for (const value of SPECIALTIES) if (draft.specialties?.has(value.id) === true) result.push(value.label);
  for (const value of options.gesturalFamilies) if (draft.gesturalFamilies?.has(classificationKey(value)) === true) result.push(value.label);
  for (const name of options.equipment) if (draft.equipment?.has(name) === true) result.push(name);
  return result;
}

const byLabel = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base" });

/** Familles gestuelles des fiches importées ; Matériel du référentiel et des fiches importées, par nom. */
export async function readRoutineFilterOptions(listEquipment: (() => Promise<readonly { readonly name: string; readonly isActive?: boolean }[]>) | null): Promise<RoutineFilterOptions> {
  const safely = async <T,>(read: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await read();
    } catch (error) {
      console.error("Les spécialités, familles gestuelles ou le matériel n'ont pas pu être lus.", error);
      return fallback;
    }
  };
  const [classifications, own, imported] = await Promise.all([
    safely(() => importedMovementClassifications(), null),
    listEquipment === null ? [] : safely(listEquipment, []),
    safely(() => importedMovementEquipment(), new Map<string, string>()),
  ]);
  const sorted = (values: readonly ClassificationValue[]) => [...values].sort((a, b) => byLabel(a.label, b.label));
  const equipment = [...new Set([...own.filter((item) => item.isActive !== false).map((item) => item.name), ...imported.values()])].sort(byLabel);
  return {
    gesturalFamilies: sorted(classifications?.options.gesturalFamilies ?? []),
    equipment,
  };
}

export function SessionFilterSheet({
  filters,
  onApply,
  onClose,
  native,
  statusLabels,
  routines = false,
  programs = [],
  catalogue,
}: {
  /**
   * D-723 (DSF carte § 2 ; confirmation de Hermann du 27/12/2026 : « Définition retenue : la feuille globale des Séances porte toutes les
   * familles avec leurs valeurs, soit Statut, Spécialité, Catégories, Zones, Format et Matériel. Le Statut n'est pas une pastille. ») :
   * feuille du catalogue des Séances — Statut, Spécialité, Catégories, Zones corporelles, Format (formats des mouvements, en puces
   * au titre de la couleur du format — Hermann, 27/12/2026 ; [grille des vignettes — remplacé le 27/12/2026]), Matériel ; section Étiquettes retirée ; pied « N séances correspondantes » (`countOf`) et « Réinitialiser ».
   * Absent (Journal) : sections d'avant.
   */
  readonly catalogue?: {
    readonly countOf: (filters: SessionCatalogueFilters) => number;
    /** Liste de Hermann du 27/12/2026 : matériels créés par l'utilisateur, après les 16 emplacements, hors famille. */
    readonly userEquipment?: readonly DimensionValue[];
    /** D-725 (29/12/2026, onglet Routines) : pied « N routines correspondantes » ; absent : « N séances correspondantes ». */
    readonly countTexts?: { readonly one: string; readonly many: string };
    /**
     * D-734, compléments § 4 (Hermann, 02/01/2027) : grande fenêtre Filtres du catalogue des Séances — titre « Que cherches-tu ? »,
     * « Effacer tout » à la place du ✓, Spécialité / Zones / Matériel en bandes illustrées, bouton « Voir les N séances » qui applique
     * et ferme, à la place de « N … correspondantes » et « Réinitialiser ». Absent (onglet Routines, Journal) : feuille d'avant.
     */
    readonly aligned?: boolean;
  };
  /** Hermann, 26/12/2026 : « ajoute le critère du Programme (actifs) dans la liste des filtre du catalogue des routines de l'agenda et de l'historique » : programmes non terminés, section « Programmes » de la feuille du filtre par routine ; vide : section absente. */
  readonly programs?: readonly { readonly id: string; readonly name: string }[];
  /**
   * Recette du 26/12/2026 (Hermann, filtre par routine de l'Agenda : « retirer l'option étiquette et l'option actives, les séances
   * actives sont filtrées par défaut » ; Format en pastilles, actif ; « ajouter les options de filtre : spécialité, famille gestuelle,
   * matériel ») : feuille ouverte depuis ce filtre. Absent : sections des séances, inchangées.
   */
  readonly routines?: boolean;
  /** Demande de Hermann du 04/11/2026 : contenu d'une feuille native iOS (`FilterSheetFrame`, `native`). */
  readonly native?: { readonly onNeededHeight?: (height: number) => void };
  /**
   * D-540 (20/11/2026) : feuille ouverte depuis le Journal — le statut porte sur la routine, « Actives » / « Terminées » (le
   * statut « Archivées » des séances n'est pas concerné). Absent : libellés des séances, inchangés.
   */
  readonly statusLabels?: { readonly active: string; readonly archived: string };
  readonly filters: SessionCatalogueFilters;
  readonly onApply: (filters: SessionCatalogueFilters, labels: readonly string[]) => void;
  readonly onClose: () => void;
}) {
  const referentials = useReferentialService();
  const inCatalogue = catalogue !== undefined;
  const [draft, setDraft] = useState<Draft>(() => draftOf(filters));
  const [open, setOpen] = useState<ReadonlySet<SessionFilterSection>>(() => initiallyOpenSections(filters));
  const [categories, setCategories] = useState<readonly Category[]>([]);
  const [bodyZones, setBodyZones] = useState<readonly BodyZone[]>([]);
  const [labels, setLabels] = useState<readonly Label[]>([]);
  const [routineOptions, setRoutineOptions] = useState<RoutineFilterOptions>(NO_ROUTINE_OPTIONS);

  useEffect(() => {
    let cancelled = false;
    const load = <T,>(read: () => Promise<readonly T[]>, keep: (list: readonly T[]) => readonly T[], set: (list: readonly T[]) => void, what: string) =>
      read().then(
        (list) => {
          if (!cancelled) set(keep(list));
        },
        (error: unknown) => console.error(`${what} n'ont pas pu être chargées.`, error),
      );
    load(() => referentials.listCategories(), (list) => list.filter((category) => category.isActive), setCategories, "Les catégories");
    load(() => referentials.listBodyZones(), listAssignableBodyZones, setBodyZones, "Les zones corporelles");
    if (!routines && !inCatalogue) load(() => referentials.listLabels(), (list) => list.filter((label) => label.isActive), setLabels, "Les étiquettes");
    if (routines)
      void readRoutineFilterOptions(typeof referentials.listEquipment === "function" ? () => referentials.listEquipment() : null).then((options) => {
        if (!cancelled) setRoutineOptions(options);
      });
    return () => {
      cancelled = true;
    };
  }, [referentials, routines, inCatalogue]);

  const toggle = <K extends keyof Draft>(key: K, value: Draft[K] extends Set<infer V> ? V : never) =>
    setDraft((current) => ({ ...current, [key]: toggled(current[key] as Set<unknown>, value) }));
  // D-731 : décocher le dernier format désactive « Uniquement ces formats ».
  const toggleMovementFormat = (format: CatalogueMovementFormat) =>
    setDraft((current) => {
      const movementFormats = toggled(current.movementFormats, format);
      return { ...current, movementFormats, onlyMovementFormats: current.onlyMovementFormats && movementFormats.size > 0 };
    });
  const toggleSection = (section: SessionFilterSection) => setOpen((current) => toggled(current, section));
  // D-734, compléments § 4 : grande fenêtre du catalogue des Séances ; une seule bande dépliée dans toute la fenêtre, aucune à l'ouverture.
  const aligned = catalogue?.aligned === true;
  const [expandedBand, setExpandedBand] = useState<FiltersWindowExpandedBand>(null);
  const bandSection = (
    section: SessionFilterSection,
    title: string,
    groups: Parameters<typeof filtersWindowGroups>[0],
    bands: Readonly<Record<string, DimensionBandVisual>>,
    key: "specialtyIds" | "bodyZoneIds" | "equipmentIds",
  ) => (
    <FiltersWindowBandSection
      section={section}
      title={title}
      groups={filtersWindowGroups(groups)}
      bands={bands}
      selected={draft[key]}
      onToggle={(id) => toggle(key, id)}
      expanded={expandedBand}
      onExpand={setExpandedBand}
      testIDPrefix="session-filter"
    />
  );
  const apply = () =>
    onApply(
      draft,
      routines ? selectedRoutineFilterLabels(draft, categories, bodyZones, routineOptions, programs) : selectedSessionFilterLabels(draft, categories, bodyZones, labels, statusLabels),
    );
  const reset = () => setDraft(draftOf(EMPTY_SESSION_FILTERS));
  // Spécialité : les 18 du référentiel, même section dans le catalogue (`specialtyIds`) et dans le filtre par routine (`specialties`).
  const specialtySection = (key: "specialtyIds" | "specialties") => (
    <Section section="SPECIALTIES" title={t.specialties} open={open.has("SPECIALTIES")} onToggle={toggleSection}>
      {/* D-732 étendue (Hermann, 31/12/2026, « Oui » : titres de famille dans la section Spécialité de la feuille Filtres) : les quatre
          familles de `SPECIALTY_GROUPS`, pastille ronde de leur couleur devant le titre, puces neutres dans l'ordre du référentiel.
          [18 puces sans titres — remplacé le 31/12/2026.] */}
      {SPECIALTY_GROUPS.map((group) => {
        const family = specialtyFamilyColorsOfGroup(group.id);
        return (
          <View key={group.id} style={styles.specialtyGroup} testID={`session-filter-specialty-group-${group.id}`}>
            <GroupTitle text={group.label} {...(family !== null ? { dot: family.text } : {})} testID={`session-filter-specialty-group-${group.id}-title`} />
            <View style={styles.specialtyChips}>
              {group.values.map((value) => (
                <FilterChip
                  key={value.id}
                  label={value.label}
                  selected={draft[key].has(value.id)}
                  onPress={() => toggle(key, value.id)}
                  testID={`session-filter-specialty-${value.id}`}
                />
              ))}
            </View>
          </View>
        );
      })}
    </Section>
  );
  // Hermann, 27/12/2026 : « dans la feuille de filtre il ne faut pas de vignette pour les formats, uniquement leur titre dans la pastille
  // avec leur couleur » — les 11 formats et Libre (HIIT compris) en puces, titre à la couleur du format, comme le menu de la pastille
  // Format (`FilterChip`, `catalogueFormatColor`) ; critère `movementFormats`. Même section pour la feuille des Séances et, depuis
  // l'arbitrage « A » du 27/12/2026 (« A : comme dans la feuille des Séances. Les 11 formats et Libre, HIIT compris, deviennent des
  // pastilles au titre coloré, et le filtre fonctionne réellement : une séance est retenue si un de ses mouvements est joué dans ce
  // format. »), pour celles du Journal et de la sélection de la Planification. [Arbitrage D : « grille des vignettes conservée »
  // (Gainage · Mobilité indisponible, HIIT en puce à part) — remplacé le 27/12/2026 ; Journal et Planification : vignettes Q-E5, Libre
  // seul sélectionnable (`formats`) — remplacé le 27/12/2026.]
  // Hermann, 27/12/2026 : « Fenêtre des formats : mettre les textes des pastilles en noir, et ajouter un cercle plein de couleur à gauche
  // de chaque texte. » (`FilterChip`, `labelColor`). [Titre à la couleur du format — remplacé.]
  // D-731 (Hermann, 31/12/2026 : « Même option, état partagé, dans la section Format de la feuille Filtres […] et dans les filtres de
  // l'onglet Routines ») : sous les puces, la ligne « Uniquement ces formats ». Réinitialiser la remet à désactivée
  // (`draftOf(EMPTY_SESSION_FILTERS)`).
  const onlyFormatsRow =
    // D-731 étendue (Hermann, 31/12/2026 : « Cet interrupteur doit exister dans les autres filtres de format (routine, agenda,
    // historique) ») : aussi dans la feuille du filtre par routine (Agenda, Historique).
    // Recette du 31/12/2026 (Hermann : « afficher l'interrupteur par défaut (non actif) ») : ligne toujours affichée.
    // Hermann, 31/12/2026 (« Oui ») : aussi dans la feuille Filtres du catalogue des séances ouvert depuis Planifier — toutes les feuilles.
    // [Catalogue et filtre par routine seulement — remplacé le 31/12/2026.]
    (
      <OnlyFormatsSwitchRow
        option={{
          label: tDimensions.onlyFormats,
          help: tDimensions.onlyFormatsHelp,
          value: draft.onlyMovementFormats,
          onChange: (only) => setDraft((current) => ({ ...current, onlyMovementFormats: only })),
        }}
        testID="session-filter-only-formats"
      />
    );
  const movementFormatSection = (
    <Section section="FORMAT" title={t.format} open={open.has("FORMAT")} onToggle={toggleSection} after={onlyFormatsRow}>
      {CATALOGUE_FORMATS.map((key) => (
        <FilterChip
          key={key}
          label={movementFormatLabel(key)}
          labelColor={catalogueFormatColor(key)}
          selected={draft.movementFormats.has(key)}
          onPress={() => toggleMovementFormat(key)}
          testID={`session-filter-format-${key}`}
        />
      ))}
    </Section>
  );

  return (
    <FilterSheetFrame
      title={aligned ? tDimensions.filtersWindowTitle : t.title}
      closeLabel={t.close}
      applyLabel={t.apply}
      onClose={onClose}
      onApply={apply}
      {...(aligned ? { headerAction: { label: tDimensions.filtersWindowClearAll, onPress: reset } } : {})}
      testIDPrefix="session-filter"
      {...(native === undefined ? {} : { native })}
      footer={
        aligned && catalogue !== undefined ? (
          <View style={styles.resultFooter}>
            <FilterResultButton
              label={countLabel(catalogue.countOf(draft), { one: tDimensions.showSessionsOne, many: tDimensions.showSessionsMany })}
              onPress={apply}
              testID="session-filter-results"
            />
          </View>
        ) : (
        <FilterSheetCountFooter
          countLabel={
            catalogue === undefined
              ? null
              : countLabel(catalogue.countOf(draft), catalogue.countTexts ?? { one: tDimensions.sessionsMatchingOne, many: tDimensions.sessionsMatchingMany })
          }
          reset={<ResetFiltersButton label={t.reset} onPress={reset} testID="session-filter-reset" />}
          testID="session-filter-count-footer"
        />
        )
      }
    >
      {/* Statut : format compact, pastilles à droite du titre, sur la même ligne (4549:6533, 4549:6534). Filtre par routine : retiré. */}
      {routines ? null : (
      <View style={styles.compactSection} testID="session-filter-section-STATUS">
        <Text style={[filterSheetStyles.groupTitle, styles.compactTitle]} accessibilityRole="header">
          {t.status}
        </Text>
        <View style={styles.compactChips}>
          <FilterChip label={statusLabels?.active ?? t.active} selected={draft.statuses.has("ACTIVE")} onPress={() => toggle("statuses", "ACTIVE")} testID="session-filter-status-active" />
          <FilterChip label={statusLabels?.archived ?? t.archived} selected={draft.statuses.has("ARCHIVED")} onPress={() => toggle("statuses", "ARCHIVED")} testID="session-filter-status-archived" />
        </View>
      </View>
      )}
      {/* Hermann, 29/12/2026 (feuille globale de l'onglet Routines : « ajouter le programme ») : section Programme après le Statut, dans
          l'ordre des pastilles (D-725) — programmes des routines affichées, puis « Sans programme ». Catalogue des Séances (sans
          `programs`) : absente, inchangé. */}
      {inCatalogue && programs.length > 0 ? (
        <Section section="PROGRAMS" title={t.programs} open={open.has("PROGRAMS")} onToggle={toggleSection}>
          {programs.map((program) => (
            <FilterChip
              key={program.id}
              label={program.name}
              selected={draft.programIds.has(program.id)}
              onPress={() => toggle("programIds", program.id)}
              testID={`session-filter-program-${program.id}`}
            />
          ))}
        </Section>
      ) : null}
      {inCatalogue ? (aligned ? bandSection("SPECIALTIES", t.specialties, SPECIALTY_GROUPS, SPECIALTY_FAMILY_BANDS, "specialtyIds") : specialtySection("specialtyIds")) : null}
      <Section section="CATEGORIES" title={t.categories} open={open.has("CATEGORIES")} onToggle={toggleSection}>
        {categories.map((category) => (
          <FilterChip
            key={category.id}
            label={category.name}
            dotColor={category.color}
            selected={draft.categoryIds.has(category.id)}
            onPress={() => toggle("categoryIds", category.id)}
            testID={`session-filter-category-${category.id}`}
          />
        ))}
      </Section>
      {aligned ? bandSection("BODY_ZONES", t.bodyZones, groupBodyZones(bodyZones), BODY_ZONE_BANDS, "bodyZoneIds") : (
      <Section section="BODY_ZONES" title={t.bodyZones} open={open.has("BODY_ZONES")} onToggle={toggleSection}>
        {bodyZones.map((zone) => (
          <FilterChip
            key={zone.id}
            label={zone.name}
            selected={draft.bodyZoneIds.has(zone.id)}
            onPress={() => toggle("bodyZoneIds", zone.id)}
            testID={`session-filter-zone-${zone.id}`}
          />
        ))}
      </Section>
      )}
      {routines || inCatalogue ? null : (
      <Section section="LABELS" title={t.labels} open={open.has("LABELS")} onToggle={toggleSection}>
        {labels.map((label) => (
          <FilterChip
            key={label.id}
            label={label.name}
            dotColor={label.color}
            selected={draft.labelIds.has(label.id)}
            onPress={() => toggle("labelIds", label.id)}
            testID={`session-filter-label-${label.id}`}
          />
        ))}
      </Section>
      )}
      {routines ? (
        <>
          {programs.length > 0 ? (
            <Section section="PROGRAMS" title={t.programs} open={open.has("PROGRAMS")} onToggle={toggleSection}>
              {programs.map((program) => (
                <FilterChip
                  key={program.id}
                  label={program.name}
                  selected={draft.programIds.has(program.id)}
                  onPress={() => toggle("programIds", program.id)}
                  testID={`session-filter-program-${program.id}`}
                />
              ))}
            </Section>
          ) : null}
          <Section section="FORMAT" title={t.format} open={open.has("FORMAT")} onToggle={toggleSection} after={onlyFormatsRow}>
            {ROUTINE_FILTER_FORMATS.map((format) => (
              <FilterChip
                key={format.key}
                label={format.label}
                dotColor={format.color}
                selected={draft.movementFormats.has(format.key)}
                onPress={() => toggleMovementFormat(format.key)}
                testID={`session-filter-format-${format.key}`}
              />
            ))}
          </Section>
          {/* Hermann, 27/12/2026 (« Faut-il afficher les 18 spécialités […] dans le filtre par routine de l'Agenda ? » — « Oui ») : les 18,
              présentées comme dans les catalogues ; une spécialité est retenue si un mouvement d'une séance la porte (correspondance des
              catalogues). [Spécialités des fiches importées, libellés bruts — remplacé le 27/12/2026.] */}
          {specialtySection("specialties")}
          {/* Sections sans valeur (aucune fiche importée, aucun matériel) : non affichées. */}
          {routineOptions.gesturalFamilies.length > 0 ? (
            <Section section="GESTURAL_FAMILIES" title={t.gesturalFamilies} open={open.has("GESTURAL_FAMILIES")} onToggle={toggleSection}>
              {routineOptions.gesturalFamilies.map((value) => (
                <FilterChip
                  key={classificationKey(value)}
                  label={value.label}
                  selected={draft.gesturalFamilies.has(classificationKey(value))}
                  onPress={() => toggle("gesturalFamilies", classificationKey(value))}
                  testID={`session-filter-family-${value.id}`}
                />
              ))}
            </Section>
          ) : null}
          {routineOptions.equipment.length > 0 ? (
            <Section section="EQUIPMENT" title={t.equipment} open={open.has("EQUIPMENT")} onToggle={toggleSection}>
              {routineOptions.equipment.map((name) => (
                <FilterChip key={name} label={name} selected={draft.equipment.has(name)} onPress={() => toggle("equipment", name)} testID={`session-filter-equipment-${name}`} />
              ))}
            </Section>
          ) : null}
        </>
      ) : inCatalogue ? (
        <>
          {movementFormatSection}
          {aligned ? bandSection(
            "EQUIPMENT",
            t.equipment,
            (catalogue?.userEquipment ?? []).length > 0 ? [...EQUIPMENT_GROUPS, { id: "autres", label: "", values: catalogue?.userEquipment ?? [] }] : EQUIPMENT_GROUPS,
            EQUIPMENT_FAMILY_BANDS,
            "equipmentIds",
          ) : (
          <Section section="EQUIPMENT" title={t.equipment} open={open.has("EQUIPMENT")} onToggle={toggleSection}>
            {[...EQUIPMENT_SLOTS, ...(catalogue?.userEquipment ?? [])].map((value) => (
              <FilterChip
                key={value.id}
                label={value.label}
                selected={draft.equipmentIds.has(value.id)}
                onPress={() => toggle("equipmentIds", value.id)}
                testID={`session-filter-equipment-${value.id}`}
              />
            ))}
          </Section>
          )}
        </>
      ) : (
        movementFormatSection
      )}
    </FilterSheetFrame>
  );
}

/** Section repliable : le titre est le bouton, chevron accolé au titre (spécification §6). */
function Section({
  section,
  title,
  open,
  onToggle,
  children,
  after = null,
}: {
  readonly section: SessionFilterSection;
  readonly title: string;
  readonly open: boolean;
  readonly onToggle: (section: SessionFilterSection) => void;
  readonly children: ReactNode;
  /** Sous les valeurs, section ouverte (D-731 : « Uniquement ces formats »). */
  readonly after?: ReactNode;
}) {
  return (
    <View style={filterSheetStyles.group} testID={`session-filter-section-${section}`}>
      <FilterSectionToggle title={title} open={open} onPress={() => onToggle(section)} testID={`session-filter-section-${section}-toggle`} />
      {open ? <FilterSectionValues>{children}</FilterSectionValues> : null}
      {open ? after : null}
    </View>
  );
}

const tDimensions = strings.screens.catalogueContext.dimensions;

const styles = StyleSheet.create({
  // D-732 étendue : famille de spécialités sur toute la largeur de la section, puces comme les autres sections.
  specialtyGroup: { width: "100%" },
  // D-734, compléments § 4 : bouton « Voir les N séances » à 16 des bords de la fenêtre (Figma `16544:32760`).
  resultFooter: { alignSelf: "stretch", paddingHorizontal: spacing[16] },
  specialtyChips: { flexDirection: "row", flexWrap: "wrap", gap: spacing[8] },
  compactSection: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing[8],
    minHeight: 44,
  },
  compactTitle: {
    flexGrow: 1,
  },
  compactChips: {
    flexDirection: "row",
    gap: spacing[8],
  },
});
