import { dayNumber, fromDayNumber } from "./dayNumber";
import type { LevelRepetition } from "./levelPlanning";
import type { LocalDate, Weekday } from "./Routine";

/**
 * Paliers d'une routine — lot 5 des programmes, étape 5A (14/12/2026 ; plan directeur PR #475, lot 5 ; plan détaillé
 * `_bmad-output/programmes-lot-5/plan-detaille-lot-5.md` § 2 et § 3 ; réconciliation des paliers § 2 ; D-629, D-668, D-669 A04 A09
 * A10, D-671 A-P2, D-674 ; Q5-3 et Q5-6, Hermann). Fonctions pures, sans écriture.
 *
 * - Une routine rattachée a zéro palier ou une suite ordonnée ; un seul est actif (§ 2.1). Identifiant stable par palier (§ 2.2).
 * - Nature de passage unique pour la routine, datée (A-P2) : Manuel, Après une durée (jours ou semaines), Après N séances, À la
 *   transition de phase (§ 2.7). La valeur de passage est portée par chaque palier.
 * - Repos : une durée s'écoule pendant un repos intégré et est suspendue pendant un repos inséré ; un passage qui échoit pendant un
 *   repos prend effet au premier jour actif (A04) ; un seul passage à la reprise, le suivant compte depuis la reprise (Q5-3 A).
 * - Dernier palier : aucun passage (D-668).
 * - D-708 (Hermann, 18/12/2026 : « référence exécutée par défaut ; critère : ce qui déclenche ce palier ») : la valeur de passage d'un
 *   palier est son déclenchement — séances exécutées ou temps passé dans le palier précédent (la référence pour P1). La référence
 *   s'exécute jusqu'au déclenchement de P1 ; P1 à 0 : dès le début. [Valeur de passage = durée du palier qui la porte (D-705) —
 *   remplacé.]
 */

export type LevelNature = "MANUAL" | "DURATION" | "SESSIONS" | "PHASE_TRANSITION";
export type LevelPassUnit = "DAY" | "WEEK" | "SESSION";

export type RoutineLevel = {
  /** Identifiant stable (§ 2.2). */
  readonly id: string;
  readonly routineId: string;
  /** Rang, à partir de 1 ; numéro affiché « Palier N ». */
  readonly position: number;
  /** Nom facultatif (§ 2.1). */
  readonly name: string | null;
  /**
   * Valeur de passage (« Déclenchement », D-708) : séances exécutées ou temps passé dans le palier précédent (la référence pour P1),
   * 0 pour P1 dès le début ; `null` pour Manuel et Par phase (phase de départ : `startPhaseId`). [« Durée du palier » (D-705) —
   * remplacé par D-708.] [Par phase : nombre de phases du palier sans unité (`phaseCountOf`) — remplacé par D-705.]
   */
  readonly passValue: number | null;
  readonly passUnit: LevelPassUnit | null;
  /**
   * Par phase (D-705, Hermann, 17/12/2026 : « chaque palier choisit sa phase conformément à leur progression » ; « P1 est réglable ») :
   * phase au début de laquelle le palier commence ; `null` : aucune phase disponible (« Non atteint ») ; absent : hors Par phase.
   */
  readonly startPhaseId?: string | null;
  /**
   * D-713 (Hermann, 21/12/2026) : répétition propre du palier (« Toutes les N jours / semaines ») ; absente ou `null` : celle de la
   * routine (Réf.).
   */
  readonly repetition?: LevelRepetition | null;
  /** D-713 : jours propres du palier (pastilles L M M J V S D) ; absents ou `null` : ceux de la routine (Réf.). */
  readonly weekdays?: readonly Weekday[] | null;
};

/** Nature de passage en vigueur à partir de `effectiveFrom` (A-P2 ; Q5-6 A : le jour de l'enregistrement). */
export type LevelNatureChange = { readonly effectiveFrom: LocalDate; readonly nature: LevelNature };

export type LevelPassageOrigin = "START" | "RULE" | "MANUAL";

/** Activation d'un palier : premier palier (`START`), passage par la règle (`RULE`) ou par l'action du Journal (`MANUAL`). */
export type LevelPassage = {
  readonly levelId: string;
  /** Date d'effet : le jour où le palier devient actif. */
  readonly effectiveOn: LocalDate;
  readonly origin: LevelPassageOrigin;
};

