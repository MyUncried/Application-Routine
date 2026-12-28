import { Button as SwiftUIButton, Host, Menu, Section, Text as SwiftUIText } from "@expo/ui/swift-ui";
import { accessibilityLabel as swiftUIAccessibilityLabel, contentShape as swiftUIContentShape, frame as swiftUIFrame, shapes as swiftUIShapes } from "@expo/ui/swift-ui/modifiers";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Svg, { Circle, Line, Path, Polyline, Rect, Text as SvgText } from "react-native-svg";

import { formatDistance, MICROMETRES_PER_UNIT, readableUnit } from "@/domain/activities/distance";
import { formatLocalDate } from "@/domain/planning/Routine";
import { MediaPreview, useMediaUriResolver } from "@/features/activities/MediaPreview";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { useSessionCatalogue } from "@/features/sessions/useSessionCatalogue";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { strings } from "@/shared/i18n";
import { decimalSeparator } from "@/shared/i18n/format";
import { FadeOnKeyChange, FadeView } from "@/shared/ui/Fade";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { navigationBarTotalHeight } from "@/shared/ui/navigationLayout";
import { FixedHeader } from "@/shared/ui/ScreenShell";
import { SegmentedControl } from "@/shared/ui/SegmentedControl";
import { SheetGradient } from "@/shared/ui/SheetGradient";
import { colors, type } from "@/shared/ui/tokens";

import {
  adherenceTile,
  completeTile,
  computeProgramDashboard,
  COUNT_AXIS_STEPS,
  dashboardAxis,
  DURATION_AXIS_STEPS,
  feelingTile,
  painTile,
  PERCENT_AXIS_STEPS,
  programTile,
  type DashboardAxis,
  type CumulLine,
  type DashboardBand,
  type DashboardDimension,
  type DashboardSession,
  type MissedSession,
  type ProgramDashboard,
  type SynthesisTile,
} from "./programDashboard";
import { rememberProgramDashboard } from "./lastProgramDashboard";
import { formatDayMonth, visiblePrograms } from "./programPresentation";
import type { ProgramDashboardReads, ProgramSummary } from "./ProgramService";
import { useProgramService } from "./ProgramServiceContext";

/**
 * Tableau de bord d'un programme — D-722 ; DSF « Tableau de bord d'un programme » du 28/12/2026 (source normative) ; Figma « Programme ·
 * Suivi — Programme (proposition) » (`16019:30399`). Demande de Hermann (27-28/12/2026) : « Écran « Tableau de bord » ouvert par un appui
 * sur la carte d'un programme du carrousel « Programmes en cours » » ; « Contenu selon la DSF §2 à §9, SANS la rangée des quatre tuiles
 * (indicateurs non encore spécifiés) » ; « Calculs uniquement sur les séances exécutées […] et les séances prévues ; aucune estimation ».
 * FORBIDDEN : modale (sauf la feuille Planifier existante) ; orange pour autre chose que le manqué ; toute valeur estimée. Primitives
 * natives : menu déroulant iOS pour le changement de programme, contrôle segmenté KODJO existant.
 *
 * Programmes terminés (Hermann, 28/12/2026 : « Le tableau de bord de suivi du programme doit rester actif pour les programmes terminés ») :
 * même écran, ouvert depuis l'onglet « Terminés » ; calculs sur toute la durée du programme (`ProgramDashboard.finished`) ; pastille
 * « Terminé » ; ni « cette semaine », ni « en fin de programme », ni repère de semaine ; manquées en lecture, sans « Replanifier ».
 *
 * Calculs : `programDashboard.ts` (module pur) ; données lues une fois (`ProgramService.dashboardReads`, gardées jusqu'à la prochaine
 * écriture). Contenu affiché d'un seul fondu, une fois tout lu (règle « Affichage en un temps », 27/12/2026).
 */

const t = strings.programs.dashboard;

/** DSF § 9 : bleu = réalisé ; orange = manqué seulement ; gris = à venir / prévu. Couleurs relevées sur Figma (`16019:30399`). */
const BLUE = colors.primary;
const BLUE_PALE = "#C7CCF5";
const MISSED = "#E58C26";
const PLANNED = "#E9EBF1";
const TEXT = "#172031";
const TEXT_SECONDARY = "#566173";
const GREEN = "#087751";
/** Libellés des niveaux du ressenti, ceux de l'écran de fin de séance (D-579). */
const feelingLabels = strings.execution.endSession.feelings;
const CARD_BORDER = "#DCDFE6";
const GRID = "#E2E5EC";
// Hermann, 28/12/2026 : « Il faut une différence de ton entre les phases / les cycles » puis « Reprends les couleurs de fond de graphique
// de Figma » — les deux teintes des bandes de Figma (`16084:30673`, `16084:30675`), alternées d'une phase (ou d'un cycle) à l'autre ; la
// phase en cours se lit à son nom en Semi Bold. [Bandes `#F9FAFC`, seule la phase en cours `#F0F2FA` — remplacé.]
const BAND = "#F9FAFC";
const BAND_ALT = "#F0F2FA";
const PILL = "#F0F4FA";
const PILL_TEXT = "#2451BE";
/** Tuile sélectionnée de la rangée des tuiles (Figma `16019:30575` : fond `#EDF3FF`, contour `#2451BE` de 1,5). */
const TILE_SELECTED = "#EDF3FF";
/** Interligne des libellés de l'axe y (texte 9). */
const Y_LABEL_LINE_HEIGHT = 11;
/** DSF § 2 : dégradé `#EFE8FF` → `#F4F5F8` à 37 %. */
const GRADIENT_BOTTOM = "#F4F5F8";
/**
 * Zones et spécialités : aucune couleur au référentiel — teintes de la palette KODJO (bleus, violets, verts), jamais orange (réservé au
 * manqué). Catégories : couleur du référentiel (DSF § 9 : « Étirements violet #8B5CF6 »).
 */
const SERIES = ["#0508E5", "#8B5CF6", "#2E9E5B", "#0EA5E9", "#5F60EE", "#14B8A6", "#64748B", "#A78BFA"] as const;
/** DSF § 4 : 4 lignes au plus par colonne, puis « N autres › ». */
const CUMUL_LINES = 4;
/**
 * Cumul à ce jour en anneaux (Hermann, 28/12/2026 ; DSF § 4 ; Figma « essai anneaux » `16084:30788`) : anneau de 60, trou de 30 % du
 * diamètre ; agrandi sur place [interprétation : anneau de 140, la colonne sur toute la largeur de la carte].
 */
const RING_SIZE = 60;
const RING_SIZE_EXPANDED = 140;
const RING_HOLE = 0.3;
/** Zones : palette propre, jamais d'orange (réservé au manqué). [interprétation : teintes de Figma `16084:30788`.] */
const ZONE_SERIES = ["#0EA5E9", "#6366F1", "#EC4899", "#64748B", "#14B8A6", "#A855F7", "#22C55E", "#94A3B8"] as const;
const OTHERS_COLOR = "#CBD5E1";
const CHART_HEIGHT = 120;
/** Haut de la zone de tracé (place des noms de phase) : la valeur maximale de l'axe y est tracée. */
const PLOT_TOP = 16;
/**
 * Axe des ordonnées (Hermann, 28/12/2026 : « Les Graphiques : il manque l'ordonnée du tableau ») : colonne des libellés à gauche du
 * tracé, 30 de large (Figma `16019:30399` : tracé à x = 41 dans la carte, libellés « 0% » à « 100% » à gauche, filets `#E2E5EC`).
 */
const Y_AXIS_WIDTH = 30;
/** Échelle minimale sans donnée : 2 séances par semaine, 60 minutes par semaine, 1 h cumulée. */
const MIN_AXIS_SESSIONS = 2;
const MIN_AXIS_MINUTES = 60;
const MIN_AXIS_SECONDS = 3600;

type Unit = "SESSIONS" | "DURATION";

