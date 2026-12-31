import { MOVEMENT_SPECIALTY_MAX } from "@/domain/activities/Movement";
import { SPECIALTIES, SPECIALTY_GROUPS } from "@/domain/catalogue/dimensionReferentials";
import { specialtyFamilyColorsOfGroup } from "@/domain/catalogue/specialtyFamilyColors";
import type { BodyZone } from "@/domain/body-zones/BodyZone";
import {
  ReferentialPickerModal,
  type BodyZonePickerModalProps,
} from "@/features/reference-data/BodyZonePickerModal";
import type { ReferentialPickerSource } from "@/features/reference-data/ReferentialPickerSource";
import { strings } from "@/shared/i18n";

const t = strings.referenceData.specialty;

/** Les 18 spécialités, sous la forme des valeurs de la feuille (référentiel fixe, toujours actives). */
const SPECIALTY_VALUES: readonly BodyZone[] = SPECIALTIES.map((value) => ({ id: value.id, name: value.label, isActive: true, createdAt: "" }));

const fixedReferential = (): never => {
  throw new Error("Les spécialités forment un référentiel fixe.");
};

const SPECIALTY_SOURCE: ReferentialPickerSource = {
  testIDPrefix: "specialty-picker",
  selectorTestID: "specialty-selector",
  journalName: "specialties",
  texts: t,
  createLabel: t.createAction,
  usedMessage: "",
  // Facultatif (DSF filtres § 5 : « choix multiple, facultatif »).
  atLeastOneRequired: null,
  // [Ligne « N sélectionnées » — retirée le 27/12/2026, Hermann : « Spécialité / Familles gestuelles : adopter le même format que la
  // fenêtre du filtre, taille des pastilles, supprimer la ligne "N sélectionnées" ».]
  list: async () => SPECIALTY_VALUES,
  create: async () => fixedReferential(),
  rename: async () => fixedReferential(),
  retire: async () => fixedReferential(),
  isUsed: async () => false,
  notifyChanged: () => undefined,
  fixed: true,
  // Groupes de la fenêtre de filtre Spécialité (mêmes 4 familles, même ordre).
  groups: () => SPECIALTY_GROUPS,
  // D-732 (Hermann, 31/12/2026) : pastille ronde de la couleur de la famille devant son titre, comme la fenêtre du filtre Spécialité.
  groupDot: (groupId) => specialtyFamilyColorsOfGroup(groupId)?.text,
  // Hermann, 27/12/2026 : « Oui, limiter à trois. […] Quand trois sont cochées, les autres sont grisées, avec une ligne grise
  // « 3 spécialités au plus » ; décocher en libère une. » (DSF filtres § 5 : « une à trois spécialités principales »).
  maxSelected: { count: MOVEMENT_SPECIALTY_MAX, notice: t.limitNotice },
};

export type SpecialtyPickerModalProps = Omit<BodyZonePickerModalProps, "onZoneRetired" | "silhouette">;

/**
 * Feuille des Spécialités d'un mouvement personnel (Hermann, 27/12/2026 : « Tu peux lancer la saisie manuelle des spécialités des
 * mouvements personnels dans la fiche mouvement. ») : celle du Matériel (choix multiple facultatif, ✓ pour valider), sur les 18
 * spécialités fixes groupées en 4 familles (DSF filtres § 5 : « La fiche de mouvement garde sa ligne « Spécialité » (choix multiple,
 * facultatif) avec le même regroupement »). Ni création, ni modification, ni suppression : référentiel fixe.
 */
export function SpecialtyPickerModal(props: SpecialtyPickerModalProps) {
  return <ReferentialPickerModal {...props} source={SPECIALTY_SOURCE} />;
}
