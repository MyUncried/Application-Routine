import type { LocalDate, Routine } from "@/domain/planning/Routine";
import type { LevelMatrixInput } from "./RoutineLevelService";
import type { MilestoneCalendar } from "@/domain/planning/routineMilestones";
import type { CalendarVersion, PhaseSetting } from "@/domain/programs/ProgramStructure";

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
  readonly onSaved: () => void;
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
