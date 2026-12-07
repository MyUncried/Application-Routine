import { describe, expect, it } from "@jest/globals";

import {
  distanceInputText,
  distanceSystemFromMeasurementSystem,
  formatDistance,
  isDistanceWithinBounds,
  isExactIn,
  MICROMETRES_PER_UNIT,
  nextUnit,
  parseDistanceInput,
  readableUnit,
  scaledValue,
  smallestUnit,
  sumDistances,
  unitCycle,
} from "@/domain/activities/distance";

/**
 * Lot 1 Distance / GPS — unités et conversions (conception § 2 et § 3, RM-285 ; réponses 2, 3 et 7 de Hermann, stockage en
 * micromètres validé le 07/12/2026).
 */

const µm = (value: number, unit: keyof typeof MICROMETRES_PER_UNIT) => {
  const parsed = parseDistanceInput(String(value), unit);
  if (!parsed.ok) throw new Error(`refusé : ${value} ${unit}`);
  return parsed.micrometres;
};

describe("conversions exactes", () => {
  it("6 × 25 yd = 150 yd = 137,16 m exactement (jamais 138 m)", () => {
    const total = sumDistances(Array.from({ length: 6 }, () => µm(25, "yd")));
    expect(total).toBe(137_160_000);
    expect(formatDistance(total, "yd")).toBe("150 yd");
    expect(formatDistance(total, "m")).toBe("137,2 m"); // affichage arrondi à 1 décimale en m
    expect(isExactIn(total, "m")).toBe(false);
  });

  it("toute valeur saisissable est exacte en micromètres", () => {
    // Pas d'une décimale : 0,1 m = 100 000 µm ; 0,001 km = 1 000 µm ; 0,1 ft = 30 480 µm ; 0,1 yd = 91 440 µm ; 0,001 mi = 1 609 344 µm.
    expect(µm(1.1, "m")).toBe(1_100_000);
    expect(µm(1.001, "km")).toBe(1_001_000_000);
    expect(µm(3.4, "ft")).toBe(1_036_320);
    expect(µm(1.1, "yd")).toBe(1_005_840);
    expect(µm(1.001, "mi")).toBe(1_610_953_344);
    for (const [text, unit] of [["1,1", "m"], ["1,001", "km"], ["3,4", "ft"], ["1,1", "yd"], ["1,001", "mi"]] as const) {
      const parsed = parseDistanceInput(text, unit);
      expect(parsed.ok && isExactIn(parsed.micrometres, unit) && distanceInputText(parsed.micrometres, unit) === text).toBe(true);
    }
  });

  it("400 m en ft s'affiche « 1 312,3 ft » ; la longueur exacte redonne « 400 m »", () => {
    const value = µm(400, "m");
    expect(scaledValue(value, "ft")).toBe(13_123);
    expect(formatDistance(value, "ft")).toBe("1 312,3 ft");
    expect(formatDistance(value, "km")).toBe("0,4 km");
    expect(formatDistance(value, "m")).toBe("400 m");
    expect(distanceInputText(value, "ft")).toBe("1312,3");
    expect(formatDistance(value, "m", ".")).toBe("400 m");
    expect(formatDistance(µm(2.4, "km"), "km", ".")).toBe("2.4 km");
  });
});

describe("bornes 1 m – 180 km sur la valeur physique exacte, 0 volontaire", () => {
  it("3 ft et 1 yd sont sous 1 m ; 111,9 mi dépasse 180 km ; 0 admis", () => {
    expect(parseDistanceInput("3", "ft")).toEqual({ ok: false, reason: "OUT_OF_RANGE" });
    expect(parseDistanceInput("1", "yd")).toEqual({ ok: false, reason: "OUT_OF_RANGE" });
    expect(parseDistanceInput("111,9", "mi")).toEqual({ ok: false, reason: "OUT_OF_RANGE" });
    expect(parseDistanceInput("111,846", "mi")).toEqual({ ok: true, micrometres: 111_846 * 1_609_344 });
    expect(parseDistanceInput("1", "m")).toEqual({ ok: true, micrometres: 1_000_000 });
    expect(parseDistanceInput("180", "km")).toEqual({ ok: true, micrometres: 180_000_000_000 });
    expect(parseDistanceInput("180,001", "km")).toEqual({ ok: false, reason: "OUT_OF_RANGE" });
    expect(parseDistanceInput("0", "m")).toEqual({ ok: true, micrometres: 0 });
    expect(parseDistanceInput("999999999999", "m")).toEqual({ ok: false, reason: "OUT_OF_RANGE" });
    expect(isDistanceWithinBounds(0)).toBe(true);
    expect(isDistanceWithinBounds(999_999)).toBe(false);
  });
});

