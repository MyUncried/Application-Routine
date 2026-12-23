import { describe, expect, it } from "@jest/globals";

import {
  alignRowsToBaseline,
  cloneExecutionParameters,
  createEmptyExecutionParameters,
  seriesRowsOf as seriesRowsOfInput,
  EXECUTION_MODES,
  EXECUTION_PARAMETERS_V2,
  EXECUTION_PARAMETERS_V3,
  EXECUTION_PARAMETERS_VERSION,
  ExecutionParametersDataError,
  executionParametersEqual,
  failureTarget,
  isValidLoadKg,
  nearestGridValue,
  normalizeEffective,
  numberTarget,
  projectScalars,
  readExecutionParameters,
  hasMissingPhaseDuration,
  readV2,
  readV3,
  selectorOpeningPosition,
  serializeExecutionParameters,
  serializeV2,
  stepTarget,
  stepWithinBounds,
  stopConditionOf,
  targetsEqual,
  unsetTarget,
  validateForSave,
  WORK_PHASE_LIMITS,
  type ExecutionParameters,
  type ExecutionParametersInput,
  type ExecutionParametersViolation,
  type ExecutionValidationBaseline,
  type ExecutionValidationOptions,
  type WorkPhase,
} from "@/domain/activities/ExecutionParameters";
import {
  durationParameters,
  repetitionParameters,
  uniformParameters,
  variableParameters,
} from "@/domain/activities/testing/executionParametersFixtures";

/**
 * PRE-4 (story 1.1) — types d'AD-1, format v2 d'AD-3 et validation unique
 * d'AD-13. Les formes anciennes (v1, scalaires) sont testées avec leur
 * lecteur dans `readV1.test.ts`.
 */

const accepted = (input: ExecutionParametersInput, baseline: ExecutionValidationBaseline) =>
  validateForSave(input, baseline).ok;

function violations(
  input: ExecutionParametersInput,
  baseline: ExecutionValidationBaseline,
  options: ExecutionValidationOptions = {},
): readonly ExecutionParametersViolation[] {
  const result = validateForSave(input, baseline, options);
  return result.ok ? [] : result.violations;
}

/** Remplace un champ par une valeur arbitraire (donnée impossible : chaîne, booléen…). */
function withRaw(input: ExecutionParametersInput, patch: Record<string, unknown>): ExecutionParametersInput {
  return { ...input, ...patch } as unknown as ExecutionParametersInput;
}

describe("PRE4-1.1/AC1 — deux Modes, une Cible typée unique", () => {
  // Lot 1 Distance / GPS (D-656, RM-284) : troisième Mode `DISTANCE`. [Deux valeurs seulement — remplacé le 07/12/2026.]
  it("le Mode a trois valeurs (Distance depuis D-656) ; la Cible est NUMBER, FAILURE ou UNSET, jamais un nombre ou null", () => {
    expect(EXECUTION_MODES).toEqual(["DURATION", "REPETITIONS", "DISTANCE"]);
    expect(numberTarget(30)).toEqual({ kind: "NUMBER", value: 30 });
    expect(failureTarget()).toEqual({ kind: "FAILURE" });
    expect(unsetTarget()).toEqual({ kind: "UNSET" });
    // PRE-7 (D-446, R-2) : version 5 ; lot 1 Distance (réponse 8 de Hermann) : version courante 6. La v3 (PRE-5) et la v2 figée gardent leur littéral.
    expect(EXECUTION_PARAMETERS_VERSION).toBe(6);
    expect(EXECUTION_PARAMETERS_V3).toBe(3);
    expect(EXECUTION_PARAMETERS_V2).toBe(2);
  });

  it("égalité et clone par kind/value (jamais par référence)", () => {
    expect(targetsEqual(numberTarget(30), numberTarget(30))).toBe(true);
    expect(targetsEqual(numberTarget(30), numberTarget(31))).toBe(false);
    expect(targetsEqual(failureTarget(), failureTarget())).toBe(true);
    expect(targetsEqual(failureTarget(), unsetTarget())).toBe(false);
    const source = variableParameters({ rows: [[30, 10], ["FAILURE", 10], ["UNSET", 0]] });
    const copy = cloneExecutionParameters(source);
    expect(copy).toEqual(source);
    expect(executionParametersEqual(copy, source)).toBe(true);
    // Aucune référence partagée : ni la ligne, ni la Cible.
    expect(copy.series.kind === "VARIABLE" && source.series.kind === "VARIABLE" && copy.series.rows[0]!.target).not.toBe(
      source.series.kind === "VARIABLE" && source.series.rows[0]!.target,
    );
    expect(executionParametersEqual(copy, variableParameters({ rows: [[30, 10], ["UNSET", 10], ["UNSET", 0]] }))).toBe(false);
  });

  it("normalisation N=1 : Régime identiques sur la première ligne, Cible FAILURE conservée telle quelle", () => {
    const single = variableParameters({ mode: "REPETITIONS", rows: [["FAILURE", 15]], sideOrder: "BY_SERIES" });
    expect(normalizeEffective(single)).toEqual(
      uniformParameters({ mode: "REPETITIONS", count: 1, target: "FAILURE", pauseSeconds: 15, sideOrder: "BY_SIDE" }),
    );
  });
});

describe("PRE4-1.1/AC2 — forme v2 figée et sérialiseur", () => {
  it("chaîne exacte de l'exemple d'AC2 (mêmes clés et même ordre que v1, sans espace)", () => {
    const parameters = uniformParameters({
      mode: "REPETITIONS",
      count: 3,
      target: "FAILURE",
      pauseSeconds: 10,
      sideMode: "UNILATERAL",
      sideOrder: "BY_SIDE",
      sideRecoverySeconds: 0,
      cadenceBeepIntervalSeconds: 2,
      countdownSeconds: 0,
      endSeconds: 0,
    });
    expect(serializeV2(parameters)).toBe(
      '{"version":2,"mode":"REPETITIONS","series":{"kind":"UNIFORM","count":3,"target":{"kind":"FAILURE"},"pauseSeconds":10},"sideMode":"UNILATERAL","sideOrder":"BY_SIDE","sideRecoverySeconds":0,"cadenceBeepIntervalSeconds":2,"countdownSeconds":0,"endSeconds":0}',
    );
  });

  it("Cible numérique {kind,value} ; Régime variables en lignes {target, pauseSeconds}, sans Bip par ligne", () => {
    expect(serializeV2(durationParameters(30))).toContain('"target":{"kind":"NUMBER","value":30}');
    const json = serializeV2(variableParameters({ rows: [[30, 10], ["UNSET", 20]], cadenceBeepIntervalSeconds: 3 }));
    expect(json).toContain(
      '"series":{"kind":"VARIABLE","rows":[{"target":{"kind":"NUMBER","value":30},"pauseSeconds":10},{"target":{"kind":"UNSET"},"pauseSeconds":20}]}',
    );
    const rows = (JSON.parse(json) as { series: { rows: Record<string, unknown>[] } }).series.rows;
    for (const row of rows) {
      expect(Object.keys(row)).toEqual(["target", "pauseSeconds"]);
    }
  });

  it("ni identité de ligne, ni Réserve, ni mémoire de Mode, ni phrase, ni total sérialisés", () => {
    const decorated = {
      ...variableParameters({ rows: [[30, 10], [45, 0]] }),
      rowIds: [1, 2],
      hiddenRows: [],
      targetsById: {},
      phrase: "2 séries",
      totalSeconds: 85,
    } as ExecutionParameters;
    expect(Object.keys(JSON.parse(serializeV2(decorated)) as object)).toEqual([
      "version",
      "mode",
      "series",
      "sideMode",
      "sideOrder",
      "sideRecoverySeconds",
      "cadenceBeepIntervalSeconds",
      "countdownSeconds",
      "endSeconds",
    ]);
  });
});

describe("PRE4-1.1/AC3 — lecteur v2", () => {
  it("readV2 relit les paramètres typés et serializeV2(readV2(s)) = s octet pour octet", () => {
    const samples = [
      durationParameters(30, 3, 10),
      repetitionParameters(150, 2, 400, { cadenceBeepIntervalSeconds: 11 }),
      uniformParameters({ mode: "REPETITIONS", count: 3, target: "FAILURE", pauseSeconds: 10 }),
      variableParameters({
        mode: "DURATION",
        rows: [["FAILURE", 10], [30, 10], ["UNSET", 0]],
        sideMode: "RIGHT_LEFT",
        sideOrder: "BY_SERIES",
        sideRecoverySeconds: 5,
        countdownSeconds: 3,
        endSeconds: 4,
      }),
    ];
    for (const sample of samples) {
      const json = serializeV2(sample);
      expect(readV2(json)).toEqual(sample);
      expect(serializeV2(readV2(json))).toBe(json);
    }
  });

  it("NULL, JSON corrompu, v1 ou version inconnue → ExecutionParametersDataError, jamais un repli", () => {
    const v1 = JSON.stringify({
      version: 1,
      mode: "DURATION",
      series: { kind: "UNIFORM", count: 1, target: 30, pauseSeconds: 0 },
      sideMode: "UNILATERAL",
      sideOrder: "BY_SIDE",
      sideRecoverySeconds: 0,
      cadenceBeepIntervalSeconds: 0,
      countdownSeconds: 0,
      endSeconds: 0,
    });
    for (const json of [null, undefined, "{not json", v1, serializeV2(durationParameters(30)).replace('"version":2', '"version":7')]) {
      expect(() => readV2(json)).toThrow(ExecutionParametersDataError);
    }
    expect(() => readV2(serializeV2(durationParameters(30)).replace('"mode":"DURATION"', '"mode":"SPRINT"'))).toThrow(
      ExecutionParametersDataError,
    );
    // PRE-9 (B.3, COMP §3) : une Cible 0 est une donnée valide ; une Cible négative reste corrompue.
    expect(() => readV2(serializeV2(durationParameters(30)).replace('"kind":"NUMBER","value":30', '"kind":"NUMBER","value":-1'))).toThrow(
      ExecutionParametersDataError,
    );
  });
});

