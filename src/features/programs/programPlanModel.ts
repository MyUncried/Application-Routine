import { dayNumber } from "@/domain/planning/dayNumber";
import { addDays, daysBetween, deloadModeOn, type DeloadMode, endDateForCount, forEndUnit, mondayOf, parseLocalDate, type LocalDate, type Routine } from "@/domain/planning/Routine";
import type { AgendaExecution } from "@/domain/planning/occurrenceExecutions";
import type { Occurrence } from "@/domain/planning/occurrences";
import type { ProgramPlanView } from "@/domain/programs/ProgramRepository";
import { hasInsertedRest, type CalendarVersion } from "@/domain/programs/ProgramStructure";
import { deloadDays, deloadPhaseIds } from "@/domain/programs/deloadCycles";
import { unitsBefore, type ProgramCalendar } from "@/domain/programs/programCalendar";
import { buildAgendaGroups } from "@/features/planning/agendaCards";
import type { AgendaStatus } from "@/features/planning/RoutineAgendaCard";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { SMALL_CAPS_SCALE } from "./PhaseName";

/**
 * Plan du programme — moteur pur (lot 4 ; D-633, D-672, AR-2, AR-3 ; calendrier § 1 et § 6 ; plan directeur, lot 4).
 *
 * - Jours du programme : repos (version du jour, T1), phase, début de période, transition de phase, aujourd'hui.
 * - Barres de routine : de son début (borné au programme) à sa fin ; une marque par séance (états de l'Agenda D-599, calculés
 *   par `buildAgendaGroups`), y compris une séance posée à la main sur un jour de repos, le jour restant un repos.
 * - Comptage (D-672) : « prévues » = séances des occurrences comprises dans le programme, hors supprimées ; « réalisées » =
 *   séances complétées ; durée prévue estimée qualifiée (« ≈ », « ≥ »), durée réalisée enregistrée des séances complétées.
 * - [Frise à la semaine : couleur de « réalisées / prévues » par routine et par semaine — retirée le 13/12/2026 par D-692 (essai).]
 * - Navigation : vue par défaut, plage initiale, pas d'une semaine (frise au jour) ou d'un mois (calendrier), bornes du programme ;
 *   liste et tableau (D-692) : tout le programme, sans fenêtre ni flèches.
 */

/** Marque d'une séance (D-672) ; `LATE` : en retard ou expirée (rond cerclé rouge). */
export type PlanMarkState = "COMPLETED" | "PARTIAL" | "STOPPED" | "LATE" | "UPCOMING" | "DELETED";

export type PlanMark = {
  readonly key: string;
  readonly routineId: string;
  readonly day: LocalDate;
  readonly state: PlanMarkState;
  readonly title: string;
  readonly sessionId: string | null;
  /** Durée estimée (secondes) ; 0 si inconnue. */
  readonly plannedSeconds: number;
  /** Qualification de l'estimation : exacte, estimée (« ≈ ») ou minimum (« ≥ »). */
  readonly nature: DurationNature;
  /** Durée enregistrée d'une séance complétée (secondes) ; `null` sinon. */
  readonly realSeconds: number | null;
  /** Frise : séance replanifiée (D-721) reportée sur la ligne de sa routine d'origine (Hermann, 02/01/2027). */
  readonly replanned?: true;
  /**
   * Séance manquée remplacée par une séance replanifiée non supprimée (D-721 ; Hermann, 02/01/2027, classe B : « compter la séance
   * replanifiée À LA PLACE de la séance manquée — une seule séance pour le créneau ») : affichée, jamais comptée (frise, liste).
   */
  readonly replaced?: true;
};

export type DurationNature = "EXACT" | "ESTIMATED" | "LOWER_BOUND";

export type PlanDay = {
  readonly date: LocalDate;
  readonly rest: boolean;
  readonly phaseId: string | null;
  /** Premier jour d'une période (repère de date de la frise). */
  readonly periodStart: boolean;
  /** Premier jour d'une phase autre que la première (trait noir fin). */
  readonly phaseStart: boolean;
};

export type PlanRoutine = {
  readonly routineId: string;
  readonly name: string;
  /** Étendue de la barre, bornée au programme. */
  readonly start: LocalDate;
  readonly end: LocalDate;
  readonly marks: readonly PlanMark[];
  /**
   * D-711 : jours des phases allégées couverts par la barre (programme « Cycles avec allègement »), avec le réglage de la routine ce
   * jour-là : pourcentage de réduction des séries, ou `"PAUSE"` (barre coupée). Absent : aucun.
   */
  readonly deload?: ReadonlyMap<LocalDate, DeloadMode>;
  /** D-721 : routine ponctuelle d'une séance replanifiée — routine du créneau remplacé. Absent : routine ordinaire. */
  readonly replacesRoutineId?: string;
};

