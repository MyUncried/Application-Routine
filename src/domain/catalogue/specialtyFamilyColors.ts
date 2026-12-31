import { SPECIALTY_GROUPS } from "@/domain/catalogue/dimensionReferentials";

/**
 * D-732 (Hermann, 31/12/2026 : « Couleurs des familles de spécialités ») — une couleur par famille de `SPECIALTY_GROUPS` : fond de la
 * pastille de spécialité de la carte de séance, texte de cette pastille et pastille ronde devant le titre de la famille dans les
 * fenêtres de filtre. Spécialité inconnue ou absente : `null`, pastille neutre.
 */
export type SpecialtyFamilyColors = { readonly background: string; readonly text: string };

const FAMILY_COLORS: Readonly<Record<string, SpecialtyFamilyColors>> = {
  force: { background: "#E6ECF5", text: "#2F4A6B" },
  conditionnement: { background: "#FCE8E6", text: "#9B2C2C" },
  sante: { background: "#E3F2EA", text: "#2E6B4A" },
  sports: { background: "#F6EEDC", text: "#7A5A1E" },
};

/** Couleurs d'une famille (`force`, `conditionnement`, `sante`, `sports`) ; autre identifiant : `null`. */
export function specialtyFamilyColorsOfGroup(familyId: string): SpecialtyFamilyColors | null {
  return FAMILY_COLORS[familyId] ?? null;
}

/** Couleurs de la famille d'une spécialité ; inconnue ou absente : `null` (pastille neutre). */
export function specialtyFamilyColors(specialtyId: string | null | undefined): SpecialtyFamilyColors | null {
  if (specialtyId === null || specialtyId === undefined) return null;
  const family = SPECIALTY_GROUPS.find((group) => group.values.some((value) => value.id === specialtyId));
  return family === undefined ? null : specialtyFamilyColorsOfGroup(family.id);
}
