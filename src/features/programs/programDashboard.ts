import type { FeedbackFeeling } from "@/domain/feedback/ExecutionFeedbackRepository";
import { addDays, daysBetween, formatLocalDate, mondayOf, occurrenceInstant, routineDisplayName, weekdayOf, type LocalDate, type Routine, type Weekday } from "@/domain/planning/Routine";
import { programStatus, type Program } from "@/domain/programs/Program";
import { pendingReplacementsOf, periodItemsOf, type PlannedItem } from "@/features/planning/PlanningService";
import type { ProgramDashboardReads } from "@/features/programs/ProgramService";
import { averageFeeling, feelingTrend, halvesDelta, lastAverage } from "@/features/programs/trackingAverages";

/**
 * Tableau de bord d'un programme — calculs purs (D-722 ; DSF « Tableau de bord d'un programme » du 28/12/2026, source normative ; D-721
 * pour les séances manquées). Décision de Hermann (27-28/12/2026) : « c'est un tableau de bord, il n'y a pas d'estimation, que des mesures
 * de séances exécutées ». Toutes les valeurs viennent des séances réalisées (définition unique de D-717 : terminée, partielle ou
 * abandonnée) et des séances prévues (N, D-717) ; aucune valeur n'est estimée : une valeur non mesurée est absente.
 *
 * Séances prévues, réalisées et remplacées : `periodItemsOf` (règle commune du « x / N » du carrousel). Une séance compte dans chacune de
 * ses catégories, zones et spécialités : les totaux par dimension ne s'additionnent pas (DSF § 1).
 */

/** Valeur d'une dimension (catégorie, zone) d'une séance : clé, nom affiché, couleur du référentiel (catégories). */
export type DashboardDimensionValue = { readonly key: string; readonly name: string; readonly color?: string };

/** Séance du catalogue, telle que le tableau de bord en a besoin. */
export type DashboardSession = {
  readonly name: string;
  readonly categories: readonly DashboardDimensionValue[];
  readonly zones: readonly DashboardDimensionValue[];
  /** Durée prévue de la séance (secondes) ; `null` : non déterminable (aucune estimation). */
  readonly durationSeconds: number | null;
};

/**
 * `color` : couleur de la phase dans le programme (`ProgramSummaryPhase.color`, thème de phases, D-694) — Hermann, 28/12/2026 : « Les deux
 * courbes : chaque phase doit avoir la couleur de fond utilisée dans le programme ».
 */
export type DashboardPhase = { readonly name: string; readonly start: LocalDate; readonly days: number; readonly color?: string };

export type DashboardInput = {
  /**
   * `terminatedAt` : programme terminé avant sa date de fin (D-547) ; absent ou `null` : statut donné par la seule date de fin.
   * `painTracking` : suivi de la douleur actif pour le programme (D-551) ; absent : inactif (tuile Douleur absente).
   */
  readonly program: Pick<Program, "startDate" | "endDate"> & { readonly terminatedAt?: string | null; readonly painTracking?: boolean };
  readonly phases: readonly DashboardPhase[];
  /** Routines du programme (celles rattachées, séances replanifiées comprises) et données communes lues une fois. */
  readonly reads: ProgramDashboardReads;
  readonly programId: string;
  readonly sessions: ReadonlyMap<string, DashboardSession>;
  readonly now: Date;
};

/** Hermann, 28/12/2026 : « Retire l'option Spécialité du graphique répartition dans le temps ». [« SPECIALTY » — remplacé.] */
export type DashboardDimension = "CATEGORY" | "ZONE";

/** Série hebdomadaire d'une tuile de la Synthèse (DSF § 3). */
export type SynthesisTile = {
  /** Total des séances réalisées (secondes ou micromètres). */
  readonly total: number;
  /** Mini-histogramme : semaines de S1 à la semaine en cours, 12 dernières au plus (`week` : numéro de semaine du programme). */
  readonly weeks: readonly { readonly week: number; readonly value: number; readonly current: boolean }[];
  /** Valeur réalisée depuis lundi. */
  readonly thisWeek: number;
  /** Variation par rapport à la semaine précédente au même jour, en % arrondi ; `null` : semaine précédente à zéro (sans %). */
  readonly variation: number | null;
};

/**
 * Case de la frise d'avancement (Hermann, 28/12/2026, DSF § 3) : réalisée (y compris en avance, ou remplacée par une séance replanifiée
 * réalisée, D-721), manquée (D-721), ou à venir / encore rattrapable.
 */
export type TimelineStatus = "DONE" | "MISSED" | "PENDING";

/** Ligne du Cumul à ce jour (DSF § 4). */
export type CumulLine = {
  readonly key: string;
  readonly name: string;
  readonly planned: number;
  readonly done: number;
  readonly missed: number;
  /** Temps réalisé (secondes). */
  readonly seconds: number;
};

/** Séance manquée (DSF § 5, D-721). */
export type MissedSession = {
  readonly routineId: string;
  readonly occurrenceKey: string;
  readonly sessionId: string;
  readonly date: LocalDate;
  readonly name: string;
  readonly lateDays: number;
  readonly durationSeconds: number | null;
  /**
   * Hermann, 01/01/2027 (D-721) : séance replanifiée pas encore réalisée — « Replanifiée · jeu. 7 janv. » et « Modifier » ; `missed` :
   * à son tour manquée, la ligne revient en retard. `null` : créneau non replanifié.
   */
  readonly replacement: { readonly routineId: string; readonly date: LocalDate; readonly missed: boolean } | null;
};

/**
 * Ligne de la carte Par routine de l'écran Programme — demande de Hermann du 01/01/2027 : « Une ligne par routine : nom, « réalisées /
 * planifiées » sur tout le programme (ex. « 1 / 6 »), barre 4 pt : réalisées bleu, manquées orange, à venir gris. » `pending` : à venir ou
 * encore rattrapables. `finished` : « tous les créneaux sont passés et réalisés » (ligne repliée « N routines terminées »).
 */
