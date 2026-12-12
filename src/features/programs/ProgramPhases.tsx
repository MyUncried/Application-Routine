import type { RefObject } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";
import { colors, spacing, type } from "@/shared/ui/tokens";

/**
 * Phases de l'écran du programme (lot 3 ; D-633, D-670, CE-PROG-02-C ; Figma PROG 16 `14232:25861`, PROG 17 `14068:26247`).
 *
 * - Sans phase : cadre « Sans phase » pleine largeur avec « + ».
 * - Avec phases : en-tête des phases (fond neutre ; sélection sur fond plus soutenu), nom et durée de chaque phase.
 * - Phase sélectionnée : carte Nom, Durée (nombre de périodes), « Supprimer la phase » (phase à venir, à l'enregistrement) ou
 *   « Terminer la phase » (phase en cours). [Volume prévu et réalisé : avec le comptage du plan, lot 4 — choix C20.]
 *
 * Composant de présentation : les mutations (domaine, `phaseMutations`) et les dialogues sont portés par l'écran.
 */

const t = strings.programs.phases;
/** Figma PROG 17 : en-tête des phases #EEF0F4, phase sélectionnée #D5D8E0, durée en gris. */
const FRAME = { backgroundColor: colors.background, borderRadius: 8, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border } as const;

export type PhaseTime = "PAST" | "CURRENT" | "FUTURE";

export type PhaseItem = {
  readonly id: string;
  readonly name: string;
  /** Durée affichée (« 2 semaines », « 10 jours »). */
  readonly durationText: string;
  readonly time: PhaseTime;
};