/** Jour du calendrier du programme, réduit à ce que la dérivation lit (T1). */
export type LevelCalendarDay = {
  readonly rest: boolean;
  readonly restMode: "INTEGRATED" | "INSERTED" | null;
  readonly phaseId: string | null;
};

/** Créneau complété de la routine, avec le palier appliqué à son exécution (A09). */
export type LevelCompletion = { readonly date: LocalDate; readonly levelId: string | null };

export type LevelDerivationInput = {
  readonly levels: readonly RoutineLevel[];
  readonly natures: readonly LevelNatureChange[];
  /** Passages enregistrés, dans l'ordre (le premier : `START`). */
  readonly passages: readonly LevelPassage[];
  /** Jour du calendrier du programme ; `undefined` hors du programme ou sans programme (jour actif, sans phase). */
  readonly dayOf: (date: LocalDate) => LevelCalendarDay | undefined;
  /** Dernier jour de la dérivation possible (fin du programme ou de la routine) ; `null` : aucune borne. */
  readonly lastDay: LocalDate | null;
  /** Phases existantes (À la transition de phase devient Manuel sans phase ou détachée, A10). */
  readonly hasPhases: boolean;
  readonly completions: readonly LevelCompletion[];
  readonly today: LocalDate;
  /**
   * D-708 : début de la référence quand aucun passage n'est encore enregistré (P1 déclenché après N séances ou une durée) ; la
   * dérivation part de la référence et déclenche P1 selon sa valeur. Absent ou `null` : aucune référence en cours.
   */
  readonly referenceStart?: LocalDate | null;
  /**
   * Recette du 18/12/2026, point 147 (« le palier est sans cesse repoussé, la référence est la seule séance exécutée ») : premier jour
   * dont les séances complétées comptent pour la référence, le jour d'enregistrement des paliers. Une séance faite en avance, avant le
   * début de la routine, compte. Absent : `referenceStart`. [Séances comptées depuis `referenceStart` seulement — remplacé.]
   */
  readonly referenceCountFrom?: LocalDate | null;
  /**
   * D-719 (registre ch. 07, 26/12/2026 ; Hermann : « le principe est une répétition des critères à chaque cycle […] en conservant les
   * critères tels qu'ils sont ») : routine d'un programme en cycles dont les paliers forment un schéma par cycle — paliers d'un même cycle
   * regroupés par leur charge (`startPhaseId`). Le premier palier de chaque cycle démarre au début de sa charge ; chaque palier suivant
   * garde son critère (séances ou temps passé, mode du jour), compté depuis le début du palier précédent ; un palier non atteint avant la
   * fin de la charge est sauté, le cycle suivant repart de son premier palier. Absent : règles inchangées.
   */
  readonly cycleSchema?: boolean;
};

export type LevelDerivation = {
  /** Palier actif aujourd'hui ; `null` : aucun palier, ou aucun encore activé. */
  readonly activeLevelId: string | null;
  /** Passages dérivés non encore enregistrés, dans l'ordre (origine `RULE`). */
  readonly passages: readonly LevelPassage[];
};

/** Nature en vigueur le jour `date` ; Manuel avant tout changement. À la transition de phase sans phase : Manuel (A10). */
export function natureOn(natures: readonly LevelNatureChange[], date: LocalDate, hasPhases = true): LevelNature {
  let nature: LevelNature = "MANUAL";
  for (const change of [...natures].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom))) {
    if (change.effectiveFrom <= date) nature = change.nature;
  }
  return nature === "PHASE_TRANSITION" && !hasPhases ? "MANUAL" : nature;
}

function ordered(levels: readonly RoutineLevel[]): RoutineLevel[] {
  return [...levels].sort((a, b) => a.position - b.position);
}

/**
 * Durée d'un palier en jours (une semaine = 7 jours) ; `null` si elle n'est pas définie. Unité lue comme l'écran Paliers l'affiche
 * (`passUnitOf`) : « jours » si l'unité est DAY, sinon semaines — une valeur saisie en séances avant le changement de nature compte
 * en semaines (recette du 17/12/2026, point 64 v2 : « 2 sem. » affiché, palier jamais franchi). [Unité autre que DAY ou WEEK :
 * aucune durée — remplacé.]
 */
