import { specialtyFamilyColorsOfGroup } from "@/domain/catalogue/specialtyFamilyColors";
import type { DimensionBandVisual } from "@/shared/ui/CatalogueDimensionFilters";

/**
 * D-734 (Hermann, 02/01/2027) : fenêtres de filtre des catalogues Mouvements et Séances — visuels des bandes de famille.
 * - Matériel : images exportées de Figma, rectangles `16528:31762` (Sans matériel & Supports), `16528:31768` (Poids libres),
 *   `16528:31774` (Élastiques & Suspension), `16528:31780` (Petit matériel & Cardio).
 * - Spécialité : « carré 48 de la couleur de fond de la famille (D-732 : Force #E6ECF5, Conditionnement #FCE8E6, Santé #E3F2EA,
 *   Sports #F6EEDC) ».
 * Autres dimensions : aucune bande (`undefined`).
 */
const EQUIPMENT_BANDS: Readonly<Record<string, DimensionBandVisual>> = {
  "sans-materiel": { image: require("../../../assets/images/materiel/sans-materiel-supports.png") },
  "poids-libres": { image: require("../../../assets/images/materiel/poids-libres.png") },
  "elastiques-suspension": { image: require("../../../assets/images/materiel/elastiques-suspension.png") },
  "petit-materiel": { image: require("../../../assets/images/materiel/petit-materiel-cardio.png") },
};

const SPECIALTY_BANDS: Readonly<Record<string, DimensionBandVisual>> = Object.fromEntries(
  ["force", "conditionnement", "sante", "sports"].map((id) => [id, { color: specialtyFamilyColorsOfGroup(id)!.background }]),
);

export function dimensionBands(dimension: string): Readonly<Record<string, DimensionBandVisual>> | undefined {
  if (dimension === "equipment") return EQUIPMENT_BANDS;
  if (dimension === "specialties") return SPECIALTY_BANDS;
  return undefined;
}

/** Textes des titres : questions D-734 et titres d'avant (`menuTitles`) des filtres non cités. */
export type DimensionQuestionTexts = {
  readonly questions: {
    readonly equipment: string;
    readonly bodyZones: string;
    readonly categoriesSessions: string;
    readonly categoriesMovements: string;
    readonly specialties: string;
  };
  readonly menuTitles: Readonly<Record<string, string>>;
};

/**
 * D-734 § 1 : « Titre en question, 17 Semi Bold : Matériel « Avec quoi t'entraînes-tu ? » ; Zones « Que veux-tu travailler ? » ;
 * Catégorie « Quel type de séance ? » (catalogue Mouvements : « Quel type de mouvement ? ») ; Spécialité « Vers quoi veux-tu
 * progresser ? ». Remplace le titre reprenant le nom de la pastille. » Famille gestuelle et Format, non cités : titre d'avant.
 */
export function dimensionQuestion(dimension: string, catalogue: "movements" | "sessions", texts: DimensionQuestionTexts): string {
  switch (dimension) {
    case "equipment":
      return texts.questions.equipment;
    case "bodyZones":
      return texts.questions.bodyZones;
    case "categories":
      return catalogue === "movements" ? texts.questions.categoriesMovements : texts.questions.categoriesSessions;
    case "specialties":
      return texts.questions.specialties;
    default:
      return texts.menuTitles[dimension] ?? "";
  }
}
