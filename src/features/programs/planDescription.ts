import { formatDistanceNumber, isDistanceUnit, readableUnit, systemOfUnit, type DistanceUnit } from "@/domain/activities/distance";
import { dayNumber, isoWeekdayOf } from "@/domain/planning/dayNumber";
import { addDays, parseLocalDate, type LocalDate } from "@/domain/planning/Routine";
import { isWeeklyPeriod, type CalendarSetting } from "@/domain/programs/ProgramStructure";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import type { ExercisePhoto, ExerciseVolume, VolumeUnit } from "@/features/sessions/sessionExerciseVolumes";
import { strings } from "@/shared/i18n";
import { appLocaleTag } from "@/shared/i18n/locale";

import type { PlanMark, ProgramPlanModel } from "./programPlanModel";

/**
 * Vues descriptives du plan — moteur pur (D-692, 13/12/2026, essai ; Figma PROG 20d `14613:26230` et PROG 20f `14615:26381` ; spec
 * `_bmad-output/programmes-vues-descriptives/`).
 *
 * - Ce qui est prévu, sans statut de réalisation : séances des occurrences comprises dans le programme, hors supprimées (D-672).
 * - Une semaine = une période du programme ; une phase qui commence ouvre une semaine ; les jours de repos restent dans la période à
 *   laquelle ils sont rattachés. Numérotation continue.
 * - Unité : l'exercice (Mouvement et unité), toutes séances confondues ; volumes additionnés séance par séance, chaque séance par le
 *   résolveur (composition aujourd'hui, palier du jour au lot 5).
 * - Mise en évidence : volume différent de celui de la semaine précédente pour le même exercice (un exercice nouveau ne l'est pas).
 */

const t = strings.programs.plan.descriptive;

/** Volumes d'une séance prévue : composition de la séance (aujourd'hui), palier en vigueur ce jour-là (lot 5). */
export type SessionVolumeResolver = (mark: Pick<PlanMark, "routineId" | "sessionId" | "day">) => readonly ExerciseVolume[];

export type WeekRow = {
  readonly key: string;
  readonly movementId: string | null;
  readonly name: string;
  readonly photo: ExercisePhoto | null;
  readonly unit: VolumeUnit;
  readonly amount: number;
  readonly partial: boolean;
  /** Nombre de séances de la semaine qui contiennent l'exercice. */
  readonly sessions: number;
  /** Volume différent de celui de la semaine précédente (même exercice). */
  readonly changed: boolean;
};

export type DescriptiveWeek = {
  /** Rang dans le programme, depuis 0. */
  readonly index: number;
  readonly first: LocalDate;
  readonly last: LocalDate;
  readonly phaseId: string | null;
  readonly current: boolean;
  /**
   * Repère « Semaine prochaine » (Hermann, 13/12/2026 : « Mettre une pastille "Semaine prochaine" dans la vue liste ») : la première
   * semaine qui commence dans les 7 jours suivant aujourd'hui (avant le début du programme : la première semaine, si elle commence dans
   * les 7 jours).
   */
  readonly next: boolean;
  readonly restDays: readonly LocalDate[];
  /**
   * D-701 : liste en période personnalisée — semaine calendaire à cheval sur deux phases, rangée sous la phase où elle commence ;
   * changements de phase dans la semaine (« Début d'Intensification · jeu. 15 »). Vide sinon.
   */
  readonly phaseChanges: readonly { readonly phaseId: string; readonly date: LocalDate }[];
  /** Séances prévues de la semaine. */
  readonly sessions: number;
  readonly rows: readonly WeekRow[];
};

export type DescriptivePhase = { readonly phaseId: string | null; readonly weeks: readonly DescriptiveWeek[] };

export type DescriptivePlan = {
  readonly weeks: readonly DescriptiveWeek[];
  readonly phases: readonly DescriptivePhase[];
  /** Distance : unité d'affichage de chaque exercice, la même pour tout le programme. */
  readonly distanceUnits: ReadonlyMap<string, DistanceUnit>;
  /**
   * D-701 : période hebdomadaire (calendaire, lundi–dimanche) : « Semaine », « S5 », « Progression hebdo » ; personnalisée :
   * « Période », « P5 », « Progression par période ». [Périodes de 7 jours : « Semaine » — remplacé : 7 jours glissants sont une
   * période personnalisée.]
   */
  readonly weekly: boolean;
  /** D-701 : découpage en semaines calendaires (vue liste en période personnalisée) : « Semaine N ». */
  readonly calendarWeeks: boolean;
};

