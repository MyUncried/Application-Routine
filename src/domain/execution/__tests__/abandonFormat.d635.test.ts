import { describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { ExecutionParameters } from "@/domain/activities/ExecutionParameters";

import { formatAbandonable, type StepResult } from "../kernel";
import { executionEnv } from "../policies";
import type { DeathByResult } from "../policies/deathBy";
import { occurrenceResults } from "../results";
import { exerciseActivity, planOf, Simulation, structuredSession } from "../testing/simulation";

/**
 * D-635 (ex-D-623 de la branche docs/planification-grille-creneaux), décision de Hermann du 02/12/2026 — « Abandon format » : depuis
 * l'état En pause d'un Format suivi d'un élément, le Format est clos avec le résultat partiel de l'Arrêt (même enregistrement, `onStop`),
 * son étape en cours interrompue, puis l'élément suivant est lancé ; aucun retour. Aucun changement de stockage ni de calcul.
 */

const S = 1000;

function deathBy(id: string, parameters: ExecutionParameters) {
  return exerciseActivity(id, parameters, { format: { key: "DEATH_BY", settings: { intervalSeconds: 60, incrementPerRound: 2 } } });
}

function simOf(withNext: boolean) {
  const session = structuredSession({
    elements: [
      { kind: "EXERCISE", exercise: deathBy("D", repetitionParameters(3, 1, 0)) },
      ...(withNext ? [{ kind: "EXERCISE" as const, exercise: exerciseActivity("after", repetitionParameters(5, 1, 0)) }] : []),
    ],
    stopPoints: [],
  });
  const plan = planOf(session);
  return { plan, sim: new Simulation(executionEnv(plan)) };
}

function deathByResults(sim: Simulation): DeathByResult[] {
  return [...sim.results.values()].flatMap((change) =>
    change.type === "SCOPE" && (change.result as { format?: string }).format === "DEATH_BY" ? [change.result as DeathByResult] : [],
  );
}

describe("D-635 — abandon d'un Format (noyau)", () => {
  it("en pause, Format suivi d'un élément : résultat partiel de l'Arrêt (incomplet), étape interrompue, élément suivant lancé", () => {
    const { plan, sim } = simOf(true);
    sim.send({ type: "START" }, 0);
    sim.send({ type: "NEXT", validated: true, target: sim.target }, 20 * S); // rang 1 acquis
    sim.at(70); // rang 2 en cours
    sim.send({ type: "PAUSE" }, 75 * S);
    expect(formatAbandonable(plan, sim.state)).toBe(true);
    expect(sim.send({ type: "ABANDON", payload: { partialRepetitions: 3 } }, 80 * S).outcome).toBe("APPLIED");
    expect(sim.state.status).toBe("RUNNING");
    expect(sim.state.frames).toHaveLength(1);
    expect(sim.state.leaf?.spec).toMatchObject({ exerciseId: "after" });
    // Même enregistrement que l'Arrêt du Death by (motif « abandon », toujours incomplet, FMT-38).
    expect(deathByResults(sim)).toEqual([
      expect.objectContaining({ acquiredRanks: 1, rankReached: 2, reason: "ABANDONED", partialRepetitions: 3, completion: "INCOMPLETE" }),
    ]);
    // L'exercice du Format est partiel (étape en cours interrompue) : la synthèse le présente incomplet.
    const steps = [...sim.results.values()].flatMap((change) => (change.type === "STEP" ? [change.result as StepResult] : []));
    expect(occurrenceResults(steps).filter((occurrence) => occurrence.exerciseId === "D").map((occurrence) => occurrence.status)).toContain("PARTIAL");
    // Aucun retour : plus de Format ouvert, un nouvel abandon est refusé.
    expect(formatAbandonable(plan, sim.state)).toBe(false);
    sim.send({ type: "PAUSE" }, 81 * S);
    expect(sim.send({ type: "ABANDON" }, 82 * S).outcome).toBe("REJECTED");
  });

  it("hors pause : refusé (le Suivant de l'écran en cours garde son sens)", () => {
    const { sim } = simOf(true);
    sim.send({ type: "START" }, 0);
    expect(sim.send({ type: "ABANDON" }, 5 * S)).toMatchObject({ outcome: "REJECTED", reason: "NOT_PAUSED" });
  });

  it("dernier élément de la séance : non proposé, refusé", () => {
    const { plan, sim } = simOf(false);
    sim.send({ type: "START" }, 0);
    sim.send({ type: "PAUSE" }, 5 * S);
    expect(formatAbandonable(plan, sim.state)).toBe(false);
    expect(sim.send({ type: "ABANDON" }, 6 * S)).toMatchObject({ outcome: "REJECTED", reason: "NOT_ALLOWED" });
    expect(sim.state.status).toBe("PAUSED");
  });

  it("exercice libre : jamais proposé", () => {
    const session = structuredSession({
      elements: [
        { kind: "EXERCISE", exercise: exerciseActivity("free", repetitionParameters(5, 1, 0)) },
        { kind: "EXERCISE", exercise: exerciseActivity("after", repetitionParameters(5, 1, 0)) },
      ],
      stopPoints: [],
    });
    const plan = planOf(session);
    const sim = new Simulation(executionEnv(plan));
    sim.send({ type: "START" }, 0);
    sim.send({ type: "PAUSE" }, 5 * S);
    expect(formatAbandonable(plan, sim.state)).toBe(false);
    expect(sim.send({ type: "ABANDON" }, 6 * S).outcome).toBe("REJECTED");
  });
});
