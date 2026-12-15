import { Host, Picker as SwiftUIPicker, Text as SwiftUIText, Toggle } from "@expo/ui/swift-ui";
import { controlSize, foregroundStyle, labelsHidden, pickerStyle, tag } from "@expo/ui/swift-ui/modifiers";
import { useState, type ReactNode } from "react";
import { Platform, Pressable, StyleSheet, Switch, Text, View } from "react-native";

import { formatLocalDate, type LocalDate } from "@/domain/planning/Routine";
import { changePeriodMode, restWithFirstDate, setRest, type MutationResult } from "@/domain/programs/phaseMutations";
import { computeProgramCalendar, defaultFirstRest, type ProgramCalendar } from "@/domain/programs/programCalendar";
import { milestoneChoices, milestoneDate, PROGRAM_END, sameMilestone, type MilestoneChoice, type ProgramMilestone } from "@/domain/programs/programMilestones";
import { restRhythm, type CalendarSetting, type PeriodMode, type RestMode, type RestRhythm, type RestSetting } from "@/domain/programs/ProgramStructure";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { DateCalendar } from "@/features/planning/PlanningControls";
import { PlanningPopover, PlanningWheel, type WheelColumn } from "@/features/planning/PlanningWheelPopover";
import { DrawerReveal } from "@/features/sessions/DrawerReveal";
import { strings } from "@/shared/i18n";
import { FadeText } from "@/shared/ui/Fade";
import { colors, spacing, type } from "@/shared/ui/tokens";
import { valueFieldColors } from "@/shared/ui/valueField";

import { CALENDAR_HEIGHT, CALENDAR_ZONE_HEIGHT, PeriodDrawer, UNIT_WHEEL_WIDTH, usePeriodCalendarWidth, WHEEL_HEIGHT } from "./PeriodDrawer";
import { unitLabel } from "./programPeriod";
import { RhythmSegmented } from "./RhythmSegmented";
import { formatDayMonthYear } from "./programPresentation";
import { milestoneLabel } from "./milestoneLabel";

/**
 * Sélecteur de structure du programme (D-690, Hermann, 12/12/2026 ; Figma PROG 13d `14489:1425`). Carte unique posée par-dessus
 * l'écran, centrée verticalement, voile grisé : même composant et même comportement que la carte de la période (D-673) — la ligne
 * touchée se déploie (tiroir `PeriodDrawer`), valeur active surlignée, fermeture en touchant la ligne ouverte, hors de la carte ou la
 * phrase ; le défilement ne ferme pas ; aucune fermeture n'annule (chaque choix s'applique aussitôt au brouillon).
 *
 * Lignes : Durée de la période, Type de période (explication), Repos (interrupteur) ; si activé : Durée du repos, Premier repos,
 * Récurrence (« Tous les » avant la valeur), Dernier repos (« Fin du programme » par défaut), Placement (explication). Lignes de 44.
 * Les refus viennent du domaine (`changePeriodMode`, `setRest`) : la carte n'ajoute aucune règle. Une option indisponible est grisée ;
 * la toucher affiche sa raison à la place de l'explication [choix C4].
 */

const t = strings.programs.structure;
const ts = strings.programs.setting;

/**
 * Repos proposé à l'activation : 2 jours, en fin de période, chaque période (RP-1, Hermann, 12/12/2026 : « Par défaut : Fin de
 * période, chaque période. ») ; récurrence personnalisée de départ : l'exemple de D-633 (10 jours). [« 2 jours de repos tous les 10
 * jours » (C15 du lot 3, C5) — remplacé.]
 */
const DEFAULT_REST: RestSetting = { durationDays: 2, cadenceDays: 10, rhythm: "PERIOD_END", everyPeriods: 1 };
const EVERY_PERIODS = range(1, 12);
const PERIOD_DAYS = range(1, 60);
const UNITS = [0, 1];
/** Zone d'un contrôle segmenté sous une ligne (aussi utilisée par Planifier, D-697). */
export const SEGMENT_ZONE = 48;

/** Repos sans date ni échéance du dernier repos : « Fin du programme » (Q-D690-1, D-698). */
function withoutLastDate(rest: RestSetting): RestSetting {
  const { lastDate: _removed, lastMilestone: _milestone, ...kept } = rest;
  return kept;
}

