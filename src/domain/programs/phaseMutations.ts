import { dayNumber, fromDayNumber, isoWeekdayOf } from "@/domain/planning/dayNumber";
import type { LocalDate } from "@/domain/planning/Routine";

import { computeProgramCalendar, defaultFirstRest, restConflicts, type ProgramCalendar } from "./programCalendar";
import { milestoneDate, PROGRAM_END, PROGRAM_START, type ProgramMilestone } from "./programMilestones";
import { restRhythm, validateCalendarSetting, type CalendarSetting, type CalendarSettingIssue, type PeriodMode, type PhaseSetting, type RestSetting } from "./ProgramStructure";

/**
 * Mutations du réglage temporel (lot 1, 11/12/2026 ; calendrier § 4 et § 5 ; D-633, D-669 A01 et A05, D-670 ; P5 à P7). Fonctions
 * pures : chacune rend le nouveau réglage, que l'appelant enregistre comme nouvelle version (`withNewVersion`), ou un refus motivé.
 *
 * Seules les interdictions écrites dans les sources sont des refus (plan directeur, T1) : phase passée ou en cours (M5), durée sous
 * la consommation (M6, M7), changement de mode après une occurrence passée ou commencée (M8), échéance ferme (D-669 A01, D-673 :
 * l'option qui déplacerait la fin est indisponible), et les préconditions de M1 et M2 (D-669 A05, P5).
 */

export type MutationRefusal =
  | "ALREADY_PHASED"
  | "NO_PHASES"
  | "PROGRAM_TOO_SHORT"
  | "PREVIOUS_SINGLE_PERIOD"
  | "PHASE_NOT_FOUND"
  | "PHASE_PAST_OR_CURRENT"
  | "NOT_CURRENT_PHASE"
  | "BELOW_CONSUMED"
  | "FIXED_END"
  | "NEXT_TOO_SHORT"
  | "NO_NEXT_PHASE"
  | "OCCURRENCES_STARTED"
  | "INVALID";

export type MutationResult =
  | { readonly status: "OK"; readonly setting: CalendarSetting }
  | { readonly status: "REFUSED"; readonly reason: MutationRefusal; readonly issues?: readonly CalendarSettingIssue[] };

/** État du programme au moment de la mutation : calendrier calculé avec les versions en vigueur, aujourd'hui, échéance ferme. */
export type MutationContext = { readonly calendar: ProgramCalendar; readonly today: LocalDate; readonly endFixed: boolean };

/** Choix de M6 et M7 : déplacer la fin du programme, ou compenser sur la phase suivante (fin inchangée). */
export type PhaseResizeOption = "MOVE_END" | "ADJUST_NEXT";

function refused(reason: MutationRefusal): MutationResult {
  return { status: "REFUSED", reason };
}

function checked(setting: CalendarSetting, endFixed: boolean): MutationResult {
  const issues = validateCalendarSetting(setting, endFixed);
  return issues.length > 0 ? { status: "REFUSED", reason: "INVALID", issues } : { status: "OK", setting };
}

/** Consommation d'une phase jusqu'à `until` inclus : jours de sa bande, hors repos insérés (D-702 : placement propre à chaque repos). */
function consumedThrough(calendar: ProgramCalendar, phaseId: string, until: LocalDate): number {
  return calendar.days.filter((day) => day.phaseId === phaseId && day.date <= until && day.restMode !== "INSERTED").length;
}

/**
 * Durée courante d'une phase, en périodes. La dernière s'étend jusqu'à la fin du programme (P3) : sa durée enregistrée est nominale,
 * sa durée courante est celle de sa bande (jours de la bande en intégré, jours actifs en inséré), en périodes, au moins une (même
 * lecture que P-4 pour la phase unique). Les autres phases : durée enregistrée. Recette du 13/12/2026 : programme allongé après coup,
 * cadre « Phase 5 — 2 semaines » et carte « Durée 1 semaine ».
 */
