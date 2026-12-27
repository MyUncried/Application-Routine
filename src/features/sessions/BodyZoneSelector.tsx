import { Pressable, StyleSheet, Text, View } from "react-native";

import type { BodyZone } from "@/domain/body-zones/BodyZone";
import type { Silhouette } from "@/domain/preferences/Profile";
import { strings } from "@/shared/i18n";
import { BodyZoneIcon } from "@/shared/ui/BodyZoneIcon";
import { ENTRY_MENU_ACTION } from "@/shared/ui/entryMenuAction";
import { colors, minTouchTarget, spacing, type } from "@/shared/ui/tokens";

/**
 * Marge tactile invisible portant chaque pastille (hauteur visuelle ≈ 36,
 * `type.body` + paddings) à la cible minimale `48 × 48` sans en agrandir la
 * taille visuelle (doc12 §Dimensions structurantes, doc13 §3.3 ; CE-T01-11
 * prévoit explicitement ce patron : « hauteur visuelle 30, cible tactile
 * minimale 48 »). Correction — audit `T01_S01_S08_CONFORMITY_AUDIT_20260902.md`.
 */
const TAG_VISUAL_HEIGHT = spacing[8] * 2 + type.body.lineHeight;
const TAG_HIT_SLOP = Math.max(0, Math.ceil((minTouchTarget - TAG_VISUAL_HEIGHT) / 2));

export type BodyZoneSelectorProps = {
  /**
   * Référentiel à afficher — jamais codé en dur ici (D-093) : fourni par
   * l'appelant. V2-PRE-1 (plan §3.1, UI-1652FFC3B512) : le référentiel
   * persistant (`BodyZoneRepository`), jamais `BODY_ZONES` (source de seed
   * historique uniquement).
   */
  zones: readonly BodyZone[];
  selectedIds: readonly string[];
  onToggle: (zoneId: string) => void;
  accessibilityLabel: string;
  /**
   * V2-PRE-2 (plan §6.5, T13, CE-UI-09 L2805) : silhouette du Profil —
   * affiche l'icône de Zone correspondante devant chaque nom. `undefined`
   * (défaut) n'affiche aucune icône, pour les appels hors modale de
   * référentiel qui n'ont pas cette information à disposition.
   */
  silhouette?: Silhouette | null;
  /** V2-PRE-2 (D4/D-259) : appui long sur une Zone — modale de référentiel uniquement, `undefined` sinon (aucun appui long, comportement inchangé). */
  onLongPressZone?: (zone: BodyZone) => void;
  /**
   * PRE-4 story 4.6 (FR-22-09, AC8) : action accessible « Modifier ou supprimer », alternative
   * à l'appui long — feuille de référentiel uniquement (l'appelant y applique ses gardes),
   * `undefined` sinon (aucune action).
   */
  onEntryMenuAction?: (zone: BodyZone) => void;
  /** Autre référentiel de même forme (Matériel, 24/12/2026) : identifiants de test et nom accessible d'une valeur retirée. */
  testIDPrefix?: string;
  retiredAccessibilityLabel?: string;
  /**
   * Limite de la feuille atteinte (Spécialités, Hermann, 27/12/2026 : « Quand trois sont cochées, les autres sont grisées ») : les
   * valeurs non cochées sont grisées et ne se cochent plus ; les cochées restent décochables. Absent : comportement inchangé.
   */
  uncheckedDisabled?: boolean;
};

/**
 * Sélection multiple des Zones corporelles d'un Exercice (T01-S08, D-093).
 * Composant de présentation pur, sans connaissance du contenu du
 * référentiel — reçoit `zones` en prop, ne l'importe jamais lui-même
 * (arbitrage A, plan §COMPRÉHENSION : « jamais codée en dur dans
 * `ExerciseScreen.tsx` », étendu ici au composant de sélection lui-même).
 *
 * Le conteneur ne porte aucun `accessibilityRole` (revue PR #9,
 * https://github.com/MyUncried/Application-Routine/pull/9#pullrequestreview-5044116021,
 * KODJO-CMD-0002) : `radiogroup` signifie un choix exclusif et contredit la
 * multisélection réelle (chaque zone reste un `checkbox` indépendant, avec
 * son propre `accessibilityState.checked`) ; un `View` par défaut
 * (`accessible` non positionné) laisse chaque enfant exposé
 * individuellement, sans intercaler de nœud d'accessibilité intermédiaire
 * susceptible d'en perturber l'exposition.
 */
