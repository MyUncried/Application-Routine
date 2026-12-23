import { StyleSheet, View } from "react-native";

import { colors } from "@/shared/ui/tokens";

/**
 * Chevron des cartes du catalogue des Mouvements (Figma `15780:31057`, `15780:31059`) : vers la droite (ouvre la fiche, 5 × 10)
 * ou vers le bas (déploie la pile, 10 × 5). Tracé en vues, pour apparaître dans la même image que la carte.
 */
export function CardChevron({ direction, testID }: { readonly direction: "RIGHT" | "DOWN"; readonly testID: string }) {
  return (
    <View style={styles.frame} accessible={false} testID={testID}>
      <View style={[styles.arms, direction === "RIGHT" ? styles.right : styles.down]} />
    </View>
  );
}

/** Côté du carré dont deux bords dessinent le chevron : diagonale de 10. */
const SIDE = 10 / Math.SQRT2 + 1;

const styles = StyleSheet.create({
  frame: { width: 14, height: 14, alignItems: "center", justifyContent: "center" },
  arms: { width: SIDE, height: SIDE, borderRightWidth: 1.75, borderBottomWidth: 1.75, borderColor: colors.textSecondary },
  // Le carré est décalé d'un quart de diagonale pour centrer la pointe.
  right: { transform: [{ translateX: -2.5 }, { rotate: "-45deg" }] },
  down: { transform: [{ translateY: -2.5 }, { rotate: "45deg" }] },
});
