import { Image } from "expo-image";
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";

import { spokenDurations } from "@/domain/activities/durationFormat";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { MediaPreview, useMediaUriResolver, type MediaPreviewSource } from "@/features/activities/MediaPreview";
import { movementDisplayName } from "@/features/activities/movementDisplayName";
import { AgendaPlayButton, AGENDA_ICON_SIZE, AGENDA_ICON_TOUCH } from "@/features/planning/AgendaStatusIcon";
import {
  carouselFromMovements,
  formatCatalogueSessionDuration,
  type CatalogueBlock,
  type CatalogueCarousel,
  type CatalogueMovement,
  type CatalogueMovementFormat,
  type CatalogueVignette,
  type SessionCatalogueProjection,
} from "@/features/sessions/sessionCatalogueProjection";
import { specialtyLabel } from "@/domain/catalogue/dimensionReferentials";
import { specialtyFamilyColors } from "@/domain/catalogue/specialtyFamilyColors";
import { readableFormatColor } from "@/features/sessions/catalogueFormatColors";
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
 * Nouvelle présentation du 30/12/2026 (Hermann ; Figma « Catalogue des séances — Carrousel structuré (proposition) ») — présentation seule ;
 * données et calculs (durée, équipements, formats), tri, filtres, recherche, appui sur la carte et action de démarrage inchangés :
 * 1. ligne 1 : titre (deux lignes au plus puis « … ») ; pastille de spécialité alignée à droite, sur la première ligne du titre (menu
 *    des spécialités inchangé) ;
 * 2. ligne 2, gris 12, à 2 sous le titre : « <format> · N mouvements · Équipements : <liste> » (« Sans équipement » si aucun) ; plusieurs
 *    formats : les deux premiers puis « +N » ; plus de pastille de format ;
 * 3. cadre arrondi 12, fond #ECEEF2, à 8 des bords de la carte ; marges intérieures 8 (haut, gauche, bas, entre carrousel et bouton), sans
 *    marge à droite ; il contient :
 *    a) le carrousel horizontal, une vignette par mouvement dans l'ordre de la séance : photo 96, nom sur deux lignes au plus (texte entre
 *       parenthèses retiré), objectif propre du mouvement en gris ; première photo alignée sur le titre ; carrousel jusqu'au bord droit du
 *       cadre, où la dernière photo visible disparaît dans un fondu (32, vers #ECEEF2) ;
 *    b) au-dessus des vignettes, la structure : trait fin gris avec étiquette (fond #ECEEF2) sur les vignettes du bloc — circuit
 *       « 2 tours », format « AMRAP 12′ », « EMOM 10′ », « Tabata · 8 tours », cycle « 2 passages » sur un niveau au-dessus ; mouvement libre :
 *       aucun trait ; sans bloc : aucune hauteur réservée ;
 *    c) le bouton de démarrage, à la largeur de son contenu, centré : triangle lecture bleu sans cercle (taille de l'horloge), « Démarrer
 *       la séance », « · », horloge, durée ; même action que le bouton précédent.
 * [Révision du 30/12/2026 (Figma `16218:31014`) : étiquettes des formats à droite du nom ; objectifs à gauche (« N tours : », « + »,
 * « N × ») ; carrousel de photos 64 dans une colonne de 148 ; « Équipements : … » sous les photos ; pastille de spécialité en bas à
 * gauche ; bouton rond Démarrer avec capsule de durée — remplacés le 30/12/2026. Révisions antérieures (24/12, D-723 du 27/12, 28/12) :
 * voir l'historique Git de ce fichier.]
 */

const DURATION_ICON = require("../../../assets/icons/icon-carte-seance-duree.svg");
/** Triangle lecture bleu sans cercle (même dessin que l'état « à lancer » de l'Agenda). */
const PLAY_ICON = require("../../../assets/icons/agenda-etat-lecture.svg");
const t = strings.screens.sessions.catalogueCard;
/** Vignettes attendues avant le premier affichage de la liste : celles du début du carrousel (trois entières et la quatrième). */
const MAX_PHOTOS = 4;

const movementsOf = (projection: SessionCatalogueProjection): readonly CatalogueMovement[] => projection.movements ?? [];

/** Carrousel de la projection ; projection d'une autre origine : déduit des mouvements, sans bloc. */
const carouselOf = (projection: SessionCatalogueProjection): CatalogueCarousel => projection.carousel ?? carouselFromMovements(movementsOf(projection));

/**
 * Constat de Hermann du 27/12/2026 (« Le contenu des écrans du catalogue des séances et des mouvements ne s'affichent pas en une fois,
 * je pensais que c'était réglé. ») — règle « Affichage en un temps » : vignettes du début du carrousel d'une carte (quatre au plus, dans
 * l'ordre des photos montrées), URI d'affichage résolues, pour que la liste attende leurs miniatures avant son premier affichage.
 */
export function sessionCardPhotoSources(projection: SessionCatalogueProjection, resolveUri: (uri: string) => string): readonly MediaPreviewSource[] {
  return carouselOf(projection)
    .vignettes.slice(0, MAX_PHOTOS)
    .flatMap((vignette) => (vignette.image === null ? [] : [{ uri: resolveUri(vignette.image.uri), isVideo: vignette.image.isVideo }]));
}

export function sessionCatalogueCardAccessibilityLabel(projection: SessionCatalogueProjection): string {
  const { vignettes, blocks } = carouselOf(projection);
  return spokenDurations(
    [
      projection.name,
      sessionInfoLine(projection),
      ...vignettes.map((vignette, index) =>
        [
          // Étiquettes des blocs qui commencent sur cette vignette, du plus extérieur au plus intérieur.
          ...blocks.filter((block) => block.first === index).sort((a, b) => a.row - b.row).map((block) => block.label),
          [movementDisplayName(vignette.name), vignette.objective].filter((part) => part.length > 0).join(" "),
        ].join(", "),
      ),
      formatCatalogueSessionDuration(projection.duration, projection.forTimeBound),
      projection.status === "ARCHIVED" ? t.archivedAccessibility : "",
    ]
      .filter((part) => part.length > 0)
      .join(", "),
  );
}

/**
 * Ligne 2 : « Équipements : <liste> », « Sans équipement » si aucun. Hermann, 31/12/2026 : « Retirer la mention du format ou du format
 * libre » ; « Retirer le nombre de mouvements sous le nom » — formats sur les étiquettes du carrousel. [« <format> · N mouvements ·
 * Équipements : <liste> », deux formats puis « +N », « Format libre » (30/12/2026) — remplacé le 31/12/2026.]
 */
export function sessionInfoLine(projection: SessionCatalogueProjection): string {
  const names = projection.equipmentNames ?? [];
  return names.length > 0 ? fillTemplate(t.equipmentLine, { value: names.join(t.listSeparator) }) : t.noEquipmentLine;
}

/** Vignette sans photo : illustration de son format, sinon Libre. */
function illustrationOf(format: CatalogueMovementFormat): SessionFormat {
  const known = format === "FREE" ? undefined : SESSION_FORMATS.find((item) => item.key === format);
  return known ?? sessionFormatOf(FREE_SESSION_FORMAT);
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
  /** Toucher des vignettes : ouvre la Séance, comme le reste de la carte. */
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
  const duration = formatCatalogueSessionDuration(projection.duration, projection.forTimeBound);
  const specialties = projection.specialtyIds ?? [];
  const carousel = carouselOf(projection);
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
      <View style={styles.header} testID={`session-card-${id}-header`}>
        {/* Ligne 1 : titre (deux lignes au plus), pastille de spécialité à droite, sur la première ligne du titre. */}
        <View style={styles.nameRow} testID={`session-card-${id}-name-row`}>
          <Text style={styles.name} numberOfLines={2} testID={`session-card-${id}-name`}>
            {projection.name}
          </Text>
          <SpecialtyPill id={id} specialties={specialties} {...(onEditSpecialties !== undefined ? { onPress: onEditSpecialties } : {})} />
        </View>
        <Text style={styles.info} testID={`session-card-${id}-info`}>
          {sessionInfoLine(projection)}
        </Text>
      </View>
      <View style={styles.frame} testID={`session-card-${id}-frame`}>
        {carousel.vignettes.length === 1 ? (
          <SingleMovement id={id} carousel={carousel} onOpen={onOpen} cardPress={cardPress}>
            <SessionStartButton id={id} duration={duration} archived={archived} {...(onStart !== undefined ? { onStart } : {})} />
          </SingleMovement>
        ) : (
          <>
            <Carousel id={id} carousel={carousel} onOpen={onOpen} cardPress={cardPress} />
            <View style={styles.details} testID={`session-card-${id}-details`}>
              <SessionStartButton id={id} duration={duration} archived={archived} {...(onStart !== undefined ? { onStart } : {})} />
            </View>
          </>
        )}
      </View>
    </View>
  );
}

/**
 * Bouton de démarrage (Hermann, 30/12/2026) : à la largeur de son contenu, centré ; triangle lecture bleu sans cercle (taille de
 * l'horloge), « Démarrer la séance », « · », horloge, durée. Même action que le bouton rond précédent ; son toucher n'est jamais transmis
 * à la carte. Séance archivée : horloge et durée seules, sans Démarrer (inchangé). [Bouton rond avec capsule de durée — remplacé.]
 */
function SessionStartButton({ id, duration, archived, onStart }: { readonly id: string; readonly duration: string; readonly archived: boolean; readonly onStart?: () => void }) {
  const durationPart =
    duration.length > 0 ? (
      <>
        <Image source={DURATION_ICON} style={styles.buttonIcon} contentFit="contain" accessible={false} />
        <Text style={styles.buttonText} numberOfLines={1} testID={`session-card-${id}-duration`}>
          {duration}
        </Text>
      </>
    ) : null;
  if (archived) {
    return durationPart === null ? null : (
      <View style={styles.button} testID={`session-card-${id}-duration-zone`}>
        {durationPart}
      </View>
    );
  }
  const disabled = onStart === undefined;
  return (
    <Pressable
      onPress={disabled ? () => undefined : onStart}
      accessibilityRole="button"
      accessibilityLabel={disabled ? t.startUnavailableAccessibilityLabel : t.startSession}
      {...(disabled ? { accessibilityState: { disabled: true } } : {})}
      hitSlop={{ top: BUTTON_SLOP, bottom: BUTTON_SLOP }}
      style={({ pressed }) => [styles.button, disabled ? styles.buttonUnavailable : pressed ? styles.buttonPressed : null]}
      testID={`session-card-${id}-start`}
    >
      <Image source={PLAY_ICON} style={styles.buttonIcon} contentFit="contain" accessible={false} testID={`session-card-${id}-start-icon`} />
      <Text style={styles.buttonText} numberOfLines={1} testID={`session-card-${id}-start-label`}>
        {t.startSession}
      </Text>
      {durationPart !== null ? (
        <>
          <Text style={styles.buttonText}>{INFO_DOT}</Text>
          {durationPart}
        </>
      ) : null}
    </Pressable>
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

const photoId = (image: NonNullable<CatalogueVignette["image"]>) => `${image.key}|${image.uri}`;

/**
 * Liste virtualisée du Catalogue des Séances (Hermann, 27/12/2026 : « Je souhaite rien perdre en particulier. ») : photos
 * définitivement illisibles, mémorisées hors des cartes (identifiant de photo). `null` : chaque carte garde sa propre mémoire.
 */
export const SessionCardPhotoMemoryContext = createContext<{
  readonly unavailable: ReadonlySet<string>;
  readonly markUnavailable: (key: string) => void;
} | null>(null);

/**
 * Carrousel structuré (Hermann, 30/12/2026) : une vignette par mouvement, dans l'ordre de la séance — photo 96, nom sur deux lignes au
 * plus (texte entre parenthèses retiré, `movementDisplayName`), objectif propre en gris. Photo rendue par `MediaPreview` comme avant
 * (cadrage `crop` avec la vue enregistrée, indicateur vidéo) ; photo absente ou illisible : illustration du format du mouvement, sinon Libre
 * (jamais un cadre gris vide). Au-dessus, les blocs de la structure (`Blocks`). Le carrousel va jusqu'au bord droit du cadre, où un fondu
 * de 32 vers le fond du cadre efface la dernière photo visible. Défilement sans rebond, actif seulement quand les vignettes dépassent ; un
 * appui sur une vignette ouvre la Séance comme la carte (D-726 : il anime aussi la carte entière). Séance sans mouvement : illustration
 * Libre seule (inchangé).
 */
function Carousel({
  id,
  carousel,
  onOpen,
  cardPress,
}: {
  readonly id: string;
  readonly carousel: CatalogueCarousel;
  readonly onOpen: (() => void) | undefined;
  readonly cardPress: ReturnType<typeof useCardPressRelay>;
}) {
  const box = { width: PHOTO, height: PHOTO };
  const photoMemory = usePhotoMemory();
  const [width, setWidth] = useState(0);
  const onLayout = useCallback((event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width), []);
  const pressProps = {
    onPress: onOpen,
    disabled: onOpen === undefined,
    ...(cardPress !== null ? { onPressIn: cardPress.onPressIn, onPressOut: cardPress.onPressOut } : {}),
    accessible: false,
  };
  const { vignettes, blocks, rows } = carousel;
  if (vignettes.length === 0) {
    const format = illustrationOf("FREE");
    return (
      <Pressable {...pressProps} style={styles.photos} testID={`session-card-${id}-visual-open`}>
        <View style={[styles.photo, box]}>
          <Image source={format.thumbnail} style={box} accessible={false} testID={`session-card-${id}-format-${format.key}`} />
        </View>
      </Pressable>
    );
  }
  const contentWidth = vignettes.length * PHOTO + (vignettes.length - 1) * VIGNETTE_GAP + FADE_WIDTH;
  return (
    <View style={styles.carousel} onLayout={onLayout} testID={`session-card-${id}-carousel`}>
      <ScrollView
        horizontal
        scrollEnabled={width > 0 && contentWidth > width}
        bounces={false}
        alwaysBounceHorizontal={false}
        showsHorizontalScrollIndicator={false}
        testID={`session-card-${id}-photos`}
      >
        <Pressable {...pressProps} style={[styles.vignettes, { paddingTop: rows * BLOCK_ROW }]} testID={`session-card-${id}-visual-open`}>
          {vignettes.map((vignette, index) => {
            return (
              <View key={vignette.key} style={styles.vignette} testID={`session-card-${id}-vignette-${index}`}>
                <VignettePhoto id={id} vignette={vignette} index={index} memory={photoMemory} />
                <Text style={styles.vignetteName} numberOfLines={2} testID={`session-card-${id}-vignette-${index}-name`}>
                  {movementDisplayName(vignette.name)}
                </Text>
                {vignette.objective.length > 0 ? (
                  <Text style={styles.vignetteObjective} numberOfLines={1} testID={`session-card-${id}-vignette-${index}-objective`}>
                    {vignette.objective}
                  </Text>
                ) : null}
              </View>
            );
          })}
          <Blocks id={id} blocks={blocks} />
        </Pressable>
      </ScrollView>
      <View pointerEvents="none" style={styles.fade} testID={`session-card-${id}-fade`} />
    </View>
  );
}

/** Mémoire des photos illisibles : celle de la liste quand elle la fournit, sinon celle de la carte. */
function usePhotoMemory(): { readonly unavailable: ReadonlySet<string>; readonly markUnavailable: (key: string) => void } {
  // Une photo définitivement illisible est traitée comme absente, jamais un cadre gris vide (recette du 26/11/2026).
  const [ownUnavailable, setUnavailable] = useState<ReadonlySet<string>>(() => new Set());
  const ownMarkUnavailable = useCallback((key: string) => setUnavailable((current) => (current.has(key) ? current : new Set([...current, key]))), []);
  // Liste virtualisée (27/12/2026, Hermann : « Je souhaite rien perdre en particulier. ») : la mémoire des photos illisibles est
  // tenue par la liste quand elle la fournit, pour survivre au démontage de la carte par le défilement. Sans liste : celle de la carte.
  const memory = useContext(SessionCardPhotoMemoryContext);
  return { unavailable: memory?.unavailable ?? ownUnavailable, markUnavailable: memory?.markUnavailable ?? ownMarkUnavailable };
}

/** Photo 96 d'une vignette ; sans photo lisible : illustration de son format. */
function VignettePhoto({
  id,
  vignette,
  index,
  memory,
}: {
  readonly id: string;
  readonly vignette: CatalogueVignette;
  readonly index: number;
  readonly memory: ReturnType<typeof usePhotoMemory>;
}) {
  const resolveUri = useMediaUriResolver();
  const box = { width: PHOTO, height: PHOTO };
  const image = vignette.image !== null && !memory.unavailable.has(photoId(vignette.image)) ? vignette.image : null;
  const illustration = illustrationOf(vignette.format);
  return (
    <View style={[styles.photo, box]} testID={`session-card-${id}-photo-cell-${index}`}>
      {image !== null ? (
        <MediaPreview
          uri={resolveUri(image.uri)}
          isVideo={image.isVideo}
          imageStyle={box}
          fallbackStyle={[box, styles.photoFallback]}
          crop={{ box, view: image.view }}
          onUnavailable={() => memory.markUnavailable(photoId(image))}
          imageTestID={`session-card-${id}-photo-${index}`}
          fallbackTestID={`session-card-${id}-photo-${index}-fallback`}
        />
      ) : (
        <Image source={illustration.thumbnail} style={box} accessible={false} testID={`session-card-${id}-vignette-${index}-format-${illustration.key}`} />
      )}
    </View>
  );
}

/**
 * Étiquette d'un bloc : nom du format seul en Semi Bold, dans la couleur du format rendue lisible sur le cadre (contraste 4,5:1,
 * `readableFormatColor` ; Hermann, 31/12/2026, registre D-730) ; le reste (« · 2 séries », durée), « N tours », « N passages » en gris.
 * [Nom du format en noir et en gras — remplacé le 31/12/2026.]
 */
function BlockLabelText({ id, block }: { readonly id: string; readonly block: CatalogueBlock }) {
  return block.title !== null ? (
    <>
      <Text style={[styles.blockTitle, block.format !== null ? { color: readableFormatColor(block.format, FRAME_BACKGROUND) } : null]} testID={`session-card-${id}-block-title`}>
        {block.title}
      </Text>
      {block.label.slice(block.title.length)}
    </>
  ) : (
    <>{block.label}</>
  );
}

/**
 * Séance à un seul mouvement (Hermann, 31/12/2026 ; Figma « Carrousel structuré », carte « Air squat New ») : pas de carrousel. Dans le
 * cadre, la photo de 96 à gauche ; à droite, un bloc centré verticalement sur la photo : étiquette du format ou du circuit (à la place
 * du trait ; bloc extérieur en premier), nom du mouvement en 14 Medium (parenthèses retirées), objectif en gris, puis le bouton de
 * démarrage centré sur la zone entre la photo et le bord droit du cadre. Plus de bouton sur une ligne à part.
 */
function SingleMovement({
  id,
  carousel,
  onOpen,
  cardPress,
  children,
}: {
  readonly id: string;
  readonly carousel: CatalogueCarousel;
  readonly onOpen: (() => void) | undefined;
  readonly cardPress: ReturnType<typeof useCardPressRelay>;
  readonly children: ReactNode;
}) {
  const memory = usePhotoMemory();
  const vignette = carousel.vignettes[0]!;
  const blocks = [...carousel.blocks].sort((a, b) => a.row - b.row);
  const pressProps = {
    onPress: onOpen,
    disabled: onOpen === undefined,
    ...(cardPress !== null ? { onPressIn: cardPress.onPressIn, onPressOut: cardPress.onPressOut } : {}),
    accessible: false,
  };
  return (
    <View style={styles.single} testID={`session-card-${id}-single`}>
      <Pressable {...pressProps} testID={`session-card-${id}-visual-open`}>
        <VignettePhoto id={id} vignette={vignette} index={0} memory={memory} />
      </Pressable>
      <View style={styles.singleSide} testID={`session-card-${id}-single-side`}>
        <Pressable {...pressProps} style={styles.singleText} testID={`session-card-${id}-single-open`}>
          {blocks.map((block) => (
            <Text key={block.key} style={styles.singleLabel} numberOfLines={1} testID={`session-card-${id}-block-label`}>
              <BlockLabelText id={id} block={block} />
            </Text>
          ))}
          <Text style={styles.singleName} numberOfLines={2} testID={`session-card-${id}-vignette-0-name`}>
            {movementDisplayName(vignette.name)}
          </Text>
          {vignette.objective.length > 0 ? (
            <Text style={styles.singleObjective} numberOfLines={1} testID={`session-card-${id}-vignette-0-objective`}>
              {vignette.objective}
            </Text>
          ) : null}
        </Pressable>
        <View style={styles.singleButton} testID={`session-card-${id}-details`}>
          {children}
        </View>
      </View>
    </View>
  );
}

/**
 * Blocs de la structure (Hermann, 30/12/2026 ; Figma « Carrousel structuré ») : trait fin gris de 1 sur les vignettes du bloc, bords de
 * 6 vers le bas, étiquette Inter Medium 10 grise sur le fond du cadre, à 3 du début du trait ; un niveau de 16 par rang, le bloc
 * extérieur au-dessus.
 */
function Blocks({ id, blocks }: { readonly id: string; readonly blocks: readonly CatalogueBlock[] }) {
  return (
    <>
      {blocks.map((block) => {
        const left = block.first * (PHOTO + VIGNETTE_GAP);
        const width = (block.last - block.first) * (PHOTO + VIGNETTE_GAP) + PHOTO;
        const top = block.row * BLOCK_ROW;
        return (
          <View key={block.key} pointerEvents="none" style={[styles.block, { left, width, top }]} testID={`session-card-${id}-block-${block.key}`}>
            <View style={styles.blockLine} />
            <View style={[styles.blockEdge, styles.blockEdgeStart]} />
            <View style={[styles.blockEdge, styles.blockEdgeEnd]} />
            <Text style={styles.blockLabel} numberOfLines={1} testID={`session-card-${id}-block-label`}>
              <BlockLabelText id={id} block={block} />
            </Text>
          </View>
        );
      })}
    </>
  );
}

/**
 * Pastille Spécialité — Hermann, 30/12/2026 : à droite du titre, sur sa première ligne (contenu et menu inchangés). [En bas à gauche de
 * la carte — remplacé le 30/12/2026.] D-723 : pastille Spécialité, en bas à gauche de la carte, avant le matériel — principale, « +N » pour les autres ; aucune spécialité :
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
  // D-732 (Hermann, 31/12/2026) : fond et texte de la famille de la spécialité affichée, sans contour (liseré de la couleur du fond :
  // taille inchangée), « +N » de la même couleur ; inconnue ou « Sans spécialité » : pastille neutre.
  const family = specialtyFamilyColors(specialties[0]);
  const familyText = family !== null ? { color: family.text } : null;
  return (
    <View style={styles.specialtyPill} testID={`session-card-${id}-specialty-slot`}>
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
        style={[styles.specialtyPillPress, family !== null ? { backgroundColor: family.background, borderColor: family.background } : null]}
        testID={`session-card-${id}-specialty`}
      >
        <View style={styles.specialtyPillLabel} testID={`session-card-${id}-specialty-label`}>
          <Text style={[styles.specialtyPillText, styles.specialtyPillMain, familyText]} numberOfLines={1} ellipsizeMode="tail" testID={`session-card-${id}-specialty-label-main`}>
            {main}
          </Text>
          {more !== null ? (
            <Text style={[styles.specialtyPillText, familyText]} numberOfLines={1} testID={`session-card-${id}-specialty-label-more`}>
              {more}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
}

const CARD_BORDER = 0.5;
const CARD_EDGE = "rgba(0, 0, 0, 0.04)";
/** Séance incomplète ou à vérifier : même liseré que l'ancienne carte. */
const FLAGGED_BORDER = 1;
/** Hermann, 30/12/2026 : cadre à 8 des bords de la carte ; titre et ligne 2 alignés sur la première photo (8 + 8). */
const CARD_PADDING = spacing[8];
const SPECIALTY_PILL_HEIGHT = 22;
/** Remontée de la pastille pour centrer son texte sur la première ligne du titre (22 contre 18). */
const SPECIALTY_PILL_RAISE = (SPECIALTY_PILL_HEIGHT - type.listCardTitle.lineHeight) / 2;
/**
 * Marge du bas : 8 (D-723). Marge du haut : Hermann, 31/12/2026 : « Abaisse légèrement la hauteur du cadre de la séance pour que la marge
 * en haut avec la pastille soit égale à la marge à droite et en bas entre les cadres » — pastille à 8 du haut de la carte (8 à droite du
 * cadre, 8 sous le cadre) : 8 + sa remontée. [12 en haut (D-723) — remplacé le 31/12/2026.]
 */
const CARD_PADDING_TOP = spacing[8] + SPECIALTY_PILL_RAISE;
const CARD_PADDING_BOTTOM = spacing[8];
/** Couleurs du carrousel structuré (Figma « Catalogue des séances — Carrousel structuré (proposition) »). */
const FRAME_BACKGROUND = "#ECEEF2";
const FRAME_FADE_FROM = "rgba(236, 238, 242, 0)";
const BLOCK_LINE_COLOR = "#B9C0CC";
const SECONDARY_TEXT = "#566173";
const VIGNETTE_NAME_COLOR = "#172031";
/** Vignettes : photo 96, rayon 15, à 8 l'une de l'autre ; nom à 5 sous la photo, objectif à 2 sous le nom (Figma). */
const PHOTO = 96;
const PHOTO_RADIUS = 15;
const VIGNETTE_GAP = spacing[8];
const FADE_WIDTH = 32;
/** Un niveau de blocs : 16 (étiquette de 13, trait à 6 du haut). */
const BLOCK_ROW = 16;
const BLOCK_LINE_TOP = 6;
const BLOCK_EDGE = 6;
/** Bouton de démarrage : 28 de haut (zone tactile de 44), icônes de 15,2. */
const BUTTON_HEIGHT = AGENDA_ICON_SIZE;
const BUTTON_SLOP = (AGENDA_ICON_TOUCH - AGENDA_ICON_SIZE) / 2;
const BUTTON_ICON = 15.2;
const INFO_DOT = "·";
/** Pastille Spécialité (Hermann, 28/12/2026) : 22 de haut, largeur = texte + 24 (12 de chaque côté). */
const SPECIALTY_PILL_PADDING = spacing[12];
/** Bouton Démarrer avec durée de la carte repliée (`SessionDurationStartButton`, inchangé). */
const CAPSULE_HEIGHT = AGENDA_ICON_SIZE;
const CAPSULE_PADDING = 4.2;
const DURATION_ICON_SIZE = 15.2;
const START_SLOP = (AGENDA_ICON_TOUCH - AGENDA_ICON_SIZE) / 2;

const raisedGradient = `linear-gradient(to bottom, ${colors.agendaIconRaisedTop} 0%, ${colors.agendaIconRaisedBottom} 100%)`;

const styles = StyleSheet.create({
  card: {
    borderRadius: fixedRadii[12],
    borderWidth: CARD_BORDER,
    // Ombre de profondeur et contour ultra-fin (Hermann, 31/12/2026) : noir 6 %, rayon 8, y 3 ; contour noir 4 %.
    borderColor: CARD_EDGE,
    backgroundColor: colors.background,
    shadowColor: "#000000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
    gap: spacing[6],
  },
  cardArchived: { backgroundColor: colors.surface, borderColor: colors.cardsArchiveBorder },
  cardIncomplete: { backgroundColor: colors.dangerSurface, borderWidth: FLAGGED_BORDER, borderColor: colors.danger },
  cardToVerify: { backgroundColor: toVerifyColors.surface, borderWidth: FLAGGED_BORDER, borderColor: "transparent" },
  // En-tête : titre et ligne 2, alignés sur la première photo (retrait de 8), ligne 2 à 2 sous le titre.
  header: { paddingHorizontal: spacing[8], gap: spacing[2] },
  nameRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing[12] },
  name: { ...type.listCardTitle, lineHeight: undefined, color: colors.textPrimary, flex: 1, minWidth: 0 },
  info: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 15, color: SECONDARY_TEXT },
  // Pastille : ne se resserre qu'après le titre ; une seule ligne. Hermann, 31/12/2026 : « Ne change pas la hauteur des cartes et aligne
  // le texte de la spécialité verticalement avec le nom de la séance, et à droite avec le cadre gris du carrousel » — centrée sur la
  // première ligne du titre (remontée de la moitié de l'écart de hauteur, rendue en bas : place occupée et hauteur de la carte
  // inchangées) ; bord droit sur celui du cadre (au-delà du retrait de 8 de l'en-tête, rendu à gauche : largeur du titre inchangée).
  // [Pastille en haut de la ligne, bord droit au retrait de l'en-tête — remplacé le 31/12/2026.]
  specialtyPill: {
    flexShrink: 0,
    maxWidth: "50%",
    marginTop: -SPECIALTY_PILL_RAISE,
    marginBottom: SPECIALTY_PILL_RAISE,
    marginLeft: spacing[8],
    marginRight: -spacing[8],
  },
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
  // Cadre : rayon 12, fond #ECEEF2, marges 8 en haut, à gauche, en bas et entre carrousel et bouton, aucune à droite.
  frame: { borderRadius: fixedRadii[12], backgroundColor: FRAME_BACKGROUND, paddingTop: spacing[8], paddingLeft: spacing[8], paddingBottom: spacing[8], gap: spacing[8], overflow: "hidden" },
  carousel: { position: "relative" },
  vignettes: { flexDirection: "row", alignItems: "flex-start", gap: VIGNETTE_GAP, paddingRight: FADE_WIDTH },
  vignette: { width: PHOTO },
  photos: { flexDirection: "row" },
  photo: { borderRadius: PHOTO_RADIUS, overflow: "hidden" },
  photoFallback: { backgroundColor: colors.surface },
  vignetteName: { marginTop: 5, fontFamily: "Inter_400Regular", fontSize: 11, lineHeight: 13, color: VIGNETTE_NAME_COLOR },
  vignetteObjective: { marginTop: spacing[2], fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 11, lineHeight: 13, color: SECONDARY_TEXT },
  fade: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    width: FADE_WIDTH,
    experimental_backgroundImage: `linear-gradient(to right, ${FRAME_FADE_FROM} 0%, ${FRAME_BACKGROUND} 100%)`,
  },
  block: { position: "absolute", height: BLOCK_ROW },
  blockLine: { position: "absolute", left: 0, right: 0, top: BLOCK_LINE_TOP, height: 1, backgroundColor: BLOCK_LINE_COLOR },
  blockEdge: { position: "absolute", top: BLOCK_LINE_TOP, width: 1, height: BLOCK_EDGE, backgroundColor: BLOCK_LINE_COLOR },
  blockEdgeStart: { left: 0 },
  blockEdgeEnd: { right: 0 },
  // Nom du format en Semi Bold (Hermann, 31/12/2026, registre D-730), couleur du format posée par `BlockLabelText` ; noir sans format
  // connu. [Noir et gras (« en noir pour le faire ressortir », « en gras », 31/12/2026) — remplacé le 31/12/2026.]
  blockTitle: { color: colors.textPrimary, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  blockLabel: {
    position: "absolute",
    left: 3,
    top: 0,
    maxWidth: "95%",
    paddingHorizontal: 3,
    backgroundColor: FRAME_BACKGROUND,
    fontFamily: "Inter_500Medium",
    fontWeight: "500",
    fontSize: 10,
    lineHeight: 13,
    color: SECONDARY_TEXT,
  },
  // Ligne du bouton : centré sur la partie visible du cadre (retrait de 8 à droite, symétrique de la marge gauche).
  details: { flexDirection: "row", justifyContent: "center", paddingRight: spacing[8] },
  // Séance à un seul mouvement : photo à gauche, bloc à droite centré verticalement sur la photo ; bouton centré sur la zone de droite.
  single: { flexDirection: "row", alignItems: "center", gap: spacing[12] },
  // Hermann, 31/12/2026 : « il faut préserver la marge entre la pastille démarrer et le bord du cadre » — retrait de 8 à droite du bloc
  // (celui du bouton des cartes à plusieurs mouvements) ; bouton centré sur la zone restante. [Bouton collé au bord droit du cadre — remplacé.]
  // Hermann, 31/12/2026 (« La marge à droite du bouton est encore un peu plus petite je crois ») : 12, comme l'écart photo–bloc, pour
  // que le bouton, centré, ait la même marge des deux côtés. [8 — remplacé le 31/12/2026.]
  singleSide: { flex: 1, minWidth: 0, justifyContent: "center", gap: spacing[8], paddingRight: spacing[12] },
  singleText: {},
  singleLabel: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 10, lineHeight: 13, color: SECONDARY_TEXT, marginBottom: spacing[2] },
  singleName: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 14, lineHeight: 17, color: VIGNETTE_NAME_COLOR },
  singleObjective: { marginTop: spacing[2], fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 15, color: SECONDARY_TEXT },
  singleButton: { flexDirection: "row", justifyContent: "center" },
  button: {
    flexDirection: "row",
    alignItems: "center",
    height: BUTTON_HEIGHT,
    paddingLeft: spacing[12],
    paddingRight: 14,
    gap: spacing[6],
    borderRadius: BUTTON_HEIGHT / 2,
    borderWidth: 1,
    borderColor: colors.agendaIconRaisedStroke,
    experimental_backgroundImage: raisedGradient,
  },
  buttonPressed: { opacity: 0.7 },
  // CE-T03-01 : même atténuation que l'ancien Démarrer indisponible (0,55).
  buttonUnavailable: { opacity: 0.55 },
  buttonIcon: { width: BUTTON_ICON, height: BUTTON_ICON },
  buttonText: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 12, color: colors.sessionDurationText },
  // Carte repliée de 72 (`SessionCard`) : capsule de durée et bouton rond Démarrer, inchangés.
  capsule: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    height: CAPSULE_HEIGHT,
    borderRadius: CAPSULE_HEIGHT / 2,
    borderWidth: 1,
    borderColor: colors.agendaIconRaisedStroke,
    experimental_backgroundImage: raisedGradient,
  },
  capsuleDuration: { flexDirection: "row", alignItems: "center", height: "100%", paddingLeft: CAPSULE_PADDING, gap: spacing[6] },
  capsuleDurationAlone: { paddingRight: spacing[10] },
  // Emplacement de 44 de Démarrer, centré sur son disque de 28, posé au bout de la capsule.
  start: { margin: -START_SLOP },
  durationIcon: { width: DURATION_ICON_SIZE, height: DURATION_ICON_SIZE },
  capsuleText: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 12, color: colors.sessionDurationText },
});
