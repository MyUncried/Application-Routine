import { Image } from "expo-image";
import { createContext, useCallback, useContext, useState } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { spokenDurations } from "@/domain/activities/durationFormat";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { MediaPreview, useMediaUriResolver } from "@/features/activities/MediaPreview";
import { AgendaPlayButton, AGENDA_ICON_SIZE, AGENDA_ICON_TOUCH } from "@/features/planning/AgendaStatusIcon";
import {
  formatCatalogueSessionDuration,
  movementFormatLabel,
  type CatalogueMosaicImage,
  type CatalogueMovement,
  type CatalogueMovementFormat,
  type SessionCatalogueProjection,
} from "@/features/sessions/sessionCatalogueProjection";
import { formatModelTint } from "@/features/sessions/FormatsWindow";
import { FREE_SESSION_FORMAT, SESSION_FORMATS, sessionFormatOf, type SessionFormat } from "@/features/sessions/sessionFormats";
import { strings } from "@/shared/i18n";
import { toVerifyColors } from "@/shared/ui/toVerifyColors";
import { colors, fixedRadii, layout, spacing, type } from "@/shared/ui/tokens";

/**
 * Carte d'une séance du catalogue des séances (Hermann, 24/12/2026 ; Figma `P-Catalogue des séances`). Présentation pure de la projection.
 * La carte `SessionCard` reste celle de la sélection de la Planification, revue à part.
 *
 * - Un ou deux mouvements : photos à gauche, noms et volumes à droite.
 * - Trois mouvements ou plus : jusqu'à quatre photos ; au-delà, trois photos et « +N » ; noms dessous, sur deux lignes au plus.
 * - Nom du format sur chaque photo ; ligne « durée • zones • matériel » ; Démarrer en bas à droite, absent d'une séance archivée.
 * - Un mouvement sans photo (ou dont la photo est illisible) est absent des photos, pas des noms (D-600). Sans aucune photo :
 *   illustration du format de la séance, sinon Libre.
 */

const CHRONOMETER_ICON = require("../../../assets/icons/icon-carte-seance-chronometre.svg");
const t = strings.screens.sessions.catalogueCard;
const MAX_PHOTOS = 4;
/** Jusqu'à deux mouvements : noms et volumes à côté des photos. */
const SIDE_BY_SIDE_MAX = 2;

const movementsOf = (projection: SessionCatalogueProjection): readonly CatalogueMovement[] => projection.movements ?? [];

export function sessionCatalogueCardAccessibilityLabel(projection: SessionCatalogueProjection): string {
  const movements = movementsOf(projection);
  const formats = [...new Set(movements.map((movement) => movementFormatLabel(movement.format)))];
  return spokenDurations(
    [
      projection.name,
      ...movements.map(({ name, volume }) => (volume !== null && movements.length <= SIDE_BY_SIDE_MAX ? `${name} ${volume}` : name)),
      ...formats,
      formatCatalogueSessionDuration(projection.duration, projection.forTimeBound),
      ...(projection.zoneNames ?? []),
      equipmentLabel(projection),
      projection.status === "ARCHIVED" ? t.archivedAccessibility : "",
    ]
      .filter((part) => part.length > 0)
      .join(", "),
  );
}

/** Seul sur sa ligne, le volume écrit « répétitions » en toutes lettres (Figma) ; « 1 rép. » reste abrégé. */
const fullVolume = (volume: string) => {
  const unit = ` ${strings.executionParameters.sheet.repetitionsUnit}`;
  return volume.endsWith(unit) && !/(^|\D)1$/.test(volume.slice(0, -unit.length)) ? `${volume.slice(0, -unit.length)} ${t.repetitions}` : volume;
};

function equipmentLabel(projection: SessionCatalogueProjection): string {
  const names = projection.equipmentNames ?? [];
  return names.length > 0 ? names.join(t.listSeparator) : t.noEquipment;
}

