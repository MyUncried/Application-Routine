import { Image } from "expo-image";
import { useEffect, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { listAssignableBodyZones, type BodyZone } from "@/domain/body-zones/BodyZone";
import type { Category } from "@/domain/categories/Category";
import type { Label } from "@/domain/labels/Label";
import type { ClassificationValue } from "@/domain/catalogue/catalogueFilters";
import { FORMAT_MODEL_KEYS } from "@/domain/sessions/formatModels";
import { EQUIPMENT_SLOTS, SPECIALTIES, type DimensionValue } from "@/domain/catalogue/dimensionReferentials";
import { catalogueFormatColor } from "@/features/sessions/catalogueFormatColors";
import { countLabel } from "@/shared/ui/catalogueContext";
import {
  FilterChip,
  FilterSectionToggle,
  FilterSheetCountFooter,
  FilterSheetFrame,
  ResetFiltersButton,
  filterSheetStyles,
} from "@/features/activities/FilterSheetPrimitives";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { importedMovementClassifications, importedMovementEquipment } from "@/features/catalogue/importedMovements";
import { useReferentialService } from "@/features/reference-data/ReferentialServiceContext";
import { formatModelTint } from "@/features/sessions/FormatsWindow";
import type { CatalogueMovementFormat } from "@/features/sessions/sessionCatalogueProjection";
import { strings } from "@/shared/i18n";
import { colors, fixedRadii, spacing } from "@/shared/ui/tokens";

import {
  classificationKey,
  EMPTY_SESSION_FILTERS,
  initiallyOpenSections,
  type SessionCatalogueFilters,
  type SessionFilterSection,
  type SessionStatusFilter,
} from "./sessionCatalogueFilters";
import { FREE_SESSION_FORMAT, SESSION_FORMATS, sessionFormatOf, type SessionFormatKey } from "./sessionFormats";
import { FadeView } from "@/shared/ui/Fade";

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
 * - Format (Q-E5, option A) : les vignettes de Figma ; Libre seul sélectionnable, les autres visibles,
 *   désactivées et annoncées indisponibles. Aucun format simulé.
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

/** Valeurs proposées par les sections propres au filtre par routine (fiches importées, matériel). */
export type RoutineFilterOptions = {
  readonly specialties: readonly ClassificationValue[];
  readonly gesturalFamilies: readonly ClassificationValue[];
  readonly equipment: readonly string[];
};

const NO_ROUTINE_OPTIONS: RoutineFilterOptions = { specialties: [], gesturalFamilies: [], equipment: [] };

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
  for (const value of options.specialties) if (draft.specialties?.has(classificationKey(value)) === true) result.push(value.label);
  for (const value of options.gesturalFamilies) if (draft.gesturalFamilies?.has(classificationKey(value)) === true) result.push(value.label);
  for (const name of options.equipment) if (draft.equipment?.has(name) === true) result.push(name);
  return result;
}

const byLabel = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base" });

