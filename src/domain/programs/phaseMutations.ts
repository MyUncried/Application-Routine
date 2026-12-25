import { dayNumber, fromDayNumber, isoWeekdayOf } from "@/domain/planning/dayNumber";
import type { LocalDate } from "@/domain/planning/Routine";

import { computeProgramCalendar, computeProgramStructure, defaultFirstRest, partialWeekGap, phasesTotal, restConflicts, restForNewStart, type ProgramCalendar } from "./programCalendar";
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

/**
 * D-703, « Fin fixe — la fin ne bouge pas » (Hermann, 22/12/2026 : « on ne garde pas reculer la fin, car elle est fixe, d'ailleurs on
 * ne peut pas l'avancer non plus. si l'utilisateur le souhaite il peut changer l'option date fixe ») : choix proposés par la feuille
 * d'actions — « Raccourcir <phase suivante> », « Avancer le début du programme », « Allonger <phase suivante> », « Allonger <phase
 * précédente> », « Retarder le début du programme ». [Confirmations de report ou d'avancement de la fin (`CONFIRM`, 15/12/2026) et
 * « Avancer la fin du programme » (18/12/2026) — remplacés.]
 */
export type FixedEndChoice = "SHORTEN_NEXT" | "ADVANCE_START" | "EXTEND_NEXT" | "EXTEND_PREVIOUS" | "DELAY_START";

/** Un choix : réglage obtenu, début du programme (déplacé ou non ; la fin ne bouge jamais), phase allongée ou raccourcie (libellé). */
export type FixedEndOption = { readonly choice: FixedEndChoice; readonly setting: CalendarSetting; readonly start: LocalDate; readonly phaseId: string | null };

/**
 * `CHOOSE` : au moins un choix, chacun sans objet absent ; un seul : appliqué sans feuille (D-703). Aucun choix : refus `FIXED_END`
 * (alerte « La date de fin est fixe. Désactivez « Date de fin fixe » pour allonger le programme. »).
 */
export type MutationResult =
  | { readonly status: "OK"; readonly setting: CalendarSetting }
  | { readonly status: "CHOOSE"; readonly options: readonly FixedEndOption[] }
  | { readonly status: "REFUSED"; readonly reason: MutationRefusal; readonly issues?: readonly CalendarSettingIssue[] };

/** Réglage sans choix possible (période, repos). */
export type SettingResult = Exclude<MutationResult, { readonly status: "CHOOSE" }>;

/**
 * État du programme au moment de la mutation : calendrier calculé avec les versions en vigueur, aujourd'hui, échéance ferme, ancrage
 * du réglage (début du programme en vigueur), qui situe la semaine partielle (D-703). `startMovable` (D-703, fin fixe) : le début peut
 * bouger — le programme n'a pas commencé (début futur, aucune séance réalisée, D-706).
 */
export type MutationContext = {
  readonly calendar: ProgramCalendar;
  readonly today: LocalDate;
  readonly endFixed: boolean;
  readonly anchorDate?: LocalDate;
  readonly startMovable?: boolean;
};

/** Côté d'une insertion (menu contextuel d'une phase, D-703). */
export type InsertSide = "BEFORE" | "AFTER";

function refused(reason: MutationRefusal): SettingResult {
  return { status: "REFUSED", reason };
}

function checked(setting: CalendarSetting, endFixed: boolean): SettingResult {
  const issues = validateCalendarSetting(setting, endFixed);
  return issues.length > 0 ? { status: "REFUSED", reason: "INVALID", issues } : { status: "OK", setting };
}

function anchorOf(context: Pick<MutationContext, "calendar" | "anchorDate">): LocalDate {
  return context.anchorDate ?? context.calendar.start;
}

/** D-703 : phases modifiées, durée du programme = leur somme. */
export function totalled(setting: CalendarSetting, phases: readonly PhaseSetting[], context: MutationContext): SettingResult {
  const next = { ...setting, phases, prescribedDays: phasesTotal({ ...setting, phases }, anchorOf(context)) };
  return checked(next, context.endFixed);
}

