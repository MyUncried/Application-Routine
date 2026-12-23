import { afterEach, describe, expect, it, jest } from "@jest/globals";

/** Mission PERFORMANCE-LATENCES (08/12/2026) : traces de latence désactivées par défaut, activées par variable de Metro. */
describe("traces de latence", () => {
  const original = process.env.EXPO_PUBLIC_KODJO_TRACE_LATENCES;
  afterEach(() => {
    if (original === undefined) delete process.env.EXPO_PUBLIC_KODJO_TRACE_LATENCES;
    else process.env.EXPO_PUBLIC_KODJO_TRACE_LATENCES = original;
    jest.restoreAllMocks();
  });

  const load = () => {
    let module: typeof import("@/shared/utils/latencyTrace") | undefined;
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- module rechargé après le choix de la variable
      module = require("@/shared/utils/latencyTrace") as typeof import("@/shared/utils/latencyTrace");
    });
    return module!;
  };

  it("sans la variable : aucune trace", () => {
    delete process.env.EXPO_PUBLIC_KODJO_TRACE_LATENCES;
    const log = jest.spyOn(console, "log").mockImplementation(() => undefined);
    const { LATENCY_TRACE_ENABLED, traceLatency } = load();
    traceLatency("Agenda : appui sur le jour 2026-12-08", { press: true });
    traceLatency("Agenda : premier événement de défilement");
    expect(LATENCY_TRACE_ENABLED).toBe(false);
    expect(log).not.toHaveBeenCalled();
  });

  it("avec EXPO_PUBLIC_KODJO_TRACE_LATENCES=1 : ligne [latence] horodatée, écart depuis le dernier appui", () => {
    process.env.EXPO_PUBLIC_KODJO_TRACE_LATENCES = "1";
    const log = jest.spyOn(console, "log").mockImplementation(() => undefined);
    const now = jest.spyOn(performance, "now");
    now.mockReturnValueOnce(1000).mockReturnValueOnce(1180);
    const { traceLatency } = load();
    traceLatency("Agenda : appui sur le jour 2026-12-08", { press: true });
    traceLatency("Agenda : premier événement de défilement");
    expect(log.mock.calls.map((call) => call[0])).toEqual([
      "[latence] 1000 ms Agenda : appui sur le jour 2026-12-08 (+0 ms depuis l'appui)",
      "[latence] 1180 ms Agenda : premier événement de défilement (+180 ms depuis l'appui)",
    ]);
  });
});
