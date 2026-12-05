import { describe, expect, it } from "@jest/globals";

import { durationParameters, repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { EngineState } from "@/domain/execution/kernel";
import { exerciseActivity, planOf, Simulation, structuredSession } from "@/domain/execution/testing/simulation";

import { inFormat, stepRole, targetAllowed, trackingNeeded, workWindow } from "../distanceRouting";
import { distanceObjective } from "../distanceUnits";
import { INITIAL_RECETTE_CONFIG, type RecetteConfig } from "../recetteConfig";

const objective = distanceObjective(100, "m")!;
const config: RecetteConfig = { ...INITIAL_RECETTE_CONFIG, enabled: true, sessionId: "session-1", roles: { A: { kind: "TARGET", objective } } };

function runningSimulation() {
  const session = structuredSession({ elements: [{ kind: "EXERCISE", exercise: exerciseActivity("A", repetitionParameters(10, 2, 30)) }], stopPoints: [] });
  const sim = Simulation.libre(planOf(session));
  sim.send({ type: "START" }, 0);
  return sim;
}

describe("Spike GPS — routage (Issue #465, R1 F2)", () => {
  it("Cible sur une Série MANUAL de la séance de recette ; aucune action hors séance, GPS désactivé ou exercice non configuré", () => {
    const sim = runningSimulation();
    expect(sim.state.leaf?.spec.end).toBe("MANUAL");
    expect(stepRole(config, "session-1", sim.state)).toEqual({ kind: "TARGET", objective });
    expect(stepRole(config, "autre", sim.state).kind).toBe("NONE");
    expect(stepRole({ ...config, enabled: false }, "session-1", sim.state).kind).toBe("NONE");
    expect(stepRole({ ...config, roles: {} }, "session-1", sim.state).kind).toBe("NONE");
    expect(trackingNeeded(config, "session-1", "RUNNING")).toBe(true);
    expect(trackingNeeded(config, "session-1", "PAUSED")).toBe(false);
    expect(workWindow(config, "session-1", sim.state)?.target).toBe(`${sim.state.leaf!.spec.key}#1`);
  });

  it("repos entre Séries : hors travail, aucune fenêtre ; Pause : aucune fenêtre", () => {
    const sim = runningSimulation();
    sim.send({ type: "NEXT" }, 1000);
    expect(sim.state.leaf?.spec.kind).toBe("SERIES_PAUSE");
    expect(stepRole(config, "session-1", sim.state).kind).toBe("NONE");
    expect(workWindow(config, "session-1", sim.state)).toBeNull();
    const other = runningSimulation();
    other.send({ type: "PAUSE" }, 500);
    expect(workWindow(config, "session-1", other.state)).toBeNull();
  });

  it("étape dans un Format (EMOM, AMRAP, For time, Death by) : Cible rétrogradée, jamais de commande (hors preuve du spike)", () => {
    const sim = runningSimulation();
    for (const pilot of ["EMOM", "AMRAP", "FOR_TIME", "DEATH_BY"]) {
      const state: EngineState = { ...sim.state, frames: [...sim.state.frames, { spec: { pilot, key: "f", config: {} }, local: {}, depth: 1 }] };
      expect(inFormat(state)).toBe(true);
      expect(stepRole(config, "session-1", state)).toEqual({ kind: "COMPLEMENTARY", objective, downgradedFrom: "FORMAT" });
    }
    expect(targetAllowed("DURATION", false)).toBe(false);
    expect(targetAllowed("REPETITIONS", true)).toBe(false);
    expect(targetAllowed("REPETITIONS", false)).toBe(true);
  });

  it("règles EXISTANTES du noyau, inchangées : commande ciblée à l'instant d'une échéance appliquée une fois ; commande arrivée après l'échéance ignorée (STALE_TARGET)", () => {
    const session = structuredSession({ elements: [{ kind: "EXERCISE", exercise: exerciseActivity("D", durationParameters(60, 2, 10)) }], stopPoints: [] });
    const sim = Simulation.libre(planOf(session));
    sim.send({ type: "START" }, 0);
    const first = sim.target!;
    const atDeadline = sim.send({ type: "NEXT" }, 60_000);
    expect(atDeadline.outcome).toBe("APPLIED");
    expect(sim.state.leaf?.spec.kind).toBe("SERIES_PAUSE");
    expect(sim.startedSteps().filter((step) => step.kind === "SERIES_PAUSE")).toHaveLength(1);
    // Échéance de la pause (10 s) atteinte avant la commande : la commande visant l'ancienne étape est ignorée.
    const pauseTarget = sim.target!;
    sim.at(71);
    expect(sim.target).not.toBe(pauseTarget);
    const late = sim.send({ type: "NEXT" }, 71_000 + 1);
    expect(late.outcome).toBe("APPLIED"); // sans cible : appliquée à l'étape courante (comportement existant)
    const sim2 = Simulation.libre(planOf(session));
    sim2.send({ type: "START" }, 0);
    sim2.at(61);
    const stale = sim2.send({ type: "NEXT", target: first }, 61_000);
    expect(stale.outcome).toBe("IGNORED");
    expect(stale.reason).toBe("STALE_TARGET");
  });
});
