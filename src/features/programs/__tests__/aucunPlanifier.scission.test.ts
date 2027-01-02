import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import type { OccurrenceExecution } from "@/domain/planning/occurrenceExecutions";
import { DEFAULT_PHASE_THEME } from "@/domain/programs/phaseThemes";
import { PlanningService } from "@/features/planning/PlanningService";
import { createRoutineBeforeStart } from "@/features/planning/testing/createRoutineBeforeStart";
import { ProgramService } from "@/features/programs/ProgramService";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Programme changé pour « Aucun » dans Planifier (Hermann, 02/01/2027, classe B) : « choisir « Aucun » dans Planifier est un geste
 * différent — l'utilisateur sort la routine du programme pour la garder, et règle ses dates dans le même écran. Pas de suppression ni
 * d'arrêt. […] 1. Routine déjà commencée : ses séances faites restent comptées dans le programme. La routine y est terminée à la date du
 * jour et continue hors programme à partir de ce jour (scission […]). 2. Séances replanifiées non faites de la routine : supprimées. »
 * Base SQLite réelle. Une suite verte ne remplace pas la recette sur iPhone.
 */

const at = (day: number, hours: number, minutes = 0) => new Date(2030, 7, day, hours, minutes);

describe("« Aucun » dans Planifier : la routine sort du programme (Hermann, 02/01/2027)", () => {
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

  it("routine jamais commencée : elle sort du programme, sans suppression ni arrêt ; sa séance replanifiée non faite est supprimée", async () => {
    const originId = await origin();
    now = at(7, 12);
    const replanId = await replanned(originId, "2030-08-16");
    now = at(14, 12);
    expect(await programs.leaveProgram(originId, "2030-08-14")).toBeNull();
    const kept = await planning.getRoutine(originId);
    expect(kept?.programId ?? null).toBeNull();
    expect(kept?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-20" });
    expect(await planning.getRoutine(replanId)).toBeNull();
  });

  it("routine commencée : l'origine reste dans le programme, terminée aujourd'hui ; une suite hors programme continue à partir d'aujourd'hui", async () => {
    const originId = await origin();
    now = at(7, 12);
    const replanId = await replanned(originId, "2030-08-16");
    linked = [execution(originId, "2030-08-05T08:00", 5)];
    now = at(14, 12);
    const continuationId = await programs.leaveProgram(originId, "2030-08-10");
    const ended = await planning.getRoutine(originId);
    expect(ended?.programId).toBe("p1");
    expect(ended?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-14" });
    expect(await planning.getRoutine(replanId)).toBeNull();
    expect(continuationId).not.toBeNull();
    const continuation = await planning.getRoutine(continuationId!);
    expect(continuation?.programId ?? null).toBeNull();
    // Au plus tôt aujourd'hui, jusqu'à la fin réglée.
    expect(continuation?.startDate).toBe("2030-08-14");
    expect(continuation?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-20" });
    expect(continuation?.entries.map((entry) => entry.sessionId)).toEqual(["s-a"]);
  });

  // Hermann, 02/01/2027 : « Si tu avais modifié une séance à venir pour un seul jour (heure ou contenu), faut-il que la routine hors
  // programme reprenne cette modification ? » → « oui ».
  it("séance à venir modifiée pour un seul jour : la suite reprend la modification ; l'origine terminée ne la garde pas", async () => {
    const originId = await origin();
    linked = [execution(originId, "2030-08-05T08:00", 5)];
    now = at(14, 12);
    const changed = await planning.updateOccurrence(originId, "2030-08-17T08:00", {
      date: "2030-08-17",
      time: "18:30",
      sessions: [{ sessionId: "s-a", entryId: "e-a", origin: "ROUTINE", active: true }],
      reminderMinutes: null,
    });
    expect(changed.status).toBe("SAVED");
    const continuationId = await programs.leaveProgram(originId, "2030-08-14");
    const continuation = await planning.getRoutine(continuationId!);
    const moved = (continuation?.overrides ?? []).find((item) => item.key === "2030-08-17T08:00");
    expect(moved).toMatchObject({ time: "18:30", startedAt: null });
    // Séances inchangées : elles suivent la routine (groupe non modifié).
    expect(moved?.sessions ?? null).toBeNull();
    // L'origine ne garde que la séance faite (figée), pas la modification reprise.
    expect(((await planning.getRoutine(originId))?.overrides ?? []).map((item) => item.key)).toEqual(["2030-08-05T08:00"]);
    const slot = (await planning.rangeOccurrences("2030-08-17", "2030-08-17", () => true)).filter((item) => item.key === "2030-08-17T08:00");
    expect(slot.map((item) => [item.routineId, item.time])).toEqual([[continuationId, "18:30"]]);
  });

  // Hermann, 02/01/2027 : « une routine sans répétition n'a pas de séances à venir, ou tout au plus l'unique séance planifiée. Donc elle
  // reste hors programme. »
  it("routine sans répétition, séance à venir : elle sort du programme avec sa séance, sans scission", async () => {
    const created = await planning.createRoutine({ name: "Genou", startDate: "2030-08-18", time: "08:00", repetition: null, entries: [{ id: "e-p", sessionId: "s-a", frequency: EVERY_TIME }], programId: "p1" });
    if (created.status !== "SAVED") throw new Error(created.status);
    now = at(14, 12);
    expect(await programs.leaveProgram(created.routine.id, "2030-08-14")).toBeNull();
    const kept = await planning.getRoutine(created.routine.id);
    expect(kept?.programId ?? null).toBeNull();
    expect(kept?.startDate).toBe("2030-08-18");
  });

  it("routine sans répétition, séance faite [interprétation : rien à venir] : aucune suite, elle reste comptée dans le programme", async () => {
    const created = await planning.createRoutine({ name: "Genou", startDate: "2030-08-10", time: "08:00", repetition: null, entries: [{ id: "e-p", sessionId: "s-a", frequency: EVERY_TIME }], programId: "p1" });
    if (created.status !== "SAVED") throw new Error(created.status);
    linked = [execution(created.routine.id, "2030-08-10T08:00", 10)];
    now = at(14, 12);
    const before = (await planning.listRoutines()).length;
    expect(await programs.leaveProgram(created.routine.id, "2030-08-14")).toBeNull();
    expect((await planning.getRoutine(created.routine.id))?.programId).toBe("p1");
    expect((await planning.listRoutines()).length).toBe(before);
  });

  it("séance faite aujourd'hui : la suite n'a pas de second créneau le même jour", async () => {
    const originId = await origin();
    linked = [execution(originId, "2030-08-14T08:00", 14)];
    now = at(14, 12);
    const continuationId = await programs.leaveProgram(originId, "2030-08-14");
    expect((await planning.getRoutine(continuationId!))?.exclusions).toContain("2030-08-14T08:00");
  });

  it("seule la séance replanifiée est faite : la routine est commencée — scission, la séance replanifiée faite reste", async () => {
    const originId = await origin();
    now = at(7, 12);
    const replanId = await replanned(originId, "2030-08-10");
    linked = [execution(replanId, "2030-08-10T09:00", 10)];
    now = at(14, 12);
    const continuationId = await programs.leaveProgram(originId, "2030-08-18");
    expect((await planning.getRoutine(originId))?.programId).toBe("p1");
    expect(await planning.getRoutine(replanId)).not.toBeNull();
    expect((await planning.getRoutine(continuationId!))?.startDate).toBe("2030-08-18");
  });
});