function durationDays(level: RoutineLevel): number | null {
  if (level.passValue === null || level.passValue < 1) return null;
  return level.passUnit === "DAY" ? level.passValue : level.passValue * 7;
}

/**
 * Dérivation pure et chronologique des passages (plan détaillé § 2.1 à § 2.3), depuis le dernier passage enregistré jusqu'à
 * aujourd'hui (borné par `lastDay`). Lecture sans écriture : Agenda, Journal, écran du programme et préparation d'une séance
 * l'appellent ; la consolidation enregistre les passages renvoyés.
 */
export function deriveLevelPassages(input: LevelDerivationInput): LevelDerivation {
  const levels = ordered(input.levels);
  const last = input.passages[input.passages.length - 1];
  if (levels.length === 0) return { activeLevelId: null, passages: [] };
  // D-708 : référence en cours (index -1) tant que P1 n'est pas déclenché.
  let index: number;
  let start: LocalDate;
  if (last === undefined) {
    if (input.referenceStart == null || input.referenceStart > input.today) return { activeLevelId: null, passages: [] };
    index = -1;
    start = input.referenceStart;
  } else {
    index = levels.findIndex((level) => level.id === last.levelId);
    if (index < 0) return { activeLevelId: null, passages: [] };
    if (last.effectiveOn > input.today) {
      // Activation future (premier palier d'une routine qui n'a pas commencé) : aucun palier encore actif.
      const previous = input.passages[input.passages.length - 2];
      return { activeLevelId: previous?.levelId ?? null, passages: [] };
    }
    start = last.effectiveOn;
  }
  if (input.cycleSchema === true) return deriveCycleSchemaPassages(input, levels, index, start);

  const derived: LevelPassage[] = [];
  const end = Math.min(dayNumber(input.today), input.lastDay === null ? Number.POSITIVE_INFINITY : dayNumber(input.lastDay));
  let activation = dayNumber(start);
  // Phase du palier : celle de son jour de départ, ou du premier jour qui en a une à partir de là (un repos intégré appartient à sa
  // phase), sinon celle du dernier jour actif avant (D-668 : reprise de la même phase après un repos, pas de passage). [Toujours celle
  // du dernier jour actif avant le départ — un palier démarré sur des repos en début de phase passait au premier jour actif de cette
  // même phase (recette du 17/12/2026, « P1+ » puis P3) ; corrigé, classe A.]
  let lastPhase = phaseFrom(input, activation, end) ?? phaseBefore(input, activation);
  let elapsed = 0;
  let pending = false;
  // Par phase (D-705) : phases commencées depuis l'entrée dans le palier.
  let crossed = 0;

  const isDue = (day: number, date: LocalDate, calendar: LevelCalendarDay | undefined): boolean => {
    // D-708 : le déclenchement est porté par le palier suivant (séances ou temps passé dans le palier en cours, la référence pour P1).
    // [Valeur du palier en cours (durée du palier) — remplacé.]
    const trigger = levels[index + 1]!;
    const nature = natureOn(input.natures, date, input.hasPhases);
    if (nature === "DURATION") {
      const days = durationDays(trigger);
      return day > activation && days !== null && elapsed >= days;
    }
    if (nature === "SESSIONS") {
      // Après N séances : créneaux complétés dans le palier en cours (A09), un jour de repos compris (D-674) ; plusieurs paliers peuvent
      // être franchis le même jour. Référence : séances complétées sans palier depuis son début.
      // Valeur lue comme l'écran l'affiche, quelle que soit l'unité enregistrée (17/12/2026, même cause que `durationDays`).
      const sessionsNeeded = trigger.passValue !== null && trigger.passValue >= 1 ? trigger.passValue : null;
      const current = index < 0 ? null : levels[index]!.id;
      const since = input.referenceCountFrom != null && input.referenceCountFrom < start ? input.referenceCountFrom : start;
      return sessionsNeeded !== null && completionsAt(input.completions, current, date, current === null ? since : null) >= sessionsNeeded;
    }
    if (nature === "PHASE_TRANSITION") {
      // Par phase (D-705, 17/12/2026) : le palier suivant commence au premier jour de sa phase, repos intégré compris ; une phase
      // insérée plus tard entre deux phases de paliers appartient au palier précédent ; palier « Non atteint » (sans phase) : jamais.
      // Palier sans phase enregistrée (hors reprise) : la phase qui suit. [Durée du palier en phases (`phaseCountOf`) — remplacé.]
      const next = levels[index + 1];
      if (next?.startPhaseId === undefined) return crossed >= 1;
      return next.startPhaseId !== null && day > activation && calendar?.phaseId === next.startPhaseId;
    }
    return false;
  };

  for (let day = activation; day <= end; day += 1) {
    const date = fromDayNumber(day);
    const calendar = input.dayOf(date);
    const rest = calendar?.rest === true;
    const byPhase = natureOn(input.natures, date, input.hasPhases) === "PHASE_TRANSITION";
    // Début d'une phase : premier jour d'une phase différente, repos intégré compris (il appartient à sa phase) ; un repos inséré n'a
    // pas de phase ; reprise de la même phase : rien (D-668).
    if (calendar?.phaseId != null) {
      if (byPhase && day > activation && lastPhase !== null && calendar.phaseId !== lastPhase) crossed += 1;
      lastPhase = calendar.phaseId;
    }
    while (index < levels.length - 1) {
      if (!pending) pending = isDue(day, date, calendar);
      // A04 : un passage qui échoit pendant un repos prend effet au premier jour actif ; Par phase : au début de la phase, même un
      // repos intégré (D-705).
      if (!pending || (rest && !byPhase)) break;
      // A04, Q5-3 A : le passage prend effet au premier jour actif ; un seul passage, le suivant compte depuis ce jour.
      index += 1;
      derived.push({ levelId: levels[index]!.id, effectiveOn: date, origin: "RULE" });
      activation = day;
      elapsed = 0;
      crossed = 0;
      pending = false;
    }
    // Une durée s'écoule pendant un jour actif ou un repos intégré, pas pendant un repos inséré (§ 2.7).
    if (!(rest && calendar?.restMode === "INSERTED")) elapsed += 1;
  }

  return { activeLevelId: index < 0 ? null : levels[index]!.id, passages: derived };
}

