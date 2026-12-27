import type { EligibleParameter, LevelParameterKey } from "@/domain/planning/levelApplication";
import type { LocalDate } from "@/domain/planning/Routine";
import type { PlanningTracked, TrackedParameter } from "@/domain/planning/RoutineLevelRepository";
import { addTrackedParameter, cycleGroups, insertLevel, opensCycle, protectedLevelIds, rankInCycle, removeLevel, type LevelNature, type RoutineLevel } from "@/domain/planning/routineLevels";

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
  /** Paramètres de Planification suivis (« + Paramètre ») : lignes de la section « Planification ». */
  readonly planningTracked: PlanningTracked;
  /** D-719 : schéma de paliers répété à chaque cycle (programme en cycles) ; absent : règles du tableau inchangées. */
  readonly cycleSchema?: true;
};

/**
 * D-719 (registre ch. 07, 26/12/2026) : modes proposés pour les paliers suivants d'un cycle — « chaque palier suivant garde son critère
 * (N séances, temps passé) » ; le premier palier de chaque cycle démarre au début de la charge. Mode du schéma hors de ces deux choix
 * (paliers créés d'office, « Par phase ») : « Après N séances » proposé [interprétation : maquette PROG 14c, pastille « Séances »].
 */
export const CYCLE_SCHEMA_NATURES: readonly LevelNature[] = ["DURATION", "SESSIONS"];
export const cycleSchemaNature = (nature: LevelNature): LevelNature => (CYCLE_SCHEMA_NATURES.includes(nature) ? nature : "SESSIONS");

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
    planningTracked: planningTrackedOf(view.state.planningTracked, view.state.levels, view.pastIds),
    ...(editor.cycleSchema === true ? { cycleSchema: true as const } : {}),
  };
}

/**
 * D-719, recette du 27/12/2026 (test n°775, Hermann : « changer une valeur de paramètre ou de déclenchement sur P1 cycle 1 doit modifier P1
 * cycle 2 et suivant, l'inverse n'est pas vrai (changer P1 cycle 2 ne doit pas changer P1 cycle 1) ») : paliers que touche une modification
 * de `levelId` (Pn du cycle k) — Pn et les paliers à sa droite dans le cycle k (recette du 14/12/2026), et les mêmes paliers (Pn et
 * suivants) de chacun des cycles suivants ; jamais les cycles précédents. [Le cycle k seulement (« Modifier une valeur de P2 du Cycle 2 :
 * seul le Cycle 2 change ») — remplacé.]
 */
function followingCyclesScope(draft: LevelMatrixDraft, levelId: string): ReadonlySet<string> {
  const groups = cycleGroups(draft.levels);
  const from = groups.findIndex((group) => group.some((level) => level.id === levelId));
  if (from < 0) return new Set();
  const rank = groups[from]!.findIndex((level) => level.id === levelId);
  return new Set(groups.slice(from).flatMap((group) => group.slice(rank).map((level) => level.id)));
}

/**
 * D-719 (registre ch. 07, 26/12/2026) : « paramètres suivis et critères inchangés ; seules les valeurs peuvent évoluer d'un cycle à l'autre »
 * — un palier ajouté au schéma l'est dans chaque cycle, au même rang (après le palier de rang `afterLevelId`, ou en fin de schéma), copié du
 * palier qui le précède dans son cycle (valeurs, critère ; au moins 1, D-708). Un cycle entièrement franchi n'est pas modifié (D-709).
 */
