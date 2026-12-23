import { describe, expect, it } from "@jest/globals";

import { manualLevelPassOffer } from "../manualLevelPass";
import type { RoutineLevelEditor, RoutineLevelService } from "../RoutineLevelService";

const level = (id: string, position: number) => ({ id, routineId: "r", position, name: null, passValue: null, passUnit: null });
const eligible = { elementId: "pont", elementKind: "EXERCISE", elementName: "Pont fessier", parameterKey: "TARGET", reference: { kind: "NUMBER", value: 16 }, mode: "REPETITIONS" };

function service(nature: string, activeId: string | null, routineId: string | null = "r"): RoutineLevelService {
  const levels = [level("L1", 1), level("L2", 2), level("L3", 3)];
  const editor = {
    sessions: [{ sessionId: "s", name: "Séance", parameters: [eligible] }],
    view: {
      nature,
      activeLevel: levels.find((item) => item.id === activeId) ?? null,
      state: {
        levels,
        parameters: [{ id: "p", routineId: "r", sessionId: "s", elementId: "pont", parameterKey: "TARGET", addedOn: "2030-10-01", lastReference: null, position: 1 }],
        values: new Map([
          ["L2", new Map([["p", { kind: "NUMBER", value: 18 }]])],
          ["L3", new Map([["p", { kind: "NUMBER", value: 20 }]])],
        ]),
      },
    },
  } as unknown as RoutineLevelEditor;
  return { routineOfExecution: async () => routineId, editor: async () => editor } as unknown as RoutineLevelService;
}

describe("D-710 — offre de passage manuel à la synthèse de séance", () => {
  it("mode Manuellement avec un palier suivant : rang et ce qui change", async () => {
    expect(await manualLevelPassOffer(service("MANUAL", "L2"), "e", "2030-10-10")).toEqual({ routineId: "r", rank: 3, detail: "Pont fessier : 18 → 20 rép." });
  });
  it("aucune offre : autre mode, dernier palier, séance hors routine", async () => {
    expect(await manualLevelPassOffer(service("SESSIONS", "L2"), "e", "2030-10-10")).toBeNull();
    expect(await manualLevelPassOffer(service("MANUAL", "L3"), "e", "2030-10-10")).toBeNull();
    expect(await manualLevelPassOffer(service("MANUAL", "L2", null), "e", "2030-10-10")).toBeNull();
  });
});
