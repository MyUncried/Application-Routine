import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Reanimated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from "react-native-reanimated";
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

import type { Silhouette } from "@/domain/preferences/Profile";
import { programPhase, type Program, type ProgramPhase, type ProgramStatus } from "@/domain/programs/Program";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";
import { decimalSeparator } from "@/shared/i18n/format";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { colors } from "@/shared/ui/tokens";
import { useCardPress } from "@/shared/ui/useCardPress";

import {
  CAROUSEL_COLUMNS_HEIGHT,
  dashboardColumns,
  dashboardTracking,
  evolutionLabel,
  evolutionTone,
  nextSessionWhen,
  progressPercent,
  type DashboardTracking,
} from "./programCarousel";
import { ProgramCatalogueFrieze } from "./ProgramCatalogueFrieze";
import { formatName, formatPhoto, useProfileSilhouetteState } from "./ProgramNewScreen";
import { formatPeriod, programDurationShort, programWeek } from "./programPresentation";
import type { ProgramCarouselDetails, ProgramCarouselSource, ProgramService, ProgramSummary } from "./ProgramService";

/**
 * Programmes actifs en carrousel (D-721 ; DSF « Programmes actifs en carrousel » du 24/12/2026 ; Figma « PROG 7g » `15825:29106`). Vue
 * ajoutée à côté de la liste du catalogue des programmes (`ProgramCatalogueBody`), qui n'est pas modifiée ; bascule « Liste | Carrousel »
 * (`ProgramViewToggle`, Hermann, 24/12/2026). Recette du 25/12/2026 : vue par défaut et vue choisie propres à chaque onglet
 * (`useProgramViewByStatus`). [La liste, vue au lancement — remplacé.]
 */

const t = strings.programs.carousel;
const feelings = strings.execution.endSession.feelings;

/** DSF §1 : cartes de 354 aux marges de 16, écart de 12, la suivante dépasse à droite. */
const CARD_WIDTH = 354;
const CARD_GAP = 12;
/** Carte centrée : les voisines dépassent d'au moins 12 de chaque côté ; écran plus étroit, la carte se réduit [interprétation]. */
const MIN_PEEK = 12;
/**
 * Hermann, 30/12/2026 (vidéo d'une application de référence) : « Applique pour le carrousel des programmes le même principe de défilement
 * avec des cartes qui grossissent lorsqu'elles arrivent plein écran et rapetissent lorsqu'elles sortent de l'écran, avec un retour
 * haptique ». Taille des voisines (90 %, celle de la vidéo) : interprétation technique ; la taille suit le défilement, sans durée propre.
 */
const SIDE_CARD_SCALE = 0.9;
/**
 * Hermann, 24/12/2026 (« tous les blocs d'information doivent apparaître à l'écran ») : la photo prend la hauteur que laissent les autres
 * blocs, au moins celle-ci. [Hauteur fixe de 190, qui repoussait le bouton du bas hors de la carte — remplacée.]
 */
const PHOTO_MIN_HEIGHT = 110;
const SHADE_HEIGHT = 64;
/** Recette du 24/12/2026 : bandes de la frise plus hautes que sur la carte de la liste (16). */
const FRIEZE_BAR_HEIGHT = 24;
const BLUE = colors.primary;
const MUTED = "#5C6170";
const DARK = "#141414";

export type ProgramView = "LIST" | "CAROUSEL";

/**
 * Vue par défaut de chaque onglet (recette du 25/12/2026, Hermann : « l'affichage par défaut doit être le carrousel pour les actifs, la liste
 * pour les terminés »). [D-721, 24/12/2026 : la liste, vue au lancement pour les deux onglets — remplacé.]
 */
export const DEFAULT_PROGRAM_VIEW: Readonly<Record<ProgramStatus, ProgramView>> = { ACTIVE: "CAROUSEL", TERMINATED: "LIST" };

/**
 * Vue choisie par onglet (recette du 25/12/2026, Hermann : « l'option actifs - terminés doit être indépendante du format d'affichage liste -
 * carrousel ») : changer d'onglet ne change pas la vue choisie dans l'autre, et changer de vue ne change pas d'onglet. État de l'écran, jamais
 * persisté. [D-721, 24/12/2026 : « Terminés » repassait à la liste, le carrousel sélectionnait « Actifs » — remplacé.]
 */
export function useProgramViewByStatus(status: ProgramStatus): readonly [ProgramView, (view: ProgramView) => void, () => void] {
  const [views, setViews] = useState<Readonly<Record<ProgramStatus, ProgramView>>>(DEFAULT_PROGRAM_VIEW);
  const change = (view: ProgramView) => setViews((current) => ({ ...current, [status]: view }));
  // Recette du 26/12/2026, écart c (Hermann : « Quand on quitte l'écran du catalogue des programmes, et qu'on y retourne, la vue par
  // défault doit être Actif + Carrousel. ») : vues par défaut rétablies en quittant l'écran.
  const reset = () => setViews(DEFAULT_PROGRAM_VIEW);
  return [views[status], change, reset] as const;
}

