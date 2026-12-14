import { withFallback } from "./programMilestones";
import { dayNumber, fromDayNumber, isoWeekdayOf } from "@/domain/planning/dayNumber";
import type { LocalDate } from "@/domain/planning/Routine";

import { restRhythm, type CalendarSetting, type CalendarVersion, type RestMode, type RestSetting } from "./ProgramStructure";

/**
 * Calendrier d'un programme (lot 1, 11/12/2026 ; plan directeur PR #475, T1 ; calendrier
 * `docs/KODJO-Programme-calendrier-repos-phases-2026-12-10.md` § 1 à § 5). Fonction pure.
 *
 * Une seule marche, jour par jour depuis l'ancrage. Chaque jour est classé par la version en vigueur ce jour-là ; les quantités
 * consommées (jours actifs, consommation de chaque phase) s'accumulent d'une version à l'autre. Une version dont l'ancrage
 * change (nouveau début après le démarrage, Q3-1, Hermann, 11/12/2026 : « Changer la date de début recale tout ce qui est à venir
 * sur le nouveau début […] ; le passé reste inchangé ») repart de l'état qu'aurait le programme commencé à ce nouveau début ; les
 * jours qui précèdent sa date d'effet gardent leur classement.
 *
 * - Repos (§ 2) : le k-ième repos occupe les r derniers jours du k-ième intervalle de c jours depuis l'ancrage.
 * - Intégré : E = ancrage + L − 1 ; un repos qui dépasse E est tronqué (P2).
 * - Inséré : E est le L-ième jour actif ; aucun repos après le dernier jour actif.
 * - Phases (§ 3) : durée = périodes × longueur + ajustements ; fraction initiale calendaire rattachée à la première phase (P4) ;
 *   la dernière phase s'étend jusqu'à E (P3). Intégré : un repos à la frontière appartient à la phase qui commence et la consomme.
 *   Inséré : il se place entre les deux phases, sans phase ; un repos au milieu d'une phase lui reste attribué sans la consommer.
 *   [Attribution d'un repos inséré au milieu d'une phase : interprétation technique — la reprise de la même phase n'est pas une
 *   transition (D-668).]
 */

export type CalendarDay = {
  readonly date: LocalDate;
  readonly rest: boolean;
  /** Mode du repos de ce jour (version du jour) ; `null` pour un jour actif. */
  readonly restMode: RestMode | null;
  /** Phase du jour ; `null` : sans phase, ou repos inséré entre deux phases. */
  readonly phaseId: string | null;
};

export type PhaseSpan = {
  readonly id: string;
  /** Bande de la phase (attribution calendaire) ; `null` tant qu'elle n'a aucun jour dans le programme. */
  readonly bandStart: LocalDate | null;
  readonly bandEnd: LocalDate | null;
  /** Premier jour actif de la phase (passage de palier, lot 5). */
  readonly firstActiveDay: LocalDate | null;
};

export type ProgramCalendar = {
  readonly start: LocalDate;
  readonly end: LocalDate;
  /** Jours du programme, de `start` à `end`, hors jours sautés par un nouvel ancrage. */
  readonly days: readonly CalendarDay[];
  readonly activeDays: number;
  /** Phases de la dernière version, dans l'ordre. */
  readonly phases: readonly PhaseSpan[];
  /** Dépassement des phases sur la durée prescrite (unités de consommation) ; 0 sinon (D-633, signalé, jamais ajusté). */
  readonly overflow: number;
};

/** Garde-fou de la marche (une dizaine d'années). */
const MAX_DAYS = 3_660;

type Walk = {
  active: number;
  consumed: Map<string, number>;
  lastActivePhase: string | null;
  /**
   * D-698 (repos à une échéance, résolus pendant la marche) : premier jour de la marche (« Début du programme »), premier repos résolu
   * (« Début de <phase> » : premier jour où la marche entre dans la phase) et jour d'arrêt de la série (« Fin de <phase> » : premier
   * début de repos après la phase). Conservés d'une version à l'autre.
   */
  startDay: number;
  restFirst: number | null;
  restStopAt: number | null;
};

