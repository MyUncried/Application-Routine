import Svg, { Circle, G, Line, Path } from "react-native-svg";

import type { SessionFeeling } from "./endSession";

/**
 * Visages du ressenti à cinq niveaux (D-579, Figma `1992:8718`), dessinés en trait : très mal (yeux en croix, langue tirée, sans bouche
 * ouverte), mal (moue), neutre, bien (sourire), très bien (sourire large, bouche en contour). Icônes seules : le bouton qui les porte
 * est un `Pressable` natif (FeelingButton, `EndSessionScreen`).
 */
/**
 * `halo` : ressenti sélectionné (Hermann, 01/12/2026 : « laisser le fond blanc et les traits noirs, mais grossir un peu plus le symbole
 * et entourer les traits du symbole en jaune ») — les traits sont d’abord tracés plus épais dans la couleur du halo, puis par-dessus
 * dans la couleur normale.
 */
export function FeelingFace({ feeling, color, size = 26, halo }: { readonly feeling: SessionFeeling; readonly color: string; readonly size?: number; readonly halo?: string }) {
  // Hermann, 01/12/2026 : « garde l’épaisseur du trait des symboles non sélectionnés » — trait de même épaisseur à l’écran quelle que
  // soit la taille (1,8 pour 26 pt) ; « Grossis un peu le halo » — halo de 3 pt de chaque côté du trait (environ 1,8 pt avant).
  const unit = 24 / size;
  const width = 1.8 * (26 / size);
  // Le disque du halo déborde du cadre 24 × 24 du visage : le cadre est élargi d’autant (le visage garde sa taille).
  const haloRadius = 10 + width / 2 + 3 * unit;
  const pad = halo === undefined ? 0 : Math.max(0, haloRadius - 12);
  const box = size * ((24 + 2 * pad) / 24);
  return (
    <Svg width={box} height={box} viewBox={`${-pad} ${-pad} ${24 + 2 * pad} ${24 + 2 * pad}`} testID={`feeling-face-${feeling}`}>
      {/* Hermann, 01/12/2026 : « c’est mieux s’il y a le halo autour du symbole, et que tout l’intérieur est uniformément de la couleur
          du halo » — disque plein jaune derrière le visage, débordant de 3 pt autour du contour. [Halo autour de chaque trait — remplacé.] */}
      {halo === undefined ? null : <Circle cx={12} cy={12} r={haloRadius} fill={halo} testID={`feeling-face-${feeling}-halo`} />}
      <FaceStrokes feeling={feeling} color={color} width={width} eye={1.2} />
    </Svg>
  );
}

function FaceStrokes({ feeling, color, width, eye, testID }: { readonly feeling: SessionFeeling; readonly color: string; readonly width: number; readonly eye: number; readonly testID?: string }) {
  const stroke = { stroke: color, strokeWidth: width, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  return (
    <G testID={testID}>
      <Circle cx={12} cy={12} r={10} {...stroke} />
      {feeling === "VERY_BAD" ? (
        <>
          <Line x1={7} y1={8} x2={10} y2={11} {...stroke} />
          <Line x1={10} y1={8} x2={7} y2={11} {...stroke} />
          <Line x1={14} y1={8} x2={17} y2={11} {...stroke} />
          <Line x1={17} y1={8} x2={14} y2={11} {...stroke} />
          <Line x1={8} y1={15} x2={16} y2={15} {...stroke} />
          <Path d="M11 15 v2.2 a1.6 1.6 0 0 0 3.2 0 V15" {...stroke} />
        </>
      ) : (
        <>
          <Circle cx={9} cy={9.5} r={eye} fill={color} />
          <Circle cx={15} cy={9.5} r={eye} fill={color} />
          {feeling === "BAD" ? <Path d="M8.5 16.5 Q12 13.5 15.5 16.5" {...stroke} /> : null}
          {feeling === "NEUTRAL" ? <Line x1={8.5} y1={15.5} x2={15.5} y2={15.5} {...stroke} /> : null}
          {feeling === "GOOD" ? <Path d="M8.5 14.5 Q12 17.5 15.5 14.5" {...stroke} /> : null}
          {feeling === "VERY_GOOD" ? <Path d="M7.5 13.5 H16.5 Q16 18.5 12 18.5 Q8 18.5 7.5 13.5 Z" {...stroke} /> : null}
        </>
      )}
    </G>
  );
}
