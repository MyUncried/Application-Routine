import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { listAssignableCategories } from "@/domain/categories/Category";
import { useActivityDefinitionService } from "@/features/activities/ActivityDefinitionServiceContext";
import { useCategoriesReferential } from "@/features/activities/useCategoriesReferential";
import { strings } from "@/shared/i18n";
import { CatalogueSearchField, CommandCircle } from "@/shared/ui/CatalogueCommands";
import { CONTEXT_TEXT_COLOR, countLabel } from "@/shared/ui/catalogueContext";
import { FadeText } from "@/shared/ui/Fade";
import { ListGridToggle, type ListGridView } from "@/shared/ui/ListGridToggle";
import { colors, dimensions, layout, spacing, type } from "@/shared/ui/tokens";

import type { MovementCatalogueSummary } from "./movementCatalogueCounters";

/**
 * Zone de contexte du catalogue des Mouvements — nouvelle présentation demandée par Hermann le 23/12/2026 (chapitre 13,
 * CE-CAT-CTX-01 et CE-MVT-03 ; Figma `10266:20575`, `12530:27177`). Bande, dégradé et onglets inchangés.
 *
 * - Ligne 1 (`y = 106`, 34 de haut) : recherche avec le nombre de mouvements, Filtre, bascule liste / grille (70 × 30).
 * - Ligne 2 (`y = 147`, 30 de haut) : « Tous (N) », « Familles (N) », puis les catégories, à défilement horizontal ; Tri au
 *   bout de la ligne, fixe. [Compteurs « N familles · N mouvements » de la ligne 1 — remplacés sur cet écran.]
 *
 * Mécanismes repris sans changement : « Familles » est le compteur « familles » (cumulé à la recherche et aux filtres) ; une
 * catégorie est le même filtre que celui du panneau Filtrer. Dans cette ligne, une seule catégorie à la fois ; le panneau
 * garde son choix multiple, et toutes les catégories qu'il a choisies s'affichent alors actives. « Tous » retire catégorie et
 * « Familles », sans déplier les piles (Hermann, 23/12/2026). Une catégorie active touchée de nouveau se retire.
 */

const t = strings.screens.movement.catalogue;
const tContext = strings.screens.catalogueContext;

export function MovementCatalogueContext({
  reloadToken,
  summary,
  familiesActive,
  categoryIds,
  onAll,
  onToggleFamilies,
  onChangeCategories,
  query,
  onChangeQuery,
  filter,
  results,
  view,
  onChangeView,
}: {
  readonly reloadToken: number;
  /** `null` tant que la liste n'est pas prête : libellés sans nombre. */
  readonly summary: MovementCatalogueSummary | null;
  readonly familiesActive: boolean;
  readonly categoryIds: ReadonlySet<string>;
  readonly onAll: () => void;
  readonly onToggleFamilies: () => void;
  readonly onChangeCategories: (categoryIds: ReadonlySet<string>) => void;
  readonly query: string;
  readonly onChangeQuery: (query: string) => void;
  readonly filter: ReactNode;
  /** « N résultats » en état filtré (CE-CAT-CTX-01 §5) ; `null` ou vide : absent. */
  readonly results: string | null;
  readonly view: ListGridView;
  readonly onChangeView: (view: ListGridView) => void;
}) {
  const categories = listAssignableCategories(useCategoriesReferential(useActivityDefinitionService(), reloadToken));
  const all = summary === null ? null : (summary.all ?? summary.movements);
  const numbered = (label: string, count: number | null) => (count === null ? label : `${label} (${count})`);
  const allActive = !familiesActive && categoryIds.size === 0;
  return (
    <TwoLineCatalogueContext
      testID="movement-catalogue-context"
      chipsTestID="movement-catalogue-chips"
      line1={
        <>
          <CatalogueSearchField
            value={query}
            onChangeText={onChangeQuery}
            placeholder={
              all === null
                ? t.searchPlaceholder
                : t.searchPlaceholderCount.replace("{movements}", countLabel(all, { one: tContext.movementsOne, many: tContext.movementsMany }))
            }
            accessibilityLabel={t.searchAccessibilityLabel}
            clearLabel={t.searchClear}
            appearance="ROUNDED"
            testID="movement-catalogue-search"
          />
          {filter}
          <ListGridToggle
            value={view}
            onChange={onChangeView}
            listLabel={t.viewList}
            gridLabel={t.viewGrid}
            size="LARGE"
            testID="movement-catalogue-view-toggle"
          />
        </>
      }
      chips={
        <>
          <Chip label={numbered(t.all, all)} selected={allActive} onPress={onAll} hint={allActive ? undefined : t.allHint} testID="movement-catalogue-chip-all" />
          <Chip
            label={numbered(t.families, summary?.families ?? null)}
            selected={familiesActive}
            onPress={onToggleFamilies}
            hint={familiesActive ? tContext.counterDeselectHint : tContext.counterSelectHint}
            testID="movement-catalogue-chip-families"
          />
          {categories.map(({ id, name }) => {
            const selected = categoryIds.has(id);
            return (
              <Chip
                key={id}
                label={name}
                selected={selected}
                onPress={() => onChangeCategories(new Set(selected && categoryIds.size === 1 ? [] : [id]))}
                hint={selected ? tContext.counterDeselectHint : tContext.counterSelectHint}
                testID={`movement-catalogue-chip-${id}`}
              />
            );
          })}
        </>
      }
      trailing={
        <>
          {results !== null && results.length > 0 ? (
            <FadeText style={styles.results} numberOfLines={1} testID="catalogue-results">
              {results}
            </FadeText>
          ) : null}
          <CommandCircle label={strings.screens.sessions.sortAction} icon="sort" disabled testID="catalogue-sort-action" />
        </>
      }
    />
  );
}

