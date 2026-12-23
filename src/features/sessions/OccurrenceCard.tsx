import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { MediaPreview, type MediaPreviewSource, useMediaUriResolver } from "@/features/activities/MediaPreview";
import { isIncompleteSummary, isToVerifySummary } from "@/features/sessions/compositionPresentation";
import { TEXT_TERTIARY } from "@/features/sessions/CompositionSequence";
import { formatPrimeDuration } from "@/domain/activities/durationFormat";
import { SettingsSurface } from "@/features/sessions/SettingsSurface";
import { toVerifyColors } from "@/shared/ui/toVerifyColors";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { UNSELECTED_OPACITY } from "@/shared/ui/opacity";
import { borderWidths, colors, fixedRadii, spacing, type } from "@/shared/ui/tokens";

/**
 * Carte d'exercice de la Composition — composant « DSF / Cards / Exercice — Composition » (Figma
 * `11810:2159`, page « Design system — Fondations » ; variantes « Hors circuit » `11810:2102` et
 * « Dans un circuit » `11810:2132` ; écran de référence `11789:21914`). Décisions D-511 et D-513
 * (Hermann, 06/11/2026) ; demande de Hermann du 08/11/2026 (« Utiliser le composant « Carte
 * d'exercice » dans la Composition de séance »).
 * [Carte v2 de 370 × 80 (PRE-6 story 5.1, D-435, Figma `9798:44464`) : média à 8 du bord, rayon 12,
 * bord 1 `#E4E7EF` hors Circuit et aucun dans le Circuit, colonne des valeurs avec le symbole de durée
 * (chronomètre) et la durée estimée « / ≈ … » — remplacée le 08/11/2026.]
 */

/**
 * Liseré de la carte : couleur des cartes de séance (`colors.cardsBorder`, `#CCD1E0`) à 50 %
 * d'opacité — même valeur dérivée que `SessionCard` (D-504) et la carte Mouvement (D-508).
 * [`#E4E7EF` plein (carte v2) — remplacé le 08/11/2026.]
 */
export const OCCURRENCE_CARD_BORDER_COLOR = "rgba(204, 209, 224, 0.5)";
/** Hermann, 09/11/2026 : « Couleur pleine pour la couleur du liseré de l’exercice hors circuit et cycle. Pour le reste ne change rien. » Carte directement dans la Séance : `colors.cardsBorder` (#CCD1E0) plein. */
export const OCCURRENCE_CARD_SESSION_LEVEL_BORDER_COLOR = colors.cardsBorder;
/**
 * Épaisseur du liseré de la carte (D-511 : 0,5) — dans un Circuit ou un Cycle depuis le 08/11/2026 au soir ; directement dans
 * la Séance : `OCCURRENCE_CARD_SESSION_LEVEL_HAIRLINE_WIDTH` (0,75). Valeurs du thème (`borderWidths`). [Carte v2 : 1 — remplacé le 08/11/2026.]
 */
export const OCCURRENCE_CARD_HAIRLINE_WIDTH = borderWidths.exerciseCard;
/** Hermann, 08/11/2026 au soir : « Sur l'écran de composition de séance, change uniquement le liseré de la carte d'exercice lorsqu'elle est hors circuit (directement dans la séance, pas dans un circuit ni un cycle). Épaisseur : 0,75 pt (au lieu de 0,5 pt). Couleur #CCD1E0, tracé à l'intérieur de la carte, rayon 12 pt : inchangés. Le liseré de la carte d'exercice dans un circuit reste à 0,5 pt. Centralise la valeur dans une constante de thème ». */
export const OCCURRENCE_CARD_SESSION_LEVEL_HAIRLINE_WIDTH = borderWidths.exerciseCardSessionLevel;
/**
 * Fond du gabarit photo (Figma `color/cards/media-placeholder`, `#EEF0F6`) : hors registre ch12,
 * constante locale (choix D5 ; DSF-CARTES, exception v2).
 */
export const OCCURRENCE_CARD_MEDIA_BACKGROUND = "#EEF0F6";
/**
 * Rayon UNIQUE de la carte (12), partagé par la surface, le groupe d'actions glissées et l'état
 * soulevé (même silhouette partout).
 */
