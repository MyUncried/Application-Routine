import { cycleAttachedRoutine, resolveRoutineMilestones, type MilestoneCalendar } from "@/domain/planning/routineMilestones";
import {
  addDays,
  endDateForCount,
  forEndUnit,
  daysBetween,
  formatLocalDate,
  isLocalDate,
  isLocalTime,
  mondayOf,
  occurrenceInstant,
  REMINDER_MAX_MINUTES,
  validateRoutineDraft,
  type LocalDate,
  type LocalTime,
  type OccurrenceOverride,
  type OccurrenceSession,
  type ReplacedSlot,
  type Routine,
  type RoutineDraft,
  type RoutineValidationIssue,
} from "@/domain/planning/Routine";
import type { RoutineRepository } from "@/domain/planning/RoutineRepository";
import {
  addedOccurrenceSessions,
  deletedOccurrences,
  isRoutineActiveAt,
  routineOccurrences,
  routineSessionsAt,
  withExpiry,
  type IsOccurrenceStarted,
  type Occurrence,
} from "@/domain/planning/occurrences";
import { firstRealizedDates, occurrenceExecutionKey, type AgendaExecution, type OccurrenceExecution, type OccurrenceLink } from "@/domain/planning/occurrenceExecutions";
import {
  EMPTY_COLLISION_REPORT,
  mergeCollisionReports,
  routineCollisions,
  type CollisionAcceptanceRepository,
  type CollisionPair,
  type CollisionReport,
} from "@/domain/planning/collisions";
import { shiftedRepetition } from "@/domain/programs/programCopy";
import { readSessionSnapshot, type SessionSnapshot } from "@/domain/sessions/sessionSnapshot";
import type { ResultChange } from "@/domain/execution/kernel";
import { executedComparison, executedValues, withExecutedValues, type ExecutedExercise } from "@/features/execution/executedValues";
import { appLocaleTag } from "@/shared/i18n/locale";

/**
 * `PlanningService` (chapitre 12 §12.4) — gestion des Routines et calcul des occurrences (API-ROU-01 à 05, 09).
 *
 * - Créer / modifier : validation globale du brouillon (CE-UI-05 §14), écriture entière de la Routine.
 *   La modification agit sur la Routine (D-022 : pas d'exception d'occurrence) ; les retraits déjà enregistrés
 *   sont conservés ; rien n'est écrit dans l'historique (aucune occurrence passée n'est stockée, D-013).
 * - Supprimer : la Routine (RM-050) — sources et Exécutions conservées.
 * - Retirer une occurrence : R-04, persisté par date/heure d'origine.
 * - Dupliquer : brouillon complet, jamais persisté avant Enregistrer (RM-123, API-ROU-09).
 *
 * D-536 / D-537 (20/11/2026, modèle validé par Hermann, q21-modele) :
 * - une occurrence est commencée dès qu'une Exécution lui est liée (lien écrit au lancement, migration 033) ;
 * - toute écriture sur la Routine (modification depuis le Journal, modification d'une occurrence, suppression) fige d'abord
 *   ses occurrences commencées non encore enregistrées : elles sont enregistrées en entier avec la séquence en vigueur, qui
 *   est celle de leur lancement puisque la Routine n'a pas changé depuis [choix technique : figement à la première écriture
 *   qui suit le lancement, sans écriture dans le moteur d'exécution] ;
 * - modifier la Routine ne touche donc que les occurrences non commencées et les groupes non modifiés à la main ;
 * - supprimer une Routine sans historique la supprime ; avec historique, ses occurrences non commencées sont supprimées et
 *   elle est archivée.
 * [Remplace « La modification agit sur la Routine (D-022 : pas d'exception d'occurrence) » ci-dessus.]
 */

export type SaveRoutineResult =
  | { readonly status: "SAVED"; readonly routine: Routine }
  | { readonly status: "INVALID"; readonly issues: readonly RoutineValidationIssue[] }
  // D-695 (Hermann, 13/12/2026) : « Noms des routines : aucun suffixe ni index. Deux routines de même nom se distinguent par
  // leur programme. » — un homonyme s'enregistre. [D-563 nom (23/11/2026) : nom déjà pris par une routine active, rien n'est
  // enregistré, statut « NAME_TAKEN » et premier nom libre (« Tabata (2) ») — remplacé.]
  | { readonly status: "NOT_FOUND" };

/** Modification d'une occurrence seule (Agenda, D-536 point 4) : valeurs voulues pour chaque groupe. */
export type OccurrenceChange = {
  readonly date: LocalDate;
  readonly time: LocalTime;
  readonly sessions: readonly OccurrenceSession[];
  readonly reminderMinutes: number | null;
};

export type SaveOccurrenceResult = { readonly status: "SAVED" } | { readonly status: "INVALID" } | { readonly status: "STARTED" } | { readonly status: "NOT_FOUND" };

/** Suppression depuis le Journal (D-537) : historique présent → archivage ; `count` : créneaux non commencés supprimés. */
export type RoutineDeletionPlan = { readonly history: boolean; readonly count: number };

/** Rappels locaux (adaptateur `ReminderScheduler`) ; absent : aucun rappel programmé (tests, environnement sans notifications). */
export type PlanningReminders = {
  readonly refresh: () => Promise<void>;
  readonly ensurePermission: () => Promise<boolean>;
  readonly isPermitted: () => Promise<boolean>;
  /** État sans demande ; absent : déduit de `isPermitted` (« granted » ou « undetermined »). */
  readonly permissionStatus?: () => Promise<"granted" | "denied" | "undetermined">;
};

/**
 * Lot 2b des programmes : identité provisoire d'une routine en création, dans les paires en collision ; remplacée par l'identité
 * enregistrée quand « Garder les deux » est mémorisé (`acceptCollisions`).
 */
export const DRAFT_ROUTINE_ID = "__draft__";

/** Lot 2b : rapport de collisions avec le nom des autres routines (fenêtre et snackbar). */
export type CollisionView = CollisionReport & { readonly names: ReadonlyMap<string, string> };

export type PlanningServiceDeps = {
  readonly repository: RoutineRepository;
  /** Lot 2b (B16) : paires gardées. Absent (tests) : aucune paire gardée, rien n'est mémorisé. */
  readonly collisionAcceptances?: CollisionAcceptanceRepository;
  readonly reminders?: PlanningReminders;
  /** Exécutions rattachées aux occurrences (migration 033) ; absent : aucune (tests, statut « non exécutée »). */
  readonly occurrenceExecutions?: () => Promise<readonly OccurrenceExecution[]>;
  /** D-553 : toutes les Exécutions, liées ou non (cartes « Hors planification » de l'Agenda) ; absent : aucune. */
  readonly executions?: () => Promise<readonly AgendaExecution[]>;
  /** Recette du 22/11/2026 (constat b) : instantanés JSON des Exécutions demandées ; absent : aucun (Séance du Catalogue). */
  readonly executionSnapshots?: (executionIds: readonly string[]) => Promise<ReadonlyMap<string, string>>;
  /** D-714 précisé (26/12/2026) : résultats enregistrés d'une Exécution (valeurs exécutées de l'Historique) ; absent : aucun. */
  readonly executionResults?: (executionId: string) => Promise<readonly ResultChange[]>;
  /**
   * Règle permanente de performance des listes (Hermann, 27/12/2026 : « La performance s'est dégradée sérieusement sur l'ensemble […]
   * de l'affichage des listes ») : version des écritures de la base (`databaseWriteVersion`, toute écriture passée par `ExpoDatabase`,
   * de tout service, la change) ; les lectures de l'Agenda et du Plan ne sont refaites que si elle a changé. Absente ou `null` : relues
   * à chaque chargement. [Choix technique.]
   */
  readonly writeVersion?: () => number | null;
  readonly newId: () => string;
  readonly now: () => Date;
};

/** Routine enregistrée telle que le brouillon la réécrirait (dates, heure, répétition, séances), avant enregistrement. */
function withDraft(stored: Routine, draft: RoutineDraft): Routine {
  const { startMilestone: _start, endMilestone: _end, ...base } = stored;
  return { ...base, startDate: draft.startDate, time: draft.time, repetition: draft.repetition, entries: draft.entries, ...withoutNull(draftMilestones(stored, draft)) };
}

/**
 * D-698 : échéances du brouillon (formulaire de planification) ; un brouillon qui ne les porte pas garde celles de la routine.
 * Seulement pour une routine rattachée ; la fin, seulement avec une répétition.
 */
function draftMilestones(stored: Pick<Routine, "startMilestone" | "endMilestone"> | null, draft: RoutineDraft): Pick<Routine, "startMilestone" | "endMilestone"> {
  const attached = draft.programId != null || (draft.programId === undefined && stored !== null);
  const start = "startMilestone" in draft ? draft.startMilestone : stored?.startMilestone;
  const end = "endMilestone" in draft ? draft.endMilestone : stored?.endMilestone;
  return { startMilestone: attached ? (start ?? null) : null, endMilestone: attached && draft.repetition !== null ? (end ?? null) : null };
}

/**
 * D-567 (23/11/2026) : dates de la routine ramenées à la période [`start`, `end`] de son programme par « Supprimer » (D-566).
 * `removed` : clés des créneaux à venir hors période retirés. Fin : celle du programme, ou le jour d'origine du dernier créneau
 * conservé (passé, commencé ou dans la période) s'il est postérieur ; « pendant N » devient « jusqu'au ». Début : celui du
 * programme si aucune séance n'a été réalisée avant, à condition que les créneaux de la période restent identiques (sinon le
 * premier jour produit dans la période, sinon inchangé). Voir `PlanningService.removeOutsidePeriod`.
 */
function withinProgramDates(stored: Routine, removed: ReadonlySet<string>, start: LocalDate, end: LocalDate, isStarted: IsOccurrenceStarted): Routine {
  const repetition = stored.repetition;
  if (repetition === null) return stored;
  const occurrences = routineOccurrences(stored, isStarted);
  const originDay = (occurrence: Occurrence) => occurrence.key.slice(0, 10);
  const produced = occurrences.filter((occurrence) => occurrence.added !== true);
  const lastKept = produced
    .filter((occurrence) => !removed.has(occurrence.key))
    .reduce<LocalDate>((last, occurrence) => (originDay(occurrence) > last ? originDay(occurrence) : last), stored.startDate);
  const cut = lastKept > end ? lastKept : end;
  const lastDate = repetition.end.kind === "UNTIL" ? repetition.end.date : endDateForCount(forEndUnit(repetition), stored.startDate, repetition.end.count);
  const endDate = cut < lastDate ? cut : lastDate;
  const shortened: Routine = cut < lastDate ? { ...stored, repetition: { ...repetition, end: { kind: "UNTIL", date: cut } } } : stored;
  // Début : inchangé si la routine commence dans la période ou si une séance a été réalisée avant le début du programme.
  if (stored.startDate >= start || occurrences.some((occurrence) => occurrence.started && originDay(occurrence) < start)) return shortened;
  const inPeriod = (routine: Routine) =>
    JSON.stringify(
      routineOccurrences(routine, isStarted)
        .filter((occurrence) => occurrence.added !== true && originDay(occurrence) >= start)
        .map((occurrence) => [occurrence.key, occurrence.date, occurrence.time, occurrence.sessions]),
    );
  const reference = inPeriod(shortened);
  const firstInPeriod = produced
    .map(originDay)
    .filter((day) => day >= start)
    .reduce<LocalDate | null>((first, day) => (first === null || day < first ? day : first), null);
  for (const candidate of firstInPeriod === null || firstInPeriod === start ? [start] : [start, firstInPeriod]) {
    if (candidate > endDate) continue;
    const moved: Routine = { ...stored, startDate: candidate, repetition: { ...repetition, end: { kind: "UNTIL", date: endDate } } };
    if (inPeriod(moved) === reference) return moved;
  }
  return shortened;
}

/** Échéances absentes plutôt que nulles (forme d'une routine sans échéance inchangée). */
function withoutNull(milestones: Pick<Routine, "startMilestone" | "endMilestone">): Pick<Routine, "startMilestone" | "endMilestone"> {
  return { ...(milestones.startMilestone != null ? { startMilestone: milestones.startMilestone } : {}), ...(milestones.endMilestone != null ? { endMilestone: milestones.endMilestone } : {}) };
}

/** Règle de performance (27/12/2026) : lectures de l'Agenda et du Plan (`agendaRead`). */
type AgendaReads = { readonly routines: readonly Routine[]; readonly executions: readonly OccurrenceExecution[]; readonly allExecutions: readonly AgendaExecution[] };

/** Routines et Exécutions liées, lues ensemble par le Journal, l'Agenda et le Plan (`linkedRead`, 27/12/2026). */
type LinkedReads = { readonly routines: readonly Routine[]; readonly executions: readonly OccurrenceExecution[] };

/** Lectures de l'état actif / terminé (`activityRead`, 27/12/2026). */
/** `executions` : Exécutions liées de la même lecture (séances replanifiées non réalisées, 01/01/2027 — choix technique). */
type ActivityReads = { readonly routines: readonly Routine[]; readonly isStarted: IsOccurrenceStarted; readonly executions: readonly OccurrenceExecution[] };

/** D-540, point 2 : état actif / terminé de chaque routine à `now` (calculé, jamais enregistré). */
function activityAt(reads: ActivityReads, now: Date): ReadonlyMap<string, boolean> {
  return new Map(reads.routines.map((routine) => [routine.id, isRoutineActiveAt(routine, now, reads.isStarted)]));
}

/** Période d'un programme (bornes incluses). */
export type ProgramPeriodBounds = { readonly start: LocalDate; readonly end: LocalDate };

/**
 * D-698 (15/12/2026) : routine telle qu'elle sera dans la nouvelle période du programme — ses échéances recalculées
 * (`resolveRoutineMilestones`). Avec `calendar` : calendrier complet (phases comprises) ; sans : bornes de la période seules, les
 * échéances de phase ne bougent pas (aperçu). [Lot 2 (D-635, bornes liées ; B09, B12, B19) : une borne égale à celle du programme
 * avant la modification le suivait quand la période s'étendait — remplacé le 15/12/2026 par les échéances explicites (Hermann :
 * « une fin qui suit le programme parce qu'elle tombe par hasard le même jour devient une règle cachée et ambiguë »).]
 */
