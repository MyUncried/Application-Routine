import { normalizeName } from "@/domain/sessions/validation";

/**
 * Référentiel du Matériel des mouvements (Hermann, 24/12/2026 : « Je veux l'ajouter aux mouvements, utiliser le même type de modale
 * que la zone corporelle »). Même forme que les Zones corporelles : nom et état actif / retiré, clé normalisée unique, sans couleur.
 * Différence : facultatif — un mouvement peut n'avoir aucun matériel.
 */
export type Equipment = {
  readonly id: string;
  readonly name: string;
  readonly canonicalKey?: string;
  readonly isActive: boolean;
  readonly createdAt: string;
};

export type CreateEquipmentInput = { readonly name: string };

/** Matériels proposés à une nouvelle sélection : actifs, dans l'ordre d'origine. */
export function listAssignableEquipment(equipment: readonly Equipment[]): readonly Equipment[] {
  return equipment.filter((item) => item.isActive);
}

/** Même borne que les Zones corporelles. */
export const EQUIPMENT_NAME_MAX_LENGTH = 80;

export type EquipmentNameValidation =
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly code: "REQUIRED" | "TOO_LONG" };

export function validateEquipmentName(raw: string): EquipmentNameValidation {
  const value = normalizeName(raw);
  const length = Array.from(value).length;
  if (length < 1) return { ok: false, code: "REQUIRED" };
  if (length > EQUIPMENT_NAME_MAX_LENGTH) return { ok: false, code: "TOO_LONG" };
  return { ok: true, value };
}

/** Clé de comparaison : sans casse ni accents, jamais affichée. */
export function canonicalEquipmentKey(raw: string): string {
  return normalizeName(raw)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}
