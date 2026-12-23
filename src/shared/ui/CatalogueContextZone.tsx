import type { ReactNode } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";

import { CONTEXT_SEARCH_WIDTH, CONTEXT_TEXT_COLOR, CONTEXT_ZONE_GEOMETRY } from "@/shared/ui/catalogueContext";
import { CatalogueSearchField, CommandCircle } from "@/shared/ui/CatalogueCommands";
import { dimensions, type } from "@/shared/ui/tokens";
import { FadeText } from "@/shared/ui/Fade";

/**
 * PRE-9 CAT.1 (spécification « Zones de contexte des Catalogues » du 30/10/2026 §2 et §5 ;
 * CE-CAT-CTX-01 ; Figma `10266:20575`, `10465:23141`, `10495:24099`, `1992:9910`, `4549:6742`) —
 * contenu commun de la bande lilas « Recherche et création » des Catalogues Mouvements et Séances.
 *
 * - Ligne 1 (`y = 118`, `x = 24`) : compteurs ou bascule propres au Catalogue (`summary`) ; en état
 *   filtré ou archivé, « N résultats » à droite (bord droit `x = 378`), texte informatif.
 * - Ligne 2 (`y = 155`) : champ Rechercher (216 × 44 ; en état filtré ou archivé, au moins 107 et
 *   étendu jusqu'à la commande suivante à l'écart 12 des commandes — recette iPhone du 30/10/2026,
 *   cat-commandes) ; Filtre, Tri et Créer (visuels 34 à `y = 160`, cibles 44 × 44), alignés à droite,
 *   écart 12.
 * - Bascule liste / grille du catalogue des Mouvements (`summaryAccessory`, décision de Hermann du 16/11/2026, CE-MVT-03) : à
 *   droite de la ligne 1, bord droit à 16 de l’écran (Figma `12530:27177`, `x = 330`, 56 de large), centrée sur la ligne.
 * - [Créer est facultatif (recette du 30/10/2026, constat a) — remplacé le 24/11/2026 (UI-FAB-01, D-558) : le bouton
 *   rond Créer quitte la zone de contexte pour le bouton flottant « Créer ».]
 * - UI-FAB-01 (D-558, DSF Bouton flottant § 1 : « le champ Rechercher s'élargit, et le filtre et le tri passent à
 *   droite ») : `widenSearch` — le champ prend toute la place laissée par les commandes (au moins 216, ou 107 en état
 *   filtré). Écrans de la mission : Catalogues des Mouvements, des Séances, des Programmes et Journal ; les autres
 *   écrans gardent leur champ.
 *
 * La hauteur et les marges verticales sont portées par `ContextBand` (`CONTEXT_ZONE_GEOMETRY`).
 */
export function CatalogueContextZone({
  summary,
  results,
  search,
  filter,
  sortLabel,
  widenSearch = false,
  onCommandRowLayout,
  trailingCommand,
  summaryAccessory,
}: {
  /** Bibliothèques personnelles : commande « Ajouter des mouvements » (list-plus) après le Tri, à la place de Créer. */
  readonly trailingCommand?: ReactNode;
  readonly summary: ReactNode;
  /**
   * « N résultats » ; `null` hors état filtré ou archivé (champ Rechercher pleine largeur) ; chaîne
   * vide : état filtré, liste pas encore chargée (champ réduit, aucun nombre).
   */
  readonly results: string | null;
  readonly search: {
    readonly value: string;
    readonly onChangeText: (value: string) => void;
    readonly placeholder: string;
    readonly accessibilityLabel: string;
    readonly clearLabel: string;
    readonly testID: string;
  };
  /** Commande Filtre (`FilterCommand`), propre au Catalogue. */
  readonly filter: ReactNode;
  readonly sortLabel: string;
  /** UI-FAB-01 : champ Rechercher élargi jusqu'aux commandes. */
  readonly widenSearch?: boolean;
  /** Largeur mesurée de la deuxième ligne (disposition de la commande Filtre étendue, Séances). */
  readonly onCommandRowLayout?: (event: LayoutChangeEvent) => void;
  /** Élément posé à droite de la ligne 1 (bascule liste / grille des Mouvements) ; absent : ligne 1 inchangée. */
  readonly summaryAccessory?: ReactNode;
}) {
  return (
    <View style={styles.zone} testID="catalogue-context-zone">
      <View style={styles.line1} testID="catalogue-context-line1">
        <View style={styles.summary}>{summary}</View>
        {results !== null && results.length > 0 ? (
          <FadeText style={[styles.results, summaryAccessory !== undefined ? styles.resultsBeforeAccessory : null]} numberOfLines={1} testID="catalogue-results">
            {results}
          </FadeText>
        ) : null}
        {summaryAccessory !== undefined ? <View style={styles.accessory}>{summaryAccessory}</View> : null}
      </View>
      <View style={styles.line2} onLayout={onCommandRowLayout} testID="catalogue-command-row">
        <CatalogueSearchField
          {...search}
          width={
            results !== null
              ? { fillFrom: CONTEXT_SEARCH_WIDTH.compact }
              : widenSearch
                ? { fillFrom: CONTEXT_SEARCH_WIDTH.default }
                : CONTEXT_SEARCH_WIDTH.default
          }
        />
        <View style={styles.commands} testID="catalogue-context-commands">
          {filter}
          <CommandCircle label={sortLabel} icon="sort" disabled testID="catalogue-sort-action" />
          {trailingCommand ?? null}
        </View>
      </View>
    </View>
  );
}

const COMMAND = dimensions.catalogueCommand;

const styles = StyleSheet.create({
  zone: {
    flex: 1,
    justifyContent: "space-between",
  },
  line1: {
    height: CONTEXT_ZONE_GEOMETRY.line1Height,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: COMMAND.gap,
    paddingHorizontal: CONTEXT_ZONE_GEOMETRY.line1Inset,
  },
  summary: {
    flexShrink: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
  },
  results: {
    ...type.contextLine,
    flexShrink: 0,
    color: CONTEXT_TEXT_COLOR,
    textAlign: "right",
  },
  // Avec la bascule : « N résultats » reste collé à sa gauche (écart 12), l’espace libre passe avant.
  resultsBeforeAccessory: {
    marginLeft: "auto",
  },
  // Bord droit de l’accessoire à 16 de l’écran : il sort du retrait de 8 de la ligne 1.
  accessory: {
    flexShrink: 0,
    marginRight: -CONTEXT_ZONE_GEOMETRY.line1Inset,
  },
  line2: {
    height: COMMAND.touchTarget,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    // Écart minimal entre le champ et Filtre : leurs cibles ne se chevauchent jamais.
    gap: COMMAND.gap,
  },
  commands: {
    // Recette CAT.1 du 31/10 (cat1r-champ) : les commandes (pilule Filtre complète, Tri, Créer) ne
    // rétrécissent jamais ; le champ Rechercher prend le reste.
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: COMMAND.gap,
  },
});
