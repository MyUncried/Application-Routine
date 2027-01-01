import type { FeedbackFeeling, StopReason } from "@/domain/feedback/ExecutionFeedbackRepository";
import { STOP_REASONS } from "@/domain/feedback/ExecutionFeedbackRepository";
import { addDays, mondayOf, weekdayOf, type LocalDate } from "@/domain/planning/Routine";

/**
 * Écran Complètes du tableau de bord d'un programme — calculs purs (D-729 ; DSF « Tableau de bord d'un programme » § 11 ; D-733 pour les
 * raisons d'arrêt). Demande de Hermann du 31/12/2026 : « Calculs (fonctions pures testées, seuils en constantes nommées) ».
 *
 * Toutes les valeurs viennent des séances réalisées du programme (terminées, partielles ou abandonnées, D-717) ; aucune estimation. Une
 * donnée non suivie (douleur, effort) n'est pas remplacée.
 */

/** « exercice non terminé = exécution < 80 % de sa cible ». */
export const EXERCISE_DONE_PERCENT = 80;
/** « cartes Durée, Progression, Fatigue à partir de 5 séances non terminées ». */
export const COMPLETION_THRESHOLD_SESSIONS = 5;
/** « carte Douleur dès 1 exercice interrompu désigné douloureux (D-723) avec douleur ≥ 6 ». */
export const PAIN_EXCEPTION_MIN = 6;
/** Tolérance et douleur : zones « Douleur ≤ 5 » et « Douleur > 5 » (seuil fixe, jamais calculé). */
export const PAIN_ZONE_LIMIT = 5;
/** « séance dont la douleur après ≥ douleur avant + 2 : point cerclé d'orange » (même règle que D-723). */
export const PAIN_RISE_POINTS = 2;
/** « taux concerné ≥ 2 × taux de référence ». */
export const NET_GAP_FACTOR = 2;
/** Progression : « en hausse : +10 % et ≥ 1 unité vs la fois précédente ». */
export const TARGET_RISE_PERCENT = 10;
export const TARGET_RISE_MIN_UNITS = 1;
/** Barres « Famille gestuelle · taux d'échec » : « 5 au plus ». */
export const FAMILY_BARS_MAX = 5;
/** Pied de Tolérance et douleur : « 3 au plus ». */
export const PAIN_EXERCISES_MAX = 3;
/** Séances non terminées : « 2 plus récentes, puis « Voir les N séances » ». */
export const RECENT_UNFINISHED = 2;
/** « On observe les 6 prochaines séances » ; « Nouvelle analyse après 2 semaines ou 6 séances réalisées ». */
export const OBSERVATION_SESSIONS = 6;
export const OBSERVATION_DAYS = 14;
/**
 * Durée de la séance — forme du nuage [interprétation technique des formes « arrêts alignés à l'horizontale » et « le long de la
 * diagonale »] : au moins 3 arrêts ; à l'horizontale, deux tiers des arrêts à ±20 % de leur médiane ; le long de la diagonale, deux tiers
 * des arrêts dans le dernier tiers de la durée prévue.
 */
export const DURATION_MIN_POINTS = 3;
export const DURATION_CAP_TOLERANCE = 0.2;
export const DURATION_SHAPE_SHARE = 2 / 3;
/** Repère « ≈ 25′ » et action « Raccourcir les séances à 25′ » : minutes arrondies à 5. */
export const DURATION_CAP_ROUNDING_MINUTES = 5;

export type CompletionStatus = "COMPLETED" | "PARTIAL" | "INTERRUPTED";
export type CompletionTrack = "PAIN" | "PROGRESSION" | "DURATION" | "RHYTHM";
/** « Une seule action à la fois : ordre douleur > progression > durée > rythme ». */
export const TRACK_ORDER: readonly CompletionTrack[] = ["PAIN", "PROGRESSION", "DURATION", "RHYTHM"];

export type CompletionFamily = { readonly key: string; readonly label: string };

/** Exercice d'une séance réalisée, tel que l'écran Complètes en a besoin. */
export type CompletionExercise = {
  /** Clé de l'exercice dans la séance (instantané). */
  readonly key: string;
  /** Mouvement d'origine (`sourceMovementId`) ; `null` : instantané sans filiation. */
  readonly movementId: string | null;
  readonly name: string;
  readonly families: readonly CompletionFamily[];
  readonly category: string | null;
  readonly mode: "REPETITIONS" | "DURATION" | "OTHER";
  /** Fait et cible, dans l'unité du mode (répétitions, secondes) ; `null` : non mesurable (aucune estimation). */
  readonly done: number | null;
  readonly planned: number | null;
  /** Charge prévue (kg) ; `null` : sans charge. */
  readonly loadKg: number | null;
  /** « exécution < 80 % de sa cible […], passée, ou en cours à l'abandon ». Les exercices non commencés ne sont pas listés. */
  readonly unfinished: boolean;
  /** D-733 : raison donnée sur l'écran de synthèse ; `null` : aucune. */
  readonly reason: StopReason | null;
};

