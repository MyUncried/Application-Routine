import { useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { changePeriodMode, setRest } from "@/domain/programs/phaseMutations";
import type { CalendarSetting, CalendarSettingIssue, RestSetting } from "@/domain/programs/ProgramStructure";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { PlanningWheelPopover, type PopoverAnchor, type WheelColumn } from "@/features/planning/PlanningWheelPopover";
import { NumberWheelPicker } from "@/features/sessions/NumberWheelPicker";
import { strings } from "@/shared/i18n";
import { FadeText } from "@/shared/ui/Fade";
import { valueFieldColors } from "@/shared/ui/valueField";
import { colors, type } from "@/shared/ui/tokens";

/**
 * Phrase de réglage d'un programme (lot 3 ; D-633, D-632, D-669 A02 et A03, D-670 P1 et P9, D-673), toujours affichée :
 * « Par périodes [glissantes | calendaires] de [7] jours, [sans | avec] [2] jours de repos tous les [10] [jours | semaines],
 * [intégrés aux périodes | insérés entre les périodes] (conséquence). » Sans repos : « …, sans repos programmé. »
 *
 * Valeurs en bleu sans cadre (« Valeur modifiable »), interligne standard. Les mots basculent d'un toucher ; les nombres ouvrent une
 * roue native (`@expo/ui`, REWORK06). Une option indisponible est grisée ; la toucher affiche sa raison sous la phrase (A-E2,
 * D-632). Les refus viennent du domaine (`changePeriodMode`, `setRest`) : l'écran n'ajoute aucune règle.
 */

const t = strings.programs.setting;

/** Repos proposé au passage de « sans » à « avec » : l'exemple de D-633 (« avec 2 jours de repos tous les 10 jours »). [Choix C15.] */
const DEFAULT_REST: RestSetting = { durationDays: 2, cadenceDays: 10 };
const PERIOD_DAYS = range(1, 60);
const REST_DAYS_MAX = 60;
const CADENCE_DAYS = range(2, 365);
const CADENCE_WEEKS = range(1, 52);

type Wheel = "PERIOD" | "REST" | "CADENCE";

export type SettingPhraseProps = {
  readonly setting: CalendarSetting;
  readonly endFixed: boolean;
  /** M8 (D-633) : une occurrence du programme est passée ou commencée — le type de périodes ne change plus. */
  readonly periodModeLocked: boolean;
  /** Conséquence en inséré (P1) : jours de repos ajoutés ; `null` en intégré. */
  readonly insertedRestDays: number | null;
  readonly onChange: (setting: CalendarSetting) => void;
};

function range(min: number, max: number): number[] {
  return Array.from({ length: max - min + 1 }, (_, index) => min + index);
}

function plural(count: number, one: string, many: string): string {
  return fillTemplate(count === 1 ? one : many, { count: String(count) });
}

/** Raison affichée pour un refus du domaine. */
function reasonOf(issue: CalendarSettingIssue | "OCCURRENCES_STARTED" | "WEEKS_NOT_EXACT"): string {
  switch (issue) {
    case "REST_INSERTED_CALENDAR_NOT_WEEKS":
      return t.reasonCalendarWeeks;
    case "REST_INSERTED_WITH_FIXED_END":
      return t.reasonFixedEnd;
    case "OCCURRENCES_STARTED":
      return t.reasonStarted;
    case "WEEKS_NOT_EXACT":
      return t.reasonWeeks;
    default:
      return t.reasonInvalid;
  }
}

/** « Valeur modifiable » (D-633) : valeur bleue sans cadre dans la phrase ; grisée si l'option est indisponible. */
function EditableValue({
  label,
  onPress,
  testID,
  available = true,
}: {
  readonly label: string;
  readonly onPress: () => void;
  readonly testID: string;
  readonly available?: boolean;
}) {
  return (
    <Text
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled: !available }}
      style={[styles.value, available ? null : styles.unavailable]}
      suppressHighlighting
      testID={testID}
    >
      {label}
    </Text>
  );
}

