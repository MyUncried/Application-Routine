import { withFallback } from "./programMilestones";
import { dayNumber, fromDayNumber, isoWeekdayOf } from "@/domain/planning/dayNumber";
import type { LocalDate } from "@/domain/planning/Routine";

import { hasInsertedRest, phasesDriveDuration, restRhythm, type LegacyRestInput, type CalendarSetting, type CalendarVersion, type RestMode, type RestSetting } from "./ProgramStructure";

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
 * - Phases (§ 3) : durée = périodes × longueur + ajustements ; D-703 (Hermann, 15/12/2026), « Semaine partielle » : en hebdomadaire, la semaine partielle
 *   du début compte comme une semaine de la première phase [fraction initiale ajoutée à la première phase (P4) — remplacé] ; la dernière
 *   phase s'étend jusqu'à E (P3), qui vaut la somme des phases (« Les phases font la durée »). Intégré : un repos à la frontière appartient à la phase qui commence et la consomme.
 *   Inséré : il se place entre les deux phases, sans phase ; un repos au milieu d'une phase lui reste attribué sans la consommer.
 *   [Attribution d'un repos inséré au milieu d'une phase : interprétation technique — la reprise de la même phase n'est pas une
 *   transition (D-668).]
 */

export type CalendarDay = {
  readonly date: LocalDate;
  readonly rest: boolean;
  /** Mode du repos de ce jour (version du jour) ; `null` pour un jour actif. */
  readonly restMode: RestMode | null;
  /** D-702 : repos de ce jour (identité dans la liste du réglage) ; `null` pour un jour actif. */
  readonly restId: string | null;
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
  /**
   * D-702 : jours de chaque repos du réglage (identité → dates, dans l'ordre), y compris ceux qu'un autre repos couvre déjà ; un repos
   * sans jour dans le programme est absent. Contrôle des recoupements (`restConflicts`).
   */
  readonly restDays: ReadonlyMap<string, readonly LocalDate[]>;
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
  /** D-702 : unités (jours qui ne sont pas des repos insérés) depuis l'ancrage ; état de chaque repos. */
  units: number;
  rests: Map<string, RestState>;
  /** D-702 : jours de chaque repos, y compris ceux qu'un autre repos couvre déjà (contrôle des recoupements). */
  restDays: Map<string, LocalDate[]>;
};

type PlannedPhase = { readonly id: string; readonly duration: number };

function emptyWalk(startDay: number): Walk {
  return { active: 0, consumed: new Map(), lastActivePhase: null, startDay, units: 0, rests: new Map(), restDays: new Map() };
}