type PlannedPhase = { readonly id: string; readonly duration: number };

function emptyWalk(startDay: number): Walk {
  return { active: 0, consumed: new Map(), lastActivePhase: null, startDay, restFirst: null, restStopAt: null };
}

/** Phase d'un jour actif à ce point de la marche (avant consommation). */
function candidatePhase(phases: readonly PlannedPhase[], walk: Walk): PlannedPhase | undefined {
  return phases.find((phase) => (walk.consumed.get(phase.id) ?? 0) < phase.duration) ?? phases[phases.length - 1];
}

/**
 * D-698 : jour de repos d'après le réglage et ses échéances. Premier repos (Personnalisé) « Début du programme » : premier jour de la
 * marche ; « Début de <phase> » : premier jour où la marche entre dans la phase (avant : aucun repos). Dernier repos « Fin de <phase> » :
 * la série s'arrête au premier repos qui commencerait après la phase (un repos commencé se termine) ; « Fin du programme » : aucun
 * arrêt. Phase supprimée : repli sur le début ou la fin du programme. Sans échéance : `isRestDay` (dates, D-690).
 */
function walkRestDay(setting: CalendarSetting, anchor: number, day: number, phases: readonly PlannedPhase[], walk: Walk): boolean {
  const rest = setting.rest;
  if (rest === null) return false;
  if (rest.firstMilestone === undefined && rest.lastMilestone === undefined) return isRestDay(setting, anchor, day);
  const ids = setting.phases;
  const indexOf = (phaseId: string) => ids.findIndex((phase) => phase.id === phaseId);
  const candidate = candidatePhase(phases, walk);
  const candidateIndex = candidate === undefined ? -1 : indexOf(candidate.id);
  let series = restSeries(setting, rest, anchor);
  const first = restRhythm(rest) === "CUSTOM" && rest.firstMilestone !== undefined ? withFallback(rest.firstMilestone, ids) : null;
  if (first !== null) {
    if (walk.restFirst === null) {
      if (first.kind === "PROGRAM_START") walk.restFirst = walk.startDay;
      else if (first.kind === "PHASE_START" && candidateIndex >= indexOf(first.phaseId)) walk.restFirst = day;
    }
    if (walk.restFirst === null) return false;
    series = { first: walk.restFirst, cadence: series.cadence };
  }
  const offset = day - series.first;
  if (offset < 0 || offset % series.cadence >= rest.durationDays) return false;
  const occurrenceStart = day - (offset % series.cadence);
  const last = rest.lastMilestone !== undefined ? withFallback(rest.lastMilestone, ids) : null;
  if (last === null) return rest.lastDate === undefined || occurrenceStart <= dayNumber(rest.lastDate);
  if (last.kind === "PHASE_END" && walk.restStopAt === null && occurrenceStart === day && candidateIndex > indexOf(last.phaseId)) walk.restStopAt = day;
  return walk.restStopAt === null || occurrenceStart < walk.restStopAt;
}

/** D-690 : date du premier repos par défaut, fin du premier intervalle compté depuis le début S : S + c − r (D-669 A02). */
export function defaultFirstRest(rest: Pick<RestSetting, "durationDays" | "cadenceDays">, start: LocalDate): LocalDate {
  return fromDayNumber(dayNumber(start) + rest.cadenceDays - rest.durationDays);
}

/** Premier repos F d'un réglage (jour) : la date choisie, ou la valeur par défaut depuis l'ancrage de la version. */
function firstRestDay(rest: RestSetting, anchor: number): number {
  return rest.firstDate === undefined ? anchor + rest.cadenceDays - rest.durationDays : dayNumber(rest.firstDate);
}

/**
 * Jour de repos (calendrier § 2, D-690) : le k-ième repos (k ≥ 0) occupe F + k·c à F + k·c + r − 1 ; seuls ceux qui commencent au
 * plus tard à la date du dernier repos. `anchor` ne sert qu'à la valeur par défaut de F (réglage sans date choisie).
 */
