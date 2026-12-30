import { Image } from "expo-image";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { spokenDurations } from "@/domain/activities/durationFormat";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { MediaPreview, useMediaUriResolver, type MediaPreviewSource } from "@/features/activities/MediaPreview";
import { movementDisplayName } from "@/features/activities/movementDisplayName";
import { AgendaPlayButton, AGENDA_ICON_SIZE, AGENDA_ICON_TOUCH } from "@/features/planning/AgendaStatusIcon";
import {
  formatCatalogueSessionDuration,
  movementFormatLabel,
  objectivesFromMovements,
  type CatalogueMosaicImage,
  type CatalogueMovement,
  type CatalogueMovementFormat,
  type CatalogueObjectiveLine,
  type CatalogueObjectives,
  type SessionCatalogueProjection,
} from "@/features/sessions/sessionCatalogueProjection";
import { catalogueFormatLabelBackground } from "@/features/sessions/catalogueFormatColors";
import { specialtyLabel } from "@/domain/catalogue/dimensionReferentials";
import type { PillRect } from "@/shared/ui/CatalogueDimensionFilters";
import { FREE_SESSION_FORMAT, SESSION_FORMATS, sessionFormatOf, type SessionFormat } from "@/features/sessions/sessionFormats";
import { strings } from "@/shared/i18n";
import { toVerifyColors } from "@/shared/ui/toVerifyColors";
import { colors, fixedRadii, spacing, type } from "@/shared/ui/tokens";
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
 *
 * Révision du 30/12/2026 (Hermann ; Figma « Catalogue des séances — Filtre actif Archivé — Cartes objectifs à gauche » `16218:31014`) —
 * présentation seule ; comportements, bouton Démarrer avec durée et pastille de spécialité (menu) inchangés :
 * - ligne 1 : nom à gauche, étiquettes des formats utilisés à droite (couleurs du format, « Format libre » sans format ; plusieurs :
 *   rangée qui défile comme le carrousel) ; plus de format sur les photos ;
 * - corps en deux colonnes : à gauche les objectifs (quatre mouvements au plus ; multiplicateur « 3 × » / « + » / « + 2 × » aligné à
 *   droite, cible à gauche, écart 6, nom gris tronqué ; en-tête « AMRAP 12′ : » des formats non comptés en tours — révisé le même jour :
 *   objectif complet en un seul texte aligné à droite, puis le nom) ; à droite (148) un carrousel horizontal de photos
 *   64 × 64 (écart 4, une par mouvement, deux entières et le début de la troisième), puis « Équipements : … » (« aucun ») ;
 * - ligne du bas : pastille de spécialité à gauche, Démarrer avec durée à droite ; matériel et zones corporelles retirés ;
 * - noms des mouvements sans le texte entre parenthèses (`movementDisplayName`, affichage seul).
 * [Un ou deux mouvements : photos à gauche, noms et volumes à droite ; trois et plus : quatre photos au plus, « +N », noms dessous ;
 * format sur chaque photo ; matériel sur la ligne du bas — remplacés le 30/12/2026.]
 */

const DURATION_ICON = require("../../../assets/icons/icon-carte-seance-duree.svg");
const t = strings.screens.sessions.catalogueCard;
/** Vignettes attendues avant le premier affichage de la liste : celles du début du carrousel (deux entières et la troisième). */
const MAX_PHOTOS = 4;

const movementsOf = (projection: SessionCatalogueProjection): readonly CatalogueMovement[] => projection.movements ?? [];

/**
 * Constat de Hermann du 27/12/2026 (« Le contenu des écrans du catalogue des séances et des mouvements ne s'affichent pas en une fois,
 * je pensais que c'était réglé. ») — règle « Affichage en un temps » : vignettes de la mosaïque d'une carte (quatre au plus, dans l'ordre
 * des photos montrées), URI d'affichage résolues, pour que la liste attende leurs miniatures avant son premier affichage.
 */
export function sessionCardPhotoSources(projection: SessionCatalogueProjection, resolveUri: (uri: string) => string): readonly MediaPreviewSource[] {
  // Hermann, 30/12/2026 : photos du carrousel = images de `distinctMovementsOf` (ordre et dédoublonnage par mouvement, comme `SessionCard`).
  return projection.mosaic.map((image) => ({ uri: resolveUri(image.uri), isVideo: image.isVideo })).slice(0, MAX_PHOTOS);
}