export type PlanCount = {
  readonly planned: number;
  readonly done: number;
  readonly plannedSeconds: number;
  readonly nature: DurationNature;
  readonly doneSeconds: number;
};

export type ProgramPlanModel = {
  readonly start: LocalDate;
  readonly end: LocalDate;
  readonly today: LocalDate;
  readonly days: readonly PlanDay[];
  readonly routines: readonly PlanRoutine[];
  /** Comptage de [`from`, `to`] (bornes comprises), pour une routine ou toutes. */
  readonly count: (from: LocalDate, to: LocalDate, routineId?: string) => PlanCount;
  /** Marques d'un jour, toutes routines, dans l'ordre des routines. */
  readonly marksOn: (day: LocalDate) => readonly PlanMark[];
  readonly dayOf: (date: LocalDate) => PlanDay | undefined;
};

export type ProgramPlanInput = {
  readonly calendar: ProgramCalendar;
  readonly versions: readonly CalendarVersion[];
  readonly today: LocalDate;
  /** Routines du programme (enregistrées et en cours de rattachement), dans l'ordre d'affichage. */
  readonly routines: readonly Routine[];
  readonly occurrences: readonly Occurrence[];
  readonly deletedOccurrences: readonly Occurrence[];
  readonly executions: readonly AgendaExecution[];
  readonly projections: ReadonlyMap<string, SessionCatalogueProjection>;
  readonly executionProjections?: ReadonlyMap<string, SessionCatalogueProjection>;
  readonly isPlannable: (sessionId: string) => boolean;
  readonly now: number;
  readonly displayName: (routine: Routine) => string;
  /**
   * Routines affichées avec des dates recalculées, pas encore enregistrées (échéances suivies dans le brouillon, D-698) : leurs séances
   * à venir sont celles de la routine enregistrée ; hors des dates affichées, elles ne sont ni marquées ni comptées (points 101 et 104
   * du 16/12/2026).
   */
  readonly previewedRoutineIds?: ReadonlySet<string>;
};

function markState(status: AgendaStatus): PlanMarkState {
  if (status === "MISSED" || status === "EXPIRED") return "LATE";
  return status;
}

function estimate(projection: SessionCatalogueProjection | undefined): { readonly seconds: number; readonly nature: DurationNature } {
  if (projection === undefined) return { seconds: 0, nature: "LOWER_BOUND" };
  if (typeof projection.forTimeBound === "number") return { seconds: projection.forTimeBound, nature: "ESTIMATED" };
  if (projection.forTimeBound === null) return { seconds: Math.max(0, projection.duration.seconds) || 0, nature: "LOWER_BOUND" };
  const seconds = Number.isFinite(projection.duration.seconds) ? Math.max(0, projection.duration.seconds) : 0;
  if (projection.duration.kind === "exact") return { seconds, nature: "EXACT" };
  return { seconds, nature: projection.duration.kind === "estimated" ? "ESTIMATED" : "LOWER_BOUND" };
}

/** Qualification d'une somme : « ≥ » si une durée est un minimum, sinon « ≈ » si une est estimée. */
export function combineNature(natures: readonly DurationNature[]): DurationNature {
  if (natures.includes("LOWER_BOUND")) return "LOWER_BOUND";
  return natures.includes("ESTIMATED") ? "ESTIMATED" : "EXACT";
}

/** Dernier jour couvert par une routine (répétition « jusqu'au », « pendant N », ou créneau unique) ; `null` : sans fin. */
function routineEnd(routine: Routine): LocalDate | null {
  const repetition = routine.repetition;
  // D-719 (« Répétée à chaque cycle, du <début du programme> au <fin du programme> ») ; recette du 27/12/2026 (Hermann : répétition
  // « Aucune » en cycles, « la durée de la routine s'arrête au premier jour de la Charge 3 ») : une séance par cycle, la barre couvre
  // tous les cycles, jusqu'à la fin du dernier. [Barre arrêtée à la dernière séance (début du dernier cycle) — remplacé.]
  const lastCycle = routine.programId != null && routine.cycleWindow !== undefined ? routine.programCycles?.at(-1) : undefined;
  if (repetition === null) return lastCycle?.end ?? routine.startDate;
  if (repetition.end.kind === "UNTIL") return repetition.end.date;
  return endDateForCount(forEndUnit(repetition), routine.startDate, repetition.end.count);
}

