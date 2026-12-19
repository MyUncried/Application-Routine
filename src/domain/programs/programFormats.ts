import { FIRST_PHASE_ID, type CalendarSetting, type PhaseSetting } from "./ProgramStructure";

/**
 * D-704 (Hermann, 15/12/2026) : formats proposés par la page « Nouveau programme ». Un format initialise seulement la création :
 * aucun lien n'est gardé entre le programme et son format. Hermann, 19/12/2026 : « on peut développer ce qui existe (libre et
 * décharge), et laisser désactiver le reste en attendant que je les spécifie » — Blocs et Objectif date affichés, inactifs.
 */
export type ProgramFormat = "FREE" | "BLOCKS" | "DELOAD" | "TARGET_DATE";

export const PROGRAM_FORMATS: readonly ProgramFormat[] = ["FREE", "BLOCKS", "DELOAD", "TARGET_DATE"];

/** Formats spécifiés, donc proposés (19/12/2026). */
export function isProgramFormatAvailable(format: ProgramFormat): boolean {
  return format === "FREE" || format === "DELOAD";
}

export function isProgramFormat(value: unknown): value is ProgramFormat {
  return typeof value === "string" && (PROGRAM_FORMATS as readonly string[]).includes(value);
}

/** Cycles avec décharge (PROG 13j) : 3 cycles de 3 périodes de charge par défaut [bornes : interprétation, 19/12/2026]. */
export const DELOAD_DEFAULT_CYCLES = 3;
export const DELOAD_DEFAULT_LOAD_PERIODS = 3;
export const DELOAD_CYCLES_MIN = 1;
export const DELOAD_CYCLES_MAX = 12;
export const DELOAD_LOAD_MIN = 1;
export const DELOAD_LOAD_MAX = 8;
/** D-704 : « Charge (3 périodes, suivie d'une période de décharge) ». */
export const DELOAD_PERIODS = 1;

/**
 * D-704, *Cycles avec décharge* : « Nombre de cycles » (3), « Charge » (3 périodes, suivie d'une période de décharge) ;
 * Charge 1, Décharge 1, Charge 2… ; Pendant et Fin calculés. Le rythme (période), les repos et le thème du réglage sont gardés ;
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
    phases.push({ id: phases.length === 0 ? (base.phases[0]?.id ?? FIRST_PHASE_ID) : newId(phases.length), periods: load, adjustDays: 0, name: names.load(cycle) });
    phases.push({ id: newId(phases.length), periods: DELOAD_PERIODS, adjustDays: 0, name: names.deload(cycle) });
  }
  const { phasesHidden: _hidden, ...shown } = base;
  return { ...shown, phases, prescribedDays: count * (load + DELOAD_PERIODS) * base.periodDays };
}

/** Nombre de cycles et périodes de charge d'un réglage créé par `deloadSetting` (phases alternées). */
export function deloadShape(setting: Pick<CalendarSetting, "phases">): { readonly cycles: number; readonly loadPeriods: number } {
  return { cycles: Math.max(DELOAD_CYCLES_MIN, Math.floor(setting.phases.length / 2)), loadPeriods: setting.phases[0]?.periods ?? DELOAD_DEFAULT_LOAD_PERIODS };
}
