import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { strings } from "@/shared/i18n";
import { CatalogueSearchField, CommandCircle } from "@/shared/ui/CatalogueCommands";
import { countLabel } from "@/shared/ui/catalogueContext";
import { ListGridToggle, type ListGridView } from "@/shared/ui/ListGridToggle";
import { colors, dimensions, layout, spacing, type } from "@/shared/ui/tokens";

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
 * [Présentation du 23/12/2026 ci-dessus — remplacée le 27/12/2026 par D-722, ci-dessous : « Tous », « Familles » et la ligne des
 * catégories sont retirés ; la catégorie est une dimension des pastilles.]
 */

const t = strings.screens.movement.catalogue;
const tContext = strings.screens.catalogueContext;

/**
 * D-722 (DSF « Filtres des catalogues en pastilles » § 1, demande de Hermann du 27/12/2026 ; Figma `10266:20575`, `10465:23141`) :
 * ligne 1 = recherche « Rechercher (N mouvements)… », Tri (34) et bascule Liste | Grille (78 × 34) ; ligne 2 = bouton rond du filtre
 * global puis les pastilles de dimension (`DimensionFilterRow`). N = total de la liste après toutes les combinaisons.
 * [Ligne 1 « recherche, Filtre, bascule 70 × 30 » ; ligne 2 « Tous (N) », « Familles (N) », catégories, Tri au bout — remplacés.]
 */
export function MovementCatalogueContext({
  query,
  onChangeQuery,
  total,
  view,
  onChangeView,
  dimensionRow,
}: {
  readonly query: string;
  readonly onChangeQuery: (query: string) => void;
  /** Mouvements de la liste ; `null` tant qu'elle n'est pas prête : placeholder sans nombre. */
  readonly total: number | null;
  readonly view: ListGridView;
  readonly onChangeView: (view: ListGridView) => void;
  readonly dimensionRow: ReactNode;
}) {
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
              total === null
                ? t.searchPlaceholder
                : t.searchPlaceholderCount.replace("{movements}", countLabel(total, { one: tContext.movementsOne, many: tContext.movementsMany }))
            }
            accessibilityLabel={t.searchAccessibilityLabel}
            clearLabel={t.searchClear}
            appearance="ROUNDED"
            testID="movement-catalogue-search"
          />
          <CommandCircle label={strings.screens.sessions.sortAction} icon="sort" disabled testID="catalogue-sort-action" />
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
      row2={dimensionRow}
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
  row2,
}: {
  readonly line1: ReactNode;
  readonly chips?: ReactNode;
  /**
   * D-722 (27/12/2026) : ligne 2 des pastilles de dimension (`DimensionFilterRow`), à la place des étiquettes ; Figma `10465:23141`,
   * pastilles à `y = 150`.
   */
  readonly row2?: ReactNode;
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
      {row2 !== undefined ? (
        <View style={styles.row2} pointerEvents="box-none">
          {row2}
        </View>
      ) : (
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
      )}
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  hint,
  testID,
}: {
  readonly label: string;
  readonly selected: boolean;
  readonly onPress: () => void;
  readonly hint: string | undefined;
  readonly testID: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      accessibilityHint={hint}
      hitSlop={CHIP_SLOP}
      style={[styles.chip, selected ? styles.chipSelected : null]}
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
/** D-722 : haut des pastilles de dimension (34), sous le haut de la bande (Figma `y = 150`). */
const ROW2_TOP = 58;
/**
 * Hauteur des deux lignes (haut de la bande → bas de la cible de la rangée des pastilles), pour les poser hors d'une bande de hauteur
 * fixe — « Filtrer par routine » sur fond en dégradé (Hermann, 28/12/2026). Rendu des catalogues inchangé.
 */
export const TWO_LINE_CONTEXT_HEIGHT = ROW2_TOP - TARGET_SLOP + COMMAND.touchTarget;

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
  row2: { position: "absolute", top: ROW2_TOP - TARGET_SLOP, left: 0, right: 0 },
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
});
