import * as Haptics from "expo-haptics";
import { Fragment, memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Button as SwiftUIButton, ContextMenu, Host, RNHostView, Section } from "@expo/ui/swift-ui";
import { contentShape, disabled as swiftUIDisabled, shapes } from "@expo/ui/swift-ui/modifiers";
import { ActionSheetIOS, Alert, Animated, Platform, Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Reanimated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Pattern, Rect } from "react-native-svg";

import { addDays, daysBetween, parseLocalDate, type LocalDate } from "@/domain/planning/Routine";
import type { ProgramPlanView } from "@/domain/programs/ProgramRepository";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { PHASE_TEXT_LIGHT, phaseDarkColor, phaseTextTone } from "@/domain/programs/phaseThemes";
import { strings } from "@/shared/i18n";
import { appLocaleTag } from "@/shared/i18n/locale";
import { MOTION_MOVE_MS } from "@/shared/ui/motion";
import { colors, layout, spacing, type } from "@/shared/ui/tokens";

import { dayStripLength, dayStripVisibleColumns, estimateTextWidth, firstProgramIndex, MONTH_LABEL_OFFSET, monthLabels, phaseFrames, programEndIndex, deloadRuns, restRuns, stickyTrack, stripBoundaries, visibleCenterTrack, WeekScrollTracker } from "./dayStripLayout";
import { PhaseName, SMALL_CAPS_SCALE } from "./PhaseName";
import type { PhaseItem } from "./ProgramPhases";
import type { LevelStart } from "./RoutineLevelService";
import { STICKY_GAP, stickyShieldOpacity, stickyTranslate, type StickyScroll } from "./stickyScroll";
import { weekIndexOf, type DescriptivePlan } from "./planDescription";
import { DescriptiveList, DescriptiveTable } from "./ProgramPlanDescriptive";
import { friseRows, isDescriptiveView, MONTH_BAND_INSET, MONTH_DOT, MONTH_DOT_PITCH, MONTH_NAME_LETTER_SPACING, MONTH_NAME_PILL_PADDING, MONTH_NAME_SIZE, monthDotsFit, monthNameRow, monthPhaseNameDays, type MonthNameSegment, monthWeeks, windowLast, type DurationNature, type PlanMark, type PlanMarkState, type PlanWindow, type ProgramPlanModel } from "./programPlanModel";

/**
 * Plan du programme — rendu (lot 4 ; D-633, D-672 ; Figma PROG 19 `14207:25691`, PROG 20 `14227:25776`, PROG 21 `14259:25942`,
 * contrôle « Vue du plan » `14267:26042`). Composant sur mesure (chapitre 12) ; le calcul est dans `programPlanModel.ts`.
 *
 * - Ligne de titre : période (frises) ou mois (calendrier), l'année seulement hors de l'année en cours ; flèches ‹ › à position
 *   fixe, grisées aux bornes ; contrôle « Vue du plan » à trois symboles, ordre fixe.
 * - Frise au jour (6 semaines) : repères de période, grille (jour clair, période plus foncée, noir aux transitions de phase),
 *   repos en colonnes grises, jour courant teinté ; une barre par routine, nom en gras, une marque par séance.
 * - [Frise à la semaine (13 semaines) : « réalisées / prévues » par routine et par semaine, en couleur (D-672) — retirée le 13/12/2026 par
 *   D-692 (essai) : liste par semaine et tableau par phase, `ProgramPlanDescriptive.tsx`, sans flèches, titre = période du programme.]
 * - Calendrier (un mois) : numéro, bande de phase (nom au jour où elle commence), pastilles ; repos hachuré ; aujourd'hui teinté ;
 *   jour sélectionné sur fond blanc ; carte du jour sous le calendrier.
 * - Glissement horizontal : une semaine (frises) ou un mois (calendrier). Aucun pincement. Flèches : calendrier seulement [frise au
 *   jour aussi — remplacé le 13/12/2026, défilement par glisser].
 */

const t = strings.programs.plan;
/** Liste et tableau : 5 entre la ligne de vue et la vue (Figma PROG 20d, 20f). */
const DESCRIPTIVE_MARGIN = 5;
/** Figma : piste du contrôle. */
const CONTROL_TRACK = "#E6E7EC";
/** Calendrier (PROG 21) : semaine, bande de phase, hachures ton sur ton, séparations des jours, haut de la case d'aujourd'hui. */
const MONTH_WEEK_HEIGHT = 40;
const MONTH_BAND_TOP = 16;
const MONTH_BAND_HEIGHT = 20;
const MONTH_BAND = "#F2F4F7";
const BAND_BORDER = "#B2B8C4";
const HATCH = "#6B707D";
const DAY_SEPARATOR = "#ECE9F9";
const TODAY_TOP = "#DBDEFF";
const MUTED_DAY = "#ADB0BA";
const BAND_BORDER_WIDTH = 0.4;
/** Calendrier : séparation des jours (Hermann, 13/12/2026 : « Augmenter très légèrement l'espace entre les cadres des jours »). [0,5 — remplacé.] */
const DAY_SEPARATOR_WIDTH = 1.5;
const MARK = 9;
const SWIPE_DISTANCE = 40;
/** Largeur par défaut avant mesure (écran de 402 pt, contenu à 24 pt des bords). */
const DEFAULT_WIDTH = 354;

const MARK_COLOR: Readonly<Record<Exclude<PlanMarkState, "UPCOMING" | "LATE" | "PARTIAL">, string>> = {
  COMPLETED: colors.agendaIconCompleted,
  STOPPED: colors.agendaIconStopped,
  DELETED: colors.agendaIconMuted,
};

/** Marque d'une séance (D-672) : rond plein vert, demi orange, plein rouge, cerclé rouge, blanc cerclé gris, gris. */
export function PlanMarkDot({ state, size = MARK, testID, ring = false }: { readonly state: PlanMarkState; readonly size?: number; readonly testID?: string; readonly ring?: boolean }) {
  const r = size / 2;
  const label = t.marks[state];
  // Calendrier (PROG 21) : pastille cerclée de blanc (1,5) sur la bande de phase ; la pastille « à venir » garde son seul contour gris.
  const pad = ring ? 1.5 : 0;
  const outer = size + pad * 2;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ width: outer, height: outer }} testID={testID}>
      <Svg width={outer} height={outer}>
        {ring && state !== "UPCOMING" ? <Circle cx={outer / 2} cy={outer / 2} r={outer / 2} fill="#FFFFFF" /> : null}
        <G x={pad} y={pad}>
        {state === "UPCOMING" ? <Circle cx={r} cy={r} r={r - 0.6} fill="#FFFFFF" stroke={colors.agendaIconMuted} strokeWidth={1.2} /> : null}
        {state === "LATE" ? <Circle cx={r} cy={r} r={r - 0.75} fill="#FFFFFF" stroke={colors.agendaIconStopped} strokeWidth={1.5} /> : null}
        {state === "PARTIAL" ? (
          <>
            <Circle cx={r} cy={r} r={r - 0.6} fill="#FFFFFF" stroke={colors.agendaIconPartial} strokeWidth={1.2} />
            <HalfDisc r={r} />
          </>
        ) : null}
        {state === "COMPLETED" || state === "STOPPED" || state === "DELETED" ? <Circle cx={r} cy={r} r={r} fill={MARK_COLOR[state]} /> : null}
        </G>
      </Svg>
    </View>
  );
}

/** Demi-disque gauche (partielle). */
function HalfDisc({ r }: { readonly r: number }) {
  // Approximation par bandes verticales : sans dépendance de chemin, lisible à 9 pt.
  const lines = [];
  for (let x = 0.5; x < r; x += 1) {
    const h = Math.sqrt(Math.max(0, r * r - (r - x) * (r - x)));
    lines.push(<Line key={x} x1={x} y1={r - h} x2={x} y2={r + h} stroke={colors.agendaIconPartial} strokeWidth={1.05} />);
  }
  return <>{lines}</>;
}

/**
 * Contrôle « Vue du plan » (Figma `14267:26042`) : piste grise, option sélectionnée en pastille blanche. D-692 (13/12/2026, essai) : quatre
 * options, frise au jour, liste, tableau, calendrier ; symboles proposés pour la liste et le tableau, non encore dessinés dans Figma :
 * SF Symbols `list.bullet` et `tablecells`, redessinés au trait des deux autres. [Frise à la semaine — retirée.]
 */
const VIEW_OPTIONS: readonly ProgramPlanView[] = ["DAY", "LIST", "TABLE", "MONTH"];
/** Largeur d'une option du contrôle (pastille comprise). */
const CONTROL_OPTION_WIDTH = 40;

function ViewControl({ view, onChange }: { readonly view: ProgramPlanView; readonly onChange: (view: ProgramPlanView) => void }) {
  const options = VIEW_OPTIONS;
  // Hermann, 13/12/2026 : « Contrôle segmenté : les boutons doivent glisser lentement d'une option à l'autre » — la pastille blanche
  // glisse d'une option à l'autre (règle des mouvements, `MOTION_MOVE_MS`). [Pastille posée sur l'option, sans glissement — remplacé.]
  const target = Math.max(0, options.indexOf(view)) * CONTROL_OPTION_WIDTH;
  const thumb = useSharedValue(target);
  useEffect(() => {
    thumb.set(withTiming(target, { duration: MOTION_MOVE_MS, reduceMotion: ReduceMotion.System }));
  }, [target, thumb]);
  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: thumb.get() }] }));
  return (
    <View style={styles.control} accessibilityRole="tablist" testID="program-plan-view">
      <Reanimated.View pointerEvents="none" style={[styles.controlThumb, thumbStyle]} testID="program-plan-view-thumb" />
      {options.map((option) => {
        const selected = option === view;
        const tint = selected ? colors.textPrimary : colors.agendaIconMuted;
        return (
          <Pressable
            key={option}
            onPress={() => onChange(option)}
            accessibilityRole="tab"
            accessibilityLabel={t.views[option]}
            accessibilityState={{ selected }}
            style={styles.controlOption}
            testID={`program-plan-view-${option}`}
          >
            <Svg width={18} height={18}>
              {option === "DAY" ? (
                // Hermann, 13/12/2026 : « mettre le symbole avec les traits pleins, pas en pointillés ». [Trois rangées de points — remplacé.]
                <>
                  <Line x1={2} y1={4} x2={11} y2={4} stroke={tint} strokeWidth={3.2} strokeLinecap="round" />
                  <Line x1={6.5} y1={9} x2={15.5} y2={9} stroke={tint} strokeWidth={3.2} strokeLinecap="round" />
                  <Line x1={2} y1={14} x2={6.5} y2={14} stroke={tint} strokeWidth={3.2} strokeLinecap="round" />
                </>
              ) : null}
              {option === "LIST" ? (
                // SF Symbol `list.bullet` : trois puces et trois traits.
                <>
                  {[4, 9, 14].map((y) => (
                    <Circle key={`p${y}`} cx={3} cy={y} r={1.6} fill={tint} />
                  ))}
                  {[4, 9, 14].map((y) => (
                    <Line key={`l${y}`} x1={7} y1={y} x2={16} y2={y} stroke={tint} strokeWidth={1.6} strokeLinecap="round" />
                  ))}
                </>
              ) : null}
              {option === "TABLE" ? (
                // SF Symbol `tablecells` : cadre arrondi, une ligne d'en-tête, colonnes.
                <>
                  <Rect x={2} y={3} width={14} height={12} rx={2.5} fill="none" stroke={tint} strokeWidth={1.4} />
                  <Line x1={2} y1={7} x2={16} y2={7} stroke={tint} strokeWidth={1.4} />
                  <Line x1={2} y1={11} x2={16} y2={11} stroke={tint} strokeWidth={1.4} />
                  <Line x1={7} y1={3} x2={7} y2={15} stroke={tint} strokeWidth={1.4} />
                </>
              ) : null}
              {option === "MONTH" ? (
                <>
                  <Rect x={2} y={3.5} width={14} height={12.5} rx={2.5} fill="none" stroke={tint} strokeWidth={1.4} />
                  <Line x1={2} y1={7.5} x2={16} y2={7.5} stroke={tint} strokeWidth={1.4} />
                  <Line x1={6} y1={1.5} x2={6} y2={5} stroke={tint} strokeWidth={1.4} strokeLinecap="round" />
                  <Line x1={12} y1={1.5} x2={12} y2={5} stroke={tint} strokeWidth={1.4} strokeLinecap="round" />
                  {[6, 9, 12].map((x) => (
                    <Circle key={x} cx={x} cy={11.5} r={0.9} fill={tint} />
                  ))}
                </>
              ) : null}
            </Svg>
          </Pressable>
        );
      })}
    </View>
  );
}

function shortDate(date: LocalDate): string {
  return parseLocalDate(date).toLocaleDateString(appLocaleTag, { day: "numeric", month: "short" });
}

