import { groupEquipment } from "@/domain/catalogue/dimensionReferentials";
import {
  ReferentialPickerModal,
  type BodyZonePickerModalProps,
} from "@/features/reference-data/BodyZonePickerModal";
import type { ReferentialPickerSource } from "@/features/reference-data/ReferentialPickerSource";
import { notifyEquipmentReferentialChanged } from "@/features/reference-data/ReferentialServiceContext";
import { strings } from "@/shared/i18n";

const t = strings.referenceData.equipment;

const EQUIPMENT_SOURCE: ReferentialPickerSource = {
  testIDPrefix: "equipment-picker",
  selectorTestID: "equipment-selector",
  journalName: "equipment",
  texts: t,
  createLabel: t.createAction,
  usedMessage: strings.referenceData.deleteConfirm.equipmentUsedMessage,
  // Un mouvement peut n'avoir aucun matériel.
  atLeastOneRequired: null,
  // Hermann, 27/12/2026 : « Nouvelle fiche de mouvement : Zone corporelles / Matériel / : le contenu et le format de la modale ne
  // correspond pas à celui du filtre zone corporelle. » — groupes du filtre Matériel (4 familles, matériels créés par l'utilisateur
  // ensuite, sans titre : `groupEquipment`). [Liste unique du référentiel et ligne « N sélectionnés » — remplacées.]
  groups: (equipment) => groupEquipment(equipment),
  list: (service) => service.listEquipment(),
  create: (service, name) => service.createEquipment({ name }),
  rename: (service, id, name) => service.renameEquipment(id, name),
  retire: (service, id) => service.retireEquipment(id),
  isUsed: (service, id) => service.isEquipmentUsed(id),
  notifyChanged: notifyEquipmentReferentialChanged,
};

export type EquipmentPickerModalProps = Omit<BodyZonePickerModalProps, "onZoneRetired" | "silhouette"> & {
  /** Matériel supprimé depuis la feuille : retiré aussitôt du mouvement en cours. */
  readonly onEquipmentRetired?: (equipmentId: string) => void;
};

/** Feuille du Matériel d'un mouvement (Hermann, 24/12/2026) : celle des Zones corporelles, choix facultatif. */
export function EquipmentPickerModal({ onEquipmentRetired, ...props }: EquipmentPickerModalProps) {
  return <ReferentialPickerModal {...props} {...(onEquipmentRetired ? { onZoneRetired: onEquipmentRetired } : {})} source={EQUIPMENT_SOURCE} />;
}
