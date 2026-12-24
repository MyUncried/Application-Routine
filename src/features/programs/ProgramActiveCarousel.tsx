import { Image } from "expo-image";
import { useEffect, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";

import type { Silhouette } from "@/domain/preferences/Profile";
import { programPhase, programStatus, type ProgramPhase } from "@/domain/programs/Program";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";
import { colors, layout } from "@/shared/ui/tokens";

import { PainTrackingSymbol } from "./PainTrackingSymbol";
import {
  CAROUSEL_COLUMNS_HEIGHT,
  dashboardTracking,
  evolutionLabel,
  evolutionTone,
  nextSessionWhen,
  progressPercent,
  type DashboardTracking,
} from "./programCarousel";
import { ProgramCatalogueFrieze } from "./ProgramCatalogueFrieze";
import { formatPhoto, useProfileSilhouette } from "./ProgramNewScreen";
import { formatPeriod, programDurationShort, programWeek } from "./programPresentation";
import type { ProgramCarouselDetails, ProgramService, ProgramSummary } from "./ProgramService";

/**
 * Programmes actifs en carrousel (D-721 ; DSF « Programmes actifs en carrousel » du 24/12/2026 ; Figma « PROG 7g » `15825:29106`). Vue
 * ajoutée à côté de la liste du catalogue des programmes (`ProgramCatalogueBody`), qui reste la vue au lancement et n'est pas modifiée ;
 * bascule « Liste | Carrousel » (`ProgramViewToggle`, Hermann, 24/12/2026).
 */

const t = strings.programs.carousel;
const feelings = strings.execution.endSession.feelings;

/** DSF §1 : cartes de 354 aux marges de 16, écart de 12, la suivante dépasse à droite. */
const CARD_WIDTH = 354;
const CARD_GAP = 12;
/** Écran plus étroit que la maquette (402) : la carte se réduit pour que la suivante dépasse encore de 20 [interprétation]. */
const MIN_PEEK = 20;
const PHOTO_HEIGHT = 170;
const BLUE = colors.primary;
const MUTED = "#5C6170";
const DARK = "#141414";

export type ProgramView = "LIST" | "CAROUSEL";

/**
 * Bascule entre la liste et le carrousel (Hermann, 24/12/2026 : contrôle segmenté à deux options « Liste | Carrousel », option sélectionnée
 * à droite, présent dans les deux vues). Dessin Figma « Contrôle — Vue du catalogue » (PROG 7g `15861:29179`, PROG 7f) : 78 × 32, fond blanc à
 * 60 %, rayon 16 ; option sélectionnée à droite sur une pastille blanche 36 × 26 (rayon 13), pictogramme #12121A ; l'autre à gauche, #737885.
 * L'ordre des deux options s'inverse donc d'une vue à l'autre.
 */
export function ProgramViewToggle({ value, onChange }: { readonly value: ProgramView; readonly onChange: (value: ProgramView) => void }) {
  const other: ProgramView = value === "LIST" ? "CAROUSEL" : "LIST";
  const label = (view: ProgramView) => (view === "LIST" ? t.viewList : t.viewCarousel);
  const icon = (view: ProgramView, color: string) => (view === "LIST" ? <ListSymbol color={color} /> : <CarouselSymbol color={color} />);
  return (
    <View style={styles.toggle} accessibilityRole="tablist" accessibilityLabel={t.viewAccessibility} testID="program-view-toggle">
      <View pointerEvents="none" style={styles.toggleSelected} />
      <Pressable
        onPress={() => onChange(other)}
        accessibilityRole="tab"
        accessibilityLabel={label(other)}
        accessibilityState={{ selected: false }}
        hitSlop={{ top: 6, bottom: 6, left: 6 }}
        style={[styles.toggleOption, styles.toggleLeft]}
        testID={`program-view-toggle-${other === "LIST" ? "list" : "carousel"}`}
      >
        {icon(other, "#737885")}
      </Pressable>
      <Pressable
        onPress={() => onChange(value)}
        accessibilityRole="tab"
        accessibilityLabel={label(value)}
        accessibilityState={{ selected: true }}
        hitSlop={{ top: 6, bottom: 6, right: 6 }}
        style={[styles.toggleOption, styles.toggleRight]}
        testID={`program-view-toggle-${value === "LIST" ? "list" : "carousel"}`}
      >
        {icon(value, "#12121A")}
      </Pressable>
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

/** Données de chaque carte, relues quand la liste des programmes est relue (retour au premier plan, après une action). */
function useCarouselDetails(service: ProgramService, actives: readonly ProgramSummary[]): ReadonlyMap<string, ProgramCarouselDetails> {
  const [details, setDetails] = useState<ReadonlyMap<string, ProgramCarouselDetails>>(new Map());
  const request = useRef(0);
  useEffect(() => {
    const id = ++request.current;
    Promise.all(actives.map(async (summary) => [summary.program.id, await service.carouselDetails(summary.program)] as const)).then(
      (entries) => {
        if (id === request.current) setDetails(new Map(entries));
      },
      (error: unknown) => console.error("Le carrousel des programmes n'a pas pu être chargé.", error),
    );
    return () => {
      request.current += 1;
    };
  }, [service, actives]);
  return details;
}

type CarouselProps = {
  readonly service: ProgramService;
  readonly summaries: readonly ProgramSummary[];
  readonly today: string;
  readonly view: ProgramView;
  readonly onChangeView: (view: ProgramView) => void;
  readonly bottomInset: number;
  /** « Gérer le plan et les phases » : même destination qu'un appui sur une carte de la liste (configuration du programme). */
  readonly onOpen: (programId: string) => void;
  /** « Terminés (N) › » : liste existante filtrée sur Terminés. */
  readonly onShowFinished: () => void;
};

export function ProgramActiveCarousel({ service, summaries, today, view, onChangeView, bottomInset, onOpen, onShowFinished }: CarouselProps) {
  const [actives, finishedCount] = useActives(summaries, today);
  const details = useCarouselDetails(service, actives);
  const silhouette = useProfileSilhouette(summaries);
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = Math.min(CARD_WIDTH, screenWidth - layout.screenGutter - CARD_GAP - MIN_PEEK);
  const [page, setPage] = useState(0);
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / (cardWidth + CARD_GAP));
    setPage(Math.max(0, Math.min(actives.length - 1, index)));
  };
  const now = new Date();
  return (
    // Recette du 24/12/2026 (Hermann) : contenu fixe, sans défilement vertical, et abaissé sous les onglets.
    <View style={[styles.screen, { paddingBottom: bottomInset + 24 }]} testID="program-carousel">
      <View style={styles.header} testID="program-carousel-header">
        <Text style={styles.headerTitle} testID="program-carousel-active">
          {fillTemplate(t.active, { count: String(actives.length) })}
        </Text>
        {/* Figma PROG 7g : bascule à gauche de « Terminés (N) › », écart 12. */}
        <View style={styles.headerActions}>
          <ProgramViewToggle value={view} onChange={onChangeView} />
          <Pressable onPress={onShowFinished} accessibilityRole="button" accessibilityHint={t.finishedAccessibility} style={styles.finished} testID="program-carousel-finished">
            <Text style={styles.finishedLabel}>{fillTemplate(t.finished, { count: String(finishedCount) })}</Text>
            <Chevron size={14} color="#4D525C" />
          </Pressable>
        </View>
      </View>
      {actives.length === 0 ? (
        <Text style={styles.empty} testID="program-carousel-empty">
          {t.empty}
        </Text>
      ) : (
        <>
          <FlatList
            horizontal
            data={actives}
            keyExtractor={(summary) => summary.program.id}
            showsHorizontalScrollIndicator={false}
            snapToInterval={cardWidth + CARD_GAP}
            decelerationRate="fast"
            disableIntervalMomentum
            onScroll={onScroll}
            scrollEventThrottle={16}
            contentContainerStyle={styles.track}
            ItemSeparatorComponent={() => <View style={{ width: CARD_GAP }} />}
            renderItem={({ item, index }) => (
              <ActiveProgramCard
                summary={item}
                details={details.get(item.program.id) ?? null}
                today={today}
                now={now}
                silhouette={silhouette}
                width={cardWidth}
                position={{ index: index + 1, total: actives.length }}
                onManage={() => onOpen(item.program.id)}
              />
            )}
            testID="program-carousel-list"
          />
          <View style={styles.dots} accessible={false} importantForAccessibility="no-hide-descendants" testID="program-carousel-dots">
            {actives.map((summary, index) => (
              <View key={summary.program.id} style={[styles.dot, index === page ? styles.dotActive : null]} testID={index === page ? "program-carousel-dot-active" : undefined} />
            ))}
          </View>
        </>
      )}
    </View>
  );
}

function useActives(summaries: readonly ProgramSummary[], today: string): readonly [readonly ProgramSummary[], number] {
  const actives = summaries.filter((summary) => programStatus(summary.program, today) === "ACTIVE");
  // Même référence tant que la liste lue ne change pas : les données des cartes ne sont pas relues à chaque rendu.
  const memo = useRef<{ source: readonly ProgramSummary[]; today: string; actives: readonly ProgramSummary[] } | null>(null);
  if (memo.current === null || memo.current.source !== summaries || memo.current.today !== today) memo.current = { source: summaries, today, actives };
  return [memo.current.actives, summaries.length - memo.current.actives.length];
}

/** Statut sur la photo (Figma PROG 7g : point et texte sur pastille blanche ; « Terminé » non dessiné, absent du carrousel). */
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
};