/**
 * Titre : « 15 sept. – 26 oct. » ; calendrier : « Octobre » (l'année seulement hors de l'année en cours, D-633). Recette du 12/12/2026
 * (Hermann : « Dates du programme sous la douleur : retirer la date, comme dans Figma ») : la frise n'écrit jamais l'année.
 * [Frise : année hors de l'année en cours — remplacé.]
 */
export function planTitle(window: PlanWindow, end: LocalDate, today: LocalDate): string {
  const year = today.slice(0, 4);
  if (window.view === "MONTH") {
    const label = parseLocalDate(window.first).toLocaleDateString(appLocaleTag, { month: "long", ...(window.first.slice(0, 4) !== year ? { year: "numeric" } : {}) });
    return label.charAt(0).toLocaleUpperCase(appLocaleTag) + label.slice(1);
  }
  return `${shortDate(window.first)} – ${shortDate(windowLast(window, end))}`;
}

/** Durée du plan : « 40 min », « 1 h 50 » ; préfixe « ≈ » ou « ≥ » (D-672, qualification existante). [Choix C28.] */
export function planDuration(seconds: number, nature: DurationNature = "EXACT"): string {
  const minutes = Math.ceil(seconds / 60);
  const text = minutes < 60 ? fillTemplate(t.minutes, { m: String(minutes) }) : fillTemplate(t.hours, { h: String(Math.floor(minutes / 60)), m: String(minutes % 60).padStart(2, "0") });
  const { estimatedPrefix, lowerBoundPrefix } = strings.shared.durationNature;
  return nature === "ESTIMATED" ? `${estimatedPrefix}${text}` : nature === "LOWER_BOUND" ? `${lowerBoundPrefix}${text}` : text;
}

export type ProgramPlanProps = {
  readonly model: ProgramPlanModel;
  readonly window: PlanWindow;
  readonly canPrevious: boolean;
  readonly canNext: boolean;
  readonly onShift: (shift: -1 | 1) => void;
  readonly onChangeView: (view: ProgramPlanView) => void;
  readonly phaseNames: ReadonlyMap<string, string>;
  readonly selectedRoutineId: string | null;
  readonly onSelectRoutine: (routineId: string) => void;
  readonly selectedDay: LocalDate | null;
  readonly onSelectDay: (day: LocalDate) => void;
  /** Phases, entre la ligne de titre et la frise à la semaine (Figma PROG 20, inchangée). */
  readonly phases?: ReactNode;
  /** Frise au jour (PROG 19b) : cadres des phases dans le tableau ; `phaseNotices` au-dessus du tableau. */
  readonly dayPhases?: DayStripPhases;
  readonly phaseNotices?: ReactNode;
  /** Frise au jour : fin d'un défilement, nouvelle plage visible (premier jour d'une semaine du programme). */
  readonly onScrollWindow?: (first: LocalDate) => void;
  /** Liste et tableau (D-692) : semaines, exercices et volumes prévus. */
  readonly descriptive?: DescriptivePlan;
  /** Liste et tableau : position verticale, dans le plan, de la semaine sur laquelle la vue se positionne (sauf la première). */
  readonly onAnchor?: (y: number) => void;
  /** Liste et tableau : photo d'un exercice touchée, fiche de son Mouvement (Hermann, 13/12/2026). */
  readonly onOpenMovement?: (movementId: string) => void;
  /** Défilement de la page : ligne de vue figée (quatre vues), plan et calendrier figés (frise au jour, calendrier). */
  readonly sticky?: StickyScroll;
  /** D-694 : couleur de chaque phase (thème du programme, `phaseColorMap`) ; absente : rendu neutre. */
  readonly phaseColors?: ReadonlyMap<string, string>;
  /** D-703, « Paliers sur la frise » : début de chaque palier, par routine (frise au jour). */
  readonly levelStarts?: ReadonlyMap<string, readonly LevelStart[]>;
};

export function ProgramPlan(props: ProgramPlanProps) {
  const { model, window, onShift } = props;
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  // Frise au jour : le titre suit la plage visible pendant le défilement.
  const [live, setLive] = useState<{ readonly base: LocalDate; readonly first: LocalDate } | null>(null);
  const shown = window.view === "DAY" && live !== null && live.base === window.first ? { ...window, first: live.first } : window;
  const onLiveFirst = (first: LocalDate) => setLive({ base: window.first, first });
  // Nouvelle plage (arrêt du défilement, flèches) : le titre suit de nouveau la plage du plan.
  const shift = (direction: -1 | 1) => {
    setLive(null);
    onShift(direction);
  };
  const scrollWindow = (first: LocalDate) => {
    setLive(null);
    props.onScrollWindow?.(first);
  };
  const onLayout = (event: LayoutChangeEvent) => {
    const measured = Math.round(event.nativeEvent.layout.width);
    if (measured > 0 && measured !== width) setWidth(measured);
  };
  // Glissement horizontal (natif) ; recréé à chaque rendu pour suivre la plage courante.
  const swipe = Gesture.Pan()
    .activeOffsetX([-20, 20])
    .failOffsetY([-12, 12])
    .runOnJS(true)
    .onEnd((event) => {
      if (event.translationX <= -SWIPE_DISTANCE) onShift(1);
      else if (event.translationX >= SWIPE_DISTANCE) onShift(-1);
    })
    .withTestId("program-plan-swipe");
  // Liste et tableau (D-692, PROG 20d et 20f) : tout le programme, sans flèches. Titre (Hermann, 13/12/2026) : « Semaines planifiées »
  // pour la liste, « Progression hebdo » pour le tableau. [La période du programme — remplacé.]
  const descriptive = isDescriptiveView(window.view) && props.descriptive !== undefined ? props.descriptive : null;
  // Position de la vue dans le plan et position de la semaine visée : connues dans un ordre quelconque (événements de mise en page).
  const descriptiveY = useRef<number | null>(null);
  const pendingAnchor = useRef<number | null>(null);
  // Éléments figés (Hermann, 13/12/2026) : hauteur de la ligne de vue, du plan, et haut de la liste ou du tableau dans le plan.
  const [rowHeight, setRowHeight] = useState(44);
  const [boardHeight, setBoardHeight] = useState(0);
  const [descriptiveTop, setDescriptiveTop] = useState<number | null>(null);
  const onAnchor = props.onAnchor;
  // Vue (liste, tableau) : marge haute de 5 sous la ligne de vue ; position rapportée sous la ligne de vue figée.
  const anchorAt = (top: number, y: number) => onAnchor?.(top + DESCRIPTIVE_MARGIN + y - rowHeight - STICKY_GAP);
  const reportAnchor = (y: number) => {
    if (descriptiveY.current === null) pendingAnchor.current = y;
    else anchorAt(descriptiveY.current, y);
  };
  const onDescriptiveLayout = (event: LayoutChangeEvent) => {
    onLayout(event);
    descriptiveY.current = event.nativeEvent.layout.y;
    setDescriptiveTop(event.nativeEvent.layout.y);
    if (pendingAnchor.current !== null) {
      anchorAt(descriptiveY.current, pendingAnchor.current);
      pendingAnchor.current = null;
    }
  };
  const sticky = props.sticky;
  // Frise au jour et calendrier : tout le plan se fige ; liste et tableau : la ligne de vue seule, jusqu'à la fin du plan.
  const boardFrozen = sticky !== undefined && !isDescriptiveView(window.view);
  const rowFrozen = sticky !== undefined && isDescriptiveView(window.view);
  const listSticky = sticky !== undefined && descriptiveTop !== null ? { scrollY: sticky.scrollY, start: sticky.start + descriptiveTop + DESCRIPTIVE_MARGIN - rowHeight - STICKY_GAP } : undefined;
  // Une fois figé (Hermann, 13/12/2026) : fond de la page entre la zone de contexte et l'élément figé, et marge figée dessous ; rien de
  // ce qui défile ne s'y voit.
  const shields =
    sticky === undefined ? null : (
      <>
        <Animated.View pointerEvents="none" style={[styles.shield, { top: -(sticky.cover ?? 0), height: sticky.cover ?? 0, opacity: stickyShieldOpacity(sticky) }]} testID="program-plan-shield-top" />
        <Animated.View pointerEvents="none" style={[styles.shield, { bottom: -STICKY_GAP, height: STICKY_GAP, opacity: stickyShieldOpacity(sticky) }]} testID="program-plan-shield-bottom" />
      </>
    );
  return (
    <>
    <Animated.View
      testID="program-plan-board"
      onLayout={(event) => setBoardHeight(event.nativeEvent.layout.height)}
      style={[styles.board, boardFrozen ? [styles.boardFrozen, { transform: [{ translateY: stickyTranslate(sticky, 0, null) }] }] : null]}
    >
      {boardFrozen ? shields : null}
      <Animated.View
        style={[styles.titleRow, rowFrozen ? { transform: [{ translateY: stickyTranslate(sticky, 0, boardHeight - rowHeight) }] } : null]}
        onLayout={(event) => setRowHeight(event.nativeEvent.layout.height)}
        testID="program-plan-title-row"
      >
        {rowFrozen ? shields : null}
        {/* Hermann, 13/12/2026 : « Textes "Semaines planifiées" et "Progression hebdo" pas en gras ». */}
        <Text style={[styles.title, isDescriptiveView(window.view) ? styles.titleRegular : null]} numberOfLines={1} testID="program-plan-title">
          {window.view === "LIST" ? t.descriptive.titleList : window.view === "TABLE" ? (props.descriptive?.weekly === false ? t.descriptive.titleTablePeriods : t.descriptive.titleTable) : planTitle(shown, model.end, model.today)}
        </Text>
        {/* Frise au jour (Hermann, 13/12/2026 : « retirer les deux boutons de défilements, cela se fait maintenant par glisser droit
            gauche de l'écran ») : sans flèches, comme la liste et le tableau ; le calendrier les garde. */}
        {window.view !== "MONTH" ? null : (
          <View style={styles.arrows}>
            <Arrow direction={-1} enabled={props.canPrevious} onPress={() => shift(-1)} />
            <Arrow direction={1} enabled={props.canNext} onPress={() => shift(1)} />
          </View>
        )}
        <ViewControl view={window.view} onChange={props.onChangeView} />
      </Animated.View>
      {descriptive !== null ? (
        <View onLayout={onDescriptiveLayout} collapsable={false} testID="program-plan-descriptive">
          {window.view === "LIST" ? (
            <DescriptiveList plan={descriptive} width={width} phaseNames={props.phaseNames} phaseColors={props.phaseColors} anchorIndex={weekIndexOf(descriptive, window.first)} onAnchor={onAnchor === undefined ? undefined : reportAnchor} onOpenMovement={props.onOpenMovement} sticky={listSticky} />
          ) : (
            <DescriptiveTable plan={descriptive} width={width} phaseNames={props.phaseNames} phaseColors={props.phaseColors} anchorIndex={weekIndexOf(descriptive, window.first)} onAnchor={onAnchor === undefined ? undefined : reportAnchor} onOpenMovement={props.onOpenMovement} />
          )}
        </View>
      ) : null}
      {/* Recette du 12/12/2026 (cadre des phases : « augmenter l'espace entre le cadre et la barre de séparation » ; « réduire un peu
          l'espace avec la ligne du calendrier ») et Figma PROG 13 : phases à 8 de la ligne de titre et de la frise. */}
      {/* Recette du 12/12/2026 (Hermann : « Les cadres des phases ne doit pas apparaître dans la vue calendrier mois »). */}
      {/* Frise au jour (PROG 19b, 12/12/2026) : les phases sont dans le tableau ; seuls leurs messages restent au-dessus. */}
      {window.view === "DAY" && props.dayPhases !== undefined ? (
        props.phaseNotices === null || props.phaseNotices === undefined ? null : <View style={styles.dayNotices}>{props.phaseNotices}</View>
      ) : props.phases === undefined || window.view === "MONTH" || isDescriptiveView(window.view) ? null : (
        <View style={styles.phases}>{props.phases}</View>
      )}
      {isDescriptiveView(window.view) ? null : window.view === "DAY" ? (
        // Frise au jour : défilement natif continu (pas de glissement par saut).
        <View onLayout={onLayout} collapsable={false}>
          <DayStrip {...props} width={width} onLiveFirst={onLiveFirst} onScrollWindow={scrollWindow} />
        </View>
      ) : (
        <GestureDetector gesture={swipe}>
          <View onLayout={onLayout} collapsable={false}>
            <MonthView {...props} width={width} />
          </View>
        </GestureDetector>
      )}
    </Animated.View>
    {/* Carte du jour (Hermann, 13/12/2026 : « le cadre sous le calendrier ne doit pas être figé mais dérouler sous le calendrier
        lorsque celui ci est figé ») : hors du plan figé, elle défile et passe sous le calendrier. [Dans le plan figé — remplacé.] */}
    {window.view === "MONTH" && props.selectedDay !== null ? <DayCard model={model} day={props.selectedDay} /> : null}
    </>
  );
}

