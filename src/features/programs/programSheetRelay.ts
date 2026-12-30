import type { LocalDate, Routine, RoutineDraft } from "@/domain/planning/Routine";
import type { CollisionPair } from "@/domain/planning/collisions";
import type { LevelMatrixInput, RoutineLevelEditor } from "./RoutineLevelService";
import type { MilestoneCalendar } from "@/domain/planning/routineMilestones";
import type { CalendarVersion, PhaseSetting } from "@/domain/programs/ProgramStructure";
import type { ProgramDraftScope } from "./ProgramService";

/**
 * Relais des feuilles posées sur la modale d'un programme (même patron que `planningSheetRelay`) : la modale dépose la
 * demande, la route `formSheet` la lit, puis rend le choix par le rappel. Rien n'est persisté ici.
 * - `consent` : feuille de consentement au suivi de la douleur (Figma « PROG — 13b », D-551) ;
 * - `attach` : « Rattacher une routine existante » (D-549) ; recette du 23/11/2026 (p4-rattacher, p4-croix) : plusieurs routines,
 *   rendues à la modale sans écriture (la coche les enregistre). Lot 2 (D-635) : une routine rendue a reçu « Ajuster les dates »
 *   (ou n'avait rien hors période) pour la période `period` ; la coche ne la confirme de nouveau que si la période a changé
 *   depuis. [D-566 `removeOutside` (« Les garder dans le calendrier » / « Les supprimer ») — remplacé.]
 */
export type AttachedRoutine = { readonly routine: Routine; readonly period: { readonly start: LocalDate; readonly end: LocalDate } };

export type ProgramSheetRequest =
  | { readonly kind: "consent"; readonly onAllow: () => void; readonly onCancel: () => void }
  | {
      readonly kind: "attach";
      /** Période du programme dans la modale (enregistrée ou non). */
      readonly period: { readonly start: LocalDate; readonly end: LocalDate };
      /** Routines déjà rattachées dans la modale : non proposées. */
      readonly excluded: ReadonlySet<string>;
      /** Routines retirées du programme dans la modale : proposées. */
      readonly released: ReadonlySet<string>;
      /** D-716 (26/12/2026) : programme de la modale ; « Modifier les dates » valide la routine dans son brouillon (`onRoutineChange`). */
      readonly programId: string;
      readonly onRoutineChange: (change: ProgramRoutineChange) => void;
      readonly onAttach: (routines: readonly AttachedRoutine[]) => void;
    };

/**
 * Recette du 15/12/2026, point 101 (Hermann : « La nouvelle phase n'apparaît pas dans la modale de planification de la séance tant
 * qu'on n'a pas enregistré le programme » ; « je ne peux pas définir le début du programme […] comme date de début de la routine ») :
 * la modale d'un programme dépose ici sa structure en cours de modification (période, calendrier et phases du brouillon) ; la
 * planification ouverte depuis elle s'en sert pour les échéances et les bornes, à la place de la structure enregistrée. Rien n'est
 * persisté ici.
 */
export type ProgramDraftStructure = {
  readonly programId: string;
  readonly period: { readonly start: LocalDate; readonly end: LocalDate };
  readonly calendar: MilestoneCalendar;
  readonly phases: readonly PhaseSetting[];
  /** Versions du calendrier du brouillon (point 145, 18/12/2026 : l'écran Paliers lit les phases du brouillon). */
  readonly versions?: readonly CalendarVersion[];
  /**
   * Refonte A (26/12/2026) : lecture dans le brouillon du programme — routines et paliers tels que « Enregistrer » les écrirait
   * (`ProgramService.withDraft`). Absent : programme non ouvert dans sa modale.
   */
  readonly read?: <T>(read: (scope: ProgramDraftScope) => Promise<T>) => Promise<T | null>;
  /**
   * Hermann, 30/12/2026 (« Oui accélère », ouverture des Paliers) : données de la fenêtre Paliers d'une routine, déjà lues dans le brouillon
   * affiché, quand ce brouillon est celui de l'édition en cours ; `undefined` sinon (la fenêtre lit alors par `read`).
   */
  readonly levelEditor?: (routineId: string) => RoutineLevelEditor | null | undefined;
};

let draftStructure: ProgramDraftStructure | null = null;

export function shareProgramDraftStructure(structure: ProgramDraftStructure): void {
  draftStructure = structure;
}

/** Structure du brouillon du programme `programId`, s'il est ouvert dans sa modale. */
export function programDraftStructure(programId: string | null | undefined): ProgramDraftStructure | null {
  return draftStructure !== null && programId != null && draftStructure.programId === programId ? draftStructure : null;
}

export function releaseProgramDraftStructure(programId: string): void {
  if (draftStructure?.programId === programId) draftStructure = null;
}

/**
 * Recette du 18/12/2026, constats g et h : la planification ouverte dépose la routine telle qu'elle est réglée, même non validée ;
 * l'écran Paliers ouvert depuis elle s'en sert (échéances, dates). Nouvelle routine (`isNew`) : les paliers validés restent en
 * attente (`pending`) et sont enregistrés à la création de la routine. Rien n'est persisté ici.
 */
export type RoutineLevelsDraft = { readonly routine: Routine; readonly isNew: boolean; readonly pending: LevelMatrixInput | null };

let levelsDraft: RoutineLevelsDraft | null = null;

export function shareRoutineLevelsDraft(routine: Routine, isNew: boolean): void {
  levelsDraft = { routine, isNew, pending: levelsDraft !== null && levelsDraft.routine.id === routine.id ? levelsDraft.pending : null };
}