export function isRestDay(setting: CalendarSetting, anchor: number, day: number): boolean {
  const rest = setting.rest;
  if (rest === null) return false;
  const series = restSeries(setting, rest, anchor);
  const offset = day - series.first;
  if (offset < 0 || offset % series.cadence >= rest.durationDays) return false;
  return rest.lastDate === undefined || day - (offset % series.cadence) <= dayNumber(rest.lastDate);
}

/**
 * Série des repos : premier jour et intervalle (jours). Personnalisé : F et c (D-690). Rythme de période (RP-2) : depuis B, le début du
 * programme en glissant, le lundi de sa semaine en calendaire (CP-1), avec p la durée de la période et N le nombre de périodes —
 * intégré, fin : B + N·p − r tous les N·p ; intégré, début : B + (N − 1)·p tous les N·p. Inséré (les périodes se comptent en jours
 * actifs, les repos s'ajoutent) : fin, B + N·p tous les N·p + r (après la N-ième période) ; début, B + (N − 1)·p tous les N·p + r (avant
 * les jours actifs de la N-ième période). [Inséré, début : refusé — remplacé le 12/12/2026, Hermann : « laisse l'option active dans tous
 * les cas » ; placement C-7.]
 */
function restSeries(setting: CalendarSetting, rest: RestSetting, anchor: number): { readonly first: number; readonly cadence: number } {
  const rhythm = restRhythm(rest);
  if (rhythm === "CUSTOM") return { first: firstRestDay(rest, anchor), cadence: rest.cadenceDays };
  const base = setting.periodMode === "CALENDAR" ? anchor - (isoWeekdayOf(anchor) - 1) : anchor;
  const span = (rest.everyPeriods ?? 1) * setting.periodDays;
  if (setting.restMode === "INSERTED")
    return { first: rhythm === "PERIOD_END" ? base + span : base + span - setting.periodDays, cadence: span + rest.durationDays };
  return rhythm === "PERIOD_END" ? { first: base + span - rest.durationDays, cadence: span } : { first: base + span - setting.periodDays, cadence: span };
}

/**
 * P4 : fraction initiale calendaire — jours de la première semaine partielle, en unités de consommation (jours du calendrier en
 * intégré, jours actifs en inséré), rattachés à la première phase.
 */
function initialFraction(setting: CalendarSetting, anchor: number): number {
  if (setting.periodMode !== "CALENDAR") return 0;
  const weekday = isoWeekdayOf(anchor);
  if (weekday === 1) return 0;
  let count = 0;
  for (let day = anchor; day < anchor + (8 - weekday); day += 1) if (setting.restMode === "INTEGRATED" || !isRestDay(setting, anchor, day)) count += 1;
  return count;
}

/** Durées prévues des phases (unités de consommation) ; la dernière, illimitée, s'étend jusqu'à E (P3). */
function plannedPhases(version: CalendarVersion, extendLast: boolean): PlannedPhase[] {
  const setting = version.setting;
  const anchor = dayNumber(version.anchorDate);
  return setting.phases.map((phase, index) => {
    const base = phase.periods * setting.periodDays + phase.adjustDays + (index === 0 ? initialFraction(setting, anchor) : 0);
    return { id: phase.id, duration: extendLast && index === setting.phases.length - 1 ? Number.POSITIVE_INFINITY : base };
  });
}