function Arrow({ direction, enabled, onPress }: { readonly direction: -1 | 1; readonly enabled: boolean; readonly onPress: () => void }) {
  const tint = enabled ? colors.primary : colors.agendaIconMuted;
  return (
    <Pressable
      onPress={enabled ? onPress : undefined}
      accessibilityRole="button"
      accessibilityLabel={direction < 0 ? t.previous : t.next}
      accessibilityState={{ disabled: !enabled }}
      hitSlop={spacing[8]}
      style={styles.arrow}
      testID={direction < 0 ? "program-plan-previous" : "program-plan-next"}
    >
      <Svg width={12} height={18}>
        <Line x1={direction < 0 ? 9 : 3} y1={2} x2={direction < 0 ? 3 : 9} y2={9} stroke={tint} strokeWidth={2.2} strokeLinecap="round" />
        <Line x1={direction < 0 ? 3 : 9} y1={9} x2={direction < 0 ? 9 : 3} y2={16} stroke={tint} strokeWidth={2.2} strokeLinecap="round" />
      </Svg>
    </Pressable>
  );
}

/**
 * Frise au jour (Figma PROG 19b `14566:1365`, version retenue par Hermann le 12/12/2026 ; D-633 « En-tête des frises », D-672, D-691).
 * Demande de Hermann : « Mets l'écran du programme en conformité avec Figma pour la frise au jour ». Tableau, de haut en bas : ligne des
 * mois (0 à 22), ligne des jours (22 à 46), ligne des phases (cadres de 50 à 47, au premier plan), une ligne par routine (barre de 22,
 * titre dans la barre, sans marque de séance). Géométrie en jours : `dayStripLayout.ts`. [Repères « 15 sept. » sur 18 pt, phases
 * au-dessus de la frise en largeurs égales, barres de 14 avec marques — remplacé ; PROG 19 (titre au-dessus, marques) — remplacée.]
 */
// Recette du 13/12/2026 (Hermann : « Augmente un peu l'espace après les numéros de jours ») : ligne des jours, cadres et barres
// descendus de 4 (7 entre les numéros et les cadres, au lieu de 3). [dayRowEnd 42, phaseTop 43, routinesTop 105 — remplacés.]
/** Haut du nom du mois dans la frise au jour ; les limites de mois y commencent. */
const MONTH_LABEL_TOP = 3;
// Hermann, 13/12/2026 : « augmenter de 1px en haut et en bas la hauteur des cadres de routine » — barres de 24 au lieu de 22, même
// centre ; hauteur totale inchangée. [routinesTop 109, barHeight 22, bottom 12 — remplacés.]
// D-703, « Jours de la semaine sur la frise » (Hermann, 17/12/2026 ; Figma PROG 19d) : ligne des initiales sous les numéros de jour, dans
// la ligne des jours ; Hermann : « Il ne faut pas décaler la frise, mais réduire la taille du texte des jours » — numéros en 8,5 (Figma).
// [Frise descendue de 11 (dayRowEnd 57, phaseTop 58, routinesTop 119) — remplacé.]
// D-727 (Hermann, 29/12/2026 ; Figma PROG 18e, classe D) : « 8 pt de plus entre la ligne des initiales des jours et les cadres de phase
// ou de cycle » ; « barres de routine de 26 pt (au lieu de 22) ; espacement entre deux routines de 46 pt (au lieu de 36) » ; « la
// grille s'arrête juste sous la dernière routine ». [phaseTop 50, routinesTop 111, barHeight 24, rowPitch 36, bottom 11 — remplacés.]
const DS = {
  monthRow: 22,
  /** Ligne des initiales des jours (L M M J V S D), sous les numéros : haut et hauteur (Figma PROG 19d : 395 − 358, 9). */
  weekdayTop: 37,
  weekdayRow: 9,
  dayRowEnd: 46,
  // Hermann, 20/12/2026 : « laisser un peu plus d'espace entre la ligne des jours et le cadre des phases » — cadres et barres descendus
  // de 3 (4 sous les initiales des jours au lieu de 1). [phaseTop 47, routinesTop 108 — remplacés.]
  phaseTop: 58,
  phaseHeight: 50,
  /** Haut de la première barre : 11 sous les phases (Figma 19b : 452 − 347). */
  routinesTop: 119,
  barHeight: 26,
  /**
   * Pas des routines : 36 (D-703, « Paliers sur la frise », Hermann, 17/12/2026 ; Figma PROG 19d : 470, 506, 542), le même avec ou sans
   * palier ; l'étiquette de palier fait partie de la routine. [30 (Figma 19b : 452, 482, 512, 542) — remplacé.]
   */
  rowPitch: 46,
  /** Hauteur de l'étiquette de palier, collée sous la barre (D-703, PROG 19d). */
  levelTag: 11,
  /**
   * D-727 : la grille s'arrête juste sous l'étiquette de palier de la dernière routine (l'étiquette fait partie de la routine, D-703).
   * [11 sous l'étiquette de la dernière routine (D-703) ; 11 sous la dernière barre (Figma 19b) — remplacés.]
   */
  bottom: 2,
  /** Cadre de phase en retrait de 2 de part et d'autre de son étendue (Figma) : la limite tombe au milieu de l'écart. */
  phaseInset: 2,
} as const;
/** Figma PROG 19b : délimitations, repos, jour courant, barres. */
const DS_DAY = "#E0E3EB";
/** Alternance des colonnes de jour (D-703, Figma PROG 19d : #FFFFFF40). */
const DS_ALTERNATE = "rgba(255, 255, 255, 0.25)";
const DS_PERIOD = "#9EA3B2";
const DS_PHASE = "#141414";
const DS_MONTH = "#4A4F61";
const DS_REST = "#EBEDF2";
const DS_TODAY = "#DBDEFF";
const DS_BAR = "#595E66";
/**
 * Phase sélectionnée (Hermann, 15/12/2026 : « Écran Programme, appui sur une phase : ne pas changer la couleur de fond, mais écrire le texte en bleu KODJO avec liseré bleu aussi plus épais ») : fond de la phase conservé, texte et liseré bleus, liseré de 2.
 * [Fond bleu clair des valeurs actives #E8EAFF, hachures #6157B8 — remplacés.]
 */
const SELECTED_BORDER_WIDTH = 2;

/** Phases de la frise au jour (cadres dans le tableau). */
export type DayStripPhases = {
  readonly items: readonly PhaseItem[];
  readonly selectedId: string | null;
  readonly onSelect: (id: string) => void;
  /**
   * D-703 (Hermann, 15/12/2026, PROG 19c) : petit « + » rond sur le bord droit de la phase sélectionnée, à la jonction avec la suivante ;
   * un toucher insère une phase juste après elle. [Petit cadre « + » au bout de la ligne des phases (ajout à la fin) ; premier « + » de
   * la phase unique (D-691) — remplacés.]
   */
  readonly onAddAfter: (id: string) => void;
  /** L'insertion après la phase sélectionnée est possible (sinon « + » gris, sans effet). */
  readonly addAfterAvailable: boolean;
  /** D-694 : couleur de chaque phase. */
  readonly colors?: ReadonlyMap<string, string>;
  /** D-703 : options du menu contextuel (appui long) de chaque phase, dans l'ordre ; vide : pas de menu. */
  readonly menu?: (id: string) => readonly PhaseMenuOption[];
  /** Menu contextuel natif (iOS) ; `false` : repli par la feuille d'actions (tests du geste). */
  readonly nativeMenu?: boolean;
};

/** D-703 : option du menu contextuel d'une phase. */
export type PhaseMenuOption = {
  readonly key: string;
  readonly label: string;
  readonly destructive: boolean;
  readonly run: () => void;
  /** Recette du 25/12/2026, point F : option grisée et inactive (« Phase terminée manuellement »). */
  readonly disabled?: boolean;
};

/**
 * D-703, repères de début et de fin (Hermann, 15/12/2026 : « la première barre verticale devrait avoir un symbole pour indiquer le
 * début, la dernière pour indiquer la fin (drapeau arrivée ?) » ; registre `da3fe6245` ; Figma PROG 19c, nœuds 14885:1428, 14885:1430,
 * 14876:27210, 14876:27252) : espace de 11 au-dessus de la ligne des mois ; barres du début et de la fin en trait foncé de 1, jusqu'en
 * haut de cet espace (mâts) ; drapeau bleu (départ) et drapeau à damier (arrivée) de 11 × 12, contre le bord droit du mât.
 */
const FLAG_SPACE = 11;
const FLAG_POLE = "#14141F";
const FLAG_WIDTH = 11;
/** Débord des drapeaux à droite de la frise (drapeau d'arrivée sur la dernière barre, dans la marge, comme Figma). */
const FLAG_OVERHANG = 13;
/** Tracés de Figma (« Repère — Début du programme », « Repère — Fin du programme »), repris tels quels. */
const START_FLAG_PATH = "M0 1.07158C3 -2.42842 6.5 4.07158 11 0.571584V8.57158C6.5 12.0716 3 5.07158 0 9.07158V1.07158Z";
const END_FLAG_PATH = "M0.3 1.37156C3.3 -2.12844 6.8 4.37156 11.3 0.871556V8.87156C6.8 12.3716 3.3 5.37156 0.3 9.37156V1.37156Z";
const END_FLAG_CHECKS =
  "M8.55 9.88533C8.25496 9.8851 7.96486 9.85389 7.67891 9.80037H8.55V9.88533ZM11.3 8.87166C10.6398 9.38513 10.0008 9.671 9.38203 9.80037H8.55V7.05037H11.3V8.87166ZM5.8 9.18025C4.83392 8.76428 3.91938 8.29479 3.05 8.14509V7.05037H5.8V9.18025ZM3.05 7.05134H0.3V4.30134H3.05V7.05134ZM8.55 7.05134H5.8V4.30134H8.55V7.05134ZM5.8 4.30134H3.05V1.55134H5.8V4.30134ZM11.3 4.30134H8.55V1.93904C9.08128 1.92062 9.62722 1.80625 10.1896 1.55134H11.3V4.30134ZM0.3 1.37166C1.17059 0.355964 2.08297 0.184019 3.05 0.363843V1.55037H0.3V1.37166ZM5.8 1.34724C5.98085 1.41795 6.16325 1.48687 6.34785 1.55037H5.8V1.34724Z";

/**
 * Mâts et drapeaux du début et de la fin du programme, au premier plan (devant la limite gauche grise de la vue) ; ils défilent avec
 * la frise. Le drapeau d'arrivée n'apparaît que lorsque la dernière barre est dans la vue.
 */
function DayStripEnds({ model, columns, dayWidth, height, view, scrollX }: { readonly model: ProgramPlanModel; readonly columns: number; readonly dayWidth: number; readonly height: number; readonly view: number; readonly scrollX: Animated.Value }) {
  const start = firstProgramIndex(model.dayOf, model.start, columns);
  const end = programEndIndex(model.dayOf, model.start, columns);
  const total = height + FLAG_SPACE;
  const svgWidth = 1 + FLAG_WIDTH + 1;
  const follow = Animated.multiply(scrollX, -1);
  // Mât de fin centré sur la limite du dernier jour (comme la limite qu'il recouvre) ; visible tant qu'il est dans la vue.
  const endLeft = end === null ? 0 : end * dayWidth - 0.5;
  const endOpacity = scrollX.interpolate({ inputRange: [endLeft - view - 1, endLeft - view], outputRange: [0, 1], extrapolate: "clamp" });
  return (
    <View style={[styles.dayEnds, { width: view + FLAG_OVERHANG, height: total }]} pointerEvents="none">
      {start === null ? null : (
        <Animated.View style={[styles.dayEnd, { left: start * dayWidth, transform: [{ translateX: follow }] }]} testID="program-plan-day-start-flag">
          <Svg width={svgWidth} height={total}>
            <Rect x={0} y={0} width={1} height={total} fill={FLAG_POLE} testID="program-plan-day-start-pole" />
            <G x={1} y={0}>
              <Path d={START_FLAG_PATH} fill={colors.primary} testID="program-plan-day-start-cloth" />
            </G>
          </Svg>
        </Animated.View>
      )}
      {end === null ? null : (
        <Animated.View style={[styles.dayEnd, { left: endLeft, opacity: endOpacity, transform: [{ translateX: follow }] }]} testID="program-plan-day-end-flag">
          <Svg width={svgWidth} height={total}>
            <Rect x={0} y={0} width={1} height={total} fill={FLAG_POLE} testID="program-plan-day-end-pole" />
            <G x={1 - 0.3} y={-0.3}>
              <Path d={END_FLAG_PATH} fill="#FFFFFF" stroke={FLAG_POLE} strokeWidth={0.6} testID="program-plan-day-end-cloth" />
              <Path d={END_FLAG_CHECKS} fill={FLAG_POLE} testID="program-plan-day-end-checks" />
            </G>
          </Svg>
        </Animated.View>
      )}
    </View>
  );
}

/** D-703, PROG 19c : diamètre du « + » rond de la phase sélectionnée. [Cadre « + » de 32 au bout de la ligne — remplacé.] */
const PHASE_ADD_SIZE = 24;

