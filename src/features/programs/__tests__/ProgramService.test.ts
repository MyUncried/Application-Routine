import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import type { EngineState } from "@/domain/execution/kernel";
import { EVERY_TIME, type RoutineDraft } from "@/domain/planning/Routine";
import { programPhase, programStatus, validateProgramDraft, type Program, type ProgramDraft } from "@/domain/programs/Program";
import { PlanningService } from "@/features/planning/PlanningService";
import { createRoutineBeforeStart } from "@/features/planning/testing/createRoutineBeforeStart";
import { ProgramService } from "@/features/programs/ProgramService";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * PROG-CAT-01 (21/11/2026) — statut, création, duplication, suppression (D-547 ; Hermann, 21/11/2026, point 3) et
 * consentement au suivi de la douleur (D-551). Une suite verte ne remplace pas la recette sur iPhone.
 */

let database: NodeSqliteDatabase;
let planning: PlanningService;
let programs: ProgramService;
let executions: SqliteExecutionRepository;
let ids = 0;
// 10 août 2030, midi.
const NOW = new Date(2030, 7, 10, 12, 0);

const routineDraft = (patch: Partial<RoutineDraft> = {}): RoutineDraft => ({
  name: "Genou",
  startDate: "2030-08-05",
  time: "08:00",
  // Lundis et jeudis du 5 au 29 août 2030 : 8 créneaux (2 passés au 10 août, 6 à venir).
  repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2030-08-29" } },
  entries: [
    { id: "e-a", sessionId: "s-a", frequency: EVERY_TIME },
    { id: "e-b", sessionId: "s-b", frequency: EVERY_TIME },
  ],
  reminderMinutes: null,
  ...patch,
});

const programDraft = (patch: Partial<ProgramDraft> = {}): ProgramDraft => ({
  name: "Rééducation genou",
  objective: "Retrouver mobilité",
  startDate: "2030-08-01",
  endDate: "2030-09-30",
  painTracking: false,
  ...patch,
});

async function createProgram(patch: Partial<ProgramDraft> = {}): Promise<Program> {
  const result = await programs.createProgram(programDraft(patch));
  if (result.status !== "SAVED") throw new Error(result.status);
  return result.program;
}

async function createRoutine(patch: Partial<RoutineDraft> = {}): Promise<string> {
  const result = await createRoutineBeforeStart(planning, routineDraft(patch));
  if (result.status !== "SAVED") throw new Error(result.status);
  return result.routine.id;
}

/** Exécution lancée depuis une occurrence de routine (lien de la migration 033). */
async function launch(routineId: string, occurrenceKey: string, executionId: string): Promise<void> {
  await executions.create(
    {
      id: executionId,
      origin: "SESSION",
      sessionId: null,
      snapshotJson: "{}",
      snapshotVersion: 1,
      planVersion: 1,
      engineVersion: 1,
      state: { status: "RUNNING" } as unknown as EngineState,
      startedAt: `${occurrenceKey}:00.000Z`,
      clockWallMs: 0,
      occurrence: { routineId, occurrenceKey, rank: 1 },
    },
    [],
  );
}

const count = async (sql: string, params: (string | number)[] = []) => (await database.getFirstAsync<{ count: number }>(sql, params))?.count ?? 0;

beforeEach(async () => {
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  ids = 0;
  const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(database);
  executions = new SqliteExecutionRepository(database);
  planning = new PlanningService({
    repository: new SqliteRoutineRepository(database),
    newId: () => `id-${++ids}`,
    now: () => NOW,
    occurrenceExecutions: () => occurrenceExecutions.list(),
  });
  programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, newId: () => `p-${++ids}`, now: () => NOW });
});

afterEach(() => {
  database.close();
});