/** Séance réalisée du programme. */
export type CompletionSession = {
  readonly executionId: string;
  readonly routineId: string;
  readonly sessionId: string;
  readonly routineName: string;
  readonly sessionName: string;
  readonly date: LocalDate;
  readonly startedAt: string;
  readonly status: CompletionStatus;
  /** Durée prévue de la séance (secondes) ; `null` : non déterminable. */
  readonly plannedSeconds: number | null;
  /** Durée réalisée, jusqu'à l'arrêt (secondes) ; `null` : sans fin enregistrée. */
  readonly realizedSeconds: number | null;
  /** D-733 : raison déclarée de l'arrêt ; `null` : aucune. */
  readonly stopReason: StopReason | null;
  readonly exercises: readonly CompletionExercise[];
  readonly painBefore: number | null;
  readonly painAfter: number | null;
  /** D-723 : mouvements désignés douloureux. */
  readonly painMovementIds: readonly string[];
  readonly feeling: FeedbackFeeling | null;
  readonly effort: number | null;
  /** Palier appliqué ; `null` : aucun. */
  readonly level: { readonly levelId: string; readonly rank: number } | null;
  readonly routineHasLevels: boolean;
};

export type CompletionAction = {
  readonly track: string;
  readonly action: string;
  readonly subject: string;
  readonly appliedAt: string;
};

export type CompletionsInput = {
  /** Séances réalisées du programme, dans l'ordre chronologique. */
  readonly sessions: readonly CompletionSession[];
  /** Suivi de la douleur actif (D-551). */
  readonly painTracked: boolean;
  /** Actions prioritaires appliquées du programme, de la plus ancienne à la plus récente. */
  readonly actions: readonly CompletionAction[];
  readonly programStart: LocalDate;
  /** Semaine en cours du programme (grille de la fatigue). */
  readonly currentWeek: number;
  readonly now: Date;
};

export type ZoneStats = {
  readonly interrupted: number;
  readonly total: number;
  readonly percent: number;
  /** Un point = une séance : abscisse (douleur 0–10, ou rang du ressenti 0–4), interrompue, interrompue pour douleur, hausse de la douleur. */
  readonly points: readonly { readonly value: number; readonly interrupted: boolean; readonly painStop: boolean; readonly rise: boolean }[];
};

export type PainExerciseEntry = {
  readonly key: string;
  /** Clé de l'exercice dans la séance (première séance concernée) : « Changer de mouvement → » l'amène à l'écran dans la composition. */
  readonly exerciseKey: string;
  readonly name: string;
  readonly movementId: string | null;
  readonly families: readonly CompletionFamily[];
  readonly sessionName: string;
  readonly sessionId: string;
  readonly routineId: string;
  readonly routineHasLevels: boolean;
  readonly sessions: number;
};

export type PainCard = {
  /** Comparaison des deux zones (seuil atteint) ou exception (« 1 exercice interrompu désigné douloureux avec douleur ≥ 6 »). */
  readonly mode: "COMPARISON" | "EXCEPTION";
  /** Sans douleur suivie : « comparaison sur ressenti Mal/Très mal ». */
  readonly axis: "PAIN" | "FEELING";
  readonly low: ZoneStats;
  readonly high: ZoneStats;
  /** Rapport des taux (zone haute ÷ zone basse) ; `null` : zone basse sans arrêt ou zone vide. */
  readonly ratio: number | null;
  readonly exercises: readonly PainExerciseEntry[];
  readonly exerciseCount: number;
  readonly exception: { readonly exerciseName: string; readonly pain: number; readonly date: LocalDate; readonly routineName: string; readonly sessionName: string; readonly status: CompletionStatus } | null;
  readonly alert: boolean;
};

export type DurationCard = {
  readonly points: readonly { readonly planned: number; readonly stop: number; readonly interrupted: boolean }[];
  readonly pattern: "CAP" | "END" | null;
  /** Repère « ≈ 25′ » (secondes, arrondi à 5 minutes) ; `null` hors forme horizontale. */
  readonly capSeconds: number | null;
  readonly alert: boolean;
  /** Séance la plus concernée (composition à ouvrir). */
  readonly sessionId: string | null;
};

export type ProgressionFactor = {
  readonly factor: "TARGET" | "LOAD" | "LEVEL";
  readonly base: { readonly percent: number; readonly rank?: number };
  readonly raised: { readonly percent: number; readonly rank?: number };
  readonly ratio: number | null;
};