/**
 * Hermann, 30/12/2026 : « lorsqu'il n'y a pas de phase, la première routine se pose beaucoup trop bas […] La poser là où la première
 * phase serait posée avec le même espacement entre la routine et les jours de la semaine. » Sans phase, la première barre prend le haut
 * des cadres de phase. [Première barre toujours sous la ligne des phases, même vide — remplacé.]
 */
function routinesTopOf(hasPhases: boolean): number {
  return hasPhases ? DS.routinesTop : DS.phaseTop;
}

function dayStripHeight(rows: number, hasPhases: boolean): number {
  return routinesTopOf(hasPhases) + (Math.max(1, rows) - 1) * DS.rowPitch + DS.barHeight + DS.levelTag + DS.bottom;
}

function monthName(date: LocalDate, form: "long" | "short"): string {
  return parseLocalDate(date).toLocaleDateString(appLocaleTag, { month: form });
}

/** Grille de la frise au jour : repos, jour courant, limites (jour, période, mois, transition de phase), limite gauche. */
function DayGrid({ model, first, columns, dayWidth, height }: { readonly model: ProgramPlanModel; readonly first: LocalDate; readonly columns: number; readonly dayWidth: number; readonly height: number }) {
  const shapes = [];
  for (let index = 0; index < columns; index += 1) {
    const date = addDays(first, index);
    const day = model.dayOf(date);
    if (day === undefined) continue;
    const x = index * dayWidth;
    // D-703, alternance des colonnes (Hermann, 17/12/2026 ; Figma PROG 19d « Alternance — jour N ») : un jour sur deux à partir du premier
    // de la frise, blanc à 25 %, de la ligne des initiales jusqu'en bas ; repos et aujourd'hui gardent leur couleur.
    if (index % 2 === 0 && !day.rest && date !== model.today)
      shapes.push(<Rect key={`a${date}`} x={x} y={DS.weekdayTop} width={dayWidth} height={height - DS.weekdayTop} fill={DS_ALTERNATE} testID={`program-plan-alternate-${date}`} />);
    if (day.rest) shapes.push(<Rect key={`r${date}`} x={x} y={DS.monthRow} width={dayWidth} height={height - DS.monthRow} fill={DS_REST} />);
    if (date === model.today) shapes.push(<Rect key="today" x={x} y={DS.monthRow} width={dayWidth} height={height - DS.monthRow} fill={DS_TODAY} />);
  }
  for (const boundary of stripBoundaries(model.dayOf, first, columns, dayWidth)) {
    const x = boundary.x;
    if (boundary.monthStart)
      // Hermann, 13/12/2026 : « les barres verticales peuvent s'arrêter à hauteur du mois » — elles partent du haut du nom du mois.
      shapes.push(<Line key={`m${boundary.index}`} x1={x} y1={MONTH_LABEL_TOP} x2={x} y2={boundary.kind === "MONTH" ? height : DS.monthRow} stroke={DS_MONTH} strokeWidth={1} strokeDasharray="3 3" />);
    if (boundary.kind === "PHASE") shapes.push(<Line key={`p${boundary.index}`} x1={x} y1={DS.monthRow} x2={x} y2={height} stroke={DS_PHASE} strokeWidth={1} />);
    else if (boundary.kind === "PERIOD") shapes.push(<Line key={`q${boundary.index}`} x1={x} y1={DS.monthRow} x2={x} y2={height} stroke={DS_PERIOD} strokeWidth={1} />);
    else if (boundary.kind === "DAY") shapes.push(<Line key={`d${boundary.index}`} x1={x} y1={DS.dayRowEnd} x2={x} y2={height} stroke={DS_DAY} strokeWidth={0.5} />);
  }
  const left = firstProgramIndex(model.dayOf, first, columns);
  if (left !== null) shapes.push(<Line key="left" x1={left * dayWidth + 0.5} y1={0} x2={left * dayWidth + 0.5} y2={height} stroke={DS_PERIOD} strokeWidth={1} />);
  return (
    <Svg width={columns * dayWidth} height={height} style={StyleSheet.absoluteFill} pointerEvents="none" testID="program-plan-day-grid">
      {shapes}
    </Svg>
  );
}

type DayRun = { readonly start: number; readonly days: number };
/**
 * Barre d'une routine (24, contour gris foncé) ; coupures de repos grises à bords pointillés, à la hauteur de la barre.
 * D-711 (PROG 18c / 18d) : semaines allégées — séries réduites : fond en trame de points fins (1 px tous les 3 px, couleur de la barre
 * à 40 %), bords haut et bas en pointillé ; pause : barre coupée, morceaux reliés par un trait pointillé à mi-hauteur.
 */
function DayBar({
  width,
  dayWidth,
  rests,
  selected,
  lights = [],
  pauses = [],
  patternId = "dots",
}: {
  readonly width: number;
  readonly dayWidth: number;
  readonly rests: readonly DayRun[];
  readonly selected: boolean;
  readonly lights?: readonly DayRun[];
  readonly pauses?: readonly DayRun[];
  readonly patternId?: string;
}) {
  const h = DS.barHeight;
  const r = 7;
  const stroke = selected ? colors.primary : DS_BAR;
  const strokeWidth = selected ? 1.5 : 1;
  const half = strokeWidth / 2;
  if (pauses.length > 0) {
    // Morceaux hors pause, chacun une barre entière ; pointillé à mi-hauteur dans les coupures.
    const pieces = barPieces(width, dayWidth, pauses);
    return (
      <Svg width={width} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
        {pauses.map((run) => {
          const x0 = run.start * dayWidth;
          const x1 = Math.min(width, (run.start + run.days) * dayWidth);
          return <Line key={`p${run.start}`} x1={x0} y1={h / 2} x2={x1} y2={h / 2} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray="3 2" />;
        })}
        {pieces.map((piece) => (
          <Rect key={`m${piece.x0}`} x={piece.x0 + half} y={half} width={Math.max(0, piece.x1 - piece.x0 - strokeWidth)} height={h - strokeWidth} rx={r - half} fill="#FFFFFF" stroke={stroke} strokeWidth={strokeWidth} />
        ))}
      </Svg>
    );
  }
  const cuts = [];
  const dashed = (key: string, x0: number, x1: number) => {
    const atStart = x0 <= 0.01;
    const atEnd = x1 >= width - 0.01;
    const lineFrom = atStart ? r : x0;
    const lineTo = atEnd ? width - r : x1;
    if (lineTo > lineFrom) {
      cuts.push(<Line key={`t${key}`} x1={lineFrom} y1={half} x2={lineTo} y2={half} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray="3 2" />);
      cuts.push(<Line key={`b${key}`} x1={lineFrom} y1={h - half} x2={lineTo} y2={h - half} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray="3 2" />);
    }
    if (atStart)
      cuts.push(<Path key={`l${key}`} d={`M ${r} ${half} A ${r - half} ${r - half} 0 0 0 ${half} ${r} L ${half} ${h - r} A ${r - half} ${r - half} 0 0 0 ${r} ${h - half}`} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeDasharray="3 2" />);
    if (atEnd)
      cuts.push(<Path key={`e${key}`} d={`M ${width - r} ${half} A ${r - half} ${r - half} 0 0 1 ${width - half} ${r} L ${width - half} ${h - r} A ${r - half} ${r - half} 0 0 1 ${width - r} ${h - half}`} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeDasharray="3 2" />);
  };
  for (const run of lights) {
    const x0 = run.start * dayWidth;
    const x1 = Math.min(width, (run.start + run.days) * dayWidth);
    cuts.push(<Rect key={`w${run.start}`} x={x0} y={0} width={x1 - x0} height={h} fill="#FFFFFF" clipPath={`url(#${patternId}-clip)`} />);
    cuts.push(<Rect key={`d${run.start}`} x={x0} y={0} width={x1 - x0} height={h} fill={`url(#${patternId})`} clipPath={`url(#${patternId}-clip)`} testID={`${patternId}-light-${run.start}`} />);
    dashed(`d${run.start}`, x0, x1);
  }
  for (const run of rests) {
    const x0 = run.start * dayWidth;
    const x1 = Math.min(width, (run.start + run.days) * dayWidth);
    const atStart = x0 <= 0.01;
    const atEnd = x1 >= width - 0.01;
    cuts.push(<Rect key={`f${run.start}`} x={x0} y={0} width={x1 - x0} height={h} fill={DS_REST} />);
    const lineFrom = atStart ? r : x0;
    const lineTo = atEnd ? width - r : x1;
    if (lineTo > lineFrom) {
      cuts.push(<Line key={`t${run.start}`} x1={lineFrom} y1={half} x2={lineTo} y2={half} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray="3 2" />);
      cuts.push(<Line key={`b${run.start}`} x1={lineFrom} y1={h - half} x2={lineTo} y2={h - half} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray="3 2" />);
    }
    if (atStart)
      cuts.push(<Path key={`l${run.start}`} d={`M ${r} ${half} A ${r - half} ${r - half} 0 0 0 ${half} ${r} L ${half} ${h - r} A ${r - half} ${r - half} 0 0 0 ${r} ${h - half}`} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeDasharray="3 2" />);
    if (atEnd)
      cuts.push(<Path key={`e${run.start}`} d={`M ${width - r} ${half} A ${r - half} ${r - half} 0 0 1 ${width - half} ${r} L ${width - half} ${h - r} A ${r - half} ${r - half} 0 0 1 ${width - r} ${h - half}`} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeDasharray="3 2" />);
  }
  return (
    <Svg width={width} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      {lights.length > 0 ? (
        <Defs>
          <Pattern id={patternId} x={0} y={0} width={3} height={3} patternUnits="userSpaceOnUse">
            <Rect x={1} y={1} width={1} height={1} fill={stroke} fillOpacity={0.4} />
          </Pattern>
          <ClipPath id={`${patternId}-clip`}>
            <Rect x={0} y={0} width={width} height={h} rx={r} />
          </ClipPath>
        </Defs>
      ) : null}
      <Rect x={half} y={half} width={Math.max(0, width - strokeWidth)} height={h - strokeWidth} rx={r - half} fill="#FFFFFF" stroke={stroke} strokeWidth={strokeWidth} />
      {cuts}
    </Svg>
  );
}

/** D-711 : morceaux d'une barre coupée par les semaines allégées en pause, en points. */
function barPieces(width: number, dayWidth: number, pauses: readonly DayRun[]): readonly { readonly x0: number; readonly x1: number }[] {
  const pieces: { x0: number; x1: number }[] = [];
  let cursor = 0;
  for (const run of pauses) {
    const x0 = run.start * dayWidth;
    if (x0 > cursor) pieces.push({ x0: cursor, x1: x0 });
    cursor = Math.min(width, (run.start + run.days) * dayWidth);
  }
  if (cursor < width) pieces.push({ x0: cursor, x1: width });
  return pieces;
}

/**
 * D-703, « Paliers sur la frise » (Hermann, 17/12/2026 ; Figma PROG 19d `14902:27262`) : étiquette « P1 », « P2 »… collée sous la
 * barre au début de chaque palier — 7 pt demi-gras blanc sur #3A3D4A, hauteur 11, coins droits côté trait ; à sa gauche, un trait
 * vertical de la hauteur de l'étiquette, sans traverser la barre, de l'épaisseur et de la couleur du contour de la barre, ou de celles
 * du trait de la grille sur lequel il tombe s'il est plus foncé (transition de phase, limite de mois). Premier palier : juste après le
 * début de la barre (Figma : 8 après son bord). Étiquettes qui se toucheraient : tous les traits restent, seule la première du groupe
 * s'affiche, suivie de « + ».
 */
const LEVEL_TAG_FILL = "#3A3D4A";
/**
 * Hermann, 17/12/2026 : sous chaque barre de routine, dans la bande des étiquettes de palier, un petit cercle gris (3,5, #B3B5C2) centré
 * sur le jour de chaque occurrence de séance planifiée ; aucun cercle les jours de repos ; une étiquette de palier passe devant.
 */
const OCCURRENCE_DOT = 3.5;
const OCCURRENCE_DOT_FILL = "#B3B5C2";

/**
 * Hermann, 02/01/2027 (classe B) : une séance replanifiée (D-721) est « un point bleu au jour où la séance a été replanifiée, à la place
 * du point gris » sur la ligne de sa routine d'origine (`friseRows`) ; même taille ; un point gris du même jour est remplacé. Point bleu
 * posé dans toute la fenêtre affichée (la séance peut tomber hors de la barre d'origine), y compris un jour de repos.
 */