// DSF § 8 et § 5 : unité commune (Séances par défaut, puis dernier choix) et carte des manquées (repliée à la première ouverture, puis
// dernier état choisi) — gardées pour la session de l'application. [interprétation : pas de persistance entre deux lancements]
let lastUnit: Unit = "SESSIONS";
let lastMissedOpen = false;

const semiBold = { fontFamily: "Inter_600SemiBold", fontWeight: "600" } as const;
const medium = { fontFamily: "Inter_500Medium", fontWeight: "500" } as const;

/** « 4 h 10 », « 8 h », « 45 min » (DSF § 4, § 6). */
export function formatDashboardDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return fillTemplate(t.minutes, { count: String(minutes) });
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? fillTemplate(t.hours, { hours: String(hours) }) : fillTemplate(t.hoursMinutes, { hours: String(hours), minutes: String(rest).padStart(2, "0") });
}

const plural = (count: number, one: string, many: string) => fillTemplate(count <= 1 ? one : many, { count: String(count) });

/** Séance du catalogue → données du tableau de bord ; durée seulement exacte (aucune estimation). */
function dashboardSession(projection: SessionCatalogueProjection): DashboardSession {
  return {
    name: projection.name,
    categories: projection.categories.map((category) => ({ key: category.id, name: category.name, color: category.color })),
    zones: projection.bodyZoneIds.map((id, index) => ({ key: id, name: projection.zoneNames?.[index] ?? id })),
    durationSeconds: projection.duration.kind === "exact" && projection.duration.seconds > 0 ? projection.duration.seconds : null,
  };
}

export function ProgramDashboardScreen({ programId }: { readonly programId: string }) {
  const router = useRouter();
  const service = useProgramService();
  // Aide de conception (Hermann, 28/12/2026) : Suivi, dans la barre de navigation, rouvre le dernier tableau de bord ouvert.
  useEffect(() => rememberProgramDashboard(programId), [programId]);
  const { state: catalogue, reload: reloadCatalogue } = useSessionCatalogue({ forCatalogue: true, untilWrite: true });
  // Données lues (une lecture groupée par ouverture et par retour sur l'écran) et instant de la lecture, qui date « aujourd'hui ».
  const [loaded, setLoaded] = useState<{ readonly reads: ProgramDashboardReads; readonly summaries: readonly ProgramSummary[]; readonly at: Date } | null>(null);
  const [unit, setUnitState] = useState<Unit>(lastUnit);
  const setUnit = (next: Unit) => {
    lastUnit = next;
    setUnitState(next);
  };
  // Relu au retour sur l'écran (séance replanifiée puis réalisée : la manquée disparaît, D-721).
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([service.dashboardReads(), service.listSummaries()]).then(
        ([nextReads, nextSummaries]) => {
          if (!alive) return;
          setLoaded({ reads: nextReads, summaries: nextSummaries, at: new Date() });
        },
        (error: unknown) => console.error("Le tableau de bord du programme n'a pas pu être lu.", error),
      );
      reloadCatalogue();
      return () => {
        alive = false;
      };
    }, [service, reloadCatalogue]),
  );
  const summaries = loaded?.summaries ?? null;
  const today = formatLocalDate(loaded?.at ?? new Date());
  const summary = summaries?.find((candidate) => candidate.program.id === programId) ?? null;
  const sessions = useMemo(() => {
    const map = new Map<string, DashboardSession>();
    const projections = new Map<string, SessionCatalogueProjection>();
    if (catalogue.status === "ready")
      for (const projection of catalogue.sessions) {
        map.set(projection.id, dashboardSession(projection));
        projections.set(projection.id, projection);
      }
    return { map, projections };
  }, [catalogue]);
  const catalogueReady = catalogue.status === "ready" || catalogue.status === "empty" || catalogue.status === "error";
  const dashboard = useMemo(
    () =>
      summary === null || loaded === null || !catalogueReady
        ? null
        : computeProgramDashboard({
            program: summary.program,
            // Hermann, 28/12/2026 : « Retire le nom du programme de l'intérieur des graphiques » — une phase sans nom propre porte celui
            // du programme (P-2) : aucun libellé dans les bandes ; les noms de phase saisis restent.
            phases: summary.phases.map((phase) => ({ name: phase.name === summary.program.name ? "" : phase.name, start: phase.start, days: phase.days, color: phase.color })),
            reads: loaded.reads,
            programId,
            sessions: sessions.map,
            now: loaded.at,
          }),
    [summary, loaded, catalogueReady, sessions, programId],
  );
  const active = summaries === null ? [] : visiblePrograms(summaries, "ACTIVE", "", today);
  // Hermann, 28/12/2026 : « Le tableau de bord de suivi du programme doit rester actif pour les programmes terminés » — le menu propose
  // aussi les programmes terminés, dans une section « Terminés » du menu natif.
  const finished = summaries === null ? [] : visiblePrograms(summaries, "TERMINATED", "", today);
  const chartBands = dashboard === null || summary === null ? [] : chartBandsOf(dashboard.bands, summary.phases.map((phase) => phase.cycle));
  const { width, height } = useWindowDimensions();
  const cardWidth = Math.min(378, width - 24);
  const inner = cardWidth - 24;
  return (
    <View style={styles.screen} testID="program-dashboard">
      <SheetGradient sheetHeight={height} topColor={colors.catalogueProgramsContext} bottomColor={GRADIENT_BOTTOM} testID="program-dashboard-gradient" />
      <FixedHeader title={t.title} onBack={() => router.back()} backAccessibilityLabel={t.back} />
      {/* Hermann, 28/12/2026 : « lorsqu'on défile le contenu, ce cadre et les tuiles + la marge jusqu'au cadre suivant doivent rester
          figés » — cadre du programme et tuiles hors du défilement, avec la marge de 12 jusqu'au cadre suivant. [Dans le défilement —
          remplacé.] Un seul fondu pour tout le contenu (affichage en un temps). */}
      {dashboard === null || summary === null ? null : (
        <FadeView style={styles.body} testID="program-dashboard-content">
          <View style={[styles.fixedTop, { width: cardWidth }]} testID="program-dashboard-fixed">
            <ProgramLine
              summary={summary}
              dashboard={dashboard}
              active={active}
              finished={finished}
              onSelect={(id) => {
                if (id !== programId) router.setParams({ programId: id });
              }}
            />
            <Tiles dashboard={dashboard} />
          </View>
          <ScrollView contentContainerStyle={[styles.content, { paddingBottom: navigationBarTotalHeight() + 16 }]} showsVerticalScrollIndicator={false}>
            <View style={[styles.column, { width: cardWidth }]}>
              <Synthesis dashboard={dashboard} />
              <Cumul dashboard={dashboard} unit={unit} onChangeUnit={setUnit} />
              {dashboard.missed.length === 0 ? null : (
                <Missed
                  missed={dashboard.missed}
                  projections={sessions.projections}
                  finished={dashboard.finished}
                  onReplan={(item) =>
                    // D-721 / DSF § 5 : Planifier pré-rempli (séance, programme, sans répétition), séance liée au créneau manqué.
                    router.push({
                      pathname: "/planning",
                      params: { sessionId: item.sessionId, programId, replaces: `${item.routineId}|${item.occurrenceKey}|${item.sessionId}` },
                    })
                  }
                />
              )}
              <Evolution dashboard={dashboard} bands={chartBands} unit={unit} width={inner} onChangeUnit={setUnit} />
              <Distribution dashboard={dashboard} bands={chartBands} unit={unit} width={inner} onChangeUnit={setUnit} />
            </View>
          </ScrollView>
        </FadeView>
      )}
    </View>
  );
}

/**
 * DSF § 2 : nom du programme (13 SemiBold) et chevron ⌄ — menu natif iOS des programmes en cours ; pastille « S7 / 12 · Phase 2/3 ».
 * Programme terminé (Hermann, 28/12/2026) : pastille « Terminé » (libellé du statut des cartes) ; programmes terminés dans une section
 * « Terminés » du menu.
 */