function followedProgramPeriod(stored: Routine, after: ProgramPeriodBounds, today: LocalDate, calendar?: MilestoneCalendar, startedOn: LocalDate | null = null): Routine {
  return resolveRoutineMilestones(stored, calendar ?? { start: after.start, end: after.end, phases: [] }, today, { phasesKnown: calendar !== undefined, startedOn });
}

export class PlanningService {
  /**
   * Instantanés d'Exécution déjà lus (recette du 23/11/2026) : un instantané ne change jamais ; il n'est lu qu'une fois, au lieu
   * de l'être à chaque chargement de l'Agenda ou du Plan.
   */
  private readonly snapshotCache = new Map<string, SessionSnapshot | null>();
  /**
   * Règle de performance (27/12/2026) : routines et Exécutions lues par le dernier chargement de l'Agenda ou du Plan, avec la version
   * des écritures à laquelle elles ont été lues (`writeVersion`). [Relues à chaque chargement, à chaque semaine — remplacé.]
   */
  private agendaReads: { readonly version: string; readonly reads: Promise<AgendaReads> } | null = null;
  /**
   * Constat de Hermann du 27/12/2026 (« la performance n'est pas au rendez-vous, et il n'y a pas des milliers d'enregistrements... j'estime
   * à 0,8s la transition entre les écrans Routine, Historique, Agenda par exemple ») : routines et Exécutions liées gardées jusqu'à la
   * prochaine écriture et partagées par le Journal (Routines), l'Agenda, l'Historique et le Plan — un changement d'onglet sans écriture ne
   * les relit plus. Portée : le service ; capacité : une lecture. [Journal relu à chaque ouverture de l'onglet — remplacé ; choix technique.]
   */
  private linkedReads: { readonly version: string; readonly reads: Promise<LinkedReads> } | null = null;
  /** Test des créneaux commencés d'une liste d'Exécutions déjà lue (même liste : même test, aucun rendu inutile du Journal). */
  private readonly startedTests = new WeakMap<readonly OccurrenceExecution[], IsOccurrenceStarted>();
  /**
   * Règle de performance (27/12/2026) : créneaux développés d'une routine lue, pour les Exécutions lues avec elle (mêmes objets : même
   * résultat). Les états qui dépendent de l'heure (expiration) sont recalculés à chaque chargement.
   */
  private readonly developed = new WeakMap<Routine, { readonly executions: readonly OccurrenceExecution[]; readonly occurrences: readonly Occurrence[]; readonly traces: readonly Occurrence[] }>();

  constructor(private readonly deps: PlanningServiceDeps) {}

  /**
   * Lot 1 des programmes (T3) : même service, écrivant par le dépôt d'une transaction d'édition du programme. Sans rappels : ils
   * sont rafraîchis après la validation, hors transaction.
   */
  withRepository(repository: RoutineRepository, options: { readonly shareHistory?: boolean } = {}): PlanningService {
    const { reminders: _reminders, ...deps } = this.deps;
    // Performance des listes (règle permanente, décision de Hermann du 27/12/2026 : « Une donnée déjà lue dans le même chargement […]
    // est transmise aux fonctions suivantes, jamais relue ») : historique des exécutions lu une fois pour la transaction du programme,
    // qui ne l'écrit pas.
    const history = deps.occurrenceExecutions;
    if (options.shareHistory !== true || history === undefined) return new PlanningService({ ...deps, repository });
    let read: Promise<readonly OccurrenceExecution[]> | null = null;
    const shared = () => {
      if (read === null) {
        read = history();
        read.catch(() => {
          read = null;
        });
      }
      return read;
    };
    return new PlanningService({ ...deps, repository, occurrenceExecutions: shared });
  }

  /**
   * Fenêtre glissante des rappels : après toute écriture et à l'ouverture de l'application (chapitre 12). Règle de performance
   * (Hermann, 27/12/2026 ; règle 9 : « Rappels, notifications et consolidations passent après la sauvegarde, sans la faire attendre »)
   * : la reprogrammation est lancée, jamais attendue ; ses erreurs sont journalisées ; les reprogrammations restent sérialisées par le
   * programmateur. [Attendue par chaque sauvegarde — remplacé.]
   */
  refreshReminders(): Promise<void> {
    const reminders = this.deps.reminders;
    if (reminders === undefined) return Promise.resolve();
    this.reminderRun = reminders.refresh().catch((error: unknown) => {
      console.error("Les rappels n'ont pas pu être programmés.", error);
    });
    return Promise.resolve();
  }

  /** Dernière reprogrammation des rappels lancée, terminée (tests). */
  remindersSettled(): Promise<void> {
    return this.reminderRun;
  }

  private reminderRun: Promise<void> = Promise.resolve();

  /** RM-052 / RM-053 : autorisation à la première activation d'un rappel. Sans adaptateur : refusée. */
  ensureReminderPermission(): Promise<boolean> {
    return this.deps.reminders?.ensurePermission() ?? Promise.resolve(false);
  }

  reminderPermissionStatus(): Promise<"granted" | "denied" | "undetermined"> {
    const reminders = this.deps.reminders;
    if (reminders === undefined) return Promise.resolve("denied");
    if (reminders.permissionStatus !== undefined) return reminders.permissionStatus();
    return reminders.isPermitted().then((granted) => (granted ? "granted" : "undetermined"));
  }

  reminderPermissionGranted(): Promise<boolean> {
    return this.deps.reminders?.isPermitted() ?? Promise.resolve(false);
  }

  private async written<T>(result: T): Promise<T> {
    await this.refreshReminders();
    return result;
  }

  /** Exécutions rattachées aux occurrences de routine (statuts « Complétée », « Partielle », « Arrêtée »). */
  listOccurrenceExecutions(): Promise<readonly OccurrenceExecution[]> {
    return this.deps.occurrenceExecutions?.() ?? Promise.resolve([]);
  }

  /**
   * D-706 (Hermann, 17/12/2026) : date de la première séance réalisée de la routine (`null` : pas commencée) — au-delà, son début
   * n'est plus modifiable.
   */
  async firstRealizedDate(routineId: string): Promise<LocalDate | null> {
    return firstRealizedDates(await this.listOccurrenceExecutions()).get(routineId) ?? null;
  }

  listRoutines(): Promise<readonly Routine[]> {
    return this.deps.repository.list();
  }

  /**
   * Recette du 22/11/2026 (constat c — Hermann : « la mention d'une entrée à venir dans le journal et du filtre est incorrecte
   * (cela doit faire mention des occurrences planifiées) ») : test des créneaux commencés, pour le Journal.
   */
  occurrenceStartedTest(): Promise<IsOccurrenceStarted> {
    return this.startedTest();
  }

  /** Occurrences commencées connues par leurs Exécutions (D-536, point 1). */
  private async startedTest(): Promise<IsOccurrenceStarted> {
    return startedTestOf(await this.listOccurrenceExecutions());
  }

  /**
   * D-536, point 1 : enregistre en entier les occurrences commencées qui ne le sont pas encore (séquence, séances, date,
   * heure et rappel en vigueur). Début : première Exécution liée.
   */
  private async frozen(routine: Routine, options: { readonly expired?: boolean } = {}): Promise<Routine> {
    const executions = await this.listOccurrenceExecutions();
    const startedAt = new Map<string, string>();
    for (const execution of executions) {
      if (execution.routineId !== routine.id) continue;
      const current = startedAt.get(execution.occurrenceKey);
      if (current === undefined || execution.startedAt < current) startedAt.set(execution.occurrenceKey, execution.startedAt);
    }
    const saved = new Map((routine.overrides ?? []).map((item) => [item.key, item]));
    let changed = false;
    // D-540 : un créneau expiré n'est pas modifié par un changement de la routine — enregistré en entier, non commencé
    // (modification de la routine depuis le Journal seulement).
    for (const occurrence of withExpiry(routineOccurrences(routine, (_, key) => startedAt.has(key)), this.deps.now())) {
      const at = startedAt.get(occurrence.key);
      const current = saved.get(occurrence.key);
      if (at === undefined && !(options.expired === true && occurrence.expired)) continue;
      if ((current?.startedAt ?? null) !== null) continue;
      if (at === undefined && current !== undefined && current.date !== null && current.sessions !== null && current.reminderOverridden) continue;
      saved.set(occurrence.key, {
        key: occurrence.key,
        index: occurrence.index,
        date: occurrence.date,
        time: occurrence.time,
        sessions: occurrence.sessions,
        reminderOverridden: true,
        reminderMinutes: occurrence.reminderMinutes,
        startedAt: at ?? null,
        // D-554 : un créneau ajouté le reste une fois figé.
        ...(current?.added === true ? { added: true } : {}),
        // D-674 B2 : la marque de placement à la main est conservée.
        ...(current?.manualDateTime === true ? { manualDateTime: true } : {}),
      });
      changed = true;
    }
    return changed ? { ...routine, overrides: [...saved.values()] } : routine;
  }

  /** Occurrence `occurrenceKey` de la Routine (modification d'une occurrence seule depuis l'Agenda). */
  async getOccurrence(routineId: string, occurrenceKey: string): Promise<{ readonly routine: Routine; readonly occurrence: Occurrence } | null> {
    const routine = await this.deps.repository.get(routineId);
    if (routine === null) return null;
    const occurrence = routineOccurrences(routine, await this.startedTest()).find((item) => item.key === occurrenceKey);
    return occurrence === undefined ? null : { routine, occurrence };
  }

  /**
   * D-536, point 4 : modification d'une occurrence seule. Chaque groupe égal à ce que donne la Routine redevient « suit la
   * routine » ; seuls les groupes modifiés sont enregistrés (q21-modele). Refusée pour une occurrence commencée (point 1).
   */
  async updateOccurrence(routineId: string, occurrenceKey: string, change: OccurrenceChange): Promise<SaveOccurrenceResult> {
    const current = await this.deps.repository.get(routineId);
    if (current === null) return { status: "NOT_FOUND" };
    const routine = await this.frozen(current);
    const occurrence = routineOccurrences(routine, await this.startedTest()).find((item) => item.key === occurrenceKey);
    if (occurrence === undefined) return { status: "NOT_FOUND" };
    if (occurrence.started) return { status: "STARTED" };
    const reminder = change.reminderMinutes;
    const reminderValid = reminder === null || (Number.isInteger(reminder) && reminder >= 1 && reminder <= REMINDER_MAX_MINUTES);
    if (!isLocalDate(change.date) || !isLocalTime(change.time) || !change.sessions.some((session) => session.active) || !reminderValid) {
      return { status: "INVALID" };
    }
    const originDate = occurrenceKey.slice(0, 10);
    // D-554 : un créneau ajouté suit la liste entière de la routine ; sa date et son heure restent toujours enregistrées.
    const added = occurrence.added === true;
    const defaults = added ? addedOccurrenceSessions(routine) : routineSessionsAt(routine, occurrence.index);
    const sameSessions =
      defaults.length === change.sessions.length &&
      defaults.every((session, rank) => {
        const other = change.sessions[rank]!;
        return other.sessionId === session.sessionId && other.entryId === session.entryId && other.origin === session.origin && other.active === session.active;
      });
    // D-674 B2 (Hermann, 11/12/2026 ; lot 1 des programmes) : date ou heure changée à la main par rapport à l'occurrence présentée,
    // retour aux valeurs prévues compris — marque conservée ensuite. Sans changement de date ni d'heure, le groupe suit la routine
    // (date présentée éventuellement décalée par un repos inséré). [Avant : enregistrées dès qu'elles différaient du jour d'origine
    // et de l'heure de la routine.]
    const saved = (routine.overrides ?? []).find((item) => item.key === occurrenceKey);
    const manual = added || saved?.manualDateTime === true || change.date !== occurrence.date || change.time !== occurrence.time;
    const moved = manual && (added || change.date !== originDate || change.time !== routine.time);
    const next: OccurrenceOverride = {
      key: occurrenceKey,
      index: occurrence.index,
      date: moved ? change.date : null,
      time: moved ? change.time : null,
      sessions: sameSessions ? null : change.sessions,
      reminderOverridden: reminder !== routine.reminderMinutes,
      reminderMinutes: reminder !== routine.reminderMinutes ? reminder : null,
      startedAt: null,
      ...(added ? { added: true } : {}),
      ...(manual && !added ? { manualDateTime: true } : {}),
    };
    const others = (routine.overrides ?? []).filter((item) => item.key !== occurrenceKey);
    const empty = !added && next.date === null && next.sessions === null && !next.reminderOverridden && next.manualDateTime !== true;
    await this.deps.repository.save({ ...routine, overrides: empty ? others : [...others, next] });
    return this.written({ status: "SAVED" } as const);
  }

  /**
   * D-554 (DSF Plan § 7) : créneau proposé pour un ajout depuis le Plan — date touchée, heure habituelle de la routine, toutes
   * ses séances (un parcours entier), rappel de la routine. Rien n'est écrit avant Enregistrer.
   */
  async prepareAddedOccurrence(routineId: string, date: LocalDate): Promise<{ readonly routine: Routine; readonly occurrence: Occurrence } | null> {
    const routine = await this.deps.repository.get(routineId);
    if (routine === null || !isLocalDate(date)) return null;
    const sessions = addedOccurrenceSessions(routine);
    const occurrence: Occurrence = {
      routineId,
      date,
      time: routine.time,
      key: this.addedKey(routine, date, routine.time),
      index: 1,
      contents: sessions.map((session, rank) => ({ entryId: session.entryId, sessionId: session.sessionId, rank })),
      sessions,
      reminderMinutes: routine.reminderMinutes,
      started: false,
      expired: false,
      added: true,
      manual: { dateTime: true, sessions: false, reminder: false },
    };
    return { routine, occurrence };
  }

