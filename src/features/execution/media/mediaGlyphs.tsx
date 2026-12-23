import Svg, { Path, Rect } from "react-native-svg";

/**
 * Pictogrammes des commandes média de l'Exécution (Figma `4997:6113`, `5009:6069`) : flèches, Lecture, Pause, agrandir,
 * réduire. Dessins seulement (aucune commande ni lecteur réimplémentés) : les commandes sont des `Pressable` et la lecture
 * reste celle du lecteur natif. Masqués à l'accessibilité : le libellé est porté par la commande.
 */
type GlyphProps = { readonly size?: number; readonly color: string };

export function ChevronGlyph({ direction, size = 16, color }: GlyphProps & { readonly direction: "left" | "right" }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path
        d={direction === "left" ? "M10 3 L5 8 L10 13" : "M6 3 L11 8 L6 13"}
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

export function PlayGlyph({ size = 20, color }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M6 3.5 L16.5 10 L6 16.5 Z" fill={color} />
    </Svg>
  );
}

export function PauseGlyph({ size = 20, color }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rect x={5} y={4} width={3.5} height={12} rx={1} fill={color} />
      <Rect x={11.5} y={4} width={3.5} height={12} rx={1} fill={color} />
    </Svg>
  );
}

/** Agrandir (coins vers l'extérieur) ou réduire (coins vers l'intérieur). */
export function FullscreenGlyph({ mode, size = 16, color }: GlyphProps & { readonly mode: "expand" | "collapse" }) {
  const d =
    mode === "expand"
      ? "M2 6 V2 H6 M10 2 H14 V6 M14 10 V14 H10 M6 14 H2 V10"
      : "M6 2 V6 H2 M14 6 H10 V2 M10 14 V10 H14 M2 10 H6 V14";
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d={d} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}
