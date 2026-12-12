import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import Reanimated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { spacing } from "@/shared/ui/tokens";

/**
 * Contrôle segmenté sur mesure du rythme des repos (recette du 12/12/2026, Hermann : « Début, autre, fin ne veut rien dire. Une il faut
 * un contrôle segmenter sur Mesures qui reprenne le même format. »). Exception explicite à la priorité des primitives natives : le
 * segmenté natif d'iOS n'écrit qu'une ligne par segment et donne à tous la largeur du plus long, « Début de période | Autre | Fin de
 * période » dépasse la carte. Même format que le segmenté natif en taille minimale du Placement : piste grise en capsule, pastille
 * blanche ombrée qui glisse sous l'option choisie, texte système noir ; libellés sur deux lignes au besoin.
 */

const HEIGHT = 36;
const INSET = 2;

export type RhythmSegmentedProps<T extends string> = {
  readonly options: readonly { readonly value: T; readonly label: string }[];
  readonly value: T;
  readonly onChange: (value: T) => void;
  readonly testID: string;
};

export function RhythmSegmented<T extends string>({ options, value, onChange, testID }: RhythmSegmentedProps<T>) {
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((option) => option.value === value));
  const segment = options.length === 0 ? 0 : (width - 2 * INSET) / options.length;
  const offset = useSharedValue(index * segment);
  useEffect(() => {
    offset.value = withTiming(index * segment, { duration: 200, easing: Easing.out(Easing.cubic) });
  }, [index, segment, offset]);
  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));
  return (
    <View style={styles.zone}>
      <View style={styles.track} onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)} accessibilityRole="tablist" testID={testID}>
        {width > 0 ? <Reanimated.View pointerEvents="none" style={[styles.thumb, { width: segment }, thumbStyle]} /> : null}
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => (selected ? undefined : onChange(option.value))}
              accessibilityRole="tab"
              accessibilityLabel={option.label.replace("\n", " ")}
              accessibilityState={{ selected }}
              style={styles.segment}
              testID={`${testID}-${option.value.toLowerCase()}`}
            >
              <Text style={[styles.label, selected ? styles.labelSelected : null]} numberOfLines={2}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  zone: { flex: 1, justifyContent: "center", paddingHorizontal: spacing[16] },
  // Couleurs système d'iOS : piste tertiarySystemFill, pastille blanche ombrée.
  track: { height: HEIGHT, flexDirection: "row", borderRadius: HEIGHT / 2, backgroundColor: "rgba(118, 118, 128, 0.12)", padding: INSET },
  thumb: {
    position: "absolute",
    top: INSET,
    bottom: INSET,
    left: INSET,
    borderRadius: (HEIGHT - 2 * INSET) / 2,
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  segment: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  label: { fontSize: 12, lineHeight: 14, color: "#000", textAlign: "center" },
  labelSelected: { fontWeight: "600" },
});
