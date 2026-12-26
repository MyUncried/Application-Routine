import {
  addDays,
  deloadPausedOn,
  endDateForCount,
  forEndUnit,
  mondayOf,
  occurrenceInstant,
  occurrenceKey,
  type LocalDate,
  type LocalTime,
  type OccurrenceOverride,
  type OccurrenceSession,
  type Routine,
} from "./Routine";
import { dayNumber, fromDayNumber } from "./dayNumber";
import { effectivePlanning, referencePlanning, samePlanning, weekdayOf, type PlanningValues } from "./levelPlanning";

/**
 * API-ROU-05 — calcul des occurrences d'une période : génération par le créneau, puis filtrage par le motif de
 * chaque contenu (chapitre 09, « Règles de planification »). Fonction pure : aucune occurrence future n'est
 * persistée (D-013).
 *
 * Unité Semaine (RM-047) : la semaine contenant « Début le » est la semaine 0 ; une semaine k est active si
 * k est un multiple du multiplicateur ; dans une semaine active, chaque jour retenu produit une occurrence,
 * à l'heure du créneau, si sa date est ≥ Début le et dans la borne :
 * - « jusqu'au » : date incluse ;
 * - « pendant N semaines » : semaines 0..N-1 depuis la semaine d'ancrage.
 *
 * Unité Jour (RM-257) : tous les N jours depuis « Début le », jusqu'à une date incluse ou pendant N jours (« Début le »
 * compris).
 *
 * D-536 (20/11/2026) : les occurrences modifiées à la main ou commencées sont enregistrées (`Routine.overrides`) ; voir
 * `routineOccurrences`. [« aucune occurrence n'est persistée » (D-013) ne vaut plus que pour les occurrences ni modifiées
 * ni commencées.]
 *
 * Rang d'une occurrence pour le motif x/n : rang dans la suite produite par le créneau, à partir de 1 pour la
 * première occurrence (Début le compris), occurrences retirées comprises (un retrait ne décale pas le motif des
 * suivantes). [Hypothèse technique — chapitre 09 : « L'origine de l'index et son évolution après modification
 * restent à préciser » ; sans effet tant que tous les contenus sont « à chaque fois ».]
 */

export type OccurrenceContent = {
  /** Entrée de la routine ; `null` pour une séance ajoutée à la main à ce seul créneau (D-536, point 4). */
  readonly entryId: string | null;
  readonly sessionId: string;
  /** Rang de la séance dans la liste de l'occurrence (0 = première), séances désactivées comprises. */
  readonly rank: number;
};

/** Groupes de réglages modifiés à la main sur l'occurrence (D-536, point 3). */
export type OccurrenceManualGroups = { readonly dateTime: boolean; readonly sessions: boolean; readonly reminder: boolean };

export type Occurrence = {
  readonly routineId: string;
  /** Date et heure effectives : déplacée à la main, sinon celles du créneau. */
  readonly date: LocalDate;
  readonly time: LocalTime;
  /** Date/heure d'origine `AAAA-MM-JJTHH:MM` (identité de l'occurrence dans sa Routine). */
  readonly key: string;
  /** Rang dans la suite du créneau, à partir de 1. */
  readonly index: number;
  /** Séances jouées (actives), dans l'ordre de l'occurrence. Jamais vide. */
  readonly contents: readonly OccurrenceContent[];
  /** Toutes les séances de l'occurrence, désactivées comprises (modification d'une occurrence, D-536, point 4). */
  readonly sessions: readonly OccurrenceSession[];
  /** Rappel effectif, en minutes ; `null` : sans rappel. */
  readonly reminderMinutes: number | null;
  /** D-536, point 1 : une séance a été lancée ; l'occurrence est figée. */
  readonly started: boolean;
  readonly manual: OccurrenceManualGroups;
  /**
   * D-540 : créneau non commencé dont le délai de rattrapage est passé (« Expirée »). Calculé à l'affichage
   * (`withExpiry`), jamais enregistré ; `false` tant qu'il n'a pas été calculé.
   */
  readonly expired: boolean;
  /**
   * D-553 (21/11/2026, arbitrage 8) : fin du délai de rattrapage (instant, ms), calculée par `withExpiry` pour toute occurrence —
   * commencée comprise : une Séance non exécutée d'un parcours commencé reste rattrapable seule jusqu'au créneau suivant de la
   * routine (10 jours pour le dernier), puis « Expirée ». Absent tant qu'il n'a pas été calculé.
   */
  readonly catchUpEnd?: number;
  /** D-554 / RM-273 : créneau ajouté hors de la répétition (Plan). */
  readonly added?: boolean;
  /**
   * D-568 / RM-276 : trace d'un créneau entièrement supprimé depuis l'Agenda (`deletedOccurrences`) ; `contents` porte alors les
   * séances supprimées (affichage seul). Jamais présent dans `routineOccurrences` : le créneau n'est ni prévu, ni manqué, ni
   * réalisé (Plan, Total, rappels, comptages et taux de réalisation l'ignorent).
   */
  readonly deleted?: true;
};