describe("saisie au pavé décimal", () => {
  it("virgule ou point ; décimales au plus 3 en km et mi, 1 en m, ft et yd", () => {
    expect(parseDistanceInput("2,4", "km")).toEqual({ ok: true, micrometres: 2_400_000_000 });
    expect(parseDistanceInput("2.4", "km")).toEqual({ ok: true, micrometres: 2_400_000_000 });
    expect(parseDistanceInput("2,", "km")).toEqual({ ok: true, micrometres: 2_000_000_000 });
    expect(parseDistanceInput(",5", "km")).toEqual({ ok: true, micrometres: 500_000_000 });
    expect(parseDistanceInput("1,234", "mi")).toEqual({ ok: true, micrometres: 1_234 * 1_609_344 });
    expect(parseDistanceInput("1,2345", "km")).toEqual({ ok: false, reason: "DECIMALS" });
    expect(parseDistanceInput("400,25", "m")).toEqual({ ok: false, reason: "DECIMALS" });
    expect(parseDistanceInput("400,5", "m")).toEqual({ ok: true, micrometres: 400_500_000 });
    expect(parseDistanceInput("", "m")).toEqual({ ok: false, reason: "EMPTY" });
    expect(parseDistanceInput(",", "m")).toEqual({ ok: false, reason: "FORMAT" });
    expect(parseDistanceInput("1,2,3", "m")).toEqual({ ok: false, reason: "FORMAT" });
    expect(parseDistanceInput("-4", "m")).toEqual({ ok: false, reason: "FORMAT" });
  });
});

describe("unités du Profil", () => {
  it("défilement : unités du Profil de la plus petite à la plus grande, puis l'autre système", () => {
    expect(unitCycle("METRIC")).toEqual(["m", "km", "ft", "yd", "mi"]);
    expect(unitCycle("IMPERIAL")).toEqual(["ft", "yd", "mi", "m", "km"]);
    expect(nextUnit("METRIC", "mi")).toBe("m");
    expect(nextUnit("IMPERIAL", "mi")).toBe("m");
    expect(nextUnit("IMPERIAL", "km")).toBe("ft");
  });

  it("unité de départ : m en Métrique, ft en Impérial", () => {
    expect(smallestUnit("METRIC")).toBe("m");
    expect(smallestUnit("IMPERIAL")).toBe("ft");
  });

  it("système de mesure d'iOS : metric et uk → Métrique, us → Impérial, absent → Métrique", () => {
    expect(distanceSystemFromMeasurementSystem("metric")).toBe("METRIC");
    expect(distanceSystemFromMeasurementSystem("uk")).toBe("METRIC");
    expect(distanceSystemFromMeasurementSystem("us")).toBe("IMPERIAL");
    expect(distanceSystemFromMeasurementSystem(null)).toBe("METRIC");
  });

  it("résultat mesuré dans l'unité la plus lisible : m puis km, yd puis mi", () => {
    expect(readableUnit(µm(999, "m"), "METRIC")).toBe("m");
    expect(readableUnit(µm(1, "km"), "METRIC")).toBe("km");
    expect(readableUnit(µm(1759, "yd"), "IMPERIAL")).toBe("yd");
    expect(readableUnit(µm(1, "mi"), "IMPERIAL")).toBe("mi");
  });
});