/** Ordre fixe des options (recette du 25/12/2026, Hermann : « garder le carrousel en premier »). */
const VIEW_ORDER: readonly ProgramView[] = ["CAROUSEL", "LIST"];

/**
 * Bascule entre la liste et le carrousel (Hermann, 24/12/2026 : contrôle segmenté à deux options « Liste | Carrousel », présent dans les deux
 * vues). Dessin Figma « Contrôle — Vue du catalogue » (PROG 7g `15861:29179`, PROG 7f) : 78 × 32, fond blanc à 60 %, rayon 16 ; option
 * sélectionnée sur une pastille blanche 36 × 26 (rayon 13), pictogramme #12121A ; l'autre #737885. Recette du 25/12/2026 (Hermann : « l'ordre
 * des boutons d'action liste-carrousel ne doit pas s'inverser d'une vue à l'autre, garder le carrousel en premier ») : Carrousel à gauche,
 * Liste à droite, la pastille suit l'option sélectionnée. [Option sélectionnée toujours à droite, ordre inversé d'une vue à l'autre — remplacé.]
 */
export function ProgramViewToggle({ value, onChange }: { readonly value: ProgramView; readonly onChange: (value: ProgramView) => void }) {
  const label = (view: ProgramView) => (view === "LIST" ? t.viewList : t.viewCarousel);
  const icon = (view: ProgramView, color: string) => (view === "LIST" ? <ListSymbol color={color} /> : <CarouselSymbol color={color} />);
  return (
    <View style={styles.toggle} accessibilityRole="tablist" accessibilityLabel={t.viewAccessibility} testID="program-view-toggle">
      <View pointerEvents="none" style={[styles.toggleSelected, value === VIEW_ORDER[0] ? styles.toggleLeft : styles.toggleRight]} testID="program-view-toggle-pill" />
      {VIEW_ORDER.map((view, index) => {
        const selected = view === value;
        return (
          <Pressable
            key={view}
            onPress={() => onChange(view)}
            accessibilityRole="tab"
            accessibilityLabel={label(view)}
            accessibilityState={{ selected }}
            hitSlop={index === 0 ? { top: 6, bottom: 6, left: 6 } : { top: 6, bottom: 6, right: 6 }}
            style={[styles.toggleOption, index === 0 ? styles.toggleLeft : styles.toggleRight]}
            testID={`program-view-toggle-${view === "LIST" ? "list" : "carousel"}`}
          >
            {icon(view, selected ? "#12121A" : "#737885")}
          </Pressable>
        );
      })}
    </View>
  );
}

function ListSymbol({ color }: { readonly color: string }) {
  return (
    <Svg width={18} height={16} viewBox="0 0 18 16" accessible={false}>
      {[2.5, 8.5, 14.5].map((cy) => (
        <Circle key={`dot-${cy}`} cx={1.5} cy={cy} r={1.5} fill={color} />
      ))}
      {[2, 8, 14].map((y) => (
        <Rect key={`line-${y}`} x={6} y={y} width={12} height={2} rx={1} fill={color} />
      ))}
    </Svg>
  );
}

function CarouselSymbol({ color }: { readonly color: string }) {
  return (
    <Svg width={18} height={16} viewBox="0 0 18 16" accessible={false}>
      <Rect x={4} y={0} width={10} height={16} rx={2.5} fill={color} />
      <Rect x={0} y={3} width={2} height={10} rx={1} fill={color} />
      <Rect x={16} y={3} width={2} height={10} rx={1} fill={color} />
    </Svg>
  );
}

/**
 * Performance des listes (règle permanente, décision de Hermann du 27/12/2026 : « Une lecture par écran, jamais par élément » ; « Ne pas
 * recharger à chaque frappe de recherche ni à chaque changement d'onglet. Relire seulement après une écriture » ; audit F03) : données
 * communes du carrousel lues une fois pour les programmes pas encore lus, puis chaque carte calculée quand la liste l'affiche
 * (`details`, mémorisé). Un programme est identifié par l'objet lu dans la liste : le catalogue relit la liste après une écriture ou un
 * changement de jour (nouveaux objets, donc relus ici) ; une recherche ou un retour sur un onglet déjà affiché ne relit rien.
 * [Toutes les cartes relues à chaque nouvelle liste, une
 * lecture complète par carte ; heure relue à chaque rendu — remplacé.]
 */