describe("PRE4-1.1/AC5 — niveau structurel (STORAGE) : forme, types, entiers non négatifs, pas les bornes", () => {
  const base = durationParameters(30, 3, 10);

  it("chaque cas refusé renvoie une violation en union discriminée, sans exception", () => {
    const refused: readonly [string, ExecutionParametersInput][] = [
      ["Cible UNSET", durationParameters("UNSET", 3, 10)],
      ["Cible UNSET héritée en variables", variableParameters({ rows: [[30, 10], ["UNSET", 10]] })],
      ["Mode inconnu", withRaw(base, { mode: "SPRINT" })],
      ["Mode non renseigné", withRaw(base, { mode: null })],
      ["kind de Cible inconnu", withRaw(base, { series: { kind: "UNIFORM", count: 3, target: { kind: "ZERO" }, pauseSeconds: 10 } })],
      ["kind de Régime inconnu", withRaw(base, { series: { kind: "MIXED", rows: [] } })],
      ["chaîne à la place d'un nombre", withRaw(base, { cadenceBeepIntervalSeconds: "2" })],
      ["booléen à la place d'un nombre", withRaw(base, { countdownSeconds: true })],
      ["Régime variables sans ligne", withRaw(base, { series: { kind: "VARIABLE", rows: [] } })],
      ["Cible négative", durationParameters(-3, 3, 10)],
      ["Cible non entière", durationParameters(7.5, 3, 10)],
      ["Pause négative", durationParameters(30, 3, -5)],
      ["Pause non entière", durationParameters(30, 3, 2.5)],
      ["Pause au changement de côté négative", durationParameters(30, 3, 10, { sideRecoverySeconds: -5 })],
      ["Bip non entier", durationParameters(30, 3, 10, { cadenceBeepIntervalSeconds: 2.5 })],
      ["Compte à rebours négatif", durationParameters(30, 3, 10, { countdownSeconds: -3 })],
      ["Fin non entière", durationParameters(30, 3, 10, { endSeconds: 1.5 })],
    ];
    for (const [label, input] of refused) {
      const result = validateForSave(input, "STORAGE");
      expect({ label, ok: result.ok }).toEqual({ label, ok: false });
      expect(!result.ok && result.violations.every((violation) => violation.level === "STRUCTURE")).toBe(true);
    }
  });

  it("entrée absente ou non objet : violation structurelle REQUIRED, jamais d'exception", () => {
    for (const input of [undefined, null, 3, "x", []]) {
      for (const baseline of ["STORAGE", null] as const) {
        const result = validateForSave(input as unknown as ExecutionParametersInput, baseline);
        expect(result).toEqual({ ok: false, violations: [{ code: "REQUIRED", field: "mode", level: "STRUCTURE" }] });
      }
    }
  });

  it("une Cible FAILURE seule et des valeurs POSITIVES hors bornes sont acceptées à ce niveau", () => {
    expect(accepted(uniformParameters({ mode: "REPETITIONS", count: 3, target: "FAILURE", pauseSeconds: 10 }), "STORAGE")).toBe(true);
    expect(accepted(durationParameters(5999), "STORAGE")).toBe(true);
    expect(accepted(repetitionParameters(150), "STORAGE")).toBe(true);
    expect(accepted(durationParameters(30, 1, 0, { cadenceBeepIntervalSeconds: 11 }), "STORAGE")).toBe(true);
    expect(accepted(durationParameters(30, 2, 400), "STORAGE")).toBe(true);
    expect(accepted(durationParameters(7), "STORAGE")).toBe(true);
  });

  it("succès : paramètres effectifs normalisés, côté non renseigné → Sans changement", () => {
    const result = validateForSave({ ...durationParameters(30), sideMode: null }, "STORAGE");
    expect(result.ok && result.value.sideMode).toBe("UNILATERAL");
  });
});

describe("PRE4-1.1/AC6 — niveau saisie en création (aucune ligne de base)", () => {
  // Q36 (Hermann, 2026-10-17) : Cible Durée à la seconde (plus de pas de 5) ; PRE-5 (D-430, AD-31) : minimum 1 s.
  it("Cible Durée : entiers de 1 à 3535, à la seconde (Q36, D-430)", () => {
    for (const seconds of [1, 2, 4, 5, 7, 30, 31, 3533, 3535]) {
      expect({ seconds, ok: accepted(durationParameters(seconds), null) }).toEqual({ seconds, ok: true });
    }
    for (const seconds of [0, 3536, 3540, 5999]) {
      expect({ seconds, ok: accepted(durationParameters(seconds), null) }).toEqual({ seconds, ok: false });
    }
  });

  it("Cible Répétitions : 1..999 (D-666 (6)) entiers", () => {
    for (const repetitions of [1, 999]) {
      expect(accepted(repetitionParameters(repetitions), null)).toBe(true);
    }
    for (const repetitions of [0, 1000, 1.5]) {
      expect({ repetitions, ok: accepted(repetitionParameters(repetitions), null) }).toEqual({ repetitions, ok: false });
    }
  });

  it("N 1..99 ; Pauses 0..300 ; Bip 0..10 ; Compte à rebours et Fin 0..60", () => {
    expect(accepted(durationParameters(30, 1), null)).toBe(true);
    expect(accepted(durationParameters(30, 99), null)).toBe(true);
    expect(accepted(durationParameters(30, 100), null)).toBe(false);
    // D-666 (4), Hermann, 07/12/2026 : pause entre les séries 0..5 400 s (90 min). [0..300 — remplacé.]
    expect(accepted(durationParameters(30, 2, 5400), null)).toBe(true);
    expect(accepted(durationParameters(30, 2, 5401), null)).toBe(false);
    // Hermann, 23/12/2026 : « Retire la limite de temps du champ pause entre les côtés » — 0..5 400 s, comme les séries. [0..300 — remplacé.]
    expect(accepted(durationParameters(30, 2, 0, { sideMode: "RIGHT_LEFT", sideRecoverySeconds: 5400 }), null)).toBe(true);
    expect(accepted(durationParameters(30, 2, 0, { sideMode: "RIGHT_LEFT", sideRecoverySeconds: 5401 }), null)).toBe(false);
    for (const beep of [0, 10]) {
      expect(accepted(repetitionParameters(10, 1, 0, { cadenceBeepIntervalSeconds: beep }), null)).toBe(true);
    }
    for (const beep of [-1, 11, 2.5]) {
      expect({ beep, ok: accepted(repetitionParameters(10, 1, 0, { cadenceBeepIntervalSeconds: beep }), null) }).toEqual({
        beep,
        ok: false,
      });
    }
    expect(accepted(durationParameters(30, 1, 0, { countdownSeconds: 60, endSeconds: 60 }), null)).toBe(true);
    expect(accepted(durationParameters(30, 1, 0, { countdownSeconds: 61 }), null)).toBe(false);
    expect(accepted(durationParameters(30, 1, 0, { endSeconds: 61 }), null)).toBe(false);
  });

  it("une violation de saisie identifie le champ, le niveau et la Série", () => {
    // Q36, D-430 : 4 s est désormais admise ; 3536 s reste au-dessus de la borne.
    expect(violations(variableParameters({ rows: [[30, 10], [3536, 10]] }), null)).toEqual([
      expect.objectContaining({ code: "OUT_OF_RANGE", field: "target", level: "INPUT", seriesNumber: 2 }),
    ]);
  });
});