  /**
   * D-554 / RM-273 : ajoute à la routine un créneau hors de sa répétition. Enregistré comme occurrence ajoutée (`added`), avec
   * sa date et son heure (groupe « date et heure » modifié à la main, protégé d'un changement global) ; ses séances et son rappel
   * ne sont enregistrés que s'ils diffèrent de la routine. La répétition n'est pas modifiée.
   */
  async addOccurrence(routineId: string, change: OccurrenceChange): Promise<SaveOccurrenceResult> {
    const current = await this.deps.repository.get(routineId);
    if (current === null) return { status: "NOT_FOUND" };
    const routine = await this.frozen(current);
    const reminder = change.reminderMinutes;
    const reminderValid = reminder === null || (Number.isInteger(reminder) && reminder >= 1 && reminder <= REMINDER_MAX_MINUTES);
    if (!isLocalDate(change.date) || !isLocalTime(change.time) || !change.sessions.some((session) => session.active) || !reminderValid) {
      return { status: "INVALID" };
    }
    const defaults = addedOccurrenceSessions(routine);
    const sameSessions =
      defaults.length === change.sessions.length &&
      defaults.every((session, rank) => {
        const other = change.sessions[rank]!;
        return other.sessionId === session.sessionId && other.entryId === session.entryId && other.origin === session.origin && other.active === session.active;
      });
    const next: OccurrenceOverride = {
      key: this.addedKey(routine, change.date, change.time),
      index: 1,
      date: change.date,
      time: change.time,
      sessions: sameSessions ? null : change.sessions,
      reminderOverridden: reminder !== routine.reminderMinutes,
      reminderMinutes: reminder !== routine.reminderMinutes ? reminder : null,
      startedAt: null,
      added: true,
    };
    await this.deps.repository.save({ ...routine, overrides: [...(routine.overrides ?? []), next], updatedAt: this.deps.now().toISOString() });
    return this.written({ status: "SAVED" } as const);
  }

  /**
   * Identité d'un créneau ajouté : date et heure choisies suivies de « +A » et d'un numéro, jamais confondue avec une occurrence de
   * la répétition (« AAAA-MM-JJTHH:MM ») ni avec un retrait. [Format : choix technique.]
   */
  private addedKey(routine: Routine, date: LocalDate, time: LocalTime): string {
    const taken = new Set([...(routine.overrides ?? []).map((item) => item.key), ...routine.exclusions]);
    let rank = 1;
    while (taken.has(`${date}T${time}+A${rank}`)) rank += 1;
    return `${date}T${time}+A${rank}`;
  }

  /**
   * D-536, point 2 : créneaux non commencés de la Routine, passés compris, auxquels s'applique une modification depuis le
   * Journal (message « N créneaux à venir seront modifiés. », Hermann, 20/11/2026).
   */
  async pendingSlotCount(routineId: string, draft?: RoutineDraft): Promise<number> {
    const routine = await this.deps.repository.get(routineId);
    if (routine === null) return 0;
    const isStarted = await this.startedTest();
    // D-540 : un créneau expiré n'est pas modifié par un changement de la routine, ni compté.
    const pending = (candidate: Routine) =>
      withExpiry(routineOccurrences(candidate, isStarted), this.deps.now())
        .filter((occurrence) => !occurrence.started && !occurrence.expired)
        .map((occurrence) => occurrence.key);
    if (draft === undefined) return pending(routine).length;
    // Recette du 23/11/2026 (d7 — Hermann : « le message de confirmation de modification m'indique que X occurrences seront
    // modifiées, ce X correspond au nombre actuel d'occurrences ») : créneaux concernés avant ET après la modification — ceux que
    // le brouillon modifie ou retire, et ceux qu'il crée (fin étendue). [Créneaux de la routine enregistrée seuls — remplacé.]
    // [Réunion des deux ensembles : interprétation technique.]
    return new Set([...pending(routine), ...pending(withDraft(routine, draft))]).size;
  }

  /**
   * PROG-CAT-01 (D-547) : créneaux à venir de la routine — non commencés, instant ≥ maintenant (même règle que
   * `routineFilterChoices`). Sert à afficher « Garder les routines dans le calendrier ».
   */
  async upcomingSlotCount(routineId: string): Promise<number> {
    const routine = await this.deps.repository.get(routineId);
    if (routine === null) return 0;
    const now = this.deps.now().getTime();
    return routineOccurrences(routine, await this.startedTest()).filter(
      (occurrence) => !occurrence.started && occurrenceInstant(occurrence.date, occurrence.time).getTime() >= now,
    ).length;
  }

  /**
   * D-540, point 2 : routines actives (au moins un créneau à venir ou rattrapable) ; les autres sont terminées. Calculé, jamais
   * enregistré.
   */
  async routineActivity(): Promise<ReadonlyMap<string, boolean>> {
    return activityAt(await this.activityRead(), this.deps.now());
  }

  /**
   * Décision de Hermann du 27/12/2026 (Calendrier, reprise pour la planification : « quand les données sont en mémoire, l'écran
   * s'affiche aussitôt, complet, sans écran vide ; [les informations] sont calculées avant l'affichage, et non ajoutées ensuite ») et
   * règle de performance des listes (règle 4) : état actif / terminé (D-540) déjà lu pour la version courante des écritures, sans
   * attente ; `undefined` si rien n'est lu pour cette version (ou sans version). Calculé à l'heure de l'appel : l'expiration suit le
   * passage du temps sans relecture.
   */
  peekRoutineActivity(): ReadonlyMap<string, boolean> | undefined {
    const current = this.deps.writeVersion?.() ?? null;
    const cached = this.activityReads;
    if (current === null || cached === null || cached.version !== current || cached.resolved === undefined) return undefined;
    return activityAt(cached.resolved, this.deps.now());
  }

  /**
   * Règle de performance (27/12/2026, règle 4) : routines et Exécutions liées lues pour l'état actif / terminé, gardées jusqu'à la
   * prochaine écriture (version des écritures) ; une lecture en cours est partagée ; sans version, relues à chaque fois. Portée : le
   * service ; capacité : une lecture. [Relues à chaque ouverture de la planification depuis un programme — remplacé ; choix technique.]
   */
  private activityReads: { readonly version: number; readonly reads: Promise<ActivityReads>; resolved?: ActivityReads } | null = null;

  private activityRead(): Promise<ActivityReads> {
    const current = this.deps.writeVersion?.() ?? null;
    const read = (): Promise<ActivityReads> =>
      Promise.all([this.deps.repository.list(), this.listOccurrenceExecutions()]).then(([routines, executions]) => ({ routines, isStarted: startedTestOf(executions), executions }));
    if (current === null) return read();
    const cached = this.activityReads;
    if (cached !== null && cached.version === current) return cached.reads;
    const reads = read();
    this.keepActivityReads(current, reads);
    return reads;
  }

  private keepActivityReads(version: number, reads: Promise<ActivityReads>): void {
    const entry: { readonly version: number; readonly reads: Promise<ActivityReads>; resolved?: ActivityReads } = { version, reads };
    this.activityReads = entry;
    reads.then(
      (value) => {
        entry.resolved = value;
      },
      () => {
        if (this.activityReads === entry) this.activityReads = null;
      },
    );
  }

  /**
   * Données du Journal (Routines) en une lecture — recette iPhone du 08/12/2026 (Hermann : « Agenda <> Routines : 0,5 s écran
   * blanc avant affichage du contenu ») : routines, état actif / terminé (D-540) et test des créneaux commencés (constat c du
   * 22/11/2026), identiques à `listRoutines`, `routineActivity` et `occurrenceStartedTest`. [Avant : ces trois lectures en
   * parallèle, soit les routines et les Exécutions liées lues deux fois chacune — choix technique.]
   * D-695 (Hermann, 13/12/2026) : les Exécutions liées sont aussi rendues (`executions`), pour la barre d'avancement des cartes
   * (créneaux complétés) — même lecture unique.
   */
  async journalData(): Promise<{
    readonly routines: readonly Routine[];
    readonly activity: ReadonlyMap<string, boolean>;
    readonly isStarted: IsOccurrenceStarted;
    readonly executions: readonly OccurrenceExecution[];
  }> {
    const before = this.deps.writeVersion?.() ?? null;
    // Constat de Hermann du 27/12/2026 (`linkedReads`) : lectures gardées jusqu'à la prochaine écriture ; l'état actif / terminé, qui dépend
    // de l'heure, est toujours recalculé. [Routines et Exécutions liées relues à chaque appel — remplacé ; choix technique.]
    const { routines, executions } = await this.linkedRead();
    let isStarted = this.startedTests.get(executions);
    if (isStarted === undefined) {
      isStarted = startedTestOf(executions);
      this.startedTests.set(executions, isStarted);
    }
    // Décision de Hermann du 27/12/2026 (« quand les données sont en mémoire, l'écran s'affiche aussitôt, complet ») : mêmes lectures
    // que l'état actif / terminé (`activityRead`) — gardées pour la planification ouverte ensuite si aucune écriture n'a eu lieu
    // pendant la lecture. Lectures du Journal inchangées (choix technique).
    if (before !== null && before === (this.deps.writeVersion?.() ?? null) && this.activityReads?.version !== before) this.keepActivityReads(before, Promise.resolve({ routines, isStarted, executions }));
    const now = this.deps.now();
    return { routines, activity: new Map(routines.map((routine) => [routine.id, isRoutineActiveAt(routine, now, isStarted)])), isStarted, executions };
  }

  /**
   * D-539 (20/11/2026) : routines proposées par le filtre de l'Agenda — au moins un créneau, terminées comprises, par ordre
   * alphabétique [liste et ordre retenus par Claude, D-539] ; créneaux à venir (instant ≥ maintenant).
   * D-553 (21/11/2026, arbitrage 3) : les routines actives d'abord, puis les terminées, chaque groupe par ordre alphabétique du
   * nom affiché (`displayName`). [Un seul ordre alphabétique — remplacé.]
   */
  async routineFilterChoices(
    displayName: (routine: Routine) => string = (routine) => routine.name,
  ): Promise<readonly { readonly routine: Routine; readonly upcoming: number; readonly lastUpcoming: LocalDate | null; readonly active: boolean }[]> {
    const isStarted = await this.startedTest();
    const now = this.deps.now();
    const at = now.getTime();
    return (await this.deps.repository.list())
      .map((routine) => ({ routine, occurrences: routineOccurrences(routine, isStarted) }))
      .filter((item) => item.occurrences.length > 0)
      .map((item) => {
        // Recette du 21/11/2026 (f23-modale) : « jusqu'au » = date du dernier créneau à venir.
        // Recette du 22/11/2026 (constat c) : un créneau à venir déjà exécuté (séance faite en avance) n'est plus « à venir ».
        const upcoming = item.occurrences.filter((occurrence) => !occurrence.started && occurrenceInstant(occurrence.date, occurrence.time).getTime() >= at);
        const lastUpcoming = upcoming.reduce<LocalDate | null>((last, occurrence) => (last === null || occurrence.date > last ? occurrence.date : last), null);
        return {
          routine: item.routine,
          upcoming: upcoming.length,
          lastUpcoming,
          active: withExpiry(item.occurrences, now).some((occurrence) => !occurrence.started && !occurrence.expired),
        };
      })
      .sort((a, b) =>
        a.active !== b.active ? (a.active ? -1 : 1) : displayName(a.routine).localeCompare(displayName(b.routine), appLocaleTag, { sensitivity: "base" }),
      );
  }

  /** Créneaux à venir d'une routine : non commencés, instant ≥ maintenant (règle de `upcomingSlotCount`). */
  private upcomingOf(routine: Routine, isStarted: IsOccurrenceStarted): readonly Occurrence[] {
    const now = this.deps.now().getTime();
    return routineOccurrences(routine, isStarted).filter(
      (occurrence) => !occurrence.started && occurrenceInstant(occurrence.date, occurrence.time).getTime() >= now,
    );
  }

  /**
   * D-566 (23/11/2026) : créneaux à venir de chaque routine compris dans [`start`, `end`] et hors de cette période — feuille
   * « Rattacher » (« X créneaux sur la période, Y en dehors ») et question posée au rattachement.
   */
  async periodSlotCountsFor(
    routines: readonly Routine[],
    start: LocalDate,
    end: LocalDate,
  ): Promise<ReadonlyMap<string, { readonly inside: number; readonly outside: number; readonly before: number; readonly unstartedInside: number }>> {
    const isStarted = await this.startedTest();
    const within = (date: LocalDate) => date >= start && date <= end;
    return new Map(
      routines.map((routine) => {
        const upcoming = this.upcomingOf(routine, isStarted);
        const inside = upcoming.filter((occurrence) => within(occurrence.date)).length;
        // D-564 : créneaux non commencés de la période, passés compris (règle du Journal appliquée à la période).
        const unstartedInside = routineOccurrences(routine, isStarted).filter((occurrence) => !occurrence.started && within(occurrence.date)).length;
        // Lot 2 (D-635, B04) : créneaux à venir avant le début, comptés à part de ceux d’après la fin.
        const before = upcoming.filter((occurrence) => occurrence.date < start).length;
        return [routine.id, { inside, outside: upcoming.length - inside, before, unstartedInside }] as const;
      }),
    );
  }

  /**
   * D-564 (23/11/2026) : Séances des occurrences de chaque routine comprises dans [`start`, `end`] (passées, commencées et à venir) —
   * seules ces occurrences appartiennent au programme. Une routine sans occurrence dans la période est absente du résultat
   * (cartes du catalogue des programmes, « N planifications · N séances »).
   */
  async periodSessionsFor(
    routines: readonly Routine[],
    start: LocalDate,
    end: LocalDate,
    // Performance des listes (règle permanente, décision de Hermann du 27/12/2026 : « Lire une fois, passer en paramètre ») : historique
    // déjà lu par l'appelant ; absent : lu ici.
    executions?: readonly OccurrenceExecution[],
  ): Promise<ReadonlyMap<string, ReadonlySet<string>>> {
    const isStarted = executions === undefined ? await this.startedTest() : startedTestOf(executions);
    const result = new Map<string, ReadonlySet<string>>();
    for (const routine of routines) {
      const inside = routineOccurrences(routine, isStarted).filter((occurrence) => occurrence.date >= start && occurrence.date <= end);
      if (inside.length > 0) result.set(routine.id, new Set(inside.flatMap((occurrence) => occurrence.contents.map((content) => content.sessionId))));
    }
    return result;
  }

