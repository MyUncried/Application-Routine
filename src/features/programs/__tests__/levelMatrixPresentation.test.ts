import { describe, expect, it } from "@jest/globals";

import {
  editText,
  formatLevelValue,
  formatPassValue,
  isMatrixParameter,
  levelsSubtitle,
  levelsSummaryText,
  levelTrend,
  natureChoices,
  parameterLabel,
  parameterWheel,
  parseEditText,
  storedValue,
  valueEntryMode, levelPhaseSpans, parsePassText, passRowLabel, phaseSpanLabel, unreachedMessage } from "../levelMatrixPresentation";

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
    // Constat j (15/12/2026) : « 01:00 ». [« 1′00″ » — remplacé.]
    // 16/12/2026 : format standard M′SS″ rétabli (le constat j décrivait le défaut « 00:00 »). [« 01:00 » (15/12/2026) — retiré.]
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

  it("durée du palier (D-705) : séances, durée, manuel « Jusqu’au passage », dernier palier « Jusqu’à la fin » (D-668)", () => {
    expect(formatPassValue("SESSIONS", { passValue: 8, passUnit: "SESSION" }, false)).toBe("8 séances");
    expect(formatPassValue("SESSIONS", { passValue: 1, passUnit: "SESSION" }, false)).toBe("1 séance");
    expect(formatPassValue("DURATION", { passValue: 2, passUnit: "WEEK" }, false)).toBe("2 sem.");
    expect(formatPassValue("DURATION", { passValue: 10, passUnit: "DAY" }, false)).toBe("10 j");
    expect(formatPassValue("SESSIONS", { passValue: 8, passUnit: "SESSION" }, true)).toBe("Jusqu’à la fin");
    expect(formatPassValue("MANUAL", { passValue: null, passUnit: "SESSION" }, false)).toBe("Jusqu’au passage");
    expect(formatPassValue("MANUAL", { passValue: null, passUnit: "SESSION" }, true)).toBe("Jusqu’à la fin");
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
    expect(levelsSummaryText({ count: 4, activeRank: 2 })).toBe("4 paliers définis · P2 actif"); // Constat f (15/12/2026).
    expect(levelsSummaryText({ count: 1, activeRank: 1 })).toBe("1 palier défini · P1 actif");
    expect(levelsSummaryText({ count: 3, activeRank: null })).toBe("3 paliers");
    expect(levelsSummaryText({ count: 1, activeRank: null })).toBe("1 palier");
    // Hermann, 17/12/2026 : critère de déclenchement en toutes lettres.
    expect(levelsSummaryText({ count: 3, activeRank: null, nature: "DURATION" })).toBe("3 paliers · Après une durée définie");
    expect(levelsSummaryText({ count: 4, activeRank: 2, nature: "PHASE_TRANSITION" })).toBe("4 paliers définis · P2 actif · Par phase");
    expect(levelsSummaryText({ count: 0, activeRank: null, nature: "MANUAL" })).toBe("Aucun");
  });
});

