import type { FeedbackFeeling } from "@/domain/feedback/ExecutionFeedbackRepository";
import { addDays, daysBetween, formatLocalDate, mondayOf, occurrenceInstant, type LocalDate } from "@/domain/planning/Routine";
import { programStatus, type Program } from "@/domain/programs/Program";
import { periodItemsOf, type PlannedItem } from "@/features/planning/PlanningService";
import type { ProgramDashboardReads } from "@/features/programs/ProgramService";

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
  /** Tuile Douleur : `null` si le suivi de la douleur n'est pas actif pour le programme (D-551) — tuile absente. */
  readonly pain: DashboardPain | null;
  /** Tuile Ressenti : à la place de la Douleur quand le programme ne suit pas la douleur (`null` : douleur suivie). */
  readonly feeling: DashboardFeeling | null;
  readonly duration: SynthesisTile;
  /** `null` : aucune distance mesurée (tuile masquée, DSF § 3). */
  readonly distance: SynthesisTile | null;
  readonly cumul: { readonly categories: readonly CumulLine[]; readonly zones: readonly CumulLine[] };
  readonly missed: readonly MissedSession[];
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
};

export type DistributionSeries = {
  /** Valeurs dans l'ordre de la légende (total décroissant, puis nom). */
  readonly values: readonly (DashboardDimensionValue & { readonly sessions: number; readonly seconds: number })[];
  /** Par semaine (index 0 = S1) : séances et secondes de chaque valeur. */
  readonly weeks: readonly ReadonlyMap<string, { readonly sessions: number; readonly seconds: number }>[];
};

/**
 * Relevés de douleur du programme pour la tuile Douleur (Hermann, 28/12/2026) : un relevé par jour, celui d'avant la séance de la première
 * séance du jour (« c'est l'état de base, comparable d'un jour à l'autre ») ; `reference` : jour de référence de la semaine en cours
 * (aujourd'hui ; programme terminé : son dernier jour).
 */
export type DashboardPain = {
  readonly days: readonly { readonly day: LocalDate; readonly value: number }[];
  readonly reference: LocalDate;
};

/**
 * Ressentis du programme pour la tuile Ressenti (Hermann, 28/12/2026 : « remplacer la tuile douleur par une tuile Ressenti lorsque la
 * douleur n'est pas suivie ») : ressenti de fin de séance (D-579) de chaque Exécution du programme, par jour ; `reference` : comme la Douleur.
 */
export type DashboardFeeling = {
  readonly entries: readonly { readonly day: LocalDate; readonly feeling: FeedbackFeeling }[];
  readonly reference: LocalDate;
};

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

  const missed: MissedSession[] = missedItems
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

  // Douleur (Hermann, 28/12/2026) : relevés d'avant la séance des Exécutions de ce programme (programme figé sur l'Exécution) ; un par jour,
  // celui de la première séance du jour. Programme terminé : la dernière semaine du programme (jour de fin, ou jour de l'arrêt, D-547).
  let pain: DashboardPain | null = null;
  const stoppedAt = program.terminatedAt == null ? program.endDate : formatLocalDate(new Date(program.terminatedAt));
  const reference = finished ? (stoppedAt < program.endDate ? stoppedAt : program.endDate) : today;
  // Ressenti (Hermann, 28/12/2026) : tuile à la place de la Douleur quand la douleur n'est pas suivie ; tous les ressentis du programme.
  const feeling: DashboardFeeling | null =
    program.painTracking === true
      ? null
      : {
          entries: (reads.feelings.get(input.programId) ?? [])
            .map((item) => ({ day: executionDay(item.startedAt), feeling: item.feeling }))
            .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0)),
          reference,
        };
  if (program.painTracking === true) {
    const first = new Map<LocalDate, { readonly startedAt: string; readonly value: number }>();
    for (const reading of reads.painBefore) {
      if (reading.programId !== input.programId) continue;
      const day = executionDay(reading.startedAt);
      const kept = first.get(day);
      if (kept === undefined || new Date(reading.startedAt).getTime() < new Date(kept.startedAt).getTime()) first.set(day, reading);
    }
    const stopped = program.terminatedAt == null ? program.endDate : formatLocalDate(new Date(program.terminatedAt));
    const lastDay = stopped < program.endDate ? stopped : program.endDate;
    pain = {
      days: [...first].map(([day, reading]) => ({ day, value: reading.value })).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0)),
      reference: finished ? lastDay : today,
    };
  }

  return {
    finished,
    totalWeeks,
    currentWeek,
    phase: currentPhase < 0 ? null : { index: currentPhase + 1, total: bands.length },
    counts: { done: done.length, missed: missedItems.length, total, completed },
    pain,
    feeling,
    duration: synthesisTile(durationByDay, program.startDate, currentWeek, today, finished),
    distance: measuredDistance ? synthesisTile(distanceByDay, program.startDate, currentWeek, today, finished) : null,
    cumul: { categories: cumulOf("CATEGORY"), zones: cumulOf("ZONE") },
    missed,
    evolution: {
      donePercent: cumulative(doneByWeek, currentWeek).map((value) => percentOf(value, total)),
      plannedPercent: cumulative(plannedByWeek, totalWeeks).map((value) => percentOf(value, total)),
      gap: gap > 0 ? gap : null,
      cumulatedSeconds: cumulative(secondsByWeek, currentWeek),
    },
    distribution: { CATEGORY: distributionOf("CATEGORY"), ZONE: distributionOf("ZONE") },
    bands,
  };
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

