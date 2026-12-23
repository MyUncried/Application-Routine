import { describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";

import { formatAbandonable } from "../kernel";
import { executionEnv } from "../policies";
import { exerciseActivity, planOf, Simulation, structuredSession } from "../testing/simulation";

/**
 * D-635 — réponses de Hermann du 03/12/2026 : « 1. Il faut passer à l'élément suivant du circuit » ; « 2. Oui c'est ok. » (récupération
 * après le format jouée avant l'élément suivant). Dans un circuit, « Abandon format » passe au membre suivant du même tour ; dernier
 * membre du tour : premier membre du tour suivant ; dernier tour : élément qui suit le circuit. Format seul dans son circuit (AMRAP en
 * N blocs migré) : tour (bloc) suivant.
 */

const S = 1000;
type Session = ReturnType<typeof structuredSession>;
type Activity = ReturnType<typeof exerciseActivity>;

const free = (id: string, recovery = 0) => exerciseActivity(id, repetitionParameters(5, 1, 0), { postActivityRecoverySeconds: recovery });
const amrap = (id: string, recovery = 0) =>
  exerciseActivity(id, repetitionParameters(10, 1, 0), { postActivityRecoverySeconds: recovery, format: { key: "AMRAP", settings: { durationSeconds: 120, incrementPerRound: 0 } } });
const grouped = (tours: number, exercises: Activity[]) => ({ kind: "CIRCUIT" as const, circuit: { id: "k", repeatCount: tours, nature: "TOURS" as const, exercises } });
const deathBy = (id: string, recovery: number) =>
  exerciseActivity(id, repetitionParameters(3, 1, 0), { postActivityRecoverySeconds: recovery, format: { key: "DEATH_BY", settings: { intervalSeconds: 60, incrementPerRound: 2 } } });

function simOf(session: Session) {
  const plan = planOf(session);
  const sim = new Simulation(executionEnv(plan));
  sim.send({ type: "START" }, 0);
  return { plan, sim };
}

/**
 * Étape courante : exercice et tour du circuit. Le tour est lu dans la clé de la portée du Format (`…circuit:k#<tour>…`) ou dans le
 * contexte d'une étape libre (dans un AMRAP, le tour du contexte est celui de l'AMRAP).
 */
function here(sim: Simulation) {
  const spec = sim.state.leaf?.spec;
  const scope = sim.state.frames[1]?.spec.key ?? null;
  const fromScope = scope === null ? null : /circuit:[^#/]+#(\d+)/.exec(scope);
  const tour = fromScope !== null && fromScope !== undefined ? Number(fromScope[1]) : scope === null ? (spec?.context?.circuit?.tour ?? null) : null;
  return { kind: spec?.kind, exerciseId: spec?.exerciseId ?? null, tour };
}

/** Avance (Suivant validé, sinon le temps) jusqu'à une étape de travail de `exerciseId` dans un Format en cours, au tour `tour`. */
function reach(sim: Simulation, exerciseId: string, tour: number | null) {
  for (let guard = 0; guard < 200; guard += 1) {
    const now = here(sim);
    if (now.kind === "ACTIVITY" && now.exerciseId === exerciseId && sim.state.frames.length > 1 && (tour === null || now.tour === tour)) return;
    const outcome = sim.send({ type: "NEXT", validated: true, target: sim.target }, sim.now + S).outcome;
    if (outcome !== "APPLIED") sim.advance(5 * S);
  }
  throw new Error(`${exerciseId} (tour ${tour}) non atteint : ${JSON.stringify(here(sim))}`);
}

/** Avance jusqu'à la prochaine étape de travail (les récupérations et repos passent). */
function nextActivity(sim: Simulation) {
  for (let guard = 0; guard < 50 && here(sim).kind !== "ACTIVITY"; guard += 1) {
    const outcome = sim.send({ type: "NEXT", validated: true, target: sim.target }, sim.now + S).outcome;
    if (outcome !== "APPLIED") sim.advance(5 * S);
  }
  return here(sim);
}

function abandon(sim: Simulation, plan: ReturnType<typeof planOf>): boolean {
  sim.send({ type: "PAUSE" }, sim.now + S);
  const available = formatAbandonable(plan, sim.state);
  if (available) expect(sim.send({ type: "ABANDON" }, sim.now + S).outcome).toBe("APPLIED");
  return available;
}

describe("D-635 — abandon d'un format dans un circuit (réponses du 03/12/2026)", () => {
  it("circuit groupé à plusieurs membres : membre suivant du même tour", () => {
    const { plan, sim } = simOf(structuredSession({ elements: [grouped(2, [free("a"), amrap("E"), free("b")]), { kind: "EXERCISE", exercise: free("z") }], stopPoints: [] }));
    reach(sim, "E", 1);
    expect(abandon(sim, plan)).toBe(true);
    expect(nextActivity(sim)).toMatchObject({ exerciseId: "b", tour: 1 });
    reach(sim, "E", 2);
    expect(abandon(sim, plan)).toBe(true);
    expect(nextActivity(sim)).toMatchObject({ exerciseId: "b", tour: 2 });
  });

  it("format dernier membre du tour : premier membre du tour suivant ; au dernier tour, élément qui suit le circuit", () => {
    const { plan, sim } = simOf(structuredSession({ elements: [grouped(2, [free("a"), amrap("E")]), { kind: "EXERCISE", exercise: free("z") }], stopPoints: [] }));
    reach(sim, "E", 1);
    expect(abandon(sim, plan)).toBe(true);
    expect(nextActivity(sim)).toMatchObject({ exerciseId: "a", tour: 2 });
    reach(sim, "E", 2);
    expect(abandon(sim, plan)).toBe(true);
    expect(nextActivity(sim)).toMatchObject({ exerciseId: "z" });
  });

  it("format seul membre d'un circuit groupé : tour suivant (même format), puis élément qui suit le circuit", () => {
    const { plan, sim } = simOf(structuredSession({ elements: [grouped(3, [amrap("E")]), { kind: "EXERCISE", exercise: free("z") }], stopPoints: [] }));
    reach(sim, "E", 1);
    expect(abandon(sim, plan)).toBe(true);
    expect(nextActivity(sim)).toMatchObject({ exerciseId: "E", tour: 2 });
    reach(sim, "E", 3);
    expect(abandon(sim, plan)).toBe(true);
    expect(nextActivity(sim)).toMatchObject({ exerciseId: "z" });
  });

  it("format seul dans son circuit (AMRAP en N blocs migré, D-626 (2)), dernier tour et rien après le circuit : non proposé", () => {
    const { plan, sim } = simOf(structuredSession({ elements: [grouped(2, [amrap("E")])], stopPoints: [] }));
    reach(sim, "E", 1);
    expect(abandon(sim, plan)).toBe(true); // tour 1 : le tour 2 suit
    expect(nextActivity(sim)).toMatchObject({ exerciseId: "E", tour: 2 });
    expect(abandon(sim, plan)).toBe(false); // dernier tour, rien après : seul l'Arrêt
    expect(sim.state.status).toBe("PAUSED");
  });

  it("circuit non groupé (alterné, EMOM seulement, D-621) : membre suivant du même tour, puis tour suivant, puis élément qui suit", () => {
    const emom = (id: string) => exerciseActivity(id, repetitionParameters(10, 2, 0), { format: { key: "EMOM", settings: { intervalSeconds: 60 } } });
    const alternated = { kind: "CIRCUIT" as const, circuit: { id: "s", repeatCount: 2, nature: "SERIES" as const, originModel: "EMOM" as const /* D-631 : carte du modèle EMOM « En alternance » */, exercises: [emom("A"), emom("B")] } };
    const { plan, sim } = simOf(structuredSession({ elements: [alternated, { kind: "EXERCISE", exercise: free("z") }], stopPoints: [] }));
    const scope = () => sim.state.frames[1]?.spec.key ?? null;
    reach(sim, "A", null);
    expect(scope()).toContain("A#t1");
    expect(abandon(sim, plan)).toBe(true);
    expect(nextActivity(sim)).toMatchObject({ exerciseId: "B" });
    expect(scope()).toContain("B#t1");
    expect(abandon(sim, plan)).toBe(true);
    expect(nextActivity(sim)).toMatchObject({ exerciseId: "A" });
    expect(scope()).toContain("A#t2");
    expect(abandon(sim, plan)).toBe(true);
    expect(abandon(sim, plan)).toBe(true); // B, tour 2 : dernier membre du dernier tour
    expect(nextActivity(sim)).toMatchObject({ exerciseId: "z" });
    expect(sim.state.frames).toHaveLength(1);
  });

  it("réponse 2 : la récupération après le format est jouée avant l'élément suivant", () => {
    const { plan, sim } = simOf(structuredSession({ elements: [{ kind: "EXERCISE", exercise: deathBy("E", 60) }, { kind: "EXERCISE", exercise: free("z") }], stopPoints: [] }));
    reach(sim, "E", null);
    expect(abandon(sim, plan)).toBe(true);
    expect(here(sim)).toMatchObject({ kind: "POST_ACTIVITY_RECOVERY" });
    expect(nextActivity(sim)).toMatchObject({ exerciseId: "z" });
  });
});