function ProgramLine({
  summary,
  dashboard,
  active,
  finished,
  onSelect,
}: {
  readonly summary: ProgramSummary;
  readonly dashboard: ProgramDashboard;
  readonly active: readonly ProgramSummary[];
  readonly finished: readonly ProgramSummary[];
  readonly onSelect: (programId: string) => void;
}) {
  const [size, setSize] = useState<{ readonly width: number; readonly height: number } | null>(null);
  const pill = dashboard.finished
    ? strings.programs.catalogue.phase.TERMINATED
    : [
        fillTemplate(t.weekPill, { week: String(dashboard.currentWeek), total: String(dashboard.totalWeeks) }),
        ...(dashboard.phase === null ? [] : [fillTemplate(t.phasePill, { index: String(dashboard.phase.index), total: String(dashboard.phase.total) })]),
      ].join(" · ");
  const option = (candidate: ProgramSummary) => (
    <SwiftUIButton
      key={candidate.program.id}
      label={candidate.program.name}
      {...(candidate.program.id === summary.program.id ? { systemImage: "checkmark" as const } : {})}
      onPress={() => onSelect(candidate.program.id)}
      testID={`program-dashboard-menu-${candidate.program.id}`}
    />
  );
  const trigger = (
    <View style={styles.programTrigger}>
      <Text style={styles.programName} numberOfLines={1} testID="program-dashboard-name">
        {summary.program.name}
      </Text>
      <KodjoIcon name="control-chevron-down" tintColor={TEXT} />
    </View>
  );
  // Hermann, 28/12/2026 : « mettre ces deux lignes dans un cadre blanc » — même cadre que les autres cartes de l'écran.
  return (
    <View style={[styles.card, styles.programLine]} testID="program-dashboard-program">
      {Platform.OS === "ios" ? (
        <View
          collapsable={false}
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;
            setSize((current) => (current !== null && current.width === width && current.height === height ? current : { width, height }));
          }}
          style={styles.programMenu}
        >
          <View pointerEvents="none">{trigger}</View>
          {/* Menu déroulant natif iOS (primitive native, AGENTS.md ; même procédé que `CircuitNatureMenu`). */}
          <Host style={StyleSheet.absoluteFill} testID="program-dashboard-menu">
            <Menu
              label={
                <SwiftUIText modifiers={[...(size === null ? [] : [swiftUIFrame({ width: size.width, height: size.height })]), swiftUIContentShape(swiftUIShapes.rectangle())]}>
                  {" "}
                </SwiftUIText>
              }
              modifiers={[swiftUIAccessibilityLabel(t.changeProgram)]}
            >
              {active.map(option)}
              {finished.length === 0 ? null : <Section title={strings.programs.catalogue.finished}>{finished.map(option)}</Section>}
            </Menu>
          </Host>
        </View>
      ) : (
        trigger
      )}
      <View style={styles.pill}>
        <Text style={styles.pillText} testID="program-dashboard-week">
          {pill}
        </Text>
      </View>
    </View>
  );
}

function Card({ children, testID }: { readonly children: ReactNode; readonly testID: string }) {
  return (
    <View style={styles.card} testID={testID}>
      {children}
    </View>
  );
}

const UNITS: readonly Unit[] = ["SESSIONS", "DURATION"];

/**
 * Contrôle d'unité Séances | Durée (DSF § 8 : un seul choix pour l'écran) — Hermann, 28/12/2026 : « séance et durée doivent apparaître
 * sur les trois graphiques, à la même place en face du titre du cadre, les trois contrôles sont dépendants » ; format texte (variante
 * `text` du contrôle segmenté partagé). [Pastille à un segment, variante `inline` 13/16 à la taille des cadres des paramètres, un appui
 * basculant l'unité — remplacé.]
 */
function UnitControl({ unit, onChange, testID }: { readonly unit: Unit; readonly onChange: (next: Unit) => void; readonly testID: string }) {
  return (
    <SegmentedControl
      variant="text"
      options={[
        { value: "SESSIONS", label: t.unitSessions },
        { value: "DURATION", label: t.unitDuration },
      ]}
      value={unit}
      onChange={(next: Unit) => {
        if (UNITS.includes(next)) onChange(next);
      }}
      testID={testID}
    />
  );
}

/**
 * Rangée des tuiles (DSF § 2 ; Figma `16019:30575`, `16019:30582`, `16019:30589`, `16019:30596`) — Hermann, 28/12/2026 : « il manque les
 * quatre tuiles en haut de la page avec les indicateurs ». Programme (sélectionnée : cet écran est le sien), Adhérence, Complètes, Douleur,
 * dans l'ordre de Figma, de même largeur. Règles de Hermann du 28/12/2026 (`adherenceTile`, `completeTile`, `painTile`). [« Adhérence,
 * Complètes et Douleur n'ont aucune règle de calcul écrite : non affichées » — remplacé le 28/12/2026.] Tuile Douleur seulement si le suivi
 * de la douleur est actif pour le programme (D-551) ; sinon tuile Ressenti à sa place (Hermann, 28/12/2026). [Sans elle, trois tuiles de
 * même largeur — remplacé le 28/12/2026.]
 */
function Tiles({ dashboard }: { readonly dashboard: ProgramDashboard }) {
  const program = programTile(dashboard.counts);
  const adherence = adherenceTile(dashboard.counts);
  const complete = completeTile(dashboard.counts);
  const percent = (value: number | null) => (value === null ? t.tileNoValue : fillTemplate(t.tilePercent, { value: String(value) }));
  return (
    <View style={styles.indicatorTiles} testID="program-dashboard-tiles">
      <IndicatorTile
        label={t.tileProgram}
        value={fillTemplate(t.tilePercent, { value: String(program.percent) })}
        note={fillTemplate(t.ratio, { done: String(program.done), planned: String(program.total) })}
        selected
        testID="program-dashboard-tile-program"
      />
      <IndicatorTile
        label={t.tileAdherence}
        value={percent(adherence.percent)}
        note={fillTemplate(t.ratio, { done: String(adherence.done), planned: String(adherence.total) })}
        testID="program-dashboard-tile-adherence"
      />
      <IndicatorTile
        label={t.tileComplete}
        value={percent(complete.percent)}
        note={fillTemplate(t.ratio, { done: String(complete.completed), planned: String(complete.done) })}
        testID="program-dashboard-tile-complete"
      />
      {dashboard.pain === null ? null : <PainIndicatorTile pain={painTile(dashboard.pain)} />}
      {dashboard.feeling === null ? null : <FeelingIndicatorTile feeling={feelingTile(dashboard.feeling)} />}
    </View>
  );
}

/** Une décimale, séparateur de la région (« 2,4 ») — formateur commun (`decimalSeparator`). */
const oneDecimalText = (value: number) => value.toFixed(1).replace(".", decimalSeparator);

/**
 * Tuile Douleur (Hermann, 28/12/2026) : moyenne des 8 derniers relevés (`painTile`) ; « — / 10 » sans relevé, sans texte dessous (« ne pas mettre de texte dans ce cas »,
 * 28/12/2026) [« Aucun relevé cette semaine » — remplacé] ; flèche « ↓ 1,6 pt » en vert
 * (`GREEN`, Figma `16019:30600`) si la douleur baisse, « ↑ » en orange si elle monte — l'orange est réservé au manqué (DSF § 9), mais Hermann
 * le demande ici explicitement (« ↑ orange si elle monte ») ; rien si égal ou moins de 2 relevés de chaque côté.
 */
function PainIndicatorTile({ pain }: { readonly pain: ReturnType<typeof painTile> }) {
  const delta = pain.delta;
  const note =
    pain.average === null || delta === null ? null : fillTemplate(delta < 0 ? t.painDown : t.painUp, { value: oneDecimalText(Math.abs(delta)) });
  return (
    <IndicatorTile
      label={t.tilePain}
      value={pain.average === null ? t.painNoValue : fillTemplate(t.painValue, { value: oneDecimalText(pain.average) })}
      note={note}
      noteColor={pain.average === null || delta === null ? undefined : delta < 0 ? GREEN : MISSED}
      testID="program-dashboard-tile-pain"
    />
  );
}