/** Un pas de la marche ; `null` : le programme est terminé avant ce jour. */
function stepDay(version: CalendarVersion, phases: readonly PlannedPhase[], day: number, walk: Walk): CalendarDay | null {
  const setting = version.setting;
  const anchor = dayNumber(version.anchorDate);
  if (setting.restMode === "INTEGRATED" ? day > anchor + setting.prescribedDays - 1 : walk.active >= setting.prescribedDays) return null;
  const rest = walkRestDay(setting, anchor, day, phases, walk);
  let phaseId: string | null = null;
  if (phases.length > 0) {
    if (rest && setting.restMode === "INSERTED") {
      // D-633 / calendrier « Repos à une transition », rappelés par Hermann le 12/12/2026 (frise au jour) : « Les jours de repos situés
      // à l'intérieur d'une phase comptent dans sa largeur […] ; inséré, il n'appartient à aucune phase et laisse un écart entre les
      // deux cadres. » Un repos qui précède le premier jour actif (début de période, au début du programme) est à l'intérieur de la
      // première phase.
      const previous = phases.find((phase) => phase.id === walk.lastActivePhase);
      if (previous === undefined) phaseId = (phases.find((phase) => (walk.consumed.get(phase.id) ?? 0) < phase.duration) ?? phases[0]!).id;
      else phaseId = (walk.consumed.get(previous.id) ?? 0) < previous.duration ? previous.id : null;
    } else {
      const current = phases.find((phase) => (walk.consumed.get(phase.id) ?? 0) < phase.duration) ?? phases[phases.length - 1]!;
      phaseId = current.id;
      walk.consumed.set(current.id, (walk.consumed.get(current.id) ?? 0) + 1);
    }
  }
  if (!rest) {
    walk.active += 1;
    walk.lastActivePhase = phaseId;
  }
  return { date: fromDayNumber(day), rest, restMode: rest ? setting.restMode : null, phaseId };
}

/** État consommé d'une version seule, de son ancrage à la veille de `until` (nouvel ancrage, Q3-1). */
function virtualWalk(version: CalendarVersion, until: number): Walk {
  const walk = emptyWalk(dayNumber(version.anchorDate));
  const phases = plannedPhases(version, true);
  for (let day = dayNumber(version.anchorDate); day < until; day += 1) if (stepDay(version, phases, day, walk) === null) break;
  return walk;
}

function sortedVersions(versions: readonly CalendarVersion[]): CalendarVersion[] {
  if (versions.length === 0) throw new Error("Calendrier sans version.");
  return [...versions].sort((a, b) => (a.effectiveFrom < b.effectiveFrom ? -1 : a.effectiveFrom > b.effectiveFrom ? 1 : 0));
}

export function computeProgramCalendar(versions: readonly CalendarVersion[]): ProgramCalendar {
  const sorted = sortedVersions(versions);
  let index = 0;
  let version = sorted[0]!;
  let phases = plannedPhases(version, true);
  let walk = emptyWalk(dayNumber(version.anchorDate));
  let day = dayNumber(version.anchorDate);
  const days: CalendarDay[] = [];
  for (let guard = 0; guard < MAX_DAYS; guard += 1) {
    const next = sorted[index + 1];
    if (next !== undefined && dayNumber(next.effectiveFrom) <= day) {
      index += 1;
      if (next.anchorDate !== version.anchorDate) {
        walk = { ...virtualWalk(next, dayNumber(next.effectiveFrom)), startDay: dayNumber(next.anchorDate) };
        day = Math.max(day, dayNumber(next.anchorDate));
      } else {
        // Même ancrage (Hermann, 13/12/2026 : structure « toujours alignée sur les périodes (D-632), quel que soit le jour de la
        // modification ») : la consommation des phases repart de celle qu'aurait la nouvelle structure depuis l'ancrage ; les jours
        // actifs restent ceux de la marche (fin du programme, R2). [Consommation reportée d'une version à l'autre — remplacé : une phase
        // remplacée ou modifiée au milieu d'une période décalait toutes les limites suivantes.]
        const aligned = virtualWalk(next, dayNumber(next.effectiveFrom));
        walk = { ...walk, consumed: aligned.consumed, lastActivePhase: aligned.lastActivePhase };
      }
      version = next;
      phases = plannedPhases(version, true);
      continue;
    }
    const result = stepDay(version, phases, day, walk);
    if (result === null) {
      // Programme terminé sous cette version : une version ultérieure (prolongation) reprend à sa date d'effet.
      if (next === undefined) break;
      day = Math.max(day, dayNumber(next.effectiveFrom));
      continue;
    }
    days.push(result);
    day += 1;
  }
  const last = sorted[sorted.length - 1]!;
  const spans = last.setting.phases.map((phase): PhaseSpan => {
    const own = days.filter((item) => item.phaseId === phase.id);
    return {
      id: phase.id,
      bandStart: own[0]?.date ?? null,
      bandEnd: own[own.length - 1]?.date ?? null,
      firstActiveDay: own.find((item) => !item.rest)?.date ?? null,
    };
  });
  const planned = plannedPhases(last, false).reduce((total, phase) => total + phase.duration, 0);
  return {
    start: days[0]?.date ?? last.anchorDate,
    end: days[days.length - 1]?.date ?? last.anchorDate,
    days,
    activeDays: days.filter((item) => !item.rest).length,
    phases: spans,
    // Phase unique (P-3) : elle couvre tout le programme, aucun dépassement.
    overflow: last.setting.phases.length <= 1 ? 0 : Math.max(0, planned - last.setting.prescribedDays),
  };
}

