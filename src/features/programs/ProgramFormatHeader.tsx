import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import type { ProgramFormat } from "@/domain/programs/programFormats";
import { strings } from "@/shared/i18n";

import { formatName, formatPhoto, useProfileSilhouette } from "./ProgramNewScreen";

const t = strings.programs.newProgram;
const HEIGHT = 150;

/**
 * D-704 : carte de création « coiffée de la photo du format avec son nom en blanc, croix à gauche et coche à droite sur la photo »
 * (Figma PROG 13i `14870:27072`, 13j `14870:27337`) : photo de 150 points, dégradé vers le noir (55 %), titre Inter Bold 22 blanc,
 * cercles blancs de 34 points. Hermann, 19/12/2026 : la croix revient aux formats.
 */
export function ProgramFormatHeader({ format, onCancel, onValidate }: { readonly format: ProgramFormat; readonly onCancel: () => void; readonly onValidate: () => void }) {
  const silhouette = useProfileSilhouette();
  return (
    <View style={styles.header} testID="program-format-header">
      <Image source={formatPhoto(format, silhouette)} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} testID="program-format-header-photo" />
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="program-format-shade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.55} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#program-format-shade)" />
      </Svg>
      <Text style={styles.title} numberOfLines={1} accessibilityRole="header" testID="program-format-header-title">
        {formatName(format)}
      </Text>
      <Pressable onPress={onCancel} hitSlop={5} accessibilityRole="button" accessibilityLabel={t.cardCancel} style={[styles.circle, styles.left]} testID="program-format-header-cancel">
        <Text style={styles.cancelGlyph}>✕</Text>
      </Pressable>
      <Pressable onPress={onValidate} hitSlop={5} accessibilityRole="button" accessibilityLabel={t.cardValidate} style={[styles.circle, styles.right]} testID="program-format-header-validate">
        <Text style={styles.validateGlyph}>✓</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { height: HEIGHT, overflow: "hidden" },
  title: { position: "absolute", left: 20, right: 20, bottom: 16, fontFamily: "Inter_700Bold", fontWeight: "700", fontSize: 22, color: "#FFFFFF" },
  circle: {
    position: "absolute",
    top: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  left: { left: 12 },
  right: { right: 12 },
  cancelGlyph: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 16, color: "#141414" },
  validateGlyph: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 16, color: "#0508E5" },
});