/** Version en vigueur pour chaque jour (T1) : la dernière dont la date d'effet précède ou égale le jour. */
function versionOf(versions: readonly CalendarVersion[], day: LocalDate): CalendarVersion | undefined {
  let found: CalendarVersion | undefined;
  for (const version of versions) if (version.effectiveFrom <= day) found = version;
  return found ?? versions[0];
}

/**
 * Débuts de période (repères de la frise, D-633) : glissantes, tous les N jours depuis l'ancrage de la version (inséré : tous les
 * N jours actifs) ; calendaires, chaque lundi. Le premier jour du programme commence une période ; la date d'effet d'une version aussi,
 * seulement si elle change le découpage (ancrage, mode, durée de la période, repos) [toute date d'effet — remplacé le 13/12/2026 :
 * une modification des phases seules, faite le jour du début, ajoutait un repère au lendemain, collé au premier (« 13 » et « 14 »)].
 * Repos intégrés : ils sont à l'intérieur des périodes et ne déplacent pas le découpage ; un changement de repos n'ajoute donc pas de
 * repère [repos toujours comparés — remplacé le 13/12/2026, recette des vues descriptives : repères « 12 », « 13 », « 14 » collés].
 */
function sameCutting(a: CalendarVersion, b: CalendarVersion): boolean {
  const x = a.setting;
  const y = b.setting;
  return (
    a.anchorDate === b.anchorDate &&
    x.periodMode === y.periodMode &&
    x.periodDays === y.periodDays &&
    // D-702 : seuls les repos insérés déplacent le découpage.
    JSON.stringify(x.rests.filter((rest) => rest.mode === "INSERTED")) === JSON.stringify(y.rests.filter((rest) => rest.mode === "INSERTED"))
  );
}

function periodStarts(calendar: ProgramCalendar, versions: readonly CalendarVersion[]): ReadonlySet<LocalDate> {
  const starts = new Set<LocalDate>();
  let active = 0;
  let current: CalendarVersion | undefined;
  for (const day of calendar.days) {
    const version = versionOf(versions, day.date);
    if (version === undefined) continue;
    const setting = version.setting;
    if (version !== current) {
      if (current === undefined || !sameCutting(current, version)) starts.add(day.date);
      current = version;
      // Unités (jours hors repos insérés, D-702) depuis l'ancrage de la nouvelle version, avant ce jour.
      active = unitsBefore(setting, version.anchorDate, day.date);
    }
    const anchor = dayNumber(version.anchorDate);
    const number = dayNumber(day.date);
    if (setting.periodMode === "CALENDAR") {
      if (parseLocalDate(day.date).getDay() === 1) starts.add(day.date);
    } else if (hasInsertedRest(setting)) {
      if (day.restMode !== "INSERTED" && active % setting.periodDays === 0) starts.add(day.date);
    } else if ((number - anchor) % setting.periodDays === 0) starts.add(day.date);
    if (day.restMode !== "INSERTED") active += 1;
  }
  return starts;
}

/**
 * Lignes de la frise (Hermann, 02/01/2027, classe B) : une routine ponctuelle de replanification (D-721) n'a plus de ligne ; ses
 * séances rejoignent les marques de la routine d'origine (créneau remplacé), marquées `replanned` (point bleu). [Routine d'origine
 * absente du programme : la routine ponctuelle garde sa ligne — remplacé le 02/01/2027 (Hermann : « Plus de ligne à part pour une
 * séance replanifiée ») : une routine ponctuelle dont l'origine n'est pas dans le programme est écartée du plan (`buildProgramPlan`).]
 */
export function friseRows(routines: readonly PlanRoutine[]): readonly PlanRoutine[] {
  const ids = new Set(routines.map((routine) => routine.routineId));
  const moved = new Map<string, PlanMark[]>();
  for (const routine of routines) {
    const origin = routine.replacesRoutineId;
    if (origin === undefined || origin === routine.routineId || !ids.has(origin)) continue;
    const list = moved.get(origin) ?? [];
    for (const mark of routine.marks) list.push({ ...mark, replanned: true });
    moved.set(origin, list);
  }
  if (moved.size === 0) return routines;
  return routines
    .filter((routine) => routine.replacesRoutineId === undefined || routine.replacesRoutineId === routine.routineId || !ids.has(routine.replacesRoutineId))
    .map((routine) => {
      const extra = moved.get(routine.routineId);
      if (extra === undefined) return routine;
      return { ...routine, marks: [...routine.marks, ...extra].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0)) };
    });
}