/** Occurrence commencée connue par ses Exécutions (lien de la migration 033) sans être enregistrée (données antérieures). */
export type IsOccurrenceStarted = (routineId: string, occurrenceKey: string) => boolean;

const NEVER_STARTED: IsOccurrenceStarted = () => false;

/**
 * Dates produites par le créneau (avant filtrage par les contenus et les retraits), dans l'ordre chronologique. Mêmes règles
 * que ci-dessus (RM-047, RM-257, D-331). Performance (recette du 20/11/2026, Agenda lent) : seuls les jours produits sont
 * calculés, en jours numériques, au lieu d'examiner chaque jour de la vie de la routine. [Choix technique ; résultat
 * identique.]
 */
function producedDates(routine: Routine): LocalDate[] {
  const windows = cycleWindows(routine);
  if (windows !== null) {
    // D-719 : la même position dans la charge de chaque cycle ; « Aucune » répétition : une séance par cycle, à la date de Début. Rien
    // avant le début de la routine (ni créneau passé recréé), rien après sa fin.
    // D-719, commit 9fa706da3 (Hermann, 26/12/2026) : « Semaine allégée : ses séances découlent de la même planification (mêmes jours,
    // même heure), selon « Semaines allégées » » — la répétition se poursuit dans l'allégée [« Aucune » : aucune séance dans l'allégée,
    // la séance du cycle restant unique — interprétation].
    const last = lastPossibleDate(routine);
    return windows.flatMap((window) => {
      const repetition = routine.repetition;
      const within = (end: LocalDate) => continuousDates({ ...routine, startDate: window.start, repetition: { ...repetition!, end: { kind: "UNTIL", date: end } } });
      const dates =
        repetition === null
          ? [window.start]
          : [...within(window.end), ...(window.deloadEnd > window.loadEnd ? within(window.deloadEnd).filter((date) => date > window.loadEnd) : [])];
      return dates.filter((date) => date >= routine.startDate && date <= last);
    });
  }
  return continuousDates(routine);
}

/**
 * D-719, position dans le cycle (registre ch. 07, commit cca97c05d ; Hermann, 26/12/2026) : fenêtre de la routine dans chaque cycle.
 * « Si un cycle est plus court (charge allongée ou raccourcie, D-703), une position au-delà de sa fin est ramenée à sa dernière date,
 * sans report sur le cycle suivant. » `null` : routine continue.
 */
function cycleWindows(routine: Routine): { readonly start: LocalDate; readonly end: LocalDate; readonly loadEnd: LocalDate; readonly deloadEnd: LocalDate }[] | null {
  const window = routine.cycleWindow;
  const cycles = routine.programCycles;
  if (window === undefined || cycles === undefined || cycles.length === 0 || routine.programId == null) return null;
  return cycles.map((cycle) => {
    // D-719, commit 9fa706da3 : « Bornes de Début et Jusqu'au : la phase de charge du cycle, pas la semaine allégée. »
    const within = (offset: number) => {
      const date = addDays(cycle.start, offset);
      return date > cycle.loadEnd ? cycle.loadEnd : date;
    };
    const start = within(window.start);
    const end = window.end === "CYCLE_END" ? cycle.loadEnd : within(window.end);
    return { start, end: end < start ? start : end, loadEnd: cycle.loadEnd, deloadEnd: cycle.end };
  });
}