export function sessionCatalogueCardAccessibilityLabel(projection: SessionCatalogueProjection): string {
  const objectives = objectivesOf(projection);
  return spokenDurations(
    [
      projection.name,
      ...sessionCardFormats(projection).map(sessionFormatLabel),
      ...objectives.lines.map((line) =>
        // En-tête lu sans ses deux-points (« 3 tours », « AMRAP 12′00″ »).
        line.kind === "HEADER" ? line.text.replace(/\s*:$/, "") : [line.objective, movementDisplayName(line.name)].filter((part) => part.length > 0).join(" "),
      ),
      formatCatalogueSessionDuration(projection.duration, projection.forTimeBound),
      // Hermann, 28/12/2026 : zones corporelles retirées de la carte, donc de son nom accessible. [Zones lues — remplacé.]
      equipmentLabel(projection),
      projection.status === "ARCHIVED" ? t.archivedAccessibility : "",
    ]
      .filter((part) => part.length > 0)
      .join(", "),
  );
}

/** Hermann, 30/12/2026 : « Équipements : <valeur> », « Équipements : aucun » s'il n'y en a pas. [« Sans matériel » — remplacé.] */
function equipmentLabel(projection: SessionCatalogueProjection): string {
  const names = projection.equipmentNames ?? [];
  return fillTemplate(t.equipmentLine, { value: names.length > 0 ? names.join(t.listSeparator) : t.equipmentNone });
}

/** Objectifs de la projection ; projection d'une autre origine : déduits des mouvements, sans tours. */
const objectivesOf = (projection: SessionCatalogueProjection): CatalogueObjectives => projection.objectives ?? objectivesFromMovements(movementsOf(projection));

/**
 * Formats de la séance, étiquettes de la ligne 1. Hermann, 30/12/2026 : « L'étiquette affiche les formats utilisés, s'il y en a trop ils
 * peuvent défiler avec le carrousel. » Formats distincts portés par les mouvements, dans l'ordre de la composition ; Libre seulement sans
 * aucun format (règle de D-601 pour les noms des formats). [Une seule étiquette, premier format — remplacé le 30/12/2026.]
 */
export function sessionCardFormats(projection: SessionCatalogueProjection): readonly CatalogueMovementFormat[] {
  const formats = [...new Set(movementsOf(projection).map((movement) => movement.format))].filter((format) => format !== "FREE");
  return formats.length > 0 ? formats : ["FREE"];
}

/** Libellé d'une étiquette : nom du format ; « Format libre » à la place de « Libre » (Hermann, 30/12/2026). */
export function sessionFormatLabel(format: CatalogueMovementFormat): string {
  return format === "FREE" ? t.freeFormatLabel : movementFormatLabel(format);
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
  const objectives = objectivesOf(projection);
  const formats = sessionCardFormats(projection);
  const duration = formatCatalogueSessionDuration(projection.duration, projection.forTimeBound);
  const specialties = projection.specialtyIds ?? [];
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
      {/* Ligne 1 (Hermann, 30/12/2026) : nom à gauche (deux lignes au plus, inchangé), étiquette du format à droite. */}
      <View style={styles.nameRow} testID={`session-card-${id}-name-row`}>
        <Text style={styles.name} numberOfLines={2} testID={`session-card-${id}-name`}>
          {projection.name}
        </Text>
        <FormatLabels id={id} formats={formats} />
      </View>
      <View style={styles.body} testID={`session-card-${id}-body`}>
        <Objectives id={id} objectives={objectives} />
        <View style={styles.side} testID={`session-card-${id}-side`}>
          <Photos id={id} images={projection.mosaic} movements={movements} onOpen={onOpen} cardPress={cardPress} />
          <Text style={styles.equipment} numberOfLines={1} testID={`session-card-${id}-equipment`}>
            {equipmentLabel(projection)}
          </Text>
        </View>
      </View>
      {/* Ligne du bas : pastille de spécialité à gauche, Démarrer avec durée à droite. [Matériel entre les deux — remplacé le 30/12/2026.] */}
      <View style={styles.details} testID={`session-card-${id}-details`}>
        <SpecialtyPill id={id} specialties={specialties} {...(onEditSpecialties !== undefined ? { onPress: onEditSpecialties } : {})} />
        <SessionDurationStartButton id={id} duration={duration} archived={archived} {...(onStart !== undefined ? { onStart } : {})} />
      </View>
    </View>
  );
}

