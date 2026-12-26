import { DEFAULT_DELOAD_MODE, type LocalDate, type Routine } from "@/domain/planning/Routine";
import type { ProgramCalendar } from "@/domain/programs/programCalendar";
import { milestoneDate, PROGRAM_END, sameMilestone, withFallback, type ProgramMilestone } from "@/domain/programs/programMilestones";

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
 * - D-706 (Hermann, 17/12/2026) : routine commencée (`startedOn`, date de sa première séance réalisée) — le début ne suit plus son
 *   échéance : la date réelle est gardée et l'accroche retirée ; un début postérieur à la première séance réalisée revient à elle.
 *   Seule la fin suit encore son échéance.
 *
 * `phasesKnown: false` (aperçu sans structure, bornes seules) : une échéance de phase n'est pas recalculée.
 * Rend la même routine si rien ne change.
 */
export function resolveRoutineMilestones(routine: Routine, calendar: MilestoneCalendar, today: LocalDate, options: { readonly phasesKnown?: boolean; readonly startedOn?: LocalDate | null } = {}): Routine {
  if (routine.programId == null) {
    if (routine.startMilestone == null && routine.endMilestone == null) return routine;
    const { startMilestone: _start, endMilestone: _end, ...rest } = routine;
    return rest;
  }
  const phasesKnown = options.phasesKnown !== false;
  const follows = (milestone: ProgramMilestone | null | undefined): milestone is ProgramMilestone =>
    milestone != null && (phasesKnown || milestone.kind === "PROGRAM_START" || milestone.kind === "PROGRAM_END");
  let next: Routine = routine;

  if (options.startedOn != null) {
    const start = routine.startDate > options.startedOn ? options.startedOn : routine.startDate;
    if (start !== routine.startDate || routine.startMilestone != null) {
      const { startMilestone: _started, ...rest } = routine;
      next = { ...rest, startDate: start };
    }
  } else if (follows(routine.startMilestone)) {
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

/**
 * Écart de recette du 17/12/2026 (routine « Test » du programme « Test v2 » : début réglé sur le début du programme, 17 déc., carte
 * « 16 déc. au 27 déc. ») : le calendrier d'un programme commencé dont le début est ensuite reporté garde les jours de sa version
 * précédente (version suivante à partir de demain) — son premier jour et la bande de sa première phase restaient à l'ancien début.
 * Les échéances se résolvent dans le programme : aucune n'est avant son début (`programStart`).
 */
export function programMilestoneCalendar(calendar: MilestoneCalendar, programStart: LocalDate): MilestoneCalendar {
  if (calendar.start >= programStart) return calendar;
  const bounded = (date: LocalDate | null) => (date === null || date >= programStart ? date : programStart);
  return {
    start: programStart,
    end: calendar.end < programStart ? programStart : calendar.end,
    phases: calendar.phases.map((phase) => ({ ...phase, bandStart: bounded(phase.bandStart), bandEnd: bounded(phase.bandEnd) })),
  };
}

/**
 * Recette du 25/12/2026 (M, Hermann : « Oui il faut l'étendre, il n'y a pas d'exception ») : routine existante rattachée à un
 * programme en cycles (D-711) — étendue à tout le programme, comme une routine créée dans ce format : fin « Fin du programme » ;
 * début « Début de Charge 1 » s'il est à venir, sinon aujourd'hui ; une routine dont le début est déjà passé le garde (aucun créneau
 * passé effacé), une routine commencée aussi (D-706). [D-711 « Routine limitée à une partie du programme : hors de ce format » —
 * remplacé.] Routine sans répétition : inchangée [interprétation : une séance unique ne s'étend pas ; à arbitrer].
 * `firstLoadPhaseId` : première phase de charge du programme. Rend la même routine si rien ne change.
 * Recette du 26/12/2026 (b, Hermann : « Programme existant en cycle, rattacher une routine existante : il n'y a pas de période allégée
 * sur la frise ni de pause ») : une routine rattachée sans réglage des semaines allégées prend celui par défaut de D-711 (« Semaines
 * allégées (Séries −50 % par défaut) »), à partir d'aujourd'hui, comme une routine planifiée dans ce format ; un réglage existant est gardé.
 */
export function cycleAttachedRoutine(routine: Routine, firstLoadPhaseId: string | null, calendar: MilestoneCalendar, today: LocalDate, startedOn: LocalDate | null = null): Routine {
  if (routine.programId == null || routine.repetition === null) return routine;
  const { startMilestone: _start, ...rest } = routine;
  const deload = routine.deload !== undefined && routine.deload.length > 0 ? routine.deload : [{ from: today, mode: DEFAULT_DELOAD_MODE }];
  let base: Routine = { ...routine, endMilestone: PROGRAM_END, deload };
  if (startedOn == null && routine.startDate >= today) {
    const load: ProgramMilestone | null = firstLoadPhaseId === null ? null : { kind: "PHASE_START", phaseId: firstLoadPhaseId };
    const loadStart = load === null ? null : milestoneDate(load, calendar);
    base =
      load !== null && loadStart !== null && loadStart >= today ? { ...rest, startDate: loadStart, startMilestone: load, endMilestone: PROGRAM_END, deload } : { ...rest, startDate: today, endMilestone: PROGRAM_END, deload };
  }
  const next = resolveRoutineMilestones(base, calendar, today, { startedOn });
  return JSON.stringify(next) === JSON.stringify(routine) ? routine : next;
}
