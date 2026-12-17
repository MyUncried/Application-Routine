import type { EligibleParameter, LevelParameterKey } from "@/domain/planning/levelApplication";
import type { LocalDate } from "@/domain/planning/Routine";
import type { TrackedParameter } from "@/domain/planning/RoutineLevelRepository";
import { addTrackedParameter, insertLevel, protectedLevelIds, removeLevel, type LevelNature, type RoutineLevel } from "@/domain/planning/routineLevels";

import type { LevelMatrixInput, RoutineLevelEditor } from "./RoutineLevelService";

/**
 * Brouillon de la matrice des paliers (lot 5, étape 5C ; plan détaillé § 4, réconciliation § 2.2, § 2.4) : modifié dans la feuille,
 * enregistré à la coche (`saveMatrix`). Opérations :
 * - premier palier = référence ; nouveau palier = copie du précédent ; ajout en fin ou insertion après un palier ;
 * - le palier actif et les passés ne se suppriment pas ; les valeurs des paliers passés et la référence ne se modifient pas ;
 * - paramètre suivi ajouté : « — » aux paliers passés, référence à l'actif et aux suivants (Q5-5) ; retiré : il quitte tous les paliers.
 */
export type LevelMatrixDraft = {
  readonly routineId: string;
  readonly levels: readonly RoutineLevel[];
  readonly parameters: readonly TrackedParameter[];
  readonly values: ReadonlyMap<string, ReadonlyMap<string, unknown>>;
  readonly nature: LevelNature;
  /** Paliers activés (actif et passés) : non supprimables. */
  readonly protectedIds: ReadonlySet<string>;
  /** Paliers passés : valeurs en lecture seule, grisés. */
  readonly pastIds: ReadonlySet<string>;
  readonly activeId: string | null;
};

export type TrackedChoice = { readonly sessionId: string; readonly elementId: string; readonly parameterKey: LevelParameterKey };

export const trackedKey = (choice: Pick<TrackedChoice, "sessionId" | "elementId" | "parameterKey">) => `${choice.sessionId}|${choice.elementId}|${choice.parameterKey}`;

export function draftOf(editor: RoutineLevelEditor, today: LocalDate): LevelMatrixDraft {
  const view = editor.view;
  return {
    routineId: editor.routineId,
    levels: [...view.state.levels].sort((a, b) => a.position - b.position),
    parameters: view.state.parameters,
    values: view.state.values,
    nature: view.nature,
    protectedIds: protectedLevelIds(view.state.passages, view.derivation.passages, today),
    pastIds: view.pastIds,
    activeId: view.activeLevel?.id ?? null,
  };
}

/** Valeur de référence actuelle de chaque paramètre suivi (séance de référence). */
export function referenceValues(editor: RoutineLevelEditor, parameters: readonly TrackedParameter[]): Map<string, unknown> {
  const references = new Map<string, unknown>();
  for (const parameter of parameters) {
    const eligible = findEligible(editor, parameter);
    if (eligible !== undefined) references.set(parameter.id, eligible.reference);
  }
  return references;
}

export function findEligible(editor: RoutineLevelEditor, parameter: Pick<TrackedParameter, "sessionId" | "elementId" | "parameterKey">): EligibleParameter | undefined {
  return editor.sessions
    .find((session) => session.sessionId === parameter.sessionId)
    ?.parameters.find((eligible) => eligible.elementId === parameter.elementId && eligible.parameterKey === parameter.parameterKey);
}

/** Ajoute un palier après `afterLevelId` (`null` : en fin). */
export function addLevel(draft: LevelMatrixDraft, id: string, afterLevelId: string | null, references: ReadonlyMap<string, unknown>): LevelMatrixDraft {
  const matrix = insertLevel(draft, { id, routineId: draft.routineId, afterLevelId, reference: references });
  // D-705, Par phase : un nouveau palier dure une phase par défaut (le nombre de phases du précédent n'est pas copié).
  const levels = draft.nature === "PHASE_TRANSITION" ? matrix.levels.map((level) => (level.id === id && level.passUnit === null ? { ...level, passValue: null } : level)) : matrix.levels;
  return { ...draft, levels, values: matrix.values };
}

