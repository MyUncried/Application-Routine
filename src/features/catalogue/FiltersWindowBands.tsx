import { Text, View } from "react-native";

import type { DimensionGroup } from "@/domain/catalogue/dimensionReferentials";
import { filterSheetStyles } from "@/features/activities/FilterSheetPrimitives";
import { DimensionBandGroups, type DimensionBandVisual, type DimensionMenuGroup } from "@/shared/ui/CatalogueDimensionFilters";

/**
 * D-734, compléments § 4 (Hermann, 02/01/2027 ; Figma « Mouvement — Catalogue — Filtres — Fenêtre alignée, bandes illustrées
 * (proposition) », `16544:32292`) : « Zones corporelles, Spécialité, Matériel : bandes illustrées comme dans leurs fenêtres, toutes
 * repliées à l'ouverture, une seule dépliée à la fois dans toute la fenêtre ; une bande qui contient un choix l'affiche en bleu sur sa
 * 2e ligne. » Section de la grande fenêtre Filtres : titre de section (celui des autres sections, sans chevron, comme la maquette),
 * puis les bandes de famille des fenêtres de pastille (`DimensionBandGroups`) ; la bande dépliée est tenue par la fenêtre.
 */

/** Bande dépliée de la fenêtre : section et famille ; `null` : toutes repliées (état à l'ouverture). */
export type FiltersWindowExpandedBand = { readonly section: string; readonly id: string } | null;

/** Groupes d'un référentiel en groupes de fenêtre, sans chiffres (les puces de la grande fenêtre n'en portent pas). */
export function filtersWindowGroups(groups: readonly Pick<DimensionGroup, "id" | "label" | "values">[]): readonly DimensionMenuGroup[] {
  return groups.map((group) => ({ id: group.id, label: group.label, options: group.values.map((value) => ({ id: value.id, label: value.label, count: null })) }));
}

export function FiltersWindowBandSection({
  section,
  title,
  groups,
  bands,
  selected,
  onToggle,
  expanded,
  onExpand,
  testIDPrefix,
}: {
  readonly section: string;
  readonly title: string;
  readonly groups: readonly DimensionMenuGroup[];
  readonly bands: Readonly<Record<string, DimensionBandVisual>>;
  readonly selected: ReadonlySet<string>;
  readonly onToggle: (id: string) => void;
  readonly expanded: FiltersWindowExpandedBand;
  readonly onExpand: (band: FiltersWindowExpandedBand) => void;
  readonly testIDPrefix: string;
}) {
  const testID = `${testIDPrefix}-section-${section}`;
  return (
    <View style={filterSheetStyles.group} testID={testID}>
      <Text style={filterSheetStyles.groupTitle} accessibilityRole="header" testID={`${testID}-title`}>
        {title}
      </Text>
      <DimensionBandGroups
        groups={groups}
        selected={selected}
        onToggle={onToggle}
        bands={bands}
        expanded={expanded?.section === section ? expanded.id : null}
        onExpandedChange={(id) => onExpand(id === null ? null : { section, id })}
        testID={testID}
      />
    </View>
  );
}