export function addSchemaLevel(draft: LevelMatrixDraft, newId: () => string, afterLevelId: string | null): LevelMatrixDraft {
  const rank = afterLevelId === null ? null : rankInCycle(draft.levels, afterLevelId);
  const levels: RoutineLevel[] = [];
  const values = new Map(draft.values);
  const nature = cycleSchemaNature(draft.nature);
  for (const group of cycleGroups(draft.levels)) {
    levels.push(...group);
    if (group.every((level) => draft.pastIds.has(level.id))) continue;
    const at = rank === null ? group.length - 1 : Math.min(rank, group.length) - 1;
    const source = group[at]!;
    const opening = opensCycle(draft.levels, source.id);
    const level: RoutineLevel = {
      id: newId(),
      routineId: draft.routineId,
      position: 0,
      name: null,
      passValue: opening || source.passValue === null || source.passValue < 1 ? 1 : source.passValue,
      passUnit: opening ? (nature === "DURATION" ? "WEEK" : "SESSION") : source.passUnit,
      startPhaseId: source.startPhaseId ?? null,
      ...(source.repetition != null ? { repetition: source.repetition } : {}),
      ...(source.weekdays != null ? { weekdays: source.weekdays } : {}),
    };
    levels.splice(levels.length - group.length + at + 1, 0, level);
    values.set(level.id, new Map(draft.values.get(source.id) ?? new Map()));
  }
  return { ...draft, nature, levels: levels.map((level, index) => ({ ...level, position: index + 1 })), values };
}

/**
 * D-719 : un palier retiré du schéma l'est dans chaque cycle (même rang) ; le palier actif et les passés restent (règle existante, § 2.2).
 */
export function deleteSchemaLevel(draft: LevelMatrixDraft, levelId: string): LevelMatrixDraft {
  const rank = rankInCycle(draft.levels, levelId);
  if (rank === null) return draft;
  const removed = new Set(cycleGroups(draft.levels).flatMap((group) => (group[rank - 1] !== undefined && !draft.protectedIds.has(group[rank - 1]!.id) ? [group[rank - 1]!.id] : [])));
  const values = new Map(draft.values);
  for (const id of removed) values.delete(id);
  return { ...draft, levels: draft.levels.filter((level) => !removed.has(level.id)).map((level, index) => ({ ...level, position: index + 1 })), values };
}

/**
 * Hermann, 21/12/2026 (recette, point 4) : paramètres de Planification suivis — enregistrés, ou valeur propre d'un palier non passé
 * (paliers saisis avant ce choix : la ligne reste affichée tant qu'elle a un effet).
 */
export function planningTrackedOf(stored: PlanningTracked | undefined, levels: readonly RoutineLevel[], pastIds: ReadonlySet<string>): PlanningTracked {
  const upcoming = levels.filter((level) => !pastIds.has(level.id));
  const repetition = stored?.repetition === true || upcoming.some((level) => level.repetition != null);
  // Recette du 26/12/2026 (Hermann : « Si Répétition est sélectionné, "Grille des séances" est toujours sélectionné ») : Répétition
  // suivie → Grille des séances suivie, y compris pour un choix enregistré avant cette règle.
  return {
    repetition,
    weekdays: repetition || stored?.weekdays === true || upcoming.some((level) => level.weekdays != null && level.weekdays.length > 0),
  };
}

/**
 * Paramètres de Planification suivis (« + Paramètre », PROG 14b). Retiré : comme un paramètre retiré, il quitte les paliers — valeurs
 * propres des paliers non passés effacées (Réf. s'applique) ; paliers passés figés (D-709).
 */
