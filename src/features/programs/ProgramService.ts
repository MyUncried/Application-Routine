import { daysBetween, formatLocalDate, occurrenceInstant, type LocalDate, type LocalTime, type ReplacedSlot, type Routine, type RoutineDraft } from "@/domain/planning/Routine";
import { routineOccurrences } from "@/domain/planning/occurrences";
import {
  programPhase,
  programStatus,
  validateProgramDraft,
  type Program,
  type ProgramDraft,
  type ProgramValidationIssue,
} from "@/domain/programs/Program";
import { computeProgramCalendar, computeProgramStructure, settingForNewEnd, withNewVersion } from "@/domain/programs/programCalendar";
import { programMilestoneCalendar } from "@/domain/planning/routineMilestones";
import { copyProgram, validateProgramCopy, type ProgramCopyDraft, type ProgramCopyIssue } from "@/domain/programs/programCopy";
import { DEFAULT_PHASE_THEME, phaseColorMap, phaseCycleRoles } from "@/domain/programs/phaseThemes";
import type { ProgramFormat } from "@/domain/programs/programFormats";
import { isCycleSetting, isLoadPhase } from "@/domain/programs/deloadCycles";
import type { ProgramCompletionAction, ProgramExecutionFeedback, ProgramPainReading, ProgramPlanView, ProgramRepository } from "@/domain/programs/ProgramRepository";
import { NO_COMPLETION_DATA, type ExecutionCompletionData } from "@/domain/execution/completionData";
import {
  hasInsertedRest,
  initialCalendarSetting,
  serializeCalendarSetting,
  validateCalendarSetting,
  type CalendarSetting,
  type CalendarSettingIssue,
  type CalendarVersion,
} from "@/domain/programs/ProgramStructure";
import { ProgramEditConflictError, type ProgramTransaction, type ProgramWriteScope } from "@/domain/programs/ProgramTransaction";
import { FEEDBACK_COMMENT_MAX, FEEDBACK_FEELINGS, isEffortValue, isStopReason, painLinksMovements, type ExecutionFeedback, type ExecutionFeedbackRepository, type StopReason } from "@/domain/feedback/ExecutionFeedbackRepository";
import { periodDoneOf, startedTestOf, type CollisionView, type PlanningService, type ProgramPeriodBounds } from "@/features/planning/PlanningService";
import type { AgendaExecution, OccurrenceExecution } from "@/domain/planning/occurrenceExecutions";
import { cachedWriteScope, type CachedLevelRepository } from "@/features/programs/levelReadCache";
import type { CollisionPair } from "@/domain/planning/collisions";
import type { RoutineFilterChoice } from "@/features/planning/RoutineFilterSheet";
import type { RoutineLevelRepository } from "@/domain/planning/RoutineLevelRepository";
import { droppedCycleLevels, levelsFromCycleSchema, type LevelMatrixInput, type LevelOutlook, type LevelStart, type RoutineLevelEditor, type RoutineLevelService, type RoutineLevelSummary } from "@/features/programs/RoutineLevelService";
import type { ProgramRepository as ProgramRepositoryPort } from "@/domain/programs/ProgramRepository";
import { ReadUntilWrite } from "@/shared/utils/writeVersion";
import { missedSlotKey } from "@/features/programs/programDashboard";

/** Portée d'une transaction du programme : dépôts, planification et paliers liés à la transaction. */
export type ProgramDraftScope = {
  readonly programs: ProgramRepositoryPort;
  readonly planning: PlanningService;
  readonly levels: RoutineLevelRepository | undefined;
  readonly levelService: RoutineLevelService | null;
  /** Performance des listes (27/12/2026) : paliers lus une fois par calcul ; oubliés après une écriture faite hors de ce dépôt. */
  readonly levelCache?: CachedLevelRepository;
};

/** Brouillon de l'écran du programme (refonte A, 26/12/2026) : l'état que « Enregistrer » écrirait. */
export type ProgramDraftState = {
  readonly program: Program;
  readonly versions: readonly CalendarVersion[];
  readonly routines: readonly Routine[];
  readonly plan: Awaited<ReturnType<PlanningService["agendaData"]>> | null;
  readonly levelSummaries: ReadonlyMap<string, RoutineLevelSummary | null>;
  readonly levelStarts: ReadonlyMap<string, readonly LevelStart[]>;
  /** D-727 (29/12/2026) : palier actif et prochain palier de chaque routine (carte de la routine sélectionnée). */
  readonly levelOutlooks?: ReadonlyMap<string, LevelOutlook | null>;
  /**
   * Hermann, 30/12/2026 (« Oui accélère » : ouverture des Paliers) : données de la fenêtre Paliers de chaque routine, lues dans ce même
   * brouillon — la fenêtre ouverte depuis la modale s'affiche aussitôt, sans rejouer le brouillon. [Brouillon rejoué à chaque ouverture des
   * Paliers — remplacé.]
   */
  readonly levelEditors?: ReadonlyMap<string, RoutineLevelEditor | null>;
  readonly differs: boolean;
};

/** Annule la transaction du brouillon en portant sa lecture. */
class DraftRollback extends Error {
  constructor(readonly value: unknown) {
    super("Program draft: transaction rolled back.");
  }
}

/**
 * `ProgramService` (PROG-CAT-01, 21/11/2026) — catalogue, création, configuration et suppression des programmes (CE-PROG-01 à
 * 03) ; état du suivi de la douleur pour Profil › Confidentialité (CE-PRF-01). Spécification
 * `docs/KODJO-Programme-catalogue-creation-configuration-2026-11-20.md`, D-543 à D-552, décisions de Hermann du 21/11/2026.
 *
 * La suppression des routines n'est pas réécrite : « Supprimer avec ses routines » applique à chaque routine la règle du
 * Journal (`PlanningService.deleteRoutine`, D-537 / D-540).
 */

export type SaveProgramResult =
  | { readonly status: "SAVED"; readonly program: Program }
  | { readonly status: "INVALID"; readonly issues: readonly (ProgramValidationIssue | CalendarSettingIssue)[] }
  | { readonly status: "NOT_FOUND" }
  /** Lot 1 (T3) : l'empreinte relue sous verrou diffère de celle de la projection ; rien n'est écrit. */
  | { readonly status: "CONFLICT" };

/**
 * Lot 1 des programmes (T3) : édition validée par la coche de la modale — champs du programme, rattachements et détachements.
 * `fingerprint` : empreinte prise à la projection, avant les confirmations (`editFingerprint`), avec les routines sur lesquelles
 * elle porte ; `null` : aucune projection (création).
 *
 * Lot 2 (D-635, bornage strict) : les routines rattachées (`attach`) ont reçu « Ajuster les dates » ; à l'enregistrement, toutes
 * les routines du programme suivent ses bornes liées, puis leurs créneaux à venir hors de la période sont retirés — décompte
 * confirmé à l'écran avant l'appel (`periodAdjustment` ; O1, A-E3). [Lot 1 : `removeOutside` par routine (D-566 « Garder dans le
 * calendrier ») et `shorten` (D-543, créneaux entre la nouvelle et l'ancienne fin) — remplacés.]
 */
export type ProgramEdit = {
  readonly programId: string | null;
  readonly draft: ProgramDraft;
  /* [`detach` : routines retirées du programme (« Retirer », D-549) — supprimé le 02/01/2027 (Hermann).] */
  readonly attach: readonly string[];
  /** Retrait confirmé des créneaux à venir hors période ; `false` (enregistrement sans confirmation) : bornes liées suivies seulement. */
  readonly adjust: boolean;
  readonly fingerprint: { readonly value: string; readonly routineIds: readonly string[] } | null;
  /**
   * Lot 3 (D-633, D-670) : réglage temporel saisi à l'écran (périodes, repos, phases, durée prescrite). Absent : réglage courant,
   * durée recalculée depuis les dates (comportement du lot 1).
   */
  readonly setting?: CalendarSetting;
  /**
   * D-716, complément du 26/12/2026 (registre c5f9fc6df) : routines planifiées, modifiées ou rattachées depuis l'écran du programme,
   * validées dans son brouillon — écrites par cet enregistrement seulement.
   */
  readonly routines?: readonly ProgramRoutineWrite[];
  /** Test 764 : routines supprimées (jamais commencées) ou terminées (commencées) dans le brouillon. */
  readonly remove?: readonly string[];
};

/**
 * D-716 (26/12/2026) : routine du brouillon du programme — créée (`isNew`, identifiant provisoire gardé) ou réécrite depuis le
 * brouillon de sa planification ; paliers validés (`levels`) [ou paliers d'office d'un programme en cycles (`cycleLevels`, D-711) — remplacé
 * le 26/12/2026 : D-719, aucun palier par défaut] ;
 * paires « Garder les deux » (B16).
 */
export type ProgramRoutineWrite = {
  readonly routineId: string;
  readonly isNew: boolean;
  /** D-727 (29/12/2026) : `null` — paliers seuls, routine inchangée (non réécrite). */
  readonly draft: RoutineDraft | null;
  readonly levels: LevelMatrixInput | null;
  readonly keptCollisions: readonly CollisionPair[];
};

/**
 * Lot 2 (D-635 ; B05, B10, B11, O1, A-E3) : créneaux à venir que l'enregistrement retirera, une fois les bornes liées suivies.
 * `shortened` : la période perd des jours (début retardé ou fin avancée) — confirmation « N créneaux seront supprimés » (D-543,
 * O1) ; sinon, des créneaux déjà hors période (routines qui débordaient avant le bornage strict, A-E3) — « Ajuster les dates ».
 */
export type PeriodAdjustment = { readonly count: number; readonly shortened: boolean };

/** D-696 : résultat de « Dupliquer le programme ». */
export type DuplicateProgramResult =
  | { readonly status: "SAVED"; readonly program: Program }
  | { readonly status: "INVALID"; readonly issues: readonly (ProgramCopyIssue | CalendarSettingIssue)[] }
  | { readonly status: "NOT_FOUND" };

export type ProgramEditResult = Exclude<SaveProgramResult, { readonly status: "SAVED" }> | { readonly status: "SAVED"; readonly program: Program; readonly removed: number };

/** Ligne d'une carte du catalogue (CE-PROG-01) : « N planifications · N séances » (Hermann, 21/11/2026, point 2). */
export type ProgramSummary = {
  readonly program: Program;
  /** Routines rattachées. */
  readonly routineCount: number;
  /** Séances distinctes dans les routines rattachées. */
  readonly sessionCount: number;
  /**
   * D-694 : phases datées, dans l'ordre du calendrier (frise de la carte, PROG 7) : nom affiché (celui du programme si vide, P-2),
   * premier jour, nombre de jours (repos compris), couleur du thème.
   */
  readonly phases: readonly ProgramSummaryPhase[];
  /** Hermann, 24/12/2026 (carte « PROG 7f ») : format utilisé ; `null` : inconnu (programme créé avant la migration 076). */
  readonly format: ProgramFormat | null;
  /** Même carte, programme en cours : séances faites et prévues dans la période ; `null` : programme non en cours, ou rien de prévu. */
  readonly progress: ProgramProgress | null;
};

/** Séances faites / séances prévues dans la période d'un programme. */
export type ProgramProgress = { readonly done: number; readonly total: number };

