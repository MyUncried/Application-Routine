import type { EngineState, ExecutionStatus } from "@/domain/execution/kernel";
import { leafStepRef, leafTarget } from "@/domain/execution/kernel";
import type { ExecutionMode } from "@/domain/activities/ExecutionParameters";

import type { DistanceObjective } from "./distanceUnits";
import type { RecetteConfig } from "./recetteConfig";

/**
 * Spike Distance / GPS (Issue #465, delta R1 F2) — routage pur : rôle effectif de l'étape courante, fenêtre de travail et
 * besoin de suivi. Lit l'état du moteur ; ne décide d'aucune règle sportive.
 */
export const FORMAT_PILOTS: ReadonlySet<string> = new Set(["FOR_TIME", "EMOM", "AMRAP", "DEATH_BY"]);

export type EffectiveRole =
  | { readonly kind: "NONE" }
  | { readonly kind: "TARGET"; readonly objective: DistanceObjective }
  | { readonly kind: "COMPLEMENTARY"; readonly objective: DistanceObjective | null; readonly downgradedFrom?: "TIMED" | "FORMAT" }
  | { readonly kind: "FAILURE_DECLARED" };

const NONE: EffectiveRole = { kind: "NONE" };

export function inFormat(state: Pick<EngineState, "frames">): boolean {
  return state.frames.some((frame) => FORMAT_PILOTS.has(frame.spec.pilot));
}

/** Exécution de la séance de recette, GPS activé. */
export function isRecetteExecution(config: RecetteConfig, sessionId: string): boolean {
  return config.enabled && config.sessionId !== null && config.sessionId === sessionId;
}

/**
 * Rôle effectif de l'étape : seulement une Série (`ACTIVITY`) d'un exercice configuré de la séance de recette. Un rôle `TARGET`
 * sur une étape chronométrée ou dans un Format est rétrogradé en mesure complémentaire (auto-NEXT dans les Formats : hors preuve
 * du spike) — aucune commande dans ces cas.
 */
export function stepRole(config: RecetteConfig, sessionId: string, state: EngineState): EffectiveRole {
  if (!isRecetteExecution(config, sessionId)) return NONE;
  const leaf = state.leaf;
  if (leaf === null || leaf.spec.kind !== "ACTIVITY" || leaf.spec.exerciseId === undefined) return NONE;
  const role = config.roles[leaf.spec.exerciseId];
  if (role === undefined) return NONE;
  if (role.kind !== "TARGET") return role;
  if (leaf.spec.end !== "MANUAL") return { kind: "COMPLEMENTARY", objective: role.objective, downgradedFrom: "TIMED" };
  if (inFormat(state)) return { kind: "COMPLEMENTARY", objective: role.objective, downgradedFrom: "FORMAT" };
  return role;
}

/** Suivi GPS nécessaire : exécution de recette en cours (repos compris, pour garder l'application active écran verrouillé). */
export function trackingNeeded(config: RecetteConfig, sessionId: string, status: ExecutionStatus): boolean {
  return isRecetteExecution(config, sessionId) && status === "RUNNING";
}

/** Étape mesurable et identité de sa fenêtre de travail ouverte, ou `null` (hors travail, Pause, fin). */
export function workWindow(config: RecetteConfig, sessionId: string, state: EngineState): { readonly target: string; readonly startMs: number; readonly role: Exclude<EffectiveRole, { kind: "NONE" }> } | null {
  if (state.status !== "RUNNING" || state.leaf === null) return null;
  const role = stepRole(config, sessionId, state);
  if (role.kind === "NONE") return null;
  const ref = leafStepRef(state);
  const startMs = ref?.anchorMs ?? Math.max(state.leaf.openedAtMs, state.evaluatedAtMs ?? state.leaf.openedAtMs);
  return { target: leafTarget(state.leaf), startMs, role };
}

/** Contrôle du diagnostic : `TARGET` refusé pour un exercice en Durée ou porté par un Format. */
export function targetAllowed(mode: ExecutionMode | null, carriedByFormat: boolean): boolean {
  return mode !== "DURATION" && !carriedByFormat;
}
