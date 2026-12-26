import type { LocalDate } from "@/domain/planning/Routine";

import { lengthened, phaseTime, removalChoices, removePhases, totalled, withoutHidden, type InsertSide, type MutationContext, type MutationResult, type PhaseCarry } from "./phaseMutations";
import type { ProgramCalendar } from "./programCalendar";
import { DELOAD_PERIODS } from "./programFormats";
import type { CalendarSetting, CalendarVersion, PhaseSetting } from "./ProgramStructure";

/**
 * D-711 (registre ch. 07 ; Hermann, 20/12/2026) — programme « Cycles avec allègement ». Fonctions pures.
 *
 * - Programme en cycles : ses phases portent leur rôle (charge ou allégée, `PhaseSetting.cycle`), posé à la création.
 * - « Dans ce format, le « + » d'une phase (et l'appui long « Ajouter avant / après ») ajoute un cycle entier, Charge N puis Allégée N ;
 *   supprimer une charge supprime aussi son Allégée (règles de fin libre / fin fixe de D-703 appliquées à la durée du cycle). »
 * - Jours allégés : jours des phases allégées, pour les semaines allégées des routines.
 */

export function isCycleSetting(setting: Pick<CalendarSetting, "phases">): boolean {
  return setting.phases.some((phase) => phase.cycle !== undefined);
}

export const isLoadPhase = (phase: Pick<PhaseSetting, "cycle">) => phase.cycle === "LOAD";
export const isDeloadPhase = (phase: Pick<PhaseSetting, "cycle">) => phase.cycle === "DELOAD";

/** Phases du cycle d'une phase : la charge et l'allégée qui la suit ; une allégée : elle et la charge qui la précède. */
export function cyclePhaseIds(setting: Pick<CalendarSetting, "phases">, phaseId: string): readonly string[] {
  const phases = setting.phases;
  const index = phases.findIndex((phase) => phase.id === phaseId);
  if (index < 0) return [];
  const phase = phases[index]!;
  if (isDeloadPhase(phase)) {
    const load = phases[index - 1];
    return load !== undefined && isLoadPhase(load) ? [load.id, phase.id] : [phase.id];
  }
  const deload = phases[index + 1];
  return deload !== undefined && isDeloadPhase(deload) ? [phase.id, deload.id] : [phase.id];
}

/** Noms par défaut des phases : « Charge N », « Allégée N ». */
export type CycleNames = { readonly load: (n: number) => string; readonly deload: (n: number) => string };

/**
 * Numérotation suivie après un cycle ajouté ou supprimé : une phase qui porte le nom par défaut de son ancien rang prend celui du
 * nouveau ; un nom changé par l'utilisateur est gardé. [Interprétation technique.]
 */
function renumbered(before: readonly PhaseSetting[], after: readonly PhaseSetting[], names: CycleNames): PhaseSetting[] {
  const rank = (phases: readonly PhaseSetting[], id: string) => {
    let load = 0;
    let deload = 0;
    for (const phase of phases) {
      if (isLoadPhase(phase)) load += 1;
      if (isDeloadPhase(phase)) deload += 1;
      if (phase.id === id) return isLoadPhase(phase) ? load : deload;
    }
    return 0;
  };
  const nameAt = (phase: PhaseSetting, n: number) => (isLoadPhase(phase) ? names.load(n) : names.deload(n));
  return after.map((phase) => {
    if (phase.cycle === undefined) return phase;
    const old = before.find((item) => item.id === phase.id);
    const target = nameAt(phase, rank(after, phase.id));
    if (old === undefined) return { ...phase, name: target };
    return old.name === nameAt(old, rank(before, old.id)) && old.name !== target ? { ...phase, name: target } : phase;
  });
}

function withNames(result: MutationResult, before: readonly PhaseSetting[], names: CycleNames): MutationResult {
  if (result.status === "REFUSED") return result;
  if (result.status === "CHOOSE")
    return { ...result, options: result.options.map((option) => ({ ...option, setting: { ...option.setting, phases: renumbered(before, option.setting.phases, names) } })) };
  return { ...result, setting: { ...result.setting, phases: renumbered(before, result.setting.phases, names) } };
}

