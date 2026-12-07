import { describe, expect, it } from "@jest/globals";

import { durationParameters, repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { expandComposedStructure } from "@/domain/sessions/composedExpansion";
import { expandStructure, type PlanStep } from "@/domain/sessions/planExpansion";
import { createExecutionSnapshot, createSessionSnapshot, isSessionSnapshotV2 } from "@/domain/sessions/sessionSnapshot";
import type { SessionStructure, StructureCircuit } from "@/domain/sessions/structure";
import type { Activity } from "@/domain/sessions/Session";

import { compileExecutablePlan } from "../plan";
import { exerciseActivity, structuredSession } from "../testing/simulation";

/**
 * Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») — moteur : une étape `RECOVERY` (`…/block-recovery`)
 * après le bloc entier d'un format — après son dernier tour, sa dernière série, son dernier segment et leurs repos internes —, une fois
 * par passage du bloc ; chemin v1 (`expandStructure`) et v2 (`expandComposedStructure`) ; hors de la portée For time.
 */

const free = (id: string, recovery: number | null = null): Activity => exerciseActivity(id, durationParameters(20, 1, 0), { postActivityRecoverySeconds: recovery });

const tabata = (extra: Partial<StructureCircuit<Activity>> = {}): StructureCircuit<Activity> => ({
  id: "tabata",
  repeatCount: 3,
  nature: "TOURS",
  originModel: "TABATA",
  exercises: [free("a"), free("b", 10)],
  ...extra,
});

const isBlock = (step: PlanStep) => step.kind === "RECOVERY" && step.stepId.endsWith("/block-recovery");

/** Étapes v1 (instantané v1) et v2 (instantané d'exécution, structure à Formats). */
function stepsOf(structure: SessionStructure<Activity>): { readonly v1: readonly PlanStep[]; readonly v2: readonly PlanStep[] } {
  const session = structuredSession(structure, { finalPhaseSeconds: 5 });
  const v1 = expandStructure({ structure: createSessionSnapshot(session).structure, finalPhaseSeconds: 5 });
  const snapshot = createExecutionSnapshot(session);
  expect(isSessionSnapshotV2(snapshot)).toBe(true);
  const v2 = isSessionSnapshotV2(snapshot) ? expandComposedStructure({ structure: snapshot.structure, finalPhaseSeconds: 5 }) : [];
  return { v1, v2 };
}

describe("Récupération entre les blocs (07/12/2026) — moteur", () => {
  it("absente : aucune étape (déroulé inchangé)", () => {
    const { v1, v2 } = stepsOf({ elements: [{ kind: "CIRCUIT", circuit: tabata() }, { kind: "EXERCISE", exercise: free("after") }], stopPoints: [] });
    expect(v1.some(isBlock)).toBe(false);
    expect(v2.some(isBlock)).toBe(false);
  });

  it("circuit d'un modèle (Tabata × 3) : une seule étape, après le dernier tour et la Récupération de son dernier exercice, avant l'élément suivant", () => {
    const { v1, v2 } = stepsOf({ elements: [{ kind: "CIRCUIT", circuit: tabata({ blockRecoverySeconds: 45 }) }, { kind: "EXERCISE", exercise: free("after") }], stopPoints: [] });
    for (const steps of [v1, v2]) {
      const blocks = steps.filter(isBlock);
      expect(blocks).toHaveLength(1);
      expect(blocks[0]).toMatchObject({ kind: "RECOVERY", seconds: 45, exerciseId: "tabata", context: { circuit: null, formattedElementId: null } });
      const at = steps.indexOf(blocks[0]!);
      expect(steps[at - 1]).toMatchObject({ kind: "RECOVERY", exerciseId: "b", seconds: 10 });
      expect(steps[at - 1]!.stepId).toContain("#3");
      expect(steps[at + 1]).toMatchObject({ kind: "SERIES", exerciseId: "after" });
    }
  });

  it("dans un Cycle × 2 : jouée à chaque répétition", () => {
    const { v1, v2 } = stepsOf({ elements: [{ kind: "CYCLE", cycle: { id: "y", repeatCount: 2, members: [{ kind: "CIRCUIT", circuit: tabata({ blockRecoverySeconds: 30 }) }] } }], stopPoints: [] });
    for (const steps of [v1, v2]) {
      const blocks = steps.filter(isBlock);
      expect(blocks.map((step) => step.stepId)).toEqual(["session/cycle:y#1/circuit:tabata/block-recovery", "session/cycle:y#2/circuit:tabata/block-recovery"]);
      expect(blocks.map((step) => (step.kind === "RECOVERY" ? step.context.cycle?.repetition : null))).toEqual([1, 2]);
    }
  });

  it("circuit porteur AMRAP de 2 blocs : après le repos entre les blocs et le dernier segment, une fois", () => {
    const circuit: StructureCircuit<Activity> = {
      id: "amrap",
      repeatCount: 2,
      nature: "TOURS",
      format: { key: "AMRAP", settings: { blockSeconds: 300, restBetweenBlocksSeconds: 60 } },
      exercises: [exerciseActivity("m", repetitionParameters(10, 1, 0), { format: { key: "AMRAP", settings: { incrementPerRound: 0 } } })],
      blockRecoverySeconds: 90,
    };
    const { v1, v2 } = stepsOf({ elements: [{ kind: "CIRCUIT", circuit }], stopPoints: [] });
    for (const steps of [v1, v2]) {
      const content = steps.filter((step) => step.kind !== "FINAL_PHASE" && step.kind !== "COUNTDOWN");
      expect(content.map((step) => step.kind)).toEqual(["PROGRESSIVE_SEGMENT", "RECOVERY", "PROGRESSIVE_SEGMENT", "RECOVERY"]);
      expect(content[1]).toMatchObject({ seconds: 60 });
      expect(content[3]).toMatchObject({ seconds: 90 });
      expect(isBlock(content[3]!)).toBe(true);
    }
  });

  it("format de modèle dans un circuit groupé (D-631, × 2) : après la carte entière, à chaque passage", () => {
    const circuit: StructureCircuit<Activity> = {
      id: "outer",
      repeatCount: 2,
      nature: "TOURS",
      exercises: [free("a"), free("free")],
      formats: [{ id: "card", repeatCount: 2, nature: "TOURS", originModel: "SUPERSET", exercises: [free("a"), free("b")], blockRecoverySeconds: 25 }],
    };
    const session = structuredSession({ elements: [{ kind: "CIRCUIT", circuit }], stopPoints: [] });
    const snapshot = createExecutionSnapshot(session);
    expect(isSessionSnapshotV2(snapshot)).toBe(true);
    if (!isSessionSnapshotV2(snapshot)) return;
    const steps = expandComposedStructure({ structure: snapshot.structure });
    const blocks = steps.filter(isBlock);
    expect(blocks).toHaveLength(2);
    for (const block of blocks) {
      const at = steps.indexOf(block);
      // Juste avant : la dernière série du dernier mouvement de la carte ; juste après : l'exercice libre du même passage.
      expect(steps[at - 1]).toMatchObject({ kind: "SERIES", exerciseId: "b" });
      expect(steps[at + 1]).toMatchObject({ kind: "SERIES", exerciseId: "free" });
    }
  });

  it("circuit porteur For time : phase de récupération hors de la portée For time (non supprimée), après elle", () => {
    const circuit: StructureCircuit<Activity> = {
      id: "ft",
      repeatCount: 3,
      nature: "SERIES",
      format: { key: "FOR_TIME", settings: { restBetweenRoundsSeconds: 0 } },
      exercises: [exerciseActivity("x", repetitionParameters(10, 3, 0), { format: { key: "FOR_TIME", settings: {} } })],
      blockRecoverySeconds: 120,
    };
    const session = structuredSession({ elements: [{ kind: "CIRCUIT", circuit }, { kind: "EXERCISE", exercise: free("after") }], stopPoints: [] });
    for (const snapshot of [createSessionSnapshot(session), createExecutionSnapshot(session)]) {
      const plan = compileExecutablePlan(snapshot);
      const scopeAt = plan.items.findIndex((item) => item.type === "SCOPE" && item.scope.pilot === "FOR_TIME");
      expect(scopeAt).toBeGreaterThanOrEqual(0);
      const next = plan.items[scopeAt + 1];
      expect(next?.type === "LEAF" ? { kind: next.leaf.kind, key: next.leaf.key, plannedMs: next.leaf.plannedMs } : null).toEqual({
        kind: "POST_ACTIVITY_RECOVERY",
        key: "session/circuit:ft/block-recovery",
        plannedMs: 120_000,
      });
    }
  });
});
