import { describe, expect, it } from "@jest/globals";

import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteExecutionFeedbackRepository } from "@/infrastructure/database/repositories/SqliteExecutionFeedbackRepository";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * D-723 (Hermann, 28/12/2026 : « relier la douleur à l'exercice […] Il n'y aurait qu'un niveau par séance ») — enregistrement des
 * mouvements rattachés à la douleur de fin de séance (table `execution_pain_movements`, migration 082) : identifiants de définition de
 * mouvement, seulement de 6 à 10, remplacés par une seconde finalisation, effacés par « Effacer les relevés » (D-551) et avec l'Exécution.
 * Base en mémoire uniquement (aucun test de migration demandé).
 */
async function database() {
  const db = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(db);
  for (const id of ["exec-1", "exec-2"])
    await db.runAsync(
      `INSERT INTO executions (id, origin, session_id, snapshot_json, snapshot_version, plan_version, engine_version, status, checkpoint_json, checkpoint_revision, started_at, last_saved_at, clock_wall_ms)
       VALUES (?, 'SESSION', NULL, '{}', 1, 1, 1, 'FINISHED', '{}', 1, 't', 't', 0)`,
      [id],
    );
  return db;
}

const movements = (db: NodeSqliteDatabase) => db.getAllAsync("SELECT execution_id, movement_id FROM execution_pain_movements ORDER BY execution_id, movement_id");

describe("mouvements rattachés à la douleur (D-723)", () => {
  it("douleur de 6 à 10 : mouvements enregistrés (sans doublon) avec le niveau unique ; relus d'une séance à l'autre", async () => {
    const db = await database();
    const feedback = new SqliteExecutionFeedbackRepository(db);
    await feedback.save({ executionId: "exec-1", feeling: "BAD", comment: null, painAfter: 7, painMovementIds: ["mv-fente", "mv-squat", "mv-fente"] }, "a");
    await feedback.save({ executionId: "exec-2", feeling: "BAD", comment: null, painAfter: 6, painMovementIds: ["mv-fente"] }, "b");
    expect(await feedback.get("exec-1")).toMatchObject({ painAfter: 7, painMovementIds: ["mv-fente", "mv-squat"] });
    expect(await db.getAllAsync("SELECT execution_id FROM execution_pain_movements WHERE movement_id = 'mv-fente' ORDER BY execution_id")).toEqual([
      { execution_id: "exec-1" },
      { execution_id: "exec-2" },
    ]);
  });

  it("seconde finalisation : remplace les mouvements ; douleur ramenée à 5 ou moins (ou non suivie) : aucun rattachement", async () => {
    const db = await database();
    const feedback = new SqliteExecutionFeedbackRepository(db);
    await feedback.save({ executionId: "exec-1", feeling: "BAD", comment: null, painAfter: 8, painMovementIds: ["mv-a", "mv-b"] }, "a");
    await feedback.save({ executionId: "exec-1", feeling: "BAD", comment: null, painAfter: 9, painMovementIds: ["mv-c"] }, "b");
    expect(await movements(db)).toEqual([{ execution_id: "exec-1", movement_id: "mv-c" }]);
    await feedback.save({ executionId: "exec-1", feeling: "GOOD", comment: null, painAfter: 5, painMovementIds: ["mv-c"] }, "c");
    expect(await movements(db)).toEqual([]);
    expect(await feedback.get("exec-1")).not.toHaveProperty("painMovementIds");
    await feedback.save({ executionId: "exec-1", feeling: "GOOD", comment: null, painAfter: null }, "d");
    expect(await movements(db)).toEqual([]);
  });

  it("« Effacer les relevés » (D-551) efface aussi les rattachements ; suppression de l'Exécution aussi", async () => {
    const db = await database();
    const feedback = new SqliteExecutionFeedbackRepository(db);
    const programs = new SqliteProgramRepository(db);
    await programs.recordPainBefore("exec-1", 4, "a");
    await feedback.save({ executionId: "exec-1", feeling: "BAD", comment: null, painAfter: 7, painMovementIds: ["mv-a"] }, "b");
    await feedback.save({ executionId: "exec-2", feeling: "BAD", comment: null, painAfter: 6, painMovementIds: ["mv-b"] }, "c");
    await new SqliteExecutionRepository(db).discard("exec-2");
    expect(await movements(db)).toEqual([{ execution_id: "exec-1", movement_id: "mv-a" }]);
    await programs.erasePainReadings();
    expect(await movements(db)).toEqual([]);
    expect(await programs.painReadingCount()).toBe(0);
  });
});
