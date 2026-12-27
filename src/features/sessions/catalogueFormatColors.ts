import { formatModelTint } from "@/features/sessions/FormatsWindow";
import type { CatalogueMovementFormat } from "@/features/sessions/sessionCatalogueProjection";

/**
 * D-723, arbitrage D (Hermann, 27/12/2026 : « Format, garder les 11 plus libre ») — couleurs des formats du catalogue des Séances :
 * Tabata `#E32626` et EMOM `#308EDA`, pleines ; les autres formats, y compris ceux que le DSF ne nomme pas, reprennent leur couleur
 * existante (`formatModelTint(...).dark`) foncée de 28 %, à l'opacité 0,88, texte blanc. Même règle pour le libellé posé sur les photos
 * de la carte et pour le texte des puces du menu Format (couleur pleine, sans opacité).
 * [Libellé des photos : couleur `dark` à l'opacité 0,70 (`B3`) — remplacé.]
 */
const NAMED: Partial<Record<CatalogueMovementFormat, string>> = { TABATA: "#E32626", EMOM: "#308EDA" };
export const FORMAT_DARKENING = 0.28;
export const FORMAT_LABEL_OPACITY = 0.88;

/** Couleur `#RRGGBB` foncée de `amount` (0 à 1) : chaque composante multipliée par `1 - amount`. */
export function darkenedColor(hex: string, amount: number): string {
  const value = hex.replace("#", "");
  const channel = (index: number) => Math.round(parseInt(value.slice(index, index + 2), 16) * (1 - amount));
  return `#${[0, 2, 4].map((index) => channel(index).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

/** Couleur pleine du format : texte du menu Format. */
export function catalogueFormatColor(format: CatalogueMovementFormat): string {
  return NAMED[format] ?? darkenedColor(formatModelTint(format === "FREE" ? "FREE_EXERCISE" : format).dark, FORMAT_DARKENING);
}

/** Fond du libellé de format posé sur une photo de la carte (Tabata, EMOM pleins ; autres à 0,88). */
export function catalogueFormatLabelBackground(format: CatalogueMovementFormat): string {
  const color = catalogueFormatColor(format);
  if (NAMED[format] !== undefined) return color;
  const alpha = Math.round(FORMAT_LABEL_OPACITY * 255).toString(16).padStart(2, "0").toUpperCase();
  return `${color}${alpha}`;
}
