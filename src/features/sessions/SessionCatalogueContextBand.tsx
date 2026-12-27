import type { ReactNode } from "react";

import { TwoLineCatalogueContext } from "@/features/activities/MovementCatalogueContext";
import { strings } from "@/shared/i18n";
import { CatalogueSearchField, CommandCircle } from "@/shared/ui/CatalogueCommands";
import { countLabel } from "@/shared/ui/catalogueContext";

/**
 * Zone de contexte du catalogue des séances. D-723 (DSF carte § 2, demande de Hermann du 27/12/2026 ; Figma `15988:29849`) : ligne 1 =
 * recherche « Rechercher (N séances)… » et Tri ; ligne 2 = bouton rond du filtre global puis les pastilles Spécialité, Catégorie, Zones,
 * Format, Matériel (`DimensionFilterRow`). N = total de la liste après toutes les combinaisons.
 * [Présentation du 24/12/2026 : recherche, Filtre et Tri ; étiquettes « Toutes (N) », nombre de mouvements et formats à défilement
 * horizontal — remplacée le 27/12/2026 : « Toutes (N) » et la rangée des étiquettes sont retirées.]
 */

const t = strings.screens.sessions;
const tDimensions = strings.screens.catalogueContext.dimensions;

export function SessionCatalogueContextBand({
  total,
  query,
  onChangeQuery,
  dimensionRow,
}: {
  /** Séances de la liste ; `null` tant qu'elle n'est pas prête : placeholder sans nombre. */
  readonly total: number | null;
  readonly query: string;
  readonly onChangeQuery: (query: string) => void;
  readonly dimensionRow: ReactNode;
}) {
  return (
    <TwoLineCatalogueContext
      testID="session-catalogue-context"
      chipsTestID="session-catalogue-chips"
      line1={
        <>
          <CatalogueSearchField
            value={query}
            onChangeText={onChangeQuery}
            placeholder={
              total === null
                ? t.search.placeholderSession
                : tDimensions.searchSessionsCount.replace("{sessions}", countLabel(total, { one: tDimensions.sessionsOne, many: tDimensions.sessionsMany }))
            }
            accessibilityLabel={t.search.accessibilityLabel}
            clearLabel={t.search.clear}
            appearance="ROUNDED"
            testID="session-catalogue-search"
          />
          <CommandCircle label={t.sortAction} icon="sort" disabled testID="catalogue-sort-action" />
        </>
      }
      row2={dimensionRow}
    />
  );
}
