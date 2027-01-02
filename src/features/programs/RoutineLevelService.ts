import type { Movement } from "@/domain/activities/Movement";
import {
  eligibleParameters,
  referenceValue,
  type EligibleParameter,
  type LevelAssignment,
  type LevelParameterKey,
  type LevelParameterRef,
  type MovementLevelChoice,
  type ResolvedMovementLevel,
} from "@/domain/planning/levelApplication";
import { occurrenceExecutionStatus, type OccurrenceExecution, type OccurrenceLink } from "@/domain/planning/occurrenceExecutions";
import { occurrencesBetween } from "@/domain/planning/occurrences";
import { levelPhasesInOrder, phaseStartDate, routineLastDay, routinePhaseIds } from "@/domain/planning/levelPhases";
import { mergeLevelSchedule, scheduleSegment, weekdayOf } from "@/domain/planning/levelPlanning";
import { routineDisplayName, type DeloadMode, type LevelScheduleSegment, type LocalDate, type Routine, type RoutineRepetition, type Weekday } from "@/domain/planning/Routine";
import type { PlanningTracked, RoutineLevelRepository, RoutineLevelsSnapshot, RoutineLevelState, StoredLevelPassage, TrackedParameter } from "@/domain/planning/RoutineLevelRepository";
import {
  cycleGroups,
  deriveLevelPassages,
  firstLevelActivation,
  natureOn,
  opensCycle,
  pastLevelIds,
  projectLevelStarts,
  projectSlotLevels,
  rankInCycle,
  type LevelCalendarDay,
  type LevelCompletion,
  type LevelDerivation,
  type LevelDerivationInput,
  type LevelNature,
  type RoutineLevel,
} from "@/domain/planning/routineLevels";
import { isCycleSetting, isLoadPhase } from "@/domain/programs/deloadCycles";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import type { CalendarVersion } from "@/domain/programs/ProgramStructure";
import type { StructuredSession } from "@/domain/sessions/SessionRepository";
import { once, onceBy } from "@/features/programs/levelReadCache";

/**
 * Paliers d'une routine — lecture et consolidation (lot 5, étape 5A ; plan détaillé § 2.1, § 2.5). Lecture sans écriture partout
 * (Agenda, Journal, écran du programme, préparation d'une séance) ; les passages dérivés ne sont enregistrés qu'aux points
 * d'écriture (lancement, modification des paliers ou de la nature, passage manuel, calendrier), dans la transaction de l'écriture
 * (T3). Consolidation idempotente : un passage est identifié par (routine, palier). Aucune tâche de fond.
 */

export type LevelTransaction = <T>(work: (levels: RoutineLevelRepository) => Promise<T>) => Promise<T>;

export type RoutineLevelServiceDependencies = {
  readonly levels: RoutineLevelRepository;
  readonly transaction: LevelTransaction;
  readonly routine: (routineId: string) => Promise<Routine | null>;
  readonly calendarVersions: (programId: string) => Promise<readonly CalendarVersion[]>;
  /** Règle de performance (27/12/2026) : `calendarVersions` de plusieurs programmes en une lecture ; absent : une lecture par programme. */
  readonly calendarVersionsMany?: (programIds: readonly string[]) => Promise<ReadonlyMap<string, readonly CalendarVersion[]>>;
  readonly occurrenceExecutions: () => Promise<readonly OccurrenceExecution[]>;
  /** Séance de référence (valeurs de référence des paramètres suivis, référence d'époque § 2.4) ; absente : références non relevées. */
  readonly loadSession?: (sessionId: string) => Promise<StructuredSession | null>;
  /** Nom du programme (sous-titre de la matrice) ; absent : non affiché. */
  readonly programName?: (programId: string) => Promise<string | null>;
  /** Mouvement par identifiant (niveau du mouvement, C46) ; absent : le niveau n'est pas proposé ni appliqué. */
  readonly movement?: (movementId: string) => Promise<Movement | null>;
  /** Membres d'une famille de niveaux, du plus facile au plus difficile (ordre des niveaux). */
  readonly movementFamily?: (groupId: string) => Promise<readonly Movement[]>;
};

export type RoutineLevelSummary = { readonly count: number; readonly activeRank: number | null; readonly nature: LevelNature };

/** D-703 : début d'un palier sur la frise au jour (rang et date). */
export type LevelStart = { readonly rank: number; readonly date: LocalDate };

/**
 * D-727 (29/12/2026) : palier actif (rang de la frise, `null` avant le premier) et prochain début après aujourd'hui — rang, date et
 * créneaux non commencés d'aujourd'hui à la veille (`null` après le dernier palier, ou en passage manuel).
 */
export type NextLevelStart = { readonly rank: number; readonly date: LocalDate; readonly sessions: number };
export type LevelOutlook = { readonly starts: readonly LevelStart[]; readonly active: number | null; readonly next: NextLevelStart | null };

/** Matrice des paliers (PROG 14, étape 5C) : routine, état, séances de la routine et leurs paramètres éligibles (PROG 14b). */
export type RoutineLevelEditor = {
  readonly routineId: string;
  readonly routineName: string;
  readonly programName: string | null;
  readonly hasPhases: boolean;
  /** D-713 : planification de la routine (colonne Réf. de la section « Planification ») ; `null` : routine sans répétition. */
  readonly planningReference: RoutineRepetition | null;
  /** D-713 : jour de la semaine du début de la routine (palier passé en semaines sans jour, Réf. en jours). */
  readonly planningFallback: Weekday;
  readonly view: RoutineLevelView;
  /** Passage du palier actif (date d'effet), `null` sans palier. */
  readonly activeSince: LocalDate | null;
  readonly sessions: readonly { readonly sessionId: string; readonly name: string; readonly parameters: readonly EligibleParameter[] }[];
  /**
   * « À la transition de phase » (Hermann, 14/12/2026 : « la valeur du critère peut être calculée, on peut mettre le nom de la phase en
   * petit ») : noms des phases dans l'ordre (nom vide : celui du programme), phase de départ des paliers passés et actif (celle du jour
   * de leur passage, ou du premier jour qui en a une, repos intégré compris), phase d'aujourd'hui. [Actif : phase d'aujourd'hui —
   * remplacé par D-705, la durée du palier se compte depuis sa phase de départ.]
   */
  readonly phaseNames: readonly string[];
  /** Programme de la routine (noms des phases du brouillon ouvert, Hermann, 18/12/2026). */
  readonly programId?: string | null;
  /** Identifiants des phases, dans l'ordre de `phaseNames` (D-705 : phase de départ d'un palier). */
  readonly phaseIds: readonly string[];
  readonly levelPhaseIndex: ReadonlyMap<string, number>;
  readonly todayPhaseIndex: number | null;
  /**
   * Par phase (D-705) : phases que la routine traverse, dans l'ordre (index dans `phaseNames`), du départ du premier palier à la fin de
   * la routine (ou du programme). La roulette de la durée liste celles qui restent ; un palier au-delà de la dernière est « Non atteint ».
   */
  readonly routinePhases: readonly number[];
  /**
   * D-709 (Hermann, 18/12/2026 : « les valeurs des paliers passés et actif [sont] figées, et […] seul le critère des paliers à venir
   * [peut] être changé ») : mode qui a déclenché chaque palier commencé (celui en vigueur le jour de son passage).
   */
  readonly levelTriggerNature?: ReadonlyMap<string, LevelNature>;
  /**
   * D-711 : routine d'un programme « Cycles avec allègement » — réglage des semaines allégées en vigueur (rappel gris sous le tableau) ;
   * `undefined` : hors programme en cycles.
   */
  readonly deloadMode?: DeloadMode | null;
  /**
   * D-719 (registre ch. 07, 26/12/2026) : paliers en schéma répété à chaque cycle (programme en cycles, paliers rattachés aux charges) —
   * colonnes regroupées par cycle (`startPhaseId` = charge du cycle) ; absent : présentation inchangée.
   */
  readonly cycleSchema?: true;
  /** D-719 : charges du programme dans l'ordre (« Cycle 1 », « Cycle 2 »…), avec `cycleSchema`. */
  readonly cycleLoadIds?: readonly string[];
};

/**
 * D-711 (Hermann, 20/12/2026) : paliers créés d'office pour une routine d'un programme en cycles — « mode « Par phase », un palier par
 * phase de charge (P1 Charge 1, P2 Charge 2…), avec les valeurs de la séance ; chaque palier reprend les valeurs du précédent ».
 * Paramètres suivis : les paramètres éligibles de chaque séance, hors niveau de mouvement [interprétation : « avec les valeurs de la
 * séance »]. Identifiants dérivés de la routine et de la phase (choix technique).
 */
export function cycleLevelMatrix(
  routineId: string,
  loadPhaseIds: readonly string[],
  sessions: readonly { readonly sessionId: string; readonly parameters: readonly EligibleParameter[] }[],
  today: LocalDate,
): LevelMatrixInput {
  const parameters: TrackedParameter[] = [];
  const references = new Map<string, unknown>();
  for (const session of sessions) {
    for (const parameter of session.parameters) {
      if (parameter.parameterKey === "MOVEMENT") continue;
      const id = `${routineId}:cycle:${session.sessionId}:${parameter.elementId}:${parameter.parameterKey}`;
      parameters.push({ id, routineId, sessionId: session.sessionId, elementId: parameter.elementId, parameterKey: parameter.parameterKey, addedOn: today, lastReference: parameter.reference, position: parameters.length });
      references.set(id, parameter.reference);
    }
  }
  const levels: RoutineLevel[] = loadPhaseIds.map((phaseId, index) => ({ id: `${routineId}:cycle:${phaseId}`, routineId, position: index + 1, name: null, passValue: null, passUnit: null, startPhaseId: phaseId }));
  return { levels, parameters, values: new Map(levels.map((level) => [level.id, new Map(references)])), nature: "PHASE_TRANSITION" };
}

export type RoutineLevelView = {
  readonly state: RoutineLevelState;
  readonly derivation: LevelDerivation;
  readonly activeLevel: RoutineLevel | null;
  readonly nature: LevelNature;
  /** Paliers passés (lecture seule, grisés). */
  readonly pastIds: ReadonlySet<string>;
};

export type LevelMatrixInput = {
  readonly levels: readonly RoutineLevel[];
  readonly parameters: readonly TrackedParameter[];
  readonly values: ReadonlyMap<string, ReadonlyMap<string, unknown>>;
  readonly nature: LevelNature;
  /** Paramètres de Planification suivis (Hermann, 21/12/2026) ; absent : inchangés. */
  readonly planningTracked?: PlanningTracked;
};