/** D-721 : « Prochaine séance » de la carte du carrousel ; `sessionName` `null` : séance introuvable. */
export type ProgramNextSession = { readonly date: LocalDate; readonly time: LocalTime; readonly sessionName: string | null };

/** D-721 : données de la carte du carrousel des programmes actifs, en plus de `ProgramSummary`. */
export type ProgramCarouselDetails = {
  readonly progress: ProgramProgress;
  readonly feedbacks: readonly ProgramExecutionFeedback[];
  readonly next: ProgramNextSession | null;
};

type DraftReader = {
  readonly read: (scope: ProgramDraftScope, program: Program) => Promise<unknown>;
  readonly resolve: (value: unknown) => void;
  readonly reject: (error: unknown) => void;
};

/** D-722 : données communes du tableau de bord d'un programme (`ProgramService.dashboardReads`). */
export type ProgramDashboardReads = {
  readonly routines: readonly Routine[];
  readonly executions: readonly OccurrenceExecution[];
  /** Début et fin de chaque Exécution, par identifiant. */
  readonly times: ReadonlyMap<string, AgendaExecution>;
  /** Distance mesurée de chaque Exécution, en micromètres ; absente : aucune distance enregistrée. */
  readonly distances: ReadonlyMap<string, number>;
  readonly archived: ReadonlySet<string>;
  /**
   * Tuile Douleur (Hermann, 28/12/2026) : relevés de douleur avant la séance de tous les programmes (programme figé sur l'Exécution) ;
   * le calcul garde ceux du programme affiché.
   */
  readonly painBefore: readonly ProgramPainReading[];
  /**
   * Tuile Ressenti (Hermann, 28/12/2026 : « remplacer la tuile douleur par une tuile Ressenti lorsque la douleur n'est pas suivie ») :
   * ressentis de fin de séance (D-579) des Exécutions de chaque programme, par programme.
   */
  readonly feelings: ReadonlyMap<string, readonly ProgramExecutionFeedback[]>;
  /**
   * « Ignorer » de la carte Séances manquées (Hermann, 29/12/2026, D-721 : « retire la séance de la liste, elle reste comptée comme
   * manquée ») : clés `routineId|occurrenceKey|sessionId` (`missedSlotKey`) des séances manquées ignorées, lues avec le reste. Absent :
   * aucune.
   */
  readonly ignoredMissed?: ReadonlySet<string>;
};

/** D-729 : données de l'écran Complètes d'un programme (`ProgramService.completionReads`). */
export type ProgramCompletionReads = {
  readonly data: ExecutionCompletionData;
  /** Actions prioritaires appliquées du programme, de la plus ancienne à la plus récente. */
  readonly actions: readonly ProgramCompletionAction[];
};

/** Performance des listes (27/12/2026) : données communes du carrousel ; `details` calcule une carte (mémorisée), `null` : programme non lu. */
export type ProgramCarouselSource = {
  readonly details: (program: Program) => ProgramCarouselDetails | null;
};

export type CardProgram = {
  readonly name: string;
  readonly startDate: LocalDate;
  readonly endDate: LocalDate;
  readonly phases: readonly Pick<ProgramSummaryPhase, "name" | "start" | "days">[];
};

export type ProgramSummaryPhase = {
  readonly id: string;
  readonly name: string;
  readonly start: LocalDate;
  readonly days: number;
  readonly color: string;
  /** D-711 : charge ou allègement d'un programme « Cycles avec allègement » ; absent pour les autres formats. */
  readonly cycle?: "LOAD" | "DELOAD";
};

/**
 * Suppression (D-547, CE-PROG-03 ; Hermann, 21/11/2026, point 3) :
 * - `history` : au moins une exécution enregistre ce programme (référence figée sur l'exécution) ;
 * - `slotCount` : créneaux non commencés que « Supprimer avec ses routines » supprimera (règle du Journal, routine par routine) ;
 * - `canKeepRoutines` : au moins une routine rattachée a des créneaux à venir (bouton « Garder les routines dans le calendrier »).
 */
export type ProgramDeletionPlan = {
  readonly history: boolean;
  readonly slotCount: number;
  readonly canKeepRoutines: boolean;
};

export type ProgramDeletionMode = "WITH_ROUTINES" | "KEEP_ROUTINES";

/** Feuille « Rattacher » : choix du filtre des routines, avec les créneaux à venir dans la période et hors de celle-ci (D-566). */
export type AttachChoice = RoutineFilterChoice & {
  /** Lot 2 (D-635, B04) : `before` — créneaux à venir avant le début, compris dans `outside`. */
  readonly period: { readonly inside: number; readonly outside: number; readonly before: number };
};

/** Profil › Confidentialité (D-551) : état déduit des programmes. */
export type PainTrackingState =
  | { readonly kind: "NONE" }
  | {
      readonly kind: "GRANTED";
      readonly grantedAt: string;
      /** Programmes qui activent le suivi, terminés compris (retrait de l'accord : D-551). */
      readonly programs: readonly Program[];
      /**
       * PROG-CAT-01, point 8 (Hermann, 23/11/2026 : « Oui ») : « Utilisé par N programmes » ne compte que les programmes actifs.
       * [Terminés compris — remplacé.]
       */
      readonly activePrograms: readonly Program[];
    };

export type ProgramServiceDeps = {
  readonly repository: ProgramRepository;
  /** D-578 à D-581 : finalisation d'une Exécution (écran de fin de séance) ; absente dans les tests qui ne la concernent pas. */
  readonly feedback?: ExecutionFeedbackRepository;
  readonly planning: PlanningService;
  /**
   * Lot 1 (T3) : transaction d'édition du programme (`sqliteProgramTransaction`). Absente (tests sur dépôts en mémoire) : les
   * écritures sont faites une à une, par les dépôts du service.
   */
  readonly transaction?: ProgramTransaction;
  /**
   * Lot 5 (paliers) : lecture du palier actif et consolidation des passages. Absent : aucune consolidation (tests qui ne concernent
   * pas les paliers).
   */
  readonly levels?: RoutineLevelService;
  /** D-721 : noms des séances (« Prochaine séance » du carrousel) ; absent : aucun nom (tests qui ne le concernent pas). */
  readonly sessionNames?: () => Promise<ReadonlyMap<string, string>>;
  /**
   * D-718 (Hermann, 27/12/2026) : séances archivées — hors des « séances prévues du tableau de bord du programme (N de « x / N »,
   * D-717) ». Absent : aucune (tests qui ne le concernent pas).
   */
  readonly archivedSessionIds?: () => Promise<ReadonlySet<string>>;
  /**
   * Tableau de bord du programme (D-722, 28/12/2026) : toutes les Exécutions avec leur début et leur fin (durée réalisée, comme la carte de
   * l'Agenda) ; absent : aucune (tests qui ne le concernent pas).
   */
  readonly executionTimes?: () => Promise<readonly AgendaExecution[]>;
  /** D-722 : distance mesurée de chaque Exécution (micromètres) ; absente : aucune distance (tests qui ne le concernent pas). */
  readonly executionDistances?: () => Promise<ReadonlyMap<string, number>>;
  /**
   * Écran Complètes (D-729, 31/12/2026) : données d'exécution des séances du programme (instantané, résultats, palier, raisons, effort,
   * douleur), en une lecture groupée. Absent : aucune (tests qui ne le concernent pas).
   */
  readonly completionData?: (executionIds: readonly string[]) => Promise<ExecutionCompletionData>;
  readonly newId: () => string;
  readonly now: () => Date;
};

/** Programmes gardés par lecture (programme, calendrier) : capacité bornée, le plus ancien sorti d'abord (27/12/2026). */
const KEPT_PROGRAMS = 8;

/** Lecture gardée de `key` (créée au besoin, rendue la plus récente). */
function keptRead<T>(reads: Map<string, ReadUntilWrite<T>>, key: string): ReadUntilWrite<T> {
  const found = reads.get(key) ?? new ReadUntilWrite<T>();
  reads.delete(key);
  reads.set(key, found);
  while (reads.size > KEPT_PROGRAMS) reads.delete(reads.keys().next().value as string);
  return found;
}

export class ProgramService {
  constructor(private readonly deps: ProgramServiceDeps) {}

  /**
   * Recette du 25/12/2026 (Hermann : création d'un programme, création d'une routine, croix — « le programme apparaît dans la liste des
   * programmes actifs » jusqu'à sortir et revenir) : la croix annule en arrière-plan, après la fermeture de l'écran ; le catalogue, relu
   * à son retour au premier plan, l'était avant la fin de l'annulation. Les listes abonnées sont relues une fois l'annulation terminée.
   */
  private readonly changeListeners = new Set<() => void>();

  onProgramsChanged(listener: () => void): () => void {
    this.changeListeners.add(listener);
    return () => {
      this.changeListeners.delete(listener);
    };
  }

  private notifyProgramsChanged(): void {
    for (const listener of [...this.changeListeners]) listener();
  }

  private stamp(): string {
    return this.deps.now().toISOString();
  }

  /** Instant courant (ISO) et nouvel identifiant, pour la matrice des paliers (lot 5, étape 5C). */
  currentStamp(): string {
    return this.stamp();
  }

  nextId(): string {
    return this.deps.newId();
  }

  listPrograms(): Promise<readonly Program[]> {
    return this.deps.repository.list();
  }

  getProgram(programId: string): Promise<Program | null> {
    return keptRead(this.programReads, programId).get(() => this.deps.repository.get(programId));
  }

  /**
   * Décision de Hermann du 27/12/2026 (« quand les données sont en mémoire, l'écran s'affiche aussitôt, complet, sans écran vide ;
   * [les informations] sont calculées avant l'affichage, et non ajoutées ensuite ») et règle de performance des listes (règle 4) :
   * programme et calendrier déjà lus pour la version courante des écritures (`ReadUntilWrite`), sans attente — la planification ouverte
   * depuis l'écran du programme, le Journal ou l'Agenda les montre dès sa première image. `undefined` : pas encore lus, périmés par
   * une écriture, ou sans suivi des écritures. Portée : le service ; capacité : `KEPT_PROGRAMS` programmes. Choix technique.
   */
  peekProgram(programId: string): Program | null | undefined {
    return this.programReads.get(programId)?.peek();
  }

  peekCalendarVersions(programId: string): readonly CalendarVersion[] | undefined {
    return this.calendarReads.get(programId)?.peek();
  }

  /**
   * Même décision (27/12/2026, planification d'une routine terminée ouverte depuis le programme : « Routine terminée » dès la première
   * image, jamais l'état modifiable d'abord) : l'état actif / terminé des routines est lu en arrière-plan à l'ouverture de l'écran du
   * programme (lecture gardée jusqu'à la prochaine écriture, `PlanningService.peekRoutineActivity`).
   */
  /** D-727 (29/12/2026) : état actif / terminé des routines déjà lu (`prefetchRoutineActivity`), sans lecture ; `undefined` sinon. */
  peekRoutineActivity(): ReadonlyMap<string, boolean> | undefined {
    const planning = this.deps.planning as PlanningService | undefined;
    return typeof planning?.peekRoutineActivity === "function" ? planning.peekRoutineActivity() : undefined;
  }

  prefetchRoutineActivity(): void {
    // Sans suivi des écritures, rien ne serait gardé : aucune lecture anticipée.
    const planning = this.deps.planning as PlanningService | undefined;
    if (planning === undefined || typeof planning.writeVersionKey !== "function" || planning.writeVersionKey() === null) return;
    planning.routineActivity().catch(() => undefined);
  }