export function currentPeriods(setting: CalendarSetting, calendar: ProgramCalendar, phaseId: string): number {
  const index = setting.phases.findIndex((phase) => phase.id === phaseId);
  if (index < 0) return 0;
  if (index < setting.phases.length - 1) return setting.phases[index]!.periods;
  const days = calendar.days.filter((day) => day.phaseId === phaseId && day.restMode !== "INSERTED").length;
  return Math.max(1, Math.round(days / setting.periodDays));
}

type PhaseTime = "PAST" | "CURRENT" | "FUTURE";

function phaseTime(calendar: ProgramCalendar, phaseId: string, today: LocalDate): PhaseTime {
  const span = calendar.phases.find((phase) => phase.id === phaseId);
  if (span === undefined || span.bandStart === null || span.bandStart > today) return "FUTURE";
  return span.bandEnd !== null && span.bandEnd < today ? "PAST" : "CURRENT";
}

function replacePhase(phases: readonly PhaseSetting[], index: number, phase: PhaseSetting): PhaseSetting[] {
  return phases.map((item, position) => (position === index ? phase : item));
}

/**
 * M2 : nouvelle phase à la fin, prise sur la précédente, qui garde la moitié supérieure (P5) ; désactivé si elle n'a qu'une période.
 * P-4 (Hermann, 12/12/2026 : « Le premier « + » coupe cette phase au milieu : elle garde son nom et la moitié supérieure, la nouvelle
 * phase prend la seconde ») : la phase unique est coupée sur la durée courante du programme en périodes entières (sa durée enregistrée
 * est nominale) ; au moins 2 périodes (A05). [M1, premier ajout de deux phases nouvelles depuis « Sans phase » — remplacé.]
 */
export function addPhase(setting: CalendarSetting, id: string): MutationResult {
  if (setting.phases.length === 0) return refused("NO_PHASES");
  if (setting.phases.length === 1) {
    const sole = setting.phases[0]!;
    const periods = Math.floor(setting.prescribedDays / setting.periodDays);
    if (periods < 2) return refused("PROGRAM_TOO_SHORT");
    return {
      status: "OK",
      setting: { ...setting, phases: [{ ...sole, periods: Math.ceil(periods / 2), adjustDays: 0 }, { id, periods: Math.floor(periods / 2), adjustDays: 0 }] },
    };
  }
  const previous = setting.phases[setting.phases.length - 1]!;
  if (previous.periods < 2) return refused("PREVIOUS_SINGLE_PERIOD");
  const taken = Math.floor(previous.periods / 2);
  return {
    status: "OK",
    setting: {
      ...setting,
      phases: [...replacePhase(setting.phases, setting.phases.length - 1, { ...previous, periods: previous.periods - taken }), { id, periods: taken, adjustDays: 0 }],
    },
  };
}

/**
 * M3, M4, M5 : supprimer une phase future. Trois phases ou plus : sa durée est rendue à la précédente, ou à la suivante si c'est la
 * première (P6). Deux phases : la restante couvre tout le programme et garde son nom (P-5, 12/12/2026 ; le passage des paliers en
 * Manuel relève du lot 5) [retour à « Sans phase » (M4) — remplacé]. La phase unique ne se supprime pas. Une phase passée ou en cours
 * ne se supprime pas (M5).
 */
export function removePhase(setting: CalendarSetting, phaseId: string, context: MutationContext): MutationResult {
  const index = setting.phases.findIndex((phase) => phase.id === phaseId);
  if (index < 0) return refused("PHASE_NOT_FOUND");
  if (phaseTime(context.calendar, phaseId, context.today) !== "FUTURE") return refused("PHASE_PAST_OR_CURRENT");
  // P-5 : à deux phases, la restante couvre tout le programme et garde son nom (règle générale ; dernière phase jusqu'à la fin).
  if (setting.phases.length === 1) return refused("PHASE_NOT_FOUND");
  const removed = setting.phases[index]!;
  const heir = index === 0 ? 1 : index - 1;
  const receiver = setting.phases[heir]!;
  const phases = replacePhase(setting.phases, heir, { ...receiver, periods: receiver.periods + removed.periods, adjustDays: receiver.adjustDays + removed.adjustDays });
  return {
    status: "OK",
    setting: { ...setting, phases: phases.filter((_, position) => position !== index), rests: snappedRests(setting.rests, removed.id, receiver.id, context.calendar) },
  };
}

