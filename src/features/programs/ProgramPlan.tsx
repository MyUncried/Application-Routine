import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Svg, { Circle, Line, Rect } from "react-native-svg";

import { addDays, daysBetween, parseLocalDate, type LocalDate } from "@/domain/planning/Routine";
import type { ProgramPlanView } from "@/domain/programs/ProgramRepository";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";
import { appLocaleTag } from "@/shared/i18n/locale";
import { colors, spacing, type } from "@/shared/ui/tokens";

import { monthWeeks, weekCell, windowLast, type DurationNature, type PlanMark, type PlanMarkState, type PlanWindow, type ProgramPlanModel, type WeekTone } from "./programPlanModel";

/**
 * Plan du programme — rendu (lot 4 ; D-633, D-672 ; Figma PROG 19 `14207:25691`, PROG 20 `14227:25776`, PROG 21 `14259:25942`,
 * contrôle « Vue du plan » `14267:26042`). Composant sur mesure (chapitre 12) ; le calcul est dans `programPlanModel.ts`.
 *
 * - Ligne de titre : période (frises) ou mois (calendrier), l'année seulement hors de l'année en cours ; flèches ‹ › à position
 *   fixe, grisées aux bornes ; contrôle « Vue du plan » à trois symboles, ordre fixe.
 * - Frise au jour (6 semaines) : repères de période, grille (jour clair, période plus foncée, noir aux transitions de phase),
 *   repos en colonnes grises, jour courant teinté ; une barre par routine, nom en gras, une marque par séance.
 * - Frise à la semaine (13 semaines) : « réalisées / prévues » par routine et par semaine, en couleur (D-672).
 * - Calendrier (un mois) : numéro, bande de phase (nom au jour où elle commence), pastilles ; repos hachuré ; aujourd'hui teinté ;
 *   jour sélectionné sur fond blanc ; carte du jour sous le calendrier.
 * - Glissement horizontal : une semaine (frises) ou un mois (calendrier). Aucun pincement.
 */

const t = strings.programs.plan;
/** Figma : piste du contrôle, grille, repos, jour courant, bande de phase. */
const CONTROL_TRACK = "#E6E7EC";
const GRID_DAY = "#ECEDF1";
const GRID_PERIOD = "#C9CBD3";
const GRID_PHASE = "#1C1C1E";
const REST = "#E2E3E8";
const TODAY = "#DCDDFB";
const BAR_STROKE = "#5C5F66";
const BAND = "#D5D8E0";
const MARK = 9;
const SWIPE_DISTANCE = 40;
/** Largeur par défaut avant mesure (écran de 402 pt, contenu à 24 pt des bords). */
const DEFAULT_WIDTH = 354;

const MARK_COLOR: Readonly<Record<Exclude<PlanMarkState, "UPCOMING" | "LATE" | "PARTIAL">, string>> = {
  COMPLETED: colors.agendaIconCompleted,
  STOPPED: colors.agendaIconStopped,
  DELETED: colors.agendaIconMuted,
};

const TONE_COLOR: Readonly<Record<WeekTone, string>> = {
  DONE: colors.agendaIconCompleted,
  SOME: colors.agendaIconPartial,
  NONE: colors.agendaIconStopped,
  CURRENT: colors.primary,
  FUTURE: colors.agendaIconMuted,
};

/** Marque d'une séance (D-672) : rond plein vert, demi orange, plein rouge, cerclé rouge, blanc cerclé gris, gris. */
export function PlanMarkDot({ state, size = MARK, testID }: { readonly state: PlanMarkState; readonly size?: number; readonly testID?: string }) {
  const r = size / 2;
  const label = t.marks[state];
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ width: size, height: size }} testID={testID}>
      <Svg width={size} height={size}>
        {state === "UPCOMING" ? <Circle cx={r} cy={r} r={r - 0.6} fill="#FFFFFF" stroke={colors.agendaIconMuted} strokeWidth={1.2} /> : null}
        {state === "LATE" ? <Circle cx={r} cy={r} r={r - 0.75} fill="#FFFFFF" stroke={colors.agendaIconStopped} strokeWidth={1.5} /> : null}
        {state === "PARTIAL" ? (
          <>
            <Circle cx={r} cy={r} r={r - 0.6} fill="#FFFFFF" stroke={colors.agendaIconPartial} strokeWidth={1.2} />
            <HalfDisc r={r} />
          </>
        ) : null}
        {state === "COMPLETED" || state === "STOPPED" || state === "DELETED" ? <Circle cx={r} cy={r} r={r} fill={MARK_COLOR[state]} /> : null}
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