function completionsAt(completions: readonly LevelCompletion[], levelId: string | null, through: LocalDate, since: LocalDate | null = null): number {
  return completions.filter((completion) => completion.levelId === levelId && completion.date <= through && (since === null || completion.date >= since)).length;
}

/** D-719 : le palier ouvre-t-il son cycle (premier palier de sa charge dans l'ordre des paliers) ? */
export function opensCycle(levels: readonly Pick<RoutineLevel, "id" | "position" | "startPhaseId">[], levelId: string): boolean {
  const sorted = [...levels].sort((a, b) => a.position - b.position);
  const at = sorted.findIndex((level) => level.id === levelId);
  return at === 0 || (at > 0 && (sorted[at - 1]!.startPhaseId ?? null) !== (sorted[at]!.startPhaseId ?? null));
}

/** D-719 : cycles du schéma — paliers consécutifs d'une même charge, dans l'ordre des paliers. */
export function cycleGroups<T extends Pick<RoutineLevel, "position" | "startPhaseId">>(levels: readonly T[]): T[][] {
  const groups: T[][] = [];
  for (const level of [...levels].sort((a, b) => a.position - b.position)) {
    const last = groups[groups.length - 1];
    if (last !== undefined && (last[0]!.startPhaseId ?? null) === (level.startPhaseId ?? null)) last.push(level);
    else groups.push([level]);
  }
  return groups;
}

/** D-719 : rang d'un palier dans son cycle (« P1, P2… renumérotés dans chaque cycle ») ; `null` : palier inconnu. */
export function rankInCycle(levels: readonly Pick<RoutineLevel, "id" | "position" | "startPhaseId">[], levelId: string): number | null {
  for (const group of cycleGroups(levels)) {
    const at = group.findIndex((level) => level.id === levelId);
    if (at >= 0) return at + 1;
  }
  return null;
}