/**
 * Versions de la structure (phases, périodes, repos), distinctes des versions des séances (Hermann, 13/12/2026 : « Le jour protégé
 * (P8) porte sur les séances, pas sur la structure. Structure (phases, périodes, repos) : appliquée immédiatement, toujours alignée
 * sur les périodes (D-632), quel que soit le jour de la modification. Séances du jour : inchangées, qu'elles soient faites ou non
 * (P8). Les séances suivent la nouvelle structure à partir du lendemain. »). Les versions enregistrées restent celles des séances
 * (effet le lendemain, `withNewVersion`) ; la structure ne garde, pour chaque ancrage, que le dernier réglage, appliqué depuis la
 * première date d'effet de cet ancrage. Un nouveau début (Q3-1) garde le passé qui précède le jour de la modification et s'applique
 * à la structure dès ce jour (veille de sa date d'effet pour les séances) : un début reporté le jour même ne laisse pas de jour isolé.
 */
export function structureVersions(versions: readonly CalendarVersion[]): CalendarVersion[] {
  const result: CalendarVersion[] = [];
  for (const version of sortedVersions(versions)) {
    const previous = result[result.length - 1];
    if (previous !== undefined && previous.anchorDate === version.anchorDate) result[result.length - 1] = { ...version, effectiveFrom: previous.effectiveFrom };
    else result.push(version);
  }
  // Nouveau début enregistré après le démarrage (effet le lendemain pour les séances) : structure modifiée dès le jour de la modification.
  return result.map((version, index) => (index === 0 ? version : { ...version, effectiveFrom: fromDayNumber(dayNumber(version.effectiveFrom) - 1) }));
}

/**
 * Structure du programme (plan, phases, mutations des phases) ; les séances suivent `computeProgramCalendar(versions)`.
 * Repos insérés modifiés après le début (Hermann, 13/12/2026, « traite le ») : la structure pose les nouveaux repos depuis l'ancrage,
 * mais la fin reste celle des séances — la durée compte les jours actifs réellement passés (R2). La durée de la structure est donc
 * recalculée pour finir à la fin des séances. [Fin comptée sur les seuls repos de la structure, qui pouvait différer — remplacé.]
 */
export function computeProgramStructure(versions: readonly CalendarVersion[]): ProgramCalendar {
  const collapsed = structureVersions(versions);
  const last = collapsed[collapsed.length - 1]!;
  if (collapsed.length < versions.length && last.setting.restMode === "INSERTED") {
    const end = computeProgramCalendar(versions).end;
    const prescribedDays = prescribedDaysForEnd(last.setting, last.anchorDate, end);
    if (prescribedDays > 0 && prescribedDays !== last.setting.prescribedDays) collapsed[collapsed.length - 1] = { ...last, setting: { ...last.setting, prescribedDays } };
  }
  return computeProgramCalendar(collapsed);
}

/** Le programme a commencé : son premier jour est passé ou aujourd'hui. */
export function isProgramStarted(versions: readonly CalendarVersion[], today: LocalDate): boolean {
  return sortedVersions(versions)[0]!.anchorDate <= today;
}

/**
 * Nouvelle version (T1). Avant le démarrage, la version unique est remplacée (pas de passé à protéger). Après, elle prend effet
 * demain pour les séances (P8) : les séances des jours protégés (passés et aujourd'hui) gardent leur classement ; une version déjà
 * prévue pour demain ou après est remplacée. La structure, elle, s'applique immédiatement (`computeProgramStructure`, 13/12/2026).
 */
