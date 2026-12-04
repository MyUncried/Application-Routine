import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Movement } from "@/domain/activities/Movement";
import { formatExerciseBodyZones } from "@/features/sessions/compositionPresentation";
import { strings } from "@/shared/i18n";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { colors, type } from "@/shared/ui/tokens";

import { MediaPreview, firstMediaPreviewSource, useMediaUriResolver } from "./MediaPreview";
import { fillTemplate } from "./movementChoicePresentation";
import { useBodyZonesReferential } from "./useBodyZonesReferential";

/**
 * PRE-9 C.3 — « Carte — Mouvement sélectionné » (référence Formats du 02/11/2026 §16.2, Design system —
 * Fondations) : 370 × 52, photo de 44, nom et Niveau ; aucune croix — la suppression se fait par
 * glissement vers la gauche dans les récapitulatifs (variantes Suppression = Possible | Bloquée), les
 * résultats de saisie ne se glissent pas (Suppression = Aucune). Constantes locales (`tokens.ts` inchangé).
 *
 * Mise à jour consolidée du 04/11/2026 (§5, §3 bis) : la description tronquée est remplacée par les **zones
 * corporelles**, précédées de leur pastille (12 px gris, comme les cartes de la Composition) ; un appui sur
 * la **photo** (`onPhotoPress`) ouvre la Fiche du mouvement, le reste de la carte garde son comportement.
 * Mode catalogue : carte choisie (`selected`).
 */
const CARD_HEIGHT = 52;
/**
 * Recette iPhone du 04/12/2026 (cf2-modifier-mvts, Hermann : « la carte des mouvements du catalogue est à un ancien format
 * (uniquement pour les formats) ») : hauteur de la carte, reprise par la liste du Catalogue des mouvements quand elle affiche
 * cette carte (feuilles et filet des piles, `MovementCatalogueList`).
 */
export const SELECTED_MOVEMENT_CARD_HEIGHT = CARD_HEIGHT;
const PHOTO = 44;
const INSET = 4;
const BORDER_COLOR = "#E3E5EB";
const SURFACE = "#F9FAFC";
const NAME_COLOR = "#14171C";
const DESCRIPTION_COLOR = "#5C636E";
/** Liseré de la carte choisie (mode catalogue). */
const LEVEL_COLOR = "#0508E5";
const PHOTO_FILL = "#DEE2EC";
/**
 * Recette iPhone du 01/12/2026, Hermann : « Exercice libre : s'assurer que la ligne du Mouvement a une hauteur identique aux autres
 * lignes du tableau » — variante ligne à la hauteur des lignes de la modale « Paramètres d'exécution » (`SHEET_ROW_MIN_HEIGHT`, 44 ;
 * constat E du 30/11/2026), photo de 34 centrée (5 au-dessus et au-dessous). Valeur recopiée (non importée : la Feuille importe ce
 * composant) ; l'égalité est vérifiée par `ExecutionParametersSheet.libre.d608.test.tsx`.
 * [D-608 (Figma `13276:26100`) : ligne de 38 ; puis (30/11/2026) « la carte du mouvement de l'exercice libre garde sa hauteur » —
 * remplacés le 01/12/2026.]
 */
export const SELECTED_MOVEMENT_ROW_HEIGHT = 44;
const ROW_HEIGHT = SELECTED_MOVEMENT_ROW_HEIGHT;
const ROW_PHOTO = 34;

/**
 * D-608 (D-573 point 5, Hermann, 26/11/2026 ; Figma « Exercice libre — Modale de type format » `13269:26160`, « Ligne — Mouvement ») :
 * variante `"row"` — ligne (44 depuis la recette du 01/12/2026 ; 38 auparavant) dans le cadre « Mouvement et phases » de la modale de l'exercice libre : photo de 34 (rayon 10), sans
 * contour, fond ni ombre ; nom, Niveau et zones inchangés. Défaut `"card"` : carte inchangée.
 */
export type SelectedMovementCardVariant = "card" | "row";

