/** Fond de la pastille de Catégorie : sa couleur à 14 %. */
const SURFACE_ALPHA = 0.14;
/** Texte de la pastille : la couleur assombrie, chaque composante multipliée par 0,7. */
const TEXT_FACTOR = 0.7;

/**
 * Pastille du nom d'une Catégorie (Figma « Carte — Mouvement — Liste compacte », `15780:31050`), depuis sa couleur `#RRGGBB`.
 * Exemple relevé : `#20B2AA` → fond à 14 %, texte `#167D77`.
 */
export function categoryPillColors(color: string): { readonly surface: string; readonly text: string } {
  const channels = [1, 3, 5].map((start) => Number.parseInt(color.slice(start, start + 2), 16));
  if (color.length !== 7 || channels.some(Number.isNaN)) return { surface: "transparent", text: color };
  return {
    surface: `rgba(${channels.join(", ")}, ${SURFACE_ALPHA})`,
    text: `#${channels.map((value) => Math.round(value * TEXT_FACTOR).toString(16).padStart(2, "0")).join("").toUpperCase()}`,
  };
}
