import { dayNumber, fromDayNumber, isoWeekdayOf } from "@/domain/planning/dayNumber";
import type { LocalDate } from "@/domain/planning/Routine";

import { settingForNewEnd } from "./programCalendar";
import { FIRST_PHASE_ID, type CalendarSetting, type PhaseSetting } from "./ProgramStructure";

/**
 * D-704 (Hermann, 15/12/2026) : formats proposés par la page « Nouveau programme ». Un format initialise seulement la création :
 * aucun lien n'est gardé entre le programme et son format [remplacé le 24/12/2026 : le format est enregistré avec le programme, pour la
 * carte du catalogue seulement]. Hermann, 19/12/2026 : « on peut développer ce qui existe (libre et
 * décharge), et laisser désactiver le reste en attendant que je les spécifie » — Blocs et Objectif date affichés, inactifs.
 */
// D-704 (20/12/2026) : Reprise ajoutée, juste sous Programme libre ; Blocs et Objectif date spécifiés, donc proposés.
export type ProgramFormat = "FREE" | "RECOVERY" | "BLOCKS" | "DELOAD" | "TARGET_DATE";

export const PROGRAM_FORMATS: readonly ProgramFormat[] = ["FREE", "RECOVERY", "BLOCKS", "DELOAD", "TARGET_DATE"];

/** Formats spécifiés, donc proposés (D-704, 20/12/2026 : tous). */
export function isProgramFormatAvailable(_format: ProgramFormat): boolean {
  return true;
}

export function isProgramFormat(value: unknown): value is ProgramFormat {
  return typeof value === "string" && (PROGRAM_FORMATS as readonly string[]).includes(value);
}

/** Cycles avec allègement (PROG 13j ; « décharge » remplacé le 20/12/2026) : 3 cycles de 3 périodes de charge par défaut [bornes : interprétation, 19/12/2026]. */
export const DELOAD_DEFAULT_CYCLES = 3;
export const DELOAD_DEFAULT_LOAD_PERIODS = 3;
export const DELOAD_CYCLES_MIN = 1;
export const DELOAD_CYCLES_MAX = 12;
export const DELOAD_LOAD_MIN = 1;
export const DELOAD_LOAD_MAX = 8;
/** D-704 : « Charge (3 périodes, suivie d'une période de décharge) ». */
export const DELOAD_PERIODS = 1;

/**
 * D-704, *Cycles avec allègement* : « Nombre de cycles » (3), « Charge » (3 périodes, suivie d'une période allégée) ;
 * Charge 1, Allégée 1, Charge 2… ; Pendant et Fin calculés. Le rythme (période), les repos et le thème du réglage sont gardés ;
 * les phases sont affichées (« les phases font la durée », D-703). La première phase garde l'identité de la phase créée avec le
 * programme.
 */
export function deloadSetting(
  base: CalendarSetting,
  cycles: number,
  loadPeriods: number,
  names: { readonly load: (n: number) => string; readonly deload: (n: number) => string },
  newId: (index: number) => string,
): CalendarSetting {
  const count = Math.max(DELOAD_CYCLES_MIN, Math.min(DELOAD_CYCLES_MAX, Math.trunc(cycles)));
  const load = Math.max(DELOAD_LOAD_MIN, Math.min(DELOAD_LOAD_MAX, Math.trunc(loadPeriods)));
  const phases: PhaseSetting[] = [];
  for (let cycle = 1; cycle <= count; cycle += 1) {
    // D-711 : rôle des phases (charge, allégée), qui fait du programme un programme en cycles.
    phases.push({ id: phases.length === 0 ? (base.phases[0]?.id ?? FIRST_PHASE_ID) : newId(phases.length), periods: load, adjustDays: 0, name: names.load(cycle), cycle: "LOAD" });
    phases.push({ id: newId(phases.length), periods: DELOAD_PERIODS, adjustDays: 0, name: names.deload(cycle), cycle: "DELOAD" });
  }
  const { phasesHidden: _hidden, ...shown } = base;
  return { ...shown, phases, prescribedDays: count * (load + DELOAD_PERIODS) * base.periodDays };
}

/** Nombre de cycles et périodes de charge d'un réglage créé par `deloadSetting` (phases alternées). */
export function deloadShape(setting: Pick<CalendarSetting, "phases">): { readonly cycles: number; readonly loadPeriods: number } {
  return { cycles: Math.max(DELOAD_CYCLES_MIN, Math.floor(setting.phases.length / 2)), loadPeriods: setting.phases[0]?.periods ?? DELOAD_DEFAULT_LOAD_PERIODS };
}

/** D-701 (20/12/2026) : lundi du jour donné s'il en est un, sinon lundi suivant. */
export function mondayOnOrAfter(date: LocalDate): LocalDate {
  const day = dayNumber(date);
  return fromDayNumber(day + ((8 - isoWeekdayOf(day)) % 7));
}

