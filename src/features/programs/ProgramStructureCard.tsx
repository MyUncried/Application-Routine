import { Host, Picker as SwiftUIPicker, Text as SwiftUIText } from "@expo/ui/swift-ui";
import { controlSize, foregroundStyle, pickerStyle, tag } from "@expo/ui/swift-ui/modifiers";
import { useState, type ReactNode } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { addDays, formatLocalDate, type LocalDate } from "@/domain/planning/Routine";
import { cadenceFollowsCycle, cycleCadenceCounts, isCycleSetting, snapCycleCadence } from "@/domain/programs/deloadCycles";
import { newRestId, restFreeDay, restWithFirstDate, setRests, type SettingResult } from "@/domain/programs/phaseMutations";
import { computeProgramCalendar, defaultFirstRest, type ProgramCalendar } from "@/domain/programs/programCalendar";
import { canonicalMilestone, milestoneChoices, milestoneDate, PROGRAM_END, PROGRAM_START, sameMilestone, type MilestoneChoice, type ProgramMilestone } from "@/domain/programs/programMilestones";
import { isWeeklyPeriod, restRhythm, type CalendarSetting, type RestMode, type RestRhythm, type RestSetting } from "@/domain/programs/ProgramStructure";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { SwipeActionsRow } from "@/features/activities/SwipeActionsRow";
import { DateCalendar } from "@/features/planning/PlanningControls";
import { PlanningPopover, PlanningWheel, type WheelColumn } from "@/features/planning/PlanningWheelPopover";
import { DrawerReveal } from "@/features/sessions/DrawerReveal";
import { strings } from "@/shared/i18n";
import { FadeText, FadeView } from "@/shared/ui/Fade";
import { colors, spacing, type } from "@/shared/ui/tokens";
import { valueFieldColors } from "@/shared/ui/valueField";

import { CALENDAR_HEIGHT, CALENDAR_ZONE_HEIGHT, PeriodDrawer, UNIT_WHEEL_WIDTH, usePeriodCalendarWidth, WHEEL_HEIGHT } from "./PeriodDrawer";
import { unitLabel } from "./programPeriod";
import { RhythmSegmented } from "./RhythmSegmented";
import { formatDayMonthYear } from "./programPresentation";
import { milestoneLabel } from "./milestoneLabel";
import { ProgramFormatHeader } from "./ProgramFormatHeader";
import { restSummary } from "./restSummary";

/**
 * Carte des repos du programme (D-690, D-702 ; Figma PROG 13d `14489:1425`, PROG 13h `14830:26981`). Carte unique posée par-dessus
 * l'écran, centrée verticalement, voile grisé, ouverte en touchant la phrase de réglage.
 *
 * D-702 (Hermann, 15/12/2026 : « pas d'interrupteur ; une ligne ajouter un repos ; une ligne par repos avec chacun sa synthèse,
 * appuyer dessus fait apparaître ses lignes de paramétrage telles qu'elles existent actuellement ») : titre « Repos » centré, une
 * ligne par repos (synthèse sur deux lignes, chevron), « Ajouter un repos ». Toucher un repos déplie sous lui ses lignes de réglage —
 * un seul déplié à la fois, sa synthèse en bleu, chevron vers le bas ; le glisser vers la gauche découvre « Supprimer » (sans
 * confirmation). Aucune ligne : programme sans repos. [Interrupteur « Repos » et repos unique par programme — remplacés.]
 * D-701 : « Durée de la période » et « Type de période » quittent cette carte pour la carte des dates (ligne « Période ») ; en
 * hebdomadaire, « semaine » remplace « période ». [Lignes de la période (D-690) — remplacées.]
 *
 * Lignes d'un repos : Durée du repos, Fréquence (« Une fois » en tête de la roulette : repos unique, ligne « Date » à la place du
 * premier et du dernier repos), Premier repos (personnalisé), Dernier repos, Placement (explication). Les refus viennent du domaine
 * (`setRests` : validation et recoupements) : la carte n'ajoute aucune règle ; la raison s'écrit sous la ligne [choix C4].
 */

const t = strings.programs.structure;
const ts = strings.programs.setting;
/** D-702 (22/12/2026) : photo de la modale Repos (Figma « Photo — Repos », PROG 13h). */
const REST_PHOTO = require("../../../assets/programmes-formats/repos.jpg") as number;

/**
 * Repos proposé à l'ajout : 2 jours, en fin de période, chaque période (RP-1, Hermann, 12/12/2026 : « Par défaut : Fin de
 * période, chaque période. »). D-702 [choix de Claude, à valider] : un repos périodique existant occupant déjà la plage du programme,
 * le repos ajouté ensuite est un repos unique de 2 jours, au premier jour libre (pas de recoupement).
 */
const DEFAULT_REST: Omit<RestSetting, "id"> = { mode: "INTEGRATED", durationDays: 2, cadenceDays: 10, rhythm: "PERIOD_END", everyPeriods: 1 };
/** Hermann, 16/12/2026 : « Une fois » passe dans le contrôle segmenté, retiré de la roulette. [range(0, 12), 0 = « Une fois » — remplacé.] */
const EVERY_PERIODS = range(1, 12);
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

/** Recette du 16/12/2026 : premier repos d'un rythme de période retiré (« Début du programme »). */
function withoutPeriodFirst(rest: RestSetting): RestSetting {
  const { periodFirstDate: _date, periodFirstMilestone: _milestone, ...kept } = rest;
  return kept;
}

/** D-698 : dernier repos à une échéance ; « Fin du programme » s'enregistre sans date ni échéance (valeur historique). */
function withLastMilestone(rest: RestSetting, milestone: ProgramMilestone): RestSetting {
  const kept = withoutLastDate(rest);
  return milestone.kind === "PROGRAM_END" ? kept : { ...kept, lastMilestone: milestone };
}