/** Phase d'un jour actif à ce point de la marche (avant consommation). */
function candidatePhase(phases: readonly PlannedPhase[], walk: Walk): PlannedPhase | undefined {
  return phases.find((phase) => (walk.consumed.get(phase.id) ?? 0) < phase.duration) ?? phases[phases.length - 1];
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
 * D-702 (Hermann, 15/12/2026 : « autoriser de définir plusieurs repos pour un programme ») : jours de repos = union des repos de la
 * liste, chacun avec son placement. Une seule marche, jour par jour ; état propre à chaque repos.
 *
 * - « Jours de durée » (unités) : jours qui ne sont pas des repos insérés. Les repos calés sur les périodes (début ou fin de période,
 *   RP-2) se placent sur ces unités, comptées depuis B (le début du programme en personnalisée, le lundi de sa semaine en
 *   hebdomadaire, CP-1) : un repos inséré décale la suite du programme, repos périodiques suivants compris (D-702). Avec un seul repos,
 *   mêmes jours qu'avant D-702 (§ 2, RP-2).
 * - Repos personnalisé (D-690) : série calée sur la date du premier repos F, en jours du calendrier ; un repos unique (« Une fois ») :
 *   `durationDays` jours depuis sa date.
 * - Échéances (D-698) : premier repos « Début du programme » ou « Début de <phase> » (personnalisé), dernier repos « Fin de <phase> »
 *   (la série s'arrête au premier repos qui commencerait après la phase ; un repos commencé se termine). Phase supprimée : repli.
 * - Un jour couvert par deux repos (cas refusé à la saisie, D-702 « pas de recoupement ») reste un seul jour de repos ; un placement
 *   inséré l'emporte.
 */
type RestState = {
  /** Repos inséré calé sur les périodes : jours restant à poser, unité où il a été posé. */
  pending: number;
  insertedAt: number | null;
  /** Premier jour de la série résolu par une échéance (personnalisé). */
  firstDay: number | null;
  /** Jour d'arrêt de la série (« Fin de <phase> »). */
  stopAt: number | null;
  /** Rythme de période avec premier repos (16/12/2026) : unité où commence le premier créneau de la série. */
  firstUnit: number | null;
};

function freshState(): RestState {
  return { pending: 0, insertedAt: null, firstDay: null, stopAt: null, firstUnit: null };
}

/** Contexte d'un jour : unités déjà passées depuis l'ancrage, phase candidate (`null` : échéances de phase ignorées, calcul sans phases). */
type RestContext = {
  readonly units: number;
  readonly startDay: number;
  readonly candidateIndex: number | null;
  readonly states: Map<string, RestState>;
};

function stateOf(states: Map<string, RestState>, id: string): RestState {
  let state = states.get(id);
  if (state === undefined) {
    state = freshState();
    states.set(id, state);
  }
  return state;
}

/** Décalage des unités en hebdomadaire : jours de la semaine du début qui le précèdent (première semaine partielle, CP-1). */
function unitOffset(setting: CalendarSetting, anchor: number): number {
  return setting.periodMode === "CALENDAR" ? isoWeekdayOf(anchor) - 1 : 0;
}

/** Une occurrence qui commence `start` est-elle permise (date ou échéance du dernier repos) ? Met à jour l'arrêt de la série. */
function occurrenceAllowed(setting: CalendarSetting, rest: RestSetting, state: RestState, start: number, day: number, context: RestContext): boolean {
  const last = rest.lastMilestone !== undefined ? withFallback(rest.lastMilestone, setting.phases) : null;
  if (last === null) return rest.lastDate === undefined || start <= dayNumber(rest.lastDate);
  if (last.kind === "PHASE_END" && context.candidateIndex !== null && state.stopAt === null && start === day) {
    const lastIndex = setting.phases.findIndex((phase) => phase.id === last.phaseId);
    if (context.candidateIndex > lastIndex) state.stopAt = day;
  }
  return state.stopAt === null || start < state.stopAt;
}

/** Repos personnalisé (D-690, D-698) : le jour en fait-il partie ? */
function customRestDay(setting: CalendarSetting, rest: RestSetting, anchor: number, day: number, context: RestContext): boolean {
  const state = stateOf(context.states, rest.id);
  let first = firstRestDay(rest, anchor);
  const milestone = rest.firstMilestone !== undefined ? withFallback(rest.firstMilestone, setting.phases) : null;
  if (milestone !== null && (context.candidateIndex !== null || milestone.kind === "PROGRAM_START")) {
    if (state.firstDay === null) {
      if (milestone.kind === "PROGRAM_START") state.firstDay = context.startDay;
      else if (milestone.kind === "PHASE_START" && context.candidateIndex !== null && context.candidateIndex >= setting.phases.findIndex((phase) => phase.id === milestone.phaseId))
        state.firstDay = day;
    }
    if (state.firstDay === null) return false;
    first = state.firstDay;
  }
  const offset = day - first;
  if (offset < 0 || offset % rest.cadenceDays >= rest.durationDays) return false;
  return occurrenceAllowed(setting, rest, state, day - (offset % rest.cadenceDays), day, context);
}

/**
 * Premier repos d'un rythme de période (recette du 16/12/2026) : `"NONE"` sans premier repos (calcul RP-2 inchangé) ; `"WAIT"`
 * échéance pas encore atteinte ; sinon le jour à partir duquel le premier créneau peut commencer. Échéance de phase dans un calcul sans
 * phases : ignorée, comme en personnalisé.
 */
function periodFirstBound(setting: CalendarSetting, rest: RestSetting, state: RestState, day: number, context: RestContext): number | "NONE" | "WAIT" {
  const milestone = rest.periodFirstMilestone !== undefined ? withFallback(rest.periodFirstMilestone, setting.phases) : null;
  if (milestone !== null && (context.candidateIndex !== null || milestone.kind === "PROGRAM_START")) {
    if (state.firstDay === null) {
      if (milestone.kind === "PROGRAM_START") state.firstDay = context.startDay;
      else if (milestone.kind === "PHASE_START" && context.candidateIndex !== null && context.candidateIndex >= setting.phases.findIndex((phase) => phase.id === milestone.phaseId))
        state.firstDay = day;
    }
    return state.firstDay ?? "WAIT";
  }
  return rest.periodFirstDate === undefined ? "NONE" : dayNumber(rest.periodFirstDate);
}

/**
 * Option A du 16/12/2026 : unité du premier créneau d'un rythme de période, à partir de l'unité `units` (premier jour atteint au plus
 * tôt au premier repos) — le premier créneau de chaque période qui commence à cette unité ou après ; « Toutes les N » compte ensuite
 * depuis ce créneau. `slot` : position du créneau dans la période (0 au début ; p − r pour un repos intégré de fin de période).
 */
function firstSlotUnit(units: number, periodDays: number, slot: number): number {
  const position = ((units % periodDays) + periodDays) % periodDays;
  return units + ((slot % periodDays) - position + periodDays) % periodDays;
}

/** Repos intégré calé sur les périodes (RP-2) : r derniers (fin) ou premiers (début) jours de chaque N-ième période, en unités. */
function integratedPeriodRestDay(setting: CalendarSetting, rest: RestSetting, anchor: number, day: number, context: RestContext): boolean {
  const state = stateOf(context.states, rest.id);
  const bound = periodFirstBound(setting, rest, state, day, context);
  if (bound !== "NONE") {
    if (bound === "WAIT") return false;
    const units = context.units + unitOffset(setting, anchor);
    if (state.firstUnit === null && day >= bound)
      state.firstUnit = firstSlotUnit(units, setting.periodDays, restRhythm(rest) === "PERIOD_END" ? setting.periodDays - rest.durationDays : 0);
    if (state.firstUnit === null || units < state.firstUnit) return false;
    const offset = (units - state.firstUnit) % ((rest.everyPeriods ?? 1) * setting.periodDays);
    if (offset >= rest.durationDays) return false;
    return occurrenceAllowed(setting, rest, state, day - offset, day, context);
  }
  const span = (rest.everyPeriods ?? 1) * setting.periodDays;
  const position = (context.units + unitOffset(setting, anchor)) % span;
  const from = restRhythm(rest) === "PERIOD_END" ? span - rest.durationDays : span - setting.periodDays;
  if (position < from || position >= from + rest.durationDays) return false;
  return occurrenceAllowed(setting, rest, state, day - (position - from), day, context);
}

/**
 * Repos du jour (D-702), ou `null`. Les repos insérés calés sur les périodes se posent au début du jour où la période se termine
 * (fin) ou commence (début) ; ils occupent les jours suivants sans unité.
 */
function restOfDay(setting: CalendarSetting, anchor: number, day: number, context: RestContext, record?: (rest: RestSetting) => void): RestSetting | null {
  const rests = setting.rests;
  if (rests.length === 0) return null;
  const units = context.units + unitOffset(setting, anchor);
  const hits: RestSetting[] = [];
  // 1. Repos inséré calé sur les périodes, déjà commencé.
  for (const rest of rests) {
    if (rest.once === true || rest.mode !== "INSERTED" || restRhythm(rest) === "CUSTOM") continue;
    const state = stateOf(context.states, rest.id);
    if (state.pending > 0) {
      state.pending -= 1;
      hits.push(rest);
    }
  }
  // 2. Repos inséré calé sur les périodes, qui commence aujourd'hui (aucun après le dernier jour actif : la marche s'arrête avant).
  if (hits.length === 0)
    for (const rest of rests) {
      if (rest.once === true || rest.mode !== "INSERTED" || restRhythm(rest) === "CUSTOM") continue;
      const state = stateOf(context.states, rest.id);
      const span = (rest.everyPeriods ?? 1) * setting.periodDays;
      const bound = periodFirstBound(setting, rest, state, day, context);
      let due: boolean;
      if (bound === "NONE") due = restRhythm(rest) === "PERIOD_END" ? units > 0 && units % span === 0 : units % span === span - setting.periodDays;
      else if (bound === "WAIT") due = false;
      else {
        // Premier repos (16/12/2026, option A) : premier début (ou première fin) de période à partir du premier repos, puis toutes les N.
        if (state.firstUnit === null && day >= bound) {
          const slot = firstSlotUnit(units, setting.periodDays, 0);
          state.firstUnit = restRhythm(rest) === "PERIOD_END" && slot === 0 ? setting.periodDays : slot;
        }
        due = state.firstUnit !== null && units >= state.firstUnit && (units - state.firstUnit) % span === 0;
      }
      if (!due || state.insertedAt === units) continue;
      state.insertedAt = units;
      if (!occurrenceAllowed(setting, rest, state, day, day, context)) continue;
      state.pending = rest.durationDays - 1;
      hits.push(rest);
      break;
    }
  const insertedPeriod = hits.length > 0;
  // 3. Repos en jours du calendrier (personnalisé, unique) ; repos intégrés calés sur les périodes (sur un jour qui est une unité).
  for (const rest of rests) {
    let hit = false;
    if (rest.once === true) {
      const first = rest.firstDate === undefined ? Number.NaN : dayNumber(rest.firstDate);
      hit = day >= first && day < first + rest.durationDays;
    } else if (restRhythm(rest) === "CUSTOM") hit = customRestDay(setting, rest, anchor, day, context);
    else if (rest.mode === "INTEGRATED" && !insertedPeriod) hit = integratedPeriodRestDay(setting, rest, anchor, day, context);
    if (hit) hits.push(rest);
  }
  if (record !== undefined) for (const rest of hits) record(rest);
  // Un placement inséré l'emporte ; sinon le premier repos de la liste.
  return hits.find((rest) => rest.mode === "INSERTED") ?? hits[0] ?? null;
}

/** Jours de repos d'un réglage sans phases (échéances de phase ignorées) : fraction initiale, durée pour une fin (§ 1). */
function restWalkWithoutPhases(setting: CalendarSetting, anchor: number, until: number, visit: (day: number, rest: RestSetting | null) => void): void {
  const states = new Map<string, RestState>();
  let units = 0;
  for (let day = anchor; day <= until; day += 1) {
    const rest = restOfDay(setting, anchor, day, { units, startDay: anchor, candidateIndex: null, states });
    visit(day, rest);
    if (rest === null || rest.mode !== "INSERTED") units += 1;
  }
}

/** D-702 : unités (jours hors repos insérés) d'un réglage depuis l'ancrage, avant `day` (calcul sans phases) — découpage du plan. */
export function unitsBefore(setting: CalendarSetting, anchorDate: LocalDate, day: LocalDate): number {
  let units = 0;
  const anchor = dayNumber(anchorDate);
  if (dayNumber(day) <= anchor) return 0;
  restWalkWithoutPhases(setting, anchor, dayNumber(day) - 1, (_day, rest) => {
    if (rest === null || rest.mode !== "INSERTED") units += 1;
  });
  return units;
}

/** Le jour est-il un repos du réglage (calcul sans phases) ? Tests. */
export function isRestDay(setting: CalendarSetting, anchor: number, day: number): boolean {
  let result = false;
  restWalkWithoutPhases(setting, anchor, day, (current, rest) => {
    if (current === day) result = rest !== null;
  });
  return result;
}

/**
 * P4 : fraction initiale calendaire — jours de la première semaine partielle, en unités de consommation (jours du calendrier en
 * intégré, jours actifs en inséré), rattachés à la première phase.
 */
function initialFraction(setting: CalendarSetting, anchor: number): number {
  if (setting.periodMode !== "CALENDAR") return 0;
  const weekday = isoWeekdayOf(anchor);
  if (weekday === 1) return 0;
  if (!hasInsertedRest(setting)) return 8 - weekday;
  let count = 0;
  restWalkWithoutPhases(setting, anchor, anchor + (7 - weekday), (_day, rest) => {
    if (rest === null || rest.mode !== "INSERTED") count += 1;
  });
  return count;
}

/**
 * D-703 (Hermann, 15/12/2026) (« Semaine partielle ») : unités de la première semaine qui manquent au début du programme (jours de la semaine du début qui le
 * précèdent, hors repos insérés) ; 0 en personnalisée ou un lundi. La première période de la première phase est cette semaine partielle.
 */
export function partialWeekGap(setting: CalendarSetting, anchorDate: LocalDate): number {
  if (setting.periodMode !== "CALENDAR") return 0;
  const anchor = dayNumber(anchorDate);
  return isoWeekdayOf(anchor) === 1 ? 0 : 7 - initialFraction(setting, anchor);
}

/** Durée de chaque phase en unités de consommation (jours du calendrier, hors repos insérés), première semaine partielle comprise. */
export function phaseUnits(setting: CalendarSetting, anchorDate: LocalDate): number[] {
  const gap = partialWeekGap(setting, anchorDate);
  return setting.phases.map((phase, index) => phase.periods * setting.periodDays + phase.adjustDays - (index === 0 ? gap : 0));
}

/** D-703 (Hermann, 15/12/2026) : « La durée du programme est la somme des durées des phases ». */
export function phasesTotal(setting: CalendarSetting, anchorDate: LocalDate): number {
  return phaseUnits(setting, anchorDate).reduce((total, units) => total + units, 0);
}

/**
 * Phase `index` réglée pour que la durée du programme vaille `target` (fin fixe, nouvelle durée saisie) : périodes entières vers le haut,
 * reste en ajustement (négatif). `null` si la phase tomberait sous un jour.
 */
export function phaseAbsorbing(setting: CalendarSetting, anchorDate: LocalDate, index: number, target: number): CalendarSetting | null {
  const units = phaseUnits(setting, anchorDate);
  const own = units[index];
  if (own === undefined) return null;
  const wanted = own + target - units.reduce((total, value) => total + value, 0);
  if (wanted < 1) return null;
  const gap = index === 0 ? partialWeekGap(setting, anchorDate) : 0;
  const periods = Math.max(1, Math.ceil((wanted + gap) / setting.periodDays));
  const phases = setting.phases.map((phase, position) => (position === index ? { ...phase, periods, adjustDays: wanted + gap - periods * setting.periodDays } : phase));
  return { ...setting, phases, prescribedDays: target };
}

/**
 * D-703 (Hermann, 15/12/2026) : réglage équilibré. Phases affichées : la durée est leur somme. Sans phases (phase unique masquée) : la durée saisie est gardée
 * et la phase unique la couvre exactement.
 */
export function balancedSetting(setting: CalendarSetting, anchorDate: LocalDate): CalendarSetting {
  if (phasesDriveDuration(setting)) {
    const total = phasesTotal(setting, anchorDate);
    return total === setting.prescribedDays ? setting : { ...setting, prescribedDays: total };
  }
  return phaseAbsorbing(setting, anchorDate, 0, setting.prescribedDays) ?? setting;
}

/**
 * D-703 (Hermann, 15/12/2026) : nouvelle durée « Pendant » avec une seule phase. Phase masquée : durée exacte (« comme aujourd'hui »). Phase affichée : la
 * phase règle la durée, en périodes entières (la fin d'un programme hebdomadaire tombe un dimanche).
 */
export function settingForDuration(setting: CalendarSetting, anchorDate: LocalDate, prescribedDays: number): CalendarSetting {
  const exact = phaseAbsorbing(setting, anchorDate, setting.phases.length - 1, prescribedDays) ?? setting;
  if (setting.phasesHidden === true || setting.phases.length !== 1) return exact;
  const sole = exact.phases[0]!;
  return balancedSetting({ ...exact, phases: [{ ...sole, adjustDays: 0 }] }, anchorDate);
}

/** Durées prévues des phases (unités de consommation) ; la dernière, illimitée, s'étend jusqu'à E (P3). */
function plannedPhases(version: CalendarVersion, extendLast: boolean): PlannedPhase[] {
  const setting = version.setting;
  const units = phaseUnits(setting, version.anchorDate);
  return setting.phases.map((phase, index) => ({ id: phase.id, duration: extendLast && index === setting.phases.length - 1 ? Number.POSITIVE_INFINITY : units[index]! }));
}

/** Un pas de la marche ; `null` : le programme est terminé avant ce jour. */
function stepDay(version: CalendarVersion, phases: readonly PlannedPhase[], day: number, walk: Walk): CalendarDay | null {
  const setting = version.setting;
  const anchor = dayNumber(version.anchorDate);
  // Intégré seulement : E = ancrage + L − 1 ; avec un repos inséré : E est la L-ième unité (D-702 : les repos intégrés consomment).
  if (hasInsertedRest(setting) ? walk.units >= setting.prescribedDays : day > anchor + setting.prescribedDays - 1) return null;
  const candidate = candidatePhase(phases, walk);
  const candidateIndex = candidate === undefined ? -1 : setting.phases.findIndex((phase) => phase.id === candidate.id);
  const restOfThisDay = restOfDay(setting, anchor, day, { units: walk.units, startDay: walk.startDay, candidateIndex, states: walk.rests }, (rest) => {
    const list = walk.restDays.get(rest.id);
    if (list === undefined) walk.restDays.set(rest.id, [fromDayNumber(day)]);
    else list.push(fromDayNumber(day));
  });
  const rest = restOfThisDay !== null;
  const inserted = restOfThisDay?.mode === "INSERTED";
  let phaseId: string | null = null;
  if (phases.length > 0) {
    if (inserted) {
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
  if (!inserted) walk.units += 1;
  return { date: fromDayNumber(day), rest, restMode: restOfThisDay?.mode ?? null, restId: restOfThisDay?.id ?? null, phaseId };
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
        walk = { ...virtualWalk(next, dayNumber(next.effectiveFrom)), startDay: dayNumber(next.anchorDate), restDays: walk.restDays };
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
    restDays: keptRestDays(walk.restDays, days),
  };
}

/** Jours de repos relevés pendant la marche, limités aux jours retenus du programme (un nouvel ancrage écarte des jours). */
function keptRestDays(recorded: ReadonlyMap<string, readonly LocalDate[]>, days: readonly CalendarDay[]): ReadonlyMap<string, readonly LocalDate[]> {
  const kept = new Set(days.map((item) => item.date));
  const result = new Map<string, readonly LocalDate[]>();
  for (const [id, list] of recorded) {
    const shown = [...new Set(list)].filter((date) => kept.has(date));
    if (shown.length > 0) result.set(id, shown);
  }
  return result;
}

/**
 * D-702 (Hermann, 15/12/2026 : « contrôle des dates et périodes pour qu'il n'y ait pas de recoupement de repos périodiques ; un repos
 * unique peut être positionné n'importe où (dans une période qui a déjà des repos) sauf sur un autre repos ») : repos en conflit.
 * Deux repos périodiques dont les plages (premier → dernier jour) se chevauchent ; un repos unique dont un jour est un jour d'un autre
 * repos. Rend les identités en conflit.
 */
export function restConflicts(setting: CalendarSetting, calendar: Pick<ProgramCalendar, "restDays">): ReadonlySet<string> {
  const conflicts = new Set<string>();
  const range = (id: string) => {
    const list = calendar.restDays.get(id);
    return list === undefined || list.length === 0 ? null : { first: list[0]!, last: list[list.length - 1]! };
  };
  const periodic = setting.rests.filter((rest) => rest.once !== true);
  for (let i = 0; i < periodic.length; i += 1)
    for (let j = i + 1; j < periodic.length; j += 1) {
      const a = range(periodic[i]!.id);
      const b = range(periodic[j]!.id);
      if (a !== null && b !== null && a.first <= b.last && b.first <= a.last) {
        conflicts.add(periodic[i]!.id);
        conflicts.add(periodic[j]!.id);
      }
    }
  for (const rest of setting.rests.filter((item) => item.once === true)) {
    const own = new Set(calendar.restDays.get(rest.id) ?? []);
    for (const other of setting.rests)
      if (other.id !== rest.id && (calendar.restDays.get(other.id) ?? []).some((date) => own.has(date))) {
        conflicts.add(rest.id);
        conflicts.add(other.id);
      }
  }
  return conflicts;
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
  if (collapsed.length < versions.length && hasInsertedRest(last.setting)) {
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
  if (!hasInsertedRest(setting)) return end - anchor + 1;
  let units = 0;
  restWalkWithoutPhases(setting, anchor, end, (_day, rest) => {
    if (rest === null || rest.mode !== "INSERTED") units += 1;
  });
  return units;
}

/**
 * D-690 : repos d'un nouveau début. Les repos restent calés sur F (date conservée, posée depuis l'ancien début si elle n'avait pas été
 * choisie) ; si le nouveau début tombe après F, la série garde son rythme et F devient le premier repos de la série qui commence au
 * plus tôt au nouveau début. La date du dernier repos ne bouge jamais.
 */
export function restForNewStart<T extends LegacyRestInput>(rest: T, previousStart: LocalDate, newStart: LocalDate): T {
  // Rythme de période (RP-2) : les repos suivent les périodes, donc le début ; rien à recaler.
  if (restRhythm(rest) !== "CUSTOM" || rest.once === true) return rest;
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
  const rests = previousStart === undefined ? setting.rests : setting.rests.map((rest) => restForNewStart(rest, previousStart, newStart));
  const moved = rests.every((rest, index) => rest === setting.rests[index]) ? setting : { ...setting, rests };
  // D-703 : phases affichées sans fin fixe — les phases font la durée ; seule la semaine partielle du début change avec le nouveau début.
  if (!endFixed) {
    if (!phasesDriveDuration(moved) || previousStart === undefined) return moved;
    const shift = partialWeekGap(moved, newStart) - partialWeekGap(setting, previousStart);
    return shift === 0 ? moved : { ...moved, prescribedDays: moved.prescribedDays - shift };
  }
  const prescribedDays = prescribedDaysForEnd(moved, newStart, currentEnd);
  // D-703, fin fixe : la première phase absorbe l'écart [interprétation : le début ne touche que la phase qui commence].
  if (phasesDriveDuration(moved)) return phaseAbsorbing(moved, newStart, 0, prescribedDays) ?? balancedSetting(moved, newStart);
  return balancedSetting({ ...moved, prescribedDays }, newStart);
}

/**
 * Nouvelle fin choisie : la durée est recalculée depuis l'ancrage (fin fixe ou non, D-673). D-703 : phases affichées, la dernière phase
 * absorbe l'écart (copie D-696 : durée d'origine gardée) ; phase unique masquée, elle couvre la durée.
 */
export function settingForNewEnd(setting: CalendarSetting, anchorDate: LocalDate, newEnd: LocalDate): CalendarSetting {
  const prescribedDays = prescribedDaysForEnd(setting, anchorDate, newEnd);
  if (phasesDriveDuration(setting)) return phaseAbsorbing(setting, anchorDate, setting.phases.length - 1, prescribedDays) ?? { ...setting, prescribedDays };
  return balancedSetting({ ...setting, prescribedDays }, anchorDate);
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