/**
 * M6 : allonger ou raccourcir une phase (D-670). Dernière phase : la fin suit. Sinon, `MOVE_END` (« Repousser le programme » /
 * « Avancer la fin ») ou `ADJUST_NEXT` (« Réduire / Allonger la phase suivante », fin inchangée ; la suivante garde au moins une
 * période). Échéance ferme : l'option qui déplace la fin est indisponible (D-669 A01). Sous la consommation : refus (M7 en est le
 * moyen).
 */
export function resizePhase(setting: CalendarSetting, phaseId: string, periods: number, option: PhaseResizeOption, context: MutationContext): MutationResult {
  const index = setting.phases.findIndex((phase) => phase.id === phaseId);
  if (index < 0) return refused("PHASE_NOT_FOUND");
  const phase = setting.phases[index]!;
  // Dernière phase : écart compté depuis sa durée courante (P3), non depuis sa durée enregistrée.
  const delta = periods - currentPeriods(setting, context.calendar, phaseId);
  if (delta === 0) return { status: "OK", setting };
  const consumed = consumedThrough(context.calendar, phaseId, context.today);
  if (periods * setting.periodDays + phase.adjustDays < consumed) return refused("BELOW_CONSUMED");
  const resized = replacePhase(setting.phases, index, { ...phase, periods });
  const last = index === setting.phases.length - 1;
  if (last || option === "MOVE_END") {
    if (context.endFixed) return refused("FIXED_END");
    return checked({ ...setting, phases: resized, prescribedDays: setting.prescribedDays + delta * setting.periodDays }, context.endFixed);
  }
  const next = setting.phases[index + 1]!;
  if (next.periods - delta < 1) return refused("NEXT_TOO_SHORT");
  return checked({ ...setting, phases: replacePhase(resized, index + 1, { ...next, periods: next.periods - delta }) }, context.endFixed);
}

/**
 * M7 : « Terminer la phase » en cours (D-633, D-669 A07, P7). Glissant : la phase se termine ce soir ; calendaire : à la fin de la
 * semaine en cours. Même choix que pour raccourcir (M6) : avancer la fin du programme, ou allonger la phase suivante.
 */
export function terminatePhase(setting: CalendarSetting, phaseId: string, option: PhaseResizeOption, context: MutationContext): MutationResult {
  const index = setting.phases.findIndex((phase) => phase.id === phaseId);
  if (index < 0) return refused("PHASE_NOT_FOUND");
  if (phaseTime(context.calendar, phaseId, context.today) !== "CURRENT") return refused("NOT_CURRENT_PHASE");
  const today = dayNumber(context.today);
  const endOfWeek = fromDayNumber(today + (7 - isoWeekdayOf(today)));
  const endDate = setting.periodMode === "CALENDAR" ? (endOfWeek < context.calendar.end ? endOfWeek : context.calendar.end) : context.today;
  const consumed = consumedThrough(context.calendar, phaseId, endDate);
  const total = consumedThrough(context.calendar, phaseId, context.calendar.end);
  const reduction = total - consumed;
  if (reduction <= 0) return { status: "OK", setting };
  const phase = setting.phases[index]!;
  const terminated = replacePhase(setting.phases, index, { ...phase, adjustDays: phase.adjustDays - reduction });
  const last = index === setting.phases.length - 1;
  if (last || option === "MOVE_END") {
    if (context.endFixed) return refused("FIXED_END");
    return checked({ ...setting, phases: terminated, prescribedDays: setting.prescribedDays - reduction }, context.endFixed);
  }
  const next = setting.phases[index + 1];
  if (next === undefined) return refused("NO_NEXT_PHASE");
  return checked({ ...setting, phases: replacePhase(terminated, index + 1, { ...next, adjustDays: next.adjustDays + reduction }) }, context.endFixed);
}