export function buildProgramPlan(input: ProgramPlanInput): ProgramPlanModel {
  const { calendar, today } = input;
  const start = calendar.start;
  const end = calendar.end;
  const starts = periodStarts(calendar, input.versions);
  let previousPhase: string | null = null;
  const days: PlanDay[] = calendar.days.map((day) => {
    const phaseStart = day.phaseId !== null && previousPhase !== null && day.phaseId !== previousPhase;
    if (day.phaseId !== null) previousPhase = day.phaseId;
    return { date: day.date, rest: day.rest, phaseId: day.phaseId, periodStart: starts.has(day.date), phaseStart };
  });
  const dayMap = new Map(days.map((day) => [day.date, day]));

  // Marques : cartes de l'Agenda des routines du programme (D-672), occurrences comprises dans le programme (D-564).
  const routineIds = new Set(input.routines.map((routine) => routine.id));
  const inProgram = (occurrence: Occurrence) => routineIds.has(occurrence.routineId) && occurrence.date >= start && occurrence.date <= end;
  const byDay = buildAgendaGroups({
    occurrences: input.occurrences.filter(inProgram),
    executions: input.executions,
    projections: input.projections,
    isPlannable: input.isPlannable,
    routineFilter: routineIds,
    now: input.now,
    ...(input.executionProjections !== undefined ? { executionProjections: input.executionProjections } : {}),
    deletedOccurrences: input.deletedOccurrences.filter(inProgram),
    parcoursRoutines: new Set(input.routines.filter((routine) => routine.entries.length > 1).map((routine) => routine.id)),
  });
  // Exécutions par séance d'occurrence : durée enregistrée ; lancée non terminée : marque « à venir » (D-672).
  const executionOf = new Map<string, AgendaExecution>();
  for (const execution of input.executions) {
    if (execution.link === null) continue;
    executionOf.set(`${execution.link.routineId}|${execution.link.occurrenceKey}|${execution.link.rank}`, execution);
  }
  const marksOf = new Map<string, PlanMark[]>();
  // D-721 : créneau (routine, créneau d'origine, séance) de chaque marque — séance manquée remplacée reconnue ci-dessous.
  const slotOf = new Map<PlanMark, string>();
  for (const groups of byDay.values()) {
    for (const group of groups) {
      if (group.routineId === null || !routineIds.has(group.routineId)) continue;
      for (const card of group.cards) {
        const occurrence = card.occurrence;
        if (occurrence === undefined) continue;
        const execution = card.position === undefined ? undefined : executionOf.get(`${occurrence.routineId}|${occurrence.key}|${card.position}`);
        const running = execution !== undefined && execution.businessStatus === null;
        const state: PlanMarkState = card.deleted === true ? "DELETED" : running ? "UPCOMING" : markState(card.status);
        const { seconds, nature } = estimate(card.projection);
        const realSeconds =
          state === "COMPLETED" && execution !== undefined && execution.endedAt !== null
            ? Math.max(0, Math.round((new Date(execution.endedAt).getTime() - new Date(execution.startedAt).getTime()) / 1000))
            : null;
        const list = marksOf.get(group.routineId) ?? [];
        const mark: PlanMark = {
          key: card.key,
          routineId: group.routineId,
          // Une séance exécutée apparaît à sa date réelle (Agenda, D-553), bornée au programme.
          day: card.day < start ? start : card.day > end ? end : card.day,
          state,
          title: card.title,
          sessionId: card.sessionId,
          plannedSeconds: seconds,
          nature,
          realSeconds,
        };
        list.push(mark);
        if (card.sessionId !== null) slotOf.set(mark, `${group.routineId}|${occurrence.key}|${card.sessionId}`);
        marksOf.set(group.routineId, list);
      }
    }
  }

  // D-711 : jours des phases allégées du programme (calendrier affiché, brouillon compris).
  const lightDays = deloadDays(input.calendar, deloadPhaseIds(input.versions));
  // Hermann, 02/01/2027 (classe B) : « Plus de ligne à part pour une séance replanifiée » — routine ponctuelle (D-721) dont la routine
  // d'origine n'est pas dans le programme : ni ligne, ni marque, ni décompte.
  const shownRoutines = input.routines.filter(
    (routine) => routine.replacesSlot === undefined || routine.replacesSlot.routineId === routine.id || routineIds.has(routine.replacesSlot.routineId),
  );
  // Hermann, 02/01/2027 (classe B, D-721) : « compter la séance replanifiée À LA PLACE de la séance manquée — une seule séance pour le
  // créneau, qu'elle soit à venir ou réalisée […]. Si la séance replanifiée est supprimée, la manquée est de nouveau comptée. »
  const replacedSlots = new Set<string>();
  for (const routine of shownRoutines) {
    const slot = routine.replacesSlot;
    if (slot === undefined || slot.routineId === routine.id) continue;
    if ((marksOf.get(routine.id) ?? []).some((mark) => mark.state !== "DELETED")) replacedSlots.add(`${slot.routineId}|${slot.occurrenceKey}|${slot.sessionId}`);
  }
  if (replacedSlots.size > 0)
    for (const [routineId, list] of marksOf)
      marksOf.set(
        routineId,
        list.map((mark) => {
          const slot = slotOf.get(mark);
          return slot !== undefined && replacedSlots.has(slot) && mark.state !== "DELETED" ? { ...mark, replaced: true } : mark;
        }),
      );
  const routines: PlanRoutine[] = shownRoutines.map((routine) => {
    const own = routineEnd(routine);
    // Recette du 16/12/2026, points 101 et 104 (vidéos de Hermann : routine liée au début et à la fin de B, A allongée en fin fixe — la
    // barre ne bouge qu'après enregistrement) : la barre s'étendait aux séances à venir de la routine enregistrée. Routine recalculée :
    // ses séances à venir hors de ses nouvelles dates sont ignorées ; les séances passées ou réalisées gardent leur place.
    const previewed = input.previewedRoutineIds?.has(routine.id) === true;
    const outside = (mark: PlanMark) => mark.state === "UPCOMING" && (mark.day < routine.startDate || (own !== null && mark.day > own));
    const marks = (marksOf.get(routine.id) ?? []).filter((mark) => !previewed || !outside(mark)).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
    let barStart = routine.startDate < start ? start : routine.startDate;
    let barEnd = own === null || own > end ? end : own;
    if (barStart > end) barStart = end;
    if (barEnd < barStart) barEnd = barStart;
    for (const mark of marks) {
      if (mark.day < barStart) barStart = mark.day;
      if (mark.day > barEnd) barEnd = mark.day;
    }
    const deload = new Map<LocalDate, DeloadMode>();
    if (routine.deload !== undefined && routine.deload.length > 0)
      for (const day of lightDays) {
        if (day < barStart || day > barEnd) continue;
        const mode = deloadModeOn(routine.deload, day);
        if (mode !== null) deload.set(day, mode);
      }
    return {
      routineId: routine.id,
      name: input.displayName(routine),
      start: barStart,
      end: barEnd,
      marks,
      ...(deload.size > 0 ? { deload } : {}),
      ...(routine.replacesSlot !== undefined ? { replacesRoutineId: routine.replacesSlot.routineId } : {}),
    };
  });

  const count = (from: LocalDate, to: LocalDate, routineId?: string): PlanCount => {
    // Routine donnée : ses séances replanifiées comprises (elles sont sur sa ligne, `friseRows`) ; séance manquée remplacée : non comptée.
    const marks = routines
      .filter((routine) => routineId === undefined || routine.routineId === routineId || routine.replacesRoutineId === routineId)
      .flatMap((routine) => routine.marks);
    const counted = marks.filter((mark) => mark.day >= from && mark.day <= to && mark.state !== "DELETED" && mark.replaced !== true);
    const done = counted.filter((mark) => mark.state === "COMPLETED");
    return {
      planned: counted.length,
      done: done.length,
      plannedSeconds: counted.reduce((total, mark) => total + mark.plannedSeconds, 0),
      nature: combineNature(counted.map((mark) => mark.nature)),
      doneSeconds: done.reduce((total, mark) => total + (mark.realSeconds ?? 0), 0),
    };
  };
  const marksOn = (day: LocalDate) => routines.flatMap((routine) => routine.marks.filter((mark) => mark.day === day));
  return { start, end, today, days, routines, count, marksOn, dayOf: (date) => dayMap.get(date) };
}