/** D-703, fin fixe : choix qui garde le début (la fin ne bouge pas : la durée totale est inchangée), `null` s'il est sans objet. */
export function keptStart(choice: FixedEndChoice, setting: CalendarSetting, phases: readonly PhaseSetting[], context: MutationContext, phaseId: string): FixedEndOption | null {
  const result = totalled(setting, phases, context);
  if (result.status !== "OK" || result.setting.prescribedDays !== phasesTotal(setting, anchorOf(context))) return null;
  return { choice, setting: result.setting, start: anchorOf(context), phaseId };
}

/**
 * D-703, fin fixe : choix qui déplace le début de l'écart de durée (avancé si le programme s'allonge, retardé s'il raccourcit), la fin
 * restant à sa place. Sans objet si le programme a commencé, si le nouveau début est dans le passé, ou, en hebdomadaire, si l'écart
 * n'est pas fait de semaines entières (le début reste un lundi, D-701). Les repos suivent le nouveau début comme au choix du Début
 * (D-690). `next` : réglage modifié (phases, repos), sa durée recalculée ici.
 */
export function movedStart(choice: FixedEndChoice, setting: CalendarSetting, next: CalendarSetting, context: MutationContext): FixedEndOption | null {
  if (context.startMovable !== true) return null;
  const start = anchorOf(context);
  const shift = phasesTotal(setting, start) - phasesTotal(next, start);
  if (shift === 0 || (setting.periodMode === "CALENDAR" && shift % 7 !== 0)) return null;
  const newStart = fromDayNumber(dayNumber(start) + shift);
  if (newStart < context.today) return null;
  const rests = next.rests.map((rest) => restForNewStart(rest, start, newStart));
  const result = checked({ ...next, rests, prescribedDays: phasesTotal(next, newStart) }, context.endFixed);
  if (result.status !== "OK") return null;
  const end = computeProgramStructure([{ effectiveFrom: newStart, anchorDate: newStart, setting: result.setting }]).end;
  if (end !== context.calendar.end) return null;
  return { choice, setting: result.setting, start: newStart, phaseId: null };
}

/** D-703, fin fixe : choix restants ; aucun : refus `FIXED_END`. */
export function chosen(options: readonly (FixedEndOption | null)[]): MutationResult {
  const kept = options.filter((option): option is FixedEndOption => option !== null);
  return kept.length === 0 ? refused("FIXED_END") : { status: "CHOOSE", options: kept };
}

/**
 * D-703, fin fixe : allonger une phase, ou ajouter une phase (une période) — « Raccourcir <phase suivante> » (si elle garde au moins une
 * période) et « Avancer le début du programme » (si le programme n'a pas commencé). `phases` : phases avec l'ajout ou l'allongement ;
 * `nextIndex` : place, dans `phases`, de la phase suivante à raccourcir de `taken` périodes.
 */
export function lengthened(setting: CalendarSetting, phases: readonly PhaseSetting[], nextIndex: number, taken: number, context: MutationContext): MutationResult {
  const next = phases[nextIndex];
  const shortened = next !== undefined && next.periods - taken >= 1 ? keptStart("SHORTEN_NEXT", setting, replacePhase(phases, nextIndex, { ...next, periods: next.periods - taken }), context, next.id) : null;
  return chosen([shortened, movedStart("ADVANCE_START", setting, { ...setting, phases }, context)]);
}

/** Consommation d'une phase jusqu'à `until` inclus : jours de sa bande, hors repos insérés (D-702 : placement propre à chaque repos). */
function consumedThrough(calendar: ProgramCalendar, phaseId: string, until: LocalDate): number {
  return calendar.days.filter((day) => day.phaseId === phaseId && day.date <= until && day.restMode !== "INSERTED").length;
}

/**
 * Durée d'une phase, en périodes (D-703 : « Cadre de la frise et carte de phase affichent la même unité ») : périodes enregistrées,
 * ajustement compris (une période entamée compte), au moins une. La semaine partielle du début compte comme une semaine. [Dernière phase
 * lue sur sa bande, qui s'étendait jusqu'à la fin (P3, recette du 13/12/2026) — remplacé : la fin est la somme des phases.]
 */
export function currentPeriods(setting: CalendarSetting, _calendar: ProgramCalendar | null, phaseId: string): number {
  const phase = setting.phases.find((item) => item.id === phaseId);
  if (phase === undefined) return 0;
  return Math.max(1, Math.ceil((phase.periods * setting.periodDays + phase.adjustDays) / setting.periodDays));
}

type PhaseTime = "PAST" | "CURRENT" | "FUTURE";