  private readonly programReads = new Map<string, ReadUntilWrite<Program | null>>();
  private readonly dashboardRead = new ReadUntilWrite<ProgramDashboardReads>();

  /**
   * Tableau de bord du programme (D-722, DSF du 28/12/2026) : données communes lues une fois — routines, historique des exécutions liées,
   * début et fin de toutes les Exécutions, distances mesurées, séances archivées —, gardées jusqu'à la prochaine écriture (règle permanente
   * « Performance des listes », 27/12/2026 : « Une lecture par écran, jamais par élément » ; « Relire seulement après une écriture »). Les
   * calculs du tableau de bord se font ensuite en mémoire (`programDashboard`).
   */
  dashboardReads(): Promise<ProgramDashboardReads> {
    return this.dashboardRead.get(async () => {
      const repository = this.deps.repository;
      const feelingsOf = async (): Promise<ReadonlyMap<string, readonly ProgramExecutionFeedback[]>> => {
        const ids = (await repository.list()).map((program) => program.id);
        if (repository.executionFeedbacksFor !== undefined) return repository.executionFeedbacksFor(ids);
        return new Map(await Promise.all(ids.map(async (id) => [id, await repository.executionFeedbacks(id)] as const)));
      };
      const [routines, executions, times, distances, archived, painBefore, feelings, ignored] = await Promise.all([
        this.deps.planning.listRoutines(),
        this.deps.planning.listOccurrenceExecutions(),
        this.deps.executionTimes?.() ?? Promise.resolve([] as readonly AgendaExecution[]),
        this.deps.executionDistances?.() ?? Promise.resolve(new Map<string, number>() as ReadonlyMap<string, number>),
        this.archivedSessions(),
        this.deps.repository.painBeforeReadings?.() ?? Promise.resolve([] as readonly ProgramPainReading[]),
        feelingsOf(),
        this.deps.repository.ignoredMissedSlots?.() ?? Promise.resolve([] as readonly ReplacedSlot[]),
      ]);
      return {
        routines,
        executions,
        times: new Map(times.map((execution) => [execution.executionId, execution] as const)),
        distances,
        archived,
        painBefore,
        feelings,
        ignoredMissed: new Set(ignored.map(missedSlotKey)),
      };
    });
  }

  private readonly completionRead = new Map<string, ReadUntilWrite<ProgramCompletionReads>>();

  /**
   * Écran Complètes (D-729, Hermann, 31/12/2026) : données d'exécution des séances du programme, lues une fois à l'ouverture de l'écran
   * (pas à celle du tableau de bord : l'écran Programme est inchangé) et gardées jusqu'à la prochaine écriture (règle « Performance des
   * listes », 27/12/2026). `executionIds` : Exécutions du programme (celles de ses routines, `dashboardReads`).
   */
  completionReads(programId: string, executionIds: readonly string[]): Promise<ProgramCompletionReads> {
    return keptRead(this.completionRead, `${programId}|${executionIds.length}`).get(async () => {
      const [data, actions] = await Promise.all([
        this.deps.completionData?.(executionIds) ?? Promise.resolve(NO_COMPLETION_DATA),
        this.deps.repository.completionActions?.() ?? Promise.resolve([] as readonly ProgramCompletionAction[]),
      ]);
      return { data, actions: actions.filter((action) => action.programId === programId) };
    });
  }

  /**
   * D-729 : « Après application de l'action prioritaire (horodatée) » — enregistrée à l'appui sur son lien, avant l'ouverture de l'écran
   * de réglage [interprétation : l'appui sur le lien vaut application]. L'écriture périme les lectures gardées.
   */
  async recordCompletionAction(action: Omit<ProgramCompletionAction, "appliedAt">): Promise<void> {
    await this.deps.repository.recordCompletionAction?.({ ...action, appliedAt: this.stamp() });
  }

  /**
   * D-733 (Hermann, 31/12/2026) : raison déclarée de l'arrêt d'une séance (Pas le temps, Douleur, Fatigue, Trop difficile, Autre).
   * Dépôt sans cette écriture : sans effet.
   */
  async recordStopReason(executionId: string, reason: StopReason): Promise<void> {
    if (!isStopReason(reason)) throw new Error(`Raison inconnue : ${String(reason)}`);
    await this.deps.feedback?.recordStopReason?.(executionId, reason, this.stamp());
  }

  /**
   * « Ignorer » une séance manquée (Hermann, 29/12/2026, D-721, DSF § 5) : « retire la séance de la liste, elle reste comptée comme
   * manquée » — enregistrée (elle ne revient pas à la réouverture), sans toucher à la routine ni au créneau. L'écriture périme la lecture
   * gardée du tableau de bord (`ReadUntilWrite`). Dépôt sans cette écriture : sans effet.
   */
  async ignoreMissedSession(slot: ReplacedSlot): Promise<void> {
    await this.deps.repository.ignoreMissedSlot?.(slot, this.stamp());
  }