export type RoutineProgress = {
  readonly routineId: string;
  readonly name: string;
  readonly planned: number;
  readonly done: number;
  readonly missed: number;
  readonly pending: number;
  readonly finished: boolean;
};

/** Bande de phase, en semaines du programme (positions fractionnaires : 0 = début de S1). */
/** `color` : couleur de la phase dans le programme (absente : bande neutre). */
export type DashboardBand = { readonly name: string; readonly from: number; readonly to: number; readonly current: boolean; readonly color?: string };

export type ProgramDashboard = {
  /**
   * Programme terminé (statut D-545 / D-547 : date de fin passée ou terminé avant) — Hermann, 28/12/2026 : « Le tableau de bord de suivi du
   * programme doit rester actif pour les programmes terminés ». Les calculs portent alors sur toute la durée du programme ; il n'y a plus
   * de semaine en cours (aucune semaine mise en avant, aucun repère).
   */
  readonly finished: boolean;
  /** Nombre de semaines du programme (S1 à la semaine de sa fin, lundi au dimanche). */
  readonly totalWeeks: number;
  /** Semaine en cours (1 à `totalWeeks`) ; 0 : programme pas encore commencé ; programme terminé : `totalWeeks` (toute la durée). */
  readonly currentWeek: number;
  /** Phase en cours (rang à partir de 1) ; `null` : programme sans phases, ou hors de toute phase. */
  readonly phase: { readonly index: number; readonly total: number } | null;
  /**
   * `completed` : séances réalisées terminées (statut « terminée » de leur dernière Exécution, D-717) — tuile Complètes (Hermann,
   * 28/12/2026 : « Complètes = terminées ÷ réalisées »).
   */
  readonly counts: { readonly done: number; readonly missed: number; readonly total: number; readonly completed: number };
  /** Frise d'avancement (Hermann, 28/12/2026) : statut de chaque séance prévue (N), dans l'ordre des créneaux. */
  readonly timeline: readonly TimelineStatus[];
  /** Tuile Douleur : `null` si le suivi de la douleur n'est pas actif pour le programme (D-551) — tuile absente. */
  readonly pain: DashboardPain | null;
  /** Tuile Ressenti : à la place de la Douleur quand le programme ne suit pas la douleur (`null` : douleur suivie). */
  readonly feeling: DashboardFeeling | null;
  readonly duration: SynthesisTile;
  /** `null` : aucune distance mesurée (tuile masquée, DSF § 3). */
  readonly distance: SynthesisTile | null;
  readonly cumul: { readonly categories: readonly CumulLine[]; readonly zones: readonly CumulLine[] };
  readonly missed: readonly MissedSession[];
  /** Carte Par routine de l'écran Programme (Hermann, 01/01/2027, DSF § 5), en lecture seule. */
  readonly routineProgress: readonly RoutineProgress[];
  readonly evolution: {
    /** Réalisé cumulé en % de N, de S1 à la semaine en cours. */
    readonly donePercent: readonly number[];
    /** Prévu cumulé en % de N, de S1 à la dernière semaine. */
    readonly plannedPercent: readonly number[];
    /** Écart « −N séances » : prévues à ce jour non réalisées ; `null` : réalisé au niveau du prévu ou au-dessus. */
    readonly gap: number | null;
    /** Heures cumulées réalisées (secondes), de S1 à la semaine en cours. */
    readonly cumulatedSeconds: readonly number[];
  };
  /** Répartition : réalisé de chaque semaine (S1 à la dernière), par valeur de la dimension ; séances et secondes. */
  readonly distribution: Readonly<Record<DashboardDimension, DistributionSeries>>;
  readonly bands: readonly DashboardBand[];
  /** Écran Adhérence (D-728, DSF § 10, Hermann, 29/12/2026). */
  readonly adherence: ProgramAdherence;
};

/**
 * Écran Adhérence — seuils des actions (Hermann, 29/12/2026, D-728) : « routine < 80 % ET ≥ 2 manquées », « jour < 80 % ET ≥ 2 manquées ce
 * jour-là », « les 2 dernières semaines complètes < 80 % » ; « Seuils en constantes nommées ». Le taux affiché (sous 80 % : texte orange
 * foncé) suit le même seuil.
 */
export const ADHERENCE_LOW_PERCENT = 80;
export const ADHERENCE_ACTION_MIN_MISSED = 2;
export const ADHERENCE_DECLINE_WEEKS = 2;

/** Ligne « Par routine » : séances échues réalisées et manquées depuis le début du programme ; `percent` arrondi. */
export type AdherenceRoutine = { readonly routineId: string; readonly name: string; readonly done: number; readonly missed: number; readonly percent: number };

/** Case « Par jour de la semaine » (jour PRÉVU du créneau) ; `percent` : `null` sans séance échue ce jour-là (trait gris, « — »). */
export type AdherenceWeekday = { readonly weekday: Weekday; readonly done: number; readonly missed: number; readonly percent: number | null };

/** Colonne « Adhérence par semaine » : prévues de la semaine (100 %), réalisées, manquées, à venir ou encore rattrapables. */
export type AdherenceWeek = { readonly week: number; readonly planned: number; readonly done: number; readonly missed: number; readonly pending: number };

/** Destination de « Déplacer les séances du … » : planification de la routine, ou l'Agenda à ce jour (plusieurs routines concernées). */
export type AdherenceMoveTarget = { readonly kind: "ROUTINE"; readonly routineId: string } | { readonly kind: "AGENDA"; readonly day: LocalDate };

