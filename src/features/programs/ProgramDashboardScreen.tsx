import { Button as SwiftUIButton, Host, Menu, Section, Text as SwiftUIText } from "@expo/ui/swift-ui";
import { accessibilityLabel as swiftUIAccessibilityLabel, contentShape as swiftUIContentShape, frame as swiftUIFrame, shapes as swiftUIShapes } from "@expo/ui/swift-ui/modifiers";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from "react-native";
import Animated from "react-native-reanimated";
import Svg, { Circle, Line, Path, Polyline, Rect, Text as SvgText } from "react-native-svg";

import { formatDistance, MICROMETRES_PER_UNIT, readableUnit } from "@/domain/activities/distance";
import { formatLocalDate, type Weekday } from "@/domain/planning/Routine";
import { NO_MOVEMENT_DIMENSIONS, type MovementDimensionData } from "@/features/activities/movementCatalogueView";
import { readMovementDimensionData } from "@/features/catalogue/useMovementDimensions";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { executionParams } from "@/features/execution/executionChain";
import { catalogueCompositionParams } from "@/features/sessions/compositionRoutePresentation";
import { useSessionCatalogue } from "@/features/sessions/useSessionCatalogue";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { strings } from "@/shared/i18n";
import { decimalSeparator } from "@/shared/i18n/format";
import { Fade, FADE_EXITING, FadeOnKeyChange, FadeView } from "@/shared/ui/Fade";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { navigationBarTotalHeight } from "@/shared/ui/navigationLayout";
import { FixedHeader } from "@/shared/ui/ScreenShell";
import { SegmentedControl } from "@/shared/ui/SegmentedControl";
import { SheetGradient } from "@/shared/ui/SheetGradient";
import { colors, type } from "@/shared/ui/tokens";

import {
  ADHERENCE_DECLINE_WEEKS,
  ADHERENCE_LOW_PERCENT,
  adherenceTile,
  adherenceVerdict,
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
  type DashboardBand,
  type DashboardDimension,
  type AdherenceRoutine,
  type AdherenceVerdict,
  type DashboardSession,
  missedSlotKey,
  type MissedSession,
  type ProgramAdherence,
  type ProgramDashboard,
  type RoutineProgress,
  type SynthesisTile,
  type TimelineStatus,
  untreatedMissedCount,
} from "./programDashboard";
import { rememberProgramDashboard } from "./lastProgramDashboard";
import { ProgramCompletesView, type CompletesActionRequest } from "./ProgramCompletesView";
import { computeCompletions } from "./programCompletions";
import { completionSessionsOf, programRealizedExecutions } from "./programCompletionsData";
import { formatWeekdayDayMonth, visiblePrograms } from "./programPresentation";
import type { ProgramCompletionReads, ProgramDashboardReads, ProgramSummary } from "./ProgramService";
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
/**
 * Hermann, 29/12/2026 (DSF § 9) : « Textes en orange sur tout le tableau de bord (taux faibles, « (N) », « N jours de retard »,
 * « manquées ») : orange foncé #B45309 ; les barres gardent l'orange actuel. » [Textes en `MISSED` — remplacé.]
 */
const MISSED_TEXT = colors.missedText;
/** Écran Adhérence (Figma `16187:30749`) : à venir ou encore rattrapable, trait des jours sans séance, mentions. */
const PENDING = "#D6DBE5";
const NOTE_TEXT = "#949EAD";
const DAY_CELL = "#F3F4F8";
const PLANNED = "#E9EBF1";
const TEXT = "#172031";
const TEXT_SECONDARY = "#566173";
const GREEN = "#087751";
/** Libellés des niveaux du ressenti, ceux de l'écran de fin de séance (D-579). */
const feelingLabels = strings.execution.endSession.feelings;
const CARD_BORDER = "#DCDFE6";
/** Filet entre créneaux manqués et avant « N routines terminées » (Figma `16510:31453`, `16510:31472`). */
const FILET = "#EEF0F4";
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
/**
 * Cumul à ce jour : un seul anneau (Hermann, 28/12/2026, corrections consolidées ; DSF § 4 ; Figma « essai anneaux ») — 110 pt, trou de
 * 30 % du diamètre, 6 lignes de légende puis « Autres ». [Un anneau de 60 par colonne, 4 lignes, Agrandir / Réduire — remplacé.]
 */
const CUMUL_LINES = 6;
const RING_SIZE = 110;
const RING_HOLE = 0.3;
const RING_LABEL_SIZE = 11;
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
/**
 * Contenu défilant affiché sous les tuiles (D-728) : écran Programme ou écran Adhérence. Hermann, 31/12/2026 (D-729) : « Un appui sur la
 * tuile Complètes la sélectionne et affiche l'écran Complètes dans le même écran, comme Adhérence. En-tête et tuiles restent figés. »
 */
type DashboardView = "PROGRAM" | "ADHERENCE" | "COMPLETES";