export type ProgressionCard = {
  readonly factors: readonly ProgressionFactor[];
  readonly alert: boolean;
  readonly action:
    | { readonly kind: "LEVEL"; readonly rank: number; readonly routineId: string }
    | { readonly kind: "TARGET"; readonly exerciseName: string; readonly routineId: string; readonly sessionId: string; readonly routineHasLevels: boolean }
    | null;
};

/** Semaine type de la carte Fatigue (Hermann, 01/01/2027, DSF § 11) : fenêtre des 7 dernières semaines du programme. */
export const FATIGUE_WINDOW_WEEKS = 7;

/** Un jour de la semaine type (lundi = index 0) : séances et arrêts de ce jour sur la fenêtre, hors manque de temps. */
export type FatigueWeekday = {
  readonly index: number;
  readonly sessions: number;
  readonly interrupted: number;
  /** Jour de séance habituel : au moins une séance réalisée (hors manque de temps) ce jour de la semaine sur la fenêtre. */
  readonly usual: boolean;
  /** Jour de séance dont la veille est aussi un jour de séance, le lundi suivant le dimanche : bande et « lendemain de séance ». */
  readonly afterSession: boolean;
  /** Jour en alerte : lendemain de séance au taux d'arrêt le plus élevé, seulement quand la carte est en alerte. */
  readonly alert: boolean;
};

export type FatigueCard = {
  /** Rangée L…D. [Grille des semaines S1… — remplacée le 01/01/2027.] */
  readonly days: readonly FatigueWeekday[];
  readonly rested: { readonly interrupted: number; readonly total: number; readonly percent: number };
  readonly previousDay: { readonly interrupted: number; readonly total: number; readonly percent: number };
  readonly ratio: number | null;
  readonly alert: boolean;
  /** Routine dont les arrêts suivent le plus souvent une séance la veille (planification à ouvrir). */
  readonly routineId: string | null;
};

export type UnfinishedEntry = {
  readonly executionId: string;
  readonly routineId: string;
  readonly sessionId: string;
  readonly date: LocalDate;
  readonly routineName: string;
  readonly sessionName: string;
  readonly status: Exclude<CompletionStatus, "COMPLETED">;
  /** Exercice en cause : le premier exercice non terminé. */
  readonly exercise: CompletionExercise | null;
  /** Cible du même exercice au palier précédent ; `null` : inconnue. */
  readonly previousLevelTarget: number | null;
  /** « 3e séance au palier 2 » ; `null` sans palier. */
  readonly levelTag: { readonly order: number; readonly rank: number } | null;
  readonly painAfter: number | null;
  readonly feeling: FeedbackFeeling | null;
  readonly reason: StopReason | null;
};

export type ActiveObservation = {
  readonly track: CompletionTrack;
  readonly action: string;
  readonly subject: string;
  readonly appliedAt: string;
  /** « Encore N séances ». */
  readonly remaining: number;
};

export type ProgramCompletions = {
  readonly realized: number;
  readonly completed: number;
  readonly partial: number;
  readonly abandoned: number;
  readonly unfinished: number;
  /** Frise des séances réalisées, dans l'ordre chronologique. */
  readonly strip: readonly CompletionStatus[];
  /** Anneau « Raison déclarée » : une raison par arrêt (ordre de la fenêtre), raisons absentes omises. */
  readonly reasons: readonly { readonly reason: StopReason; readonly count: number }[];
  readonly families: readonly { readonly key: string; readonly label: string; readonly failed: number; readonly total: number; readonly percent: number }[];
  /** Séances non terminées hors manque de temps (seuil des cartes Durée, Progression, Fatigue). */
  readonly counted: number;
  readonly thresholdReached: boolean;
  readonly painTracked: boolean;
  readonly pain: PainCard | null;
  readonly duration: DurationCard | null;
  readonly progression: ProgressionCard | null;
  readonly fatigue: FatigueCard | null;
  /** Cartes de piste affichées (alerte, ou piste en observation), dans l'ordre douleur, progression, durée, rythme. */
  readonly shown: readonly CompletionTrack[];
  /** Pistes évaluées sans signal (cartes repliées, D-729 du 01/01/2027) ; vide sous le seuil. [« Rien de marquant côté … » — remplacé.] */
  readonly quiet: readonly CompletionTrack[];
  /** Sous le seuil : encart neutre « Peu d'interruptions (N sur R) ». */
  readonly neutral: { readonly unfinished: number; readonly realized: number } | null;
  /** Première piste en alerte : seule à porter ses liens et la pastille « Priorité ». `null` pendant une observation. */
  readonly priority: CompletionTrack | null;
  readonly observation: ActiveObservation | null;
  /** Action suivante de la piste après une observation sans effet (« Variante plus facile » après « Réduire la cible »). */
  readonly followUp: { readonly track: CompletionTrack; readonly after: string } | null;
  /** DSF § 11 : « Si les arrêts dépassent le seuil et que la douleur n'est pas suivie : ligne « Suivre la douleur pour comprendre ces arrêts → » ». */
  readonly suggestPainTracking: boolean;
  /** Séances non terminées, la plus récente en premier. */
  readonly list: readonly UnfinishedEntry[];
};