/**
 * D-719 (registre ch. 07, 26/12/2026) : passages d'un schéma de paliers répété à chaque cycle. « Le premier palier du schéma démarre au
 * début de chaque charge (recommencement du cycle). Chaque palier suivant garde son critère, compté depuis le début du palier précédent
 * (P2 depuis le début de P1). » « Palier non atteint avant la fin de la charge : sauté ; le cycle suivant repart de son premier palier. »
 * Début de charge : repos intégré compris (D-705) ; critère : règles existantes (A04 : effet au premier jour actif ; durée suspendue
 * pendant un repos inséré ; séances : créneaux complétés au palier, A09).
 */
function deriveCycleSchemaPassages(input: LevelDerivationInput, levels: readonly RoutineLevel[], startIndex: number, start: LocalDate): LevelDerivation {
  const derived: LevelPassage[] = [];
  const end = Math.min(dayNumber(input.today), input.lastDay === null ? Number.POSITIVE_INFINITY : dayNumber(input.lastDay));
  let index = startIndex;
  let activation = dayNumber(start);
  let elapsed = 0;
  // D-719 corrigé (Hermann, 26/12/2026 : premier palier de chaque cycle, « 0 séance » ou « 0 semaine » par défaut, modifiable ; D-708 :
  // P1 au minimum 0) : premier palier d'un cycle réglé à N ≥ 1 — attendu depuis le début de sa charge (`awaiting`), la référence en
  // attendant (D-708 : « avant P1 on utilise les paramètres de référence »), séances ou temps passé comptés depuis le début de la charge.
  // [Interprétation, à confirmer : référence avant le premier palier de chaque cycle, comme avant P1.]
  let awaiting: number | null = startIndex < 0 ? 0 : null;
  let chargeStart = activation;
  let chargeElapsed = 0;
  const activate = (rank: number, day: number) => {
    index = rank;
    derived.push({ levelId: levels[rank]!.id, effectiveOn: fromDayNumber(day), origin: "RULE" });
    activation = day;
    elapsed = 0;
    awaiting = null;
  };
  const openingMet = (opening: RoutineLevel, day: number, date: LocalDate, rest: boolean): boolean => {
    const nature = natureOn(input.natures, date);
    if (nature === "SESSIONS" && opening.passValue !== null && opening.passValue >= 1) {
      const since = fromDayNumber(chargeStart);
      return !rest && input.completions.filter((completion) => completion.date >= since && completion.date <= date).length >= opening.passValue;
    }
    const days = nature === "DURATION" ? durationDays(opening) : null;
    if (days !== null) return !rest && day > chargeStart && chargeElapsed >= days;
    // Début de charge (0) : repos intégré compris (D-705).
    return true;
  };
  const criterionMet = (next: RoutineLevel, day: number, date: LocalDate): boolean => {
    const nature = natureOn(input.natures, date);
    if (nature === "SESSIONS") return next.passValue !== null && next.passValue >= 1 && completionsAt(input.completions, levels[index]!.id, date) >= next.passValue;
    if (nature === "DURATION") {
      const days = durationDays(next);
      return day > activation && days !== null && elapsed >= days;
    }
    return false;
  };
  for (let day = activation; day <= end; day += 1) {
    const date = fromDayNumber(day);
    const calendar = input.dayOf(date);
    const rest = calendar?.rest === true;
    const phaseId = calendar?.phaseId ?? null;
    const current = awaiting ?? index;
    const currentPhase = current < 0 ? null : (levels[current]!.startPhaseId ?? null);
    if (phaseId !== null && day > activation && day > chargeStart && phaseId !== currentPhase) {
      const opening = levels.findIndex((level, rank) => rank > current && level.startPhaseId === phaseId && opensCycle(levels, level.id));
      if (opening >= 0) {
        awaiting = opening;
        chargeStart = day;
        chargeElapsed = 0;
      }
    }
    if (awaiting !== null && openingMet(levels[awaiting]!, day, date, rest)) activate(awaiting, day);
    while (awaiting === null && !rest && index >= 0 && index < levels.length - 1) {
      const next = levels[index + 1]!;
      // Même cycle, pendant sa charge seulement : passé la charge, le palier n'est plus atteint (sauté).
      if (next.startPhaseId == null || next.startPhaseId !== levels[index]!.startPhaseId || phaseId !== next.startPhaseId || !criterionMet(next, day, date)) break;
      activate(index + 1, day);
    }
    if (!(rest && calendar?.restMode === "INSERTED")) {
      elapsed += 1;
      chargeElapsed += 1;
    }
  }
  return { activeLevelId: awaiting !== null || index < 0 ? null : levels[index]!.id, passages: derived };
}