export function withNewVersion(versions: readonly CalendarVersion[], setting: CalendarSetting, anchorDate: LocalDate, today: LocalDate): CalendarVersion[] {
  if (versions.length === 0 || !isProgramStarted(versions, today)) return [{ effectiveFrom: anchorDate, anchorDate, setting }];
  const tomorrow = fromDayNumber(dayNumber(today) + 1);
  return [...sortedVersions(versions).filter((version) => version.effectiveFrom < tomorrow), { effectiveFrom: tomorrow, anchorDate, setting }];
}

/**
 * Durée prescrite pour une fin donnée, depuis un ancrage : intégré, jours du calendrier ; inséré, jours actifs jusqu'à cette fin.
 */
export function prescribedDaysForEnd(setting: CalendarSetting, anchorDate: LocalDate, endDate: LocalDate): number {
  const anchor = dayNumber(anchorDate);
  const end = dayNumber(endDate);
  if (setting.restMode === "INTEGRATED") return end - anchor + 1;
  let active = 0;
  for (let day = anchor; day <= end; day += 1) if (!isRestDay(setting, anchor, day)) active += 1;
  return active;
}

/**
 * D-690 : repos d'un nouveau début. Les repos restent calés sur F (date conservée, posée depuis l'ancien début si elle n'avait pas été
 * choisie) ; si le nouveau début tombe après F, la série garde son rythme et F devient le premier repos de la série qui commence au
 * plus tôt au nouveau début. La date du dernier repos ne bouge jamais.
 */
export function restForNewStart(rest: RestSetting, previousStart: LocalDate, newStart: LocalDate): RestSetting {
  // Rythme de période (RP-2) : les repos suivent les périodes, donc le début ; rien à recaler.
  if (restRhythm(rest) !== "CUSTOM") return rest;
  const first = rest.firstDate === undefined ? dayNumber(defaultFirstRest(rest, previousStart)) : dayNumber(rest.firstDate);
  const start = dayNumber(newStart);
  const shifted = first >= start ? first : first + Math.ceil((start - first) / rest.cadenceDays) * rest.cadenceDays;
  return { ...rest, firstDate: fromDayNumber(shifted) };
}

/**
 * D-673 (Hermann, 11/12/2026) : nouveau début. Fin fixe : la durée est la variable, la fin ne bouge pas (le début ne change
 * jamais automatiquement : c'est l'utilisateur qui le change ici). Sans fin fixe : la durée est conservée et la fin suit. D-690 : les
 * repos ne suivent pas le début (`restForNewStart`) ; `previousStart` absent : repos inchangés (réglage déjà calé sur F).
 */
export function settingForNewStart(setting: CalendarSetting, newStart: LocalDate, currentEnd: LocalDate, endFixed: boolean, previousStart?: LocalDate): CalendarSetting {
  const rest = setting.rest === null || previousStart === undefined ? setting.rest : restForNewStart(setting.rest, previousStart, newStart);
  const moved = rest === setting.rest ? setting : { ...setting, rest };
  if (!endFixed) return moved;
  return { ...moved, prescribedDays: prescribedDaysForEnd(moved, newStart, currentEnd) };
}

/** Nouvelle fin choisie : la durée est recalculée depuis l'ancrage (fin fixe ou non, D-673). */
export function settingForNewEnd(setting: CalendarSetting, anchorDate: LocalDate, newEnd: LocalDate): CalendarSetting {
  return { ...setting, prescribedDays: prescribedDaysForEnd(setting, anchorDate, newEnd) };
}

/**
 * Jours de repos d'un programme par mode, pour le moteur d'occurrences (T2) : chaque jour classé par la version de son jour.
 */
export function programRestDays(calendar: ProgramCalendar): { readonly integrated: readonly LocalDate[]; readonly inserted: readonly LocalDate[] } {
  const integrated: LocalDate[] = [];
  const inserted: LocalDate[] = [];
  for (const day of calendar.days) {
    if (day.restMode === "INTEGRATED") integrated.push(day.date);
    else if (day.restMode === "INSERTED") inserted.push(day.date);
  }
  return { integrated, inserted };
}