function continuousDates(routine: Routine): LocalDate[] {
  const repetition = routine.repetition;
  if (repetition === null) return [routine.startDate];
  const schedule = routine.levelSchedule ?? [];
  if (schedule.length > 0) return scheduledDates(routine, repetition);
  const start = dayNumber(routine.startDate);
  const last = dayNumber(lastPossibleDate(routine));
  const dates: LocalDate[] = [];
  if (repetition.unit === "DAY") {
    for (let day = start; day <= last; day += repetition.every) dates.push(fromDayNumber(day));
    return dates;
  }
  const monday = dayNumber(mondayOf(routine.startDate));
  const weekdays = [...repetition.weekdays].sort((a, b) => a - b);
  // Recette du 14/12/2026 (KO « Fin ») : « pendant N jours » d'une routine en semaines est borné par sa dernière date seule.
  const weekLimit = repetition.end.kind === "FOR" && forEndUnit(repetition) === "WEEK" ? repetition.end.count : Number.POSITIVE_INFINITY;
  for (let week = 0; week < weekLimit && monday + week * 7 <= last; week += repetition.every) {
    for (const weekday of weekdays) {
      const day = monday + week * 7 + weekday - 1;
      if (day >= start && day <= last) dates.push(fromDayNumber(day));
    }
  }
  return dates;
}

/**
 * D-713 (Hermann, 21/12/2026 : « Les créneaux à venir suivent la planification du palier en vigueur à leur date ») : dates produites
 * tranche par tranche de la planification datée (`levelSchedule`) ; avant la première tranche, planification de la routine. Une tranche
 * égale à la planification de la routine garde son ancrage (cadence inchangée) ; sinon elle part de son premier jour [choix technique].
 */
function scheduledDates(routine: Routine, repetition: NonNullable<Routine["repetition"]>): LocalDate[] {
  const start = dayNumber(routine.startDate);
  const last = dayNumber(lastPossibleDate(routine));
  const reference = referencePlanning(repetition)!;
  const fallback = weekdayOf(routine.startDate);
  const segments = [...(routine.levelSchedule ?? [])].sort((a, b) => a.from.localeCompare(b.from));
  const tranches: { readonly from: number; readonly planning: PlanningValues }[] = [{ from: start, planning: reference }];
  for (const segment of segments) {
    const planning = effectivePlanning({ repetition: segment.unit !== undefined && segment.every !== undefined ? { unit: segment.unit, every: segment.every } : null, weekdays: segment.weekdays ?? null }, repetition, fallback)!;
    const from = Math.max(start, dayNumber(segment.from));
    if (tranches[tranches.length - 1]!.from >= from) tranches[tranches.length - 1] = { from, planning };
    else tranches.push({ from, planning });
  }
  const weekLimit = repetition.end.kind === "FOR" && forEndUnit(repetition) === "WEEK" ? repetition.end.count : Number.POSITIVE_INFINITY;
  const dates: LocalDate[] = [];
  tranches.forEach((tranche, index) => {
    const low = tranche.from;
    const high = Math.min(last, (tranches[index + 1]?.from ?? Number.POSITIVE_INFINITY) - 1);
    if (high < low) return;
    const anchored = samePlanning(tranche.planning, reference);
    const anchor = anchored ? start : low;
    const { unit, every, weekdays } = tranche.planning;
    if (unit === "DAY") {
      for (let day = anchor + Math.max(0, Math.ceil((low - anchor) / every)) * every; day <= high; day += every) dates.push(fromDayNumber(day));
      return;
    }
    const monday = dayNumber(mondayOf(fromDayNumber(anchor)));
    const limit = anchored ? weekLimit : Number.POSITIVE_INFINITY;
    const firstWeek = Math.max(0, Math.floor((low - monday) / 7 / every)) * every;
    for (let week = firstWeek; week < limit && monday + week * 7 <= high; week += every) {
      for (const weekday of weekdays) {
        const day = monday + week * 7 + weekday - 1;
        if (day >= low && day <= high) dates.push(fromDayNumber(day));
      }
    }
  });
  return dates;
}