export function PhaseHeader({
  phases,
  selectedId,
  onSelect,
  onAddFirst,
  addAvailable,
  soleName,
  soleDuration,
}: {
  /** Sans phase : nom du programme et durée de la phase unique (recette du 12/12/2026). */
  readonly soleName: string;
  readonly soleDuration: string | null;
  readonly phases: readonly PhaseItem[];
  readonly selectedId: string | null;
  readonly onSelect: (id: string) => void;
  readonly onAddFirst: () => void;
  readonly addAvailable: boolean;
}) {
  if (phases.length === 0)
    return (
      // Recette du 12/12/2026 (Hermann : « Un programme sans phase à en faite une seule phase réelle - qui porte le nom du
      // programme. ») : cadre de la phase unique, nom du programme et durée, avec « + ». [Cadre « Sans phase » — remplacé.]
      <View style={[styles.header, styles.noPhase]} testID="program-phases-none">
        <View style={styles.soleText}>
          <Text style={styles.phaseName} numberOfLines={1} testID="program-phases-sole-name">
            {soleName}
          </Text>
          {soleDuration === null ? null : (
            <Text style={styles.phaseDuration} numberOfLines={1}>
              {soleDuration}
            </Text>
          )}
        </View>
        <Pressable
          onPress={onAddFirst}
          accessibilityRole="button"
          accessibilityLabel={t.addAccessibility}
          accessibilityState={{ disabled: !addAvailable }}
          hitSlop={spacing[12]}
          testID="program-phases-add"
        >
          <Text style={[styles.plus, addAvailable ? null : styles.plusUnavailable]}>+</Text>
        </Pressable>
      </View>
    );
  return (
    <View style={[styles.header, styles.phaseRow]} testID="program-phases">
      {phases.map((phase) => {
        const selected = phase.id === selectedId;
        return (
          <Pressable
            key={phase.id}
            onPress={() => onSelect(phase.id)}
            accessibilityRole="button"
            accessibilityLabel={`${phase.name}, ${phase.durationText}`}
            accessibilityState={{ selected }}
            style={[styles.phase, selected ? styles.phaseSelected : null]}
            testID={`program-phase-${phase.id}`}
          >
            <Text style={styles.phaseName} numberOfLines={1}>
              {phase.name}
            </Text>
            <Text style={styles.phaseDuration} numberOfLines={1}>
              {phase.durationText}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function PhaseCard({
  phase,
  periodsText,
  volumeText = null,
  onRename,
  onOpenDuration,
  durationAnchor,
  onDelete,
  onTerminate,
}: {
  readonly phase: PhaseItem;
  readonly periodsText: string;
  /** Volume (D-633, D-672) ; `null` : non calculable (pas de jour dans le programme). */
  readonly volumeText?: string | null;
  readonly onRename: (name: string) => void;
  readonly onOpenDuration: () => void;
  readonly durationAnchor: RefObject<View | null>;
  readonly onDelete: () => void;
  readonly onTerminate: () => void;
}) {
  return (
    <View style={styles.card} testID="program-phase-card">
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>{t.name}</Text>
        <TextInput
          value={phase.name}
          onChangeText={onRename}
          accessibilityLabel={t.nameAccessibility}
          style={styles.cardInput}
          returnKeyType="done"
          testID="program-phase-name"
        />
      </View>
      <View style={styles.separator} />
      <Pressable
        ref={durationAnchor}
        collapsable={false}
        onPress={phase.time === "PAST" ? undefined : onOpenDuration}
        accessibilityRole="button"
        accessibilityLabel={fillTemplate(t.durationAccessibility, { value: periodsText })}
        accessibilityState={{ disabled: phase.time === "PAST" }}
        style={styles.cardRow}
        testID="program-phase-duration"
      >
        <Text style={styles.cardLabel}>{t.duration}</Text>
        <Text style={phase.time === "PAST" ? styles.cardValueReadOnly : styles.cardValue}>{periodsText}</Text>
      </Pressable>
      {volumeText === null ? null : (
        <>
          <View style={styles.separator} />
          <View style={styles.cardRow} accessible accessibilityLabel={`${t.volume}, ${volumeText}`} testID="program-phase-volume">
            <Text style={styles.cardLabel}>{t.volume}</Text>
            <Text style={styles.volume} numberOfLines={1}>
              {volumeText}
            </Text>
          </View>
        </>
      )}
      {phase.time === "PAST" ? null : (
        <>
          <View style={styles.separator} />
          {phase.time === "FUTURE" ? (
            <Pressable onPress={onDelete} accessibilityRole="button" style={styles.cardRow} testID="program-phase-delete">
              <Text style={styles.destructive}>{t.delete}</Text>
            </Pressable>
          ) : (
            <Pressable onPress={onTerminate} accessibilityRole="button" style={styles.cardRow} testID="program-phase-terminate">
              <Text style={styles.action}>{t.terminate}</Text>
            </Pressable>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Recette du 12/12/2026 (Hermann, cadre des phases : « fond blanc, liseré fin » ; « il faut un espace entre le bord des cadres ») :
  // cadres blancs à liseré fin, séparés de 8 ; phase choisie : liseré bleu (comme la barre choisie du plan). [Bande grise #EEF0F4,
  // phase choisie sur fond #D5D8E0 — remplacé.]
  header: {},
  noPhase: { ...FRAME, minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingHorizontal: spacing[12] },
  // Texte centré sur le cadre : marge à gauche égale à la place du « + ».
  soleText: { flex: 1, alignItems: "center", paddingLeft: 22 },
  plus: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 22, lineHeight: 26, color: colors.primary },
  plusUnavailable: { color: colors.textSecondary },
  phaseRow: { flexDirection: "row", gap: spacing[8] },
  phase: { ...FRAME, flex: 1, minHeight: 40, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  phaseSelected: { borderColor: colors.primary, borderWidth: 1.5 },
  phaseName: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 13, color: colors.textPrimary },
  phaseDuration: { ...type.supporting, fontSize: 11, color: colors.textSecondary },
  card: { backgroundColor: colors.background, borderRadius: 12, overflow: "hidden" },
  cardRow: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing[16], gap: spacing[12] },
  cardLabel: { ...type.body, fontSize: 15, color: colors.textPrimary },
  cardInput: { flex: 1, textAlign: "right", fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.primary, padding: 0 },
  cardValue: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.primary },
  cardValueReadOnly: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.textPrimary },
  volume: { ...type.supporting, fontSize: 14, color: colors.textSecondary, flexShrink: 1, textAlign: "right" },
  destructive: { ...type.body, fontSize: 15, color: colors.danger },
  action: { ...type.body, fontSize: 15, color: colors.primary },
  separator: { height: 1, backgroundColor: colors.border, marginHorizontal: spacing[12] },
});
