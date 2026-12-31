import { addDays, daysBetween, type LocalDate, type Routine, type RoutineRepetition } from "@/domain/planning/Routine";

import { resolveRoutineMilestones } from "@/domain/planning/routineMilestones";

import type { Program } from "./Program";
import type { PhaseTheme } from "./phaseThemes";
import { computeProgramCalendar, settingForNewEnd } from "./programCalendar";
import { initialCalendarSetting, type CalendarSetting, type CalendarVersion } from "./ProgramStructure";

/**
 * D-696 (Hermann, 13/12/2026) : copie d'un programme (« Dupliquer » de la carte du catalogue, feuille « Dupliquer le programme »,
 * PROG 7d). Module pur : brouillon de la feuille → programme copié, calendrier et routines recréées.
 *
 * - Nom prérempli avec le nom d'origine suivi de « (2) » ; début modifiable, aujourd'hui au plus tôt ; Pendant et Fin calculés à partir
 *   de la durée d'origine ; thème de couleurs d'origine par défaut.
 * - La copie conserve la structure (périodes, repos, Fréquence) et les phases ; si la fin est fixe, la durée est gardée et la fin
 *   recalculée.
 * - Chaque routine rattachée est recréée, indépendante de l'originale : mêmes séances, rotation, répétition et créneaux, dates décalées
 *   de l'écart entre les deux dates de début ; elle garde son nom (sans suffixe). Les routines d'origine ne sont pas touchées.
 * - Ne sont pas copiés : séances faites, journal, relevés de douleur, progression des paliers, retouches ponctuelles du calendrier
 *   (créneau déplacé ou supprimé, séance planifiée à la main), partage dans les espaces.
 *
 * [Interprétation technique : le modèle stocke des dates absolues (`Routine.startDate`, fin « jusqu'au ») ; l'écart entre les deux débuts
 * est appliqué au début de chaque routine et à sa date « jusqu'au » ; « pendant N » est inchangé. Le calendrier copié est le dernier
 * réglage du programme, en une version unique ancrée au nouveau début, dates des repos décalées du même écart.] [Paliers : non
 * implémentés dans le code au 13/12/2026 — rien à copier.]
 * [Ancienne règle — décision de Hermann du 21/11/2026 : « Dupliquer » crée une copie sans dates ni routines, nom suivi de « (copie) »,
 * ouverte dans la modale du programme (`duplicateProgramDraft`) — remplacé.]
 */

/** D-696 : suffixe du nom prérempli de la copie. */
export const PROGRAM_COPY_NAME_SUFFIX = " (2)";

/** Champs modifiables de la feuille « Dupliquer le programme ». */
export type ProgramCopyDraft = {
  readonly name: string;
  readonly startDate: LocalDate;
  readonly phaseTheme: PhaseTheme;
};

export type ProgramCopyIssue = "NAME_REQUIRED" | "START_BEFORE_TODAY";

/**
 * Brouillon initial. [Interprétation : début prérempli avec aujourd'hui — la règle fixe seulement « aujourd'hui au plus tôt ».]
 */
export function programCopyDraft(program: Program, today: LocalDate): ProgramCopyDraft {
  return { name: `${program.name}${PROGRAM_COPY_NAME_SUFFIX}`, startDate: today, phaseTheme: program.phaseTheme };
}

/** Coche active : nom renseigné, début au plus tôt aujourd'hui. */
export function validateProgramCopy(draft: ProgramCopyDraft, today: LocalDate): ProgramCopyIssue[] {
  const issues: ProgramCopyIssue[] = [];
  if (draft.name.trim() === "") issues.push("NAME_REQUIRED");
  if (draft.startDate < today) issues.push("START_BEFORE_TODAY");
  return issues;
}

/** Écart, en jours, entre le début d'origine et le nouveau début. */
export function copyOffset(program: Pick<Program, "startDate">, startDate: LocalDate): number {
  return daysBetween(program.startDate, startDate);
}

/**
 * Réglage du calendrier de la copie : dernier réglage du programme (périodes, repos, phases), dates des repos décalées de l'écart, durée
 * d'origine — fin d'origine décalée de l'écart, d'où la durée prescrite recalculée depuis le nouveau début (même nombre de jours en
 * repos intégré, de jours d'entraînement en repos inséré).
 */
