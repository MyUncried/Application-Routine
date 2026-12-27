import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { EVERY_TIME, type Routine, type RoutineDraft, type RoutineEntry } from "@/domain/planning/Routine";
import type { OccurrenceExecution } from "@/domain/planning/occurrenceExecutions";
import { isRoutineActiveAt, routineOccurrences, withExpiry } from "@/domain/planning/occurrences";
import { buildAgendaGroups } from "@/features/planning/agendaCards";
import { PlanningService } from "@/features/planning/PlanningService";
import { createRoutineBeforeStart } from "@/features/planning/testing/createRoutineBeforeStart";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * D-718 (registre ch. 07 ; recette du 27/12/2026, Hermann) — archivage d'une séance utilisée par des routines : routines touchées
 * et sort de chacune, routine à séance unique terminée (jamais supprimée), séance archivée grisée et sautée dans un parcours, hors
 * du « N » du tableau de bord, restauration. Une suite verte ne remplace pas la recette sur iPhone.
 */

const entry = (sessionId: string, id = `e-${sessionId}`): RoutineEntry => ({ id, sessionId, frequency: EVERY_TIME });
const at = (day: number, hours: number, minutes = 0) => new Date(2030, 7, day, hours, minutes);
const daily = (until: string) => ({ unit: "DAY" as const, every: 1, weekdays: [], end: { kind: "UNTIL" as const, date: until } });

describe("PlanningService — D-718", () => {
  let database: NodeSqliteDatabase;
  let planning: PlanningService;
  let linked: OccurrenceExecution[];
  let ids: number;
  let entryIds: number;
  let now: Date;

  const create = async (patch: Partial<RoutineDraft>) => {
    const base: RoutineDraft = { name: "R", startDate: "2030-08-05", time: "08:00", repetition: daily("2030-08-20"), entries: [entry("s-a")], ...patch };
    const result = await createRoutineBeforeStart(planning, { ...base, entries: base.entries.map((item) => ({ ...item, id: `${item.id}-${++entryIds}` })) });
    if (result.status !== "SAVED") throw new Error(result.status);
    return result.routine;
  };

  beforeEach(async () => {
    database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database);
    linked = [];
    ids = 0;
    entryIds = 0;
    now = at(10, 12);
    planning = new PlanningService({
      repository: new SqliteRoutineRepository(database),
      newId: () => `r${++ids}`,
      now: () => now,
      occurrenceExecutions: () => Promise.resolve(linked),
    });
  });

  afterEach(() => database.close());

  it("routines touchées : seules les actives qui portent la séance ; « terminée » sans autre séance active, sinon « continue »", async () => {
    const single = await create({ name: "Course Tabata" });
    const parcours = await create({ name: "Air squat + Renforcement", entries: [entry("s-a"), entry("s-b")] });
    await create({ name: "Autre", entries: [entry("s-b")] });
    // Terminée (plus aucun créneau à venir ni rattrapable) : pas concernée.
    await create({ name: "Finie", startDate: "2030-07-20", repetition: daily("2030-07-21") });
    const impact = await planning.archiveImpact("s-a", new Set(["s-a", "s-b"]));
    expect(impact).toEqual([
      { routineId: single.id, name: "Course Tabata", ends: true },
      { routineId: parcours.id, name: "Air squat + Renforcement", ends: false },
    ]);
    // Parcours dont l'autre séance est déjà archivée : terminé (toutes ses séances archivées).
    expect((await planning.archiveImpact("s-a", new Set(["s-a"]))).map((item) => item.ends)).toEqual([true, true]);
    // Séance utilisée par aucune routine : rien.
    expect(await planning.archiveImpact("s-z", new Set(["s-z"]))).toEqual([]);
  });

  it("routine à séance unique terminée : créneaux à venir retirés, créneaux passés, exécutions et rattachement conservés, jamais supprimée", async () => {
    const routine = await create({ name: "Course Tabata", programId: null });
    // Créneau du 6 exécuté ; ceux du 5, 7 et 8 expirés ; celui du 9 rattrapable ; 10 (12 h passé) rattrapable ; à venir ensuite.
    // Une fois le 9 et le 10 retirés, le 7 et le 8 redeviendraient rattrapables (D-540 : délai jusqu'au créneau suivant) : retirés
    // aussi ; le 5, expiré avant le 6 exécuté, reste.
    linked = [{ executionId: "x", routineId: routine.id, occurrenceKey: "2030-08-06T08:00", rank: 1, startedAt: at(6, 8).toISOString(), businessStatus: "COMPLETED" }];
    expect(await planning.endRoutine(routine.id)).toBe(true);
    const ended = await planning.getRoutine(routine.id);
    expect(ended).not.toBeNull();
    expect(ended!.entries.map((item) => item.sessionId)).toEqual(["s-a"]);
    const isStarted = (_: string, key: string) => key === "2030-08-06T08:00";
    expect(isRoutineActiveAt(ended!, now, isStarted)).toBe(false);
    const kept = withExpiry(routineOccurrences(ended!, isStarted), now);
    expect(kept.map((occurrence) => [occurrence.key, occurrence.started, occurrence.expired === true])).toEqual([
      ["2030-08-05T08:00", false, true],
      ["2030-08-06T08:00", true, false],
    ]);
    expect(ended!.repetition?.end).toEqual({ kind: "UNTIL", date: "2030-08-10" });
  });

  it("routine jamais commencée, qui commence plus tard : terminée sans être supprimée", async () => {
    const routine = await create({ startDate: "2030-08-15" });
    await planning.endRoutine(routine.id);
    const ended = await planning.getRoutine(routine.id);
    expect(ended).not.toBeNull();
    expect(isRoutineActiveAt(ended!, now)).toBe(false);
    expect(routineOccurrences(ended!)).toEqual([]);
  });

  it("créneau unique à venir (sans répétition) : retiré, la routine reste, terminée", async () => {
    const routine = await create({ startDate: "2030-08-12", repetition: null });
    await planning.endRoutine(routine.id);
    const ended = await planning.getRoutine(routine.id);
    expect(ended).not.toBeNull();
    expect(isRoutineActiveAt(ended!, now)).toBe(false);
  });

  it("tableau de bord : la séance archivée non réalisée sort du « N » ; réalisée avant son archivage, elle reste comptée", async () => {
    const routine = await create({ entries: [entry("s-a"), entry("s-b")], startDate: "2030-08-09", repetition: daily("2030-08-11") });
    // 9 : les deux séances faites (rangs 1 et 2) ; 10 : s-a archivée, s-b lancée seule au rang 1 (la séance archivée est sautée).
    linked = [
      { executionId: "a9", routineId: routine.id, occurrenceKey: "2030-08-09T08:00", rank: 1, sessionId: "s-a", startedAt: at(9, 8).toISOString(), businessStatus: "COMPLETED" },
      { executionId: "b9", routineId: routine.id, occurrenceKey: "2030-08-09T08:00", rank: 2, sessionId: "s-b", startedAt: at(9, 9).toISOString(), businessStatus: "COMPLETED" },
      { executionId: "b10", routineId: routine.id, occurrenceKey: "2030-08-10T08:00", rank: 1, sessionId: "s-b", startedAt: at(10, 8).toISOString(), businessStatus: "PARTIAL" },
    ];
    const routines = await planning.listRoutines();
    expect(await planning.periodProgress(routines, "2030-08-09", "2030-08-11")).toEqual({ done: 3, total: 6 });
    const archived = (sessionId: string) => sessionId === "s-a";
    // 9 : 2 / 2 ; 10 : s-b faite (1 / 1) ; 11 : s-b à faire (0 / 1).
    expect(await planning.periodProgress(routines, "2030-08-09", "2030-08-11", archived)).toEqual({ done: 3, total: 4 });
  });
});

