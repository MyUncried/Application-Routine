/**
 * Lot « Format objet », étape 1 — constructeurs, validité, durée, réédition et rôles dans le modèle cible (D-618 à D-624).
 *
 * Chaque règle déjà validée est réutilisée sur la forme actuelle du Format (abaissement exact, `formatObjectConversion.ts`) ; le
 * modèle cible ajoute ses propres contrôles (`composedViolations` : Format vide, en circuit alterné, option, réglages, Point
 * d'arrêt intérieur) et refuse un Format sans équivalent avant l'étape moteur (`ENGINE_UPDATE_REQUIRED`). [Validité : remplacé le
 * 02/12/2026 (étape 3, moteur) — un Format sans équivalent dans l'ancien modèle (dans un circuit groupé) est joué par le moteur et
 * contrôlé comme sa forme abaissée ; le refus `ENGINE_UPDATE_REQUIRED` ne reste que dans les opérations de composition et la garde de
 * retrait, qui reposent sur les opérations de l'ancien modèle (étape 4, écrans).]
 *
 * Fonctions pures.
 */

import { memberRemovalBlock, setMemberRole, type MemberRemovalBlock } from "./circuitRoles";
import { configurationValidity, type ConfigurationReason, type ValidityExercise } from "./configurationValidity";
import { buildModelElements, appendModelToDraft, type FormatModelKey, type ModelAnswers, type ModelMovement } from "./formatModels";
import { composedViolations, type ComposedElement, type ComposedStructure, type ComposedViolationCode } from "./formatObject";
import { formatToLegacy, isExerciseBornFormat, legacyToFormatStructure, type ConvertibleExercise } from "./formatObjectConversion";
import { composedEngineRegistry } from "./composedExpansion";
import { composedDraftOf, findComposedFormat, legacyDraftOf, locateComposed, type ComposedDraft } from "./formatObjectLayout";
import { modelStateOfCircuit, applyModelReedit, type ModelReeditState } from "./formatReedit";
import type { CircuitRole } from "./formats";
import type { SessionDraftExercise } from "./SessionDraft";
import { computeStructureDuration, mapStructure, structureCircuits, type StructureStopPointLocation } from "./structure";
import type { ActivityDurationFacts } from "./calculations";
import type { SessionDurationResult } from "@/domain/activities/executionCalculations";

// ---------------------------------------------------------------------------
// Constructeurs (questionnaires de la fenêtre Formats)
// ---------------------------------------------------------------------------

/**
 * Éléments produits par un modèle dans le modèle cible : ceux de `buildModelElements`, reconnus par les règles de la migration
 * (`legacyToFormatStructure`) — For time tour par tour seulement (l'ancien « À la suite » : un seul Format For time à un tour,
 * séries totalisées, D-626 (4) ; [circuit groupé de For time à un mouvement, Q1 — remplacé le 02/12/2026]) ; EMOM « En alternance » → Format « À la suite », ancien « À la suite » → circuit groupé de Formats à un mouvement
 * (Q2) ; Death by alterné → « À la suite » (Q3), « dans chaque intervalle » → `SHARED_INTERVAL`. AMRAP (D-619) : plus de blocs —
 * un bloc donne un Format seul (le repos entre blocs, sans objet, n'est pas repris), N blocs un circuit groupé de N tours contenant
 * l'AMRAP, récupération du circuit = repos entre blocs. Tabata, 30/30, HIIT, Renforcement, Superset, Progression, À l'échec :
 * inchangés (préconfigurations standards).
 */
export function buildComposedModelElements(
  key: FormatModelKey,
  answers: ModelAnswers,
  movements: readonly ModelMovement[],
  newId: () => string,
): readonly ComposedElement<SessionDraftExercise>[] {
  const normalized = key === "AMRAP" && (answers.blockCount ?? 1) <= 1 ? { ...answers, restBetweenBlocksSeconds: 0 } : answers;
  return legacyToFormatStructure({ elements: buildModelElements(key, normalized, movements, newId), stopPoints: [] }).elements;
}

/** « Enregistrer dans la séance » dans le modèle cible : `appendModelToDraft` sur les formes abaissées ; `null` sans équivalent. */
export function appendComposedModelToDraft(draft: ComposedDraft, built: readonly ComposedElement<SessionDraftExercise>[], newContainerId: () => string): ComposedDraft | null {
  const lowered = legacyDraftOf(draft);
  const elements = formatToLegacy({ elements: built, stopPoints: [] });
  if (lowered.status !== "LOWERED" || elements.status !== "LOWERED") return null;
  return composedDraftOf(appendModelToDraft(lowered.draft, elements.structure.elements, newContainerId), newContainerId);
}

// ---------------------------------------------------------------------------
// Validité de configuration et durée
// ---------------------------------------------------------------------------

export type ComposedConfigurationReason = ConfigurationReason | ComposedViolationCode | "ENGINE_UPDATE_REQUIRED";

export type ComposedConfigurationIssue = { readonly elementId: string | null; readonly reason: ComposedConfigurationReason };

export type ComposedConfigurationValidity = { readonly status: "valid" } | { readonly status: "invalid"; readonly issues: readonly ComposedConfigurationIssue[] };

