import type { LocalDate, Routine } from "@/domain/planning/Routine";
import type { ProgramCalendar } from "@/domain/programs/programCalendar";
import { milestoneDate, sameMilestone, withFallback, type ProgramMilestone } from "@/domain/programs/programMilestones";

/** Calendrier utile à la résolution : bornes du programme et bandes des phases (sans phases : bornes seules). */
export type MilestoneCalendar = Pick<ProgramCalendar, "start" | "end" | "phases">;

/**
 * D-698 (Hermann, 14/12/2026 ; modèle validé le 15/12/2026) : dates d'une routine recalculées depuis ses échéances. Seule une échéance
 * explicite fait suivre le programme ; une borne « À une date » garde sa date (D-635 remplacé, Hermann : « une fin qui suit le
 * programme parce qu'elle tombe par hasard le même jour devient une règle cachée et ambiguë »).
 *
 * - Début : la date de l'échéance. Une routine déjà commencée ne recule pas dans le passé : un début reculé avant aujourd'hui
 *   s'arrête à aujourd'hui, ou au début actuel s'il est déjà passé (aucune occurrence passée créée, comme les bornes liées de D-635).
 * - Fin (routine répétée) : « jusqu'au » la date de l'échéance, jamais après la fin du programme, jamais avant le début.
 * - Phase supprimée : l'échéance se replie sur le début ou la fin du programme, et la référence est réécrite.
 * - Routine non rattachée : aucune échéance (détachement : dates gardées).
 *
 * `phasesKnown: false` (aperçu sans structure, bornes seules) : une échéance de phase n'est pas recalculée.
 * Rend la même routine si rien ne change.
 */
export function resolveRoutineMilestones(routine: Routine, calendar: MilestoneCalendar, today: LocalDate, options: { readonly phasesKnown?: boolean } = {}): Routine {
  if (routine.programId == null) {
    if (routine.startMilestone == null && routine.endMilestone == null) return routine;
    const { startMilestone: _start, endMilestone: _end, ...rest } = routine;
    return rest;
  }
  const phasesKnown = options.phasesKnown !== false;
  const follows = (milestone: ProgramMilestone | null | undefined): milestone is ProgramMilestone =>
    milestone != null && (phasesKnown || milestone.kind === "PROGRAM_START" || milestone.kind === "PROGRAM_END");
  let next: Routine = routine;

  if (follows(routine.startMilestone)) {
    const milestone = phasesKnown ? withFallback(routine.startMilestone, calendar.phases) : routine.startMilestone;
    let start = milestoneDate(milestone, calendar);
    if (start < routine.startDate && start < today) start = routine.startDate < today ? routine.startDate : today;
    if (start !== next.startDate || !sameMilestone(milestone, routine.startMilestone)) next = { ...next, startDate: start, startMilestone: milestone };
  }

  const repetition = next.repetition;
  if (repetition !== null && follows(routine.endMilestone)) {
    const milestone = phasesKnown ? withFallback(routine.endMilestone, calendar.phases) : routine.endMilestone;
    let end = milestoneDate(milestone, calendar);
    if (end > calendar.end) end = calendar.end;
    if (end < next.startDate) end = next.startDate;
    const unchanged = repetition.end.kind === "UNTIL" && repetition.end.date === end && sameMilestone(milestone, routine.endMilestone);
    if (!unchanged) next = { ...next, repetition: { ...repetition, end: { kind: "UNTIL", date: end } }, endMilestone: milestone };
  }
  return next;
}
