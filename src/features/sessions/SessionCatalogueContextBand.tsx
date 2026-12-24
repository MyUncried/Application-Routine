import type { ReactNode } from "react";

import { Chip, TwoLineCatalogueContext, type ChipTone } from "@/features/activities/MovementCatalogueContext";
import { formatModelTint } from "@/features/sessions/FormatsWindow";
import { strings } from "@/shared/i18n";
import { CatalogueSearchField, CommandCircle } from "@/shared/ui/CatalogueCommands";

import type { SessionCatalogueContext, SessionChips } from "./sessionCatalogueContext";
import { movementFormatLabel, type CatalogueMovementFormat } from "./sessionCatalogueProjection";

/**
 * Zone de contexte du catalogue des séances (Hermann, 24/12/2026) : recherche, Filtre et Tri sur la première ligne ; étiquettes à
 * défilement horizontal sur la seconde. Un nombre de mouvements et un format se combinent ; « Toutes » retire les deux. Une étiquette
 * active touchée de nouveau se retire. La sélection de la Planification garde `SessionCommandRow`.
 */

const t = strings.screens.sessions;

/** Pastille d'un format : teinte du format au repos, sa teinte foncée sélectionnée (Hermann, 24/12/2026 ; jetons D-646). */
export function formatChipTone(format: CatalogueMovementFormat): ChipTone {
  const tint = formatModelTint(format === "FREE" ? "FREE_EXERCISE" : format);
  return { color: tint.tint, selected: tint.dark };
}
const tContext = strings.screens.catalogueContext;

export function SessionCatalogueContextBand({
  context,
  chips,
  onChangeChips,
  query,
  onChangeQuery,
  filter,
  filterActive,
}: {
  /** `null` tant que la liste n'est pas prête : « Toutes » sans nombre, aucun format. */
  readonly context: Pick<SessionCatalogueContext, "all" | "formats"> | null;
  readonly chips: SessionChips;
  readonly onChangeChips: (chips: SessionChips) => void;
  readonly query: string;
  readonly onChangeQuery: (query: string) => void;
  readonly filter: ReactNode;
  readonly filterActive: boolean;
}) {
  const none = chips.size === null && chips.format === null;
  const hint = (selected: boolean) => (selected ? tContext.counterDeselectHint : tContext.counterSelectHint);
  return (
    <TwoLineCatalogueContext
      testID="session-catalogue-context"
      chipsTestID="session-catalogue-chips"
      line1={
        <>
          <CatalogueSearchField
            value={query}
            onChangeText={onChangeQuery}
            placeholder={filterActive ? t.search.placeholderShort : t.search.placeholderSession}
            accessibilityLabel={t.search.accessibilityLabel}
            clearLabel={t.search.clear}
            appearance="ROUNDED"
            testID="session-catalogue-search"
          />
          {filter}
          <CommandCircle label={t.sortAction} icon="sort" disabled testID="catalogue-sort-action" />
        </>
      }
      chips={
        <>
          <Chip
            label={context === null ? t.chips.all : `${t.chips.all} (${context.all})`}
            selected={none}
            onPress={() => onChangeChips({ size: null, format: null })}
            hint={none ? undefined : t.chips.allHint}
            testID="session-catalogue-chip-all"
          />
          {(["FEW", "MANY"] as const).map((size) => (
            <Chip
              key={size}
              label={t.chips[size]}
              selected={chips.size === size}
              onPress={() => onChangeChips({ ...chips, size: chips.size === size ? null : size })}
              hint={hint(chips.size === size)}
              testID={`session-catalogue-chip-${size}`}
            />
          ))}
          {(context?.formats ?? []).map((format) => (
            <Chip
              key={format}
              label={movementFormatLabel(format)}
              selected={chips.format === format}
              onPress={() => onChangeChips({ ...chips, format: chips.format === format ? null : format })}
              hint={hint(chips.format === format)}
              tone={formatChipTone(format)}
              testID={`session-catalogue-chip-${format}`}
            />
          ))}
        </>
      }
    />
  );
}