function useCarouselDetails(
  service: ProgramService,
  actives: readonly ProgramSummary[],
): { readonly detailsOf: (program: Program) => ProgramCarouselDetails | null; readonly ready: boolean } {
  // Objets des programmes déjà lus ou en cours de lecture (une liste relue après une écriture apporte de nouveaux objets).
  const requested = useRef(new WeakSet<Program>());
  // `byId` : dernière lecture de chaque programme — la carte garde son affichage précédent pendant la relecture qui suit une écriture
  // (comme avant : données remplacées à la fin de la lecture).
  // Affichage en un temps (constat de Hermann du 27/12/2026, même défaut que les catalogues des Séances et des Mouvements) : données déjà
  // lues pour ces programmes (même objet lu dans la liste, donc sans écriture depuis) reprises dès le premier rendu (`carouselMemory`).
  // [État vide à chaque montage du carrousel : cartes sans format ni prochaine séance, puis complétées — remplacé.]
  const [byId, setById] = useState<ReadonlyMap<string, ProgramCarouselSource>>(() => {
    const kept = new Map<string, ProgramCarouselSource>();
    for (const { program } of actives) {
      const source = carouselMemory.get(program);
      if (source !== undefined) kept.set(program.id, source);
    }
    return kept;
  });
  // Lecture en échec : elle ne retient pas l'affichage (règle 6), les cartes restent sans détails, comme avant.
  const [failed, setFailed] = useState<ReadonlySet<Program>>(() => new Set());
  useEffect(() => {
    const known = requested.current;
    const missing = actives.map((summary) => summary.program).filter((program) => !known.has(program) && !carouselMemory.has(program));
    if (missing.length === 0) return undefined;
    for (const program of missing) known.add(program);
    // Lecture jamais abandonnée : une frappe de recherche pendant la lecture garde son résultat (programmes encore à afficher).
    loadCarouselSource(service, missing).then(
      (source) => {
        for (const program of missing) carouselMemory.set(program, source);
        setById((previous) => {
          const next = new Map(previous);
          for (const program of missing) next.set(program.id, source);
          return next;
        });
      },
      (error: unknown) => {
        for (const program of missing) known.delete(program);
        setFailed((previous) => new Set([...previous, ...missing]));
        console.error("Le carrousel des programmes n'a pas pu être chargé.", error);
      },
    );
    return undefined;
  }, [service, actives]);
  // Prêt quand chaque programme affiché a ses données (lues, en mémoire ou en échec).
  const ready = actives.every(({ program }) => carouselMemory.has(program) || byId.has(program.id) || failed.has(program));
  return { detailsOf: (program) => (byId.get(program.id) ?? carouselMemory.get(program))?.details(program) ?? null, ready };
}

/**
 * Données du carrousel déjà lues, par objet programme (celui de la liste lue) : une liste relue après une écriture apporte de nouveaux
 * objets, donc de nouvelles lectures ; aucune donnée gardée au-delà des objets encore référencés.
 */
const carouselMemory = new WeakMap<Program, ProgramCarouselSource>();

/** Service sans lecture commune (doubles de test) : une lecture par carte, comme avant. */
async function loadCarouselSource(service: ProgramService, programs: readonly Program[]): Promise<ProgramCarouselSource> {
  if (typeof service.carouselSource === "function") return service.carouselSource(programs);
  const entries = await Promise.all(programs.map(async (program) => [program, await service.carouselDetails(program)] as const));
  const byProgram = new Map(entries);
  return { details: (program) => byProgram.get(program) ?? null };
}

/** Taille d'une carte selon le défilement : 1 au centre, `SIDE_CARD_SCALE` à une carte ou plus du centre, linéaire entre les deux. */
export function carouselCardScale(offset: number, index: number, pitch: number): number {
  "worklet";
  const distance = pitch <= 0 ? 0 : Math.min(1, Math.abs(offset - index * pitch) / pitch);
  return 1 - (1 - SIDE_CARD_SCALE) * distance;
}

/** Carte du carrousel à sa taille : pleine au centre, `SIDE_CARD_SCALE` une carte plus loin (Hermann, 30/12/2026). */
function ScaledCard({ index, pitch, scrollX, children }: { readonly index: number; readonly pitch: number; readonly scrollX: SharedValue<number>; readonly children: ReactNode }) {
  const style = useAnimatedStyle(() => ({ transform: [{ scale: carouselCardScale(scrollX.value, index, pitch) }] }));
  return (
    <Reanimated.View style={style} testID={`program-carousel-scale-${index}`}>
      {children}
    </Reanimated.View>
  );
}

/** Espace entre deux cartes (composant défini une fois, hors du rendu). */
function CardSeparator() {
  return <View style={styles.cardSeparator} />;
}

const cardKey = (summary: ProgramSummary) => summary.program.id;