  /**
   * Carte du catalogue des programmes (Hermann, 24/12/2026, « 9/39 ») : séances des créneaux de [`start`, `end`], et parmi elles les
   * séances faites — dernière Exécution terminée menée au bout, complète ou partielle ; une séance arrêtée n'est pas comptée.
   */
  async periodProgress(
    routines: readonly Routine[],
    start: LocalDate,
    end: LocalDate,
    isArchived: (sessionId: string) => boolean = () => false,
    executions?: readonly OccurrenceExecution[],
  ): Promise<{ readonly done: number; readonly total: number }> {
    const { done, total } = await this.periodDone(routines, start, end, isArchived, executions);
    return { done, total };
  }

  /**
   * Décision de Hermann du 26/12/2026 : « Les deux indicateurs du tableau de bord comptent le même ensemble : les séances prévues par
   * les routines actuellement rattachées au programme, chacune une seule fois, d'après sa dernière exécution terminée ou partielle. »
   * `counted` : Exécutions retenues pour « x » (une par séance comptée), donc celles dont le Ressenti a une colonne.
   */
  async periodDone(
    routines: readonly Routine[],
    start: LocalDate,
    end: LocalDate,
    isArchived: (sessionId: string) => boolean = () => false,
    // Performance des listes (27/12/2026) : historique déjà lu par l'appelant (carrousel, catalogue) ; absent : lu ici.
    given?: readonly OccurrenceExecution[],
  ): Promise<{ readonly done: number; readonly total: number; readonly counted: ReadonlySet<string> }> {
    return periodDoneOf(routines, start, end, isArchived, given ?? (await this.listOccurrenceExecutions()));
  }

  /**
   * D-566 : créneaux à venir hors de [`start`, `end`] d'une routine modifiée depuis le Journal, avant enregistrement (`draft`) ;
   * sans brouillon, la routine enregistrée.
   */
  /** Lot 2 (D-635 ; B04, B21) : créneaux à venir du brouillon dans [`start`, `end`], hors de la période et avant son début. */
  async draftPeriodCounts(routineId: string, start: LocalDate, end: LocalDate, draft: RoutineDraft): Promise<{ readonly inside: number; readonly outside: number; readonly before: number }> {
    const stored = await this.deps.repository.get(routineId);
    if (stored === null) return { inside: 0, outside: 0, before: 0 };
    return (await this.periodSlotCountsFor([withDraft(stored, draft)], start, end)).get(routineId) ?? { inside: 0, outside: 0, before: 0 };
  }

  async outsidePeriodSlotCount(routineId: string, start: LocalDate, end: LocalDate, draft?: RoutineDraft): Promise<number> {
    const stored = await this.deps.repository.get(routineId);
    if (stored === null) return 0;
    const routine: Routine = draft === undefined ? stored : withDraft(stored, draft);
    return (await this.periodSlotCountsFor([routine], start, end)).get(routineId)?.outside ?? 0;
  }

  /**
   * D-566 « Supprimer » (créneaux à venir hors de la période [`start`, `end`] d'un programme, au rattachement ou à la modification
   * depuis le Journal). Rend le nombre de créneaux supprimés (snackbar, recette du 23/11/2026, d3). Les créneaux commencés ou
   * passés ne sont jamais touchés.
   *
   * Recette du 23/11/2026 (d4, d6 — Hermann : « Je vérifie le parcours dans le journal, il a toujours la date du 19 décembre » ;
   * « je change la date du parcours au 20 décembre […] je ne trouve pas les occurrences qui devraient être recréées ») : une
   * routine bornée par une date (« jusqu'au ») est raccourcie — sa fin devient celle du programme, ou la date de son dernier créneau
   * conservé si elle est postérieure — au lieu de retirer un à un les créneaux d'après la période ; étendre ensuite sa fin les
   * recrée. Les autres créneaux hors période (avant le début, routine « pendant N » ou sans répétition, créneau déplacé à la main)
   * restent retirés un à un. [Retrait un à un de tous les créneaux, définitif (`removeUpcomingSlots`) — remplacé pour D-566.]
   * [« pendant N » non raccourci : N compte des semaines entières, une coupe au milieu d'une semaine retirerait des créneaux de
   * la période — interprétation technique. — Remplacé le 23/11/2026 (D-567, lot 4) : voir ci-dessous.]
   *
   * D-567 (Hermann, 23/11/2026 ; `docs/KODJO-Programme-recette-2026-11-23.md` § 4) : « Supprimer » ramène la date de fin de la
   * routine à celle du programme — aussi pour une routine « pendant N », qui devient « jusqu'au » la fin du programme (aucun
   * créneau de la période n'est retiré ; étendre ensuite la fin recrée les créneaux). Constat x10 du 23/11/2026 (parcours
   * « pendant 9 semaines » sans créneau du 2 au 9 janvier) : les créneaux d'une routine « pendant N » retirés un à un restaient
   * retirés après une extension. Si la routine commençait avant le programme sans séance réalisée avant son début, sa date de
   * début est ramenée à celle du programme ; sinon elle ne bouge pas. [Le début n'est déplacé que si les créneaux de la période
   * restent identiques (dates et séances : ancrage des semaines « toutes les N semaines », rotation « x fois sur n ») — sinon
   * il ne bouge pas et les créneaux d'avant la période sont retirés un à un : interprétation technique.] Les créneaux réalisés
   * ne sont jamais touchés.
   */
  async removeOutsidePeriod(routineId: string, start: LocalDate, end: LocalDate): Promise<number> {
    const stored = await this.deps.repository.get(routineId);
    if (stored === null) return 0;
    const isStarted = await this.startedTest();
    const removed = this.upcomingOf(stored, isStarted).filter((occurrence) => occurrence.date < start || occurrence.date > end);
    if (removed.length === 0) return 0;
    const keys = new Set(removed.map((occurrence) => occurrence.key));
    const routine = withinProgramDates(stored, keys, start, end, isStarted);
    const remaining = routineOccurrences(routine, isStarted)
      .filter((occurrence) => keys.has(occurrence.key))
      .map((occurrence) => occurrence.key);
    // D-568 : créneaux hors période supprimés (D-566) — sans trace ; une trace hors période disparaît aussi (non comptée).
    const traces = traceKeys(routine, isStarted, (occurrence) => occurrence.date < start || occurrence.date > end);
    await this.deps.repository.save({ ...routine, exclusions: [...new Set([...routine.exclusions, ...remaining, ...traces])], updatedAt: this.deps.now().toISOString() });
    return this.written(removed.length);
  }

  /**
   * Lot 2 des programmes (D-635, bornes liées) : routines telles qu'elles seront après le changement de période de leur programme
   * (`followedProgramPeriod`), sans écriture — base des décomptes de la confirmation.
   */
  async followedRoutines(routines: readonly Routine[], before: ProgramPeriodBounds, after: ProgramPeriodBounds, calendar?: MilestoneCalendar): Promise<readonly Routine[]> {
    if (calendar === undefined && before.start === after.start && before.end === after.end) return routines;
    const today = formatLocalDate(this.deps.now());
    // D-706 : une routine commencée garde son début ; seule sa fin suit encore son échéance.
    const started = firstRealizedDates(await this.listOccurrenceExecutions());
    return routines.map((routine) => followedProgramPeriod(routine, after, today, calendar, started.get(routine.id) ?? null));
  }

  /**
   * Lot 2b des programmes (B14, B15, B22, B23 ; O3) : collisions et recouvrements de `candidates` avec toutes les autres routines,
   * dans l'état `replacing` pour celles qui changent dans la même édition. Lecture seule.
   */
  private async collisionsOf(candidates: readonly Routine[], replacing: ReadonlyMap<string, Routine> = new Map()): Promise<CollisionView> {
    if (candidates.length === 0) return { ...EMPTY_COLLISION_REPORT, names: new Map() };
    const stored = await this.deps.repository.list();
    const known = new Set(stored.map((routine) => routine.id));
    const others = [...stored.map((routine) => replacing.get(routine.id) ?? routine), ...candidates.filter((routine) => !known.has(routine.id))];
    const isStarted = await this.startedTest();
    const today = formatLocalDate(this.deps.now());
    const accepted = (await this.deps.collisionAcceptances?.acceptedIds()) ?? new Set<string>();
    const report = mergeCollisionReports(candidates.map((candidate) => routineCollisions(candidate, others, today, isStarted, accepted)));
    return { ...report, names: new Map(others.map((routine) => [routine.id, routine.name])) };
  }

  /**
   * Lot 2b : collisions de la routine telle que le brouillon l'écrirait — création (`routineId` `null`) ou modification des dates,
   * de la fréquence ou de la composition (B22, B23).
   */
  async draftCollisions(routineId: string | null, draft: RoutineDraft): Promise<CollisionView> {
    if (routineId === null) return this.collisionsOf([this.newRoutine(draft, DRAFT_ROUTINE_ID)]);
    const stored = await this.deps.repository.get(routineId);
    if (stored === null) return { ...EMPTY_COLLISION_REPORT, names: new Map() };
    return this.collisionsOf([withDraft(stored, draft)]);
  }

  /** Lot 2b (B09, B12) : collisions des routines dont les bornes liées suivent la nouvelle période du programme. */
  async periodCollisions(routines: readonly Routine[], before: ProgramPeriodBounds, after: ProgramPeriodBounds): Promise<CollisionView> {
    const followed = await this.followedRoutines(routines, before, after);
    const changed = followed.filter((routine, index) => routine !== routines[index]);
    return this.collisionsOf(changed, new Map(followed.map((routine) => [routine.id, routine])));
  }

  /** B16 « Garder les deux » : paires mémorisées ; `createdId` remplace l'identité provisoire d'une routine créée. */
  async acceptCollisions(pairs: readonly CollisionPair[], createdId?: string): Promise<void> {
    const store = this.deps.collisionAcceptances;
    if (store === undefined || pairs.length === 0) return;
    const resolve = (routineId: string) => (routineId === DRAFT_ROUTINE_ID && createdId !== undefined ? createdId : routineId);
    const resolved = pairs.map((pair) => ({ ...pair, own: { ...pair.own, routineId: resolve(pair.own.routineId) }, other: { ...pair.other, routineId: resolve(pair.other.routineId) } }));
    await store.accept(resolved, this.deps.now().toISOString());
  }

  /** D-698 : échéances de la routine recalculées (période, structure, phases) ; rien n'est écrit si elle ne change pas. */
  async followProgramPeriod(routineId: string, before: ProgramPeriodBounds, after: ProgramPeriodBounds, calendar?: MilestoneCalendar): Promise<void> {
    const stored = await this.deps.repository.get(routineId);
    if (stored === null) return;
    const [next] = await this.followedRoutines([stored], before, after, calendar);
    if (next === undefined || next === stored) return;
    await this.deps.repository.save({ ...next, updatedAt: this.deps.now().toISOString() });
  }

  /** Recette du 25/12/2026 (M) : routine rattachée à un programme en cycles, étendue à tout le programme (`cycleAttachedRoutine`). */
  async extendToCycleProgram(routineId: string, firstLoadPhaseId: string | null, calendar: MilestoneCalendar): Promise<void> {
    const stored = await this.deps.repository.get(routineId);
    if (stored === null) return;
    const next = cycleAttachedRoutine(stored, firstLoadPhaseId, calendar, formatLocalDate(this.deps.now()), await this.firstRealizedDate(routineId));
    if (next === stored) return;
    await this.deps.repository.save({ ...next, updatedAt: this.deps.now().toISOString() });
  }

  /**
   * D-566 « Supprimer » (créneaux hors période) et D-564 « Supprimer avec ses routines » (créneaux de la période) : retire les
   * créneaux à venir de la routine dont la date vérifie `remove`. Les créneaux commencés ou passés ne sont jamais touchés. Rend
   * le nombre de créneaux retirés.
   */
  async removeUpcomingSlots(routineId: string, remove: (date: LocalDate) => boolean, options: { readonly includePast?: boolean } = {}): Promise<number> {
    const stored = await this.deps.repository.get(routineId);
    if (stored === null) return 0;
    const isStarted = await this.startedTest();
    // `includePast` (D-564, suppression d'un programme) : tous les créneaux non commencés, passés compris (règle du Journal).
    const candidates = options.includePast === true ? routineOccurrences(stored, isStarted).filter((occurrence) => !occurrence.started) : this.upcomingOf(stored, isStarted);
    const keys = candidates.filter((occurrence) => remove(occurrence.date)).map((occurrence) => occurrence.key);
    // D-568 : suppression d'un programme ou hors période — sans trace ; une trace de ces dates disparaît aussi (non comptée).
    const now = this.deps.now().getTime();
    const traces = traceKeys(
      stored,
      isStarted,
      (occurrence) => remove(occurrence.date) && (options.includePast === true || occurrenceInstant(occurrence.date, occurrence.time).getTime() >= now),
    );
    if (keys.length === 0 && traces.length === 0) return 0;
    await this.deps.repository.save({ ...stored, exclusions: [...new Set([...stored.exclusions, ...keys, ...traces])], updatedAt: this.deps.now().toISOString() });
    return this.written(keys.length);
  }

  /** D-537 : historique (au moins une occurrence commencée) et nombre de créneaux non commencés supprimés. */
  async deletionPlan(routineId: string): Promise<RoutineDeletionPlan | null> {
    const routine = await this.deps.repository.get(routineId);
    if (routine === null) return null;
    const occurrences = routineOccurrences(routine, await this.startedTest());
    return { history: occurrences.some((occurrence) => occurrence.started), count: occurrences.filter((occurrence) => !occurrence.started).length };
  }