/** D-698 : premier repos « À une date » (échéance retirée). */
function withoutFirstMilestone(rest: RestSetting): RestSetting {
  const { firstMilestone: _removed, ...kept } = rest;
  return kept;
}

/** D-698 : dernier repos à une échéance ; « Fin du programme » s'enregistre sans date ni échéance (valeur historique). */
function withLastMilestone(rest: RestSetting, milestone: ProgramMilestone): RestSetting {
  const kept = withoutLastDate(rest);
  return milestone.kind === "PROGRAM_END" ? kept : { ...kept, lastMilestone: milestone };
}

const ta = strings.planning.form;
/** D-698 : largeur de la roulette des échéances. */
const MILESTONE_WHEEL_WIDTH = 280;

type Row = "PERIOD" | "MODE" | "REST_LENGTH" | "FIRST" | "CADENCE" | "LAST" | "PLACEMENT";
type Unit = "DAY" | "WEEK";

function range(min: number, max: number): number[] {
  return Array.from({ length: Math.max(0, max - min + 1) }, (_, index) => min + index);
}

function daysText(days: number, unit: Unit): string {
  const count = unit === "WEEK" ? days / 7 : days;
  return `${count} ${unitLabel(unit, count)}`;
}

/** Raison d'un refus du domaine (libellés du lot 3, C16). */
function reasonOf(result: MutationResult): string | null {
  if (result.status === "OK") return null;
  if (result.reason === "OCCURRENCES_STARTED") return ts.reasonStarted;
  const issue = result.issues?.[0];
  if (issue === "REST_INSERTED_CALENDAR_NOT_WEEKS") return ts.reasonCalendarWeeks;
  if (issue === "REST_INSERTED_WITH_FIXED_END") return ts.reasonFixedEnd;
  if (issue === "REST_LONGER_THAN_PERIOD") return ts.reasonRestLongerThanPeriod;
  return ts.reasonInvalid;
}

export type ProgramStructureCardProps = {
  readonly open: boolean;
  readonly onDismiss: () => void;
  readonly setting: CalendarSetting;
  /** Début et fin du programme (brouillon) ; `null` tant que la période n'est pas choisie. */
  readonly start: LocalDate | null;
  readonly end: LocalDate | null;
  readonly endFixed: boolean;
  /** M8 (D-633) : une séance du programme est passée ou commencée — le type de période ne change plus. */
  readonly periodModeLocked: boolean;
  /** D-698 : nom du programme, pour une phase sans nom (« Fin de <programme> »). */
  readonly programName?: string;
  readonly onChange: (setting: CalendarSetting) => void;
};