/** Phase du premier jour qui en a une à partir de `day` (repos compris), jusqu'à `end` au plus tard ; `null` si aucune. */
function phaseFrom(input: LevelDerivationInput, day: number, end: number): string | null {
  for (let cursor = day; cursor <= Math.min(end, day + 366); cursor += 1) {
    const calendar = input.dayOf(fromDayNumber(cursor));
    if (calendar === undefined) return null;
    if (calendar.phaseId !== null) return calendar.phaseId;
  }
  return null;
}

/** Phase du dernier jour actif avant `day` (au plus un an en arrière) ; `null` si aucune. */
function phaseBefore(input: LevelDerivationInput, day: number): string | null {
  for (let cursor = day - 1; cursor >= day - 366; cursor -= 1) {
    const calendar = input.dayOf(fromDayNumber(cursor));
    if (calendar === undefined) return null;
    if (!calendar.rest && calendar.phaseId !== null) return calendar.phaseId;
  }
  return null;
}

/** Créneau de la routine à projeter : identité, date effective et s'il est déjà commencé (exécuté en tout ou partie). */
export type LevelSlot = { readonly key: string; readonly date: LocalDate; readonly started: boolean };

/**
 * Palier projeté de chaque créneau du jour et à venir (recette du 16/12/2026, points 64 et 65 ; Hermann : « afficher les paliers
 * tels qu'ils seront ») : la règle de passage appliquée à la date du créneau. « Après N séances » : chaque créneau planifié non
 * commencé, antérieur dans l'ordre, compte comme une séance faite au palier qu'il aura ; un créneau commencé ne compte que s'il est
 * complété (complétions réelles). Lecture sans écriture : le palier actif et les passages enregistrés ne changent pas.
 */
export function projectSlotLevels(input: LevelDerivationInput, slots: readonly LevelSlot[]): Map<string, string> {
  const result = new Map<string, string>();
  const planned: LevelCompletion[] = [];
  const ordered = [...slots].filter((slot) => slot.date >= input.today).sort((a, b) => (a.date === b.date ? a.key.localeCompare(b.key) : a.date.localeCompare(b.date)));
  for (const slot of ordered) {
    const { activeLevelId } = deriveLevelPassages({ ...input, today: slot.date, completions: [...input.completions, ...planned] });
    if (activeLevelId === null) {
      // D-708 : créneau planifié de la référence (avant P1), compté comme séance de la référence pour déclencher P1 (Hermann,
      // 18/12/2026 : « Après N séances : KO, les paliers ne s'affichent plus sur la frise jour »). [Ignoré : P1 jamais atteint.]
      // D-719 corrigé : schéma des cycles — référence avant le premier palier de chaque cycle (réglé à N ≥ 1), comptée de même.
      if (!slot.started && (input.cycleSchema === true || (input.referenceStart != null && slot.date >= input.referenceStart))) planned.push({ date: slot.date, levelId: null });
      continue;
    }
    result.set(slot.key, activeLevelId);
    if (!slot.started) planned.push({ date: slot.date, levelId: activeLevelId });
  }
  return result;
}

/**
 * Début de chaque palier jusqu'à `until` (D-703, « Paliers sur la frise », Hermann, 17/12/2026) : passages enregistrés, puis passages
 * dérivés avec les règles de franchissement existantes, les créneaux planifiés non commencés comptant comme des séances faites au palier
 * projeté (`projectSlotLevels`). Un passage manuel futur n'existe pas tant qu'il n'a pas eu lieu. Lecture sans écriture, sans nouvelle
 * règle.
 */
