import { beforeEach, describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { compileExecutablePlan } from "@/domain/execution/plan";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import type { StructuredSession } from "@/domain/sessions/SessionRepository";
import { createSessionSnapshot, SESSION_SNAPSHOT_FORMAT_VERSION } from "@/domain/sessions/sessionSnapshot";
import { initializeDatabase } from "@/infrastructure/database/initializeDatabase";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

import { ExecutionService } from "../ExecutionService";

/**
 * Lot « Format objet », étape 3 — l'instantané d'une exécution est écrit en version 2 (structure à Formats) ; une exécution
 * enregistrée avant la mise à jour (instantané v1) reprend sur son plan d'origine (Q6, D-625 (7)).
 */

const T0 = Date.UTC(2026, 11, 2, 18, 0, 0);

class FakeClock {
  ms = T0;
  nowMs = () => this.ms;
}

class FakeScheduler {
  timers: { callback: () => void; at: number; id: number }[] = [];
  private next = 0;
  constructor(private readonly clock: FakeClock) {}
  setTimeout = (callback: () => void, delayMs: number) => {
    const id = (this.next += 1);
    this.timers.push({ callback, at: this.clock.ms + delayMs, id });
    return id;
  };
  clearTimeout = (handle: unknown) => {
    this.timers = this.timers.filter((timer) => timer.id !== handle);
  };
}

/** For time « à la suite » d'avant (circuit porteur groupé, 2 mouvements, 3 séries) : déroulé changé par sa conversion (D-626 (4)). */
function forTimeSequence(): StructuredSession {
  const member = (id: string) => exerciseActivity(id, repetitionParameters(10, 3, 0), { format: { key: "FOR_TIME", settings: {} } });
  return structuredSession(
    {
      elements: [
        {
          kind: "CIRCUIT",
          circuit: { id: "ft", repeatCount: 3, nature: "TOURS", format: { key: "FOR_TIME", settings: { timeCapSeconds: 900, restBetweenRoundsSeconds: 0 } }, originModel: "FOR_TIME", exercises: [member("a"), member("b")] },
        },
      ],
      stopPoints: [],
    },
    { initialCountdownSeconds: 5, finalPhaseSeconds: 3 },
  );
}

describe("ExecutionService — instantané d'exécution (lot « Format objet », étape 3)", () => {
  let raw: NodeSqliteDatabase;
  let clock: FakeClock;
  let ids: number;
  const service = (session: StructuredSession) =>
    new ExecutionService({
      repository: new SqliteExecutionRepository(raw),
      clock,
      scheduler: new FakeScheduler(clock),
      newId: () => `exec-${(ids += 1)}`,
      loadSession: async () => session,
      onSignal: () => undefined,
    });

  beforeEach(async () => {
    raw = NodeSqliteDatabase.openInMemory();
    await initializeDatabase(raw);
    clock = new FakeClock();
    ids = 0;
  });

  it("le lancement enregistre un instantané v2 ; la reprise le recompile à l'identique", async () => {
    const session = structuredSession(
      { elements: [{ kind: "EXERCISE", exercise: exerciseActivity("A", repetitionParameters(12, 2, 30), { postActivityRecoverySeconds: 20 }) }], stopPoints: [] },
      { initialCountdownSeconds: 5, finalPhaseSeconds: 3 },
    );
    const first = service(session);
    const prepared = await first.prepare("session-1");
    if (prepared.status !== "ready") throw new Error("not ready");
    await first.start(prepared);
    const row = await raw.getFirstAsync<{ snapshot_json: string; snapshot_version: number }>("SELECT snapshot_json, snapshot_version FROM executions");
    expect(row?.snapshot_version).toBe(SESSION_SNAPSHOT_FORMAT_VERSION);
    expect(JSON.parse(row!.snapshot_json).snapshotVersion).toBe(SESSION_SNAPSHOT_FORMAT_VERSION);
    const second = service(session);
    const executionId = first.current()!.executionId;
    await second.resumeRecovered(executionId);
    expect(second.current()!.plan).toEqual(prepared.plan);
  });

  it("Q6 : une exécution enregistrée avant la mise à jour (instantané v1) reprend exactement sur son plan d'origine", async () => {
    const session = forTimeSequence();
    const first = service(session);
    const prepared = await first.prepare("session-1");
    if (prepared.status !== "ready") throw new Error("not ready");
    await first.start(prepared);
    const executionId = first.current()!.executionId;
    // Exécution d'avant la mise à jour : instantané v1 tel que l'ancienne version l'écrivait.
    const v1 = createSessionSnapshot(session);
    await raw.runAsync("UPDATE executions SET snapshot_json = ?, snapshot_version = 1 WHERE id = ?", [JSON.stringify(v1), executionId]);
    const second = service(session);
    expect((await second.findRecovery())?.sessionName).toBe(session.name);
    await second.resumeRecovered(executionId);
    expect(second.current()!.plan).toEqual(compileExecutablePlan(JSON.parse(JSON.stringify(v1))));
    // Le plan d'une nouvelle exécution (instantané v2, D-626 (4)) est différent : la reprise n'a pas emprunté la conversion.
    expect(second.current()!.plan).not.toEqual(prepared.plan);
  });
});
