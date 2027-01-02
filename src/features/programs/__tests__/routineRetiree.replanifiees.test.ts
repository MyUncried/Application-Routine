import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import type { OccurrenceExecution } from "@/domain/planning/occurrenceExecutions";
import { DEFAULT_PHASE_THEME } from "@/domain/programs/phaseThemes";
import { draftFromProgram } from "@/domain/programs/Program";
import { PlanningService } from "@/features/planning/PlanningService";
import { createRoutineBeforeStart } from "@/features/planning/testing/createRoutineBeforeStart";
import { ProgramService } from "@/features/programs/ProgramService";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Routine d'origine retirée du programme (Hermann, 02/01/2027, classe B) : « les séances exécutées restent (initiales ou replanifiées) ;
 * toutes les séances à venir disparaissent, séances replanifiées non faites comprises. Frise : la ligne de la routine reste s'il y a au
 * moins une séance exécutée, sur la période de ces séances, avec leurs points ; sinon la ligne et tous ses points disparaissent. »
 * Réponses du même jour : « 1. « Retirer » : même traitement que « Supprimer / Terminer » […] 2. […] Routine retirée : elle s'arrête à la
 * date du retrait. » Base SQLite réelle. Une suite verte ne remplace pas la recette sur iPhone.
 */

const at = (day: number, hours: number, minutes = 0) => new Date(2030, 7, day, hours, minutes);

describe("Routine d'origine retirée du programme : séances replanifiées (Hermann, 02/01/2027)", () => {
  let database: NodeSqliteDatabase;
  let planning: PlanningService;
  let programs: ProgramService;
  let linked: OccurrenceExecution[];
  let ids: number;
  let now: Date;

  beforeEach(async () => {
    database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database);
    const stamp = "2030-07-01T00:00:00.000Z";
    await new SqliteProgramRepository(database).save({
      id: "p1",
      name: "Genou",
      objective: null,
      startDate: "2030-08-05",
      endDate: "2030-08-25",
      endFixed: false,
      painTracking: false,
      phaseTheme: DEFAULT_PHASE_THEME,
      durationUnit: null,
      format: "FREE",
      terminatedAt: null,
      createdAt: stamp,
      updatedAt: stamp,
    });
    linked = [];
    ids = 0;
    now = at(4, 12);
    planning = new PlanningService({ repository: new SqliteRoutineRepository(database), newId: () => `r${++ids}`, now: () => now, occurrenceExecutions: () => Promise.resolve(linked) });
    programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, newId: () => `e${++ids}`, now: () => now });
  });

  afterEach(() => database.close());

  const origin = async () => {
    const draft: RoutineDraft = {
      name: "Genou",
      startDate: "2030-08-05",
      time: "08:00",
      repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: "2030-08-20" } },
      entries: [{ id: "e-a", sessionId: "s-a", frequency: EVERY_TIME }],
      programId: "p1",
    };
    const created = await createRoutineBeforeStart(planning, draft);
    if (created.status !== "SAVED") throw new Error(created.status);
    return created.routine.id;
  };
  const replanned = async (originId: string, date: string) => {
    const created = await planning.createRoutine({
      name: "Genou",
      startDate: date,
      time: "09:00",
      repetition: null,
      entries: [{ id: "e-r", sessionId: "s-a", frequency: EVERY_TIME }],
      programId: "p1",
      replacesSlot: { routineId: originId, occurrenceKey: "2030-08-06T08:00", sessionId: "s-a" },
    });
    if (created.status !== "SAVED") throw new Error(created.status);
    return created.routine.id;
  };
  const execution = (routineId: string, occurrenceKey: string, day: number): OccurrenceExecution => ({
    executionId: `x-${routineId}-${day}`,
    routineId,
    occurrenceKey,
    rank: 1,
    sessionId: "s-a",
    startedAt: at(day, 9, 1).toISOString(),
    businessStatus: "COMPLETED",
  });

  it("aucune séance exécutée : la routine et sa séance replanifiée non faite disparaissent", async () => {
    const originId = await origin();
    now = at(7, 12);
    const replanId = await replanned(originId, "2030-08-16");
    now = at(14, 12);
    await programs.deleteRoutine(originId);
    expect(await planning.getRoutine(originId)).toBeNull();
    expect(await planning.getRoutine(replanId)).toBeNull();
  });

  // [Terminée à sa dernière séance exécutée — remplacé le 02/01/2027 (réponse 2 : « elle s'arrête à la date du retrait »).]
  it("séance initiale exécutée : la routine se termine à la date du retrait ; la replanifiée non faite disparaît", async () => {
    const originId = await origin();
    now = at(7, 12);
    const replanId = await replanned(originId, "2030-08-16");
    linked = [execution(originId, "2030-08-05T08:00", 5)];
    now = at(14, 12);
    await programs.deleteRoutine(originId);
    const ended = await planning.getRoutine(originId);
    expect(ended?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-14" });
    expect(ended?.programId).toBe("p1");
    expect(await planning.getRoutine(replanId)).toBeNull();
  });

  it("seule la séance replanifiée est exécutée : la routine d'origine reste, terminée à la date du retrait ; la replanifiée reste", async () => {
    const originId = await origin();
    now = at(7, 12);
    const replanId = await replanned(originId, "2030-08-10");
    linked = [execution(replanId, "2030-08-10T09:00", 10)];
    now = at(14, 12);
    await programs.deleteRoutine(originId);
    const ended = await planning.getRoutine(originId);
    expect(ended?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-14" });
    expect(await planning.getRoutine(replanId)).not.toBeNull();
  });

  const retire = async (routineId: string) => {
    const program = await new SqliteProgramRepository(database).get("p1");
    const saved = await programs.commitEdit({ programId: "p1", draft: draftFromProgram(program!), detach: [routineId], attach: [], adjust: false, fingerprint: null });
    expect(saved.status).toBe("SAVED");
  };

  it("« Retirer » sans séance faite : la routine quitte le programme, ses séances replanifiées non faites disparaissent", async () => {
    const originId = await origin();
    now = at(7, 12);
    const replanId = await replanned(originId, "2030-08-16");
    now = at(14, 12);
    await retire(originId);
    expect((await planning.getRoutine(originId))?.programId ?? null).toBeNull();
    expect(await planning.getRoutine(replanId)).toBeNull();
  });

  it("« Retirer » avec une séance faite : comme « Terminer » — dans le programme, terminée à la date du retrait, replanifiée non faite supprimée", async () => {
    const originId = await origin();
    now = at(7, 12);
    const replanId = await replanned(originId, "2030-08-16");
    linked = [execution(originId, "2030-08-05T08:00", 5)];
    now = at(14, 12);
    await retire(originId);
    const kept = await planning.getRoutine(originId);
    expect(kept?.programId).toBe("p1");
    expect(kept?.startDate).toBe("2030-08-05");
    expect(kept?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-14" });
    expect(await planning.getRoutine(replanId)).toBeNull();
  });

  it("D-549 : « Retirer » par glissement, même règle", async () => {
    const originId = await origin();
    now = at(7, 12);
    const replanId = await replanned(originId, "2030-08-16");
    now = at(14, 12);
    await programs.detachRoutine(originId);
    expect((await planning.getRoutine(originId))?.programId ?? null).toBeNull();
    expect(await planning.getRoutine(replanId)).toBeNull();
  });
});
