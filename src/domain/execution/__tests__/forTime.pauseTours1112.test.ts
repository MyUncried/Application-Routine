import { describe, expect, it } from "@jest/globals";

import { repetitionParameters, variableParameters } from "@/domain/activities/testing/executionParametersFixtures";

import { executionEnv } from "../policies";
import { projectExecution } from "../projection";
import { planOf, exerciseActivity, Simulation, structuredSession } from "../testing/simulation";

/**
 * Recette du 11/12/2026 (r1112-pause-execution, Hermann : « La pause ne s’exécute pas ») : For time en boucle, pauses 1′00″ après le
 * tour 1 et 1′30″ après le tour 2 (D-681) ; aucune après le dernier tour.
 */
function planWith(members: number) {
  const session = structuredSession({
    elements: [
      {
        kind: "CIRCUIT",
        circuit: {
          id: "c",
          repeatCount: 3,
          nature: "SERIES",
          format: { key: "FOR_TIME", settings: { restBetweenRoundsSeconds: 0 } },
          exercises: [
            exerciseActivity("a", variableParameters({ mode: "REPETITIONS", rows: [[13, 60], [13, 90], [13, 0]] }), { format: { key: "FOR_TIME", settings: {} } }),
            ...(members > 1 ? [exerciseActivity("b", repetitionParameters(10, 3, 0), { format: { key: "FOR_TIME", settings: {} } })] : []),
          ],
        },
      },
    ],
    stopPoints: [],
  });
  return planOf(session);
}

function kindsOf(members: number) {
  const plan = planWith(members);
  const scope = plan.items.find((item) => item.type === "SCOPE");
  const config = scope?.type === "SCOPE" ? (scope.scope.config as { items: { leaf?: { kind: string; exerciseId?: string; plannedMs?: number | null } }[] }) : null;
  return (config?.items ?? []).map((item) => (item.leaf?.kind === "SERIES_PAUSE" ? `pause ${item.leaf.plannedMs}` : `${item.leaf?.kind} ${item.leaf?.exerciseId}`));
}

describe("For time — pause entre les tours jouée (recette du 11/12/2026)", () => {
  it("deux mouvements en alternance : pause du mouvement après ses tours 1 et 2", () => {
    expect(kindsOf(2)).toEqual(["ACTIVITY a", "pause 60000", "ACTIVITY b", "ACTIVITY a", "pause 90000", "ACTIVITY b", "ACTIVITY a", "ACTIVITY b"]);
  });

  it("chrono du For time continu pendant la pause, puis tour suivant à la fin de la pause", () => {
    const plan = planWith(2);
    const sim = new Simulation(executionEnv(plan));
    sim.send({ type: "START" }, 0);
    sim.send({ type: "NEXT", target: sim.target }, 20 * 1000); // a, tour 1
    expect(sim.state.leaf?.spec).toMatchObject({ kind: "SERIES_PAUSE", exerciseId: "a" });
    expect(projectExecution(plan, sim.state, 50 * 1000).timer).toMatchObject({ kind: "STOPWATCH", elapsedMs: 50 * 1000 });
    sim.at(80); // fin de la pause de 1′00″
    expect(sim.state.leaf?.spec).toMatchObject({ kind: "ACTIVITY", exerciseId: "b" });
  });

  // Recette du 11/12/2026 (Hermann, autres remarques, a : « seule la pause du dernier tour du dernier exercice ne doit pas exister, celle du
  // dernier tour des autres mouvements doit être active », buy-in, boucle et buy-out).
  it("pause du dernier tour : jouée pour un mouvement suivi d'un autre du même bloc, jamais pour le dernier", () => {
    const pausedA = variableParameters({ mode: "REPETITIONS", rows: [[13, 60], [13, 90], [13, 45]] });
    const session = structuredSession({
      elements: [
        {
          kind: "CIRCUIT",
          circuit: {
            id: "c",
            repeatCount: 3,
            nature: "SERIES",
            format: { key: "FOR_TIME", settings: { restBetweenRoundsSeconds: 0 } },
            exercises: [
              exerciseActivity("in1", variableParameters({ mode: "REPETITIONS", rows: [[5, 30]] }), { format: { key: "FOR_TIME", settings: { circuitRole: 1 } } }),
              exerciseActivity("in2", variableParameters({ mode: "REPETITIONS", rows: [[5, 40]] }), { format: { key: "FOR_TIME", settings: { circuitRole: 1 } } }),
              exerciseActivity("a", pausedA, { format: { key: "FOR_TIME", settings: {} } }),
              exerciseActivity("b", variableParameters({ mode: "REPETITIONS", rows: [[10, 20], [10, 20], [10, 20]] }), { format: { key: "FOR_TIME", settings: {} } }),
            ],
          },
        },
      ],
      stopPoints: [],
    });
    const plan = planOf(session);
    const scope = plan.items.find((item) => item.type === "SCOPE");
    const config = scope?.type === "SCOPE" ? (scope.scope.config as { items: { leaf?: { kind: string; exerciseId?: string; plannedMs?: number | null } }[] }) : null;
    const shown = (config?.items ?? []).map((item) => (item.leaf?.kind === "SERIES_PAUSE" ? `pause ${item.leaf.exerciseId} ${item.leaf.plannedMs! / 1000}` : `${item.leaf?.exerciseId}`));
    expect(shown).toEqual([
      "in1", "pause in1 30", "in2",
      "a", "pause a 60", "b", "pause b 20",
      "a", "pause a 90", "b", "pause b 20",
      "a", "pause a 45", "b",
    ]);
  });

  it("un seul mouvement en boucle : pauses après les tours 1 et 2, aucune après le dernier", () => {
    expect(kindsOf(1)).toEqual(["ACTIVITY a", "pause 60000", "ACTIVITY a", "pause 90000", "ACTIVITY a"]);
  });
});
