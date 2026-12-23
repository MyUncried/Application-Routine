import { describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";

import { formatSkippable } from "../kernel";
import { executionEnv } from "../policies";
import type { EmomWindowResult } from "../policies/emom";
import { exerciseActivity, planOf, Simulation, structuredSession } from "../testing/simulation";

/**
 * D-635 « Passer » (ex-D-623 de la branche docs/planification-grille-creneaux) — recette af-pause de Hermann du 03/12/2026 : « En pause,
 * remplacer le bouton de droite par un bouton « Passer » (toujours présent, grisé s'il ne reste rien après) qui saute l'effort en cours en
 * EMOM […] ». Effort suivant dans l'ordre d'exécution existant : « À la suite », tour suivant du même exercice (A1 → A2 → B1 → B2 →
 * élément suivant). Précision de Hermann du 04/12/2026 (PROMPT ABANDON-FORMAT, point 3 et cas (a)) : « Dans l'intervalle », l'effort est
 * l'intervalle entier — « Passer » sur A ou sur B lance A du tour suivant (jamais B du même intervalle) ; dernier tour : élément suivant.
 * [« Dans l'intervalle » : exercice suivant du même tour puis premier exercice du tour suivant — remplacé le 04/12/2026.]
 */

const S = 1000;
const emom = (id: string, tours: number, settings: Record<string, number>) => exerciseActivity(id, repetitionParameters(10, tours, 0), { format: { key: "EMOM", settings } });

/** « Dans l'intervalle » : Circuit porteur EMOM, A et B dans chaque intervalle, `tours` tours. */
const eachInterval = (tours: number) => ({
  kind: "CIRCUIT" as const,
  circuit: { id: "c", repeatCount: tours, nature: "TOURS" as const, format: { key: "EMOM" as const, settings: { windowSeconds: 60 } }, exercises: [emom("A", tours, {}), emom("B", tours, {})] },
});
/** « À la suite » : un tour groupé, chaque exercice joue ses `tours` intervalles avant le suivant. */
const sequence = (tours: number) => ({
  kind: "CIRCUIT" as const,
  circuit: { id: "c", repeatCount: 1, nature: "TOURS" as const, exercises: [emom("A", tours, { intervalSeconds: 60 }), emom("B", tours, { intervalSeconds: 60 })] },
});
const after = { kind: "EXERCISE" as const, exercise: exerciseActivity("z", repetitionParameters(5, 1, 0)) };

function run(elements: readonly unknown[]) {
  const plan = planOf(structuredSession({ elements: elements as never, stopPoints: [] }));
  const env = executionEnv(plan);
  const sim = new Simulation(env);
  sim.send({ type: "START" }, 0);
  sim.advance(S);
  /** Effort courant : exercice et rang de la fenêtre (tour). */
  const effort = () => {
    const frame = sim.state.frames[1];
    const window = frame === undefined ? null : ((frame.local as { window: number }).window ?? 0) + 1;
    return `${sim.state.leaf?.spec.exerciseId ?? "?"}${frame === undefined ? "" : window}`;
  };
  /** Pause puis « Passer » ; renvoie si « Passer » était actif. */
  const skip = () => {
    sim.send({ type: "PAUSE" }, sim.now + S);
    const enabled = formatSkippable(env, sim.state);
    if (enabled) expect(sim.send({ type: "ABANDON" }, sim.now + S).outcome).toBe("APPLIED");
    sim.advance(S);
    return enabled;
  };
  return { sim, env, effort, skip };
}

describe("D-635 « Passer » — EMOM, un effort à la fois", () => {
  /** « Suivant » (travail de A terminé) : B du même intervalle. */
  const toB = (sim: Simulation) => {
    expect(sim.send({ type: "NEXT" }, sim.now + S).outcome).toBe("APPLIED");
    sim.advance(S);
  };

  it("« Dans l'intervalle » (2 exercices × 2 tours), pause sur A du tour 1 : « Passer » lance A du tour 2, jamais B du tour 1", () => {
    const { sim, effort, skip } = run([eachInterval(2), after]);
    expect(effort()).toBe("A1");
    expect(skip()).toBe(true);
    expect(effort()).toBe("A2");
    expect(skip()).toBe(true);
    expect(sim.state.leaf?.spec.exerciseId).toBe("z");
    expect(sim.state.status).toBe("RUNNING");
  });

  it("« Dans l'intervalle », pause sur B du tour 1 : « Passer » lance A du tour 2 ; pause sur B du dernier tour : élément suivant", () => {
    const { sim, effort, skip } = run([eachInterval(2), after]);
    toB(sim);
    expect(effort()).toBe("B1");
    expect(skip()).toBe(true);
    expect(effort()).toBe("A2");
    toB(sim);
    expect(effort()).toBe("B2");
    expect(skip()).toBe(true);
    expect(sim.state.leaf?.spec.exerciseId).toBe("z");
  });

  it("« Dans l'intervalle », EMOM dernier élément : « Passer » actif au tour 1, grisé sur A comme sur B du dernier tour", () => {
    const onA = run([eachInterval(2)]);
    expect(onA.skip()).toBe(true);
    expect(onA.effort()).toBe("A2");
    expect(onA.skip()).toBe(false);
    expect(onA.sim.state.status).toBe("PAUSED");
    const onB = run([eachInterval(2)]);
    expect(onB.skip()).toBe(true);
    toB(onB.sim);
    expect(onB.effort()).toBe("B2");
    expect(onB.skip()).toBe(false);
    expect(onB.sim.state.status).toBe("PAUSED");
  });

  it("« À la suite » (2 exercices × 2 tours) : A1 → A2 → B1 → B2 → élément suivant ; jamais l'exercice suivant avant le dernier tour", () => {
    const { sim, effort, skip } = run([sequence(2), after]);
    expect(effort()).toBe("A1");
    expect(skip()).toBe(true);
    expect(effort()).toBe("A2");
    expect(skip()).toBe(true);
    expect(effort()).toBe("B1");
    expect(skip()).toBe(true);
    expect(effort()).toBe("B2");
    expect(skip()).toBe(true);
    expect(sim.state.leaf?.spec.exerciseId).toBe("z");
  });

  it("« À la suite », EMOM dernier élément : B2 grisé, B1 actif", () => {
    const { sim, effort, skip } = run([sequence(2)]);
    for (const expected of ["A1", "A2", "B1"]) {
      expect(effort()).toBe(expected);
      expect(skip()).toBe(true);
    }
    expect(effort()).toBe("B2");
    expect(skip()).toBe(false);
    expect(sim.state.status).toBe("PAUSED");
  });

  it("effort passé : fenêtre « non terminée », sans répétitions à déclarer ; aucune Clôture ajoutée", () => {
    const { sim, skip } = run([sequence(2), after]);
    skip();
    const windows = [...sim.results.values()].flatMap((change) =>
      change.type === "SCOPE" && (change.result as { format?: string; window?: number }).window !== undefined ? [change.result as EmomWindowResult] : [],
    );
    expect(windows[0]).toMatchObject({ window: 1, terminated: false, partialRepetitions: null });
    expect(sim.state.leaf?.spec.kind).toBe("ACTIVITY");
  });
});