describe("Agenda — séance archivée d'un parcours (D-718)", () => {
  const projection = (id: string, name: string, status: "ACTIVE" | "ARCHIVED" = "ACTIVE") =>
    ({ id, name, status, duration: { kind: "exact", seconds: 600 }, bodyZoneIds: [], categories: [], tree: [] }) as unknown as SessionCatalogueProjection;
  const routine: Routine = {
    id: "r",
    name: "Air squat + Renforcement",
    startDate: "2030-08-05",
    time: "08:00",
    repetition: null,
    entries: [entry("s-a"), entry("s-b")],
    exclusions: [],
    reminderMinutes: null,
    createdAt: "t",
    updatedAt: "t",
  };
  const build = (projections: ReadonlyMap<string, SessionCatalogueProjection>, nowAt = at(4, 9)) =>
    buildAgendaGroups({
      occurrences: withExpiry(routineOccurrences(routine), nowAt),
      executions: [],
      projections,
      isPlannable: (id) => projections.get(id)?.status === "ACTIVE",
      isArchived: (id) => projections.get(id)?.status === "ARCHIVED",
      routineFilter: null,
      now: nowAt.getTime(),
      parcoursRoutines: new Set(["r"]),
      view: "agenda",
    });

  it("première séance archivée : grisée « archivée », sans action ; la suivante porte l'heure et lance le parcours (rang 1)", () => {
    const groups = build(new Map([["s-a", projection("s-a", "Air squat", "ARCHIVED")], ["s-b", projection("s-b", "Renforcement")]]));
    const [group] = groups.get("2030-08-05")!;
    expect(group!.parcours).toBe(true);
    expect(group!.cards.map((card) => [card.title, card.archived === true, card.action, card.timeLabel, card.position])).toEqual([
      ["Air squat", true, null, "—", 0],
      ["Renforcement", false, "START_CHAIN", "8h00", 1],
    ]);
  });

  it("restauration : la séance redevient disponible dans le parcours", () => {
    const groups = build(new Map([["s-a", projection("s-a", "Air squat")], ["s-b", projection("s-b", "Renforcement")]]));
    expect(groups.get("2030-08-05")![0]!.cards.map((card) => [card.archived === true, card.action])).toEqual([
      [false, "START_CHAIN"],
      [false, null],
    ]);
  });

  it("séance archivée d'un créneau passé : ni « Démarrer » ni « Rattraper » (expirée)", () => {
    const groups = build(new Map([["s-a", projection("s-a", "Air squat", "ARCHIVED")], ["s-b", projection("s-b", "Renforcement")]]), at(5, 12));
    expect(groups.get("2030-08-05")![0]!.cards.map((card) => [card.archived === true, card.status, card.action])).toEqual([
      [true, "EXPIRED", null],
      [false, "MISSED", "START_CHAIN"],
    ]);
  });

  it("sans `isArchived` (Plan, programme) : séance archivée masquée, comme avant", () => {
    const projections = new Map([["s-a", projection("s-a", "Air squat", "ARCHIVED")], ["s-b", projection("s-b", "Renforcement")]]);
    const groups = buildAgendaGroups({
      occurrences: withExpiry(routineOccurrences(routine), at(4, 9)),
      executions: [],
      projections,
      isPlannable: (id) => projections.get(id)?.status === "ACTIVE",
      routineFilter: null,
      now: at(4, 9).getTime(),
      parcoursRoutines: new Set(["r"]),
      view: "agenda",
    });
    expect(groups.get("2030-08-05")![0]!.cards.map((card) => card.title)).toEqual(["Renforcement"]);
  });
});