describe("PRE4-1.1/AC7 — tolérance historique (H25), champ par champ avec la ligne de base", () => {
  const renamedOnly = (baseline: ExecutionParameters) => accepted(cloneExecutionParameters(baseline), baseline);

  it("tableau unique d'AC7", () => {
    const reps1500 = repetitionParameters(1500, 3, 30);
    const duration5999 = durationParameters(5999, 2, 30);
    const beep11 = repetitionParameters(10, 3, 30, { cadenceBeepIntervalSeconds: 11 });
    const rows: readonly [string, ExecutionParametersInput, ExecutionParameters, boolean][] = [
      ["Répétitions 1500 inchangée", cloneExecutionParameters(reps1500), reps1500, true],
      ["Répétitions 1500 inchangée, Pause modifiée dans ses bornes", repetitionParameters(1500, 3, 45), reps1500, true],
      ["Répétitions 1500 → 999", repetitionParameters(999, 3, 30), reps1500, true],
      ["Répétitions 1500 → 1000", repetitionParameters(1000, 3, 30), reps1500, false],
      ["Répétitions 1500 → 1200", repetitionParameters(1200, 3, 30), reps1500, false],
      ["Durée 5999 inchangée", cloneExecutionParameters(duration5999), duration5999, true],
      ["Durée 5999 → 5995", durationParameters(5995, 2, 30), duration5999, false],
      ["Durée 5999 → 3535", durationParameters(3535, 2, 30), duration5999, true],
      ["Bip 11 inchangé", cloneExecutionParameters(beep11), beep11, true],
      ["Bip 11 → 12", repetitionParameters(10, 3, 30, { cadenceBeepIntervalSeconds: 12 }), beep11, false],
      ["Bip 11 → 10", repetitionParameters(10, 3, 30, { cadenceBeepIntervalSeconds: 10 }), beep11, true],
    ];
    for (const [label, input, baseline, expected] of rows) {
      expect({ label, ok: accepted(input, baseline) }).toEqual({ label, ok: expected });
    }
  });

  it("le renommage (paramètres identiques) ne transforme jamais une valeur inchangée en nouvelle saisie", () => {
    expect(renamedOnly(durationParameters(5999))).toBe(true);
    expect(renamedOnly(repetitionParameters(150))).toBe(true);
    expect(renamedOnly(durationParameters(7, 3, 400, { sideMode: "LEFT_RIGHT", sideRecoverySeconds: 400, countdownSeconds: 90 }))).toBe(
      true,
    );
  });

  it("la modification d'une Pause ne rend pas la Cible héritée modifiée, et inversement", () => {
    // D-430 : depuis le minimum de 1 s, une valeur historique hors bornes est au-dessus du maximum (3600 s) ;
    // la modifier en 3536 s reste refusé, 8 s serait admise.
    const baseline = variableParameters({ rows: [[5999, 30], [3600, 30]] });
    expect(accepted(variableParameters({ rows: [[5999, 45], [3600, 30]] }), baseline)).toBe(true);
    expect(accepted(variableParameters({ rows: [[5999, 30], [8, 30]] }), baseline)).toBe(true);
    expect(violations(variableParameters({ rows: [[5999, 30], [3536, 30]] }), baseline)).toEqual([
      expect.objectContaining({ field: "target", seriesNumber: 2, level: "INPUT" }),
    ]);
  });

  it("une Cible n'est tolérée que si le Mode est celui de la ligne de base", () => {
    const baseline = durationParameters(150);
    expect(accepted(repetitionParameters(1500), baseline)).toBe(false);
  });

  it("une Cible UNSET héritée reste toujours une violation (bloque ✓ et Terminer)", () => {
    const baseline = durationParameters("UNSET", 3, 10);
    expect(accepted(cloneExecutionParameters(baseline), baseline)).toBe(false);
    expect(accepted(cloneExecutionParameters(baseline), "STORAGE")).toBe(false);
    expect(accepted(durationParameters(30, 3, 10), baseline)).toBe(true);
  });
});

describe("PRE4-3.2/AC12 — alignement des Séries sur la ligne de base (AD-13)", () => {
  // D-430 : aucune valeur positive n'est plus sous le minimum (1 s) ; la seconde valeur historique hors bornes est 3600 s.
  const legacy = variableParameters({ rows: [[30, 10], [5999, 20], [3600, 30]], cadenceBeepIntervalSeconds: 11 });
  const moved = variableParameters({ rows: [[5999, 20], [30, 10], [3600, 30]], cadenceBeepIntervalSeconds: 11 });
  // Q36 : plus de pas dans le détail de la violation, seulement les bornes (minimum 1 s, D-430).
  const outOfGrid = (seriesNumber: number) => ({
    code: "OUT_OF_RANGE",
    field: "target",
    level: "INPUT",
    // PRE-9 (B.3, COMP §3) : borne basse de la Cible 0 (1 auparavant).
    details: { min: 0, max: 3535 },
    seriesNumber,
  });

  it("sans identité (Éditeur, Terminer) : une ligne historique déplacée sans modification est appariée par valeur", () => {
    expect(validateForSave(moved, legacy)).toEqual({ ok: true, value: moved });
    expect(alignRowsToBaseline(seriesRowsOfInput(moved), seriesRowsOfInput(legacy))).toEqual([1, 0, 2]);
  });

  it("appariement glouton dans l'ordre, chaque ligne de base au plus une fois, puis repli par rang", () => {
    const base = seriesRowsOfInput(variableParameters({ rows: [[5999, 20], [5999, 20], [7, 30]] }));
    const rows = seriesRowsOfInput(variableParameters({ rows: [[5999, 20], [5999, 20], [5999, 20], [8, 30]] }));
    expect(alignRowsToBaseline(rows, base)).toEqual([0, 1, 2, null]);
    // Repli exclusif : le rang déjà apparié par valeur n'est pas réutilisé.
    const swapped = seriesRowsOfInput(variableParameters({ rows: [[7, 30], [10, 9]] }));
    const swappedBase = seriesRowsOfInput(variableParameters({ rows: [[5999, 20], [7, 30]] }));
    expect(alignRowsToBaseline(swapped, swappedBase)).toEqual([1, 1]);
    expect(alignRowsToBaseline(swapped, swappedBase, { exclusive: true })).toEqual([1, null]);
    // La troisième 5999 s n'a pas de base de même valeur : repli sur le rang 2 (7 s), donc soumise aux bornes.
    expect(violations(variableParameters({ rows: [[5999, 20], [5999, 20], [5999, 20]] }), variableParameters({ rows: [[5999, 20], [5999, 20], [7, 30]] }))).toEqual([
      outOfGrid(3),
    ]);
  });

  it("identités fournies : alignement suivi tel quel ; entrée null → pas de base", () => {
    expect(validateForSave(moved, legacy, { baselineRowIndexes: [1, 0, 2] }).ok).toBe(true);
    expect(violations(moved, legacy, { baselineRowIndexes: [0, 1, 2] })).toEqual([outOfGrid(1)]);
    expect(violations(moved, legacy, { baselineRowIndexes: [null, 0, 2] })).toEqual([outOfGrid(1)]);
  });

  it("garde : longueur incohérente → aucune base ; entrée non entière, hors bornes ou en double → pas de base pour cette ligne", () => {
    expect(violations(moved, legacy, { baselineRowIndexes: [1, 0] })).toEqual([outOfGrid(1), outOfGrid(3)]);
    expect(violations(moved, legacy, { baselineRowIndexes: [1, 0, 2, 2] })).toEqual([outOfGrid(1), outOfGrid(3)]);
    expect(violations(moved, legacy, { baselineRowIndexes: [1.5, 0, 2] })).toEqual([outOfGrid(1)]);
    expect(violations(moved, legacy, { baselineRowIndexes: [1, 0, 3] })).toEqual([outOfGrid(3)]);
    expect(violations(moved, legacy, { baselineRowIndexes: [1, 0, -1] })).toEqual([outOfGrid(3)]);
    expect(violations(moved, legacy, { baselineRowIndexes: [1, 1, 2] })).toEqual([outOfGrid(1)]);
  });

  it("Régime identiques : la Cible commune est alignée comme une ligne unique", () => {
    const uniformLegacy = durationParameters(5999, 3, 10);
    expect(validateForSave(cloneExecutionParameters(uniformLegacy), uniformLegacy).ok).toBe(true);
    expect(validateForSave(cloneExecutionParameters(uniformLegacy), uniformLegacy, { baselineRowIndexes: [0] }).ok).toBe(true);
    const required = [{ code: "OUT_OF_RANGE", field: "target", level: "INPUT", details: { min: 0, max: 3535 } }];
    expect(violations(cloneExecutionParameters(uniformLegacy), uniformLegacy, { baselineRowIndexes: [null] })).toEqual(required);
    expect(violations(cloneExecutionParameters(uniformLegacy), uniformLegacy, { baselineRowIndexes: [0, 1] })).toEqual(required);
    // Base variable, entrée identiques : la Cible commune est appariée à une ligne de même valeur.
    expect(validateForSave(durationParameters(5999, 3, 20), legacy).ok).toBe(true);
    // Pause différente : pas d'appariement par valeur, repli sur le rang 0 (30 s) → 5999 s soumise aux bornes.
    expect(violations(durationParameters(5999, 3, 15), legacy)).toEqual(required);
  });
});