/** Dernière date que le créneau peut produire (toute Routine livrée est bornée). */
function lastPossibleDate(routine: Routine): LocalDate {
  const repetition = routine.repetition;
  // D-719 : « Aucune » répétition dans un programme en cycles — une séance par cycle, jusqu'au dernier cycle.
  if (repetition === null) return cycleWindows(routine)?.at(-1)?.start ?? routine.startDate;
  if (repetition.end.kind === "UNTIL") return repetition.end.date;
  return endDateForCount(forEndUnit(repetition), routine.startDate, repetition.end.count);
}

/** Séances que la routine place dans l'occurrence de rang `index` (grille créneaux × rotation, D-519). */
export function routineSessionsAt(routine: Routine, index: number): OccurrenceSession[] {
  return routine.entries.flatMap((entry) => {
    const position = ((index - 1) % entry.frequency.n) + 1;
    return entry.frequency.positions.includes(position) ? [{ sessionId: entry.sessionId, entryId: entry.id, origin: "ROUTINE" as const, active: true }] : [];
  });
}

/**
 * D-554 (DSF Plan § 7, point 2 : « on ajoute le créneau du parcours entier ») : séances d'un créneau ajouté tant qu'elles ne
 * sont pas modifiées à la main — toutes les séances de la routine, dans l'ordre de sa liste, hors rotation. [Rotation « x fois
 * sur n » non appliquée à un créneau ajouté : interprétation technique, à confirmer.]
 */
export function addedOccurrenceSessions(routine: Routine): OccurrenceSession[] {
  return routine.entries.map((entry) => ({ sessionId: entry.sessionId, entryId: entry.id, origin: "ROUTINE" as const, active: true }));
}

/**
 * Occurrence effective : la ligne enregistrée remplace les seuls groupes modifiés à la main ; les autres suivent la
 * routine (D-536, point 3 ; Hermann, 20/11/2026, q21-modele). Une occurrence commencée est enregistrée en entier.
 */
function effectiveOccurrence(
  routine: Routine,
  key: string,
  originDate: LocalDate,
  index: number,
  saved: OccurrenceOverride | undefined,
  isStarted: IsOccurrenceStarted,
  traces = false,
): Occurrence | null {
  const sessions = saved?.sessions ?? (saved?.added === true ? addedOccurrenceSessions(routine) : routineSessionsAt(routine, index));
  let contents = sessions.flatMap((session, rank) => (session.active ? [{ entryId: session.entryId, sessionId: session.sessionId, rank }] : []));
  // D-568 : créneau dont toutes les séances jouées ont été supprimées depuis l'Agenda — trace (`deletedOccurrences`) seulement.
  const traced = contents.length === 0 && traces && sessions.some((session) => session.deleted === true);
  if (traced) contents = sessions.flatMap((session, rank) => (session.deleted === true ? [{ entryId: session.entryId, sessionId: session.sessionId, rank }] : []));
  if (contents.length === 0) return null;
  return {
    ...(traced ? { deleted: true as const } : {}),
    routineId: routine.id,
    date: saved?.date ?? originDate,
    time: saved?.time ?? routine.time,
    key,
    index,
    contents,
    sessions,
    reminderMinutes: saved?.reminderOverridden === true ? saved.reminderMinutes : routine.reminderMinutes,
    started: (saved?.startedAt ?? null) !== null || isStarted(routine.id, key),
    expired: false,
    manual: {
      dateTime: (saved?.date ?? null) !== null || (saved?.time ?? null) !== null || saved?.manualDateTime === true,
      sessions: (saved?.sessions ?? null) !== null,
      reminder: saved?.reminderOverridden === true,
    },
  };
}

