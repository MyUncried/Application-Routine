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
  /**
   * Référentiel fixe (Spécialités des mouvements personnels, 27/12/2026) : ni création, ni appui long (modifier, supprimer) ; absent :
   * référentiel modifiable, comportement inchangé.
   */
  readonly fixed?: boolean;
  /**
   * Valeurs regroupées par famille, sous le titre de la famille, dans l'ordre donné (Spécialités en 4 familles, DSF filtres § 5 : « La
   * fiche de mouvement garde sa ligne « Spécialité » (choix multiple, facultatif) avec le même regroupement ») ; absent : liste unique.
   */
  readonly groups?: readonly { readonly id: string; readonly label: string; readonly ids: readonly string[] }[];
  /**
   * Nombre maximal de valeurs cochées (Spécialités, Hermann, 27/12/2026 : « Quand trois sont cochées, les autres sont grisées, avec une
   * ligne grise « 3 spécialités au plus » ; décocher en libère une. ») : atteint ou dépassé, les valeurs non cochées sont grisées et ne
   * se cochent plus, et la ligne `notice` s'affiche ; absent : aucune limite, comportement inchangé (Zones, Matériel).
   */
  readonly maxSelected?: { readonly count: number; readonly notice: string };
};