describe("PRE4-Q36 — Cible Durée à la seconde (décision de Hermann du 2026-10-17)", () => {
  it("PRE4-Q36, D-430 — 31, 7, 4, 1 et 3533 s admises ; 3536 s refusée ; 0 refusé [PRE-9 B.3 : 0 seul refusé pour volume nul] ; 5999 s héritée non modifiée tolérée (H25)", () => {
    for (const seconds of [31, 7, 4, 1, 3533]) {
      expect({ seconds, ok: accepted(durationParameters(seconds), null) }).toEqual({ seconds, ok: true });
    }
    expect(violations(durationParameters(3536), null)).toEqual([
      { code: "OUT_OF_RANGE", field: "target", level: "INPUT", details: { min: 0, max: 3535 } },
    ]);
    // Une Durée par Série de 0 s est refusée (Δ50) : une Cible `NUMBER` est un entier ≥ 1.
    // [PRE-9 B.3, COMP §3 du 28/10 : la Cible 0 est admise ; un Exercice dont TOUTES les Cibles
    // valent 0 est refusé pour volume total nul (ARB-10).]
    expect(violations(durationParameters(0), null)).toEqual([{ code: "ZERO_VOLUME", field: "target", level: "STRUCTURE" }]);
    const legacy5999 = durationParameters(5999, 2, 30);
    expect(accepted(cloneExecutionParameters(legacy5999), legacy5999)).toBe(true);
    expect(accepted(durationParameters(3533, 2, 30), legacy5999)).toBe(true);
    expect(accepted(durationParameters(3536, 2, 30), legacy5999)).toBe(false);
  });
});

describe("PRE4-1.1/AC16 — projection scalaire unique", () => {
  it("première Cible FAILURE ou UNSET → cible scalaire NULL, jamais la Cible numérique suivante", () => {
    expect(projectScalars(variableParameters({ mode: "DURATION", rows: [["FAILURE", 10], [30, 10]] }))).toEqual({
      executionMode: "DURATION",
      durationSeconds: null,
      repetitionCount: null,
      seriesCount: 2,
      pauseSeconds: 10,
      sideMode: "UNILATERAL",
      sideRecoverySeconds: 0,
    });
    expect(projectScalars(repetitionParameters(12, 3, 20))).toEqual({
      executionMode: "REPETITIONS",
      durationSeconds: null,
      repetitionCount: 12,
      seriesCount: 3,
      pauseSeconds: 20,
      sideMode: "UNILATERAL",
      sideRecoverySeconds: 0,
    });
    expect(projectScalars(variableParameters({ mode: "REPETITIONS", rows: [["UNSET", 5], [8, 10]] })).repetitionCount).toBeNull();
  });
});

describe("Création", () => {
  // Recette iPhone du 29/10/2026 (Hermann : « Sélectionner par défaut Durée, Sans (changement de côté) ») :
  // remplace « Mode et côté non renseignés » (v13 §6) pour les nouveaux Exercices.
  it("brouillon de création : Mode Durée et côté Sans présélectionnés, Série 1 à Cible à renseigner, Pause 0, Bip 0, CR/Fin du Profil", () => {
    expect(createEmptyExecutionParameters({ countdownSeconds: 10, endSeconds: 5 })).toEqual({
      version: 6,
      mode: "DURATION",
      series: { kind: "UNIFORM", count: 1, target: { kind: "UNSET" }, pauseSeconds: 0, loadKg: 0, workPhases: [] },
      sideMode: "UNILATERAL",
      sideOrder: "BY_SIDE",
      sideRecoverySeconds: 0,
      cadenceBeepIntervalSeconds: 0,
      countdownSeconds: 10,
      endSeconds: 5,
      loadEnabled: false,
    });
  });
});

describe("PRE4-3.4 — position d’ouverture du Sélecteur de cible (AD-16, Q21, Q25, Q36)", () => {
  it("PRE4-3.4/AC4 — nearestGridValue borne seulement depuis Q36 : 0 → 1 (D-430) [PRE-9 B.3 : 0 → 0], 5999 → 3535, valeurs dans les bornes inchangées (1, 4, 7, 31, 5, 3535)", () => {
    expect(nearestGridValue("DURATION", 0)).toBe(0);
    expect(nearestGridValue("DURATION", 1)).toBe(1);
    expect(nearestGridValue("DURATION", 4)).toBe(4);
    expect(nearestGridValue("DURATION", 5999)).toBe(3535);
    expect(nearestGridValue("DURATION", 7)).toBe(7);
    expect(nearestGridValue("DURATION", 31)).toBe(31);
    expect(nearestGridValue("DURATION", 5)).toBe(5);
    expect(nearestGridValue("DURATION", 3535)).toBe(3535);
    expect(nearestGridValue("DURATION", 3536)).toBe(3535);
  });

  it("PRE4-3.4/AC4 — nearestGridValue : arrondi à l’entier (7,4 → 7 ; 7,5 → 8), +∞ → borne haute, −∞ et NaN → borne basse, négatif → borne basse", () => {
    expect(nearestGridValue("DURATION", 7.4)).toBe(7);
    expect(nearestGridValue("DURATION", 7.5)).toBe(8);
    expect(nearestGridValue("DURATION", Number.POSITIVE_INFINITY)).toBe(3535);
    // PRE-9 (B.3, COMP §3) : borne basse 0.
    expect(nearestGridValue("DURATION", Number.NEGATIVE_INFINITY)).toBe(0);
    expect(nearestGridValue("DURATION", Number.NaN)).toBe(0);
    expect(nearestGridValue("DURATION", -30)).toBe(0);
    expect(nearestGridValue("REPETITIONS", Number.POSITIVE_INFINITY)).toBe(999);
    expect(nearestGridValue("REPETITIONS", Number.NaN)).toBe(0);
  });

  it("PRE4-3.4/AC4 — nearestGridValue en Répétitions : 1..999, sans multiple de 5 (1500 → 999, 0 → 1, 7 → 7)", () => {
    expect(nearestGridValue("REPETITIONS", 1500)).toBe(999);
    expect(nearestGridValue("REPETITIONS", 0)).toBe(0); // PRE-9 (B.3, COMP §3) : 0..999.
    expect(nearestGridValue("REPETITIONS", 7)).toBe(7);
    expect(nearestGridValue("REPETITIONS", 100)).toBe(100);
  });

  it("PRE4-3.4/AC3 — selectorOpeningPosition : UNSET → 00:01 en Durée (D-430) et 1 en Répétitions (Q25) ; FAILURE → option échec ; NUMBER → nearestGridValue", () => {
    expect(selectorOpeningPosition("DURATION", unsetTarget())).toEqual({ kind: "NUMBER", value: 1 });
    expect(selectorOpeningPosition("REPETITIONS", unsetTarget())).toEqual({ kind: "NUMBER", value: 1 });
    expect(selectorOpeningPosition("DURATION", failureTarget())).toEqual({ kind: "FAILURE" });
    expect(selectorOpeningPosition("REPETITIONS", failureTarget())).toEqual({ kind: "FAILURE" });
    expect(selectorOpeningPosition("DURATION", numberTarget(30))).toEqual({ kind: "NUMBER", value: 30 });
    expect(selectorOpeningPosition("DURATION", numberTarget(5999))).toEqual({ kind: "NUMBER", value: 3535 });
    expect(selectorOpeningPosition("DURATION", numberTarget(7))).toEqual({ kind: "NUMBER", value: 7 });
    expect(selectorOpeningPosition("REPETITIONS", numberTarget(1500))).toEqual({ kind: "NUMBER", value: 999 });
  });
});

