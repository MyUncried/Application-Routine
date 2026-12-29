import { Image } from "expo-image";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { spokenDurations } from "@/domain/activities/durationFormat";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { MediaPreview, useMediaUriResolver, type MediaPreviewSource } from "@/features/activities/MediaPreview";
import { AgendaPlayButton, AGENDA_ICON_SIZE, AGENDA_ICON_TOUCH } from "@/features/planning/AgendaStatusIcon";
import {
  formatCatalogueSessionDuration,
  movementFormatLabel,
  type CatalogueMosaicImage,
  type CatalogueMovement,
  type CatalogueMovementFormat,
  type SessionCatalogueProjection,
} from "@/features/sessions/sessionCatalogueProjection";
import { catalogueFormatLabelBackground } from "@/features/sessions/catalogueFormatColors";
import { specialtyLabel } from "@/domain/catalogue/dimensionReferentials";
import type { PillRect } from "@/shared/ui/CatalogueDimensionFilters";
import { FREE_SESSION_FORMAT, SESSION_FORMATS, sessionFormatOf, type SessionFormat } from "@/features/sessions/sessionFormats";
import { strings } from "@/shared/i18n";
import { toVerifyColors } from "@/shared/ui/toVerifyColors";
import { colors, fixedRadii, layout, spacing, type } from "@/shared/ui/tokens";
import { useCardPressRelay } from "@/shared/ui/useCardPress";

/**
 * Carte d'une séance du catalogue des séances (Hermann, 24/12/2026 ; Figma `P-Catalogue des séances`). Présentation pure de la projection.
 * La carte `SessionCard` reste celle de la sélection de la Planification, revue à part.
 *
 * - Un ou deux mouvements : photos à gauche, noms et volumes à droite.
 * - Trois mouvements ou plus : jusqu'à quatre photos ; au-delà, trois photos et « +N » ; noms dessous, sur deux lignes au plus.
 * - Nom du format sur chaque photo ; ligne « durée • zones • matériel » ; Démarrer en bas à droite, absent d'une séance archivée.
 * - Un mouvement sans photo (ou dont la photo est illisible) est absent des photos, pas des noms (D-600). Sans aucune photo :
 *   illustration du format de la séance, sinon Libre.
 *
 * D-723 (DSF « Carte de séance du catalogue — révision », demande de Hermann du 27/12/2026 ; Figma `15797:31248`) — présentation
 * seule, comportements inchangés : photos de 64 ; noms des mouvements (trois et plus) en 12 / 16, gris ; ligne du bas « zones •
 * matériel » ; durée dans une capsule qui prolonge Démarrer vers la gauche (horloge fine grise, durée Semi Bold 12 noire) ; libellé
 * de format des photos aux couleurs de l'arbitrage D ; pastille Spécialité en haut à droite du nom (« +N »), qui ouvre le menu des
 * spécialités de la séance ; marges 12 en haut, 8 en bas. [Ligne « durée • zones • matériel » avec chronomètre, durée en gras ;
 * photos de 78,5 ; noms 13 / 20 ; marges de 16 — remplacés.]
 *
 * Révision du 28/12/2026 (Hermann : « Carte de séance (SessionCard) et carte repliée : changement de présentation uniquement,
 * comportements inchangés. ») : ligne du bas = pastille Spécialité, matériel (« Sans matériel » si aucun), Démarrer avec durée ;
 * zones corporelles retirées ; nom sur toute la largeur, deux lignes au plus ; pastille de 22, texte + 24 ; écart de 8 entre les
 * blocs. Hauteurs (nom sur une ligne) : 146 (un ou deux mouvements, sans photo), 180 (trois et plus). [Ligne « zones • matériel »,
 * pastille en haut à droite du nom, écart de 10 — remplacés le 28/12/2026.]
 */

