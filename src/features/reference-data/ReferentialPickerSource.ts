import type { BodyZone } from "@/domain/body-zones/BodyZone";
import type { BodyZoneMutationResult } from "@/domain/body-zones/BodyZoneRepository";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";

/**
 * Référentiel présenté par la feuille (24/12/2026, Hermann : « utiliser le même type de modale que la zone corporelle ») : le
 * Matériel des mouvements a la même forme et les mêmes règles que les Zones ; seuls changent la source, les textes et l'obligation
 * d'en garder une valeur.
 */
export type ReferentialPickerSource = {
  readonly testIDPrefix: string;
  readonly selectorTestID: string;
  readonly journalName: string;
  readonly texts: {
    readonly title: string;
    readonly createAction: string;
    readonly newEntry: { readonly placeholder: string; readonly addAccessibilityLabel: string };
    readonly confirmAction: string;
    readonly closeAccessibilityLabel: string;
    readonly retiredAccessibilityLabel: string;
  };
  readonly createLabel: string;
  readonly usedMessage: string;
  /** Avis quand la dernière valeur serait retirée ; `null` : aucune valeur n'est obligatoire. */
  readonly atLeastOneRequired: string | null;
  /** « N sélectionnés » au-dessus de la liste ; absent : non affiché. */
  readonly selectedCountLabel?: (count: number) => string;
  readonly list: (service: ReferentialService) => Promise<readonly BodyZone[]>;
  readonly create: (service: ReferentialService, name: string) => Promise<BodyZoneMutationResult>;
  readonly rename: (service: ReferentialService, id: string, name: string) => Promise<BodyZoneMutationResult>;
  readonly retire: (service: ReferentialService, id: string) => Promise<BodyZoneMutationResult>;
  readonly isUsed: (service: ReferentialService, id: string) => Promise<boolean>;
  readonly notifyChanged: () => void;
};
