import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { EditableValuePill, TEXT_TERTIARY } from "@/features/sessions/CompositionSequence";
import { strings } from "@/shared/i18n";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { colors, spacing, type } from "@/shared/ui/tokens";

/**
 * D-638 (DSF `DSF-CIRCUIT-CYCLE-LISTE-DEROULE-2026-12-02.md` §1 ; réponse de Hermann du 03/12/2026, « Valeur propre au Circuit ») :
 * **ligne « Repos entre les tours »**, dernière ligne d'un Circuit de plusieurs tours — élément de type repos, pas une information
 * de l'en-tête :
 * - sablier encerclé centré sur le rail : rond de 20, trait `#7A7A80`, sablier « Récupération » (`recovery-hourglass`, icône
 *   existante du manifeste, `8328:41087`) dessiné à 11 ;
 * - libellé « Repos entre les tours » à l'abscisse du texte des cartes ;
 * - trait horizontal du style du rail (1,33, `#7A7A80`) ;
 * - durée modifiable alignée à droite (pastille « Valeur modifiable » existante, Inter SemiBold 13 bleu).
 *
 * Toucher de la rangée : saisie en place de la durée (`editor`, case `InlineDurationField` de la Composition, même mécanisme que la
 * durée d'un Circuit porteur et les bornes de la Séance — clavier numérique et barre Précédent / Suivant / Fermer).
 */
export const CIRCUIT_REST_RING_DIAMETER = 20;
const CIRCUIT_REST_STROKE = 1.33;
const CIRCUIT_REST_ICON = 11;
/** Hauteur de la rangée : celle d'une borne (24, contenu centré). */
const CIRCUIT_REST_ROW_HEIGHT = 24;
/** Retrait de droite de la pastille : alignée sur les cadres de valeurs des paramètres des mouvements (recette du 08/12/2026). */
export const CIRCUIT_REST_TRAILING_INSET = spacing[8];
/** Cible tactile portée à 44 (marges négatives compensées, comme `BoundaryStep`). */
const TOUCH_EXTENT = (44 - CIRCUIT_REST_ROW_HEIGHT) / 2;

export function CircuitRestLine({
  value,
  railCenterX,
  labelInset,
  onPress,
  editor,
  disabled = false,
  missing = false,
  testID,
}: {
  /** Durée affichée, déjà formatée. */
  readonly value: string;
  /** Centre du rail dans le repère de la rangée. */
  readonly railCenterX: number;
  /** Abscisse du libellé (texte des cartes) dans le repère de la rangée. */
  readonly labelInset: number;
  readonly onPress: () => void;
  /** Case de saisie en place, posée à la place de la pastille pendant la saisie. */
  readonly editor?: ReactNode;
  readonly disabled?: boolean;
  /** Recette du 04/12/2026 (remarque l) : aucun repos réglé — trait sur fond rouge, sans valeur par défaut. */
  readonly missing?: boolean;
  readonly testID: string;
}) {
  const label = strings.screens.composition.circuit.restBetweenRounds;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityValue={{ text: value }}
      style={styles.row}
      testID={testID}
    >
      <View
        pointerEvents="none"
        style={[styles.ring, { left: railCenterX - CIRCUIT_REST_RING_DIAMETER / 2, top: TOUCH_EXTENT + (CIRCUIT_REST_ROW_HEIGHT - CIRCUIT_REST_RING_DIAMETER) / 2 }]}
        testID={`${testID}-ring`}
      >
        <KodjoIcon name="recovery-hourglass" size={CIRCUIT_REST_ICON} testID={`${testID}-icon`} />
      </View>
      <View style={{ width: labelInset }} />
      <Text style={styles.label} numberOfLines={1} testID={`${testID}-label`}>
        {label}
      </Text>
      <View style={styles.trait} testID={`${testID}-trait`} />
      {editor ?? <EditableValuePill value={value} missing={missing} testID={`${testID}-value`} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    height: CIRCUIT_REST_ROW_HEIGHT + 2 * TOUCH_EXTENT,
    marginVertical: -TOUCH_EXTENT,
    // Recette iPhone du 08/12/2026 (Hermann : « Champ "Repos entre les tours" : il doit être aligné à droite avec les autres cadres de
    // valeurs des paramètres du mouvement ») : cadres de valeurs des paramètres à 12 du bord de la carte ; la rangée, dans la colonne,
    // est à 4 en deçà de ce bord (débord des cartes, `CARD_OUTSET`) — retrait de 8. [Pastille au bord de la colonne — remplacé.]
    paddingRight: CIRCUIT_REST_TRAILING_INSET,
  },
  ring: {
    position: "absolute",
    width: CIRCUIT_REST_RING_DIAMETER,
    height: CIRCUIT_REST_RING_DIAMETER,
    borderRadius: CIRCUIT_REST_RING_DIAMETER / 2,
    borderWidth: CIRCUIT_REST_STROKE,
    borderColor: TEXT_TERTIARY,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    ...type.label,
    color: colors.textLabel,
    flexShrink: 1,
  },
  trait: {
    flex: 1,
    height: CIRCUIT_REST_STROKE,
    backgroundColor: TEXT_TERTIARY,
    marginHorizontal: spacing[8],
  },
});