describe("PRE4-3.6 — `stepTarget` et `stepWithinBounds` (AD-16, Q13, Q26, Q36, P38)", () => {
  it("PRE4-3.6/AC5 — depuis 7 s (valide depuis Q36) : + → 8 s, − → 6 s ; depuis 5999 s : + indisponible, − → 3535 s ; depuis 1500 rép. : + indisponible, − → 999", () => {
    expect(stepTarget("DURATION", numberTarget(7), 1)).toEqual(numberTarget(8));
    expect(stepTarget("DURATION", numberTarget(7), -1)).toEqual(numberTarget(6));
    expect(stepTarget("DURATION", numberTarget(5999), 1)).toBe("unavailable");
    expect(stepTarget("DURATION", numberTarget(5999), -1)).toEqual(numberTarget(3535));
    expect(stepTarget("REPETITIONS", numberTarget(1500), 1)).toBe("unavailable");
    expect(stepTarget("REPETITIONS", numberTarget(1500), -1)).toEqual(numberTarget(999));
    // Bornes atteintes : saturation, sans rebouclage.
    expect(stepTarget("DURATION", numberTarget(3535), 1)).toBe("unavailable");
    // D-430 : 5 s n'est plus la borne ; − depuis 5 s donne 4 s, et la borne basse est 1 s.
    expect(stepTarget("DURATION", numberTarget(5), -1)).toEqual(numberTarget(4));
    // PRE-9 (B.3, COMP §3) : la borne basse est 0 ; − depuis 1 donne 0, puis indisponible.
    expect(stepTarget("DURATION", numberTarget(1), -1)).toEqual(numberTarget(0));
    expect(stepTarget("REPETITIONS", numberTarget(1), -1)).toEqual(numberTarget(0));
    expect(stepTarget("DURATION", numberTarget(0), -1)).toBe("unavailable");
    expect(stepTarget("REPETITIONS", numberTarget(0), -1)).toBe("unavailable");
    expect(stepTarget("REPETITIONS", numberTarget(999), 1)).toBe("unavailable");
  });

  it("PRE4-3.6/AC4 — Cible `UNSET` : + donne la valeur minimale (1 s depuis D-430, 1), − indisponible ; `FAILURE` : indisponible dans les deux sens (Q13, Q26)", () => {
    expect(stepTarget("DURATION", unsetTarget(), 1)).toEqual(numberTarget(1));
    expect(stepTarget("REPETITIONS", unsetTarget(), 1)).toEqual(numberTarget(1));
    expect(stepTarget("DURATION", unsetTarget(), 1, 10)).toEqual(numberTarget(1));
    expect(stepTarget("DURATION", unsetTarget(), -1)).toBe("unavailable");
    expect(stepTarget("REPETITIONS", unsetTarget(), -1)).toBe("unavailable");
    for (const mode of EXECUTION_MODES) {
      expect(stepTarget(mode, failureTarget(), 1)).toBe("unavailable");
      expect(stepTarget(mode, failureTarget(), -1)).toBe("unavailable");
    }
  });

  it("PRE4-3.6/AC6 — paliers du maintien : multiples directionnels dans les bornes (37 → 40 au pas 5, 41 → 50 au pas 10, 3533 → 3535)", () => {
    expect(stepTarget("DURATION", numberTarget(37), 1, 5)).toEqual(numberTarget(40));
    expect(stepTarget("DURATION", numberTarget(37), -1, 5)).toEqual(numberTarget(35));
    expect(stepTarget("DURATION", numberTarget(41), 1, 10)).toEqual(numberTarget(50));
    expect(stepTarget("DURATION", numberTarget(3533), 1, 10)).toEqual(numberTarget(3535));
    expect(stepTarget("REPETITIONS", numberTarget(97), 1, 5)).toEqual(numberTarget(100));
  });

  it("PRE4-3.6/AC5 — `stepWithinBounds` ne renvoie jamais une valeur inférieure à la courante pour + ni supérieure pour −", () => {
    for (const current of [1, 2, 4, 5, 7, 300, 3535, 3536, 5999]) {
      for (const stepSize of [1, 5, 10]) {
        // Bornes de la Cible Durée (1..3535 depuis D-430).
        expect(stepWithinBounds(current, 1, stepSize, 1, 3535)).toBeGreaterThanOrEqual(current);
        expect(stepWithinBounds(current, -1, stepSize, 1, 3535)).toBeLessThanOrEqual(current);
      }
    }
    expect(stepWithinBounds(5999, 1, 5, 1, 3535)).toBe(5999);
    expect(stepWithinBounds(5999, -1, 5, 1, 3535)).toBe(3535);
  });
});

// --- PRE-5 (story 1.1) : format v3, charge, phases, Condition d'arrêt ---------

/** Phases de fixture : `[libellé, durée]`, identités 1..n (AD-20). */
const phases = (...entries: readonly (readonly [string, number])[]): WorkPhase[] =>
  entries.map(([label, durationSeconds], index) => ({ id: index + 1, label, durationSeconds }));

/** Exercice à phases (Mode Durée, Cible = Σ des phases). */
const withPhases = (workPhases: readonly WorkPhase[], count = 3, pauseSeconds = 15) =>
  uniformParameters({
    mode: "DURATION",
    count,
    target: workPhases.reduce((sum, phase) => sum + phase.durationSeconds, 0),
    pauseSeconds,
    workPhases,
  });

type UniformOf = Extract<ExecutionParameters["series"], { kind: "UNIFORM" }>;

describe("PRE5-1.1/AC2 — écrivain unique (AD-18 ; v5 depuis PRE-7, D-446)", () => {
  it("forme exacte d'AD-18 : clés et ordre de la v2, loadEnabled après endSeconds, loadKg et workPhases toujours écrits ; PRE-7 (D-446) : workPhases après rows en variables", () => {
    expect(serializeExecutionParameters(durationParameters(30, 3, 10))).toBe(
      '{"version":6,"mode":"DURATION","series":{"kind":"UNIFORM","count":3,"target":{"kind":"NUMBER","value":30},"pauseSeconds":10,"loadKg":0,"workPhases":[]},"sideMode":"UNILATERAL","sideOrder":"BY_SIDE","sideRecoverySeconds":0,"cadenceBeepIntervalSeconds":0,"countdownSeconds":0,"endSeconds":0,"loadEnabled":false}',
    );
    expect(
      serializeExecutionParameters(variableParameters({ mode: "REPETITIONS", rows: [[12, 10, 20], ["FAILURE", 0, 0]], loadEnabled: true })),
    ).toBe(
      '{"version":6,"mode":"REPETITIONS","series":{"kind":"VARIABLE","rows":[{"target":{"kind":"NUMBER","value":12},"pauseSeconds":10,"loadKg":20},{"target":{"kind":"FAILURE"},"pauseSeconds":0,"loadKg":0}],"workPhases":[]},"sideMode":"UNILATERAL","sideOrder":"BY_SIDE","sideRecoverySeconds":0,"cadenceBeepIntervalSeconds":0,"countdownSeconds":0,"endSeconds":0,"loadEnabled":true}',
    );
    expect(serializeExecutionParameters(withPhases(phases(["Descente", 6], ["Maintien", 3])))).toContain(
      '"series":{"kind":"UNIFORM","count":3,"target":{"kind":"NUMBER","value":9},"pauseSeconds":15,"loadKg":0,"workPhases":[{"id":1,"label":"Descente","durationSeconds":6},{"id":2,"label":"Maintien","durationSeconds":3}]}',
    );
    // PRE-7 (D-446, complément du 26/10/2026) : le motif commun des séries variables, après les lignes.
    expect(
      serializeExecutionParameters(
        variableParameters({ rows: [[30, 10], [45, 10]], workPhases: [{ id: 1, label: "Descente", durationSeconds: 5 }, { id: 2, label: "Maintien", durationSeconds: 2 }] }),
      ),
    ).toContain(
      '"series":{"kind":"VARIABLE","rows":[{"target":{"kind":"NUMBER","value":30},"pauseSeconds":10,"loadKg":0},{"target":{"kind":"NUMBER","value":45},"pauseSeconds":10,"loadKg":0}],"workPhases":[{"id":1,"label":"Descente","durationSeconds":5},{"id":2,"label":"Maintien","durationSeconds":2}]}',
    );
  });

  it("ni identité de ligne, ni Réserve, ni phrase, ni total, ni Condition d'arrêt sérialisés", () => {
    const decorated = { ...durationParameters(30), rowIds: [1], phrase: "x", stopCondition: "TARGET" } as ExecutionParameters;
    expect(Object.keys(JSON.parse(serializeExecutionParameters(decorated)) as object)).toEqual([
      "version",
      "mode",
      "series",
      "sideMode",
      "sideOrder",
      "sideRecoverySeconds",
      "cadenceBeepIntervalSeconds",
      "countdownSeconds",
      "endSeconds",
      "loadEnabled",
    ]);
  });
});