  /**
   * Hermann, 18/12/2026 (croix du programme) : une routine modifiée depuis le programme est rétablie telle qu'elle était à l'ouverture
   * du programme (instantané pris par l'écran), rappels compris.
   */
  async restoreRoutine(routine: Routine): Promise<void> {
    await this.deps.repository.save(routine);
    await this.refreshReminders();
  }

  getRoutine(routineId: string): Promise<Routine | null> {
    return this.deps.repository.get(routineId);
  }

  /**
   * Séances replanifiées non réalisées des créneaux manqués d'une routine (Hermann, 01/01/2027, D-721 : cadre « Séances replanifiées »
   * de la fenêtre Planifier de la routine d'origine).
   */
  async pendingReplacements(originRoutineId: string): Promise<readonly PendingReplacement[]> {
    // Règle de performance (27/12/2026) : lectures de l'état actif / terminé, gardées jusqu'à la prochaine écriture.
    const { routines, executions } = await this.activityRead();
    return pendingReplacementsOf(routines, executions, this.deps.now()).filter((item) => item.slot.routineId === originRoutineId);
  }

  /**
   * Hermann, 01/01/2027 (D-721) : date et heure d'une séance replanifiée changées depuis la fenêtre de la routine d'origine. La séance
   * reste liée au même créneau manqué (`replacesSlot` inchangé) ; placée à la main, comme à sa création. Instant passé : rien n'est
   * écrit (`false`).
   */
  async moveReplacement(routineId: string, date: LocalDate, time: LocalTime): Promise<boolean> {
    const stored = await this.deps.repository.get(routineId);
    if (stored === null || stored.replacesSlot === undefined || !isLocalDate(date) || !isLocalTime(time)) return false;
    if (occurrenceInstant(date, time).getTime() < this.deps.now().getTime()) return false;
    const { overrides: _previous, ...rest } = stored;
    const moved: Routine = { ...rest, startDate: date, time, exclusions: [], updatedAt: this.deps.now().toISOString() };
    const first = routineOccurrences(moved)[0];
    const routine: Routine =
      first === undefined
        ? moved
        : {
            ...moved,
            overrides: [
              { key: first.key, index: first.index, date: null, time: null, sessions: null, reminderOverridden: false, reminderMinutes: null, startedAt: null, manualDateTime: true },
            ],
          };
    await this.deps.repository.save(routine);
    return this.written(true);
  }

  /**
   * D-553 (21/11/2026) : validations du brouillon ; un nom vide bloque (« Nom obligatoire »). D-695 (Hermann, 13/12/2026) : « Noms
   * des routines : aucun suffixe ni index. Retire le « (2) » ajouté aux routines dupliquées. Deux routines de même nom se
   * distinguent par leur programme. » — les homonymes sont autorisés. [D-563 nom (23/11/2026) : unicité parmi les routines
   * actives, contrôlée par `takenNameProposal`, et premier nom libre proposé (`routineNameProposal`, `activeRoutineNames`,
   * `activeRoutines`) — remplacé et retiré.]
   */
  private issuesOf(draft: RoutineDraft): RoutineValidationIssue[] {
    return [...validateRoutineDraft(draft)];
  }

  private newRoutine(draft: RoutineDraft, id: string): Routine {
    const at = this.deps.now().toISOString();
    const routine: Routine = {
      id,
      name: draft.name.trim(),
      ...(draft.nameGenerated === true ? { nameGenerated: true } : {}),
      startDate: draft.startDate,
      time: draft.time,
      repetition: draft.repetition,
      entries: draft.entries,
      exclusions: [],
      reminderMinutes: draft.reminderMinutes ?? null,
      // PROG-CAT-01 (D-549) : « + Planifier une séance » depuis un programme crée une routine rattachée.
      ...(draft.programId !== undefined && draft.programId !== null ? { programId: draft.programId } : {}),
      ...withoutNull(draftMilestones(null, draft)),
      // D-711 : semaines allégées d'une routine d'un programme en cycles.
      ...(draft.programId != null && draft.deload !== undefined && draft.deload.length > 0 ? { deload: draft.deload } : {}),
      // D-719 : position dans le cycle (programme en cycles).
      ...(draft.programId != null && draft.cycleWindow !== undefined ? { cycleWindow: draft.cycleWindow } : {}),
      // D-721 (Hermann, 28/12/2026) : séance replanifiée depuis le tableau de bord, liée au créneau manqué qu'elle remplace.
      ...(draft.programId != null && draft.replacesSlot !== undefined ? { replacesSlot: draft.replacesSlot } : {}),
      createdAt: at,
      updatedAt: at,
    };
    if (routine.programId === undefined) return routine;
    // D-674 B3 (Hermann, 11/12/2026) : la première séance d'une routine créée avec un programme — depuis le programme ou depuis
    // l'Agenda (arbitrage B-2 du lot 1 : « Oui, même règle ») — est placée à la main : elle reste au jour choisi, même un jour de
    // repos ; les suivantes sont générées (règle A).
    const first = routineOccurrences(routine)[0];
    if (first === undefined) return routine;
    const mark: OccurrenceOverride = {
      key: first.key,
      index: first.index,
      date: null,
      time: null,
      sessions: null,
      reminderOverridden: false,
      reminderMinutes: null,
      startedAt: null,
      manualDateTime: true,
    };
    return { ...routine, overrides: [mark] };
  }

  /**
   * D-716, complément du 26/12/2026 : `id` — identifiant provisoire d'une routine planifiée depuis l'écran d'un programme, gardé à
   * l'enregistrement du programme (paliers et collisions du brouillon s'y rapportent).
   */
  async createRoutine(draft: RoutineDraft, id?: string): Promise<SaveRoutineResult> {
    const result = this.preparedCreation(draft, id ?? this.deps.newId());
    if (result.status !== "SAVED") return result;
    await this.deps.repository.save(result.routine);
    return this.written(result);
  }

  /**
   * D-716, complément du 26/12/2026 : routine telle que `createRoutine` l'enregistrerait (mêmes contrôles), sans rien écrire —
   * planification validée dans le brouillon d'un programme.
   */
  previewCreation(draft: RoutineDraft, id: string): Promise<SaveRoutineResult> {
    return Promise.resolve(this.preparedCreation(draft, id));
  }

  private preparedCreation(draft: RoutineDraft, id: string): SaveRoutineResult {
    const issues = this.issuesOf(draft);
    if (issues.length > 0) return { status: "INVALID", issues };
    // D-695 (Hermann, 13/12/2026) : homonyme autorisé. [D-563 nom (23/11/2026) : nom pris par une routine active, rien n'est
    // enregistré — remplacé.]
    const planned = this.newRoutine(draft, id);
    const at = new Date(planned.createdAt);
    const routine = withoutPast(planned, at);
    // Hermann, 23/12/2026 : « IL ne doit pas être possible de créer une routine avec une planification dans le passé. »
    if (planned.startDate < formatLocalDate(at) || (routine !== planned && routineOccurrences(routine).length === 0)) return { status: "INVALID", issues: ["IN_PAST"] };
    return { status: "SAVED", routine };
  }

  async updateRoutine(routineId: string, draft: RoutineDraft): Promise<SaveRoutineResult> {
    const result = await this.previewUpdate(routineId, draft);
    if (result.status !== "SAVED") return result;
    await this.deps.repository.save(result.routine);
    return this.written(result);
  }

  /**
   * D-716, complément du 26/12/2026 : routine telle que `updateRoutine` l'enregistrerait (mêmes règles), sans rien écrire —
   * planification validée dans le brouillon d'un programme.
   */
  async previewUpdate(routineId: string, draft: RoutineDraft): Promise<SaveRoutineResult> {
    const issues = this.issuesOf(draft);
    if (issues.length > 0) return { status: "INVALID", issues };
    const stored = await this.deps.repository.get(routineId);
    if (stored === null) return { status: "NOT_FOUND" };
    // D-536 : les occurrences commencées gardent la séquence de leur lancement.
    const existing = await this.frozen(stored, { expired: true });
    // D-706 : routine commencée — début gardé (au plus tard sa première séance réalisée), sans échéance de début.
    const startedOn = await this.firstRealizedDate(routineId);
    const startDate = startedOn === null ? draft.startDate : stored.startDate > startedOn ? startedOn : stored.startDate;
    const { nameGenerated: _previousMode, startMilestone: _previousStart, endMilestone: _previousEnd, ...rest } = existing;
    const routine: Routine = {
      ...rest,
      name: draft.name.trim(),
      // D-553 : le mode du nom suit le formulaire (nom généré, ou personnalisé dès qu'il est saisi).
      ...(draft.nameGenerated === true ? { nameGenerated: true } : {}),
      startDate,
      time: draft.time,
      repetition: draft.repetition,
      entries: draft.entries,
      exclusions: existing.exclusions,
      reminderMinutes: draft.reminderMinutes ?? null,
      ...withoutNull(draftMilestones(existing, startedOn === null ? draft : { ...draft, startMilestone: null })),
      // D-711 : réglage des semaines allégées porté par le brouillon (daté par le formulaire) ; absent : celui de la routine.
      ...(draft.deload !== undefined ? { deload: draft.deload } : {}),
      // D-719 : position dans le cycle portée par le brouillon ; absente : celle de la routine.
      ...(draft.cycleWindow !== undefined ? { cycleWindow: draft.cycleWindow } : {}),
      updatedAt: this.deps.now().toISOString(),
    };
    // D-695 (Hermann, 13/12/2026) : homonyme autorisé. [D-563 nom (23/11/2026) : une modification qui laisse ou rend active la
    // routine vérifie le nom ; pris par une routine active, rien n'est enregistré — remplacé.]
    const isStarted = await this.startedTest();
    const saved = withoutInventedPast(existing, withoutStaleTraces(routine, isStarted), isStarted, new Date(routine.updatedAt));
    return { status: "SAVED", routine: saved } as const;
  }

  /**
   * D-537 (Journal) : sans occurrence commencée, la Routine est supprimée avec ses occurrences ; sinon ses occurrences non
   * commencées sont supprimées et elle est archivée, ses occurrences commencées restant dans l'historique.
   */
  async deleteRoutine(routineId: string, options?: { readonly endOn?: LocalDate; readonly withReplacements?: boolean }): Promise<boolean> {
    const stored = await this.deps.repository.get(routineId);
    if (stored === null) return false;
    const routine = await this.frozen(stored);
    const isStarted = await this.startedTest();
    const occurrences = routineOccurrences(routine, isStarted);
    /*
     * Hermann, 02/01/2027 (classe B ; routine d'origine retirée du programme, `withReplacements`) : « les séances exécutées restent
     * (initiales ou replanifiées) ; toutes les séances à venir disparaissent, séances replanifiées non faites comprises. Frise : la ligne
     * de la routine reste s'il y a au moins une séance exécutée, sur la période de ces séances […] ; sinon la ligne et tous ses points
     * disparaissent. » Routines ponctuelles qui remplacent un de ses créneaux (D-721) : même règle ; une séance replanifiée exécutée
     * garde la routine d'origine (terminée, pas supprimée). Hermann, 02/01/2027 (réponse 2) : « Routine retirée : elle s'arrête à la date
     * du retrait » — terminée à la date du jour (`endOn`). [Terminée à sa dernière séance exécutée (même jour, commit 02b51a697) — remplacé.]
     */
    let lastStarted: LocalDate | null = null;
    for (const occurrence of occurrences) if (occurrence.started && (lastStarted === null || occurrence.date > lastStarted)) lastStarted = occurrence.date;
    if (options?.withReplacements === true) {
      const replacing = (await this.deps.repository.list()).filter((item) => item.id !== routineId && item.replacesSlot?.routineId === routineId);
      for (const item of replacing) {
        for (const occurrence of routineOccurrences(await this.frozen(item), isStarted))
          if (occurrence.started && (lastStarted === null || occurrence.date > lastStarted)) lastStarted = occurrence.date;
        await this.deleteRoutine(item.id, options);
      }
    }
    if (lastStarted === null) return this.written(await this.deps.repository.delete(routineId));
    // D-540 (20/11/2026) : plus d'archivage — les créneaux non commencés (expirés compris) sont retirés ; la routine, sans créneau
    // à venir ni rattrapable, est terminée (état calculé). [D-537 : routine archivée (`archivedAt`) — remplacé.]
    // D-568 : suppression de la routine depuis le Journal — sans trace (les traces non commencées sont retirées aussi).
    const removed = [...occurrences.filter((occurrence) => !occurrence.started).map((occurrence) => occurrence.key), ...traceKeys(routine, isStarted, () => true)];
    const at = this.deps.now().toISOString();
    // Hermann, 26/12/2026 (routine commencée supprimée depuis un programme, `endOn`) : terminée à la date du jour, sans détacher —
    // répétition arrêtée à cette date, échéance de fin oubliée (elle ne la recalcule plus).
    const endOn = options?.endOn;
    const ended =
      endOn !== undefined && routine.repetition !== null && (routine.repetition.end.kind !== "UNTIL" || routine.repetition.end.date > endOn)
        ? { repetition: { ...routine.repetition, end: { kind: "UNTIL" as const, date: endOn } }, endMilestone: null }
        : {};
    await this.deps.repository.save({
      ...routine,
      ...ended,
      exclusions: [...new Set([...routine.exclusions, ...removed])],
      overrides: (routine.overrides ?? []).filter((item) => item.startedAt !== null),
      updatedAt: at,
    });
    return this.written(true);
  }

  /**
   * Hermann, 02/01/2027 (classe B, programme changé pour « Aucun » dans Planifier) : « 2. Séances replanifiées non faites de la routine :
   * supprimées. » Routines ponctuelles qui remplacent un de ses créneaux (D-721) sans séance commencée : supprimées. Retourne `true` s'il
   * reste une séance replanifiée faite.
   */
  async deleteUnstartedReplacements(routineId: string): Promise<boolean> {
    const isStarted = await this.startedTest();
    let startedLeft = false;
    for (const item of (await this.deps.repository.list()).filter((candidate) => candidate.id !== routineId && candidate.replacesSlot?.routineId === routineId)) {
      if (routineOccurrences(await this.frozen(item), isStarted).some((occurrence) => occurrence.started)) startedLeft = true;
      else await this.deps.repository.delete(item.id);
    }
    return startedLeft;
  }