describe("saisie au clavier des valeurs (Hermann, 14/12/2026)", () => {
  const reps = { parameterKey: "TARGET" as const, mode: "REPETITIONS" as const };
  const pause = { parameterKey: "PAUSE" as const };
  const load = { parameterKey: "LOAD" as const };
  const km = { parameterKey: "TARGET" as const, mode: "DISTANCE" as const, distanceUnit: "km" };

  it("16/12/2026 : champ clavier de KODJO (D-434) — durée « MM:SS », décimal (charge, distance), sinon entier", () => {
    expect(valueEntryMode(reps)).toBe("cellInteger");
    expect(valueEntryMode(load)).toBe("cellDecimal");
    expect(valueEntryMode(km)).toBe("cellDecimal");
    expect(valueEntryMode({ parameterKey: "TARGET" as const, mode: "DISTANCE" as const, distanceUnit: "m" })).toBe("cellDecimal");
    expect(valueEntryMode(pause)).toBe("cellDuration");
  });

  it("texte proposé puis relu : répétitions, pause m:ss ou secondes, charge et distance décimales", () => {
    expect(editText(reps, { kind: "NUMBER", value: 12 })).toBe("12");
    expect(parseEditText(reps, "15")).toBe(15);
    expect(parseEditText(reps, "0")).toBeNull();
    expect(parseEditText(reps, "")).toBeNull();
    expect(parseEditText(reps, "abc")).toBeNull();
    expect(editText(pause, 90)).toBe("0130");
    expect(parseEditText(pause, "1:30")).toBe(90);
    expect(parseEditText(pause, "45")).toBe(45);
    // Constat j : chiffres seuls en minutes et secondes (130 → 1:30) ; secondes de 60 ou plus refusées.
    expect(parseEditText(pause, "130")).toBe(90);
    expect(parseEditText(pause, "0130")).toBe(90);
    expect(parseEditText(pause, "1000")).toBe(600);
    expect(parseEditText(pause, "190")).toBeNull();
    expect(parseEditText(pause, "1:3x")).toBeNull();
    expect(parseEditText(load, "12,5")).toBe(12.5);
    expect(parseEditText(load, "0")).toBe(0);
    expect(parseEditText(km, "5,2")).toBe(5_200_000_000);
    expect(editText(km, { kind: "NUMBER", value: 5_200_000_000 }).replace(",", ".")).toBe("5.2");
  });
});

describe("ligne du passage (Hermann, 14/12/2026)", () => {
  it("intitulé « Durée du palier » dans tous les modes (D-705)", () => {
    expect(passRowLabel()).toBe("Durée du palier");
  });
  it("saisie : entier ≥ 1, unité gardée ou changée par suffixe ; invalide : null", () => {
    expect(parsePassText("10", "DAY")).toEqual({ value: 10, unit: "DAY" });
    expect(parsePassText("3 sem.", "DAY")).toEqual({ value: 3, unit: "WEEK" });
    expect(parsePassText("5j", "WEEK")).toEqual({ value: 5, unit: "DAY" });
    expect(parsePassText("4", "SESSION")).toEqual({ value: 4, unit: "SESSION" });
    expect([parsePassText("0", "DAY"), parsePassText("", "DAY"), parsePassText("2,5", "DAY"), parsePassText("3 j", "SESSION")]).toEqual([null, null, null, null]);
  });
  it("D-705 Par phase : départ à la phase du passage, sinon après les phases du précédent ; une par défaut ; au-delà : non atteint", () => {
    const level = (id: string, position: number, passValue: number | null = null, passUnit: "SESSION" | null = null) => ({ id, position, passValue, passUnit });
    const routinePhases = [2, 3, 4];
    // P1 commence en Marche (2) ; P2 dure deux phases (Course et Phase 5) ; P3 n'est pas atteint.
    const levels = [level("a", 1), level("b", 2, 2), level("c", 3)];
    const spans = levelPhaseSpans({ levelPhaseIndex: new Map([["a", 2]]), routinePhases }, levels);
    expect([...spans.values()]).toEqual([{ start: 0, count: 1 }, { start: 1, count: 2 }, null]);
    expect(unreachedMessage(spans, levels)).toBe("La routine se termine avant P3 : supprime un palier ou prolonge la routine.");
    // Valeur saisie avec une unité (séances avant le changement de mode) : une phase.
    const one = levelPhaseSpans({ levelPhaseIndex: new Map(), routinePhases }, [level("a", 1, 12, "SESSION"), level("b", 2)]);
    expect([...one.values()]).toEqual([{ start: 0, count: 1 }, { start: 1, count: 1 }]);
    expect(unreachedMessage(one, levels)).toBeNull();
    const names = ["Mobilité", "Renforcement", "Marche", "Course", "Phase 5"];
    expect([phaseSpanLabel(names, routinePhases, 0, 1), phaseSpanLabel(names, routinePhases, 1, 2)]).toEqual(["Marche", "Course → Phase 5"]);
  });
});