// [Frise à la semaine (D-672) : `weekCell` (couleur de « réalisées / prévues » par routine et par semaine) — retirée le 13/12/2026 par
// D-692 (essai), avec la vue.]

// ——— Navigation (D-633, D-672, D-692) ———

/** Frise au jour : 6 semaines. [Frise à la semaine, 13 semaines — retirée le 13/12/2026 (D-692).] */
export const DAY_VIEW_DAYS = 42;

/**
 * Vue à l'ouverture sans vue mémorisée : frise au jour (Hermann, 18/12/2026 : « le premier écran est la vue Plan, pas la vue
 * calendrier » ; « Frise au jour, toujours »). [Calendrier une fois commencé ; sinon frise au jour jusqu'à 6 semaines, liste au-delà
 * (D-692) — remplacé.]
 */
export function defaultPlanView(_start: LocalDate, _end: LocalDate, _today: LocalDate): ProgramPlanView {
  return "DAY";
}

/**
 * Plage visible d'une vue : début (frise au jour : jour du programme ; calendrier : 1er du mois). Liste et tableau (D-692) : tout le
 * programme ; `first` est le jour de référence (semaine sur laquelle la vue se positionne).
 */
export type PlanWindow = { readonly view: ProgramPlanView; readonly first: LocalDate };