function DayOccurrenceDots({ routine, model, first, last, from, to, dayWidth, top }: { readonly routine: ProgramPlanModel["routines"][number]; readonly model: ProgramPlanModel; readonly first: LocalDate; readonly last: LocalDate; readonly from: LocalDate; readonly to: LocalDate; readonly dayWidth: number; readonly top: number }) {
  const live = routine.marks.filter((mark) => mark.state !== "DELETED");
  const replanned = new Set(live.filter((mark) => mark.replanned === true && mark.day >= first && mark.day <= last).map((mark) => mark.day));
  const days = [...new Set(live.filter((mark) => mark.replanned !== true && mark.day >= from && mark.day <= to && model.dayOf(mark.day)?.rest !== true).map((mark) => mark.day))].filter((day) => !replanned.has(day));
  if (days.length === 0 && replanned.size === 0) return null;
  const leftOf = (day: LocalDate) => daysBetween(first, day) * dayWidth + (dayWidth - OCCURRENCE_DOT) / 2;
  return (
    <View style={[styles.levelTags, { top }]} pointerEvents="none" testID={`program-plan-occurrences-${routine.routineId}`}>
      {days.map((day) => (
        <View key={day} style={[styles.occurrenceDot, { left: leftOf(day) }]} testID={`program-plan-occurrence-${routine.routineId}-${day}`} />
      ))}
      {[...replanned].map((day) => (
        <View key={`r${day}`} style={[styles.occurrenceDot, styles.replannedDot, { left: leftOf(day) }]} testID={`program-plan-replanned-${routine.routineId}-${day}`} />
      ))}
    </View>
  );
}
const LEVEL_TAG_PADDING = 2.5;
const LEVEL_FIRST_OFFSET = 8;