export function copiedCalendarSetting(program: Program, versions: readonly CalendarVersion[], startDate: LocalDate): CalendarSetting {
  const offset = copyOffset(program, startDate);
  const last = versions[versions.length - 1]?.setting ?? initialCalendarSetting(daysBetween(program.startDate, program.endDate) + 1);
  // D-702 : chaque repos de la liste, dates (repos unique compris) décalées de l'écart.
  const rests = last.rests.map((rest) => ({
    ...rest,
    ...(rest.firstDate !== undefined ? { firstDate: addDays(rest.firstDate, offset) } : {}),
    ...(rest.lastDate !== undefined ? { lastDate: addDays(rest.lastDate, offset) } : {}),
    ...(rest.periodFirstDate !== undefined ? { periodFirstDate: addDays(rest.periodFirstDate, offset) } : {}),
  }));
  return settingForNewEnd({ ...last, rests }, startDate, addDays(program.endDate, offset));
}

/** Période de la copie, pour la feuille (Pendant et Fin grisés) et l'enregistrement. */
export function copiedPeriod(
  program: Program,
  versions: readonly CalendarVersion[],
  startDate: LocalDate,
): { readonly versions: readonly CalendarVersion[]; readonly endDate: LocalDate; readonly prescribedDays: number } {
  const setting = copiedCalendarSetting(program, versions, startDate);
  const copied: CalendarVersion[] = [{ effectiveFrom: startDate, anchorDate: startDate, setting }];
  return { versions: copied, endDate: computeProgramCalendar(copied).end, prescribedDays: setting.prescribedDays };
}

/** Fin « jusqu'au » décalée de `offset` jours ; « pendant » inchangé (copie d'un programme ou d'une routine). */
export function shiftedRepetition(repetition: RoutineRepetition | null, offset: number): RoutineRepetition | null {
  if (repetition === null || repetition.end.kind === "FOR") return repetition;
  return { ...repetition, end: { kind: "UNTIL", date: addDays(repetition.end.date, offset) } };
}

/**
 * Routine recréée (D-696) : nouvelles identités (routine et contenus), mêmes séances, Fréquence, heure, répétition et rappel, même nom
 * et même mode du nom ; dates décalées de `offset`. Ni retraits (créneau supprimé), ni occurrences modifiées ou commencées.
 */
export function copyRoutine(routine: Routine, programId: string, offset: number, newId: () => string, at: string): Routine {
  return {
    id: newId(),
    name: routine.name,
    ...(routine.nameGenerated !== undefined ? { nameGenerated: routine.nameGenerated } : {}),
    startDate: addDays(routine.startDate, offset),
    time: routine.time,
    repetition: shiftedRepetition(routine.repetition, offset),
    entries: routine.entries.map((entry) => ({ id: newId(), sessionId: entry.sessionId, frequency: entry.frequency })),
    exclusions: [],
    reminderMinutes: routine.reminderMinutes,
    programId,
    // D-698 : échéances copiées telles quelles (identifiants de phase conservés par la copie), puis résolues dans le calendrier copié.
    ...(routine.startMilestone != null ? { startMilestone: routine.startMilestone } : {}),
    ...(routine.endMilestone != null ? { endMilestone: routine.endMilestone } : {}),
    createdAt: at,
    updatedAt: at,
  };
}

export type ProgramCopy = { readonly program: Program; readonly versions: readonly CalendarVersion[]; readonly routines: readonly Routine[] };

/** Copie complète : programme (nom, début et thème de la feuille ; objectif, suivi de la douleur, fin fixe d'origine), calendrier, routines. */
export function copyProgram(input: {
  readonly program: Program;
  readonly versions: readonly CalendarVersion[];
  readonly routines: readonly Routine[];
  readonly draft: ProgramCopyDraft;
  readonly newId: () => string;
  readonly at: string;
}): ProgramCopy {
  const { program: source, draft, newId, at } = input;
  const period = copiedPeriod(source, input.versions, draft.startDate);
  const program: Program = {
    id: newId(),
    name: draft.name.trim(),
    objective: source.objective,
    startDate: draft.startDate,
    endDate: period.endDate,
    endFixed: source.endFixed,
    painTracking: source.painTracking,
    // D-733 : option « Effort de la séance » copiée comme le suivi de la douleur.
    effortTracking: source.effortTracking === true,
    phaseTheme: draft.phaseTheme,
    durationUnit: source.durationUnit,
    format: source.format ?? null,
    terminatedAt: null,
    createdAt: at,
    updatedAt: at,
  };
  const offset = copyOffset(source, draft.startDate);
  const calendar = computeProgramCalendar(period.versions);
  const routines = input.routines
    .filter((routine) => routine.programId === source.id)
    .map((routine) => resolveRoutineMilestones(copyRoutine(routine, program.id, offset, newId, at), calendar, draft.startDate));
  return { program, versions: period.versions, routines };
}