/** Vue descriptive (D-692) : liste ou tableau, sans fenêtre ni flèches. */
export function isDescriptiveView(view: ProgramPlanView): boolean {
  return view === "LIST" || view === "TABLE";
}

function viewDays(view: ProgramPlanView): number {
  return view === "DAY" ? DAY_VIEW_DAYS : 0;
}

function monthOf(date: LocalDate): LocalDate {
  return `${date.slice(0, 8)}01`;
}

function addMonths(month: LocalDate, delta: number): LocalDate {
  const date = parseLocalDate(month);
  const shifted = new Date(date.getFullYear(), date.getMonth() + delta, 1);
  return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, "0")}-01`;
}

/** Dernier premier jour possible d'une frise : la plage s'arrête à la fin du programme (jamais avant le début). */
function lastFirst(view: ProgramPlanView, start: LocalDate, end: LocalDate): LocalDate {
  const total = daysBetween(start, end) + 1;
  const weeks = Math.max(0, Math.ceil((total - viewDays(view)) / 7));
  return addDays(start, weeks * 7);
}

/** Premier jour de la frise contenant `day` (semaines comptées depuis le début du programme), bornée. */
function stripFirstFor(view: ProgramPlanView, start: LocalDate, end: LocalDate, day: LocalDate): LocalDate {
  const clamped = day < start ? start : day > end ? end : day;
  const first = addDays(start, Math.floor(daysBetween(start, clamped) / 7) * 7);
  const last = lastFirst(view, start, end);
  return first > last ? last : first;
}

/** Plage à l'ouverture (ou au changement de vue) : celle qui contient `day`. */
export function windowFor(view: ProgramPlanView, start: LocalDate, end: LocalDate, day: LocalDate): PlanWindow {
  if (view === "MONTH") {
    const clamped = day < start ? start : day > end ? end : day;
    return { view, first: monthOf(clamped) };
  }
  if (isDescriptiveView(view)) return { view, first: day < start ? start : day > end ? end : day };
  return { view, first: stripFirstFor(view, start, end, day) };
}

/** Jour de référence à l'ouverture : aujourd'hui si le programme est en cours, sinon son début. */
export function openingDay(start: LocalDate, end: LocalDate, today: LocalDate): LocalDate {
  return today >= start && today <= end ? today : start;
}

/** Dernier jour visible de la plage (frises : borné à la fin du programme ; calendrier : dernier jour du mois). */
export function windowLast(window: PlanWindow, end: LocalDate): LocalDate {
  if (window.view === "MONTH") return addDays(addMonths(window.first, 1), -1);
  if (isDescriptiveView(window.view)) return end;
  const last = addDays(window.first, viewDays(window.view) - 1);
  return last > end ? end : last;
}

/** Peut-on reculer / avancer ? Arrêt au début et à la fin du programme (flèche grisée). */
export function canShift(window: PlanWindow, start: LocalDate, end: LocalDate, shift: -1 | 1): boolean {
  if (window.view === "MONTH") return shift < 0 ? window.first > monthOf(start) : window.first < monthOf(end);
  if (isDescriptiveView(window.view)) return false;
  return shift < 0 ? window.first > start : window.first < lastFirst(window.view, start, end);
}

/** Déplacement d'une semaine (frises) ou d'un mois (calendrier), borné. */
export function shiftWindow(window: PlanWindow, start: LocalDate, end: LocalDate, shift: -1 | 1): PlanWindow {
  if (!canShift(window, start, end, shift)) return window;
  if (window.view === "MONTH") return { view: "MONTH", first: addMonths(window.first, shift) };
  return { view: window.view, first: addDays(window.first, shift * 7) };
}

/** Semaines (lundi → dimanche) du calendrier d'un mois, complétées par les jours des mois voisins. */
export function monthWeeks(month: LocalDate): readonly (readonly LocalDate[])[] {
  const last = addDays(addMonths(month, 1), -1);
  const weeks: LocalDate[][] = [];
  for (let monday = mondayOf(month); monday <= last; monday = addDays(monday, 7)) weeks.push(Array.from({ length: 7 }, (_, index) => addDays(monday, index)));
  return weeks;
}

/**
 * Calendrier (D-633, précisions du 13/12/2026, PROG 21) : jour où s'écrit le nom de chaque phase, une seule fois par mois affiché.
 * Au début de la phase s'il est dans la grille (jours des mois voisins compris), sinon à sa première apparition dans le mois ; une phase
 * qui n'apparaît dans la grille que sur des jours des mois voisins, sans y commencer, n'a pas de nom. Résultat : jour → phase.
 */
export function monthPhaseNameDays(model: Pick<ProgramPlanModel, "days" | "dayOf">, month: LocalDate): ReadonlyMap<LocalDate, string> {
  const firstDay = new Map<string, LocalDate>();
  for (const day of model.days) if (day.phaseId !== null && !firstDay.has(day.phaseId)) firstDay.set(day.phaseId, day.date);
  const monthKey = month.slice(0, 7);
  const placed = new Set<string>();
  const names = new Map<LocalDate, string>();
  for (const date of monthWeeks(month).flat()) {
    const phase = model.dayOf(date)?.phaseId ?? null;
    if (phase === null || placed.has(phase)) continue;
    if (firstDay.get(phase) === date || date.slice(0, 7) === monthKey) {
      placed.add(phase);
      names.set(date, phase);
    }
  }
  return names;
}

/** Calendrier : diamètre d'une pastille et pas entre deux pastilles (anneau blanc de 1,5 compris, PROG 21). */
export const MONTH_DOT = 9;
export const MONTH_DOT_PITCH = 12;
/** Calendrier : marge minimale de chaque côté des pastilles, centrées dans leur case (Hermann, 13/12/2026). */
const MONTH_DOT_MARGIN = 2;

/** Calendrier : nombre de pastilles qui tiennent dans une case, anneau compris (une pastille reste toujours dans son jour). */
export function monthDotsFit(cell: number): number {
  return Math.max(0, Math.floor((cell - MONTH_DOT_MARGIN * 2) / MONTH_DOT_PITCH));
}

/**
 * Calendrier : retrait de la bande du côté où la phase s'arrête (Hermann, 13/12/2026 : « Espacer un peu plus deux phases entre elles,
 * on ne distingue pas la séparation »). Deux phases voisines sont séparées de deux retraits. [1, PROG 21 — remplacé.]
 */
export const MONTH_BAND_INSET = 2.5;
/** Calendrier : taille du nom de phase, en gras (Hermann, 13/12/2026 : « Augmenter la taille du nom des phases, le mettre en gras »). [8 demi-gras — remplacé.] */
export const MONTH_NAME_SIZE = 10;
export const MONTH_NAME_LETTER_SPACING = 0.32;
/** Calendrier : retrait du nom de phase depuis le bord de sa case, sans fond (6) ou avec un fond sur les hachures (3, texte à 7). */
export const MONTH_NAME_INSET = 6;
export const MONTH_NAME_PILL_INSET = 3;
export const MONTH_NAME_PILL_PADDING = 4;
/** Calendrier : écart minimal entre le nom de phase et la fin de la bande. */
export const MONTH_NAME_GAP = 2;

/**
 * Largeur estimée d'un nom de phase en petites capitales grasses (Inter Bold) : grande capitale initiale (`initial`) puis capitales à
 * {@link SMALL_CAPS_SCALE}. Majorée : un nom estimé trop large passe plus tôt à la ligne, il n'est jamais coupé. Choix technique (D).
 */
export function phaseNameWidth(text: string, size: number, initial: boolean): number {
  const letters = [...text];
  return letters.reduce((sum, letter, index) => sum + (index === 0 && initial ? size * 0.76 : size * SMALL_CAPS_SCALE * (letter === " " ? 0.3 : 0.72)), 0) + letters.length * MONTH_NAME_LETTER_SPACING;
}

/**
 * Coupe un nom pour la place disponible : au dernier espace qui tient, sinon dans le mot avec un trait d'union. Moins de deux lettres :
 * rien sur cette ligne, le nom entier passe à la suivante.
 */
export function splitPhaseName(text: string, fits: (part: string) => boolean): { readonly shown: string; readonly rest: string | null } {
  if (fits(text)) return { shown: text, rest: null };
  for (let index = text.lastIndexOf(" "); index > 0; index = text.lastIndexOf(" ", index - 1)) {
    if (fits(text.slice(0, index))) return { shown: text.slice(0, index), rest: text.slice(index + 1) };
  }
  const letters = [...text];
  for (let count = letters.length - 1; count >= 2; count -= 1) {
    const part = `${letters.slice(0, count).join("")}-`;
    if (fits(part)) return { shown: part, rest: letters.slice(count).join("") };
  }
  return { shown: "", rest: text };
}

export type MonthNameSegment = {
  /** Colonne du jour où commence le morceau. */
  readonly column: number;
  /** Position du bloc du nom (fond compris), depuis le bord gauche de la semaine. */
  readonly left: number;
  /** Largeur maximale du bloc, jusqu'à la fin de la bande dans la semaine. */
  readonly maxWidth: number;
  /** Le nom passe sur un jour de repos : fond de la couleur de la bande, par-dessus les hachures. */
  readonly pill: boolean;
  /** Texte de ce morceau ; `initial` : premier morceau, avec la grande capitale. */
  readonly text: string;
  readonly initial: boolean;
};

/**
 * Calendrier : morceau du nom de phase écrit sur une semaine, à partir de la colonne `column` (Hermann, 13/12/2026 : « l'écrire par
 * dessus le cercle et continuer le nom sur la ligne du dessous au début (lundi) »). Le nom passe par-dessus les pastilles et s'arrête à
 * la fin de la bande dans la semaine ; si la phase continue la semaine suivante, ce qui ne tient pas (`rest`) y reprend le lundi.
 */
export function monthNameRow(input: {
  readonly cell: number;
  readonly column: number;
  readonly phases: readonly (string | null)[];
  readonly rests: readonly boolean[];
  /** La phase continue après le dimanche de la semaine (bande ouverte à droite). */
  readonly continuesAfter: boolean;
  readonly text: string;
  readonly initial: boolean;
  readonly size?: number;
}): { readonly segment: MonthNameSegment | null; readonly rest: string | null } {
  const { cell, column, phases, rests, text, initial } = input;
  const size = input.size ?? MONTH_NAME_SIZE;
  const phase = phases[column];
  let last = column;
  while (last + 1 < phases.length && phases[last + 1] === phase) last += 1;
  const opensRight = last === phases.length - 1 && input.continuesAfter;
  const right = (last + 1) * cell - (opensRight ? 0 : MONTH_BAND_INSET) - MONTH_NAME_GAP;
  // Fond : seulement si le texte passe sur un jour de repos (estimation depuis le retrait sans fond).
  const pillFor = (part: string) => {
    const end = column * cell + MONTH_NAME_INSET + phaseNameWidth(part, size, initial);
    for (let index = column; index <= last && index * cell < end; index += 1) if (rests[index] === true) return true;
    return false;
  };
  const widthFor = (part: string) => phaseNameWidth(part, size, initial) + (pillFor(part) ? MONTH_NAME_PILL_PADDING * 2 : 0);
  const leftFor = (part: string) => column * cell + (pillFor(part) ? MONTH_NAME_PILL_INSET : MONTH_NAME_INSET);
  // Coupure seulement si la suite peut reprendre le lundi suivant ; sinon le nom entier, tronqué par « … » à la fin de la bande.
  const { shown, rest } = opensRight ? splitPhaseName(text, (part) => leftFor(part) + widthFor(part) <= right) : { shown: text, rest: null };
  if (shown === "") return { segment: null, rest };
  const left = leftFor(shown);
  return { segment: { column, left, maxWidth: Math.max(0, right - left), pill: pillFor(shown), text: shown, initial }, rest };
}

/**
 * Carte de la routine, ligne « Planning » (Hermann, 13/12/2026) : total de séances de la routine sur la phase en cours (celle
 * d'aujourd'hui) ; avant le début du programme, la première phase où la routine a des séances ; après la fin, la dernière. À défaut, la
 * première (ou la dernière) phase, avec un total de 0.
 */
export function routinePhaseTotal(
  model: Pick<ProgramPlanModel, "count">,
  phases: readonly { readonly id: string; readonly bandStart: LocalDate | null; readonly bandEnd: LocalDate | null }[],
  routineId: string,
  today: LocalDate,
): { readonly phaseId: string; readonly count: number } | null {
  const spans = phases.filter((span): span is { readonly id: string; readonly bandStart: LocalDate; readonly bandEnd: LocalDate } => span.bandStart !== null && span.bandEnd !== null);
  const first = spans[0];
  const last = spans[spans.length - 1];
  if (first === undefined || last === undefined) return null;
  const countIn = (span: (typeof spans)[number]) => model.count(span.bandStart, span.bandEnd, routineId).planned;
  const phase =
    spans.find((span) => span.bandStart <= today && today <= span.bandEnd) ??
    // Repos inséré entre deux phases : la phase qui suit.
    (today <= last.bandEnd && today >= first.bandStart ? spans.find((span) => span.bandStart > today) : undefined) ??
    (today < first.bandStart ? (spans.find((span) => countIn(span) > 0) ?? first) : ([...spans].reverse().find((span) => countIn(span) > 0) ?? last));
  return { phaseId: phase.id, count: countIn(phase) };
}