export function ProgramSettingPhrase({ setting, endFixed, periodModeLocked, insertedRestDays, onChange }: SettingPhraseProps) {
  const anchorRef = useRef<View>(null);
  const [wheel, setWheel] = useState<{
    readonly kind: Wheel;
    readonly anchor: PopoverAnchor;
  } | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const rest = setting.rest;
  const cadenceUnit = rest?.cadenceUnit ?? "DAY";

  const apply = (result: ReturnType<typeof setRest>) => {
    if (result.status === "OK") {
      setReason(null);
      onChange(result.setting);
      return;
    }
    setReason(
      reasonOf(
        result.reason === "INVALID" ? (result.issues?.[0] ?? "REST_INVALID") : result.reason === "OCCURRENCES_STARTED" ? "OCCURRENCES_STARTED" : "REST_INVALID",
      ),
    );
  };
  const withRest = (next: RestSetting | null) => apply(setRest(setting, next, setting.restMode, endFixed));
  const open = (kind: Wheel) => {
    anchorRef.current?.measureInWindow((x, y, width, height) => setWheel({ kind, anchor: { x, y, width, height } }));
  };

  // Disponibilité des bascules (grisées si le domaine les refuserait).
  const otherMode = setting.periodMode === "ROLLING" ? "CALENDAR" : "ROLLING";
  const modeResult = changePeriodMode(setting, otherMode, periodModeLocked, endFixed);
  const otherRestMode = setting.restMode === "INTEGRATED" ? "INSERTED" : "INTEGRATED";
  const restModeResult = setRest(setting, rest, otherRestMode, endFixed);
  // P9 : passer de jours à semaines n'est proposé que pour un multiple de 7.
  const weeksAvailable = rest !== null && (cadenceUnit === "WEEK" || rest.cadenceDays % 7 === 0);

  const cadenceCount = rest === null ? 0 : cadenceUnit === "WEEK" ? rest.cadenceDays / 7 : rest.cadenceDays;
  const columns = (): WheelColumn[] => {
    if (wheel === null) return [];
    if (wheel.kind === "PERIOD")
      return [
        {
          values: PERIOD_DAYS,
          selected: setting.periodDays,
          onChange: (days) => apply(changePeriodMode({ ...setting, periodDays: days }, setting.periodMode, false, endFixed)),
          accessibilityLabel: fillTemplate(t.periodAccessibility, {
            value: String(setting.periodDays),
          }),
          testID: "program-setting-period-wheel",
        },
      ];
    if (rest === null) return [];
    if (wheel.kind === "REST")
      return [
        {
          values: range(1, Math.max(1, Math.min(REST_DAYS_MAX, rest.cadenceDays - 1))),
          selected: rest.durationDays,
          onChange: (days) => withRest({ ...rest, durationDays: days }),
          accessibilityLabel: fillTemplate(t.restAccessibility, {
            value: String(rest.durationDays),
          }),
          testID: "program-setting-rest-wheel",
        },
      ];
    return [
      {
        values: cadenceUnit === "WEEK" ? CADENCE_WEEKS : CADENCE_DAYS,
        selected: cadenceCount,
        onChange: (count) => {
          const cadenceDays = cadenceUnit === "WEEK" ? count * 7 : count;
          // La durée du repos reste inférieure à la périodicité (D-669 A02).
          withRest({
            ...rest,
            cadenceDays,
            durationDays: Math.min(rest.durationDays, cadenceDays - 1),
          });
        },
        accessibilityLabel: fillTemplate(t.cadenceAccessibility, {
          value: String(cadenceCount),
        }),
        testID: "program-setting-cadence-wheel",
      },
    ];
  };
  const wheelColumns = columns();
  const androidColumn = wheelColumns[0];

  const consequence =
    rest === null
      ? null
      : setting.restMode === "INTEGRATED"
        ? t.consequenceIntegrated
        : insertedRestDays === null || insertedRestDays === 0
          ? t.consequenceInserted
          : fillTemplate(insertedRestDays === 1 ? t.consequenceInsertedOne : t.consequenceInsertedMany, { count: String(insertedRestDays) });

  return (
    <View ref={anchorRef} collapsable={false} style={styles.block} testID="program-setting">
      <Text style={styles.phrase} testID="program-setting-phrase">
        {t.byPeriods}
        {
          <EditableValue
            label={setting.periodMode === "ROLLING" ? t.rolling : t.calendar}
            onPress={() => apply(modeResult)}
            testID="program-setting-mode"
            available={modeResult.status === "OK"}
          />
        }
        {t.of}
        {setting.periodMode === "ROLLING" ? (
          <EditableValue label={String(setting.periodDays)} onPress={() => open("PERIOD")} testID="program-setting-period" />
        ) : (
          <Text style={styles.fixed}>{String(setting.periodDays)}</Text>
        )}
        {plural(setting.periodDays, t.daysAfterOne, t.daysAfterMany)}
        <EditableValue
          label={rest === null ? t.without : t.with}
          onPress={() => withRest(rest === null ? DEFAULT_REST : null)}
          testID="program-setting-rest-toggle"
        />
        {rest === null ? (
          t.noRest
        ) : (
          <>
            {" "}
            {<EditableValue label={String(rest.durationDays)} onPress={() => open("REST")} testID="program-setting-rest" />}
            {rest.durationDays === 1 ? t.restDayOne : t.restDayMany}
            {cadenceUnit === "WEEK" ? t.everyWeeks : t.everyDays}
            {<EditableValue label={String(cadenceCount)} onPress={() => open("CADENCE")} testID="program-setting-cadence" />}{" "}
            {
              <EditableValue
                label={cadenceUnit === "WEEK" ? (cadenceCount === 1 ? t.weekOne : t.weekMany) : cadenceCount === 1 ? t.dayOne : t.dayMany}
                onPress={() => {
                  if (cadenceUnit === "WEEK") withRest({ ...rest, cadenceUnit: "DAY" });
                  else if (weeksAvailable) withRest({ ...rest, cadenceUnit: "WEEK" });
                  else setReason(reasonOf("WEEKS_NOT_EXACT"));
                }}
                testID="program-setting-cadence-unit"
                available={cadenceUnit === "WEEK" || weeksAvailable}
              />
            }
            {", "}
            {
              <EditableValue
                label={setting.restMode === "INTEGRATED" ? t.integrated : t.inserted}
                onPress={() => apply(restModeResult)}
                testID="program-setting-rest-mode"
                available={restModeResult.status === "OK"}
              />
            }
            {consequence === null ? null : <Text style={styles.consequence}>{` (${consequence})`}</Text>}
            {"."}
          </>
        )}
      </Text>
      {reason === null ? null : (
        <FadeText style={styles.reason} accessibilityLiveRegion="polite" testID="program-setting-reason">
          {reason}
        </FadeText>
      )}
      <PlanningWheelPopover
        anchor={wheel?.anchor ?? null}
        columns={wheelColumns}
        onDismiss={() => setWheel(null)}
        android={
          androidColumn === undefined ? null : (
            <NumberWheelPicker
              value={androidColumn.selected}
              accessibilityLabel={androidColumn.accessibilityLabel}
              onCancel={() => setWheel(null)}
              onValidate={(count) => {
                setWheel(null);
                androidColumn.onChange(count);
              }}
              cancelAccessibilityLabel={t.cancel}
              validateAccessibilityLabel={t.validate}
            />
          )
        }
        testID="program-setting-wheel"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  // Figma PROG 16 et 17 : Inter Regular 15, interligne standard ; valeurs bleues sans cadre ; conséquence en gris.
  phrase: {
    ...type.body,
    fontSize: 15,
    lineHeight: 24,
    color: colors.textPrimary,
  },
  value: {
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    color: colors.primary,
  },
  fixed: {
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    color: colors.textPrimary,
  },
  unavailable: { color: valueFieldColors.disabled },
  consequence: { color: colors.textSecondary },
  reason: { ...type.supporting, color: colors.textSecondary },
});
