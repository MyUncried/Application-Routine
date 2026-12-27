import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { LocalDate } from "@/domain/planning/Routine";
import type { Program } from "@/domain/programs/Program";
import { copiedPeriod, programCopyDraft, validateProgramCopy, type ProgramCopyDraft } from "@/domain/programs/programCopy";
import type { CalendarVersion } from "@/domain/programs/ProgramStructure";
import { DateCalendar } from "@/features/planning/PlanningControls";
import { strings } from "@/shared/i18n";
import { ModalHeader } from "@/shared/ui/ModalHeaderActions";
import { colors, dimensions, spacing, type } from "@/shared/ui/tokens";

import { CALENDAR_HEIGHT, CALENDAR_ZONE_HEIGHT, PeriodDrawer, usePeriodCalendarWidth } from "./PeriodDrawer";
import { PHASE_THEME_LIST_HEIGHT, PhaseThemeDots, PhaseThemeList, themeName } from "./PhaseThemePicker";
import { formatDayMonthYear } from "./programPresentation";
import { unitLabel } from "./programPeriod";

/**
 * D-696 (Hermann, 13/12/2026) : feuille « Dupliquer le programme » (Figma PROG 7d `14724:26587`) — feuille modale flottante, de la
 * hauteur de son contenu, arrondie aux quatre coins, avec l'en-tête standard des feuilles (croix à gauche, titre, coche bleue à droite,
 * `ModalHeader`). Une section : Nom (modifiable, prérempli « nom (2) »), Début (modifiable, aujourd'hui au plus tôt — calendrier de la
 * carte de la période, `DateCalendar` en tiroir `PeriodDrawer`), Pendant et Fin (grisés, calculés à partir de la durée d'origine),
 * Thème de couleurs (pastilles `PhaseThemeDots`, liste `PhaseThemeList`, comme la carte de la période). Note sous la section.
 *
 * Figma : 386 de large (8 des bords de l'écran), rayon 24, haut sous l'en-tête de l'écran ; en-tête de 60 ; section à 8 des bords et 24
 * sous l'en-tête, fond #F7F8FB, rayon 16, lignes de 44, séparateurs #E0E3E8 en retrait de 16 ; valeurs 15 Semi Bold bleues (grises
 * #9E9EA6 pour Pendant et Fin) ; note 12 Regular #9E9EA6, 10 sous la section. [Voile : `colors.overlayScrim`, celui des autres fenêtres
 * (Figma : rgba(0, 0, 0, 0.3)). Un toucher sur le voile ferme sans dupliquer, comme les cartes des sélecteurs : interprétation.]
 */

const t = strings.programs.copy;
/** Figma PROG 7d : gris des valeurs calculées et de la note. */
const MUTED = "#9E9EA6";
const SECTION_BACKGROUND = "#F7F8FB";
const SHEET_MARGIN = 8;

type Row = "START" | "THEME";

export type ProgramCopySource = { readonly program: Program; readonly versions: readonly CalendarVersion[] };

/** Pendant : en semaines si la durée en est un nombre entier, sinon en jours (comme la carte de la période, D-633). */
function durationText(days: number): string {
  return days % 7 === 0 ? `${days / 7} ${unitLabel("WEEK", days / 7)}` : `${days} ${unitLabel("DAY", days)}`;
}

export function ProgramCopySheet({
  source,
  today,
  saving,
  failed,
  onCancel,
  onConfirm,
}: {
  /** Programme copié et son calendrier ; `null` : feuille fermée. */
  readonly source: ProgramCopySource | null;
  readonly today: LocalDate;
  readonly saving: boolean;
  readonly failed: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: (draft: ProgramCopyDraft) => void;
}) {
  if (source === null) return null;
  return <ProgramCopySheetContent key={source.program.id} source={source} today={today} saving={saving} failed={failed} onCancel={onCancel} onConfirm={onConfirm} />;
}