type CarouselProps = {
  readonly service: ProgramService;
  /**
   * Programmes de l'onglet affiché, recherche appliquée (recette du 25/12/2026 : onglet indépendant de la vue). Même référence tant que rien
   * ne change : les données des cartes ne sont pas relues à chaque rendu. [Programmes actifs seulement — remplacé.]
   */
  readonly summaries: readonly ProgramSummary[];
  /** Texte de l'état vide de l'onglet affiché. */
  readonly emptyLabel?: string;
  readonly today: string;
  /** Haut du contenu sous la zone de contexte (même retrait que la liste). */
  readonly topInset: number;
  readonly bottomInset: number;
  /** « Gérer le plan et les phases » : même destination qu'un appui sur une carte de la liste (configuration du programme). */
  readonly onOpen: (programId: string) => void;
  /**
   * Tableau de bord du programme (Hermann, 27-28/12/2026 : « Écran « Tableau de bord » ouvert par un appui sur la carte d'un programme du
   * carrousel « Programmes en cours » ») : appui sur la carte ; « Gérer le plan et les phases » garde sa destination. Absent : la carte
   * n'ouvre rien. [Onglet « Terminés » : absent — remplacé le 28/12/2026 (Hermann : « Le tableau de bord de suivi du programme doit
   * rester actif pour les programmes terminés »).]
   */
  readonly onOpenDashboard?: (programId: string) => void;
};

export function ProgramActiveCarousel({ service, summaries, emptyLabel = t.empty, today, topInset, bottomInset, onOpen, onOpenDashboard }: CarouselProps) {
  const { detailsOf, ready: detailsReady } = useCarouselDetails(service, summaries);
  const { silhouette, loaded: silhouetteLoaded } = useProfileSilhouetteState(summaries);
  // Affichage en un temps (constat de Hermann du 27/12/2026) : cartes affichées une fois détails et silhouette connus, complètes d'un coup.
  const ready = detailsReady && silhouetteLoaded;
  const { width: screenWidth } = useWindowDimensions();
  // Recette du 24/12/2026 : carte centrée sur l'écran ; les voisines dépassent des deux côtés.
  const cardWidth = Math.min(CARD_WIDTH, screenWidth - 2 * (CARD_GAP + MIN_PEEK));
  const sideInset = (screenWidth - cardWidth) / 2;
  const [page, setPage] = useState(0);
  const pitch = cardWidth + CARD_GAP;
  const last = summaries.length - 1;
  // Défilement lu sur le fil UI : taille de chaque carte selon son écart au centre, sans rendu React.
  const scrollX = useSharedValue(0);
  const shownPage = useSharedValue(0);
  // Retour haptique quand une nouvelle carte arrive au centre (Hermann, 30/12/2026).
  const arrive = (index: number) => {
    setPage(index);
    Haptics.selectionAsync().catch(() => undefined);
  };
  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
      const index = Math.max(0, Math.min(last, Math.round(event.contentOffset.x / pitch)));
      if (index === shownPage.value) return;
      shownPage.value = index;
      scheduleOnRN(arrive, index);
    },
  });
  const now = new Date();
  // Cartes de largeur fixe séparées par `CARD_GAP`, après le retrait `sideInset` du contenu : position exacte de chaque carte.
  const getItemLayout = (_: ArrayLike<ProgramSummary> | null | undefined, index: number) => ({
    length: cardWidth,
    offset: sideInset + index * (cardWidth + CARD_GAP),
    index,
  });
  return (
    // Recette du 24/12/2026 (Hermann) : contenu fixe, sans défilement vertical ; zone de contexte de la liste, commune aux deux vues.
    <View style={[styles.screen, { paddingTop: topInset, paddingBottom: bottomInset + 12 }]} testID="program-carousel">
      {!ready ? null : summaries.length === 0 ? (
        <Text style={styles.empty} testID="program-carousel-empty">
          {emptyLabel}
        </Text>
      ) : (
        <>
          <Reanimated.FlatList
            horizontal
            data={summaries}
            keyExtractor={cardKey}
            getItemLayout={getItemLayout}
            showsHorizontalScrollIndicator={false}
            snapToInterval={cardWidth + CARD_GAP}
            decelerationRate="fast"
            disableIntervalMomentum
            onScroll={onScroll}
            scrollEventThrottle={16}
            contentContainerStyle={[styles.track, { paddingHorizontal: sideInset }]}
            ItemSeparatorComponent={CardSeparator}
            renderItem={({ item, index }) => (
              <ScaledCard index={index} pitch={pitch} scrollX={scrollX}>
              <ActiveProgramCard
                summary={item}
                details={detailsOf(item.program)}
                today={today}
                now={now}
                silhouette={silhouette}
                width={cardWidth}
                position={{ index: index + 1, total: summaries.length }}
                onManage={() => onOpen(item.program.id)}
                {...(onOpenDashboard !== undefined ? { onOpenDashboard: () => onOpenDashboard(item.program.id) } : {})}
              />
              </ScaledCard>
            )}
            testID="program-carousel-list"
          />
          <View style={styles.dots} accessible={false} importantForAccessibility="no-hide-descendants" testID="program-carousel-dots">
            {summaries.map((summary, index) => (
              <View key={summary.program.id} style={[styles.dot, index === page ? styles.dotActive : null]} testID={index === page ? "program-carousel-dot-active" : undefined} />
            ))}
          </View>
        </>
      )}
    </View>
  );
}