export function phaseTime(calendar: ProgramCalendar, phaseId: string, today: LocalDate): PhaseTime {
  const span = calendar.phases.find((phase) => phase.id === phaseId);
  if (span === undefined || span.bandStart === null || span.bandStart > today) return "FUTURE";
  return span.bandEnd !== null && span.bandEnd < today ? "PAST" : "CURRENT";
}

function replacePhase(phases: readonly PhaseSetting[], index: number, phase: PhaseSetting): PhaseSetting[] {
  return phases.map((item, position) => (position === index ? phase : item));
}

/**
 * D-703 : « + » ajoute une phase à la fin, de même durée que la précédente (modifiable dans sa carte). Fin libre : le programme s'allonge.
 * Fin fixe (22/12/2026) : une période, sans phase suivante — seul « Avancer le début du programme » est possible. [Confirmation pour
 * reporter la fin — remplacé. M2 : moitié prise sur la précédente (P5), premier « + » qui coupe la phase unique au milieu (P-4) —
 * remplacés.]
 */
export function addPhase(setting: CalendarSetting, id: string, context: MutationContext): MutationResult {
  const previous = setting.phases[setting.phases.length - 1];
  if (previous === undefined) return refused("NO_PHASES");
  if (context.endFixed) return lengthened(withoutHidden(setting), [...setting.phases, { id, periods: 1, adjustDays: 0 }], setting.phases.length + 1, 1, context);
  const periods = currentPeriods(setting, null, previous.id);
  return totalled(withoutHidden(setting), [...setting.phases, { id, periods, adjustDays: 0 }], context);
}

/**
 * D-703 : « Ajouter une phase avant » / « après » (menu contextuel). Fin libre : la phase insérée prend la durée de sa voisine (la phase
 * touchée) et le programme s'allonge. Fin fixe (22/12/2026) : une période, « Raccourcir <phase qui la suit> » ou « Avancer le début du
 * programme » (`lengthened`). [Confirmation de report de la fin — remplacé.] La place de la nouvelle phase ne peut pas être passée ni en
 * cours : la phase qui la suivra n'a pas commencé.
 */
export function insertPhase(setting: CalendarSetting, id: string, targetId: string, side: InsertSide, context: MutationContext): MutationResult {
  const index = setting.phases.findIndex((phase) => phase.id === targetId);
  if (index < 0) return refused("PHASE_NOT_FOUND");
  const position = side === "BEFORE" ? index : index + 1;
  const follower = setting.phases[position];
  if (follower !== undefined && phaseTime(context.calendar, follower.id, context.today) !== "FUTURE") return refused("PHASE_PAST_OR_CURRENT");
  const insert = (periods: number, phases: readonly PhaseSetting[]) => [...phases.slice(0, position), { id, periods, adjustDays: 0 }, ...phases.slice(position)];
  if (!context.endFixed) return totalled(withoutHidden(setting), insert(currentPeriods(setting, null, targetId), setting.phases), context);
  return lengthened(withoutHidden(setting), insert(1, setting.phases), position + 1, 1, context);
}

/** Une phase ajoutée rend les phases visibles (interrupteur « Phases », D-703). */
export function withoutHidden(setting: CalendarSetting): CalendarSetting {
  if (setting.phasesHidden !== true) return setting;
  const { phasesHidden: _hidden, ...kept } = setting;
  return kept;
}

/**
 * D-703 (Hermann, 18/12/2026) : report de la durée d'une phase supprimée — `END` : le programme raccourcit d'autant (fin libre) ;
 * `PREVIOUS` / `NEXT` : « Allonger <phase précédente> » / « Allonger <phase suivante> » (fin fixe). [« Avancer la fin du programme »
 * en fin fixe — remplacé le 22/12/2026.]
 */
export type PhaseCarry = "PREVIOUS" | "NEXT" | "END";

/**
 * D-703, fin fixe (22/12/2026) : suppression d'une ou plusieurs phases consécutives (un cycle, D-711) — « Allonger <phase précédente> »,
 * « Allonger <phase suivante> », « Retarder le début du programme » (si le programme n'a pas commencé) ; un choix sans objet n'apparaît
 * pas.
 */