/**
 * Tuile Ressenti (Hermann, 28/12/2026 : « remplacer la tuile douleur par une tuile Ressenti lorsque la douleur n'est pas suivie ») : niveau
 * moyen des 8 dernières séances notées (`feelingTile`, même valeur que la carte), « — » sans ressenti, sans texte dessous ; « ↑ en hausse »
 * en vert, « ↓ en baisse » en gris (harmonisation du 28/12/2026). [Niveau moyen de la semaine ; « ↓ » en orange — remplacé.]
 */
function FeelingIndicatorTile({ feeling }: { readonly feeling: ReturnType<typeof feelingTile> }) {
  const note = feeling.level === null || feeling.trend === null ? null : feeling.trend === "UP" ? t.feelingUp : t.feelingDown;
  return (
    <IndicatorTile
      label={t.tileFeeling}
      value={feeling.level === null ? t.tileNoValue : feelingLabels[feeling.level]}
      note={note}
      noteColor={feeling.level === null || feeling.trend === null ? undefined : feeling.trend === "UP" ? GREEN : TEXT_SECONDARY}
      testID="program-dashboard-tile-feeling"
    />
  );
}

function IndicatorTile({
  label,
  value,
  note,
  noteColor,
  selected = false,
  testID,
}: {
  readonly label: string;
  readonly value: string;
  readonly note: string | null;
  readonly noteColor?: string;
  readonly selected?: boolean;
  readonly testID: string;
}) {
  return (
    <View style={[styles.indicatorTile, selected ? styles.indicatorTileSelected : null]} accessible accessibilityState={{ selected }} testID={testID}>
      <Text style={[styles.indicatorTileLabel, selected ? styles.indicatorTileLabelSelected : null]} numberOfLines={1}>
        {label}
      </Text>
      <Text style={styles.indicatorTileValue} numberOfLines={1} testID={`${testID}-value`}>
        {value}
      </Text>
      {note === null ? null : (
        <Text style={[styles.indicatorTileNote, noteColor === undefined ? null : { color: noteColor }]} numberOfLines={1} testID={`${testID}-note`}>
          {note}
        </Text>
      )}
    </View>
  );
}

/** DSF § 3 : tuiles durée et distance cumulées, mini-histogramme, ligne « cette semaine », barre réalisées / manquées / reste sur N. */
function Synthesis({ dashboard }: { readonly dashboard: ProgramDashboard }) {
  const { done, missed, total } = dashboard.counts;
  const rest = Math.max(0, total - done - missed);
  // Hermann, 28/12/2026 : « Distance cumulée : arrondir la distance à un chiffre après la virgule » — kilomètres au dixième (« 97,5 km ») ;
  // mètres inchangés (entiers). [Trois décimales en kilomètres — remplacé.]
  const distanceText = (value: number) => {
    const unit = readableUnit(value, "METRIC");
    const tenth = MICROMETRES_PER_UNIT.km / 10;
    return formatDistance(unit === "km" ? Math.round(value / tenth) * tenth : value, unit);
  };
  // Programme terminé (Hermann, 28/12/2026) : réalisées et manquées sur tout le programme, sans « N en fin de programme ».
  const legend = [
    plural(done, t.doneOne, t.doneMany),
    ...(missed > 0 ? [plural(missed, t.missedOne, t.missedMany)] : []),
    ...(dashboard.finished ? [] : [fillTemplate(t.endOfProgram, { count: String(total) })]),
  ];
  return (
    <Card testID="program-dashboard-synthesis">
      <View style={styles.tiles}>
        <Tile tile={dashboard.duration} label={t.durationLabel} format={formatDashboardDuration} finished={dashboard.finished} testID="program-dashboard-duration" />
        {dashboard.distance === null ? null : <Tile tile={dashboard.distance} label={t.distanceLabel} format={distanceText} finished={dashboard.finished} testID="program-dashboard-distance" />}
      </View>
      <View style={styles.bar} testID="program-dashboard-bar">
        {done > 0 ? <View style={[styles.barPart, { flex: done, backgroundColor: BLUE }]} testID="program-dashboard-bar-done" /> : null}
        {missed > 0 ? <View style={[styles.barPart, { flex: missed, backgroundColor: MISSED }]} testID="program-dashboard-bar-missed" /> : null}
        {rest > 0 ? <View style={[styles.barPart, { flex: rest, backgroundColor: PLANNED }]} testID="program-dashboard-bar-rest" /> : null}
      </View>
      <Text style={styles.legend} testID="program-dashboard-counts">
        {legend.map((part, index) => (
          <Text key={part} style={index === 1 && missed > 0 ? styles.missedText : null}>
            {index === 0 ? part : ` · ${part}`}
          </Text>
        ))}
      </Text>
    </Card>
  );
}

function Tile({
  tile,
  label,
  format,
  finished,
  testID,
}: {
  readonly tile: SynthesisTile;
  readonly label: string;
  readonly format: (value: number) => string;
  readonly finished: boolean;
  readonly testID: string;
}) {
  const max = Math.max(1, ...tile.weeks.map((week) => week.value));
  // [interprétation] DSF § 3 : « vert si ≥ 0, orange si en baisse » — l'orange étant réservé au manqué (FORBIDDEN de Hermann), une baisse
  // est en gris secondaire.
  const down = tile.variation !== null && tile.variation < 0;
  return (
    // Hermann, 28/12/2026 : mini-histogramme à droite de la valeur et de son libellé, aligné en haut ; « cette semaine » reste sous le
    // libellé. [Mini-histogramme sous le libellé — remplacé.]
    <View style={styles.tile} testID={testID}>
      <View style={styles.tileTexts}>
        <Text style={styles.tileValue} testID={`${testID}-value`}>
          {format(tile.total)}
        </Text>
        <Text style={styles.tileLabel}>{label}</Text>
        {/* Programme terminé (Hermann, 28/12/2026) : ni « cette semaine » ni variation — plus de semaine en cours ; aucune valeur estimée. */}
        {finished ? null : (
          <Text style={styles.week} testID={`${testID}-week`}>
            {fillTemplate(t.thisWeek, { value: format(tile.thisWeek) })}
            {tile.variation === null ? null : (
              <Text style={{ color: down ? TEXT_SECONDARY : GREEN }} testID={`${testID}-variation`}>
                {` ${fillTemplate(down ? t.variationDown : t.variationUp, { percent: String(Math.abs(tile.variation)) })}`}
              </Text>
            )}
          </Text>
        )}
      </View>
      <View style={[styles.mini, { gap: tile.weeks.length > 10 ? 1 : 2 }]} testID={`${testID}-mini`}>
        {tile.weeks.map((week) => (
          <View key={week.week} style={[styles.miniBar, { height: Math.max(2, (24 * week.value) / max), backgroundColor: week.current ? BLUE : BLUE_PALE }]} />
        ))}
      </View>
    </View>
  );
}

/**
 * DSF § 4 : cumul par catégorie et par zone. Hermann, 28/12/2026 (Figma « essai anneaux » `16084:30788`) : un anneau par colonne, secteurs
 * proportionnels aux séances réalisées (Séances) ou au temps réalisé (Durée) — une séance compte dans chacune de ses catégories et zones ;
 * valeur dans le secteur si elle tient ; légende à droite : nom et « (N) » orange des manquées, sans valeur ni pourcentage ; 4 lignes puis
 * « Autres ». « Agrandir » : la carte s'agrandit sur place pour ce graphique (toutes les valeurs, légende avec valeurs et manquées), pas de
 * modale. [Lignes « réalisées / prévues » à barres, « N autres › » — remplacé.]
 */