/** Cadre à deux lignes des catalogues des Mouvements et des Séances : commandes, puis étiquettes à défilement horizontal. */
export function TwoLineCatalogueContext({
  line1,
  chips,
  trailing,
  testID,
  chipsTestID,
}: {
  readonly line1: ReactNode;
  readonly chips: ReactNode;
  /** Au bout de la ligne 2, fixe. */
  readonly trailing?: ReactNode;
  readonly testID: string;
  readonly chipsTestID: string;
}) {
  return (
    <View style={styles.zone} pointerEvents="box-none" testID={testID}>
      <View style={styles.line1} testID={`${testID}-line1`}>
        {line1}
      </View>
      <View style={[styles.line2, trailing === undefined ? styles.line2Full : null]} pointerEvents="box-none">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.chipsFrame}
          contentContainerStyle={[styles.chips, trailing === undefined ? styles.chipsFull : null]}
          testID={chipsTestID}
        >
          {chips}
        </ScrollView>
        {trailing}
      </View>
    </View>
  );
}

/**
 * Teinte facultative d'une pastille (Hermann, 24/12/2026, catalogue des séances : « que les pastilles soient du ton du code couleur du
 * format ») : `color` = fond et contour au repos, `selected` = fond et contour sélectionnée (libellé blanc). Sans teinte : inchangée.
 */
export type ChipTone = { readonly color: string; readonly selected: string };

export function Chip({
  label,
  selected,
  onPress,
  hint,
  tone,
  testID,
}: {
  readonly label: string;
  readonly selected: boolean;
  readonly onPress: () => void;
  readonly hint: string | undefined;
  readonly tone?: ChipTone;
  readonly testID: string;
}) {
  const toneStyle = tone === undefined ? null : { borderColor: selected ? tone.selected : tone.color, backgroundColor: selected ? tone.selected : tone.color };
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      accessibilityHint={hint}
      hitSlop={CHIP_SLOP}
      style={[styles.chip, selected ? styles.chipSelected : null, toneStyle]}
      testID={testID}
    >
      <Text style={[styles.chipText, selected ? styles.chipTextSelected : null]} testID={`${testID}-label`}>
        {label}
      </Text>
    </Pressable>
  );
}

const COMMAND = dimensions.catalogueCommand;
const CHIP_HEIGHT = 30;
/** Marge tactile autour des pastilles, portée par le cadre défilant (il découpe ses enfants). */
const CHIPS_MARGIN = 7;
const CHIP_SLOP = { top: CHIPS_MARGIN, bottom: CHIPS_MARGIN, left: 0, right: 0 };
/** Haut des visuels de la ligne 1, sous le haut de la bande (`y = 106`) ; cible de la recherche plus haute de 5. */
const LINE1_TOP = 14;
const TARGET_SLOP = (COMMAND.touchTarget - COMMAND.visual) / 2;
/** Haut des pastilles, sous le haut de la bande (`y = 147`). */
const LINE2_TOP = 55;

const styles = StyleSheet.create({
  zone: { flex: 1 },
  line1: {
    position: "absolute",
    top: LINE1_TOP - TARGET_SLOP,
    left: 0,
    right: 0,
    height: COMMAND.touchTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[10],
  },
  line2: {
    position: "absolute",
    top: LINE2_TOP - CHIPS_MARGIN,
    // Les pastilles défilent jusqu'au bord gauche de l'écran.
    left: -layout.screenGutter,
    right: 0,
    height: CHIP_HEIGHT + 2 * CHIPS_MARGIN,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[8],
  },
  // Sans commande au bout : les pastilles défilent aussi jusqu'au bord droit.
  line2Full: { right: -layout.screenGutter },
  chipsFull: { paddingRight: layout.screenGutter },
  chipsFrame: { flex: 1 },
  chips: { alignItems: "center", gap: spacing[6], paddingLeft: layout.screenGutter, paddingVertical: CHIPS_MARGIN },
  chip: {
    height: CHIP_HEIGHT,
    justifyContent: "center",
    paddingHorizontal: spacing[10],
    borderRadius: CHIP_HEIGHT / 2,
    borderWidth: 1,
    borderColor: colors.cardsBorder,
    backgroundColor: colors.background,
  },
  chipSelected: { borderColor: colors.primary, backgroundColor: colors.primary },
  chipText: { ...type.parametersText, fontFamily: "Inter_500Medium", fontWeight: "500", color: colors.textPrimary },
  chipTextSelected: { color: colors.background },
  results: { ...type.supporting, flexShrink: 0, color: CONTEXT_TEXT_COLOR },
});