export function ProgramStructureCard({ open, onDismiss, setting, start, end, endFixed, periodModeLocked, onChange, programName = "" }: ProgramStructureCardProps) {
  const [selected, setSelected] = useState<Row | null>(null);
  const [reason, setReason] = useState<{ readonly row: Row; readonly text: string } | null>(null);
  // Recette du 15/12/2026 (Hermann : « Quand les modales de la durée du programme et de la structure des repos s'ouvrent, elle doivent
  // s'ouvrir avec toutes les ligne repliées ») : chaque ouverture repart lignes repliées (ajustement d'état pendant le rendu).
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setSelected(null);
      setReason(null);
    }
  }
  const calendarWidth = usePeriodCalendarWidth();
  const rest = setting.rest;
  const durationUnit: Unit = rest?.durationUnit ?? "DAY";
  const cadenceUnit: Unit = rest?.cadenceUnit ?? "DAY";
  /** Unité de la durée de la période : jours en calendaire (7 jours imposés). */
  const periodUnit: Unit = setting.periodMode === "ROLLING" ? (setting.periodUnit ?? "DAY") : "DAY";
  const rhythm: RestRhythm = rest === null ? "PERIOD_END" : restRhythm(rest);
  const everyPeriods = rest?.everyPeriods ?? 1;
  /** Borne de la durée du repos (exclue) : récurrence en personnalisé, durée de la période sinon (RP-4). */
  const restLimit = rest === null ? 2 : rhythm === "CUSTOM" ? rest.cadenceDays : setting.periodDays;

  const close = () => {
    setSelected(null);
    setReason(null);
    onDismiss();
  };
  const toggle = (row: Row) => {
    setReason(null);
    setSelected((current) => (current === row ? null : row));
  };
  const apply = (row: Row, result: MutationResult) => {
    const text = reasonOf(result);
    if (result.status === "OK") {
      setReason(null);
      onChange(result.setting);
    } else if (text !== null) setReason({ row, text });
  };
  /** Repos modifié : F par défaut tant qu'il n'a pas été déplacé (C1). */
  const withRest = (row: Row, next: RestSetting | null, mode: RestMode = setting.restMode) =>
    apply(row, setRest(setting, next === null || start === null ? next : restWithFirstDate(rest, next, start), mode, endFixed));

  // Disponibilités (grisées si le domaine refuserait).
  const otherMode: PeriodMode = setting.periodMode === "ROLLING" ? "CALENDAR" : "ROLLING";
  const modeResult = changePeriodMode(setting, otherMode, periodModeLocked, endFixed);
  const otherRestMode: RestMode = setting.restMode === "INTEGRATED" ? "INSERTED" : "INTEGRATED";
  const restModeResult = setRest(setting, rest, otherRestMode, endFixed);

  const row = (key: Row, label: string, value: ReactNode, options: { readonly available?: boolean; readonly hint?: string; readonly onPress?: () => void } = {}) => {
    const available = options.available ?? true;
    const hint = reason?.row === key ? reason.text : options.hint;
    return (
      <Pressable
        onPress={options.onPress ?? (() => toggle(key))}
        accessibilityRole="button"
        accessibilityState={{ selected: selected === key, disabled: !available }}
        testID={`program-structure-${key.toLowerCase()}`}
      >
        <View style={styles.row}>
          <Text style={styles.label}>{label}</Text>
          <View style={[styles.value, selected === key ? styles.valueSelected : null]}>
            {typeof value === "string" ? <Text style={[styles.valueText, available ? null : styles.unavailable]}>{value}</Text> : value}
          </View>
        </View>
        {hint === undefined ? null : (
          <FadeText style={styles.hint} accessibilityLiveRegion="polite" testID={`program-structure-${key.toLowerCase()}-hint`}>
            {hint}
          </FadeText>
        )}
      </Pressable>
    );
  };
  const separator = <View style={styles.separator} />;
  const toggleRest = (on: boolean) => {
    setSelected(null);
    withRest("REST_LENGTH", on ? DEFAULT_REST : null);
  };
  const wheel = (columns: WheelColumn[]) => (
    <View style={styles.center}>
      <PlanningWheel height={WHEEL_HEIGHT} columns={columns} android={null} />
    </View>
  );
  const countAndUnit = (
    key: "rest" | "cadence" | "period",
    days: number,
    unit: Unit,
    counts: (unit: Unit) => number[],
    change: (days: number, unit: Unit) => void,
  ): WheelColumn[] => {
    const count = unit === "WEEK" ? days / 7 : days;
    return [
      {
        values: counts(unit),
        selected: count,
        onChange: (value) => change(unit === "WEEK" ? value * 7 : value, unit),
        accessibilityLabel: fillTemplate(key === "rest" ? ts.restAccessibility : key === "cadence" ? ts.cadenceAccessibility : ts.periodAccessibility, { value: String(count) }),
        testID: `program-structure-${key}-count-wheel`,
      },
      {
        values: UNITS,
        selected: unit === "WEEK" ? 1 : 0,
        format: (value) => unitLabel(value === 1 ? "WEEK" : "DAY", count),
        width: UNIT_WHEEL_WIDTH,
        // L'unité convertit la valeur (comme la durée de la carte de la période) : semaines arrondies au-dessus.
        onChange: (value) => change(value === 1 ? Math.max(1, Math.ceil(days / 7)) * 7 : days, value === 1 ? "WEEK" : "DAY"),
        accessibilityLabel: fillTemplate(t.unitAccessibility, { value: unitLabel(unit, count) }),
        testID: `program-structure-${key}-unit-wheel`,
      },
    ];
  };
  const calendar = (value: LocalDate, minimum: LocalDate | undefined, maximum: LocalDate | undefined, onPick: (date: LocalDate) => void, testID: string) => (
    <View style={styles.calendar}>
      <DateCalendar
        value={value}
        {...(minimum === undefined ? {} : { minimum })}
        {...(maximum === undefined || (minimum !== undefined && maximum < minimum) ? {} : { maximum })}
        width={calendarWidth}
        height={CALENDAR_HEIGHT}
        compact
        onChange={onPick}
        testID={testID}
      />
    </View>
  );

  const first = rest === null ? null : (rest.firstDate ?? (start === null ? null : defaultFirstRest(rest, start)));

  /*
   * D-698 (Hermann, 14/12/2026 ; Figma « PROG 13f — dernier repos à une échéance » 14821:26963) : Premier repos (Personnalisé) et
   * Dernier repos « À une date | À une échéance » — segmenté natif en tête du tiroir, puis le calendrier ou la roulette des
   * échéances (débuts pour le premier, fins pour le dernier). Dernier repos par défaut : « Fin du programme » (échéance).
   * [Q-D690-1 : bouton texte « Fin du programme » sous le calendrier du dernier repos — remplacé par l'échéance « Fin du
   * programme » (D-698, 15/12/2026).]
   */
  let structureCalendar: ProgramCalendar | null = null;
  if (start !== null && rest !== null) {
    try {
      structureCalendar = computeProgramCalendar([{ effectiveFrom: start, anchorDate: start, setting }]);
    } catch {
      structureCalendar = null;
    }
  }
  const today = formatLocalDate(new Date());
  const firstMilestone = rest?.firstMilestone ?? null;
  const lastMilestone: ProgramMilestone | null = rest === null ? null : (rest.lastMilestone ?? (rest.lastDate === undefined ? PROGRAM_END : null));
  const label = (milestone: ProgramMilestone) => milestoneLabel(milestone, setting.phases, programName);
  const firstChoices: readonly MilestoneChoice[] =
    structureCalendar === null ? [] : milestoneChoices(structureCalendar, "START", today, firstMilestone === null ? {} : { keep: firstMilestone });
  const lastChoices: readonly MilestoneChoice[] =
    structureCalendar === null ? [] : milestoneChoices(structureCalendar, "END", today, lastMilestone === null ? {} : { keep: lastMilestone });
  const milestoneWheel = (choices: readonly MilestoneChoice[], current: ProgramMilestone | null, onPick: (milestone: ProgramMilestone) => void, testID: string) =>
    wheel([
      {
        values: choices.map((_, index) => index),
        selected: Math.max(0, choices.findIndex((choice) => sameMilestone(choice.milestone, current))),
        onChange: (index) => {
          const choice = choices[index];
          if (choice !== undefined) onPick(choice.milestone);
        },
        format: (index) => (choices[index] === undefined ? "" : label(choices[index]!.milestone)),
        width: MILESTONE_WHEEL_WIDTH,
        accessibilityLabel: ta.milestoneWheel,
        testID,
      },
    ]);
  const boundSegmented = (value: "DATE" | "MILESTONE", onPick: (value: "DATE" | "MILESTONE") => void, testID: string) => (
    <View style={styles.boundZone}>
      <Segmented
        options={[
          { value: "DATE", label: ta.boundDate, available: true },
          { value: "MILESTONE", label: ta.boundMilestone, available: structureCalendar !== null },
        ]}
        value={value}
        onChange={(next) => (next === value || (next === "MILESTONE" && structureCalendar === null) ? undefined : onPick(next === "MILESTONE" ? "MILESTONE" : "DATE"))}
        testID={testID}
      />
    </View>
  );
  /** Date affichée d'un repos à une échéance : celle de l'échéance dans le calendrier courant. */
  const lastRestDate = (milestone: ProgramMilestone) => (structureCalendar === null ? (end ?? today) : milestoneDate(milestone, structureCalendar));
  const placementHint = setting.restMode === "INTEGRATED" ? t.integratedHint : t.insertedHint;

  return (
    <PlanningPopover anchor={open ? { x: 0, y: 0, width: 0, height: 0 } : null} width={Number.POSITIVE_INFINITY} onDismiss={close} centered fixedTop testID="program-structure-popover">
      {open ? (
        <View style={styles.card} testID="program-structure">
          {/* 1. Durée de la période : roue ; 7 jours imposés et grisés en calendaire. RP-5 (Hermann, 12/12/2026 : « Ordre des lignes : Durée
              de la période, Type de période […] ») [Type de période au-dessus (RS4) — remplacé]. */}
          {row("PERIOD", t.periodLength, daysText(setting.periodDays, periodUnit), {
            available: setting.periodMode === "ROLLING",
            onPress: () => (setting.periodMode === "ROLLING" ? toggle("PERIOD") : undefined),
          })}
          <PeriodDrawer open={selected === "PERIOD"} height={WHEEL_HEIGHT} separator={separator} testID="program-structure-period-drawer">
            {/* Roues nombre et unité, jours | semaines (recette du 12/12/2026 : « remettre le choix entre jours et semaines dans la
                roulette de la durée de période ») : l'unité convertit la valeur, semaines arrondies au-dessus. [Roue des jours seule — remplacée.] */}
            {wheel(
              countAndUnit(
                "period",
                setting.periodDays,
                periodUnit,
                (unit) => (unit === "WEEK" ? range(1, Math.floor(PERIOD_DAYS[PERIOD_DAYS.length - 1]! / 7)) : PERIOD_DAYS),
                (days, unit) => apply("PERIOD", changePeriodMode({ ...setting, periodDays: days, periodUnit: unit }, setting.periodMode, false, endFixed)),
              ),
            )}
          </PeriodDrawer>
          {separator}

          {/* 2. Type de période : segmenté ; explication grise sous la ligne ; sans trait au-dessus du segmenté (recette du 12/12/2026). */}
          {row("MODE", t.periodType, setting.periodMode === "ROLLING" ? t.rolling : t.calendar, {
            hint: setting.periodMode === "ROLLING" ? t.rollingHint : t.calendarHint,
            available: !periodModeLocked,
            onPress: () => (periodModeLocked ? apply("MODE", modeResult) : toggle("MODE")),
          })}
          <PeriodDrawer open={selected === "MODE"} height={SEGMENT_ZONE} separator={null} testID="program-structure-mode-drawer">
            <Segmented
              options={[
                { value: "ROLLING", label: t.rolling, available: true },
                { value: "CALENDAR", label: t.calendar, available: setting.periodMode === "CALENDAR" || modeResult.status === "OK" },
              ]}
              value={setting.periodMode}
              onChange={(mode) => (mode === setting.periodMode ? undefined : apply("MODE", changePeriodMode(setting, mode as PeriodMode, periodModeLocked, endFixed)))}
              testID="program-structure-mode-segmented"
            />
          </PeriodDrawer>
          {separator}

          {/* 3. Repos : interrupteur ; activé, 2 jours en fin de période, chaque période (RP-1). */}
          <View style={styles.row} testID="program-structure-rest">
            <Text style={styles.label}>{t.rest}</Text>
            {/* Recette du 12/12/2026 (Hermann : « Centrer verticalement l'interrupteur ») : sur iOS, interrupteur SwiftUI natif dimensionné
                par son contenu (le `Switch` de React Native garde un cadre de 51 × 31, plus petit que l'interrupteur d'iOS 26, qui en
                déborde). */}
            {Platform.OS === "ios" ? (
              <Host matchContents testID="program-structure-rest-switch">
                <Toggle isOn={rest !== null} onIsOnChange={toggleRest} label={t.rest} modifiers={[labelsHidden()]} />
              </Host>
            ) : (
              <Switch value={rest !== null} onValueChange={toggleRest} accessibilityLabel={t.rest} testID="program-structure-rest-switch" />
            )}
          </View>

          {/* Recette du 12/12/2026 (Hermann : « Quand on active et désactive Repos, il faut faire apparaître les options en tiroir ») : lignes
              du repos dans un tiroir (`DrawerReveal`, même mouvement que les autres tiroirs), posé ouvert à l'ouverture de la carte ; à la
              fermeture, le dernier contenu reste affiché pendant le repli. [Apparition et disparition immédiates — remplacées.] */}
          <DrawerReveal open={rest !== null} appearOpen testID="program-structure-rest-options">
          {rest === null ? null : (
            <>
              {separator}
              {/* 4. Durée du repos : roues nombre ; jours | semaines (inférieure à la récurrence, D-669 A02). */}
              {row("REST_LENGTH", t.restLength, daysText(rest.durationDays, durationUnit))}
              <PeriodDrawer open={selected === "REST_LENGTH"} height={WHEEL_HEIGHT} separator={separator} testID="program-structure-rest-length-drawer">
                {wheel(
                  countAndUnit(
                    "rest",
                    rest.durationDays,
                    durationUnit,
                    // Durée < récurrence en personnalisé (D-669 A02), < durée de la période en rythme de période (RP-4).
                    (unit) => (unit === "WEEK" ? range(1, Math.max(1, Math.floor((restLimit - 1) / 7))) : range(1, Math.max(1, restLimit - 1))),
                    (days, unit) =>
                      withRest("REST_LENGTH", {
                        ...rest,
                        durationDays: days,
                        durationUnit: unit,
                        // Récurrence personnalisée agrandie si la durée l'atteint (la durée reste inférieure, D-669 A02).
                        ...(days >= rest.cadenceDays ? { cadenceDays: cadenceUnit === "WEEK" ? Math.ceil((days + 1) / 7) * 7 : days + 1 } : {}),
                      }),
                  ),
                )}
              </PeriodDrawer>
              {separator}

              {/*
                5. Récurrence (D-690 mis à jour, Figma PROG 13d `14502:1506`) : segmenté natif Début de période | Personnalisé | Fin de période,
                roulette dessous — « Toutes les [N] période(s) » (seul le chiffre défile) ou « Tous les [nombre] [jours | semaines] ».
                Valeur : « En fin de période[, toutes les N périodes] » ou « Tous les » en texte normal avant « 10 jours ».
              */}
              {row(
                "CADENCE",
                t.recurrence,
                rhythm === "CUSTOM" ? (
                  <Text style={styles.valueText}>
                    <Text style={styles.every}>{cadenceUnit === "WEEK" ? t.everyWeeks : t.every}</Text>
                    {daysText(rest.cadenceDays, cadenceUnit)}
                  </Text>
                ) : (
                  // Recette du 12/12/2026 (Hermann : « Le texte affiché devient "en début/fin de Nè période" (mettre è en exposant selon la
                  // convention) ») : « En fin de 2ᵉ période » ; chaque période : « En fin de période ». [« En fin de période, toutes les N
                  // périodes » — remplacé.]
                  everyPeriods > 1
                    ? fillTemplate(rhythm === "PERIOD_END" ? t.atNthPeriodEnd : t.atNthPeriodStart, { count: String(everyPeriods) })
                    : rhythm === "PERIOD_END"
                      ? t.atPeriodEnd
                      : t.atPeriodStart
                ),
              )}
              <PeriodDrawer open={selected === "CADENCE"} height={SEGMENT_ZONE + WHEEL_HEIGHT} separator={separator} testID="program-structure-cadence-drawer">
                {/* Recette du 12/12/2026 : segmenté sur mesure au format du segmenté natif (Hermann : « il faut un contrôle segmenter sur
                    Mesures qui reprenne le même format »), libellés sur deux lignes ; les trois options toujours disponibles (« laisse
                    l'option active dans tous les cas »). [Segmenté natif — remplacé : une ligne par segment, il dépassait la carte.] */}
                <View style={styles.segmentZone}>
                  <RhythmSegmented<RestRhythm>
                    // Ordre (recette du 12/12/2026, Hermann : « début de période ensuite fin de période ensuite personnalisée »).
                    options={[
                      { value: "PERIOD_START", label: t.periodStart },
                      { value: "PERIOD_END", label: t.periodEnd },
                      { value: "CUSTOM", label: t.custom },
                    ]}
                    value={rhythm}
                    onChange={(next) => withRest("CADENCE", { ...rest, rhythm: next, everyPeriods })}
                    testID="program-structure-rhythm-segmented"
                  />
                </View>
                <View style={styles.wheelZone}>
                  {rhythm === "CUSTOM"
                    ? wheel(
                        countAndUnit(
                          "cadence",
                          rest.cadenceDays,
                          cadenceUnit,
                          (unit) => (unit === "WEEK" ? range(1, 52) : range(2, 365)),
                          (days, unit) =>
                            withRest("CADENCE", {
                              ...rest,
                              cadenceDays: days,
                              cadenceUnit: unit,
                              // La durée du repos reste inférieure à la récurrence (D-669 A02).
                              ...(rest.durationDays >= days ? { durationDays: days - 1, durationUnit: "DAY" as const } : {}),
                            }),
                        ),
                      )
                    : wheel([
                        {
                          values: EVERY_PERIODS,
                          selected: everyPeriods,
                          prefix: t.wheelEvery,
                          // « Toutes les » et « période(s) » fixes, singulier pour 1.
                          unit: everyPeriods === 1 ? t.periodOne : t.periodMany,
                          onChange: (count) => withRest("CADENCE", { ...rest, everyPeriods: count }),
                          accessibilityLabel: fillTemplate(t.everyPeriodsAccessibility, { value: String(everyPeriods) }),
                          testID: "program-structure-every-periods-wheel",
                        },
                      ])}
                </View>
              </PeriodDrawer>
              {separator}

              {/* Recette du 12/12/2026 (Hermann : « Lorsqu'on change l'option du contrôle segmenté, le cadre s'étend brutalement, cela
                  doit être fait avec lentement ») : la ligne Premier repos apparaît et disparaît en tiroir (`DrawerReveal`). */}
              <DrawerReveal open={rhythm === "CUSTOM"} testID="program-structure-first-reveal">
              {rhythm === "CUSTOM" ? (
                <>
                  {/* 6. Premier repos : calendrier, compris dans le programme ; en personnalisé seulement (RP-3). */}
                  {row("FIRST", t.firstRest, firstMilestone !== null ? label(firstMilestone) : first === null ? strings.programs.sheet.chooseDate : formatDayMonthYear(first))}
                  <PeriodDrawer
                    open={selected === "FIRST"}
                    height={SEGMENT_ZONE + (firstMilestone === null ? CALENDAR_ZONE_HEIGHT : WHEEL_HEIGHT)}
                    separator={separator}
                    testID="program-structure-first-drawer"
                  >
                    {boundSegmented(
                      firstMilestone === null ? "DATE" : "MILESTONE",
                      (value) => withRest("FIRST", value === "DATE" ? withoutFirstMilestone(rest) : { ...rest, firstMilestone: firstChoices[0]?.milestone ?? { kind: "PROGRAM_START" } }),
                      "program-structure-first-bound",
                    )}
                    {firstMilestone === null
                      ? calendar(first ?? start ?? formatLocalDate(new Date()), start ?? undefined, rest.lastDate ?? end ?? undefined, (date) => withRest("FIRST", { ...rest, firstDate: date }), "program-structure-first-calendar")
                      : milestoneWheel(firstChoices, firstMilestone, (milestone) => withRest("FIRST", { ...rest, firstMilestone: milestone }), "program-structure-first-milestone-wheel")}
                  </PeriodDrawer>
                  {separator}
                </>
              ) : null}
              </DrawerReveal>

              {/* 7. Dernier repos : calendrier ; « Fin du programme » par défaut. */}
              {row("LAST", t.lastRest, lastMilestone !== null ? label(lastMilestone) : formatDayMonthYear(rest.lastDate ?? end ?? today))}
              <PeriodDrawer
                open={selected === "LAST"}
                height={SEGMENT_ZONE + (lastMilestone === null ? CALENDAR_ZONE_HEIGHT : WHEEL_HEIGHT)}
                separator={separator}
                testID="program-structure-last-drawer"
              >
                {boundSegmented(
                  lastMilestone === null ? "DATE" : "MILESTONE",
                  // « À une date » : la date courante de l'échéance, à ajuster ; « À une échéance » : « Fin du programme ».
                  (value) => withRest("LAST", value === "DATE" ? { ...withoutLastDate(rest), lastDate: lastRestDate(lastMilestone ?? PROGRAM_END) } : withoutLastDate(rest)),
                  "program-structure-last-bound",
                )}
                {lastMilestone === null
                  ? calendar(rest.lastDate ?? end ?? first ?? start ?? formatLocalDate(new Date()), first ?? start ?? undefined, end ?? undefined, (date) => withRest("LAST", { ...withoutLastDate(rest), lastDate: date }), "program-structure-last-calendar")
                  : milestoneWheel(lastChoices, lastMilestone, (milestone) => withRest("LAST", withLastMilestone(rest, milestone)), "program-structure-last-milestone-wheel")}
              </PeriodDrawer>
              {separator}

              {/* 8. Placement : segmenté ; Insérés grisé s'il est refusé (calendaire hors semaines, D-632 ; fin fixe, D-673). */}
              {row("PLACEMENT", t.placement, setting.restMode === "INTEGRATED" ? t.integrated : t.inserted, { hint: placementHint })}
              <PeriodDrawer open={selected === "PLACEMENT"} height={SEGMENT_ZONE} separator={null} testID="program-structure-placement-drawer">
                <Segmented
                  options={[
                    { value: "INTEGRATED", label: t.integratedShort, available: setting.restMode === "INTEGRATED" || restModeResult.status === "OK" },
                    { value: "INSERTED", label: t.insertedShort, available: setting.restMode === "INSERTED" || restModeResult.status === "OK" },
                  ]}
                  value={setting.restMode}
                  onChange={(mode) => (mode === setting.restMode ? undefined : withRest("PLACEMENT", rest, mode as RestMode))}
                  testID="program-structure-placement-segmented"
                />
              </PeriodDrawer>
            </>
          )}
          </DrawerReveal>
        </View>
      ) : null}
    </PlanningPopover>
  );
}