function ProgramCopySheetContent({
  source,
  today,
  saving,
  failed,
  onCancel,
  onConfirm,
}: {
  readonly source: ProgramCopySource;
  readonly today: LocalDate;
  readonly saving: boolean;
  readonly failed: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: (draft: ProgramCopyDraft) => void;
}) {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const calendarWidth = usePeriodCalendarWidth();
  const [draft, setDraft] = useState<ProgramCopyDraft>(() => programCopyDraft(source.program, today));
  const [selectedRow, setSelectedRow] = useState<Row | null>(null);
  const period = copiedPeriod(source.program, source.versions, draft.startDate);
  const valid = validateProgramCopy(draft, today).length === 0;
  const top = insets.top + dimensions.header.contentHeight;
  const toggle = (row: Row) => setSelectedRow((current) => (current === row ? null : row));
  const startText = formatDayMonthYear(draft.startDate);
  const during = durationText(period.prescribedDays);
  const endText = formatDayMonthYear(period.endDate);
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onCancel} testID="program-copy">
      <Pressable style={styles.scrim} onPress={onCancel} accessibilityRole="button" accessibilityLabel={t.cancel} testID="program-copy-scrim" />
      <View
        accessibilityViewIsModal
        onAccessibilityEscape={onCancel}
        style={[styles.sheet, { top, maxHeight: Math.max(0, window.height - top - Math.max(insets.bottom, SHEET_MARGIN)) }]}
        testID="program-copy-sheet"
      >
        <ModalHeader
          title={t.title}
          titleNumberOfLines={1}
          onCancel={onCancel}
          cancelLabel={t.cancel}
          onValidate={() => {
            if (valid && !saving) onConfirm(draft);
          }}
          validateEnabled={valid && !saving}
          validateLabel={t.validate}
          testIDPrefix="program-copy"
          style={styles.header}
        />
        <ScrollView style={styles.scroll} bounces={false} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" testID="program-copy-scroll">
          <View style={styles.section} testID="program-copy-section">
            <View style={styles.row}>
              <Text style={styles.label}>{t.name}</Text>
              <TextInput
                value={draft.name}
                onChangeText={(name) => setDraft((current) => ({ ...current, name }))}
                onFocus={() => setSelectedRow(null)}
                style={styles.nameInput}
                accessibilityLabel={t.nameAccessibility}
                returnKeyType="done"
                testID="program-copy-name"
              />
            </View>
            <View style={styles.separator} />
            <Pressable
              onPress={() => toggle("START")}
              accessibilityRole="button"
              accessibilityLabel={`${t.start}, ${startText}`}
              accessibilityState={{ selected: selectedRow === "START" }}
              style={styles.row}
              testID="program-copy-start"
            >
              <Text style={styles.label}>{t.start}</Text>
              <View style={[styles.value, selectedRow === "START" ? styles.valueSelected : null]}>
                <Text style={styles.valueText}>{startText}</Text>
              </View>
            </Pressable>
            <PeriodDrawer open={selectedRow === "START"} height={CALENDAR_ZONE_HEIGHT} separator={<View style={styles.separator} />} testID="program-copy-start-drawer">
              <View style={styles.calendar}>
                <DateCalendar
                  value={draft.startDate}
                  minimum={today}
                  width={calendarWidth}
                  height={CALENDAR_HEIGHT}
                  compact
                  onChange={(startDate) => setDraft((current) => ({ ...current, startDate: startDate < today ? today : startDate }))}
                  testID="program-copy-date-panel"
                />
              </View>
            </PeriodDrawer>
            <View style={styles.separator} />
            <View style={styles.row} accessible accessibilityLabel={`${t.during}, ${during}`} accessibilityState={{ disabled: true }} testID="program-copy-during">
              <Text style={styles.label}>{t.during}</Text>
              <View style={styles.value}>
                <Text style={[styles.valueText, styles.valueMuted]} testID="program-copy-during-value">
                  {during}
                </Text>
              </View>
            </View>
            <View style={styles.separator} />
            <View style={styles.row} accessible accessibilityLabel={`${t.end}, ${endText}`} accessibilityState={{ disabled: true }} testID="program-copy-end">
              <Text style={styles.label}>{t.end}</Text>
              <View style={styles.value}>
                <Text style={[styles.valueText, styles.valueMuted]} testID="program-copy-end-value">
                  {endText}
                </Text>
              </View>
            </View>
            <View style={styles.separator} />
            <Pressable
              onPress={() => toggle("THEME")}
              accessibilityRole="button"
              accessibilityLabel={`${strings.programs.phaseThemes.label}, ${themeName(draft.phaseTheme)}`}
              accessibilityState={{ selected: selectedRow === "THEME" }}
              style={styles.row}
              testID="program-copy-theme"
            >
              <Text style={styles.label}>{strings.programs.phaseThemes.label}</Text>
              <View style={[styles.value, styles.themeValue, selectedRow === "THEME" ? styles.valueSelected : null]}>
                <PhaseThemeDots theme={draft.phaseTheme} testID="program-copy-theme-dots" />
              </View>
            </Pressable>
            <PeriodDrawer open={selectedRow === "THEME"} height={PHASE_THEME_LIST_HEIGHT} contentAtTop separator={<View style={styles.separator} />} testID="program-copy-theme-drawer">
              <PhaseThemeList value={draft.phaseTheme} onChange={(phaseTheme) => setDraft((current) => ({ ...current, phaseTheme }))} />
            </PeriodDrawer>
          </View>
          <Text style={styles.footnote} testID="program-copy-footnote">
            {t.footnote}
          </Text>
          {failed ? (
            <Text style={styles.error} accessibilityLiveRegion="polite" testID="program-copy-error">
              {t.saveFailed}
            </Text>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlayScrim },
  sheet: {
    position: "absolute",
    left: SHEET_MARGIN,
    right: SHEET_MARGIN,
    backgroundColor: colors.background,
    borderRadius: 24,
    overflow: "hidden",
  },
  // Figma : en-tête de 60.
  header: { minHeight: 60 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  section: { marginTop: 24, marginHorizontal: SHEET_MARGIN, backgroundColor: SECTION_BACKGROUND, borderRadius: 16, overflow: "hidden" },
  row: { height: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing[16] },
  label: { ...type.body, fontSize: 15, color: colors.textPrimary },
  nameInput: {
    flex: 1,
    marginLeft: spacing[16],
    padding: 0,
    textAlign: "right",
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    fontSize: 15,
    color: colors.primary,
  },
  value: { paddingHorizontal: spacing[8], paddingVertical: 4, borderRadius: 8, marginRight: -spacing[8] },
  valueSelected: { backgroundColor: colors.contextBand },
  valueText: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.primary },
  valueMuted: { color: MUTED },
  themeValue: { height: 30, justifyContent: "center" },
  separator: { height: 1, backgroundColor: colors.border, marginHorizontal: spacing[16] },
  calendar: { flex: 1, alignItems: "center" },
  footnote: { fontFamily: "Inter_400Regular", fontSize: 12, color: MUTED, marginTop: 10, marginHorizontal: SHEET_MARGIN + spacing[16], marginBottom: 20 },
  error: { ...type.supporting, color: colors.danger, marginHorizontal: SHEET_MARGIN + spacing[16], marginBottom: 20 },
});