export type ProgramAdherence = {
  /** Routines ayant au moins une séance échue, du taux le plus bas au plus haut (puis par nom). */
  readonly routines: readonly AdherenceRoutine[];
  /** Lundi à dimanche. */
  readonly weekdays: readonly AdherenceWeekday[];
  /** S1 à la dernière semaine du programme (index 0 = S1). */
  readonly weeks: readonly AdherenceWeek[];
  readonly actions: {
    /**
     * Routine la plus basse sous le seuil avec au moins 2 manquées ; `null` : pas d'action. `sessionId` : séance que « Modifier la séance »
     * ouvre — Hermann, 29/12/2026 : « si la routine a plusieurs séances : celle qui a le plus de manquées ».
     */
    readonly routine: (AdherenceRoutine & { readonly sessionId: string }) | null;
    /** Jour sous le seuil avec au moins 2 manquées ce jour-là ; routine qui y a le plus de manquées. */
    readonly weekday: { readonly weekday: Weekday; readonly percent: number; readonly routineName: string; readonly target: AdherenceMoveTarget } | null;
    /** Les 2 dernières semaines complètes sous le seuil. */
    readonly decline: boolean;
  };
};

export type DistributionSeries = {
  /** Valeurs dans l'ordre de la légende (total décroissant, puis nom). */
  readonly values: readonly (DashboardDimensionValue & { readonly sessions: number; readonly seconds: number })[];
  /** Par semaine (index 0 = S1) : séances et secondes de chaque valeur. */
  readonly weeks: readonly ReadonlyMap<string, { readonly sessions: number; readonly seconds: number }>[];
};

/**
 * Douleurs de fin de séance des Exécutions du programme, dans l'ordre chronologique (Hermann, 28/12/2026 : « Les deux utilisent la douleur
 * notée APRÈS la séance », les 8 derniers relevés). [Relevés avant la séance ; un relevé par jour et jour de référence de la semaine en
 * cours — remplacé.]
 */
export type DashboardPain = { readonly readings: readonly number[] };

/**
 * Ressentis de fin de séance (D-579) des Exécutions du programme, dans l'ordre chronologique — la même source et le même ordre que les
 * colonnes de la carte du carrousel (Hermann, 28/12/2026, harmonisation). [Ressentis par jour et jour de référence — remplacé.]
 */
export type DashboardFeeling = { readonly feelings: readonly FeedbackFeeling[] };

/** DSF § 3 : 12 dernières semaines au plus dans le mini-histogramme. */
export const SYNTHESIS_WEEKS = 12;

/** Semaine du programme d'un jour (S1 = semaine du lundi au dimanche qui contient le début, DSF § 1). */
export function programWeekOf(start: LocalDate, date: LocalDate): number {
  return Math.floor(daysBetween(mondayOf(start), date) / 7) + 1;
}

/** Jour local de début d'une Exécution (la date où elle a été lancée, comme l'Agenda et D-706). */
function executionDay(startedAt: string): LocalDate {
  return formatLocalDate(new Date(startedAt));
}

/**
 * Durée réalisée d'une Exécution : de son début à sa fin, comme la carte de l'Agenda (`agendaCards.realDuration`) ; `null` sans fin
 * enregistrée (aucune estimation).
 */
function realizedSeconds(reads: ProgramDashboardReads, executionId: string): number | null {
  const times = reads.times.get(executionId);
  if (times === undefined || times.endedAt === null) return null;
  return Math.max(0, Math.round((new Date(times.endedAt).getTime() - new Date(times.startedAt).getTime()) / 1000));
}

/** Séance manquée (D-721, DSF § 1) : créneau passé, non réalisée, délai de rattrapage écoulé (D-540, D-553), sans remplacement réalisé. */
function isMissed(item: PlannedItem, now: Date): boolean {
  return item.execution === undefined && item.catchUpEnd !== undefined && now.getTime() >= item.catchUpEnd;
}

const percentOf = (value: number, total: number) => (total === 0 ? 0 : (value / total) * 100);

function synthesisTile(byDay: ReadonlyMap<LocalDate, number>, start: LocalDate, currentWeek: number, today: LocalDate, finished: boolean): SynthesisTile {
  let total = 0;
  const weekly = new Map<number, number>();
  for (const [day, value] of byDay) {
    total += value;
    const week = programWeekOf(start, day);
    weekly.set(week, (weekly.get(week) ?? 0) + value);
  }
  const first = Math.max(1, currentWeek - SYNTHESIS_WEEKS + 1);
  const weeks = currentWeek < 1 ? [] : Array.from({ length: currentWeek - first + 1 }, (_, index) => first + index).map((week) => ({ week, value: weekly.get(week) ?? 0, current: !finished && week === currentWeek }));
  // « Cette semaine » : depuis lundi jusqu'à aujourd'hui ; semaine précédente : du lundi au même jour (DSF § 3).
  const monday = mondayOf(today);
  const sumBetween = (from: LocalDate, to: LocalDate) => [...byDay].reduce((sum, [day, value]) => (day >= from && day <= to ? sum + value : sum), 0);
  const thisWeek = sumBetween(monday, today);
  const previous = sumBetween(addDays(monday, -7), addDays(today, -7));
  return { total, weeks, thisWeek, variation: previous === 0 ? null : Math.round(((thisWeek - previous) / previous) * 100) };
}

function dimensionValues(session: DashboardSession | undefined, dimension: DashboardDimension): readonly DashboardDimensionValue[] {
  if (session === undefined) return [];
  return dimension === "CATEGORY" ? session.categories : session.zones;
}

/** DSF § 4, mode Séances : la ligne qui a le plus de manquées en premier, puis par nom. */
export function bySessionsOrder(a: CumulLine, b: CumulLine): number {
  return b.missed - a.missed || a.name.localeCompare(b.name, "fr");
}

/** DSF § 4, mode Durée : tri décroissant du temps réalisé, puis par nom. */
export function byDurationOrder(a: CumulLine, b: CumulLine): number {
  return b.seconds - a.seconds || a.name.localeCompare(b.name, "fr");
}