/** D-701 : découpage du plan — par période du programme (tableau ; liste en hebdomadaire) ou par semaine calendaire (liste). */
export type PlanGrouping = "PERIOD" | "WEEK";

type WeekRange = { first: LocalDate; last: LocalDate; phaseId: string | null; restDays: LocalDate[]; phaseChanges: { phaseId: string; date: LocalDate }[] };

/**
 * D-701 (Hermann, 15/12/2026 : « Vue liste : toujours par semaine calendaire (lundi–dimanche), quelle que soit la période ») : la
 * semaine 1 contient le début du programme et peut être partielle ; une semaine à cheval sur deux phases se range sous la phase où elle
 * commence et note le changement ; les repos restent dans leur semaine. Un trou du calendrier ouvre une semaine.
 */
export function calendarWeekRanges(model: ProgramPlanModel): readonly WeekRange[] {
  const weeks: WeekRange[] = [];
  let current: WeekRange | null = null;
  let previousPhase: string | null = null;
  for (const day of model.days) {
    const gap = current !== null && addDays(current.last, 1) !== day.date;
    if (current === null || isoWeekdayOf(dayNumber(day.date)) === 1 || gap) {
      current = { first: day.date, last: day.date, phaseId: day.phaseId, restDays: [], phaseChanges: [] };
      weeks.push(current);
    } else {
      current.last = day.date;
      if (current.phaseId === null) current.phaseId = day.phaseId;
      else if (day.phaseId !== null && previousPhase !== null && day.phaseId !== previousPhase) current.phaseChanges.push({ phaseId: day.phaseId, date: day.date });
    }
    if (day.phaseId !== null) previousPhase = day.phaseId;
    if (day.rest) current.restDays.push(day.date);
  }
  return weeks;
}

/** Découpage en semaines : une par période ; une phase qui commence ou un trou de calendrier ouvre une semaine. */
export function planWeeks(model: ProgramPlanModel): readonly WeekRange[] {
  const weeks: WeekRange[] = [];
  let current: (typeof weeks)[number] | null = null;
  for (const day of model.days) {
    const phaseChange = current !== null && day.phaseId !== null && current.phaseId !== null && day.phaseId !== current.phaseId;
    const gap = current !== null && addDays(current.last, 1) !== day.date;
    if (current === null || day.periodStart || phaseChange || gap) {
      current = { first: day.date, last: day.date, phaseId: day.phaseId, restDays: [], phaseChanges: [] };
      weeks.push(current);
    } else {
      current.last = day.date;
      if (current.phaseId === null) current.phaseId = day.phaseId;
    }
    if (day.rest) current.restDays.push(day.date);
  }
  return weeks;
}