  /** Au moins une séance commencée (réalisée) de la routine. */
  async hasStartedOccurrence(routineId: string): Promise<boolean> {
    const stored = await this.deps.repository.get(routineId);
    if (stored === null) return false;
    return routineOccurrences(await this.frozen(stored), await this.startedTest()).some((occurrence) => occurrence.started);
  }

  /**
   * Hermann, 02/01/2027 (classe B) : « 1. Routine déjà commencée : ses séances faites restent comptées dans le programme. La routine y est
   * terminée à la date du jour et continue hors programme à partir de ce jour (scission ; moyen technique à ton choix […]). »
   * Scission retenue : la routine d'origine (même identifiant, séances réalisées et passages de paliers) reste dans le programme,
   * terminée à `endOn` (règle de « Terminer », `deleteRoutine`) ; une nouvelle routine (`newId`), sans programme, reprend ses réglages
   * enregistrés à partir de `from` — créneaux supprimés à venir gardés supprimés, créneau déjà commencé du même jour exclu (pas de
   * doublon), entrées recréées. Hermann, 02/01/2027 (« Si tu avais modifié une séance à venir pour un seul jour (heure ou contenu),
   * faut-il que la routine hors programme reprenne cette modification ? » → « oui ») : les séances à venir modifiées une à une (non
   * commencées, à partir de `from`) passent à la suite ; l'origine terminée ne les garde pas (`deleteRoutine` ne garde que les
   * commencées). [Occurrences modifiées une à une non reprises — remplacé.] Routine sans répétition : jamais scindée (`leaveProgram`).
   * Retourne la nouvelle routine.
   */
  async splitOutsideProgram(routineId: string, options: { readonly from: LocalDate; readonly endOn: LocalDate; readonly newId: string }): Promise<Routine | null> {
    const stored = await this.deps.repository.get(routineId);
    if (stored === null) return null;
    const isStarted = await this.startedTest();
    const startedKeys = routineOccurrences(await this.frozen(stored), isStarted)
      .filter((occurrence) => occurrence.started && occurrence.key.slice(0, 10) >= options.from)
      .map((occurrence) => occurrence.key);
    const entryId = (id: string) => `${options.newId}:${id}`;
    let continuation: Routine | null = null;
    if (stored.repetition !== null && (stored.repetition.end.kind !== "UNTIL" || stored.repetition.end.date >= options.from)) {
      const { startMilestone: _start, endMilestone: _end, replacesSlot: _replaces, cycleWindow: _cycle, deload: _deload, overrides: _overrides, archivedAt: _archived, ...rest } = stored;
      const at = this.deps.now().toISOString();
      continuation = {
        ...rest,
        id: options.newId,
        programId: null,
        startDate: options.from,
        // Entrées recréées (identifiants uniques), mêmes séances et fréquences.
        entries: stored.entries.map((entry) => ({ ...entry, id: entryId(entry.id) })),
        exclusions: [...new Set([...stored.exclusions.filter((key) => key.slice(0, 10) >= options.from), ...startedKeys])],
        createdAt: at,
        updatedAt: at,
      };
      // Séances à venir modifiées une à une : reprises, rang recalculé dans la suite, entrées renvoyées vers celles de la suite.
      const ranks = new Map(routineOccurrences(continuation).map((occurrence) => [occurrence.key, occurrence.index] as const));
      const moved = (stored.overrides ?? [])
        .filter((item) => item.startedAt === null && item.key.slice(0, 10) >= options.from && (item.added === true || ranks.has(item.key)))
        .map((item) => ({
          ...item,
          index: ranks.get(item.key) ?? item.index,
          sessions: item.sessions === null ? null : item.sessions.map((session) => (session.entryId === null ? session : { ...session, entryId: entryId(session.entryId) })),
        }));
      if (moved.length > 0) continuation = { ...continuation, overrides: moved };
      await this.deps.repository.save(continuation);
    }
    // Séance replanifiée faite : l'origine est commencée (gardée, terminée), comme pour « Terminer ».
    await this.deleteRoutine(routineId, { endOn: options.endOn, withReplacements: true });
    return continuation;
  }

  /**
   * D-718 (registre ch. 07 ; Hermann, 27/12/2026 : « si l'archivage touche au moins une routine (de programme ou non), une confirmation
   * native nomme chaque routine concernée et ce qui lui arrive (« terminée » ou « continue sans <séance> ») ») : routines actives dont une
   * entrée porte la séance. `ends` : plus aucune autre séance active (routine à séance unique, ou parcours dont toutes les séances
   * seraient archivées — « Le parcours n'est terminé que si toutes ses séances sont archivées »). [D-023 : routines associées
   * supprimées — remplacé le 26/12/2026 par D-718.]
   */
  async archiveImpact(
    sessionId: string,
    activeSessionIds: ReadonlySet<string>,
  ): Promise<readonly { readonly routineId: string; readonly name: string; readonly ends: boolean }[]> {
    const routines = await this.deps.repository.list();
    const isStarted = await this.startedTest();
    const now = this.deps.now();
    return routines
      .filter((routine) => routine.entries.some((entry) => entry.sessionId === sessionId) && isRoutineActiveAt(routine, now, isStarted))
      .map((routine) => ({
        routineId: routine.id,
        name: routine.name,
        ends: routine.entries.every((entry) => entry.sessionId === sessionId || !activeSessionIds.has(entry.sessionId)),
      }));
  }

  /**
   * D-718 (Hermann, 27/12/2026 : « Routine à séance unique : terminée à la confirmation. Les créneaux à venir sont retirés. Les
   * créneaux passés, l'historique et le rattachement de la séance sont conservés. ») : même mécanisme que la routine commencée
   * terminée depuis un programme (D-722, `deleteRoutine` avec `endOn`) — répétition arrêtée à la date du jour, échéance de fin
   * oubliée — mais jamais de suppression, même sans créneau commencé (FORBIDDEN : supprimer une routine). Retirés : les créneaux non
   * commencés encore à venir ou rattrapables (D-540 : ce sont eux qui font une routine active) ; gardés : créneaux commencés, créneaux
   * expirés qui le restent, entrées (rattachement de la séance), programme.
   */
  async endRoutine(routineId: string, endOn: LocalDate = formatLocalDate(this.deps.now())): Promise<boolean> {
    const stored = await this.deps.repository.get(routineId);
    if (stored === null) return false;
    const routine = await this.frozen(stored);
    const isStarted = await this.startedTest();
    const removed = new Set<string>();
    // Routine qui commence après aujourd'hui : arrêtée à son début (une fin avant le début n'est pas une répétition valide).
    const until = routine.startDate > endOn ? routine.startDate : endOn;
    const ended =
      routine.repetition !== null && (routine.repetition.end.kind !== "UNTIL" || routine.repetition.end.date > until)
        ? { repetition: { ...routine.repetition, end: { kind: "UNTIL" as const, date: until } }, endMilestone: null }
        : {};
    const next: Routine = { ...routine, ...ended };
    // Créneaux encore produits après l'arrêt de la répétition (jour même, ajoutés à la main), et créneau expiré redevenu rattrapable
    // (D-540 : son délai court jusqu'au créneau suivant, retiré ; dernier créneau : 10 jours) — retirés aussi, jusqu'à ce qu'aucun
    // ne reste à venir ni rattrapable. Les créneaux expirés avant un créneau gardé restent dans l'historique.
    for (;;) {
      const pending = withExpiry(routineOccurrences({ ...next, exclusions: [...routine.exclusions, ...removed] }, isStarted), this.deps.now()).filter(
        (occurrence) => !occurrence.started && !occurrence.expired,
      );
      if (pending.length === 0) break;
      for (const occurrence of pending) removed.add(occurrence.key);
    }
    await this.deps.repository.save({
      ...next,
      exclusions: [...new Set([...routine.exclusions, ...removed])],
      overrides: (routine.overrides ?? []).filter((item) => !removed.has(item.key)),
      updatedAt: this.deps.now().toISOString(),
    });
    return this.written(true);
  }

  /**
   * D-537 (Agenda) : retire une occurrence ; refusé pour une occurrence commencée.
   * D-568 / RM-276 (23/11/2026) : une occurrence prévue par la répétition d'une routine garde une trace « Supprimée » (ses séances
   * jouées passent à l'état supprimé, date et heure prévues conservées) ; un créneau ajouté à la main (RM-273) ou un créneau
   * unique disparaît (retrait, comme avant).
   */
  async excludeOccurrence(routineId: string, occurrenceKey: string): Promise<boolean> {
    const found = await this.getOccurrence(routineId, occurrenceKey);
    if (found !== null && found.occurrence.started) return false;
    if (found !== null && keepsTrace(found.routine, found.occurrence)) {
      const routine = await this.frozen(found.routine);
      const sessions = found.occurrence.sessions.map((session) => (session.active ? { ...session, active: false, deleted: true as const } : session));
      await this.saveOccurrenceSessions(routine, found.occurrence, sessions);
      return this.written(true);
    }
    return this.written(await this.deps.repository.addExclusion(routineId, occurrenceKey, this.deps.now().toISOString()));
  }

  /**
   * D-568 / RM-276 : « Rétablir » une occurrence supprimée avec trace — toutes ses séances supprimées (`sessionIndex` `null`), ou
   * une Séance de parcours (`sessionIndex` : rang dans la liste des séances de l'occurrence). L'occurrence redevient prévue.
   * Refusé (`PAST`) quand sa date est passée (« tant que la date n'est pas passée » : comparaison au jour, interprétation
   * technique). Une occurrence qui redevient identique à la routine n'est plus enregistrée.
   */
  async restoreOccurrence(routineId: string, occurrenceKey: string, sessionIndex: number | null): Promise<"RESTORED" | "PAST" | "NOT_FOUND"> {
    const current = await this.deps.repository.get(routineId);
    if (current === null) return "NOT_FOUND";
    const isStarted = await this.startedTest();
    const found =
      deletedOccurrences(current, isStarted).find((item) => item.key === occurrenceKey) ??
      routineOccurrences(current, isStarted).find((item) => item.key === occurrenceKey);
    if (found === undefined || !found.sessions.some((session, index) => session.deleted === true && (sessionIndex === null || index === sessionIndex))) return "NOT_FOUND";
    if (found.date < formatLocalDate(this.deps.now())) return "PAST";
    const sessions = found.sessions.map((session, index) => {
      if (session.deleted !== true || (sessionIndex !== null && index !== sessionIndex)) return session;
      const { deleted: _trace, ...rest } = session;
      return { ...rest, active: true };
    });
    await this.saveOccurrenceSessions(current, found, sessions);
    return this.written("RESTORED" as const);
  }

  /**
   * Enregistre le groupe « séances » d'une occurrence (D-536) ; redevenu égal à la routine et sans autre groupe modifié, l'occurrence
   * n'est plus enregistrée (D-568, rétablissement).
   */
  private async saveOccurrenceSessions(routine: Routine, occurrence: Occurrence, sessions: readonly OccurrenceSession[]): Promise<void> {
    const saved = (routine.overrides ?? []).find((item) => item.key === occurrence.key);
    const defaults = saved?.added === true ? addedOccurrenceSessions(routine) : routineSessionsAt(routine, occurrence.index);
    const followsRoutine =
      defaults.length === sessions.length &&
      defaults.every((session, rank) => {
        const other = sessions[rank]!;
        return other.deleted !== true && other.sessionId === session.sessionId && other.entryId === session.entryId && other.origin === session.origin && other.active === session.active;
      });
    const next: OccurrenceOverride =
      saved !== undefined
        ? { ...saved, sessions: followsRoutine ? null : sessions }
        : { key: occurrence.key, index: occurrence.index, date: null, time: null, sessions: followsRoutine ? null : sessions, reminderOverridden: false, reminderMinutes: null, startedAt: null };
    const empty =
      next.sessions === null && next.date === null && next.time === null && !next.reminderOverridden && next.startedAt === null && next.added !== true && next.manualDateTime !== true;
    const others = (routine.overrides ?? []).filter((item) => item.key !== occurrence.key);
    await this.deps.repository.save({ ...routine, overrides: empty ? others : [...others, next], updatedAt: this.deps.now().toISOString() });
  }

  /**
   * RM-123 : brouillon de duplication — liste ordonnée, motifs et paramètres ; nouvelles identités d'entrée. Hermann, 23/12/2026 :
   * « Si on copie une routine qui, quelle qu'elle soit, la date de début doit être rapportée à aujourd'hui par défaut. » ; la fin
   * « jusqu'au » est décalée d'autant (« décaler en effet la fin pour garder la même durée »). [Début d'origine — remplacé.]
   */
  async prepareDuplicate(routineId: string): Promise<RoutineDraft | null> {
    const routine = await this.deps.repository.get(routineId);
    if (routine === null) return null;
    const today = formatLocalDate(this.deps.now());
    return {
      // D-553 (21/11/2026) : la copie est une création — nom par défaut généré depuis ses Séances (§ 2). [RM-261 : nom vide, à
      // saisir, le nom étant unique — remplacé.] [Copie d'un nom personnalisé : non arbitrée, voir rapport AGENDA-SEANCES-01.]
      name: "",
      nameGenerated: true,
      startDate: today,
      time: routine.time,
      repetition: shiftedRepetition(routine.repetition, daysBetween(routine.startDate, today)),
      entries: routine.entries.map((entry) => ({ ...entry, id: this.deps.newId() })),
      reminderMinutes: routine.reminderMinutes,
    };
  }

