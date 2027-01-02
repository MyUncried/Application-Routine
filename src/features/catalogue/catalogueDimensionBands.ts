import type { DimensionBandVisual } from "@/shared/ui/CatalogueDimensionFilters";

/**
 * D-734 (Hermann, 02/01/2027) : fenêtres de filtre des catalogues Mouvements et Séances — visuels des bandes de famille.
 * - Matériel : images exportées de Figma, rectangles `16528:31762` (Sans matériel & Supports), `16528:31768` (Poids libres),
 *   `16528:31774` (Élastiques & Suspension), `16528:31780` (Petit matériel & Cardio).
 * - Spécialité : images des 5 familles (compléments du 02/01/2027, ci-dessous). [« carré 48 de la couleur de fond de la famille (D-732 :
 *   Force #E6ECF5, Conditionnement #FCE8E6, Santé #E3F2EA, Sports #F6EEDC) » — remplacé le 02/01/2027.]
 * - Zones corporelles : images de la grande fenêtre Filtres (compléments du 02/01/2027, ci-dessous).
 * Autres dimensions : aucune bande (`undefined`).
 */
const EQUIPMENT_BANDS: Readonly<Record<string, DimensionBandVisual>> = {
  "sans-materiel": { image: require("../../../assets/images/materiel/sans-materiel-supports.png") },
  "poids-libres": { image: require("../../../assets/images/materiel/poids-libres.png") },
  "elastiques-suspension": { image: require("../../../assets/images/materiel/elastiques-suspension.png") },
  "petit-materiel": { image: require("../../../assets/images/materiel/petit-materiel-cardio.png") },
};

/**
 * D-734, compléments (Hermann, 02/01/2027) : « Spécialités en 5 familles […] Images des bandes (Figma) : 16543:31827 (Endurance & plein
 * air), 16543:31833 (Opposition). » Les trois autres familles prennent l'image de leur bande dans la même maquette (« Menu Spécialité en
 * bandes illustrées », `16538:31830`, `16538:31845`, `16538:31851`), comme la grande fenêtre Filtres (« bandes illustrées comme dans
 * leurs fenêtres ») — interprétation signalée à Hermann. [Carré 48 de la couleur de fond de la famille (D-732) — remplacé le 02/01/2027.]
 */
const SPECIALTY_BANDS: Readonly<Record<string, DimensionBandVisual>> = {
  force: { image: require("../../../assets/images/specialites/force-poids-de-corps.png") },
  conditionnement: { image: require("../../../assets/images/specialites/conditionnement-cardio.png") },
  sante: { image: require("../../../assets/images/specialites/corps-sante-reeducation.png") },
  endurance: { image: require("../../../assets/images/specialites/endurance-plein-air.png") },
  opposition: { image: require("../../../assets/images/specialites/opposition.png") },
};

/**
 * D-734, compléments § 4 (Hermann, 02/01/2027) : grande fenêtre Filtres — Zones corporelles en bandes illustrées. La fenêtre de la
 * pastille Zones n'a pas de bandes : images de la maquette « Mouvement — Catalogue — Filtres — Fenêtre alignée, bandes illustrées
 * (proposition) » (`16544:32626` Haut du corps, `16544:32634` Tronc, `16544:32642` Bas du corps). Aussi la fenêtre de la pastille Zones.
 */
export const BODY_ZONE_BANDS: Readonly<Record<string, DimensionBandVisual>> = {
  haut: { image: require("../../../assets/images/zones/haut-du-corps.png") },
  tronc: { image: require("../../../assets/images/zones/tronc.png") },
  bas: { image: require("../../../assets/images/zones/bas-du-corps.png") },
};

/** Bandes des familles de spécialités (fenêtre de la pastille et grande fenêtre Filtres). */
export const SPECIALTY_FAMILY_BANDS = SPECIALTY_BANDS;
/** Bandes des familles de matériel (fenêtre de la pastille et grande fenêtre Filtres). */
export const EQUIPMENT_FAMILY_BANDS = EQUIPMENT_BANDS;

export function dimensionBands(dimension: string): Readonly<Record<string, DimensionBandVisual>> | undefined {
  if (dimension === "equipment") return EQUIPMENT_BANDS;
  if (dimension === "specialties") return SPECIALTY_BANDS;
  // D-734 (registre, chapitre 07 : « Valeurs regroupées en familles (Matériel, Spécialité, Zones corporelles) : une bande par famille ») :
  // fenêtre de la pastille Zones en bandes, images de la grande fenêtre Filtres (compléments du 02/01/2027). [Zones sans bande — remplacé
  // le 02/01/2027, mise en conformité avec D-734.]
  if (dimension === "bodyZones") return BODY_ZONE_BANDS;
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
    readonly gesturalFamilies: string;
    readonly formats: string;
  };
  readonly menuTitles: Readonly<Record<string, string>>;
};

/**
 * D-734 § 1 : « Titre en question, 17 Semi Bold : Matériel « Avec quoi t'entraînes-tu ? » ; Zones « Que veux-tu travailler ? » ;
 * Catégorie « Quel type de séance ? » (catalogue Mouvements : « Quel type de mouvement ? ») ; Spécialité « Vers quoi veux-tu
 * progresser ? ». Remplace le titre reprenant le nom de la pastille. » Famille gestuelle et Format : questions du 02/01/2027.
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
    // D-734, compléments § 2 (Hermann, 02/01/2027) : « Famille gestuelle « Quels mouvements veux-tu faire ? » ; Format « Quel format
    // te tente ? ». » [Titre d'avant (`menuTitles`) — remplacé le 02/01/2027.]
    case "gesturalFamilies":
      return texts.questions.gesturalFamilies;
    case "formats":
      return texts.questions.formats;
    default:
      return texts.menuTitles[dimension] ?? "";
  }
}
