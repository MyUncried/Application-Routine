import { randomUUID } from "node:crypto";

import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { setLayoutCircuitRecovery } from "@/domain/sessions/layoutOperations";
import { createExerciseDraft, toSessionDraft, toStructuredSessionInput, type SessionDraft } from "@/domain/sessions/SessionDraft";
import { structureCircuits, type SessionStructure, type StructureStopPointLocation } from "@/domain/sessions/structure";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * D-638 — réponse de Hermann du 03/12/2026 (« Valeur propre au Circuit ») : aller-retour SQLite réel du repos entre les tours
 * (`tours.recovery_seconds`, migration 046 existante, aucune nouvelle migration) par le chemin d'enregistrement de l'application
 * (brouillon → `toStructuredSessionInput` → `createStructured` / `updateStructured` → relecture → brouillon).
 */
describe("D-638 — repos entre les tours : enregistrement et relecture", () => {
  let database: NodeSqliteDatabase;

  beforeEach(async () => {
    database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database);
  });
  afterEach(() => database.close());

  const draftOf = (): SessionDraft => {
    const structure: SessionStructure<string, StructureStopPointLocation> = {
      elements: [{ kind: "CIRCUIT", circuit: { id: "c", repeatCount: 3, nature: "TOURS", exercises: ["a", "b"] } }],
      stopPoints: [],
    };
    const exercise = (id: string) => ({
      ...createExerciseDraft(id, 0),
      name: `Exercice ${id}`,
      structuralPosition: "BEFORE_TOUR" as const,
      executionParameters: durationParameters(20, 1, 0),
      postActivityRecoverySeconds: id === "b" ? 20 : null,
    });
    return withLocalMovements({ name: "Séance D-638", labelId: null, initialCountdownSeconds: 10, finalPhaseSeconds: 5, exercises: ["a", "b"].map(exercise), structure });
  };

  it("la valeur du Circuit est écrite, relue dans le brouillon, modifiée puis relue ; la Récupération du dernier exercice reste la sienne", async () => {
    const repository = new SqliteSessionRepository(database, randomUUID);
    const input = toStructuredSessionInput(setLayoutCircuitRecovery(draftOf(), "c", 45), randomUUID);
    expect(input.ok).toBe(true);
    if (!input.ok) return;
    const created = await repository.createStructured(input.value);
    expect(await database.getFirstAsync("SELECT recovery_seconds FROM tours")).toEqual({ recovery_seconds: 45 });

    const reread = toSessionDraft((await repository.findStructuredById(created.id))!);
    const circuit = structureCircuits(reread.structure!)[0]!;
    expect(circuit.recoverySeconds).toBe(45);

    const edited = withLocalMovements(setLayoutCircuitRecovery(reread, circuit.id, 90));
    const update = toStructuredSessionInput(edited, randomUUID);
    expect(update.ok).toBe(true);
    if (!update.ok) return;
    await repository.updateStructured(created.id, { ...update.value, persistedActivityIds: edited.persistedExerciseIds ?? [] });
    expect(await database.getFirstAsync("SELECT recovery_seconds FROM tours")).toEqual({ recovery_seconds: 90 });
    const again = await repository.findStructuredById(created.id);
    const lowered = structureCircuits(again!.structure)[0]!;
    expect(lowered.recoverySeconds).toBe(90);
    expect(lowered.exercises[1]!.postActivityRecoverySeconds).toBe(20);
  });
});