export const OCCURRENCE_CARD_RADIUS = fixedRadii[12];
/**
 * Liseré d'une carte à compléter (rouge, recette du 29/10), à vérifier (transparent) et de l'état
 * soulevé (`#D1D1D6`) : 1, inchangé.
 */
export const OCCURRENCE_CARD_BORDER_WIDTH = 1;
/**
 * Hauteur de la carte — D-582 (Hermann, 29/11/2026 ; DSF Carte d'exercice à deux lignes) : 56, quelle que soit la variante.
 * [D-511 : 72 — remplacé le 29/11/2026. Carte v2 : 80 — remplacé le 08/11/2026.]
 */
export const OCCURRENCE_CARD_HEIGHT = 56;

/**
 * Photo (D-582) : 48 × 48 à 4 du bord extérieur, rayon 8 (concentrique : 12 − 4) ; bord 1 `#7A7A80` sans photo ; pictogramme de nature
 * centré. [D-511 : 64 × 64 — remplacé le 29/11/2026.]
 */
const MEDIA_SIZE = 48;
const MEDIA_INSET = spacing[4];
const MEDIA_RADIUS = fixedRadii[8];
const MEDIA_FRAME_BORDER = 1;
/** Textes à 8 de la photo (DSF : texte dès x 60 depuis le bord extérieur). */
const MEDIA_TEXT_GAP = spacing[8];
/** Valeurs de droite terminées à 12 du bord extérieur (DSF : bord droit x 350 dans une carte de 362). */
const VALUE_RIGHT_INSET = spacing[12];

/**
 * Grille verticale (D-582) : ligne 1 à 8 (hauteur 20), ligne 2 à 32 (hauteur 16). Exportée pour les tests.
 * [D-511 : lignes à 8, 30 et 48 — remplacé le 29/11/2026.]
 */
export const OCCURRENCE_CARD_LINES = {
  nameTop: 8,
  nameHeight: 20,
  workTop: 32,
  workHeight: 16,
} as const;
/** Sablier de 13 × 13 (D-582), à droite de la durée de récupération. */
const SYMBOL_SIZE = 13;
/** Écart entre la prescription et l'indicateur de changement de côté (D-582 : 6). */
const SIDE_CHANGE_GAP = spacing[6];
/** Écart entre les éléments de droite d'une ligne (Figma : 5). */
const VALUE_GAP = 5;
/**
 * Gris foncé de la prescription (D-582 : `#3F434F`, Regular 13, sans gras) — aucun jeton de cette valeur dans `tokens.ts` : constante
 * locale, comme `TEXT_TERTIARY`.
 */
const PRESCRIPTION_COLOR = "#3F434F";

/**
 * Position de la photo depuis les bords extérieurs de la carte : ancre du rail (centré sur la photo,
 * il s'arrête à ses bords haut et bas) et du bouton « Ouvrir le mouvement ».
 */
export const OCCURRENCE_CARD_MEDIA = {
  top: MEDIA_INSET,
  centerX: MEDIA_INSET + MEDIA_SIZE / 2,
  bottom: MEDIA_INSET + MEDIA_SIZE,
} as const;

/** Texte Regular 12 / 16 (D-582 : rôle, durée de récupération). */
const REGULAR_12 = { fontFamily: "Inter_400Regular", fontWeight: "400", fontSize: 12, lineHeight: 16 } as const;
/** Prescription (D-582) : Regular 13 / 16, gris foncé, sans gras. [D-511 : Semi Bold 12 `text-primary` — remplacé le 29/11/2026.] */
const REGULAR_13 = { fontFamily: "Inter_400Regular", fontWeight: "400", fontSize: 13, lineHeight: 16 } as const;

/** Hauteur de la carte : 56 dans toutes les variantes (D-582) ; `predictedInsertionHeight` garde son calcul. */
export function occurrenceCardHeight(): number {
  return OCCURRENCE_CARD_HEIGHT;
}

/**
 * Surface de la carte (D-511) : fond blanc, liseré 0,5 à 50 %, rayon 12 — dans le Circuit comme hors
 * Circuit — portée par le `Pressable` de l'occurrence (`CompositionActivityRow`), qui garde gestes,
 * balayage et état soulevé. [Dans le Circuit, aucun bord (`occurrenceCardInCircuitSurface`, D-435) —
 * remplacé le 08/11/2026 : les deux variantes ont le même liseré.]
 */