/**
 * Statut sur la photo (Figma PROG 7g : point et texte sur pastille blanche). « Terminé » non dessiné : gris, comme « À venir » ; affiché depuis
 * la recette du 25/12/2026 (onglet « Terminés » en carrousel). [Absent du carrousel — remplacé.]
 */
const STATUS: Readonly<Record<ProgramPhase, { readonly dot: string; readonly text: string }>> = {
  IN_PROGRESS: { dot: "#2E9E5B", text: "#186E3C" },
  UPCOMING: { dot: "#8A8F9C", text: "#333840" },
  TERMINATED: { dot: "#8A8F9C", text: "#333840" },
};

type CardProps = {
  readonly summary: ProgramSummary;
  /** `null` : en cours de lecture. */
  readonly details: ProgramCarouselDetails | null;
  readonly today: string;
  readonly now: Date;
  readonly silhouette: Silhouette | null;
  readonly width: number;
  readonly position: { readonly index: number; readonly total: number };
  readonly onManage: () => void;
  /** Tableau de bord du programme (Hermann, 28/12/2026) : appui sur la carte ; absent : la carte n'ouvre rien. */
  readonly onOpenDashboard?: () => void;
};

export function ActiveProgramCard({ summary, details, today, now, silhouette, width, position, onManage, onOpenDashboard }: CardProps) {
  const { program, format, phases } = summary;
  const phase = programPhase(program, today);
  const id = `program-carousel-card-${program.id}`;
  const progress = details?.progress ?? null;
  // Hermann, 24/12/2026 : mêmes informations, dans les mêmes blocs, que le programme ait commencé ou non ; avant le début : « Semaine 0 sur N ».
  const { week, total } = programWeek(program, today);
  const next = details?.next ?? null;
  // D-726 (Hermann, 29/12/2026) : animation d'appui des cartes de catalogue (`useCardPress`, partagée) — la carte entière, ombre comprise.
  const cardPress = useCardPress();
  return (
    <Reanimated.View
      style={[styles.cardShadow, { width }, cardPress.style]}
      testID={id}
      accessibilityLabel={fillTemplate(t.pageAccessibility, { index: String(position.index), total: String(position.total) })}
    >
      {/* Contenu fixe quand il tient ; défile seulement si l'écran est trop petit ou le texte très agrandi, pour qu'aucun bloc ne soit coupé. */}
      <ScrollView style={styles.card} contentContainerStyle={styles.cardContent} bounces={false} showsVerticalScrollIndicator={false}>
        {/* Hermann, 28/12/2026 : un appui sur la carte ouvre le tableau de bord du programme ; « Gérer le plan et les phases » garde le sien. */}
        <Pressable
          onPress={onOpenDashboard}
          onPressIn={cardPress.handlers.onPressIn}
          onPressOut={cardPress.handlers.onPressOut}
          disabled={onOpenDashboard === undefined}
          accessibilityRole={onOpenDashboard === undefined ? undefined : "button"}
          style={styles.cardPress}
          testID={`${id}-open`}
        >
        <View style={styles.photo}>
          <Image source={formatPhoto(format ?? "FREE", silhouette)} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} testID={`${id}-photo`} />
          <View style={styles.status}>
            <View style={[styles.statusDot, { backgroundColor: STATUS[phase].dot }]} />
            <Text maxFontSizeMultiplier={1.2} style={[styles.statusText, { color: STATUS[phase].text }]} testID={`${id}-status`}>
              {strings.programs.catalogue.phase[phase]}
            </Text>
          </View>
          {/* Symbole de la douleur retiré de la photo (Hermann, 24/12/2026 : « déjà dans les indicateurs »). */}
          {/* Dégradé de la carte de la liste (PROG 7f) : le type, en blanc, reste lisible sur toutes les photos. */}
          <Svg style={styles.shade} width="100%" height={SHADE_HEIGHT}>
            <Defs>
              <LinearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#000000" stopOpacity={0} />
                <Stop offset="1" stopColor="#000000" stopOpacity={0.65} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height={SHADE_HEIGHT} fill={`url(#${id}-shade)`} />
          </Svg>
          {/* En bas à gauche : semaine, puis type de programme, en blanc (Hermann, 24/12/2026) ; type inconnu : ligne absente.
              Hermann, 30/12/2026 : semaine sans pastille, texte blanc aligné à gauche. [Semaine en pastille — remplacé.] */}
          <View style={styles.photoFoot}>
            <Text maxFontSizeMultiplier={1.2} style={[styles.statusText, styles.weekText]} testID={`${id}-week`}>
              {fillTemplate(t.week, { week: String(phase === "UPCOMING" ? 0 : week), total: String(total) })}
            </Text>
            {format === null ? null : (
              <Text maxFontSizeMultiplier={1.2} style={styles.format} numberOfLines={1} testID={`${id}-format`}>
                {formatName(format)}
              </Text>
            )}
          </View>
          {phase !== "UPCOMING" && progress !== null && progress.total > 0 ? (
            <View style={[styles.progressLine, { width: (width * progress.done) / progress.total }]} testID={`${id}-progress-line`} />
          ) : null}
        </View>
        <View style={styles.content}>
          <Text style={styles.name} numberOfLines={1} testID={`${id}-name`}>
            {program.name}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1} testID={`${id}-subtitle`}>
            {`${formatPeriod(program)} · ${programDurationShort(program)}`}
          </Text>
          {phases.length === 0 ? null : (
            <View style={styles.frieze}>
              <ProgramCatalogueFrieze programId={`carousel-${program.id}`} phases={phases} today={today} inProgress={phase === "IN_PROGRESS"} barHeight={FRIEZE_BAR_HEIGHT} />
            </View>
          )}
          {/* DSF §2 : programme non commencé — anneau vide ; colonnes grises (Hermann, 24/12/2026 : mêmes blocs). */}
          <Dashboard id={id} details={details} painTracking={program.painTracking} started={phase !== "UPCOMING"} />
          {/* Toujours présent (Hermann, 24/12/2026) ; « — » pendant la lecture. */}
          <View style={styles.next} testID={`${id}-next`}>
            <KodjoIcon name="nav5-calendar-inactive" tintColor={BLUE} testID={`${id}-next-icon`} />
            <View style={styles.nextTexts}>
              <Text style={styles.nextWhen} numberOfLines={1} testID={`${id}-next-when`}>
                {next === null ? t.nextLabel : fillTemplate(t.next, { when: nextSessionWhen(next, now) })}
              </Text>
              <Text style={styles.nextName} numberOfLines={1} testID={`${id}-next-name`}>
                {details !== null && next === null ? t.nextNone : (next?.sessionName ?? "—")}
              </Text>
            </View>
            <KodjoIcon name="chevron-aller" />
          </View>
          <Pressable onPress={onManage} accessibilityRole="button" style={({ pressed }) => [styles.manage, pressed ? styles.pressed : null]} testID={`${id}-manage`}>
            <SettingsIcon />
            <Text style={styles.manageLabel}>{t.manage}</Text>
            <KodjoIcon name="chevron-aller-modale" tintColor={BLUE} />
          </Pressable>
        </View>
        </Pressable>
      </ScrollView>
    </Reanimated.View>
  );
}