describe("statut calculé (D-545)", () => {
  const base = { startDate: "2030-08-01", endDate: "2030-08-31", terminatedAt: null };
  it("actif en cours ou à venir, terminé après la date de fin ou par terminated_at", () => {
    expect(programStatus(base, "2030-08-10")).toBe("ACTIVE");
    expect(programStatus(base, "2030-08-31")).toBe("ACTIVE");
    expect(programStatus(base, "2030-09-01")).toBe("TERMINATED");
    expect(programStatus({ ...base, terminatedAt: "2030-08-05T10:00:00.000Z" }, "2030-08-10")).toBe("TERMINATED");
    expect(programPhase(base, "2030-07-31")).toBe("UPCOMING");
    expect(programPhase(base, "2030-08-01")).toBe("IN_PROGRESS");
    expect(programPhase(base, "2030-09-01")).toBe("TERMINATED");
  });

  it("D-499 : nom, début et fin obligatoires, fin ≥ début", () => {
    expect(validateProgramDraft(programDraft())).toEqual([]);
    expect(validateProgramDraft(programDraft({ name: "  ", startDate: null, endDate: null }))).toEqual(["NAME_REQUIRED", "START_REQUIRED", "END_REQUIRED"]);
    expect(validateProgramDraft(programDraft({ startDate: "2030-08-10", endDate: "2030-08-09" }))).toEqual(["END_BEFORE_START"]);
    expect(validateProgramDraft(programDraft({ startDate: "2030-08-10", endDate: "2030-08-10" }))).toEqual([]);
  });
});