const DURATION_ICON = require("../../../assets/icons/icon-carte-seance-duree.svg");
const t = strings.screens.sessions.catalogueCard;
const MAX_PHOTOS = 4;
/** Jusqu'à deux mouvements : noms et volumes à côté des photos. */
const SIDE_BY_SIDE_MAX = 2;

const movementsOf = (projection: SessionCatalogueProjection): readonly CatalogueMovement[] => projection.movements ?? [];

/**
 * Constat de Hermann du 27/12/2026 (« Le contenu des écrans du catalogue des séances et des mouvements ne s'affichent pas en une fois,
 * je pensais que c'était réglé. ») — règle « Affichage en un temps » : vignettes de la mosaïque d'une carte (quatre au plus, dans l'ordre
 * des photos montrées), URI d'affichage résolues, pour que la liste attende leurs miniatures avant son premier affichage.
 */
export function sessionCardPhotoSources(projection: SessionCatalogueProjection, resolveUri: (uri: string) => string): readonly MediaPreviewSource[] {
  return movementsOf(projection)
    .flatMap((movement) => (movement.image === null ? [] : [{ uri: resolveUri(movement.image.uri), isVideo: movement.image.isVideo }]))
    .slice(0, MAX_PHOTOS);
}

export function sessionCatalogueCardAccessibilityLabel(projection: SessionCatalogueProjection): string {
  const movements = movementsOf(projection);
  const formats = [...new Set(movements.map((movement) => movementFormatLabel(movement.format)))];
  return spokenDurations(
    [
      projection.name,
      ...movements.map(({ name, volume }) => (volume !== null && movements.length <= SIDE_BY_SIDE_MAX ? `${name} ${volume}` : name)),
      ...formats,
      formatCatalogueSessionDuration(projection.duration, projection.forTimeBound),
      // Hermann, 28/12/2026 : zones corporelles retirées de la carte, donc de son nom accessible. [Zones lues — remplacé.]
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
  onEditSpecialties,
}: {
  readonly projection: SessionCatalogueProjection;
  /** D-723 : appui sur la pastille Spécialité — menu des spécialités de la séance, ancré sous la pastille. Absent : pastille en lecture. */
  readonly onEditSpecialties?: (rect: PillRect) => void;
  /** Toucher des photos : ouvre la Séance, comme le reste de la carte. */
  readonly onOpen?: () => void;
  /** Démarrer exécute la Séance ; absent, Démarrer reste présent et indisponible. */
  readonly onStart?: () => void;
}) {
  const id = projection.id;
  const cardPress = useCardPressRelay();
  const archived = projection.status === "ARCHIVED";
  const incomplete = projection.incomplete;
  const toVerify = !incomplete && projection.toVerify;
  const border = incomplete || toVerify ? FLAGGED_BORDER : CARD_BORDER;
  const movements = movementsOf(projection);
  const sideBySide = movements.length <= SIDE_BY_SIDE_MAX;
  const duration = formatCatalogueSessionDuration(projection.duration, projection.forTimeBound);
  const specialties = projection.specialtyIds ?? [];
  // Hermann, 28/12/2026 : « Ligne du bas : retirer les zones corporelles. À gauche, la pastille de spécialité (qui était en haut à
  // droite du nom), puis le matériel en gris 12, coupé en premier si la place manque ; « Sans matériel » si aucun. À droite, le bouton
  // Démarrer avec durée inchangé. » (D-723 § 1.) [Ligne « zones • matériel » ; pastille en haut à droite du nom — remplacé le 28/12/2026.]
  const bottomRow = (
    <View style={styles.details} testID={`session-card-${id}-details`}>
      <SpecialtyPill id={id} specialties={specialties} {...(onEditSpecialties !== undefined ? { onPress: onEditSpecialties } : {})} />
      <Text style={styles.detailsText} numberOfLines={1} testID={`session-card-${id}-details-text`}>
        {equipmentLabel(projection)}
      </Text>
      <SessionDurationStartButton id={id} duration={duration} archived={archived} {...(onStart !== undefined ? { onStart } : {})} />
    </View>
  );
  return (
    <View
      style={[
        styles.card,
        archived ? styles.cardArchived : null,
        incomplete ? styles.cardIncomplete : toVerify ? styles.cardToVerify : null,
        { paddingTop: CARD_PADDING_TOP - border, paddingBottom: CARD_PADDING_BOTTOM - border, paddingHorizontal: CARD_PADDING - border },
      ]}
      testID={`session-card-${id}`}
    >
      {/* Hermann, 28/12/2026 : « Nom de la séance : il retrouve toute la largeur de la carte (plus de réserve à droite pour la
          pastille) ; deux lignes au plus. » [Nom et pastille sur une même ligne, nom à 8 de la pastille, largeur minimale de 88 —
          remplacé le 28/12/2026.] */}
      <Text style={styles.name} numberOfLines={2} testID={`session-card-${id}-name`}>
        {projection.name}
      </Text>
      <View style={styles.content}>
        {/* D-726 : les photos ouvrent la Séance comme la carte — leur appui anime aussi la carte entière (relais de `useCardPress`). */}
        <Pressable
          onPress={onOpen}
          disabled={onOpen === undefined}
          {...(cardPress !== null ? { onPressIn: cardPress.onPressIn, onPressOut: cardPress.onPressOut } : {})}
          accessible={false}
          testID={`session-card-${id}-visual-open`}
        >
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
      {/* D-723 § 1 (Figma `15797:31248`) : trois mouvements ou plus, noms à 2 de la ligne du bas (hauteur 180). */}
      {sideBySide ? (
        bottomRow
      ) : (
        <View style={styles.namesAndBottom} testID={`session-card-${id}-names-and-bottom`}>
          <Text style={styles.names} numberOfLines={2} testID={`session-card-${id}-movements`}>
            {movements.map((movement) => movement.name).join(` ${BULLET} `)}
          </Text>
          {bottomRow}
        </View>
      )}
    </View>
  );
}

/**
 * Bouton Démarrer avec durée (D-723 ; Figma `15797:31248`, `16007:30301`) : capsule horloge fine + durée qui prolonge vers la gauche
 * le bouton rond Démarrer inchangé ; séance archivée : durée seule (sans Démarrer). Partagé avec la carte repliée de 72 (`SessionCard`).
 */
export function SessionDurationStartButton({
  id,
  duration,
  archived,
  onStart,
}: {
  readonly id: string;
  readonly duration: string;
  readonly archived: boolean;
  readonly onStart?: () => void;
}) {
  return (
    <View style={styles.capsule} pointerEvents="box-none" testID={`session-card-${id}-duration-capsule`}>
      {duration.length > 0 ? (
        <Pressable
          onPress={onStart}
          disabled={archived || onStart === undefined}
          accessible={false}
          style={[styles.capsuleDuration, archived ? styles.capsuleDurationAlone : null]}
          testID={`session-card-${id}-duration-zone`}
        >
          <Image source={DURATION_ICON} style={styles.durationIcon} contentFit="contain" accessible={false} />
          <Text style={styles.capsuleText} numberOfLines={1} testID={`session-card-${id}-duration`}>
            {duration}
          </Text>
        </Pressable>
      ) : null}
      {archived ? null : (
        // Démarrer intercepte son toucher, jamais transmis à la carte ; emplacement de 44 centré sur l'icône de 28.
        <AgendaPlayButton
          onPress={onStart ?? (() => undefined)}
          disabled={onStart === undefined}
          accessibilityLabel={onStart === undefined ? t.startUnavailableAccessibilityLabel : t.start}
          shadowColor={colors.catalogueSessionsContext}
          style={styles.start}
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
// D-723, arbitrage D (27/12/2026) : `catalogueFormatLabelBackground` (Tabata, EMOM pleins ; autres foncés de 28 %, opacité 0,88).
// [Teinte `dark` à 70 % (`B3`) — remplacée.]
const formatLabelTone = (format: CatalogueMovementFormat) => catalogueFormatLabelBackground(format);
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

/**
 * D-723 : pastille Spécialité, en bas à gauche de la carte, avant le matériel — principale, « +N » pour les autres ; aucune spécialité :
 * « Sans spécialité » (recette du 27/12/2026). Un appui ouvre le menu des spécialités de la séance ; son toucher n'est jamais transmis à
 * la carte. Hermann, 28/12/2026 : « Pastille : même contenu (spécialité principale + « +N »), même appui = menu des spécialités de la
 * séance ; 22 de haut, largeur = texte + 24 ». [En haut à droite du nom, largeur = texte + 16 — remplacé le 28/12/2026.]
 * Hermann, 27/12/2026 : « assure toi que la pastille est sur une ligne, jamais sur deux » — une seule ligne, largeur du texte ; si la
 * place manque, le matériel est coupé d'abord, puis le nom de la spécialité se termine par « … » et « +N » reste visible.
 * [Sur deux lignes au besoin — remplacé.]
 */
function SpecialtyPill({
  id,
  specialties,
  onPress,
}: {
  readonly id: string;
  readonly specialties: readonly string[];
  readonly onPress?: (rect: PillRect) => void;
}) {
  // Cadre de la pastille mesuré dans la fenêtre à l'appui : une seule source pour le trou du voile et la pointe du menu. Hermann,
  // 27/12/2026 : « Catalogue séance : le voile n'est pas bien positionné par rapport à la pastille ». [Rectangle tiré du point touché
  // (`pressedRect`, relatif à l'élément touché, le libellé) — remplacé : trou décalé d'environ 10 vers la droite et vers le bas.]
  const pill = useRef<View>(null);
  const main = specialties.length === 0 ? t.noSpecialty : specialtyLabel(specialties[0]!);
  const more = specialties.length > 1 ? ` +${specialties.length - 1}` : null;
  return (
    <View style={styles.specialtyPill}>
      <Pressable
        ref={pill}
        onPress={() =>
          pill.current?.measureInWindow?.((x, y, width, height) => {
            if (width > 0 && height > 0) onPress?.({ x, y, width, height });
          })
        }
        disabled={onPress === undefined}
        accessibilityRole="button"
        accessibilityLabel={specialties.length === 0 ? t.noSpecialty : specialties.map(specialtyLabel).join(", ")}
        hitSlop={{ top: 11, bottom: 11 }}
        style={styles.specialtyPillPress}
        testID={`session-card-${id}-specialty`}
      >
        <View style={styles.specialtyPillLabel} testID={`session-card-${id}-specialty-label`}>
          <Text style={[styles.specialtyPillText, styles.specialtyPillMain]} numberOfLines={1} ellipsizeMode="tail" testID={`session-card-${id}-specialty-label-main`}>
            {main}
          </Text>
          {more !== null ? (
            <Text style={styles.specialtyPillText} numberOfLines={1} testID={`session-card-${id}-specialty-label-more`}>
              {more}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
}

const BULLET = "•";
const CARD_BORDER = 0.5;
/** Séance incomplète ou à vérifier : même liseré que l'ancienne carte. */
const FLAGGED_BORDER = 1;
const CARD_PADDING = spacing[16];
/** D-723 : marges de 12 en haut, 8 en bas. */
const CARD_PADDING_TOP = spacing[12];
const CARD_PADDING_BOTTOM = spacing[8];
/** D-723 (Figma `15797:31248`) : photos de 64. [78,5 — remplacé.] */
const PHOTO = 64;
const PHOTO_RADIUS = 10;
/** Capsule de la durée : 28 de haut, rayon 14, retrait gauche 4,2 ; horloge de 15,2. */
const CAPSULE_HEIGHT = AGENDA_ICON_SIZE;
const CAPSULE_PADDING = 4.2;
const DURATION_ICON_SIZE = 15.2;
/**
 * Pastille Spécialité (Hermann, 28/12/2026) : 22 de haut, largeur = texte + 24 (12 de chaque côté). [À 9,5 du haut et 15,5 du bord
 * droit, retrait de 8 — remplacé le 28/12/2026.]
 */
const SPECIALTY_PILL_HEIGHT = 22;
const SPECIALTY_PILL_PADDING = spacing[12];
/** Hermann, 28/12/2026 : « Écart entre blocs ramené à 8 ». [10 — remplacé.] */
const BLOCK_GAP = spacing[8];
/** D-723 § 1 : noms des mouvements (trois et plus) à 2 de la ligne du bas. */
const NAMES_BOTTOM_GAP = spacing[2];
const START_SLOP = (AGENDA_ICON_TOUCH - AGENDA_ICON_SIZE) / 2;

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
    gap: BLOCK_GAP,
  },
  cardArchived: { backgroundColor: colors.surface, borderColor: colors.cardsArchiveBorder },
  cardIncomplete: { backgroundColor: colors.dangerSurface, borderWidth: FLAGGED_BORDER, borderColor: colors.danger },
  cardToVerify: { backgroundColor: toVerifyColors.surface, borderWidth: FLAGGED_BORDER, borderColor: "transparent" },
  name: { ...type.listCardTitle, lineHeight: undefined, color: colors.textPrimary },
  // Se resserre seulement quand le matériel est déjà réduit à rien (`detailsText`, base 0).
  specialtyPill: { flexShrink: 1 },
  specialtyPillPress: {
    height: SPECIALTY_PILL_HEIGHT,
    justifyContent: "center",
    paddingHorizontal: SPECIALTY_PILL_PADDING,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.filterChipBorder,
    backgroundColor: colors.filterChipSurface,
  },
  specialtyPillLabel: { flexDirection: "row", justifyContent: "center" },
  specialtyPillMain: { flexShrink: 1 },
  specialtyPillText: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 15, color: colors.textPrimary },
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
  // Hermann, 29/12/2026 : « la police et la couleur du nom […] doivent être les mêmes quel que soit le nombre d'exercices. Utilise
  // celles de l'exemple à 3 exercices » : mêmes police et couleur que `names` (Inter Regular 12, gris). [Inter Regular 13, noir — remplacé.]
  movement: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 16, color: colors.textSecondary },
  volume: { color: colors.textSecondary },
  names: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 16, color: colors.textSecondary },
  namesAndBottom: { gap: NAMES_BOTTOM_GAP },
  details: { flexDirection: "row", alignItems: "center", minHeight: CAPSULE_HEIGHT, gap: spacing[8] },
  // Matériel : gris 12, une ligne, coupé en premier (base 0 : la pastille et Démarrer prennent leur largeur avant lui).
  detailsText: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 15, flex: 1, minWidth: 0, color: colors.textSecondary },
  capsule: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    height: CAPSULE_HEIGHT,
    borderRadius: CAPSULE_HEIGHT / 2,
    borderWidth: 1,
    borderColor: colors.agendaIconRaisedStroke,
    experimental_backgroundImage: `linear-gradient(to bottom, ${colors.agendaIconRaisedTop} 0%, ${colors.agendaIconRaisedBottom} 100%)`,
  },
  capsuleDuration: { flexDirection: "row", alignItems: "center", height: "100%", paddingLeft: CAPSULE_PADDING, gap: spacing[6] },
  capsuleDurationAlone: { paddingRight: spacing[10] },
  // Emplacement de 44 de Démarrer, centré sur son disque de 28, posé au bout de la capsule.
  start: { margin: -START_SLOP },
  durationIcon: { width: DURATION_ICON_SIZE, height: DURATION_ICON_SIZE },
  capsuleText: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 12, color: colors.sessionDurationText },
});