/**
 * Contrôle segmenté natif (`@expo/ui`, `pickerStyle("segmented")` — REWORK06), taille minimale `controlSize("mini")` (recette du
 * 12/12/2026, Hermann : « il faut réduire la taille des contrôles segment au maximum »). Une option indisponible est écrite en gris ; la choisir
 * est refusé par le domaine, qui donne sa raison (la sélection reste sur la valeur courante).
 * D-697 (Hermann, 13/12/2026) : repris tel quel par « Planifier » (Fin : « Pendant | Jusqu'au »).
 */
export function Segmented({
  options,
  value,
  onChange,
  testID,
}: {
  readonly options: readonly { readonly value: string; readonly label: string; readonly available: boolean }[];
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly testID: string;
}) {
  if (Platform.OS === "ios")
    return (
      <View style={styles.segmented}>
        <Host matchContents colorScheme="light" testID={testID}>
          <SwiftUIPicker selection={value} onSelectionChange={(next: string | number | null) => (typeof next === "string" ? onChange(next) : undefined)} modifiers={[pickerStyle("segmented"), controlSize("mini")]}>
            {options.map((option) => (
              <SwiftUIText key={option.value} modifiers={[tag(option.value), ...(option.available ? [] : [foregroundStyle(valueFieldColors.disabled)])]}>
                {option.label}
              </SwiftUIText>
            ))}
          </SwiftUIPicker>
        </Host>
      </View>
    );
  return (
    <View style={[styles.segmented, styles.segmentedRow]} testID={testID}>
      {options.map((option) => (
        <Pressable key={option.value} onPress={() => onChange(option.value)} accessibilityRole="button" accessibilityState={{ selected: option.value === value, disabled: !option.available }} testID={`${testID}-${option.value}`}>
          <Text style={[styles.valueText, option.available ? null : styles.unavailable]}>{option.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { alignSelf: "stretch", backgroundColor: colors.background, borderRadius: 12, overflow: "hidden" },
  // PROG 13d (D-690) : lignes de 44 ; libellé à gauche, valeur bleue à droite, surlignée quand sa ligne est ouverte.
  row: { height: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing[16] },
  label: { ...type.body, fontSize: 15, color: colors.textPrimary },
  value: { paddingHorizontal: spacing[8], paddingVertical: 4, borderRadius: 8 },
  valueSelected: { backgroundColor: colors.contextBand },
  valueText: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.primary },
  every: { fontFamily: "Inter_400Regular", fontWeight: "400", color: colors.textPrimary },
  unavailable: { color: valueFieldColors.disabled },
  // Explication grise, plus petite, sous la ligne (D-690).
  hint: { ...type.supporting, fontSize: 12, color: colors.textSecondary, paddingHorizontal: spacing[16], marginTop: -spacing[8], paddingBottom: spacing[8] },
  separator: { height: 1, backgroundColor: colors.border, marginHorizontal: spacing[12] },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  segmentZone: { height: SEGMENT_ZONE },
  wheelZone: { height: WHEEL_HEIGHT },
  calendar: { flex: 1, alignItems: "center" },
  // Recette du 12/12/2026 (Hermann : « tu peux centrer horizontalement les deux contrôles segmentés »).
  textButton: { height: 44, alignItems: "center", justifyContent: "center" },
  segmented: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: spacing[16] },
  segmentedRow: { flexDirection: "row", justifyContent: "space-around", alignItems: "center" },
  // D-698 : segmenté « À une date | À une échéance » en tête du tiroir du premier ou du dernier repos.
  boundZone: { height: SEGMENT_ZONE },
});
