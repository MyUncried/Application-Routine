import type { ReactNode, RefObject } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent, type TextStyle, type ViewStyle } from "react-native";

import { strings } from "@/shared/i18n";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { HeaderSeparator } from "@/shared/ui/ScreenShell";
import { colors, fixedRadii, minTouchTarget, spacing, type } from "@/shared/ui/tokens";

/**
 * Fiche Mouvement, nouvelle présentation (Hermann, 23/12/2026 : « Ok développe la nouvelle fiche de mouvement ») — cartes,
 * étiquettes de repères, consigne de sécurité et lignes de Classification. Figma page 510:101, `15763:28943` (haut),
 * `15763:29145` (bas), `15763:29427` (création vide), `15771:29058` (création activée). Rendu seul : les mécanismes (nom,
 * étapes, phases, médias, Catégorie, Zones, Niveau) restent ceux d'`ActivityEditorForm`. Valeurs sans jeton : constantes locales.
 */
const s = strings.screens.movement.sheet;

const CARD_SHADOW = "#1A1A26";
const SAFETY_SURFACE = "#FFF2E0";
const SAFETY_BORDER = "rgba(255, 141, 40, 0.35)";
const SAFETY_TEXT = "#B1540F";
const PHOTO_PILL_SURFACE = "rgba(20, 23, 31, 0.62)";

/** Le panneau de contenu recouvre le bas de la photo de 20, coins hauts arrondis de 20. */
export const MOVEMENT_PANEL_OVERLAP = 20;
/** Pastilles posées sur la photo : 12 au-dessus du panneau. */
export const PHOTO_PILL_BOTTOM = MOVEMENT_PANEL_OVERLAP + spacing[12];
/** Cadre média d'une création sans média (Figma 370 × 172). */
export const EMPTY_MEDIA_HEIGHT = 172;
/** Place de la photo en modification, tant qu'aucun média n'est ajouté. */
export const EMPTY_EDIT_PHOTO_HEIGHT = 212;
/** Place de la photo en consultation d'un mouvement sans média. */
export const EMPTY_CONSULT_PHOTO_HEIGHT = 132;

export function MovementCard({
  children,
  onLayout,
  testID,
}: {
  readonly children: ReactNode;
  readonly onLayout?: (event: LayoutChangeEvent) => void;
  readonly testID: string;
}) {
  return (
    <View style={styles.card} onLayout={onLayout} testID={testID}>
      {children}
    </View>
  );
}

export function CardSeparator() {
  return <View style={styles.separator} />;
}

