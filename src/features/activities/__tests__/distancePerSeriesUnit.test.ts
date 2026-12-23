import { describe, expect, it } from "@jest/globals";

import { toggledUnit } from "@/domain/activities/distance";
import {
  readExecutionParameters,
  rowDistanceUnit,
  serializeExecutionParameters,
  type ExecutionParameters,
  type VariableSeries,
} from "@/domain/activities/ExecutionParameters";
import { convertDistanceCellToSystem, openSheetDraft, requestedParameters, setPendingDistanceUnit, setVariable } from "@/domain/activities/ExecutionParametersDraft";
import { uniformParameters, variableParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { applyRowTargetEdit } from "@/features/activities/useSheetKeyboard";

/**
 * Changement validé par Hermann le 08/12/2026 (remplace « une unité par exercice » et la réponse 2 précédente) : « Unité par série :
 * chaque série garde sa propre unité (ex. 400 m · 800 m · 1,2 km). Le bouton d'unité ne s'applique qu'à la série en cours de saisie ;
 * plus aucune conversion des autres séries. »
 */
const M = 1_000_000;
const variableDistance = (): ExecutionParameters => ({
  ...variableParameters({ mode: "DISTANCE", rows: [[400 * M, 30], [800 * M, 30], [1200 * M, 30]] }),
  distance: { unit: "m", measurement: "GPS" },
});

describe("unité par série", () => {
  it("l'unité choisie ne vaut que pour la série saisie ; les autres gardent la leur", () => {
    const draft = openSheetDraft(variableDistance());
    const third = draft.rowIds[2]!;
    const edited = applyRowTargetEdit(setPendingDistanceUnit(draft, "km"), third, "1,2");
    const rows = (requestedParameters(edited).series as { rows: readonly { target: unknown; distanceUnit?: string }[] }).rows;
    expect(rows[2]).toMatchObject({ target: { kind: "NUMBER", value: 1200 * M }, distanceUnit: "km" });
    expect(rows[0]!.distanceUnit).toBeUndefined();
    expect(rows[1]!.distanceUnit).toBeUndefined();
    expect(edited.distance?.unit).toBe("m");
    expect(edited.pendingDistanceUnit).toBeUndefined();
  });

  it("unité propre écrite et relue ; série sans unité propre : celle de l'exercice", () => {
    const base = variableDistance();
    const mixed: ExecutionParameters = {
      ...base,
      series: { kind: "VARIABLE", rows: (base.series as VariableSeries).rows.map((row, index) => (index === 2 ? { ...row, distanceUnit: "km" as const } : row)), workPhases: [] },
    };
    const read = readExecutionParameters(serializeExecutionParameters(mixed));
    const rows = (read.series as { rows: readonly { distanceUnit?: "km" }[] }).rows;
    expect(rows.map((row) => rowDistanceUnit(row, read))).toEqual(["m", "m", "km"]);
  });

  it("Identiques → Variables : chaque série part avec l'unité des identiques ; Variables → Identiques : unité de la première série", () => {
    const uniform: ExecutionParameters = { ...uniformParameters({ mode: "DISTANCE", count: 2, target: 2 * 1000 * M, pauseSeconds: 0 }), distance: { unit: "km", measurement: "MANUAL" } };
    const toVariable = setVariable(openSheetDraft(uniform), true);
    expect(toVariable.rows.map((row) => row.distanceUnit)).toEqual(["km", "km"]);
    const firstInMiles = { ...toVariable, rows: toVariable.rows.map((row, index) => (index === 0 ? { ...row, distanceUnit: "mi" as const } : row)) };
    expect(setVariable(firstInMiles, false).distance?.unit).toBe("mi");
  });

  it("appui long, choix du système (recette du 08/12/2026) : longueur gardée, unité la plus lisible du système choisi, autres séries inchangées", () => {
    const draft = openSheetDraft(variableDistance());
    const imperial = convertDistanceCellToSystem(draft, 2, "IMPERIAL");
    expect(imperial.rows[2]).toMatchObject({ target: { kind: "NUMBER", value: 1200 * M }, distanceUnit: "yd" });
    expect(imperial.rows[0]!.distanceUnit).toBeUndefined();
    const far = convertDistanceCellToSystem({ ...draft, rows: draft.rows.map((row, index) => (index === 0 ? { ...row, target: { kind: "NUMBER" as const, value: 2000 * M } } : row)) }, 0, "IMPERIAL");
    expect(far.rows[0]!.distanceUnit).toBe("mi");
    expect(convertDistanceCellToSystem(imperial, 2, "METRIC").rows[2]!.distanceUnit).toBe("km");
  });

  it("bouton d'unité : toucher bascule m ↔ km (yd ↔ mi en impérial) ; depuis une autre unité, la première des deux", () => {
    expect(toggledUnit("METRIC", "m")).toBe("km");
    expect(toggledUnit("METRIC", "km")).toBe("m");
    expect(toggledUnit("METRIC", "mi")).toBe("m");
    expect(toggledUnit("IMPERIAL", "yd")).toBe("mi");
    expect(toggledUnit("IMPERIAL", "mi")).toBe("yd");
    expect(toggledUnit("IMPERIAL", "ft")).toBe("yd");
  });
});