/** Durée de charge d'un cycle : celle de la charge du cycle donné, à défaut de la dernière charge. */
function loadPeriodsOf(setting: CalendarSetting, phaseId: string | null): number {
  const ids = phaseId === null ? [] : cyclePhaseIds(setting, phaseId);
  const load = setting.phases.find((phase) => ids.includes(phase.id) && isLoadPhase(phase)) ?? [...setting.phases].reverse().find(isLoadPhase);
  return load === undefined ? 1 : Math.max(1, Math.ceil((load.periods * setting.periodDays + load.adjustDays) / setting.periodDays));
}

/**
 * « + » : un cycle ajouté à la fin, charge de même durée que la précédente ; le programme s'allonge. Fin fixe (D-703 du 22/12/2026,
 * appliqué à la durée d'un cycle) : le cycle le plus court (une période de charge et l'allégée), sans phase suivante — seul « Avancer le
 * début du programme » est possible. [Confirmation de report de la fin — remplacé.]
 */
export function addCycle(setting: CalendarSetting, ids: readonly [string, string], names: CycleNames, context: MutationContext): MutationResult {
  if (setting.phases.length === 0) return { status: "REFUSED", reason: "NO_PHASES" };
  const cycle = (load: number): PhaseSetting[] => [...setting.phases, { id: ids[0], periods: load, adjustDays: 0, cycle: "LOAD" }, { id: ids[1], periods: DELOAD_PERIODS, adjustDays: 0, cycle: "DELOAD" }];
  if (context.endFixed) return withNames(lengthened(withoutHidden(setting), cycle(1), setting.phases.length + 2, 1 + DELOAD_PERIODS, context), setting.phases, names);
  return withNames(totalled(withoutHidden(setting), cycle(loadPeriodsOf(setting, null)), context), setting.phases, names);
}

/**
 * « Ajouter avant / après » : un cycle entier avant ou après le cycle de la phase touchée. Fin libre : charge de la durée de celle du
 * cycle touché, le programme s'allonge. Fin fixe (D-703 du 22/12/2026, appliqué à la durée du cycle) : le cycle le plus court (une
 * période de charge et l'allégée) — « Raccourcir <phase qui le suit> » (si elle garde au moins une période) ou « Avancer le début du
 * programme ». [Confirmation de report de la fin — remplacé. Durée du cycle inséré en fin fixe : interprétation.]
 */
export function insertCycle(setting: CalendarSetting, ids: readonly [string, string], targetId: string, side: InsertSide, names: CycleNames, context: MutationContext): MutationResult {
  const cycle = cyclePhaseIds(setting, targetId);
  if (cycle.length === 0) return { status: "REFUSED", reason: "PHASE_NOT_FOUND" };
  const first = setting.phases.findIndex((phase) => phase.id === cycle[0]);
  const position = side === "BEFORE" ? first : first + cycle.length;
  const follower = setting.phases[position];
  if (follower !== undefined && phaseTime(context.calendar, follower.id, context.today) !== "FUTURE") return { status: "REFUSED", reason: "PHASE_PAST_OR_CURRENT" };
  const insert = (load: number, phases: readonly PhaseSetting[]): PhaseSetting[] => [
    ...phases.slice(0, position),
    { id: ids[0], periods: load, adjustDays: 0, cycle: "LOAD" },
    { id: ids[1], periods: DELOAD_PERIODS, adjustDays: 0, cycle: "DELOAD" },
    ...phases.slice(position),
  ];
  const base = withoutHidden(setting);
  if (!context.endFixed) return withNames(totalled(base, insert(loadPeriodsOf(setting, targetId), setting.phases), context), setting.phases, names);
  return withNames(lengthened(base, insert(1, setting.phases), position + 2, 1 + DELOAD_PERIODS, context), setting.phases, names);
}

/** Supprimer une charge (ou son allégée) : le cycle entier, report D-703 de sa durée (`carry`). */
export function removeCycle(setting: CalendarSetting, phaseId: string, names: CycleNames, context: MutationContext, carry: PhaseCarry = "END"): MutationResult {
  return withNames(removePhases(setting, cyclePhaseIds(setting, phaseId), context, carry), setting.phases, names);
}