const rate = (part: number, total: number) => (total === 0 ? 0 : Math.round((part / total) * 100));

/** « taux concerné ≥ 2 × taux de référence » ; référence nulle : écart net dès un arrêt dans le groupe concerné. */
export function netGap(concerned: { readonly interrupted: number; readonly total: number }, reference: { readonly interrupted: number; readonly total: number }): boolean {
  if (concerned.total === 0 || reference.total === 0 || concerned.interrupted === 0) return false;
  return concerned.interrupted * reference.total >= NET_GAP_FACTOR * reference.interrupted * concerned.total;
}

function ratioOf(concerned: { readonly interrupted: number; readonly total: number }, reference: { readonly interrupted: number; readonly total: number }): number | null {
  if (concerned.total === 0 || reference.total === 0 || reference.interrupted === 0) return null;
  return Math.round((concerned.interrupted / concerned.total / (reference.interrupted / reference.total)) * 10) / 10;
}

export function isUnfinished(session: Pick<CompletionSession, "status">): boolean {
  return session.status !== "COMPLETED";
}

/** Raison d'une séance : celle déclarée à l'arrêt, sinon celle du premier exercice non terminé qui en a une (« un arrêt = une raison »). */
export function sessionReason(session: Pick<CompletionSession, "stopReason" | "exercises">): StopReason | null {
  if (session.stopReason !== null) return session.stopReason;
  return session.exercises.find((exercise) => exercise.unfinished && exercise.reason !== null)?.reason ?? null;
}

/** « arrêts « Pas le temps » (raison D-733) : comptés dans Nature et la liste, exclus des cartes Durée, Progression, Fatigue ». */
export function isNoTime(session: Pick<CompletionSession, "stopReason" | "exercises" | "status">): boolean {
  return isUnfinished(session) && sessionReason(session) === "NO_TIME";
}

/** Exercice non terminé selon le fait et la cible (< 80 %) ; sans mesure, l'exercice a été écourté ou passé (`fallback`). */
export function exerciseUnfinished(done: number | null, planned: number | null, fallback: boolean): boolean {
  if (planned === null || planned <= 0) return fallback;
  return (done ?? 0) * 100 < EXERCISE_DONE_PERCENT * planned;
}

/** Cible « en hausse » par rapport à la fois précédente : +10 % et au moins une unité. */
export function targetRaised(previous: number | null, current: number | null): boolean {
  if (previous === null || current === null || previous <= 0) return false;
  return current * 100 >= previous * (100 + TARGET_RISE_PERCENT) && current - previous >= TARGET_RISE_MIN_UNITS;
}

const FEELING_RANK: Readonly<Record<FeedbackFeeling, number>> = { VERY_GOOD: 0, GOOD: 1, NEUTRAL: 2, BAD: 3, VERY_BAD: 4 };