  /**
   * Occurrences de la semaine contenant `anyDayOfWeek` (lundi → dimanche), passées comprises (D-525, 18/11/2026 ; [RM-049 :
   * occurrences futures seulement — remplacé]). `isPlannable` écarte les
   * contenus dont la Séance n'est plus active ou n'existe plus ; une occurrence sans contenu restant disparaît.
   */
  async weekOccurrences(anyDayOfWeek: LocalDate, isPlannable: (sessionId: string) => boolean): Promise<readonly Occurrence[]> {
    const monday = mondayOf(anyDayOfWeek);
    return this.rangeOccurrences(monday, addDays(monday, 6), isPlannable);
  }

  /**
   * D-553 (21/11/2026, spécification § 4) : rattachement automatique d'une Exécution lancée hors Agenda. Créneau éligible :
   * créneau autonome (une seule Séance active, la même), le même jour que le lancement, non commencé et non expiré ; un
   * parcours n'est jamais éligible (Séance de parcours lancée hors Agenda = « Hors planification »). Plusieurs créneaux : le plus
   * proche de l'heure de lancement, puis le plus ancien (heure prévue la plus tôt, puis routine la plus ancienne). `null` : hors
   * planification. [Égalité : « le plus ancien » lu comme l'heure prévue la plus tôt — interprétation technique.]
   */
  async autoAttachment(sessionId: string, at: Date): Promise<OccurrenceLink | null> {
    const day = formatLocalDate(at);
    const isStarted = await this.startedTest();
    const routines = await this.deps.repository.list();
    const candidates = routines.flatMap((routine) =>
      withExpiry(routineOccurrences(routine, isStarted), at)
        .filter(
          (occurrence) =>
            occurrence.date === day && !occurrence.started && !occurrence.expired && occurrence.sessions.length === 1 && occurrence.contents.length === 1 && occurrence.contents[0]!.sessionId === sessionId,
        )
        .map((occurrence) => ({ routine, occurrence, instant: occurrenceInstant(occurrence.date, occurrence.time).getTime() })),
    );
    const time = at.getTime();
    candidates.sort(
      (a, b) =>
        Math.abs(a.instant - time) - Math.abs(b.instant - time) ||
        a.instant - b.instant ||
        (a.routine.createdAt < b.routine.createdAt ? -1 : a.routine.createdAt > b.routine.createdAt ? 1 : 0),
    );
    const chosen = candidates[0];
    return chosen === undefined ? null : { routineId: chosen.routine.id, occurrenceKey: chosen.occurrence.key, rank: 1 };
  }

  /**
   * D-553 (21/11/2026, arbitrage 9) : « Supprimer » sur la carte d'une Séance de parcours retire cette Séance seule de
   * l'occurrence (`sessionIndex` : rang dans la liste des séances de l'occurrence, `OccurrenceContent.rank`). Refusé pour une
   * Séance exécutée (historique). La dernière Séance restante supprime le créneau (aucune ligne « Ⓟ » seule). Une Séance non
   * exécutée d'un parcours commencé peut être supprimée : elle n'est plus à rattraper ; le reste du créneau figé est inchangé.
   * Une Séance de la routine est désactivée (D-536, point 4 : jamais retirée), une Séance ajoutée à la main est retirée.
   */
  async removeOccurrenceSession(routineId: string, occurrenceKey: string, sessionIndex: number): Promise<"REMOVED" | "SLOT_REMOVED" | "EXECUTED" | "NOT_FOUND"> {
    const current = await this.deps.repository.get(routineId);
    if (current === null) return "NOT_FOUND";
    const routine = await this.frozen(current);
    const occurrence = routineOccurrences(routine, await this.startedTest()).find((item) => item.key === occurrenceKey);
    const target = occurrence?.sessions[sessionIndex];
    if (occurrence === undefined || target === undefined || !target.active) return "NOT_FOUND";
    const linked = (await this.listOccurrenceExecutions()).filter((execution) => execution.routineId === routineId && execution.occurrenceKey === occurrenceKey);
    const position = occurrence.contents.findIndex((content) => content.rank === sessionIndex) + 1;
    const executed = linked.some((execution) =>
      execution.sessionId !== undefined && execution.sessionId !== null
        ? execution.sessionId === target.sessionId && execution.rank === position
        : execution.rank === position,
    );
    if (executed) return "EXECUTED";
    // D-568 / RM-276 (23/11/2026) : parcours prévu par la répétition — trace par Séance ; la dernière supprimée laisse tout le
    // créneau visible, supprimé. [« La dernière Séance restante supprime le créneau » — remplacé pour ces créneaux ; inchangé pour
    // un créneau ajouté à la main ou unique.]
    if (keepsTrace(routine, occurrence)) {
      if (occurrence.contents.length <= 1 && occurrence.started) return "EXECUTED";
      const traced = occurrence.sessions.map((session, index) => (index === sessionIndex ? { ...session, active: false, deleted: true as const } : session));
      await this.saveOccurrenceSessions(routine, occurrence, traced);
      await this.refreshReminders();
      return occurrence.contents.length <= 1 ? "SLOT_REMOVED" : "REMOVED";
    }
    if (occurrence.contents.length <= 1) {
      if (occurrence.started) return "EXECUTED";
      await this.deps.repository.addExclusion(routineId, occurrenceKey, this.deps.now().toISOString());
      await this.refreshReminders();
      return "SLOT_REMOVED";
    }
    const sessions = occurrence.sessions.flatMap((session, index) =>
      index !== sessionIndex ? [session] : session.origin === "ADDED" ? [] : [{ ...session, active: false }],
    );
    const saved = (routine.overrides ?? []).find((item) => item.key === occurrenceKey);
    const next: OccurrenceOverride =
      saved !== undefined
        ? { ...saved, sessions }
        : { key: occurrenceKey, index: occurrence.index, date: null, time: null, sessions, reminderOverridden: false, reminderMinutes: null, startedAt: null };
    const others = (routine.overrides ?? []).filter((item) => item.key !== occurrenceKey);
    await this.deps.repository.save({ ...routine, overrides: [...others, next], updatedAt: this.deps.now().toISOString() });
    await this.refreshReminders();
    return "REMOVED";
  }

  /**
   * Données de l'Agenda en une lecture (recette du 20/11/2026 : liste lente à apparaître) : routines, créneaux de [`from`,
   * `to`] et Exécutions liées. [Avant : routines et Exécutions lues deux fois par chargement — choix technique.]
   */
  /**
   * D-714 précisé (registre ch. 07, 26/12/2026 ; Hermann : « Historique, séance exécutée : le détail déplié affiche les valeurs réellement
   * exécutées, série par série, celles des « Valeurs saisies » de la synthèse de séance, et le palier appliqué ») : la Séance telle
   * qu'exécutée — instantané figé au lancement (palier appliqué) dont chaque série porte sa valeur réalisée ; `null` sans instantané.
   * D-714 précisé (Hermann, 26/12/2026, commit 33bcb8af7) : avec, pour chaque exercice, ses séries prévues et réalisées (`comparison`,
   * « réalisé / prévu »).
   */
  async executedSnapshot(executionId: string): Promise<{ readonly snapshot: SessionSnapshot; readonly comparison: ReadonlyMap<string, ExecutedExercise> } | null> {
    if (this.deps.executionSnapshots === undefined || this.deps.executionResults === undefined) return null;
    const json = (await this.deps.executionSnapshots([executionId])).get(executionId);
    if (json === undefined) return null;
    const results = await this.deps.executionResults(executionId);
    return { snapshot: withExecutedValues(readSessionSnapshot(JSON.parse(json)), executedValues(json, results)), comparison: executedComparison(json, results) };
  }

  async agendaData(
    from: LocalDate,
    to: LocalDate,
  ): Promise<{
    readonly routines: readonly Routine[];
    readonly occurrences: readonly Occurrence[];
    readonly executions: readonly OccurrenceExecution[];
    /** D-553 : toutes les Exécutions (cartes de Séance exécutées et « Hors planification »). */
    readonly allExecutions: readonly AgendaExecution[];
    /**
     * Recette du 22/11/2026 (constat b) : instantané de chaque Exécution démarrée dans la période — la Séance telle qu'elle a
     * été exécutée, indépendante des modifications ultérieures du Catalogue (FMT-06).
     */
    readonly snapshots: ReadonlyMap<string, SessionSnapshot>;
    /**
     * D-568 / RM-276 (23/11/2026) : créneaux entièrement supprimés avec trace dans [`from`, `to`], à leur date et heure prévues —
     * Agenda et Plan (lot 5, 23/11/2026, x11-trace : case grise à l'heure prévue, hors du Total). [Plan : case vide — remplacé.]
     */
    readonly deletedOccurrences: readonly Occurrence[];
    /** Règle de performance (27/12/2026) : version des écritures à laquelle les données ont été lues ; absente : sans version. */
    readonly version?: string;
  }> {
    const { routines, executions, allExecutions, version } = await this.agendaRead();
    const keys = new Set(executions.map((execution) => occurrenceExecutionKey(execution.routineId, execution.occurrenceKey)));
    // D-553 (§ 3) : une Séance exécutée est placée à sa date réelle — un créneau d'avant la période dont une Exécution a démarré
    // dans la période est lu aussi.
    const executedInRange = new Set(
      executions
        .filter((execution) => {
          const day = formatLocalDate(new Date(execution.startedAt));
          return day >= from && day <= to;
        })
        .map((execution) => occurrenceExecutionKey(execution.routineId, execution.occurrenceKey)),
    );
    const startedKey: IsOccurrenceStarted = (routineId, key) => keys.has(occurrenceExecutionKey(routineId, key));
    const occurrences = this.inRange(
      routines,
      startedKey,
      from,
      to,
      () => true,
      (occurrence) => executedInRange.has(occurrenceExecutionKey(occurrence.routineId, occurrence.key)),
      (routine) => this.developedOf(routine, executions, startedKey).occurrences,
    );
    const inPeriod = allExecutions
      .filter((execution) => {
        const day = formatLocalDate(new Date(execution.startedAt));
        return day >= from && day <= to;
      })
      .map((execution) => execution.executionId);
    const missing = inPeriod.filter((id) => !this.snapshotCache.has(id));
    const raw = missing.length === 0 || this.deps.executionSnapshots === undefined ? new Map<string, string>() : await this.deps.executionSnapshots(missing);
    for (const id of missing) {
      const json = raw.get(id);
      let snapshot: SessionSnapshot | null = null;
      try {
        if (json !== undefined) snapshot = readSessionSnapshot(JSON.parse(json));
      } catch {
        // Instantané illisible : la carte garde la Séance du Catalogue.
      }
      // Exécution encore sans instantané lisible : relue au chargement suivant.
      if (snapshot !== null) this.snapshotCache.set(id, snapshot);
    }
    const snapshots = new Map<string, SessionSnapshot>();
    for (const id of inPeriod) {
      const snapshot = this.snapshotCache.get(id);
      if (snapshot !== undefined && snapshot !== null) snapshots.set(id, snapshot);
    }
    const traces = routines.flatMap((routine) => this.developedOf(routine, executions, startedKey).traces).filter((occurrence) => occurrence.date >= from && occurrence.date <= to);
    return { routines, occurrences, executions, allExecutions, snapshots, deletedOccurrences: traces, ...(version === undefined ? {} : { version }) };
  }

  /**
   * Règle de performance (27/12/2026) : routines et Exécutions de l'Agenda, relues seulement si une écriture a eu lieu depuis la
   * dernière lecture (`writeVersion`) ; sans version : relues à chaque fois.
   */
  private agendaRead(): Promise<AgendaReads & { readonly version?: string }> {
    const read = (): Promise<AgendaReads> =>
      Promise.all([this.linkedRead(), this.deps.executions?.() ?? Promise.resolve([] as readonly AgendaExecution[])]).then(([linked, allExecutions]) => ({
        routines: linked.routines,
        executions: linked.executions,
        allExecutions,
      }));
    const current = this.deps.writeVersion?.() ?? null;
    if (current === null) return read();
    const version = String(current);
    const cached = this.agendaReads;
    if (cached !== null && cached.version === version) return cached.reads.then((reads) => ({ ...reads, version }));
    const reads = read();
    this.agendaReads = { version, reads };
    // Lecture échouée : relue au chargement suivant.
    reads.catch(() => {
      if (this.agendaReads?.reads === reads) this.agendaReads = null;
    });
    return reads.then((value) => ({ ...value, version }));
  }

  /** Routines et Exécutions liées (`linkedReads`), relues seulement après une écriture ; sans version : relues à chaque fois. */
  private linkedRead(): Promise<LinkedReads> {
    const read = (): Promise<LinkedReads> =>
      Promise.all([this.deps.repository.list(), this.listOccurrenceExecutions()]).then(([routines, executions]) => ({ routines, executions }));
    const current = this.deps.writeVersion?.() ?? null;
    if (current === null) return read();
    const version = String(current);
    const cached = this.linkedReads;
    if (cached !== null && cached.version === version) return cached.reads;
    const reads = read();
    this.linkedReads = { version, reads };
    // Lecture échouée : relue au chargement suivant.
    reads.catch(() => {
      if (this.linkedReads?.reads === reads) this.linkedReads = null;
    });
    return reads;
  }

  /**
   * Décision de Hermann du 27/12/2026 (« quand les données sont en mémoire, l'onglet s'affiche aussitôt, complet, sans écran vide » ;
   * réponse : « oui ») : version courante des écritures, telle que `agendaData` la rend ; `null` sans version (rien n'est gardé par les
   * onglets du Calendrier, voir `calendarMemory`).
   */
  writeVersionKey(): string | null {
    const current = this.deps.writeVersion?.() ?? null;
    return current === null ? null : String(current);
  }

  /** Créneaux et traces développés de `routine` (règle de performance du 27/12/2026, voir `developed`). */
  private developedOf(routine: Routine, executions: readonly OccurrenceExecution[], isStarted: IsOccurrenceStarted) {
    const known = this.developed.get(routine);
    if (known !== undefined && known.executions === executions) return known;
    const developed = { executions, occurrences: routineOccurrences(routine, isStarted), traces: deletedOccurrences(routine, isStarted) };
    this.developed.set(routine, developed);
    return developed;
  }

