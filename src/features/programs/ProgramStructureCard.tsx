import { Host, Picker as SwiftUIPicker, Text as SwiftUIText, Toggle } from "@expo/ui/swift-ui";
import { foregroundStyle, labelsHidden, pickerStyle, tag } from "@expo/ui/swift-ui/modifiers";
import { useState, type ReactNode } from "react";
import { Platform, Pressable, StyleSheet, Switch, Text, View } from "react-native";

import { formatLocalDate, type LocalDate } from "@/domain/planning/Routine";
import { changePeriodMode, restWithFirstDate, setRest, type MutationResult } from "@/domain/programs/phaseMutations";
import { defaultFirstRest } from "@/domain/programs/programCalendar";
import type { CalendarSetting, PeriodMode, RestMode, RestSetting } from "@/domain/programs/ProgramStructure";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { DateCalendar } from "@/features/planning/PlanningControls";
import { PlanningPopover, PlanningWheel, type WheelColumn } from "@/features/planning/PlanningWheelPopover";
import { strings } from "@/shared/i18n";
import { FadeText } from "@/shared/ui/Fade";
import { colors, spacing, type } from "@/shared/ui/tokens";
import { valueFieldColors } from "@/shared/ui/valueField";

import { CALENDAR_HEIGHT, CALENDAR_ZONE_HEIGHT, PeriodDrawer, UNIT_WHEEL_WIDTH, usePeriodCalendarWidth, WHEEL_HEIGHT } from "./PeriodDrawer";
import { unitLabel } from "./programPeriod";
import { formatDayMonthYear } from "./programPresentation";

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

/** Repos proposé à l'activation : l'exemple de D-633 (« 2 jours de repos tous les 10 jours »). [Choix C15 du lot 3, C5 de D-690.] */
const DEFAULT_REST: RestSetting = { durationDays: 2, cadenceDays: 10 };
const PERIOD_DAYS = range(1, 60);
const UNITS = [0, 1];
const SEGMENT_ZONE = 48;

/** Repos sans date du dernier repos : « Fin du programme » (Q-D690-1). */
function withoutLastDate(rest: RestSetting): RestSetting {
  const { lastDate: _removed, ...kept } = rest;
  return kept;
}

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
  /** Jours de repos ajoutés en inséré (P1) : « la fin recule de N jours » ; `null` en intégré. */
  readonly insertedRestDays: number | null;
  readonly onChange: (setting: CalendarSetting) => void;
};