  /**
   * « Faire maintenant » sur une séance manquée (Hermann, 01/01/2027, DSF § 5) : « lance la séance. Elle est enregistrée comme séance
   * replanifiée aujourd'hui, liée au créneau (replacesSlot) ; une fois réalisée, elle compte à la place du créneau manqué. » Séance
   * ponctuelle créée aujourd'hui, à la minute en cours (même séance, même programme, sans répétition) ; créneau dont la séance
   * replanifiée est à son tour manquée (`replacementRoutineId`) : cette même séance est déplacée à maintenant, aucune autre n'est créée
   * (D-721). Rend l'occurrence à lancer ; `null` : rien n'a pu être enregistré.
   */
  async replanMissedNow(input: {
    readonly slot: ReplacedSlot;
    readonly programId: string;
    readonly name: string;
    readonly replacementRoutineId: string | null;
  }): Promise<{ readonly routineId: string; readonly occurrenceKey: string; readonly date: LocalDate } | null> {
    const now = this.deps.now();
    const date = formatLocalDate(now);
    const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}` as LocalTime;
    let routine: Routine | null = null;
    if (input.replacementRoutineId !== null) {
      const moved = await this.deps.planning.moveReplacement(input.replacementRoutineId, date, time);
      routine = moved ? await this.deps.planning.getRoutine(input.replacementRoutineId) : null;
    } else {
      const created = await this.deps.planning.createRoutine({
        name: input.name,
        nameGenerated: true,
        startDate: date,
        time,
        repetition: null,
        entries: [{ id: this.deps.newId(), sessionId: input.slot.sessionId, frequency: { x: 1, n: 1, positions: [1] } }],
        reminderMinutes: null,
        programId: input.programId,
        replacesSlot: input.slot,
      });
      routine = created.status === "SAVED" ? created.routine : null;
    }
    const first = routine === null ? undefined : routineOccurrences(routine)[0];
    return routine === null || first === undefined ? null : { routineId: routine.id, occurrenceKey: first.key, date: first.date };
  }
  private readonly calendarReads = new Map<string, ReadUntilWrite<readonly CalendarVersion[]>>();

  /**
   * Cartes du catalogue : programmes avec le nombre de planifications et de séances distinctes.
   * D-564 (23/11/2026) : seules comptent les occurrences comprises dans la période du programme — une routine rattachée sans
   * occurrence dans la période n'est pas comptée ; les séances sont celles de ses occurrences de la période. [Toutes les routines
   * rattachées et toutes leurs séances — remplacé.]
   */
  async listSummaries(): Promise<readonly ProgramSummary[]> {
    // Performance des listes (règle permanente, décision de Hermann du 27/12/2026 : « Une lecture par écran, jamais par élément » ; « Lire
    // une fois, passer en paramètre ») : programmes, routines, séances archivées, historique des exécutions et calendriers lus une fois pour
    // toutes les cartes ; mêmes calculs par programme. [Historique relu et calendrier lu pour chaque programme — remplacé.]
    const [programs, routines, archived, executions] = await Promise.all([
      this.deps.repository.list(),
      this.deps.planning.listRoutines(),
      this.archivedSessions(),
      this.deps.planning.listOccurrenceExecutions(),
    ]);
    const versionsOf = await this.versionsFor(programs.map((program) => program.id));
    const byProgram = routinesByProgram(routines);
    const today = this.today();
    const summaries: ProgramSummary[] = [];
    for (const program of programs) {
      const own = byProgram.get(program.id) ?? [];
      const inPeriod = await this.deps.planning.periodSessionsFor(own, program.startDate, program.endDate, executions);
      const sessions = new Set([...inPeriod.values()].flatMap((ids) => [...ids]));
      const versions = versionsOf.get(program.id) ?? [];
      const progress =
        programPhase(program, today) === "IN_PROGRESS" ? await this.deps.planning.periodProgress(own, program.startDate, program.endDate, (id) => archived.has(id), executions) : null;
      summaries.push({
        program,
        routineCount: inPeriod.size,
        sessionCount: sessions.size,
        phases: summaryPhases(program, versions),
        format: programFormatOf(program, versions),
        progress: progress === null || progress.total === 0 ? null : progress,
      });
    }
    return summaries;
  }

  /** Versions du calendrier de plusieurs programmes : une lecture groupée si le dépôt la propose. */
  private async versionsFor(programIds: readonly string[]): Promise<ReadonlyMap<string, readonly CalendarVersion[]>> {
    const repository = this.deps.repository;
    if (repository.calendarVersionsFor !== undefined) return repository.calendarVersionsFor(programIds);
    return new Map(await Promise.all(programIds.map(async (id) => [id, await repository.calendarVersions(id)] as const)));
  }

  /**
   * D-721 (carrousel des programmes actifs, Figma PROG 7g) : séances faites / prévues dans la période (programme à venir compris : 0 / N),
   * ressenti et douleur des exécutions du programme, et prochaine séance — premier créneau non commencé de la période, à l'heure courante
   * ou après, première séance de ce créneau [interprétation].
   */
  /** D-718 : séances archivées (hors du « N » du tableau de bord). */
  private archivedSessions(): Promise<ReadonlySet<string>> {
    return this.deps.archivedSessionIds?.() ?? Promise.resolve(new Set<string>());
  }

  /**
   * Performance des listes (règle permanente, décision de Hermann du 27/12/2026 ; audit F03) : données communes du carrousel lues une fois —
   * routines, historique des exécutions, ressentis des programmes demandés, noms et séances archivées —, puis cartes calculées en mémoire, à
   * la demande (`details`, mémorisé par programme). Mêmes règles qu'avant (D-721, décision du 26/12/2026, D-717, D-718). [`carouselDetails`
   * relisant tout pour chaque carte — remplacé.]
   */
  async carouselSource(programs: readonly Program[]): Promise<ProgramCarouselSource> {
    const repository = this.deps.repository;
    const ids = programs.map((program) => program.id);
    const [routines, executions, feedbacksOf, names, archived] = await Promise.all([
      this.deps.planning.listRoutines(),
      this.deps.planning.listOccurrenceExecutions(),
      repository.executionFeedbacksFor !== undefined
        ? repository.executionFeedbacksFor(ids)
        : Promise.all(ids.map(async (id) => [id, await repository.executionFeedbacks(id)] as const)).then((entries) => new Map(entries)),
      this.deps.sessionNames?.() ?? Promise.resolve(new Map<string, string>()),
      this.archivedSessions(),
    ]);
    const now = this.deps.now();
    return carouselSourceOf(programs, routines, executions, feedbacksOf, names, archived, now);
  }

  /** D-721 : cartes du carrousel des programmes demandés (lecture commune, puis calcul de chaque carte). */
  async carouselDetailsFor(programs: readonly Program[]): Promise<ReadonlyMap<string, ProgramCarouselDetails>> {
    const source = await this.carouselSource(programs);
    return new Map(programs.map((program) => [program.id, source.details(program)!] as const));
  }

  async carouselDetails(program: Program): Promise<ProgramCarouselDetails> {
    return (await this.carouselDetailsFor([program])).get(program.id)!;
  }

  /**
   * Bas des cartes de l'Historique et de l'Agenda (Hermann, 23/12/2026) : nom, période et phases datées des programmes demandés.
   */
  async cardPrograms(programIds: ReadonlySet<string>): Promise<ReadonlyMap<string, CardProgram>> {
    if (programIds.size === 0) return new Map();
    const programs = (await this.deps.repository.list()).filter((program) => programIds.has(program.id));
    return new Map(
      await Promise.all(
        programs.map(async (program) => {
          const phases = summaryPhases(program, await this.deps.repository.calendarVersions(program.id));
          return [program.id, { name: program.name, startDate: program.startDate, endDate: program.endDate, phases }] as const;
        }),
      ),
    );
  }

  /** Routines rattachées au programme, dans l'ordre de création. */
  async routinesOf(programId: string): Promise<readonly Routine[]> {
    return (await this.deps.planning.listRoutines()).filter((routine) => routine.programId === programId);
  }

  /**
   * Contre-recette du 23/11/2026 (l) : routines désignées, relues au retour de leur modification (routines rattachées dans la
   * modale, pas encore enregistrées dans le programme) ; une routine supprimée entre-temps est absente.
   */
  async routinesByIds(routineIds: readonly string[]): Promise<readonly Routine[]> {
    if (routineIds.length === 0) return [];
    const wanted = new Set(routineIds);
    return (await this.deps.planning.listRoutines()).filter((routine) => wanted.has(routine.id));
  }

  /** « Rattacher une routine existante » (D-549) : routines du calendrier qui n'appartiennent à aucun programme. */
  async unattachedRoutines(): Promise<readonly Routine[]> {
    return (await this.deps.planning.listRoutines()).filter((routine) => routine.programId === undefined || routine.programId === null);
  }

  async createProgram(draft: ProgramDraft): Promise<SaveProgramResult> {
    const result = await this.commitEdit({ programId: null, draft, attach: [], adjust: false, fingerprint: null });
    return result.status === "SAVED" ? { status: "SAVED", program: result.program } : result;
  }

  async updateProgram(programId: string, draft: ProgramDraft): Promise<SaveProgramResult> {
    const result = await this.commitEdit({ programId, draft, attach: [], adjust: false, fingerprint: null });
    return result.status === "SAVED" ? { status: "SAVED", program: result.program } : result;
  }

  /** Lot 1 (T3, R3-03) : empreinte des faits lus par la projection, prise avant les confirmations. */
  editFingerprint(programId: string | null, routineIds: readonly string[]): Promise<string> {
    return this.deps.repository.editFingerprint(programId, routineIds);
  }

  /** Lot 1 : versions du calendrier du programme (T1). */
  calendarVersions(programId: string): Promise<readonly CalendarVersion[]> {
    return keptRead(this.calendarReads, programId).get(() => this.deps.repository.calendarVersions(programId));
  }

  /** Lot 4 (D-672) : dernière vue du plan choisie pour ce programme ; `null` : vue par défaut. */
  planView(programId: string): Promise<ProgramPlanView | null> {
    return this.deps.repository.planView(programId);
  }

  /** Lot 4 (D-672) : la vue choisie est mémorisée aussitôt ; ce n'est pas une modification du programme. */
  setPlanView(programId: string, view: ProgramPlanView): Promise<void> {
    return this.deps.repository.setPlanView(programId, view);
  }

  /** Lot 4 (D-672) : occurrences, exécutions et traces de [`from`, `to`] pour le plan du programme (mêmes données que l'Agenda). */
  planData(from: LocalDate, to: LocalDate): ReturnType<PlanningService["agendaData"]> {
    return this.deps.planning.agendaData(from, to);
  }

  /**
   * Lot 1 des programmes (plan directeur, T3) : édition du programme en une seule transaction — sous verrou, l'empreinte de la
   * projection est relue (divergente : `CONFLICT`, rien n'est écrit), puis programme et calendrier, détachements, rattachements
   * (D-566 « Supprimer » compris) et créneaux d'une période raccourcie (D-543). Les rappels sont rafraîchis après la validation,
   * hors transaction. Un échec annule tout.
   *
   * Calendrier (T1 ; D-673) : les dates saisies fixent l'ancrage (début) et la durée prescrite (fin − début + 1 en intégré) ; la
   * nouvelle version remplace la version unique avant le démarrage, sinon prend effet demain (P8). Sans changement de dates,
   * aucune version n'est ajoutée.
   */
  async commitEdit(edit: ProgramEdit): Promise<ProgramEditResult> {
    const invalid = this.editIssues(edit);
    if (invalid !== null) return invalid;
    try {
      // Brouillon du programme (refonte A, 26/12/2026) : l'enregistrement écrit, en une transaction, exactement ce que le brouillon montre
      // (`applyEdit`, même fonction que `draft`) — programme, routines, suppressions, paliers et leur schéma de cycle.
      const result = await this.exclusive(() => this.runScoped((scope) => this.applyEdit(scope, edit, true)));
      if (result === null) return { status: "NOT_FOUND" };
      // Paires « Garder les deux » (B16) : leur dépôt n'est pas dans la transaction du programme ; écrites à la suite, comme avant.
      for (const change of edit.routines ?? []) await this.deps.planning.acceptCollisions(change.keptCollisions);
      await this.deps.planning.refreshReminders();
      return { status: "SAVED", program: result.program, removed: result.removed };
    } catch (error) {
      if (error instanceof ProgramEditConflictError) return { status: "CONFLICT" };
      throw error;
    }
  }

  /**
   * Brouillon du programme (refonte A, Hermann, 26/12/2026 : « Un seul objet "brouillon du programme" : programme, routines et paliers,
   * tels qu'ils seront enregistrés […] calculé par la même logique que l'enregistrement ») : l'édition est appliquée par `applyEdit`
   * dans une transaction toujours annulée ; `read` lit l'état obtenu, dans la même transaction. Rien n'est écrit. `null` : édition
   * invalide ou programme introuvable. Sans transaction (dépôts en mémoire), le brouillon n'est pas calculable : erreur.
   */
  async withDraft<T>(edit: ProgramEdit, read: (scope: ProgramDraftScope, program: Program) => Promise<T>): Promise<T | null> {
    if (this.editIssues(edit) !== null) return null;
    const transaction = this.deps.transaction;
    if (transaction === undefined) throw new Error("Brouillon du programme : transaction requise.");
    // Audit F02 (27/12/2026) : lectures demandées pour la même édition avant que son brouillon ne soit calculé (planification ouverte
    // depuis la modale : chargement et retour au premier plan) — un seul brouillon, chaque lecture faite dans sa portée, l'une après
    // l'autre. [Un brouillon complet par lecture — remplacé.]
    const waiting = this.draftReads.get(edit);
    if (waiting !== undefined) return new Promise<T | null>((resolve, reject) => waiting.push({ read, resolve: resolve as (value: unknown) => void, reject }));
    const readers: DraftReader[] = [];
    this.draftReads.set(edit, readers);
    const own = new Promise<T | null>((resolve, reject) => readers.push({ read, resolve: resolve as (value: unknown) => void, reject }));
    const settle = (fail: (reader: DraftReader) => void) => {
      if (this.draftReads.get(edit) === readers) this.draftReads.delete(edit);
      for (const reader of readers.splice(0)) fail(reader);
    };
    this.exclusive(() =>
      transaction(async (raw) => {
        // Brouillon commencé : une lecture demandée ensuite attend un nouveau brouillon (état peut-être changé entre-temps).
        if (this.draftReads.get(edit) === readers) this.draftReads.delete(edit);
        const scope = this.scopeOf(raw);
        const applied = await this.applyEdit(scope, edit, false);
        for (const reader of readers.splice(0)) {
          if (applied === null) reader.resolve(null);
          else
            await reader.read(scope, applied.program).then(
              (value) => reader.resolve(value),
              (error: unknown) => reader.reject(error),
            );
        }
        throw new DraftRollback(null);
      }),
    ).then(
      () => settle((reader) => reader.resolve(null)),
      (error: unknown) => settle((reader) => (error instanceof DraftRollback ? reader.resolve(null) : reader.reject(error))),
    );
    return own;
  }

  /** Lectures en attente du brouillon d'une édition (`withDraft`). */
  private readonly draftReads = new WeakMap<ProgramEdit, DraftReader[]>();

  /**
   * Brouillon de l'écran du programme : programme, calendrier, routines du programme, plan de [`from`, `to`] (mêmes données que
   * l'Agenda), synthèse et débuts des paliers par routine, et `differs` — le brouillon diffère-t-il de l'état enregistré (programme,
   * calendrier, routines, paliers) ?
   */
  async draft(edit: ProgramEdit, from: LocalDate, to: LocalDate): Promise<ProgramDraftState | null> {
    if (this.editIssues(edit) !== null) return null;
    const transaction = this.deps.transaction;
    if (transaction === undefined) throw new Error("Brouillon du programme : transaction requise.");
    try {
      await this.exclusive(() =>
        transaction(async (raw) => {
          const scope = this.scopeOf(raw);
          const touched = [...edit.attach, ...(edit.remove ?? []), ...(edit.routines ?? []).map((change) => change.routineId)];
          const before = edit.programId === null ? null : await this.stateKey(scope, edit.programId, touched);
          const applied = await this.applyEdit(scope, edit, false);
          if (applied === null) throw new DraftRollback(null);
          const program = applied.program;
          const after = await this.stateKey(scope, program.id, touched);
          const versions = await scope.programs.calendarVersions(program.id);
          const routines = (await scope.planning.listRoutines()).filter((routine) => routine.programId === program.id);
          const plan = to < from ? null : await scope.planning.agendaData(from, to);
          const today = this.today();
          const levelSummaries = new Map<string, RoutineLevelSummary | null>();
          const levelStarts = new Map<string, readonly LevelStart[]>();
          const levelOutlooks = new Map<string, LevelOutlook | null>();
          const levelEditors = new Map<string, RoutineLevelEditor | null>();
          if (scope.levelService !== null)
            for (const routine of routines) {
              // Mêmes arguments que la fenêtre Paliers ouverte depuis la modale (routine du brouillon).
              levelEditors.set(routine.id, await scope.levelService.editor(routine.id, today, undefined, routine));
              levelSummaries.set(routine.id, await scope.levelService.summary(routine.id, today));
              // D-727 (29/12/2026) : même lecture que la frise, avec le palier actif et le prochain palier de la carte de la routine.
              const outlook = await scope.levelService.levelOutlook(routine.id, today, to);
              levelStarts.set(routine.id, outlook?.starts ?? []);
              levelOutlooks.set(routine.id, outlook);
            }
          throw new DraftRollback({ program, versions, routines, plan, levelSummaries, levelStarts, levelOutlooks, levelEditors, differs: before === null || before !== after } satisfies ProgramDraftState);
        }),
      );
    } catch (error) {
      if (error instanceof DraftRollback) return error.value as ProgramDraftState | null;
      throw error;
    }
    return null;
  }

  /**
   * Audit F02 (27/12/2026) : lecture faite par la planification ouverte depuis la modale quand le brouillon de l'édition en cours s'est
   * révélé identique à l'état enregistré (`differs` faux) — dépôts du service, sans transaction ni rejeu de l'enregistrement.
   */
  async withSaved<T>(programId: string, read: (scope: ProgramDraftScope, program: Program) => Promise<T>): Promise<T | null> {
    const program = await this.deps.repository.get(programId);
    if (program === null) return null;
    return read({ programs: this.deps.repository, planning: this.deps.planning, levels: undefined, levelService: this.deps.levels ?? null }, program);
  }

  private editIssues(edit: ProgramEdit): ProgramEditResult | null {
    const draft = edit.draft;
    const issues = validateProgramDraft(draft);
    if (issues.length > 0 || draft.startDate === null || draft.endDate === null) return { status: "INVALID", issues };
    const settingIssues = edit.setting === undefined ? [] : validateCalendarSetting(edit.setting, draft.endFixed ?? false);
    if (settingIssues.length > 0) return { status: "INVALID", issues: settingIssues };
    return null;
  }

  /** Enregistrements et brouillons du programme, un à la fois (une transaction exclusive à la fois). */
  private queue: Promise<unknown> = Promise.resolve();

  private exclusive<T>(work: () => Promise<T>): Promise<T> {
    const run = this.queue.then(work, work);
    this.queue = run.catch(() => undefined);
    return run;
  }

  private scopeOf(raw: ProgramWriteScope): ProgramDraftScope {
    // Performance des listes (règle permanente, décision de Hermann du 27/12/2026 ; audit F01 : lectures répétées dans un même calcul) :
    // routines, programme, calendrier, paliers de chaque routine, historique des exécutions et séances de référence lus une fois par
    // transaction — brouillon et enregistrement, même portée, donc même logique (refonte A). Toute écriture fait relire ce qu'elle peut
    // changer. [Chaque lecture relue dans la transaction — remplacé.]
    const cached = cachedWriteScope(raw);
    const levels = cached.levels;
    const service = this.deps.levels;
    return {
      programs: cached.programs,
      planning: this.deps.planning.withRepository(cached.routines, { shareHistory: true }),
      levels,
      levelService:
        service === undefined || levels === undefined
          ? null
          : service.bound({ levels, routine: (routineId) => cached.routines.get(routineId), calendarVersions: (programId) => cached.programs.calendarVersions(programId), shareReads: true }),
      ...(levels === undefined ? {} : { levelCache: levels }),
    };
  }

  private runScoped<T>(work: (scope: ProgramDraftScope) => Promise<T>): Promise<T> {
    const transaction = this.deps.transaction;
    if (transaction === undefined) {
      // Dépôts en mémoire (tests) : écritures une à une, par les dépôts du service.
      return work({ programs: this.deps.repository, planning: this.deps.planning, levels: undefined, levelService: this.deps.levels ?? null });
    }
    return transaction((raw) => work(this.scopeOf(raw)));
  }

  /** État comparé par `differs` : programme, calendrier, routines du programme et routines touchées, paliers (passages dérivés exclus). */
  private async stateKey(scope: ProgramDraftScope, programId: string, touched: readonly string[]): Promise<string> {
    const program = await scope.programs.get(programId);
    const versions = program === null ? [] : await scope.programs.calendarVersions(programId);
    const wanted = new Set(touched);
    const routines = (await scope.planning.listRoutines())
      .filter((routine) => routine.programId === programId || wanted.has(routine.id))
      .map(({ updatedAt: _updatedAt, ...routine }) => routine)
      .sort((a, b) => a.id.localeCompare(b.id));
    const levels: unknown[] = [];
    if (scope.levels !== undefined)
      for (const routine of routines) {
        const state = await scope.levels.load(routine.id);
        levels.push([routine.id, state.levels, state.parameters, [...state.values].map(([id, values]) => [id, [...values]]), state.natures, state.planningTracked ?? null]);
      }
    const shownProgram = program === null ? null : (({ updatedAt: _updatedAt, ...rest }) => rest)(program);
    return JSON.stringify([shownProgram, versions, routines, levels]);
  }

  /**
   * Application d'une édition (corps de l'enregistrement, T3) dans la portée d'une transaction — enregistrement (`commitEdit`) et
   * brouillon (`draft`, `withDraft`). `check` : empreinte relue sous verrou (enregistrement seulement).
   */
  private async applyEdit(scope: ProgramDraftScope, edit: ProgramEdit, check: boolean): Promise<{ readonly program: Program; readonly removed: number } | null> {
    const { programs, planning, levels } = scope;
    const draft = edit.draft;
    const startDate = draft.startDate!;
    const endDate = draft.endDate!;
    const fingerprint = edit.fingerprint;
    // T3 (R3-03) : relue sous verrou sur les mêmes faits que la projection.
    if (check && edit.programId !== null && fingerprint !== null && (await programs.editFingerprint(edit.programId, fingerprint.routineIds)) !== fingerprint.value)
      throw new ProgramEditConflictError();
    const at = this.stamp();
    const stored = edit.programId === null ? null : await programs.get(edit.programId);
    if (edit.programId !== null && stored === null) return null;
    const base: Program = stored ?? {
      id: this.deps.newId(),
      name: "",
      objective: null,
      startDate,
      endDate,
      endFixed: false,
      painTracking: false,
      phaseTheme: DEFAULT_PHASE_THEME,
      durationUnit: null,
      terminatedAt: null,
      createdAt: at,
      updatedAt: at,
    };
    const versions = stored === null ? [] : await programs.calendarVersions(stored.id);
    const nextVersions = edit.setting === undefined ? this.calendarFor(versions, startDate, endDate) : this.calendarWith(versions, startDate, edit.setting);
    const calendarEnd = computeProgramCalendar(nextVersions).end;
    const last = nextVersions[nextVersions.length - 1]!.setting;
    const program: Program = {
      ...base,
      name: draft.name.trim(),
      objective: draft.objective.trim() === "" ? null : draft.objective.trim(),
      startDate,
      // Intégré : la fin saisie (comportement existant) ; inséré : la fin calculée (D-633). Réglage saisi (lot 3) : la fin
      // calculée, dans les deux modes.
      endDate: edit.setting === undefined && !hasInsertedRest(last) ? endDate : calendarEnd,
      painTracking: draft.painTracking,
      effortTracking: draft.effortTracking ?? base.effortTracking === true,
      endFixed: draft.endFixed ?? base.endFixed,
      phaseTheme: draft.phaseTheme ?? base.phaseTheme,
      durationUnit: draft.durationUnit !== undefined ? draft.durationUnit : base.durationUnit,
      format: draft.format !== undefined ? draft.format : (base.format ?? null),
      updatedAt: at,
    };
    // Lot 5 (§ 2.4, § 2.5) : passages dérivés des routines enregistrés avant la nouvelle version du calendrier.
    if (stored !== null && scope.levelService !== null) {
      const memberIds = (await planning.listRoutines()).filter((routine) => routine.programId === stored.id).map((routine) => routine.id);
      for (const routineId of memberIds) {
        if (levels === undefined) await scope.levelService.consolidate(routineId, at);
        else await scope.levelService.consolidateIn(levels, routineId, at);
      }
    }
    await programs.saveWithCalendar(program, nextVersions);
    // Recette du 26/12/2026 (b, Hermann : « rattacher une routine existante […] Changer le paramètre dans la routine ne change rien »)
    // : une routine rattachée l'est avant que sa modification du brouillon soit écrite — écrite hors programme, son réglage des
    // semaines allégées (D-711) et ses échéances étaient ignorés par l'enregistrement. [Rattachement après l'écriture — remplacé.]
    const attached = new Set(edit.attach);
    // Recette du 27/12/2026 (test n°777) : charges du programme en cycles que quitte une routine rattachée ici (schéma du cycle, D-719).
    const leftCycleLoads = new Map<string, readonly string[]>();
    if (edit.attach.length > 0 && !isCycleSetting(last)) {
      const previous = (await planning.listRoutines()).filter((routine) => attached.has(routine.id) && routine.programId != null && routine.programId !== program.id);
      for (const routine of previous) {
        const phases = (await programs.calendarVersions(routine.programId!)).at(-1)?.setting.phases ?? [];
        if (isCycleSetting({ phases })) leftCycleLoads.set(routine.id, phases.filter(isLoadPhase).map((phase) => phase.id));
      }
    }
    for (const routineId of edit.attach) await programs.setRoutineProgram(routineId, program.id);
    // D-716 (26/12/2026) : routines du brouillon écrites dans la même transaction (mêmes règles que la planification) ; un refus
    // (créneau devenu passé, par exemple) annule tout l'enregistrement.
    for (const change of edit.routines ?? []) {
      // D-727 (29/12/2026) : paliers seuls (routine inchangée) — la routine n'est pas réécrite ; ses paliers le sont plus bas.
      if (change.draft === null) continue;
      const saved = change.isNew
        ? await planning.createRoutine({ ...change.draft, programId: program.id }, change.routineId)
        : await planning.updateRoutine(change.routineId, change.draft);
      if (saved.status !== "SAVED") throw new Error(`Routine du programme non enregistrée (${saved.status}).`);
    }
    let removed = 0;
    // Hermann, 02/01/2027 (classe B, remplace D-549) : « Supprimer l'action « Retirer » (bouton, accessibilité, chemin de détachement
    // dans ProgramService) ». [Routines retirées détachées ici (`edit.detach`), puis « Retirer » traité comme « Terminer » (commit
    // d330270b7) — remplacés.]
    // Lot 2 (D-635) : bornes liées suivies (B09, B12), puis créneaux à venir hors période retirés (« Ajuster les dates », B05,
    // B10, B11, A-E3) ; passé et occurrences commencées intacts (B17, B18). Les routines rattachées ici ont déjà leurs dates.
    const before = stored === null ? null : { start: stored.startDate, end: stored.endDate };
    const after = { start: program.startDate, end: program.endDate };
    const members = (await planning.listRoutines()).filter((routine) => routine.programId === program.id);
    // D-698 : échéances des routines recalculées dans le nouveau calendrier (dates, structure D-693, phases) — seule une échéance
    // explicite fait suivre le programme. [D-635, bornes liées par égalité de dates, période étendue seulement — remplacé le 15/12/2026.]
    // Écart du 17/12/2026 : échéances bornées au début du programme.
    const calendar = programMilestoneCalendar(computeProgramCalendar(nextVersions), program.startDate);
    // Recette du 25/12/2026 (M, Hermann : « Oui il faut l'étendre, il n'y a pas d'exception ») : programme en cycles — une routine
    // rattachée ici s'étend à tout le programme (D-711). [« Routine limitée à une partie du programme : hors de ce format » — remplacé.]
    if (isCycleSetting(last)) {
      const firstLoad = last.phases.find(isLoadPhase)?.id ?? null;
      for (const routineId of edit.attach) await planning.extendToCycleProgram(routineId, firstLoad, calendar);
    }
    // D-719 (registre ch. 07, 26/12/2026) : « un cycle supprimé emporte ses valeurs (les paliers des cycles suivants glissent) » — paliers
    // à venir de la charge supprimée retirés ; paliers franchis et actif (passage enregistré) inchangés. [D-711 (Hermann, 22/12/2026) :
    // paliers à venir glissés d'une charge, valeurs gardées, le dernier sans charge « Non atteint » — remplacé par D-719.]
    if (stored !== null && levels !== undefined && isCycleSetting(last)) {
      const oldLoadIds = (versions[versions.length - 1]?.setting.phases ?? []).filter(isLoadPhase).map((phase) => phase.id);
      const newLoadIds = last.phases.filter(isLoadPhase).map((phase) => phase.id);
      for (const routine of members) {
        const state = await levels.load(routine.id);
        const dropped = droppedCycleLevels(state, oldLoadIds, newLoadIds, new Set(state.passages.map((passage) => passage.levelId)));
        if (dropped !== null) await levels.saveMatrix(routine.id, { levels: dropped.levels, parameters: state.parameters, values: dropped.values }, at);
      }
    }
    // Recette du 27/12/2026, test n°777 (« Programme sans cycle, rattacher la même routine. OK si ses paliers restent tels quels […], sans
    // ligne « Cycle ». ») ; D-719 : « Autres programmes […] on affecte simplement les paliers tels qu'ils ont été définis » — une routine
    // venue d'un programme en cycles reprend les paliers d'un cycle, avant que leurs charges soient vidées ci-dessous.
    if (levels !== undefined)
      for (const [routineId, loadIds] of leftCycleLoads) {
        const state = await levels.load(routineId);
        const single = levelsFromCycleSchema(state, loadIds, new Set(state.passages.map((passage) => passage.levelId)));
        if (single !== null) await levels.saveMatrix(routineId, { levels: single.levels, parameters: state.parameters, values: single.values }, at);
      }
    // Hermann, 19/12/2026 (option B, « oui ») : paliers à venir rattachés à une phase qui n'existe plus dans le programme — phase
    // vidée, dans la même transaction (palier sans phase, à choisir ; même règle que l'écran Paliers).
    await levels?.clearVanishedPhases(
      members.map((routine) => routine.id),
      last.phases.map((phase) => phase.id),
    );
    for (const routine of members) {
      if (!attached.has(routine.id)) await planning.followProgramPeriod(routine.id, before ?? after, after, calendar);
      if (edit.adjust) removed += await planning.removeOutsidePeriod(routine.id, after.start, after.end);
    }
    // D-716 (26/12/2026) : paliers validés dans le brouillon. [Écrits après la transaction, dans celle du service des paliers — remplacé
    // par la refonte A : même transaction.]
    const levelService = scope.levelService;
    for (const change of edit.routines ?? []) if (change.levels !== null) await levelService?.saveMatrix(change.routineId, change.levels, at);
    // D-711 : « Cycle ajouté : […] la nouvelle charge reçoit un palier qui reprend les valeurs de la précédente » (programme en cycles).
    if (isCycleSetting(last) && levelService !== null) {
      // D-719 : routine rattachée ici avec des paliers — ses paliers deviennent le schéma du cycle, avant la copie aux cycles ajoutés.
      if (edit.attach.length > 0) await levelService.adoptCycleSchema(edit.attach, at);
      const memberIds = (await planning.listRoutines()).filter((routine) => routine.programId === program.id).map((routine) => routine.id);
      if (memberIds.length > 0) await levelService.extendCycleLevels(memberIds, at);
    }
    // Test 764 : routines supprimées ou terminées dans le brouillon (Hermann, 26/12/2026 : commencée — terminée à la date du jour, sans
    // détacher ; jamais commencée — supprimée). [Écrites après l'enregistrement, hors transaction — remplacé par la refonte A.]
    // Hermann, 02/01/2027 : séances replanifiées de la routine retirées avec elle (non faites), exécutées conservées (`withReplacements`).
    for (const routineId of edit.remove ?? []) await planning.deleteRoutine(routineId, { endOn: this.today(), withReplacements: true });
    // Routine supprimée : ses paliers partent en cascade, hors du dépôt des paliers — relus.
    if ((edit.remove ?? []).length > 0) scope.levelCache?.forgetAll();
    // D-713 : créneaux par palier recalculés dans le calendrier enregistré (Par phase : dates de passage connues).
    const finalIds = (await planning.listRoutines()).filter((routine) => routine.programId === program.id).map((routine) => routine.id);
    if (finalIds.length > 0) await levelService?.refreshSchedules(finalIds, at);
    return { program, removed };
  }

  /** Versions du calendrier après une saisie de dates (T1) : inchangées si l'ancrage et la durée ne changent pas. */
  private calendarFor(versions: readonly CalendarVersion[], startDate: LocalDate, endDate: LocalDate): CalendarVersion[] {
    if (versions.length === 0) {
      // D-703 : un programme créé sans réglage n'a pas de phases (phase unique masquée, D-691).
      const setting: CalendarSetting = { ...initialCalendarSetting(0), phasesHidden: true };
      return [{ effectiveFrom: startDate, anchorDate: startDate, setting: settingForNewEnd(setting, startDate, endDate) }];
    }
    const current = versions[versions.length - 1]!;
    const setting = settingForNewEnd(current.setting, startDate, endDate);
    if (current.anchorDate === startDate && setting.prescribedDays === current.setting.prescribedDays) return [...versions];
    return withNewVersion(versions, setting, startDate, this.today());
  }

  /** Lot 3 : versions après un réglage saisi — inchangées s'il est identique au réglage courant et que l'ancrage ne change pas. */
  private calendarWith(versions: readonly CalendarVersion[], startDate: LocalDate, setting: CalendarSetting): CalendarVersion[] {
    const current = versions[versions.length - 1];
    if (current !== undefined && current.anchorDate === startDate && serializeCalendarSetting(current.setting) === serializeCalendarSetting(setting)) return [...versions];
    return withNewVersion(versions, setting, startDate, this.today());
  }

  /** T3 : dans la transaction d'édition si elle est fournie ; sinon par les dépôts du service. */
  private runEdit<T>(work: (programs: ProgramRepository, planning: PlanningService, levels?: RoutineLevelRepository) => Promise<T>): Promise<T> {
    const transaction = this.deps.transaction;
    if (transaction === undefined) return work(this.deps.repository, this.deps.planning);
    return transaction((scope) => work(scope.programs, this.deps.planning.withRepository(scope.routines), scope.levels));
  }

  /** Lot 5 : service des paliers (écran du programme, Journal, Agenda) ; `null` s'il n'est pas branché. */
  get routineLevels(): RoutineLevelService | null {
    return this.deps.levels ?? null;
  }

  /**
   * Lot 5 (plan détaillé § 2.4, § 2.5) : passages dérivés des routines enregistrés avant une écriture qui changerait leur dérivation
   * (nouvelle version du calendrier, phases supprimées, détachement), dans la transaction de l'écriture lorsqu'elle existe.
   */
  private async consolidateLevels(routineIds: readonly string[], levels: RoutineLevelRepository | undefined, at: string): Promise<void> {
    const service = this.deps.levels;
    if (service === undefined) return;
    for (const routineId of routineIds) {
      if (levels === undefined) await service.consolidate(routineId, at);
      else await service.consolidateIn(levels, routineId, at);
    }
  }

  /**
   * D-696 (Hermann, 13/12/2026) : copie du programme depuis la feuille « Dupliquer le programme » (`programCopy.ts`) — programme,
   * calendrier et routines recréées écrits dans la même transaction ; les routines d'origine ne sont pas touchées. Les routines gardent
   * leur nom, même si une routine active le porte déjà (D-696 : « Les routines gardent leur nom »). Rappels rafraîchis après la
   * validation. [« Dupliquer » : brouillon sans dates ni routines ouvert dans la modale du programme (21/11/2026) — remplacé.]
   */
  async duplicateProgram(programId: string, draft: ProgramCopyDraft): Promise<DuplicateProgramResult> {
    const issues = validateProgramCopy(draft, this.today());
    if (issues.length > 0) return { status: "INVALID", issues };
    const transaction = this.deps.transaction;
    // Les routines recréées sont écrites telles quelles par le dépôt de la transaction (aucune règle de création de routine rejouée).
    if (transaction === undefined) throw new Error("Copie du programme indisponible : transaction d'édition absente.");
    const result = await transaction(async (scope): Promise<DuplicateProgramResult> => {
      const program = await scope.programs.get(programId);
      if (program === null) return { status: "NOT_FOUND" };
      const copy = copyProgram({
        program,
        versions: await scope.programs.calendarVersions(programId),
        routines: await scope.routines.list(),
        draft,
        newId: this.deps.newId,
        at: this.stamp(),
      });
      const settingIssues = validateCalendarSetting(copy.versions[0]!.setting, copy.program.endFixed);
      if (settingIssues.length > 0) return { status: "INVALID", issues: settingIssues };
      await scope.programs.saveWithCalendar(copy.program, copy.versions);
      for (const routine of copy.routines) await scope.routines.save(routine);
      return { status: "SAVED", program: copy.program };
    });
    if (result.status === "SAVED") await this.deps.planning.refreshReminders();
    return result;
  }

  /** D-549 : rattacher une routine existante. Lot 1 : ses occurrences suivent les repos du programme — rappels rafraîchis. */
  async attachRoutine(routineId: string, programId: string): Promise<void> {
    await this.deps.repository.setRoutineProgram(routineId, programId);
    await this.deps.planning.refreshReminders();
  }

  /**
   * « Rattacher des routines existantes » (recette du 23/11/2026, p4-rattacher) : routines proposées — sans programme, ou retirées
   * du programme dans la modale en cours (`released`) — hors celles déjà rattachées dans la modale (`excluded`). Même liste et
   * même ordre que le filtre des routines de l'Agenda (`routineFilterChoices`), avec les créneaux à venir dans la période du
   * programme et hors de celle-ci (D-566).
   */
  async attachChoices(
    period: { readonly start: LocalDate; readonly end: LocalDate },
    excluded: ReadonlySet<string>,
    released: ReadonlySet<string>,
  ): Promise<readonly AttachChoice[]> {
    const choices = (await this.deps.planning.routineFilterChoices()).filter(
      (choice) =>
        !excluded.has(choice.routine.id) &&
        (choice.routine.programId === undefined || choice.routine.programId === null || released.has(choice.routine.id)),
    );
    const counts = await this.deps.planning.periodSlotCountsFor(
      choices.map((choice) => choice.routine),
      period.start,
      period.end,
    );
    return choices.map((choice) => ({ ...choice, period: counts.get(choice.routine.id) ?? { inside: 0, outside: 0, before: 0 } }));
  }

  /**
   * Lot 2 (D-635 ; O1, A-E3) : décompte de la confirmation avant l'enregistrement. `routineIds` : routines du programme après la
   * modale (conservées et rattachées) ; `before` : période enregistrée (`null` en création). Les bornes liées sont d'abord
   * suivies (`PlanningService.followedRoutines`), puis les créneaux à venir hors de `after` sont comptés
   * (`PlanningService.periodSlotCountsFor`, aucune règle d'occurrence réécrite). [D-543 `shortenedSlotCount` : créneaux entre la
   * nouvelle et l'ancienne fin seulement — remplacé ; `applyRoutineChanges` et `removeShortenedSlots` : remplacés par `commitEdit`.]
   */
  /**
   * Recette du lot 2 (11/12/2026, l2-allonger — Hermann : « Cela me va ») : aperçu, dans la modale, des routines telles que la
   * coche les écrira (bornes liées suivies), sans écriture.
   */
  followedRoutines(routines: readonly Routine[], before: ProgramPeriodBounds, after: ProgramPeriodBounds): Promise<readonly Routine[]> {
    return this.deps.planning.followedRoutines(routines, before, after);
  }

  /** Lot 2b (B09, B12 : « contrôle de recouvrement ») : collisions créées par les bornes liées qui suivent la nouvelle période. */
  async periodCollisions(routineIds: readonly string[], before: ProgramPeriodBounds, after: ProgramPeriodBounds): Promise<CollisionView> {
    const routines = await this.routinesByIds(routineIds);
    return this.deps.planning.periodCollisions(routines, before, after);
  }

  /** Lot 2b (B16) : « Garder les deux ». */
  acceptCollisions(pairs: readonly CollisionPair[]): Promise<void> {
    return this.deps.planning.acceptCollisions(pairs);
  }

  async periodAdjustment(routineIds: readonly string[], before: ProgramPeriodBounds | null, after: ProgramPeriodBounds): Promise<PeriodAdjustment> {
    const shortened = before !== null && (after.start > before.start || after.end < before.end);
    if (routineIds.length === 0) return { count: 0, shortened };
    const routines = await this.routinesByIds(routineIds);
    const followed = before === null ? routines : await this.deps.planning.followedRoutines(routines, before, after);
    const counts = await this.deps.planning.periodSlotCountsFor(followed, after.start, after.end);
    let count = 0;
    for (const value of counts.values()) count += value.outside;
    return { count, shortened };
  }

  /**
   * Croix de la modale (p4-croix) : les routines planifiées depuis la modale sont supprimées (règle du Journal), puis le programme
   * créé dans la modale, enregistré avant « + Planifier une séance », est supprimé.
   */
  async discardModalWork(createdRoutineIds: readonly string[], createdProgramId: string | null): Promise<void> {
    try {
      for (const routineId of createdRoutineIds) await this.deps.planning.deleteRoutine(routineId);
      if (createdProgramId === null) return;
      await this.deps.repository.detachAll(createdProgramId);
      if ((await this.deps.repository.executionCount(createdProgramId)) === 0) await this.deps.repository.delete(createdProgramId);
    } finally {
      this.notifyProgramsChanged();
    }
  }

  /**
   * Hermann, 18/12/2026 : planification d'une routine modifiée depuis le programme — la croix du programme la rétablit telle qu'elle
   * était à l'ouverture (même mécanisme que les paliers, 17/12/2026). [Modification enregistrée par la planification, non annulable
   * depuis le programme (contre-recette du 23/11/2026, l) — remplacé.]
   */
  async restoreRoutines(routines: readonly Routine[]): Promise<void> {
    for (const routine of routines) await this.deps.planning.restoreRoutine(routine);
  }

  /**
   * Hermann, 19/12/2026 (autres constats, c) : « Supprimer » sur la carte de la routine de l'écran du programme — règle de suppression
   * du Journal (D-537 / D-540) : créneaux à venir supprimés, séances réalisées conservées. Appliquée aussitôt, après la confirmation.
   */
  async deleteRoutine(routineId: string): Promise<boolean> {
    // Hermann, 26/12/2026 (même principe que D-718) : routine commencée (au moins une séance réalisée) — « Supprimer » la termine à
    // la date du jour, sans la détacher ; créneaux à venir retirés ; elle reste sur la frise avec ses seules séances réalisées, qui
    // comptent dans le tableau de bord (D-717). Routine jamais commencée : suppression réelle, inchangée. [Routine commencée qui
    // quitte le programme — remplacé le 26/12/2026 ; barre entière jusqu'à la fin de sa répétition — remplacé.]
    return this.deps.planning.deleteRoutine(routineId, { endOn: this.today(), withReplacements: true });
  }

  /**
   * Planifier : programme de la routine changé pour « Aucun » (`PlanningScreen`). [D-549 : glisser une routine à gauche la retire du
   * programme sans la supprimer — « Retirer » supprimé le 02/01/2027 (Hermann).] Lot 1 : rappels rafraîchis.
   */
  async detachRoutine(routineId: string): Promise<void> {
    // Lot 5 : passages consolidés avant le détachement (À la transition de phase devient Manuel, A10).
    await this.consolidateLevels([routineId], undefined, this.stamp());
    await this.deps.repository.setRoutineProgram(routineId, null);
    await this.deps.planning.refreshReminders();
  }

  /**
   * Hermann, 02/01/2027 (classe B) : « choisir « Aucun » dans Planifier est un geste différent — l'utilisateur sort la routine du programme
   * pour la garder, et règle ses dates dans le même écran. Pas de suppression ni d'arrêt. » Enregistré par Planifier, après la routine.
   * - « 2. Séances replanifiées non faites de la routine : supprimées. »
   * - Routine jamais commencée (ni séance faite, ni séance replanifiée faite) : elle sort du programme (`detachRoutine`, inchangé).
   * - « 1. Routine déjà commencée : ses séances faites restent comptées dans le programme. La routine y est terminée à la date du jour
   *   et continue hors programme à partir de ce jour » — scission (`PlanningService.splitOutsideProgram`) : l'origine reste dans le
   *   programme, terminée aujourd'hui ; une nouvelle routine sans programme la continue à partir de `continueFrom` (au plus tôt
   *   aujourd'hui), paliers repris (`copyLevels`). Retourne l'identifiant de la suite, ou `null`.
   */
  async leaveProgram(routineId: string, continueFrom: LocalDate): Promise<string | null> {
    const planning = this.deps.planning;
    const replannedDone = await planning.deleteUnstartedReplacements(routineId);
    const started = await planning.hasStartedOccurrence(routineId);
    // Hermann, 02/01/2027 : « une routine sans répétition n'a pas de séances à venir, ou tout au plus l'unique séance planifiée. Donc elle
    // reste hors programme. » Jamais scindée : séance à venir — elle sort du programme avec elle ; séance faite [interprétation : rien
    // n'est à venir] — aucune suite, elle reste comptée dans le programme (point 1).
    const routine = await planning.getRoutine(routineId);
    if (routine !== null && routine.repetition === null) {
      if (!started) await this.detachRoutine(routineId);
      return null;
    }
    if (!replannedDone && !started) {
      await this.detachRoutine(routineId);
      return null;
    }
    const today = this.today();
    const at = this.stamp();
    await this.consolidateLevels([routineId], undefined, at);
    const continuation = await planning.splitOutsideProgram(routineId, { from: continueFrom > today ? continueFrom : today, endOn: today, newId: this.deps.newId() });
    if (continuation !== null && this.deps.levels !== undefined) await this.deps.levels.copyLevels(routineId, continuation.id, at);
    await planning.refreshReminders();
    this.notifyProgramsChanged();
    return continuation?.id ?? null;
  }

  async deletionPlan(programId: string): Promise<ProgramDeletionPlan | null> {
    const program = await this.deps.repository.get(programId);
    if (program === null) return null;
    const routines = await this.routinesOf(programId);
    let slotCount = 0;
    let canKeepRoutines = false;
    // D-564 (23/11/2026) : « Supprimer avec ses routines » ne supprime que les créneaux compris dans la période — non commencés,
    // selon la règle du Journal ; ceux d'avant ou d'après la période restent.
    // Lot 4 (D-564) : « Garder les routines dans le calendrier » n'est proposé que si une routine a des créneaux à venir dans la
    // période — ceux d'en dehors restent dans le calendrier quel que soit le choix. [Créneaux à venir de toute la routine — remplacé.]
    const counts = await this.deps.planning.periodSlotCountsFor(routines, program.startDate, program.endDate);
    for (const routine of routines) {
      slotCount += counts.get(routine.id)?.unstartedInside ?? 0;
      if ((counts.get(routine.id)?.inside ?? 0) > 0) canKeepRoutines = true;
    }
    return { history: (await this.deps.repository.executionCount(programId)) > 0, slotCount, canKeepRoutines };
  }

  /**
   * D-547, CE-PROG-03 ; Hermann, 21/11/2026, point 3.
   * - `WITH_ROUTINES` : chaque routine suit la règle de suppression du Journal (`PlanningService.deleteRoutine`).
   * - `KEEP_ROUTINES` : toutes les routines sont détachées, historique compris ; aucun créneau supprimé.
   * Puis le programme passe en Terminé s'il a un historique, sinon il est supprimé.
   * Résultat : `DELETED` ou `TERMINATED` ; `null` : programme introuvable.
   */
  async deleteProgram(programId: string, mode: ProgramDeletionMode): Promise<"DELETED" | "TERMINATED" | null> {
    const program = await this.deps.repository.get(programId);
    if (program === null) return null;
    if (mode === "WITH_ROUTINES") {
      // D-564 (23/11/2026) : seuls les créneaux de la période sont supprimés (non commencés, règle du Journal) ; une routine sans
      // historique dont tous les créneaux sont dans la période est supprimée entière. [Avant : règle du Journal appliquée à toute
      // la routine.]
      const routines = await this.routinesOf(programId);
      const counts = await this.deps.planning.periodSlotCountsFor(routines, program.startDate, program.endDate);
      const within = (date: LocalDate) => date >= program.startDate && date <= program.endDate;
      for (const routine of routines) {
        const plan = await this.deps.planning.deletionPlan(routine.id);
        if (plan !== null && !plan.history && plan.count === (counts.get(routine.id)?.unstartedInside ?? 0)) await this.deps.planning.deleteRoutine(routine.id);
        else await this.deps.planning.removeUpcomingSlots(routine.id, within, { includePast: true });
      }
    } else {
      await this.deps.repository.detachAll(programId);
    }
    if ((await this.deps.repository.executionCount(programId)) === 0) {
      // Routines gardées pour leurs créneaux hors période (D-564) : elles ne désignent plus le programme supprimé.
      await this.deps.repository.detachAll(programId);
      await this.deps.repository.delete(programId);
      return "DELETED";
    }
    const at = this.stamp();
    await this.deps.repository.save({ ...program, terminatedAt: program.terminatedAt ?? at, updatedAt: at });
    return "TERMINATED";
  }

  /** D-551 : date d'accord au suivi de la douleur ; `null` : aucun accord (la feuille de consentement s'ouvre). */
  painConsentAt(): Promise<string | null> {
    return this.deps.repository.painConsentAt();
  }

  /** D-551 : « Autoriser » enregistre l'accord, valable pour toute l'application. */
  async grantPainConsent(): Promise<string> {
    const at = this.stamp();
    await this.deps.repository.setPainConsentAt(at);
    return at;
  }

  /** D-551 : « Retirer mon accord » efface l'accord et désactive le suivi dans tous les programmes. */
  async withdrawPainConsent(): Promise<void> {
    await this.deps.repository.setPainConsentAt(null);
    await this.deps.repository.disablePainTrackingEverywhere(this.stamp());
  }

  /** Profil › Confidentialité : sans accord, « non utilisé » ; avec, date d'accord et programmes qui activent le suivi. */
  async painTrackingState(): Promise<PainTrackingState> {
    const grantedAt = await this.deps.repository.painConsentAt();
    if (grantedAt === null) return { kind: "NONE" };
    const programs = (await this.deps.repository.list()).filter((program) => program.painTracking);
    const today = formatLocalDate(this.deps.now());
    return { kind: "GRANTED", grantedAt, programs, activePrograms: programs.filter((program) => programStatus(program, today) === "ACTIVE") };
  }

  /**
   * D-427 / D-577 (27/11/2026) : option douleur du lancement d'une occurrence de routine. Vraie seulement si la routine est
   * rattachée à un Programme dont le suivi de la douleur est actif et si la date de l'occurrence (déplacée à la main, sinon d'origine)
   * est dans la période du Programme (même règle que le rattachement de l'exécution, D-564). Un lancement hors Agenda reste standard
   * (D-427) : l'appelant ne la demande que pour une occurrence d'origine. Lecture seule.
   */
  /**
   * D-733 (Hermann, 31/12/2026) : option « Effort de la séance » du programme de l'occurrence (désactivée par défaut), comme la douleur :
   * occurrence d'une routine rattachée, dans la période du programme.
   */
  async effortOptionFor(routineId: string, occurrenceKey: string): Promise<boolean> {
    const found = await this.deps.planning.getOccurrence(routineId, occurrenceKey);
    const programId = found?.routine.programId ?? null;
    if (found === null || programId === null) return false;
    const program = await this.deps.repository.get(programId);
    if (program === null || program.effortTracking !== true) return false;
    const date = found.occurrence.date;
    return date >= program.startDate && date <= program.endDate;
  }

  async painOptionFor(routineId: string, occurrenceKey: string): Promise<boolean> {
    const found = await this.deps.planning.getOccurrence(routineId, occurrenceKey);
    const programId = found?.routine.programId ?? null;
    if (found === null || programId === null) return false;
    const program = await this.deps.repository.get(programId);
    if (program === null || !program.painTracking) return false;
    const date = found.occurrence.date;
    return date >= program.startDate && date <= program.endDate;
  }

  /**
   * D-427 / D-577 (réponse de Hermann du 27/11/2026, « Oui il faut la stocker ») : douleur avant la séance (0–10, sans
   * localisation), enregistrée sur l'Exécution démarrée. Parcours : appelée pour l'Exécution de chaque séance, avec la valeur
   * saisie sur la première.
   */
  recordPainBefore(executionId: string, value: number): Promise<void> {
    if (!Number.isInteger(value) || value < 0 || value > 10) return Promise.reject(new Error(`Douleur hors de 0..10 : ${value}`));
    return this.deps.repository.recordPainBefore(executionId, value, this.stamp());
  }

  /**
   * D-578 à D-581 / D-427 (27/11/2026) : finalisation d'une Exécution depuis l'écran de fin de séance — ressenti à cinq niveaux
   * (obligatoire), commentaire facultatif (≤ 200 caractères, refusé au-delà, sans troncature silencieuse), douleur après la séance
   * (0–10) si l'option du Programme la demande. Atomique et idempotente (CE-UI-08 § 15).
   */
  finalizeExecution(feedback: ExecutionFeedback): Promise<void> {
    if (this.deps.feedback === undefined) return Promise.reject(new Error("Finalisation indisponible."));
    // Hermann, 01/01/2027 : ressenti retiré pour une séance arrêtée : `null` admis (séance arrêtée) ; sinon un des cinq niveaux.
    if (feedback.feeling !== null && !(FEEDBACK_FEELINGS as readonly string[]).includes(feedback.feeling)) return Promise.reject(new Error(`Ressenti inconnu : ${feedback.feeling}`));
    const comment = feedback.comment === null || feedback.comment.trim() === "" ? null : feedback.comment;
    if (comment !== null && comment.length > FEEDBACK_COMMENT_MAX) return Promise.reject(new Error("Commentaire de plus de 200 caractères."));
    if (feedback.painAfter !== null && (!Number.isInteger(feedback.painAfter) || feedback.painAfter < 0 || feedback.painAfter > 10))
      return Promise.reject(new Error(`Douleur hors de 0..10 : ${feedback.painAfter}`));
    // Répétitions faites par série (arbitrage de Hermann du 28/11/2026) : entiers positifs ou nuls.
    if ((feedback.seriesRepetitions ?? []).some((write) => !Number.isInteger(write.repetitions) || write.repetitions < 0))
      return Promise.reject(new Error("Répétitions négatives ou non entières."));
    // D-723 (Hermann, 28/12/2026) : mouvements rattachés au niveau unique de la séance, seulement de 6 à 10 ; sinon aucun rattachement.
    // D-733 : effort de 0 à 10 ; raisons de la liste.
    if (feedback.effort != null && !isEffortValue(feedback.effort)) return Promise.reject(new Error(`Effort hors de 0..10 : ${feedback.effort}`));
    if ((feedback.exerciseReasons ?? []).some((entry) => !isStopReason(entry.reason))) return Promise.reject(new Error("Raison d'exercice inconnue."));
    const { painMovementIds: designated, ...rest } = feedback;
    const painMovementIds = painLinksMovements(feedback.painAfter) ? [...new Set((designated ?? []).filter((id) => id !== ""))] : [];
    return this.deps.feedback.save({ ...rest, comment, ...(painMovementIds.length > 0 ? { painMovementIds } : {}) }, this.stamp());
  }

  /**
   * Relevés de douleur enregistrés (douleur avant la séance, migration 043). « Effacer mes relevés » reste grisé tant que ce nombre
   * est nul (Hermann, 21/11/2026, point 4). [« La saisie pendant l'exécution n'existe pas encore […] aucun relevé n'est
   * enregistré » (0 constant) — remplacé le 27/11/2026.]
   */
  painReadingCount(): Promise<number> {
    return this.deps.repository.painReadingCount();
  }

  /** Effacement des relevés (confirmation développée, Hermann, 21/11/2026, point 4). [Sans stockage — remplacé le 27/11/2026.] */
  erasePainReadings(): Promise<void> {
    return this.deps.repository.erasePainReadings();
  }

  /** Aujourd'hui en date locale, pour le statut calculé. */
  today(): LocalDate {
    const now = this.deps.now();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }
}

/**
 * Format affiché par la carte : celui enregistré ; à défaut, « Cycles avec allègement » se reconnaît à ses phases (D-711). Les autres
 * programmes créés avant la migration 076 n'ont pas de format connu.
 */
export function programFormatOf(program: Pick<Program, "format">, versions: readonly CalendarVersion[]): ProgramFormat | null {
  if (program.format !== undefined && program.format !== null) return program.format;
  const last = versions[versions.length - 1];
  return last !== undefined && isCycleSetting(last.setting) ? "DELOAD" : null;
}

/**
 * D-694 : phases de la carte du catalogue — structure du programme (`computeProgramStructure`, comme l'écran du programme), couleurs
 * dans l'ordre des phases du dernier réglage (`phaseColorMap`, même source que l'écran).
 */
export function summaryPhases(program: Program, versions: readonly CalendarVersion[]): readonly ProgramSummaryPhase[] {
  if (versions.length === 0) return [];
  const calendar = computeProgramStructure(versions);
  const names = new Map<string, string>();
  for (const version of versions) for (const phase of version.setting.phases) if (phase.name !== undefined && phase.name.trim() !== "") names.set(phase.id, phase.name.trim());
  const last = versions[versions.length - 1]!.setting;
  const roles = phaseCycleRoles(versions.map((version) => version.setting));
  const colorOf = phaseColorMap(program.phaseTheme, [...last.phases.map((phase) => phase.id), ...calendar.phases.map((span) => span.id)], roles);
  return calendar.phases.flatMap((span) =>
    span.bandStart === null || span.bandEnd === null
      ? []
      : [
          {
            id: span.id,
            name: names.get(span.id) ?? program.name,
            start: span.bandStart,
            days: daysBetween(span.bandStart, span.bandEnd) + 1,
            color: colorOf.get(span.id)!,
            ...(roles.has(span.id) ? { cycle: roles.get(span.id)! } : {}),
          },
        ],
  );
}

/** Routines groupées par programme, dans l'ordre de la liste. */
function routinesByProgram(routines: readonly Routine[]): ReadonlyMap<string, readonly Routine[]> {
  const byProgram = new Map<string, Routine[]>();
  for (const routine of routines) {
    if (routine.programId == null) continue;
    const list = byProgram.get(routine.programId);
    if (list === undefined) byProgram.set(routine.programId, [routine]);
    else list.push(routine);
  }
  return byProgram;
}

/**
 * D-721 (carrousel des programmes actifs, Figma PROG 7g) : séances faites / prévues dans la période (programme à venir compris : 0 / N),
 * ressenti et douleur des exécutions du programme, et prochaine séance — premier créneau non commencé de la période, à l'heure courante ou
 * après, première séance de ce créneau [interprétation]. Calcul en mémoire sur les données communes lues une fois (27/12/2026).
 */
function carouselSourceOf(
  programs: readonly Program[],
  routines: readonly Routine[],
  executions: readonly OccurrenceExecution[],
  feedbacksOf: ReadonlyMap<string, readonly ProgramExecutionFeedback[]>,
  names: ReadonlyMap<string, string>,
  archived: ReadonlySet<string>,
  now: Date,
): ProgramCarouselSource {
  const known = new Set(programs.map((program) => program.id));
  const byProgram = routinesByProgram(routines);
  const isStarted = startedTestOf(executions);
  const computed = new Map<string, ProgramCarouselDetails>();
  return {
    details: (program) => {
      if (!known.has(program.id)) return null;
      const cached = computed.get(program.id);
      if (cached !== undefined) return cached;
      const own = byProgram.get(program.id) ?? [];
      const { done, total, counted } = periodDoneOf(own, program.startDate, program.endDate, (id) => archived.has(id), executions);
      const feedbacks = feedbacksOf.get(program.id) ?? [];
      // Décision de Hermann du 26/12/2026 : une colonne du Ressenti par séance comptée dans « x », avec le ressenti de sa dernière
      // exécution ; ni les relances d'une même séance, ni les séances des routines retirées ou supprimées, ni les exécutions sans séance
      // prévue. [Toutes les exécutions du programme ayant un ressenti — remplacé.] La douleur suivie reste inchangée.
      const shown = program.painTracking ? feedbacks : feedbacks.filter((item) => counted.has(item.executionId));
      let next: ProgramNextSession | null = null;
      for (const routine of own)
        for (const occurrence of routineOccurrences(routine, isStarted)) {
          if (occurrence.started || occurrence.date < program.startDate || occurrence.date > program.endDate) continue;
          if (occurrenceInstant(occurrence.date, occurrence.time) < now) continue;
          if (next !== null && `${next.date}T${next.time}` <= `${occurrence.date}T${occurrence.time}`) continue;
          const sessionId = occurrence.contents[0]?.sessionId;
          next = { date: occurrence.date, time: occurrence.time, sessionName: sessionId === undefined ? null : (names.get(sessionId) ?? null) };
        }
      const details: ProgramCarouselDetails = { progress: { done, total }, feedbacks: shown, next };
      computed.set(program.id, details);
      return details;
    },
  };
}