function painCard(sessions: readonly CompletionSession[], painTracked: boolean, thresholdReached: boolean): PainCard | null {
  // Exercices interrompus désignés douloureux, dans les séances au-dessus de 5 (D-723 : désignés de 6 à 10 seulement).
  const designated = new Map<string, { entry: Omit<PainExerciseEntry, "sessions">; sessions: Set<string> }>();
  let exception: PainCard["exception"] = null;
  if (painTracked)
    for (const session of sessions) {
      if (session.painAfter === null || session.painAfter <= PAIN_ZONE_LIMIT) continue;
      for (const exercise of session.exercises) {
        if (!exercise.unfinished || exercise.movementId === null || !session.painMovementIds.includes(exercise.movementId)) continue;
        const key = exercise.movementId;
        const found = designated.get(key) ?? {
          entry: { key, exerciseKey: exercise.key, name: exercise.name, movementId: exercise.movementId, families: exercise.families, sessionName: session.sessionName, sessionId: session.sessionId, routineId: session.routineId, routineHasLevels: session.routineHasLevels },
          sessions: new Set<string>(),
        };
        found.sessions.add(session.executionId);
        designated.set(key, found);
        if (session.painAfter >= PAIN_EXCEPTION_MIN && (exception === null || session.date >= exception.date))
          exception = { exerciseName: exercise.name, pain: session.painAfter, date: session.date, routineName: session.routineName, sessionName: session.sessionName, status: session.status };
      }
    }
  if (!thresholdReached && exception === null) return null;
  const exercises = [...designated.values()]
    .map(({ entry, sessions: ids }) => ({ ...entry, sessions: ids.size }))
    .sort((a, b) => b.sessions - a.sessions || a.name.localeCompare(b.name, "fr"));
  const zone = (inZone: (session: CompletionSession) => boolean, valueOf: (session: CompletionSession) => number): ZoneStats => {
    const members = sessions.filter(inZone);
    const interrupted = members.filter(isUnfinished).length;
    return {
      interrupted,
      total: members.length,
      percent: rate(interrupted, members.length),
      points: members.map((session) => ({
        value: valueOf(session),
        interrupted: isUnfinished(session),
        painStop: isUnfinished(session) && sessionReason(session) === "PAIN",
        rise: painTracked && session.painAfter !== null && session.painBefore !== null && session.painAfter >= session.painBefore + PAIN_RISE_POINTS,
      })),
    };
  };
  const axis = painTracked ? "PAIN" : "FEELING";
  const low = painTracked
    ? zone((session) => session.painAfter !== null && session.painAfter <= PAIN_ZONE_LIMIT, (session) => session.painAfter!)
    : zone((session) => session.feeling !== null && FEELING_RANK[session.feeling] < FEELING_RANK.BAD, (session) => FEELING_RANK[session.feeling!]);
  const high = painTracked
    ? zone((session) => session.painAfter !== null && session.painAfter > PAIN_ZONE_LIMIT, (session) => session.painAfter!)
    : zone((session) => session.feeling !== null && FEELING_RANK[session.feeling] >= FEELING_RANK.BAD, (session) => FEELING_RANK[session.feeling!]);
  const mode = thresholdReached ? "COMPARISON" : "EXCEPTION";
  return {
    mode,
    axis,
    low,
    high,
    ratio: ratioOf(high, low),
    exercises: exercises.slice(0, PAIN_EXERCISES_MAX),
    exerciseCount: exercises.length,
    exception,
    alert: exception !== null || (thresholdReached && netGap(high, low)),
  };
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

function durationCard(sessions: readonly CompletionSession[]): DurationCard {
  const measured = sessions.filter((session) => session.plannedSeconds !== null && session.plannedSeconds > 0 && session.realizedSeconds !== null);
  const points = measured.map((session) => ({
    planned: session.plannedSeconds!,
    stop: isUnfinished(session) ? Math.min(session.realizedSeconds!, session.plannedSeconds!) : session.plannedSeconds!,
    interrupted: isUnfinished(session),
  }));
  const stops = points.filter((point) => point.interrupted);
  let pattern: DurationCard["pattern"] = null;
  let capSeconds: number | null = null;
  let alert = false;
  if (stops.length >= DURATION_MIN_POINTS) {
    const middle = median(stops.map((point) => point.stop));
    const aligned = stops.filter((point) => Math.abs(point.stop - middle) <= DURATION_CAP_TOLERANCE * middle).length;
    const atEnd = stops.filter((point) => point.stop * 3 >= point.planned * 2).length;
    if (aligned >= DURATION_SHAPE_SHARE * stops.length) {
      const longer = { interrupted: points.filter((point) => point.planned > middle && point.interrupted).length, total: points.filter((point) => point.planned > middle).length };
      const shorter = { interrupted: points.filter((point) => point.planned <= middle && point.interrupted).length, total: points.filter((point) => point.planned <= middle).length };
      if (netGap(longer, shorter) || (shorter.total === 0 && longer.interrupted > 0 && longer.interrupted >= DURATION_SHAPE_SHARE * longer.total)) {
        pattern = "CAP";
        const unit = DURATION_CAP_ROUNDING_MINUTES * 60;
        capSeconds = Math.max(unit, Math.round(middle / unit) * unit);
        alert = true;
      }
    }
    if (!alert && atEnd >= DURATION_SHAPE_SHARE * stops.length) {
      // Densité des arrêts dans le dernier tiers de la séance contre les deux premiers tiers : écart net (× 2 par tiers).
      const early = stops.length - atEnd;
      if (atEnd * 2 >= NET_GAP_FACTOR * early) {
        pattern = "END";
        alert = true;
      }
    }
  }
  const counts = new Map<string, number>();
  for (const session of measured) if (isUnfinished(session)) counts.set(session.sessionId, (counts.get(session.sessionId) ?? 0) + 1);
  const sessionId = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return { points, pattern, capSeconds, alert, sessionId };
}

function progressionCard(sessions: readonly CompletionSession[]): ProgressionCard {
  type Group = { interrupted: number; total: number };
  const empty = (): Group => ({ interrupted: 0, total: 0 });
  const goal = { base: empty(), raised: empty() };
  const load = { base: empty(), raised: empty() };
  const previous = new Map<string, CompletionExercise>();
  const raisedExercises = new Map<string, { name: string; count: number; routineId: string; sessionId: string; routineHasLevels: boolean }>();
  for (const session of sessions) {
    let compared = false;
    let targetUp = false;
    let loadCompared = false;
    let loadUp = false;
    for (const exercise of session.exercises) {
      if (exercise.movementId === null) continue;
      const before = previous.get(exercise.movementId);
      if (before !== undefined && before.mode === exercise.mode && before.planned !== null && exercise.planned !== null) {
        compared = true;
        if (targetRaised(before.planned, exercise.planned)) {
          targetUp = true;
          if (exercise.unfinished) {
            const found = raisedExercises.get(exercise.movementId) ?? { name: exercise.name, count: 0, routineId: session.routineId, sessionId: session.sessionId, routineHasLevels: session.routineHasLevels };
            found.count += 1;
            raisedExercises.set(exercise.movementId, found);
          }
        }
      }
      if (before !== undefined && before.loadKg !== null && exercise.loadKg !== null) {
        loadCompared = true;
        if (exercise.loadKg > before.loadKg) loadUp = true;
      }
      previous.set(exercise.movementId, exercise);
    }
    const stopped = isUnfinished(session) ? 1 : 0;
    if (compared) {
      const group = targetUp ? goal.raised : goal.base;
      group.total += 1;
      group.interrupted += stopped;
    }
    if (loadCompared) {
      const group = loadUp ? load.raised : load.base;
      group.total += 1;
      group.interrupted += stopped;
    }
  }
  const factors: ProgressionFactor[] = [];
  const push = (factor: ProgressionFactor["factor"], base: Group, raised: Group, ranks?: { base: number; raised: number }) => {
    if (base.total === 0 || raised.total === 0) return;
    factors.push({
      factor,
      base: { percent: rate(base.interrupted, base.total), ...(ranks === undefined ? {} : { rank: ranks.base }) },
      raised: { percent: rate(raised.interrupted, raised.total), ...(ranks === undefined ? {} : { rank: ranks.raised }) },
      ratio: ratioOf(raised, base),
    });
  };
  push("TARGET", goal.base, goal.raised);
  push("LOAD", load.base, load.raised);
  // Palier : palier en cours (celui de la séance la plus récente qui en a un) contre le palier précédent, dans la même routine.
  const latest = [...sessions].reverse().find((session) => session.level !== null);
  let levelAlert = false;
  if (latest !== undefined && latest.level!.rank > 1) {
    const current = latest.level!.rank;
    const sameRoutine = sessions.filter((session) => session.routineId === latest.routineId && session.level !== null);
    const group = (rank: number): Group => {
      const members = sameRoutine.filter((session) => session.level!.rank === rank);
      return { interrupted: members.filter(isUnfinished).length, total: members.length };
    };
    const base = group(current - 1);
    const raised = group(current);
    push("LEVEL", base, raised, { base: current - 1, raised: current });
    levelAlert = netGap(raised, base);
  }
  const alertOf = (factor: ProgressionFactor) => {
    if (factor.factor === "LEVEL") return levelAlert;
    const groups = factor.factor === "TARGET" ? goal : load;
    return netGap(groups.raised, groups.base);
  };
  const alert = factors.some(alertOf);
  factors.sort((a, b) => (b.ratio ?? Number.POSITIVE_INFINITY) - (a.ratio ?? Number.POSITIVE_INFINITY) || 0);
  // « action unique : « Revenir au palier N → » si paliers, sinon « Réduire la cible → » ».
  let action: ProgressionCard["action"] = null;
  if (alert) {
    if (levelAlert && latest !== undefined && latest.routineHasLevels) action = { kind: "LEVEL", rank: latest.level!.rank - 1, routineId: latest.routineId };
    else {
      const most = [...raisedExercises.values()].sort((a, b) => b.count - a.count)[0];
      const fallback = [...sessions].reverse().find(isUnfinished);
      const exercise = most ?? (fallback === undefined ? undefined : { name: fallback.exercises.find((item) => item.unfinished)?.name ?? fallback.sessionName, routineId: fallback.routineId, sessionId: fallback.sessionId, routineHasLevels: fallback.routineHasLevels });
      if (exercise !== undefined) action = { kind: "TARGET", exerciseName: exercise.name, routineId: exercise.routineId, sessionId: exercise.sessionId, routineHasLevels: exercise.routineHasLevels };
    }
  }
  return { factors, alert, action };
}

/** Semaine type : séances et arrêts par jour de la semaine sur les 7 dernières semaines du programme, hors manque de temps. */
function fatigueWeekdays(counted: readonly CompletionSession[], programStart: LocalDate, currentWeek: number, alert: boolean): FatigueWeekday[] {
  const firstMonday = mondayOf(programStart);
  const from = addDays(firstMonday, 7 * Math.max(0, currentWeek - FATIGUE_WINDOW_WEEKS));
  const to = addDays(firstMonday, 7 * Math.max(0, currentWeek));
  const sessions = Array.from({ length: 7 }, () => 0);
  const interrupted = Array.from({ length: 7 }, () => 0);
  for (const session of counted) {
    if (session.date < from || session.date >= to) continue;
    const index = weekdayOf(session.date) - 1;
    sessions[index]! += 1;
    if (isUnfinished(session)) interrupted[index]! += 1;
  }
  const usual = sessions.map((count) => count > 0);
  // Le lundi est le lendemain du dimanche (Hermann, 01/01/2027 : « lundi à connecter au dimanche »). [Pas de lien dimanche → lundi — remplacé.]
  const afterSession = usual.map((value, index) => value && usual[(index + 6) % 7]!);
  // Taux le plus élevé parmi les lendemains de séance ; à égalité, le plus d'arrêts, puis le premier jour de la semaine.
  let alertIndex = -1;
  if (alert)
    for (let index = 0; index < 7; index += 1) {
      if (!afterSession[index] || interrupted[index] === 0) continue;
      const best = alertIndex < 0 ? null : { rate: interrupted[alertIndex]! / sessions[alertIndex]!, count: interrupted[alertIndex]! };
      const rateHere = interrupted[index]! / sessions[index]!;
      if (best === null || rateHere > best.rate || (rateHere === best.rate && interrupted[index]! > best.count)) alertIndex = index;
    }
  return sessions.map((count, index) => ({ index, sessions: count, interrupted: interrupted[index]!, usual: usual[index]!, afterSession: afterSession[index]!, alert: index === alertIndex }));
}

function fatigueCard(all: readonly CompletionSession[], counted: readonly CompletionSession[], programStart: LocalDate, currentWeek: number): FatigueCard {
  const realizedDays = new Set(all.map((session) => session.date));
  const rested = { interrupted: 0, total: 0 };
  const previousDay = { interrupted: 0, total: 0 };
  const afterVeille = new Map<string, number>();
  for (const session of counted) {
    const veille = realizedDays.has(addDays(session.date, -1));
    const group = veille ? previousDay : rested;
    group.total += 1;
    if (isUnfinished(session)) {
      group.interrupted += 1;
      if (veille) afterVeille.set(session.routineId, (afterVeille.get(session.routineId) ?? 0) + 1);
    }
  }
  const alert = netGap(previousDay, rested);
  return {
    days: fatigueWeekdays(counted, programStart, currentWeek, alert),
    rested: { ...rested, percent: rate(rested.interrupted, rested.total) },
    previousDay: { ...previousDay, percent: rate(previousDay.interrupted, previousDay.total) },
    ratio: ratioOf(previousDay, rested),
    alert,
    routineId: [...afterVeille.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
  };
}

const isTrack = (value: string): value is CompletionTrack => (TRACK_ORDER as readonly string[]).includes(value);

export function computeCompletions(input: CompletionsInput): ProgramCompletions {
  const { sessions } = input;
  const unfinishedSessions = sessions.filter(isUnfinished);
  const partial = sessions.filter((session) => session.status === "PARTIAL").length;
  const abandoned = sessions.filter((session) => session.status === "INTERRUPTED").length;
  const reasonCounts = new Map<StopReason, number>();
  for (const session of unfinishedSessions) {
    const reason = sessionReason(session);
    if (reason !== null) reasonCounts.set(reason, (reasonCounts.get(reason) ?? 0) + 1);
  }
  // Famille gestuelle · taux d'échec : exercices non terminés ÷ exécutions de la famille (exercices commencés).
  const familyStats = new Map<string, { label: string; failed: number; total: number }>();
  for (const session of sessions)
    for (const exercise of session.exercises)
      for (const family of exercise.families) {
        const found = familyStats.get(family.key) ?? { label: family.label, failed: 0, total: 0 };
        found.total += 1;
        if (exercise.unfinished) found.failed += 1;
        familyStats.set(family.key, found);
      }
  const families = [...familyStats.entries()]
    .map(([key, value]) => ({ key, label: value.label, failed: value.failed, total: value.total, percent: rate(value.failed, value.total) }))
    .filter((family) => family.failed > 0)
    .sort((a, b) => b.percent - a.percent || b.failed - a.failed || a.label.localeCompare(b.label, "fr"))
    .slice(0, FAMILY_BARS_MAX);

  // Durée, Progression, Fatigue : hors arrêts pour manque de temps.
  const countedSessions = sessions.filter((session) => !isNoTime(session));
  const counted = countedSessions.filter(isUnfinished).length;
  const thresholdReached = counted >= COMPLETION_THRESHOLD_SESSIONS;
  const pain = painCard(sessions, input.painTracked, thresholdReached);
  const duration = thresholdReached ? durationCard(countedSessions) : null;
  const progression = thresholdReached ? progressionCard(countedSessions) : null;
  const fatigue = thresholdReached ? fatigueCard(sessions, countedSessions, input.programStart, input.currentWeek) : null;
  const alertOf: Readonly<Record<CompletionTrack, boolean>> = {
    PAIN: pain?.alert === true,
    PROGRESSION: progression?.alert === true,
    DURATION: duration?.alert === true,
    RHYTHM: fatigue?.alert === true,
  };
  const available: Readonly<Record<CompletionTrack, boolean>> = { PAIN: pain !== null, PROGRESSION: progression !== null, DURATION: duration !== null, RHYTHM: fatigue !== null };

  // Fenêtre d'observation : dernière action appliquée, tant que moins de 6 séances réalisées et moins de 2 semaines depuis.
  const last = input.actions[input.actions.length - 1];
  let observation: ActiveObservation | null = null;
  let followUp: ProgramCompletions["followUp"] = null;
  if (last !== undefined && isTrack(last.track)) {
    const since = sessions.filter((session) => session.startedAt > last.appliedAt).length;
    const days = Math.floor((input.now.getTime() - new Date(last.appliedAt).getTime()) / 86_400_000);
    if (since < OBSERVATION_SESSIONS && days < OBSERVATION_DAYS) observation = { track: last.track, action: last.action, subject: last.subject, appliedAt: last.appliedAt, remaining: OBSERVATION_SESSIONS - since };
    // Nouvelle analyse : problème persistant → action suivante de la même piste.
    else if (alertOf[last.track]) followUp = { track: last.track, after: last.action };
  }
  const shown = TRACK_ORDER.filter((track) => available[track] && (alertOf[track] || observation?.track === track));
  const priority = observation === null ? (TRACK_ORDER.find((track) => alertOf[track]) ?? null) : null;
  const quiet = thresholdReached ? TRACK_ORDER.filter((track) => !shown.includes(track)) : [];

  // Séances non terminées, la plus récente en premier ; « 3e séance au palier 2 » compté dans la routine, jusqu'à la séance.
  const levelOrder = new Map<string, number>();
  const counters = new Map<string, number>();
  for (const session of sessions) {
    if (session.level === null) continue;
    const key = `${session.routineId}|${session.level.levelId}`;
    const next = (counters.get(key) ?? 0) + 1;
    counters.set(key, next);
    levelOrder.set(session.executionId, next);
  }
  const previousLevelTarget = (session: CompletionSession, exercise: CompletionExercise | null): number | null => {
    if (exercise === null || exercise.movementId === null || session.level === null) return null;
    const earlier = sessions.filter((other) => other.startedAt < session.startedAt && other.routineId === session.routineId && other.level !== null && other.level.rank === session.level!.rank - 1);
    for (let index = earlier.length - 1; index >= 0; index -= 1) {
      const match = earlier[index]!.exercises.find((item) => item.movementId === exercise.movementId && item.mode === exercise.mode);
      if (match !== undefined && match.planned !== null) return match.planned;
    }
    return null;
  };
  const list: UnfinishedEntry[] = [...unfinishedSessions]
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .map((session) => {
      const exercise = session.exercises.find((item) => item.unfinished) ?? null;
      return {
        executionId: session.executionId,
        routineId: session.routineId,
        sessionId: session.sessionId,
        date: session.date,
        routineName: session.routineName,
        sessionName: session.sessionName,
        status: session.status === "INTERRUPTED" ? "INTERRUPTED" : "PARTIAL",
        exercise,
        previousLevelTarget: previousLevelTarget(session, exercise),
        levelTag: session.level === null ? null : { order: levelOrder.get(session.executionId) ?? 1, rank: session.level.rank },
        painAfter: input.painTracked ? session.painAfter : null,
        feeling: session.feeling,
        reason: sessionReason(session),
      };
    });

  return {
    realized: sessions.length,
    completed: sessions.length - unfinishedSessions.length,
    partial,
    abandoned,
    unfinished: unfinishedSessions.length,
    strip: sessions.map((session) => session.status),
    reasons: STOP_REASONS.flatMap((reason) => {
      const count = reasonCounts.get(reason) ?? 0;
      return count === 0 ? [] : [{ reason, count }];
    }),
    families,
    counted,
    thresholdReached,
    painTracked: input.painTracked,
    pain,
    duration,
    progression,
    fatigue,
    shown,
    quiet,
    neutral: thresholdReached ? null : { unfinished: unfinishedSessions.length, realized: sessions.length },
    priority,
    observation,
    followUp,
    suggestPainTracking: thresholdReached && !input.painTracked,
    list,
  };
}