export function ProgramStructureCard({ open, onDismiss, setting, start, end, endFixed, periodModeLocked, insertedRestDays, onChange }: ProgramStructureCardProps) {
  const [selected, setSelected] = useState<Row | null>(null);
  const [reason, setReason] = useState<{ readonly row: Row; readonly text: string } | null>(null);
  const calendarWidth = usePeriodCalendarWidth();
  const rest = setting.rest;
  const durationUnit: Unit = rest?.durationUnit ?? "DAY";
  const cadenceUnit: Unit = rest?.cadenceUnit ?? "DAY";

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
    key: "rest" | "cadence",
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
        accessibilityLabel: fillTemplate(key === "rest" ? ts.restAccessibility : ts.cadenceAccessibility, { value: String(count) }),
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
  const placementHint =
    setting.restMode === "INTEGRATED"
      ? t.integratedHint
      : insertedRestDays === null || insertedRestDays === 0
        ? t.insertedHintNone
        : insertedRestDays === 1
          ? t.insertedHintOne
          : fillTemplate(t.insertedHint, { count: String(insertedRestDays) });

  return (
    <PlanningPopover anchor={open ? { x: 0, y: 0, width: 0, height: 0 } : null} width={Number.POSITIVE_INFINITY} onDismiss={close} centered testID="program-structure-popover">
      {open ? (
        <View style={styles.card} testID="program-structure">
          {/* 1. Type de période : segmenté ; explication grise sous la ligne. Recette du 12/12/2026 (Hermann : « Mettre Type de période au
              dessus du Durée de période ») ; trait retiré au-dessus du segmenté (« Retirer le trait de séparation au dessus des boutons
              d'option segmentés »). */}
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

          {/* 2. Durée de la période : roue ; 7 jours imposés et grisés en calendaire. */}
          {row("PERIOD", t.periodLength, daysText(setting.periodDays, "DAY"), {
            available: setting.periodMode === "ROLLING",
            onPress: () => (setting.periodMode === "ROLLING" ? toggle("PERIOD") : undefined),
          })}
          <PeriodDrawer open={selected === "PERIOD"} height={WHEEL_HEIGHT} separator={separator} testID="program-structure-period-drawer">
            {wheel([
              {
                values: PERIOD_DAYS,
                selected: setting.periodDays,
                onChange: (days) => apply("PERIOD", changePeriodMode({ ...setting, periodDays: days }, setting.periodMode, false, endFixed)),
                accessibilityLabel: fillTemplate(ts.periodAccessibility, { value: String(setting.periodDays) }),
                testID: "program-structure-period-wheel",
              },
            ])}
          </PeriodDrawer>
          {separator}

          {/* 3. Repos : interrupteur ; activé, 2 jours tous les 10 jours, F par défaut. */}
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
                    (unit) => (unit === "WEEK" ? range(1, Math.max(1, Math.floor((rest.cadenceDays - 1) / 7))) : range(1, Math.max(1, rest.cadenceDays - 1))),
                    (days, unit) =>
                      withRest("REST_LENGTH", {
                        ...rest,
                        durationDays: days,
                        durationUnit: unit,
                        // Récurrence agrandie si la durée l'atteint (la durée reste inférieure, D-669 A02).
                        ...(days >= rest.cadenceDays ? { cadenceDays: cadenceUnit === "WEEK" ? Math.ceil((days + 1) / 7) * 7 : days + 1 } : {}),
                      }),
                  ),
                )}
              </PeriodDrawer>
              {separator}

              {/* 5. Premier repos : calendrier, compris dans le programme. */}
              {row("FIRST", t.firstRest, first === null ? strings.programs.sheet.chooseDate : formatDayMonthYear(first))}
              <PeriodDrawer open={selected === "FIRST"} height={CALENDAR_ZONE_HEIGHT} separator={separator} testID="program-structure-first-drawer">
                {calendar(first ?? start ?? formatLocalDate(new Date()), start ?? undefined, rest.lastDate ?? end ?? undefined, (date) => withRest("FIRST", { ...rest, firstDate: date }), "program-structure-first-calendar")}
              </PeriodDrawer>
              {separator}

              {/* 6. Récurrence : « Tous les » en texte normal juste avant la valeur. */}
              {row(
                "CADENCE",
                t.recurrence,
                <Text style={styles.valueText}>
                  <Text style={styles.every}>{cadenceUnit === "WEEK" ? t.everyWeeks : t.every}</Text>
                  {daysText(rest.cadenceDays, cadenceUnit)}
                </Text>,
              )}
              <PeriodDrawer open={selected === "CADENCE"} height={WHEEL_HEIGHT} separator={separator} testID="program-structure-cadence-drawer">
                {wheel(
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
                )}
              </PeriodDrawer>
              {separator}

              {/* 7. Dernier repos : calendrier ; « Fin du programme » par défaut. */}
              {row("LAST", t.lastRest, rest.lastDate === undefined ? t.programEnd : formatDayMonthYear(rest.lastDate))}
              <PeriodDrawer open={selected === "LAST"} height={CALENDAR_ZONE_HEIGHT + 44} separator={separator} testID="program-structure-last-drawer">
                {calendar(rest.lastDate ?? end ?? first ?? start ?? formatLocalDate(new Date()), first ?? start ?? undefined, end ?? undefined, (date) => withRest("LAST", { ...rest, lastDate: date }), "program-structure-last-calendar")}
                {/* Q-D690-1 (Hermann, 12/12/2026 : « Ok ») : bouton texte « Fin du programme » sous le calendrier ; il efface la date choisie. */}
                <Pressable
                  onPress={() => (rest.lastDate === undefined ? undefined : withRest("LAST", withoutLastDate(rest)))}
                  accessibilityRole="button"
                  accessibilityState={{ selected: rest.lastDate === undefined }}
                  style={styles.textButton}
                  testID="program-structure-last-program-end"
                >
                  <Text style={[styles.valueText, rest.lastDate === undefined ? styles.unavailable : null]}>{t.programEnd}</Text>
                </Pressable>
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
        </View>
      ) : null}
    </PlanningPopover>
  );
}

/**
 * Contrôle segmenté natif (`@expo/ui`, `pickerStyle("segmented")` — REWORK06). Une option indisponible est écrite en gris ; la choisir
 * est refusé par le domaine, qui donne sa raison (la sélection reste sur la valeur courante).
 */
function Segmented({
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
          <SwiftUIPicker selection={value} onSelectionChange={(next: string | number | null) => (typeof next === "string" ? onChange(next) : undefined)} modifiers={[pickerStyle("segmented")]}>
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
  calendar: { flex: 1, alignItems: "center" },
  // Recette du 12/12/2026 (Hermann : « tu peux centrer horizontalement les deux contrôles segmentés »).
  textButton: { height: 44, alignItems: "center", justifyContent: "center" },
  segmented: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: spacing[16] },
  segmentedRow: { flexDirection: "row", justifyContent: "space-around", alignItems: "center" },
});