/** D-702 : repos unique — sa date seule (bornes retirées). */
function asOnce(rest: RestSetting, date: LocalDate): RestSetting {
  const { firstMilestone: _first, ...kept } = withoutLastDate(rest);
  return { ...kept, once: true, firstDate: date };
}

/** D-702 : repos unique rendu périodique — date gardée en personnalisé (premier repos), retirée en rythme de période (RP-2). */
function asPeriodic(rest: RestSetting): RestSetting {
  const { once: _once, firstDate, ...kept } = rest;
  return restRhythm(kept) === "CUSTOM" && firstDate !== undefined ? { ...kept, firstDate } : kept;
}

const ta = strings.planning.form;
/** D-698 : largeur de la roulette des échéances. */
const MILESTONE_WHEEL_WIDTH = 280;
/** D-702 : largeur de la roulette de la fréquence en rythme de période (« Une fois » ou le nombre). */
/** Recette du 15/12/2026, point 85 : texte entier dans la roulette (« Toutes les 12 semaines »). [110 — remplacé.] */
/**
 * Hermann, 16/12/2026 : « laisse la modale avec Une fois, puis une ligne "Chaque semaine", puis "Toutes les N semaines"... Mais
 * attention, le texte est tronqué » — largeur portée à 260 (« Toutes les 12 semaines » entier). [210 — remplacé.]
 */
const EVERY_WHEEL_WIDTH = 260;
/** D-702 : durée d'un repos unique, jusqu'à 8 semaines [choix de Claude]. */
const ONCE_MAX_DAYS = 56;

type Row = "REST_LENGTH" | "FIRST" | "CADENCE" | "LAST" | "DATE" | "PLACEMENT";
type Unit = "DAY" | "WEEK";

function range(min: number, max: number): number[] {
  return Array.from({ length: Math.max(0, max - min + 1) }, (_, index) => min + index);
}

/**
 * D-702, « Durée d'un repos » (Hermann, 22/12/2026 : « la bonne logique est d'avoir une durée de repos toujours inférieure à la fréquence
 * du repos ») : intervalle de la récurrence d'un repos périodique, en jours — « Autre » : la récurrence ; sinon N périodes.
 */
function restInterval(rest: RestSetting, periodDays: number): number {
  return restRhythm(rest) === "CUSTOM" ? rest.cadenceDays : (rest.everyPeriods ?? 1) * periodDays;
}

function daysText(days: number, unit: Unit): string {
  const count = unit === "WEEK" ? days / 7 : days;
  return `${count} ${unitLabel(unit, count)}`;
}

/** Raison d'un refus du domaine (libellés du lot 3, C16 ; D-702). */
function reasonOf(result: SettingResult): string | null {
  if (result.status === "OK") return null;
  if (result.reason === "OCCURRENCES_STARTED") return ts.reasonStarted;
  const issue = result.issues?.[0];
  if (issue === "REST_OVERLAP") return t.reasonOverlap;
  if (issue === "REST_NO_OCCURRENCE") return t.reasonNoOccurrence;
  if (issue === "REST_INSERTED_CALENDAR_NOT_WEEKS") return ts.reasonCalendarWeeks;
  if (issue === "REST_INSERTED_WITH_FIXED_END") return ts.reasonFixedEnd;
  if (issue === "REST_LONGER_THAN_PERIOD") return ts.reasonRestLongerThanPeriod;
  return ts.reasonInvalid;
}

/** Calendrier du réglage depuis le début du programme ; `null` sans début ou sur un réglage incalculable. */
function calendarOf(setting: CalendarSetting, start: LocalDate | null): ProgramCalendar | null {
  if (start === null) return null;
  try {
    return computeProgramCalendar([{ effectiveFrom: start, anchorDate: start, setting }]);
  } catch {
    return null;
  }
}

export type ProgramStructureCardProps = {
  readonly open: boolean;
  readonly onDismiss: () => void;
  readonly setting: CalendarSetting;
  /** Début et fin du programme (brouillon) ; `null` tant que la période n'est pas choisie. */
  readonly start: LocalDate | null;
  readonly end: LocalDate | null;
  readonly endFixed: boolean;
  /** D-698 : nom du programme, pour une phase sans nom (« Fin de <programme> »). */
  readonly programName?: string;
  readonly onChange: (setting: CalendarSetting) => void;
};

