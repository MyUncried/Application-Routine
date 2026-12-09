import { useRouter } from "expo-router";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Reanimated, { Easing as ReEasing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MOTION_SHIFT_DURATION_MS } from "@/features/sessions/compositionMotion";
import { useAnimatedShiftRegistry } from "@/features/sessions/useAnimatedShift";
import { colors, spacing, type } from "@/shared/ui/tokens";

/**
 * Prototype de la recette e4-deplacement@v4 (Hermann, 09/12/2026 : « Le soubresaut des cartes existe toujours. » ; option B
 * choisie le 09/12/2026 : « Prototype d'abord ») — écran technique, ouvert uniquement par le lien `…://diagnostic-deplacement` ;
 * aucun écran du produit n'y mène, la Composition n'est pas touchée.
 *
 * Trois façons de poser des cartes de hauteurs différentes après un glisser (appui long, puis glisser, puis lâcher) :
 * - A : le mécanisme actuel de la Composition — registre des décalages (`AnimatedShiftRegistry`, Animated, pilote natif), nouvel
 *   ordre rendu par React, translations remises à 0 avant ce rendu (`prepareLayoutCommit`). Doit reproduire le soubresaut.
 * - B1 : même enchaînement avec des valeurs Reanimated (le changement de bibliothèque seul).
 * - B2 : positions des cartes portées entièrement par Reanimated (cartes posées en absolu, l'ordre rendu par React ne déplace rien).
 * Le jugement se fait à l'œil, sur iPhone (aucun contrôle automatique).
 */

const HEIGHTS = [64, 96, 64, 128, 80, 64] as const;
const GAP = 8;
const IDS = HEIGHTS.map((_, index) => index);
const EASING = ReEasing.bezier(0.33, 1, 0.68, 1);

type Mode = "A" | "B1" | "B2";

const topsOf = (order: readonly number[]): Map<number, number> => {
  const tops = new Map<number, number>();
  let y = 0;
  for (const id of order) {
    tops.set(id, y);
    y += HEIGHTS[id]! + GAP;
  }
  return tops;
};

/** Ordre provisoire : la carte `id` placée selon son centre, déplacé de `dy`. */
function orderWhileDragging(order: readonly number[], id: number, dy: number): number[] {
  const tops = topsOf(order);
  const center = tops.get(id)! + HEIGHTS[id]! / 2 + dy;
  const others = order.filter((other) => other !== id);
  const index = others.filter((other) => tops.get(other)! + HEIGHTS[other]! / 2 < center).length;
  return [...others.slice(0, index), id, ...others.slice(index)];
}

/** Décalage de chaque carte entre l'ordre `from` et l'ordre `to` (la carte soulevée exclue). */
function shiftsBetween(from: readonly number[], to: readonly number[], lifted: number): Map<number, number> {
  const a = topsOf(from);
  const b = topsOf(to);
  return new Map(from.filter((id) => id !== lifted).map((id) => [id, b.get(id)! - a.get(id)!]));
}

function Card({ id, label }: { readonly id: number; readonly label: string }) {
  return (
    <View style={[styles.card, { height: HEIGHTS[id] }]}>
      <Text style={styles.cardText}>{`Carte ${id + 1}`}</Text>
      <Text style={styles.cardHint}>{label}</Text>
    </View>
  );
}

function useDrag(onStart: (id: number) => void, onMove: (id: number, dy: number) => void, onDrop: (id: number, dy: number) => void) {
  const handlers = useRef({ onStart, onMove, onDrop });
  useLayoutEffect(() => {
    handlers.current = { onStart, onMove, onDrop };
  });
  // Un geste par carte, créé une fois : un geste recréé à chaque rendu interromprait le glisser. Les rappels ne lisent la référence
  // qu'aux événements du geste, jamais pendant le rendu.
  /* eslint-disable react-hooks/refs */
  const gestures = useMemo(
    () =>
      new Map(
        IDS.map((id) => [
          id,
          Gesture.Pan()
            .activateAfterLongPress(250)
            .runOnJS(true)
            .onStart(() => handlers.current.onStart(id))
            .onUpdate((event) => handlers.current.onMove(id, event.translationY))
            .onEnd((event) => handlers.current.onDrop(id, event.translationY)),
        ]),
      ),
    [],
  );
  /* eslint-enable react-hooks/refs */
  return (id: number) => gestures.get(id)!;
}

