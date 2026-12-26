import { beforeEach, describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import { referenceValue } from "@/domain/planning/levelApplication";
import type { StructuredSession } from "@/domain/sessions/SessionRepository";
import { initializeDatabase } from "@/infrastructure/database/initializeDatabase";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

import { ExecutionService, launchContextKey } from "../ExecutionService";

/**
 * Lot 5, étape 5B — préparation avec contexte (P5-A) : palier appliqué avant le figement (P5A-2, P5A-10), séance de référence
 * intacte, paramètre écarté signalé (P5A-11), reprise relue sans préparation (P5A-8), lien porté par la séance préparée (P5A-9).
 */

const T0 = Date.UTC(2030, 7, 10, 8, 0, 0);

describe("ExecutionService — palier appliqué au lancement", () => {
  let raw: NodeSqliteDatabase;
  let ids = 0;
  const clock = { ms: T0, nowMs: () => clock.ms };
  const reference: StructuredSession = structuredSession(
    { elements: [{ kind: "EXERCISE", exercise: exerciseActivity("A", repetitionParameters(10, 3, 60)) }], stopPoints: [] },
    { initialCountdownSeconds: 5, finalPhaseSeconds: 3 },
  );
  let loads = 0;
  const service = () =>
    new ExecutionService({
      repository: new SqliteExecutionRepository(raw),
      clock,
      scheduler: { setTimeout: () => 0, clearTimeout: () => undefined },
      newId: () => `exec-${(ids += 1)}`,
      loadSession: async () => {
        loads += 1;
        return reference;
      },
      onSignal: () => undefined,
    });

  beforeEach(async () => {
    raw = NodeSqliteDatabase.openInMemory();
    await initializeDatabase(raw);
    ids = 0;
    loads = 0;
  });

  it("P5A-2 / P5A-10 : valeurs du palier dans l'aperçu et l'instantané enregistré ; référence intacte", async () => {
    const execution = service();
    const prepared = await execution.prepare("session-1", {
      link: null,
      level: { levelId: "L2", assignments: [{ elementId: "A", parameterKey: "SERIES_COUNT", value: 5 }] },
    });
    if (prepared.status !== "ready") throw new Error("not ready");
    expect(prepared.context?.dropped).toEqual([]);
    await execution.start(prepared);
    const row = await raw.getFirstAsync<{ snapshot_json: string }>("SELECT snapshot_json FROM executions");
    expect(row!.snapshot_json).toBe(JSON.stringify(prepared.stored ?? prepared.snapshot));
    expect(referenceValue(reference, { elementId: "A", parameterKey: "SERIES_COUNT" })).toBe(3);
    const plain = await service().prepare("session-1");
    if (plain.status !== "ready") throw new Error("not ready");
    expect(JSON.stringify(plain.stored)).not.toBe(JSON.stringify(prepared.stored));
  });

  it("D-711 : semaine allégée — séries du palier de charge réduites (4 → 2 à −50 %), après le palier ; empreinte du contexte distincte", async () => {
    const levelled = (value: number) => ({ levelId: "L2", assignments: [{ elementId: "A", parameterKey: "SERIES_COUNT" as const, value }] });
    const light = await service().prepare("session-1", { link: null, level: levelled(4), deloadPercent: 50 });
    const two = await service().prepare("session-1", { link: null, level: levelled(2) });
    if (light.status !== "ready" || two.status !== "ready") throw new Error("not ready");
    expect(JSON.stringify(light.stored)).toBe(JSON.stringify(two.stored));
    // Sans palier : valeurs de la routine réduites. D-720 (26/12/2026) : 3 × 10 → 2 séries (67 %), puis l'objectif (10 → 8 rép.).
    // [3 → 2 séries seulement — remplacé.]
    const plain = await service().prepare("session-1", { link: null, level: null, deloadPercent: 50 });
    const twoOfEight = await service().prepare("session-1", { link: null, level: { levelId: "L2", assignments: [{ elementId: "A", parameterKey: "SERIES_COUNT" as const, value: 2 }, { elementId: "A", parameterKey: "TARGET" as const, value: { kind: "NUMBER", value: 8 } }] } });
    if (plain.status !== "ready" || twoOfEight.status !== "ready") throw new Error("not ready");
    expect(JSON.stringify(plain.stored)).toBe(JSON.stringify(twoOfEight.stored));
    expect(launchContextKey({ link: null, level: levelled(4), deloadPercent: 50 } as Parameters<typeof launchContextKey>[0])).not.toBe(launchContextKey({ link: null, level: levelled(4) }));
    expect(referenceValue(reference, { elementId: "A", parameterKey: "SERIES_COUNT" })).toBe(3);
  });

  it("P5A-11 : paramètre inapplicable écarté et porté par la séance préparée", async () => {
    const prepared = await service().prepare("session-1", {
      link: null,
      level: { levelId: "L2", assignments: [{ elementId: "gone", parameterKey: "ROUNDS", value: 4 }] },
    });
    if (prepared.status !== "ready") throw new Error("not ready");
    expect(prepared.context?.dropped).toEqual([{ elementId: "gone", parameterKey: "ROUNDS" }]);
  });

  it("P5A-8 : la reprise relit l'instantané enregistré sans nouvelle préparation", async () => {
    const first = service();
    const prepared = await first.prepare("session-1", { link: null, level: { levelId: "L2", assignments: [{ elementId: "A", parameterKey: "SERIES_COUNT", value: 5 }] } });
    if (prepared.status !== "ready") throw new Error("not ready");
    await first.start(prepared);
    const before = loads;
    const second = service();
    await second.resumeRecovered(first.current()!.executionId);
    expect(loads).toBe(before);
    expect(second.current()!.plan).toEqual(prepared.plan);
  });

  it("P5A-5 / P5A-9 : empreinte du contexte (lien et palier)", () => {
    const link = { routineId: "r", occurrenceKey: "2030-08-10T08:00", rank: 1 };
    const level = { levelId: "L2", assignments: [] };
    expect(launchContextKey({ link, level })).toBe(launchContextKey({ link: { ...link }, level: { ...level } }));
    expect(launchContextKey({ link, level })).not.toBe(launchContextKey({ link, level: { levelId: "L3", assignments: [] } }));
    expect(launchContextKey({ link, level })).not.toBe(launchContextKey({ link: { ...link, occurrenceKey: "2030-08-11T08:00" }, level }));
  });
});