/** Séance sans photo : illustration du premier format qui en a une, sinon Libre. */
function illustrationOf(movements: readonly CatalogueMovement[]): SessionFormat {
  for (const { format } of movements) {
    const known = format === "FREE" ? undefined : SESSION_FORMATS.find((item) => item.key === format);
    if (known) return known;
  }
  return sessionFormatOf(FREE_SESSION_FORMAT);
}

export function SessionCatalogueCard({
  projection,
  onOpen,
  onStart,
}: {
  readonly projection: SessionCatalogueProjection;
  /** Toucher des photos : ouvre la Séance, comme le reste de la carte. */
  readonly onOpen?: () => void;
  /** Démarrer exécute la Séance ; absent, Démarrer reste présent et indisponible. */
  readonly onStart?: () => void;
}) {
  const id = projection.id;
  const archived = projection.status === "ARCHIVED";
  const incomplete = projection.incomplete;
  const toVerify = !incomplete && projection.toVerify;
  const border = incomplete || toVerify ? FLAGGED_BORDER : CARD_BORDER;
  const movements = movementsOf(projection);
  const sideBySide = movements.length <= SIDE_BY_SIDE_MAX;
  // Hermann, 24/12/2026 : « mettre en gras la durée » — seule la durée de la ligne basse passe en gras.
  const duration = formatCatalogueSessionDuration(projection.duration, projection.forTimeBound);
  const rest = [(projection.zoneNames ?? []).join(t.listSeparator), equipmentLabel(projection)].filter((part) => part.length > 0);
  const restText = rest.join(`  ${BULLET}  `);
  return (
    <View
      style={[
        styles.card,
        archived ? styles.cardArchived : null,
        incomplete ? styles.cardIncomplete : toVerify ? styles.cardToVerify : null,
        { padding: CARD_PADDING - border },
      ]}
      testID={`session-card-${id}`}
    >
      <Text style={styles.name} numberOfLines={1} testID={`session-card-${id}-name`}>
        {projection.name}
      </Text>
      <View style={styles.content}>
        <Pressable onPress={onOpen} disabled={onOpen === undefined} accessible={false} testID={`session-card-${id}-visual-open`}>
          <Photos id={id} movements={movements} />
        </Pressable>
        {sideBySide ? (
          <View style={styles.movementColumn} testID={`session-card-${id}-movements`}>
            {movements.map((movement, index) => (
              <View key={movement.key} style={styles.movementRow} testID={`session-card-${id}-movement-${index}`}>
                <Text style={styles.movement}>{BULLET}</Text>
                <View style={styles.movementTexts}>
                  <Text style={styles.movement} numberOfLines={2}>
                    {movements.length === 1 || movement.volume === null ? movement.name : fillTemplate(t.movementWithVolume, { name: movement.name, volume: movement.volume })}
                  </Text>
                  {movements.length === 1 && movement.volume !== null ? (
                    <Text style={[styles.movement, styles.volume]} numberOfLines={2} testID={`session-card-${id}-volume`}>
                      {fullVolume(movement.volume)}
                    </Text>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      {sideBySide ? null : (
        <Text style={styles.names} numberOfLines={2} testID={`session-card-${id}-movements`}>
          {movements.map((movement) => movement.name).join(` ${BULLET} `)}
        </Text>
      )}
      <View style={[styles.details, archived ? null : styles.detailsWithStart]} testID={`session-card-${id}-details`}>
        <Image source={CHRONOMETER_ICON} style={styles.chronometer} contentFit="contain" accessible={false} />
        <Text style={styles.detailsText} numberOfLines={1} testID={`session-card-${id}-details-text`}>
          {duration.length > 0 ? (
            <Text style={styles.detailsDuration} testID={`session-card-${id}-duration`}>
              {duration}
            </Text>
          ) : null}
          {duration.length > 0 && restText.length > 0 ? `  ${BULLET}  ${restText}` : restText}
        </Text>
      </View>
      {archived ? null : (
        // Démarrer intercepte son toucher, jamais transmis à la carte ; emplacement de 44 centré sur l'icône de 28.
        <AgendaPlayButton
          onPress={onStart ?? (() => undefined)}
          disabled={onStart === undefined}
          accessibilityLabel={onStart === undefined ? t.startUnavailableAccessibilityLabel : t.start}
          shadowColor={colors.catalogueSessionsContext}
          style={[styles.start, { right: START_EDGE - border, bottom: START_EDGE - border }]}
          testID={`session-card-${id}-start`}
        />
      )}
    </View>
  );
}

type Photo = { readonly image: CatalogueMosaicImage; readonly format: string; readonly tone: string };
/**
 * Hermann, 24/12/2026 : « c'est la pastille sur les photos que je voulais de couleur transparente » (du ton du code couleur du format) :
 * fond de l'étiquette = teinte foncée du format (jetons D-646 ; libre : brun-taupe de l'exercice libre), opacité 70 % (Hermann, 25/12/2026 : « 70% »), libellé blanc.
 * [Fond noir à 50 % — remplacé. Opacité 80 % — remplacé.]
 */
const FORMAT_LABEL_ALPHA = "B3";
const formatLabelTone = (format: CatalogueMovementFormat) => `${formatModelTint(format === "FREE" ? "FREE_EXERCISE" : format).dark}${FORMAT_LABEL_ALPHA}`;
const photoId = (image: CatalogueMosaicImage) => `${image.key}|${image.uri}`;

/**
 * Liste virtualisée du Catalogue des Séances (Hermann, 27/12/2026 : « Je souhaite rien perdre en particulier. ») : photos
 * définitivement illisibles, mémorisées hors des cartes (identifiant de photo). `null` : chaque carte garde sa propre mémoire.
 */
export const SessionCardPhotoMemoryContext = createContext<{
  readonly unavailable: ReadonlySet<string>;
  readonly markUnavailable: (key: string) => void;
} | null>(null);

function Photos({ id, movements }: { readonly id: string; readonly movements: readonly CatalogueMovement[] }) {
  const resolveUri = useMediaUriResolver();
  // Écran plus étroit que la référence : quatre photos tiennent toujours sur la largeur de la carte.
  const available = useWindowDimensions().width - 2 * layout.screenGutter - 2 * CARD_PADDING - (MAX_PHOTOS - 1) * spacing[8];
  const side = Math.min(PHOTO, available / MAX_PHOTOS);
  const box = { width: side, height: side };
  // Une photo définitivement illisible est traitée comme absente, jamais un cadre gris vide (recette du 26/11/2026).
  const [ownUnavailable, setUnavailable] = useState<ReadonlySet<string>>(() => new Set());
  const ownMarkUnavailable = useCallback((key: string) => setUnavailable((current) => (current.has(key) ? current : new Set([...current, key]))), []);
  // Liste virtualisée (27/12/2026, Hermann : « Je souhaite rien perdre en particulier. ») : la mémoire des photos illisibles est
  // tenue par la liste quand elle la fournit, pour survivre au démontage de la carte par le défilement. Sans liste : celle de la carte.
  const memory = useContext(SessionCardPhotoMemoryContext);
  const unavailable = memory?.unavailable ?? ownUnavailable;
  const markUnavailable = memory?.markUnavailable ?? ownMarkUnavailable;
  const photos = movements.flatMap((movement): Photo[] =>
    movement.image !== null && !unavailable.has(photoId(movement.image)) ? [{ image: movement.image, format: movementFormatLabel(movement.format), tone: formatLabelTone(movement.format) }] : [],
  );
  if (photos.length === 0) {
    const format = illustrationOf(movements);
    return (
      <View style={[styles.photo, box]}>
        <Image source={format.thumbnail} style={box} accessible={false} testID={`session-card-${id}-format-${format.key}`} />
      </View>
    );
  }
  // Au-delà de quatre photos : la quatrième, assombrie, compte celles qui ne sont pas montrées, elle comprise.
  const hidden = photos.length > MAX_PHOTOS ? photos.length - (MAX_PHOTOS - 1) : 0;
  return (
    <View style={styles.photos} testID={`session-card-${id}-photos`}>
      {photos.slice(0, MAX_PHOTOS).map(({ image, format, tone }, index) => (
        <View key={image.key} style={[styles.photo, box]} testID={`session-card-${id}-photo-cell-${index}`}>
          <MediaPreview
            uri={resolveUri(image.uri)}
            isVideo={image.isVideo}
            imageStyle={box}
            fallbackStyle={[box, styles.photoFallback]}
            crop={{ box, view: image.view }}
            onUnavailable={() => markUnavailable(photoId(image))}
            imageTestID={`session-card-${id}-photo-${index}`}
            fallbackTestID={`session-card-${id}-photo-${index}-fallback`}
          />
          {hidden > 0 && index === MAX_PHOTOS - 1 ? (
            <View style={styles.overflow} testID={`session-card-${id}-overflow`}>
              <Text style={styles.overflowLabel}>{fillTemplate(t.mosaicOverflow, { count: String(hidden) })}</Text>
            </View>
          ) : (
            <View style={[styles.format, { backgroundColor: tone }]} testID={`session-card-${id}-photo-${index}-format-badge`}>
              <Text style={styles.formatLabel} numberOfLines={1} testID={`session-card-${id}-photo-${index}-format`}>
                {format}
              </Text>
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

const BULLET = "•";
const CARD_BORDER = 0.5;
/** Séance incomplète ou à vérifier : même liseré que l'ancienne carte. */
const FLAGGED_BORDER = 1;
const CARD_PADDING = spacing[16];
/** Figma : 78,5 ; quatre photos et leurs écarts tiennent dans les 338 de la carte à 370. */
const PHOTO = 78.5;
const PHOTO_RADIUS = 10;
const START_EDGE = CARD_PADDING - (AGENDA_ICON_TOUCH - AGENDA_ICON_SIZE) / 2;

const styles = StyleSheet.create({
  card: {
    borderRadius: fixedRadii[12],
    borderWidth: CARD_BORDER,
    borderColor: colors.cardsBorder,
    backgroundColor: colors.background,
    shadowColor: colors.movementCardShadow,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    gap: spacing[10],
  },
  cardArchived: { backgroundColor: colors.surface, borderColor: colors.cardsArchiveBorder },
  cardIncomplete: { backgroundColor: colors.dangerSurface, borderWidth: FLAGGED_BORDER, borderColor: colors.danger },
  cardToVerify: { backgroundColor: toVerifyColors.surface, borderWidth: FLAGGED_BORDER, borderColor: "transparent" },
  name: { ...type.listCardTitle, lineHeight: undefined, color: colors.textPrimary },
  content: { flexDirection: "row", alignItems: "center", gap: spacing[8] },
  photos: { flexDirection: "row", gap: spacing[8] },
  photo: { borderRadius: PHOTO_RADIUS, overflow: "hidden" },
  photoFallback: { backgroundColor: colors.surface },
  format: {
    position: "absolute",
    right: spacing[4],
    bottom: spacing[4],
    maxWidth: "90%",
    minHeight: 18,
    justifyContent: "center",
    paddingHorizontal: spacing[6],
    borderRadius: 6,
  },
  formatLabel: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 10, color: colors.background },
  overflow: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0, 0, 0, 0.6)" },
  overflowLabel: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 16, color: colors.background },
  movementColumn: { flex: 1, minWidth: 0, gap: spacing[4], paddingLeft: spacing[6] },
  movementRow: { flexDirection: "row", gap: spacing[4] },
  movementTexts: { flex: 1, minWidth: 0, gap: spacing[4] },
  movement: { ...type.parametersText, color: colors.textPrimary },
  volume: { color: colors.textSecondary },
  names: { ...type.parametersText, lineHeight: 20, color: colors.textSecondary },
  details: { flexDirection: "row", alignItems: "center", gap: spacing[4] },
  detailsWithStart: { minHeight: AGENDA_ICON_SIZE, paddingRight: AGENDA_ICON_SIZE + spacing[8] },
  chronometer: { width: 14, height: 14 },
  detailsText: { ...type.supporting, flex: 1, color: colors.textSecondary },
  detailsDuration: { fontFamily: "Inter_700Bold", fontWeight: "700" },
  start: { position: "absolute" },
});
