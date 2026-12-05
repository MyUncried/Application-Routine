import { describe, expect, it } from "@jest/globals";

import { distanceObjective, fromMeters, MAX_OBJECTIVE_METERS, toMeters } from "../distanceUnits";

describe("Spike GPS — unités de distance (Issue #465)", () => {
  it("convertit m, km, ft, yd, mi en mètres et retour", () => {
    expect(toMeters(1, "km")).toBe(1000);
    expect(toMeters(1, "mi")).toBeCloseTo(1609.344, 6);
    expect(toMeters(3, "ft")).toBeCloseTo(0.9144, 9);
    expect(toMeters(1, "yd")).toBeCloseTo(0.9144, 9);
    for (const unit of ["m", "km", "ft", "yd", "mi"] as const) expect(fromMeters(toMeters(12.5, unit), unit)).toBeCloseTo(12.5, 9);
  });

  it("objectif : valeur et unité d'origine conservées, mètres calculés, bornes 1 m – 180 km", () => {
    expect(distanceObjective(400, "m")).toEqual({ value: 400, unit: "m", meters: 400 });
    expect(distanceObjective(1, "mi")).toEqual({ value: 1, unit: "mi", meters: 1609.344 });
    expect(distanceObjective(1, "m")?.meters).toBe(1);
    expect(distanceObjective(180, "km")?.meters).toBe(MAX_OBJECTIVE_METERS);
    expect(distanceObjective(180.001, "km")).toBeNull();
    expect(distanceObjective(3, "ft")).toBeNull(); // 0,9144 m < 1 m
    expect(distanceObjective(0, "m")).toBeNull();
    expect(distanceObjective(-5, "km")).toBeNull();
    expect(distanceObjective(Number.NaN, "m")).toBeNull();
  });
});