  /** Occurrences de [`from`, `to`] (liste continue de l'Agenda sur plusieurs semaines, recette du 20/11/2026, constat C). */
  async rangeOccurrences(from: LocalDate, to: LocalDate, isPlannable: (sessionId: string) => boolean): Promise<readonly Occurrence[]> {
    const routines = await this.deps.repository.list();
    return this.inRange(routines, await this.startedTest(), from, to, isPlannable);
  }

  private inRange(
    routines: readonly Routine[],
    isStarted: IsOccurrenceStarted,
    from: LocalDate,
    to: LocalDate,
    isPlannable: (sessionId: string) => boolean,
    also: (occurrence: Occurrence) => boolean = () => false,
    occurrencesOf: (routine: Routine) => readonly Occurrence[] = (routine) => routineOccurrences(routine, isStarted),
  ): Occurrence[] {
    const now = this.deps.now();
    // D-540 : l'état « expiré » dépend du créneau suivant de la routine, éventuellement hors de la période.
    return routines
      .flatMap((routine) => withExpiry(occurrencesOf(routine), now))
      .filter((occurrence) => (occurrence.date >= from && occurrence.date <= to) || also(occurrence))
      .sort((a, b) => (a.date === b.date ? (a.time === b.time ? 0 : a.time < b.time ? -1 : 1) : a.date < b.date ? -1 : 1))
      .map((occurrence) => ({ ...occurrence, contents: occurrence.contents.filter((content) => isPlannable(content.sessionId)) }))
      .filter((occurrence) => occurrence.contents.length > 0);
  }
}

/**
 * D-568 / RM-276 : une suppression depuis l'Agenda garde une trace pour une occurrence prévue par la répétition d'une routine ; un
 * créneau ajouté à la main (RM-273) ou un créneau unique (sans répétition) n'en garde pas.
 */
function keepsTrace(routine: Routine, occurrence: Occurrence): boolean {
  return routine.repetition !== null && occurrence.added !== true;
}

/** Occurrences commencées connues par leurs Exécutions liées (D-536, point 1). */
/**
 * D-721, demande de Hermann du 01/01/2027 : séance replanifiée (`replacesSlot`) pas encore réalisée. `missed` : la séance replanifiée est
 * à son tour manquée (créneau passé, délai de rattrapage écoulé) — « la ligne revient en retard ».
 */
export type PendingReplacement = {
  readonly routineId: string;
  readonly slot: ReplacedSlot;
  readonly date: LocalDate;
  readonly time: LocalTime;
  readonly missed: boolean;
};

/** Séances replanifiées non réalisées, par date du créneau remplacé (puis date de la séance). */
export function pendingReplacementsOf(routines: readonly Routine[], executions: readonly OccurrenceExecution[], now: Date): PendingReplacement[] {
  const realized = new Set<string>();
  for (const execution of executions) if (execution.businessStatus !== null) realized.add(execution.routineId);
  const result: PendingReplacement[] = [];
  for (const routine of routines) {
    const slot = routine.replacesSlot;
    if (slot === undefined || realized.has(routine.id)) continue;
    const occurrence = withExpiry(routineOccurrences(routine), now)[0];
    if (occurrence === undefined) continue;
    result.push({ routineId: routine.id, slot, date: occurrence.date, time: occurrence.time, missed: occurrence.expired === true });
  }
  return result.sort((a, b) => a.slot.occurrenceKey.localeCompare(b.slot.occurrenceKey) || `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
}

export function startedTestOf(executions: readonly OccurrenceExecution[]): IsOccurrenceStarted {
  const keys = new Set(executions.map((execution) => occurrenceExecutionKey(execution.routineId, execution.occurrenceKey)));
  return (routineId, occurrenceKey) => keys.has(occurrenceExecutionKey(routineId, occurrenceKey));
}

/**
 * Recette du 23/12/2026 (Hermann : « Je vois de très nombreuses séances expirées dans l'historique ») : une modification de la
 * répétition ne crée pas de créneau déjà expiré, jamais prévu avant elle (D-540 : le passé expiré n'est « pas modifié par un
 * changement de la routine »). Ces créneaux sont retirés sans trace ; un créneau encore rattrapable suit la modification (D-536).
 */
function withoutInventedPast(before: Routine, after: Routine, isStarted: IsOccurrenceStarted, now: Date): Routine {
  const known = new Set([...routineOccurrences(before, isStarted), ...deletedOccurrences(before, isStarted)].map((occurrence) => occurrence.key.slice(0, 10)));
  const invented = withExpiry(routineOccurrences(after, isStarted), now)
    .filter((occurrence) => occurrence.expired && !known.has(occurrence.key.slice(0, 10)))
    .map((occurrence) => occurrence.key);
  return invented.length === 0 ? after : { ...after, exclusions: [...new Set([...after.exclusions, ...invented])] };
}

/**
 * Création (Hermann, 23/12/2026) : aucun créneau dans le passé. Une routine répétée qui commence aujourd'hui, à une heure déjà passée,
 * commence au créneau suivant ; la minute en cours n'est pas passée.
 */
function withoutPast(routine: Routine, now: Date): Routine {
  const minute = Math.floor(now.getTime() / 60_000) * 60_000;
  const past = routineOccurrences(routine)
    .filter((occurrence) => occurrenceInstant(occurrence.date, occurrence.time).getTime() < minute)
    .map((occurrence) => occurrence.key);
  return past.length === 0 ? routine : { ...routine, exclusions: past };
}

/** D-568 : clés des traces non commencées de la routine qui vérifient `select` (à retirer sans trace). */
function traceKeys(routine: Routine, isStarted: IsOccurrenceStarted, select: (occurrence: Occurrence) => boolean): string[] {
  return deletedOccurrences(routine, isStarted)
    .filter((occurrence) => !occurrence.started && select(occurrence))
    .map((occurrence) => occurrence.key);
}

/**
 * D-568 : réduction de la période d'une routine depuis le Journal — sans trace. Une occurrence enregistrée seulement pour sa trace,
 * que la routine modifiée ne produit plus, est oubliée (elle ne reparaît pas si la période est de nouveau étendue).
 */
function withoutStaleTraces(routine: Routine, isStarted: IsOccurrenceStarted): Routine {
  const overrides = routine.overrides ?? [];
  if (!overrides.some((saved) => saved.sessions?.some((session) => session.deleted === true) === true)) return routine;
  const shown = new Set([...routineOccurrences(routine, isStarted), ...deletedOccurrences(routine, isStarted)].map((occurrence) => occurrence.key));
  const kept = overrides.filter(
    (saved) => shown.has(saved.key) || saved.startedAt !== null || saved.sessions?.some((session) => session.deleted === true) !== true,
  );
  return kept.length === overrides.length ? routine : { ...routine, overrides: kept };
}

/**
 * D-717 / D-721 (tableau de bord du programme, Hermann, 28/12/2026) : séance prévue d'un programme — une séance d'un créneau de la période,
 * chacune une fois (D-717), avec l'Exécution réalisée qui la compte. `catchUpEnd` : fin du délai de rattrapage du créneau (D-540, D-553),
 * calculée par `withExpiry`.
 */
export type PlannedItem = {
  readonly routineId: string;
  readonly occurrenceKey: string;
  readonly date: LocalDate;
  readonly time: LocalTime;
  readonly sessionId: string;
  /** Rang de la séance dans le créneau, à partir de 1. */
  readonly rank: number;
  /**
   * Exécution réalisée (terminée, partielle ou abandonnée, D-717) qui compte cette séance ; pour un créneau remplacé, celle de la séance
   * replanifiée réalisée (D-721). Absente : séance non réalisée.
   */
  readonly execution?: OccurrenceExecution;
  /** D-721 : routine de la séance replanifiée réalisée qui remplace ce créneau ; absente sinon. */
  readonly replacedBy?: string;
  readonly catchUpEnd?: number;
};

/**
 * `PlanningService.periodDone` sur un historique déjà lu (carrousel des programmes, performance des listes, décision de Hermann du
 * 27/12/2026 : calcul des cartes affichées seulement, sans lecture). Mêmes règles de décompte.
 */
export function periodDoneOf(
  routines: readonly Routine[],
  start: LocalDate,
  end: LocalDate,
  isArchived: (sessionId: string) => boolean,
  executions: readonly OccurrenceExecution[],
): { readonly done: number; readonly total: number; readonly counted: ReadonlySet<string> } {
  const { items, counted } = periodItemsOf(routines, start, end, isArchived, executions);
  return { done: items.filter((item) => item.execution !== undefined).length, total: items.length, counted };
}

/**
 * Séances prévues de la période, une par séance de créneau (D-717), avec leur Exécution réalisée — règle commune du « x / N » du carrousel
 * et du tableau de bord du programme. [Décompte intégré à `periodDoneOf` — extrait le 28/12/2026 pour le tableau de bord, règles
 * inchangées.]
 *
 * D-721 (Hermann, 28/12/2026 : oui à « une séance ponctuelle planifiée pour remplacer une séance manquée annule-t-elle la manquée ? ») :
 * une routine qui remplace un créneau manqué (`replacesSlot`) n'ajoute aucune séance prévue (« le nombre de séances prévues du programme
 * ne change pas ») ; une fois sa séance réalisée, la séance du créneau remplacé compte comme réalisée, avec l'Exécution de la séance
 * replanifiée.
 */
export function periodItemsOf(
  routines: readonly Routine[],
  start: LocalDate,
  end: LocalDate,
  isArchived: (sessionId: string) => boolean,
  executions: readonly OccurrenceExecution[],
): { readonly items: readonly PlannedItem[]; readonly counted: ReadonlySet<string> } {
  const latest = new Map<string, OccurrenceExecution>();
  for (const execution of executions) {
    if (execution.businessStatus === null) continue;
    const key = `${occurrenceExecutionKey(execution.routineId, execution.occurrenceKey)}|${execution.rank}`;
    const current = latest.get(key);
    if (current === undefined || current.startedAt < execution.startedAt) latest.set(key, execution);
  }
  const isStarted = startedTestOf(executions);
  // Performance des listes (règle permanente du 27/12/2026 : « Recherche par `Map` ; pas de `find` […] dans une boucle ») : dernières
  // exécutions indexées par créneau et séance, dans l'ordre où la recherche les parcourait ; la première non comptée est retenue.
  const bySession = new Map<string, OccurrenceExecution[]>();
  for (const candidate of latest.values()) {
    if (candidate.sessionId == null) continue;
    const key = `${occurrenceExecutionKey(candidate.routineId, candidate.occurrenceKey)}|${candidate.sessionId}`;
    const list = bySession.get(key);
    if (list === undefined) bySession.set(key, [candidate]);
    else list.push(candidate);
  }
  const counted = new Set<string>();
  // D-721 : séance replanifiée réalisée de chaque créneau remplacé (routine, créneau d'origine, séance).
  const replacements = new Map<string, { readonly execution: OccurrenceExecution; readonly routineId: string }>();
  for (const routine of routines) {
    const slot = routine.replacesSlot;
    if (slot === undefined) continue;
    for (const occurrence of routineOccurrences(routine, isStarted))
      for (const content of occurrence.contents) {
        if (content.sessionId !== slot.sessionId) continue;
        const execution = latest.get(`${occurrenceExecutionKey(routine.id, occurrence.key)}|${content.rank + 1}`);
        if (execution === undefined) continue;
        const key = `${occurrenceExecutionKey(slot.routineId, slot.occurrenceKey)}|${slot.sessionId}`;
        if (!replacements.has(key)) replacements.set(key, { execution, routineId: routine.id });
      }
  }
  const items: PlannedItem[] = [];
  for (const routine of routines) {
    // D-721 : la séance replanifiée ne compte pas en plus — elle compte à la place du créneau qu'elle remplace.
    if (routine.replacesSlot !== undefined) continue;
    for (const occurrence of withExpiry(routineOccurrences(routine, isStarted), new Date(0))) {
      if (occurrence.date < start || occurrence.date > end) continue;
      for (const content of occurrence.contents) {
        const ranked = latest.get(`${occurrenceExecutionKey(routine.id, occurrence.key)}|${content.rank + 1}`);
        // D-718 (Hermann, 27/12/2026 : la séance archivée d'un parcours « ne compte ni dans la durée ni dans le décompte du parcours, ni
        // dans les séances prévues du tableau de bord du programme (N de « x / N », D-717) ») : au lancement elle est sautée, les rangs
        // de la chaîne se décalent — l'Exécution d'un rang qui porte une autre séance est cherchée par sa séance dans le créneau.
        const own =
          ranked !== undefined && (ranked.sessionId == null || ranked.sessionId === content.sessionId)
            ? ranked
            : bySession.get(`${occurrenceExecutionKey(routine.id, occurrence.key)}|${content.sessionId}`)?.find((candidate) => !counted.has(candidate.executionId));
        // [`[...latest.values()].find(…)` sur toutes les dernières exécutions, pour chaque séance — remplacé le 27/12/2026 par l'index.]
        const replacement = own === undefined ? replacements.get(`${occurrenceExecutionKey(routine.id, occurrence.key)}|${content.sessionId}`) : undefined;
        const execution = own ?? replacement?.execution;
        // Séance archivée non réalisée : hors du « N » ; réalisée avant son archivage, elle reste comptée (x et N).
        if (isArchived(content.sessionId) && execution === undefined) continue;
        // D-717 : séance réalisée = terminée, partielle ou abandonnée ; seule une Exécution en cours (sans statut) ne compte pas.
        // [Abandonnée exclue — remplacé.]
        if (execution !== undefined) counted.add(execution.executionId);
        items.push({
          routineId: routine.id,
          occurrenceKey: occurrence.key,
          date: occurrence.date,
          time: occurrence.time,
          sessionId: content.sessionId,
          rank: content.rank + 1,
          ...(execution !== undefined ? { execution } : {}),
          ...(replacement !== undefined ? { replacedBy: replacement.routineId } : {}),
          ...(occurrence.catchUpEnd !== undefined ? { catchUpEnd: occurrence.catchUpEnd } : {}),
        });
      }
    }
  }
  return { items, counted };
}