export function removalChoices(setting: CalendarSetting, phaseIds: readonly string[], context: MutationContext): MutationResult {
  const indexes = phaseIds.map((id) => setting.phases.findIndex((phase) => phase.id === id));
  if (indexes.length === 0 || indexes.some((index) => index < 0)) return refused("PHASE_NOT_FOUND");
  const first = Math.min(...indexes);
  const last = Math.max(...indexes);
  const carried = (carry: "PREVIOUS" | "NEXT"): FixedEndOption | null => {
    const receiver = setting.phases[carry === "PREVIOUS" ? first - 1 : last + 1];
    const result = removePhases(setting, phaseIds, context, carry);
    return receiver === undefined || result.status !== "OK" ? null : { choice: carry === "PREVIOUS" ? "EXTEND_PREVIOUS" : "EXTEND_NEXT", setting: result.setting, start: anchorOf(context), phaseId: receiver.id };
  };
  const shortened = removePhases(setting, phaseIds, context, "END");
  if (shortened.status === "REFUSED") return shortened;
  const delayed = shortened.status === "OK" ? movedStart("DELAY_START", setting, shortened.setting, context) : null;
  return chosen([carried("PREVIOUS"), carried("NEXT"), delayed]);
}

/**
 * M3, M5 : supprimer une phase future. D-703 (Hermann, 18/12/2026 : « Lorsqu'une phase est supprimée, la phase précédente s'étend
 * d'autant. Il ne faut pas : une phase supprimée devrait raccourcir la durée du programme. ») : fin libre (`END`), les phases suivantes
 * avancent et la fin avance, aucune autre phase ne s'étend ; fin fixe, le choix de l'utilisateur (`carry`, `removalChoices`) : allonger
 * la précédente ou la suivante de la durée supprimée. Les échéances des repos sont recalées sur la phase qui reçoit la durée (la
 * précédente, ou la suivante pour la première, avec `END`). La phase unique ne se supprime pas ; une phase passée ou en cours non plus
 * (M5). [Durée rendue à la précédente, ou à la suivante pour la première (P6) ; deux phases : la restante couvre tout le programme
 * (P-5) — remplacés.]
 */
export function removePhase(setting: CalendarSetting, phaseId: string, context: MutationContext, carry: PhaseCarry = "END"): SettingResult {
  const index = setting.phases.findIndex((phase) => phase.id === phaseId);
  if (index < 0) return refused("PHASE_NOT_FOUND");
  if (phaseTime(context.calendar, phaseId, context.today) !== "FUTURE") return refused("PHASE_PAST_OR_CURRENT");
  if (setting.phases.length === 1) return refused("PHASE_NOT_FOUND");
  const removed = setting.phases[index]!;
  const heir = carry === "NEXT" ? index + 1 : carry === "PREVIOUS" ? index - 1 : index === 0 ? 1 : index - 1;
  const receiver = setting.phases[heir];
  if (receiver === undefined) return refused("PHASE_NOT_FOUND");
  const phases =
    carry === "END" ? setting.phases : replacePhase(setting.phases, heir, { ...receiver, periods: receiver.periods + removed.periods, adjustDays: receiver.adjustDays + removed.adjustDays });
  const rests = snappedRests(setting.rests, removed.id, receiver.id, context.calendar);
  return totalled({ ...setting, rests }, phases.filter((_, position) => position !== index), context);
}

/**
 * D-711 : suppression de plusieurs phases futures consécutives d'un coup (un cycle : la charge et son allégée), même report que
 * `removePhase` (D-703) appliqué à leur durée totale ; les repos à une échéance se recalent sur la phase qui reçoit la durée.
 */