/** Spécialités et Familles gestuelles des fiches importées ; Matériel du référentiel et des fiches importées, par nom. */
async function readRoutineFilterOptions(listEquipment: (() => Promise<readonly { readonly name: string; readonly isActive?: boolean }[]>) | null): Promise<RoutineFilterOptions> {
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
    specialties: sorted(classifications?.options.specialties ?? []),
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
   * feuille du catalogue des Séances — Statut, Spécialité, Catégories, Zones corporelles, Format (grille des vignettes, formats des
   * mouvements), Matériel ; section Étiquettes retirée ; pied « N séances correspondantes » (`countOf`) et « Réinitialiser ».
   * Absent (Journal) : sections d'avant.
   */
  readonly catalogue?: {
    readonly countOf: (filters: SessionCatalogueFilters) => number;
    /** Liste de Hermann du 27/12/2026 : matériels créés par l'utilisateur, après les 16 emplacements, hors famille. */
    readonly userEquipment?: readonly DimensionValue[];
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
  const toggleSection = (section: SessionFilterSection) => setOpen((current) => toggled(current, section));

  return (
    <FilterSheetFrame
      title={t.title}
      closeLabel={t.close}
      applyLabel={t.apply}
      onClose={onClose}
      onApply={() =>
        onApply(
          draft,
          routines ? selectedRoutineFilterLabels(draft, categories, bodyZones, routineOptions, programs) : selectedSessionFilterLabels(draft, categories, bodyZones, labels, statusLabels),
        )
      }
      testIDPrefix="session-filter"
      {...(native === undefined ? {} : { native })}
      footer={
        <FilterSheetCountFooter
          countLabel={
            catalogue === undefined
              ? null
              : countLabel(catalogue.countOf(draft), { one: tDimensions.sessionsMatchingOne, many: tDimensions.sessionsMatchingMany })
          }
          reset={<ResetFiltersButton label={t.reset} onPress={() => setDraft(draftOf(EMPTY_SESSION_FILTERS))} testID="session-filter-reset" />}
          testID="session-filter-count-footer"
        />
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
      {inCatalogue ? (
        <Section section="SPECIALTIES" title={t.specialties} open={open.has("SPECIALTIES")} onToggle={toggleSection}>
          {SPECIALTIES.map((value) => (
            <FilterChip
              key={value.id}
              label={value.label}
              selected={draft.specialtyIds.has(value.id)}
              onPress={() => toggle("specialtyIds", value.id)}
              testID={`session-filter-specialty-${value.id}`}
            />
          ))}
        </Section>
      ) : null}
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
          <Section section="FORMAT" title={t.format} open={open.has("FORMAT")} onToggle={toggleSection}>
            {ROUTINE_FILTER_FORMATS.map((format) => (
              <FilterChip
                key={format.key}
                label={format.label}
                dotColor={format.color}
                selected={draft.movementFormats.has(format.key)}
                onPress={() => toggle("movementFormats", format.key)}
                testID={`session-filter-format-${format.key}`}
              />
            ))}
          </Section>
          {/* Sections sans valeur (aucune fiche importée, aucun matériel) : non affichées. */}
          {routineOptions.specialties.length > 0 ? (
            <Section section="SPECIALTIES" title={t.specialties} open={open.has("SPECIALTIES")} onToggle={toggleSection}>
              {routineOptions.specialties.map((value) => (
                <FilterChip
                  key={classificationKey(value)}
                  label={value.label}
                  selected={draft.specialties.has(classificationKey(value))}
                  onPress={() => toggle("specialties", classificationKey(value))}
                  testID={`session-filter-specialty-${value.id}`}
                />
              ))}
            </Section>
          ) : null}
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
          {/* Arbitrage D (27/12/2026) : grille des vignettes conservée, sur les formats des mouvements de la séance (11 formats et Libre).
              Gainage · Mobilité n'est pas un format de mouvement : vignette indisponible, comme avant. HIIT n'a pas de vignette : pastille
              au texte de la couleur du format (À clarifier). */}
          <Section section="FORMAT" title={t.format} open={open.has("FORMAT")} onToggle={toggleSection} grid>
            {SESSION_FORMATS.map((format) => {
              const key = catalogueFormatOfVignette(format.key);
              const selected = key !== null && draft.movementFormats.has(key);
              return (
                <Pressable
                  key={format.key}
                  onPress={() => {
                    if (key !== null) toggle("movementFormats", key);
                  }}
                  disabled={key === null}
                  accessibilityRole="checkbox"
                  accessibilityLabel={key !== null ? format.label : fillTemplate(t.formatUnavailable, { name: format.label })}
                  accessibilityState={{ checked: selected, disabled: key === null }}
                  style={[styles.format, selected ? styles.formatSelected : null, key === null ? styles.formatDisabled : null]}
                  testID={`session-filter-format-${format.key}`}
                >
                  <Image source={format.thumbnail} style={styles.formatImage} accessible={false} />
                </Pressable>
              );
            })}
            {VIGNETTELESS_FORMATS.map((key) => (
              <FilterChip
                key={key}
                label={strings.screens.sessionModels.cards[key].title}
                labelColor={catalogueFormatColor(key)}
                selected={draft.movementFormats.has(key)}
                onPress={() => toggle("movementFormats", key)}
                testID={`session-filter-format-${key}`}
              />
            ))}
          </Section>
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
        </>
      ) : (
      <Section section="FORMAT" title={t.format} open={open.has("FORMAT")} onToggle={toggleSection} grid>
        {SESSION_FORMATS.map((format) => {
          const selected = draft.formats.has(format.key);
          return (
            <Pressable
              key={format.key}
              onPress={() => toggle("formats", format.key)}
              disabled={!format.available}
              accessibilityRole="checkbox"
              accessibilityLabel={format.available ? format.label : fillTemplate(t.formatUnavailable, { name: format.label })}
              accessibilityState={{ checked: selected, disabled: !format.available }}
              style={[styles.format, selected ? styles.formatSelected : null, !format.available ? styles.formatDisabled : null]}
              testID={`session-filter-format-${format.key}`}
            >
              <Image source={format.thumbnail} style={styles.formatImage} accessible={false} />
            </Pressable>
          );
        })}
      </Section>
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
  grid = false,
  children,
}: {
  readonly section: SessionFilterSection;
  readonly title: string;
  readonly open: boolean;
  readonly onToggle: (section: SessionFilterSection) => void;
  readonly grid?: boolean;
  readonly children: ReactNode;
}) {
  return (
    <View style={filterSheetStyles.group} testID={`session-filter-section-${section}`}>
      <FilterSectionToggle title={title} open={open} onPress={() => onToggle(section)} testID={`session-filter-section-${section}-toggle`} />
      {open ? <FadeView style={grid ? styles.formatGrid : filterSheetStyles.chips}>{children}</FadeView> : null}
    </View>
  );
}

const FORMAT_SIZE = 64;
const tDimensions = strings.screens.catalogueContext.dimensions;

/** Vignette → format des mouvements (arbitrage D) ; `null` : vignette sans format de mouvement (Gainage · Mobilité). */
function catalogueFormatOfVignette(key: SessionFormatKey): CatalogueMovementFormat | null {
  if (key === "FREE") return "FREE";
  return (FORMAT_MODEL_KEYS as readonly string[]).includes(key) ? (key as CatalogueMovementFormat) : null;
}

/** Formats des mouvements sans vignette (HIIT). */
const VIGNETTELESS_FORMATS = FORMAT_MODEL_KEYS.filter((key) => !SESSION_FORMATS.some((format) => format.key === key));

const styles = StyleSheet.create({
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
  formatGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 32,
    rowGap: spacing[12],
  },
  format: {
    width: FORMAT_SIZE,
    height: FORMAT_SIZE,
    borderRadius: fixedRadii[6],
    overflow: "hidden",
  },
  formatSelected: {
    borderWidth: 3,
    borderColor: colors.selection,
  },
  formatDisabled: {
    opacity: 0.4,
  },
  formatImage: {
    width: "100%",
    height: "100%",
  },
});
