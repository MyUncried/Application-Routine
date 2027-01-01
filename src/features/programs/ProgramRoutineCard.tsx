import { Pressable, StyleSheet, Text, View } from "react-native";

import { strings } from "@/shared/i18n";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { colors, spacing, type } from "@/shared/ui/tokens";

import type { RoutineLevelsLine } from "./routineCardPresentation";

/**
 * Carte de la routine sélectionnée dans la frise au jour (lot 4 ; D-633, CE-PROG-02-C *Routine sélectionnée*).
 *
 * D-727 (Hermann, 29/12/2026 ; Figma PROG 18e `16158:30627`) : « Nom de la routine sur une ligne, tronqué. Dessous, en gris 12 : le nom
 * de la séance si elle est unique et que son nom diffère de celui de la routine, ou les noms des séances s'il y en a plusieurs » ; « Deux
 * lignes touchables en entier, sans titre, chacune avec une icône à gauche et un chevron gris › centré verticalement à droite, sans mot
 * « Modifier » » — Planification (calendrier) et Paliers (marches) ; seul « Ajouter des paliers » est en bleu. [Recette du 13/12/2026 :
 * nom sur deux lignes, « Planning : » et « Paliers : » suivis d'une synthèse, toute la carte ouvrant la planification — remplacé.]
 */
export function ProgramRoutineCard({
  name,
  sessions,
  planning,
  levels,
  onPlanning,
  onLevels,
  planningAccessibilityLabel,
  levelsAccessibilityLabel,
}: {
  readonly name: string;
  readonly sessions: string | null;
  readonly planning: { readonly rhythm: string; readonly session: string };
  /** `null` : pas de ligne Paliers (routine sans répétition, D-715). */
  readonly levels: RoutineLevelsLine | null;
  readonly onPlanning: () => void;
  readonly onLevels: () => void;
  readonly planningAccessibilityLabel: string;
  readonly levelsAccessibilityLabel: string;
}) {
  return (
    <View style={styles.card} testID="program-routine-card">
      <Text style={styles.title} numberOfLines={1} testID="program-routine-card-name">
        {name}
      </Text>
      {sessions === null ? null : (
        <Text style={styles.sessions} numberOfLines={1} testID="program-routine-card-sessions">
          {sessions}
        </Text>
      )}
      <View style={styles.separator} />
      <Pressable onPress={onPlanning} accessibilityRole="button" accessibilityLabel={planningAccessibilityLabel} style={styles.row} testID="program-routine-card-planning">
        <KodjoIcon name="routine-planning" />
        <View style={styles.rowText}>
          <Text style={styles.primary} numberOfLines={1} testID="program-routine-card-planning-rhythm">
            {planning.rhythm}
          </Text>
          <Text style={styles.secondary} numberOfLines={1} testID="program-routine-card-planning-session">
            {planning.session}
          </Text>
        </View>
        <KodjoIcon name="chevron-ouvrir" />
      </Pressable>
      {levels === null ? null : (
        <>
          <View style={styles.rowSeparator} />
          <Pressable onPress={onLevels} accessibilityRole="button" accessibilityLabel={levelsAccessibilityLabel} style={styles.row} testID="program-routine-card-levels">
            <KodjoIcon name="routine-levels" />
            <View style={styles.rowText}>
              {levels.kind === "ADD" ? (
                <Text style={[styles.primary, styles.add]} numberOfLines={1} testID="program-routine-card-levels-add">
                  {strings.programs.plan.routineCard.addLevels}
                </Text>
              ) : (
                <>
                  <Text style={[styles.primary, styles.levelsPrimary]} numberOfLines={1} testID="program-routine-card-levels-current">
                    {levels.primary}
                  </Text>
                  {levels.secondary === null ? null : (
                    <Text style={styles.secondary} numberOfLines={1} testID="program-routine-card-levels-next">
                      {levels.secondary}
                    </Text>
                  )}
                </>
              )}
            </View>
            <KodjoIcon name="chevron-ouvrir" />
          </Pressable>
        </>
      )}
    </View>
  );
}

// Figma PROG 18e : carte blanche de rayon 12, marges 12 ; nom Inter demi-gras 15 ; séances 12 gris #566173 ; séparateurs #E0E3E8 ;
// lignes en 13 (Planification régulier, Paliers moyen), seconde ligne grise ; icône 18 à gauche (texte à 28 de l'icône).
const SECONDARY = "#566173";
const ROW_HEIGHT = 44;
const styles = StyleSheet.create({
  card: { backgroundColor: colors.background, borderRadius: 12, paddingHorizontal: spacing[12], paddingTop: spacing[12] },
  title: { ...type.listCardTitle, color: colors.textPrimary },
  sessions: { ...type.supporting, color: SECONDARY, marginTop: 4 },
  // Hermann, 01/01/2027 : « Et la première ligne ? » — nom et séances avec la même marge en haut et en bas (12). [8 sous les séances — remplacé.]
  separator: { height: 1, backgroundColor: "#E0E3E8", marginTop: spacing[12] },
  // Hermann, 01/01/2027 : « La hauteur de ligne de la planification est trop grande » ; « La marge doit être identique en haut et en bas,
  // et la hauteur identique à la dernière ligne ». Lignes Planification et Paliers de même hauteur (44), contenu centré, filet entre
  // elles sans marge, pas de marge sous la dernière. [paddingVertical 8, filet à 8 sous la Planification, 4 sous la carte — remplacés.]
  row: { flexDirection: "row", alignItems: "center", gap: 10, height: ROW_HEIGHT },
  rowSeparator: { height: 1, backgroundColor: "#E0E3E8" },
  rowText: { flex: 1 },
  primary: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 16, color: colors.textPrimary },
  levelsPrimary: { fontFamily: "Inter_500Medium" },
  add: { fontFamily: "Inter_500Medium", color: colors.primary },
  secondary: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 16, color: SECONDARY },
});
