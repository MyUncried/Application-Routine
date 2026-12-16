import { parseLocalDate, type LocalDate } from "@/domain/planning/Routine";
import { withFallback, type ProgramMilestone } from "@/domain/programs/programMilestones";
import { isWeeklyPeriod, restRhythm, type CalendarSetting, type PhaseSetting, type RestSetting } from "@/domain/programs/ProgramStructure";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";
import { appLocaleTag } from "@/shared/i18n/locale";

import { unitLabel } from "./programPeriod";
import { formatDayMonth } from "./programPresentation";

/**
 * D-702 (Hermann, 15/12/2026 ; Figma PROG 13h `14830:26981`) : synthèse d'un repos sur deux lignes — durée et rythme (« 2 jours
 * toutes les 2 semaines ») ; dessous, en gris, place dans la période, bornes et placement (« Fin de semaine · Accumulation →
 * Intensification »). Repos unique : « 1 semaine le lun. 16 nov. » / « Une fois · inséré entre les semaines ».
 *
 * [Choix de Claude, à valider] Bornes écrites seulement si l'une n'est pas celle du programme entier (début : premier repos par
 * défaut ; fin : « Fin du programme ») ; une borne de phase s'écrit du seul nom de la phase, comme dans PROG 13h ; placement écrit
 * seulement s'il est inséré (PROG 13h n'écrit pas « intégrés »).
 */

const t = strings.programs.structure;

export type RestSummary = { readonly title: string; readonly detail: string };

type Unit = "DAY" | "WEEK";

function daysText(days: number, unit: Unit): string {
  const count = unit === "WEEK" ? days / 7 : days;
  return `${count} ${unitLabel(unit, count)}`;
}

/** « lun. 16 nov. ». */
export function weekdayDayMonth(date: LocalDate): string {
  return `${parseLocalDate(date).toLocaleDateString(appLocaleTag, { weekday: "short" })} ${formatDayMonth(date)}`;
}

function phaseName(milestone: ProgramMilestone, phases: readonly Pick<PhaseSetting, "id" | "name">[], programName: string): string {
  const shown = withFallback(milestone, phases);
  if (shown.kind === "PROGRAM_START") return t.programStart;
  if (shown.kind === "PROGRAM_END") return t.programEnd;
  const phase = phases.find((item) => item.id === shown.phaseId);
  return phase?.name !== undefined && phase.name.trim() !== "" ? phase.name.trim() : programName;
}

export function restSummary(rest: RestSetting, setting: Pick<CalendarSetting, "periodMode" | "periodDays" | "phases">, programName: string, firstDay: LocalDate | null = null): RestSummary {
  const weekly = isWeeklyPeriod(setting);
  const duration = daysText(rest.durationDays, rest.durationUnit ?? "DAY");
  const unitOne = weekly ? t.weekOne : t.periodOne;
  const unitMany = weekly ? t.weekMany : t.periodMany;
  const inserted = rest.mode === "INSERTED";
  if (rest.once === true) {
    const date = rest.firstDate ?? "";
    return {
      title: fillTemplate(t.summaryOnce, { duration, date: date === "" ? "" : weekdayDayMonth(date) }),
      detail: [t.detailOnce, ...(inserted ? [fillTemplate(t.detailInsertedOne, { units: unitMany })] : [])].join(" · "),
    };
  }
  const rhythm = restRhythm(rest);
  let title: string;
  let place: string;
  if (rhythm === "CUSTOM") {
    const cadenceUnit: Unit = rest.cadenceUnit ?? "DAY";
    title = fillTemplate(t.summaryCustom, { duration, every: cadenceUnit === "WEEK" ? t.everyWeeks.toLowerCase() : t.every.toLowerCase(), cadence: daysText(rest.cadenceDays, cadenceUnit) });
    place = t.detailCustom;
  } else {
    const every = rest.everyPeriods ?? 1;
    title = every > 1 ? fillTemplate(t.summaryEveryPeriods, { duration, count: String(every), unit: unitMany }) : fillTemplate(t.summaryEachPeriod, { duration, unit: unitOne });
    place = fillTemplate(rhythm === "PERIOD_START" ? t.detailStart : t.detailEnd, { unit: unitOne });
  }
  // Recette du 16/12/2026 : premier repos d'un rythme de période (`periodFirst*`) — à une date, la date réelle du premier repos.
  const firstMilestone = rhythm === "CUSTOM" ? rest.firstMilestone : rest.periodFirstMilestone;
  const first = firstMilestone !== undefined ? phaseName(firstMilestone, setting.phases, programName) : null;
  const periodFirst = rhythm !== "CUSTOM" && rest.periodFirstDate !== undefined ? formatDayMonth(firstDay ?? rest.periodFirstDate) : null;
  const last = rest.lastMilestone !== undefined ? phaseName(rest.lastMilestone, setting.phases, programName) : rest.lastDate !== undefined ? formatDayMonth(rest.lastDate) : null;
  const firstShown = first ?? periodFirst ?? (rhythm === "CUSTOM" && rest.firstDate !== undefined && last !== null ? formatDayMonth(rest.firstDate) : null);
  const bounds = first === null && periodFirst === null && last === null ? null : `${firstShown ?? t.programStart} → ${last ?? t.programEnd}`;
  return {
    title,
    detail: [place, ...(bounds === null ? [] : [bounds]), ...(inserted ? [fillTemplate(t.detailInsertedMany, { units: unitMany })] : [])].join(" · "),
  };
}