/**
 * Étiquettes des formats (Hermann, 30/12/2026). Un format : étiquette seule, à droite du nom (Figma). Plusieurs : rangée qui défile
 * horizontalement comme le carrousel, dans une zone de la largeur du carrousel (148), alignée à droite ; défilement sans rebond.
 */
function FormatLabels({ id, formats }: { readonly id: string; readonly formats: readonly CatalogueMovementFormat[] }) {
  const labels = formats.map((format, index) => (
    <View key={format} style={[styles.format, { backgroundColor: catalogueFormatLabelBackground(format) }]} testID={`session-card-${id}-format-label-${index}`}>
      <Text style={styles.formatLabel} numberOfLines={1} testID={`session-card-${id}-format-label-${index}-text`}>
        {sessionFormatLabel(format)}
      </Text>
    </View>
  ));
  if (formats.length === 1) return labels[0]!;
  return (
    <ScrollView
      horizontal
      bounces={false}
      alwaysBounceHorizontal={false}
      showsHorizontalScrollIndicator={false}
      style={styles.formatsScroller}
      contentContainerStyle={styles.formatsContent}
      testID={`session-card-${id}-formats`}
    >
      {labels}
    </ScrollView>
  );
}

/**
 * Objectifs (Hermann, 30/12/2026, révision de la colonne des objectifs) : deux colonnes seulement — l'objectif complet en un seul texte
 * (préfixe de circuit, séries, cible), aligné à droite, puis le nom du mouvement (gris, à gauche, une ligne, tronqué), à 6 l'un de l'autre.
 * La colonne de l'objectif prend la largeur de l'objectif le plus large de la carte, 45 % de la zone de texte au plus ; au-delà, l'objectif
 * est tronqué (…), le nom garde le reste. Aucune largeur réservée : sans objectif, le nom part du bord gauche. L'en-tête d'un format non
 * compté en tours (« AMRAP 12′00″ : ») occupe une ligne entière : place réservée dans chaque colonne, texte posé par-dessus.
 * [Trois colonnes multiplicateur (30) / cible (44) / nom — remplacées le 30/12/2026.]
 */