export function computeProgramDashboard(input: DashboardInput): ProgramDashboard {
  const { program, reads, sessions, now } = input;
  const today = formatLocalDate(now);
  const own = reads.routines.filter((routine) => routine.programId === input.programId);
  const { items } = periodItemsOf(own, program.startDate, program.endDate, (id) => reads.archived.has(id), reads.executions);
  const totalWeeks = Math.max(1, programWeekOf(program.startDate, program.endDate));
  // Programme terminé (Hermann, 28/12/2026) : toute la durée du programme, de S1 à sa dernière semaine, même s'il a été arrêté avant.
  const finished = programStatus({ endDate: program.endDate, terminatedAt: program.terminatedAt ?? null }, today) === "TERMINATED";
  const currentWeek = finished ? totalWeeks : today < program.startDate ? 0 : Math.min(totalWeeks, programWeekOf(program.startDate, today));
  const weekOfDay = (day: LocalDate) => Math.min(totalWeeks, Math.max(1, programWeekOf(program.startDate, day)));

  const done = items.filter((item) => item.execution !== undefined);
  const completed = done.filter((item) => item.execution!.businessStatus === "COMPLETED").length;
  const missedItems = items.filter((item) => isMissed(item, now));

  // Synthèse : durée et distance des séances réalisées, par jour de leur Exécution.
  const durationByDay = new Map<LocalDate, number>();
  const distanceByDay = new Map<LocalDate, number>();
  let measuredDistance = false;
  for (const item of done) {
    const execution = item.execution!;
    const day = executionDay(execution.startedAt);
    const seconds = realizedSeconds(reads, execution.executionId);
    if (seconds !== null) durationByDay.set(day, (durationByDay.get(day) ?? 0) + seconds);
    const distance = reads.distances.get(execution.executionId);
    if (distance !== undefined) {
      measuredDistance = true;
      distanceByDay.set(day, (distanceByDay.get(day) ?? 0) + distance);
    }
  }

  // Cumul à ce jour : par catégorie et par zone, sur les séances prévues (N).
  const cumulOf = (dimension: DashboardDimension): CumulLine[] => {
    const lines = new Map<string, { name: string; planned: number; done: number; missed: number; seconds: number }>();
    for (const item of items) {
      const missed = isMissed(item, now);
      const seconds = item.execution === undefined ? null : realizedSeconds(reads, item.execution.executionId);
      for (const value of dimensionValues(sessions.get(item.sessionId), dimension)) {
        const line = lines.get(value.key) ?? { name: value.name, planned: 0, done: 0, missed: 0, seconds: 0 };
        line.planned += 1;
        if (item.execution !== undefined) line.done += 1;
        if (missed) line.missed += 1;
        if (seconds !== null) line.seconds += seconds;
        lines.set(value.key, line);
      }
    }
    return [...lines].map(([key, line]) => ({ key, ...line }));
  };

  // « Ignorer » (Hermann, 29/12/2026, D-721) : « retire la séance de la liste, elle reste comptée comme manquée » — seule la liste de la
  // carte Séances manquées l'omet ; compteurs, tuiles, frise et Adhérence la gardent.
  const ignored = reads.ignoredMissed ?? new Set<string>();
  // Hermann, 01/01/2027 (D-721) : séance replanifiée non réalisée de chaque créneau manqué.
  const pending = new Map(pendingReplacementsOf(own, reads.executions, now).map((item) => [missedSlotKey(item.slot), item] as const));
  const missed: MissedSession[] = missedItems
    .filter((item) => !ignored.has(missedSlotKey(item)))
    .map((item) => {
      const session = sessions.get(item.sessionId);
      return {
        routineId: item.routineId,
        occurrenceKey: item.occurrenceKey,
        sessionId: item.sessionId,
        date: item.date,
        name: session?.name ?? "",
        lateDays: Math.max(0, daysBetween(item.date, today)),
        durationSeconds: session?.durationSeconds ?? null,
        replacement: ((replacement) => (replacement === undefined ? null : { routineId: replacement.routineId, date: replacement.date, missed: replacement.missed }))(
          pending.get(missedSlotKey(item)),
        ),
      };
    })
    // DSF § 5 : la plus en retard en premier.
    .sort((a, b) => b.lateDays - a.lateDays || a.name.localeCompare(b.name, "fr"));

  // Évolution : réalisé cumulé (par semaine de l'Exécution) et prévu cumulé (par semaine du créneau), en % de N.
  const total = items.length;
  const doneByWeek = new Array<number>(totalWeeks).fill(0);
  const secondsByWeek = new Array<number>(totalWeeks).fill(0);
  for (const item of done) {
    const week = weekOfDay(executionDay(item.execution!.startedAt));
    doneByWeek[week - 1] = (doneByWeek[week - 1] ?? 0) + 1;
    const seconds = realizedSeconds(reads, item.execution!.executionId);
    if (seconds !== null) secondsByWeek[week - 1] = (secondsByWeek[week - 1] ?? 0) + seconds;
  }
  const plannedByWeek = new Array<number>(totalWeeks).fill(0);
  for (const item of items) {
    const week = weekOfDay(item.date);
    plannedByWeek[week - 1] = (plannedByWeek[week - 1] ?? 0) + 1;
  }
  const cumulative = (values: readonly number[], length: number) => {
    let sum = 0;
    return values.slice(0, length).map((value) => (sum += value));
  };
  // Prévu à ce jour : séances dont l'heure du créneau est passée.
  const plannedToDate = items.filter((item) => occurrenceInstant(item.date, item.time).getTime() <= now.getTime()).length;
  const gap = plannedToDate - done.length;

  // Répartition dans le temps : réalisé de chaque semaine, par valeur de la dimension ; les manquées n'y figurent pas.
  const distributionOf = (dimension: DashboardDimension): DistributionSeries => {
    const weeks = Array.from({ length: totalWeeks }, () => new Map<string, { sessions: number; seconds: number }>());
    const totals = new Map<string, DashboardDimensionValue & { sessions: number; seconds: number }>();
    for (const item of done) {
      const week = weekOfDay(executionDay(item.execution!.startedAt));
      const seconds = realizedSeconds(reads, item.execution!.executionId) ?? 0;
      for (const value of dimensionValues(sessions.get(item.sessionId), dimension)) {
        const cell = weeks[week - 1]!.get(value.key) ?? { sessions: 0, seconds: 0 };
        cell.sessions += 1;
        cell.seconds += seconds;
        weeks[week - 1]!.set(value.key, cell);
        const sum = totals.get(value.key) ?? { ...value, sessions: 0, seconds: 0 };
        sum.sessions += 1;
        sum.seconds += seconds;
        totals.set(value.key, sum);
      }
    }
    const values = [...totals.values()].sort((a, b) => b.sessions - a.sessions || b.seconds - a.seconds || a.name.localeCompare(b.name, "fr"));
    return { values, weeks };
  };

  // Bandes de phase, en semaines du programme (fraction du lundi de S1) ; phase en cours : celle qui contient aujourd'hui.
  const origin = mondayOf(program.startDate);
  const bands = input.phases.map((phase) => {
    const end = addDays(phase.start, phase.days - 1);
    return {
      name: phase.name,
      from: daysBetween(origin, phase.start) / 7,
      to: (daysBetween(origin, end) + 1) / 7,
      current: !finished && phase.start <= today && today <= end,
      ...(phase.color === undefined ? {} : { color: phase.color }),
    };
  });
  const currentPhase = bands.findIndex((band) => band.current);

  // Douleur et Ressenti (Hermann, 28/12/2026, harmonisation avec la carte) : douleur et ressenti de fin de séance des Exécutions de ce
  // programme (programme figé sur l'Exécution), dans l'ordre chronologique — la source des colonnes de la carte ; les tuiles en prennent
  // les 8 derniers.
  const byStart = (a: { readonly startedAt: string }, b: { readonly startedAt: string }) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime();
  const feeling: DashboardFeeling | null =
    program.painTracking === true
      ? null
      : // Hermann, 01/01/2027 : ressenti retiré pour une séance arrêtée : séances sans ressenti écartées.
        { feelings: [...(reads.feelings.get(input.programId) ?? [])].sort(byStart).flatMap((item) => (item.feeling === null ? [] : [item.feeling])) };
  // Hermann, 28/12/2026 : « Les deux utilisent la douleur notée APRÈS la séance (fin de séance), comme les colonnes de la carte ».
  // [Relevés avant la séance — remplacé.]
  const pain: DashboardPain | null =
    program.painTracking === true
      ? {
          readings: [...(reads.feelings.get(input.programId) ?? [])]
            .filter((item) => item.painAfter !== null)
            .sort(byStart)
            .map((item) => item.painAfter!),
        }
      : null;

  return {
    finished,
    totalWeeks,
    currentWeek,
    phase: currentPhase < 0 ? null : { index: currentPhase + 1, total: bands.length },
    counts: { done: done.length, missed: missedItems.length, total, completed },
    timeline: [...items]
      .sort((a, b) => occurrenceInstant(a.date, a.time).getTime() - occurrenceInstant(b.date, b.time).getTime() || a.rank - b.rank)
      .map((item): TimelineStatus => (item.execution !== undefined ? "DONE" : isMissed(item, now) ? "MISSED" : "PENDING")),
    pain,
    feeling,
    duration: synthesisTile(durationByDay, program.startDate, currentWeek, today, finished),
    distance: measuredDistance ? synthesisTile(distanceByDay, program.startDate, currentWeek, today, finished) : null,
    cumul: { categories: cumulOf("CATEGORY"), zones: cumulOf("ZONE") },
    missed,
    routineProgress: routineProgressOf(items, own, sessions, now),
    evolution: {
      donePercent: cumulative(doneByWeek, currentWeek).map((value) => percentOf(value, total)),
      plannedPercent: cumulative(plannedByWeek, totalWeeks).map((value) => percentOf(value, total)),
      gap: gap > 0 ? gap : null,
      cumulatedSeconds: cumulative(secondsByWeek, currentWeek),
    },
    distribution: { CATEGORY: distributionOf("CATEGORY"), ZONE: distributionOf("ZONE") },
    bands,
    adherence: programAdherence({ items, routines: own, sessions, now, today, start: program.startDate, totalWeeks, finished }),
  };
}