export function routineLevelsDraft(routineId: string): RoutineLevelsDraft | null {
  return levelsDraft !== null && levelsDraft.routine.id === routineId ? levelsDraft : null;
}

export function setPendingRoutineLevels(routineId: string, matrix: LevelMatrixInput): void {
  if (levelsDraft !== null && levelsDraft.routine.id === routineId) levelsDraft = { ...levelsDraft, pending: matrix };
}

export function releaseRoutineLevelsDraft(): void {
  levelsDraft = null;
}

/**
 * D-716, complément du 26/12/2026 (registre c5f9fc6df ; Hermann : « Planification ouverte depuis un programme : sa coche n'écrit rien,
 * elle valide dans le brouillon du programme, paliers compris. Seul « Enregistrer » du programme écrit tout, en une transaction. La
 * croix du programme abandonne tout. ») : modification d'une routine validée par la planification ouverte depuis l'écran d'un
 * programme, gardée dans le brouillon du programme jusqu'à « Enregistrer ». Rien n'est persisté ici.
 * - `isNew` : routine planifiée depuis le programme, créée à l'enregistrement (identifiant provisoire `routineId`) ;
 * - `draft` : brouillon de la planification (réécrit par le service à l'enregistrement) ; `routine` : la routine telle qu'elle sera,
 *   affichée dans l'écran du programme et reprise par la planification rouverte ;
 * - `levels` : paliers validés dans l'écran Paliers [; `cycleLevels` : paliers d'office d'une routine créée (programme en cycles, D-711) —
 *   remplacé le 26/12/2026 (D-719 : aucun palier par défaut)] ;
 * - `keptCollisions` : paires « Garder les deux » (lot 2b, B16), mémorisées à l'enregistrement.
 * [D-716 du 26/12 : coche de la planification enregistrant la routine et ses paliers, instantanés de la base rétablis par la croix —
 * remplacé.]
 */
export type ProgramRoutineChange = {
  readonly routineId: string;
  readonly isNew: boolean;
  /**
   * D-727 (29/12/2026) : `null` — routine inchangée, seuls ses paliers ont été validés (fenêtre Paliers ouverte depuis la carte de la
   * routine) ; elle n'est pas réécrite. Toujours présent pour une routine nouvelle.
   */
  readonly draft: RoutineDraft | null;
  readonly routine: Routine;
  readonly levels: LevelMatrixInput | null;
  readonly keptCollisions: readonly CollisionPair[];
};

/** Planification ouverte depuis l'écran du programme `programId` : sa coche rend la modification par `onValidate`. */
export type ProgramRoutineEditing = {
  readonly programId: string;
  /** Routine visée (`null` : nouvelle routine planifiée depuis le programme). */
  readonly routineId: string | null;
  /** Modification déjà validée dans le brouillon (planification rouverte). */
  readonly change: ProgramRoutineChange | null;
  readonly onValidate: (change: ProgramRoutineChange) => void;
};

let routineEditing: ProgramRoutineEditing | null = null;

export function requestProgramRoutineEdit(editing: ProgramRoutineEditing): void {
  routineEditing = editing;
}

/** Reprend (et retire) la demande déposée pour `routineId` (`null` : nouvelle routine) ; `null` sinon. */
export function takeProgramRoutineEdit(routineId: string | null): ProgramRoutineEditing | null {
  const found = routineEditing !== null && routineEditing.routineId === routineId ? routineEditing : null;
  if (found !== null) routineEditing = null;
  return found;
}

/** Paliers déjà validés dans le brouillon du programme, repris par la planification rouverte. */
export function seedPendingRoutineLevels(routine: Routine, isNew: boolean, matrix: LevelMatrixInput | null): void {
  levelsDraft = { routine, isNew, pending: matrix };
}

let pending: ProgramSheetRequest | null = null;

export function requestProgramSheet(request: ProgramSheetRequest): void {
  pending = request;
}

export function pendingProgramSheet<K extends ProgramSheetRequest["kind"]>(kind: K): Extract<ProgramSheetRequest, { kind: K }> | null {
  return pending !== null && pending.kind === kind ? (pending as Extract<ProgramSheetRequest, { kind: K }>) : null;
}

export function releaseProgramSheet(): void {
  pending = null;
}

/**
 * Lot 2 (D-635, B21) : « Modifier les dates » d'une routine sans séance dans la période — la planification de la routine s'ouvre
 * avec ses dates bornées par `period` ; `onSaved` la rattache (dans la modale) après l'enregistrement. Même patron que ci-dessus.
 */
export type BoundedRoutineEdit = {
  readonly routineId: string;
  readonly period: { readonly start: LocalDate; readonly end: LocalDate };
  /** D-716 (26/12/2026) : `routine`, la routine telle qu'elle sera, validée dans le brouillon du programme (rien n'est écrit). */
  readonly onSaved: (routine?: Routine) => void;
};

let boundedEdit: BoundedRoutineEdit | null = null;

export function requestBoundedRoutineEdit(request: BoundedRoutineEdit): void {
  boundedEdit = request;
}

export function pendingBoundedRoutineEdit(routineId: string | undefined): BoundedRoutineEdit | null {
  return boundedEdit !== null && boundedEdit.routineId === routineId ? boundedEdit : null;
}

export function releaseBoundedRoutineEdit(routineId: string): void {
  if (boundedEdit !== null && boundedEdit.routineId === routineId) boundedEdit = null;
}