/**
 * Validité dans le modèle cible : règles existantes (`configurationValidity`) sur la forme abaissée — un Format y porte l'identité
 * de son circuit porteur, ou de son exercice pour un Format à un mouvement —, plus les règles du conteneur (`composedViolations`).
 * Un Format sans équivalent avant l'étape moteur est invalide (`ENGINE_UPDATE_REQUIRED`, « disponible après la mise à jour du
 * moteur »). [Remplacé le 02/12/2026 (étape 3) : le moteur joue un tel Format ; la structure est contrôlée sur le registre de ses
 * formes abaissées (`composedEngineRegistry` : chaque Format comme sa forme, chaque circuit avec ses exercices).]
 */
export function composedConfigurationValidity<E extends ValidityExercise & ConvertibleExercise>(structure: ComposedStructure<E, StructureStopPointLocation>): ComposedConfigurationValidity {
  const issues: ComposedConfigurationIssue[] = composedViolations(structure).map((violation) => ({ elementId: violation.elementId, reason: violation.code }));
  const lowered = formatToLegacy(structure);
  const legacy = configurationValidity(lowered.status === "LOWERED" ? lowered.structure : composedEngineRegistry(structure));
  if (legacy.status === "invalid") issues.push(...legacy.issues);
  return issues.length === 0 ? { status: "valid" } : { status: "invalid", issues };
}

/** Durée typée de la composition (exact, ≈, ≥) par les contributions existantes ; `null` pour un Format sans équivalent. */
export function computeComposedStructureDuration<E extends ActivityDurationFacts & ConvertibleExercise>(structure: ComposedStructure<E, StructureStopPointLocation>): SessionDurationResult | null {
  const lowered = formatToLegacy(structure);
  return lowered.status === "LOWERED" ? computeStructureDuration(lowered.structure) : null;
}

// ---------------------------------------------------------------------------
// Rôles (buy-in, tour, buy-out) et derniers membres de la boucle
// ---------------------------------------------------------------------------

/** Garde de retrait d'un membre de Format (dernier Tour, dernier en Répétitions du For time ou de la boucle AMRAP). */
export function composedMemberRemovalBlock(draft: ComposedDraft, exerciseId: string): MemberRemovalBlock | "ENGINE_UPDATE_REQUIRED" | null {
  const lowered = legacyDraftOf(draft);
  if (lowered.status !== "LOWERED") return "ENGINE_UPDATE_REQUIRED";
  return memberRemovalBlock(lowered.draft, lowered.draft.structure, exerciseId);
}

/** Changement de Rôle d'un membre de Format (`setMemberRole`) ; brouillon inchangé si le Rôle n'est pas admis. */
export function setComposedMemberRole(draft: ComposedDraft, exerciseId: string, role: CircuitRole, newContainerId: () => string): ComposedDraft {
  const lowered = legacyDraftOf(draft);
  if (lowered.status !== "LOWERED") return draft;
  const next = setMemberRole(lowered.draft, exerciseId, role);
  return next === lowered.draft ? draft : composedDraftOf(next, newContainerId);
}

// ---------------------------------------------------------------------------
// Réédition (« Modifier le format »)
// ---------------------------------------------------------------------------

/** Circuit abaissé qui porte le Format (même identité, ou circuit de l'AMRAP à blocs). */
function carrierIdOf(draft: ComposedDraft, formatId: string): string | null {
  const location = locateComposed(draft.structure, { kind: "FORMAT", id: formatId });
  const format = findComposedFormat(draft.structure, formatId);
  if (location === null || format === undefined || isExerciseBornFormat(format)) return null;
  if (location.container.kind === "CIRCUIT" && format.format.key === "AMRAP") return location.container.id;
  return formatId;
}

/**
 * Questionnaire et récapitulatif d'un Format issu d'un circuit (`modelStateOfCircuit` sur son circuit porteur abaissé) ; `null` pour
 * un Format à un mouvement issu d'un exercice (réédité par la feuille de l'exercice, comme aujourd'hui) ou sans équivalent.
 */
export function composedModelStateOfFormat(draft: ComposedDraft, formatId: string): ModelReeditState | null {
  const carrierId = carrierIdOf(draft, formatId);
  const format = findComposedFormat(draft.structure, formatId);
  const lowered = legacyDraftOf(draft);
  if (carrierId === null || format === undefined || lowered.status !== "LOWERED") return null;
  const byId = new Map(lowered.draft.exercises.map((exercise) => [exercise.id, exercise]));
  const layout = lowered.draft.structure;
  if (layout === undefined) return null;
  const circuit = structureCircuits(mapStructure(layout, (id) => byId.get(id)!)).find((item) => item.id === carrierId);
  return circuit === undefined ? null : modelStateOfCircuit(format.originModel ?? format.format.key, circuit);
}

/** Réédition appliquée (`applyModelReedit` sur le circuit porteur abaissé) ; brouillon inchangé hors de ce cas. */
export function applyComposedModelReedit(draft: ComposedDraft, formatId: string, opened: ModelReeditState, edited: ModelReeditState, newId: () => string): ComposedDraft {
  const carrierId = carrierIdOf(draft, formatId);
  const lowered = legacyDraftOf(draft);
  if (carrierId === null || lowered.status !== "LOWERED") return draft;
  return composedDraftOf(applyModelReedit(lowered.draft, carrierId, opened, edited, newId), newId);
}
