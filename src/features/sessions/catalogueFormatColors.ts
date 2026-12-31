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

/** Luminance relative WCAG d'une couleur `#RRGGBB`. */
function relativeLuminance(hex: string): number {
  const value = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((index) => {
    const channel = parseInt(value.slice(index, index + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** Rapport de contraste WCAG entre deux couleurs `#RRGGBB` (1 à 21). */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

export const FORMAT_NAME_MIN_CONTRAST = 4.5;
export const FORMAT_NAME_DARKENING_STEP = 0.02;

/**
 * Hermann, 31/12/2026 (registre D-730) : nom du format sur les étiquettes de la carte du catalogue, dans la couleur du format
 * (`catalogueFormatColor`), foncée par pas de 0,02 (`darkenedColor` de la couleur de départ) jusqu'à un contraste de 4,5:1 sur `background`.
 * Tabata #D12323, EMOM #256FAA, HIIT #5F712E sur #ECEEF2 ; les autres formats inchangés.
 */
/**
 * Hermann, 31/12/2026 (« Une couleur plus vive uniquement pour le catalogue ») : AMRAP, dont la couleur de catalogue (#37406D) se lit comme
 * du noir, part d'un indigo vif de sa famille (#5B6CF0), foncé par la même règle (→ #505FD3) — étiquettes de la carte seulement ; menu
 * Format et libellés sur photos inchangés.
 */
const CARD_LABEL_BASES: Partial<Record<CatalogueMovementFormat, string>> = { AMRAP: "#5B6CF0" };

export function readableFormatColor(format: CatalogueMovementFormat, background: string): string {
  const base = CARD_LABEL_BASES[format] ?? catalogueFormatColor(format);
  for (let step = 0; step * FORMAT_NAME_DARKENING_STEP < 1; step += 1) {
    const color = darkenedColor(base, step * FORMAT_NAME_DARKENING_STEP);
    if (contrastRatio(color, background) >= FORMAT_NAME_MIN_CONTRAST) return color;
  }
  return "#000000";
}
