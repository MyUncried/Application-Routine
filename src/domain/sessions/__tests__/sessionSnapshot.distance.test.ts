import { describe, expect, it } from "@jest/globals";

import type { ExecutionParameters } from "@/domain/activities/ExecutionParameters";
import { uniformParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { compileExecutablePlan } from "@/domain/execution/plan";
import type { Activity } from "@/domain/sessions/Session";
import type { StructuredSession } from "@/domain/sessions/SessionRepository";
import { createExecutionSnapshot, createSessionSnapshot, readSessionSnapshot } from "@/domain/sessions/sessionSnapshot";

/**
 * Lot 1 Distance / GPS : instantané d'une séance avec un exercice libre en Distance — paramètres v6 figés, unités du Profil figées au
 * lancement (D-657) ; exécution autorisée telle quelle, étape manuelle (« Suivant »), objectif « 400 m » (réponse 6 de Hermann).
 */

const M = 1_000_000;
const parameters: ExecutionParameters = { ...uniformParameters({ mode: "DISTANCE", count: 3, target: 400 * M, pauseSeconds: 45 }), distance: { unit: "m", measurement: "GPS" } };
const activity: Activity = {
  id: "run",
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  position: 0,
  name: "Course",
  executionParameters: parameters,
  postActivityRecoverySeconds: 30,
  instruction: null,
  bodyZoneIds: [],
  sideMode: "UNILATERAL",
  categoryId: null,
  sourceMovementId: "mv-run",
  media: [],
};
const session: StructuredSession = {
  id: "s",
  ownerId: "u",
  name: "Course",
  color: "#9AA4B2" as StructuredSession["color"],
  labelId: null,
  status: "ACTIVE",
  initialCountdownSeconds: 0,
  finalPhaseSeconds: 0,
  origin: null,
  createdAt: "2026-12-07T00:00:00.000Z",
  updatedAt: "2026-12-07T00:00:00.000Z",
  structure: { elements: [{ kind: "EXERCISE", exercise: activity }], stopPoints: [] },
};

describe("instantané et plan d'une séance en Distance", () => {
  it("unités figées au lancement ; absentes si le Profil ne les donne pas (instantané antérieur lisible)", () => {
    const snapshot = createSessionSnapshot(session, "IMPERIAL");
    expect(snapshot.distanceUnitSystem).toBe("IMPERIAL");
    expect(createSessionSnapshot(session).distanceUnitSystem).toBeUndefined();
    expect(readSessionSnapshot(JSON.parse(JSON.stringify(createExecutionSnapshot(session, "METRIC")))).distanceUnitSystem).toBe("METRIC");
  });

  it("paramètres v6 figés ; étapes de travail manuelles (« Suivant »), objectif en micromètres et unité de l'exercice", () => {
    const stored = createExecutionSnapshot(session, "METRIC");
    const plan = compileExecutablePlan(JSON.parse(JSON.stringify(stored)));
    const leaves = Object.values(plan.leaves ?? {}) as { kind: string; mode?: string; end?: string; target?: unknown; distanceUnit?: string }[];
    const work = (leaves.length > 0 ? leaves : collect(plan)).filter((leaf) => leaf.kind === "ACTIVITY");
    expect(work).toHaveLength(3);
    for (const leaf of work) {
      expect(leaf).toEqual(expect.objectContaining({ mode: "DISTANCE", end: "MANUAL", target: { kind: "NUMBER", value: 400 * M }, distanceUnit: "m" }));
    }
  });
});

/** Feuilles du plan, quelle que soit sa forme (arbre de groupes). */
function collect(node: unknown): { kind: string }[] {
  if (Array.isArray(node)) return node.flatMap(collect);
  if (typeof node !== "object" || node === null) return [];
  const value = node as Record<string, unknown>;
  if (value.type === "LEAF" && typeof value.leaf === "object") return [value.leaf as { kind: string }];
  return Object.values(value).flatMap(collect);
}
