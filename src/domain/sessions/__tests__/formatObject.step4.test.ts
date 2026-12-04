/**
 * Lot « Format objet », étape 4 — D-631 (Hermann, 04/12/2026, « Option complète ») : un Circuit peut contenir des formats.
 *
 * Règle générale, décidée d'après la nature du format (jamais son nom) : un circuit ne contient jamais un autre circuit ; un format à
 * un seul mouvement entre ; un format à plusieurs mouvements qui est un circuit standard n'entre pas ; un format à identité propre
 * entre comme objet Format. Vérifié ici : création, enregistrement (structure écrite), relecture (aller-retour par le modèle à
 * Formats), exécution (plan compilé) et durée.
 */
import { describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { ExecutionParameters } from "@/domain/activities/ExecutionParameters";
import { compileExecutablePlan } from "@/domain/execution/plan";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import { appendModelToDraft, buildModelElements, initialAnswers, initialMovementValues, type FormatModelKey, type ModelAnswers } from "@/domain/sessions/formatModels";
import { composedCircuits } from "@/domain/sessions/formatObject";
import { formatToLegacy, legacyToFormatStructure } from "@/domain/sessions/formatObjectConversion";
import { envelopeCandidates, nestedFormatEntry, applyLayoutNatureChange, setLayoutCircuitCount, wrapSpansInContainers } from "@/domain/sessions/layoutOperations";
import { circuitMemberViews } from "@/domain/sessions/nestedFormats";
import type { Activity } from "@/domain/sessions/Session";
import { createEmptyDraft, toStructuredSessionInput, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { createExecutionSnapshot, isSessionSnapshotV2 } from "@/domain/sessions/sessionSnapshot";
import { computeStructureDuration, mapStructure, structureCircuits, structureExercises, type StructureCircuit } from "@/domain/sessions/structure";
import type { StructureExerciseInput } from "@/domain/sessions/structuredInput";

let sequence = 0;
const newId = () => `c${++sequence}`;

const base = (id: string): SessionDraftExercise => ({
  id,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  name: `Mouvement ${id}`,
  executionParameters: repetitionParameters(10, 3, 45),
  postActivityRecoverySeconds: 60,
  instruction: null,
  bodyZoneIds: [],
  sideMode: "UNILATERAL",
  sourceMovementId: `mv-${id}`,
});

function filled(key: FormatModelKey, answers: ModelAnswers, exercise: SessionDraftExercise) {
  const values = initialMovementValues(key, answers, exercise);
  switch (key) {
    case "EMOM":
      return { ...values, cells: Array.from({ length: answers.seriesCount ?? 6 }, () => ({ repetitions: 8, loadKg: null })) };
    case "SUPERSET":
      return { ...values, cells: Array.from({ length: answers.roundCount ?? 3 }, () => ({ repetitions: 8, loadKg: null })) };
    case "DEATH_BY":
      return { ...values, start: 3, startIncrement: 1 };
    case "AMRAP":
      return { ...values, increment: 0 };
    default:
      return values;
  }
}

/** Brouillon avec une carte de format posée (comme la Composition, D-645), plus un exercice libre. */
function withCard(key: FormatModelKey, count: number, answers: ModelAnswers = {}): { readonly draft: SessionDraft; readonly cardId: string; readonly freeId: string } {
  // Mêmes réponses que les constructeurs de l étape 3 (AMRAP : volume croissant).
  const merged = { ...initialAnswers(key), ...(key === "AMRAP" ? { increasingVolume: true } : {}), ...answers };
  const movements = Array.from({ length: count }, (_, index) => {
    const exercise = base(`${key}-${sequence}-${index}`);
    return { exercise, values: filled(key, merged, exercise) };
  });
  const free = base(`free-${sequence}`);
  let draft = createEmptyDraft();
  // D-645 : la carte posée reste un Circuit d'origine format, même à un mouvement (réédition en place, `applyModelReedit`).
  const built = buildModelElements(key, merged, movements, newId).map((element) =>
    element.kind === "EXERCISE" ? { kind: "CIRCUIT" as const, circuit: { id: newId(), repeatCount: 1, nature: "TOURS" as const, originModel: key, exercises: [element.exercise] } } : element,
  );
  draft = appendModelToDraft(draft, built, newId);
  draft = appendModelToDraft(draft, [{ kind: "EXERCISE", exercise: free }], newId);
  const card = structureCircuits(draft.structure!)[0]!;
  return { draft, cardId: card.id, freeId: free.id };
}

const cardOf = (draft: SessionDraft, id: string): StructureCircuit<string> => structureCircuits(draft.structure!).find((circuit) => circuit.id === id)!;

const activityOf = (exercise: StructureExerciseInput, draft: SessionDraft): Activity => {
  const source = draft.exercises.find((item) => item.id === exercise.id)!;
  return exerciseActivity(source.id, source.executionParameters as ExecutionParameters, {
    postActivityRecoverySeconds: source.postActivityRecoverySeconds,
    ...(source.format !== undefined && source.format !== null ? { format: source.format } : {}),
  });
};

/** Enregistrement (structure écrite) puis séance relue, comme le dépôt : modèle à Formats → disposition des écrans. */
function savedAndReread(draft: SessionDraft) {
  const input = toStructuredSessionInput({ ...draft, name: "Séance D-631" }, newId);
  if (!input.ok) throw new Error(JSON.stringify(input));
  const structure = mapStructure(input.value.structure, (exercise) => activityOf(exercise, draft)) as Parameters<typeof structuredSession>[0];
  const session = structuredSession(structure, { initialCountdownSeconds: 10, finalPhaseSeconds: 5 });
  const composed = legacyToFormatStructure(session.structure);
  const reread = formatToLegacy(composed);
  return { session, composed, reread };
}


describe("D-631 — règle générale d'entrée d'une carte de format dans un Circuit (nature, jamais le nom)", () => {
  it.each<[string, FormatModelKey, number, ModelAnswers, "FORMAT" | "EXERCISE" | null]>([
    ["AMRAP à un mouvement", "AMRAP", 1, {}, "FORMAT"],
    ["AMRAP à deux mouvements (identité propre)", "AMRAP", 2, { restBetweenBlocksSeconds: 0 }, "FORMAT"],
    ["EMOM dans chaque intervalle à deux mouvements", "EMOM", 2, { execution: "EACH_INTERVAL" }, "FORMAT"],
    ["For time à un mouvement", "FOR_TIME", 1, { timeCapSeconds: 600 }, "FORMAT"],
    ["Death by à un mouvement", "DEATH_BY", 1, { startRepetitions: 3, increment: 1 }, "FORMAT"],
    ["Renforcement à un mouvement", "STRENGTH", 1, {}, "EXERCISE"],
    ["Renforcement à deux mouvements (circuit standard)", "STRENGTH", 2, {}, null],
    ["Tabata à un mouvement", "TABATA", 1, {}, "EXERCISE"],
    ["Tabata à deux mouvements (circuit standard)", "TABATA", 2, {}, null],
    ["Superset à deux mouvements (circuit standard)", "SUPERSET", 2, {}, null],
  ])("%s", (_label, key, count, answers, expected) => {
    const { draft, cardId } = withCard(key, count, answers);
    expect(nestedFormatEntry(draft, cardOf(draft, cardId))).toBe(expected);
    const proposed = envelopeCandidates(draft, "CIRCUIT").some((target) => target.kind === "CIRCUIT" && target.id === cardId);
    expect(proposed).toBe(expected !== null);
  });

  it("un circuit autour d'un circuit est refusé (Circuit créé dans la Composition, sans origine format)", () => {
    const { draft, freeId } = withCard("AMRAP", 1);
    const wrapped = wrapSpansInContainers(draft, [{ members: [{ kind: "EXERCISE", id: freeId }] }], "CIRCUIT", newId);
    const plain = structureCircuits(wrapped.structure!).find((circuit) => circuit.exercises.includes(freeId))!;
    expect(envelopeCandidates(wrapped, "CIRCUIT").some((target) => target.kind === "CIRCUIT" && target.id === plain.id)).toBe(false);
  });
});

describe("D-631 — Circuit autour d'un format : créé, enregistré, relu, exécuté", () => {
  it.each<[string, FormatModelKey, number, ModelAnswers]>([
    ["AMRAP à deux mouvements", "AMRAP", 2, { restBetweenBlocksSeconds: 0 }],
    ["AMRAP à un mouvement (cf-creer, remarque r)", "AMRAP", 1, {}],
    ["EMOM dans chaque intervalle à deux mouvements", "EMOM", 2, { execution: "EACH_INTERVAL" }],
    ["EMOM à un mouvement", "EMOM", 1, {}],
  ])("%s : périmètre étendu du format à l'exercice libre (cf-perimetre), deux tours", (_label, key, count, answers) => {
    const { draft, cardId, freeId } = withCard(key, count, answers);
    const card = cardOf(draft, cardId);
    // Créer → Circuit : désigner le format, étendre le périmètre à l'exercice libre voisin, Confirmer.
    let next = wrapSpansInContainers(draft, [{ members: [{ kind: "CIRCUIT", id: cardId }, { kind: "EXERCISE", id: freeId }] }], "CIRCUIT", newId);
    expect(next).not.toBe(draft);
    const circuits = structureCircuits(next.structure!);
    expect(circuits).toHaveLength(1);
    const circuit = circuits[0]!;
    expect(circuit.exercises).toEqual([card.exercises[0], freeId]);
    const views = circuitMemberViews(circuit);
    expect(views.map((view) => view.kind)).toEqual(["FORMAT", "EXERCISE"]);
    expect(views[0]!.kind === "FORMAT" ? views[0]!.format : null).toMatchObject({ id: cardId, exercises: card.exercises, originModel: card.originModel });
    // Tous les mouvements restent dans la séance, une seule fois.
    expect([...structureExercises(next.structure!)].sort()).toEqual([...card.exercises, freeId].sort());
    next = setLayoutCircuitCount(next, circuit.id, 2);

    const { session, composed, reread } = savedAndReread(next);
    const [composedCircuit] = composedCircuits(composed);
    expect(composedCircuit!.members.map((member) => member.kind)).toEqual(["FORMAT", "EXERCISE"]);
    expect(composedCircuit!.repeatCount).toBe(2);
    // Relecture : même disposition (le Circuit contient la carte de format).
    expect(reread.status).toBe("LOWERED");
    if (reread.status !== "LOWERED") return;
    const rereadCircuit = structureCircuits(reread.structure)[0]!;
    expect(rereadCircuit.exercises.map((exercise) => exercise.id)).toEqual([card.exercises[0], freeId]);
    expect(rereadCircuit.formats?.map((nested) => ({ id: nested.id, members: nested.exercises.map((exercise: Activity) => exercise.id) }))).toEqual([{ id: cardId, members: card.exercises }]);
    // Exécution : instantané v2, plan compilé.
    const stored = createExecutionSnapshot(session);
    expect(isSessionSnapshotV2(stored)).toBe(true);
    const plan = compileExecutablePlan(stored);
    // Le format est joué en entier à chaque tour du Circuit (D-620) : une portée par passage.
    const pilot = key === "AMRAP" ? "AMRAP" : "EMOM";
    const scopes = plan.items.flatMap((item) => (item.type === "SCOPE" && item.scope.pilot === pilot ? [item.scope.key] : []));
    // Autant de portées au premier et au second tour (EMOM à un mouvement : une portée par série, comportement existant).
    // Passage du Circuit dans la clé : « passage:<circuit>#n » (Format issu d une carte) ou « @<circuit>#n » (exercice formaté).
    const pass = (rank: number) => (scopeKey: string) => /(?:passage:[^#/]+|@[^#/]+)#([0-9]+)/.exec(scopeKey)?.[1] === String(rank);
    const firstPass = scopes.filter(pass(1)).length;
    expect(firstPass).toBeGreaterThan(0);
    expect(scopes.filter(pass(2))).toHaveLength(firstPass);
    expect(scopes).toHaveLength(firstPass * 2);
    // Durée : un résultat (le format compte pour sa durée à chaque tour).
    expect(computeStructureDuration(session.structure)).toBeTruthy();
  });

  it("séries alternées refusées pour un Circuit qui contient un format (D-620, refus existant)", () => {
    const { draft, cardId, freeId } = withCard("EMOM", 2, { execution: "EACH_INTERVAL" });
    const next = wrapSpansInContainers(draft, [{ members: [{ kind: "CIRCUIT", id: cardId }, { kind: "EXERCISE", id: freeId }] }], "CIRCUIT", newId);
    const circuit = structureCircuits(next.structure!)[0]!;
    expect(applyLayoutNatureChange(next, circuit.id, "SERIES")).toBe(next);
  });

  it("un Renforcement à un mouvement entre comme exercice ; le Circuit n'en garde pas la carte", () => {
    const { draft, cardId, freeId } = withCard("STRENGTH", 1);
    const card = cardOf(draft, cardId);
    const next = wrapSpansInContainers(draft, [{ members: [{ kind: "CIRCUIT", id: cardId }, { kind: "EXERCISE", id: freeId }] }], "CIRCUIT", newId);
    const circuit = structureCircuits(next.structure!)[0]!;
    expect(circuit.exercises).toEqual([card.exercises[0], freeId]);
    expect(circuit.formats).toBeUndefined();
  });
});



import { moveLayoutItem } from "@/domain/sessions/layoutMoves";

describe("D-631 — glisser une carte de format dans un Circuit et hors d'un Circuit", () => {
  /** Séance : carte `key`, exercice libre « free », puis un Circuit standard de deux exercices. */
  function withCircuit(key: FormatModelKey, count: number, answers: ModelAnswers = {}) {
    const { draft, cardId, freeId } = withCard(key, count, answers);
    const a = base(`ca-${sequence}`);
    const b = base(`cb-${sequence}`);
    let next = appendModelToDraft(draft, [{ kind: "EXERCISE", exercise: a }, { kind: "EXERCISE", exercise: b }], newId);
    next = wrapSpansInContainers(next, [{ members: [{ kind: "EXERCISE", id: a.id }, { kind: "EXERCISE", id: b.id }] }], "CIRCUIT", newId);
    const circuit = structureCircuits(next.structure!).find((item) => item.exercises.includes(a.id))!;
    return { draft: next, cardId, freeId, circuitId: circuit.id, a: a.id, b: b.id };
  }
  const applied = (outcome: ReturnType<typeof moveLayoutItem>): SessionDraft => {
    if (outcome.status !== "APPLIED") throw new Error(JSON.stringify(outcome.status === "REFUSED" ? outcome.reason : outcome.status));
    return outcome.draft;
  };

  it.each<[string, FormatModelKey, number, ModelAnswers]>([
    ["AMRAP à deux mouvements", "AMRAP", 2, { restBetweenBlocksSeconds: 0 }],
    ["EMOM à un mouvement", "EMOM", 1, {}],
  ])("%s : entre dans le Circuit au rang visé, en sort au niveau Séance, mouvements intacts", (_label, key, count, answers) => {
    const { draft, cardId, circuitId, a, b } = withCircuit(key, count, answers);
    const card = cardOf(draft, cardId);
    const into = applied(moveLayoutItem(draft, { kind: "CIRCUIT", id: cardId }, { container: { kind: "CIRCUIT", id: circuitId }, index: 1 }, newId));
    const circuit = structureCircuits(into.structure!).find((item) => item.id === circuitId)!;
    expect(circuit.exercises).toEqual([a, card.exercises[0], b]);
    expect(circuit.formats?.map((nested) => nested.id)).toEqual([cardId]);
    expect(structureCircuits(into.structure!).some((item) => item.id === cardId)).toBe(false);
    // Les mouvements gardent leur format (aucune sortie de format).
    expect(into.exercises.filter((exercise) => card.exercises.includes(exercise.id)).map((exercise) => exercise.format?.key ?? null)).toEqual(
      draft.exercises.filter((exercise) => card.exercises.includes(exercise.id)).map((exercise) => exercise.format?.key ?? null),
    );
    const out = applied(moveLayoutItem(into, { kind: "CIRCUIT", id: cardId }, { container: { kind: "SESSION" }, index: 0 }, newId));
    expect(cardOf(out, cardId).exercises).toEqual(card.exercises);
    expect(structureCircuits(out.structure!).find((item) => item.id === circuitId)!.exercises).toEqual([a, b]);
    expect(structureCircuits(out.structure!).find((item) => item.id === circuitId)!.formats).toBeUndefined();
    // Enregistrable et relu à l'identique.
    expect(savedAndReread(into).reread.status).toBe("LOWERED");
  });

  it("Tabata à deux mouvements (circuit standard) : refus d'imbrication existant", () => {
    const { draft, cardId, circuitId } = withCircuit("TABATA", 2);
    expect(moveLayoutItem(draft, { kind: "CIRCUIT", id: cardId }, { container: { kind: "CIRCUIT", id: circuitId }, index: 0 }, newId)).toEqual({ status: "REFUSED", reason: "NESTING" });
  });

  it("une carte n'entre pas dans une autre carte de format", () => {
    const first = withCard("EMOM", 2, { execution: "EACH_INTERVAL" });
    const other = withCard("AMRAP", 1);
    let draft = appendModelToDraft(first.draft, structureCircuits(other.draft.structure!).map((circuit) => ({ kind: "CIRCUIT" as const, circuit: { ...circuit, exercises: circuit.exercises.map((id) => other.draft.exercises.find((e) => e.id === id)!) } })), newId);
    draft = { ...draft, exercises: [...draft.exercises] };
    expect(moveLayoutItem(draft, { kind: "CIRCUIT", id: other.cardId }, { container: { kind: "CIRCUIT", id: first.cardId }, index: 0 }, newId)).toEqual({ status: "REFUSED", reason: "NESTING" });
  });
});
