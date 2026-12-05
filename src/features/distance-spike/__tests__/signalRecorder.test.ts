import { describe, expect, it } from "@jest/globals";

import { gpsSpikeRuntime } from "../GpsSpikeRuntime";
import { SignalRecorder } from "../signalRecorder";

describe("Spike GPS — observation des signaux (Issue #465, R1 F1)", () => {
  it("pulse() instrumenté : même méthode appelée, mêmes arguments et retour ; écarts > 1,5 s relevés sans rattrapage", () => {
    let now = 0;
    const recorder = new SignalRecorder(() => now);
    const calls: unknown[] = [];
    const service = {
      pulse(atMs?: number) {
        calls.push(atMs);
        return ["signal"];
      },
    };
    recorder.instrumentPulse(service);
    gpsSpikeRuntime.journal.clear();
    expect(service.pulse(5)).toEqual(["signal"]);
    now = 250;
    service.pulse();
    now = 4250;
    service.pulse();
    expect(calls).toEqual([5, undefined, undefined]);
    expect(recorder.pulses).toBe(3);
    expect(recorder.pulseGaps).toBe(1);
    expect(recorder.maxPulseGapMs).toBe(4000);
    expect(gpsSpikeRuntime.journal.entries().map((entry) => entry.kind)).toEqual(["PULSE_GAP"]);
  });
});