export const occurrenceCardSurface = {
  backgroundColor: colors.background,
  borderWidth: OCCURRENCE_CARD_HAIRLINE_WIDTH,
  borderColor: OCCURRENCE_CARD_BORDER_COLOR,
  borderRadius: OCCURRENCE_CARD_RADIUS,
} as const;

/**
 * PRE-7 (D-448, point 7, recette JA2 nv-5) : fond d'une carte dont la prescription est « Paramètres à
 * compléter. ». PRE-9, recette iPhone du 29/10 (Hermann : « ajouter un liseré fin rouge à la carte ») :
 * bord de 1 `colors.danger`. L'état soulevé garde le sien.
 */
export const occurrenceCardIncompleteSurface = {
  backgroundColor: colors.dangerSurface,
  borderWidth: OCCURRENCE_CARD_BORDER_WIDTH,
  borderColor: colors.danger,
} as const;

/**
 * PRE-9 — recette iPhone n° 2 du 31/10/2026 (constat e) : carte « Paramètre à vérifier », en orange
 * (`toVerifyColors`) ; « Paramètres à compléter » prime. Hermann, 08/11/2026 (« pas de liseré
 * orange ») : bord transparent. [Liseré `toVerifyColors.border` — retiré le 08/11/2026.]
 */
export const occurrenceCardToVerifySurface = {
  backgroundColor: toVerifyColors.surface,
  borderWidth: OCCURRENCE_CARD_BORDER_WIDTH,
  borderColor: "transparent",
} as const;

/** Variante du composant : déduite de l'appartenance effective à un Circuit (un Cycle n'en est pas un). */
export type OccurrenceCardVariant = "OUT_OF_CIRCUIT" | "IN_CIRCUIT";

export type OccurrenceCardProps = {
  /** Nom affiché (suffixe de copie compris). D-582 : ni niveau, ni catégorie, ni zones corporelles sur la carte. */
  readonly name: string;
  /** Prescription (`formatOccurrenceCardPrescription`) : « N × cible », ou départ et incrément. */
  readonly summary: string;
  /** `true` seulement si l'exercice a un changement de côté (bilatéral). */
  readonly hasSideChange: boolean;
  /** « Hors circuit » (pictogramme noir) ou « Dans un circuit » (pictogramme gris). */
  readonly variant: OccurrenceCardVariant;
  /**
   * Épaisseur du bord porté par le `Pressable` de l'appelant (0,5, ou 1 à compléter, à vérifier ou
   * soulevée) : le contenu est mesuré depuis le bord EXTÉRIEUR, il ne bouge pas quand le bord change.
   */
  readonly borderWidth: number;
  /** Rôle « Buy-in » / « Buy-out » du membre d'un Circuit porteur ; `null` sinon. */
  readonly role?: string | null;
  /** Récupération après l'exercice (secondes) ; absente, nulle ou 0 : ni sablier ni valeur. */
  readonly recoverySeconds?: number | null;
  /** En placement, le contenu est retiré de l'accessibilité (seuls les emplacements répondent). */
  readonly hideContentFromAccessibility?: boolean;
  /** Arbitrage D6 (PR #391) : en placement, la carte est grisée. */
  readonly attenuated?: boolean;
  /** Premier média de l'occurrence (`firstMediaPreviewSource`) ; `null` ou absent : pictogramme. */
  readonly media?: MediaPreviewSource | null;
  readonly sideChangeTestID?: string;
  readonly roleTestID?: string;
  readonly recoveryTestID?: string;
  /**
   * D-643 corrigée (Hermann, 03/12/2026 : « contenu des cartes […] compris » ; Figma `13531:24258` : « ≈ 2’30’’ » à droite du nom) :
   * durée estimée de l'exercice (calcul existant de la Composition), à droite de la ligne 1. Absente : rien (rendu D-617 inchangé).
   */
  readonly duration?: string | null;
  /** Hermann, 23/12/2026 : pastilles sous le nom (carte d'exercice libre, `freeExerciseCardChips`) à la place du texte de prescription. */
  readonly summaryContent?: ReactNode;
};

/**
 * PRE-6 story 5.1b : photo, ou image d'affiche d'une vidéo, dans le gabarit 64 × 64, par le
 * mécanisme de la vignette du Catalogue (`MediaPreview`) ; place réservée pendant la génération de
 * l'affiche ; média définitivement indisponible → pictogramme, comme sans média.
 */