export function projectLevelStarts(input: LevelDerivationInput, slots: readonly LevelSlot[], until: LocalDate): LevelPassage[] {
  const started = new Set(slots.filter((slot) => slot.started).map((slot) => slot.key));
  const dates = new Map(slots.map((slot) => [slot.key, slot.date] as const));
  const planned: LevelCompletion[] = [];
  const projected = projectSlotLevels(input, slots);
  for (const [key, levelId] of projected) if (!started.has(key)) planned.push({ date: dates.get(key)!, levelId });
  // D-708 : créneaux planifiés de la référence (avant P1), comptés comme séances de la référence pour déclencher P1 (Hermann,
  // 18/12/2026 : « Après N séances : KO, les paliers ne s'affichent plus sur la frise jour »). [Ignorés : P1 jamais atteint.]
  // D-719 corrigé : schéma des cycles — de même avant le premier palier de chaque cycle (réglé à N ≥ 1).
  if (input.referenceStart != null || input.cycleSchema === true) {
    for (const slot of slots) {
      if (!slot.started && !projected.has(slot.key) && slot.date >= input.today && (input.referenceStart == null || slot.date >= input.referenceStart)) planned.push({ date: slot.date, levelId: null });
    }
  }
  const horizon = until < input.today ? input.today : until;
  const derived = deriveLevelPassages({ ...input, today: horizon, completions: [...input.completions, ...planned] });
  // Hermann, 18/12/2026 (« la frise est incorrecte », décalée d'une séance) : « Après N séances », le palier commence à sa première
  // séance, comme dans l'agenda (`projectSlotLevels`) ; sans séance d'ici `until`, il n'apparaît pas. [Jour de la N-ième séance —
  // remplacé.] Durée, par phase : inchangés.
  const firstSlot = new Map<string, LocalDate>();
  for (const slot of [...slots].sort((a, b) => a.date.localeCompare(b.date))) {
    const levelId = projected.get(slot.key);
    if (levelId !== undefined && !firstSlot.has(levelId)) firstSlot.set(levelId, slot.date);
  }
  const shown = derived.passages.flatMap((passage) => {
    if (natureOn(input.natures, passage.effectiveOn, input.hasPhases) !== "SESSIONS") return [passage];
    // D-719 : le premier palier d'un cycle réglé à 0 commence au début de sa charge, quel que soit le critère des suivants. D-719 corrigé :
    // réglé à N séances, il commence à sa première séance, comme les suivants.
    if (input.cycleSchema === true && opensCycle(input.levels, passage.levelId) && !((input.levels.find((level) => level.id === passage.levelId)?.passValue ?? 0) >= 1)) return [passage];
    const date = firstSlot.get(passage.levelId);
    return date === undefined || date < passage.effectiveOn ? [] : [{ ...passage, effectiveOn: date }];
  });
  return [...input.passages, ...shown];
}

/** Palier actif aujourd'hui, passages dérivés compris (lecture sans écriture). */
export function activeLevel(input: LevelDerivationInput): RoutineLevel | null {
  const { activeLevelId } = deriveLevelPassages(input);
  return activeLevelId === null ? null : (input.levels.find((level) => level.id === activeLevelId) ?? null);
}

/**
 * Date d'activation du premier palier (Q5-7 A, Hermann, 14/12/2026 : une routine commencée reçoit des paliers, le premier est
 * actif dès l'enregistrement) : le jour de l'enregistrement, ou le début de la routine s'il est postérieur.
 */
export function firstLevelActivation(routineStart: LocalDate, savedOn: LocalDate): LocalDate {
  return routineStart > savedOn ? routineStart : savedOn;
}

// ——— Matrice (réconciliation § 2.2, § 2.4) ———

export type LevelValueMap = ReadonlyMap<string, unknown>;

export type LevelMatrix = {
  readonly levels: readonly RoutineLevel[];
  /** Valeurs par palier puis par paramètre suivi ; clé absente = « — » (distincte d'une valeur, § 2.6). */
  readonly values: ReadonlyMap<string, LevelValueMap>;
};

export class LevelMatrixError extends Error {
  constructor(readonly reason: "PROTECTED_LEVEL" | "UNKNOWN_LEVEL") {
    super(reason === "PROTECTED_LEVEL" ? "Le palier actif et les paliers passés ne se suppriment pas." : "Palier inconnu.");
    this.name = "LevelMatrixError";
  }
}

