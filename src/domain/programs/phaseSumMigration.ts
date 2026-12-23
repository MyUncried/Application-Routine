import { dayNumber, isoWeekdayOf } from "@/domain/planning/dayNumber";
import type { LocalDate } from "@/domain/planning/Routine";

import { phaseAbsorbing, phasesTotal } from "./programCalendar";
import type { CalendarSetting } from "./ProgramStructure";

/**
 * D-703 (Hermann, 15/12/2026 : « Les phases font la durée ») — conversion d'un réglage existant (migration 064), sans perte de routine ni
 * de palier :
 *
 * 1. Semaine partielle : en hebdomadaire, un programme qui ne commence pas un lundi rattachait sa première semaine partielle à la première
 *    phase en plus de ses périodes (P4). Elle compte désormais comme une semaine de la phase : la première phase gagne une période, et
 *    ses jours restent les mêmes.
 * 2. Durée = somme des phases. Programme cohérent : inchangé. Règle retenue pour les programmes incohérents :
 *    - phases plus courtes que le programme (la dernière s'étirait jusqu'à la fin) : la dernière phase garde ces jours, la fin ne bouge
 *      pas ;
 *    - phases qui dépassaient la fin (message « Les phases dépassent la fin du programme de N jours ») : la fin recule jusqu'au bout de
 *      la dernière phase ; aucune phase n'est raccourcie ni supprimée.
 *
 * 3. Interrupteur « Phases » : une phase unique sans nom (programme « sans phase », D-691) est masquée, la durée et la fin ne changent
 *    pas ; une phase unique nommée, ou plusieurs phases, restent affichées [interprétation : l'affichage existant est conservé].
 */
export function settingAsPhaseSum(setting: CalendarSetting, anchorDate: LocalDate): CalendarSetting {
  const first = setting.phases[0];
  if (first === undefined) return setting;
  if (setting.phases.length === 1 && (first.name === undefined || first.name.trim() === "")) {
    const hidden: CalendarSetting = { ...setting, phasesHidden: true };
    return phaseAbsorbing(hidden, anchorDate, 0, setting.prescribedDays) ?? hidden;
  }
  const shifted =
    setting.periodMode === "CALENDAR" && isoWeekdayOf(dayNumber(anchorDate)) !== 1 ? { ...setting, phases: [{ ...first, periods: first.periods + 1 }, ...setting.phases.slice(1)] } : setting;
  const total = phasesTotal(shifted, anchorDate);
  if (total < shifted.prescribedDays) return phaseAbsorbing(shifted, anchorDate, shifted.phases.length - 1, shifted.prescribedDays) ?? { ...shifted, prescribedDays: total };
  return total === shifted.prescribedDays ? shifted : { ...shifted, prescribedDays: total };
}