/** D-703, fin fixe (22/12/2026) : choix proposés à la suppression d'un cycle (`removalChoices` appliqué au cycle entier). */
export function cycleRemovalChoices(setting: CalendarSetting, phaseId: string, names: CycleNames, context: MutationContext): MutationResult {
  return withNames(removalChoices(setting, cyclePhaseIds(setting, phaseId), context), setting.phases, names);
}

/** Phases allégées connues de toutes les versions du programme (une phase garde son identité d'une version à l'autre). */
export function deloadPhaseIds(versions: readonly Pick<CalendarVersion, "setting">[]): ReadonlySet<string> {
  const ids = new Set<string>();
  for (const version of versions) for (const phase of version.setting.phases) if (isDeloadPhase(phase)) ids.add(phase.id);
  return ids;
}

/**
 * D-719, position dans le cycle (Hermann, 26/12/2026) : cycles du programme — chacun du premier jour de sa charge au dernier jour de
 * l'allégée qui la suit (la charge seule si aucune allégée ne suit). Une phase sans jour dans le programme est ignorée.
 */
export function cycleSpans(phases: readonly Pick<PhaseSetting, "id" | "cycle">[], calendar: Pick<ProgramCalendar, "phases">): { readonly start: LocalDate; readonly loadEnd: LocalDate; readonly end: LocalDate }[] {
  const span = (id: string) => calendar.phases.find((candidate) => candidate.id === id);
  const result: { start: LocalDate; loadEnd: LocalDate; end: LocalDate }[] = [];
  phases.forEach((phase, index) => {
    if (!isLoadPhase(phase)) return;
    const load = span(phase.id);
    if (load?.bandStart == null || load.bandEnd == null) return;
    const next = phases[index + 1];
    const deload = next !== undefined && isDeloadPhase(next) ? span(next.id) : undefined;
    result.push({ start: load.bandStart, loadEnd: load.bandEnd, end: deload?.bandEnd ?? load.bandEnd });
  });
  return result;
}

/** Jours des phases allégées du calendrier, dans l'ordre. */
export function deloadDays(calendar: Pick<ProgramCalendar, "days">, deloadIds: ReadonlySet<string>): LocalDate[] {
  return calendar.days.filter((day) => day.phaseId !== null && deloadIds.has(day.phaseId)).map((day) => day.date);
}

/**
 * D-711, repos cycliques (registre ch. 07, point « Repos » ; Hermann, 20/12/2026 : « où doivent se mettre les jours de repos ? […] ce
 * devrait être cyclique aussi » ; « Ok ») : dans un programme en cycles, la récurrence d'un repos est un multiple du rythme des phases
 * (`periodDays`), pour qu'il tombe au même endroit dans chaque cycle. Les rythmes « début / fin de période » le sont par construction
 * (toutes les N périodes) ; le repos ponctuel reste libre ; seule la récurrence « Autre » (tous les X jours | semaines) est bornée.
 */
export type CadenceUnit = "DAY" | "WEEK";

/** Récurrence « Autre » qui suit le rythme des phases (toujours vrai pour les autres rythmes et le repos ponctuel). */
export function cadenceFollowsCycle(cadenceDays: number, periodDays: number): boolean {
  return periodDays > 0 && cadenceDays % periodDays === 0;
}

/** Valeurs proposées par la roulette « Autre » en cycles : jours multiples du rythme ; semaines dont la durée en est un multiple. */
export function cycleCadenceCounts(unit: CadenceUnit, periodDays: number, counts: readonly number[]): number[] {
  return counts.filter((count) => cadenceFollowsCycle(unit === "WEEK" ? count * 7 : count, periodDays));
}

/** Récurrence ramenée à la plus proche valeur autorisée, au-dessus (au-dessous si aucune) : jours, dans l'unité demandée. */
export function snapCycleCadence(days: number, unit: CadenceUnit, periodDays: number, counts: readonly number[]): number {
  const allowed = cycleCadenceCounts(unit, periodDays, counts).map((count) => (unit === "WEEK" ? count * 7 : count));
  if (allowed.length === 0) return days;
  return allowed.find((value) => value >= days) ?? allowed[allowed.length - 1]!;
}