function renumber(levels: readonly RoutineLevel[]): RoutineLevel[] {
  return levels.map((level, rank) => (level.position === rank + 1 ? level : { ...level, position: rank + 1 }));
}

/**
 * Ajoute un palier après `afterLevelId` (`null` : en fin). Le premier palier copie la référence ; un nouveau palier copie le
 * palier qui le précède (valeurs et valeur de passage), puis chaque valeur est indépendante (§ 2.2). D-708 : un P1 créé a la valeur 0
 * (dès le début) ; un palier suivant a au moins 1 (copie d'un P1 à 0 : 1).
 */
export function insertLevel(
  matrix: LevelMatrix,
  input: { readonly id: string; readonly routineId: string; readonly afterLevelId: string | null; readonly reference: LevelValueMap },
): LevelMatrix {
  const levels = ordered(matrix.levels);
  const at = input.afterLevelId === null ? levels.length - 1 : levels.findIndex((level) => level.id === input.afterLevelId);
  if (input.afterLevelId !== null && at < 0) throw new LevelMatrixError("UNKNOWN_LEVEL");
  const source = at >= 0 ? levels[at] : undefined;
  const level: RoutineLevel = {
    id: input.id,
    routineId: input.routineId,
    position: 0,
    name: null,
    passValue: source === undefined ? 0 : source.passValue !== null && source.passValue < 1 ? 1 : source.passValue,
    passUnit: source?.passUnit ?? null,
    // D-713 : nouveau palier = copie du précédent, répétition et jours compris.
    ...(source?.repetition != null ? { repetition: source.repetition } : {}),
    ...(source?.weekdays != null ? { weekdays: source.weekdays } : {}),
  };
  const next = [...levels.slice(0, at + 1), level, ...levels.slice(at + 1)];
  const values = new Map(matrix.values);
  values.set(input.id, new Map(source === undefined ? input.reference : (matrix.values.get(source.id) ?? new Map())));
  return { levels: renumber(next), values };
}

/** Supprime un palier ; le palier actif et les paliers passés ne se suppriment pas (§ 2.2). */
export function removeLevel(matrix: LevelMatrix, levelId: string, protectedIds: ReadonlySet<string>): LevelMatrix {
  if (protectedIds.has(levelId)) throw new LevelMatrixError("PROTECTED_LEVEL");
  const levels = ordered(matrix.levels);
  if (!levels.some((level) => level.id === levelId)) throw new LevelMatrixError("UNKNOWN_LEVEL");
  const values = new Map(matrix.values);
  values.delete(levelId);
  return { levels: renumber(levels.filter((level) => level.id !== levelId)), values };
}

/**
 * Paliers protégés : l'actif et les passés (activés), en lecture seule (§ 2.4). Les passages dérivés non enregistrés comptent.
 */
export function protectedLevelIds(passages: readonly LevelPassage[], derived: readonly LevelPassage[], today: LocalDate): Set<string> {
  return new Set([...passages, ...derived].filter((passage) => passage.effectiveOn <= today).map((passage) => passage.levelId));
}

/**
 * Paramètre suivi ajouté en cours de programme (§ 2.4 ; Q5-5 A, Hermann, 14/12/2026) : les paliers passés restent « — », le palier
 * actif et les paliers futurs reçoivent la valeur de référence.
 */
export function addTrackedParameter(matrix: LevelMatrix, parameterId: string, reference: unknown, pastIds: ReadonlySet<string>): LevelMatrix {
  const values = new Map(matrix.values);
  for (const level of matrix.levels) {
    if (pastIds.has(level.id)) continue;
    const row = new Map(values.get(level.id) ?? new Map());
    row.set(parameterId, reference);
    values.set(level.id, row);
  }
  return { levels: matrix.levels, values };
}

/** Paliers passés : activés avant le palier actif (lecture seule, grisés). */
export function pastLevelIds(levels: readonly RoutineLevel[], activeLevelId: string | null): Set<string> {
  const sorted = ordered(levels);
  const active = sorted.findIndex((level) => level.id === activeLevelId);
  return new Set(active < 0 ? [] : sorted.slice(0, active).map((level) => level.id));
}