function OccurrenceMediaPreview({ source, variant }: { source: MediaPreviewSource; variant: OccurrenceCardVariant }) {
  const resolveUri = useMediaUriResolver();
  return (
    <MediaPreview
      uri={resolveUri(source.uri)}
      isVideo={source.isVideo}
      imageStyle={styles.mediaImage}
      fallbackStyle={styles.mediaPlaceholder}
      unavailable={<GenericMediaIcon variant={variant} />}
      imageTestID="composition-exercise-media-image"
      fallbackTestID="composition-exercise-media-placeholder"
    />
  );
}

/** Pictogramme du gabarit : noir hors Circuit (`11810:2104`), gris dans un Circuit (`11810:2134`). */
function GenericMediaIcon({ variant }: { variant: OccurrenceCardVariant }) {
  return variant === "OUT_OF_CIRCUIT" ? (
    <KodjoIcon name="card-media-exercise-out-of-circuit" testID="composition-exercise-media-icon" />
  ) : (
    <KodjoIcon name="card-media-exercise" testID="composition-exercise-media-icon" />
  );
}

/** Props qui retirent un élément (et ses descendants) de l'accessibilité, iOS et Android. */
const HIDDEN_FROM_ACCESSIBILITY = {
  accessibilityElementsHidden: true,
  importantForAccessibility: "no-hide-descendants",
} as const;

/**
 * Contenu de la carte d'exercice de la Composition — D-582 (Hermann, 29/11/2026 ; DSF Carte d'exercice à deux lignes, Figma `11810:2159`) :
 * - photo 48 × 48 à 4 du bord, rayon 8 ; premier média de l'occurrence, sinon le pictogramme de la variante, centré ;
 * - ligne 1 (y 8) : nom Semi Bold 15, une ligne, tronqué ; à droite, rôle « Buy-in » / « Buy-out » (Regular 12, gris clair) s'il existe ;
 * - ligne 2 (y 32) : « N × prescription » (Regular 13, gris foncé `#3F434F`, sans gras ; tons « à compléter » / « à vérifier »
 *   conservés), puis à 6 l'indicateur de changement de côté ; à droite, durée de récupération (Regular 12, gris clair) puis sablier de 13,
 *   seulement s'il y a une récupération.
 * Niveau, catégorie et zones corporelles ne sont plus affichés. [D-511 : trois lignes (niveau à droite du nom ; catégorie, côté et
 * prescription ; zones, rôle et récupération) — remplacé le 29/11/2026.]
 *
 * Aucun chevron : la carte ne se déplie pas. Non interactive : l'appelant porte surface, gestes, actions et nom accessibles.
 */
