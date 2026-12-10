import { describe, expect, it } from "@jest/globals";

import {
  correctedDistanceResult,
  gpsDistanceResult,
  isValidEnteredDistance,
  manualDistanceResult,
  readDistanceResult,
} from "@/domain/execution/distanceResult";
import type { StepResult } from "@/domain/execution/kernel";

/** Lot 1 Distance / GPS — résultat de distance (D-664, RM-291 ; réponse 5 de Hermann). */

const M = 1_000_000;

describe("résultat de distance : valeur, unité, origine, incomplet", () => {
  it("GPS complet ou incomplet ; repli saisi avec la trace de la distance partielle ; correction sans valeur précédente", () => {
    expect(gpsDistanceResult(400 * M, "m")).toEqual({ micrometres: 400 * M, unit: "m", origin: "GPS" });
    const partial = gpsDistanceResult(238 * M, "m", true);
    expect(partial).toEqual({ micrometres: 238 * M, unit: "m", origin: "GPS", incomplete: true });
    expect(manualDistanceResult(400 * M, "m", partial)).toEqual({ micrometres: 400 * M, unit: "m", origin: "MANUAL", partialMeasured: 238 * M });
    expect(manualDistanceResult(400 * M, "m")).toEqual({ micrometres: 400 * M, unit: "m", origin: "MANUAL" });
    expect(manualDistanceResult(400 * M, "m", gpsDistanceResult(400 * M, "m"))).toEqual({ micrometres: 400 * M, unit: "m", origin: "MANUAL" });
    expect(correctedDistanceResult(380 * M, "m")).toEqual({ micrometres: 380 * M, unit: "m", origin: "CORRECTION" });
  });

  it("0 m est une valeur distincte de « non renseigné » (absence de résultat)", () => {
    expect(readDistanceResult(manualDistanceResult(0, "m"))).toEqual({ micrometres: 0, unit: "m", origin: "MANUAL" });
    const step = { key: "k" } as StepResult;
    expect(step.distanceDone).toBeUndefined();
    expect(isValidEnteredDistance(0)).toBe(true);
    expect(isValidEnteredDistance(500_000)).toBe(false);
  });

  it("aller-retour JSON (payload_json) exact ; données malformées jamais interprétées", () => {
    const value = manualDistanceResult(1_609_344_000, "mi", gpsDistanceResult(800 * M, "mi", true));
    expect(readDistanceResult(JSON.parse(JSON.stringify(value)))).toEqual(value);
    expect(readDistanceResult(undefined)).toBeNull();
    expect(readDistanceResult({ micrometres: 1.5, unit: "m", origin: "GPS" })).toBeNull();
    expect(readDistanceResult({ micrometres: 10, unit: "league", origin: "GPS" })).toBeNull();
    expect(readDistanceResult({ micrometres: 10, unit: "m", origin: "MANUAL", incomplete: true })).toBeNull();
    expect(readDistanceResult({ micrometres: 10, unit: "m", origin: "GPS", partialMeasured: 5 })).toBeNull();
  });
});