export function ProgramStructureCard({ open, onDismiss, setting, start, end, endFixed, onChange, programName = "" }: ProgramStructureCardProps) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [selected, setSelected] = useState<Row | null>(null);
  const [reason, setReason] = useState<{ readonly row: Row | "ADD"; readonly text: string } | null>(null);
  const [revealed, setRevealed] = useState<string | null>(null);
  // Recette du 15/12/2026 (Hermann : « Quand les modales de la durée du programme et de la structure des repos s'ouvrent, elle doivent
  // s'ouvrir avec toutes les ligne repliées ») : chaque ouverture repart repliée (ajustement d'état pendant le rendu).
  const [wasOpen, setWasOpen] = useState(open);
  // Réglage à l'ouverture, rétabli par la croix (Hermann, 16/12/2026).
  const [initial, setInitial] = useState(setting);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setInitial(setting);
      setExpanded(null);
      setSelected(null);
      setReason(null);
      setRevealed(null);
    }
  }
  const calendarWidth = usePeriodCalendarWidth();
  const weekly = isWeeklyPeriod(setting);
  // D-711, repos cycliques (Hermann, 20/12/2026) : en cycles, récurrence « Autre » limitée aux multiples du rythme des phases.
  const cyclic = isCycleSetting(setting);
  // Recette du 22/12/2026, point 227 (Hermann : « on peut simplement retirer l’unité jour dans ce cas précis ») : en cycles et en
  // période hebdomadaire, « Autre » ne propose que des semaines (en jours, 7, 14, 21… doublaient 1, 2, 3 semaines).
  const weeksOnly = cyclic && weekly;
  // Recette du 25/12/2026 (cahier, cycles-repos-perso-v2 — attendu : « la roulette ne propose que tous les 10, 20, 30… jours » ; Hermann :
  // « L'unité Semaine affiche aussi un multiple de 10 jours ») : en cycles et en période personnalisée (glissante), « Autre » ne propose
  // que des jours (multiples du rythme) ; l'unité « semaines » est retirée, comme les jours en hebdomadaire (point 227).
  const daysOnly = cyclic && !weekly;
  const cadenceRange = (unit: Unit) => (unit === "WEEK" ? range(1, 52) : range(2, 365));
  const cadenceCounts = (unit: Unit) => (cyclic ? cycleCadenceCounts(unit, setting.periodDays, cadenceRange(unit)) : cadenceRange(unit));
  /** Repos dont la récurrence « Autre » n'est plus un multiple du rythme (rythme changé après coup) : signalé, jamais modifié d'office. */
  const offCycle = (rest: RestSetting) => cyclic && rest.once !== true && restRhythm(rest) === "CUSTOM" && !cadenceFollowsCycle(rest.cadenceDays, setting.periodDays);
  /** Passage à « Autre » en cycles : récurrence ramenée à une valeur autorisée. */
  const onCycle = (rest: RestSetting): Partial<RestSetting> => {
    if (!cyclic || cadenceFollowsCycle(rest.cadenceDays, setting.periodDays)) return {};
    const unit: Unit = weeksOnly || (!daysOnly && rest.cadenceUnit === "WEEK" && cycleCadenceCounts("WEEK", setting.periodDays, cadenceRange("WEEK")).length > 0) ? "WEEK" : "DAY";
    const days = snapCycleCadence(rest.cadenceDays, unit, setting.periodDays, cadenceRange(unit));
    return { cadenceDays: days, cadenceUnit: unit, ...(rest.durationDays >= days ? { durationDays: days - 1, durationUnit: "DAY" as const } : {}) };
  };
  const today = formatLocalDate(new Date());
  const structureCalendar = calendarOf(setting, start);
  const label = (milestone: ProgramMilestone) => milestoneLabel(milestone, setting.phases);
  // Écart du 17/12/2026 : début de la première phase = « Début du programme », fin de la dernière = « Fin du programme ».
  const sameShown = (choice: ProgramMilestone, current: ProgramMilestone | null) =>
    current !== null && sameMilestone(choice, canonicalMilestone(current, setting.phases));

  const close = () => {
    setExpanded(null);
    setSelected(null);
    setReason(null);
    setRevealed(null);
    onDismiss();
  };
  /*
   * Hermann, 16/12/2026 : « Mettre un bouton d'action Croix en haut à gauche, et Valider en haut à droite, appuyer en dehors de la
   * modale ne la ferme pas. » En-tête commun `ModalHeader` (comme « Dupliquer le programme ») : la croix rétablit le réglage de
   * l'ouverture, la coche garde les changements. [Titre seul ; un toucher en dehors fermait en gardant les changements — remplacé.]
   */
  const cancel = () => {
    if (setting !== initial) onChange(initial);
    close();
  };
  const toggle = (row: Row) => {
    setReason(null);
    setSelected((current) => (current === row ? null : row));
  };
  const apply = (row: Row | "ADD", result: SettingResult) => {
    const text = reasonOf(result);
    if (result.status === "OK") {
      setReason(null);
      onChange(result.setting);
      return true;
    }
    if (text !== null) setReason({ row, text });
    return false;
  };
  /** Liste des repos avec un repos remplacé (F par défaut tant qu'il n'a pas été déplacé, C1). */
  const replaced = (next: RestSetting): readonly RestSetting[] => {
    const previous = setting.rests.find((item) => item.id === next.id) ?? null;
    const fixed = start === null || next.once === true ? next : restWithFirstDate(previous, next, start);
    return setting.rests.map((item) => (item.id === next.id ? fixed : item));
  };
  /** D-702 (22/12/2026) : changement de fréquence — durée ramenée à la valeur valide la plus proche (`fitDuration`). */
  const withRest = (row: Row, next: RestSetting) => apply(row, setRests(setting, replaced(row === "CADENCE" ? fitDuration(next) : next), endFixed, start));
  const remove = (id: string) => {
    setRevealed(null);
    if (expanded === id) {
      setExpanded(null);
      setSelected(null);
    }
    apply("ADD", setRests(setting, setting.rests.filter((item) => item.id !== id), endFixed, start));
  };
  /** Premier jour libre, à partir du début du programme (ou d'aujourd'hui s'il a commencé), pour un repos de `durationDays` jours. */
  const firstFreeDay = (durationDays: number, exceptId: string | null): LocalDate => {
    const from = start === null ? today : start > today ? start : today;
    if (structureCalendar === null) return from;
    for (let offset = 0; offset < 3_660; offset += 1) {
      const day = addDays(from, offset);
      if (day > structureCalendar.end) break;
      if (restFreeDay(day, durationDays, structureCalendar, exceptId)) return day;
    }
    return from;
  };
  /*
   * Hermann, 16/12/2026 : « Mets ces Valeurs par défaut : Dates : dates du jour, durée du repos : 1 jour, Fréquence : une fois,
   * placement : intègré » ; « À » (tous les repos ajoutés ; si aujourd'hui ne convient pas, premier jour possible à partir
   * d'aujourd'hui, dans le programme et hors des autres repos). [Premier repos : 2 jours en fin de période, chaque période (RP-1) ;
   * suivants : « Une fois » de 2 jours au premier jour libre — remplacé.]
   */
  const add = () => {
    const id = newRestId(setting.rests);
    const next = asOnce({ ...DEFAULT_REST, id, durationDays: 1, durationUnit: "DAY", mode: "INTEGRATED" }, firstFreeDay(1, null));
    if (apply("ADD", setRests(setting, [...setting.rests, next], endFixed, start))) {
      setExpanded(id);
      setSelected(null);
    }
  };
  const toggleRest = (id: string) => {
    setReason(null);
    setSelected(null);
    setRevealed(null);
    setExpanded((current) => (current === id ? null : id));
  };

  const row = (key: Row, labelText: string, value: ReactNode, options: { readonly available?: boolean; readonly hint?: string; readonly onPress?: () => void } = {}) => {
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
          <Text style={styles.label}>{labelText}</Text>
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
    prefixed = false,
    /** D-711 : conversion d'unité ramenée aux valeurs autorisées (cycles). Absente : conversion inchangée. */
    convert?: (days: number, unit: Unit) => number,
    /** D-702 (22/12/2026) : unités proposées (repos inséré ou intégré : une seule). Absentes : jours et semaines. */
    units: number[] = UNITS,
  ): WheelColumn[] => {
    const count = unit === "WEEK" ? days / 7 : days;
    return [
      {
        values: counts(unit),
        selected: count,
        // Hermann, 16/12/2026 : « Pour l'option Personnalisé, il manque Tous/Toutes les devant le chiffre (Tous devient Toutes et
        // inversement) » — « Tous les » avec jours, « Toutes les » avec semaines. (« Une fois » a quitté la roulette, même jour.)
        ...(prefixed ? { prefix: unit === "WEEK" ? t.wheelEvery : t.wheelEveryDays } : {}),
        onChange: (value) => change(unit === "WEEK" ? value * 7 : value, unit),
        accessibilityLabel: fillTemplate(key === "rest" ? ts.restAccessibility : ts.cadenceAccessibility, { value: String(count) }),
        testID: `program-structure-${key}-count-wheel`,
      },
      {
        values: units,
        selected: unit === "WEEK" ? 1 : 0,
        format: (value) => unitLabel(value === 1 ? "WEEK" : "DAY", count),
        width: UNIT_WHEEL_WIDTH,
        // Recette du 15/12/2026, constat m (Hermann : « sur l'option "Personnalisé" les unités ne s'affichent pas ») : unité toujours
        // affichée. [Masquée sur « Une fois » — remplacé.]
        // L'unité convertit la valeur (comme la durée de la carte de la période) : semaines arrondies au-dessus.
        onChange: (value) => {
          const next: Unit = value === 1 ? "WEEK" : "DAY";
          const converted = value === 1 ? Math.max(1, Math.ceil(days / 7)) * 7 : days;
          change(convert === undefined ? converted : convert(converted, next), next);
        },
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
  const milestoneWheel = (choices: readonly MilestoneChoice[], current: ProgramMilestone | null, onPick: (milestone: ProgramMilestone) => void, testID: string) =>
    wheel([
      {
        values: choices.map((_, index) => index),
        selected: Math.max(0, choices.findIndex((choice) => sameShown(choice.milestone, current))),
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

  /*
   * D-702, « Durée d'un repos » (Hermann, 22/12/2026) : durée d'un repos périodique ramenée à la valeur valide la plus proche, sinon
   * inchangée. Intégré : jours, inférieure à l'intervalle de la récurrence. Inséré : aucune limite liée à la fréquence ; semaines entières
   * en hebdomadaire (D-632), jours sinon ; 8 semaines au plus (borne technique). Repos ponctuel : inchangé.
   * [Inséré : multiples de la période ; intégré : inférieure à la période (prompt précédent du 22/12/2026) — remplacé.]
   */
  const fitDuration = (rest: RestSetting): RestSetting => {
    if (rest.once === true) return rest;
    if (rest.mode === "INTEGRATED") {
      const interval = restInterval(rest, setting.periodDays);
      return rest.durationDays >= interval ? { ...rest, durationDays: Math.max(1, interval - 1), durationUnit: "DAY" } : rest;
    }
    if (!weekly) return rest.durationDays > ONCE_MAX_DAYS ? { ...rest, durationDays: ONCE_MAX_DAYS, durationUnit: "DAY" } : rest;
    const weeks = Math.min(ONCE_MAX_DAYS / 7, Math.max(1, Math.round(rest.durationDays / 7)));
    return weeks * 7 === rest.durationDays && rest.durationUnit === "WEEK" ? rest : { ...rest, durationDays: weeks * 7, durationUnit: "WEEK" };
  };
  /*
   * D-702 (Hermann, 22/12/2026) : changement de Placement — durée ramenée à la valeur valide la plus proche (`fitDuration`). Inséré :
   * fréquence en écart de périodes (une récurrence « Autre » devient l'écart le plus proche), repos après la N-ième période (Hermann :
   * « Valeur par défaut de Premier repos pour un repos inséré : après la N-ième période »). Repos ponctuel : placement seul.
   */
  const forMode = (rest: RestSetting, mode: RestMode): RestSetting => {
    if (rest.once === true) return { ...rest, mode };
    const period = setting.periodDays;
    const cadence =
      mode === "INSERTED"
        ? { rhythm: "PERIOD_END" as const, everyPeriods: Math.min(EVERY_PERIODS.length, restRhythm(rest) === "CUSTOM" ? Math.max(1, Math.round(rest.cadenceDays / period)) : (rest.everyPeriods ?? 1)) }
        : {};
    return fitDuration({ ...rest, mode, ...cadence });
  };

  /** Lignes de réglage d'un repos (D-690, D-698), dépliées sous sa synthèse. */
  const restRows = (rest: RestSetting) => {
    const once = rest.once === true;
    const inserted = rest.mode === "INSERTED";
    /** D-702 (22/12/2026) : repos inséré périodique — fréquence par la seule roulette « Toutes les N périodes ». */
    const insertedPeriodic = inserted && !once;
    const durationUnit: Unit = rest.durationUnit ?? "DAY";
    /** D-702 (22/12/2026) : unité de la roulette de durée — inséré : semaines en hebdomadaire, jours sinon ; intégré : jours ; ponctuel : inchangée. */
    const wheelUnit: Unit = once ? durationUnit : inserted ? (weekly ? "WEEK" : "DAY") : "DAY";
    const cadenceUnit: Unit = weeksOnly && rest.cadenceDays % 7 === 0 ? "WEEK" : daysOnly ? "DAY" : (rest.cadenceUnit ?? "DAY");
    const rhythm: RestRhythm = restRhythm(rest);
    const everyPeriods = rest.everyPeriods ?? 1;
    /** Borne de la durée du repos (exclue) : récurrence en personnalisé, durée de la période sinon (RP-4) ; repos unique : 8 semaines. */
    const restLimit = once ? ONCE_MAX_DAYS + 1 : rhythm === "CUSTOM" ? rest.cadenceDays : setting.periodDays;
    /*
     * Recette du 16/12/2026 (Hermann : « il y a bien un "dernier repos" avec "début / fin de semaine", c'est le même principe […] la date
     * de premier repos serait alors recalculée à la volée » ; option A) : « Premier repos » aussi en rythme de période — une date ou une
     * échéance, « Début du programme » par défaut (rien d'enregistré) ; la ligne montre la date réelle du premier repos (premier créneau
     * du rythme à partir du choix), lue dans le calendrier du réglage. Champs `periodFirstDate` / `periodFirstMilestone`.
     */
    const periodRhythm = rhythm !== "CUSTOM";
    const realFirst = structureCalendar?.restDays.get(rest.id)?.[0] ?? null;
    const first = periodRhythm ? (realFirst ?? rest.periodFirstDate ?? start) : (rest.firstDate ?? (start === null ? null : defaultFirstRest(rest, start)));
    const firstMilestone: ProgramMilestone | null = periodRhythm
      ? (rest.periodFirstMilestone ?? (rest.periodFirstDate === undefined ? PROGRAM_START : null))
      : (rest.firstMilestone ?? null);
    const withFirstDate = (date: LocalDate): RestSetting => (periodRhythm ? { ...withoutPeriodFirst(rest), periodFirstDate: date } : { ...rest, firstDate: date });
    const withFirstMilestone = (milestone: ProgramMilestone): RestSetting =>
      periodRhythm ? (milestone.kind === "PROGRAM_START" ? withoutPeriodFirst(rest) : { ...withoutPeriodFirst(rest), periodFirstMilestone: milestone }) : { ...rest, firstMilestone: milestone };
    // « À une date » : en rythme de période, la date réelle du premier repos, à ajuster.
    const firstAsDate = (): RestSetting => (periodRhythm ? withFirstDate(realFirst ?? start ?? today) : withoutFirstMilestone(rest));
    const lastMilestone: ProgramMilestone | null = rest.lastMilestone ?? (rest.lastDate === undefined ? PROGRAM_END : null);
    /** D-702 : échéances qui ne créeraient aucun recoupement (l'échéance courante reste proposée). */
    const allowed = (choices: readonly MilestoneChoice[], candidate: (milestone: ProgramMilestone) => RestSetting, current: ProgramMilestone | null) =>
      choices.filter((choice) => sameShown(choice.milestone, current) || setRests(setting, replaced(candidate(choice.milestone)), endFixed, start).status === "OK");
    const firstChoices =
      structureCalendar === null
        ? []
        : allowed(milestoneChoices(structureCalendar, "START", today, firstMilestone === null ? {} : { keep: firstMilestone }), withFirstMilestone, firstMilestone);
    const lastChoices =
      structureCalendar === null
        ? []
        : allowed(milestoneChoices(structureCalendar, "END", today, lastMilestone === null ? {} : { keep: lastMilestone }), (milestone) => withLastMilestone(rest, milestone), lastMilestone);
    /** Date affichée d'un repos à une échéance : celle de l'échéance dans le calendrier courant. */
    const lastRestDate = (milestone: ProgramMilestone) => (structureCalendar === null ? (end ?? today) : milestoneDate(milestone, structureCalendar));
    const chooseOnce = () => withRest("CADENCE", asOnce(rest, rest.firstDate ?? firstFreeDay(rest.durationDays, rest.id)));
    // D-702 (22/12/2026) : repos ponctuel devenu périodique — inséré : fréquence en écart de périodes ; durée ramenée à une valeur valide.
    const periodicFrom = (patch: Partial<RestSetting>) => withRest("CADENCE", forMode(asPeriodic({ ...rest, ...patch }), rest.mode));
    // D-701 : vocabulaire hebdomadaire (« semaine » pour « période »).
    const periodStartLabel = weekly ? t.periodStartWeek : t.periodStart;
    const periodEndLabel = weekly ? t.periodEndWeek : t.periodEnd;
    const cadenceValue = once
      ? t.once
      : insertedPeriodic
        ? everyPeriods === 1
          ? weekly
            ? t.wheelEachWeek
            : t.wheelEachPeriod
          : fillTemplate(weekly ? t.wheelEveryWeeks : t.wheelEveryPeriods, { count: String(everyPeriods) })
      : rhythm === "CUSTOM"
        ? null
        : everyPeriods > 1
          ? fillTemplate(rhythm === "PERIOD_END" ? (weekly ? t.atNthWeekEnd : t.atNthPeriodEnd) : weekly ? t.atNthWeekStart : t.atNthPeriodStart, { count: String(everyPeriods) })
          : rhythm === "PERIOD_END"
            ? weekly
              ? t.atWeekEnd
              : t.atPeriodEnd
            : weekly
              ? t.atWeekStart
              : t.atPeriodStart;
    const otherMode: RestMode = rest.mode === "INTEGRATED" ? "INSERTED" : "INTEGRATED";
    const modeResult = setRests(setting, replaced(forMode(rest, otherMode)), endFixed, start);
    const integratedLabel = weekly ? t.integratedWeeks : t.integrated;
    const insertedLabel = weekly ? t.insertedWeeks : t.inserted;
    return (
      <View testID={`program-structure-rest-${rest.id}-rows`}>
        {separator}
        {/* D-702 (Hermann, 22/12/2026 : « la durée dépend du placement ») : ordre Placement, Durée du repos, Fréquence, Premier repos
            (« Date »), Dernier repos. [Ordre Fréquence, Date, Durée, Dernier repos, Placement (recette du 18/12/2026) — remplacé.] */}
        {/* Placement : segmenté ; Insérés grisé s'il est refusé (hebdomadaire hors semaines entières, D-632 ; fin fixe, D-673). */}
        {row("PLACEMENT", t.placement, rest.mode === "INTEGRATED" ? integratedLabel : insertedLabel, { hint: rest.mode === "INTEGRATED" ? t.integratedHint : t.insertedHint })}
        <PeriodDrawer open={selected === "PLACEMENT"} height={SEGMENT_ZONE} separator={separator} testID="program-structure-placement-drawer">
          <Segmented
            options={[
              { value: "INTEGRATED", label: t.integratedShort, available: rest.mode === "INTEGRATED" || modeResult.status === "OK" },
              { value: "INSERTED", label: t.insertedShort, available: rest.mode === "INSERTED" || modeResult.status === "OK" },
            ]}
            value={rest.mode}
            onChange={(mode) => (mode === rest.mode ? undefined : withRest("PLACEMENT", forMode(rest, mode as RestMode)))}
            testID="program-structure-placement-segmented"
          />
        </PeriodDrawer>
        {separator}
        {/* Durée du repos : roues nombre ; jours | semaines (inférieure à la récurrence, D-669 A02). */}
        {row("REST_LENGTH", t.restLength, daysText(rest.durationDays, durationUnit))}
        <PeriodDrawer open={selected === "REST_LENGTH"} height={WHEEL_HEIGHT} separator={separator} testID="program-structure-rest-length-drawer">
          {wheel(
            countAndUnit(
              "rest",
              rest.durationDays,
              wheelUnit,
              /*
               * D-702, « Durée d'un repos » (Hermann, 22/12/2026) : intégré — jours, inférieure à l'intervalle de la récurrence ; inséré —
               * 1 à 8 semaines en hebdomadaire, 1 à 56 jours sinon ; ponctuel — inchangé (8 semaines). [Durée < récurrence en personnalisé
               * (D-669 A02), < durée de la période en rythme de période (RP-4) — remplacé pour un repos périodique.]
               */
              (unit) =>
                once
                  ? unit === "WEEK"
                    ? range(1, Math.max(1, Math.floor((restLimit - 1) / 7)))
                    : range(1, Math.max(1, restLimit - 1))
                  : inserted
                    ? range(1, unit === "WEEK" ? ONCE_MAX_DAYS / 7 : ONCE_MAX_DAYS)
                    : range(1, Math.max(1, Math.min(ONCE_MAX_DAYS, restInterval(rest, setting.periodDays) - 1))),
              (days, unit) =>
                withRest("REST_LENGTH", {
                  ...rest,
                  durationDays: days,
                  durationUnit: unit,
                  // Récurrence personnalisée agrandie si la durée l'atteint (la durée reste inférieure, D-669 A02) ; « Autre » seulement
                  // (D-702, 22/12/2026 : la récurrence conservée d'un rythme de période ne bouge pas).
                  ...(!once && rhythm === "CUSTOM" && days >= rest.cadenceDays ? { cadenceDays: cadenceUnit === "WEEK" ? Math.ceil((days + 1) / 7) * 7 : days + 1 } : {}),
                }),
              false,
              undefined,
              once ? UNITS : inserted ? [weekly ? 1 : 0] : [0],
            ),
          )}
        </PeriodDrawer>
        {separator}


        {/*
          Fréquence (D-690 mis à jour, Figma PROG 13d `14502:1506`) : segmenté Début de période | Personnalisé | Fin de période,
          roulette dessous — « Toutes les [N] période(s) » ou « Tous les [nombre] [jours | semaines] ». D-702 : « Une fois » en
          première valeur de la roulette (repos unique).
        */}
        {row(
          "CADENCE",
          t.recurrence,
          cadenceValue ?? (
            <Text style={styles.valueText}>
              <Text style={styles.every}>{cadenceUnit === "WEEK" ? t.everyWeeks : t.every}</Text>
              {daysText(rest.cadenceDays, cadenceUnit)}
            </Text>
          ),
        )}
        {/*
          Hermann, 16/12/2026 : quatre options — Début de semaine, Fin de semaine, Une fois, Autre (« Début d'abord » ; « Une fois »
          retiré des roulettes ; « Autre » remplace « Personnalisé »). Avec « Une fois », aucune roulette sous le segmenté.
          [Trois options Début | Fin | Personnalisé, « Une fois » en tête des roulettes — remplacé.]
        */}
        <PeriodDrawer open={selected === "CADENCE"} height={once ? SEGMENT_ZONE : insertedPeriodic ? WHEEL_HEIGHT : SEGMENT_ZONE + WHEEL_HEIGHT} separator={separator} testID="program-structure-cadence-drawer">
          {insertedPeriodic ? null : <View style={styles.segmentZone}>
            <RhythmSegmented<RestRhythm | "ONCE">
              options={[
                { value: "PERIOD_START", label: periodStartLabel },
                { value: "PERIOD_END", label: periodEndLabel },
                { value: "ONCE", label: t.once },
                { value: "CUSTOM", label: t.custom },
              ]}
              value={once ? "ONCE" : rhythm}
              onChange={(next) =>
                next === "ONCE"
                  ? chooseOnce()
                  : once
                    ? periodicFrom({ rhythm: next, everyPeriods, ...(next === "CUSTOM" ? onCycle(rest) : {}) })
                    : withRest("CADENCE", { ...rest, rhythm: next, everyPeriods, ...(next === "CUSTOM" ? onCycle(rest) : {}) })
              }
              testID="program-structure-rhythm-segmented"
            />
          </View>}
          {/* Règle des mouvements (motion.ts ; Hermann, 16/12/2026) : roulettes en fondu, l'une remplace l'autre en fondu enchaîné. */}
          {once ? null : <FadeView style={styles.wheelZone}>
            <FadeView key={rhythm === "CUSTOM" && !insertedPeriodic ? "custom" : "periods"} style={StyleSheet.absoluteFill}>
            {rhythm === "CUSTOM" && !insertedPeriodic
              ? wheel(
                  countAndUnit(
                    "cadence",
                    rest.cadenceDays,
                    cadenceUnit,
                    cadenceCounts,
                    (days, unit) =>
                      withRest("CADENCE", {
                        ...rest,
                        cadenceDays: days,
                        cadenceUnit: unit,
                        // La durée du repos reste inférieure à la récurrence (D-669 A02).
                        ...(rest.durationDays >= days ? { durationDays: days - 1, durationUnit: "DAY" as const } : {}),
                      }),
                    true,
                    cyclic ? (days, unit) => snapCycleCadence(days, unit, setting.periodDays, cadenceRange(unit)) : undefined,
                    weeksOnly ? [1] : daysOnly ? [0] : UNITS,
                  ),
                )
              : wheel([
                  {
                    values: EVERY_PERIODS,
                    selected: everyPeriods,
                    // Recette du 15/12/2026, point 85 : texte entier par valeur (« Chaque période », « Toutes les 2 périodes »).
                    format: (value) => (value === 1 ? (weekly ? t.wheelEachWeek : t.wheelEachPeriod) : fillTemplate(weekly ? t.wheelEveryWeeks : t.wheelEveryPeriods, { count: String(value) })),
                    width: EVERY_WHEEL_WIDTH,
                    onChange: (count) => withRest("CADENCE", { ...rest, everyPeriods: count, ...(insertedPeriodic && rhythm === "CUSTOM" ? { rhythm: "PERIOD_END" as const } : {}) }),
                    accessibilityLabel: fillTemplate(weekly ? t.everyWeeksAccessibility : t.everyPeriodsAccessibility, { value: String(everyPeriods) }),
                    testID: "program-structure-every-periods-wheel",
                  },
                ])}
            </FadeView>
          </FadeView>}
        </PeriodDrawer>
        {separator}

        {/* Recette du 15/12/2026, constat l (Hermann : « Modale Repos : ordre des lignes Date, Durée, Fréquence, Placement ») : la
            ligne « Date » du repos unique passe en tête. [Après la Fréquence — remplacé.] */}
        {once ? (
          <>
            {/* D-702 : repos unique — ligne « Date », librement choisie (la fin découle de la durée), sauf sur un autre repos. */}
            {row("DATE", t.date, rest.firstDate === undefined ? strings.programs.sheet.chooseDate : formatDayMonthYear(rest.firstDate))}
            <PeriodDrawer open={selected === "DATE"} height={CALENDAR_ZONE_HEIGHT} separator={separator} testID="program-structure-date-drawer">
              {calendar(rest.firstDate ?? start ?? today, start ?? undefined, end ?? undefined, (date) => withRest("DATE", { ...rest, firstDate: date }), "program-structure-date-calendar")}
            </PeriodDrawer>
          </>
        ) : (
          <>
            {/*
              Hermann, 16/12/2026 : « mettre Premier repos avant Fréquence, le nommer Date », choix B (en tête, comme la ligne « Date »
              du repos unique) : ordre Date, Durée, Fréquence, Dernier repos, Placement. [« Premier repos » après la Fréquence —
              remplacé.]
            */}
            {/*
              Premier repos : tous les rythmes (recette du 16/12/2026). Sans tiroir propre : toujours affiché, il grandissait après les
              autres lignes à l'ouverture du repos et faisait sauter la modale (vidéo de Hermann, 16/12/2026). [En personnalisé
              seulement (RP-3), en tiroir ; puis tiroir toujours ouvert — remplacé.]
            */}
                  {row("FIRST", t.date, firstMilestone !== null ? label(firstMilestone) : first === null ? strings.programs.sheet.chooseDate : formatDayMonthYear(first))}
                  <PeriodDrawer
                    open={selected === "FIRST"}
                    height={SEGMENT_ZONE + (firstMilestone === null ? CALENDAR_ZONE_HEIGHT : WHEEL_HEIGHT)}
                    separator={separator}
                    testID="program-structure-first-drawer"
                  >
                    {boundSegmented(
                      firstMilestone === null ? "DATE" : "MILESTONE",
                      (value) => withRest("FIRST", value === "DATE" ? firstAsDate() : withFirstMilestone(firstChoices[0]?.milestone ?? PROGRAM_START)),
                      "program-structure-first-bound",
                    )}
                    {firstMilestone === null
                      ? calendar(first ?? start ?? today, start ?? undefined, rest.lastDate ?? end ?? undefined, (date) => withRest("FIRST", withFirstDate(date)), "program-structure-first-calendar")
                      : milestoneWheel(firstChoices, firstMilestone, (milestone) => withRest("FIRST", withFirstMilestone(milestone)), "program-structure-first-milestone-wheel")}
                  </PeriodDrawer>
          </>
        )}
        {/* Règle des mouvements (motion.ts ; Hermann, 16/12/2026) : la ligne « Dernier repos » s'ouvre et se ferme en tiroir quand la
            fréquence change ; posée ouverte, sans mouvement, quand le repos se déplie. [Montée et démontée brusquement — remplacé.] */}
        <DrawerReveal open={!once} appearOpen testID="program-structure-last-reveal">
          <>
            {separator}
            {/* Dernier repos : « Fin du programme » par défaut (D-698). */}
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
                ? calendar(rest.lastDate ?? end ?? first ?? start ?? today, first ?? start ?? undefined, end ?? undefined, (date) => withRest("LAST", { ...withoutLastDate(rest), lastDate: date }), "program-structure-last-calendar")
                : milestoneWheel(lastChoices, lastMilestone, (milestone) => withRest("LAST", withLastMilestone(rest, milestone)), "program-structure-last-milestone-wheel")}
            </PeriodDrawer>
          </>
        </DrawerReveal>

      </View>
    );
  };

  return (
    <PlanningPopover
      anchor={open ? { x: 0, y: 0, width: 0, height: 0 } : null}
      width={Number.POSITIVE_INFINITY}
      onDismiss={cancel}
      dismissOnOutsidePress={false}
      centered
      fixedTop
      // D-702 (Hermann, 22/12/2026, « Présentation de la modale Repos ») : en-tête de la carte de création — photo, titre « Repos » en
      // blanc, croix et coche sur la photo —, fixe hors de la zone qui défile, comme la carte de création. [Titre texte « Repos » centré
      // entre la croix et la coche (`ModalHeader`) et séparateur — remplacés.]
      fixedHeader={
        open ? (
          <View style={[styles.card, styles.cardTop]}>
            <ProgramFormatHeader title={t.title} photo={REST_PHOTO} onCancel={cancel} cancelLabel={ts.cancel} onValidate={close} canValidate validateLabel={ts.validate} testIDPrefix="program-structure-header" />
          </View>
        ) : undefined
      }
      testID="program-structure-popover"
    >
      {open ? (
        <View style={[styles.card, styles.cardBody]} testID="program-structure">
          {setting.rests.map((rest) => {
            const summary = restSummary(rest, setting, programName, structureCalendar?.restDays.get(rest.id)?.[0] ?? null);
            const isExpanded = expanded === rest.id;
            return (
              <View key={rest.id} testID={`program-structure-rest-${rest.id}`}>
                {/* Glisser vers la gauche : « Supprimer », sans confirmation (D-702). */}
                <SwipeActionsRow
                  actions={[{ key: "delete", label: t.deleteRest, backgroundColor: colors.danger, onPress: () => remove(rest.id) }]}
                  revealed={revealed === rest.id}
                  onReveal={() => setRevealed(rest.id)}
                  onHide={() => setRevealed((current) => (current === rest.id ? null : current))}
                  onPress={() => toggleRest(rest.id)}
                  accessibilityLabel={`${summary.title}, ${summary.detail}${offCycle(rest) ? `, ${t.offCycle}` : ""}`}
                  accessibilityHint={t.expandRest}
                  accessibilityState={{ expanded: isExpanded }}
                  testID={`program-structure-rest-${rest.id}-swipe`}
                >
                  <View style={styles.summary}>
                    <View style={styles.summaryText}>
                      <Text style={[styles.summaryTitle, isExpanded ? styles.summaryTitleExpanded : null]} numberOfLines={1} testID={`program-structure-rest-${rest.id}-title`}>
                        {summary.title}
                      </Text>
                      <Text style={styles.summaryDetail} numberOfLines={1} testID={`program-structure-rest-${rest.id}-detail`}>
                        {summary.detail}
                      </Text>
                      {/* D-711 (Hermann, 20/12/2026) : rythme des phases changé après coup — récurrence signalée, conservée telle quelle. */}
                      {offCycle(rest) ? (
                        <Text style={styles.summaryDetail} numberOfLines={1} testID={`program-structure-rest-${rest.id}-off-cycle`}>
                          {t.offCycle}
                        </Text>
                      ) : null}
                    </View>
                    {/* Chevron à droite, tourné vers le bas quand le repos est déplié. */}
                    <Text style={[styles.chevron, isExpanded ? styles.chevronExpanded : null]} testID={`program-structure-rest-${rest.id}-chevron`}>
                      ›
                    </Text>
                  </View>
                </SwipeActionsRow>
                <DrawerReveal open={isExpanded} testID={`program-structure-rest-${rest.id}-reveal`}>
                  {isExpanded ? restRows(rest) : null}
                </DrawerReveal>
                {separator}
              </View>
            );
          })}
          {/* « Ajouter un repos » : texte et « + » bleus (PROG 13h). */}
          <Pressable onPress={add} accessibilityRole="button" accessibilityLabel={t.addRest} testID="program-structure-add-rest">
            <View style={styles.row}>
              <Text style={styles.addText}>{t.addRest}</Text>
              <Text style={styles.addPlus}>+</Text>
            </View>
            {reason?.row === "ADD" ? (
              <FadeText style={styles.hint} accessibilityLiveRegion="polite" testID="program-structure-add-rest-hint">
                {reason.text}
              </FadeText>
            ) : null}
          </Pressable>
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
  cardTop: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  cardBody: { borderTopLeftRadius: 0, borderTopRightRadius: 0 },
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
  // D-702 (PROG 13h) : titre « Repos » centré, Inter Semi Bold 17 ; synthèse d'un repos sur deux lignes (15 / 12, gris), chevron
  // gris 22 tourné vers le bas quand le repos est déplié, synthèse alors en bleu ; « Ajouter un repos » et « + » bleus.
  summary: { minHeight: 60, flexDirection: "row", alignItems: "center", paddingHorizontal: spacing[16], backgroundColor: colors.background },
  summaryText: { flex: 1, gap: 4 },
  summaryTitle: { ...type.body, fontSize: 15, color: colors.textPrimary },
  summaryTitleExpanded: { fontFamily: "Inter_600SemiBold", fontWeight: "600", color: colors.primary },
  summaryDetail: { ...type.supporting, fontSize: 12, color: colors.textSecondary },
  chevron: { fontSize: 22, color: colors.textSecondary, marginLeft: spacing[8] },
  chevronExpanded: { transform: [{ rotate: "90deg" }] },
  addText: { ...type.body, fontSize: 15, color: colors.primary },
  addPlus: { fontSize: 20, color: colors.primary },
  segmented: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: spacing[16] },
  segmentedRow: { flexDirection: "row", justifyContent: "space-around", alignItems: "center" },
  // D-698 : segmenté « À une date | À une échéance » en tête du tiroir du premier ou du dernier repos.
  boundZone: { height: SEGMENT_ZONE },
});