describe("PRE5-1.1/AC3 — lecteur unique v2 + v3 (AD-18, NFR-10)", () => {
  it("une ligne v2 est relue sans phases, charge Sans, 0 kg partout, aucun autre paramètre changé (SM-3)", () => {
    const v2 = [
      '{"version":2,"mode":"DURATION","series":{"kind":"UNIFORM","count":3,"target":{"kind":"NUMBER","value":30},"pauseSeconds":10},"sideMode":"LEFT_RIGHT","sideOrder":"BY_SERIES","sideRecoverySeconds":5,"cadenceBeepIntervalSeconds":2,"countdownSeconds":3,"endSeconds":4}',
      '{"version":2,"mode":"REPETITIONS","series":{"kind":"VARIABLE","rows":[{"target":{"kind":"NUMBER","value":12},"pauseSeconds":10},{"target":{"kind":"FAILURE"},"pauseSeconds":0}]},"sideMode":"UNILATERAL","sideOrder":"BY_SIDE","sideRecoverySeconds":0,"cadenceBeepIntervalSeconds":0,"countdownSeconds":0,"endSeconds":0}',
    ];
    expect(readExecutionParameters(v2[0])).toEqual(
      durationParameters(30, 3, 10, {
        sideMode: "LEFT_RIGHT",
        sideOrder: "BY_SERIES",
        sideRecoverySeconds: 5,
        cadenceBeepIntervalSeconds: 2,
        countdownSeconds: 3,
        endSeconds: 4,
      }),
    );
    expect(readExecutionParameters(v2[1])).toEqual(variableParameters({ mode: "REPETITIONS", rows: [[12, 10], ["FAILURE", 0]] }));
    for (const json of v2) {
      // Même lecture que `readV2` (grammaire inchangée) ; un réenregistrement écrit du v5 (PRE-7), relu à l'identique.
      expect(readExecutionParameters(json)).toEqual(readV2(json));
      const rewritten = serializeExecutionParameters(readExecutionParameters(json));
      expect(rewritten.startsWith('{"version":6,')).toBe(true);
      expect(readExecutionParameters(rewritten)).toEqual(readV2(json));
    }
  });

  it("v5 (PRE-7, D-446) : aller-retour exact, charge sous Sans, phases et identités conservées, variables comprises ; la même grammaire en v3 reste lue (variables sans phase)", () => {
    const samples: ExecutionParameters[] = [
      durationParameters(30, 3, 10, { sideMode: "RIGHT_LEFT" }),
      { ...withPhases(phases(["Descente", 6], ["Maintien", 3])), sideMode: "LEFT_RIGHT" },
      uniformParameters({ mode: "REPETITIONS", count: 2, target: 12, loadKg: 2.5, loadEnabled: false }),
      variableParameters({ mode: "REPETITIONS", rows: [[12, 10, 20], [10, 10, 0], ["FAILURE", 0, 1.25]], loadEnabled: true }),
      uniformParameters({ count: 2, target: 7, workPhases: [{ id: 4, label: "Seule", durationSeconds: 7 }] }),
      variableParameters({ rows: [[30, 10], [45, 10]], workPhases: [{ id: 1, label: "Descente", durationSeconds: 5 }, { id: 2, label: "Maintien", durationSeconds: 2 }] }),
    ];
    for (const sample of samples) {
      const json = serializeExecutionParameters(sample);
      expect(json.startsWith('{"version":6,')).toBe(true);
      expect(readExecutionParameters(json)).toEqual(sample);
      expect(serializeExecutionParameters(readExecutionParameters(json))).toBe(json);
      // v3 (PRE-5) : mêmes clés ; en variables, la clé `workPhases` est ignorée (aucune phase).
      const v3 = json.replace('"version":6', '"version":3');
      const asV3: ExecutionParameters =
        sample.series.kind === "VARIABLE" ? { ...sample, series: { ...sample.series, workPhases: [] } } : sample;
      expect(readV3(v3)).toEqual(asV3);
      expect(readExecutionParameters(v3)).toEqual(asV3);
    }
  });

  it("v3 incomplet ou mal typé → ExecutionParametersDataError (strict) ; les clés inconnues sont ignorées", () => {
    const json = serializeExecutionParameters(withPhases(phases(["Descente", 6], ["Maintien", 3])));
    const variableJson = serializeExecutionParameters(variableParameters({ rows: [[30, 10, 2.5], [30, 10, 0]] }));
    const broken = [
      json.replace(',"loadEnabled":false', ""),
      json.replace('"loadEnabled":false', '"loadEnabled":0'),
      json.replace('"loadKg":0,', ""),
      json.replace('"loadKg":0', '"loadKg":"0"'),
      json.replace('"loadKg":0', '"loadKg":-1'),
      json.replace('"loadKg":0', '"loadKg":1.3'),
      json.replace(/,"workPhases":\[.*?\]\}/, "}"),
      json.replace(/"workPhases":\[.*?\]\}/, '"workPhases":{}}'),
      variableJson.replace(',"loadKg":2.5', ""),
      variableJson.replace('"loadKg":2.5', '"loadKg":null'),
    ];
    // PRE-7 : la donnée est écrite en v5 ; la même rupture est refusée en v5 et sous l'étiquette v3.
    const asV3 = (value: string) => value.replace('"version":6', '"version":3');
    for (const value of broken) {
      expect(value).not.toBe(json);
      expect(() => readV3(asV3(value))).toThrow(ExecutionParametersDataError);
      expect(() => readExecutionParameters(value)).toThrow(ExecutionParametersDataError);
      expect(() => readExecutionParameters(asV3(value))).toThrow(ExecutionParametersDataError);
    }
    // Une seule ligne VARIABLE sans loadKg (la seconde) suffit à rendre la donnée illisible.
    const secondRowWithoutLoad = variableJson.replace(/(\{"target":\{"kind":"NUMBER","value":30\},"pauseSeconds":10),"loadKg":0\}/, "$1}");
    expect(secondRowWithoutLoad).not.toBe(variableJson);
    expect(secondRowWithoutLoad).toContain('"loadKg":2.5');
    expect(() => readV3(asV3(secondRowWithoutLoad))).toThrow(ExecutionParametersDataError);
    expect(() => readExecutionParameters(secondRowWithoutLoad)).toThrow(ExecutionParametersDataError);
    // PRE-7 (D-446) : en v5, le motif des séries variables est obligatoire et strict ; en v3, il est absent.
    const variableWithoutPhases = variableJson.replace(',"workPhases":[]', "");
    expect(variableWithoutPhases).not.toBe(variableJson);
    expect(() => readExecutionParameters(variableWithoutPhases)).toThrow(ExecutionParametersDataError);
    expect(() => readExecutionParameters(variableJson.replace('"workPhases":[]', '"workPhases":{}'))).toThrow(ExecutionParametersDataError);
    expect(readV3(asV3(variableWithoutPhases)).series.workPhases).toEqual([]);
    expect(readExecutionParameters(json.replace('"loadEnabled":false', '"loadEnabled":false,"futureKey":1'))).toEqual(
      readExecutionParameters(json),
    );
  });

  it("PRE-7 (D-446, R-2) — v3 variable avec une clé workPhases parasite : ignorée (workPhases: []) ; v5 variable sans workPhases → ExecutionParametersDataError", () => {
    const v5 = serializeExecutionParameters(
      variableParameters({ rows: [[30, 10], [45, 10]], workPhases: [{ id: 1, label: "Descente", durationSeconds: 5 }] }),
    );
    expect(v5).toContain('"workPhases":[{"id":1,"label":"Descente","durationSeconds":5}]');
    const v3 = v5.replace('"version":6', '"version":3');
    expect(readExecutionParameters(v3).series.workPhases).toEqual([]);
    expect(readExecutionParameters(v3)).toEqual(variableParameters({ rows: [[30, 10], [45, 10]] }));
    const withoutPhases = v5.replace(/,"workPhases":\[[^\]]*\]/, "");
    expect(withoutPhases).not.toContain("workPhases");
    expect(() => readExecutionParameters(withoutPhases)).toThrow(ExecutionParametersDataError);
  });

  it("version inconnue (7), v1, v4 (PRE-7, Q2), NULL ou JSON corrompu → ExecutionParametersDataError ; readV2 refuse la v3 et la v5, readV3 la v2 et la v5", () => {
    const v5 = serializeExecutionParameters(durationParameters(30));
    const v3 = v5.replace('"version":6', '"version":3');
    for (const json of [
      null,
      undefined,
      "{not json",
      "[]",
      v5.replace('"version":6', '"version":7'),
      v5.replace('"version":6', '"version":1'),
      v5.replace('"version":6', '"version":4'),
    ]) {
      expect(() => readExecutionParameters(json)).toThrow(ExecutionParametersDataError);
    }
    // Un build PRE-4 (lecteur v2 seul) ne lit pas une ligne v3 : erreur explicite, jamais une perte silencieuse.
    expect(() => readV2(v3)).toThrow(ExecutionParametersDataError);
    expect(() => readV2(v5)).toThrow(ExecutionParametersDataError);
    expect(() => readV3(serializeV2(durationParameters(30)))).toThrow(ExecutionParametersDataError);
    expect(() => readV3(v5)).toThrow(ExecutionParametersDataError);
  });
});

describe("PRE5-1.1/AC4 — serializeV2 réservé à la parité de migration010 (AD-18)", () => {
  it("écrit le littéral 2 ; lève une erreur pour des phases, une charge active ou une valeur de charge non nulle", () => {
    expect(serializeV2(durationParameters(30)).startsWith('{"version":2,')).toBe(true);
    expect(() => serializeV2(withPhases(phases(["Descente", 6], ["Maintien", 3])))).toThrow(Error);
    expect(() => serializeV2(uniformParameters({ target: 30, loadEnabled: true }))).toThrow(Error);
    expect(() => serializeV2(uniformParameters({ target: 30, loadKg: 2.5 }))).toThrow(Error);
    expect(() => serializeV2(variableParameters({ rows: [[30, 0, 0], [30, 0, 0.25]] }))).toThrow(Error);
  });
});