function Objectives({ id, objectives }: { readonly id: string; readonly objectives: CatalogueObjectives }) {
  const { lines } = objectives;
  const cell = (index: number, part: string) => `session-card-${id}-objective-${index}-${part}`;
  const valued = lines.some((line) => line.kind === "MOVEMENT" && line.objective.length > 0);
  const slot = (line: CatalogueObjectiveLine, index: number, part: "value" | "name") => {
    if (line.kind === "HEADER") return <View key={line.key} style={styles.objectiveSlot} />;
    return (
      <Text key={line.key} style={part === "value" ? [styles.objectiveStrong, styles.objectiveValue] : styles.objectiveName} numberOfLines={1} testID={cell(index, part)}>
        {part === "value" ? line.objective : movementDisplayName(line.name)}
      </Text>
    );
  };
  return (
    <View style={styles.objectives} testID={`session-card-${id}-movements`}>
      {valued ? (
        <View style={[styles.objectiveColumn, styles.valueColumn]} testID={`session-card-${id}-objectives-value-column`}>
          {lines.map((line, index) => slot(line, index, "value"))}
        </View>
      ) : null}
      <View style={[styles.objectiveColumn, styles.nameColumn, valued ? styles.nameColumnAfterValue : null]} testID={`session-card-${id}-objectives-name-column`}>
        {lines.map((line, index) => slot(line, index, "name"))}
      </View>
      {lines.map((line, index) =>
        line.kind === "HEADER" ? (
          <Text key={line.key} style={[styles.objectiveStrong, styles.objectiveHeader, { top: index * (OBJECTIVE_LINE + OBJECTIVE_GAP) }]} numberOfLines={1} testID={cell(index, "header")}>
            {line.text}
          </Text>
        ) : null,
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

const photoId = (image: CatalogueMosaicImage) => `${image.key}|${image.uri}`;

/**
 * Liste virtualisée du Catalogue des Séances (Hermann, 27/12/2026 : « Je souhaite rien perdre en particulier. ») : photos
 * définitivement illisibles, mémorisées hors des cartes (identifiant de photo). `null` : chaque carte garde sa propre mémoire.
 */
export const SessionCardPhotoMemoryContext = createContext<{
  readonly unavailable: ReadonlySet<string>;
  readonly markUnavailable: (key: string) => void;
} | null>(null);

/**
 * Carrousel des photos (Hermann, 30/12/2026) : une photo par mouvement, 64 × 64, écart 4, défilement horizontal dans une zone de 148 (deux
 * photos entières et le début de la troisième) ; plus de mosaïque ni de case « +N », plus de format sur les photos. Hermann, 30/12/2026 :
 * « le carrousel réutilise le rendu d'image existant de SessionCard (cadrage `crop` avec `view`, indicateur vidéo, ordre et dédoublonnage
 * par mouvement de `distinctMovementsOf`) » — images de `projection.mosaic`, rendues par `MediaPreview` avec les mêmes arguments que la
 * mosaïque de `SessionCard` (`crop: { box, view }`, `isVideo` : affiche de la vidéo, photo illisible retirée) ; seules la disposition et la
 * taille changent. La logique de mosaïque 2 × 2 (`sessionMosaic`) reste à `SessionCard`, qui l'utilise encore. Défilement actif
 * seulement quand les photos dépassent la zone, sans rebond : une ou deux photos laissent le glissé à la carte. Un appui sur une photo
 * ouvre la Séance comme la carte (D-726 : il anime aussi la carte entière). [Quatre photos au plus, « +N », format sur chaque photo —
 * remplacés le 30/12/2026.]
 */
function Photos({
  id,
  images,
  movements,
  onOpen,
  cardPress,
}: {
  readonly id: string;
  /** Images des mouvements distincts (`distinctMovementsOf`). */
  readonly images: readonly CatalogueMosaicImage[];
  /** Formats des mouvements : illustration d'une séance sans photo (inchangée). */
  readonly movements: readonly CatalogueMovement[];
  readonly onOpen: (() => void) | undefined;
  readonly cardPress: ReturnType<typeof useCardPressRelay>;
}) {
  const resolveUri = useMediaUriResolver();
  const box = { width: PHOTO, height: PHOTO };
  // Une photo définitivement illisible est traitée comme absente, jamais un cadre gris vide (recette du 26/11/2026).
  const [ownUnavailable, setUnavailable] = useState<ReadonlySet<string>>(() => new Set());
  const ownMarkUnavailable = useCallback((key: string) => setUnavailable((current) => (current.has(key) ? current : new Set([...current, key]))), []);
  // Liste virtualisée (27/12/2026, Hermann : « Je souhaite rien perdre en particulier. ») : la mémoire des photos illisibles est
  // tenue par la liste quand elle la fournit, pour survivre au démontage de la carte par le défilement. Sans liste : celle de la carte.
  const memory = useContext(SessionCardPhotoMemoryContext);
  const unavailable = memory?.unavailable ?? ownUnavailable;
  const markUnavailable = memory?.markUnavailable ?? ownMarkUnavailable;
  const photos = images.filter((image) => !unavailable.has(photoId(image)));
  const pressProps = {
    onPress: onOpen,
    disabled: onOpen === undefined,
    ...(cardPress !== null ? { onPressIn: cardPress.onPressIn, onPressOut: cardPress.onPressOut } : {}),
    accessible: false,
  };
  if (photos.length === 0) {
    const format = illustrationOf(movements);
    return (
      <Pressable {...pressProps} style={styles.carousel} testID={`session-card-${id}-visual-open`}>
        <View style={[styles.photo, box]}>
          <Image source={format.thumbnail} style={box} accessible={false} testID={`session-card-${id}-format-${format.key}`} />
        </View>
      </Pressable>
    );
  }
  const scrolls = photos.length * PHOTO + (photos.length - 1) * PHOTO_GAP > CAROUSEL_WIDTH;
  return (
    <ScrollView
      horizontal
      scrollEnabled={scrolls}
      bounces={false}
      alwaysBounceHorizontal={false}
      showsHorizontalScrollIndicator={false}
      style={styles.carousel}
      testID={`session-card-${id}-photos`}
    >
      <Pressable {...pressProps} style={styles.photos} testID={`session-card-${id}-visual-open`}>
        {photos.map((image, index) => (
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
          </View>
        ))}
      </Pressable>
    </ScrollView>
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
/** Hermann, 30/12/2026 (Figma `16218:31014`) : colonne des photos de 148, photos à 4 l'une de l'autre. [Photos à 8 — remplacé.] */
const CAROUSEL_WIDTH = 148;
const PHOTO_GAP = spacing[4];
/**
 * Colonnes des objectifs (Hermann, 30/12/2026) : objectif à 45 % de la zone de texte au plus, écart 6 avant le nom ; lignes de 16 à 2 l'une
 * de l'autre. [Multiplicateur 30 et cible 44 au moins — remplacés le 30/12/2026.]
 */
const OBJECTIVE_MAX_SHARE = "45%";
const NAME_GAP = spacing[6];
const OBJECTIVE_LINE = 16;
const OBJECTIVE_GAP = spacing[2];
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
  // Hermann, 30/12/2026 : « Aligne le nom du format à droite de la carte » — le nom prend le reste de la ligne, l'étiquette va au bord droit.
  name: { ...type.listCardTitle, lineHeight: undefined, color: colors.textPrimary, flex: 1, minWidth: 0 },
  // Se resserre si la place manque ; Démarrer avec durée jamais (Hermann, 30/12/2026 : plus de matériel entre les deux).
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
  // Ligne 1 : nom (reste de la largeur) et étiquette du format, à 12 l'un de l'autre.
  nameRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing[12] },
  // Étiquette du format (Figma `16234:30876`) : retraits 6 / 3, rayon 6, Inter Medium 10 blanc, couleur du format.
  format: { flexShrink: 0, marginTop: 1, paddingHorizontal: spacing[6], paddingVertical: 3, borderRadius: 6 },
  formatsScroller: { width: CAROUSEL_WIDTH, flexGrow: 0, flexShrink: 0 },
  formatsContent: { flexGrow: 1, justifyContent: "flex-end", gap: spacing[4] },
  formatLabel: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 10, lineHeight: 12, color: colors.background },
  // Corps : objectifs (reste de la largeur) et photos (148), à 12 l'un de l'autre.
  body: { flexDirection: "row", alignItems: "flex-start", gap: spacing[12] },
  objectives: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "flex-start" },
  objectiveColumn: { gap: OBJECTIVE_GAP },
  // Largeur de l'objectif le plus large, 45 % au plus ; chaque objectif occupe toute la colonne, aligné à droite.
  // Hermann, 30/12/2026 : « garder les alignements mais aligner au maximum vers la gauche pour laisser le plus de place possible au nom, et
  // pas trop d'espace entre les chiffres / unités et leur nom ». Chaque objectif garde la largeur de son texte, poussé au bord droit de la
  // colonne : la colonne prend ainsi exactement la largeur du plus large. [Texte étiré sur la colonne avec `textAlign: "right"` — remplacé :
  // sur iOS, un texte aligné à droite se mesure à toute la largeur disponible, la colonne montait à 45 % et repoussait les noms.]
  valueColumn: { maxWidth: OBJECTIVE_MAX_SHARE, flexShrink: 0, alignItems: "flex-end" },
  nameColumn: { flex: 1, minWidth: 0 },
  nameColumnAfterValue: { marginLeft: NAME_GAP },
  objectiveSlot: { height: OBJECTIVE_LINE },
  // Objectif et en-tête : Inter Medium 12 / 16, noir ; nom : Inter Regular 12 / 16, gris.
  objectiveStrong: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 12, lineHeight: OBJECTIVE_LINE, height: OBJECTIVE_LINE, color: colors.textPrimary },
  objectiveValue: { maxWidth: "100%" },
  objectiveHeader: { position: "absolute", left: 0, right: 0 },
  objectiveName: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: OBJECTIVE_LINE, height: OBJECTIVE_LINE, color: colors.textSecondary },
  side: { width: CAROUSEL_WIDTH, flexShrink: 0, gap: spacing[4] },
  carousel: { width: CAROUSEL_WIDTH, height: PHOTO, flexGrow: 0 },
  photos: { flexDirection: "row", gap: PHOTO_GAP },
  photo: { borderRadius: PHOTO_RADIUS, overflow: "hidden" },
  photoFallback: { backgroundColor: colors.surface },
  // « Équipements : … » : gris 12 / 16, une ligne tronquée.
  equipment: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 16, color: colors.textSecondary },
  details: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: CAPSULE_HEIGHT, gap: spacing[8] },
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
