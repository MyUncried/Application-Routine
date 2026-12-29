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
  parameterName,
  parameterWheel,
  parseEditText,
  storedValue,
  valueEntryMode, canAddLevelAfter, levelPhaseChoices, levelPhasePosition, levelUnreached, parsePassText, passRowLabel, unreachedMessage } from "../levelMatrixPresentation";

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

  it("déclenchement (D-708) : séances, 0 séance, durée, « Manuel » ; plus de « Jusqu’à la fin »", () => {
    expect(formatPassValue("SESSIONS", { passValue: 8, passUnit: "SESSION" })).toBe("8 séances");
    expect(formatPassValue("SESSIONS", { passValue: 1, passUnit: "SESSION" })).toBe("1 séance");
    expect(formatPassValue("SESSIONS", { passValue: 0, passUnit: "SESSION" })).toBe("0 séance");
    expect(formatPassValue("DURATION", { passValue: 2, passUnit: "WEEK" })).toBe("2 semaines");
    expect(formatPassValue("DURATION", { passValue: 10, passUnit: "DAY" })).toBe("10 jours");
    expect(formatPassValue("DURATION", { passValue: 0, passUnit: "WEEK" })).toBe("0 semaine");
    expect(formatPassValue("MANUAL", { passValue: null, passUnit: "SESSION" })).toBe("Manuel");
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
  it("intitulé « Déclenchement » dans tous les modes (D-708)", () => {
    expect(passRowLabel()).toBe("Déclenchement");
  });
  it("saisie : entier ≥ 1, unité gardée ou changée par suffixe ; invalide : null", () => {
    expect(parsePassText("10", "DAY")).toEqual({ value: 10, unit: "DAY" });
    expect(parsePassText("3 sem.", "DAY")).toEqual({ value: 3, unit: "WEEK" });
    expect(parsePassText("5j", "WEEK")).toEqual({ value: 5, unit: "DAY" });
    expect(parsePassText("4", "SESSION")).toEqual({ value: 4, unit: "SESSION" });
    expect([parsePassText("0", "DAY"), parsePassText("", "DAY"), parsePassText("2,5", "DAY"), parsePassText("3 j", "SESSION")]).toEqual([null, null, null, null]);
    // D-708 : minimum 0 pour P1.
    expect(parsePassText("0", "SESSION", 0)).toEqual({ value: 0, unit: "SESSION" });
  });
  it("D-705 Par phase (18/12/2026) : roulette de toutes les phases après le palier précédent, jusqu'à la dernière ; palier sans phase ; ajout grisé faute de phase", () => {
    const level = (id: string, position: number, startPhaseId: string | null) => ({ id, position, startPhaseId });
    const phases = ["marche", "course", "p5"];
    // P1 : toutes les phases de la routine ; P2 : celles après la phase de P1, sans limite avant celle de P3.
    const levels = [level("a", 1, "marche"), level("b", 2, "course"), level("c", 3, "p5")];
    expect(levels.map((candidate) => levelPhasePosition(candidate, phases))).toEqual([0, 1, 2]);
    expect(levelPhaseChoices(levels, "a", phases)).toEqual([0, 1, 2]);
    expect(levelPhaseChoices(levels, "b", phases)).toEqual([1, 2]);
    // Plus de phase après P3 : ajout grisé ; insertion après P1 possible (Course reste après Marche).
    expect(canAddLevelAfter(levels, null, phases)).toBe(false);
    expect(canAddLevelAfter(levels, "a", phases)).toBe(true);
    expect(canAddLevelAfter([], null, phases)).toBe(true);
    // Paliers sans phase : au plus tôt une phase après le précédent ; deux paliers vides : ajout encore possible, pas un troisième.
    const empty = [level("a", 1, null), level("b", 2, null)];
    expect(levelPhaseChoices(empty, "b", phases)).toEqual([1, 2]);
    expect(canAddLevelAfter(empty, null, phases)).toBe(true);
    expect(canAddLevelAfter([...empty, level("c", 3, null)], null, phases)).toBe(false);
    expect(levelUnreached(empty[0]!, phases)).toBe(false);
    expect(unreachedMessage(levels, phases)).toBeNull();
    // Phase supprimée ensuite : « Non atteint » et message pour le premier palier concerné.
    const removed = [level("a", 1, "marche"), level("b", 2, "course"), level("c", 3, "supprimée")];
    expect(levelPhasePosition(removed[2]!, phases)).toBeNull();
    expect(unreachedMessage(removed, phases)).toBe("La routine se termine avant P3 : supprime un palier ou prolonge la routine.");
  });
});

/**
 * Hermann, 29/12/2026 : EMOM « même libellé et même unité partout » — durée = tours × intervalle, saisie en minutes par pas d'un
 * intervalle, valeur enregistrée = tours ; AMRAP « Durée par bloc » (plusieurs blocs) / « Durée » (un bloc).
 */
describe("EMOM en durée, AMRAP « Durée par bloc » (Hermann, 29/12/2026)", () => {
  const emom = (interval?: number) => ({ parameterKey: "ROUNDS" as const, formatKey: "EMOM" as const, ...(interval === undefined ? {} : { emomIntervalSeconds: interval }) });
  const amrap = (blocks: number) => ({ parameterKey: "FORMAT:blockSeconds" as const, formatKey: "AMRAP" as const, circuitRepeatCount: blocks });

  it("EMOM : libellé « Durée », valeur « N min » = tours × intervalle ; intervalle absent : 1 min", () => {
    expect(parameterLabel(emom(60))).toBe("Durée");
    expect(parameterName(emom(60))).toBe("Durée");
    expect(formatLevelValue(emom(60), 12)).toBe("12 min");
    expect(formatLevelValue(emom(120), 6)).toBe("12 min");
    expect(formatLevelValue(emom(), 10)).toBe("10 min");
    // Intervalle hors minute entière : durée M′SS″.
    expect(formatLevelValue(emom(90), 3)).toBe("4′30″");
    // Tours d'un circuit sans format : inchangé.
    expect(parameterLabel({ parameterKey: "ROUNDS" })).toBe("Tours");
    expect(formatLevelValue({ parameterKey: "ROUNDS" }, 12)).toBe("12");
  });

  it("EMOM : saisie en minutes, par pas d'un intervalle, convertie en tours", () => {
    expect(valueEntryMode(emom(120))).toBe("cellInteger");
    expect(editText(emom(120), 6)).toBe("12");
    expect(parseEditText(emom(120), "16")).toBe(8);
    expect(parseEditText(emom(120), "15")).toBe(8);
    expect(parseEditText(emom(60), "13")).toBe(13);
    expect(parseEditText(emom(120), "1")).toBe(1);
    expect(parseEditText(emom(60), "0")).toBeNull();
    expect(parseEditText(emom(60), "x")).toBeNull();
    expect(valueEntryMode(emom(90))).toBe("cellDuration");
    expect(editText(emom(90), 3)).toBe("0430");
    expect(parseEditText(emom(90), "600")).toBe(4);
  });

  it("AMRAP : « Durée » pour un bloc, « Durée par bloc » pour plusieurs ; « + Ajouter un paramètre » garde « Durée du bloc »", () => {
    expect(parameterLabel(amrap(1))).toBe("Durée");
    expect(parameterLabel(amrap(3))).toBe("Durée par bloc");
    expect(parameterName(amrap(3))).toBe("Durée du bloc");
    expect(parameterLabel({ parameterKey: "FORMAT:blockSeconds" })).toBe("Durée du bloc");
  });
});
