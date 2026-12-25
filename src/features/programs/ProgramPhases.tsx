import type { RefObject } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";
import { FadeText } from "@/shared/ui/Fade";
import { colors, spacing, type } from "@/shared/ui/tokens";
import { valueFieldColors } from "@/shared/ui/valueField";

/**
 * Phases de l'écran du programme (lot 3 ; D-633, D-670, CE-PROG-02-C ; Figma PROG 16 `14232:25861`, PROG 17 `14068:26247`).
 *
 * - Phase unique (P-1 à P-3, 12/12/2026) : cadre pleine largeur, sélectionnable, avec « + ». [Cadre « Sans phase » — remplacé.]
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
  /** Nom affiché : celui de la phase, ou celui du programme s'il est vide (P-2). */
  readonly name: string;
  /** Nom enregistré de la phase (vide par défaut, P-2) ; champ de la carte. */
  readonly storedName: string;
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
}: {
  readonly phases: readonly PhaseItem[];
  readonly selectedId: string | null;
  readonly onSelect: (id: string) => void;
  /** « + » de la phase unique : la coupe au milieu (P-4). */
  readonly onAddFirst: () => void;
  readonly addAvailable: boolean;
}) {
  const sole = phases.length === 1 ? phases[0]! : null;
  if (sole !== null)
    return (
      // P-1, P-3 (Hermann, 12/12/2026 : « Oui, phase réelle. Un programme a toujours au moins une phase. » ; « Toucher le cadre le
      // sélectionne et ouvre la carte ») : cadre de la phase unique, nom (celui du programme si vide) et durée, avec « + ».
      // [Cadre « Sans phase » ; puis, le matin même, cadre non sélectionnable au nom du programme — remplacés.]
      <View style={[styles.header, styles.soleRow, sole.id === selectedId ? styles.phaseSelected : null]} testID="program-phases-sole">
        <Pressable
          onPress={() => onSelect(sole.id)}
          accessibilityRole="button"
          accessibilityLabel={`${sole.name}, ${sole.durationText}`}
          accessibilityState={{ selected: sole.id === selectedId }}
          style={styles.soleText}
          testID={`program-phase-${sole.id}`}
        >
          <Text style={[styles.phaseName, sole.id === selectedId ? styles.phaseTextSelected : null]} numberOfLines={1} testID="program-phases-sole-name">
            {sole.name}
          </Text>
          <Text style={[styles.phaseDuration, sole.id === selectedId ? styles.phaseTextSelected : null]} numberOfLines={1}>
            {sole.durationText}
          </Text>
        </Pressable>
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
            <Text style={[styles.phaseName, selected ? styles.phaseTextSelected : null]} numberOfLines={1}>
              {phase.name}
            </Text>
            <Text style={[styles.phaseDuration, selected ? styles.phaseTextSelected : null]} numberOfLines={1}>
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
  terminable = true,
  terminateLabel,
  terminatedManually = false,
  onNameFocus,
  onNameBlur,
  onNamePressIn,
  sole = false,
  namePlaceholder,
  placeholderMuted = false,
  duplicateName = false,
}: {
  /** Recette du 18/12/2026, constat c : une autre phase du programme porte déjà ce nom (message sous le champ Nom). */
  readonly duplicateName?: boolean;
  /** D-703 : libellé gris « Phase N » d'une phase sans nom (phases affichées). [Nom du programme en bleu (P-2) — remplacé pour ce cas.] */
  readonly placeholderMuted?: boolean;
  /**
   * Phase unique (P-3, Hermann, 12/12/2026 : « Nom […], Durée […], Volume. Ni Supprimer ni Terminer la phase. »). Hermann, 18/12/2026 :
   * « on doit pouvoir modifier la durée de la première phase (quand elle est seule) sur l'écran programme ». [Durée « celle du
   * programme, lecture seule, grisée » — remplacé.]
   */
  readonly sole?: boolean;
  /** Nom affiché quand le nom de la phase est vide : celui du programme (P-2). */
  readonly namePlaceholder: string;
  readonly phase: PhaseItem;
  readonly periodsText: string;
  /** Volume (D-633, D-672) ; `null` : non calculable (pas de jour dans le programme). */
  readonly volumeText?: string | null;
  readonly onRename: (name: string) => void;
  readonly onOpenDuration: () => void;
  readonly durationAnchor: RefObject<View | null>;
  readonly onDelete: () => void;
  readonly onTerminate: () => void;
  /** Recette du 15/12/2026, point 95 : « Terminer la phase » sans effet (la phase finit déjà cette semaine) : ligne masquée. */
  readonly terminable?: boolean;
  /** D-703 (22/12/2026) : « Terminer le programme » sur la dernière phase en fin fixe ; par défaut « Terminer la phase ». */
  readonly terminateLabel?: string;
  /**
   * Recette du 25/12/2026, point F (Hermann : « Il faut que l'option soit « Phase terminée manuellement », grisée et inactive ») : phase
   * en cours déjà terminée par « Terminer la phase ».
   */
  readonly terminatedManually?: boolean;
  /** Constat d (18/12/2026) : saisie du nom commencée / finie (le plan figé suit le clavier). */
  readonly onNameFocus?: () => void;
  readonly onNameBlur?: () => void;
  /** Toucher du champ Nom, avant l'ouverture du clavier. */
  readonly onNamePressIn?: () => void;
}) {
  return (
    <View style={styles.card} testID="program-phase-card">
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>{t.name}</Text>
        <TextInput
          value={phase.storedName}
          placeholder={namePlaceholder}
          placeholderTextColor={placeholderMuted ? colors.textSecondary : colors.primary}
          onChangeText={onRename}
          accessibilityLabel={t.nameAccessibility}
          style={styles.cardInput}
          returnKeyType="done"
          onFocus={onNameFocus}
          onPressIn={onNamePressIn}
          onBlur={onNameBlur}
          testID="program-phase-name"
        />
      </View>
      {duplicateName ? (
        <FadeText style={styles.nameError} accessibilityLiveRegion="polite" testID="program-phase-name-duplicate">
          {t.duplicateName}
        </FadeText>
      ) : null}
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
      {sole || phase.time === "PAST" || (phase.time === "CURRENT" && !terminable) ? null : (
        <>
          <View style={styles.separator} />
          {phase.time === "FUTURE" ? (
            <Pressable onPress={onDelete} accessibilityRole="button" style={styles.cardRow} testID="program-phase-delete">
              <Text style={styles.destructive}>{t.delete}</Text>
            </Pressable>
          ) : terminatedManually ? (
            <View accessible accessibilityRole="button" accessibilityState={{ disabled: true }} style={styles.cardRow} testID="program-phase-terminated">
              <Text style={styles.actionDisabled}>{t.terminatedManually}</Text>
            </View>
          ) : (
            <Pressable onPress={onTerminate} accessibilityRole="button" style={styles.cardRow} testID="program-phase-terminate">
              <Text style={styles.action}>{terminateLabel ?? t.terminate}</Text>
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
  soleRow: { ...FRAME, minHeight: 40, flexDirection: "row", alignItems: "center", paddingHorizontal: spacing[12] },
  // Texte centré sur le cadre : marge à gauche égale à la place du « + ».
  soleText: { flex: 1, alignItems: "center", justifyContent: "center", alignSelf: "stretch", paddingLeft: 22 },
  plus: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 22, lineHeight: 26, color: colors.primary },
  plusUnavailable: { color: colors.textSecondary },
  phaseRow: { flexDirection: "row", gap: spacing[8] },
  phase: { ...FRAME, flex: 1, minHeight: 40, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  // Hermann, 15/12/2026 : « Écran Programme, appui sur une phase : ne pas changer la couleur de fond, mais écrire le texte en bleu KODJO avec liseré bleu aussi plus épais ». [Liseré bleu de 1,5, texte inchangé — remplacé.]
  phaseSelected: { borderColor: colors.primary, borderWidth: 2 },
  phaseTextSelected: { color: colors.primary },
  phaseName: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 13, color: colors.textPrimary },
  phaseDuration: { ...type.supporting, fontSize: 11, color: colors.textSecondary },
  card: { backgroundColor: colors.background, borderRadius: 12, overflow: "hidden" },
  // Hermann, 13/12/2026 : « appui sur la phase : réduire un peu la hauteur des lignes du cadre sous le plan ». [44 — remplacé.]
  cardRow: { minHeight: 38, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing[16], gap: spacing[12] },
  cardLabel: { ...type.body, fontSize: 15, color: colors.textPrimary },
  cardInput: { flex: 1, textAlign: "right", fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.primary, padding: 0 },
  cardValue: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.primary },
  cardValueReadOnly: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.textPrimary },
  volume: { ...type.supporting, fontSize: 14, color: colors.textSecondary, flexShrink: 1, textAlign: "right" },
  destructive: { ...type.body, fontSize: 15, color: colors.danger },
  nameError: { ...type.supporting, color: colors.danger, paddingHorizontal: spacing[16], paddingBottom: spacing[8] },
  action: { ...type.body, fontSize: 15, color: colors.primary },
  actionDisabled: { ...type.body, fontSize: 15, color: valueFieldColors.disabled },
  separator: { height: 1, backgroundColor: colors.border, marginHorizontal: spacing[12] },
});