/**
 * Toutes les occurrences de la Routine, dans l'ordre chronologique effectif.
 *
 * D-536 (20/11/2026) : une occurrence enregistrée est rattachée à l'occurrence produite le même jour d'origine (une Routine
 * n'a qu'une heure : au plus une occurrence par jour), même si l'heure du créneau a changé depuis ; elle garde alors sa
 * clé d'origine. Une occurrence que la routine ne produit plus reste présentée si elle est commencée (Hermann : « reste à
 * sa date prévue d'origine, même si la récurrence change ») ou déplacée à la main (D-536 : elle ne suit pas un changement
 * de récurrence) ; modifiée seulement dans ses séances ou son rappel, elle suit la récurrence et disparaît avec elle.
 * [Rattachement par jour d'origine et sort d'une occurrence seulement réglée qui n'est plus produite : interprétations
 * techniques.]
 * [D-537 : « une Routine archivée ne présente plus que ses occurrences commencées » — remplacé par D-540 (20/11/2026) : plus
 * d'archivage ; les créneaux non commencés d'une routine supprimée avec historique sont retirés.]
 */
export function routineOccurrences(routine: Routine, isStarted: IsOccurrenceStarted = NEVER_STARTED): Occurrence[] {
  return collectOccurrences(routine, isStarted, false);
}

/**
 * D-568 / RM-276 (23/11/2026) : créneaux de la répétition entièrement supprimés depuis l'Agenda avec trace — à leur date et heure
 * prévues (`deleted: true`), pour l'Agenda seul. Une trace suit la routine comme un créneau : un créneau que la routine ne
 * produit plus (période réduite) ou retiré (`exclusions` : suppression depuis le Journal, d'un programme, hors période D-566)
 * n'en laisse aucune.
 */
export function deletedOccurrences(routine: Routine, isStarted: IsOccurrenceStarted = NEVER_STARTED): Occurrence[] {
  if (!(routine.overrides ?? []).some((saved) => saved.sessions?.some((session) => session.deleted === true) === true)) return [];
  return collectOccurrences(routine, isStarted, true).filter((occurrence) => occurrence.deleted === true);
}

/**
 * Lot 1 des programmes (11/12/2026 ; plan directeur PR #475, T2 ; D-674, Hermann, 11/12/2026). Repos du programme rattaché,
 * appliqués ici seulement. Le premier cas applicable l'emporte :
 * 1. occurrence commencée : rendue à sa date, jamais retirée (D-536) ;
 * 2. séance placée ou modifiée à la main (B2 : date ou heure changée, `manualDateTime` ; B3 : créneau ajouté, première séance d'une
 *    routine créée avec un programme) : rendue à sa date, même un jour de repos ;
 * 3. séance générée : en intégré, retirée un jour de repos (filtre : rien n'est effacé) ; en inséré, la répétition se déroule sur
 *    les seuls jours qui ne sont pas des repos insérés — chaque repos décale les créneaux suivants de sa durée, dans le même ordre ;
 * 4. trace de suppression : suit le sort de son occurrence.
 * Identité (préalable L1-P1 du rapport R4) : la clé reste la date produite par la répétition (date nominale) ; exceptions,
 * retraits, traces, liens d'exécution et rang de rotation lui restent attachés ; seule la date effective est décalée.
 * B-1 (Hermann, 11/12/2026 : « La fin de la routine est ferme ») : une séance générée qu'un repos inséré décalerait après la
 * dernière date de la routine n'est pas produite.
 */
type RestContext = { readonly integrated: ReadonlySet<LocalDate>; readonly inserted: readonly number[] };

function restContext(routine: Routine): RestContext | null {
  const rests = routine.programRestDays;
  if (rests === undefined || (rests.integrated.length === 0 && rests.inserted.length === 0)) return null;
  const start = dayNumber(routine.startDate);
  return {
    integrated: new Set(rests.integrated),
    inserted: rests.inserted.map(dayNumber).filter((day) => day >= start).sort((a, b) => a - b),
  };
}