/** M8 : changer de mode (glissant ou calendaire), interdit dès qu'une occurrence du programme est passée ou commencée (D-633). */
export function changePeriodMode(setting: CalendarSetting, mode: PeriodMode, hasPastOrStartedOccurrence: boolean, endFixed: boolean): MutationResult {
  if (hasPastOrStartedOccurrence) return refused("OCCURRENCES_STARTED");
  return checked({ ...setting, periodMode: mode, periodDays: mode === "CALENDAR" ? 7 : setting.periodDays }, endFixed);
}

/**
 * D-702 : remplacer la liste des repos (ajout, modification, suppression, placement d'un repos ; P8 : effet demain, par la version).
 * Fin fixe : inséré indisponible (D-673, D-669 A01). [Repos unique et placement du réglage (`setRest`, D-633) — remplacé.]
 */
export function setRests(setting: CalendarSetting, rests: readonly RestSetting[], endFixed: boolean, start: LocalDate | null = null): MutationResult {
  const result = checked({ ...setting, rests }, endFixed);
  // D-702 (« contrôle des dates et périodes pour qu'il n'y ait pas de recoupement ») : vérifié sur le calendrier du réglage, depuis
  // le début du programme (connu).
  if (result.status !== "OK" || start === null || rests.length < 2) return result;
  let calendar: ProgramCalendar;
  try {
    calendar = computeProgramCalendar([{ effectiveFrom: start, anchorDate: start, setting: result.setting }]);
  } catch {
    return result;
  }
  return restConflicts(result.setting, calendar).size > 0 ? { status: "REFUSED", reason: "INVALID", issues: ["REST_OVERLAP"] } : result;
}

/** D-702 : identité d'un nouveau repos, absente de la liste. */
export function newRestId(rests: readonly Pick<RestSetting, "id">[]): string {
  const used = new Set(rests.map((rest) => rest.id));
  let index = rests.length + 1;
  while (used.has(`rest-${index}`)) index += 1;
  return `rest-${index}`;
}

/**
 * D-702 (Hermann, 15/12/2026 : « un repos unique peut être positionné n'importe où (dans une période qui a déjà des repos) sauf sur un
 * autre repos ») : jours où un repos peut commencer sans toucher un autre repos — chacun de ses jours (selon sa durée) hors des jours
 * des autres repos. `calendar` : calendrier calculé sans le repos considéré.
 */
export function restFreeDay(day: LocalDate, durationDays: number, calendar: Pick<ProgramCalendar, "restDays">, exceptId: string | null = null): boolean {
  const taken = new Set<LocalDate>();
  for (const [id, days] of calendar.restDays) if (id !== exceptId) for (const date of days) taken.add(date);
  for (let offset = 0; offset < durationDays; offset += 1) if (taken.has(fromDayNumber(dayNumber(day) + offset))) return false;
  return true;
}

/**
 * D-702 (« Phase supprimée : un repos borné par son échéance se recale sur l'échéance restante la plus proche ») : échéance de même
 * côté (début ou fin) dont la date, dans le calendrier d'avant la suppression (bande de la phase héritière agrandie), est la plus
 * proche ; à égalité, la plus tôt.
 */