/** Supprime un palier (refusé pour l'actif et les passés : `LevelMatrixError`). */
export function deleteLevel(draft: LevelMatrixDraft, levelId: string): LevelMatrixDraft {
  const matrix = removeLevel(draft, levelId, draft.protectedIds);
  return { ...draft, levels: matrix.levels, values: matrix.values };
}

/** Modifie une valeur, et celle des paliers suivants ; sans effet sur un palier passé (lecture seule). */
export function setLevelValue(draft: LevelMatrixDraft, levelId: string, parameterId: string, value: unknown): LevelMatrixDraft {
  if (draft.pastIds.has(levelId)) return draft;
  const position = draft.levels.find((level) => level.id === levelId)?.position;
  if (position === undefined) return draft;
  // Recette du 14/12/2026 (Hermann) : « lorsqu'on change une valeur, toutes les valeurs à sa droite changent ».
  const values = new Map(draft.values);
  for (const level of draft.levels) {
    if (level.position < position || draft.pastIds.has(level.id)) continue;
    values.set(level.id, new Map(values.get(level.id) ?? new Map()).set(parameterId, value));
  }
  return { ...draft, values };
}

/** Valeur de passage d'un palier ; sans effet sur un palier passé. */
export function setPassValue(draft: LevelMatrixDraft, levelId: string, passValue: number, passUnit: RoutineLevel["passUnit"]): LevelMatrixDraft {
  if (draft.pastIds.has(levelId)) return draft;
  return { ...draft, levels: draft.levels.map((level) => (level.id === levelId ? { ...level, passValue, passUnit } : level)) };
}

export function setNature(draft: LevelMatrixDraft, nature: LevelNature): LevelMatrixDraft {
  return { ...draft, nature };
}

/** Applique la sélection de « Paramètres suivis » (PROG 14b). */
export function setTracked(
  draft: LevelMatrixDraft,
  selection: readonly TrackedChoice[],
  input: { readonly newId: () => string; readonly today: LocalDate; readonly reference: (choice: TrackedChoice) => unknown },
): LevelMatrixDraft {
  const wanted = new Set(selection.map(trackedKey));
  const kept = draft.parameters.filter((parameter) => wanted.has(trackedKey(parameter as TrackedChoice)));
  const keptIds = new Set(kept.map((parameter) => parameter.id));
  const values = new Map<string, ReadonlyMap<string, unknown>>();
  for (const [levelId, row] of draft.values) values.set(levelId, new Map([...row].filter(([parameterId]) => keptIds.has(parameterId))));
  let next: LevelMatrixDraft = { ...draft, parameters: kept, values };
  const existing = new Set(kept.map((parameter) => trackedKey(parameter as TrackedChoice)));
  let position = Math.max(0, ...kept.map((parameter) => parameter.position));
  for (const choice of selection) {
    if (existing.has(trackedKey(choice))) continue;
    const reference = input.reference(choice);
    const parameter: TrackedParameter = {
      id: input.newId(),
      routineId: draft.routineId,
      sessionId: choice.sessionId,
      elementId: choice.elementId,
      parameterKey: choice.parameterKey,
      addedOn: input.today,
      lastReference: reference ?? null,
      position: (position += 1),
    };
    const matrix = addTrackedParameter(next, parameter.id, reference, draft.pastIds);
    next = { ...next, parameters: [...next.parameters, parameter], values: matrix.values };
  }
  return next;
}

export function matrixInput(draft: LevelMatrixDraft): LevelMatrixInput {
  return { levels: draft.levels, parameters: draft.parameters, values: draft.values, nature: draft.nature };
}