/** Phases d'un format (noms et périodes) ; la première garde l'identité de la phase créée avec le programme ; phases affichées. */
function formatSetting(base: CalendarSetting, list: readonly { readonly name: string; readonly periods: number }[], newId: (index: number) => string): CalendarSetting {
  const phases: PhaseSetting[] = list.map((item, index) => ({ id: index === 0 ? (base.phases[0]?.id ?? FIRST_PHASE_ID) : newId(index), periods: item.periods, adjustDays: 0, name: item.name }));
  const { phasesHidden: _hidden, ...shown } = base;
  return { ...shown, phases, prescribedDays: list.reduce((total, item) => total + item.periods, 0) * base.periodDays };
}

/** Part arrondie d'un total de périodes, bornée. */
function share(total: number, ratio: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(total * ratio)));
}

const clampInt = (value: number, min: number, max: number) => Math.max(min, Math.min(max, Math.trunc(value)));

/** D-704, *Reprise* : « Durée » (6 périodes par défaut, 3 au moins) [maximum : interprétation]. */
export const RECOVERY_DEFAULT_PERIODS = 6;
export const RECOVERY_MIN_PERIODS = 3;
export const RECOVERY_MAX_PERIODS = 52;

/** « trois phases de durées égales, arrondies à la période, l'écart allant à la dernière » : Mobilité, Renforcement, Retour au sport. */
export function recoveryPeriods(total: number): readonly [number, number, number] {
  const count = clampInt(total, RECOVERY_MIN_PERIODS, RECOVERY_MAX_PERIODS);
  const each = Math.floor(count / 3);
  return [each, each, count - 2 * each];
}

export function recoverySetting(base: CalendarSetting, total: number, names: readonly [string, string, string], newId: (index: number) => string): CalendarSetting {
  const periods = recoveryPeriods(total);
  return formatSetting(base, names.map((name, index) => ({ name, periods: periods[index]! })), newId);
}

/** D-704, *Blocs* : « Durée » (9 périodes par défaut, 12 au plus) [minimum 3 : interprétation, une période par phase]. */
export const BLOCKS_DEFAULT_PERIODS = 9;
export const BLOCKS_MIN_PERIODS = 3;
export const BLOCKS_MAX_PERIODS = 12;

/** Volume (environ 45 %), Intensité (environ 35 %), Pic de forme (environ 20 %, 1 à 2 périodes), arrondies à la période. */
export function blocksPeriods(total: number): readonly [number, number, number] {
  const count = clampInt(total, BLOCKS_MIN_PERIODS, BLOCKS_MAX_PERIODS);
  const peak = share(count, 0.2, 1, 2);
  const intensity = share(count, 0.35, 1, count);
  return [count - peak - intensity, intensity, peak];
}

export function blocksSetting(base: CalendarSetting, total: number, names: readonly [string, string, string], newId: (index: number) => string): CalendarSetting {
  const periods = blocksPeriods(total);
  return formatSetting(base, names.map((name, index) => ({ name, periods: periods[index]! })), newId);
}

/** D-704, *Objectif date* : échéance par défaut (PROG 13l : 16 semaines) [interprétation] ; moins de 4 périodes : une seule phase. */
export const TARGET_DATE_DEFAULT_WEEKS = 16;
export const TARGET_DATE_SINGLE_BELOW = 4;

/** Base (le reste), Développement (environ 35 %), Affûtage (environ 15 %, 1 à 3 périodes) ; moins de 4 périodes : une phase. */
export function targetDatePeriods(total: number): readonly number[] {
  const count = Math.max(1, Math.trunc(total));
  if (count < TARGET_DATE_SINGLE_BELOW) return [count];
  const taper = share(count, 0.15, 1, 3);
  const development = share(count, 0.35, 1, count);
  return [count - development - taper, development, taper];
}

/**
 * D-704, *Objectif date* : phases calculées à rebours depuis l'échéance ; « la Fin reste le jour de l'échéance, même si ce n'est pas un
 * dimanche : la dernière semaine d'Affûtage s'arrête au jour J » (la dernière phase absorbe la période incomplète).
 */
export function targetDateSetting(
  base: CalendarSetting,
  start: LocalDate,
  deadline: LocalDate,
  names: { readonly base: string; readonly development: string; readonly taper: string; readonly single: string },
  newId: (index: number) => string,
): CalendarSetting {
  const days = Math.max(1, dayNumber(deadline) - dayNumber(start) + 1);
  const periods = targetDatePeriods(Math.ceil(days / base.periodDays));
  const labels = periods.length === 1 ? [names.single] : [names.base, names.development, names.taper];
  const setting = formatSetting(base, periods.map((count, index) => ({ name: labels[index]!, periods: count })), newId);
  return settingForNewEnd(setting, start, deadline);
}