function snappedMilestone(milestone: ProgramMilestone, removedId: string, heirId: string, calendar: ProgramCalendar): ProgramMilestone {
  if (milestone.kind === "PROGRAM_START" || milestone.kind === "PROGRAM_END" || milestone.phaseId !== removedId) return milestone;
  const removed = calendar.phases.find((phase) => phase.id === removedId);
  if (removed === undefined || removed.bandStart === null || removed.bandEnd === null) return milestone.kind === "PHASE_START" ? PROGRAM_START : PROGRAM_END;
  const removedStart = removed.bandStart;
  const removedEnd = removed.bandEnd;
  const target = dayNumber(milestoneDate(milestone, calendar));
  const spans: { readonly id: string; readonly start: LocalDate; readonly end: LocalDate }[] = [];
  for (const phase of calendar.phases) {
    if (phase.id === removedId || phase.bandStart === null || phase.bandEnd === null) continue;
    spans.push(
      phase.id === heirId
        ? { id: phase.id, start: phase.bandStart < removedStart ? phase.bandStart : removedStart, end: phase.bandEnd > removedEnd ? phase.bandEnd : removedEnd }
        : { id: phase.id, start: phase.bandStart, end: phase.bandEnd },
    );
  }
  const candidates: { readonly milestone: ProgramMilestone; readonly date: LocalDate }[] =
    milestone.kind === "PHASE_START"
      ? [{ milestone: PROGRAM_START, date: calendar.start }, ...spans.map((span) => ({ milestone: { kind: "PHASE_START" as const, phaseId: span.id }, date: span.start }))]
      : [...spans.map((span) => ({ milestone: { kind: "PHASE_END" as const, phaseId: span.id }, date: span.end })), { milestone: PROGRAM_END, date: calendar.end }];
  let best = candidates[0]!;
  for (const candidate of candidates) {
    const distance = Math.abs(dayNumber(candidate.date) - target);
    const bestDistance = Math.abs(dayNumber(best.date) - target);
    if (distance < bestDistance || (distance === bestDistance && candidate.date < best.date)) best = candidate;
  }
  return best.milestone;
}

function snappedRests(rests: readonly RestSetting[], removedId: string, heirId: string, calendar: ProgramCalendar): readonly RestSetting[] {
  return rests.map((rest) => {
    const first = rest.firstMilestone === undefined ? undefined : snappedMilestone(rest.firstMilestone, removedId, heirId, calendar);
    const last = rest.lastMilestone === undefined ? undefined : snappedMilestone(rest.lastMilestone, removedId, heirId, calendar);
    const { firstMilestone: _first, lastMilestone: _last, ...kept } = rest;
    // « Fin du programme » s'enregistre sans échéance (valeur historique, D-698).
    return { ...kept, ...(first === undefined ? {} : { firstMilestone: first }), ...(last === undefined || last.kind === "PROGRAM_END" ? {} : { lastMilestone: last }) };
  });
}

/**
 * D-690 : date du premier repos d'un repos modifié dans le sélecteur de structure. Repos activé (ou sans date) : F par défaut,
 * S + c − r. Durée ou récurrence changée alors que F vaut encore la valeur par défaut : F suit la nouvelle valeur par défaut ; une date
 * choisie ne bouge plus. [Choix C1 du lot D-690, à présenter à Hermann.]
 */
export function restWithFirstDate<T extends Pick<RestSetting, "durationDays" | "cadenceDays" | "firstDate" | "rhythm">>(previous: T | null, next: T, start: LocalDate): T {
  // Rythme de période (RP-2) : pas de date du premier repos ; une date personnalisée déjà posée est conservée (CP-4).
  if (restRhythm(next) !== "CUSTOM") return next;
  if (next.firstDate === undefined) return { ...next, firstDate: defaultFirstRest(next, start) };
  if (previous === null) return next;
  const previousFirst = previous.firstDate ?? defaultFirstRest(previous, start);
  const changed = previous.durationDays !== next.durationDays || previous.cadenceDays !== next.cadenceDays;
  if (changed && next.firstDate === previousFirst && previousFirst === defaultFirstRest(previous, start)) return { ...next, firstDate: defaultFirstRest(next, start) };
  return next;
}
