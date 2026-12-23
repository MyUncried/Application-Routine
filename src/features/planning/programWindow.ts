import { addDays, daysBetween, endDateForCount, type LocalDate } from "@/domain/planning/Routine";

import { END_COUNT_MAX, END_COUNT_MIN, withEndCount, withEndDate, withStartDate, type EndUnit, type FormDraft } from "./planningDraft";

/**
 * Fenêtre d'un programme dans la planification (ch04, « Le Programme » : « La fenêtre du programme borne les dates qui le
 * suivent » ; décision de Hermann du 21/11/2026, point 5 : programme présélectionné et non modifiable, dates bornées par la
 * période, valeur maximale de « pendant N » calculée pour que la fin ne dépasse jamais la date de fin du programme, aucun
 * message). Module pur.
 */
export type ProgramWindow = { readonly start: LocalDate; readonly end: LocalDate };

/**
 * Hermann, 19/12/2026 (autres constats, b) : « Pendant » en mois dans un programme — la fin est ramenée au multiple du rythme des
 * phases le plus proche (7 jours en hebdomadaire, N jours en personnalisé) ; en cas d'égalité, le plus long ; au moins un rythme.
 * Ex. depuis le 19/12, rythme 7 : 1 mois (31 j) → 28 j, fin le 15/01 ; 2 mois (62 j) → 63 j, fin le 19/02.
 */
export function endOnRhythm(startDate: LocalDate, endDate: LocalDate, rhythmDays: number): LocalDate {
  const days = daysBetween(startDate, endDate) + 1;
  const rhythms = Math.max(1, Math.floor(days / rhythmDays + 0.5));
  return addDays(startDate, rhythms * rhythmDays - 1);
}

/** Plus petite date de « Début le » : aujourd'hui ou le début du programme, sans dépasser sa fin. */
export function windowStartMinimum(window: ProgramWindow, today: LocalDate): LocalDate {
  const minimum = window.start > today ? window.start : today;
  return minimum > window.end ? window.end : minimum;
}

/** Plus grand « pendant N » dont la dernière date reste dans la fenêtre (au moins 1). */
export function maxEndCount(unit: EndUnit, startDate: LocalDate, windowEnd: LocalDate): number {
  let low = END_COUNT_MIN;
  let high = END_COUNT_MAX;
  if (endDateForCount(unit, startDate, high) <= windowEnd) return high;
  // Recherche dichotomique : la dernière date croît avec N.
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (endDateForCount(unit, startDate, middle) <= windowEnd) low = middle;
    else high = middle - 1;
  }
  return low;
}

/**
 * Brouillon ramené dans la fenêtre : « Début le » entre le minimum et la fin du programme ; « jusqu'au » au plus la fin ;
 * « pendant » au plus `maxEndCount`. Rend le même objet s'il est déjà dans la fenêtre.
 */
export function withinWindow(form: FormDraft, window: ProgramWindow, today: LocalDate): FormDraft {
  const minimum = windowStartMinimum(window, today);
  let next = form;
  if (next.startDate < minimum) next = withStartDate(next, minimum);
  else if (next.startDate > window.end) next = withStartDate(next, window.end);
  if (next.endKind === "UNTIL" && next.endDate > window.end) next = withEndDate(next, window.end);
  if (next.endKind === "FOR") {
    const max = maxEndCount(next.endUnit, next.startDate, window.end);
    if (next.endCount > max) next = withEndCount(next, max);
  }
  return next;
}

/**
 * Recette du lot 2 des programmes (11/12/2026, B21, Hermann : « La date de début doit correspondre à la date de début du
 * programme ou au lendemain de la date du jour, et la date de fin à celle de la date de fin du programme ») : « Modifier les
 * dates » d'une routine sans séance dans la période. Début : celui du programme s'il est après aujourd'hui, sinon le lendemain
 * (au plus la fin du programme) ; fin : « jusqu'au » la fin du programme. [`withinWindow` : début et fin ramenés à la fin du
 * programme pour une routine postérieure — remplacé pour ce cas.]
 */
export function reframedInWindow(form: FormDraft, window: ProgramWindow, today: LocalDate): FormDraft {
  const wanted = window.start > today ? window.start : addDays(today, 1);
  const start = wanted > window.end ? window.end : wanted;
  return withEndDate({ ...withStartDate(form, start), endKind: "UNTIL" }, window.end);
}
