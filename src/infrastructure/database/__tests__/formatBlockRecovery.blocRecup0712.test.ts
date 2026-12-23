import { randomUUID } from "node:crypto";

import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { setLayoutFormatBlockRecovery } from "@/domain/sessions/layoutOperations";
import { createExerciseDraft, toSessionDraft, toStructuredSessionInput, type SessionDraft } from "@/domain/sessions/SessionDraft";
import { computeStructureDuration, structureCircuits, type SessionStructure, type StructureCircuit, type StructureStopPointLocation } from "@/domain/sessions/structure";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») — SQLite réelle (migration 048,
 * `tours.block_recovery_seconds`, `formats.block_recovery_seconds`) : aller-retour de la Récupération entre les blocs par le chemin
 * d'enregistrement de l'application (brouillon → `toStructuredSessionInput` → `createStructured` / `updateStructured` → relecture →
 * brouillon), pour un format de modèle (Tabata : ligne `tours`) et un format porteur (EMOM « Dans chaque intervalle » : ligne `formats`).
 */

describe("Récupération entre les blocs — enregistrement, relecture, modification (SQLite réelle)", () => {
  let database: NodeSqliteDatabase;

  beforeEach(async () => {
    database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database);
  });
  afterEach(() => database.close());

  const draftOf = (circuit: Partial<StructureCircuit<string>>): SessionDraft => {
    const structure: SessionStructure<string, StructureStopPointLocation> = {
      elements: [{ kind: "CIRCUIT", circuit: { id: "c", repeatCount: 3, nature: "TOURS", exercises: ["a", "b"], ...circuit } }],
      stopPoints: [],
    };
    const exercise = (id: string) => ({
      ...createExerciseDraft(id, 0),
      name: `Exercice ${id}`,
      structuralPosition: "BEFORE_TOUR" as const,
      executionParameters: durationParameters(20, 1, 0),
      postActivityRecoverySeconds: id === "b" ? 20 : null,
    });
    return withLocalMovements({ name: "Séance 07/12", labelId: null, initialCountdownSeconds: 10, finalPhaseSeconds: 5, exercises: ["a", "b"].map(exercise), structure });
  };

  it.each<[string, Partial<StructureCircuit<string>>, string]>([
    ["format de modèle (Tabata)", { originModel: "TABATA" }, "SELECT block_recovery_seconds AS value FROM tours"],
    ["format porteur (EMOM « Dans chaque intervalle »)", { format: { key: "EMOM", settings: { windowSeconds: 60 } } }, "SELECT block_recovery_seconds AS value FROM formats"],
  ])("%s : écrite, relue, modifiée, retirée (NULL) ; durée + N seulement avec une valeur", async (_label, circuit, column) => {
    const repository = new SqliteSessionRepository(database, randomUUID);
    const input = toStructuredSessionInput(setLayoutFormatBlockRecovery(draftOf(circuit), "c", 45), randomUUID);
    expect(input.ok).toBe(true);
    if (!input.ok) return;
    const created = await repository.createStructured(input.value);
    expect(await database.getAllAsync(column)).toEqual([{ value: 45 }]);

    const session = (await repository.findStructuredById(created.id))!;
    const withBlockRecovery = computeStructureDuration(session.structure).seconds;
    const reread = toSessionDraft(session);
    expect(structureCircuits(reread.structure!)[0]!.blockRecoverySeconds).toBe(45);

    const save = async (draft: SessionDraft) => {
      const edited = withLocalMovements(draft);
      const update = toStructuredSessionInput(edited, randomUUID);
      expect(update.ok).toBe(true);
      if (!update.ok) return;
      await repository.updateStructured(created.id, { ...update.value, persistedActivityIds: edited.persistedExerciseIds ?? [] });
    };
    await save(setLayoutFormatBlockRecovery(reread, structureCircuits(reread.structure!)[0]!.id, 90));
    expect(await database.getAllAsync(column)).toEqual([{ value: 90 }]);
    const again = toSessionDraft((await repository.findStructuredById(created.id))!);
    const againCircuit = structureCircuits(again.structure!)[0]!;
    expect(againCircuit.blockRecoverySeconds).toBe(90);
    // La Récupération du dernier exercice et le repos entre les tours restent les leurs.
    expect(again.exercises.find((exercise) => exercise.id === againCircuit.exercises[1])?.postActivityRecoverySeconds).toBe(20);

    await save(setLayoutFormatBlockRecovery(again, againCircuit.id, null));
    expect(await database.getAllAsync(column)).toEqual([{ value: null }]);
    const cleared = (await repository.findStructuredById(created.id))!;
    expect(structureCircuits(cleared.structure)[0]).not.toHaveProperty("blockRecoverySeconds");
    // Sans valeur : durée sans la Récupération entre les blocs (celle d'avant, moins 45 s).
    expect(computeStructureDuration(cleared.structure).seconds).toBe(withBlockRecovery - 45);
  });

  it("format de modèle posé dans un circuit groupé (D-631, migration 047) : écrit sur la ligne de sa carte, relu, modifié", async () => {
    const repository = new SqliteSessionRepository(database, randomUUID);
    const structure: SessionStructure<string, StructureStopPointLocation> = {
      elements: [
        {
          kind: "CIRCUIT",
          circuit: { id: "o", repeatCount: 2, nature: "TOURS", exercises: ["a", "free"], formats: [{ id: "card", repeatCount: 1, nature: "TOURS", originModel: "SUPERSET", exercises: ["a", "b"] }] },
        },
      ],
      stopPoints: [],
    };
    const exercise = (id: string) => ({ ...createExerciseDraft(id, 0), name: `Exercice ${id}`, structuralPosition: "BEFORE_TOUR" as const, executionParameters: durationParameters(20, 1, 0) });
    const draft = withLocalMovements({ name: "Séance D-631", labelId: null, initialCountdownSeconds: 10, finalPhaseSeconds: 5, exercises: ["a", "b", "free"].map(exercise), structure });
    const input = toStructuredSessionInput(setLayoutFormatBlockRecovery(draft, "card", 30), randomUUID);
    expect(input.ok).toBe(true);
    if (!input.ok) return;
    const created = await repository.createStructured(input.value);
    expect(await database.getAllAsync("SELECT parent_tour_id, block_recovery_seconds FROM tours ORDER BY parent_tour_id IS NULL")).toEqual([
      { parent_tour_id: "o", block_recovery_seconds: 30 },
      { parent_tour_id: null, block_recovery_seconds: null },
    ]);
    const reread = toSessionDraft((await repository.findStructuredById(created.id))!);
    const outer = structureCircuits(reread.structure!)[0]!;
    expect(outer).not.toHaveProperty("blockRecoverySeconds");
    expect(outer.formats?.[0]).toMatchObject({ originModel: "SUPERSET", blockRecoverySeconds: 30 });
    const edited = withLocalMovements(setLayoutFormatBlockRecovery(reread, outer.formats![0]!.id, 50));
    const update = toStructuredSessionInput(edited, randomUUID);
    expect(update.ok).toBe(true);
    if (!update.ok) return;
    await repository.updateStructured(created.id, { ...update.value, persistedActivityIds: edited.persistedExerciseIds ?? [] });
    expect(await database.getAllAsync("SELECT block_recovery_seconds FROM tours WHERE parent_tour_id IS NOT NULL")).toEqual([{ block_recovery_seconds: 50 }]);
  });
});