export function BodyZoneSelector({
  zones,
  selectedIds,
  onToggle,
  accessibilityLabel,
  silhouette,
  onLongPressZone,
  onEntryMenuAction,
  testIDPrefix = "body-zone-selector",
  retiredAccessibilityLabel = strings.referenceData.bodyZone.retiredAccessibilityLabel,
  uncheckedDisabled = false,
}: BodyZoneSelectorProps) {
  return (
    <View style={styles.container} accessibilityLabel={accessibilityLabel} testID={testIDPrefix}>
      {zones.map((zone) => {
        const isSelected = selectedIds.includes(zone.id);
        // PRE-4, décision Q53 : une Zone retirée n'est listée par l'appelant que si elle est
        // affectée à l'Exercice. Fond `dangerSurface`, sans mention visible ; le nom accessible
        // porte l'état (jamais la couleur seule) ; ni appui long ni action « Modifier ou
        // supprimer » : elle se garde, se remplace ou se retire, elle ne se modifie plus.
        const isRetired = !zone.isActive;
        const entryMenuAction = isRetired ? undefined : onEntryMenuAction;
        const isDisabled = uncheckedDisabled && !isSelected;
        return (
          <Pressable
            key={zone.id}
            onPress={() => onToggle(zone.id)}
            // Absent hors limite : l'état accessible reste celui d'avant (`{ checked }` seul).
            {...(isDisabled ? { disabled: true } : {})}
            onLongPress={onLongPressZone && !isRetired ? () => onLongPressZone(zone) : undefined}
            accessibilityRole="checkbox"
            accessibilityState={isDisabled ? { checked: isSelected, disabled: true } : { checked: isSelected }}
            accessibilityLabel={
              isRetired
                ? retiredAccessibilityLabel.replace("{name}", () => zone.name)
                : zone.name
            }
            // PRE-4 story 4.6 (FR-22-09, AC8) : avec `onEntryMenuAction` (feuille de référentiel
            // seulement), une action accessible ouvre le menu de l'appui long, sans maintien.
            // Sans lui, aucune action : rendu et comportement inchangés.
            accessibilityActions={
              entryMenuAction
                ? [{ name: ENTRY_MENU_ACTION, label: strings.referenceData.longPressDialog.accessibilityAction }]
                : undefined
            }
            onAccessibilityAction={
              entryMenuAction
                ? (event) => {
                    if (event.nativeEvent.actionName === ENTRY_MENU_ACTION) entryMenuAction(zone);
                  }
                : undefined
            }
            hitSlop={TAG_HIT_SLOP}
            style={[styles.tag, isSelected ? styles.tagSelected : null, isRetired ? styles.tagRetired : null, isDisabled ? styles.tagDisabled : null]}
            testID={`${testIDPrefix}-tag-${zone.id}`}
          >
            {silhouette !== undefined ? (
              <BodyZoneIcon silhouette={silhouette} size={16} testID={`${testIDPrefix}-icon-${zone.id}`} />
            ) : null}
            <Text style={[styles.tagLabel, isSelected ? styles.tagLabelSelected : null]}>
              {zone.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[8],
  },
  tag: {
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[8],
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tagSelected: {
    borderColor: colors.selection,
    backgroundColor: colors.selectionSurface,
  },
  // Q53 : fond rouge clair d'une Zone retirée affectée, cochée ou non ; bordure et texte
  // suivent l'état coché comme pour toute Zone.
  tagRetired: {
    backgroundColor: colors.dangerSurface,
  },
  // État désactivé des puces des filtres (`FilterChip`, puce à 0 : opacité 0,4), repris pour une valeur au-delà de la limite.
  tagDisabled: {
    opacity: 0.4,
  },
  tagLabel: {
    ...type.body,
    color: colors.textPrimary,
  },
  tagLabelSelected: {
    color: colors.selection,
  },
});