/** Une occurrence que les repos ne déplacent ni ne retirent (cas 1 et 2). */
function keepsItsDate(saved: OccurrenceOverride | undefined, started: boolean): boolean {
  return started || saved?.manualDateTime === true || saved?.added === true;
}

function collectOccurrences(routine: Routine, isStarted: IsOccurrenceStarted, traces: boolean): Occurrence[] {
  const savedByDay = new Map<LocalDate, OccurrenceOverride>();
  // D-554 : un créneau ajouté n'est jamais rattaché à une occurrence produite par la répétition.
  for (const saved of routine.overrides ?? []) if (saved.added !== true) savedByDay.set(saved.key.slice(0, 10), saved);
  const excluded = new Set(routine.exclusions);
  const rests = restContext(routine);
  const paused = routine.programDeloadDays !== undefined && (routine.deload ?? []).some((change) => change.mode === "PAUSE") ? new Set(routine.programDeloadDays) : null;
  const lastDay = dayNumber(lastPossibleDate(routine));
  const result: Occurrence[] = [];
  const matched = new Set<LocalDate>();
  let index = 0;
  // Décalage cumulé des repos insérés (dates produites dans l'ordre chronologique).
  let shift = 0;
  let restCursor = 0;
  // Parcours depuis le début : le rang de chaque occurrence dépend de toutes celles qui la précèdent.
  for (const date of producedDates(routine)) {
    index += 1;
    const saved = savedByDay.get(date);
    if (saved !== undefined) matched.add(date);
    const key = saved?.key ?? occurrenceKey(date, routine.time);
    let effective = date;
    if (rests !== null && rests.inserted.length > 0) {
      let day = dayNumber(date) + shift;
      while (restCursor < rests.inserted.length && rests.inserted[restCursor]! <= day) {
        day += 1;
        shift += 1;
        restCursor += 1;
      }
      effective = fromDayNumber(day);
    }
    if (excluded.has(key)) continue;
    const started = (saved?.startedAt ?? null) !== null || isStarted(routine.id, key);
    const keeps = rests !== null && keepsItsDate(saved, started);
    // Marque sans date enregistrée (D-674 B2) ou occurrence commencée (D-536) : jamais décalée. Une occurrence lancée à une date
    // décalée a cette date figée au lancement (SqliteExecutionRepository) ; sans date enregistrée, la commencée garde son jour d'origine.
    const origin = (saved?.manualDateTime === true || started) && (saved?.date ?? null) === null ? date : effective;
    const occurrence = effectiveOccurrence(routine, key, origin, index, saved, isStarted, traces);
    if (occurrence === null) continue;
    if (rests !== null && !keeps && (dayNumber(effective) > lastDay || rests.integrated.has(occurrence.date))) continue;
    // D-711 : semaines allégées en Pause — aucun créneau généré pendant une phase allégée (filtre, comme un repos intégré ; une
    // occurrence commencée ou placée à la main garde sa date).
    if (paused !== null && !keepsItsDate(saved, started) && paused.has(occurrence.date) && deloadPausedOn(routine, occurrence.date)) continue;
    result.push(occurrence);
  }
  for (const [day, saved] of savedByDay) {
    if (matched.has(day) || excluded.has(saved.key)) continue;
    if (saved.startedAt === null && saved.date === null && !isStarted(routine.id, saved.key)) continue;
    const occurrence = effectiveOccurrence(routine, saved.key, day, saved.index, saved, isStarted, traces);
    if (occurrence !== null) result.push(occurrence);
  }
  // D-554 / RM-273 : créneaux ajoutés hors de la répétition — présentés à leur date et heure, quelle que soit la répétition.
  for (const saved of routine.overrides ?? []) {
    if (saved.added !== true || excluded.has(saved.key)) continue;
    const occurrence = effectiveOccurrence(routine, saved.key, saved.date ?? saved.key.slice(0, 10), saved.index, saved, isStarted, traces);
    if (occurrence !== null) result.push({ ...occurrence, added: true });
  }
  return result.sort(byInstant);
}