/**
 * Cadre « Tableau de bord & suivi » (DSF §2) : deux blocs de même hauteur (42) séparés par un trait. [Le chevron n'ouvre rien (tableau de
 * bord reporté après le MVP) — remplacé le 28/12/2026 : l'appui sur la carte ouvre le tableau de bord du programme.]
 */
function Dashboard({ id, details, painTracking, started }: { readonly id: string; readonly details: ProgramCarouselDetails | null; readonly painTracking: boolean; readonly started: boolean }) {
  const total = details?.progress.total ?? 0;
  const progress = started ? (details?.progress ?? { done: 0, total }) : { done: 0, total };
  const tracking = dashboardTracking(painTracking, started ? (details?.feedbacks ?? []) : []);
  return (
    <View style={styles.dashboard} testID={`${id}-dashboard`}>
      <View style={styles.dashboardTitleRow}>
        <Text style={styles.dashboardTitle}>{t.dashboard}</Text>
        <KodjoIcon name="chevron-aller" />
      </View>
      <View style={styles.indicators}>
        <View style={styles.sessionsBlock} testID={`${id}-sessions`}>
          <ProgressRing ratio={progress.total === 0 ? 0 : progress.done / progress.total} testID={`${id}-ring`} />
          <View style={styles.sessionsTexts}>
            <Text style={styles.indicatorValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} testID={`${id}-sessions-count`}>
              {fillTemplate(t.sessions, { done: String(progress.done), total: String(progress.total) })}
            </Text>
            <Text style={styles.indicatorNote} numberOfLines={1} testID={`${id}-sessions-percent`}>
              {fillTemplate(t.percent, { percent: String(progressPercent(progress)) })}
            </Text>
          </View>
        </View>
        <View style={styles.separator} />
        <TrackingBlock id={id} tracking={tracking} />
      </View>
    </View>
  );
}