export function removePhases(setting: CalendarSetting, phaseIds: readonly string[], context: MutationContext, carry: PhaseCarry = "END"): SettingResult {
  const indexes = phaseIds.map((id) => setting.phases.findIndex((phase) => phase.id === id)).sort((a, b) => a - b);
  if (indexes.length === 0 || indexes.some((index) => index < 0)) return refused("PHASE_NOT_FOUND");
  if (indexes.some((index, position) => position > 0 && index !== indexes[position - 1]! + 1)) return refused("PHASE_NOT_FOUND");
  if (phaseIds.some((id) => phaseTime(context.calendar, id, context.today) !== "FUTURE")) return refused("PHASE_PAST_OR_CURRENT");
  if (setting.phases.length === indexes.length) return refused("PHASE_NOT_FOUND");
  const first = indexes[0]!;
  const last = indexes[indexes.length - 1]!;
  const removed = indexes.map((index) => setting.phases[index]!);
  const heir = carry === "NEXT" ? last + 1 : carry === "PREVIOUS" ? first - 1 : first === 0 ? last + 1 : first - 1;
  const receiver = setting.phases[heir];
  if (receiver === undefined) return refused("PHASE_NOT_FOUND");
  const periods = removed.reduce((total, phase) => total + phase.periods, 0);
  const adjustDays = removed.reduce((total, phase) => total + phase.adjustDays, 0);
  const phases = carry === "END" ? setting.phases : replacePhase(setting.phases, heir, { ...receiver, periods: receiver.periods + periods, adjustDays: receiver.adjustDays + adjustDays });
  let rests = setting.rests;
  for (const phase of removed) rests = snappedRests(rests, phase.id, receiver.id, context.calendar);
  return totalled({ ...setting, rests }, phases.filter((_, position) => !indexes.includes(position)), context);
}

/**
 * D-703 : durée d'une phase. Fin libre : les phases suivantes et la fin se décalent, sans question. Fin fixe (22/12/2026, la fin ne bouge
 * pas) : allonger — « Raccourcir <phase suivante> » (si elle garde au moins une période) ou « Avancer le début du programme » ; raccourcir
 * — « Allonger <phase suivante> » (dernière phase : « Allonger <phase précédente> ») ou « Retarder le début du programme ». Sous la
 * consommation : refus (M7, « Terminer la phase », en est le moyen). [Allongement pris d'office sur la suivante, confirmations de report
 * ou d'avancement de la fin (15/12/2026) — remplacés. M6, question « Repousser / Réduire » à chaque changement (D-670) — remplacé.]
 *
 * « Allonger <phase précédente> » n'est proposé que pour une dernière phase future : allonger la précédente déplacerait le début d'une
 * dernière phase déjà commencée (choix sans objet) [interprétation].
 */
export function resizePhase(setting: CalendarSetting, phaseId: string, periods: number, context: MutationContext): MutationResult {
  const index = setting.phases.findIndex((phase) => phase.id === phaseId);
  if (index < 0) return refused("PHASE_NOT_FOUND");
  const phase = setting.phases[index]!;
  const delta = periods - currentPeriods(setting, context.calendar, phaseId);
  if (delta === 0) return { status: "OK", setting };
  const consumed = consumedThrough(context.calendar, phaseId, context.today);
  const gap = index === 0 ? partialWeekGap(setting, anchorOf(context)) : 0;
  if (periods * setting.periodDays - gap < consumed) return refused("BELOW_CONSUMED");
  const resized = replacePhase(setting.phases, index, { ...phase, periods, adjustDays: 0 });
  if (!context.endFixed) return totalled(setting, resized, context);
  if (delta > 0) return lengthened(setting, resized, index + 1, delta, context);
  const next = setting.phases[index + 1];
  const previous = setting.phases[index - 1];
  const extended =
    next !== undefined
      ? keptStart("EXTEND_NEXT", setting, replacePhase(resized, index + 1, { ...next, periods: next.periods - delta }), context, next.id)
      : previous !== undefined && phaseTime(context.calendar, phaseId, context.today) === "FUTURE"
        ? keptStart("EXTEND_PREVIOUS", setting, replacePhase(resized, index - 1, { ...previous, periods: previous.periods - delta }), context, previous.id)
        : null;
  return chosen([extended, movedStart("DELAY_START", setting, { ...setting, phases: resized }, context)]);
}

/**
 * M7 : « Terminer la phase » en cours (D-633, D-669 A07, P7). Glissant : la phase se termine ce soir ; calendaire : à la fin de la
 * semaine en cours. D-703 : fin libre, la fin avance (les phases suivantes avec elle) ; fin fixe, la phase qui suit s'allonge, sans
 * feuille d'actions. Dernière phase en fin fixe : refus `NO_NEXT_PHASE` ; l'écran propose « Terminer le programme » à la place (Hermann,
 * 22/12/2026, registre 50eefe8ea). [Blocage provisoire (À CLARIFIER) — remplacé. Confirmation pour avancer la fin (15/12/2026) — remplacé. Choix « Avancer la fin » / « Allonger la phase suivante »
 * (D-670) — remplacé.]
 */