// DSF § 8 : unité commune (Séances par défaut, puis dernier choix), gardée pour la session de l'application. [interprétation : pas de
// persistance entre deux lancements] [Carte des manquées repliée puis dernier état choisi (`lastMissedOpen`) — carte retirée le 01/01/2027.]
let lastUnit: Unit = "SESSIONS";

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
  // Hermann, 29/12/2026 (D-728) : « Un appui sur Adhérence la sélectionne […] et remplace le contenu défilant par l'écran Adhérence, dans
  // le même écran ; ligne du programme et tuiles restent figées. Un appui sur Programme revient au contenu actuel. »
  const [view, setView] = useState<DashboardView>("PROGRAM");
  // « Ignorer » (Hermann, 29/12/2026, D-721) : retirée de la liste aussitôt, enregistrée en arrière-plan.
  const [ignoredNow, setIgnoredNow] = useState<ReadonlySet<string>>(new Set());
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
  const missedShown = dashboard === null ? [] : dashboard.missed.filter((item) => !ignoredNow.has(missedSlotKey(item)));
  // Hermann, 01/01/2027 : séances manquées traitées dans la carte Par routine de l'écran Adhérence. [Carte « N SÉANCES MANQUÉES » de
  // l'écran Programme — remplacé.] Comportements D-721 inchangés.
  const onReplan = (item: MissedSession) =>
    // D-721 / DSF § 5 : Planifier pré-rempli (séance, programme, sans répétition), séance liée au créneau manqué. Hermann, 01/01/2027 :
    // créneau déjà replanifié (séance non réalisée, même à son tour manquée) — « Modifier » / « Replanifier » ouvre la fenêtre Planifier de
    // la routine d'origine (cadre « Séances replanifiées ») ; plus de doublon.
    item.replacement !== null
      ? router.push({ pathname: "/planning", params: { routineId: item.routineId } })
      : router.push({ pathname: "/planning", params: { sessionId: item.sessionId, programId, replaces: missedSlotKey(item) } });
  const onIgnore = (item: MissedSession) => {
    setIgnoredNow((current) => new Set([...current, missedSlotKey(item)]));
    service
      .ignoreMissedSession({ routineId: item.routineId, occurrenceKey: item.occurrenceKey, sessionId: item.sessionId })
      .catch((error: unknown) => console.error("La séance manquée n'a pas pu être ignorée.", error));
  };
  // Hermann, 01/01/2027 : « « Faire maintenant » lance la séance. Elle est enregistrée comme séance replanifiée aujourd'hui, liée au
  // créneau (replacesSlot) ; une fois réalisée, elle compte à la place du créneau manqué. » Lancement rattaché à son créneau, comme
  // « Démarrer » dans l'Agenda ; la ligne disparaît au retour, une fois la séance réalisée (relecture au retour sur l'écran).
  const onDoNow = (item: MissedSession) => {
    service
      .replanMissedNow({
        slot: { routineId: item.routineId, occurrenceKey: item.occurrenceKey, sessionId: item.sessionId },
        programId,
        name: item.name,
        replacementRoutineId: item.replacement?.routineId ?? null,
      })
      .then(
        (origin) => {
          if (origin !== null) router.push({ pathname: "/execution", params: executionParams([item.sessionId], 1, origin) });
        },
        (error: unknown) => console.error("La séance manquée n'a pas pu être lancée.", error),
      );
  };
  // Verdict (Hermann, 01/01/2027) : le lien « N séances manquées à traiter → » fait défiler l'écran jusqu'à la carte Par routine.
  const scrollRef = useRef<ScrollView>(null);
  const adherenceY = useRef({ column: 0, routines: 0 });
  const scrollToRoutines = () => scrollRef.current?.scrollTo({ y: adherenceY.current.column + adherenceY.current.routines, animated: true });
  // Écran Complètes (D-729) : données d'exécution des séances réalisées, lues en arrière-plan une fois le tableau de bord lu (l'écran
  // Programme n'attend pas cette lecture), pour un affichage en un temps à l'appui sur la tuile.
  const referentials = useContext(ReferentialServiceContext);
  const [completesRead, setCompletesRead] = useState<{ readonly reads: ProgramCompletionReads; readonly dimensions: MovementDimensionData; readonly source: ProgramDashboardReads } | null>(null);
  useEffect(() => {
    if (summary === null || loaded === null) return undefined;
    let alive = true;
    const executionIds = programRealizedExecutions(summary.program, programId, loaded.reads).map((item) => item.execution.executionId);
    Promise.all([service.completionReads(programId, executionIds), readMovementDimensionData(referentials).catch(() => NO_MOVEMENT_DIMENSIONS)]).then(
      ([reads, dimensions]) => {
        if (alive) setCompletesRead({ reads, dimensions, source: loaded.reads });
      },
      (error: unknown) => console.error("L'écran Complètes n'a pas pu être lu.", error),
    );
    return () => {
      alive = false;
    };
  }, [summary, loaded, programId, service, referentials]);
  const completions = useMemo(() => {
    if (summary === null || loaded === null || completesRead === null || completesRead.source !== loaded.reads || dashboard === null) return null;
    const info = new Map<string, { readonly name: string; readonly durationSeconds: number | null }>();
    const categoryNames = new Map<string, string>();
    for (const [id, session] of sessions.map) info.set(id, { name: session.name, durationSeconds: session.durationSeconds });
    for (const session of sessions.map.values()) for (const category of session.categories) categoryNames.set(category.key, category.name);
    return computeCompletions({
      sessions: completionSessionsOf({
        program: summary.program,
        programId,
        reads: loaded.reads,
        data: completesRead.reads.data,
        sessions: info,
        categoryNames,
        dimensions: completesRead.dimensions,
      }),
      painTracked: summary.program.painTracking,
      actions: completesRead.reads.actions,
      programStart: summary.program.startDate,
      currentWeek: dashboard.finished ? dashboard.totalWeeks : dashboard.currentWeek,
      now: loaded.at,
    });
  }, [summary, loaded, completesRead, dashboard, sessions, programId]);
  const onCompletesAction = (request: CompletesActionRequest) => {
    // D-729 : « Après application de l'action prioritaire (horodatée) » — enregistrée à l'appui, puis l'écran de réglage s'ouvre.
    service
      .recordCompletionAction({ programId, track: request.track, action: request.action, subject: request.subject })
      .catch((error: unknown) => console.error("L'action prioritaire n'a pas pu être enregistrée.", error));
    request.open();
  };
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
            <Tiles dashboard={dashboard} view={view} onSelect={setView} />
          </View>
          {/* Changement de contenu (Programme ↔ Adhérence) : fondu commun de contenu (`FadeOnKeyChange`, règle du 27/12/2026). */}
          <FadeOnKeyChange contentKey={view} style={styles.body} testID="program-dashboard-view">
            <ScrollView ref={scrollRef} contentContainerStyle={[styles.content, { paddingBottom: navigationBarTotalHeight() + 16 }]} showsVerticalScrollIndicator={false}>
              {view === "COMPLETES" ? (
                <View style={{ width: cardWidth }}>
                  {completions === null ? null : (
                    <FadeView>
                      <ProgramCompletesView
                        completions={completions}
                        width={inner}
                        onAction={onCompletesAction}
                        navigation={{
                          openLevels: (routineId) => router.push({ pathname: "/routine-levels", params: { routineId } }),
                          openComposition: (sessionId, revealExerciseId) =>
                            router.push({ pathname: "/composition", params: { ...catalogueCompositionParams(sessionId), ...(revealExerciseId === undefined ? {} : { reveal: revealExerciseId }) } }),
                          openRepetition: (routineId) => router.push({ pathname: "/planning", params: { routineId, open: "repetition" } }),
                          openSession: (entry) => router.push({ pathname: "/calendar", params: { day: entry.date, at: String(Date.now()), execution: entry.executionId } }),
                          openProgramOptions: () => router.push({ pathname: "/program-sheet", params: { programId } }),
                        }}
                      />
                    </FadeView>
                  )}
                </View>
              ) : view === "ADHERENCE" ? (
                <View
                  style={[styles.column, { width: cardWidth }]}
                  onLayout={(event: LayoutChangeEvent) => {
                    adherenceY.current.column = event.nativeEvent.layout.y;
                  }}
                  testID="program-dashboard-adherence"
                >
                  {/* Hermann, 01/01/2027 (DSF § 10) : verdict toujours présent en tête, au-dessus des autres cartes. */}
                  <AdherenceVerdictCard adherence={dashboard.adherence} toTreat={untreatedMissedCount(missedShown)} onShowMissed={scrollToRoutines} />
                  {/* Hermann, 29/12/2026 (D-728) : « Adhérence par semaine, puis Par jour de la semaine, puis Par routine. Chaque carte garde son pied
                      d'action. » [Par routine, Par jour de la semaine, Adhérence par semaine — remplacé.] */}
                  <AdherenceWeeks
                    dashboard={dashboard}
                    bands={chartBands}
                    width={inner}
                    onLighten={() => router.push({ pathname: "/program-sheet", params: { programId } })}
                  />
                  <AdherenceWeekdays
                    adherence={dashboard.adherence}
                    onMove={(target) =>
                      target.kind === "ROUTINE"
                        ? router.push({ pathname: "/planning", params: { routineId: target.routineId } })
                        : router.push({ pathname: "/calendar", params: { day: target.day, at: String(Date.now()) } })
                    }
                  />
                  <AdherenceRoutines
                    adherence={dashboard.adherence}
                    missed={missedShown}
                    finished={dashboard.finished}
                    onLayoutY={(y) => {
                      adherenceY.current.routines = y;
                    }}
                    onEditSession={(sessionId) => router.push({ pathname: "/composition", params: catalogueCompositionParams(sessionId) })}
                    onSpaceRoutine={(routineId) => router.push({ pathname: "/planning", params: { routineId, open: "repetition" } })}
                    onReplan={onReplan}
                    onIgnore={onIgnore}
                    onDoNow={onDoNow}
                  />
                </View>
              ) : (
                <View style={[styles.column, { width: cardWidth }]}>
                  <Synthesis dashboard={dashboard} />
                  <Cumul dashboard={dashboard} unit={unit} onChangeUnit={setUnit} />
                  {/* Hermann, 01/01/2027 : carte Par routine en lecture seule à la place de « N SÉANCES MANQUÉES » (passées dans l'Adhérence). */}
                  <RoutineProgressCard routines={dashboard.routineProgress} />
                  <Evolution dashboard={dashboard} bands={chartBands} unit={unit} width={inner} onChangeUnit={setUnit} />
                  <Distribution dashboard={dashboard} bands={chartBands} unit={unit} width={inner} onChangeUnit={setUnit} />
                </View>
              )}
            </ScrollView>
          </FadeOnKeyChange>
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