export function buildDescriptivePlan(model: ProgramPlanModel, resolve: SessionVolumeResolver, setting: Pick<CalendarSetting, "periodMode">, grouping: PlanGrouping = "PERIOD"): DescriptivePlan {
  const weekly = isWeeklyPeriod(setting);
  // En hebdomadaire, les périodes sont les semaines calendaires : découpage inchangé (phases alignées sur les semaines).
  const calendarWeeks = grouping === "WEEK" && !weekly;
  const ranges = calendarWeeks ? calendarWeekRanges(model) : planWeeks(model);
  const marks = model.routines
    .flatMap((routine) => routine.marks)
    // D-721 (Hermann, 02/01/2027) : séance manquée remplacée par une séance replanifiée — comptée une seule fois (la replanifiée).
    .filter((mark) => mark.state !== "DELETED" && mark.replaced !== true)
    // Tri stable par jour : à jour égal, l'ordre des routines.
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  const weeks: DescriptiveWeek[] = [];
  const largest = new Map<string, { unit: DistanceUnit; amount: number }>();
  let previous: ReadonlyMap<string, WeekRow> = new Map();
  ranges.forEach((range, index) => {
    const rows = new Map<string, { movementId: string | null; name: string; photo: ExercisePhoto | null; unit: VolumeUnit; amount: number; partial: boolean; sessions: number }>();
    let sessions = 0;
    for (const mark of marks) {
      if (mark.day < range.first || mark.day > range.last) continue;
      sessions += 1;
      for (const volume of resolve(mark)) {
        const row = rows.get(volume.key);
        if (row === undefined) rows.set(volume.key, { movementId: volume.movementId, name: volume.name, photo: volume.photo, unit: volume.unit, amount: volume.amount, partial: volume.partial, sessions: 1 });
        else {
          row.amount += volume.amount;
          row.partial = row.partial || volume.partial;
          row.sessions += 1;
          if (row.photo === null) row.photo = volume.photo;
        }
        if (volume.unit === "DISTANCE") {
          const unit = volume.distanceUnit !== undefined && isDistanceUnit(volume.distanceUnit) ? volume.distanceUnit : "m";
          const known = largest.get(volume.key);
          largest.set(volume.key, { unit: known?.unit ?? unit, amount: Math.max(known?.amount ?? 0, row?.amount ?? volume.amount) });
        }
      }
    }
    const weekRows: WeekRow[] = [...rows.entries()].map(([key, row]) => {
      const before = previous.get(key);
      return { key, ...row, changed: before !== undefined && before.amount !== row.amount };
    });
    previous = new Map(weekRows.map((row) => [row.key, row]));
    weeks.push({
      index,
      first: range.first,
      last: range.last,
      phaseId: range.phaseId,
      current: model.today >= range.first && model.today <= range.last,
      next: false,
      restDays: range.restDays,
      phaseChanges: range.phaseChanges,
      sessions,
      rows: weekRows,
    });
  });
  const horizon = addDays(model.today, 7);
  const nextAt = weeks.findIndex((week) => week.first > model.today && week.first <= horizon);
  if (nextAt >= 0) weeks[nextAt] = { ...weeks[nextAt]!, next: true };
  const phases: DescriptivePhase[] = [];
  for (const week of weeks) {
    const last = phases[phases.length - 1];
    if (last !== undefined && (last.phaseId === week.phaseId || week.phaseId === null)) (last.weeks as DescriptiveWeek[]).push(week);
    else phases.push({ phaseId: week.phaseId, weeks: [week] });
  }
  const distanceUnits = new Map<string, DistanceUnit>();
  for (const [key, { unit, amount }] of largest) distanceUnits.set(key, readableUnit(amount, systemOfUnit(unit)));
  return { weeks, phases, distanceUnits, weekly, calendarWeeks };
}

/** Semaine qui contient `day` (sinon la première). */
export function weekIndexOf(plan: DescriptivePlan, day: LocalDate): number {
  const found = plan.weeks.find((week) => day >= week.first && day <= week.last);
  return found?.index ?? 0;
}

// ——— Textes ———

export function weekTitle(plan: DescriptivePlan, week: DescriptiveWeek): string {
  return fillTemplate(plan.weekly || plan.calendarWeeks ? t.week : t.period, { n: String(week.index + 1) });
}

export function weekShortTitle(plan: DescriptivePlan, week: DescriptiveWeek): string {
  return fillTemplate(plan.weekly ? t.weekShort : t.periodShort, { n: String(week.index + 1) });
}

/** Durée d'une phase dans la vue : « 4 semaines » (périodes de 7 jours), sinon « 4 périodes ». */
export function phaseLength(plan: DescriptivePlan, phase: DescriptivePhase): string {
  const count = phase.weeks.length;
  if (plan.weekly || plan.calendarWeeks) return count === 1 ? t.weeksOne : fillTemplate(t.weeksMany, { count: String(count) });
  return count === 1 ? t.periodsOne : fillTemplate(t.periodsMany, { count: String(count) });
}

function dayMonth(date: LocalDate): { readonly day: number; readonly month: string } {
  const value = parseLocalDate(date);
  return { day: value.getDate(), month: value.toLocaleDateString(appLocaleTag, { month: "short" }) };
}

/** Dates d'une semaine : « 6 – 12 oct. », « 29 sept. – 5 oct. ». */
export function weekDates(week: DescriptiveWeek): string {
  const from = dayMonth(week.first);
  const to = dayMonth(week.last);
  if (week.first === week.last) return `${to.day} ${to.month}`;
  return from.month === to.month ? `${from.day} – ${to.day} ${to.month}` : `${from.day} ${from.month} – ${to.day} ${to.month}`;
}

