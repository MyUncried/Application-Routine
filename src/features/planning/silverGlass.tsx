import { useId, useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";

/**
 * D-638 (Hermann, 14/12/2026 ; DSF « Routines : séparation et code couleur des programmes, cartes en verre argenté », § 2 à 4) —
 * pièces de verre argenté neutre de la vue Routines : dégradés, contour à reflets, reflet du bord haut, jauge, barres.
 *
 * Dégradés : `react-native-svg` (déjà dans l'app ; pas de bibliothèque de dégradés ajoutée).
 * Contour à reflets miroir : le DSF le décrit en dégradé angulaire, « comme les boutons flottants verre ». Les boutons flottants
 * développés portent un liseré blanc uniforme (`FloatingCreateButton`, écart consigné au rapport UI-FAB-01) et React Native n'a
 * pas de dégradé angulaire : repli prévu par le DSF (§ 6) — dégradé linéaire diagonal blanc aux mêmes arrêts (95 / 15 / 85 / 15 /
 * 95 %).
 * Ombres intérieures (reflet du bord haut, creux de la jauge) : décalage (0 ; 1), flou 0 ou 1 → trait de 1 au bord haut, de la
 * couleur et de l'opacité de l'ombre.
 */

export type GradientStop = { readonly offset: number; readonly color: string; readonly opacity?: number };
export type GradientDirection = "vertical" | "horizontal" | "diagonal";

const VECTORS: Record<GradientDirection, { x1: string; y1: string; x2: string; y2: string }> = {
  vertical: { x1: "0", y1: "0", x2: "0", y2: "1" },
  horizontal: { x1: "0", y1: "0", x2: "1", y2: "0" },
  diagonal: { x1: "0", y1: "0", x2: "1", y2: "1" },
};

/** DSF § 3 : cadre des dates — diagonale blanc 98 % → #ECEEF2 95 % (55 %) → #D4D8E0 95 %. */
export const GLASS_FRAME_STOPS: readonly GradientStop[] = [
  { offset: 0, color: "#FFFFFF", opacity: 0.98 },
  { offset: 0.55, color: "#ECEEF2", opacity: 0.95 },
  { offset: 1, color: "#D4D8E0", opacity: 0.95 },
];
/** DSF § 3 : corps de la carte — horizontal blanc 70 % → #E2E5EB 55 %. */
export const GLASS_BODY_STOPS: readonly GradientStop[] = [
  { offset: 0, color: "#FFFFFF", opacity: 0.7 },
  { offset: 1, color: "#E2E5EB", opacity: 0.55 },
];
/** DSF § 3 : contour à reflets — blanc 95 / 15 / 85 / 15 / 95 %. */
export const GLASS_CONTOUR_STOPS: readonly GradientStop[] = [
  { offset: 0, color: "#FFFFFF", opacity: 0.95 },
  { offset: 0.25, color: "#FFFFFF", opacity: 0.15 },
  { offset: 0.5, color: "#FFFFFF", opacity: 0.85 },
  { offset: 0.75, color: "#FFFFFF", opacity: 0.15 },
  { offset: 1, color: "#FFFFFF", opacity: 0.95 },
];
/** DSF § 3 : jauge — fond #CED3DC → #E2E5EB ; partie faite #B0B7C4 → #8B93A2 (50 %) → #707989. */
export const GAUGE_TRACK_STOPS: readonly GradientStop[] = [
  { offset: 0, color: "#CED3DC" },
  { offset: 1, color: "#E2E5EB" },
];
export const GAUGE_FILL_STOPS: readonly GradientStop[] = [
  { offset: 0, color: "#B0B7C4" },
  { offset: 0.5, color: "#8B93A2" },
  { offset: 1, color: "#707989" },
];
/** DSF § 2 : bande « Sans programme » — vertical #EEF0F4 → #DADEE6. */
export const SILVER_BAND_STOPS: readonly GradientStop[] = [
  { offset: 0, color: "#EEF0F4" },
  { offset: 1, color: "#DADEE6" },
];
/** DSF § 4 : argent foncé (barres et traits sans programme) — vertical #96A0AA → #707989. */
export const SILVER_DEEP_STOPS: readonly GradientStop[] = [
  { offset: 0, color: "#96A0AA" },
  { offset: 1, color: "#707989" },
];

/** Identifiant de dégradé utilisable dans `url(#…)` (les identifiants de React contiennent « : »). */
function useGradientId(): string {
  return `g${useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
}

/** Aplat en dégradé sur toute la boîte du parent (position absolue). */
export function GradientFill({
  stops,
  direction,
  style,
  testID,
}: {
  readonly stops: readonly GradientStop[];
  readonly direction: GradientDirection;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}) {
  const id = useGradientId();
  return (
    <View style={[StyleSheet.absoluteFill, style]} pointerEvents="none" {...(testID !== undefined ? { testID } : {})}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} {...VECTORS[direction]}>
            {stops.map((stop) => (
              <Stop key={stop.offset} offset={stop.offset} stopColor={stop.color} stopOpacity={stop.opacity ?? 1} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Contour d'un rectangle aux coins droits arrondis (`radius`), tracé à l'intérieur (`width`). */
function contourPath(w: number, h: number, radius: number, width: number): string {
  const i = width / 2;
  const r = Math.max(0, Math.min(radius - i, (h - width) / 2));
  const right = w - i;
  const bottom = h - i;
  if (r === 0) return `M${i} ${i}H${right}V${bottom}H${i}Z`;
  return `M${i} ${i}H${right - r}A${r} ${r} 0 0 1 ${right} ${i + r}V${bottom - r}A${r} ${r} 0 0 1 ${right - r} ${bottom}H${i}Z`;
}

/**
 * Surface de verre : dégradé de fond, reflet du bord haut, contour à reflets (diagonal). Coins droits arrondis de `radius`
 * (cadre des dates : 10 ; corps : 0). Dimensions mesurées ; `initialSize` évite une image sans contour quand elles sont connues.
 */
export function GlassSurface({
  fill,
  fillDirection,
  contourWidth,
  highlightOpacity,
  radius = 0,
  initialSize,
  testID,
}: {
  readonly fill: readonly GradientStop[];
  readonly fillDirection: GradientDirection;
  readonly contourWidth: number;
  readonly highlightOpacity: number;
  readonly radius?: number;
  readonly initialSize?: { readonly width: number; readonly height: number };
  readonly testID: string;
}) {
  const id = useGradientId();
  const [size, setSize] = useState(initialSize ?? null);
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((current) => (current !== null && current.width === width && current.height === height ? current : { width, height }));
  };
  const corners = { borderTopRightRadius: radius, borderBottomRightRadius: radius };
  return (
    <View style={[StyleSheet.absoluteFill, corners, styles.clip]} pointerEvents="none" onLayout={onLayout} testID={testID}>
      <GradientFill stops={fill} direction={fillDirection} testID={`${testID}-fill`} />
      <View style={[styles.highlight, { backgroundColor: `rgba(255, 255, 255, ${highlightOpacity})` }]} testID={`${testID}-highlight`} />
      {size === null ? null : (
        <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill} testID={`${testID}-contour`}>
          <Defs>
            <LinearGradient id={id} {...VECTORS.diagonal}>
              {GLASS_CONTOUR_STOPS.map((stop) => (
                <Stop key={stop.offset} offset={stop.offset} stopColor={stop.color} stopOpacity={stop.opacity ?? 1} />
              ))}
            </LinearGradient>
          </Defs>
          <Path d={contourPath(size.width, size.height, radius, contourWidth)} fill="none" stroke={`url(#${id})`} strokeWidth={contourWidth} />
        </Svg>
      )}
    </View>
  );
}