export function Card({ children, testID, onLayout }: { readonly children: ReactNode; readonly testID: string; readonly onLayout?: (event: LayoutChangeEvent) => void }) {
  return (
    <View style={styles.card} onLayout={onLayout} testID={testID}>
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
 * Bascule « Catégories | Zones » du Cumul et de la Répartition (format texte du contrôle segmenté partagé) — Hermann, 28/12/2026 :
 * à gauche, sur la ligne sous le titre, « Séances | Durée » à droite.
 */
function DimensionControl({ dimension, onChange, testID }: { readonly dimension: DashboardDimension; readonly onChange: (next: DashboardDimension) => void; readonly testID: string }) {
  return (
    <SegmentedControl
      variant="text"
      options={[
        { value: "CATEGORY", label: t.dimensionCategories },
        { value: "ZONE", label: t.dimensionZones },
      ]}
      value={dimension}
      onChange={(next: DashboardDimension) => {
        if (DIMENSIONS.includes(next)) onChange(next);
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
/**
 * Hermann, 29/12/2026 (D-728) : « les tuiles deviennent touchables » — Programme et Adhérence ; la tuile du contenu affiché est sélectionnée
 * (même style). « Complètes et Douleur/Ressenti : non touchables pour l'instant. » « Tuile Adhérence : « 18 / 20 » seul (retirer toute
 * autre mention) » : réalisées / prévues en valeur, sans pourcentage ni texte dessous. [Pourcentage et « 18 / 20 » (DSF § 2, Figma
 * `16187:30932`) — remplacé le 29/12/2026.] [Programme toujours sélectionnée, tuiles non touchables — remplacé.]
 * Hermann, 30/12/2026 : « Oui » à « remettre le pourcentage au-dessus, avec « 15 / 18 » en dessous, comme sur les tuiles Programme et
 * Complètes ». [« 18 / 20 » seul (29/12/2026) — remplacé.]
 * Hermann, 31/12/2026 (D-729) : « Un appui sur la tuile Complètes la sélectionne et affiche l'écran Complètes dans le même écran, comme
 * Adhérence. » [Complètes non touchable (29/12/2026) — remplacé.]
 */
function Tiles({ dashboard, view, onSelect }: { readonly dashboard: ProgramDashboard; readonly view: DashboardView; readonly onSelect: (next: DashboardView) => void }) {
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
        selected={view === "PROGRAM"}
        onPress={() => onSelect("PROGRAM")}
        testID="program-dashboard-tile-program"
      />
      <IndicatorTile
        label={t.tileAdherence}
        value={percent(adherence.percent)}
        note={fillTemplate(t.ratio, { done: String(adherence.done), planned: String(adherence.total) })}
        selected={view === "ADHERENCE"}
        onPress={() => onSelect("ADHERENCE")}
        testID="program-dashboard-tile-adherence"
      />
      <IndicatorTile
        label={t.tileComplete}
        value={percent(complete.percent)}
        note={fillTemplate(t.ratio, { done: String(complete.completed), planned: String(complete.done) })}
        selected={view === "COMPLETES"}
        onPress={() => onSelect("COMPLETES")}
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
      noteColor={pain.average === null || delta === null ? undefined : delta < 0 ? GREEN : MISSED_TEXT}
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
  onPress,
  testID,
}: {
  readonly label: string;
  readonly value: string;
  readonly note: string | null;
  readonly noteColor?: string;
  readonly selected?: boolean;
  /** Tuile touchable (D-728 : Programme et Adhérence) ; absente : tuile non touchable. */
  readonly onPress?: () => void;
  readonly testID: string;
}) {
  const content = (
    <>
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
    </>
  );
  if (onPress !== undefined)
    return (
      <Pressable
        onPress={onPress}
        style={[styles.indicatorTile, selected ? styles.indicatorTileSelected : null]}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        testID={testID}
      >
        {content}
      </Pressable>
    );
  return (
    <View style={[styles.indicatorTile, selected ? styles.indicatorTileSelected : null]} accessible accessibilityState={{ selected }} testID={testID}>
      {content}
    </View>
  );
}

/** Cases voisines de même statut fusionnées : `start` (rang de la première case), `count`. */
export function timelineRuns(timeline: readonly TimelineStatus[]): readonly { readonly status: TimelineStatus; readonly start: number; readonly count: number }[] {
  return timeline.reduce<{ status: TimelineStatus; start: number; count: number }[]>((runs, status, index) => {
    const last = runs[runs.length - 1];
    return last !== undefined && last.status === status
      ? [...runs.slice(0, -1), { ...last, count: last.count + 1 }]
      : [...runs, { status, start: index, count: 1 }];
  }, []);
}

/** DSF § 3 : tuiles durée et distance cumulées, mini-histogramme, ligne « cette semaine », barre réalisées / manquées / reste sur N. */
function Synthesis({ dashboard }: { readonly dashboard: ProgramDashboard }) {
  const { done, missed, total } = dashboard.counts;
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
      {/* Hermann, 28/12/2026 : frise d'avancement chronologique — une case par séance prévue, dans l'ordre des créneaux ; bleu réalisée
          (en avance ou remplacée par une replanifiée réalisée, D-721), orange manquée, gris sinon ; cases voisines de même couleur
          fusionnées, extrémités arrondies. [Barre réalisées / manquées / reste, en trois blocs — remplacé.] */}
      <View style={styles.bar} testID="program-dashboard-bar">
        {timelineRuns(dashboard.timeline).map((run) => (
          <View
            key={run.start}
            style={[styles.barPart, { flex: run.count, backgroundColor: run.status === "DONE" ? BLUE : run.status === "MISSED" ? MISSED : PLANNED }]}
            testID={`program-dashboard-bar-${run.status === "DONE" ? "done" : run.status === "MISSED" ? "missed" : "rest"}`}
          />
        ))}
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
 * DSF § 4 : cumul par catégorie ou par zone. Hermann, 28/12/2026 (corrections consolidées ; Figma « essai anneaux ») : titre seul, dessous
 * « Catégories | Zones » à gauche et « Séances | Durée » à droite ; un anneau de 110, secteurs proportionnels aux séances réalisées
 * (Séances) ou au temps réalisé (Durée) — une séance compte dans chacune de ses catégories et zones ; valeur blanche 11 Semi Bold dans le
 * secteur si elle tient ; légende 12 pt à droite : pastille de 7, nom, « (N) » orange des manquées, valeur alignée à droite en gris, sans
 * pourcentage ; 6 lignes puis « Autres ». Catégories aux couleurs de la Répartition ; zones dans une palette propre, jamais d'orange.
 * [Deux colonnes, anneaux de 60, Agrandir / Réduire — remplacé ; lignes « réalisées / prévues » à barres — remplacé.]
 */
function Cumul({ dashboard, unit, onChangeUnit }: { readonly dashboard: ProgramDashboard; readonly unit: Unit; readonly onChangeUnit: (next: Unit) => void }) {
  const [dimension, setDimension] = useState<DashboardDimension>("CATEGORY");
  const sessions = unit === "SESSIONS";
  const distribution = dashboard.distribution.CATEGORY.values;
  const colorOf = (key: string, index: number) => {
    if (dimension === "ZONE") return ZONE_SERIES[index % ZONE_SERIES.length]!;
    const at = distribution.findIndex((value) => value.key === key);
    if (at < 0) return SERIES[(distribution.length + index) % SERIES.length]!;
    return distribution[at]!.color ?? SERIES[at % SERIES.length]!;
  };
  const lines = dimension === "CATEGORY" ? dashboard.cumul.categories : dashboard.cumul.zones;
  const all: RingItem[] = lines
    .map((line, index) => ({ key: line.key, name: line.name, value: sessions ? line.done : line.seconds, missed: line.missed, color: colorOf(line.key, index) }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name, "fr"));
  const rest = all.slice(CUMUL_LINES);
  const items: RingItem[] =
    all.length <= CUMUL_LINES
      ? all
      : [
          ...all.slice(0, CUMUL_LINES),
          {
            key: "others",
            name: t.cumulOthers,
            value: rest.reduce((sum, item) => sum + item.value, 0),
            missed: rest.reduce((sum, item) => sum + item.missed, 0),
            color: OTHERS_COLOR,
          },
        ];
  return (
    <Card testID="program-dashboard-cumul">
      <Text style={styles.cardTitle}>{t.cumulTitle}</Text>
      <View style={styles.controlsRow}>
        <DimensionControl dimension={dimension} onChange={setDimension} testID="program-dashboard-cumul-dimension" />
        <UnitControl unit={unit} onChange={onChangeUnit} testID="program-dashboard-cumul-unit" />
      </View>
      <View style={styles.ringRow}>
        <CumulRing items={items} size={RING_SIZE} label={(value) => (sessions ? String(value) : shortDuration(value))} testID="program-dashboard-cumul-ring" />
        <View style={styles.ringLegend}>
          {items.map((item) => (
            <View key={item.key} style={styles.ringLegendItem} testID={`program-dashboard-cumul-${item.key}`}>
              <View style={[styles.ringDot, { backgroundColor: item.color }]} />
              <Text style={styles.ringLegendText} numberOfLines={1}>
                {item.name}
                {item.missed > 0 ? (
                  <Text style={styles.ringMissed} testID={`program-dashboard-cumul-${item.key}-missed`}>
                    {` ${fillTemplate(t.missedCount, { count: String(item.missed) })}`}
                  </Text>
                ) : null}
              </Text>
              <Text style={styles.ringLegendValue} testID={`program-dashboard-cumul-${item.key}-value`}>
                {sessions ? String(item.value) : formatDashboardDuration(item.value)}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </Card>
  );
}

export type RingItem = { readonly key: string; readonly name: string; readonly value: number; readonly missed: number; readonly color: string };

/** Durée courte d'un secteur : « 4h10 », « 4h », « 45min ». */
function shortDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return fillTemplate(t.shortMinutes, { count: String(minutes) });
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? fillTemplate(t.shortHours, { hours: String(hours) }) : fillTemplate(t.shortHoursMinutes, { hours: String(hours), minutes: String(rest).padStart(2, "0") });
}

/** Point de l'anneau : angle en radians depuis le haut, sens horaire. */
function ringPoint(center: number, radius: number, angle: number): string {
  return `${(center + radius * Math.sin(angle)).toFixed(2)} ${(center - radius * Math.cos(angle)).toFixed(2)}`;
}

/** Anneau : trou central de 30 % du diamètre, sans texte au centre ; valeur blanche 11 Semi Bold dans le secteur, omise si elle ne tient pas. */
export function CumulRing({
  items,
  size,
  label,
  testID,
  labelSize = RING_LABEL_SIZE,
  hole = RING_HOLE,
}: {
  readonly items: readonly RingItem[];
  readonly size: number;
  readonly label: (value: number) => string;
  readonly testID: string;
  /** Taille des libellés (par défaut 11). */
  readonly labelSize?: number;
  /** Diamètre du trou central, en part du diamètre (par défaut 0,3). */
  readonly hole?: number;
}) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const center = size / 2;
  const outer = size / 2;
  const inner = (size * hole) / 2;
  const middle = (outer + inner) / 2;
  // Libellé centré dans l'épaisseur de son secteur (Hermann, 01/01/2027 : « Le % n'est pas centré dans son segment »).
  const labelRadius = middle;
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
        // Tient si la largeur estimée (11 Semi Bold ≈ 6,6 pt par caractère) entre dans l'arc médian et l'épaisseur de l'anneau.
        // Espace fine insécable (« 17 % ») comptée pour un tiers de caractère.
        const chars = [...text].reduce((sum, char) => sum + (char === "\u202F" ? 0.35 : 1), 0);
        const fits = thickness >= labelSize + 2 && (sectors.length === 1 || sweep * labelRadius >= chars * labelSize * 0.6 + 4);
        if (!fits) return null;
        const mid = sectors.length === 1 ? 0 : from + sweep / 2;
        return (
          <SvgText
            key={`label-${item.key}`}
            x={center + labelRadius * Math.sin(mid)}
            y={center - labelRadius * Math.cos(mid) + labelSize * 0.35}
            fontSize={labelSize}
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

/**
 * PAR ROUTINE de l'écran Programme — demande de Hermann du 01/01/2027 (DSF § 5 ; Figma « Programme · Suivi — Programme (proposition) »,
 * `16510:31457`) : « carte « PAR ROUTINE » en lecture seule. Une ligne par routine : nom, « réalisées / planifiées » sur tout le programme
 * (ex. « 1 / 6 »), barre 4 pt : réalisées bleu, manquées orange, à venir gris. Pas de taux, pas de chevron, pas d'action. Routines dont tous
 * les créneaux sont passés et réalisés : ligne repliée « N routines terminées ⌄ ». Mention « Séances réalisées, manquées et à venir, sur
 * tout le programme ». »
 */
function RoutineProgressCard({ routines }: { readonly routines: readonly RoutineProgress[] }) {
  const running = routines.filter((routine) => !routine.finished);
  const finished = routines.filter((routine) => routine.finished);
  const [open, setOpen] = useState(false);
  if (routines.length === 0) return null;
  return (
    <Card testID="program-dashboard-routines">
      <Text style={styles.cardTitle}>{t.routineProgressTitle}</Text>
      {running.map((routine) => (
        <RoutineProgressRow key={routine.routineId} routine={routine} />
      ))}
      {finished.length === 0 ? null : (
        <View style={running.length > 0 ? styles.progressSeparator : null}>
          <Pressable
            onPress={() => setOpen(!open)}
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            style={styles.adherenceFullToggle}
            testID="program-dashboard-routines-finished-toggle"
          >
            <Text style={styles.adherenceFullText}>{plural(finished.length, t.routineFinishedOne, t.routineFinishedMany)}</Text>
            <KodjoIcon name={open ? "control-chevron-up" : "control-chevron-down"} tintColor={TEXT_SECONDARY} />
          </Pressable>
          {open ? (
            <Fade style={styles.adherenceFullRows} testID="program-dashboard-routines-finished-rows">
              {finished.map((routine) => (
                <RoutineProgressRow key={routine.routineId} routine={routine} />
              ))}
            </Fade>
          ) : null}
        </View>
      )}
      <Text style={styles.adherenceNote}>{t.routineProgressNote}</Text>
    </Card>
  );
}

function RoutineProgressRow({ routine }: { readonly routine: RoutineProgress }) {
  const share = (value: number) => `${routine.planned === 0 ? 0 : (value / routine.planned) * 100}%` as const;
  return (
    <View style={styles.progressRow} testID={`program-dashboard-routines-${routine.routineId}`}>
      <View style={styles.adherenceRoutineLine}>
        <Text style={styles.adherenceRoutineName} numberOfLines={1}>
          {routine.name}
        </Text>
        <Text style={styles.progressRatio} testID={`program-dashboard-routines-${routine.routineId}-ratio`}>
          {fillTemplate(t.ratio, { done: String(routine.done), planned: String(routine.planned) })}
        </Text>
      </View>
      <View style={styles.progressBar}>
        <View style={[styles.progressDone, { width: share(routine.done) }]} testID={`program-dashboard-routines-${routine.routineId}-done`} />
        <View style={[styles.progressMissed, { width: share(routine.missed) }]} testID={`program-dashboard-routines-${routine.routineId}-missed`} />
      </View>
    </View>
  );
}

/** Hermann, 01/01/2027 (D-721) : séance replanifiée pas encore réalisée ni à son tour manquée. */
function pendingReplan(item: MissedSession): boolean {
  return item.replacement !== null && !item.replacement.missed;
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
  // Hermann, 28/12/2026 (corrections consolidées) : écart « −N séances » en gris dans le graphique, juste après le dernier point du
  // réalisé ; rien si le réalisé n'est pas sous le prévu (`gap` nul). Près du bord droit : à gauche du point, au-dessus. [Écart et
  // « Avancement · x / N séances » / « Temps cumulé » au-dessus du graphique — remplacé.]
  const gapText = sessions && dashboard.evolution.gap !== null && done.length > 0 ? plural(dashboard.evolution.gap, t.gapOne, t.gapMany) : null;
  const lastX = center(done.length - 1);
  const lastY = y(done.at(-1) ?? 0);
  const gapRight = gapText !== null && lastX + 4 + gapText.length * 5.5 > plot;
  return (
    <Card testID="program-dashboard-evolution">
      <Text style={styles.cardTitle}>{t.evolutionTitle}</Text>
      <View style={[styles.controlsRow, styles.controlsRowEnd]}>
        <UnitControl unit={unit} onChange={onChangeUnit} testID="program-dashboard-evolution-unit" />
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
        {/* Hermann, 29/12/2026 : mot « prévu » (gris 9) au bout de la ligne pointillée — au-dessus de son dernier point, aligné à droite. */}
        {sessions && dashboard.evolution.plannedPercent.length > 0 ? (
          <SvgText
            x={center(dashboard.evolution.plannedPercent.length - 1)}
            y={y((dashboard.evolution.plannedPercent.at(-1) ?? 0) / 100) - 4}
            fontSize={9}
            fill={TEXT_SECONDARY}
            textAnchor="end"
            testID="program-dashboard-evolution-planned-label"
          >
            {t.plannedEnd}
          </SvgText>
        ) : null}
        {done.length > 0 ? <Polyline points={points(done)} fill="none" stroke={BLUE} strokeWidth={2} testID="program-dashboard-evolution-done" /> : null}
        {gapText === null ? null : (
          <SvgText
            x={gapRight ? lastX - 4 : lastX + 4}
            y={gapRight ? lastY - 6 : lastY + 3}
            fontSize={10}
            fontWeight="600"
            fill={TEXT_SECONDARY}
            textAnchor={gapRight ? "end" : "start"}
            testID="program-dashboard-evolution-gap"
          >
            {gapText}
          </SvgText>
        )}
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
      {/* Hermann, 28/12/2026 (corrections consolidées) : titre seul ; dessous « Catégories | Zones » à gauche, « Séances | Durée » à
          droite. [Unité en face du titre, Catégories | Zones sur la ligne suivante — remplacé.] */}
      <Text style={styles.cardTitle}>{t.distributionTitle}</Text>
      <View style={styles.controlsRow}>
        <DimensionControl dimension={dimension} onChange={setDimension} testID="program-dashboard-distribution-dimension" />
        <UnitControl unit={unit} onChange={onChangeUnit} testID="program-dashboard-distribution-unit" />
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

/**
 * Écran Adhérence (D-728, DSF § 10 ; Figma « Programme · Suivi — Adhérence (proposition) », `16187:30749`). Demande de Hermann du
 * 29/12/2026 : trois cartes, dans l'ordre Par routine, Par jour de la semaine, Adhérence par semaine ; « titres gris Medium en capitales
 * comme les autres cartes, pas de bascule Séances | Durée » ; « Action dans chaque carte, seulement si le graphique montre un problème :
 * pied de carte #F4F3FF, ampoule, phrase, lien bleu ». FORBIDDEN : modale, estimation, bascule Volume / Taux, répartition dans le temps.
 * Calculs : `ProgramDashboard.adherence` (module pur).
 */
const lowRate = (percent: number | null) => percent !== null && percent < ADHERENCE_LOW_PERCENT;

/** Pied d'action d'une carte de l'écran Adhérence : ampoule, phrase, lien bleu. */
export type AdherenceActionLink = { readonly label: string; readonly onPress: () => void; readonly testID: string };

/** Pied d'action : phrase puis un ou plusieurs liens bleus côte à côte (Par routine : deux liens, Hermann, 29/12/2026). */
export function AdherenceAction({ text, links, testID }: { readonly text: string; readonly links: readonly AdherenceActionLink[]; readonly testID: string }) {
  return (
    <View style={styles.adherenceAction} testID={testID}>
      <KodjoIcon name="dashboard-suggestion" />
      <View style={styles.adherenceActionTexts}>
        <Text style={styles.adherenceActionText}>{text}</Text>
        <View style={styles.adherenceActionLinks}>
          {links.map((link) => (
            <Pressable key={link.testID} onPress={link.onPress} accessibilityRole="link" hitSlop={8} testID={link.testID}>
              <Text style={styles.adherenceActionLink}>{link.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

/**
 * Ligne d'une routine : nom, puis « r / p séances » à côté du taux (Hermann, 30/12/2026) [sous le nom — remplacé], barre réalisées (bleu) /
 * manquées (orange). Revue du 01/01/2027 (Hermann, DSF § 10) : « ligne de lecture, sans chevron ni navigation : seuls les liens des
 * recommandations mènent à la planification ou à la séance ». [Chevron ; toute la ligne ouvrait sa planification — remplacé.]
 */
function AdherenceRoutineRow({ routine }: { readonly routine: AdherenceRoutine }) {
  const planned = routine.done + routine.missed;
  return (
    <View style={styles.adherenceRoutineRow} testID={`program-dashboard-adherence-routine-${routine.routineId}`}>
      <View style={styles.adherenceRoutineTexts}>
        <View style={styles.adherenceRoutineLine}>
          <Text style={styles.adherenceRoutineName} numberOfLines={1}>
            {routine.name}
          </Text>
          <View style={styles.adherenceRoutineFigures}>
            <Text style={styles.adherenceRoutineSessions} testID={`program-dashboard-adherence-routine-${routine.routineId}-sessions`}>
              {fillTemplate(t.adherenceRoutineSessions, { done: String(routine.done), planned: String(planned) })}
            </Text>
            <Text style={[styles.adherenceRoutineRate, lowRate(routine.percent) ? styles.adherenceLowRate : null]} testID={`program-dashboard-adherence-routine-${routine.routineId}-rate`}>
              {fillTemplate(t.tilePercent, { value: String(routine.percent) })}
            </Text>
          </View>
        </View>
        <View style={styles.adherenceRoutineBar}>
          <View style={[styles.adherenceRoutineBarDone, { width: `${routine.percent}%` }]} />
        </View>
      </View>
    </View>
  );
}

/**
 * Créneau manqué sous la ligne de sa routine (Hermann, 01/01/2027, DSF § 5 ; Figma `16188:30842`) : « en retrait de 12, séparée par un
 * filet. À gauche : date prévue (12), dessous « N jours de retard » (11, orange texte). À droite : « Ignorer » (gris), « Replanifier »,
 * « Faire maintenant » (12 Semi Bold, bleu). […] Un créneau replanifié non réalisé : « Replanifiée · <date> » (gris) et « Modifier » seul ».
 * Programme terminé (Hermann, 28/12/2026) : en lecture, date seule, sans action (aucun créneau rattrapable).
 */
function AdherenceMissedRow({
  item,
  first,
  finished,
  onReplan,
  onIgnore,
  onDoNow,
}: {
  readonly item: MissedSession;
  readonly first: boolean;
  readonly finished: boolean;
  readonly onReplan: (item: MissedSession) => void;
  readonly onIgnore: (item: MissedSession) => void;
  readonly onDoNow: (item: MissedSession) => void;
}) {
  const replanned = pendingReplan(item);
  return (
    <Animated.View
      exiting={FADE_EXITING}
      style={[styles.slotRow, first ? null : styles.slotSeparator]}
      testID={`program-dashboard-missed-${item.routineId}-${item.occurrenceKey}-${item.sessionId}`}
    >
      <View style={styles.slotTexts}>
        <Text style={styles.slotDate} numberOfLines={1}>
          {formatWeekdayDayMonth(item.date)}
        </Text>
        {finished ? null : (
          <Text style={[styles.slotNote, replanned ? null : styles.missedText]} numberOfLines={1} testID={`program-dashboard-missed-note-${item.sessionId}`}>
            {replanned ? fillTemplate(t.replanned, { date: formatWeekdayDayMonth(item.replacement!.date) }) : plural(item.lateDays, t.lateOne, t.lateMany)}
          </Text>
        )}
      </View>
      {finished ? null : (
        <View style={styles.slotActions}>
          {replanned ? null : (
            <Pressable onPress={() => onIgnore(item)} accessibilityRole="button" hitSlop={8} testID={`program-dashboard-ignore-${item.sessionId}`}>
              <Text style={styles.slotIgnore}>{t.ignore}</Text>
            </Pressable>
          )}
          <Pressable onPress={() => onReplan(item)} accessibilityRole="button" hitSlop={8} testID={`program-dashboard-replan-${item.sessionId}`}>
            <Text style={styles.slotAction}>{replanned ? t.modifyReplan : t.replan}</Text>
          </Pressable>
          {replanned ? null : (
            <Pressable onPress={() => onDoNow(item)} accessibilityRole="button" hitSlop={8} testID={`program-dashboard-do-now-${item.sessionId}`}>
              <Text style={styles.slotAction}>{t.doNow}</Text>
            </Pressable>
          )}
        </View>
      )}
    </Animated.View>
  );
}

/** Routine et ses créneaux manqués, dans le même cadre (Hermann, 01/01/2027). */
function AdherenceRoutineBlock({
  routine,
  missed,
  finished,
  onReplan,
  onIgnore,
  onDoNow,
}: {
  readonly routine: AdherenceRoutine;
  readonly missed: readonly MissedSession[];
  readonly finished: boolean;
  readonly onReplan: (item: MissedSession) => void;
  readonly onIgnore: (item: MissedSession) => void;
  readonly onDoNow: (item: MissedSession) => void;
}) {
  return (
    <View style={styles.adherenceRoutineBlock}>
      <AdherenceRoutineRow routine={routine} />
      {missed.length === 0 ? null : (
        <View style={styles.slots} testID={`program-dashboard-adherence-slots-${routine.routineId}`}>
          {missed.map((item, index) => (
            <AdherenceMissedRow key={missedSlotKey(item)} item={item} first={index === 0} finished={finished} onReplan={onReplan} onIgnore={onIgnore} onDoNow={onDoNow} />
          ))}
        </View>
      )}
    </View>
  );
}

/** Texte du verdict (Hermann, 01/01/2027, DSF § 10). [interprétation] Formulations des cas non illustrés par la DSF et Figma. */
export function verdictText(verdict: AdherenceVerdict): string {
  const sentenceDay = (weekday: Weekday) => strings.planning.weekdayNamesInSentence[weekday - 1] ?? "";
  if (verdict.kind === "FIX") {
    const sentences: string[] = [];
    const cards = new Set<"WEEKS" | "WEEKDAYS" | "ROUTINES">();
    const { routine, weekday } = verdict;
    if (routine !== null && weekday !== null && weekday.routineName === routine.name) {
      sentences.push(fillTemplate(t.verdictRoutineDay, { routine: routine.name, percent: String(routine.percent), day: sentenceDay(weekday.weekday) }));
      cards.add("WEEKDAYS").add("ROUTINES");
    } else {
      if (routine !== null) {
        sentences.push(fillTemplate(t.verdictRoutine, { routine: routine.name, percent: String(routine.percent) }));
        cards.add("ROUTINES");
      }
      if (weekday !== null) {
        sentences.push(fillTemplate(t.adherenceWeekdayAction, { day: strings.planning.weekdayNames[weekday.weekday - 1] ?? "", percent: String(weekday.percent), routine: weekday.routineName }));
        cards.add("WEEKDAYS");
      }
    }
    if (verdict.decline) {
      sentences.push(fillTemplate(t.adherenceWeekAction, { count: String(ADHERENCE_DECLINE_WEEKS) }));
      cards.add("WEEKS");
    }
    // Cartes dans l'ordre de l'écran.
    const names = (["WEEKS", "WEEKDAYS", "ROUTINES"] as const).filter((card) => cards.has(card)).map((card) => t.verdictCards[card]);
    const list = names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")}${t.verdictAnd}${names[names.length - 1]}`;
    return fillTemplate(t.verdictFix, { text: `${sentences.join(" ")} ${fillTemplate(t.verdictSee, { cards: list })}` });
  }
  if (verdict.kind === "NONE_YET") return fillTemplate(t.verdictNothing, { text: t.verdictNoneYet });
  if (verdict.kind === "ALL_FOLLOWED") return fillTemplate(t.verdictNothing, { text: t.verdictAllFollowed });
  const { routine, weekday } = verdict;
  const text =
    routine !== null && weekday !== null
      ? routine.percent === weekday.percent
        ? fillTemplate(t.verdictSingleBoth, { routine: routine.name, day: sentenceDay(weekday.weekday), percent: String(routine.percent) })
        : fillTemplate(t.verdictSingleBothApart, { routine: routine.name, percent: String(routine.percent), day: sentenceDay(weekday.weekday), dayPercent: String(weekday.percent) })
      : routine !== null
        ? fillTemplate(t.verdictSingleRoutine, { routine: routine.name, percent: String(routine.percent) })
        : fillTemplate(t.verdictSingleDay, { day: sentenceDay(weekday!.weekday), percent: String(weekday!.percent) });
  return fillTemplate(t.verdictNothing, { text });
}

/**
 * Verdict en tête de l'écran Adhérence (Hermann, 01/01/2027, DSF § 10 ; Figma « 00 · Verdict », `16509:31448`) : icône de suggestion,
 * verdict, puis « s'il existe des séances manquées non traitées (ni ignorées, ni replanifiées) : lien « N séances manquées à traiter → »,
 * qui fait défiler l'écran jusqu'à la carte Par routine ».
 */
function AdherenceVerdictCard({ adherence, toTreat, onShowMissed }: { readonly adherence: ProgramAdherence; readonly toTreat: number; readonly onShowMissed: () => void }) {
  return (
    <Card testID="program-dashboard-adherence-verdict">
      <View style={styles.verdictRow}>
        <KodjoIcon name="dashboard-suggestion" />
        <View style={styles.verdictTexts}>
          <Text style={styles.verdictText} testID="program-dashboard-adherence-verdict-text">
            {verdictText(adherenceVerdict(adherence))}
          </Text>
          {toTreat === 0 ? null : (
            <Pressable onPress={onShowMissed} accessibilityRole="link" hitSlop={8} testID="program-dashboard-adherence-verdict-link">
              <Text style={styles.adherenceActionLink}>{plural(toTreat, t.toTreatOne, t.toTreatMany)}</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Card>
  );
}

/**
 * PAR ROUTINE — Hermann, 29/12/2026 : « une ligne par routine ayant des manquées, du taux le plus bas au plus haut […]. Routines à 100 % :
 * une ligne repliée « N routines suivies à 100 % ⌄ » qui se déplie sur place (dépliée d'office si toutes sont à 100 %) ».
 */
function AdherenceRoutines({
  adherence,
  missed,
  finished,
  onLayoutY,
  onEditSession,
  onSpaceRoutine,
  onReplan,
  onIgnore,
  onDoNow,
}: {
  readonly adherence: ProgramAdherence;
  /** Séances manquées non ignorées, la plus en retard en premier (Hermann, 01/01/2027). */
  readonly missed: readonly MissedSession[];
  readonly finished: boolean;
  readonly onLayoutY: (y: number) => void;
  readonly onEditSession: (sessionId: string) => void;
  readonly onSpaceRoutine: (routineId: string) => void;
  readonly onReplan: (item: MissedSession) => void;
  readonly onIgnore: (item: MissedSession) => void;
  readonly onDoNow: (item: MissedSession) => void;
}) {
  const withMissed = adherence.routines.filter((routine) => routine.missed > 0);
  const full = adherence.routines.filter((routine) => routine.missed === 0);
  const [open, setOpen] = useState(withMissed.length === 0);
  const action = adherence.actions.routine;
  const missedByRoutine = new Map<string, MissedSession[]>();
  for (const item of missed) missedByRoutine.set(item.routineId, [...(missedByRoutine.get(item.routineId) ?? []), item]);
  return (
    <Card testID="program-dashboard-adherence-routines" onLayout={(event) => onLayoutY(event.nativeEvent.layout.y)}>
      <Text style={styles.cardTitle}>{t.adherenceRoutineTitle}</Text>
      {withMissed.map((routine) => (
        <AdherenceRoutineBlock
          key={routine.routineId}
          routine={routine}
          missed={missedByRoutine.get(routine.routineId) ?? []}
          finished={finished}
          onReplan={onReplan}
          onIgnore={onIgnore}
          onDoNow={onDoNow}
        />
      ))}
      {full.length === 0 ? null : (
        <View style={withMissed.length > 0 ? styles.adherenceSeparator : null}>
          <Pressable
            onPress={() => setOpen(!open)}
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            style={styles.adherenceFullToggle}
            testID="program-dashboard-adherence-full-toggle"
          >
            <Text style={styles.adherenceFullText}>{plural(full.length, t.adherenceAllDoneOne, t.adherenceAllDoneMany)}</Text>
            <KodjoIcon name={open ? "control-chevron-up" : "control-chevron-down"} tintColor={TEXT_SECONDARY} />
          </Pressable>
          {open ? (
            <Fade style={styles.adherenceFullRows} testID="program-dashboard-adherence-full-rows">
              {full.map((routine) => (
                <AdherenceRoutineRow key={routine.routineId} routine={routine} />
              ))}
            </Fade>
          ) : null}
        </View>
      )}
      <Text style={styles.adherenceNote}>{t.adherenceRoutineNote}</Text>
      {action === null ? null : (
        <AdherenceAction
          text={fillTemplate(t.adherenceRoutineAction, { routine: action.name, percent: String(action.percent) })}
          // Hermann, 29/12/2026 (D-728) : « Le pied d'action « Alléger la routine → » est remplacé par deux liens bleus côte à côte, sous
          // la même phrase et sous la même condition ». Les deux liens toujours ensemble (FORBIDDEN : un seul lien choisi selon une cause
          // supposée). [« Alléger la routine → », planification de la routine — remplacé.]
          links={[
            { label: t.adherenceRoutineSessionLink, onPress: () => onEditSession(action.sessionId), testID: "program-dashboard-adherence-routine-action-session" },
            { label: t.adherenceRoutineSpaceLink, onPress: () => onSpaceRoutine(action.routineId), testID: "program-dashboard-adherence-routine-action-space" },
          ]}
          testID="program-dashboard-adherence-routine-action"
        />
      )}
    </Card>
  );
}

/** Hauteur de la jauge d'un jour (Figma `16199:30786` : 14 × 40, coins 4). */
const DAY_GAUGE_HEIGHT = 40;

/**
 * PAR JOUR DE LA SEMAINE — Hermann, 29/12/2026 : « sept cases L … D ; jauge verticale remplie au taux (bleu en bas, orange au-dessus),
 * taux dessous (orange foncé sous 80 %) ; sans séance prévue : trait gris et « — » ».
 */
function AdherenceWeekdays({ adherence, onMove }: { readonly adherence: ProgramAdherence; readonly onMove: (target: NonNullable<ProgramAdherence["actions"]["weekday"]>["target"]) => void }) {
  const action = adherence.actions.weekday;
  const dayName = (weekday: Weekday) => strings.planning.weekdayNames[weekday - 1] ?? "";
  return (
    <Card testID="program-dashboard-adherence-weekdays">
      <Text style={styles.cardTitle}>{t.adherenceWeekdayTitle}</Text>
      <View style={styles.adherenceDays}>
        {adherence.weekdays.map((day) => (
          <View key={day.weekday} style={styles.adherenceDay} testID={`program-dashboard-adherence-day-${day.weekday}`}>
            <Text style={styles.adherenceDayLetter}>{strings.planning.weekdayLetters[day.weekday - 1]}</Text>
            <View style={styles.adherenceGaugeBox}>
              {day.percent === null ? (
                <View style={styles.adherenceDayEmpty} />
              ) : (
                <View style={styles.adherenceGauge}>
                  <View style={[styles.adherenceGaugeDone, { height: (DAY_GAUGE_HEIGHT * day.percent) / 100 }]} />
                </View>
              )}
            </View>
            <Text
              style={[styles.adherenceDayRate, day.percent === null ? styles.adherenceDayNone : lowRate(day.percent) ? styles.adherenceLowRate : null]}
              testID={`program-dashboard-adherence-day-${day.weekday}-rate`}
            >
              {day.percent === null ? t.tileNoValue : fillTemplate(t.tilePercent, { value: String(day.percent) })}
            </Text>
          </View>
        ))}
      </View>
      <Text style={styles.adherenceNote}>{t.adherenceWeekdayNote}</Text>
      {action === null ? null : (
        <AdherenceAction
          text={fillTemplate(t.adherenceWeekdayAction, { day: dayName(action.weekday), percent: String(action.percent), routine: action.routineName })}
          links={[
            {
              label: fillTemplate(t.adherenceWeekdayLink, { day: strings.planning.weekdayNamesInSentence[action.weekday - 1] ?? "" }),
              onPress: () => onMove(action.target),
              testID: "program-dashboard-adherence-weekday-action-link",
            },
          ]}
          testID="program-dashboard-adherence-weekday-action"
        />
      )}
    </Card>
  );
}

/**
 * ADHÉRENCE PAR SEMAINE — Hermann, 29/12/2026 : « colonnes alignées sur l'Évolution (mêmes semaines S1 à fin, mêmes bandes de phase
 * neutres) ; hauteur = prévues de la semaine (100 %) ; réalisées bleu en bas, manquées orange, puis à venir ou rattrapables en gris clair
 * (semaine en cours) ; axe 0 % / 100 % ». Semaines à venir vides (DSF § 10).
 */
function AdherenceWeeks({
  dashboard,
  bands,
  width,
  onLighten,
}: {
  readonly dashboard: ProgramDashboard;
  readonly bands: readonly ChartBand[];
  readonly width: number;
  readonly onLighten: () => void;
}) {
  const plot = width - Y_AXIS_WIDTH;
  const { step } = columns(plot, dashboard.totalWeeks);
  const barWidth = Math.max(2, Math.min(18, step * 0.6));
  const axis = dashboardAxis(100, 100, PERCENT_AXIS_STEPS);
  // Figma : seuls « 0 % » et « 100 % » sont écrits ; les filets intermédiaires restent.
  const axisLabel = (value: number) => (value === 0 || value === axis.max ? fillTemplate(t.adherencePercentAxis, { value: String(value) }) : "");
  const shown = dashboard.finished ? dashboard.totalWeeks : dashboard.currentWeek;
  const height = CHART_HEIGHT - PLOT_TOP;
  const note = t.adherenceWeekNote;
  return (
    <Card testID="program-dashboard-adherence-weeks">
      <Text style={styles.cardTitle}>{t.adherenceWeekTitle}</Text>
      <View style={[styles.chartRow, styles.distributionChart]}>
        <YAxis axis={axis} label={axisLabel} testID="program-dashboard-adherence-weeks-y" />
        <Svg width={plot} height={CHART_HEIGHT} testID="program-dashboard-adherence-weeks-chart">
          <PhaseBands bands={bands} weeks={dashboard.totalWeeks} width={plot} />
          <AxisGrid axis={axis} width={plot} testID="program-dashboard-adherence-weeks-grid" />
          {dashboard.adherence.weeks.slice(0, shown).map((week, index) => {
            if (week.planned === 0) return null;
            const x = step * index + (step - barWidth) / 2;
            const parts = [
              { key: "done", value: week.done, color: BLUE },
              { key: "missed", value: week.missed, color: MISSED },
              { key: "pending", value: week.pending, color: PENDING },
            ];
            let top = CHART_HEIGHT;
            return parts.map((part) => {
              if (part.value <= 0) return null;
              const h = (part.value / week.planned) * height;
              top -= h;
              return <Rect key={`${week.week}-${part.key}`} x={x} y={top} width={barWidth} height={h} fill={part.color} testID={`program-dashboard-adherence-week-${week.week}-${part.key}`} />;
            });
          })}
        </Svg>
      </View>
      <WeekAxis weeks={dashboard.totalWeeks} width={plot} />
      <Text style={styles.adherenceNote} testID="program-dashboard-adherence-weeks-note">
        {note.before}
        <Text style={[styles.adherenceNoteStrong, { color: BLUE }]}>{note.done}</Text>
        {note.between}
        <Text style={[styles.adherenceNoteStrong, { color: MISSED_TEXT }]}>{note.missed}</Text>
        {note.after}
      </Text>
      {dashboard.adherence.actions.decline ? (
        <AdherenceAction
          text={fillTemplate(t.adherenceWeekAction, { count: String(ADHERENCE_DECLINE_WEEKS) })}
          links={[{ label: t.adherenceWeekLink, onPress: onLighten, testID: "program-dashboard-adherence-week-action-link" }]}
          testID="program-dashboard-adherence-week-action"
        />
      ) : null}
    </Card>
  );
}

export const dashboardStyles = StyleSheet.create({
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
  controlsRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 28 },
  controlsRowEnd: { justifyContent: "flex-end" },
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
  missedText: { color: MISSED_TEXT },
  ringRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  ringLegend: { flex: 1, gap: 5 },
  ringLegendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  ringDot: { width: 7, height: 7, borderRadius: 3.5 },
  ringLegendText: { ...medium, fontSize: 12, color: TEXT, flex: 1 },
  ringLegendValue: { ...medium, fontSize: 12, color: TEXT_SECONDARY, textAlign: "right" },
  ringMissed: { ...medium, color: MISSED_TEXT },
  evolutionTitle: { ...semiBold, fontSize: 13, color: TEXT },
  axis: { flexDirection: "row" },
  axisText: { ...medium, fontSize: 9, color: TEXT_SECONDARY, textAlign: "center" },
  chartRow: { flexDirection: "row" },
  yAxis: { width: Y_AXIS_WIDTH, height: CHART_HEIGHT },
  yAxisText: { position: "absolute", left: 0, right: 4, textAlign: "right", lineHeight: Y_LABEL_LINE_HEIGHT },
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
  // Écran Adhérence (Figma `16187:30749`).
  adherenceNote: { fontFamily: "Inter_400Regular", fontSize: 10, color: NOTE_TEXT },
  adherenceNoteStrong: { ...medium },
  adherenceLowRate: { color: MISSED_TEXT },
  adherenceAction: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    marginHorizontal: -12,
    marginBottom: -12,
    paddingHorizontal: 11,
    paddingVertical: 12,
    backgroundColor: colors.adherenceActionSurface,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  adherenceActionTexts: { flex: 1, gap: 4 },
  adherenceActionText: { ...medium, fontSize: 12, color: TEXT },
  adherenceActionLinks: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 4 },
  adherenceActionLink: { ...semiBold, fontSize: 12, color: BLUE },
  adherenceRoutineRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  adherenceRoutineTexts: { flex: 1, gap: 2 },
  adherenceRoutineLine: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  adherenceRoutineName: { fontFamily: "Inter_400Regular", fontSize: 12, color: TEXT, flexShrink: 1 },
  adherenceRoutineFigures: { flexDirection: "row", alignItems: "baseline", gap: 8, flexShrink: 0 },
  adherenceRoutineRate: { ...semiBold, fontSize: 12, color: TEXT },
  adherenceRoutineSessions: { fontFamily: "Inter_400Regular", fontSize: 10, color: TEXT_SECONDARY },
  adherenceRoutineBar: { height: 4, borderRadius: 2, overflow: "hidden", backgroundColor: MISSED, marginTop: 4 },
  adherenceRoutineBarDone: { height: 4, backgroundColor: BLUE },
  adherenceSeparator: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: CARD_BORDER, paddingTop: 10, gap: 10 },
  adherenceFullToggle: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 24 },
  adherenceFullText: { fontFamily: "Inter_400Regular", fontSize: 12, color: TEXT_SECONDARY },
  adherenceFullRows: { gap: 10 },
  // Séances manquées sous leur routine (Figma `16188:30842` : retrait 12, filet #EEF0F4, date 12, retard 11, actions 12).
  adherenceRoutineBlock: { gap: 8 },
  slots: { marginLeft: 12 },
  slotRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 },
  slotSeparator: { borderTopWidth: 1, borderTopColor: FILET, paddingTop: 8 },
  slotTexts: { flex: 1, gap: 2 },
  slotDate: { fontFamily: "Inter_400Regular", fontSize: 12, color: TEXT },
  slotNote: { fontFamily: "Inter_400Regular", fontSize: 11, color: TEXT_SECONDARY },
  slotActions: { flexDirection: "row", alignItems: "center", gap: 14 },
  slotIgnore: { fontFamily: "Inter_400Regular", fontSize: 12, color: NOTE_TEXT },
  slotAction: { ...semiBold, fontSize: 12, color: BLUE },
  // Verdict (Figma `16509:31448`).
  verdictRow: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  verdictTexts: { flex: 1, gap: 8 },
  verdictText: { ...medium, fontSize: 12, color: TEXT },
  // Par routine de l'écran Programme (Figma `16510:31457`).
  progressRow: { gap: 6 },
  progressRatio: { ...medium, fontSize: 12, color: TEXT_SECONDARY, flexShrink: 0 },
  progressBar: { flexDirection: "row", height: 4, backgroundColor: GRID, overflow: "hidden" },
  progressDone: { height: 4, backgroundColor: BLUE },
  progressMissed: { height: 4, backgroundColor: MISSED },
  progressSeparator: { borderTopWidth: 1, borderTopColor: FILET, paddingTop: 10, gap: 10 },
  adherenceDays: { flexDirection: "row", gap: 6 },
  adherenceDay: { flex: 1, height: 96, borderRadius: 8, backgroundColor: DAY_CELL, alignItems: "center", paddingTop: 8, gap: 4 },
  adherenceDayLetter: { ...medium, fontSize: 11, color: TEXT_SECONDARY },
  adherenceGaugeBox: { height: DAY_GAUGE_HEIGHT, justifyContent: "flex-end", alignItems: "center", marginTop: 4 },
  adherenceGauge: { width: 14, height: DAY_GAUGE_HEIGHT, borderRadius: 4, overflow: "hidden", backgroundColor: MISSED, justifyContent: "flex-end" },
  adherenceGaugeDone: { width: 14, backgroundColor: BLUE },
  adherenceDayEmpty: { width: 14, height: 2, borderRadius: 1, backgroundColor: PENDING, marginBottom: 2 },
  adherenceDayRate: { ...semiBold, fontSize: 12, color: TEXT, marginTop: 4 },
  adherenceDayNone: { color: NOTE_TEXT },
});
const styles = dashboardStyles;