/**
 * Carte Par routine de l'écran Programme (Hermann, 01/01/2027, DSF § 5) : séances prévues de chaque routine sur tout le programme (N,
 * `periodItemsOf` : une séance replanifiée compte à la place du créneau qu'elle remplace), réalisées, manquées (« Ignorer » comprise :
 * toujours comptée comme manquée) et à venir. [interprétation] Ordre : le plus de séances prévues d'abord, puis le nom (Figma :
 * 14, 12, 6).
 */
function routineProgressOf(items: readonly PlannedItem[], routines: readonly Routine[], sessions: ReadonlyMap<string, DashboardSession>, now: Date): RoutineProgress[] {
  const counts = new Map<string, { planned: number; done: number; missed: number }>();
  for (const item of items) {
    const count = counts.get(item.routineId) ?? { planned: 0, done: 0, missed: 0 };
    count.planned += 1;
    if (item.execution !== undefined) count.done += 1;
    else if (isMissed(item, now)) count.missed += 1;
    counts.set(item.routineId, count);
  }
  const byId = new Map(routines.map((routine) => [routine.id, routine] as const));
  return [...counts]
    .map(([routineId, count]) => {
      const routine = byId.get(routineId);
      const name = routine === undefined ? "" : routineDisplayName(routine, (id) => sessions.get(id)?.name);
      const pending = count.planned - count.done - count.missed;
      return { routineId, name, ...count, pending, finished: count.done === count.planned };
    })
    .sort((a, b) => b.planned - a.planned || a.name.localeCompare(b.name, "fr"));
}