/**
 * Barre verticale de 6 (bande de programme, traits épais des cartes) : teinte foncée du programme en aplat, ou argent foncé en
 * dégradé sans programme (`accent` nul).
 */
export function AccentBar({ accent, style, testID }: { readonly accent: string | null; readonly style: StyleProp<ViewStyle>; readonly testID?: string }) {
  return (
    <View style={[style, accent === null ? null : { backgroundColor: accent }]} pointerEvents="none" {...(testID !== undefined ? { testID } : {})}>
      {accent === null ? <GradientFill stops={SILVER_DEEP_STOPS} direction="vertical" testID={testID === undefined ? undefined : `${testID}-silver`} /> : null}
    </View>
  );
}

/**
 * DSF § 3 : jauge argentée de 54 × 6 visibles, extrémités arrondies de 3 ; fond en creux (ombre intérieure #1A1F2E 18 %), partie
 * faite avec reflet haut (blanc 90 %).
 */
export function SilverGauge({ ratio, style, testID }: { readonly ratio: number; readonly style?: StyleProp<ViewStyle>; readonly testID: string }) {
  return (
    <View style={[styles.gauge, style]} pointerEvents="none" testID={testID}>
      <GradientFill stops={GAUGE_TRACK_STOPS} direction="vertical" />
      <View style={[styles.highlight, styles.gaugeHollow]} />
      <View style={[styles.gaugeFill, { width: `${ratio * 100}%` }]} testID={`${testID}-fill`}>
        <GradientFill stops={GAUGE_FILL_STOPS} direction="vertical" />
        <View style={[styles.highlight, styles.gaugeShine]} />
      </View>
    </View>
  );
}

export const SILVER_GAUGE_HEIGHT = 6;

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
  highlight: { position: "absolute", top: 0, left: 0, right: 0, height: 1 },
  gauge: { height: SILVER_GAUGE_HEIGHT, borderRadius: SILVER_GAUGE_HEIGHT / 2, overflow: "hidden" },
  gaugeHollow: { backgroundColor: "rgba(26, 31, 46, 0.18)" },
  gaugeFill: { position: "absolute", top: 0, bottom: 0, left: 0, borderRadius: SILVER_GAUGE_HEIGHT / 2, overflow: "hidden" },
  gaugeShine: { backgroundColor: "rgba(255, 255, 255, 0.9)" },
});