/** A — mécanisme actuel de la Composition (registre des décalages, Animated, pilote natif). */
function ModeA() {
  const [order, setOrder] = useState<readonly number[]>(IDS);
  const [drag, setDrag] = useState<{ readonly id: number; readonly preview: readonly number[] } | null>(null);
  const targets = useMemo(() => {
    const map = new Map<string, number>(IDS.map((id) => [String(id), 0]));
    if (drag !== null) for (const [id, shift] of shiftsBetween(order, drag.preview, drag.id)) map.set(String(id), shift);
    return map;
  }, [drag, order]);
  const registry = useAnimatedShiftRegistry(targets, true);
  const gesture = useDrag(
    (id) => setDrag({ id, preview: order }),
    (id, dy) => {
      registry.pose(String(id), dy);
      const preview = orderWhileDragging(order, id, dy);
      setDrag((current) => (current !== null && current.preview.join() === preview.join() ? current : { id, preview }));
    },
    (id, dy) => {
      const next = orderWhileDragging(order, id, dy);
      const offset = topsOf(order).get(id)! + dy - topsOf(next).get(id)!;
      // Comme la Composition au lâcher : translations remises à 0 (valeurs JS seulement), la carte lâchée posée là où le doigt l'a
      // laissée dans la nouvelle disposition, puis le nouvel ordre rendu par React ; le pilote natif suit après le rendu.
      registry.prepareLayoutCommit(new Map([[String(id), offset]]));
      setDrag(null);
      setOrder(next);
    },
  );
  return (
    <View>
      {order.map((id) => (
        <GestureDetector key={id} gesture={gesture(id)}>
          <Animated.View style={{ transform: [{ translateY: registry.value(String(id), 0) }], zIndex: drag?.id === id ? 2 : 1, marginBottom: GAP }}>
            <Card id={id} label="A — actuel" />
          </Animated.View>
        </GestureDetector>
      ))}
    </View>
  );
}

function ShiftedCard({ id, shift, lifted, label }: { readonly id: number; readonly shift: SharedValue<number>; readonly lifted: boolean; readonly label: string }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: shift.get() }] }));
  return (
    <Reanimated.View style={[style, { zIndex: lifted ? 2 : 1, marginBottom: GAP }]}>
      <Card id={id} label={label} />
    </Reanimated.View>
  );
}

/** B1 — même enchaînement que A, valeurs Reanimated. */
function ModeB1() {
  const shifts = [useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0)];
  const [order, setOrder] = useState<readonly number[]>(IDS);
  const [lifted, setLifted] = useState<number | null>(null);
  const settleRef = useRef<number | null>(null);
  const previewRef = useRef<string>("");
  const timing = { duration: MOTION_SHIFT_DURATION_MS, easing: EASING };
  const gesture = useDrag(
    (id) => {
      setLifted(id);
      previewRef.current = order.join();
    },
    (id, dy) => {
      shifts[id]!.set(dy);
      const preview = orderWhileDragging(order, id, dy);
      if (preview.join() === previewRef.current) return;
      previewRef.current = preview.join();
      for (const [other, shift] of shiftsBetween(order, preview, id)) shifts[other]!.set(withTiming(shift, timing));
    },
    (id, dy) => {
      const next = orderWhileDragging(order, id, dy);
      const offset = topsOf(order).get(id)! + dy - topsOf(next).get(id)!;
      for (const other of IDS) shifts[other]!.set(other === id ? offset : 0);
      settleRef.current = id;
      setLifted(null);
      setOrder(next);
    },
  );
  useLayoutEffect(() => {
    const id = settleRef.current;
    if (id === null) return;
    settleRef.current = null;
    shifts[id]!.set(withTiming(0, timing));
  });
  return (
    <View>
      {order.map((id) => (
        <GestureDetector key={id} gesture={gesture(id)}>
          <ShiftedCard id={id} shift={shifts[id]!} lifted={lifted === id} label="B1 — Reanimated, même enchaînement" />
        </GestureDetector>
      ))}
    </View>
  );
}

function PositionedCard({ id, top, lifted, label }: { readonly id: number; readonly top: SharedValue<number>; readonly lifted: boolean; readonly label: string }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: top.get() }] }));
  return (
    <Reanimated.View style={[styles.positioned, style, { zIndex: lifted ? 2 : 1 }]}>
      <Card id={id} label={label} />
    </Reanimated.View>
  );
}

