import { describe, expect, it } from "@jest/globals";

import type { LocationPort } from "../GpsSpikeController";
import { GpsSpikeRuntime } from "../GpsSpikeRuntime";
import { fixAt } from "../testing/gpsFixtures";

function port(started: boolean) {
  const state = { started, stops: 0 };
  const value: LocationPort = {
    getPermission: async () => ({ foreground: "granted", background: "granted", precise: true }),
    start: async () => {
      state.started = true;
    },
    stop: async () => {
      state.started = false;
      state.stops += 1;
    },
    hasStarted: async () => state.started,
  };
  return { state, value };
}

describe("Spike GPS — runtime de la tâche sans interface (Issue #465, R1 F4)", () => {
  it("rappel sans pont inscrit (application lancée sans vue) : points ignorés, suivi orphelin arrêté, idempotent", async () => {
    const runtime = new GpsSpikeRuntime();
    const location = port(true);
    runtime.setPort(location.value);
    await runtime.onLocations([fixAt(1000, 0)]);
    await runtime.onLocations([fixAt(2000, 5)]);
    expect(location.state.started).toBe(false);
    expect(location.state.stops).toBe(1);
    expect(runtime.orphanCount()).toBe(2);
    await runtime.onTaskError("kCLErrorDenied");
    expect(runtime.journal.entries().map((entry) => entry.kind)).toEqual(["ORPHAN_CALLBACK", "ORPHAN_STOPPED", "ORPHAN_CALLBACK", "ORPHAN_TASK_ERROR"]);
  });

  it("garde de l'écran d'Exécution fausse sans contrôleur", () => {
    expect(new GpsSpikeRuntime().keepsRunning()).toBe(false);
  });

  it("journal exporté sans coordonnées", async () => {
    const runtime = new GpsSpikeRuntime();
    runtime.setPort(port(true).value);
    await runtime.onLocations([fixAt(1000, 0)]);
    expect(runtime.journal.toText(["entête"])).not.toMatch(/48\.8|2\.35|latitude|longitude/);
  });
});