describe("création, rattachement et cartes du catalogue", () => {
  it("objectif vide → null ; « N planifications · N séances » comptent les séances distinctes", async () => {
    const program = await createProgram({ objective: "  " });
    expect(program.objective).toBeNull();
    const first = await createRoutine({ name: "Matin", programId: program.id } as Partial<RoutineDraft>);
    const second = await createRoutine({ name: "Soir", entries: [{ id: "e-c", sessionId: "s-a", frequency: EVERY_TIME }, { id: "e-d", sessionId: "s-c", frequency: EVERY_TIME }] });
    await programs.attachRoutine(second, program.id);
    const [summary] = await programs.listSummaries();
    expect(summary).toMatchObject({ routineCount: 2, sessionCount: 3 });
    expect((await programs.routinesOf(program.id)).map((routine) => routine.id)).toEqual([first, second]);
    expect(await programs.unattachedRoutines()).toEqual([]);
    await programs.detachRoutine(first);
    expect((await programs.unattachedRoutines()).map((routine) => routine.id)).toEqual([first]);
    // Retirer ne supprime pas la routine.
    expect(await planning.getRoutine(first)).not.toBeNull();
  });

  it("carte « PROG 7f » (24/12/2026) : séances faites / prévues dans la période d'un programme en cours — réalisées (complètes, partielles ou abandonnées, D-717), dernière exécution ; non terminées exclues", async () => {
    const program = await createProgram({ startDate: "2030-08-01", endDate: "2030-08-20" });
    expect((await programs.listSummaries())[0]!.progress).toBeNull();
    const routine = await createRoutine({ programId: program.id, entries: [{ id: "e-a", sessionId: "s-a", frequency: EVERY_TIME }, { id: "e-b", sessionId: "s-b", frequency: EVERY_TIME }] } as Partial<RoutineDraft>);
    // Lundis et jeudis à 8 h, du 5 au 29 août : 5, 8, 12, 15 et 19 dans la période, deux séances chacun.
    expect((await programs.listSummaries())[0]!.progress).toEqual({ done: 0, total: 10 });
    const finish = (id: string, status: string) => database.runAsync("UPDATE executions SET business_status = ? WHERE id = ?", [status, id]);
    await launch(routine, "2030-08-05T08:00", "x-1");
    expect((await programs.listSummaries())[0]!.progress).toEqual({ done: 0, total: 10 });
    await finish("x-1", "COMPLETED");
    await launch(routine, "2030-08-08T08:00", "x-2");
    await finish("x-2", "PARTIAL");
    await launch(routine, "2030-08-12T08:00", "x-3");
    await finish("x-3", "INTERRUPTED");
    // D-717 (Hermann, 26/12/2026) : séance abandonnée comptée. [« arrêtées exclues », 2 / 10 — remplacé.]
    expect((await programs.listSummaries())[0]!.progress).toEqual({ done: 3, total: 10 });
  });

  it("format utilisé (migration 076) : enregistré à la création, gardé par une modification, inconnu sinon", async () => {
    const program = await createProgram({ format: "RECOVERY" });
    expect((await programs.listSummaries())[0]!.format).toBe("RECOVERY");
    await programs.updateProgram(program.id, programDraft({ name: "Genou" }));
    expect((await programs.getProgram(program.id))?.format).toBe("RECOVERY");
    const other = await createProgram({ name: "Sans format" });
    expect((await programs.listSummaries()).find((item) => item.program.id === other.id)!.format).toBeNull();
  });

  it("p4-rattacher, D-566 : routines proposées avec « X créneaux sur la période, Y en dehors » ; lot 2 (D-635) : « Ajuster les dates » retire les créneaux à venir hors période", async () => {
    const program = await createProgram({ startDate: "2030-08-01", endDate: "2030-08-20" });
    const free = await createRoutine({ name: "Libre" });
    const taken = await createRoutine({ name: "Prise", programId: program.id, entries: [{ id: "e-p", sessionId: "s-p", frequency: EVERY_TIME }] } as Partial<RoutineDraft>);
    const choices = await programs.attachChoices({ start: "2030-08-01", end: "2030-08-20" }, new Set(), new Set([taken]));
    // Lundis et jeudis à 8 h, du 5 au 29 août ; maintenant : 10 août, midi. À venir : 12, 15, 19 (période) ; 22, 26, 29 (après).
    expect(choices.map((choice) => [choice.routine.name, choice.period])).toEqual([
      ["Libre", { inside: 3, outside: 3, before: 0, unstartedInside: 5 }],
      ["Prise", { inside: 3, outside: 3, before: 0, unstartedInside: 5 }],
    ]);
    expect((await programs.attachChoices({ start: "2030-08-01", end: "2030-08-20" }, new Set([free]), new Set())).map((choice) => choice.routine.id)).toEqual([]);
    const saved = await programs.commitEdit({
      programId: program.id,
      draft: { name: program.name, objective: "", startDate: program.startDate, endDate: program.endDate, painTracking: program.painTracking },
      attach: [free],
      adjust: true,
      fingerprint: null,
    });
    // « Prise » reste dans le programme (« Retirer » supprimé le 02/01/2027) : ses 3 créneaux hors période sont retirés aussi.
    expect(saved.status === "SAVED" && saved.removed).toBe(6);
    // [« Retirer » dans la même coche (`detach`) — supprimé le 02/01/2027 (Hermann).]
    expect((await planning.getRoutine(taken))?.programId).toBe(program.id);
    expect((await planning.getRoutine(free))?.programId).toBe(program.id);
    const after = await planning.periodSlotCountsFor([(await planning.getRoutine(free))!], "2030-08-01", "2030-08-20");
    expect(after.get(free)).toEqual({ inside: 3, outside: 0, before: 0, unstartedInside: 5 });
  });

  it("D-564 : « Supprimer avec ses routines » ne supprime que les créneaux de la période ; la routine garde les autres, sans programme", async () => {
    const program = await createProgram({ startDate: "2030-08-01", endDate: "2030-08-20" });
    const routineId = await createRoutine({ programId: program.id } as Partial<RoutineDraft>);
    // 5, 8, 12, 15, 19 août dans la période.
    expect((await programs.deletionPlan(program.id))?.slotCount).toBe(5);
    expect(await programs.deleteProgram(program.id, "WITH_ROUTINES")).toBe("DELETED");
    const routine = await planning.getRoutine(routineId);
    expect(routine?.programId).toBeUndefined();
    expect(await planning.upcomingSlotCount(routineId)).toBe(3);
  });

  it("p4-croix : routines planifiées depuis la modale et programme enregistré pour les planifier supprimés", async () => {
    const program = await createProgram();
    const routineId = await createRoutine({ programId: program.id } as Partial<RoutineDraft>);
    await programs.discardModalWork([routineId], program.id);
    expect(await planning.getRoutine(routineId)).toBeNull();
    expect(await programs.getProgram(program.id)).toBeNull();
  });

  it("modifier une routine rattachée conserve son programme", async () => {
    const program = await createProgram();
    const routineId = await createRoutine({ programId: program.id } as Partial<RoutineDraft>);
    await planning.updateRoutine(routineId, routineDraft({ name: "Genou 2" }));
    expect((await planning.getRoutine(routineId))?.programId).toBe(program.id);
  });

  // [« Dupliquer (Hermann, 21/11/2026) : nom « (copie) », objectif et suivi repris, sans dates ni routines » — remplacé par D-696.]
});