/** Contrôle « Vue du plan » (Figma `14267:26042`) : piste grise, option sélectionnée en pastille blanche. */
function ViewControl({ view, onChange }: { readonly view: ProgramPlanView; readonly onChange: (view: ProgramPlanView) => void }) {
  const options: readonly ProgramPlanView[] = ["DAY", "WEEK", "MONTH"];
  return (
    <View style={styles.control} accessibilityRole="tablist" testID="program-plan-view">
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
            style={[styles.controlOption, selected ? styles.controlSelected : null]}
            testID={`program-plan-view-${option}`}
          >
            <Svg width={18} height={18}>
              {option === "DAY" ? (
                <>
                  {[2, 6.5, 11].map((x) => (
                    <Circle key={`a${x}`} cx={x} cy={4} r={1.6} fill={tint} />
                  ))}
                  {[6.5, 11, 15.5].map((x) => (
                    <Circle key={`b${x}`} cx={x} cy={9} r={1.6} fill={tint} />
                  ))}
                  {[2, 6.5].map((x) => (
                    <Circle key={`c${x}`} cx={x} cy={14} r={1.6} fill={tint} />
                  ))}
                </>
              ) : null}
              {option === "WEEK" ? (
                <>
                  <Line x1={2} y1={4} x2={11} y2={4} stroke={tint} strokeWidth={2} strokeLinecap="round" />
                  <Line x1={5} y1={9} x2={16} y2={9} stroke={tint} strokeWidth={2} strokeLinecap="round" />
                  <Line x1={3} y1={14} x2={10} y2={14} stroke={tint} strokeWidth={2} strokeLinecap="round" />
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
  /** Programme sans phase : nom de sa phase unique, le nom du programme (recette du 12/12/2026) ; null s'il a des phases. */
  readonly soleName?: string | null;
  /** Phases, entre la ligne de titre et la frise (Figma PROG 13 et 19). */
  readonly phases?: ReactNode;
};

export function ProgramPlan(props: ProgramPlanProps) {
  const { model, window, onShift } = props;
  const [width, setWidth] = useState(DEFAULT_WIDTH);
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
  return (
    <View testID="program-plan-board">
      <View style={styles.titleRow}>
        <Text style={styles.title} numberOfLines={1} testID="program-plan-title">
          {planTitle(window, model.end, model.today)}
        </Text>
        <View style={styles.arrows}>
          <Arrow direction={-1} enabled={props.canPrevious} onPress={() => onShift(-1)} />
          <Arrow direction={1} enabled={props.canNext} onPress={() => onShift(1)} />
        </View>
        <ViewControl view={window.view} onChange={props.onChangeView} />
      </View>
      {/* Recette du 12/12/2026 (cadre des phases : « augmenter l'espace entre le cadre et la barre de séparation » ; « réduire un peu
          l'espace avec la ligne du calendrier ») et Figma PROG 13 : phases à 8 de la ligne de titre et de la frise. */}
      {/* Recette du 12/12/2026 (Hermann : « Les cadres des phases ne doit pas apparaître dans la vue calendrier mois »). */}
      {props.phases === undefined || window.view === "MONTH" ? null : <View style={styles.phases}>{props.phases}</View>}
      <GestureDetector gesture={swipe}>
        <View onLayout={onLayout} collapsable={false}>
          {window.view === "MONTH" ? <MonthView {...props} width={width} /> : window.view === "DAY" ? <DayStrip {...props} width={width} /> : <WeekStrip {...props} width={width} />}
        </View>
      </GestureDetector>
      {window.view === "MONTH" && props.selectedDay !== null ? <DayCard model={model} day={props.selectedDay} /> : null}
    </View>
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

const HEADER = 18;
const ROW = 40;

/** Grille commune des frises : colonnes de jours (ou de semaines), repos, jour courant, traits de période et de phase. */
function StripGrid({ model, first, columns, unitDays, columnWidth, height }: { readonly model: ProgramPlanModel; readonly first: LocalDate; readonly columns: number; readonly unitDays: number; readonly columnWidth: number; readonly height: number }) {
  const dayWidth = columnWidth / unitDays;
  const cells = [];
  for (let index = 0; index < columns * unitDays; index += 1) {
    const date = addDays(first, index);
    const day = model.dayOf(date);
    if (day === undefined) continue;
    const x = index * dayWidth;
    if (day.rest) cells.push(<Rect key={`r${date}`} x={x} y={HEADER} width={dayWidth} height={height - HEADER} fill={REST} />);
    if (date === model.today) cells.push(<Rect key="today" x={x} y={HEADER} width={Math.max(dayWidth, 2)} height={height - HEADER} fill={TODAY} />);
    const stroke = day.phaseStart ? GRID_PHASE : day.periodStart ? GRID_PERIOD : unitDays === 1 ? GRID_DAY : null;
    if (stroke !== null && index > 0) cells.push(<Line key={`l${date}`} x1={x} y1={HEADER - 4} x2={x} y2={height} stroke={stroke} strokeWidth={day.phaseStart ? 1.2 : 1} />);
  }
  return (
    <Svg width={columns * columnWidth} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      {cells}
    </Svg>
  );
}

function DayStrip({ model, window, width, selectedRoutineId, onSelectRoutine }: ProgramPlanProps & { readonly width: number }) {
  const columns = 42;
  const dayWidth = width / columns;
  const last = windowLast(window, model.end);
  const visible = model.routines.filter((routine) => routine.start <= last && routine.end >= window.first);
  const height = HEADER + Math.max(1, visible.length) * ROW;
  const labels = [];
  for (let index = 0; index < columns; index += 1) {
    const date = addDays(window.first, index);
    const day = model.dayOf(date);
    if (day?.periodStart === true)
      labels.push(
        <Text key={date} style={[styles.axis, { left: index * dayWidth + 2 }]} numberOfLines={1}>
          {shortDate(date)}
        </Text>,
      );
  }
  return (
    <View style={{ height }} testID="program-plan-day">
      <StripGrid model={model} first={window.first} columns={columns} unitDays={1} columnWidth={dayWidth} height={height} />
      {labels}
      {visible.map((routine, row) => {
        const from = routine.start < window.first ? window.first : routine.start;
        const to = routine.end > last ? last : routine.end;
        const left = daysBetween(window.first, from) * dayWidth;
        const barWidth = (daysBetween(from, to) + 1) * dayWidth;
        const selected = routine.routineId === selectedRoutineId;
        return (
          <Pressable
            key={routine.routineId}
            onPress={() => onSelectRoutine(routine.routineId)}
            accessibilityRole="button"
            accessibilityLabel={routine.name}
            accessibilityState={{ selected }}
            style={[styles.rowBox, { top: HEADER + row * ROW, height: ROW }]}
            testID={`program-plan-routine-${routine.routineId}`}
          >
            <Text style={[styles.routineName, { left: Math.min(left, width - 120) }]} numberOfLines={1}>
              {routine.name}
            </Text>
            <View style={[styles.bar, selected ? styles.barSelected : null, { left, width: barWidth }]} />
            {routine.marks
              .filter((mark) => mark.day >= from && mark.day <= to)
              .map((mark, index, list) => {
                // Deux séances le même jour (parcours) : côte à côte, centrées sur le jour.
                const sameDay = list.filter((other) => other.day === mark.day);
                const rank = sameDay.indexOf(mark);
                const center = (daysBetween(window.first, mark.day) + 0.5) * dayWidth + (rank - (sameDay.length - 1) / 2) * (MARK + 1);
                return (
                  <View key={`${mark.key}-${index}`} style={[styles.mark, { left: center - MARK / 2 }]}>
                    <PlanMarkDot state={mark.state} testID={`program-plan-mark-${mark.key}`} />
                  </View>
                );
              })}
          </Pressable>
        );
      })}
    </View>
  );
}

function WeekStrip({ model, window, width, selectedRoutineId, onSelectRoutine }: ProgramPlanProps & { readonly width: number }) {
  const columns = 13;
  const weekWidth = width / columns;
  const last = windowLast(window, model.end);
  const visible = model.routines.filter((routine) => routine.start <= last && routine.end >= window.first);
  const height = HEADER + 12 + Math.max(1, visible.length) * ROW;
  const weeks = Array.from({ length: columns }, (_, index) => addDays(window.first, index * 7)).filter((week) => week <= last);
  return (
    <View style={{ height }} testID="program-plan-week">
      <View style={{ position: "absolute", top: 12, left: 0, right: 0, bottom: 0 }} pointerEvents="none">
        <StripGrid model={model} first={window.first} columns={columns} unitDays={7} columnWidth={weekWidth} height={height - 12} />
      </View>
      {weeks.map((week, index) => {
        const month = index === 0 || week.slice(5, 7) !== weeks[index - 1]!.slice(5, 7);
        return (
          <View key={week} style={[styles.weekAxis, { left: index * weekWidth + 2, width: weekWidth }]}>
            <Text style={styles.axis} numberOfLines={1}>
              {month ? parseLocalDate(week).toLocaleDateString(appLocaleTag, { month: "short" }) : " "}
            </Text>
            <Text style={styles.axis}>{parseLocalDate(week).getDate()}</Text>
          </View>
        );
      })}
      {visible.map((routine, row) => {
        const selected = routine.routineId === selectedRoutineId;
        const from = routine.start < window.first ? window.first : routine.start;
        const to = routine.end > last ? last : routine.end;
        const firstWeek = Math.floor(daysBetween(window.first, from) / 7);
        const lastWeek = Math.floor(daysBetween(window.first, to) / 7);
        return (
          <Pressable
            key={routine.routineId}
            onPress={() => onSelectRoutine(routine.routineId)}
            accessibilityRole="button"
            accessibilityLabel={routine.name}
            accessibilityState={{ selected }}
            style={[styles.rowBox, { top: HEADER + 12 + row * ROW, height: ROW }]}
            testID={`program-plan-routine-${routine.routineId}`}
          >
            <Text style={[styles.routineName, { left: Math.min(firstWeek * weekWidth, width - 120) }]} numberOfLines={1}>
              {routine.name}
            </Text>
            <View style={[styles.bar, selected ? styles.barSelected : null, { left: firstWeek * weekWidth, width: (lastWeek - firstWeek + 1) * weekWidth }]} />
            {weeks.map((week, index) => {
              const cell = weekCell(model, routine.routineId, week);
              if (cell === null || index < firstWeek || index > lastWeek) return null;
              const label = cell.tone === "FUTURE" ? String(cell.planned) : `${cell.done}/${cell.planned}`;
              return (
                <Text
                  key={week}
                  style={[styles.weekCount, { left: index * weekWidth, width: weekWidth, color: TONE_COLOR[cell.tone] }]}
                  accessibilityLabel={fillTemplate(t.weekCount, { done: String(cell.done), planned: String(cell.planned) })}
                  testID={`program-plan-week-${routine.routineId}-${week}`}
                >
                  {label}
                </Text>
              );
            })}
          </Pressable>
        );
      })}
    </View>
  );
}

function MonthView({ model, window, width, phaseNames, soleName = null, selectedDay, onSelectDay }: ProgramPlanProps & { readonly width: number }) {
  // Recette du 12/12/2026 (Hermann : « Un programme sans phase à en faite une seule phase réelle - qui porte le nom du programme. » ;
  // « Et du coup, dans la vue calendrier on doit voir le bandeau de la phase. ») : sans phase, chaque jour du programme porte le bandeau
  // de la phase unique, au nom du programme.
  const SOLE = "\u0000sole";
  const phaseOf = (day: ReturnType<typeof model.dayOf>) => (day === null || day === undefined ? null : (day.phaseId ?? (soleName === null ? null : SOLE)));
  const nameOf = (phase: string) => (phase === SOLE ? (soleName ?? "") : (phaseNames.get(phase) ?? ""));
  const cell = width / 7;
  const weeks = monthWeeks(window.first);
  const month = window.first.slice(0, 7);
  return (
    <View testID="program-plan-month">
      <View style={styles.weekdays}>
        {t.weekdays.map((label, index) => (
          <Text key={index} style={[styles.weekday, { width: cell }]}>
            {label}
          </Text>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week[0]} style={styles.monthRow}>
          {week.map((date, index) => {
            const day = model.dayOf(date);
            const inMonth = date.slice(0, 7) === month;
            const marks = model.marksOn(date);
            const previous = index > 0 ? model.dayOf(week[index - 1]!) : model.dayOf(addDays(date, -1));
            const next = index < 6 ? model.dayOf(week[index + 1]!) : model.dayOf(addDays(date, 1));
            const phase = phaseOf(day);
            const opensLeft = phase !== null && phaseOf(previous) === phase;
            const opensRight = phase !== null && phaseOf(next) === phase;
            const selected = date === selectedDay;
            return (
              <Pressable
                key={date}
                onPress={() => onSelectDay(date)}
                accessibilityRole="button"
                accessibilityLabel={parseLocalDate(date).toLocaleDateString(appLocaleTag, { weekday: "long", day: "numeric", month: "long" })}
                accessibilityState={{ selected }}
                style={[styles.monthCell, { width: cell }, day?.rest === true ? styles.restCell : null, date === model.today ? styles.todayCell : null, selected ? styles.selectedCell : null]}
                testID={`program-plan-day-${date}`}
              >
                {day?.rest === true ? <Hatch width={cell} /> : null}
                <Text style={[styles.dayNumber, inMonth ? null : styles.dayOutside, date === model.today ? styles.dayToday : null]}>{parseLocalDate(date).getDate()}</Text>
                <View style={styles.bandSlot}>
                  {phase !== null ? (
                    <View
                      style={[
                        styles.band,
                        opensLeft ? styles.bandOpenLeft : null,
                        opensRight ? styles.bandOpenRight : null,
                      ]}
                    >
                      {!opensLeft ? (
                        <Text style={styles.bandName} numberOfLines={1}>
                          {nameOf(phase)}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}
                </View>
                <View style={styles.dots}>
                  {marks.slice(0, 4).map((mark) => (
                    <PlanMarkDot key={mark.key} state={mark.state} size={8} />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** Hachures du repos (calendrier, D-633). */
function Hatch({ width }: { readonly width: number }) {
  const lines = [];
  for (let x = -40; x < width; x += 6) lines.push(<Line key={x} x1={x} y1={48} x2={x + 48} y2={0} stroke="#CDCFD6" strokeWidth={0.8} />);
  return (
    <Svg width={width} height={48} style={StyleSheet.absoluteFill} pointerEvents="none">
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
          <Text style={styles.dayCardName} numberOfLines={1}>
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
  titleRow: { flexDirection: "row", alignItems: "center", minHeight: 44, gap: spacing[8] },
  title: { flex: 1, fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.textPrimary },
  arrows: { flexDirection: "row", gap: spacing[16], paddingHorizontal: spacing[8] },
  arrow: { width: 28, height: 32, alignItems: "center", justifyContent: "center" },
  control: { flexDirection: "row", backgroundColor: CONTROL_TRACK, borderRadius: 19, padding: 3, height: 38 },
  controlOption: { width: 40, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  controlSelected: { backgroundColor: colors.background },
  axis: { position: "absolute", top: 2, fontFamily: "Inter_400Regular", fontSize: 9, color: colors.textSecondary },
  weekAxis: { position: "absolute", top: 0, height: HEADER + 12 },
  rowBox: { position: "absolute", left: 0, right: 0 },
  routineName: {
    position: "absolute",
    top: 3,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
    fontSize: 10,
    color: colors.textPrimary,
    backgroundColor: "rgba(255, 255, 255, 0.75)",
    paddingHorizontal: 2,
    maxWidth: 220,
  },
  bar: { position: "absolute", top: 19, height: 14, borderRadius: 7, borderWidth: 1, borderColor: BAR_STROKE, backgroundColor: "rgba(255, 255, 255, 0.85)" },
  barSelected: { borderColor: colors.primary, borderWidth: 1.5 },
  mark: { position: "absolute", top: 21.5 },
  weekCount: { position: "absolute", top: 20, textAlign: "center", fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 9 },
  weekdays: { flexDirection: "row", paddingVertical: 4 },
  weekday: { textAlign: "center", fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 12, color: colors.textSecondary },
  monthRow: { flexDirection: "row", borderTopWidth: 1, borderTopColor: colors.border },
  monthCell: { height: 48, alignItems: "stretch", overflow: "hidden" },
  restCell: { backgroundColor: "#EEEFF2" },
  todayCell: { backgroundColor: TODAY },
  selectedCell: { backgroundColor: colors.background },
  dayNumber: { textAlign: "center", marginTop: 2, fontFamily: "Inter_400Regular", fontSize: 12, color: colors.textPrimary },
  dayOutside: { color: colors.agendaIconMuted },
  dayToday: { fontFamily: "Inter_700Bold", fontWeight: "700", color: colors.primary },
  bandSlot: { height: 12, marginTop: 2 },
  band: { flex: 1, marginHorizontal: 1, backgroundColor: BAND, borderRadius: 3, borderWidth: 0.5, borderColor: "#B9BCC6", justifyContent: "center" },
  bandOpenLeft: { marginLeft: 0, borderLeftWidth: 0, borderTopLeftRadius: 0, borderBottomLeftRadius: 0 },
  bandOpenRight: { marginRight: 0, borderRightWidth: 0, borderTopRightRadius: 0, borderBottomRightRadius: 0 },
  bandName: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 8, color: colors.textPrimary, paddingLeft: 2, width: 200 },
  dots: { flexDirection: "row", justifyContent: "center", gap: 2, marginTop: 3 },
  dayCard: { marginTop: spacing[12], backgroundColor: colors.background, borderRadius: 12, padding: spacing[16], gap: spacing[8] },
  dayCardTitle: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.textPrimary },
  dayCardEmpty: { ...type.supporting, color: colors.textSecondary },
  dayCardRow: { flexDirection: "row", alignItems: "center", gap: spacing[8], minHeight: 32, borderTopWidth: 1, borderTopColor: colors.border },
  dayCardName: { flex: 1, ...type.body, fontSize: 15, color: colors.textPrimary },
  dayCardDuration: { ...type.supporting, color: colors.textSecondary },
});