export function ActiveProgramCard({ summary, details, today, now, silhouette, width, position, onManage }: CardProps) {
  const { program, format, phases } = summary;
  const phase = programPhase(program, today);
  const id = `program-carousel-card-${program.id}`;
  const progress = details?.progress ?? null;
  const week = phase === "IN_PROGRESS" ? fillTemplate(t.week, { week: String(programWeek(program, today).week), total: String(programWeek(program, today).total) }) : null;
  const subtitle = [formatPeriod(program), programDurationShort(program), week].filter((part) => part !== null).join(" · ");
  return (
    <View style={[styles.cardShadow, { width }]} testID={id} accessibilityLabel={fillTemplate(t.pageAccessibility, { index: String(position.index), total: String(position.total) })}>
      <View style={styles.card}>
        <View style={styles.photo}>
          <Image source={formatPhoto(format ?? "FREE", silhouette)} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} testID={`${id}-photo`} />
          <View style={styles.status}>
            <View style={[styles.statusDot, { backgroundColor: STATUS[phase].dot }]} />
            <Text maxFontSizeMultiplier={1.2} style={[styles.statusText, { color: STATUS[phase].text }]} testID={`${id}-status`}>
              {strings.programs.catalogue.phase[phase]}
            </Text>
          </View>
          {program.painTracking ? (
            <View style={styles.pain}>
              <PainTrackingSymbol size={20} announced testID={`${id}-pain`} />
            </View>
          ) : null}
          {phase === "IN_PROGRESS" && progress !== null && progress.total > 0 ? (
            <View style={[styles.progressLine, { width: (width * progress.done) / progress.total }]} testID={`${id}-progress-line`} />
          ) : null}
        </View>
        <View style={styles.content}>
          <Text style={styles.name} numberOfLines={1} testID={`${id}-name`}>
            {program.name}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1} testID={`${id}-subtitle`}>
            {subtitle}
          </Text>
          {phases.length === 0 ? null : (
            <View style={styles.frieze}>
              <ProgramCatalogueFrieze programId={`carousel-${program.id}`} phases={phases} today={today} inProgress={phase === "IN_PROGRESS"} />
            </View>
          )}
          {/* DSF §2 : programme non commencé — anneau vide, pas de colonnes. */}
          <Dashboard id={id} details={details} painTracking={program.painTracking} started={phase !== "UPCOMING"} />
          {details?.next == null ? null : (
            <View style={styles.next} testID={`${id}-next`}>
              <CalendarIcon />
              <View style={styles.nextTexts}>
                <Text style={styles.nextWhen} numberOfLines={1} testID={`${id}-next-when`}>
                  {fillTemplate(t.next, { when: nextSessionWhen(details.next, now) })}
                </Text>
                {details.next.sessionName === null ? null : (
                  <Text style={styles.nextName} numberOfLines={1} testID={`${id}-next-name`}>
                    {details.next.sessionName}
                  </Text>
                )}
              </View>
              <Chevron size={14} color={BLUE} />
            </View>
          )}
          <Pressable onPress={onManage} accessibilityRole="button" style={({ pressed }) => [styles.manage, pressed ? styles.pressed : null]} testID={`${id}-manage`}>
            <SettingsIcon />
            <Text style={styles.manageLabel}>{t.manage}</Text>
            <Chevron size={12} color={BLUE} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