/**
 * Verdict en tête de l'écran Adhérence (Hermann, 01/01/2027, DSF § 10) : « carte toujours présente au-dessus des autres […] ; sans règle
 * déclenchée : « Rien à corriger : » suivi de la raison ; avec règle déclenchée : « À corriger : » suivi du constat et des cartes
 * concernées ». Règles : celles des pieds d'action des trois cartes (D-728). `lows` : routine et jour les plus bas sous 80 % qui n'ont
 * qu'une seule manquée (raison « mais pour une seule séance manquée »).
 */
export type AdherenceVerdict =
  | {
      readonly kind: "FIX";
      readonly routine: { readonly name: string; readonly percent: number } | null;
      readonly weekday: { readonly weekday: Weekday; readonly percent: number; readonly routineName: string } | null;
      readonly decline: boolean;
    }
  | { readonly kind: "NONE_YET" }
  | { readonly kind: "ALL_FOLLOWED" }
  | {
      readonly kind: "SINGLE_MISSED";
      readonly routine: { readonly name: string; readonly percent: number } | null;
      readonly weekday: { readonly weekday: Weekday; readonly percent: number } | null;
    };

export function adherenceVerdict(adherence: ProgramAdherence): AdherenceVerdict {
  const { routine, weekday, decline } = adherence.actions;
  if (routine !== null || weekday !== null || decline)
    return {
      kind: "FIX",
      routine: routine === null ? null : { name: routine.name, percent: routine.percent },
      weekday: weekday === null ? null : { weekday: weekday.weekday, percent: weekday.percent, routineName: weekday.routineName },
      decline,
    };
  if (adherence.routines.length === 0) return { kind: "NONE_YET" };
  const lowRoutine = adherence.routines.filter((item) => item.percent < ADHERENCE_LOW_PERCENT).sort((a, b) => a.percent - b.percent)[0];
  const lowDay = adherence.weekdays.filter((day) => day.percent !== null && day.percent < ADHERENCE_LOW_PERCENT).sort((a, b) => a.percent! - b.percent! || a.weekday - b.weekday)[0];
  if (lowRoutine === undefined && lowDay === undefined) return { kind: "ALL_FOLLOWED" };
  return {
    kind: "SINGLE_MISSED",
    routine: lowRoutine === undefined ? null : { name: lowRoutine.name, percent: lowRoutine.percent },
    weekday: lowDay === undefined ? null : { weekday: lowDay.weekday, percent: lowDay.percent! },
  };
}

/**
 * Lien du verdict « N séances manquées à traiter → » (Hermann, 01/01/2027) : séances manquées ni ignorées (absentes de `missed`) ni
 * replanifiées. [interprétation] Une séance replanifiée à son tour manquée revient « en retard » (D-721) : elle compte de nouveau.
 */
export function untreatedMissedCount(missed: readonly MissedSession[]): number {
  return missed.filter((item) => item.replacement === null || item.replacement.missed).length;
}

/** Clé d'une séance manquée (routine, créneau d'origine, séance) — celle de « Replanifier » (D-721) et de « Ignorer ». */
export function missedSlotKey(slot: { readonly routineId: string; readonly occurrenceKey: string; readonly sessionId: string }): string {
  return `${slot.routineId}|${slot.occurrenceKey}|${slot.sessionId}`;
}

const rateOf = (done: number, missed: number): number | null => (done + missed === 0 ? null : Math.round((done / (done + missed)) * 100));

/**
 * Écran Adhérence (D-728, DSF § 10) — demande de Hermann du 29/12/2026 : « séances échues du programme, statut réalisée ou manquée, jour =
 * jour PRÉVU du créneau. Exclure séances à venir et encore rattrapables. Faite en avance ou remplacée par une séance replanifiée réalisée
 * (D-721) = réalisée à sa date prévue. Taux = réalisées ÷ (réalisées + manquées). Trois regroupements : par routine, par jour de la semaine,
 * par semaine du programme. Par routine et par jour : cumul depuis le début du programme. »
 *
 * Réalisée : séance prévue qui porte une Exécution réalisée (D-717), y compris en avance ou remplacée (D-721), placée à la date de son
 * créneau ; manquée : `isMissed` (délai de rattrapage écoulé, D-540). Mêmes compteurs que la tuile Adhérence (« 18 / 20 »).
 * [interprétation] Semaines : colonnes de S1 à la semaine en cours (programme terminé : toutes) ; les semaines à venir restent vides (DSF
 * § 10) — une séance faite en avance d'une semaine à venir n'y apparaît qu'à l'arrivée de sa semaine, mais compte déjà par routine et par
 * jour, comme dans la tuile. « Semaine complète » : semaine dont le dimanche est passé (programme terminé : toutes).
 */