function TrackingBlock({ id, tracking }: { readonly id: string; readonly tracking: DashboardTracking }) {
  const label =
    tracking.kind === "PAIN"
      ? tracking.value === null
        ? t.painNone
        : fillTemplate(t.pain, { value: tracking.value.toFixed(1).replace(".", decimalSeparator) })
      : tracking.value === null
        ? t.feelingNone
        : fillTemplate(t.feeling, { value: feelings[tracking.value] });
  const evolution = tracking.kind === "PAIN" ? tracking.evolution : null;
  const tone = evolution === null ? null : evolutionTone(evolution);
  return (
    <View style={styles.trackingBlock} testID={`${id}-${tracking.kind === "PAIN" ? "pain" : "feeling"}-block`}>
      <View style={styles.trackingHead}>
        <Text style={styles.indicatorValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} testID={`${id}-tracking-label`}>
          {label}
        </Text>
        {evolution === null || tone === null ? null : (
          <View style={[styles.evolution, { backgroundColor: EVOLUTION[tone].background }]} testID={`${id}-evolution`}>
            <Text style={[styles.evolutionText, { color: EVOLUTION[tone].text }]}>{evolutionLabel(evolution)}</Text>
          </View>
        )}
      </View>
      <View style={styles.columns} testID={`${id}-columns`}>
        {dashboardColumns(tracking.columns).map((column) => (
          <View key={column.key} style={[styles.column, { height: column.height, backgroundColor: column.color }]} testID={`${id}-${column.empty ? "empty-column" : "column"}`} />
        ))}
      </View>
    </View>
  );
}

/** Figma : verte si la douleur baisse (#2EA85C à 15 %, texte #1E8246) ; rouge si elle monte, grise si stable [teintes sur le même modèle]. */
const EVOLUTION = {
  DOWN: { background: "rgba(46, 168, 92, 0.15)", text: "#1E8246" },
  UP: { background: "rgba(219, 51, 46, 0.15)", text: "#B02A26" },
  STABLE: { background: "rgba(138, 143, 156, 0.18)", text: "#4D525C" },
} as const;

/** Anneau d'avancement (Figma : 32, trait 6, fond #D9DEEC, part faite #0508E5 depuis le haut). Non commencé : anneau vide. */
function ProgressRing({ ratio, testID }: { readonly ratio: number; readonly testID: string }) {
  const radius = 12.5;
  const circumference = 2 * Math.PI * radius;
  const done = Math.max(0, Math.min(1, ratio));
  return (
    <Svg width={32} height={32} viewBox="0 0 32 32" testID={testID}>
      <Circle cx={16} cy={16} r={radius} stroke="#D9DEEC" strokeWidth={6} fill="none" />
      {done === 0 ? null : (
        <Circle
          cx={16}
          cy={16}
          r={radius}
          stroke={BLUE}
          strokeWidth={6}
          fill="none"
          strokeDasharray={`${circumference * done} ${circumference}`}
          transform="rotate(-90 16 16)"
          testID={`${testID}-done`}
        />
      )}
    </Svg>
  );
}