/** Date de début d'une colonne du tableau : « 15/9 ». */
export function weekStartShort(week: DescriptiveWeek): string {
  const date = parseLocalDate(week.first);
  return `${date.getDate()}/${date.getMonth() + 1}`;
}

function weekdayDay(date: LocalDate): string {
  return parseLocalDate(date).toLocaleDateString(appLocaleTag, { weekday: "short", day: "numeric" });
}

/** D-701 : « Début d'Intensification · jeu. 15 » (élision devant une voyelle ou un h). */
export function phaseChangeLine(name: string, date: LocalDate): string {
  return fillTemplate(/^[aeiouyhàâäéèêëîïôöûüœ]/i.test(name) ? t.phaseChangeElided : t.phaseChange, { name, day: weekdayDay(date) });
}

/** « Repos · mar. 13 et mer. 14 » ; au-delà de deux jours consécutifs, « du lun. 12 au dim. 18 ». `null` : aucun repos. */
export function restLine(week: DescriptiveWeek): string | null {
  if (week.restDays.length === 0) return null;
  const runs: LocalDate[][] = [];
  for (const day of week.restDays) {
    const run = runs[runs.length - 1];
    if (run !== undefined && addDays(run[run.length - 1]!, 1) === day) run.push(day);
    else runs.push([day]);
  }
  const parts = runs.flatMap((run) => (run.length > 2 ? [fillTemplate(t.restRange, { from: weekdayDay(run[0]!), to: weekdayDay(run[run.length - 1]!) })] : run.map(weekdayDay)));
  const days = parts.length === 1 ? parts[0]! : `${parts.slice(0, -1).join(", ")}${t.and}${parts[parts.length - 1]!}`;
  return fillTemplate(t.rest, { days });
}

/** Repos du pied du tableau : « 2 j », « – ». */
export function restCount(week: DescriptiveWeek): string {
  return week.restDays.length === 0 ? t.none : fillTemplate(t.restDays, { count: String(week.restDays.length) });
}

export function sessionsLine(count: number): string {
  return count === 1 ? t.sessionsOne : fillTemplate(t.sessionsMany, { count: String(count) });
}

/** Nombre seul : répétitions entières ; minutes, une décimale au plus ; distance aux décimales de l'unité. */
export function volumeNumber(plan: DescriptivePlan, row: Pick<WeekRow, "key" | "unit" | "amount" | "partial">): string {
  if (row.amount === 0 && row.partial) return t.none;
  const prefix = row.partial ? t.atLeast : "";
  if (row.unit === "REPETITIONS") return `${prefix}${Math.round(row.amount)}`;
  if (row.unit === "DURATION") return `${prefix}${String(Math.round(row.amount / 6) / 10).replace(".", ",")}`;
  return `${prefix}${formatDistanceNumber(row.amount, plan.distanceUnits.get(row.key) ?? "m")}`;
}

/** Unité courte de la liste : « rép. », « min », « km ». */
export function volumeUnit(plan: DescriptivePlan, row: Pick<WeekRow, "key" | "unit">): string {
  if (row.unit === "REPETITIONS") return t.repetitions;
  if (row.unit === "DURATION") return t.minutes;
  return plan.distanceUnits.get(row.key) ?? "m";
}

/** Unité sous le nom, dans le tableau : « rép. », « minutes », « km » (Figma PROG 20f). */
export function volumeUnitLong(plan: DescriptivePlan, row: Pick<WeekRow, "key" | "unit">): string {
  return row.unit === "DURATION" ? t.minutesLong : volumeUnit(plan, row);
}

/** Volume de la liste : « 75 rép. », « 16 min », « 5,2 km » ; « – » sans valeur chiffrée. */
export function volumeText(plan: DescriptivePlan, row: Pick<WeekRow, "key" | "unit" | "amount" | "partial">): string {
  const value = volumeNumber(plan, row);
  return value === t.none ? value : `${value} ${volumeUnit(plan, row)}`;
}

/** Lignes du tableau d'une phase : exercices dans l'ordre de première apparition. */
export function phaseRows(phase: DescriptivePhase): readonly Pick<WeekRow, "key" | "movementId" | "name" | "photo" | "unit">[] {
  const seen = new Map<string, Pick<WeekRow, "key" | "movementId" | "name" | "photo" | "unit">>();
  for (const week of phase.weeks) for (const row of week.rows) if (!seen.has(row.key)) seen.set(row.key, row);
  return [...seen.values()];
}
