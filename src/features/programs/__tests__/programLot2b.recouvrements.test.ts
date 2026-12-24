import { PROGRAM_END } from "@/domain/programs/programMilestones";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import type { EngineState } from "@/domain/execution/kernel";
import { collisionPairId } from "@/domain/planning/collisions";
import { EVERY_TIME, type RoutineDraft, type Weekday } from "@/domain/planning/Routine";
import type { ProgramDraft } from "@/domain/programs/Program";
import { collisionDialogText, overlapNotice } from "@/features/planning/CollisionDialog";
import { DRAFT_ROUTINE_ID, PlanningService } from "@/features/planning/PlanningService";
import { createRoutineBeforeStart } from "@/features/planning/testing/createRoutineBeforeStart";
import { ProgramService } from "@/features/programs/ProgramService";
import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteCollisionAcceptanceRepository } from "@/infrastructure/database/repositories/SqliteCollisionAcceptanceRepository";
import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Lot 2b des programmes (12/12/2026) — recouvrements et collisions (B14 à B16, B22, B23, O3 de
 * `docs/KODJO-Programme-bornage-routines-2026-12-10.md` ; arbitrages de Hermann du 12/12/2026 : B14 « Même séance seulement »).
 * Une suite verte ne remplace pas la recette sur iPhone.
 */

const NOW = new Date(2030, 7, 10, 12, 0); // samedi 10 août 2030, midi

let database: NodeSqliteDatabase;
let planning: PlanningService;
let programs: ProgramService;
let executions: SqliteExecutionRepository;
let ids = 0;

const daily = (until: string) => ({ unit: "DAY" as const, every: 1, weekdays: [], end: { kind: "UNTIL" as const, date: until } });
const weekly = (weekday: Weekday, until: string) => ({ unit: "WEEK" as const, every: 1, weekdays: [weekday], end: { kind: "UNTIL" as const, date: until } });

// Entrées : identité propre à chaque routine (clé primaire de `routine_entries`), séance `s-a` par défaut.
const draft = (patch: Partial<RoutineDraft> = {}): RoutineDraft => ({
  name: "Genou",
  startDate: "2030-08-05",
  time: "08:00",
  repetition: daily("2030-08-31"),
  entries: [{ id: `e-${patch.name ?? "Genou"}`, sessionId: "s-a", frequency: EVERY_TIME }],
  reminderMinutes: null,
  ...patch,
});

beforeEach(async () => {
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  ids = 0;
  const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(database);
  planning = new PlanningService({
    repository: new SqliteRoutineRepository(database),
    collisionAcceptances: new SqliteCollisionAcceptanceRepository(database),
    newId: () => `id-${++ids}`,
    now: () => NOW,
    occurrenceExecutions: () => occurrenceExecutions.list(),
  });
  programs = new ProgramService({
    repository: new SqliteProgramRepository(database),
    planning,
    transaction: sqliteProgramTransaction(database),
    newId: () => `p-${++ids}`,
    now: () => NOW,
  });
  executions = new SqliteExecutionRepository(database);
});

afterEach(() => {
  database.close();
});

async function create(patch: Partial<RoutineDraft>): Promise<string> {
  const result = await createRoutineBeforeStart(planning, draft(patch));
  if (result.status !== "SAVED") throw new Error(result.status);
  return result.routine.id;
}

describe("collision effective (B15, seuil O3 : même séance, même jour)", () => {
  it("création : les jours en double à venir sont signalés ; le passé n'est jamais présenté", async () => {
    const genou = await create({ name: "Genou" });
    // Lundis 5, 12, 19, 26 août : le 5 est passé (historique).
    const view = await planning.draftCollisions(null, draft({ name: "Dos", repetition: weekly(1, "2030-08-31"), time: "18:00" }));
    expect(view.collisions).toHaveLength(1);
    expect(view.collisions[0]!.routineId).toBe(genou);
    expect(view.collisions[0]!.pairs.map((pair) => pair.date)).toEqual(["2030-08-12", "2030-08-19", "2030-08-26"]);
    expect(view.collisions[0]!.pairs[0]!.own.routineId).toBe(DRAFT_ROUTINE_ID);
    expect(view.overlaps).toEqual([]);
    // L'heure n'entre pas en compte (O3) ; fenêtre : titre et dates.
    expect(collisionDialogText(view)).toEqual({ title: "3 séances en double avec « Genou »", message: "12 août, 19 août, 26 août" });
  });

  it("séances différentes le même jour : rien", async () => {
    await create({ name: "Genou" });
    const view = await planning.draftCollisions(null, draft({ name: "Dos", entries: [{ id: "e-b", sessionId: "s-b", frequency: EVERY_TIME }] }));
    expect(view).toMatchObject({ collisions: [], overlaps: [] });
  });

  it("B22 : une modification de fréquence crée la collision ; B23 : une modification de composition aussi", async () => {
    await create({ name: "Genou", repetition: weekly(1, "2030-08-31") });
    const dos = await create({ name: "Dos", repetition: weekly(2, "2030-08-31") });
    expect((await planning.draftCollisions(dos, draft({ name: "Dos", repetition: weekly(2, "2030-08-31") }))).collisions).toEqual([]);
    const frequency = await planning.draftCollisions(dos, draft({ name: "Dos", repetition: daily("2030-08-31") }));
    expect(frequency.collisions[0]!.pairs.map((pair) => pair.date)).toEqual(["2030-08-12", "2030-08-19", "2030-08-26"]);
    const hanche = await create({ name: "Hanche", repetition: weekly(1, "2030-08-31"), entries: [{ id: "e-Hanche", sessionId: "s-c", frequency: EVERY_TIME }] });
    const composition = await planning.draftCollisions(hanche, draft({ name: "Hanche", repetition: weekly(1, "2030-08-31") }));
    expect(composition.collisions.map((entry) => entry.pairs.length)).toEqual([3]);
  });

  it("historique : une occurrence commencée n'est pas présentée", async () => {
    const genou = await create({ name: "Genou" });
    await executions.create(
      {
        id: "x-1",
        origin: "SESSION",
        sessionId: null,
        snapshotJson: "{}",
        snapshotVersion: 1,
        planVersion: 1,
        engineVersion: 1,
        state: { status: "RUNNING" } as unknown as EngineState,
        startedAt: "2030-08-12T08:00:00.000Z",
        clockWallMs: 0,
        occurrence: { routineId: genou, occurrenceKey: "2030-08-12T08:00", rank: 1 },
      },
      [],
    );
    const view = await planning.draftCollisions(null, draft({ name: "Dos", repetition: weekly(1, "2030-08-31") }));
    expect(view.collisions[0]!.pairs.map((pair) => pair.date)).toEqual(["2030-08-19", "2030-08-26"]);
  });
});