export function terminatePhase(setting: CalendarSetting, phaseId: string, context: MutationContext): SettingResult {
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
  // Recette du 25/12/2026, point F : la phase garde la marque de sa fin manuelle (« Phase terminée manuellement »).
  const terminated = replacePhase(setting.phases, index, { ...phase, adjustDays: phase.adjustDays - reduction, terminated: true });
  const next = setting.phases[index + 1];
  if (!context.endFixed) return totalled(setting, terminated, context);
  if (next === undefined) return refused("NO_NEXT_PHASE");
  return totalled(setting, replacePhase(terminated, index + 1, { ...next, adjustDays: next.adjustDays + reduction }), context);
}

/** M8 : changer de mode (glissant ou calendaire), interdit dès qu'une occurrence du programme est passée ou commencée (D-633). */
export function changePeriodMode(setting: CalendarSetting, mode: PeriodMode, hasPastOrStartedOccurrence: boolean, endFixed: boolean): SettingResult {
  if (hasPastOrStartedOccurrence) return refused("OCCURRENCES_STARTED");
  return checked({ ...setting, periodMode: mode, periodDays: mode === "CALENDAR" ? 7 : setting.periodDays }, endFixed);
}

/**
 * D-702 : remplacer la liste des repos (ajout, modification, suppression, placement d'un repos ; P8 : effet demain, par la version).
 * Fin fixe : inséré indisponible (D-673, D-669 A01). [Repos unique et placement du réglage (`setRest`, D-633) — remplacé.]
 */
export function setRests(setting: CalendarSetting, rests: readonly RestSetting[], endFixed: boolean, start: LocalDate | null = null): SettingResult {
  const result = checked({ ...setting, rests }, endFixed);
  // D-702 (« contrôle des dates et périodes pour qu'il n'y ait pas de recoupement ») : vérifié sur le calendrier du réglage, depuis
  // le début du programme (connu). Recette du 16/12/2026 : un premier repos calé sur les périodes doit laisser au moins un créneau.
  const bounded = (rest: RestSetting) => rest.once !== true && restRhythm(rest) !== "CUSTOM" && (rest.periodFirstDate !== undefined || rest.periodFirstMilestone !== undefined);
  if (result.status !== "OK" || start === null || (rests.length < 2 && !rests.some(bounded))) return result;
  let calendar: ProgramCalendar;
  try {
    calendar = computeProgramCalendar([{ effectiveFrom: start, anchorDate: start, setting: result.setting }]);
  } catch {
    return result;
  }
  if (result.setting.rests.some((rest) => bounded(rest) && (calendar.restDays.get(rest.id) ?? []).length === 0)) return { status: "REFUSED", reason: "INVALID", issues: ["REST_NO_OCCURRENCE"] };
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
    const periodFirst = rest.periodFirstMilestone === undefined ? undefined : snappedMilestone(rest.periodFirstMilestone, removedId, heirId, calendar);
    const { firstMilestone: _first, lastMilestone: _last, periodFirstMilestone: _periodFirst, ...kept } = rest;
    // « Fin du programme » s'enregistre sans échéance (valeur historique, D-698) ; « Début du programme » de même pour un premier repos
    // calé sur les périodes (16/12/2026).
    return {
      ...kept,
      ...(first === undefined ? {} : { firstMilestone: first }),
      ...(last === undefined || last.kind === "PROGRAM_END" ? {} : { lastMilestone: last }),
      ...(periodFirst === undefined || periodFirst.kind === "PROGRAM_START" ? {} : { periodFirstMilestone: periodFirst }),
    };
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

/** Constat c (18/12/2026) : phases dont le nom, normalisé (majuscules, espaces en trop), est porté par une autre phase. */
export function duplicatePhaseNames(phases: readonly { readonly id: string; readonly name?: string }[]): ReadonlySet<string> {
  const key = (name: string | undefined) => (name ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase("fr");
  const counts = new Map<string, number>();
  for (const phase of phases) if (key(phase.name) !== "") counts.set(key(phase.name), (counts.get(key(phase.name)) ?? 0) + 1);
  return new Set(phases.filter((phase) => key(phase.name) !== "" && (counts.get(key(phase.name)) ?? 0) > 1).map((phase) => phase.id));
}