/** Date locale de l'appareil d'un instant ISO. */
export function localDateOf(iso: string): LocalDate {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Créneaux réalisés de la routine — D-717 (Hermann, 26/12/2026) : « Séance réalisée, définition unique : terminée, partielle ou
 * abandonnée » ; manqués et supprimés exclus. [A09 : partiels et arrêtés exclus — remplacé.] Datés de leur exécution réelle (C25) et
 * portant le palier appliqué (`executions.level_id`).
 */
export function levelCompletions(
  routine: Routine,
  executions: readonly OccurrenceExecution[],
  levelOfExecution: ReadonlyMap<string, string>,
): LevelCompletion[] {
  const byKey = new Map<string, OccurrenceExecution[]>();
  for (const execution of executions) {
    if (execution.routineId !== routine.id) continue;
    byKey.set(execution.occurrenceKey, [...(byKey.get(execution.occurrenceKey) ?? []), execution]);
  }
  const completions: LevelCompletion[] = [];
  for (const [key, list] of byKey) {
    const override = routine.overrides?.find((saved) => saved.key === key);
    const sessionCount = override?.sessions?.length ?? routine.entries.length;
    if (occurrenceExecutionStatus(sessionCount, list) === "NONE") continue;
    const latest = [...list].sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0]!;
    completions.push({ date: localDateOf(latest.startedAt), levelId: levelOfExecution.get(latest.executionId) ?? null });
  }
  return completions.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Q5-7 A (premier palier actif dès l'enregistrement, ou au début de la routine s'il est postérieur) : tant que le premier palier n'a
 * pas commencé, sa date de départ suit le début actuel de la routine (recette du 17/12/2026 : P1 placé au 31/01, ancien début, au lieu
 * du 17/01 après déplacement du début de la routine). Lecture seule : le passage enregistré n'est pas réécrit. Classe A.
 */
function withCurrentStart(state: RoutineLevelState, routineStart: LocalDate, today: LocalDate): RoutineLevelState {
  const passages = state.passages.map((passage, index) =>
    index === 0 && passage.origin === "START" && passage.effectiveOn > today
      ? { ...passage, effectiveOn: firstLevelActivation(routineStart, localDateOf(passage.notedAt)) }
      : passage,
  );
  return passages.every((passage, index) => passage === state.passages[index]) ? state : { ...state, passages };
}

/**
 * D-705, Par phase (Hermann, 17/12/2026 : « P1 est réglable. Avant P1 on utilise les paramètres de référence de la séance ») : tant que
 * P1 n'a pas commencé, il commence au début de sa phase (au plus tôt le début de la routine) ; P1 « Non atteint » : aucun palier.
 * Lecture seule : le passage enregistré n'est pas réécrit.
 */
function withPhaseStart(state: RoutineLevelState, days: readonly { readonly date: LocalDate; readonly phaseId: string | null }[], routineStart: LocalDate, today: LocalDate, hasPhases: boolean, cycleSchema = false): readonly StoredLevelPassage[] | null {
  const first = state.passages[0];
  // D-719 : schéma des cycles — P1 commence au début de sa charge, quel que soit le critère des paliers suivants.
  if (first === undefined || first.origin !== "START" || first.effectiveOn <= today || (!cycleSchema && natureOn(state.natures, today, hasPhases) !== "PHASE_TRANSITION")) return null;
  const p1 = [...state.levels].sort((a, b) => a.position - b.position)[0];
  if (p1 === undefined || p1.startPhaseId === undefined) return null;
  const start = p1.startPhaseId === null ? null : phaseStartDate(days, p1.startPhaseId, routineStart);
  if (start === null) return state.passages.slice(1);
  return [{ ...first, levelId: p1.id, effectiveOn: start }, ...state.passages.slice(1)];
}

/**
 * D-719 corrigé (Hermann, 26/12/2026 : premier palier de chaque cycle, « 0 séance » ou « 0 semaine » par défaut, modifiable ; D-708 : P1 au
 * minimum 0) : P1 du Cycle 1 réglé à N ≥ 1 — le passage `START` (début de sa charge) marque le début de la référence, comptée depuis ce
 * jour ; la dérivation déclenche P1 selon sa valeur. Réglé à 0 : actif au début de sa charge, comme avant. Lecture seule.
 */
function withCycleOpeningReference(state: RoutineLevelState): { readonly state: RoutineLevelState; readonly referenceStart: LocalDate | null; readonly referenceCountFrom: LocalDate | null } {
  const first = state.passages[0];
  const p1 = [...state.levels].sort((a, b) => a.position - b.position)[0];
  if (first === undefined || first.origin !== "START" || p1 === undefined || first.levelId !== p1.id || p1.passValue === null || p1.passValue < 1) return { state, referenceStart: null, referenceCountFrom: null };
  const passages = state.passages.slice(1);
  return { state: { ...state, passages }, referenceStart: passages.length === 0 ? first.effectiveOn : null, referenceCountFrom: passages.length === 0 ? first.effectiveOn : null };
}

/**
 * D-708 (Hermann, 18/12/2026 : « référence exécutée par défaut ; critère : ce qui déclenche ce palier ») : en mode séances ou durée,
 * un P1 déclenché après N séances ou une durée (valeur ≥ 1) ne commence pas au passage `START` ; ce passage marque le début de la
 * référence, et la dérivation déclenche P1 selon sa valeur. P1 à 0 : actif dès le passage `START`, comme avant. Lecture seule : le
 * passage enregistré n'est pas réécrit.
 */
function withReferenceStart(state: RoutineLevelState, today: LocalDate, hasPhases: boolean): { readonly state: RoutineLevelState; readonly referenceStart: LocalDate | null; readonly referenceCountFrom: LocalDate | null } {
  const first = state.passages[0];
  const nature = natureOn(state.natures, today, hasPhases);
  const p1 = [...state.levels].sort((a, b) => a.position - b.position)[0];
  if (first === undefined || first.origin !== "START" || (nature !== "SESSIONS" && nature !== "DURATION") || p1 === undefined || p1.passValue === null || p1.passValue < 1) {
    return { state, referenceStart: null, referenceCountFrom: null };
  }
  const passages = state.passages.slice(1);
  // Point 147 (18/12/2026) : les séances de la référence comptent depuis l'enregistrement des paliers, même avant le début de la routine.
  return { state: { ...state, passages }, referenceStart: passages.length === 0 ? first.effectiveOn : null, referenceCountFrom: passages.length === 0 ? localDateOf(first.notedAt) : null };
}

/**
 * D-711 : « Cycle ajouté : […] la nouvelle charge reçoit un palier qui reprend les valeurs de la précédente. » — paliers à ajouter pour
 * les charges à venir sans palier (après le premier palier ; une charge passée ou d'avant P1 n'en reçoit pas), insérés après les paliers
 * de la charge précédente. `null` : rien à ajouter. Partagé par l'enregistrement du programme (`extendCycleLevels`) et la lecture sur le
 * brouillon (frise, fenêtre Paliers ; recette du 21/12/2026, point 203).
 * D-719 (registre ch. 07, 26/12/2026) : « le cycle ajouté reçoit le schéma avec les valeurs du précédent » — tous les paliers du cycle
 * précédent sont recopiés (critères, valeurs, répétition et jours). [Un seul palier par charge, copié du palier de la charge précédente
 * (D-711) — remplacé.]
 */
function extendedCycleLevels(routineId: string, state: Pick<RoutineLevelState, "levels" | "values">, loadIds: readonly string[]): Pick<RoutineLevelState, "levels" | "values"> | null {
  if (state.levels.length === 0) return null;
  const sorted = [...state.levels].sort((a, b) => a.position - b.position);
  const used = new Set(sorted.map((level) => level.startPhaseId).filter((id): id is string => id != null));
  const firstUsed = loadIds.findIndex((id) => used.has(id));
  if (firstUsed < 0) return null;
  const allMissing = loadIds.filter((id, rank) => rank > firstUsed && !used.has(id));
  if (allMissing.length === 0) return null;
  // D-711 (Hermann, 22/12/2026) : « Cycle ajouté ensuite : un palier « Non atteint » faute de charge est réaffecté à la nouvelle charge
  // avant toute copie du précédent. » Paliers sans charge (données d'avant D-719), dans leur ordre, puis rangés à leur charge.
  const orphans = sorted.filter((level) => level.startPhaseId == null);
  const reassigned = new Map(orphans.slice(0, allMissing.length).map((level, index) => [level.id, allMissing[index]!] as const));
  const rankOfPhase = (id: string | null | undefined) => (id == null ? Number.POSITIVE_INFINITY : loadIds.indexOf(id));
  const ordered = sorted
    .map((level) => (reassigned.has(level.id) ? { ...level, startPhaseId: reassigned.get(level.id)! } : level))
    .map((level, index) => ({ level, index }))
    .sort((a, b) => (a.level.startPhaseId == null || b.level.startPhaseId == null ? a.index - b.index : rankOfPhase(a.level.startPhaseId) - rankOfPhase(b.level.startPhaseId) || a.index - b.index))
    .map(({ level }) => level);
  const missing = allMissing.slice(reassigned.size);
  const values = new Map(state.values);
  const levels = [...ordered];
  for (const phaseId of missing) {
    const rank = loadIds.indexOf(phaseId);
    // Cycle précédent : la dernière charge avant celle-ci qui a des paliers.
    const previousPhase = levels.reduce<string | null>((found, level) => {
      const at = level.startPhaseId == null ? -1 : loadIds.indexOf(level.startPhaseId);
      return at >= 0 && at < rank && (found === null || at > loadIds.indexOf(found)) ? level.startPhaseId! : found;
    }, null);
    const previous = previousPhase === null ? [] : levels.filter((level) => level.startPhaseId === previousPhase);
    const insertAt = previous.length === 0 ? 0 : levels.indexOf(previous[previous.length - 1]!) + 1;
    const schema = previous.length === 0 ? [null] : previous;
    const copies = schema.map((source, k): RoutineLevel => ({
      id: k === 0 ? `${routineId}:cycle:${phaseId}` : `${routineId}:cycle:${phaseId}:${k + 1}`,
      routineId,
      position: 0,
      name: null,
      passValue: k === 0 || source === null ? null : source.passValue,
      passUnit: k === 0 || source === null ? null : source.passUnit,
      startPhaseId: phaseId,
      ...(source?.repetition != null ? { repetition: source.repetition } : {}),
      ...(source?.weekdays != null ? { weekdays: source.weekdays } : {}),
    }));
    levels.splice(insertAt, 0, ...copies);
    copies.forEach((copy, k) => {
      const source = schema[k];
      values.set(copy.id, new Map(source == null ? [] : (values.get(source.id) ?? new Map())));
    });
  }
  return { levels: levels.map((level, index) => ({ ...level, position: index + 1 })), values };
}

/**
 * D-719 (registre ch. 07, 26/12/2026) : « un cycle supprimé emporte ses valeurs (les paliers des cycles suivants glissent) » — les paliers à
 * venir de la charge supprimée sont retirés ; ceux des cycles suivants restent sur leur charge, qui avance d'un rang. Paliers franchis et
 * actif (`frozen` : passage enregistré) inchangés (D-709). `null` : rien à changer.
 * [D-711 (Hermann, 22/12/2026) : les paliers à venir gardent leurs valeurs et glissent d'une charge, le dernier sans charge « Non atteint »
 * (`glidedCycleLevels`) — remplacé par D-719.]
 */
export function droppedCycleLevels(
  state: Pick<RoutineLevelState, "levels" | "values">,
  oldLoadIds: readonly string[],
  newLoadIds: readonly string[],
  frozen: ReadonlySet<string>,
): Pick<RoutineLevelState, "levels" | "values"> | null {
  const kept = new Set(newLoadIds);
  const gone = (level: RoutineLevel) => !frozen.has(level.id) && level.startPhaseId != null && oldLoadIds.includes(level.startPhaseId) && !kept.has(level.startPhaseId);
  if (!state.levels.some(gone)) return null;
  const levels = [...state.levels]
    .sort((a, b) => a.position - b.position)
    .filter((level) => !gone(level))
    .map((level, index) => ({ ...level, position: index + 1 }));
  const ids = new Set(levels.map((level) => level.id));
  return { levels, values: new Map([...state.values].filter(([levelId]) => ids.has(levelId))) };
}

/**
 * D-719 : la routine suit le schéma répété à chaque cycle — programme en cycles et paliers rattachés à une charge. Les paliers d'une
 * routine rattachée avant D-719 sans charge (modes séances, durée, manuel) restent lus avec leurs règles.
 */
export function isCycleSchema(cycleProgram: boolean, levels: readonly Pick<RoutineLevel, "startPhaseId">[]): boolean {
  return cycleProgram && levels.some((level) => level.startPhaseId != null);
}

/**
 * D-719 (registre ch. 07, 26/12/2026) : « Rattachement d'une routine existante qui a des paliers à un programme en cycles : ses paliers
 * deviennent le schéma du cycle ; son P1 démarre au début de chaque charge, ses autres paliers gardent leurs critères ; leurs valeurs sont
 * recopiées dans chaque cycle. » Charges : celles que la routine traverse. Le premier cycle garde les identifiants des paliers (passages
 * et séances déjà réalisées restent liés) ; les suivants reçoivent des copies. `null` : rien à convertir.
 */
export function cycleSchemaFromLevels(routineId: string, state: Pick<RoutineLevelState, "levels" | "values">, loadIds: readonly string[]): Pick<RoutineLevelState, "levels" | "values"> | null {
  if (state.levels.length === 0 || loadIds.length === 0 || isCycleSchema(true, state.levels)) return null;
  const schema = [...state.levels].sort((a, b) => a.position - b.position);
  const levels: RoutineLevel[] = [];
  const values = new Map<string, ReadonlyMap<string, unknown>>();
  loadIds.forEach((phaseId, cycle) => {
    schema.forEach((source, k) => {
      const id = cycle === 0 ? source.id : k === 0 ? `${routineId}:cycle:${phaseId}` : `${routineId}:cycle:${phaseId}:${k + 1}`;
      levels.push({
        ...source,
        id,
        position: levels.length + 1,
        passValue: k === 0 ? null : source.passValue,
        passUnit: k === 0 ? null : source.passUnit,
        startPhaseId: phaseId,
      });
      values.set(id, new Map(state.values.get(source.id) ?? new Map()));
    });
  });
  return { levels, values };
}

/**
 * Recette du 27/12/2026, test n°777 (« Programme sans cycle, rattacher la même routine. OK si ses paliers restent tels quels (P1 après 2
 * séances, P2 après 4), sans ligne « Cycle ». » — KO) ; D-719 (registre ch. 07) : « Autres programmes, avec ou sans phases […] on affecte
 * simplement les paliers tels qu'ils ont été définis ». Routine au schéma d'un programme en cycles (`loadIds` : ses charges) rattachée à un
 * programme sans cycles : ses paliers redeviennent ceux d'un cycle — paliers du premier cycle (identifiants, critères et valeurs gardés),
 * sans charge ; les copies des cycles suivants sont retirées, sauf un palier déjà commencé (`frozen`, D-709). `null` : rien à changer.
 * [Interprétation : premier palier gardé tel que le schéma le règle — sa valeur d'origine, remplacée au rattachement par le début de
 * charge (D-719), n'est pas connue.]
 */
export function levelsFromCycleSchema(
  state: Pick<RoutineLevelState, "levels" | "values">,
  loadIds: readonly string[],
  frozen: ReadonlySet<string>,
): Pick<RoutineLevelState, "levels" | "values"> | null {
  if (!state.levels.some((level) => level.startPhaseId != null && loadIds.includes(level.startPhaseId))) return null;
  const groups = cycleGroups(state.levels);
  const kept = new Set([...(groups[0] ?? []).map((level) => level.id), ...state.levels.filter((level) => frozen.has(level.id)).map((level) => level.id)]);
  const levels = [...state.levels]
    .sort((a, b) => a.position - b.position)
    .filter((level) => kept.has(level.id))
    .map((level, index) => ({ ...level, position: index + 1, startPhaseId: null }));
  return { levels, values: new Map([...state.values].filter(([levelId]) => kept.has(levelId))) };
}

/** D-714 précisé (26/12/2026) : palier d'un créneau (rang) et ses valeurs par séance (`slotLevels`). */
export type SlotLevel = { readonly rank: number; readonly assignments: ReadonlyMap<string, readonly LevelAssignment[]> };
export type SlotLevels = { readonly count: number; readonly slots: ReadonlyMap<string, SlotLevel> };

export class RoutineLevelService {
  constructor(private readonly dependencies: RoutineLevelServiceDependencies) {}

  /**
   * Brouillon du programme (refonte A, 26/12/2026) : le même service lié à la portée d'une transaction — paliers, routines et calendrier
   * lus et écrits dans cette transaction ; ses propres transactions s'y déroulent directement.
   */
  bound(scope: {
    readonly levels: RoutineLevelRepository;
    readonly routine: (routineId: string) => Promise<Routine | null>;
    readonly calendarVersions: (programId: string) => Promise<readonly CalendarVersion[]>;
    /**
     * Performance des listes (règle permanente, décision de Hermann du 27/12/2026 : « Une donnée déjà lue dans le même chargement […] est
     * transmise aux fonctions suivantes, jamais relue ») : historique des exécutions et séances de référence lus une fois pour toute la
     * portée — aucune de ces deux données n'est écrite par le brouillon ni par l'enregistrement du programme.
     */
    readonly shareReads?: boolean;
  }): RoutineLevelService {
    const loadSession = this.dependencies.loadSession;
    return new RoutineLevelService({
      ...this.dependencies,
      levels: scope.levels,
      transaction: (work) => work(scope.levels),
      routine: scope.routine,
      calendarVersions: scope.calendarVersions,
      ...(scope.shareReads === true
        ? { occurrenceExecutions: once(this.dependencies.occurrenceExecutions), ...(loadSession === undefined ? {} : { loadSession: onceBy(loadSession) }) }
        : {}),
    });
  }


  /** Entrée de la dérivation d'une routine (lecture sans écriture). */
  /**
   * Charges que la routine traverse, dans l'ordre ; une routine qui finit « Fin du programme » suit la fin du calendrier donné (D-698), nouvelle
   * charge du brouillon comprise.
   */
  private loadIdsOf(routine: Routine, calendar: ReturnType<typeof computeProgramCalendar>, settingPhases: readonly { readonly id: string; readonly cycle?: "LOAD" | "DELOAD" }[]): string[] {
    return routinePhaseIds(calendar.days, routine.startDate, routine.endMilestone?.kind === "PROGRAM_END" ? calendar.end : routineLastDay(routine)).filter((id) => settingPhases.some((phase) => phase.id === id && isLoadPhase(phase)));
  }

  private async derivationInput(routine: Routine, today: LocalDate, levels: RoutineLevelRepository, executions: readonly OccurrenceExecution[], draftVersions?: readonly CalendarVersion[] | null) {
    // Recette du 27/12/2026 (Hermann : « La ligne Paliers n'apparaît que lorsque Répétition n'est pas égal à Aucune. Il ne doit plus y
    // avoir de paliers, sur la frise, affiché dans le cadre de la routine sélectionnée, ou sur la page de planification ») : routine sans
    // répétition, programme en cycles compris — aucun palier lu. [D-719 : « Aucune » en cycles gardait ses paliers — remplacé.]
    const read = await levels.load(routine.id);
    const stored0 = routine.repetition === null ? { ...read, levels: [], passages: [] } : read;
    const versions = routine.programId != null ? (draftVersions ?? (await this.dependencies.calendarVersions(routine.programId))) : null;
    const calendar = versions !== null ? computeProgramCalendar(versions) : null;
    const settingPhases = versions?.[versions.length - 1]?.setting.phases ?? [];
    const cycleProgram = calendar !== null && isCycleSetting({ phases: settingPhases });
    // D-719 : routine rattachée dans la modale (pas encore enregistrée dans le programme) — ses paliers sont lus comme le schéma du cycle
    // qu'ils deviendront à l'enregistrement (`adoptCycleSchema`).
    const adopting = cycleProgram && stored0.levels.length > 0 && !isCycleSchema(true, stored0.levels) && (await this.dependencies.routine(routine.id))?.programId !== routine.programId;
    const adopted = adopting ? cycleSchemaFromLevels(routine.id, stored0, this.loadIdsOf(routine, calendar!, settingPhases)) : null;
    const loaded = adopted === null ? stored0 : { ...stored0, ...adopted };
    const schema = isCycleSchema(cycleProgram, loaded.levels);
    // Recette du 21/12/2026, point 203 (Hermann : « La nouvelle phase n'a pas son palier immédiatement, il faut enregistrer le programme pour
    // que le palier apparaisse ») : sur le brouillon d'un programme en cycles, la charge ajoutée a déjà son palier (D-711), comme après la coche.
    // [Condition : mode « Par phase » — remplacé par D-719 : paliers rattachés aux charges.]
    const loadIds = draftVersions != null && schema ? this.loadIdsOf(routine, calendar!, settingPhases) : null;
    // D-719 : cycle supprimé dans le brouillon — ses paliers à venir retirés, comme à l'enregistrement (`droppedCycleLevels`). [D-711 du
    // 22/12/2026 : paliers glissés (`glidedCycleLevels`) — remplacé.]
    const savedVersions = loadIds === null || routine.programId == null ? null : await this.dependencies.calendarVersions(routine.programId);
    const dropped =
      savedVersions === null || loadIds === null
        ? null
        : droppedCycleLevels(loaded, (savedVersions[savedVersions.length - 1]?.setting.phases ?? []).filter(isLoadPhase).map((phase) => phase.id), settingPhases.filter(isLoadPhase).map((phase) => phase.id), new Set(loaded.passages.map((passage) => passage.levelId)));
    const droppedState = dropped === null ? loaded : { ...loaded, ...dropped };
    const extended = loadIds === null ? null : extendedCycleLevels(routine.id, droppedState, loadIds);
    const stored = extended === null ? droppedState : { ...droppedState, ...extended };
    const days = new Map<string, LevelCalendarDay>((calendar?.days ?? []).map((day) => [day.date, { rest: day.rest, restMode: day.restMode, phaseId: day.phaseId }]));
    const hasPhases = calendar !== null && calendar.phases.length > 0;
    const completions = levelCompletions(routine, executions, await levels.executionLevels(routine.id));
    // Par phase : début de P1 à sa phase ; sinon Q5-7 A (début actuel de la routine). D-719 : schéma des cycles, P1 au début de sa charge.
    const phased = withPhaseStart(stored, calendar?.days ?? [], routine.startDate, today, hasPhases, schema);
    // D-708 : P1 déclenché après N séances ou une durée — la référence commence au passage `START` (hors schéma des cycles, D-719).
    const { state, referenceStart, referenceCountFrom } =
      phased !== null
        ? schema
          ? withCycleOpeningReference({ ...stored, passages: phased })
          : { state: { ...stored, passages: phased }, referenceStart: null, referenceCountFrom: null }
        : schema
          ? withCycleOpeningReference(withCurrentStart(stored, routine.startDate, today))
          : withReferenceStart(withCurrentStart(stored, routine.startDate, today), today, hasPhases);
    const passages = state.passages;
    const input: LevelDerivationInput = {
      levels: state.levels,
      natures: state.natures,
      passages,
      dayOf: (date) => (calendar === null ? undefined : days.get(date)),
      lastDay: calendar?.end ?? null,
      hasPhases,
      completions,
      today,
      referenceStart,
      referenceCountFrom,
      ...(schema ? { cycleSchema: true } : {}),
    };
    return { state, hasPhases, input };
  }

  /** État, palier actif et passages dérivés (lecture sans écriture). */
  async view(routineId: string, today: LocalDate, levels: RoutineLevelRepository = this.dependencies.levels, draftVersions?: readonly CalendarVersion[] | null, draftRoutine?: Routine | null): Promise<RoutineLevelView | null> {
    const routine = draftRoutine ?? (await this.dependencies.routine(routineId));
    if (routine === null) return null;
    const { state, hasPhases, input } = await this.derivationInput(routine, today, levels, await this.dependencies.occurrenceExecutions(), draftVersions);
    const derivation = deriveLevelPassages(input);
    const activeLevel = state.levels.find((level) => level.id === derivation.activeLevelId) ?? null;
    return { state, derivation, activeLevel, nature: natureOn(state.natures, today, hasPhases), pastIds: pastLevelIds(state.levels, derivation.activeLevelId) };
  }

  /**
   * Synthèse (ligne « Paliers », carte de routine, Journal, Agenda) : nombre de paliers et rang du palier actif ; lecture seule.
   * Recette du 25/12/2026 (cahier, d711-ajout-cycle-v2 — Hermann : « La frise montre le palier. La description de la routine sous la
   * frise ne le montre pas, la routine ne le montre pas ») : `draftVersions` = calendrier du programme ouvert dans sa modale, comme la
   * frise (`levelStarts`) et la fenêtre Paliers — la charge ajoutée sans enregistrer compte déjà son palier (D-711).
   */
  async summary(routineId: string, today: LocalDate, draftVersions?: readonly CalendarVersion[] | null): Promise<RoutineLevelSummary | null> {
    const view = await this.view(routineId, today, this.dependencies.levels, draftVersions);
    if (view === null) return null;
    return { count: view.state.levels.length, activeRank: view.activeLevel?.position ?? null, nature: view.nature };
  }

  /**
   * Agenda (recette du 16/12/2026, points 64 et 65) : rang du palier projeté de chaque créneau du jour et à venir jusqu'à `until`,
   * par clé d'occurrence ; `null` sans palier. Lecture sans écriture. Créneau commencé : palier appliqué à son départ (palier figé,
   * C36), aucune mention s'il a été lancé sans palier (Hermann, 17/12/2026 : « le palier est modifié rétroactivement, ce ne devrait
   * pas être possible. Si la séance a été réalisée alors qu'il n'y avait pas de palier défini, on ne met rien »).
   */
  async projectedRanks(routineId: string, today: LocalDate, until: LocalDate): Promise<ReadonlyMap<string, number> | null> {
    const routine = await this.dependencies.routine(routineId);
    if (routine === null) return null;
    const executions = await this.dependencies.occurrenceExecutions();
    const { state, input } = await this.derivationInput(routine, today, this.dependencies.levels, executions);
    if (state.levels.length === 0) return null;
    const startedKeys = new Set(executions.filter((execution) => execution.routineId === routineId).map((execution) => execution.occurrenceKey));
    const slots = occurrencesBetween(routine, today, until).map((occurrence) => ({ key: occurrence.key, date: occurrence.date, started: startedKeys.has(occurrence.key) }));
    const rankOf = new Map(state.levels.map((level) => [level.id, level.position] as const));
    const ranks = new Map<string, number>();
    const started = new Set(slots.filter((slot) => slot.started).map((slot) => slot.key));
    for (const [key, levelId] of projectSlotLevels(input, slots)) {
      if (started.has(key)) continue;
      const rank = rankOf.get(levelId);
      if (rank !== undefined) ranks.set(key, rank);
    }
    for (const key of started) {
      const frozen = await this.dependencies.levels.occurrenceLevel(routineId, key);
      const rank = frozen === null ? undefined : rankOf.get(frozen);
      if (rank !== undefined) ranks.set(key, rank);
    }
    return ranks;
  }

  /**
   * Frise au jour (D-703, « Paliers sur la frise ») : rang et date de début de chaque palier jusqu'à `until`, par ordre de date ;
   * `null` sans palier. Lecture sans écriture (`projectLevelStarts`).
   */
  /**
   * Recette du 20/12/2026 (Hermann : « Le premier palier s'affiche, pas les deux autres. Sur le plan. ») : `draftVersions` = calendrier
   * du programme ouvert dans sa modale (phases du brouillon, pas encore enregistrées), comme la fenêtre Paliers. [Calendrier enregistré
   * seul — P2 et suivants absents tant que les phases ne sont pas enregistrées.]
   */
  /**
   * Recette du 25/12/2026, M (Hermann : « Rattacher une routine […] : pas de paliers sur la frise, 2 paliers déjà existants affichés
   * dans le cadre de la routine ») : `draftRoutine` = routine rattachée dans la modale, pas encore enregistrée dans le programme —
   * ses paliers (gardés par une routine détachée, D-635) sont projetés comme ceux des routines enregistrées.
   */
  async levelStarts(routineId: string, today: LocalDate, until: LocalDate, draftVersions?: readonly CalendarVersion[] | null, draftRoutine?: Routine | null): Promise<readonly LevelStart[] | null> {
    return (await this.levelOutlook(routineId, today, until, draftVersions, draftRoutine))?.starts ?? null;
  }

  /**
   * D-727 (Hermann, 29/12/2026, carte de la routine sélectionnée : « avec paliers, « Palier 2 en cours » puis en gris « Palier 3 dans 4
   * séances » (ou « dans 2 semaines » ; rien après le dernier palier) ») : débuts des paliers de la frise (`levelStarts`, mêmes règles,
   * même lecture), plus le rang du palier actif (numérotation de la frise) et le prochain début après aujourd'hui avec le nombre de
   * créneaux non commencés d'ici là. Aucune règle nouvelle : la projection est celle de la frise (`projectLevelStarts`).
   */
  async levelOutlook(routineId: string, today: LocalDate, until: LocalDate, draftVersions?: readonly CalendarVersion[] | null, draftRoutine?: Routine | null): Promise<LevelOutlook | null> {
    const routine = draftRoutine ?? (await this.dependencies.routine(routineId));
    if (routine === null) return null;
    const executions = await this.dependencies.occurrenceExecutions();
    const { state, input } = await this.derivationInput(routine, today, this.dependencies.levels, executions, draftVersions);
    if (state.levels.length === 0) return null;
    // D-719 (Hermann, 26/12/2026, recette : « P1 apparaît au début de chaque charge, et P2 après 4 séances de P1, dans chaque cycle ») :
    // paliers renumérotés dans chaque cycle.
    const rankOf = new Map(state.levels.map((level) => [level.id, input.cycleSchema === true ? (rankInCycle(state.levels, level.id) ?? level.position) : level.position] as const));
    const activeId = deriveLevelPassages(input).activeLevelId;
    const active = activeId === null ? null : (rankOf.get(activeId) ?? null);
    // Hermann, 18/12/2026 : « Manuellement : par définition on ne sait pas quand le palier sera déclenché, il ne faut donc pas en
    // afficher sur le plan » — aucun palier sur la frise en mode Manuel. [P1 affiché à son début — remplacé.]
    // D-719 : schéma des cycles — le premier palier de chaque cycle commence au début de sa charge, date connue.
    if (input.cycleSchema !== true && natureOn(state.natures, today, input.hasPhases) === "MANUAL") return { starts: [], active, next: null };
    const startedKeys = new Set(executions.filter((execution) => execution.routineId === routineId).map((execution) => execution.occurrenceKey));
    const slots = occurrencesBetween(routine, today, until).map((occurrence) => ({ key: occurrence.key, date: occurrence.date, started: startedKeys.has(occurrence.key) }));
    const starts: LevelStart[] = [];
    for (const passage of projectLevelStarts(input, slots, until)) {
      const rank = rankOf.get(passage.levelId);
      if (rank !== undefined && passage.effectiveOn <= until) starts.push({ rank, date: passage.effectiveOn });
    }
    starts.sort((a, b) => (a.date === b.date ? a.rank - b.rank : a.date.localeCompare(b.date)));
    const upcoming = starts.find((start) => start.date > today);
    const next =
      upcoming === undefined
        ? null
        : { rank: upcoming.rank, date: upcoming.date, sessions: slots.filter((slot) => !slot.started && slot.date >= today && slot.date < upcoming.date).length };
    return { starts, active, next };
  }

  /** Niveaux de la famille du Mouvement (rang 1 = le plus facile) ; `[]` sans famille. */
  private async familyOf(movementId: string): Promise<readonly MovementLevelChoice[]> {
    const movement = (await this.dependencies.movement?.(movementId)) ?? null;
    if (movement === null || movement.levelGroup === null || this.dependencies.movementFamily === undefined) return [];
    const members = await this.dependencies.movementFamily(movement.levelGroup.groupId);
    return members.map((member, index) => ({ id: member.id, name: member.name, rank: index + 1 }));
  }

  /** Paramètre « Niveau » complété des niveaux de sa famille (C46 ; Hermann, 14/12/2026). */
  private async withMovementLevels(parameters: readonly EligibleParameter[]): Promise<EligibleParameter[]> {
    const result: EligibleParameter[] = [];
    for (const parameter of parameters) {
      if (parameter.parameterKey !== "MOVEMENT" || typeof parameter.reference !== "string") result.push(parameter);
      else result.push({ ...parameter, movementLevels: await this.familyOf(parameter.reference) });
    }
    return result;
  }

  /**
   * Données de la matrice (lecture sans écriture). Recette du 18/12/2026 (point 145, constats i et j : « après avoir créé ou modifié des
   * phases dans l'écran du Programme, la modale des phases n'est pas mise à jour dans l'écran Palier ») : `draftVersionsOf` donne le
   * calendrier du programme en cours de modification ; phases, « Non atteint » et dérivation le lisent à la place du calendrier
   * enregistré.
   */
  async editor(routineId: string, today: LocalDate, draftVersionsOf?: (programId: string) => readonly CalendarVersion[] | null, draftRoutine?: Routine | null): Promise<RoutineLevelEditor | null> {
    // Constats g et h (18/12/2026) : routine telle que réglée dans la planification ouverte, même non validée.
    const stored = await this.dependencies.routine(routineId);
    // Routine enregistrée : ses créneaux modifiés (`overrides`) restent ; le reste vient de la planification.
    const routine = draftRoutine == null ? stored : { ...draftRoutine, overrides: draftRoutine.overrides ?? stored?.overrides };
    const draftVersions = routine?.programId != null ? (draftVersionsOf?.(routine.programId) ?? null) : null;
    const view = await this.view(routineId, today, this.dependencies.levels, draftVersions, draftRoutine == null ? null : routine);
    if (routine === null || view === null) return null;
    const sessions: { sessionId: string; name: string; parameters: EligibleParameter[] }[] = [];
    const names = new Map<string, string>();
    for (const sessionId of [...new Set(routine.entries.map((entry) => entry.sessionId))]) {
      const session = (await this.dependencies.loadSession?.(sessionId)) ?? null;
      if (session === null) continue;
      names.set(sessionId, session.name);
      sessions.push({ sessionId, name: session.name, parameters: await this.withMovementLevels(eligibleParameters(session)) });
    }
    const versions = routine.programId != null ? (draftVersions ?? (await this.dependencies.calendarVersions(routine.programId))) : [];
    const calendar = routine.programId != null ? computeProgramCalendar(versions) : null;
    const activeId = view.activeLevel?.id ?? null;
    const passages = [...view.state.passages, ...view.derivation.passages];
    const programName = routine.programId != null ? ((await this.dependencies.programName?.(routine.programId)) ?? null) : null;
    const settingPhases = versions[versions.length - 1]?.setting.phases ?? [];
    const phaseNames = settingPhases.map((phase) => (phase.name === undefined || phase.name.trim() === "" ? (programName ?? "") : phase.name));
    // Phase d'une date : celle du premier jour qui en a une à partir de cette date (un repos intégré appartient à sa phase, un repos
    // inséré à aucune), sinon la dernière. [Premier jour actif — remplacé par D-705, comme la dérivation (`phaseFrom`).]
    const phaseIndexOf = (phaseId: string | null): number => settingPhases.findIndex((phase) => phase.id === phaseId);
    const phaseIndexAt = (date: LocalDate): number | null => {
      if (calendar === null) return null;
      const day = calendar.days.find((candidate) => candidate.date >= date && candidate.phaseId !== null) ?? [...calendar.days].reverse().find((candidate) => candidate.phaseId !== null);
      const index = day === undefined ? -1 : phaseIndexOf(day.phaseId);
      return index < 0 ? null : index;
    };
    const hasPhases = calendar !== null && calendar.phases.length > 0;
    const levelTriggerNature = new Map<string, LevelNature>();
    for (const passage of passages) if (passage.effectiveOn <= today) levelTriggerNature.set(passage.levelId, natureOn(view.state.natures, passage.effectiveOn, hasPhases));
    const levelPhaseIndex = new Map<string, number>();
    for (const passage of passages) {
      const index = phaseIndexAt(passage.effectiveOn);
      if (index !== null) levelPhaseIndex.set(passage.levelId, index);
    }
    // D-705, Par phase : phases de la routine, de son premier jour à son dernier (P1 se règle dès la phase où commence la routine).
    // [Du départ du premier palier — remplacé.]
    // D-711 : programme en cycles — « La roulette des phases ne propose que les phases de charge. Aucune colonne ni palier « Allégée ». »
    const cycles = isCycleSetting({ phases: settingPhases });
    const routinePhases = routinePhaseIds(calendar?.days ?? [], routine.startDate, routineLastDay(routine))
      .map(phaseIndexOf)
      .filter((index) => index >= 0 && (!cycles || isLoadPhase(settingPhases[index]!)));
    // D-719 (registre ch. 07, Hermann, 26/12/2026) : aucun palier par défaut ; le premier palier ajouté crée le schéma (fenêtre Paliers).
    // [D-711 : nouvelle routine d'un programme en cycles — paliers créés d'office, présentés avant la création — remplacé.]
    const shownView = view;
    const currentDeload = routine.deload === undefined || routine.deload.length === 0 ? null : [...routine.deload].sort((a, b) => a.from.localeCompare(b.from)).at(-1)!.mode;
    const cycleSchema = isCycleSchema(cycles, shownView.state.levels);
    return {
      routineId,
      routineName: routineDisplayName(routine, (sessionId) => names.get(sessionId)),
      planningReference: routine.repetition,
      planningFallback: weekdayOf(routine.startDate),
      programName,
      phaseNames,
      programId: routine.programId ?? null,
      phaseIds: settingPhases.map((phase) => phase.id),
      levelPhaseIndex,
      todayPhaseIndex: phaseIndexAt(today),
      routinePhases,
      levelTriggerNature,
      hasPhases,
      view: shownView,
      ...(cycles ? { deloadMode: currentDeload } : {}),
      // D-719 : charges du programme dès qu'il est en cycles (le premier palier ajouté crée le schéma, `startCycleSchema`).
      ...(cycleSchema ? { cycleSchema: true } : {}),
      ...(cycles ? { cycleLoadIds: settingPhases.filter(isLoadPhase).map((phase) => phase.id) } : {}),
      activeSince: passages.find((passage) => passage.levelId === activeId)?.effectiveOn ?? null,
      sessions,
    };
  }

  /** Enregistre les passages dérivés dans la transaction fournie (point d'écriture, T3). Renvoie le palier actif. */
  async consolidateIn(levels: RoutineLevelRepository, routineId: string, now: string): Promise<RoutineLevel | null> {
    const view = await this.view(routineId, localDateOf(now), levels);
    if (view === null) return null;
    if (view.derivation.passages.length > 0) {
      const reference = await this.reference(routineId, view.state.parameters);
      await levels.recordPassages(
        routineId,
        view.derivation.passages.map((passage): StoredLevelPassage => ({ ...passage, notedAt: now, reference })),
      );
    }
    await this.refreshScheduleIn(levels, routineId, localDateOf(now));
    return view.activeLevel;
  }

  /**
   * D-713 (Hermann, 21/12/2026) : planification datée de la routine recalculée à partir d'aujourd'hui — « Les créneaux à venir suivent la
   * planification du palier en vigueur à leur date. Quand la date de passage est connue (modes temps passé et début de phase), les créneaux
   * de chaque palier sont posés d'avance ; quand elle ne l'est pas (N séances, Manuel), les créneaux à venir suivent le palier actif et
   * sont recalculés au passage. Les créneaux passés et les séances réalisées ne changent pas. » Appelée à chaque point d'écriture des
   * paliers (consolidation : départ et fin de séance, passage manuel, programme ; enregistrement de la matrice).
   */
  async refreshScheduleIn(levels: RoutineLevelRepository, routineId: string, today: LocalDate): Promise<void> {
    const routine = await this.dependencies.routine(routineId);
    if (routine === null) return;
    const stored = await levels.schedule(routineId);
    const state = await levels.load(routineId);
    if (routine.repetition === null || state.levels.length === 0) {
      if (stored.length > 0) await levels.setSchedule(routineId, mergeLevelSchedule(stored, [{ from: today }], today));
      return;
    }
    const executions = await this.dependencies.occurrenceExecutions();
    const { input } = await this.derivationInput(routine, today, levels, executions);
    const levelOf = (levelId: string | null) => (levelId === null ? undefined : input.levels.find((level) => level.id === levelId));
    const active = levelOf(deriveLevelPassages(input).activeLevelId);
    const desired: LevelScheduleSegment[] = [active === undefined ? { from: today } : scheduleSegment(today, active)];
    const horizon = input.lastDay ?? routineLastDay(routine);
    if (horizon !== null && horizon > today) {
      for (const passage of deriveLevelPassages({ ...input, today: horizon }).passages) {
        if (passage.effectiveOn <= today) continue;
        const nature = natureOn(input.natures, passage.effectiveOn, input.hasPhases);
        // D-719 : schéma des cycles — début de charge (premier palier) et temps passé : dates connues ; N séances : au passage.
        // D-719 corrigé : premier palier réglé à N séances — au passage, comme les suivants.
        const opening = input.cycleSchema === true && opensCycle(input.levels, passage.levelId) && !((levelOf(passage.levelId)?.passValue ?? 0) >= 1 && nature === "SESSIONS");
        const known = input.cycleSchema === true ? opening || nature === "DURATION" : nature === "DURATION" || nature === "PHASE_TRANSITION";
        if (!known) continue;
        const level = levelOf(passage.levelId);
        if (level !== undefined) desired.push(scheduleSegment(passage.effectiveOn, level));
      }
    }
    await levels.setSchedule(routineId, mergeLevelSchedule(stored, desired, today));
  }

  /** D-713 : planification datée de ces routines recalculée (programme enregistré : calendrier et dates changés). */
  async refreshSchedules(routineIds: readonly string[], now: string): Promise<void> {
    const today = localDateOf(now);
    for (const routineId of routineIds) await this.dependencies.transaction((levels) => this.refreshScheduleIn(levels, routineId, today));
  }

  /** D-713 : fin de séance — passages consolidés (N séances : recalcul des créneaux au passage). */
  async consolidateAfterExecution(executionId: string, now: string): Promise<void> {
    const routineId = await this.routineOfExecution(executionId);
    if (routineId !== null) await this.consolidate(routineId, now);
  }

  async consolidate(routineId: string, now: string): Promise<RoutineLevel | null> {
    return this.dependencies.transaction((levels) => this.consolidateIn(levels, routineId, now));
  }

  /**
   * Enregistre la matrice et la nature (modification des paliers, point d'écriture) : consolidation préalable (A-P2 : passages de
   * l'ancienne nature avant la modification), nature datée du jour (Q5-6 A), premier palier activé à l'enregistrement ou au début de
   * la routine (Q5-7 A), modification du palier actif tracée (§ 2.4).
   */
  /** D-705, Par phase : un palier sans phase (`startPhaseId` absent) reçoit la sienne dans l'ordre, comme la migration 067. */
  private async withDefaultPhases(routine: Routine, input: LevelMatrixInput): Promise<LevelMatrixInput> {
    if (input.nature !== "PHASE_TRANSITION" || routine.programId == null || input.levels.every((level) => level.startPhaseId !== undefined)) return input;
    const calendar = computeProgramCalendar(await this.dependencies.calendarVersions(routine.programId));
    const phases = levelPhasesInOrder(input.levels, routinePhaseIds(calendar.days, routine.startDate, routineLastDay(routine)), (levelId) => input.levels.find((level) => level.id === levelId)?.startPhaseId);
    return { ...input, levels: input.levels.map((level) => (level.startPhaseId !== undefined ? level : { ...level, startPhaseId: phases.get(level.id) ?? null })) };
  }

  private async firstLevelStart(routine: Routine, levels: readonly RoutineLevel[], nature: LevelNature, today: LocalDate): Promise<LocalDate | null> {
    const first = levels[0];
    if (first?.startPhaseId === undefined || routine.programId == null) return firstLevelActivation(routine.startDate, today);
    const versions = await this.dependencies.calendarVersions(routine.programId);
    // D-719 : schéma des cycles — P1 au début de sa charge, quel que soit le mode des paliers suivants.
    const schema = isCycleSchema(isCycleSetting({ phases: versions[versions.length - 1]?.setting.phases ?? [] }), levels);
    if (nature !== "PHASE_TRANSITION" && !schema) return firstLevelActivation(routine.startDate, today);
    if (first.startPhaseId === null) return null;
    const calendar = computeProgramCalendar(versions);
    return phaseStartDate(calendar.days, first.startPhaseId, routine.startDate);
  }

  /**
   * D-711 : paliers créés d'office à la création d'une routine d'un programme en cycles (aucun palier enregistré) — un par phase de charge
   * que la routine traverse. Sans effet hors programme en cycles ou si la routine a déjà des paliers.
   * Recette du 20/12/2026 (Hermann : « les paliers sont créés lors de la création d'une routine dans le programme, mais ne sont pas
   * sauvegardés ») : `draftVersionsOf` donne le calendrier du programme en cours de modification — un programme en création est
   * enregistré sans ses phases au premier « Planifier une séance » ; ses charges n'existent que dans le brouillon. [Calendrier enregistré
   * seul — aucun palier créé.]
   */
  async createCycleLevels(routineId: string, now: string, draftVersionsOf?: (programId: string) => readonly CalendarVersion[] | null): Promise<void> {
    const today = localDateOf(now);
    const routine = await this.dependencies.routine(routineId);
    if (routine === null || routine.programId == null) return;
    if ((await this.dependencies.levels.load(routineId)).levels.length > 0) return;
    const editor = await this.editor(routineId, today, draftVersionsOf);
    if (editor === null || editor.deloadMode === undefined) return;
    const loadIds = editor.routinePhases.map((index) => editor.phaseIds[index]!).filter((id) => id !== undefined);
    if (loadIds.length === 0) return;
    await this.saveMatrix(routineId, cycleLevelMatrix(routineId, loadIds, editor.sessions, today), now);
  }

  /**
   * D-711 : « Cycle ajouté : […] la nouvelle charge reçoit un palier qui reprend les valeurs de la précédente. » — pour chaque routine du
   * programme en cycles qui a des paliers Par phase, un palier ajouté à la fin pour toute phase de charge à venir sans palier, copié du
   * dernier palier. Un cycle supprimé laisse son palier sans phase (« Non atteint », D-705, `clearVanishedPhases`).
   */
  async extendCycleLevels(routineIds: readonly string[], now: string): Promise<void> {
    const today = localDateOf(now);
    for (const routineId of routineIds) {
      const editor = await this.editor(routineId, today);
      // D-719 : routine au schéma des cycles (paliers rattachés aux charges). [Mode « Par phase » — remplacé.]
      if (editor === null || editor.deloadMode === undefined || editor.cycleSchema !== true) continue;
      const state = editor.view.state;
      const extended = extendedCycleLevels(routineId, state, editor.routinePhases.map((index) => editor.phaseIds[index]!));
      if (extended === null) continue;
      await this.saveMatrix(routineId, { levels: extended.levels, parameters: state.parameters, values: extended.values, nature: editor.view.nature }, now);
    }
  }

  /**
   * D-719 : routines rattachées à un programme en cycles avec des paliers hors schéma — leurs paliers deviennent le schéma du cycle
   * (`cycleSchemaFromLevels`), enregistré. Appelé pour les routines rattachées par l'enregistrement du programme ; les routines rattachées
   * avant D-719 ne sont pas converties.
   */
  async adoptCycleSchema(routineIds: readonly string[], now: string): Promise<void> {
    const today = localDateOf(now);
    for (const routineId of routineIds) {
      const editor = await this.editor(routineId, today);
      if (editor === null || editor.deloadMode === undefined || editor.cycleSchema === true) continue;
      const state = editor.view.state;
      const adopted = cycleSchemaFromLevels(routineId, state, editor.routinePhases.map((index) => editor.phaseIds[index]!).filter((id) => id !== undefined));
      if (adopted === null) continue;
      await this.saveMatrix(routineId, { levels: adopted.levels, parameters: state.parameters, values: adopted.values, nature: editor.view.nature, planningTracked: state.planningTracked }, now);
    }
  }

  async saveMatrix(routineId: string, given: LevelMatrixInput, now: string): Promise<void> {
    const today = localDateOf(now);
    await this.dependencies.transaction(async (levels) => {
      const routine = await this.dependencies.routine(routineId);
      if (routine === null) return;
      const input = await this.withDefaultPhases(routine, given);
      await this.consolidateIn(levels, routineId, now);
      // D-708 : passages enregistrés (la vue retire le passage `START` tant que la référence s'exécute).
      const recorded = (await levels.load(routineId)).passages.length;
      const before = await this.view(routineId, today, levels);
      await levels.saveMatrix(routineId, input, now);
      if (before === null || before.nature !== input.nature) await levels.setNature(routineId, { effectiveFrom: today, nature: input.nature });
      const ordered = [...input.levels].sort((a, b) => a.position - b.position);
      // D-705, Par phase : P1 commence au début de sa phase (au plus tôt le début de la routine) ; sans phase (« Non atteint ») :
      // aucun passage. Autres modes : Q5-7 A, inchangé.
      const startOn = await this.firstLevelStart(routine, ordered, input.nature, today);
      if (ordered.length > 0 && startOn !== null && recorded === 0) {
        const reference = await this.reference(routineId, input.parameters);
        await levels.recordPassages(routineId, [{ levelId: ordered[0]!.id, effectiveOn: startOn, origin: "START", notedAt: now, reference }]);
      }
      const active = before?.activeLevel;
      if (active != null) {
        const previous = before!.state.values.get(active.id) ?? new Map();
        const next = input.values.get(active.id) ?? new Map();
        if (!sameValues(previous, next)) {
          await levels.recordEvent({
            id: `${routineId}:${now}:active`,
            routineId,
            kind: "ACTIVE_EDITED",
            executionId: null,
            payload: { levelId: active.id, before: Object.fromEntries(previous), after: Object.fromEntries(next) },
            at: now,
          });
        }
      }
      // D-713 : palier actif modifié — ses créneaux à venir à partir d'aujourd'hui ; paliers à venir posés d'avance s'ils sont datés.
      await this.refreshScheduleIn(levels, routineId, today);
    });
  }

  /**
   * Lot 5, étape 5B (plan détaillé § 1.2, étape 2) : palier à appliquer au lancement d'une séance de la routine du lien — palier figé
   * au départ du créneau s'il est déjà commencé (parcours entamé, C36), sinon palier actif au lancement, y compris pour un rattrapage
   * (Q5-2 A). Valeurs des seuls paramètres suivis de cette séance ; « — » (aucune valeur) laisse la référence. Lecture sans écriture.
   */
  async launchLevel(link: OccurrenceLink | null, sessionId: string, now: string): Promise<{ readonly levelId: string; readonly assignments: readonly LevelAssignment[] } | null> {
    if (link === null) return null;
    const levels = this.dependencies.levels;
    const frozen = await levels.occurrenceLevel(link.routineId, link.occurrenceKey);
    const today = localDateOf(now);
    const view = await this.view(link.routineId, today);
    if (view === null) return null;
    // Recette du 17/12/2026 (Hermann : « les paramètres ne sont pas repris dans le déplié mais aussi dans l'écran de démarrage de
    // séance et pendant son exécution » ; correction acceptée le 17/12/2026) : créneau du jour ou à venir non commencé — palier projeté
    // à sa date, celui que l'Agenda affiche. [Palier actif d'aujourd'hui pour tout créneau non commencé (plan détaillé § 1.2, Q5-2 A)
    // — remplacé pour les créneaux du jour et à venir ; un rattrapage garde le palier actif.]
    let levelId = frozen;
    const keyDate = link.occurrenceKey.slice(0, 10);
    const slotDate = link.expectedDate ?? keyDate;
    // D-707 (registre ch. 07 ; Hermann, 17/12/2026 : « Un palier passé devrait conserver ses paramètres ») : créneau passé non
    // commencé (rattrapage) — palier en cours à la date du créneau, passages enregistrés et dérivés compris ; aucun palier à cette
    // date : séance de référence. Seule la date de référence change ; aucun passage n'est écrit. [Palier actif le jour du lancement
    // (Q5-2 A) — remplacé.]
    if (levelId === null && slotDate < today) return this.launchAt(view, levelAtDate(view, slotDate), sessionId);
    if (levelId === null) {
      const routine = await this.dependencies.routine(link.routineId);
      const until = [keyDate, slotDate].sort()[1]!;
      if (routine !== null && until >= today) levelId = (await this.projectedLevelIds(routine, today, until)).ids.get(link.occurrenceKey) ?? null;
    }
    levelId = levelId ?? view.activeLevel?.id ?? null;
    if (levelId === null) return null;
    return { levelId, assignments: await this.assignmentsOf(view.state, levelId, sessionId) };
  }

  private async launchAt(view: RoutineLevelView, levelId: string | null, sessionId: string): Promise<{ readonly levelId: string; readonly assignments: readonly LevelAssignment[] } | null> {
    if (levelId === null) return null;
    return { levelId, assignments: await this.assignmentsOf(view.state, levelId, sessionId) };
  }

  /**
   * Recette du 17/12/2026 (autres remarques, a) : instantané des paliers des routines du programme à l'ouverture de sa modale, et
   * retour à cet instantané quand la modale est annulée. `null` : non pris en charge.
   */
  /**
   * Hermann, 02/01/2027 (programme changé pour « Aucun », routine commencée — scission) : la suite hors programme reprend les paliers
   * de la routine d'origine — paliers, paramètres suivis et valeurs, natures, passages (palier actif conservé) et planification datée ;
   * identifiants recréés (`<routine>:<identifiant d'origine>`). Sans palier : rien.
   */
  async copyLevels(fromRoutineId: string, toRoutineId: string, now: string): Promise<void> {
    await this.dependencies.transaction(async (levels) => {
      const state = await levels.load(fromRoutineId);
      if (state.levels.length === 0) return;
      const levelId = (id: string) => `${toRoutineId}:${id}`;
      const parameterId = (id: string) => `${toRoutineId}:${id}`;
      const values = new Map<string, ReadonlyMap<string, unknown>>();
      for (const [level, byParameter] of state.values) values.set(levelId(level), new Map([...byParameter].map(([parameter, value]) => [parameterId(parameter), value] as const)));
      await levels.saveMatrix(
        toRoutineId,
        {
          levels: state.levels.map((level) => ({ ...level, id: levelId(level.id), routineId: toRoutineId })),
          parameters: state.parameters.map((parameter) => ({ ...parameter, id: parameterId(parameter.id), routineId: toRoutineId })),
          values,
          ...(state.planningTracked === undefined ? {} : { planningTracked: state.planningTracked }),
        },
        now,
      );
      for (const nature of state.natures) await levels.setNature(toRoutineId, nature);
      if (state.passages.length > 0) await levels.recordPassages(toRoutineId, state.passages.map((passage) => ({ ...passage, levelId: levelId(passage.levelId) })));
      const schedule = await levels.schedule(fromRoutineId);
      if (schedule.length > 0) await levels.setSchedule(toRoutineId, schedule);
    });
  }

  async snapshot(routineIds: readonly string[]): Promise<RoutineLevelsSnapshot | null> {
    return (await this.dependencies.levels.snapshot?.(routineIds)) ?? null;
  }

  async restore(snapshot: RoutineLevelsSnapshot): Promise<void> {
    await this.dependencies.transaction(async (levels) => {
      await levels.restore?.(snapshot);
    });
  }

  /** Valeurs d'un palier pour une séance de la routine (paramètres suivis ; « — » laisse la référence). */
  private async assignmentsOf(state: RoutineLevelState, levelId: string, sessionId: string): Promise<LevelAssignment[]> {
    const values = state.values.get(levelId) ?? new Map<string, unknown>();
    const assignments: LevelAssignment[] = [];
    for (const parameter of state.parameters) {
      if (parameter.sessionId !== sessionId || !values.has(parameter.id)) continue;
      const value = values.get(parameter.id);
      assignments.push({ elementId: parameter.elementId, parameterKey: parameter.parameterKey as LevelParameterKey, value: parameter.parameterKey === "MOVEMENT" ? await this.resolveMovement(value) : value });
    }
    return assignments;
  }

  /** Palier projeté de chaque créneau non commencé de `today` à `until`, par clé d'occurrence (lecture sans écriture). */
  private async projectedLevelIds(routine: Routine, today: LocalDate, until: LocalDate): Promise<{ readonly state: RoutineLevelState; readonly ids: ReadonlyMap<string, string> }> {
    const executions = await this.dependencies.occurrenceExecutions();
    const { state, input } = await this.derivationInput(routine, today, this.dependencies.levels, executions);
    const startedKeys = new Set(executions.filter((execution) => execution.routineId === routine.id).map((execution) => execution.occurrenceKey));
    const slots = occurrencesBetween(routine, today, until).map((occurrence) => ({ key: occurrence.key, date: occurrence.date, started: startedKeys.has(occurrence.key) }));
    const ids = new Map<string, string>();
    for (const [key, levelId] of projectSlotLevels(input, slots)) if (!startedKeys.has(key)) ids.set(key, levelId);
    return { state, ids };
  }

  /**
   * Agenda, carte dépliée (recette du 17/12/2026, Hermann : « Agenda : valeurs du palier absentes du déplié » ; correction acceptée
   * le 17/12/2026) : valeurs du palier projeté de chaque créneau du jour et à venir non commencé, par clé d'occurrence puis par
   * séance ; seuls les créneaux dont le palier change une valeur y figurent. `null` sans palier. Lecture sans écriture.
   */
  async projectedAssignments(routineId: string, today: LocalDate, until: LocalDate): Promise<ReadonlyMap<string, ReadonlyMap<string, readonly LevelAssignment[]>> | null> {
    const routine = await this.dependencies.routine(routineId);
    if (routine === null) return null;
    const { state, ids } = await this.projectedLevelIds(routine, today, until);
    if (state.levels.length === 0) return null;
    const sessionIds = [...new Set(state.parameters.map((parameter) => parameter.sessionId))];
    const byLevel = new Map<string, ReadonlyMap<string, readonly LevelAssignment[]>>();
    const result = new Map<string, ReadonlyMap<string, readonly LevelAssignment[]>>();
    for (const [key, levelId] of ids) {
      let sessions = byLevel.get(levelId);
      if (sessions === undefined) {
        const entries = new Map<string, readonly LevelAssignment[]>();
        for (const sessionId of sessionIds) {
          const assignments = await this.assignmentsOf(state, levelId, sessionId);
          if (assignments.length > 0) entries.set(sessionId, assignments);
        }
        sessions = entries;
        byLevel.set(levelId, sessions);
      }
      if (sessions.size > 0) result.set(key, sessions);
    }
    return result;
  }

  /**
   * D-714 précisé (registre ch. 07, 26/12/2026 ; Hermann : « Agenda : le détail déplié affiche les valeurs du palier en vigueur à la date
   * du créneau (D-707), le même palier que l'étiquette « Palier N » de la carte » ; « Historique, séance manquée : les valeurs prévues de
   * son palier ») : palier de chaque créneau demandé et ses valeurs par séance, en un seul calcul — l'étiquette et le détail ne peuvent
   * plus diverger. Même règle que le lancement (`launchLevel`) : créneau commencé — palier figé à son départ (C36), rien s'il a été lancé
   * sans palier (Hermann, 17/12/2026) ; créneau passé non commencé — palier en cours à sa date (D-707) ; créneau du jour ou à venir —
   * palier projeté à sa date. `null` sans palier. Lecture sans écriture.
   */
  async slotLevels(routineId: string, today: LocalDate, slots: readonly { readonly key: string; readonly date: LocalDate }[]): Promise<SlotLevels | null> {
    const routine = await this.dependencies.routine(routineId);
    if (routine === null) return null;
    const view = await this.view(routineId, today);
    if (view === null || view.state.levels.length === 0) return null;
    const executions = await this.dependencies.occurrenceExecutions();
    const started = new Set(executions.filter((execution) => execution.routineId === routineId).map((execution) => execution.occurrenceKey));
    const future = slots.filter((slot) => !started.has(slot.key) && slot.date >= today);
    const until = future.reduce<LocalDate>((last, slot) => (slot.date > last ? slot.date : last), today);
    const projected = future.length === 0 ? new Map<string, string>() : (await this.projectedLevelIds(routine, today, until)).ids;
    const rankOf = new Map(view.state.levels.map((level) => [level.id, level.position] as const));
    const sessionIds = [...new Set(view.state.parameters.map((parameter) => parameter.sessionId))];
    const valuesOf = new Map<string, ReadonlyMap<string, readonly LevelAssignment[]>>();
    const result = new Map<string, SlotLevel>();
    for (const slot of slots) {
      const levelId = started.has(slot.key)
        ? await this.dependencies.levels.occurrenceLevel(routineId, slot.key)
        : slot.date < today
          ? levelAtDate(view, slot.date)
          : (projected.get(slot.key) ?? view.activeLevel?.id ?? null);
      const rank = levelId === null ? undefined : rankOf.get(levelId);
      if (levelId === null || rank === undefined) continue;
      let sessions = valuesOf.get(levelId);
      if (sessions === undefined) {
        const entries = new Map<string, readonly LevelAssignment[]>();
        for (const sessionId of sessionIds) {
          const assignments = await this.assignmentsOf(view.state, levelId, sessionId);
          if (assignments.length > 0) entries.set(sessionId, assignments);
        }
        sessions = entries;
        valuesOf.set(levelId, sessions);
      }
      result.set(slot.key, { rank, assignments: sessions });
    }
    return { count: view.state.levels.length, slots: result };
  }

  /**
   * Règle permanente de performance des listes (Hermann, 27/12/2026 : « La performance s'est dégradée sérieusement sur l'ensemble […]
   * de l'affichage des listes ») : même service, lisant les paliers, paliers figés, paliers des exécutions et calendriers de
   * `routines` lus d'avance en lot (`IN (…)`), les routines et les exécutions déjà lues par l'écran (`agendaData`, `journalData`),
   * et chaque Mouvement résolu une fois. Les calculs (`slotLevels`, `summary`) sont ceux du service, inchangés. [Toutes ces lectures
   * faites par routine, l'historique relu trois fois chacune — remplacé ; choix technique.]
   */
  private async prefetched(routines: readonly Routine[], executions: readonly OccurrenceExecution[]): Promise<RoutineLevelService> {
    const deps = this.dependencies;
    const repository = deps.levels;
    const ids = routines.map((routine) => routine.id);
    const programIds = [...new Set(routines.flatMap((routine) => (routine.programId == null ? [] : [routine.programId])))];
    const perRoutine = async <T>(read: (routineId: string) => Promise<T>) => new Map<string, T>(await Promise.all(ids.map(async (id) => [id, await read(id)] as const)));
    const [states, executionLevels, occurrenceLevels, versions] = await Promise.all([
      repository.loadMany !== undefined ? repository.loadMany(ids) : perRoutine((id) => repository.load(id)),
      repository.executionLevelsMany !== undefined ? repository.executionLevelsMany(ids) : perRoutine((id) => repository.executionLevels(id)),
      repository.occurrenceLevelsMany !== undefined ? repository.occurrenceLevelsMany(ids) : Promise.resolve(null),
      deps.calendarVersionsMany !== undefined
        ? deps.calendarVersionsMany(programIds)
        : Promise.all(programIds.map(async (id) => [id, await deps.calendarVersions(id)] as const)).then((entries) => new Map(entries)),
    ]);
    const byId = new Map(routines.map((routine) => [routine.id, routine]));
    // Dépôt des paliers servant ces lectures depuis la mémoire ; toute autre opération passe au dépôt d'origine (prototype).
    const levels: RoutineLevelRepository = Object.assign(Object.create(repository) as RoutineLevelRepository, {
      load: (routineId: string) => {
        const state = states.get(routineId);
        return state === undefined ? repository.load(routineId) : Promise.resolve(state);
      },
      executionLevels: (routineId: string) => {
        const found = executionLevels.get(routineId);
        return found === undefined ? repository.executionLevels(routineId) : Promise.resolve(found);
      },
      occurrenceLevel: (routineId: string, occurrenceKey: string) => {
        const found = occurrenceLevels?.get(routineId);
        return found === undefined ? repository.occurrenceLevel(routineId, occurrenceKey) : Promise.resolve(found.get(occurrenceKey) ?? null);
      },
    });
    const movements = new Map<string, Promise<Movement | null>>();
    const movement = deps.movement;
    return new RoutineLevelService({
      ...deps,
      levels,
      routine: (routineId) => {
        const routine = byId.get(routineId);
        return routine === undefined ? deps.routine(routineId) : Promise.resolve(routine);
      },
      calendarVersions: (programId) => {
        const found = versions.get(programId);
        return found === undefined ? deps.calendarVersions(programId) : Promise.resolve(found);
      },
      occurrenceExecutions: () => Promise.resolve(executions),
      ...(movement === undefined
        ? {}
        : {
            movement: (movementId: string) => {
              let pending = movements.get(movementId);
              if (pending === undefined) {
                pending = movement(movementId);
                movements.set(movementId, pending);
              }
              return pending;
            },
          }),
    });
  }

  /**
   * Règle de performance (27/12/2026) : `slotLevels` de plusieurs routines (Agenda, Historique) en un nombre de lectures qui ne dépend
   * pas du nombre de routines ; `routines` et `executions` : celles déjà lues par l'écran. Résultat identique à `slotLevels` routine par
   * routine ; une routine sans créneau demandé est absente, comme une routine dont le calcul échoue (erreur journalisée).
   */
  async slotLevelsFor(
    routines: readonly Routine[],
    today: LocalDate,
    slotsByRoutine: ReadonlyMap<string, readonly { readonly key: string; readonly date: LocalDate }[]>,
    context: { readonly executions: readonly OccurrenceExecution[] },
  ): Promise<ReadonlyMap<string, SlotLevels | null>> {
    const concerned = routines.filter((routine) => (slotsByRoutine.get(routine.id)?.length ?? 0) > 0);
    const result = new Map<string, SlotLevels | null>();
    if (concerned.length === 0) return result;
    const scoped = await this.prefetched(concerned, context.executions);
    // Calculs en mémoire, routine après routine (aucune promesse par élément en parallèle).
    for (const routine of concerned) {
      try {
        result.set(routine.id, await scoped.slotLevels(routine.id, today, slotsByRoutine.get(routine.id)!));
      } catch (error: unknown) {
        console.error("Les paliers des créneaux n'ont pas pu être lus.", routine.id, error);
      }
    }
    return result;
  }

  /**
   * Règle de performance (27/12/2026) : `summary` de plusieurs routines (Journal) en lectures groupées ; résultat identique à `summary`
   * routine par routine (`null` : routine sans paliers lisibles).
   */
  async summariesFor(routines: readonly Routine[], today: LocalDate, context: { readonly executions: readonly OccurrenceExecution[] }): Promise<ReadonlyMap<string, RoutineLevelSummary | null>> {
    const result = new Map<string, RoutineLevelSummary | null>();
    if (routines.length === 0) return result;
    const scoped = await this.prefetched(routines, context.executions);
    for (const routine of routines) result.set(routine.id, await scoped.summary(routine.id, today));
    return result;
  }

  /** Niveau du mouvement : contenu du Mouvement choisi joint à la valeur ; Mouvement introuvable : valeur brute (écartée, A-P3). */
  private async resolveMovement(value: unknown): Promise<unknown> {
    if (typeof value !== "string") return value;
    const movement = (await this.dependencies.movement?.(value)) ?? null;
    if (movement === null) return value;
    const resolved: ResolvedMovementLevel = {
      kind: "MOVEMENT",
      movementId: movement.id,
      content: {
        id: movement.id,
        name: movement.name,
        description: movement.description,
        categoryId: movement.categoryId,
        bodyZoneIds: movement.bodyZoneIds,
        media: movement.media.map((item) => ({ assetId: item.assetId, asset: item.asset })),
        phases: movement.phases,
      },
    };
    return resolved;
  }

  /**
   * Après le départ d'une exécution (point d'écriture, § 2.5) : palier appliqué enregistré sur l'exécution (comptage « à ce palier »,
   * A09), palier figé du créneau (C36), paramètres écartés tracés (A-P3), puis consolidation.
   */
  async recordLaunch(
    executionId: string,
    context: { readonly link: OccurrenceLink | null; readonly level: { readonly levelId: string } | null; readonly dropped: readonly LevelParameterRef[] },
    now: string,
  ): Promise<void> {
    const link = context.link;
    const level = context.level;
    if (link === null || level === null) return;
    await this.dependencies.transaction(async (levels) => {
      await levels.setExecutionLevel(executionId, level.levelId);
      await levels.setOccurrenceLevel(link.routineId, link.occurrenceKey, level.levelId);
      for (const [index, dropped] of context.dropped.entries()) {
        await levels.recordEvent({
          id: `${executionId}:dropped:${index}`,
          routineId: link.routineId,
          kind: "PARAMETER_DROPPED",
          executionId,
          payload: { levelId: level.levelId, elementId: dropped.elementId, parameterKey: dropped.parameterKey },
          at: now,
        });
      }
      await this.consolidateIn(levels, link.routineId, now);
    });
  }

  /** D-710 : routine de l'exécution (lien d'occurrence) ; `null` : séance hors planification. */
  async routineOfExecution(executionId: string): Promise<string | null> {
    return (await this.dependencies.occurrenceExecutions()).find((execution) => execution.executionId === executionId)?.routineId ?? null;
  }

  /** Passage manuel (D-710 : synthèse de séance, « Passer au palier N ») : consolidation, puis palier suivant actif aujourd'hui. */
  async passManually(routineId: string, now: string): Promise<RoutineLevel | null> {
    return this.dependencies.transaction(async (levels) => {
      const active = await this.consolidateIn(levels, routineId, now);
      if (active === null) return null;
      const state = await levels.load(routineId);
      const ordered = [...state.levels].sort((a, b) => a.position - b.position);
      const next = ordered[ordered.findIndex((level) => level.id === active.id) + 1];
      if (next === undefined) return active;
      const reference = await this.reference(routineId, state.parameters);
      await levels.recordPassages(routineId, [{ levelId: next.id, effectiveOn: localDateOf(now), origin: "MANUAL", notedAt: now, reference }]);
      // D-713 : passage manuel (D-710) — créneaux recalculés selon le nouveau palier à partir d'aujourd'hui.
      await this.refreshScheduleIn(levels, routineId, localDateOf(now));
      return next;
    });
  }

  /** Référence d'époque (§ 2.4) : valeurs de référence des paramètres suivis, par identifiant de paramètre ; `null` si non relevée. */
  private async reference(_routineId: string, parameters: readonly TrackedParameter[]): Promise<unknown> {
    const load = this.dependencies.loadSession;
    if (load === undefined || parameters.length === 0) return null;
    const sessions = new Map<string, StructuredSession | null>();
    const result: Record<string, unknown> = {};
    for (const parameter of parameters) {
      if (!sessions.has(parameter.sessionId)) sessions.set(parameter.sessionId, await load(parameter.sessionId));
      const session = sessions.get(parameter.sessionId);
      const value = session == null ? undefined : referenceValue(session, { elementId: parameter.elementId, parameterKey: parameter.parameterKey as LevelParameterKey });
      if (value !== undefined) result[parameter.id] = value;
    }
    return result;
  }
}

function sameValues(a: ReadonlyMap<string, unknown>, b: ReadonlyMap<string, unknown>): boolean {
  if (a.size !== b.size) return false;
  for (const [key, value] of a) if (!b.has(key) || JSON.stringify(b.get(key)) !== JSON.stringify(value)) return false;
  return true;
}

/**
 * D-707 : palier en cours le jour `date` — dernier passage (enregistré, puis dérivé jusqu'à aujourd'hui) dont la date d'effet est au
 * plus `date`, s'il désigne un palier existant ; `null` si aucun palier n'était encore actif.
 */
function levelAtDate(view: RoutineLevelView, date: LocalDate): string | null {
  const passages = [...view.state.passages, ...view.derivation.passages].filter((passage) => passage.effectiveOn <= date);
  passages.sort((a, b) => a.effectiveOn.localeCompare(b.effectiveOn));
  const levelId = passages[passages.length - 1]?.levelId ?? null;
  return levelId !== null && view.state.levels.some((level) => level.id === levelId) ? levelId : null;
}