export function OccurrenceCard({
  name,
  summary,
  hasSideChange,
  variant,
  borderWidth,
  role = null,
  recoverySeconds = null,
  hideContentFromAccessibility = false,
  attenuated = false,
  media = null,
  sideChangeTestID,
  roleTestID,
  recoveryTestID,
  duration = null,
  summaryContent,
}: OccurrenceCardProps) {
  const hidden = hideContentFromAccessibility ? HIDDEN_FROM_ACCESSIBILITY : null;
  const hasRecovery = typeof recoverySeconds === "number" && Number.isFinite(recoverySeconds) && recoverySeconds > 0;
  const summaryTone = isIncompleteSummary(summary) ? styles.incompleteSummary : isToVerifySummary(summary) ? styles.toVerifySummary : null;
  return (
    <View
      // Repère : le bord EXTÉRIEUR de la carte, quelle que soit l'épaisseur du bord de l'appelant ; la
      // carte de 56 est centrée verticalement (l'état soulevé, plus haut de 4, ne déplace pas le contenu).
      style={[styles.frame, { top: -borderWidth, left: -borderWidth, right: -borderWidth, bottom: -borderWidth }]}
      pointerEvents="box-none"
      testID="composition-activity-main-card"
      {...hidden}
    >
      <View style={[styles.content, attenuated ? styles.attenuated : null]} pointerEvents="box-none" testID="composition-exercise-card-content">
        <View style={[styles.media, media !== null ? styles.mediaWithPhoto : null]} testID="composition-exercise-media">
          {media !== null ? <OccurrenceMediaPreview source={media} variant={variant} /> : <GenericMediaIcon variant={variant} />}
        </View>
        <View style={styles.nameRow} testID="composition-exercise-name-row">
          <Text style={styles.name} numberOfLines={1} testID="composition-exercise-name">
            {name}
          </Text>
          {role !== null ? (
            <Text style={styles.role} numberOfLines={1} testID={roleTestID ?? "composition-exercise-role"}>
              {role}
            </Text>
          ) : null}
          {duration !== null && hasRecovery ? (
            <Text style={styles.duration} numberOfLines={1} testID="composition-exercise-duration">
              {duration}
            </Text>
          ) : null}
          {/* Durée centrée : place réservée à droite du nom (même texte, invisible), pour que le nom ne passe pas dessous. */}
          {duration !== null && !hasRecovery ? (
            <Text style={[styles.duration, styles.durationReserve]} numberOfLines={1} accessibilityElementsHidden importantForAccessibility="no">
              {duration}
            </Text>
          ) : null}
        </View>
        {/* Hermann, 03/12/2026 : « Carte d'exercice libre, la durée doit être alignée verticalement » — sans récupération affichée sur la
            ligne 2, la durée est centrée verticalement dans la carte, à droite, comme sur la carte de format. [À droite du nom — remplacé
            dans ce cas.] */}
        {/* Hermann, 21/12/2026 : « Mettre le même bouton de Setting à l'exercice libre, avec le cadre qui l'entoure avec la durée de
            l'exercice » — surface Réglages de la carte de format (`SettingsSurface`), aux jetons de l'exercice libre ; l'appui traverse
            jusqu'à la carte (paramètres d'exécution). [Durée seule, en texte — remplacé le 21/12/2026.] */}
        {duration !== null && !hasRecovery ? (
          <View style={styles.durationCentered} pointerEvents="none">
            <SettingsSurface model="FREE_EXERCISE" text={duration} testID="composition-exercise" />
          </View>
        ) : null}
        <View style={[styles.line, styles.workLine]} testID="composition-exercise-work-row">
          <View style={styles.prescriptionGroup} testID="composition-exercise-prescription-group">
            {summaryContent ?? (
              <Text style={[styles.prescription, summaryTone]} numberOfLines={1} testID="composition-exercise-summary">
                {summary}
              </Text>
            )}
            {hasSideChange ? (
              <View style={styles.sideChange} testID={sideChangeTestID}>
                <KodjoIcon name="card-side-change" testID="composition-exercise-side-change-icon" />
              </View>
            ) : null}
          </View>
          {hasRecovery ? (
            // Story 7.2 (D-442) : simple affichage — ni bouton ni élément accessible propre (la carte porte la valeur dans son
            // nom), le toucher traverse jusqu'à la carte.
            <View
              accessible={false}
              importantForAccessibility="no"
              style={[styles.recovery, styles.passThrough]}
              testID={recoveryTestID ?? "composition-exercise-recovery"}
            >
              <Text style={styles.recoveryValue} numberOfLines={1} testID="composition-recovery-line-label">
                {formatPrimeDuration(recoverySeconds)}
              </Text>
              <View style={styles.hourglass} testID="composition-recovery-line-column">
                <KodjoIcon name="card-recovery-hourglass" testID="composition-recovery-line-icon" />
              </View>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const TEXT_LEFT = MEDIA_INSET + MEDIA_SIZE + MEDIA_TEXT_GAP;
/** Abscisse du texte des cartes depuis leur bord extérieur (photo, puis 8). */
export const OCCURRENCE_CARD_TEXT_LEFT = TEXT_LEFT;
/*
 * [Bas du sablier sur la ligne de base du texte de 12 (D-582) : marge basse `HOURGLASS_BASELINE_LIFT` (≈ 3) et rangée en
 * `alignItems: "flex-end"` — remplacé le 01/12/2026, recette iPhone de Hermann, test KO « d582-recuperation » : « le sablier
 * n'est pas aligné avec le texte en bas ».] Le sablier est centré verticalement sur la ligne de texte, comme l'indicateur de côté.
 */

const styles = StyleSheet.create({
  frame: {
    position: "absolute",
    justifyContent: "center",
  },
  // La carte de 56, depuis son bord extérieur.
  content: {
    height: OCCURRENCE_CARD_HEIGHT,
  },
  // Arbitrage D6 : grisé de la carte en placement.
  attenuated: {
    opacity: UNSELECTED_OPACITY,
  },
  media: {
    position: "absolute",
    top: MEDIA_INSET,
    left: MEDIA_INSET,
    width: MEDIA_SIZE,
    height: MEDIA_SIZE,
    borderRadius: MEDIA_RADIUS,
    borderWidth: MEDIA_FRAME_BORDER,
    borderColor: TEXT_TERTIARY,
    backgroundColor: OCCURRENCE_CARD_MEDIA_BACKGROUND,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  // Figma (« Photo — image » `11810:2106`) : la photo couvre tout le gabarit, bord compris.
  mediaWithPhoto: {
    borderWidth: 0,
  },
  mediaImage: {
    width: "100%",
    height: "100%",
    borderRadius: MEDIA_RADIUS,
  },
  // Place réservée : le fond du gabarit, sans icône (chargement, photo illisible, affiche absente).
  mediaPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: OCCURRENCE_CARD_MEDIA_BACKGROUND,
  },
  // Ligne 1 : nom et rôle, alignés sur la ligne de base du nom ; le nom cède (ellipse) avant le rôle.
  nameRow: {
    position: "absolute",
    top: OCCURRENCE_CARD_LINES.nameTop,
    left: TEXT_LEFT,
    right: VALUE_RIGHT_INSET,
    height: OCCURRENCE_CARD_LINES.nameHeight,
    // Nom (interligne 18) centré dans la ligne de 20.
    paddingTop: (OCCURRENCE_CARD_LINES.nameHeight - type.listCardTitle.lineHeight) / 2,
    flexDirection: "row",
    alignItems: "baseline",
    gap: spacing[8],
  },
  name: {
    ...type.listCardTitle,
    flex: 1,
    minWidth: 0,
    color: colors.textPrimary,
  },
  line: {
    position: "absolute",
    left: TEXT_LEFT,
    right: VALUE_RIGHT_INSET,
    flexDirection: "row",
    alignItems: "center",
    gap: VALUE_GAP,
  },
  workLine: {
    top: OCCURRENCE_CARD_LINES.workTop,
    height: OCCURRENCE_CARD_LINES.workHeight,
  },
  // Prescription puis indicateur de côté (6) ; le groupe prend la place restante, à gauche de la récupération.
  prescriptionGroup: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: SIDE_CHANGE_GAP,
  },
  sideChange: {
    width: 16,
    height: 16,
    flexShrink: 0,
  },
  // Prescription : jamais abrégée (règle conservée de D-511).
  prescription: {
    ...REGULAR_13,
    flexShrink: 0,
    color: PRESCRIPTION_COLOR,
  },
  // PRE-7 (D-448, point 7) : « Paramètres à compléter. » en `colors.danger`.
  incompleteSummary: {
    color: colors.danger,
  },
  // Recette iPhone n° 2 (constat e) : « Paramètre à vérifier » en orange.
  toVerifySummary: {
    color: toVerifyColors.text,
  },
  role: {
    ...REGULAR_12,
    flexShrink: 0,
    color: TEXT_TERTIARY,
  },
  // D-643 corrigée (Figma `13531:24258`) : durée estimée de la carte, à droite du nom, Semi Bold de la carte, noir.
  duration: {
    ...type.compactCardTitle,
    flexShrink: 0,
    marginLeft: spacing[8],
    color: colors.textPrimary,
  },
  durationCentered: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: VALUE_RIGHT_INSET,
    justifyContent: "center",
  },
  durationReserve: {
    opacity: 0,
    // Surface Réglages (21/12/2026) : signe de 24, marges 4 + 8 + 10 en plus du texte.
    paddingLeft: 46,
  },
  // Durée puis sablier de 13 (D-582), centrés verticalement sur la ligne (recette du 01/12/2026, « d582-recuperation »).
  recovery: {
    flexDirection: "row",
    alignItems: "center",
    gap: VALUE_GAP,
    flexShrink: 0,
    height: OCCURRENCE_CARD_LINES.workHeight,
  },
  passThrough: {
    pointerEvents: "none",
  },
  recoveryValue: {
    ...REGULAR_12,
    color: TEXT_TERTIARY,
  },
  hourglass: {
    width: SYMBOL_SIZE,
    height: SYMBOL_SIZE,
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
  },
});