/**
 * Cadre « Tableau de bord & suivi » (DSF §2) : deux blocs de même hauteur (42) séparés par un trait. Le chevron n'ouvre rien (tableau de bord
 * reporté après le MVP).
 */
function Dashboard({ id, details, painTracking, started }: { readonly id: string; readonly details: ProgramCarouselDetails | null; readonly painTracking: boolean; readonly started: boolean }) {
  const total = details?.progress.total ?? 0;
  const progress = started ? (details?.progress ?? { done: 0, total }) : { done: 0, total };
  const tracking = dashboardTracking(painTracking, started ? (details?.feedbacks ?? []) : []);
  return (
    <View style={styles.dashboard} testID={`${id}-dashboard`}>
      <View style={styles.dashboardTitleRow}>
        <Text style={styles.dashboardTitle}>{t.dashboard}</Text>
        <Chevron size={14} color={BLUE} />
      </View>
      <View style={styles.indicators}>
        <View style={styles.sessionsBlock} testID={`${id}-sessions`}>
          <ProgressRing ratio={progress.total === 0 ? 0 : progress.done / progress.total} testID={`${id}-ring`} />
          <View style={styles.sessionsTexts}>
            <Text style={styles.indicatorValue} numberOfLines={1} testID={`${id}-sessions-count`}>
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
      ? tracking.last === null
        ? t.painNone
        : fillTemplate(t.pain, { value: String(tracking.last) })
      : tracking.last === null
        ? t.feelingNone
        : fillTemplate(t.feeling, { value: feelings[tracking.last] });
  const evolution = tracking.kind === "PAIN" ? tracking.evolution : null;
  const tone = evolution === null ? null : evolutionTone(evolution);
  return (
    <View style={styles.trackingBlock} testID={`${id}-${tracking.kind === "PAIN" ? "pain" : "feeling"}-block`}>
      <View style={styles.trackingHead}>
        <Text style={styles.indicatorValue} numberOfLines={1} testID={`${id}-tracking-label`}>
          {label}
        </Text>
        {evolution === null || tone === null ? null : (
          <View style={[styles.evolution, { backgroundColor: EVOLUTION[tone].background }]} testID={`${id}-evolution`}>
            <Text style={[styles.evolutionText, { color: EVOLUTION[tone].text }]}>{evolutionLabel(evolution)}</Text>
          </View>
        )}
      </View>
      {tracking.columns.length === 0 ? null : (
        <View style={styles.columns} testID={`${id}-columns`}>
          {tracking.columns.map((column) => (
            <View key={column.key} style={[styles.column, { height: column.height, backgroundColor: column.color }]} testID={`${id}-column`} />
          ))}
        </View>
      )}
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

function Chevron({ size, color }: { readonly size: number; readonly color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 14 14" accessible={false}>
      <Path d="M5.25 10.5L8.75 7L5.25 3.5" stroke={color} strokeWidth={1.33333} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

function CalendarIcon() {
  return (
    <Svg width={14} height={14} viewBox="0 0 14 14" accessible={false}>
      <Path
        d="M2.91667 2.91667H11.0833C11.7277 2.91667 12.25 3.439 12.25 4.08333V11.0833C12.25 11.7277 11.7277 12.25 11.0833 12.25H2.91667C2.27233 12.25 1.75 11.7277 1.75 11.0833V4.08333C1.75 3.439 2.27233 2.91667 2.91667 2.91667Z"
        stroke={BLUE}
        strokeWidth={1.2}
        fill="none"
      />
      <Path
        d="M1.75 5.83333H12.25M4.66667 1.75V4.08333M9.33333 1.75V4.08333M4.08333 8.16667H5.25M6.41667 8.16667H7.58333M8.75 8.16667H9.91667M4.08333 9.91667H5.25M6.41667 9.91667H7.58333"
        stroke={BLUE}
        strokeWidth={1.2}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

function SettingsIcon() {
  return (
    <Svg width={13} height={13} viewBox="0 0 13 13" accessible={false}>
      <Path d="M1.625 3.25H7.04167M9.20833 3.25H11.375M1.625 6.5H3.79167M5.95833 6.5H11.375M1.625 9.75H8.125M10.2917 9.75H11.375" stroke={BLUE} strokeWidth={1.2} strokeLinecap="round" fill="none" />
      <Circle cx={8.125} cy={3.25} r={1.08333} stroke={BLUE} strokeWidth={1.2} fill="none" />
      <Circle cx={4.875} cy={6.5} r={1.08333} stroke={BLUE} strokeWidth={1.2} fill="none" />
      <Circle cx={9.20833} cy={9.75} r={1.08333} stroke={BLUE} strokeWidth={1.2} fill="none" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  toggle: { width: 78, height: 32, borderRadius: 16, backgroundColor: "rgba(255, 255, 255, 0.6)" },
  toggleSelected: { position: "absolute", left: 39, top: 3, width: 36, height: 26, borderRadius: 13, backgroundColor: "#FFFFFF" },
  toggleOption: { position: "absolute", top: 0, height: 32, alignItems: "center", justifyContent: "center" },
  toggleLeft: { left: 3, width: 36 },
  toggleRight: { left: 39, width: 36 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 12 },
  // Figma : « Actifs (N) » Inter Semi Bold 20 ; pastille #E9ECF2, rayon 15, 12 / 8 de marge, texte Medium 12 #4D525C.
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: layout.screenGutter, paddingTop: 24, minHeight: 32 },
  screen: { flex: 1 },
  headerTitle: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 20, color: DARK },
  finished: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#E9ECF2", borderRadius: 15, paddingLeft: 12, paddingRight: 8, paddingVertical: 6 },
  finishedLabel: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 12, color: "#4D525C" },
  empty: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 14, color: "#9499A8", textAlign: "center", paddingVertical: 24 },
  track: { paddingHorizontal: layout.screenGutter, paddingTop: 12, paddingBottom: 12 },
  // Figma : fond blanc, liseré 0,5 #CCD1E0, rayon 10, ombre 0 2 10 rgba(26,26,38,0.08) ; la découpe est portée par l'enveloppe intérieure
  // (couper l'enveloppe de l'ombre la supprimerait sur iPhone).
  cardShadow: { borderRadius: 10, backgroundColor: "#FFFFFF", shadowColor: "#1A1A26", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 2 },
  card: { borderRadius: 10, borderWidth: 0.5, borderColor: colors.cardsBorder, backgroundColor: "#FFFFFF", overflow: "hidden" },
  photo: { height: PHOTO_HEIGHT },
  status: { position: "absolute", left: 8, top: 9, flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(255, 255, 255, 0.92)", borderRadius: 11, paddingLeft: 8, paddingRight: 9, paddingVertical: 4 },
  statusDot: { width: 5, height: 5, borderRadius: 2.5 },
  statusText: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 11 },
  pain: { position: "absolute", right: 8, top: 9, width: 26, height: 26, borderRadius: 13, backgroundColor: "rgba(255, 255, 255, 0.85)", alignItems: "center", justifyContent: "center" },
  progressLine: { position: "absolute", left: 0, bottom: 0, height: 2, backgroundColor: BLUE },
  // DSF §1 : photo → nom 20 ; marge intérieure 16.
  content: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 16 },
  name: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 20, lineHeight: 28, color: DARK },
  subtitle: { fontFamily: "Inter_400Regular", fontWeight: "400", fontSize: 13, color: MUTED },
  frieze: { paddingVertical: 14 },
  dashboard: { backgroundColor: "#F4F6FA", borderWidth: 0.75, borderColor: "#D9DEE8", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 14, gap: 12 },
  dashboardTitleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  dashboardTitle: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 13, color: DARK },
  // DSF §2 : deux blocs de même hauteur (42).
  indicators: { flexDirection: "row", alignItems: "stretch", gap: 12, minHeight: 42 },
  sessionsBlock: { width: 135, flexDirection: "row", alignItems: "center", gap: 10 },
  sessionsTexts: { flex: 1, gap: 2 },
  indicatorValue: { flexShrink: 1, fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 13, color: DARK },
  indicatorNote: { fontFamily: "Inter_400Regular", fontWeight: "400", fontSize: 10, color: MUTED },
  separator: { width: 1, backgroundColor: "#D9DEEC" },
  trackingBlock: { flex: 1, gap: 6, justifyContent: "center" },
  trackingHead: { flexDirection: "row", alignItems: "center", gap: 6 },
  evolution: { borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  evolutionText: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 10 },
  columns: { height: CAROUSEL_COLUMNS_HEIGHT, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  column: { width: 12, borderRadius: 3 },
  next: { marginTop: 12, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#EBF0FC", borderRadius: 8, padding: 12 },
  nextTexts: { flex: 1, gap: 2 },
  nextWhen: { fontFamily: "Inter_400Regular", fontWeight: "400", fontSize: 10, color: MUTED },
  nextName: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 13, color: DARK },
  // Figma : contour bleu 1, rayon 7, 40 de haut ; réglages 13, texte Medium 13, chevron 12, écart 7.
  manage: { marginTop: 12, height: 40, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, borderWidth: 1, borderColor: BLUE, borderRadius: 7, backgroundColor: "#FFFFFF" },
  manageLabel: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 13, color: BLUE },
  pressed: { opacity: 0.6 },
  // Figma : point courant 14 × 5 bleu, autres 5 × 5 #B8BDC9, écart 6.
  dots: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, marginTop: 2 },
  dot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: "#B8BDC9" },
  dotActive: { width: 14, backgroundColor: BLUE },
});