export function SelectedMovementCard({
  movement,
  levelRank,
  suffix,
  onPress,
  onPhotoPress,
  selected = false,
  variant = "card",
  testID,
}: {
  /** D-608 : l'exercice libre fournit les champs de son mouvement (nom, médias, zones), sans le Mouvement complet. */
  readonly movement: Pick<Movement, "name" | "media" | "bodyZoneIds">;
  readonly levelRank: number | null;
  /** Mention ajoutée au nom (ex. : « (buy-in) »). */
  readonly suffix?: string;
  readonly onPress?: () => void;
  /** Appui sur la photo : Fiche du mouvement en consultation (§3 bis). */
  readonly onPhotoPress?: () => void;
  /** Mode catalogue : carte choisie. */
  readonly selected?: boolean;
  readonly variant?: SelectedMovementCardVariant;
  readonly testID: string;
}) {
  const row = variant === "row";
  const resolveUri = useMediaUriResolver();
  const preview = firstMediaPreviewSource(movement.media);
  const zones = formatExerciseBodyZones(movement.bodyZoneIds, useBodyZonesReferential()) ?? "";
  const level = levelRank === null ? null : fillTemplate(strings.screens.activities.editor.movementSuggestion.level, { rank: String(levelRank) });
  const summary = [`${movement.name}${suffix ?? ""}`, level, zones].filter((part) => part !== null && part.length > 0).join(", ");
  const photo = preview ? (
    <MediaPreview
      uri={resolveUri(preview.uri)}
      isVideo={preview.isVideo}
      imageStyle={row ? styles.rowPhotoFill : styles.photoFill}
      fallbackStyle={row ? styles.rowPhotoFill : styles.photoFill}
      imageTestID={`${testID}-photo`}
      fallbackTestID={`${testID}-photo-fallback`}
    />
  ) : null;
  const body = (
    <>
      {onPhotoPress !== undefined ? (
        <Pressable
          onPress={onPhotoPress}
          accessibilityRole="button"
          accessibilityLabel={fillTemplate(strings.screens.formatModel.openMovementSheet, { name: movement.name })}
          style={row ? styles.rowPhoto : styles.photo}
          testID={`${testID}-photo-press`}
        >
          {photo}
        </Pressable>
      ) : (
        <View style={row ? styles.rowPhoto : styles.photo} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {photo}
        </View>
      )}
      <View style={styles.texts}>
        <View style={styles.firstLine} testID={`${testID}-first-line`}>
          <Text style={[styles.name, row ? styles.rowText : null]} numberOfLines={1}>
            {movement.name}
            {suffix ?? ""}
          </Text>
          {level !== null ? (
            <Text style={[styles.level, row ? styles.rowText : null]} testID={`${testID}-level`}>
              {level}
            </Text>
          ) : null}
        </View>
        {zones.length > 0 ? (
          <View style={styles.zonesLine}>
            <KodjoIcon name="card-body-zone-badge" testID={`${testID}-zones-badge`} />
            <Text style={[styles.zones, row ? styles.rowText : null]} numberOfLines={1} testID={`${testID}-zones`}>
              {zones}
            </Text>
          </View>
        ) : null}
      </View>
    </>
  );
  return onPress !== undefined ? (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={summary}
      accessibilityState={{ selected }}
      style={({ pressed }) => [row ? styles.row : styles.card, selected ? styles.selected : null, pressed ? styles.pressed : null]}
      testID={testID}
    >
      {body}
    </Pressable>
  ) : (
    <View style={[row ? styles.row : styles.card, selected ? styles.selected : null]} accessible={onPhotoPress === undefined} accessibilityLabel={summary} testID={testID}>
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: CARD_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: INSET,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    backgroundColor: SURFACE,
    shadowColor: "#1A1A26",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
  },
  // Recette du 04/11/2026 (f4-catalogue, Hermann : « le liseré des cartes sélectionnées doit avoir un trait d’épaisseur plus
  // large et un fond bleu ») : liseré de 2, fond bleu clair ; la marge intérieure compense le liseré (contenu immobile).
  selected: { borderColor: LEVEL_COLOR, borderWidth: 2, padding: INSET - 1, backgroundColor: "#E8E9FF" },
  pressed: { opacity: 0.7 },
  // Recette du 01/12/2026 : ligne de 44 (hauteur des autres lignes), photo de 34 centrée, textes à 12 de la photo.
  // [D-608 (Figma `13276:26100`) : ligne de 38, photo de 34 à 2 du haut — remplacé le 01/12/2026.]
  row: { height: ROW_HEIGHT, flexDirection: "row", alignItems: "center", gap: 12 },
  rowPhoto: { width: ROW_PHOTO, height: ROW_PHOTO, borderRadius: 10, overflow: "hidden", backgroundColor: PHOTO_FILL },
  rowPhotoFill: { width: ROW_PHOTO, height: ROW_PHOTO },
  photo: { width: PHOTO, height: PHOTO, borderRadius: 8, overflow: "hidden", backgroundColor: PHOTO_FILL },
  photoFill: { width: PHOTO, height: PHOTO },
  texts: { flex: 1, paddingRight: 8, gap: 2 },
  // Recette iPhone du 07/11/2026 (Hermann, remarque B : « mettre le texte du niveau en noir, pas en bleu. L'aligner verticalement
  // en bas avec le nom du mouvement ») et du 08/11/2026 (b-cat-niveau : « dans le questionnaire et le récapitulatif le niveau est
  // de nouveau bleu et pas aligné. C'est à corriger ») : partout, Niveau en noir (`colors.textPrimary`), sur la ligne de base du nom.
  // [Niveau bleu (#0508E5) centré ; puis (07/11) noir et aligné dans le seul catalogue d'un Format — remplacés le 08/11/2026.]
  firstLine: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  name: { flex: 1, fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: NAME_COLOR },
  level: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 12, color: colors.textPrimary },
  zonesLine: { flexDirection: "row", alignItems: "center", gap: 4 },
  // Recette iPhone du 28/11/2026, Hermann (textes à 13) : variante ligne, dans la modale « Paramètres d'exécution » de l'Exercice libre. [15 / 12 / 12 — remplacé.]
  rowText: { fontSize: type.parametersText.fontSize },
  zones: { flex: 1, fontFamily: "Inter_400Regular", fontWeight: "400", fontSize: 12, color: DESCRIPTION_COLOR },
});