/** Réglages : 20, taille des symboles Filtre et Tri (Hermann, 24/12/2026 : « vraie taille standard »). [13 — remplacé.] */
function SettingsIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 13 13" accessible={false}>
      <Path d="M1.625 3.25H7.04167M9.20833 3.25H11.375M1.625 6.5H3.79167M5.95833 6.5H11.375M1.625 9.75H8.125M10.2917 9.75H11.375" stroke={BLUE} strokeWidth={1.2} strokeLinecap="round" fill="none" />
      <Circle cx={8.125} cy={3.25} r={1.08333} stroke={BLUE} strokeWidth={1.2} fill="none" />
      <Circle cx={4.875} cy={6.5} r={1.08333} stroke={BLUE} strokeWidth={1.2} fill="none" />
      <Circle cx={9.20833} cy={9.75} r={1.08333} stroke={BLUE} strokeWidth={1.2} fill="none" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  cardSeparator: { width: CARD_GAP },
  toggle: { width: 78, height: 32, borderRadius: 16, backgroundColor: "rgba(255, 255, 255, 0.6)" },
  toggleSelected: { position: "absolute", top: 3, height: 26, borderRadius: 13, backgroundColor: "#FFFFFF" },
  toggleOption: { position: "absolute", top: 0, height: 32, alignItems: "center", justifyContent: "center" },
  toggleLeft: { left: 3, width: 36 },
  toggleRight: { left: 39, width: 36 },
  screen: { flex: 1 },
  empty: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 14, color: "#9499A8", textAlign: "center", paddingVertical: 24 },
  track: { paddingTop: 4, paddingBottom: 12 },
  // Figma : fond blanc, liseré 0,5 #CCD1E0, rayon 10, ombre 0 2 10 rgba(26,26,38,0.08) ; la découpe est portée par l'enveloppe intérieure
  // (couper l'enveloppe de l'ombre la supprimerait sur iPhone).
  cardShadow: { flex: 1, borderRadius: 10, backgroundColor: "#FFFFFF", shadowColor: "#1A1A26", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 2 },
  card: { flex: 1, borderRadius: 10, borderWidth: 0.5, borderColor: colors.cardsBorder, backgroundColor: "#FFFFFF", overflow: "hidden" },
  cardContent: { flexGrow: 1 },
  // Hermann, 30/12/2026 (« la photo a été réduite ») : l'appui sur la carte (28/12) enveloppe photo et blocs ; il doit remplir la carte
  // pour que la photo reprenne la hauteur libre et que « Gérer le plan et les phases » reste en bas.
  cardPress: { flexGrow: 1 },
  photo: { flexGrow: 1, minHeight: PHOTO_MIN_HEIGHT },
  status: { position: "absolute", left: 8, top: 9, flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(255, 255, 255, 0.92)", borderRadius: 11, paddingLeft: 8, paddingRight: 9, paddingVertical: 4 },
  shade: { position: "absolute", left: 0, bottom: 0 },
  photoFoot: { position: "absolute", left: 8, right: 8, bottom: 9, alignItems: "flex-start", gap: 5 },
  format: { marginLeft: 2, fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 14, lineHeight: 18, color: "#FFFFFF" },
  weekText: { marginLeft: 2, color: "#FFFFFF" },
  statusDot: { width: 5, height: 5, borderRadius: 2.5 },
  statusText: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 11 },
  progressLine: { position: "absolute", left: 0, bottom: 0, height: 2, backgroundColor: BLUE },
  // Marge intérieure 16 ; photo → nom 8 (Hermann, 24/12/2026 : « rapprocher le nom du programme de la photo »). [20 — remplacé.]
  content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 },
  name: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 20, lineHeight: 28, color: DARK },
  subtitle: { fontFamily: "Inter_400Regular", fontWeight: "400", fontSize: 13, color: MUTED },
  frieze: { paddingVertical: 14 },
  dashboard: { backgroundColor: "#F4F6FA", borderWidth: 0.75, borderColor: "#D9DEE8", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 14, gap: 12 },
  dashboardTitleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  dashboardTitle: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 13, color: DARK },
  // DSF §2 : deux blocs de même hauteur (42).
  indicators: { flexDirection: "row", alignItems: "stretch", gap: 12, minHeight: 42 },
  // Capture de Hermann du 24/12/2026 : « 0 / 34 séanc… » était coupé ; 101 pour le texte au lieu de 93, et taille réduite au besoin.
  sessionsBlock: { width: 141, flexDirection: "row", alignItems: "center", gap: 8 },
  sessionsTexts: { flex: 1, gap: 2 },
  indicatorValue: { flexShrink: 1, fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 13, color: DARK },
  indicatorNote: { fontFamily: "Inter_400Regular", fontWeight: "400", fontSize: 10, color: MUTED },
  separator: { width: 1, backgroundColor: "#D9DEEC" },
  trackingBlock: { flex: 1, gap: 6, justifyContent: "center" },
  trackingHead: { flexDirection: "row", alignItems: "center", gap: 4 },
  evolution: { borderRadius: 4, paddingHorizontal: 4, paddingVertical: 2 },
  evolutionText: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 10 },
  columns: { height: CAROUSEL_COLUMNS_HEIGHT, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  column: { width: 12, borderRadius: 3 },
  // Liseré de la couleur du fond : chevron à la même distance du bord que celui du tableau de bord.
  next: { borderWidth: 0.75, borderColor: "#EBF0FC", marginTop: 12, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#EBF0FC", borderRadius: 8, padding: 12 },
  nextTexts: { flex: 1, gap: 2 },
  nextWhen: { fontFamily: "Inter_400Regular", fontWeight: "400", fontSize: 10, color: MUTED },
  nextName: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 13, color: DARK },
  // Figma : contour bleu 1, rayon 7, 40 de haut ; texte Medium 13, écart 7.
  manage: { marginTop: 12, height: 40, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, borderWidth: 1, borderColor: BLUE, borderRadius: 7, backgroundColor: "#FFFFFF" },
  manageLabel: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 13, color: BLUE },
  pressed: { opacity: 0.6 },
  // Figma : point courant 14 × 5 bleu, autres 5 × 5 #B8BDC9, écart 6.
  dots: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, marginTop: 2 },
  dot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: "#B8BDC9" },
  dotActive: { width: 14, backgroundColor: BLUE },
});