const oneDecimal = (value: number) => Math.round(value * 10) / 10;

/**
 * Tuile « Douleur » — Hermann, 28/12/2026 : « valeur = moyenne des relevés de la semaine en cours (du lundi à aujourd'hui) ; flèche = écart
 * avec la moyenne de la semaine précédente entière, en points : ↓ vert si la douleur baisse, ↑ orange si elle monte, rien si égal ou si la
 * semaine précédente n'a pas de relevé ; aucun relevé cette semaine : « — / 10 » ». [Libellé « Aucun relevé cette semaine » — retiré le
 * 28/12/2026 : « ne pas mettre de texte dans ce cas ».]
 * `average` : moyenne à une décimale (`null` : aucun relevé cette semaine) ; `delta` : écart en points à une décimale, entre les moyennes
 * affichées (`null` : rien à afficher — égal, semaine précédente sans relevé, ou aucun relevé cette semaine). Programme terminé : la semaine
 * de son dernier jour et la semaine d'avant (même logique).
 */
export function painTile(pain: DashboardPain): { readonly average: number | null; readonly delta: number | null } {
  const monday = mondayOf(pain.reference);
  const averageBetween = (from: LocalDate, to: LocalDate): number | null => {
    const values = pain.days.filter((reading) => reading.day >= from && reading.day <= to).map((reading) => reading.value);
    return values.length === 0 ? null : oneDecimal(values.reduce((sum, value) => sum + value, 0) / values.length);
  };
  const average = averageBetween(monday, pain.reference);
  const previous = averageBetween(addDays(monday, -7), addDays(monday, -1));
  if (average === null || previous === null) return { average, delta: null };
  const delta = oneDecimal(average - previous);
  return { average, delta: delta === 0 ? null : delta };
}

/** Rang de chaque niveau du ressenti (D-579), de Très mal (1) à Très bien (5), pour la moyenne de la tuile Ressenti. */
const FEELING_LEVEL: Readonly<Record<FeedbackFeeling, number>> = { VERY_BAD: 1, BAD: 2, NEUTRAL: 3, GOOD: 4, VERY_GOOD: 5 };
const FEELING_OF_LEVEL: readonly FeedbackFeeling[] = ["VERY_BAD", "BAD", "NEUTRAL", "GOOD", "VERY_GOOD"];

/**
 * Tuile « Ressenti » — Hermann, 28/12/2026 : « remplacer la tuile douleur par une tuile Ressenti lorsque la douleur n'est pas suivie ».
 * [Interprétation, sur le modèle de la tuile Douleur : valeur = ressenti moyen des séances de la semaine en cours (du lundi au jour de
 * référence), rangs 1 à 5 arrondis au niveau le plus proche ; flèche = sens de l'écart avec la moyenne de la semaine précédente entière,
 * ↑ si le ressenti s'améliore, ↓ s'il baisse, rien si égal ou sans ressenti la semaine précédente.] `level` : `null` sans ressenti cette
 * semaine ; `trend` : `null`, `"UP"` ou `"DOWN"`.
 */
export function feelingTile(feeling: DashboardFeeling): { readonly level: FeedbackFeeling | null; readonly trend: "UP" | "DOWN" | null } {
  const monday = mondayOf(feeling.reference);
  const averageBetween = (from: LocalDate, to: LocalDate): number | null => {
    const values = feeling.entries.filter((entry) => entry.day >= from && entry.day <= to).map((entry) => FEELING_LEVEL[entry.feeling]);
    return values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0) / values.length;
  };
  const average = averageBetween(monday, feeling.reference);
  if (average === null) return { level: null, trend: null };
  const level = FEELING_OF_LEVEL[Math.min(5, Math.max(1, Math.round(average))) - 1]!;
  const previous = averageBetween(addDays(monday, -7), addDays(monday, -1));
  const delta = previous === null ? 0 : oneDecimal(average - previous);
  return { level, trend: delta > 0 ? "UP" : delta < 0 ? "DOWN" : null };
}