function Cumul({ dashboard, unit, onChangeUnit }: { readonly dashboard: ProgramDashboard; readonly unit: Unit; readonly onChangeUnit: (next: Unit) => void }) {
  const [expanded, setExpanded] = useState<"categories" | "zones" | null>(null);
  // Catégories : couleurs de la Répartition dans le temps ; zones : palette propre, attribuée dans l'ordre des lignes.
  const distribution = dashboard.distribution.CATEGORY.values;
  const categoryColor = (key: string, index: number) => {
    const at = distribution.findIndex((value) => value.key === key);
    if (at < 0) return SERIES[(distribution.length + index) % SERIES.length]!;
    return distribution[at]!.color ?? SERIES[at % SERIES.length]!;
  };
  const zoneColor = (_key: string, index: number) => ZONE_SERIES[index % ZONE_SERIES.length]!;
  const column = (id: "categories" | "zones") => (
    <CumulColumn
      key={id}
      title={id === "categories" ? t.byCategory : t.byZone}
      lines={id === "categories" ? dashboard.cumul.categories : dashboard.cumul.zones}
      colorOf={id === "categories" ? categoryColor : zoneColor}
      unit={unit}
      expanded={expanded === id}
      onToggle={() => setExpanded(expanded === id ? null : id)}
      testID={`program-dashboard-cumul-${id}`}
    />
  );
  return (
    <Card testID="program-dashboard-cumul">
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{t.cumulTitle}</Text>
        <UnitControl unit={unit} onChange={onChangeUnit} testID="program-dashboard-cumul-unit" />
      </View>
      <FadeOnKeyChange contentKey={expanded ?? "both"}>
        {expanded === null ? (
          <View style={styles.cumulColumns}>
            {column("categories")}
            <View style={styles.cumulSeparator} />
            {column("zones")}
          </View>
        ) : (
          column(expanded)
        )}
      </FadeOnKeyChange>
    </Card>
  );
}

type RingItem = { readonly key: string; readonly name: string; readonly value: number; readonly missed: number; readonly color: string };

/** Durée courte d'un secteur : « 4h10 », « 4h », « 45min ». */
function shortDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return fillTemplate(t.shortMinutes, { count: String(minutes) });
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? fillTemplate(t.shortHours, { hours: String(hours) }) : fillTemplate(t.shortHoursMinutes, { hours: String(hours), minutes: String(rest).padStart(2, "0") });
}

