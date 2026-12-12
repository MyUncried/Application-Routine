import { Pressable, StyleSheet, Text } from "react-native";

import { restRhythm, type CalendarSetting } from "@/domain/programs/ProgramStructure";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";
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
 */

const t = strings.programs.setting;

export type SettingPhraseProps = {
  readonly setting: CalendarSetting;
  readonly onOpen: () => void;
};

function plural(count: number, one: string, many: string): string {
  return fillTemplate(count === 1 ? one : many, { count: String(count) });
}

export function ProgramSettingPhrase({ setting, onOpen }: SettingPhraseProps) {
  const rest = setting.rest;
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
        {t.byPeriods}
        {value(setting.periodMode === "ROLLING" ? t.rolling : t.calendar, "program-setting-mode")}
        {t.of}
        {setting.periodMode === "ROLLING" ? value(String(setting.periodDays), "program-setting-period") : <Text style={styles.fixed}>{String(setting.periodDays)}</Text>}
        {plural(setting.periodDays, t.daysAfterOne, t.daysAfterMany)}
        {value(rest === null ? t.without : t.with, "program-setting-rest-toggle")}
        {rest === null ? (
          t.noRest
        ) : (
          <>
            {" "}
            {value(String(rest.durationDays), "program-setting-rest")}
            {rest.durationDays === 1 ? t.restDayOne : t.restDayMany}
            {rhythm === "CUSTOM" ? (
              <>
                {cadenceUnit === "WEEK" ? t.everyWeeks : t.everyDays}
                {value(String(cadenceCount), "program-setting-cadence")}{" "}
                {value(cadenceUnit === "WEEK" ? (cadenceCount === 1 ? t.weekOne : t.weekMany) : cadenceCount === 1 ? t.dayOne : t.dayMany, "program-setting-cadence-unit")}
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
            {value(setting.restMode === "INTEGRATED" ? t.integrated : t.inserted, "program-setting-rest-mode")}
            {"."}
          </>
        )}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Figma PROG 16 et 17 : Inter Regular 15, interligne standard ; valeurs bleues sans cadre.
  phrase: { ...type.body, fontSize: 15, lineHeight: 24, color: colors.textPrimary },
  value: { fontFamily: "Inter_600SemiBold", fontWeight: "600", color: colors.primary },
  fixed: { fontFamily: "Inter_600SemiBold", fontWeight: "600", color: colors.textPrimary },
});
