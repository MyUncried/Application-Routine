import { randomUUID } from "node:crypto";

import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { compileExecutablePlan } from "@/domain/execution/plan";
import { appendModelToDraft, buildModelElements, initialAnswers, initialMovementValues, type FormatModelKey, type ModelAnswers } from "@/domain/sessions/formatModels";
import { moveLayoutItem } from "@/domain/sessions/layoutMoves";
import { setLayoutCircuitCount, wrapSpansInContainers } from "@/domain/sessions/layoutOperations";
import { createEmptyDraft, toSessionDraft, toStructuredSessionInput, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { createExecutionSnapshot } from "@/domain/sessions/sessionSnapshot";
import { structureCircuits } from "@/domain/sessions/structure";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * D-631, après-midi du 04/12/2026 (branche docs/planification-grille-creneaux) : un format sans format d'exécution propre (Tabata,
 * Superset, Renforcement…, ou carte à un mouvement) posé dans un circuit groupé est écrit comme sa carte, rattachée au circuit qui
 * l'entoure (`tours.parent_tour_id`, migration 047). Aller-retour SQLite réel par le chemin d'enregistrement de l'application
 * (brouillon → `toStructuredSessionInput` → `createStructured` / `updateStructured` → relecture → brouillon), puis exécution.
 */
describe("D-631 — format d'un modèle dans un circuit groupé : enregistrement, relecture, exécution (SQLite réelle)", () => {
  let database: NodeSqliteDatabase;
  let sequence = 0;
  const newId = () => `d631-${++sequence}`;

  beforeEach(async () => {
    database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database);
  });
  afterEach(() => database.close());

  const movement = (id: string): SessionDraftExercise => ({
    id,
    type: "EXERCISE",
    structuralPosition: "BEFORE_TOUR",
    name: `Mouvement ${id}`,
    executionParameters: repetitionParameters(10, 3, 30),
    postActivityRecoverySeconds: 60,
    instruction: null,
    bodyZoneIds: [],
    sideMode: "UNILATERAL",
  });

  /** Séance : carte `key` (Circuit d'origine format, comme la Composition), puis un exercice libre ; circuit groupé de deux tours autour. */
  function circuitAroundCard(key: FormatModelKey, count: number, answers: ModelAnswers = {}): { readonly draft: SessionDraft; readonly cardId: string; readonly circuitId: string } {
    const merged = { ...initialAnswers(key), ...answers };
    const movements = Array.from({ length: count }, (_, index) => {
      const exercise = movement(`${key}-${index}`);
      const values = initialMovementValues(key, merged, exercise);
      // Cellules de séries renseignées, comme la modale (mêmes valeurs que `formatObject.step4.test.ts`).
      const rows = key === "SUPERSET" ? (merged.roundCount ?? 3) : key === "EMOM" ? (merged.seriesCount ?? 6) : 0;
      return { exercise, values: rows > 0 ? { ...values, cells: Array.from({ length: rows }, () => ({ repetitions: 8, loadKg: null })) } : values };
    });
    const built = buildModelElements(key, merged, movements, newId).map((element) =>
      element.kind === "EXERCISE" ? { kind: "CIRCUIT" as const, circuit: { id: newId(), repeatCount: 1, nature: "TOURS" as const, originModel: key, exercises: [element.exercise] } } : element,
    );
    let draft = appendModelToDraft(createEmptyDraft(), built, newId);
    draft = appendModelToDraft(draft, [{ kind: "EXERCISE", exercise: movement("free") }], newId);
    const cardId = structureCircuits(draft.structure!)[0]!.id;
    draft = wrapSpansInContainers(draft, [{ members: [{ kind: "CIRCUIT", id: cardId }, { kind: "EXERCISE", id: "free" }] }], "CIRCUIT", newId);
    const circuitId = structureCircuits(draft.structure!)[0]!.id;
    draft = setLayoutCircuitCount(draft, circuitId, 2);
    return { draft: withLocalMovements({ ...draft, name: `Séance ${key}` }), cardId, circuitId };
  }

  it.each<[string, FormatModelKey, number, ModelAnswers]>([
    ["Tabata à deux mouvements en alternance", "TABATA", 2, { execution: "ALTERNATED" }],
    ["Superset", "SUPERSET", 2, {}],
    ["EMOM à un mouvement", "EMOM", 1, {}],
  ])("%s : écrit (parent_tour_id), relu à l'identique, exécutable ; sorti du circuit puis réenregistré", async (_label, key, count, answers) => {
    const repository = new SqliteSessionRepository(database, randomUUID);
    const { draft, cardId, circuitId } = circuitAroundCard(key, count, answers);
    const card = structureCircuits(draft.structure!)[0]!.formats![0]!;
    const input = toStructuredSessionInput(draft, randomUUID);
    expect(input.ok).toBe(true);
    if (!input.ok) return;
    const created = await repository.createStructured(input.value);
    expect(await database.getAllAsync("SELECT id, parent_tour_id, nature, repeat_count, origin_model FROM tours WHERE parent_tour_id IS NOT NULL")).toEqual([
      { id: cardId, parent_tour_id: circuitId, nature: card.nature, repeat_count: card.repeatCount, origin_model: key },
    ]);

    const session = (await repository.findStructuredById(created.id))!;
    const reread = toSessionDraft(session);
    const circuit = structureCircuits(reread.structure!).find((item) => item.id === circuitId)!;
    expect(circuit.repeatCount).toBe(2);
    expect(circuit.formats?.map((nested) => ({ id: nested.id, nature: nested.nature, repeatCount: nested.repeatCount, originModel: nested.originModel, members: nested.exercises }))).toEqual([
      { id: cardId, nature: card.nature, repeatCount: card.repeatCount, originModel: key, members: card.exercises },
    ]);
    expect(compileExecutablePlan(createExecutionSnapshot(session)).items.length).toBeGreaterThan(0);

    // Sorti du circuit (niveau Séance), réenregistré : la carte redevient un circuit de la séance, le circuit garde l'exercice libre.
    const moved = moveLayoutItem(reread, { kind: "CIRCUIT", id: cardId }, { container: { kind: "SESSION" }, index: 0 }, newId);
    expect(moved.status).toBe("APPLIED");
    if (moved.status !== "APPLIED") return;
    const edited = withLocalMovements(moved.draft);
    const update = toStructuredSessionInput(edited, randomUUID);
    expect(update.ok).toBe(true);
    if (!update.ok) return;
    await repository.updateStructured(created.id, { ...update.value, persistedActivityIds: edited.persistedExerciseIds ?? [] });
    expect(await database.getAllAsync("SELECT id FROM tours WHERE parent_tour_id IS NOT NULL")).toEqual([]);
    const again = toSessionDraft((await repository.findStructuredById(created.id))!);
    expect(structureCircuits(again.structure!).find((item) => item.id === cardId)?.exercises).toEqual(card.exercises);
    expect(structureCircuits(again.structure!).find((item) => item.id === circuitId)?.exercises).toEqual(["free"]);
  });
});