function CumulColumn({
  title,
  lines,
  colorOf,
  unit,
  expanded,
  onToggle,
  testID,
}: {
  readonly title: string;
  readonly lines: readonly CumulLine[];
  readonly colorOf: (key: string, index: number) => string;
  readonly unit: Unit;
  readonly expanded: boolean;
  readonly onToggle: () => void;
  readonly testID: string;
}) {
  const sessions = unit === "SESSIONS";
  const all: RingItem[] = lines
    .map((line, index) => ({ key: line.key, name: line.name, value: sessions ? line.done : line.seconds, missed: line.missed, color: colorOf(line.key, index) }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name, "fr"));
  // 4 lignes puis « Autres » (regroupe le reste, manquées comprises) ; agrandi : toutes les lignes.
  const items: RingItem[] =
    expanded || all.length <= CUMUL_LINES
      ? all
      : [
          ...all.slice(0, CUMUL_LINES),
          {
            key: "others",
            name: t.cumulOthers,
            value: all.slice(CUMUL_LINES).reduce((sum, item) => sum + item.value, 0),
            missed: all.slice(CUMUL_LINES).reduce((sum, item) => sum + item.missed, 0),
            color: OTHERS_COLOR,
          },
        ];
  const valueText = (value: number) => (sessions ? String(value) : shortDuration(value));
  return (
    <View style={styles.cumulColumn} testID={testID}>
      <View style={styles.columnHeader}>
        <Text style={styles.columnTitle}>{title}</Text>
        <Pressable
          onPress={onToggle}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={expanded ? t.collapse : t.expand}
          testID={`${testID}-${expanded ? "collapse" : "expand"}`}
        >
          <Svg width={12} height={12} viewBox="0 0 12 12">
            <Path
              d={expanded ? "M7 1v4h4M7 5l4-4M5 11V7H1M5 7l-4 4" : "M7 1h4v4M11 1L7 5M5 11H1V7M1 11l4-4"}
              stroke={TEXT_SECONDARY}
              strokeWidth={1.3}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </Svg>
        </Pressable>
      </View>
      <View style={styles.ringRow}>
        <CumulRing items={items} size={expanded ? RING_SIZE_EXPANDED : RING_SIZE} label={valueText} testID={`${testID}-ring`} />
        <View style={styles.ringLegend}>
          {items.map((item) => (
            <View key={item.key} style={styles.ringLegendItem} testID={`${testID}-${item.key}`}>
              <View style={[styles.ringDot, { backgroundColor: item.color }]} />
              <Text style={styles.ringLegendText} numberOfLines={1}>
                {item.name}
                {expanded ? (
                  <Text style={styles.ringLegendValue} testID={`${testID}-${item.key}-value`}>
                    {` · ${sessions ? String(item.value) : formatDashboardDuration(item.value)}`}
                  </Text>
                ) : null}
                {item.missed > 0 ? (
                  <Text style={styles.ringMissed} testID={`${testID}-${item.key}-missed`}>
                    {` ${fillTemplate(t.missedCount, { count: String(item.missed) })}`}
                  </Text>
                ) : null}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

/** Point de l'anneau : angle en radians depuis le haut, sens horaire. */
function ringPoint(center: number, radius: number, angle: number): string {
  return `${(center + radius * Math.sin(angle)).toFixed(2)} ${(center - radius * Math.cos(angle)).toFixed(2)}`;
}

/** Anneau : trou central de 30 % du diamètre, sans texte au centre ; valeur blanche 9 Semi Bold dans le secteur, omise si elle ne tient pas. */
function CumulRing({ items, size, label, testID }: { readonly items: readonly RingItem[]; readonly size: number; readonly label: (value: number) => string; readonly testID: string }) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const center = size / 2;
  const outer = size / 2;
  const inner = (size * RING_HOLE) / 2;
  const middle = (outer + inner) / 2;
  const thickness = outer - inner;
  const sectors = items
    .filter((item) => item.value > 0)
    .reduce<{ item: RingItem; from: number; to: number; sweep: number }[]>((list, item) => {
      const from = list.length === 0 ? 0 : list[list.length - 1]!.to;
      const sweep = (item.value / total) * Math.PI * 2;
      return [...list, { item, from, to: from + sweep, sweep }];
    }, []);
  return (
    <Svg width={size} height={size} testID={testID}>
      {total === 0 ? <Circle cx={center} cy={center} r={middle} stroke={PLANNED} strokeWidth={thickness} fill="none" /> : null}
      {sectors.map(({ item, from, to, sweep }) =>
        sectors.length === 1 ? (
          <Circle key={item.key} cx={center} cy={center} r={middle} stroke={item.color} strokeWidth={thickness} fill="none" testID={`${testID}-${item.key}`} />
        ) : (
          <Path
            key={item.key}
            d={`M${ringPoint(center, outer, from)}A${outer} ${outer} 0 ${sweep > Math.PI ? 1 : 0} 1 ${ringPoint(center, outer, to)}L${ringPoint(center, inner, to)}A${inner} ${inner} 0 ${sweep > Math.PI ? 1 : 0} 0 ${ringPoint(center, inner, from)}Z`}
            fill={item.color}
            stroke="#FFFFFF"
            strokeWidth={1}
            testID={`${testID}-${item.key}`}
          />
        ),
      )}
      {sectors.map(({ item, from, sweep }) => {
        const text = label(item.value);
        // Tient si la largeur estimée (9 Semi Bold ≈ 5,4 pt par caractère) entre dans l'arc médian et l'épaisseur de l'anneau.
        const fits = thickness >= 11 && (sectors.length === 1 || sweep * middle >= text.length * 5.4 + 4);
        if (!fits) return null;
        const mid = sectors.length === 1 ? 0 : from + sweep / 2;
        return (
          <SvgText
            key={`label-${item.key}`}
            x={center + middle * Math.sin(mid)}
            y={center - middle * Math.cos(mid) + 3}
            fontSize={9}
            fontWeight="600"
            fontFamily="Inter_600SemiBold"
            fill="#FFFFFF"
            textAnchor="middle"
            testID={`${testID}-${item.key}-label`}
          >
            {text}
          </SvgText>
        );
      })}
    </Svg>
  );
}

function Missed({
  missed,
  projections,
  finished,
  onReplan,
}: {
  readonly missed: readonly MissedSession[];
  readonly projections: ReadonlyMap<string, SessionCatalogueProjection>;
  /**
   * Programme terminé (Hermann, 28/12/2026) : liste conservée, en lecture — sans « Replanifier » (aucun créneau rattrapable) ; date du
   * créneau manqué à la place de « N jours de retard », qui croîtrait sans fin.
   */
  readonly finished: boolean;
  readonly onReplan: (item: MissedSession) => void;
}) {
  const [open, setOpenState] = useState(lastMissedOpen);
  const setOpen = (next: boolean) => {
    lastMissedOpen = next;
    setOpenState(next);
  };
  return (
    <Card testID="program-dashboard-missed">
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.cardHeader} testID="program-dashboard-missed-toggle">
        <Text style={styles.cardTitle}>{plural(missed.length, t.missedTitleOne, t.missedTitleMany)}</Text>
        <KodjoIcon name={open ? "control-chevron-up" : "control-chevron-down"} tintColor={TEXT_SECONDARY} />
      </Pressable>
      {open
        ? missed.map((item, index) => (
            // D-721 : une ligne par séance, sans cadre, séparées par un filet.
            <View key={`${item.routineId}|${item.occurrenceKey}|${item.sessionId}`} style={[styles.missedRow, index > 0 ? styles.missedSeparator : null]} testID={`program-dashboard-missed-${item.routineId}-${item.occurrenceKey}-${item.sessionId}`}>
              <MissedPhoto projection={projections.get(item.sessionId)} testID={`program-dashboard-missed-photo-${item.sessionId}`} />
              <View style={styles.missedTexts}>
                <Text style={styles.missedName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.missedNote} numberOfLines={1}>
                  <Text style={styles.missedText}>{finished ? formatDayMonth(item.date) : plural(item.lateDays, t.lateOne, t.lateMany)}</Text>
                  {item.durationSeconds === null ? "" : ` · ${formatDashboardDuration(item.durationSeconds)}`}
                </Text>
              </View>
              {finished ? null : (
                <Pressable onPress={() => onReplan(item)} accessibilityRole="button" hitSlop={8} testID={`program-dashboard-replan-${item.sessionId}`}>
                  <Text style={styles.replan}>{t.replan}</Text>
                </Pressable>
              )}
            </View>
          ))
        : null}
    </Card>
  );
}

function MissedPhoto({ projection, testID }: { readonly projection: SessionCatalogueProjection | undefined; readonly testID: string }) {
  const resolveUri = useMediaUriResolver();
  const box = { width: 40, height: 40 };
  const photo = projection?.mosaic[0];
  return (
    <View style={[box, styles.photo]}>
      {photo === undefined ? null : (
        <MediaPreview uri={resolveUri(photo.uri)} isVideo={photo.isVideo} imageStyle={box} fallbackStyle={box} crop={{ box, view: photo.view }} imageTestID={testID} fallbackTestID={`${testID}-fallback`} />
      )}
    </View>
  );
}

/** Colonnes communes de l'Évolution et de la Répartition (DSF § 7 : colonnes alignées). */
function columns(width: number, weeks: number) {
  const step = width / Math.max(1, weeks);
  return { step, center: (index: number) => step * index + step / 2 };
}

/**
 * Bandes de phase — Hermann, 28/12/2026 (second retour du jour, DSF § 6 et § 7) : teintes neutres de Figma — bandes `#F9FAFC`, phase en
 * cours `#F0F2FA` ; noms de phase en `#566173`, Semi Bold pour la phase en cours. Tracés et barres dessinés par-dessus. [Couleur de la
 * phase dans le programme (`ProgramSummaryPhase.color`) et texte `phaseTextColor` — remplacé.]
 */
type ChartBand = DashboardBand & { readonly shortName?: string };

/**
 * Hermann, 28/12/2026 : « Dans un programme en cycle, sur les graphes on doit voir la séparation entre les cycles plutôt qu'entre charge
 * et alléger (il n'y a pas la place) » — une bande par cycle (charge puis allègement, D-711), nommée « Cycle n », « Cn » quand la place
 * manque ; en cours si l'une de ses phases l'est. Programme sans cycles : bandes de phase inchangées. Le calcul (`dashboard.bands`, pastille
 * « Phase i/n ») n'est pas modifié.
 */
export function chartBandsOf(bands: readonly DashboardBand[], roles: readonly ("LOAD" | "DELOAD" | undefined)[]): readonly ChartBand[] {
  if (!roles.some((role) => role !== undefined)) return bands;
  const cycles: { from: number; to: number; current: boolean; deload: boolean }[] = [];
  bands.forEach((band, index) => {
    const role = roles[index];
    const last = cycles[cycles.length - 1];
    if (last === undefined || role !== "DELOAD" || last.deload) cycles.push({ from: band.from, to: band.to, current: band.current, deload: role === "DELOAD" });
    else Object.assign(last, { to: band.to, current: last.current || band.current, deload: true });
  });
  return cycles.map((cycle, index) => ({
    name: fillTemplate(t.cycleBand, { n: String(index + 1) }),
    shortName: fillTemplate(t.cycleBandShort, { n: String(index + 1) }),
    from: cycle.from,
    to: cycle.to,
    current: cycle.current,
  }));
}

function PhaseBands({ bands, weeks, width }: { readonly bands: readonly ChartBand[]; readonly weeks: number; readonly width: number }) {
  const { step } = columns(width, weeks);
  // Nom long s'il tient dans la bande (9 pt ≈ 5 pt par caractère), sinon le nom court ; ni l'un ni l'autre : aucun libellé.
  const labelOf = (band: ChartBand) => {
    const room = (band.to - band.from) * step - 6;
    if (band.name.length * 5 <= room || band.shortName === undefined) return band.name;
    return band.shortName.length * 5 <= room ? band.shortName : "";
  };
  return (
    <>
      {bands.map((band, index) => (
        <Rect
          key={`${band.name}-${band.from}`}
          x={band.from * step}
          y={0}
          width={Math.max(0, (band.to - band.from) * step)}
          height={CHART_HEIGHT}
          fill={index % 2 === 0 ? BAND : BAND_ALT}
          testID={`program-dashboard-band-${index}`}
        />
      ))}
      {bands.map((band) => {
        const label = labelOf(band);
        return label === "" ? null : (
          <SvgText key={`label-${band.name}-${band.from}`} x={band.from * step + 3} y={10} fontSize={9} fill={TEXT_SECONDARY} fontWeight={band.current ? "600" : "400"}>
            {label}
          </SvgText>
        );
      })}
    </>
  );
}

/** DSF § 6 : avancement (réalisé et prévu cumulés en % de N) ou temps cumulé ; repère de la semaine en cours ; bandes de phase. */
function Evolution({ dashboard, bands, unit, width, onChangeUnit }: { readonly dashboard: ProgramDashboard; readonly bands: readonly ChartBand[]; readonly unit: Unit; readonly width: number; readonly onChangeUnit: (next: Unit) => void }) {
  const plot = width - Y_AXIS_WIDTH;
  const { center } = columns(plot, dashboard.totalWeeks);
  const y = (ratio: number) => plotY(ratio);
  const sessions = unit === "SESSIONS";
  const seconds = dashboard.evolution.cumulatedSeconds;
  // Axe y : 0 à 100 % (Séances) ; durée cumulée arrondie au pas supérieur (Durée) — le tracé se rapporte au maximum de l'axe.
  const axis = sessions ? dashboardAxis(100, 100, PERCENT_AXIS_STEPS) : dashboardAxis(Math.max(0, ...seconds), MIN_AXIS_SECONDS, DURATION_AXIS_STEPS);
  // Libellés courts : « 50% » (format Figma) ; « 0 », « 1 h », « 30 min ».
  const axisLabel = (value: number) => (sessions ? fillTemplate(t.percentAxis, { value: String(value) }) : value === 0 ? String(value) : formatDashboardDuration(value));
  const done = sessions ? dashboard.evolution.donePercent.map((value) => value / 100) : seconds.map((value) => value / axis.max);
  const points = (values: readonly number[]) => values.map((value, index) => `${center(index)},${y(value)}`).join(" ");
  const title = sessions
    ? fillTemplate(t.progress, { done: String(dashboard.counts.done), total: String(dashboard.counts.total) })
    : fillTemplate(t.cumulatedTime, { value: formatDashboardDuration(seconds.at(-1) ?? 0) });
  return (
    <Card testID="program-dashboard-evolution">
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{t.evolutionTitle}</Text>
        <UnitControl unit={unit} onChange={onChangeUnit} testID="program-dashboard-evolution-unit" />
      </View>
      <View style={styles.evolutionTitleRow}>
        <Text style={styles.evolutionTitle} testID="program-dashboard-evolution-title">
          {title}
        </Text>
        {sessions && dashboard.evolution.gap !== null ? (
          // [interprétation] DSF § 6 : écart « −N séances » en orange — mais il compte aussi les séances encore rattrapables, qui ne sont pas
          // manquées ; l'orange étant réservé au manqué (FORBIDDEN de Hermann, 27-28/12/2026), l'écart est en gris secondaire.
          <Text style={styles.evolutionGap} testID="program-dashboard-evolution-gap">
            {plural(dashboard.evolution.gap, t.gapOne, t.gapMany)}
          </Text>
        ) : null}
      </View>
      <View style={styles.chartRow}>
      <YAxis axis={axis} label={axisLabel} testID="program-dashboard-evolution-y" />
      <Svg width={plot} height={CHART_HEIGHT} testID="program-dashboard-evolution-chart">
        <PhaseBands bands={bands} weeks={dashboard.totalWeeks} width={plot} />
        <AxisGrid axis={axis} width={plot} testID="program-dashboard-evolution-grid" />
        {/* Programme terminé (Hermann, 28/12/2026) : plus de semaine en cours, pas de repère. */}
        {dashboard.currentWeek > 0 && !dashboard.finished ? (
          <Line x1={center(dashboard.currentWeek - 1)} y1={14} x2={center(dashboard.currentWeek - 1)} y2={CHART_HEIGHT} stroke={GRID} strokeWidth={1} testID="program-dashboard-evolution-now" />
        ) : null}
        {sessions ? (
          <Polyline points={points(dashboard.evolution.plannedPercent.map((value) => value / 100))} fill="none" stroke={TEXT_SECONDARY} strokeWidth={1.5} strokeDasharray="4 3" testID="program-dashboard-evolution-planned" />
        ) : null}
        {done.length > 0 ? <Polyline points={points(done)} fill="none" stroke={BLUE} strokeWidth={2} testID="program-dashboard-evolution-done" /> : null}
      </Svg>
      </View>
      <WeekAxis weeks={dashboard.totalWeeks} width={plot} />
    </Card>
  );
}

/** Ordonnée d'une valeur rapportée au maximum de l'axe (0 : ligne de base ; 1 : haut de la zone de tracé). */
function plotY(ratio: number): number {
  return CHART_HEIGHT - Math.max(0, Math.min(1, ratio)) * (CHART_HEIGHT - PLOT_TOP);
}

/** Libellés des graduations, à gauche du tracé, centrés sur leur filet (style `axisText`). */
function YAxis({ axis, label, testID }: { readonly axis: DashboardAxis; readonly label: (value: number) => string; readonly testID: string }) {
  return (
    <View style={styles.yAxis} testID={testID}>
      {axis.ticks.map((value, index) => (
        <Text key={value} style={[styles.axisText, styles.yAxisText, { top: plotY(value / axis.max) - Y_LABEL_LINE_HEIGHT / 2 }]} numberOfLines={1} testID={`${testID}-${index}`}>
          {label(value)}
        </Text>
      ))}
    </View>
  );
}

/** Filets horizontaux discrets des graduations (`GRID`) ; celui de 0 est la ligne de base. */
function AxisGrid({ axis, width, testID }: { readonly axis: DashboardAxis; readonly width: number; readonly testID: string }) {
  return (
    <>
      {axis.ticks.map((value, index) => {
        const y = value === 0 ? CHART_HEIGHT - 0.5 : plotY(value / axis.max) + 0.5;
        return <Line key={value} x1={0} y1={y} x2={width} y2={y} stroke={GRID} strokeWidth={1} testID={`${testID}-${index}`} />;
      })}
    </>
  );
}

function WeekAxis({ weeks, width }: { readonly weeks: number; readonly width: number }) {
  const { step } = columns(width, weeks);
  // Libellés espacés pour rester lisibles (1 sur n au-delà de 12 semaines).
  const every = Math.max(1, Math.ceil(weeks / 12));
  return (
    <View style={[styles.axis, { width, marginLeft: Y_AXIS_WIDTH }]}>
      {Array.from({ length: weeks }, (_, index) => (
        <Text key={index} style={[styles.axisText, { width: step }]}>
          {index % every === 0 ? fillTemplate(t.weekAxis, { week: String(index + 1) }) : ""}
        </Text>
      ))}
    </View>
  );
}

/** Hermann, 28/12/2026 : « Retire l'option Spécialité du graphique répartition dans le temps » — Catégories et Zones seules. */
const DIMENSIONS: readonly DashboardDimension[] = ["CATEGORY", "ZONE"];

/** DSF § 7 : réalisé par semaine, empilé par valeur de la dimension (catégories, zones ou spécialités), sans les manquées. */
function Distribution({ dashboard, bands, unit, width, onChangeUnit }: { readonly dashboard: ProgramDashboard; readonly bands: readonly ChartBand[]; readonly unit: Unit; readonly width: number; readonly onChangeUnit: (next: Unit) => void }) {
  const [dimension, setDimension] = useState<DashboardDimension>("CATEGORY");
  const series = dashboard.distribution[dimension];
  const sessions = unit === "SESSIONS";
  const valueOf = (cell: { readonly sessions: number; readonly seconds: number } | undefined) => (cell === undefined ? 0 : sessions ? cell.sessions : cell.seconds / 60);
  const totals = series.weeks.map((week) => [...week.values()].reduce((sum, cell) => sum + valueOf(cell), 0));
  // Axe y (Hermann, 28/12/2026) : DSF § 7, « Axe vertical en nombres seuls ; unité dans la mention sous le graphique » — séances, ou
  // minutes, par semaine ; barres rapportées au maximum de l'axe (arrondi au pas supérieur). [Maximum brut des semaines — remplacé.]
  const axis = dashboardAxis(Math.max(0, ...totals), sessions ? MIN_AXIS_SESSIONS : MIN_AXIS_MINUTES, COUNT_AXIS_STEPS);
  const plot = width - Y_AXIS_WIDTH;
  const { step } = columns(plot, dashboard.totalWeeks);
  const colorOf = (index: number, color: string | undefined) => (dimension === "CATEGORY" && color !== undefined ? color : SERIES[index % SERIES.length]!);
  const barWidth = Math.max(2, Math.min(18, step * 0.6));
  return (
    <Card testID="program-dashboard-distribution">
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{t.distributionTitle}</Text>
        <UnitControl unit={unit} onChange={onChangeUnit} testID="program-dashboard-distribution-unit" />
      </View>
      {/* Hermann, 28/12/2026 : « On change de format de ces contrôles segmentés : pas de cadre coloré ; l'option active en gras et bleu,
          les autres en noir regular ; les options séparées par une barre verticale » — variante `text`, sous le titre. [Variante `inline`
          (32 de haut, 13/16, sélection Semi Bold) — remplacé ; contrôle segmenté standard 16/20 Semi Bold — remplacé.] */}
      <View style={styles.dimensionRow}>
      <SegmentedControl
        variant="text"
        options={[
          { value: "CATEGORY", label: t.dimensionCategories },
          { value: "ZONE", label: t.dimensionZones },
        ]}
        value={dimension}
        onChange={(next: DashboardDimension) => {
          if (DIMENSIONS.includes(next)) setDimension(next);
        }}
        testID="program-dashboard-distribution-dimension"
      />
      </View>
      <View style={[styles.chartRow, styles.distributionChart]}>
      <YAxis axis={axis} label={String} testID="program-dashboard-distribution-y" />
      <Svg width={plot} height={CHART_HEIGHT} testID="program-dashboard-distribution-chart">
        <PhaseBands bands={bands} weeks={dashboard.totalWeeks} width={plot} />
        <AxisGrid axis={axis} width={plot} testID="program-dashboard-distribution-grid" />
        {series.weeks.map((week, weekIndex) => {
          let top = CHART_HEIGHT;
          return series.values.map((value, valueIndex) => {
            const amount = valueOf(week.get(value.key));
            if (amount <= 0) return null;
            const h = (amount / axis.max) * (CHART_HEIGHT - PLOT_TOP);
            top -= h;
            return <Rect key={`${weekIndex}-${value.key}`} x={step * weekIndex + (step - barWidth) / 2} y={top} width={barWidth} height={h} fill={colorOf(valueIndex, value.color)} />;
          });
        })}
      </Svg>
      </View>
      <WeekAxis weeks={dashboard.totalWeeks} width={plot} />
      <Text style={styles.note} testID="program-dashboard-distribution-note">
        {sessions ? t.noteSessions[dimension] : t.noteMinutes[dimension]}
      </Text>
      <View style={styles.legendRow}>
        {series.values.map((value, index) => (
          <View key={value.key} style={styles.legendItem} testID={`program-dashboard-distribution-legend-${value.key}`}>
            <View style={[styles.legendDot, { backgroundColor: colorOf(index, value.color) }]} />
            {/* Hermann, 28/12/2026 : légende avec les noms seuls, sans totaux. [« nom · total » — remplacé.] */}
            <Text style={styles.legendText}>{value.name}</Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: GRADIENT_BOTTOM },
  content: { alignItems: "center", paddingTop: 0 },
  body: { flex: 1 },
  fixedTop: { alignSelf: "center", gap: 12, paddingTop: 4, paddingBottom: 12 },
  column: { gap: 12 },
  programLine: { gap: 6 },
  programMenu: { alignSelf: "flex-start" },
  programTrigger: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 28 },
  // Hermann, 28/12/2026 : nom « à la même taille que le nom d'une séance dans l'écran de composition » (`type.screenTitle`, Semi Bold
  // 20/24, `CompositionContextHeader`). [Semi Bold 13 — remplacé.]
  programName: { ...type.screenTitle, color: TEXT, flexShrink: 1 },
  pill: { alignSelf: "flex-start", backgroundColor: PILL, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  // Hermann, 28/12/2026 : « agrandir la taille de la ligne du dessous au format sous titre de la zone de contexte » (`type.contextLine`,
  // Regular 14/17). [Semi Bold 10 — remplacé.]
  pillText: { ...type.contextLine, color: PILL_TEXT },
  card: {
    backgroundColor: "#FFFFFF",
    borderColor: CARD_BORDER,
    borderWidth: 1,
    borderRadius: 9,
    padding: 12,
    gap: 10,
    shadowColor: "#001433",
    shadowOpacity: 0.05,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 28 },
  cardTitle: { ...semiBold, fontSize: 11, color: TEXT_SECONDARY, letterSpacing: 0.3 },
  tiles: { flexDirection: "row", gap: 12 },
  tile: { flex: 1, flexDirection: "row", alignItems: "flex-start", gap: 8 },
  tileTexts: { flexShrink: 0, gap: 2 },
  tileValue: { ...semiBold, fontSize: 16, color: TEXT },
  tileLabel: { ...medium, fontSize: 10, color: TEXT_SECONDARY },
  mini: { flex: 1, flexDirection: "row", alignItems: "flex-end", height: 26, marginTop: 2 },
  miniBar: { flex: 1, borderRadius: 1 },
  week: { ...medium, fontSize: 10, color: TEXT_SECONDARY },
  bar: { flexDirection: "row", height: 6, borderRadius: 3, overflow: "hidden", backgroundColor: PLANNED },
  barPart: { height: 6 },
  legend: { ...medium, fontSize: 11, color: TEXT_SECONDARY },
  missedText: { color: MISSED },
  cumulColumns: { flexDirection: "row", gap: 16 },
  cumulColumn: { flex: 1, gap: 8 },
  cumulSeparator: { width: StyleSheet.hairlineWidth, backgroundColor: GRID },
  columnHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  columnTitle: { ...semiBold, fontSize: 11, color: TEXT },
  ringRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  ringLegend: { flex: 1, gap: 3 },
  ringLegendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  ringDot: { width: 5, height: 5, borderRadius: 2.5 },
  ringLegendText: { ...medium, fontSize: 9, color: TEXT, flexShrink: 1 },
  ringLegendValue: { ...semiBold },
  ringMissed: { ...medium, color: MISSED },
  missedRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  missedSeparator: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: GRID, paddingTop: 10 },
  photo: { borderRadius: 8, overflow: "hidden", backgroundColor: PLANNED },
  missedTexts: { flex: 1, gap: 2 },
  missedName: { ...semiBold, fontSize: 13, color: TEXT },
  missedNote: { ...medium, fontSize: 11, color: TEXT_SECONDARY },
  replan: { ...semiBold, fontSize: 13, color: BLUE },
  evolutionTitleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  evolutionTitle: { ...semiBold, fontSize: 13, color: TEXT },
  evolutionGap: { ...semiBold, fontSize: 11, color: TEXT_SECONDARY },
  axis: { flexDirection: "row" },
  axisText: { ...medium, fontSize: 9, color: TEXT_SECONDARY, textAlign: "center" },
  chartRow: { flexDirection: "row" },
  yAxis: { width: Y_AXIS_WIDTH, height: CHART_HEIGHT },
  yAxisText: { position: "absolute", left: 0, right: 4, textAlign: "right", lineHeight: Y_LABEL_LINE_HEIGHT },
  dimensionRow: { flexDirection: "row" },
  indicatorTiles: { flexDirection: "row", gap: 6 },
  // Figma : 4 tuiles de 90 espacées de 6 (378) ; largeur partagée (trois tuiles sans la Douleur). [width: 90 — remplacé le 28/12/2026.]
  indicatorTile: { flex: 1, minWidth: 0, minHeight: 62, borderRadius: 7, paddingHorizontal: 6.5, paddingVertical: 4.5, gap: 1, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: CARD_BORDER },
  indicatorTileSelected: { backgroundColor: TILE_SELECTED, borderColor: PILL_TEXT, borderWidth: 1.5 },
  // Figma `16019:30583` : libellé gris des tuiles non sélectionnées ; bleu pour la tuile sélectionnée (`16019:30576`).
  indicatorTileLabel: { ...semiBold, fontSize: 10, color: TEXT_SECONDARY },
  indicatorTileLabelSelected: { color: PILL_TEXT },
  indicatorTileValue: { ...semiBold, fontSize: 16, color: TEXT },
  indicatorTileNote: { ...medium, fontSize: 10, color: TEXT_SECONDARY },
  distributionChart: { marginTop: 4 },
  note: { ...medium, fontSize: 10, color: TEXT_SECONDARY },
  legendRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { ...medium, fontSize: 10, color: TEXT },
});
