import { describe, expect, it } from "@jest/globals";

import { seriesRowsOf } from "@/domain/activities/ExecutionParameters";
import { repetitionParameters, variableParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { enterCarrier } from "@/domain/sessions/carrierMembership";
import { setMemberRole } from "@/domain/sessions/circuitRoles";
import { buildModelElements } from "@/domain/sessions/formatModels";
import { applyModelReedit, modelStateOfCircuit, sheetValuesOf } from "@/domain/sessions/formatReedit";
import { circuitRoleOf, type ElementFormat } from "@/domain/sessions/formats";
import { setLayoutCircuitCount } from "@/domain/sessions/layoutOperations";
import { createEmptyDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { structureCircuits } from "@/domain/sessions/structure";

/**
 * PRE-11 — For time, règles de gestion des séries et des tours (Hermann, 14/11/2026, FT-1 à FT-13).
 *
 * Scénario de Hermann : « Un For time composé d'un buy-in à une série de répétitions et de deux exercices en tours, de répétitions
 * différentes, sur 3 tours au total. Tu échanges les rôles : l'exercice buy-in passe en tour, et le premier exercice en tour passe en
 * buy-in. » Constat : « Le changement de rôle ne convertit pas la configuration des séries. Composition et récapitulatif se retrouvent
 * avec deux versions différentes de la même donnée. »
 */

const BUY_IN: ElementFormat = { key: "FOR_TIME", settings: { circuitRole: 1 } };
const TOUR: ElementFormat = { key: "FOR_TIME", settings: {} };
const CIRCUIT_FORMAT: ElementFormat = { key: "FOR_TIME", settings: { restBetweenRoundsSeconds: 0 } };

const exercise = (id: string, parameters: SessionDraftExercise["executionParameters"], format?: ElementFormat): SessionDraftExercise => ({
  id,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  name: `Mouvement ${id}`,
  executionParameters: parameters,
  postActivityRecoverySeconds: 0,
  instruction: null,
  bodyZoneIds: [],
  sideMode: "UNILATERAL",
  sourceMovementId: `mv-${id}`,
  ...(format !== undefined ? { format } : {}),
});

/** Buy-in « in » (1 série de 50), tours « a » (21-15-9) et « b » (12 identiques), 3 tours. */
function scenario(): SessionDraft {
  return {
    ...createEmptyDraft(),
    exercises: [
      exercise("in", repetitionParameters(50, 1, 0), BUY_IN),
      exercise("a", variableParameters({ mode: "REPETITIONS", rows: [[21, 0], [15, 0], [9, 0]] }), TOUR),
      exercise("b", repetitionParameters(12, 3, 0), TOUR),
    ],
    structure: {
      elements: [{ kind: "CIRCUIT", circuit: { id: "f", nature: "SERIES", repeatCount: 3, format: CIRCUIT_FORMAT, exercises: ["in", "a", "b"], originModel: "FOR_TIME" } }],
      stopPoints: [],
    },
  };
}

const targets = (draft: SessionDraft, id: string) =>
  seriesRowsOf(draft.exercises.find((item) => item.id === id)!.executionParameters).map((row) => (row.target.kind === "NUMBER" ? row.target.value : row.target.kind));

/** Volumes du récapitulatif (« Modifier le format ») reconstruits depuis la Composition, par Exercice. */
function recap(draft: SessionDraft): Record<string, readonly (number | null)[]> {
  const circuit = structureCircuits(draft.structure!).find((item) => item.id === "f")!;
  const exercises = circuit.exercises.map((id) => draft.exercises.find((item) => item.id === id)!);
  const state = modelStateOfCircuit("FOR_TIME", { ...circuit, exercises });
  return Object.fromEntries(state.movements.map((movement) => [movement.exercise.id, movement.values.volumes ?? []]));
}

describe("For time — échange des rôles (scénario de Hermann, FT-9, FT-10, FT-11)", () => {
  // Correction 1 de Hermann du 14/11/2026 (FT-5) : en tour, une valeur par tour (Variables) ; « Identiques » n'est qu'un raccourci. [3 séries Identiques de 50 — remplacé.]
  it("buy-in → tour : 50 à chaque tour ; tour → buy-in : 21-15-9 conservées ; composition et récapitulatif identiques", () => {
    const swapped = setMemberRole(setMemberRole(scenario(), "in", "TOUR"), "a", "BUY_IN");
    const circuit = structureCircuits(swapped.structure!)[0]!;
    expect(circuit.exercises.map((id, index) => [id, circuitRoleOf(swapped.exercises.find((item) => item.id === id)!.format, index)])).toEqual([
      ["a", "BUY_IN"],
      ["in", "TOUR"],
      ["b", "TOUR"],
    ]);
    // FT-10 : séries ajustées au nombre de tours, enregistrées tour par tour. // Recette du 15/11/2026 (Hermann, ft-i6 : « La dernière valeur ne doit pas être reprise » ; h1 : « les valeurs des Nouvelles séries doivent être entrée manuellement ») : séries ajoutées à renseigner. [Dernière valeur reprise (FT-7, FT-10) — remplacé.]
    const entered = swapped.exercises.find((item) => item.id === "in")!.executionParameters.series;
    expect(entered.kind).toBe("VARIABLE");
    expect(targets(swapped, "in")).toEqual([50, "UNSET", "UNSET"]);
    // FT-9 : séries conservées telles quelles.
    expect(targets(swapped, "a")).toEqual([21, 15, 9]);
    // FT-11, FT-12 : le récapitulatif lit les mêmes séries que la Composition.
    expect(recap(swapped)).toEqual({ a: [21, 15, 9], in: [50, null, null], b: [12, 12, 12] });
  });

  it("le récapitulatif enregistré sans modification ne change aucune série (FT-11)", () => {
    const swapped = setMemberRole(setMemberRole(scenario(), "in", "TOUR"), "a", "BUY_IN");
    const circuit = structureCircuits(swapped.structure!)[0]!;
    const state = modelStateOfCircuit("FOR_TIME", { ...circuit, exercises: circuit.exercises.map((id) => swapped.exercises.find((item) => item.id === id)!) });
    const saved = applyModelReedit(swapped, "f", state, state, () => "x");
    for (const id of ["a", "in", "b"]) expect(targets(saved, id)).toEqual(targets(swapped, id));
  });

  it("un buy-in à 3 séries variables reconstruit par le récapitulatif garde ses 3 séries (recette 1, FT-4, FT-12)", () => {
    const draft = scenario();
    const three = {
      ...draft,
      exercises: draft.exercises.map((item) => (item.id === "in" ? { ...item, executionParameters: variableParameters({ mode: "REPETITIONS", rows: [[30, 0], [20, 0], [10, 0]] }) } : item)),
    };
    expect(recap(three).in).toEqual([30, 20, 10]);
    const circuit = structureCircuits(three.structure!)[0]!;
    const state = modelStateOfCircuit("FOR_TIME", { ...circuit, exercises: circuit.exercises.map((id) => three.exercises.find((item) => item.id === id)!) });
    const built = buildModelElements("FOR_TIME", state.answers, state.movements, () => "x");
    const members = built[0]!.kind === "CIRCUIT" ? built[0]!.circuit.exercises : [];
    expect(seriesRowsOf(members.find((item) => item.id === "in")!.executionParameters)).toHaveLength(3);
    // Correction 1 de Hermann du 14/11/2026 (FT-5) : en tour, une valeur par tour (Variables) ; « Identiques » n'est qu'un raccourci. [Identiques restent Identiques — remplacé.]
    expect(members.find((item) => item.id === "b")!.executionParameters.series.kind).toBe("VARIABLE");
  });

  it("à l'échec : un exercice passé en tour n'a aucune série sans objectif ni « à l'échec » (FT-6)", () => {
    const draft = scenario();
    const failing = { ...draft, exercises: draft.exercises.map((item) => (item.id === "in" ? { ...item, executionParameters: repetitionParameters("FAILURE", 1, 0) } : item)) };
    expect(targets(setMemberRole(failing, "in", "TOUR"), "in")).toEqual(["UNSET", "UNSET", "UNSET"]);
  });
});

describe("For time — nombre de tours (FT-7) et ajout en tour (FT-8)", () => {
  it("3 → 4 : identiques répétées, variables complétées avec la dernière valeur ; 4 → 2 : dernières séries supprimées ; buy-in inchangé", () => {
    const four = setLayoutCircuitCount(scenario(), "f", 4);
    // Recette du 15/11/2026 (Hermann, ft-i6 : « La dernière valeur ne doit pas être reprise » ; h1 : « les valeurs des Nouvelles séries doivent être entrée manuellement ») : séries ajoutées à renseigner. [Dernière valeur reprise (FT-7, FT-10) — remplacé.]
    expect(targets(four, "a")).toEqual([21, 15, 9, "UNSET"]);
    expect(targets(four, "b")).toEqual([12, 12, 12, 12]);
    // Correction 1 de Hermann du 14/11/2026 (FT-5) : en tour, une valeur par tour (Variables) ; « Identiques » n'est qu'un raccourci. [kind UNIFORM — remplacé.]
    expect(four.exercises.find((item) => item.id === "b")!.executionParameters.series.kind).toBe("VARIABLE");
    expect(targets(four, "in")).toEqual([50]);
    const two = setLayoutCircuitCount(four, "f", 2);
    expect(targets(two, "a")).toEqual([21, 15]);
    expect(targets(two, "b")).toEqual([12, 12]);
  });

  // Correction 1 de Hermann du 14/11/2026 (FT-5) : en tour, une valeur par tour (Variables) ; « Identiques » n'est qu'un raccourci. [Séries Identiques × tours — remplacé : même cible enregistrée à chaque tour.]
  it("un exercice ajouté en tour reçoit autant de séries que de tours, même cible à chaque tour", () => {
    const entered = enterCarrier(exercise("n", repetitionParameters(8, 5, 30)), { nature: "SERIES", repeatCount: 3, format: CIRCUIT_FORMAT });
    expect(entered.executionParameters.series.kind).toBe("VARIABLE");
    expect(seriesRowsOf(entered.executionParameters).map((row) => row.target)).toEqual(Array.from({ length: 3 }, () => ({ kind: "NUMBER", value: 8 })));
  });
});

// [D-680 (2), 10/12/2026 : une pause pour toutes les séries du mouvement (`values.pause`) — remplacé par D-681 (11/12/2026).]
describe("For time — pause entre les séries par tour (D-681, Hermann, 11/12/2026)", () => {
  const stateOf = (rows: readonly (readonly [number, number])[]) => {
    const draft = scenario();
    const paused = {
      ...draft,
      exercises: draft.exercises.map((item) => (item.id === "b" ? { ...item, executionParameters: variableParameters({ mode: "REPETITIONS", rows: rows.map((row) => [...row]) }) } : item)),
    };
    const circuit = structureCircuits(paused.structure!)[0]!;
    return modelStateOfCircuit("FOR_TIME", { ...circuit, exercises: circuit.exercises.map((id) => paused.exercises.find((item) => item.id === id)!) });
  };
  const pausesOf = (state: ReturnType<typeof stateOf>, id: string, values?: (current: object) => object) => {
    const movements = state.movements.map((movement) => (movement.exercise.id === id && values !== undefined ? { ...movement, values: { ...movement.values, ...values(movement.values) } } : movement));
    const built = buildModelElements("FOR_TIME", state.answers, movements, () => "x");
    const members = built[0]!.kind === "CIRCUIT" ? built[0]!.circuit.exercises : [];
    return seriesRowsOf(members.find((item) => item.id === id)!.executionParameters).map((row) => row.pauseSeconds);
  };

  it("pauses relues tour par tour (Avec), jamais dans la dernière colonne ; reconstruites telles quelles", () => {
    const state = stateOf([[12, 60], [12, 90], [12, 0]]);
    const values = state.movements.find((movement) => movement.exercise.id === "b")!.values;
    expect(values.pauseOn).toBe(true);
    expect(values.pauses).toEqual([60, 90, null]);
    expect(pausesOf(state, "b")).toEqual([60, 90, 0]);
  });

  it("Sans par défaut : aucune pause ; Avec sans valeur saisie : 0 (aucune valeur par défaut, D-634) ; Sans garde les valeurs sans les jouer", () => {
    const state = stateOf([[12, 0], [12, 0], [12, 0]]);
    expect(state.movements.find((movement) => movement.exercise.id === "b")!.values.pauseOn).toBeUndefined();
    expect(pausesOf(state, "b", () => ({ pauseOn: true }))).toEqual([0, 0, 0]);
    expect(pausesOf(state, "b", () => ({ pauseOn: true, pauses: [30, 45, 99] }))).toEqual([30, 45, 0]);
    expect(pausesOf(state, "b", () => ({ pauseOn: false, pauses: [30, 45, null] }))).toEqual([0, 0, 0]);
  });

  // Recette du 11/12/2026 (Hermann, autres remarques, a : « seule la pause du dernier tour du dernier exercice ne doit pas exister, celle du
  // dernier tour des autres mouvements doit être active ») : « a », suivi de « b » dans la boucle, garde la pause de son dernier tour ;
  // « b », dernier de la boucle, jamais ; relue à la réouverture.
  it("pause du dernier tour : gardée pour un mouvement suivi d'un autre du bloc, jamais pour le dernier ; relue", () => {
    const state = stateOf([[12, 0], [12, 0], [12, 0]]);
    expect(pausesOf(state, "a", () => ({ pauseOn: true, pauses: [30, 45, 99] }))).toEqual([30, 45, 99]);
    expect(pausesOf(state, "b", () => ({ pauseOn: true, pauses: [30, 45, 99] }))).toEqual([30, 45, 0]);
    const movements = state.movements.map((movement) => (movement.exercise.id === "a" ? { ...movement, values: { ...movement.values, pauseOn: true as const, pauses: [30, 45, 99] } } : movement));
    const built = buildModelElements("FOR_TIME", state.answers, movements, () => "x")[0]!;
    if (built.kind !== "CIRCUIT") throw new Error("circuit attendu");
    expect(modelStateOfCircuit("FOR_TIME", built.circuit).movements.find((movement) => movement.exercise.id === "a")!.values.pauses).toEqual([30, 45, 99]);
  });

  it("séries Identiques : chaque tour hérite de « Tour 1 » — objectif et pause (Hermann, 11/12/2026)", () => {
    const state = stateOf([[12, 60], [15, 90], [9, 0]]);
    const movements = state.movements.map((movement) => (movement.exercise.id === "b" ? { ...movement, values: { ...movement.values, seriesKind: "UNIFORM" as const } } : movement));
    const built = buildModelElements("FOR_TIME", state.answers, movements, () => "x");
    const members = built[0]!.kind === "CIRCUIT" ? built[0]!.circuit.exercises : [];
    const rows = seriesRowsOf(members.find((item) => item.id === "b")!.executionParameters);
    expect(rows.map((row) => (row.target.kind === "NUMBER" ? row.target.value : null))).toEqual([12, 12, 12]);
    expect(rows.map((row) => row.pauseSeconds)).toEqual([60, 60, 0]);
  });
  it("séries Identiques d'un mouvement en tour : relues Identiques à la réouverture, Variables si un tour a changé (Hermann, 11/12/2026, « Oui »)", () => {
    const state = stateOf([[12, 60], [15, 90], [9, 0]]);
    const movements = state.movements.map((movement) => (movement.exercise.id === "b" ? { ...movement, values: { ...movement.values, seriesKind: "UNIFORM" as const, pauseOn: true } } : movement));
    const built = buildModelElements("FOR_TIME", state.answers, movements, () => "x")[0]!;
    if (built.kind !== "CIRCUIT") throw new Error("circuit attendu");
    const member = built.circuit.exercises.find((item) => item.id === "b")!;
    expect(member.executionParameters.series.kind).toBe("VARIABLE");
    expect(member.format?.settings.identicalSeries).toBe(1);
    const reopened = modelStateOfCircuit("FOR_TIME", built.circuit);
    expect(reopened.movements.find((movement) => movement.exercise.id === "b")!.values.seriesKind).toBe("UNIFORM");
    expect(reopened.movements.find((movement) => movement.exercise.id === "a")!.values.seriesKind).toBe("VARIABLE");
    const changed = {
      ...built.circuit,
      exercises: built.circuit.exercises.map((item) => (item.id === "b" ? { ...item, executionParameters: variableParameters({ mode: "REPETITIONS", rows: [[12, 60], [14, 60], [12, 0]] }) } : item)),
    };
    expect(modelStateOfCircuit("FOR_TIME", changed).movements.find((movement) => movement.exercise.id === "b")!.values.seriesKind).toBe("VARIABLE");
  });

  it("mouvement enregistré en Identiques : repasser sur Variables dans la feuille donne Variables (recette du 11/12/2026, r1112-identiques@v3)", () => {
    const saved = exercise("b", variableParameters({ mode: "REPETITIONS", rows: [[12, 0], [12, 0], [12, 0]] }), { key: "FOR_TIME", settings: { identicalSeries: 1 } });
    const previous = { mode: "REPETITIONS" as const, volumes: [12, 12, 12], seriesKind: "UNIFORM" as const };
    expect(sheetValuesOf("FOR_TIME", previous, saved, { objective: null, pause: 0 }).seriesKind).toBe("VARIABLE");
  });
});