function DayLevelTags({
  routineId,
  starts,
  model,
  first,
  columns,
  dayWidth,
  barLeft,
  barWidth,
  from,
  top,
  selected,
}: {
  readonly routineId: string;
  readonly starts: readonly LevelStart[];
  readonly model: ProgramPlanModel;
  readonly first: LocalDate;
  readonly columns: number;
  readonly dayWidth: number;
  readonly barLeft: number;
  readonly barWidth: number;
  readonly from: LocalDate;
  readonly top: number;
  readonly selected: boolean;
}) {
  const kinds = new Map(stripBoundaries(model.dayOf, first, columns, dayWidth).map((boundary) => [boundary.index, boundary.kind] as const));
  const barStroke = selected ? colors.primary : DS_BAR;
  const barStrokeWidth = selected ? 1.5 : 1;
  const barEnd = barLeft + barWidth;
  type Tag = { readonly rank: number; readonly x: number; readonly color: string; readonly width: number; readonly key: string };
  const tags: Tag[] = [];
  for (const start of starts) {
    const index = daysBetween(first, start.date);
    const x = start.date <= from ? barLeft + LEVEL_FIRST_OFFSET : Math.max(barLeft + LEVEL_FIRST_OFFSET, index * dayWidth - barStrokeWidth / 2);
    if (x >= barEnd) continue;
    const kind = start.date <= from ? undefined : kinds.get(index);
    const grid = kind === "PHASE" ? DS_PHASE : kind === "MONTH" ? DS_MONTH : null;
    tags.push({ rank: start.rank, x, color: grid ?? barStroke, width: grid === null ? barStrokeWidth : 1, key: `${start.date}-${start.rank}` });
  }
  const label = (rank: number, more: boolean) => `${fillTemplate(strings.programs.levels.levelColumn, { rank: String(rank) })}${more ? "+" : ""}`;
  const labelWidth = (text: string) => estimateTextWidth(text, 7) + 2 * LEVEL_TAG_PADDING;
  // Regroupement : une étiquette qui toucherait celle affichée avant elle est masquée et ajoute « + » à la première du groupe.
  const shown: { tag: Tag; more: boolean }[] = [];
  for (const tag of tags) {
    const previous = shown[shown.length - 1];
    if (previous !== undefined && tag.x <= previous.tag.x + previous.tag.width + labelWidth(label(previous.tag.rank, true))) previous.more = true;
    else shown.push({ tag, more: false });
  }
  return (
    <View style={[styles.levelTags, { top }]} pointerEvents="none" testID={`program-plan-levels-${routineId}`}>
      {tags.map((tag) => (
        <View key={`t${tag.key}`} style={[styles.levelTrait, { left: tag.x, width: tag.width, backgroundColor: tag.color }]} testID={`program-plan-level-trait-${routineId}-${tag.rank}`} />
      ))}
      {shown.map(({ tag, more }) => (
        <View key={`l${tag.key}`} style={[styles.levelTag, { left: tag.x + tag.width }]} testID={`program-plan-level-${routineId}-${tag.rank}`}>
          <Text style={styles.levelTagText} numberOfLines={1}>
            {label(tag.rank, more)}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Cadres des phases dans le tableau (fond blanc ; phase sélectionnée sur fond bleu clair), nom et durée centrés. */
function DayPhaseFrames({
  model,
  dayWidth,
  columns,
  phases,
  scrollX,
  view,
}: {
  readonly model: ProgramPlanModel;
  readonly dayWidth: number;
  readonly columns: number;
  readonly phases: DayStripPhases;
  readonly scrollX: Animated.Value;
  readonly view: number;
}) {
  const frames = phaseFrames(model.dayOf, model.start, columns, dayWidth);
  const byId = new Map(phases.items.map((item) => [item.id, item]));
  const menuOptions = (id: string) => phases.menu?.(id) ?? [];
  const nativeMenu = Platform.OS === "ios" && phases.nativeMenu !== false;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none" testID="program-phases">
      {frames.map((frame) => {
        const item = byId.get(frame.phaseId);
        if (item === undefined) return null;
        const selected = item.id === phases.selectedId;
        // D-694 (PROG 19b) : fond du cadre = couleur de la phase ; texte foncé ou blanc selon le contraste. Phase sélectionnée (15/12/2026) :
        // même fond, texte et liseré bleus. [Phase sélectionnée sur fond bleu clair — remplacé.]
        const fill = phases.colors?.get(item.id);
        const fillStyle = fill === undefined ? null : { backgroundColor: fill, borderColor: fill };
        const onDark = !selected && fill !== undefined && phaseTextTone(fill) === "LIGHT";
        const box = { left: frame.x + DS.phaseInset, width: Math.max(0, frame.width - 2 * DS.phaseInset) };
        // Nom et durée centrés sur la partie visible du cadre (phase coupée par le bord de la vue).
        // Nom en petites capitales (Hermann, 13/12/2026) : largeur estimée sur les capitales réduites.
        const textWidth = Math.max(estimateTextWidth(item.name.toLocaleUpperCase(appLocaleTag), 12 * SMALL_CAPS_SCALE) + 3, estimateTextWidth(item.durationText, 11));
        const shift = scrollX.interpolate({ ...visibleCenterTrack(box.left, box.width, view, textWidth), extrapolate: "clamp" });
        const text = (
          <Animated.View style={[styles.dayPhaseText, { transform: [{ translateX: shift }] }]}>
            <PhaseName name={item.name} size={12} style={[styles.dayPhaseName, selected ? styles.dayPhaseNameSelected : null, onDark ? styles.onDarkPhase : null]} numberOfLines={1} testID={`program-phase-${item.id}-name`} />
            <Text style={[styles.dayPhaseDuration, onDark ? styles.onDarkPhase : null, selected ? styles.phaseTextSelected : null]} numberOfLines={1}>
              {item.durationText}
            </Text>
          </Animated.View>
        );
        const cell = (
          <Pressable
            onPress={() => phases.onSelect(item.id)}
            onLongPress={menuOptions(item.id).length > 0 && !nativeMenu ? () => openFallbackMenu(item.name, menuOptions(item.id)) : undefined}
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, ${item.durationText}`}
            accessibilityState={{ selected }}
            style={nativeMenu && menuOptions(item.id).length > 0 ? [styles.dayPhaseInMenu, { width: box.width }, fillStyle, selected ? styles.dayPhaseSelected : null] : [styles.dayPhase, box, fillStyle, selected ? styles.dayPhaseSelected : null]}
            testID={`program-phase-${item.id}`}
          >
            {text}
          </Pressable>
        );
        // Une phase peut avoir plusieurs cadres : jours hors programme au milieu (début déplacé ou prolongation après coup, nouvelle
        // version du réglage). Clé par cadre (recette du 13/12/2026 : « Encountered two children with the same key, `phase-1` »).
        const key = `${frame.phaseId}@${frame.firstIndex}`;
        const options = menuOptions(item.id);
        // D-703 : appui long, menu contextuel natif iOS (`ContextMenu` d'`@expo/ui`, même voie que la galerie des médias).
        if (nativeMenu && options.length > 0)
          return (
            <Host key={key} style={[styles.dayPhaseMenuHost, box]} testID={`program-phase-${item.id}-menu`}>
              <ContextMenu modifiers={[contentShape(shapes.roundedRectangle({ cornerRadius: 7 }), "contextMenuPreview")]}>
                <ContextMenu.Items>
                  <Section title={item.name}>
                    {options.map((option) => (
                      <SwiftUIButton
                        key={option.key}
                        label={option.label}
                        role={option.destructive ? "destructive" : "default"}
                        modifiers={option.disabled === true ? [swiftUIDisabled(true)] : []}
                        onPress={option.disabled === true ? undefined : option.run}
                        testID={`program-phase-${item.id}-menu-${option.key}`}
                      />
                    ))}
                  </Section>
                </ContextMenu.Items>
                <ContextMenu.Trigger>
                  <RNHostView matchContents>{cell}</RNHostView>
                </ContextMenu.Trigger>
              </ContextMenu>
            </Host>
          );
        return <Fragment key={key}>{cell}</Fragment>;
      })}
    </View>
  );
}

/**
 * « + » de la phase sélectionnée (D-703, PROG 19c) : rond sur le bord droit de la phase (dernier cadre), centré sur la jonction avec la
 * suivante, collé au bord droit de la vue si ce bord sort de la fenêtre. Recette du 15/12/2026, constat o (Hermann : « le signe plus de
 * la dernière phase n'est pas positionné correctement (centrage horizontal sur le bord droit de la carte de la phase) ») : posé dans un
 * calque au-dessus de la frise (comme les drapeaux), qui déborde à droite de la vue d'une demi-largeur ; le « + » de la dernière phase
 * reste centré sur le bord droit du programme. [Dans le contenu défilant, ramené dans le tableau au bout de la ligne — remplacé.]
 * Recette du 17/12/2026 (autres remarques, d — Hermann : « vue Plan jour : le signe plus de la dernière phase n'est à positionné
 * correctement lorsqu'on fait défiler les phases (il se détache du bord droit de la carte de la phase) ») : le « + » de la dernière
 * phase suit toujours le bord droit de sa carte pendant le défilement, et sort de la vue avec lui. [Dernière phase : « + » retenu au
 * bord droit de la vue quand le bord de la carte en sort — remplacé ; inchangé pour les autres phases.]
 * Recette du 17/12/2026 (Hermann : « Le bouton + se décroche du bord de sa phase », choix A) : le « + » de toute phase sélectionnée suit
 * le bord droit de sa carte pendant le défilement, et sort de la vue avec lui. [Phases autres que la dernière : « + » retenu au bord
 * droit de la vue (constat o) — remplacé.]
 */
function DayPhaseAdd({
  model,
  dayWidth,
  columns,
  phases,
  scrollX,
  view,
  height,
}: {
  readonly model: ProgramPlanModel;
  readonly dayWidth: number;
  readonly columns: number;
  readonly phases: DayStripPhases;
  readonly scrollX: Animated.Value;
  readonly view: number;
  readonly height: number;
}) {
  const frames = phaseFrames(model.dayOf, model.start, columns, dayWidth);
  const known = new Set(phases.items.map((item) => item.id));
  const selectedFrame = frames.reduce<(typeof frames)[number] | null>(
    (best, frame) => (frame.phaseId !== phases.selectedId || !known.has(frame.phaseId) ? best : best === null || frame.x > best.x ? frame : best),
    null,
  );
  if (selectedFrame === null) return null;
  const half = PHASE_ADD_SIZE / 2;
  const edge = selectedFrame.x + selectedFrame.width;
  const shift = Animated.multiply(scrollX, -1);
  return (
    <View style={[styles.dayPhaseAddLayer, { width: view + half, height }]} pointerEvents="box-none" testID="program-phases-add-layer">
      <Animated.View style={[styles.dayPhaseAddAfter, { left: edge - half, transform: [{ translateX: shift }] }]} testID="program-phases-add-slot">
        <Pressable
          onPress={phases.addAfterAvailable ? () => phases.onAddAfter(selectedFrame.phaseId) : undefined}
          accessibilityRole="button"
          accessibilityLabel={strings.programs.phases.addAfter}
          accessibilityState={{ disabled: !phases.addAfterAvailable }}
          hitSlop={10}
          style={[styles.dayPhaseAddCircle, phases.addAfterAvailable ? null : styles.dayPhaseAddCircleUnavailable]}
          testID="program-phases-add"
        >
          <Text style={[styles.dayPhaseAddPlus, phases.addAfterAvailable ? null : styles.dayPhasePlusUnavailable]}>+</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

/** Repli hors iOS (et tests) du menu d'une phase : feuille d'actions native ou alerte. */
function openFallbackMenu(title: string, options: readonly PhaseMenuOption[]) {
  if (Platform.OS === "ios") {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title,
        options: [...options.map((option) => option.label), strings.programs.phases.cancel],
        cancelButtonIndex: options.length,
        destructiveButtonIndex: options.findIndex((option) => option.destructive),
        disabledButtonIndices: options.flatMap((option, index) => (option.disabled === true ? [index] : [])),
      },
      (index) => (options[index]?.disabled === true ? undefined : options[index]?.run()),
    );
    return;
  }
  Alert.alert(title, undefined, [...options.filter((option) => option.disabled !== true).map((option) => ({ text: option.label, style: option.destructive ? ("destructive" as const) : ("default" as const), onPress: option.run })), { text: strings.programs.phases.cancel, style: "cancel" as const }]);
}

/** Contenu de la frise au jour (tout le programme) ; mémorisé pour que le défilement ne le recalcule pas. */
const DayStripContent = memo(function DayStripContent({
  model,
  dayWidth,
  columns,
  height,
  view,
  scrollX,
  selectedRoutineId,
  onSelectRoutine,
  dayPhases,
  levelStarts,
}: {
  readonly model: ProgramPlanModel;
  readonly dayWidth: number;
  readonly columns: number;
  readonly height: number;
  readonly view: number;
  readonly scrollX: Animated.Value;
  readonly selectedRoutineId: string | null;
  readonly onSelectRoutine: (routineId: string) => void;
  readonly dayPhases: DayStripPhases | undefined;
  readonly levelStarts: ReadonlyMap<string, readonly LevelStart[]> | undefined;
}) {
  const first = model.start;
  const last = addDays(first, columns - 1);
  const months = monthLabels(model.dayOf, first, columns, dayWidth, monthName, (text) => estimateTextWidth(text, 13));
  const dayLabels = [];
  for (let index = 0; index < columns; index += 1) {
    const date = addDays(first, index);
    if (model.dayOf(date)?.periodStart === true)
      dayLabels.push(
        <Text key={date} style={[styles.dayAxis, { left: index * dayWidth + 2.5 }]} numberOfLines={1} testID={`program-plan-day-label-${date}`}>
          {parseLocalDate(date).getDate()}
        </Text>,
      );
  }
  // D-703 : initiale du jour de chaque colonne (7 pt, gris) ; le lundi en demi-gras plus foncé (semaines calendaires).
  const weekdays = [];
  for (let index = 0; index < columns; index += 1) {
    const date = addDays(first, index);
    const weekday = (parseLocalDate(date).getDay() + 6) % 7;
    weekdays.push(
      <Text key={date} style={[styles.dayWeekday, weekday === 0 ? styles.dayWeekdayMonday : null, { left: index * dayWidth, width: dayWidth }]} numberOfLines={1} testID={`program-plan-weekday-${date}`}>
        {strings.planning.weekdayLetters[weekday]}
      </Text>,
    );
  }
  return (
    <View style={{ width: columns * dayWidth, height }}>
      <DayGrid model={model} first={first} columns={columns} dayWidth={dayWidth} height={height} />
      {months.map((month) => {
        // Nom du mois collé au bord gauche de la vue tant que le mois y est visible (D-633 : aligné sur le début du mois).
        const width = Math.min(month.width, estimateTextWidth(month.text, 13) + 2);
        const start = month.x - MONTH_LABEL_OFFSET;
        const shift = scrollX.interpolate({ ...stickyTrack(start, month.width - width), extrapolate: "clamp" });
        return (
          <Animated.Text
            key={month.date}
            style={[styles.monthLabel, { left: month.x, width, transform: [{ translateX: shift }] }]}
            numberOfLines={1}
            ellipsizeMode="clip"
            testID={`program-plan-month-${month.date}`}
          >
            {month.text}
          </Animated.Text>
        );
      })}
      {dayLabels}
      {weekdays}
      {dayPhases === undefined ? null : <DayPhaseFrames model={model} dayWidth={dayWidth} columns={columns} phases={dayPhases} scrollX={scrollX} view={view} />}
      {friseRows(model.routines).map((routine, row) => {
        const from = routine.start < first ? first : routine.start;
        const to = routine.end > last ? last : routine.end;
        if (to < from) return null;
        const left = daysBetween(first, from) * dayWidth;
        const length = daysBetween(from, to) + 1;
        const barWidth = length * dayWidth;
        const runs = deloadRuns(routine.deload, from, to, length);
        const pauses = runs.filter((run) => run.mode === "PAUSE");
        const lights = runs.filter((run) => run.mode !== "PAUSE");
        // D-711 : jours en pause hors des coupures de repos (la barre y est coupée).
        const paused = new Set(pauses.flatMap((run) => Array.from({ length: run.days }, (_, offset) => run.start + offset)));
        const rests = restRuns(model.dayOf, from, to, length).filter((run) => !paused.has(run.start));
        // Hermann, 20/12/2026 (« sur les phases allégées, le nom de la routine ne doit pas apparaître, sinon on ne voit plus la séparation ») :
        // le nom n'est posé que sur les morceaux de charge — semaines en pause et semaines allégées exclues. [Pauses seules — remplacé.]
        const gaps = [...pauses, ...lights].sort((a, b) => a.start - b.start);
        const pieces = gaps.length === 0 ? null : barPieces(barWidth, dayWidth, gaps);
        const selected = routine.routineId === selectedRoutineId;
        const rowTop = routinesTopOf(dayPhases !== undefined) + row * DS.rowPitch;
        const titleWidth = Math.max(0, barWidth - 12);
        // Titre collé au bord gauche de la vue quand la barre commence avant (il reste dans la barre).
        const shift = scrollX.interpolate({ ...stickyTrack(left, titleWidth - Math.min(titleWidth, estimateTextWidth(routine.name, 10.5) + 4)), extrapolate: "clamp" });
        const starts = levelStarts?.get(routine.routineId) ?? [];
        return (
          <Fragment key={routine.routineId}>
          <Pressable
            onPress={() => onSelectRoutine(routine.routineId)}
            accessibilityRole="button"
            accessibilityLabel={routine.name}
            accessibilityState={{ selected }}
            style={[styles.rowBox, { top: rowTop, height: DS.barHeight }]}
            testID={`program-plan-routine-${routine.routineId}`}
          >
            <View style={{ position: "absolute", left, top: 0, width: barWidth, height: DS.barHeight, overflow: "hidden" }} pointerEvents="none" testID={`program-plan-bar-${routine.routineId}`}>
              <DayBar width={barWidth} dayWidth={dayWidth} rests={rests} selected={selected} lights={lights} pauses={pauses} patternId={`light-${routine.routineId}`} />
              {/* Titre dans la barre, à 6 du bord, tronqué par « … » (nom complet dans la carte) ; aucune marque de séance (PROG 19b). */}
              {pieces === null ? (
                <Animated.Text
                  style={[styles.dayRoutineName, { width: titleWidth, transform: [{ translateX: shift }] }]}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  testID={`program-plan-routine-name-${routine.routineId}`}
                >
                  {routine.name}
                </Animated.Text>
              ) : (
                // D-711 (PROG 18d) : nom repris sur chaque morceau de charge.
                pieces.map((piece, index) => (
                  <Text
                    key={piece.x0}
                    style={[styles.dayRoutineName, { left: piece.x0 + 6, width: Math.max(0, piece.x1 - piece.x0 - 12) }]}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    testID={index === 0 ? `program-plan-routine-name-${routine.routineId}` : `program-plan-routine-name-${routine.routineId}-${index}`}
                  >
                    {routine.name}
                  </Text>
                ))
              )}
              {/* D-711 (PROG 18c) : badge « −50 % » sur fond blanc, texte de la couleur de la barre, au milieu de la semaine allégée. */}
              {lights.map((run) => {
                const text = fillTemplate(strings.programs.plan.routineCard.deloadBadge, { n: String(run.mode) });
                const badgeWidth = estimateTextWidth(text, 8) + 6;
                const center = (run.start + run.days / 2) * dayWidth;
                return (
                  <View key={`badge${run.start}`} style={[styles.deloadBadge, { left: center - badgeWidth / 2, width: badgeWidth }]} testID={`program-plan-deload-${routine.routineId}-${run.start}`}>
                    <Text style={[styles.deloadBadgeText, { color: selected ? colors.primary : DS_BAR }]} numberOfLines={1}>
                      {text}
                    </Text>
                  </View>
                );
              })}
            </View>
          </Pressable>
          <DayOccurrenceDots routine={routine} model={model} first={first} last={last} from={from} to={to} dayWidth={dayWidth} top={rowTop + DS.barHeight} />
          {starts.length === 0 ? null : (
            <DayLevelTags routineId={routine.routineId} starts={starts} model={model} first={first} columns={columns} dayWidth={dayWidth} barLeft={left} barWidth={barWidth} from={from} top={rowTop + DS.barHeight} selected={selected} />
          )}
          </Fragment>
        );
      })}
    </View>
  );
});

/**
 * Frise au jour à défilement continu (Hermann, 13/12/2026 : « Déplacement fluide, arrêt avec un ralenti, pas brutalement ») :
 * défilement horizontal natif, avec élan et ralenti, arrêt en douceur sur un début de semaine (semaines comptées depuis le début du
 * programme, comme les flèches) ; le titre suit la plage visible pendant le défilement ; les flèches font défiler en douceur d'une
 * semaine. [Glissement par saut d'une semaine à la fin du geste — remplacé.]
 */
function DayStrip({ model, window, width, selectedRoutineId, onSelectRoutine, dayPhases, onScrollWindow, onLiveFirst, levelStarts }: ProgramPlanProps & { readonly width: number; readonly onLiveFirst: (first: LocalDate) => void }) {
  const columns = dayStripLength(model.start, model.end);
  const visibleColumns = dayStripVisibleColumns(columns);
  const dayWidth = width / visibleColumns;
  const height = dayStripHeight(friseRows(model.routines).length, dayPhases !== undefined);
  const week = 7 * dayWidth;
  const target = daysBetween(model.start, window.first) * dayWidth;
  const [scrollX] = useState(() => new Animated.Value(target));
  const scrollRef = useRef<ScrollView>(null);
  // Position, semaine courante et geste de l'utilisateur en cours (seul à donner le retour haptique, pas les flèches ni la mesure).
  const [tracker] = useState(() => new WeekScrollTracker(target, week));
  const lastWeek = Math.round((columns - visibleColumns) / 7);
  useEffect(() => {
    tracker.configure(week, lastWeek, (index, touching) => {
      // Hermann, 13/12/2026 : « Avec un retour haptique à chaque semaine passée. » (même retour que les roulettes).
      if (touching) Haptics.selectionAsync().catch(() => undefined);
      onLiveFirst(addDays(model.start, index * 7));
    });
  }, [tracker, week, lastWeek, model.start, onLiveFirst]);
  const shownWidth = useRef(width);
  // Plage choisie ailleurs (flèches, changement de vue) : défilement en douceur jusqu'à elle ; largeur mesurée : sans animation.
  useEffect(() => {
    const animated = shownWidth.current === width;
    shownWidth.current = width;
    if (Math.abs(tracker.offset - target) < 1) return;
    scrollRef.current?.scrollTo({ x: target, y: 0, animated });
  }, [tracker, target, width]);
  // Défilement suivi sur le fil natif (libellés collants, noms des phases) ; titre mis à jour à chaque semaine franchie.
  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
        useNativeDriver: true,
        listener: (event: NativeSyntheticEvent<NativeScrollEvent>) => tracker.move(event.nativeEvent.contentOffset.x),
      }),
    [scrollX, tracker],
  );
  // Fin du défilement (après l'élan) : la plage visible devient la plage du plan (titre, flèches).
  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const first = addDays(model.start, tracker.settle(event.nativeEvent.contentOffset.x) * 7);
    if (first !== window.first) onScrollWindow?.(first);
  };
  return (
    <View style={[styles.dayStrip, { height: height + FLAG_SPACE }]} testID="program-plan-day">
      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentOffset={{ x: target, y: 0 }}
        scrollEnabled={columns > visibleColumns}
        snapToInterval={week}
        // Hermann, 13/12/2026 : « se déplacer de plus d'une semaine à la fois, si mon mouvement de glisser est plus rapide ou ample » :
        // l'arrêt est la semaine la plus proche du point où l'élan mène (plusieurs semaines si le geste est rapide ou ample).
        disableIntervalMomentum={false}
        onScrollBeginDrag={() => {
          tracker.begin();
        }}
        decelerationRate="normal"
        directionalLockEnabled
        scrollEventThrottle={16}
        onScroll={onScroll}
        onMomentumScrollEnd={settle}
        onScrollEndDrag={(event) => {
          // Sans élan (geste lent), il n'y aura pas de fin d'élan : la position est déjà celle d'arrêt.
          if (Math.abs(event.nativeEvent.velocity?.x ?? 0) < 0.05) settle(event);
        }}
        style={{ width, height, marginTop: FLAG_SPACE }}
        testID="program-plan-day-scroll"
      >
        <DayStripContent
          model={model}
          dayWidth={dayWidth}
          columns={columns}
          height={height}
          view={width}
          scrollX={scrollX}
          selectedRoutineId={selectedRoutineId}
          onSelectRoutine={onSelectRoutine}
          dayPhases={dayPhases}
          levelStarts={levelStarts}
        />
      </Animated.ScrollView>
      {/* Limite gauche de la frise, au bord de la vue : elle monte jusqu'à la ligne des mois (D-633). */}
      <View style={styles.dayLeftLimit} pointerEvents="none" />
      <DayStripEnds model={model} columns={columns} dayWidth={dayWidth} height={height} view={width} scrollX={scrollX} />
      {dayPhases === undefined ? null : <DayPhaseAdd model={model} dayWidth={dayWidth} columns={columns} phases={dayPhases} scrollX={scrollX} view={width} height={height} />}
    </View>
  );
}

function MonthView({ model, window, width, phaseNames, selectedDay, onSelectDay, dayPhases, phaseColors }: ProgramPlanProps & { readonly width: number }) {
  // Recette du 12/12/2026 (Hermann : « Un programme sans phase à en faite une seule phase réelle - qui porte le nom du programme. » ;
  // « Et du coup, dans la vue calendrier on doit voir le bandeau de la phase. ») : sans phase, chaque jour du programme porte le bandeau
  // de la phase unique, au nom du programme.
  // Toujours au moins une phase (P-1, 12/12/2026) : la phase unique a son bandeau, à son nom (celui du programme s'il est vide, P-2).
  // PROG 21 (Hermann, 13/12/2026, D-633 « Calendrier ») : chaque semaine est une bande blanche, séparée de la suivante par 8 ; une seule
  // ligne par jour sous le numéro : la bande de phase (20), qui porte les pastilles, alignées à droite ; nom de la phase une seule fois
  // par mois affiché ; repos hachuré sur la bande seulement ; aujourd'hui et jour sélectionné sur le haut de la case.
  const phaseOf = (day: ReturnType<typeof model.dayOf>) => (day === null || day === undefined ? null : day.phaseId);
  const nameOf = (phase: string) => phaseNames.get(phase) ?? "";
  const selectedPhase = dayPhases?.selectedId ?? null;
  // D-694 (PROG 21) : fond des bandes = couleur de la phase ; hachures des repos dans sa version foncée, ton sur ton. Phase sélectionnée
  // (15/12/2026) : même fond et mêmes hachures, nom et liseré bleus. [#E8EAFF, hachures #6157B8 — remplacé.]
  const colorOf = (phase: string) => phaseColors?.get(phase) ?? MONTH_BAND;
  const cell = width / 7;
  const weeks = monthWeeks(window.first);
  const month = window.first.slice(0, 7);
  const nameDays = monthPhaseNameDays(model, window.first);
  const fit = monthDotsFit(cell);
  const rows = weeks.map((week) => {
    const days = week.map((date) => model.dayOf(date));
    const phases = days.map(phaseOf);
    return { days, phases, rests: days.map((day) => day?.rest === true), continuesAfter: phases[6] !== null && phaseOf(model.dayOf(addDays(week[6]!, 1))) === phases[6] };
  });
  // Noms des phases (13/12/2026) : par-dessus les pastilles ; ce qui ne tient pas dans la semaine reprend le lundi suivant.
  const names: { readonly date: LocalDate; readonly phase: string; readonly segment: MonthNameSegment }[][] = weeks.map(() => []);
  type Carry = { readonly phase: string; readonly text: string; readonly initial: boolean };
  let carry = null as Carry | null;
  for (let weekIndex = 0; weekIndex < weeks.length; weekIndex += 1) {
    const week = weeks[weekIndex]!;
    const row = rows[weekIndex]!;
    const place = (column: number, phase: string, text: string, initial: boolean) => {
      const result = monthNameRow({ cell, column, phases: row.phases, rests: row.rests, continuesAfter: row.continuesAfter, text, initial });
      if (result.segment !== null) names[weekIndex]!.push({ date: week[column]!, phase, segment: result.segment });
      return result.rest === null ? null : { phase, text: result.rest, initial: initial && result.segment === null };
    };
    const pending = carry;
    carry = pending !== null && row.phases[0] === pending.phase ? place(0, pending.phase, pending.text, pending.initial) : null;
    week.forEach((date, column) => {
      const phase = nameDays.get(date);
      if (phase !== undefined) carry = place(column, phase, nameOf(phase), true) ?? carry;
    });
  }
  return (
    <View testID="program-plan-month">
      <View style={styles.weekdays}>
        {t.weekdays.map((label, index) => (
          <Text key={index} style={[styles.weekday, { width: cell }]}>
            {label}
          </Text>
        ))}
      </View>
      {weeks.map((week, weekIndex) => {
        const { days, phases } = rows[weekIndex]!;
        return (
          <View key={week[0]} style={[styles.monthWeek, weekIndex > 0 ? styles.monthWeekGap : null]} testID={`program-plan-week-${week[0]}`}>
            {week.map((date, index) => {
              const day = days[index];
              // Jours des mois voisins et jours hors du programme : atténués, sans bande hors du programme (pas de phase).
              const muted = date.slice(0, 7) !== month || day === undefined;
              const marks = model.marksOn(date).slice(0, fit);
              const previous = index > 0 ? days[index - 1] : model.dayOf(addDays(date, -1));
              const next = index < 6 ? days[index + 1] : model.dayOf(addDays(date, 1));
              const phase = phases[index]!;
              const opensLeft = phase !== null && phaseOf(previous) === phase;
              const opensRight = phase !== null && phaseOf(next) === phase;
              const selected = date === selectedDay;
              const today = date === model.today;
              const inSelectedPhase = phase !== null && phase === selectedPhase;
              return (
                <Pressable
                  key={date}
                  onPress={() => onSelectDay(date)}
                  accessibilityRole="button"
                  accessibilityLabel={parseLocalDate(date).toLocaleDateString(appLocaleTag, { weekday: "long", day: "numeric", month: "long" })}
                  accessibilityState={{ selected }}
                  style={[styles.monthCell, { width: cell }]}
                  testID={`program-plan-day-${date}`}
                >
                  {selected || today ? (
                    <View style={[styles.dayTop, selected ? styles.dayTopSelected : styles.dayTopToday]} testID={selected ? `program-plan-selected-${date}` : `program-plan-today-${date}`} />
                  ) : null}
                  <Text style={[styles.dayNumber, muted ? styles.dayOutside : null, today ? styles.dayToday : null, selected ? styles.daySelected : null]}>{parseLocalDate(date).getDate()}</Text>
                  {phase !== null ? (
                    <View
                      style={[styles.band, { backgroundColor: colorOf(phase) }, inSelectedPhase ? styles.bandSelected : null, opensLeft ? styles.bandOpenLeft : null, opensRight ? styles.bandOpenRight : null]}
                      testID={`program-plan-band-${date}`}
                    />
                  ) : null}
                  {day?.rest === true ? (
                    <Hatch
                      left={phase !== null && !opensLeft ? MONTH_BAND_INSET : 0}
                      width={cell - (phase !== null && !opensLeft ? MONTH_BAND_INSET : 0) - (phase !== null && !opensRight ? MONTH_BAND_INSET : 0)}
                      color={phase !== null && phaseColors?.has(phase) === true ? phaseDarkColor(colorOf(phase)) : HATCH}
                      testID={`program-plan-rest-${date}`}
                    />
                  ) : null}
                  {marks.length > 0 ? (
                    <View style={styles.monthDots} testID={`program-plan-dots-${date}`}>
                      {marks.map((mark) => (
                        <PlanMarkDot key={mark.key} state={mark.state} size={MONTH_DOT} ring />
                      ))}
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
            {/* Séparations des jours (13/12/2026) : dans la semaine seulement, plus marquées, par-dessus les bandes de phase mais sans
                couper leur liseré, qui reste continu. [Sous les bandes, 0,5 — remplacé.] */}
            {week.slice(1).map((date, index) => {
              const left = (index + 1) * cell - DAY_SEPARATOR_WIDTH / 2;
              const crossesBand = phases[index] !== null && phases[index] === phases[index + 1];
              const border = crossesBand && phases[index] === selectedPhase ? SELECTED_BORDER_WIDTH : BAND_BORDER_WIDTH;
              if (!crossesBand) return <View key={date} style={[styles.daySeparator, { left, top: 0, height: MONTH_WEEK_HEIGHT }]} pointerEvents="none" testID={`program-plan-separator-${date}`} />;
              return (
                <Fragment key={date}>
                  <View style={[styles.daySeparator, { left, top: 0, height: MONTH_BAND_TOP }]} pointerEvents="none" testID={`program-plan-separator-${date}`} />
                  <View style={[styles.daySeparator, { left, top: MONTH_BAND_TOP + border, height: MONTH_BAND_HEIGHT - border * 2 }]} pointerEvents="none" testID={`program-plan-separator-band-${date}`} />
                  <View style={[styles.daySeparator, { left, top: MONTH_BAND_TOP + MONTH_BAND_HEIGHT, height: MONTH_WEEK_HEIGHT - MONTH_BAND_TOP - MONTH_BAND_HEIGHT }]} pointerEvents="none" />
                </Fragment>
              );
            })}
            {/* Noms des phases, par-dessus les bandes, les hachures et les pastilles. */}
            {names[weekIndex]!.map(({ date, phase, segment }) => (
              <View
                key={`name-${date}`}
                pointerEvents="none"
                style={[
                  styles.bandNameBox,
                  { left: segment.left, maxWidth: segment.maxWidth },
                  segment.pill ? [styles.bandNamePill, { backgroundColor: colorOf(phase) }] : null,
                ]}
                testID={`program-plan-band-name-${date}`}
              >
                {segment.initial ? (
                  <PhaseName name={segment.text} label={nameOf(phase)} size={MONTH_NAME_SIZE} style={[styles.bandName, phase === selectedPhase ? styles.phaseTextSelected : phaseTextTone(colorOf(phase)) === "LIGHT" ? styles.onDarkPhase : null]} numberOfLines={1} />
                ) : (
                  <Text style={[styles.bandName, styles.bandNameContinued, phase === selectedPhase ? styles.phaseTextSelected : phaseTextTone(colorOf(phase)) === "LIGHT" ? styles.onDarkPhase : null]} numberOfLines={1} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    {segment.text.toLocaleUpperCase(appLocaleTag)}
                  </Text>
                )}
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}

/** Hachures du repos, sur la bande seulement, ton sur ton (calendrier, D-633, PROG 21). */
function Hatch({ left, width, color, testID }: { readonly left: number; readonly width: number; readonly color: string; readonly testID?: string }) {
  const lines = [];
  for (let x = -MONTH_BAND_HEIGHT; x < width; x += 5) lines.push(<Line key={x} x1={x} y1={MONTH_BAND_HEIGHT} x2={x + MONTH_BAND_HEIGHT} y2={0} stroke={color} strokeWidth={0.8} />);
  return (
    <Svg width={width} height={MONTH_BAND_HEIGHT} style={[styles.hatch, { left }]} pointerEvents="none" testID={testID}>
      {lines}
    </Svg>
  );
}

/** Carte du jour (calendrier) : date, puis chaque séance avec sa pastille et sa durée. */
function DayCard({ model, day }: { readonly model: ProgramPlanModel; readonly day: LocalDate }) {
  const marks = model.marksOn(day);
  const title = parseLocalDate(day).toLocaleDateString(appLocaleTag, { weekday: "long", day: "numeric", month: "long" });
  return (
    <View style={styles.dayCard} testID="program-plan-day-card">
      <Text style={styles.dayCardTitle}>{title.charAt(0).toLocaleUpperCase(appLocaleTag) + title.slice(1)}</Text>
      {marks.length === 0 ? <Text style={styles.dayCardEmpty}>{model.dayOf(day)?.rest === true ? t.restDay : t.noSession}</Text> : null}
      {marks.map((mark: PlanMark) => (
        <View key={mark.key} style={styles.dayCardRow}>
          <PlanMarkDot state={mark.state} size={12} />
          <Text style={styles.dayCardName} numberOfLines={2}>
            {mark.title}
          </Text>
          <Text style={styles.dayCardDuration}>{mark.realSeconds !== null ? planDuration(mark.realSeconds) : mark.plannedSeconds > 0 ? planDuration(mark.plannedSeconds, mark.nature) : ""}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  phases: { marginTop: 5, marginBottom: spacing[8], gap: spacing[8] },
  // Ligne de vue figée au-dessus de la vue qui passe dessous (Hermann, 13/12/2026) : fond de la page, opaque.
  titleRow: { flexDirection: "row", alignItems: "center", minHeight: 44, gap: spacing[8], zIndex: 2, backgroundColor: colors.catalogueProgramsBackground },
  // Plan figé (frise au jour, calendrier) : fond de la page, opaque, au-dessus du contenu qui suit.
  board: { backgroundColor: colors.catalogueProgramsBackground },
  // Plan figé : au premier plan, ce qui défile (carte du jour) passe dessous.
  boardFrozen: { zIndex: 1 },
  // Fonds ajoutés une fois figé : pleine largeur de l'écran (marges latérales comprises).
  shield: { position: "absolute", left: -layout.screenGutter, right: -layout.screenGutter, backgroundColor: colors.catalogueProgramsBackground },
  title: { flex: 1, fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.textPrimary },
  titleRegular: { fontFamily: "Inter_400Regular", fontWeight: "400" },
  arrows: { flexDirection: "row", gap: spacing[16], paddingHorizontal: spacing[8] },
  arrow: { width: 28, height: 32, alignItems: "center", justifyContent: "center" },
  control: { flexDirection: "row", backgroundColor: CONTROL_TRACK, borderRadius: 19, padding: 3, height: 38 },
  controlOption: { width: CONTROL_OPTION_WIDTH, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  controlThumb: { position: "absolute", top: 3, left: 3, width: CONTROL_OPTION_WIDTH, height: 32, borderRadius: 16, backgroundColor: colors.background },
  // Frise au jour (Figma PROG 19b) : tableau à 4 sous le contrôle de vue (1 sous la ligne de titre de 44).
  dayStrip: { marginTop: 1 },
  dayLeftLimit: { position: "absolute", left: 0, top: FLAG_SPACE, bottom: 0, width: 1, backgroundColor: DS_PERIOD },
  /** Repères de début et de fin (D-703) : couche coupée au bord gauche de la vue, débordant à droite pour le drapeau d'arrivée. */
  dayEnds: { position: "absolute", left: 0, top: 0, overflow: "hidden" },
  // Calque du « + » de phase (constat o) : sous l'espace des drapeaux, coupé à gauche au bord de la vue.
  dayPhaseAddLayer: { position: "absolute", left: 0, top: FLAG_SPACE, overflow: "hidden" },
  dayEnd: { position: "absolute", top: 0 },
  dayPhaseText: { alignItems: "center", gap: 2, maxWidth: "100%" },
  dayNotices: { marginTop: 4, marginBottom: 4, gap: spacing[8] },
  monthLabel: { position: "absolute", top: MONTH_LABEL_TOP, fontFamily: "Inter_400Regular", fontSize: 13, color: colors.textSecondary },
  // Recette du 13/12/2026 (Hermann : « Augmente la taille des numéros de jours, à l'identique du mois ») : même police que le mois,
  // centrée dans la ligne des jours. [Inter Medium 8,5 à 26 (PROG 19b) — remplacé.] Puis « Tu peux légèrement réduire la taille du
  // numéro de jour » (13/12/2026) : 12 [13 — remplacé].
  // D-703 (17/12/2026) : numéros réduits à 8,5 pour laisser la place aux initiales (Figma PROG 19d : haut 26, hauteur 10). [top 24, fontSize 12,
  // lineHeight 16 — remplacés.]
  // D-727 (Hermann, 29/12/2026, classe D) : « numéro du premier jour de chaque période en 10,5 pt (au lieu de 8,5), même graisse, sans
  // toucher à la ligne des initiales » — même bas (37, haut des initiales). [top 26, fontSize 8,5, lineHeight 10 — remplacés.]
  dayAxis: { position: "absolute", top: 24, fontFamily: "Inter_400Regular", fontSize: 10.5, lineHeight: 13, color: colors.textSecondary },
  // Figma PROG 19d (« Jour de semaine ») : Inter 7, #8C8F9E ; lundi Inter demi-gras, #404252.
  dayWeekday: { position: "absolute", top: DS.weekdayTop, height: DS.weekdayRow, textAlign: "center", fontFamily: "Inter_400Regular", fontSize: 7, lineHeight: DS.weekdayRow, color: "#8C8F9E" },
  dayWeekdayMonday: { fontFamily: "Inter_600SemiBold", color: "#404252" },
  // Recette du 12/12/2026 (Hermann : « Mets un liseré fin au bord du cadre des phases. Ce bord ne doit pas toucher les séparations
  // verticales ») : liseré fin, comme les cadres des phases au-dessus de la frise à la semaine, à l'intérieur du cadre en retrait de 2 :
  // 1,5 d'écart avec une limite de 1 centrée sur le bord de la phase.
  // overflow : le nom d'une phase coupée par le bord, centré sur sa partie visible, ne déborde pas sur le cadre voisin (vidéo du 13/12/2026).
  dayPhase: { position: "absolute", top: DS.phaseTop, height: DS.phaseHeight, borderRadius: 7, overflow: "hidden", borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, backgroundColor: colors.background, alignItems: "center", justifyContent: "center", paddingHorizontal: 4, gap: 2 },
  dayPhaseSelected: { borderColor: colors.primary, borderWidth: SELECTED_BORDER_WIDTH },
  // D-703 : petit cadre « + » au bout de la ligne des phases ; cadre d'une phase dans son menu contextuel (`Host` à la place du cadre).
  /** PROG 19c : rond de 24, fond blanc, liseré bleu de 1,5, ombre légère ; « + » Inter Regular 18 bleu. */
  dayPhaseAddAfter: { position: "absolute", top: DS.phaseTop + (DS.phaseHeight - PHASE_ADD_SIZE) / 2, width: PHASE_ADD_SIZE, height: PHASE_ADD_SIZE },
  dayPhaseAddCircle: {
    width: PHASE_ADD_SIZE,
    height: PHASE_ADD_SIZE,
    borderRadius: PHASE_ADD_SIZE / 2,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOpacity: 0.18,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  dayPhaseAddCircleUnavailable: { borderColor: colors.textSecondary },
  dayPhaseAddPlus: { fontFamily: "Inter_400Regular", fontWeight: "400", fontSize: 18, lineHeight: 21, color: colors.primary, textAlign: "center" },
  dayPhaseMenuHost: { position: "absolute", top: DS.phaseTop, height: DS.phaseHeight },
  dayPhaseInMenu: { height: DS.phaseHeight, borderRadius: 7, overflow: "hidden", borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, backgroundColor: colors.background, alignItems: "center", justifyContent: "center", paddingHorizontal: 4, gap: 2 },
  // Texte centré sur le cadre : marge à gauche égale à la place du « + ».
  dayPhaseName: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 12, color: colors.textPrimary, maxWidth: "100%" },
  dayPhaseNameSelected: { fontFamily: "Inter_600SemiBold", fontWeight: "600", color: colors.primary },
  phaseTextSelected: { color: colors.primary },
  dayPhaseDuration: { fontFamily: "Inter_400Regular", fontSize: 11, color: colors.textSecondary, maxWidth: "100%" },
  dayPhasePlusUnavailable: { color: colors.textSecondary },
  // Figma 19b : Inter Medium 10,5, à 6 du bord gauche de la barre, haut 4,5, hauteur 13.
  dayRoutineName: { position: "absolute", left: 6, top: 5.5, height: 13, fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 10.5, lineHeight: 13, color: colors.textPrimary },
  rowBox: { position: "absolute", left: 0, right: 0 },
  deloadBadge: { position: "absolute", top: 6, height: 12, borderRadius: 3, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  deloadBadgeText: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 8, lineHeight: 10 },
  levelTags: { position: "absolute", left: 0, right: 0, height: DS.levelTag },
  levelTrait: { position: "absolute", top: 0, height: DS.levelTag },
  occurrenceDot: { position: "absolute", top: (DS.levelTag - OCCURRENCE_DOT) / 2, width: OCCURRENCE_DOT, height: OCCURRENCE_DOT, borderRadius: OCCURRENCE_DOT / 2, backgroundColor: OCCURRENCE_DOT_FILL },
  replannedDot: { backgroundColor: colors.primary },
  levelTag: { position: "absolute", top: 0, height: DS.levelTag, paddingHorizontal: LEVEL_TAG_PADDING, justifyContent: "center", backgroundColor: LEVEL_TAG_FILL, borderTopRightRadius: 2.5, borderBottomRightRadius: 2.5 },
  levelTagText: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 7, lineHeight: 8, color: "#FFFFFF" },
  weekdays: { flexDirection: "row", paddingVertical: 4 },
  weekday: { textAlign: "center", fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 12, color: colors.textSecondary },
  // Calendrier (PROG 21) : semaine en bande blanche de 40, arrondie, séparée de la suivante par 8 ; plus de filet horizontal.
  // [monthRow : filet en haut de chaque semaine, case de 48 — remplacé le 13/12/2026.]
  monthWeek: { flexDirection: "row", height: MONTH_WEEK_HEIGHT, backgroundColor: colors.background, borderRadius: 6 },
  monthWeekGap: { marginTop: 8 },
  daySeparator: { position: "absolute", width: DAY_SEPARATOR_WIDTH, backgroundColor: DAY_SEPARATOR },
  monthCell: { height: MONTH_WEEK_HEIGHT, alignItems: "stretch", overflow: "hidden" },
  // Haut de la case (zone du numéro) : aujourd'hui bleu clair, jour sélectionné bleu plein. [Case entière teintée — remplacé.]
  dayTop: { position: "absolute", top: 1, left: 1, right: 1, height: 13, borderRadius: 4 },
  dayTopToday: { backgroundColor: TODAY_TOP },
  dayTopSelected: { backgroundColor: colors.primary },
  // Numéro du jour : 9 (PROG 21). [12 — remplacé.]
  dayNumber: { textAlign: "center", marginTop: 3, height: 11, fontFamily: "Inter_400Regular", fontSize: 9, lineHeight: 11, color: colors.textPrimary },
  dayOutside: { color: MUTED_DAY },
  dayToday: { fontFamily: "Inter_600SemiBold", fontWeight: "600", color: colors.primary },
  daySelected: { fontFamily: "Inter_600SemiBold", fontWeight: "600", color: colors.background },
  // Bande de phase : 20, gris clair (ou couleur de la phase) ; la phase sélectionnée garde son fond, liseré bleu de 2 (15/12/2026).
  // [Fond bleu clair des valeurs actives — remplacé.] Les pastilles sont dedans.
  band: {
    position: "absolute",
    top: MONTH_BAND_TOP,
    left: MONTH_BAND_INSET,
    right: MONTH_BAND_INSET,
    height: MONTH_BAND_HEIGHT,
    backgroundColor: MONTH_BAND,
    borderRadius: 4,
    borderWidth: BAND_BORDER_WIDTH,
    borderColor: BAND_BORDER,
  },
  bandSelected: { borderColor: colors.primary, borderWidth: SELECTED_BORDER_WIDTH },
  bandOpenLeft: { left: 0, borderLeftWidth: 0, borderTopLeftRadius: 0, borderBottomLeftRadius: 0 },
  bandOpenRight: { right: 0, borderRightWidth: 0, borderTopRightRadius: 0, borderBottomRightRadius: 0 },
  hatch: { position: "absolute", top: MONTH_BAND_TOP },
  // Pastilles centrées dans leur case (Hermann, 13/12/2026 : « Les cercles doivent être centrés horizontalement dans leur cadre »)
  // [alignées à droite, à 5 du bord — remplacé] et centrées dans la bande ; l'anneau blanc de 1,5 déborde la pastille de 9.
  monthDots: {
    position: "absolute",
    top: MONTH_BAND_TOP + (MONTH_BAND_HEIGHT - MONTH_DOT_PITCH) / 2,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
  },
  // Nom de la phase : petites capitales grasses (10), dans la bande, par-dessus les pastilles ; fond de la couleur de la bande sur des
  // hachures. [Petites capitales 8, demi-gras, jamais sur une pastille — remplacé le 13/12/2026.]
  bandNameBox: { position: "absolute", top: MONTH_BAND_TOP + 3, height: 14, justifyContent: "center" },
  bandNamePill: { borderRadius: 3, paddingHorizontal: MONTH_NAME_PILL_PADDING },
  bandName: { fontFamily: "Inter_700Bold", fontWeight: "700", fontSize: MONTH_NAME_SIZE, lineHeight: 12, letterSpacing: MONTH_NAME_LETTER_SPACING, color: colors.textSecondary },
  // Suite du nom, le lundi suivant : petites capitales seulement (pas de grande capitale).
  onDarkPhase: { color: PHASE_TEXT_LIGHT },
  bandNameContinued: { fontSize: Math.round(MONTH_NAME_SIZE * SMALL_CAPS_SCALE * 10) / 10 },
  dayCard: { marginTop: spacing[12], backgroundColor: colors.background, borderRadius: 12, padding: spacing[16], gap: spacing[8] },
  dayCardTitle: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.textPrimary },
  dayCardEmpty: { ...type.supporting, color: colors.textSecondary },
  dayCardRow: { flexDirection: "row", alignItems: "center", gap: spacing[8], minHeight: 32, borderTopWidth: 1, borderTopColor: colors.border },
  dayCardName: { flex: 1, ...type.body, fontSize: 15, color: colors.textPrimary },
  dayCardDuration: { ...type.supporting, color: colors.textSecondary },
});
