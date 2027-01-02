import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { addDays, EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import type { CalendarSetting, RestSetting } from "@/domain/programs/ProgramStructure";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { PlanningService } from "@/features/planning/PlanningService";
import { createRoutineBeforeStart } from "@/features/planning/testing/createRoutineBeforeStart";
import { ProgramService } from "@/features/programs/ProgramService";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Recette du 15/12/2026 (Hermann : « Fin de routine : option Fin = Fin de phase, déplacer la date de la fin de phase ne change pas la
 * date de fin de routine. À vérifier aussi pour le repos, et pour les dates de début ») — D-698 : à l'enregistrement d'une phase
 * déplacée, les échéances des routines (début, fin) et des repos (premier, dernier) suivent la phase, programme à venir ou commencé.
 */

const NOW = new Date(2030, 7, 10, 12, 0); // 10 août 2030
let database: NodeSqliteDatabase;
let planning: PlanningService;
let programs: ProgramService;
let ids = 0;

const REST: RestSetting = { id: "rest-1", mode: "INTEGRATED", durationDays: 2, cadenceDays: 5, rhythm: "CUSTOM", firstMilestone: { kind: "PHASE_START", phaseId: "b" }, lastMilestone: { kind: "PHASE_END", phaseId: "b" } };

const setting = (aPeriods: number): CalendarSetting => ({
  periodMode: "ROLLING",
  periodDays: 7,
  prescribedDays: 7 * (aPeriods + 4),
  rests: [REST],
  phases: [
    { id: "a", periods: aPeriods, adjustDays: 0, name: "A" },
    { id: "b", periods: 2, adjustDays: 0, name: "B" },
    { id: "c", periods: 2, adjustDays: 0, name: "C" },
  ],
});

beforeEach(async () => {
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  ids = 0;
  planning = new PlanningService({ repository: new SqliteRoutineRepository(database), newId: () => `id-${++ids}`, now: () => NOW });
  programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, transaction: sqliteProgramTransaction(database), newId: () => `p-${++ids}`, now: () => NOW });
});
afterEach(() => database.close());

async function commit(programId: string | null, start: string, value: CalendarSetting) {
  const result = await programs.commitEdit({
    programId,
    draft: { name: "P", objective: "", startDate: start, endDate: start, painTracking: false },
    attach: [],
    adjust: false,
    fingerprint: null,
    setting: value,
  });
  if (result.status !== "SAVED") throw new Error(result.status);
  return result.program;
}

const routine = (programId: string, start: string, end: string, patch: Partial<RoutineDraft>): RoutineDraft => ({
  name: "R",
  startDate: start,
  time: "08:00",
  repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: end } },
  entries: [{ id: `e-${++ids}`, sessionId: "s", frequency: EVERY_TIME }],
  reminderMinutes: null,
  programId,
  ...patch,
});

const restDays = (value: ReturnType<typeof computeProgramCalendar>) => value.days.filter((day) => day.rest).map((day) => day.date);

describe.each([
  ["programme à venir", "2030-09-02"],
  ["programme commencé", "2030-08-05"],
])("phase A allongée d'une semaine (%s)", (_label, start) => {
  it("routines « Début de B » / « Fin de B » et repos de B suivent ; « Fin de A » aussi", async () => {
    const program = await commit(null, start, setting(2));
    const before = computeProgramCalendar(await programs.calendarVersions(program.id));
    const [bandA, bandB] = before.phases;
    const inB = await createRoutineBeforeStart(planning, 
      routine(program.id, bandB!.bandStart!, bandB!.bandEnd!, { startMilestone: { kind: "PHASE_START", phaseId: "b" }, endMilestone: { kind: "PHASE_END", phaseId: "b" } }),
    );
    const untilA = await createRoutineBeforeStart(planning, routine(program.id, "2030-09-02" > start ? start : "2030-08-10", bandA!.bandEnd!, { endMilestone: { kind: "PHASE_END", phaseId: "a" } }));
    if (inB.status !== "SAVED" || untilA.status !== "SAVED") throw new Error("routine");
    expect(restDays(before)[0]).toBe(bandB!.bandStart);

    await commit(program.id, start, setting(3));
    const after = computeProgramCalendar(await programs.calendarVersions(program.id));
    expect(after.phases[1]!.bandStart).toBe(addDays(bandB!.bandStart!, 7));
    const saved = new Map((await planning.listRoutines()).map((item) => [item.id, item]));
    expect(saved.get(inB.routine.id)).toMatchObject({ startDate: addDays(bandB!.bandStart!, 7), repetition: { end: { kind: "UNTIL", date: addDays(bandB!.bandEnd!, 7) } } });
    expect(saved.get(untilA.routine.id)?.repetition?.end).toEqual({ kind: "UNTIL", date: addDays(bandA!.bandEnd!, 7) });
    // Repos : premier « Début de B », dernier « Fin de B » — la série suit la phase.
    const rests = restDays(after);
    expect(rests[0]).toBe(after.phases[1]!.bandStart);
    expect(rests.every((day) => day >= after.phases[1]!.bandStart! && day <= addDays(after.phases[1]!.bandEnd!, 1))).toBe(true);
  });
});