/** En-tête d'un bloc : titre de carte, ou ligne simple de la création ; « + Ajouter » à droite tant que le bloc est vide. */
export function BlockHeader({
  title,
  subtitle,
  compact,
  onAdd,
  addDisabled = false,
  addAccessibilityLabel,
  titleTestID,
  addTestID,
}: {
  readonly title: string;
  readonly subtitle?: string | undefined;
  /** Création : libellé Regular 14 au lieu du titre de carte. */
  readonly compact: boolean;
  /** `null` : bloc activé ou renseigné, sans « + Ajouter ». */
  readonly onAdd: (() => void) | null;
  readonly addDisabled?: boolean;
  readonly addAccessibilityLabel: string;
  readonly titleTestID: string;
  readonly addTestID: string;
}) {
  return (
    <View style={[styles.blockHeader, compact ? styles.blockHeaderCompact : null]}>
      <View style={styles.flexible}>
        <Text style={compact ? styles.rowTitle : styles.cardTitle} accessibilityRole="header" testID={titleTestID}>
          {title}
        </Text>
        {subtitle !== undefined ? <Text style={styles.cardSubtitle}>{subtitle}</Text> : null}
      </View>
      {onAdd !== null ? (
        <Pressable
          onPress={onAdd}
          disabled={addDisabled}
          accessibilityRole="button"
          accessibilityLabel={addAccessibilityLabel}
          accessibilityState={{ disabled: addDisabled }}
          hitSlop={ADD_HIT_SLOP}
          style={styles.addAction}
          testID={addTestID}
        >
          <KodjoIcon name="action-add" size={ADD_ICON_SIZE} tintColor={addDisabled ? colors.disabled : colors.primary} />
          <Text style={[styles.addLabel, addDisabled ? styles.unavailableText : null]}>{s.add}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Repères : une seule ligne, qui défile horizontalement si la place manque ; affichage seul. */
export function MovementTags({
  category,
  zones,
  equipment,
}: {
  readonly category: { readonly name: string; readonly color: string | null } | null;
  readonly zones: readonly { readonly id: string; readonly name: string }[];
  readonly equipment: string | null;
}) {
  if (category === null && zones.length === 0 && equipment === null) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={styles.tagsFrame}
      contentContainerStyle={styles.tags}
      testID="movement-tags"
    >
      {category !== null ? (
        <View style={styles.tag} testID="movement-tag-category">
          <View style={[styles.categoryDot, { backgroundColor: category.color ?? colors.disabled }]} />
          <Text style={styles.tagText}>{category.name}</Text>
        </View>
      ) : null}
      {zones.map((zone) => (
        <View key={zone.id} style={styles.tag} testID={`movement-tag-zone-${zone.id}`}>
          <Text style={styles.tagText}>{zone.name}</Text>
        </View>
      ))}
      {equipment !== null ? (
        <View style={styles.tag} testID="movement-tag-equipment">
          <KodjoIcon name="movement-equipment" />
          <Text style={styles.tagText}>{equipment}</Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

/** Consigne de sécurité : symbole et texte, sans titre visible (Hermann, 23/12/2026) ; titre conservé pour VoiceOver. */
export function MovementSafetyNote({ text }: { readonly text: string }) {
  return (
    <View style={styles.safety} accessible accessibilityLabel={`${s.safetyLabel}. ${text}`} testID="movement-safety-note">
      <KodjoIcon name="library-warning" size={SAFETY_ICON_SIZE} tintColor={SAFETY_TEXT} />
      <Text style={styles.safetyText}>{text}</Text>
    </View>
  );
}

/**
 * Ligne de Classification. `onPress` : ligne touchable (Catégorie, Zones), « Définir » ou valeur, et chevron.
 * `unavailable` : champ pas encore développé (Matériel, Spécialité, Familles gestuelles) — grisé, sans action.
 */
export function ClassificationRow({
  label,
  value,
  placeholder,
  dotColor,
  consult,
  onPress,
  disabled = false,
  unavailable = false,
  expanded,
  accessibilityLabel,
  pressableRef,
  trailing,
  valueTestID,
  testID,
}: {
  readonly label: string;
  readonly value: string | null;
  readonly placeholder: string;
  readonly dotColor?: string | undefined;
  readonly consult: boolean;
  readonly onPress?: () => void;
  readonly disabled?: boolean;
  readonly unavailable?: boolean;
  readonly expanded?: boolean;
  readonly accessibilityLabel?: string;
  readonly pressableRef?: RefObject<View | null>;
  /** Remplace la valeur (menu Niveau d'une variante en création). */
  readonly trailing?: ReactNode;
  readonly valueTestID?: string;
  readonly testID: string;
}) {
  const style = [styles.classificationRow, consult ? styles.classificationRowConsult : null];
  const content = (
    <>
      <Text style={[styles.rowTitle, consult ? styles.rowTitleConsult : null, unavailable ? styles.unavailableText : null]}>{label}</Text>
      {trailing !== undefined ? (
        trailing
      ) : (
        <View style={styles.rowValue}>
          {dotColor !== undefined ? <View style={[styles.categoryDot, { backgroundColor: dotColor }]} /> : null}
          <Text
            style={[
              styles.valueText,
              value === null || unavailable ? styles.missingText : null,
              value === null && !consult && onPress !== undefined ? styles.defineText : null,
              value === null && (unavailable || (disabled && !consult)) ? styles.unavailableText : null,
            ]}
            testID={valueTestID}
          >
            {value ?? placeholder}
          </Text>
          {consult ? null : (
            <KodjoIcon name="chevron-aller-modale" tintColor={unavailable || disabled ? colors.disabled : colors.textSecondary} />
          )}
        </View>
      )}
    </>
  );
  if (onPress === undefined) {
    return trailing !== undefined ? (
      <View style={style} testID={testID}>
        {content}
      </View>
    ) : (
      <View
        style={style}
        accessible
        accessibilityLabel={accessibilityLabel ?? `${label}, ${value ?? placeholder}`}
        accessibilityState={unavailable ? { disabled: true } : undefined}
        testID={testID}
      >
        {content}
      </View>
    );
  }
  return (
    <Pressable
      ref={pressableRef}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ expanded: expanded ?? false, ...(disabled ? { disabled: true } : {}) }}
      style={style}
      testID={testID}
    >
      {content}
    </Pressable>
  );
}

/** Tuile « Ajouter un média » : cadre pointillé en création. */
export function AddMediaContent() {
  return (
    <View style={styles.addMedia}>
      <KodjoIcon name="movement-media-add" tintColor={colors.primary} />
      <Text style={styles.addLabel}>{s.addMedia}</Text>
    </View>
  );
}

const ADD_ICON_SIZE = 18;
const ADD_HIT_SLOP = { top: (minTouchTarget - 20) / 2, bottom: (minTouchTarget - 20) / 2, left: spacing[12], right: spacing[12] } as const;
const SAFETY_ICON_SIZE = 18;

/** Styles posés sur les composants partagés (pastille Niveau, compteur, tuile d'ajout). */
/**
 * En-tête des fiches de mouvement (Hermann, 23/12/2026) : posé sur la photo (`floating`), sans fond tant qu'elle est visible
 * (`bare`), puis barre pleine avec son filet. Contenu : l'en-tête existant, inchangé.
 */
export function MovementSheetHeader({ floating, bare, children }: { floating: boolean; bare: boolean; children: ReactNode }) {
  return (
    <View style={[floating ? styles.floatingHeader : null, bare ? null : styles.solidHeader]} testID="movement-header">
      {children}
    </View>
  );
}

/** Filet sous l'en-tête, absent tant que celui-ci est posé sur la photo. */
export function MovementSheetHeaderSeparator({ bare }: { bare: boolean }) {
  return bare ? null : <HeaderSeparator />;
}

export const movementSheetStyles = StyleSheet.create({
  photoPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[6],
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[6],
    borderRadius: fixedRadii[16],
    backgroundColor: PHOTO_PILL_SURFACE,
  },
  photoPillText: { ...type.supporting, fontFamily: "Inter_500Medium", fontWeight: "500", color: colors.background },
  photoCounter: {
    ...type.supporting,
    fontFamily: "Inter_500Medium",
    fontWeight: "500",
    left: undefined,
    right: spacing[16],
    bottom: PHOTO_PILL_BOTTOM,
    color: colors.background,
    backgroundColor: PHOTO_PILL_SURFACE,
    borderRadius: fixedRadii[14],
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[6],
  },
  frameCounter: { right: spacing[12], bottom: spacing[12] },
  addMediaFrame: { borderRadius: fixedRadii[16], borderWidth: 1, borderStyle: "dashed", borderColor: colors.disabled, backgroundColor: colors.surfaceSubtle },
  addMediaPlain: { backgroundColor: colors.surfaceSubtle },
  levelRowValue: { flexDirection: "row", alignItems: "center", gap: spacing[6] },
  levelRowText: { ...type.body, color: colors.textPrimary },
});

const flexRow: ViewStyle = { flexDirection: "row", alignItems: "center" };
const body14: TextStyle = { ...type.body, color: colors.textPrimary };

const styles = StyleSheet.create({
  // Au-dessus du corps et du panneau des mouvements proposés, sous le voile du menu Niveau.
  floatingHeader: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 3 },
  solidHeader: { backgroundColor: colors.surfaceSubtle },
  flexible: { flex: 1 },
  card: {
    backgroundColor: colors.background,
    borderRadius: fixedRadii[12],
    padding: spacing[16],
    shadowColor: CARD_SHADOW,
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 10,
    elevation: 2,
  },
  separator: { height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.border },
  blockHeader: { ...flexRow, gap: spacing[12] },
  blockHeaderCompact: { minHeight: minTouchTarget },
  cardTitle: { ...type.cardTitle, color: colors.textPrimary },
  cardSubtitle: { ...type.supporting, color: colors.textSecondary, marginTop: 2 },
  rowTitle: { ...body14, flexShrink: 0 },
  rowTitleConsult: { color: colors.textSecondary },
  addAction: { ...flexRow, gap: spacing[4] },
  addLabel: { ...type.label, color: colors.primary },
  tagsFrame: { marginHorizontal: -spacing[16], flexGrow: 0 },
  tags: { gap: spacing[8], paddingHorizontal: spacing[16] },
  tag: {
    ...flexRow,
    gap: spacing[6],
    paddingVertical: 7,
    paddingHorizontal: spacing[10],
    borderRadius: fixedRadii[8],
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  tagText: { ...type.supporting, fontFamily: "Inter_500Medium", fontWeight: "500", color: colors.textPrimary },
  categoryDot: { width: 12, height: 12, borderRadius: 6 },
  safety: {
    ...flexRow,
    gap: spacing[10],
    paddingVertical: spacing[14],
    paddingHorizontal: spacing[16],
    borderRadius: fixedRadii[12],
    borderWidth: 1,
    borderColor: SAFETY_BORDER,
    backgroundColor: SAFETY_SURFACE,
  },
  safetyText: { ...type.body, flex: 1, color: SAFETY_TEXT },
  classificationRow: { ...flexRow, justifyContent: "space-between", gap: spacing[16], minHeight: minTouchTarget, paddingVertical: spacing[8] },
  classificationRowConsult: { minHeight: 40 },
  rowValue: { ...flexRow, flex: 1, justifyContent: "flex-end", gap: spacing[8] },
  valueText: { ...body14, flexShrink: 1, textAlign: "right" },
  defineText: { ...type.button, color: colors.primary },
  missingText: { color: colors.textSecondary },
  // Champs pas encore développés (Hermann, 23/12/2026 : « affiche mais laisse pour l'instant en grisé »).
  unavailableText: { color: colors.disabled },
  addMedia: { alignItems: "center", justifyContent: "center", gap: spacing[8] },
});