describe("PRE5-1.1/AC5 — invariant des phases (AD-20, FR-1, FR-3, FR-40)", () => {
  const valid = withPhases(phases(["Descente", 6], ["Maintien", 3]));

  it("phases cohérentes acceptées à tous les niveaux ; une seule phase et une phase de 1 s admises par le modèle", () => {
    for (const baseline of ["STORAGE", null] as const) {
      expect(accepted(valid, baseline)).toBe(true);
      expect(accepted(withPhases(phases(["Unique", 1])), baseline)).toBe(true);
      expect(accepted(withPhases(phases(["Maintien", 1], ["Relâche", 1])), baseline)).toBe(true);
      expect(accepted(withPhases(phases(["a", 1], ["b", 1], ["c", 1], ["d", 1], ["e", 1], ["f", 1])), baseline)).toBe(true);
      // 20 points de code (un émoji compte pour un, comme `length()` de SQLite).
      expect(accepted(withPhases(phases(["x".repeat(20), 5], ["💪".repeat(20), 5])), baseline)).toBe(true);
      expect(accepted(withPhases(phases(["a", 3000], ["b", 535])), baseline)).toBe(true);
    }
    expect(WORK_PHASE_LIMITS).toEqual({ maxCount: 6, controlMinCount: 2, labelMaxLength: 20, durationMin: 1 });
  });

  it("chaque écart est une violation structurelle (STORAGE compris), sans tolérance de ligne de base ; readV3 le refuse aussi", () => {
    const series = valid.series as UniformOf;
    // PRE-7 (D-446) : « somme ≠ Cible », « Mode Répétitions » et « Cible à l'échec » ne sont
    // plus des écarts (test « D-446 » ci-dessous).
    const refused: readonly [string, ExecutionParameters][] = [
      ["phase de 0 s", withPhases([{ id: 1, label: "a", durationSeconds: 0 }, { id: 2, label: "b", durationSeconds: 9 }])],
      ["durée non entière", withPhases([{ id: 1, label: "a", durationSeconds: 1.5 }, { id: 2, label: "b", durationSeconds: 7.5 }])],
      ["libellé vide", withPhases(phases(["", 6], ["Maintien", 3]))],
      ["libellé blanc", withPhases(phases(["   ", 6], ["Maintien", 3]))],
      ["libellé de 21 points de code", withPhases(phases(["x".repeat(21), 6], ["Maintien", 3]))],
      ["id dupliqué", withPhases([{ id: 1, label: "a", durationSeconds: 6 }, { id: 1, label: "b", durationSeconds: 3 }])],
      ["id 0", withPhases([{ id: 0, label: "a", durationSeconds: 6 }, { id: 1, label: "b", durationSeconds: 3 }])],
      ["sept phases", withPhases(phases(["a", 1], ["b", 1], ["c", 1], ["d", 1], ["e", 1], ["f", 1], ["g", 1]))],
      ["somme de 3 536 s", withPhases(phases(["a", 3000], ["b", 536]))],
    ];
    for (const [label, input] of refused) {
      for (const baseline of ["STORAGE", null, input] as const) {
        const result = validateForSave(input, baseline);
        const flagged = !result.ok && result.violations.some((violation) => violation.field === "workPhases" && violation.level === "STRUCTURE");
        expect({ label, flagged }).toEqual({ label, flagged: true });
      }
      // La même donnée persistée est illisible : `readV3` applique le même invariant.
      const json = serializeExecutionParameters(input);
      expect({ label, readable: readable(json) }).toEqual({ label, readable: false });
    }
    // PRE-7 (D-446) : Mode non renseigné ou Cible à renseigner avec des phases ne sont plus des
    // écarts des phases ; ils restent refusés par leurs propres violations (`mode`, `target`).
    const phaseViolation = (input: ExecutionParametersInput) =>
      violations(input, "STORAGE").some((violation) => violation.field === "workPhases" && violation.level === "STRUCTURE");
    expect(phaseViolation({ ...valid, mode: null })).toBe(false);
    expect(violations({ ...valid, mode: null }, "STORAGE").some((violation) => violation.field === "mode")).toBe(true);
    expect(phaseViolation({ ...valid, series: { ...series, target: unsetTarget() } })).toBe(false);
    expect(violations({ ...valid, series: { ...series, target: unsetTarget() } }, "STORAGE").some((violation) => violation.field === "target")).toBe(true);
  });

  it("PRE-7 (D-446) — phases compatibles avec Durée et Répétitions, à l'objectif et à l'échec ; Cible indépendante de Σ ; données antérieures (Cible = Σ) inchangées", () => {
    const series = valid.series as UniformOf;
    const compatible: readonly [string, ExecutionParameters][] = [
      ["Durée, Cible = Σ (donnée antérieure)", valid],
      ["Durée, Cible 120 s ≠ Σ", { ...valid, series: { ...series, target: numberTarget(120) } }],
      ["Durée, à l'échec", { ...valid, series: { ...series, target: failureTarget() } }],
      ["Répétitions, Cible 10", { ...valid, mode: "REPETITIONS", series: { ...series, target: numberTarget(10) } }],
      ["Répétitions, à l'échec", { ...valid, mode: "REPETITIONS", series: { ...series, target: failureTarget() } }],
    ];
    for (const [label, input] of compatible) {
      for (const baseline of ["STORAGE", null, input] as const) {
        expect({ label, accepted: accepted(input, baseline) }).toEqual({ label, accepted: true });
      }
      // Aller-retour v3 identique : les phases et la Cible sont relues telles quelles.
      expect({ label, read: readExecutionParameters(serializeExecutionParameters(input)) }).toEqual({ label, read: input });
    }
    // Σ reste bornée à 1..3535 (durée du motif, D-430) quel que soit le Mode.
    const outOfRange = withPhases(phases(["a", 3000], ["b", 536]));
    const repetitions = { ...outOfRange, mode: "REPETITIONS" as const, series: { ...(outOfRange.series as UniformOf), target: numberTarget(10) } };
    expect(violations(repetitions, null)).toEqual([
      { code: "OUT_OF_RANGE", field: "workPhases", level: "STRUCTURE", details: { min: 1, max: 3535 } },
    ]);
    // hasMissingPhaseDuration : présentation d'un frère incomplet, indépendante de la Cible.
    expect(hasMissingPhaseDuration(valid)).toBe(false);
    expect(hasMissingPhaseDuration(withPhases([{ id: 1, label: "a", durationSeconds: 6 }, { id: 2, label: "b", durationSeconds: 0 }]))).toBe(true);
    expect(hasMissingPhaseDuration(uniformParameters({ target: 30 }))).toBe(false);
    // PRE-7 (D-446, complément du 26/10/2026) : même prédicat pour le motif commun des séries variables.
    const variableMotif = (seconds: number) =>
      variableParameters({ rows: [[30, 10], [45, 10]], workPhases: [{ id: 1, label: "a", durationSeconds: 5 }, { id: 2, label: "b", durationSeconds: seconds }] });
    expect(hasMissingPhaseDuration(variableMotif(0))).toBe(true);
    expect(hasMissingPhaseDuration(variableMotif(2))).toBe(false);
    expect(hasMissingPhaseDuration(variableParameters({ rows: [[30, 10], [45, 10]] }))).toBe(false);
  });

  it("workPhases absent ou mal typé → violation structurelle", () => {
    const series = valid.series as unknown as Record<string, unknown>;
    expect(violations(withRaw(valid, { series: { ...series, workPhases: undefined } }), "STORAGE")).toEqual([
      { code: "REQUIRED", field: "workPhases", level: "STRUCTURE" },
    ]);
    expect(violations(withRaw(valid, { series: { ...series, workPhases: "none" } }), "STORAGE")).toEqual([
      { code: "UNRECOGNIZED", field: "workPhases", level: "STRUCTURE" },
    ]);
  });

  it("projection : duration_seconds = Σ, dans le CHECK 1..5999 (FR-40) ; normalisation N = 1 sans perte de phases", () => {
    expect(projectScalars(valid)).toEqual(expect.objectContaining({ executionMode: "DURATION", durationSeconds: 9, seriesCount: 3 }));
    const single = withPhases(phases(["Descente", 6], ["Maintien", 3]), 1);
    expect(normalizeEffective(single)).toEqual(single);
  });
});

describe("PRE7-A1.1 — durée de phase manquante (D-438, MFN-02, MFN/AC15)", () => {
  it("une durée 0 est non renseignée : REQUIRED workPhases portant son phaseId, une par phase, à tous les niveaux", () => {
    const input = withPhases([
      { id: 4, label: "a", durationSeconds: 9 },
      { id: 7, label: "b", durationSeconds: 0 },
      { id: 2, label: "c", durationSeconds: 0 },
    ]);
    for (const baseline of ["STORAGE", null, input] as const) {
      expect(violations(input, baseline)).toEqual([
        { code: "REQUIRED", field: "workPhases", level: "STRUCTURE", phaseId: 7 },
        { code: "REQUIRED", field: "workPhases", level: "STRUCTURE", phaseId: 2 },
      ]);
    }
  });

  it("une forme invalide prime sur une durée manquante ; une durée négative n'est pas « manquante »", () => {
    const negative = withPhases([
      { id: 1, label: "a", durationSeconds: 0 },
      { id: 2, label: "b", durationSeconds: -1 },
      { id: 3, label: "c", durationSeconds: 6 },
    ]);
    expect(violations(negative, "STORAGE")).toEqual([{ code: "OUT_OF_RANGE", field: "workPhases", level: "STRUCTURE" }]);
    const blank = withPhases([
      { id: 1, label: "a", durationSeconds: 0 },
      { id: 2, label: " ", durationSeconds: 3 },
    ]);
    expect(violations(blank, "STORAGE")).toEqual([{ code: "OUT_OF_RANGE", field: "workPhases", level: "STRUCTURE" }]);
  });

  it("readV3 refuse toujours une durée 0 stockée : aucun effacement ni complément silencieux", () => {
    const json = serializeExecutionParameters(
      withPhases([
        { id: 1, label: "a", durationSeconds: 6 },
        { id: 2, label: "b", durationSeconds: 0 },
      ]),
    );
    expect(readable(json)).toBe(false);
  });
});

function readable(json: string): boolean {
  try {
    readV3(json);
    return true;
  } catch (error) {
    if (error instanceof ExecutionParametersDataError) {
      return false;
    }
    throw error;
  }
}