describe("D-696 — Dupliquer le programme (Hermann, 13/12/2026)", () => {
  const transactional = () =>
    new ProgramService({ repository: new SqliteProgramRepository(database), planning, transaction: sqliteProgramTransaction(database), newId: () => `p-${++ids}`, now: () => NOW });

  it("copie en une transaction : programme décalé (même durée), routines recréées (dates décalées, nom gardé), sans retraits ni retouches ; originaux intacts", async () => {
    programs = transactional();
    const program = await createProgram({ painTracking: true, phaseTheme: "NATURE", endFixed: true });
    const routineId = await createRoutine({ programId: program.id } as Partial<RoutineDraft>);
    const forId = await createRoutine({ name: "Hanche", programId: program.id, entries: [{ id: "e-c", sessionId: "s-c", frequency: EVERY_TIME }], repetition: { unit: "WEEK", every: 1, weekdays: [2], end: { kind: "FOR", count: 3 } } } as Partial<RoutineDraft>);
    const routines = new SqliteRoutineRepository(database);
    // Créneau supprimé (retrait) et créneau déplacé (occurrence modifiée) : ni l'un ni l'autre n'est copié.
    await routines.addExclusion(routineId, "2030-08-26T08:00", NOW.toISOString());
    const stored = (await routines.get(routineId))!;
    await routines.save({
      ...stored,
      overrides: [{ key: "2030-08-22T08:00", index: 6, date: "2030-08-23", time: "09:00", sessions: null, reminderOverridden: false, reminderMinutes: null, startedAt: null, manualDateTime: true }],
    });
    const before = await routines.get(routineId);
    expect(before?.exclusions).toEqual(["2030-08-26T08:00"]);
    expect(before?.overrides).toHaveLength(1);
    const result = await programs.duplicateProgram(program.id, { name: "Rééducation genou (2)", startDate: "2030-09-01", phaseTheme: "DOUX" });
    if (result.status !== "SAVED") throw new Error(result.status);
    // 1er août – 30 sept. (61 jours) → 1er sept. – 31 oct. ; fin fixe conservée, fin recalculée.
    expect(result.program).toMatchObject({ name: "Rééducation genou (2)", objective: "Retrouver mobilité", startDate: "2030-09-01", endDate: "2030-10-31", endFixed: true, painTracking: true, phaseTheme: "DOUX", terminatedAt: null });
    expect(result.program.id).not.toBe(program.id);
    const versions = await programs.calendarVersions(result.program.id);
    expect(versions).toHaveLength(1);
    expect(versions[0]).toMatchObject({ effectiveFrom: "2030-09-01", anchorDate: "2030-09-01", setting: { prescribedDays: 61 } });
    const copies = await programs.routinesOf(result.program.id);
    expect(copies.map((routine) => routine.name)).toEqual(["Genou", "Hanche"]);
    const [genou, hanche] = copies as [(typeof copies)[number], (typeof copies)[number]];
    expect(genou.id).not.toBe(routineId);
    expect(genou).toMatchObject({ startDate: "2030-09-05", time: "08:00", repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2030-09-29" } }, exclusions: [] });
    expect(genou.overrides ?? []).toEqual([]);
    expect(genou.entries.map((entry) => entry.sessionId)).toEqual(["s-a", "s-b"]);
    expect(genou.entries.map((entry) => entry.id)).not.toEqual(["e-a", "e-b"]);
    // « pendant N » : nombre inchangé.
    expect(hanche.id).not.toBe(forId);
    expect(hanche.repetition?.end).toEqual({ kind: "FOR", count: 3 });
    // Routines et programme d'origine non touchés.
    expect(await routines.get(routineId)).toEqual(before);
    expect(await programs.getProgram(program.id)).toEqual(program);
  });

  it("début avant aujourd'hui ou nom vide : refusé, rien n'est écrit", async () => {
    programs = transactional();
    const program = await createProgram();
    expect(await programs.duplicateProgram(program.id, { name: "  ", startDate: "2030-08-09", phaseTheme: "DOUX" })).toEqual({ status: "INVALID", issues: ["NAME_REQUIRED", "START_BEFORE_TODAY"] });
    expect(await programs.listPrograms()).toHaveLength(1);
  });
});

describe("suppression (D-547 ; Hermann, 21/11/2026, point 3)", () => {
  it("sans exécution : le programme est supprimé ; avec ses routines, les routines sans historique aussi", async () => {
    const program = await createProgram();
    const routineId = await createRoutine({ programId: program.id } as Partial<RoutineDraft>);
    expect(await programs.deletionPlan(program.id)).toEqual({ history: false, slotCount: 8, canKeepRoutines: true });
    expect(await programs.deleteProgram(program.id, "WITH_ROUTINES")).toBe("DELETED");
    expect(await programs.getProgram(program.id)).toBeNull();
    expect(await planning.getRoutine(routineId)).toBeNull();
  });

  it("avec historique, avec ses routines : créneaux non commencés supprimés, programme Terminé, exécutions conservées", async () => {
    const program = await createProgram();
    const routineId = await createRoutine({ programId: program.id } as Partial<RoutineDraft>);
    await launch(routineId, "2030-08-05T08:00", "x1");
    expect(await count("SELECT COUNT(*) AS count FROM executions WHERE program_id = ?", [program.id])).toBe(1);
    expect(await programs.deletionPlan(program.id)).toEqual({ history: true, slotCount: 7, canKeepRoutines: true });
    expect(await programs.deleteProgram(program.id, "WITH_ROUTINES")).toBe("TERMINATED");
    const terminated = await programs.getProgram(program.id);
    expect(terminated?.terminatedAt).toBe(NOW.toISOString());
    expect(programStatus(terminated!, "2030-08-10")).toBe("TERMINATED");
    // Règle du Journal : la routine avec historique reste, sans créneau non commencé.
    const routine = await planning.getRoutine(routineId);
    expect(routine).not.toBeNull();
    expect((await planning.deletionPlan(routineId))?.count).toBe(0);
    expect(await planning.upcomingSlotCount(routineId)).toBe(0);
    expect(await count("SELECT COUNT(*) AS count FROM executions")).toBe(1);
  });

  it("avec historique, en gardant les routines : toutes détachées, aucun créneau supprimé, programme Terminé", async () => {
    const program = await createProgram();
    const started = await createRoutine({ programId: program.id } as Partial<RoutineDraft>);
    const other = await createRoutine({
      name: "Hanche",
      programId: program.id,
      entries: [{ id: "e-h", sessionId: "s-h", frequency: EVERY_TIME }],
    } as Partial<RoutineDraft>);
    await launch(started, "2030-08-05T08:00", "x1");
    expect(await programs.deleteProgram(program.id, "KEEP_ROUTINES")).toBe("TERMINATED");
    expect((await planning.getRoutine(started))?.programId).toBeUndefined();
    expect((await planning.getRoutine(other))?.programId).toBeUndefined();
    expect((await planning.deletionPlan(other))?.count).toBe(8);
    // L'historique du programme ne dépend pas du lien routine → programme.
    expect(await count("SELECT COUNT(*) AS count FROM executions WHERE program_id = ?", [program.id])).toBe(1);
  });

  it("sans historique, en gardant les routines : programme supprimé, routines détachées et conservées", async () => {
    const program = await createProgram();
    const routineId = await createRoutine({ programId: program.id } as Partial<RoutineDraft>);
    expect(await programs.deleteProgram(program.id, "KEEP_ROUTINES")).toBe("DELETED");
    const routine = await planning.getRoutine(routineId);
    expect(routine?.programId).toBeUndefined();
    expect((await planning.deletionPlan(routineId))?.count).toBe(8);
  });

  it("« Garder les routines » n'est proposé que si une routine a des créneaux à venir", async () => {
    const program = await createProgram();
    expect((await programs.deletionPlan(program.id))?.canKeepRoutines).toBe(false);
    await createRoutine({ programId: program.id, repetition: null, startDate: "2030-08-05" } as Partial<RoutineDraft>);
    expect(await programs.deletionPlan(program.id)).toEqual({ history: false, slotCount: 1, canKeepRoutines: false });
  });

  it("une exécution lancée avant le rattachement n'entre pas dans l'historique du programme", async () => {
    const routineId = await createRoutine();
    await launch(routineId, "2030-08-05T08:00", "x1");
    const program = await createProgram();
    await programs.attachRoutine(routineId, program.id);
    expect((await programs.deletionPlan(program.id))?.history).toBe(false);
    await launch(routineId, "2030-08-08T08:00", "x2");
    expect((await programs.deletionPlan(program.id))?.history).toBe(true);
    await programs.detachRoutine(routineId);
    expect((await programs.deletionPlan(program.id))?.history).toBe(true);
  });
});

describe("suivi de la douleur (D-551)", () => {
  it("sans accord : état « non utilisé » ; Autoriser enregistre la date", async () => {
    expect(await programs.painConsentAt()).toBeNull();
    expect(await programs.painTrackingState()).toEqual({ kind: "NONE" });
    expect(await programs.grantPainConsent()).toBe(NOW.toISOString());
    const program = await createProgram({ painTracking: true });
    await createProgram({ name: "Trail" });
    const state = await programs.painTrackingState();
    expect(state.kind).toBe("GRANTED");
    if (state.kind === "GRANTED") {
      expect(state.grantedAt).toBe(NOW.toISOString());
      expect(state.programs.map((item) => item.id)).toEqual([program.id]);
    }
  });

  // PROG-CAT-01, point 8 (Hermann, 23/11/2026 : « Oui ») : « Utilisé par N programmes » ne compte que les programmes actifs.
  it("« Utilisé par » : programmes actifs seulement ; le retrait de l'accord vise aussi les terminés", async () => {
    await programs.grantPainConsent();
    const active = await createProgram({ painTracking: true });
    // Période passée : programme terminé.
    const ended = await createProgram({ name: "Trail", painTracking: true, startDate: "2000-01-01", endDate: "2000-01-31" });
    const state = await programs.painTrackingState();
    if (state.kind !== "GRANTED") throw new Error(state.kind);
    expect(state.activePrograms.map((item) => item.id)).toEqual([active.id]);
    expect(state.programs.map((item) => item.id).sort()).toEqual([active.id, ended.id].sort());
  });

  it("Retirer mon accord efface la date et désactive le suivi dans tous les programmes", async () => {
    await programs.grantPainConsent();
    const first = await createProgram({ painTracking: true });
    const second = await createProgram({ name: "Trail", painTracking: true });
    await programs.withdrawPainConsent();
    expect(await programs.painConsentAt()).toBeNull();
    expect((await programs.getProgram(first.id))?.painTracking).toBe(false);
    expect((await programs.getProgram(second.id))?.painTracking).toBe(false);
    expect(await programs.painTrackingState()).toEqual({ kind: "NONE" });
  });

  it("relevés : aucun stockage aujourd'hui (saisie hors périmètre) — « Effacer mes relevés » grisé", async () => {
    expect(await programs.painReadingCount()).toBe(0);
  });
});
