import { Pressable, StyleSheet, Text } from "react-native";

import { isWeeklyPeriod, restRhythm, type CalendarSetting } from "@/domain/programs/ProgramStructure";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";

import { weekdayDayMonth } from "./restSummary";
import { colors, type } from "@/shared/ui/tokens";

/**
 * Phrase de réglage d'un programme (lot 3 ; D-633, D-632, D-669 A02 et A03, D-670 P1 et P9), toujours affichée :
 * « Par périodes [glissantes | calendaires] de [7] jours, [sans | avec] [2] jours de repos tous les [10] [jours | semaines],
 * [intégrés aux périodes | insérés entre les périodes]. » Sans repos : « …, sans repos programmé. » Valeurs en bleu sans cadre
 * (« Valeur modifiable »), interligne standard (Figma PROG 16 et 17).
 *
 * D-690 (Hermann, 12/12/2026) : la phrase est le résumé du sélecteur de structure, inchangée, sans la conséquence entre parenthèses
 * (expliquée sous « Placement » dans le sélecteur) ; la toucher ouvre le sélecteur (`ProgramStructureCard`). [Mots qui basculent d'un
 * toucher, roues ouvertes depuis les nombres, conséquence entre parenthèses et raison sous la phrase — remplacés.]
 *
 * D-701 : en hebdomadaire, « semaine » remplace « période » — « Par semaines calendaires, avec 2 jours de repos en fin de semaine, une
 * semaine sur 2, intégrés aux semaines. » D-702 : un seul repos, phrase inchangée ; plusieurs, « Par semaines calendaires, avec 2
 * repos. » (Figma PROG 13h). Repos unique : « … avec 7 jours de repos le lun. 16 nov., insérés entre les semaines. » [choix de Claude].
 */

const t = strings.programs.setting;

export type SettingPhraseProps = {
  readonly setting: CalendarSetting;
  readonly onOpen: () => void;
  /**
   * D-633, 20/12/2026 (Hermann : « avec peut-être seulement un rappel dans la phrase de synthèse ? », « Ok ») : suivi activé, la phrase
   * se termine par « avec suivi de la douleur », valeur bleue qui ouvre la modale des dates ; désactivé, rien.
   */
  readonly painTracking?: boolean;
  readonly onOpenDates?: () => void;
};

function plural(count: number, one: string, many: string): string {
  return fillTemplate(count === 1 ? one : many, { count: String(count) });
}

export function ProgramSettingPhrase({ setting, onOpen, painTracking = false, onOpenDates }: SettingPhraseProps) {
  const weekly = isWeeklyPeriod(setting);
  const rest = setting.rests.length === 1 ? setting.rests[0]! : null;
  const many = setting.rests.length > 1;
  const cadenceUnit = rest?.cadenceUnit ?? "DAY";
  const rhythm = rest === null ? "CUSTOM" : restRhythm(rest);
  const cadenceCount = rest === null ? 0 : cadenceUnit === "WEEK" ? rest.cadenceDays / 7 : rest.cadenceDays;
  const value = (label: string, testID: string) => (
    <Text style={styles.value} testID={testID}>
      {label}
    </Text>
  );
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" accessibilityHint={t.openAccessibility} testID="program-setting">
      <Text style={styles.phrase} testID="program-setting-phrase">
        {weekly ? (
          <>
            {t.byWeeks}
            {value(t.weeksCalendar, "program-setting-mode")}
            {many ? t.plainWith : ", "}
          </>
        ) : (
          <>
            {t.byPeriods}
            {value(t.rolling, "program-setting-mode")}
            {t.of}
            {value(String(setting.periodDays), "program-setting-period")}
            {many ? `${plural(setting.periodDays, t.daysAfterOne, t.daysAfterMany).replace(/, $/, "")}${t.plainWith}` : plural(setting.periodDays, t.daysAfterOne, t.daysAfterMany)}
          </>
        )}
        {many ? null : value(rest === null ? t.without : t.with, "program-setting-rest-toggle")}
        {many ? (
          <>
            {value(fillTemplate(t.restCount, { count: String(setting.rests.length) }), "program-setting-rest-count")}
          </>
        ) : rest === null ? (
          t.noRest.replace(/\.$/, "")
        ) : (
          <>
            {" "}
            {value(String(rest.durationDays), "program-setting-rest")}
            {rest.durationDays === 1 ? t.restDayOne : t.restDayMany}
            {rest.once === true ? (
              value(fillTemplate(t.onceOn, { date: rest.firstDate === undefined ? "" : weekdayDayMonth(rest.firstDate) }), "program-setting-once")
            ) : rhythm === "CUSTOM" ? (
              <>
                {cadenceUnit === "WEEK" ? t.everyWeeks : t.everyDays}
                {value(String(cadenceCount), "program-setting-cadence")}{" "}
                {value(cadenceUnit === "WEEK" ? (cadenceCount === 1 ? t.weekOne : t.weekMany) : cadenceCount === 1 ? t.dayOne : t.dayMany, "program-setting-cadence-unit")}
              </>
            ) : weekly ? (
              // D-701 : « … de repos en fin de semaine, une semaine sur 2, … ».
              <>
                {value((rhythm === "PERIOD_END" ? t.atWeekEnd : t.atWeekStart).trimStart(), "program-setting-rhythm")}
                {(rest.everyPeriods ?? 1) > 1 ? fillTemplate(t.oneWeekIn, { count: String(rest.everyPeriods) }) : null}
              </>
            ) : (
              // Rythme calé sur les périodes (CP-2) : « … de repos en fin de période[, toutes les N périodes], … ».
              value(
                ((rest.everyPeriods ?? 1) > 1
                  ? fillTemplate(rhythm === "PERIOD_END" ? t.atNthPeriodEnd : t.atNthPeriodStart, { count: String(rest.everyPeriods) })
                  : rhythm === "PERIOD_END"
                    ? t.atPeriodEnd
                    : t.atPeriodStart
                ).trimStart(),
                "program-setting-rhythm",
              )
            )}
            {", "}
            {value(
              rest.mode === "INTEGRATED" ? (weekly ? t.integratedWeeks : t.integrated) : weekly ? t.insertedWeeks : t.inserted,
              "program-setting-rest-mode",
            )}
          </>
        )}
        {painTracking ? (
          <>
            {t.painTrackingLead}
            <Text style={styles.value} onPress={onOpenDates} accessibilityRole="button" testID="program-setting-pain">
              {t.painTracking}
            </Text>
          </>
        ) : null}
        {"."}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Figma PROG 16 et 17 : Inter Regular 15, interligne standard ; valeurs bleues sans cadre.
  phrase: { ...type.body, fontSize: 15, lineHeight: 24, color: colors.textPrimary },
  value: { fontFamily: "Inter_600SemiBold", fontWeight: "600", color: colors.primary },
});