/** B2 — positions portées par Reanimated : l'ordre rendu par React ne déplace aucune carte. */
function ModeB2() {
  const initial = topsOf(IDS);
  const tops = [
    useSharedValue(initial.get(0)!),
    useSharedValue(initial.get(1)!),
    useSharedValue(initial.get(2)!),
    useSharedValue(initial.get(3)!),
    useSharedValue(initial.get(4)!),
    useSharedValue(initial.get(5)!),
  ];
  const [order, setOrder] = useState<readonly number[]>(IDS);
  const [lifted, setLifted] = useState<number | null>(null);
  const previewRef = useRef<string>("");
  const timing = { duration: MOTION_SHIFT_DURATION_MS, easing: EASING };
  const gesture = useDrag(
    (id) => {
      setLifted(id);
      previewRef.current = order.join();
    },
    (id, dy) => {
      tops[id]!.set(topsOf(order).get(id)! + dy);
      const preview = orderWhileDragging(order, id, dy);
      if (preview.join() === previewRef.current) return;
      previewRef.current = preview.join();
      const slots = topsOf(preview);
      for (const other of preview) if (other !== id) tops[other]!.set(withTiming(slots.get(other)!, timing));
    },
    (id, dy) => {
      const next = orderWhileDragging(order, id, dy);
      tops[id]!.set(withTiming(topsOf(next).get(id)!, timing));
      setLifted(null);
      setOrder(next);
    },
  );
  const height = HEIGHTS.reduce((sum, value) => sum + value + GAP, 0);
  return (
    <View style={{ height }}>
      {IDS.map((id) => (
        <GestureDetector key={id} gesture={gesture(id)}>
          <PositionedCard id={id} top={tops[id]!} lifted={lifted === id} label="B2 — positions Reanimated" />
        </GestureDetector>
      ))}
    </View>
  );
}

const MODES: readonly { readonly mode: Mode; readonly label: string }[] = [
  { mode: "A", label: "A — actuel" },
  { mode: "B1", label: "B1 — Reanimated" },
  { mode: "B2", label: "B2 — positions" },
];

export function ShiftPrototypeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>("A");
  const [round, setRound] = useState(0);
  return (
    <GestureHandlerRootView style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + spacing[16], paddingBottom: insets.bottom + spacing[24], paddingHorizontal: spacing[16] }}>
        <Text style={styles.title}>Déplacement des cartes — prototype e4</Text>
        <Text style={styles.help}>Appui long sur une carte, glisser, lâcher. Comparer le lâcher entre A, B1 et B2.</Text>
        <View style={styles.modes}>
          {MODES.map((item) => (
            <Pressable
              key={item.mode}
              onPress={() => {
                setMode(item.mode);
                setRound((value) => value + 1);
              }}
              style={[styles.mode, mode === item.mode ? styles.modeActive : null]}
              accessibilityRole="button"
              testID={`shift-prototype-mode-${item.mode}`}
            >
              <Text style={[styles.modeText, mode === item.mode ? styles.modeTextActive : null]}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => setRound((value) => value + 1)} style={styles.reset} accessibilityRole="button" testID="shift-prototype-reset">
          <Text style={styles.resetText}>Remettre l’ordre initial</Text>
        </Pressable>
        <View key={`${mode}-${round}`}>{mode === "A" ? <ModeA /> : mode === "B1" ? <ModeB1 /> : <ModeB2 />}</View>
        <Pressable onPress={() => router.back()} style={styles.reset} accessibilityRole="button">
          <Text style={styles.resetText}>Fermer</Text>
        </Pressable>
      </ScrollView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  title: { ...type.screenTitle, color: colors.textPrimary },
  help: { ...type.body, color: colors.textSecondary, marginTop: spacing[8] },
  modes: { flexDirection: "row", gap: spacing[8], marginTop: spacing[16] },
  mode: { flex: 1, paddingVertical: spacing[8], borderRadius: 8, borderWidth: 1, borderColor: colors.border, alignItems: "center" },
  modeActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  modeText: { ...type.body, color: colors.textPrimary },
  modeTextActive: { color: colors.surface },
  reset: { marginVertical: spacing[16], alignSelf: "flex-start" },
  resetText: { ...type.body, color: colors.primary },
  card: { borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing[16], justifyContent: "center" },
  cardText: { ...type.body, color: colors.textPrimary },
  cardHint: { ...type.label, color: colors.textSecondary },
  positioned: { position: "absolute", left: 0, right: 0 },
});
