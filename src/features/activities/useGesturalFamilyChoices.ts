import { useEffect, useState } from "react";

import { gesturalFamilyKey, type MovementGesturalFamily } from "@/domain/activities/Movement";
import { importedMovementClassifications } from "@/features/catalogue/importedMovements";
import type { GesturalFamilyOption } from "@/features/reference-data/GesturalFamilyPickerModal";
import { useReferentialService } from "@/features/reference-data/ReferentialServiceContext";

/** Familles gestuelles proposables à la fiche d'un mouvement personnel et données de leurs groupes par zone. */
export type GesturalFamilyChoices = {
  /** Familles des catalogues installés (portées par au moins un mouvement importé), avec leur identité. */
  readonly families: readonly MovementGesturalFamily[];
  /** Mouvement importé → clés de ses familles. */
  readonly familiesByMovement: ReadonlyMap<string, readonly string[]>;
  /** Mouvement → ses zones. */
  readonly zonesByMovement: ReadonlyMap<string, readonly string[]>;
};

const NONE: GesturalFamilyChoices = { families: [], familiesByMovement: new Map(), zonesByMovement: new Map() };

/**
 * Hermann, 31/12/2026 (« la famille gestuelle doit être renseignée pour une fiche créée aussi ») : familles proposées dans la fenêtre
 * Familles gestuelles d'un mouvement personnel, lues une fois à l'ouverture de la fiche (registre des catalogues, zones des mouvements).
 * `enabled` faux (mouvement importé, consultation) : aucune lecture. Une lecture en échec laisse la liste vide, sans bloquer.
 */
export function useGesturalFamilyChoices(enabled: boolean): GesturalFamilyChoices {
  const referentials = useReferentialService();
  const [choices, setChoices] = useState<GesturalFamilyChoices>(NONE);
  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    const zones = typeof referentials.listMovementBodyZones === "function" ? referentials.listMovementBodyZones() : Promise.resolve(new Map<string, readonly string[]>());
    Promise.all([importedMovementClassifications(), zones]).then(
      ([{ byMovement, options }, zonesByMovement]) => {
        if (cancelled) return;
        const familiesByMovement = new Map<string, readonly string[]>();
        for (const [movementId, classification] of byMovement) familiesByMovement.set(movementId, classification.gesturalFamilies.map(gesturalFamilyKey));
        setChoices({
          families: options.gesturalFamilies.map((value) => ({ catalogueId: value.catalogueId, id: value.id, label: value.label })),
          familiesByMovement,
          zonesByMovement,
        });
      },
      (error: unknown) => console.error("Les familles gestuelles des catalogues n'ont pas pu être lues.", error),
    );
    return () => {
      cancelled = true;
    };
  }, [enabled, referentials]);
  return choices;
}

/** Options de la fenêtre : familles des catalogues, puis celles déjà choisies qui n'y sont plus (catalogue retiré), sans doublon. */
export function gesturalFamilyOptions(families: readonly MovementGesturalFamily[], chosen: readonly MovementGesturalFamily[]): readonly GesturalFamilyOption[] {
  const seen = new Set<string>();
  const options: GesturalFamilyOption[] = [];
  for (const family of [...families, ...chosen]) {
    const key = gesturalFamilyKey(family);
    if (seen.has(key)) continue;
    seen.add(key);
    options.push({ key, label: family.label });
  }
  return options;
}
