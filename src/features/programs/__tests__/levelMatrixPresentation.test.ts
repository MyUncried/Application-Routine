import { describe, expect, it } from "@jest/globals";

import {
  formatLevelValue,
  formatPassValue,
  isMatrixParameter,
  levelsSubtitle,
  levelsSummaryText,
  levelTrend,
  natureChoices,
  parameterLabel,
  parameterWheel,
  storedValue,
} from "../levelMatrixPresentation";

/** Lot 5, étape 5C — matrice des paliers (Figma PROG 14) : libellés, valeurs, ▲ ▼ « modifié », passage, roues. */
describe("présentation de la matrice des paliers", () => {
  const reps = { parameterKey: "TARGET" as const, mode: "REPETITIONS" as const };
  const pause = { parameterKey: "PAUSE" as const };

  it("libellés et valeurs comme la maquette", () => {
    expect(parameterLabel(reps)).toBe("Objectif (rép.)");
    expect(parameterLabel(pause)).toBe("Pause / séries");
    expect(parameterLabel({ parameterKey: "FORMAT:timeCapSeconds" })).toBe("Temps limite");
    expect(formatLevelValue(reps, { kind: "NUMBER", value: 12 })).toBe("12");
    expect(formatLevelValue({ parameterKey: "LOAD" }, 0)).toBe("Sans");
    expect(formatLevelValue({ parameterKey: "LOAD" }, 5)).toBe("5 kg");
    expect(formatLevelValue(pause, 60)).toBe("1′00″");
    expect(formatLevelValue(pause, 45)).toBe("45″");
    expect(formatLevelValue({ parameterKey: "TARGET", mode: "DISTANCE", distanceUnit: "m" }, { kind: "NUMBER", value: 400_000_000 }).replace(/\s/gu, " ")).toBe("400 m");
    expect(formatLevelValue(reps, undefined)).toBe("—");
  });

  it("▲ plus difficile, ▼ plus facile (pause : plus courte = plus difficile), « modifié » sans sens défini, rien si inchangé", () => {
    expect(levelTrend(reps, { kind: "NUMBER", value: 10 }, { kind: "NUMBER", value: 12 })).toBe("UP");
    expect(levelTrend(reps, { kind: "NUMBER", value: 14 }, { kind: "NUMBER", value: 12 })).toBe("DOWN");
    expect(levelTrend(pause, 60, 45)).toBe("UP");
    expect(levelTrend({ parameterKey: "LOAD" }, 0, 5)).toBe("UP");
    expect(levelTrend({ parameterKey: "FORMAT:timeCapSeconds" }, 600, 540)).toBe("CHANGED");
    expect(levelTrend(reps, { kind: "NUMBER", value: 10 }, { kind: "NUMBER", value: 10 })).toBeNull();
    expect(levelTrend(reps, undefined, { kind: "NUMBER", value: 10 })).toBeNull();
  });

  it("passage après : séances, durée, dernier palier jamais (D-668), manuel sans valeur", () => {
    expect(formatPassValue("SESSIONS", { passValue: 8, passUnit: "SESSION" }, false)).toBe("8");
    expect(formatPassValue("DURATION", { passValue: 2, passUnit: "WEEK" }, false)).toBe("2 sem.");
    expect(formatPassValue("DURATION", { passValue: 10, passUnit: "DAY" }, false)).toBe("10 jours");
    expect(formatPassValue("SESSIONS", { passValue: 8, passUnit: "SESSION" }, true)).toBe("—");
    expect(formatPassValue("MANUAL", { passValue: 8, passUnit: "SESSION" }, false)).toBe("—");
  });

  it("natures : transition de phase seulement avec des phases (A10)", () => {
    expect(natureChoices(false)).toEqual(["MANUAL", "DURATION", "SESSIONS"]);
    expect(natureChoices(true)).toContain("PHASE_TRANSITION");
  });

  it("paramètres proposés et roues", () => {
    const base = { elementId: "a", elementKind: "EXERCISE" as const, elementName: "A" };
    expect(isMatrixParameter({ ...base, parameterKey: "SERIES_TABLE", reference: [] })).toBe(false);
    expect(isMatrixParameter({ ...base, parameterKey: "TARGET", reference: { kind: "FAILURE" } })).toBe(false);
    expect(isMatrixParameter({ ...base, parameterKey: "TARGET", reference: { kind: "NUMBER", value: 3 } })).toBe(true);
    expect(parameterWheel(pause).kind).toBe("DURATION");
    expect(storedValue(reps, 12)).toEqual({ kind: "NUMBER", value: 12 });
    expect(storedValue({ parameterKey: "ROUNDS" }, 4)).toBe(4);
  });

  it("sous-titre", () => {
    expect(levelsSubtitle({ programName: "Rééducation genou", activeRank: 2, activeSince: "6 oct." })).toBe("Rééducation genou · palier 2 actif depuis le 6 oct.");
    expect(levelsSubtitle({ programName: null, activeRank: null, activeSince: null })).toBe("Aucun palier");
  });

  it("synthèse : Aucun, Palier N sur M, nombre avant activation", () => {
    expect(levelsSummaryText(null)).toBe("Aucun");
    expect(levelsSummaryText({ count: 0, activeRank: null })).toBe("Aucun");
    expect(levelsSummaryText({ count: 4, activeRank: 2 })).toBe("Palier 2 sur 4");
    expect(levelsSummaryText({ count: 3, activeRank: null })).toBe("3 paliers");
    expect(levelsSummaryText({ count: 1, activeRank: null })).toBe("1 palier");
  });
});