export function setPlanningTracked(draft: LevelMatrixDraft, tracked: PlanningTracked): LevelMatrixDraft {
  const levels = draft.levels.map((level) => {
    if (draft.pastIds.has(level.id)) return level;
    let next = level;
    if (!tracked.repetition && next.repetition != null) next = { ...next, repetition: null };
    if (!tracked.weekdays && next.weekdays != null) next = { ...next, weekdays: null };
    return next;
  });
  return { ...draft, levels, planningTracked: tracked };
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

/**
 * Ajoute un palier après `afterLevelId` (`null` : en fin). Par phase (D-705) : `startPhaseId`, la phase où il commence (calculée par
 * l'écran : première phase disponible après le palier précédent).
 */
export function addLevel(draft: LevelMatrixDraft, id: string, afterLevelId: string | null, references: ReadonlyMap<string, unknown>, startPhaseId?: string | null): LevelMatrixDraft {
  const matrix = insertLevel(draft, { id, routineId: draft.routineId, afterLevelId, reference: references });
  const levels =
    draft.nature === "PHASE_TRANSITION"
      ? matrix.levels.map((level) => (level.id === id ? { ...level, passValue: null, passUnit: null, startPhaseId: startPhaseId ?? null } : level))
      : matrix.levels;
  return { ...draft, levels, values: matrix.values };
}

/**
 * D-719 (registre ch. 07, Hermann, 26/12/2026 : « des paliers ne sont créés que si on souhaite des paliers ») : programme en cycles, routine
 * sans palier — le premier palier ajouté crée le schéma, recopié à chaque cycle : un premier palier par charge de la routine, au début de
 * sa charge (0, D-708), valeurs de référence. Mode du schéma : séances ou durée.
 */
export function startCycleSchema(draft: LevelMatrixDraft, newId: () => string, loadPhaseIds: readonly string[], references: ReadonlyMap<string, unknown>): LevelMatrixDraft {
  let next: LevelMatrixDraft = { ...draft, nature: cycleSchemaNature(draft.nature) };
  let after: string | null = null;
  for (const phaseId of loadPhaseIds) {
    const id = newId();
    const added = addLevel(next, id, after, references);
    const passUnit: RoutineLevel["passUnit"] = added.nature === "DURATION" ? "WEEK" : "SESSION";
    next = { ...added, levels: added.levels.map((level) => (level.id === id ? { ...level, passValue: 0, passUnit, startPhaseId: phaseId } : level)) };
    after = id;
  }
  return { ...next, cycleSchema: true };
}

/**
 * Par phase (D-705) : phase de départ d'un palier ; sans effet sur un palier passé. Hermann, 18/12/2026 (roulette jusqu'à la dernière
 * phase) : les paliers suivants dont la phase ne vient plus après celle-ci perdent leur phase (« — », à choisir de nouveau).
 */
export function setLevelPhase(draft: LevelMatrixDraft, levelId: string, startPhaseId: string, routinePhaseIds: readonly string[]): LevelMatrixDraft {
  if (draft.pastIds.has(levelId)) return draft;
  const target = draft.levels.find((level) => level.id === levelId);
  if (target === undefined) return draft;
  const chosen = routinePhaseIds.indexOf(startPhaseId);
  return {
    ...draft,
    levels: draft.levels.map((level) => {
      if (level.id === levelId) return { ...level, startPhaseId };
      if (level.position < target.position || draft.pastIds.has(level.id) || level.startPhaseId == null) return level;
      const at = routinePhaseIds.indexOf(level.startPhaseId);
      return at >= 0 && at <= chosen ? { ...level, startPhaseId: null } : level;
    }),
  };
}

/**
 * Par phase (D-705) : un palier déjà commencé (passé ou actif) sans phase enregistrée prend la phase où il a commencé ; les paliers à
 * venir restent sans phase, à choisir par l'utilisateur (Hermann, 18/12/2026 : « aucune phase pré renseignée, l'utilisateur renseigne
 * un palier par phase lui-même »). [Phase attribuée d'office à chaque palier, dans l'ordre — remplacé.]
 */
export function withStartedLevelPhases(draft: LevelMatrixDraft, activatedPhase: (levelId: string) => string | undefined): LevelMatrixDraft {
  return {
    ...draft,
    levels: draft.levels.map((level) => {
      if (level.startPhaseId != null) return level;
      const started = draft.pastIds.has(level.id) || level.id === draft.activeId;
      return { ...level, startPhaseId: (started ? activatedPhase(level.id) : undefined) ?? null };
    }),
  };
}

/**
 * Hermann, 19/12/2026 (« ok pour A ») : un palier rattaché à une phase qui n'existe plus dans le programme (phase supprimée, même si une
 * autre a été créée à sa place) est traité comme un palier sans phase : « — », phase à choisir. Une phase encore dans le programme mais
 * hors de la routine (routine raccourcie) reste « Non atteint » (D-705). [Phase supprimée : « Non atteint » — remplacé.]
 */
export function withoutVanishedPhases(draft: LevelMatrixDraft, programPhaseIds: readonly string[]): LevelMatrixDraft {
  if (!draft.levels.some((level) => level.startPhaseId != null && !programPhaseIds.includes(level.startPhaseId))) return draft;
  return {
    ...draft,
    levels: draft.levels.map((level) => (level.startPhaseId != null && !programPhaseIds.includes(level.startPhaseId) ? { ...level, startPhaseId: null } : level)),
  };
}

/** Par phase : la coche reste grisée tant qu'un palier à venir n'a pas de phase (Hermann, 18/12/2026). */
export function missingLevelPhase(draft: LevelMatrixDraft, unreached: (level: RoutineLevel) => boolean = () => false): boolean {
  // Constat i (18/12/2026) : un palier non atteint (aucune phase ne lui reste) ne bloque pas l'enregistrement.
  return draft.nature === "PHASE_TRANSITION" && draft.levels.some((level) => level.startPhaseId == null && !draft.pastIds.has(level.id) && level.id !== draft.activeId && !unreached(level));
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
  // Recette du 14/12/2026 (Hermann) : « lorsqu'on change une valeur, toutes les valeurs à sa droite changent ». D-719, recette du 27/12/2026
  // (test n°775) : dans le schéma des cycles, à droite dans le même cycle et aux mêmes paliers des cycles suivants (`followingCyclesScope`).
  // [À droite dans le même cycle seulement — remplacé.]
  const values = new Map(draft.values);
  const scope = draft.cycleSchema === true ? followingCyclesScope(draft, levelId) : null;
  for (const level of draft.levels) {
    if (level.position < position || draft.pastIds.has(level.id) || (scope !== null && !scope.has(level.id))) continue;
    values.set(level.id, new Map(values.get(level.id) ?? new Map()).set(parameterId, value));
  }
  return { ...draft, values };
}

/**
 * D-713 : répétition ou jours propres d'un palier, et des paliers suivants (règle du tableau, recette du 14/12/2026 : « lorsqu'on change
 * une valeur, toutes les valeurs à sa droite changent ») ; sans effet sur un palier passé (D-709).
 */
export function setLevelPlanning(draft: LevelMatrixDraft, levelId: string, patch: Pick<RoutineLevel, "repetition"> | Pick<RoutineLevel, "weekdays">): LevelMatrixDraft {
  if (draft.pastIds.has(levelId)) return draft;
  const position = draft.levels.find((level) => level.id === levelId)?.position;
  if (position === undefined) return draft;
  // D-719 : schéma des cycles — même règle que les valeurs (recette du 27/12/2026, test n°775 : cycles suivants compris). [À droite dans
  // le même cycle seulement — remplacé.]
  const scope = draft.cycleSchema === true ? followingCyclesScope(draft, levelId) : null;
  return { ...draft, levels: draft.levels.map((level) => (level.position < position || draft.pastIds.has(level.id) || (scope !== null && !scope.has(level.id)) ? level : { ...level, ...patch })) };
}

/** Valeur de passage d'un palier ; sans effet sur un palier passé. */
export function setPassValue(draft: LevelMatrixDraft, levelId: string, passValue: number, passUnit: RoutineLevel["passUnit"]): LevelMatrixDraft {
  if (draft.pastIds.has(levelId)) return draft;
  if (draft.cycleSchema === true) {
    // D-719 : « critères inchangés » d'un cycle à l'autre — le critère d'un rang vaut pour ce rang dans chaque cycle (paliers passés et actif
    // figés, D-709). D-719 corrigé (Hermann, 26/12/2026) : premier palier d'un cycle réglable comme les autres (0 par défaut, D-708).
    // [Premier palier d'un cycle : début de charge, non modifiable — remplacé.]
    // Hermann, 26/12/2026 : « Elle doit être reportée au même palier de tous les cycles qui suivent, pas de tous les cycles. » [Reportée au
    // même palier de tous les cycles — remplacé.]
    const rank = rankInCycle(draft.levels, levelId);
    if (rank === null) return draft;
    const groups = cycleGroups(draft.levels);
    const from = groups.findIndex((group) => group.some((level) => level.id === levelId));
    const ids = new Set(groups.slice(Math.max(0, from)).flatMap((group) => (group[rank - 1] !== undefined && !draft.protectedIds.has(group[rank - 1]!.id) ? [group[rank - 1]!.id] : [])));
    return { ...draft, levels: draft.levels.map((level) => (ids.has(level.id) ? { ...level, passValue, passUnit } : level)) };
  }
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
  return { levels: draft.levels, parameters: draft.parameters, values: draft.values, nature: draft.nature, planningTracked: draft.planningTracked };
}