/**
 * D-540 (Hermann, 20/11/2026) : le dernier créneau d'une routine, sans suivant, reste rattrapable 10 jours après sa date.
 * Constante de la spécification, sans réglage.
 */
export const LAST_SLOT_CATCH_UP_DAYS = 10;

/**
 * D-540, point 1 : un créneau non commencé dont l'heure est passée reste rattrapable jusqu'au début du créneau suivant de la
 * même routine (non supprimé), qu'il ait été exécuté ou non ; le dernier, jusqu'à la fin du 10ᵉ jour après sa date. Ensuite il
 * est expiré. `occurrences` : toutes les occurrences d'une routine, dans l'ordre chronologique (`routineOccurrences`).
 * [« 10 jours après sa date » = jusqu'à minuit à la fin du 10ᵉ jour : interprétation technique.]
 */
export function withExpiry(occurrences: readonly Occurrence[], now: Date): Occurrence[] {
  const at = now.getTime();
  return occurrences.map((occurrence, index) => {
    const next = occurrences[index + 1];
    const deadline =
      next !== undefined ? occurrenceInstant(next.date, next.time).getTime() : occurrenceInstant(addDays(occurrence.date, LAST_SLOT_CATCH_UP_DAYS + 1), "00:00").getTime();
    const timed = { ...occurrence, catchUpEnd: deadline };
    if (occurrence.started) return timed;
    const start = occurrenceInstant(occurrence.date, occurrence.time).getTime();
    if (start >= at) return timed;
    return at >= deadline ? { ...timed, expired: true } : timed;
  });
}

/**
 * D-540, point 2 : routine active = au moins un créneau à venir ou rattrapable (non commencé et non expiré), même si sa date de
 * fin est passée ; terminée sinon. État calculé, jamais enregistré.
 */
export function isRoutineActiveAt(routine: Routine, now: Date, isStarted: IsOccurrenceStarted = NEVER_STARTED): boolean {
  return withExpiry(routineOccurrences(routine, isStarted), now).some((occurrence) => !occurrence.started && !occurrence.expired);
}

/**
 * Occurrences de `routine` dont la date effective est dans [`from`, `to`] (inclus), dans l'ordre chronologique. Une
 * occurrence sans séance active ou retirée n'est pas rendue.
 */
export function occurrencesBetween(routine: Routine, from: LocalDate, to: LocalDate, isStarted: IsOccurrenceStarted = NEVER_STARTED): Occurrence[] {
  return routineOccurrences(routine, isStarted).filter((occurrence) => occurrence.date >= from && occurrence.date <= to);
}

/**
 * Occurrences de plusieurs Routines sur une période, passées comprises, triées par date, heure, puis ordre de création
 * des Routines (stable). D-525 (18/11/2026) : une occurrence passée sans Exécution ne disparaît pas ; elle peut être
 * rejouée. [RM-049 : seules les occurrences futures étaient présentées — remplacé.]
 */
export function periodOccurrences(routines: readonly Routine[], from: LocalDate, to: LocalDate, isStarted: IsOccurrenceStarted = NEVER_STARTED): Occurrence[] {
  return routines.flatMap((routine) => occurrencesBetween(routine, from, to, isStarted)).sort(byInstant);
}

function byInstant(a: Occurrence, b: Occurrence): number {
  return a.date === b.date ? (a.time === b.time ? 0 : a.time < b.time ? -1 : 1) : a.date < b.date ? -1 : 1;
}

/** Occurrences futures (instant ≥ `now`) d'une période : fenêtre des rappels. */
export function upcomingOccurrences(routines: readonly Routine[], from: LocalDate, to: LocalDate, now: Date): Occurrence[] {
  return periodOccurrences(routines, from, to).filter((occurrence) => occurrenceInstant(occurrence.date, occurrence.time).getTime() >= now.getTime());
}

/** Vrai si la Routine produit plus d'une occurrence (planification périodique au sens du dialogue de suppression). */
export function isPeriodic(routine: Routine): boolean {
  return routine.repetition !== null;
}