describe("« Garder les deux » (B16)", () => {
  it("mémorisé pour ces paires : plus présenté, ni en recouvrement ; tombe si une occurrence change de jour", async () => {
    const genou = await create({ name: "Genou" });
    const dosDraft = draft({ name: "Dos", repetition: weekly(1, "2030-08-31") });
    const first = await planning.draftCollisions(null, dosDraft);
    const dos = await create(dosDraft);
    await planning.acceptCollisions(first.collisions.flatMap((entry) => entry.pairs), dos);
    const again = await planning.draftCollisions(dos, dosDraft);
    expect(again).toMatchObject({ collisions: [], overlaps: [] });
    // Même paire vue depuis l'autre routine.
    expect((await planning.draftCollisions(genou, draft({ name: "Genou" }))).collisions).toEqual([]);
    // Le mardi au lieu du lundi : nouvelles paires, à présenter.
    const moved = await planning.draftCollisions(dos, draft({ name: "Dos", repetition: weekly(2, "2030-08-31") }));
    expect(moved.collisions[0]!.pairs.map((pair) => pair.date)).toEqual(["2030-08-13", "2030-08-20", "2030-08-27"]);
  });

  it("identité de paire indépendante du côté examiné", () => {
    const a = { routineId: "r1", key: "2030-08-12T08:00" };
    const b = { routineId: "r2", key: "2030-08-12T18:00" };
    expect(collisionPairId({ sessionId: "s", date: "2030-08-12", own: a, other: b })).toBe(collisionPairId({ sessionId: "s", date: "2030-08-12", own: b, other: a }));
  });
});

describe("recouvrement informatif (B14 ; arbitrage du 12/12/2026 : même séance seulement)", () => {
  it("même séance sur une période commune, jamais le même jour : signalé ; autre séance : rien", async () => {
    await create({ name: "Genou", repetition: weekly(1, "2030-08-31") });
    await create({ name: "Épaule", repetition: weekly(1, "2030-08-31"), entries: [{ id: "e-Épaule", sessionId: "s-z", frequency: EVERY_TIME }] });
    const view = await planning.draftCollisions(null, draft({ name: "Dos", repetition: weekly(2, "2030-08-31") }));
    expect(view.collisions).toEqual([]);
    expect(overlapNotice(view)).toBe("Chevauche « Genou », sans séance en double");
  });

  it("périodes sans jour commun à venir : rien", async () => {
    await create({ name: "Genou", startDate: "2030-08-05", repetition: daily("2030-08-15") });
    const view = await planning.draftCollisions(null, draft({ name: "Dos", startDate: "2030-08-20", repetition: daily("2030-08-31") }));
    expect(view).toMatchObject({ collisions: [], overlaps: [] });
  });
});

describe("période du programme étendue (B09, B12 : contrôle de recouvrement)", () => {
  // D-698 : la fin suit le programme par l'échéance « Fin du programme » (D-635 par égalité de dates remplacé).
  it("la fin à l'échéance « Fin du programme » qui suit crée des collisions avec une autre routine ; rien n'est écrit par le contrôle", async () => {
    const created = await programs.createProgram({ name: "Rééducation", objective: "", startDate: "2030-08-01", endDate: "2030-08-31", painTracking: false } as ProgramDraft);
    if (created.status !== "SAVED") throw new Error(created.status);
    const genou = await create({ name: "Genou", programId: created.program.id, endMilestone: PROGRAM_END });
    await create({ name: "Dos", startDate: "2030-09-01", repetition: weekly(1, "2030-09-30") });
    const view = await programs.periodCollisions([genou], { start: "2030-08-01", end: "2030-08-31" }, { start: "2030-08-01", end: "2030-09-15" });
    expect(view.collisions[0]!.pairs.map((pair) => pair.date)).toEqual(["2030-09-02", "2030-09-09"]);
    expect((await planning.getRoutine(genou))?.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-31" });
  });
});

describe("migration 051", () => {
  it("version 51 ; paires gardées relues", async () => {
    expect(DATABASE_VERSION).toBe(75);
    expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 75 });
    const store = new SqliteCollisionAcceptanceRepository(database);
    const pair = { sessionId: "s", date: "2030-08-12", own: { routineId: "r2", key: "k2" }, other: { routineId: "r1", key: "k1" } };
    await store.accept([pair, pair], "2030-08-10T10:00:00.000Z");
    expect([...(await store.acceptedIds())]).toEqual([collisionPairId(pair)]);
  });
});