function programAdherence(input: {
  readonly items: readonly PlannedItem[];
  readonly routines: readonly Routine[];
  readonly sessions: ReadonlyMap<string, DashboardSession>;
  readonly now: Date;
  readonly today: LocalDate;
  readonly start: LocalDate;
  readonly totalWeeks: number;
  readonly finished: boolean;
}): ProgramAdherence {
  const { items, now, today, start, totalWeeks } = input;
  const routineNames = new Map(input.routines.map((routine) => [routine.id, routineDisplayName(routine, (id) => input.sessions.get(id)?.name)] as const));
  const byRoutine = new Map<string, { done: number; missed: number }>();
  const byWeekday = new Map<Weekday, { done: number; missed: number; missedByRoutine: Map<string, number> }>();
  // Manquées par séance de chaque routine (« Modifier la séance », D-728 du 29/12/2026) ; ordre d'insertion = ordre des créneaux.
  const missedBySession = new Map<string, Map<string, number>>();
  const weeks = Array.from({ length: totalWeeks }, (_, index) => ({ week: index + 1, planned: 0, done: 0, missed: 0, pending: 0 }));
  for (const item of items) {
    const done = item.execution !== undefined;
    const missed = !done && isMissed(item, now);
    const week = weeks[Math.min(totalWeeks, Math.max(1, programWeekOf(start, item.date))) - 1]!;
    week.planned += 1;
    if (done) week.done += 1;
    else if (missed) week.missed += 1;
    else week.pending += 1;
    // À venir ou encore rattrapable : ni par routine ni par jour.
    if (!done && !missed) continue;
    const routine = byRoutine.get(item.routineId) ?? { done: 0, missed: 0 };
    if (done) routine.done += 1;
    else {
      routine.missed += 1;
      const sessions = missedBySession.get(item.routineId) ?? new Map<string, number>();
      sessions.set(item.sessionId, (sessions.get(item.sessionId) ?? 0) + 1);
      missedBySession.set(item.routineId, sessions);
    }
    byRoutine.set(item.routineId, routine);
    const weekday = weekdayOf(item.date);
    const day = byWeekday.get(weekday) ?? { done: 0, missed: 0, missedByRoutine: new Map<string, number>() };
    if (done) day.done += 1;
    else {
      day.missed += 1;
      day.missedByRoutine.set(item.routineId, (day.missedByRoutine.get(item.routineId) ?? 0) + 1);
    }
    byWeekday.set(weekday, day);
  }
  const routines: AdherenceRoutine[] = [...byRoutine]
    .map(([routineId, count]) => ({ routineId, name: routineNames.get(routineId) ?? "", done: count.done, missed: count.missed, percent: rateOf(count.done, count.missed)! }))
    .sort((a, b) => a.percent - b.percent || a.name.localeCompare(b.name, "fr"));
  const weekdays: AdherenceWeekday[] = ([1, 2, 3, 4, 5, 6, 7] as const).map((weekday) => {
    const day = byWeekday.get(weekday);
    return { weekday, done: day?.done ?? 0, missed: day?.missed ?? 0, percent: day === undefined ? null : rateOf(day.done, day.missed) };
  });

  const low = (percent: number | null, missed: number) => percent !== null && percent < ADHERENCE_LOW_PERCENT && missed >= ADHERENCE_ACTION_MIN_MISSED;
  const lowRoutine = routines.find((routine) => low(routine.percent, routine.missed));
  // Égalité de manquées : la séance manquée la première (tri stable sur l'ordre d'insertion).
  const mostMissedSession = lowRoutine === undefined ? undefined : [...missedBySession.get(lowRoutine.routineId)!].sort((a, b) => b[1] - a[1])[0]![0];
  const routineAction = lowRoutine === undefined || mostMissedSession === undefined ? null : { ...lowRoutine, sessionId: mostMissedSession };
  // Plusieurs jours sous le seuil : le plus bas, puis celui qui a le plus de manquées, puis le premier de la semaine.
  const lowDay = weekdays
    .filter((day) => low(day.percent, day.missed))
    .sort((a, b) => a.percent! - b.percent! || b.missed - a.missed || a.weekday - b.weekday)[0];
  let weekdayAction: ProgramAdherence["actions"]["weekday"] = null;
  if (lowDay !== undefined) {
    const missedByRoutine = [...byWeekday.get(lowDay.weekday)!.missedByRoutine].sort(
      (a, b) => b[1] - a[1] || (routineNames.get(a[0]) ?? "").localeCompare(routineNames.get(b[0]) ?? "", "fr"),
    );
    const [routineId] = missedByRoutine[0]!;
    // Prochain jour de ce nom, aujourd'hui compris : l'Agenda s'ouvre sur la semaine à réorganiser [interprétation : l'Agenda n'a pas de
    // filtre par jour de la semaine].
    const day = addDays(today, (lowDay.weekday - weekdayOf(today) + 7) % 7);
    weekdayAction = {
      weekday: lowDay.weekday,
      percent: lowDay.percent!,
      routineName: routineNames.get(routineId) ?? "",
      target: missedByRoutine.length === 1 ? { kind: "ROUTINE", routineId } : { kind: "AGENDA", day },
    };
  }
  const lastComplete = input.finished ? totalWeeks : Math.min(totalWeeks, programWeekOf(start, today) - 1);
  const recent = weeks.slice(Math.max(0, lastComplete - ADHERENCE_DECLINE_WEEKS), Math.max(0, lastComplete));
  const decline = recent.length === ADHERENCE_DECLINE_WEEKS && recent.every((week) => {
    const percent = rateOf(week.done, week.missed);
    return percent !== null && percent < ADHERENCE_LOW_PERCENT;
  });
  return { routines, weekdays, weeks, actions: { routine: routineAction, weekday: weekdayAction, decline } };
}

/**
 * Axe des ordonnées des graphiques Évolution et Répartition — Hermann, 28/12/2026 : « Les Graphiques : il manque l'ordonnée du tableau ».
 * Graduations rondes, de 0 au maximum arrondi au pas supérieur, 3 à 5 valeurs ; les tracés se rapportent à `max` (et non au maximum
 * brut), pour que la valeur lue sur l'axe soit exacte. `minimum` : échelle minimale (aucune donnée : pas de division par zéro).
 */
export type DashboardAxis = { readonly max: number; readonly ticks: readonly number[] };

/** Plus grand nombre d'intervalles entre deux graduations (5 graduations, 0 compris). */
const AXIS_MAX_INTERVALS = 4;
/** Plus petit nombre d'intervalles (3 graduations, 0 compris). */
const AXIS_MIN_INTERVALS = 2;

