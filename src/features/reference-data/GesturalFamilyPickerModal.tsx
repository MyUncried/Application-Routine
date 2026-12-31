import { useMemo } from "react";

import { MOVEMENT_GESTURAL_FAMILY_MAX } from "@/domain/activities/Movement";
import type { BodyZone } from "@/domain/body-zones/BodyZone";
import type { DimensionGroup } from "@/domain/catalogue/dimensionReferentials";
import {
  ReferentialPickerModal,
  type BodyZonePickerModalProps,
} from "@/features/reference-data/BodyZonePickerModal";
import type { ReferentialPickerSource } from "@/features/reference-data/ReferentialPickerSource";
import { strings } from "@/shared/i18n";

const t = strings.referenceData.gesturalFamily;

/** Famille proposée : clé des filtres (`catalogueId` + `id`) et libellé. */
export type GesturalFamilyOption = { readonly key: string; readonly label: string };

/** Groupe de la fenêtre : titre (zone corporelle) et clés des familles proposées dessous. */
export type GesturalFamilyGroup = { readonly id: string; readonly label: string; readonly keys: readonly string[] };

const fixedReferential = (): never => {
  throw new Error("Les familles gestuelles viennent des catalogues installés.");
};

/**
 * Groupes de la fiche, sur le modèle de la fenêtre du filtre Famille gestuelle des Mouvements (arbitrage E de Hermann, 27/12/2026 :
 * « Sous une zone choisie, on montre les familles des mouvements qui portent cette zone (titre du groupe = la zone) ») : une zone de
 * la fiche, les familles des mouvements importés qui portent cette zone, par ordre alphabétique ; une famille déjà placée n'est pas
 * répétée. Les autres familles des catalogues installés suivent, sans titre, pour rester toutes proposables.
 */
export function gesturalFamilyPickerGroups(input: {
  readonly zones: readonly { readonly id: string; readonly name: string }[];
  readonly families: readonly GesturalFamilyOption[];
  /** Mouvement → clés de ses familles (mouvements importés). */
  readonly familiesByMovement: ReadonlyMap<string, readonly string[]>;
  /** Mouvement → ses zones. */
  readonly zonesByMovement: ReadonlyMap<string, readonly string[]>;
}): readonly GesturalFamilyGroup[] {
  const labels = new Map(input.families.map((family) => [family.key, family.label] as const));
  const byLabel = (a: string, b: string) => (labels.get(a) ?? a).localeCompare(labels.get(b) ?? b, undefined, { sensitivity: "base" });
  return input.zones.map((zone) => {
    const keys = new Set<string>();
    for (const [movementId, families] of input.familiesByMovement) {
      if (!(input.zonesByMovement.get(movementId) ?? []).includes(zone.id)) continue;
      for (const key of families) if (labels.has(key)) keys.add(key);
    }
    return { id: zone.id, label: zone.name, keys: [...keys].sort(byLabel) };
  });
}

export type GesturalFamilyPickerModalProps = Omit<BodyZonePickerModalProps, "onZoneRetired" | "silhouette"> & {
  readonly families: readonly GesturalFamilyOption[];
  readonly groups: readonly GesturalFamilyGroup[];
};

/**
 * Fenêtre des Familles gestuelles d'un mouvement personnel (Hermann, 31/12/2026 : « la famille gestuelle doit être renseignée pour une
 * fiche créée aussi » ; « Choix multiple limité à 3, avec au moins une famille obligatoire pour un mouvement du catalogue publié. ») :
 * celle de la Spécialité (fenêtre centrée en fondu avec voile, puces de la fenêtre de filtre, ✓ pour valider), sur les familles des
 * catalogues installés. Facultative pour un mouvement personnel ; à trois cochées, les autres sont grisées avec la ligne grise
 * « 3 familles au plus ». Ni création, ni modification, ni suppression : les familles viennent des catalogues.
 */
export function GesturalFamilyPickerModal({ families, groups, ...props }: GesturalFamilyPickerModalProps) {
  const source = useMemo<ReferentialPickerSource>(() => {
    const values: readonly BodyZone[] = families.map((family) => ({ id: family.key, name: family.label, isActive: true, createdAt: "" }));
    const labels = new Map(families.map((family) => [family.key, family.label] as const));
    const dimensionGroups: readonly DimensionGroup[] = groups.map((group) => ({
      id: group.id,
      label: group.label,
      values: group.keys.map((key) => ({ id: key, label: labels.get(key) ?? key })),
    }));
    return {
      testIDPrefix: "gestural-family-picker",
      selectorTestID: "gestural-family-selector",
      journalName: "gesturalFamilies",
      texts: t,
      createLabel: t.createAction,
      usedMessage: "",
      atLeastOneRequired: null,
      list: async () => values,
      create: async () => fixedReferential(),
      rename: async () => fixedReferential(),
      retire: async () => fixedReferential(),
      isUsed: async () => false,
      notifyChanged: () => undefined,
      fixed: true,
      groups: () => dimensionGroups,
      maxSelected: { count: MOVEMENT_GESTURAL_FAMILY_MAX, notice: t.limitNotice },
    };
  }, [families, groups]);
  return <ReferentialPickerModal {...props} source={source} />;
}