describe("PRE5-1.1/AC6 — charge : contrôle structurel et neutralité (AD-19, Δ48)", () => {
  it("finie, ≥ 0, multiple de 0,25, sans plafond : acceptée en identiques et en variables", () => {
    for (const loadKg of [0, 0.25, 1.5, 20, 1000.75]) {
      expect(isValidLoadKg(loadKg)).toBe(true);
      expect(accepted(uniformParameters({ target: 30, loadKg, loadEnabled: true }), null)).toBe(true);
      expect(accepted(variableParameters({ rows: [[30, 10, loadKg], [30, 10, 0]], loadEnabled: true }), "STORAGE")).toBe(true);
    }
  });

  it("−1, NaN, Infinity et 1,3 refusés : violation STRUCTURE du champ loadKg, avec la Série en variables", () => {
    for (const loadKg of [-1, Number.NaN, Number.POSITIVE_INFINITY, 1.3]) {
      expect(isValidLoadKg(loadKg)).toBe(false);
      for (const baseline of ["STORAGE", null] as const) {
        expect(violations(uniformParameters({ target: 30, loadKg }), baseline)).toEqual([
          expect.objectContaining({ field: "loadKg", level: "STRUCTURE" }),
        ]);
        expect(violations(variableParameters({ rows: [[30, 10, 0], [30, 10, loadKg]] }), baseline)).toEqual([
          expect.objectContaining({ field: "loadKg", level: "STRUCTURE", seriesNumber: 2 }),
        ]);
      }
    }
    expect(violations(withRaw(durationParameters(30), { loadEnabled: undefined }), "STORAGE")).toEqual([
      { code: "REQUIRED", field: "loadEnabled", level: "STRUCTURE" },
    ]);
    expect(violations(withRaw(durationParameters(30), { loadEnabled: "yes" }), "STORAGE")).toEqual([
      { code: "UNRECOGNIZED", field: "loadEnabled", level: "STRUCTURE" },
    ]);
  });

  it("sameRowValue et alignRowsToBaseline ignorent la charge", () => {
    const base = seriesRowsOfInput(variableParameters({ rows: [[30, 10, 0], [45, 20, 0]] }));
    const loaded = seriesRowsOfInput(variableParameters({ rows: [[45, 20, 12.5], [30, 10, 2]] }));
    expect(alignRowsToBaseline(loaded, base)).toEqual([1, 0]);
  });

  it("Δ48 — la charge n'a aucun effet sur la projection ni la Condition d'arrêt, en Durée comme en Répétitions, à l'échec compris", () => {
    const pairs: readonly [ExecutionParameters, ExecutionParameters][] = [
      [durationParameters(30, 3, 10), uniformParameters({ mode: "DURATION", count: 3, target: 30, pauseSeconds: 10, loadKg: 20, loadEnabled: true })],
      [repetitionParameters(12, 3, 10), uniformParameters({ mode: "REPETITIONS", count: 3, target: 12, pauseSeconds: 10, loadKg: 20, loadEnabled: true })],
      [
        variableParameters({ mode: "REPETITIONS", rows: [[12, 10], ["FAILURE", 10]] }),
        variableParameters({ mode: "REPETITIONS", rows: [[12, 10, 20], ["FAILURE", 10, 12]], loadEnabled: true }),
      ],
    ];
    for (const [without, withLoad] of pairs) {
      expect(projectScalars(withLoad)).toEqual(projectScalars(without));
      expect(stopConditionOf(withLoad)).toBe(stopConditionOf(without));
    }
  });

  it("normalisation N = 1 depuis une série variable : charge de la première ligne, aucune phase, loadEnabled inchangé", () => {
    const single = variableParameters({ rows: [[30, 10, 7.5]], sideOrder: "BY_SERIES", loadEnabled: true });
    expect(normalizeEffective(single)).toEqual(
      uniformParameters({ count: 1, target: 30, pauseSeconds: 10, loadKg: 7.5, loadEnabled: true, sideOrder: "BY_SIDE" }),
    );
  });
});

describe("PRE5-1.1/AC8 — stopConditionOf (AD-23, FR-20, QN-2)", () => {
  const rows = (...targets: (number | "FAILURE" | "UNSET")[]) =>
    variableParameters({ mode: "REPETITIONS", rows: targets.map((target) => [target, 10] as const) });

  it("identiques : FAILURE si et seulement si la Cible commune est FAILURE ; UNSET et Mode non renseigné → TARGET", () => {
    expect(stopConditionOf(durationParameters(30, 3))).toBe("TARGET");
    expect(stopConditionOf(durationParameters("UNSET", 3))).toBe("TARGET");
    expect(stopConditionOf(uniformParameters({ mode: "REPETITIONS", count: 3, target: "FAILURE" }))).toBe("FAILURE");
    expect(stopConditionOf({ ...durationParameters("UNSET"), mode: null })).toBe("TARGET");
  });

  it("variables : TARGET, FAILURE, MIXED ; cellules vides non comptées ; aucune ligne renseignée → NONE", () => {
    expect(stopConditionOf(rows(12, 10))).toBe("TARGET");
    expect(stopConditionOf(rows("FAILURE", "FAILURE"))).toBe("FAILURE");
    expect(stopConditionOf(rows(12, "FAILURE"))).toBe("MIXED");
    expect(stopConditionOf(rows(12, "UNSET"))).toBe("TARGET");
    expect(stopConditionOf(rows("FAILURE", "UNSET"))).toBe("FAILURE");
    expect(stopConditionOf(rows("UNSET", 12, "FAILURE"))).toBe("MIXED");
    expect(stopConditionOf(rows("UNSET", "UNSET"))).toBe("NONE");
  });

  it("lue sur l'état effectif : N = 1 en variables vaut identiques", () => {
    expect(stopConditionOf(rows("UNSET"))).toBe("TARGET");
    expect(stopConditionOf(rows("FAILURE"))).toBe("FAILURE");
  });
});

describe("PRE5-1.1/AC12 — égalité et clone (AD-9, AD-19, FR-41)", () => {
  it("loadEnabled, loadKg (uniforme et lignes) et workPhases (identités comprises) participent à l'égalité", () => {
    const base = withPhases(phases(["Descente", 6], ["Maintien", 3]));
    const series = base.series as UniformOf;
    const [first, second] = series.workPhases;
    expect(executionParametersEqual(base, cloneExecutionParameters(base))).toBe(true);
    expect(executionParametersEqual(base, { ...base, loadEnabled: true })).toBe(false);
    expect(executionParametersEqual(base, { ...base, series: { ...series, loadKg: 0.25 } })).toBe(false);
    expect(executionParametersEqual(base, { ...base, series: { ...series, workPhases: [first!, { ...second!, id: 7 }] } })).toBe(false);
    expect(executionParametersEqual(base, { ...base, series: { ...series, workPhases: [first!, { ...second!, label: "Pause" }] } })).toBe(false);
    expect(executionParametersEqual(base, { ...base, series: { ...series, workPhases: [second!, first!] } })).toBe(false);
    expect(executionParametersEqual(variableParameters({ rows: [[30, 10, 1]] }), variableParameters({ rows: [[30, 10, 2]] }))).toBe(false);
  });

  it("PRE-7 (D-446, complément du 26/10/2026) — en variables, le motif des phases participe à l'égalité : durée, libellé et ordre", () => {
    const motif: WorkPhase[] = [
      { id: 1, label: "Descente", durationSeconds: 5 },
      { id: 2, label: "Montée", durationSeconds: 2 },
    ];
    const variable = (workPhases: readonly WorkPhase[]) => variableParameters({ rows: [[30, 10], [45, 10]], workPhases });
    const [first, second] = motif;
    expect(executionParametersEqual(variable(motif), variable(motif.map((phase) => ({ ...phase }))))).toBe(true);
    expect(executionParametersEqual(variable(motif), cloneExecutionParameters(variable(motif)))).toBe(true);
    expect(executionParametersEqual(variable(motif), variable([first!, { ...second!, durationSeconds: 3 }]))).toBe(false);
    expect(executionParametersEqual(variable(motif), variable([first!, { ...second!, label: "Pause" }]))).toBe(false);
    expect(executionParametersEqual(variable(motif), variable([second!, first!]))).toBe(false);
    expect(executionParametersEqual(variable(motif), variable([]))).toBe(false);
  });

  it("clone profond : phases et lignes jamais partagées ; modifier la copie ne modifie pas la source", () => {
    const source = withPhases(phases(["Descente", 6], ["Maintien", 3]));
    const copy = cloneExecutionParameters(source);
    expect(copy).toEqual(source);
    const sourcePhases = (source.series as UniformOf).workPhases;
    const copyPhases = (copy.series as UniformOf).workPhases;
    expect(copyPhases).not.toBe(sourcePhases);
    expect(copyPhases[0]).not.toBe(sourcePhases[0]);
    (copyPhases[0] as { label: string }).label = "Modifiée";
    expect(sourcePhases[0]!.label).toBe("Descente");
    const variable = variableParameters({ rows: [[30, 10, 2.5]] });
    const variableCopy = cloneExecutionParameters(variable);
    (variableCopy.series as unknown as { rows: { loadKg: number }[] }).rows[0]!.loadKg = 5;
    expect((variable.series as unknown as { rows: { loadKg: number }[] }).rows[0]!.loadKg).toBe(2.5);
  });
});