/** Pas « ronds » : chaque mantisse × unité × 10^k, croissants. */
function roundSteps(mantissas: readonly number[], unit: number): number[] {
  const steps: number[] = [];
  for (let power = 1; power <= 1e9; power *= 10) for (const mantissa of mantissas) steps.push(mantissa * unit * power);
  return steps;
}

/** Séances par semaine, minutes par semaine : 1, 2, 5, 10, 20, 50… */
export const COUNT_AXIS_STEPS: readonly number[] = roundSteps([1, 2, 5], 1);
/** Durée cumulée (secondes) : 5, 10, 15, 30 min, puis 1, 2, 3, 5, 10, 20, 30, 50 h… */
export const DURATION_AXIS_STEPS: readonly number[] = [300, 600, 900, 1800, ...roundSteps([1, 2, 3, 5], 3600)];
/** Avancement (Évolution, Séances) : 0 à 100 % par pas de 25. */
export const PERCENT_AXIS_STEPS: readonly number[] = [25];

export function dashboardAxis(maxValue: number, minimum: number, steps: readonly number[]): DashboardAxis {
  const top = Math.max(minimum, Number.isFinite(maxValue) ? maxValue : 0, Number.MIN_VALUE);
  // Tolérance d'arrondi flottant : 100,0000001 ne réclame pas un intervalle de plus.
  const intervalsFor = (step: number) => Math.ceil(top / step - 1e-9);
  const step = steps.find((candidate) => intervalsFor(candidate) <= AXIS_MAX_INTERVALS) ?? steps[steps.length - 1]!;
  const intervals = Math.max(AXIS_MIN_INTERVALS, intervalsFor(step));
  return { max: intervals * step, ticks: Array.from({ length: intervals + 1 }, (_, index) => index * step) };
}

/**
 * Tuile « Programme » de la rangée des quatre tuiles (DSF § 2 ; Figma `16019:30575` : « Programme », « 50 % », « 18 / 36 ») — Hermann,
 * 28/12/2026 : « il manque les quatre tuiles en haut de la page avec les indicateurs ». Séances réalisées sur N (D-717 : « x / N séances »),
 * en % arrondi ; programme terminé : sur toute sa durée (mêmes `counts`). N = 0 : 0 %.
 */
export function programTile(counts: Pick<ProgramDashboard["counts"], "done" | "missed" | "total">): { readonly percent: number; readonly done: number; readonly total: number } {
  return { percent: counts.total === 0 ? 0 : Math.round((counts.done / counts.total) * 100), done: counts.done, total: counts.total };
}

/**
 * Tuile « Adhérence » — Hermann, 28/12/2026 : « Adhérence = réalisées ÷ (réalisées + manquées). Une séance encore rattrapable ne compte ni
 * au numérateur ni au dénominateur : elle peut encore être faite (D-721 : manquée = délai de rattrapage écoulé). Réalisée = terminée,
 * partielle ou abandonnée (D-717), y compris un rattrapage ou une séance faite en avance. C'est le même calcul que la barre de la Synthèse
 * (18 réalisées, 2 manquées → 90 %, « 18 / 20 ») ». Mêmes compteurs que la Synthèse ; programme terminé : toute sa durée. Dénominateur
 * nul : `percent` à `null` (« — »), jamais de division par zéro.
 */
export function adherenceTile(counts: Pick<ProgramDashboard["counts"], "done" | "missed">): { readonly percent: number | null; readonly done: number; readonly total: number } {
  const total = counts.done + counts.missed;
  return { percent: total === 0 ? null : Math.round((counts.done / total) * 100), done: counts.done, total };
}

/**
 * Tuile « Complètes » — Hermann, 28/12/2026 : « Complètes = terminées ÷ réalisées. Oui : partielles et abandonnées comptent comme non
 * complètes (« 16 / 18 » → 89 %) ». Aucune séance réalisée : `percent` à `null` (« — »).
 */
export function completeTile(counts: Pick<ProgramDashboard["counts"], "done" | "completed">): { readonly percent: number | null; readonly completed: number; readonly done: number } {
  return { percent: counts.done === 0 ? null : Math.round((counts.completed / counts.done) * 100), completed: counts.completed, done: counts.done };
}

/**
 * Tuile « Douleur » — Hermann, 28/12/2026 (harmonisation avec la carte, DSF § 2) : moyenne des 8 derniers relevés d'après séance,
 * « 2,4 / 10 » ; flèche : écart en points entre les 4 derniers relevés et les 4 précédents (↓ vert si la douleur baisse, ↑ orange si elle
 * monte), rien s'il y a moins de 2 relevés de chaque côté ; sans relevé : « — / 10 » sans texte dessous. [Moyenne de la semaine en cours
 * comparée à la semaine précédente — remplacé.] `average` : `null` sans relevé ; `delta` : `null` sans flèche.
 */
export function painTile(pain: DashboardPain): { readonly average: number | null; readonly delta: number | null } {
  return { average: lastAverage(pain.readings), delta: halvesDelta(pain.readings) };
}

/**
 * Tuile « Ressenti » — Hermann, 28/12/2026 (harmonisation avec la carte, DSF § 2) : moyenne du ressenti des 8 dernières séances réalisées
 * et notées (les colonnes de la carte), libellé le plus proche ; flèche : 4 dernières contre 4 précédentes, ↑ en hausse, ↓ en baisse, rien
 * s'il y a moins de 2 séances de chaque côté. [Ressenti moyen de la semaine en cours — remplacé.] `level` : `null` sans ressenti.
 */
export function feelingTile(feeling: DashboardFeeling): { readonly level: FeedbackFeeling | null; readonly trend: "UP" | "DOWN" | null } {
  return { level: averageFeeling(feeling.feelings), trend: feelingTrend(feeling.feelings) };
}
