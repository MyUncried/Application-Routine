import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { EVERY_TIME, type RoutineDraft, type RoutineEntry } from "@/domain/planning/Routine";
import { PlanningService } from "@/features/planning/PlanningService";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * D-695 (Hermann, 13/12/2026) : « Noms des routines : aucun suffixe ni index. Retire le « (2) » ajouté aux routines dupliquées.
 * Deux routines de même nom se distinguent par leur programme. » — homonymes enregistrés tels quels, aucun « NAME_TAKEN ».
 * [D-563 nom (23/11/2026, DSF Journal § 6 bis) : unicité parmi les routines actives, premier nom libre « Tabata (2) » — remplacé ;
 * nom du fichier conservé.] Une suite verte ne remplace pas la recette sur iPhone.
 */

let entryIds = 0;
const entry = (sessionId: string): RoutineEntry => ({ id: `e-${sessionId}-${++entryIds}`, sessionId, frequency: EVERY_TIME });

describe("PlanningService — D-695 noms des routines", () => {
  let database: NodeSqliteDatabase;
  let planning: PlanningService;
  let ids: number;

  // Maintenant : 1er janvier 2030 ; créneau du 5 août 2030 : routine active.
  const active = (patch: Partial<RoutineDraft> = {}): RoutineDraft => ({
    name: "Tabata",
    startDate: "2030-08-05",
    time: "08:00",
    repetition: null,
    entries: [entry("s-a")],
    ...patch,
  });
  const created = async (draft: RoutineDraft) => {
    const result = await planning.createRoutine(draft);
    if (result.status !== "SAVED") throw new Error(result.status);
    return result.routine;
  };

  beforeEach(async () => {
    database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database);
    ids = 0;
    planning = new PlanningService({ repository: new SqliteRoutineRepository(database), newId: () => `r${++ids}`, now: () => new Date(2030, 0, 1) });
  });

  afterEach(() => {
    database.close();
  });

  it("création d'un homonyme actif : enregistrée sous le même nom, sans suffixe", async () => {
    await created(active({ name: "Tabata" }));
    const result = await planning.createRoutine(active({ name: "Tabata", entries: [entry("s-a")] }));
    expect(result.status).toBe("SAVED");
    expect((await planning.listRoutines()).map((routine) => routine.name)).toEqual(["Tabata", "Tabata"]);
  });

  it("duplication : la copie garde le nom (généré) de l'originale, aucun « (2) »", async () => {
    const original = await created(active({ name: "Tabata", nameGenerated: true }));
    const copy = await planning.prepareDuplicate(original.id);
    expect(copy).toMatchObject({ name: "", nameGenerated: true });
    const saved = await planning.createRoutine({ ...copy!, name: "Tabata" });
    expect(saved.status).toBe("SAVED");
    expect(saved.status === "SAVED" ? saved.routine.name : null).toBe("Tabata");
  });

  it("modification vers le nom d'une autre routine active : enregistrée", async () => {
    const first = await created(active({ name: "Matin" }));
    await created(active({ name: "Soir", entries: [entry("s-a")] }));
    expect((await planning.updateRoutine(first.id, active({ name: "Soir", entries: first.entries }))).status).toBe("SAVED");
    expect((await planning.getRoutine(first.id))?.name).toBe("Soir");
  });

  it("nom vide : « Nom obligatoire » (inchangé)", async () => {
    expect(await planning.createRoutine(active({ name: "  " }))).toEqual({ status: "INVALID", issues: ["NAME_REQUIRED"] });
  });
});
