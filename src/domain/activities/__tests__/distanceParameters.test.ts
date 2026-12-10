import { describe, expect, it } from "@jest/globals";

import { computeIntrinsicDuration } from "@/domain/activities/executionCalculations";
import {
  cloneExecutionParameters,
  EXECUTION_PARAMETERS_VERSION,
  executionParametersEqual,
  ExecutionParametersDataError,
  projectScalars,
  readCatalogExecutionParameters,
  readExecutionParameters,
  readResolvedExecutionParameters,
  serializeCatalogExecutionParameters,
  serializeExecutionParameters,
  serializeResolvedExecutionParameters,
  validateForSave,
  type ExecutionParameters,
} from "@/domain/activities/ExecutionParameters";
import { generateExecutionPhrase, phraseText } from "@/domain/activities/executionPhrase";
import { durationParameters, repetitionParameters, uniformParameters, variableParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { seriesLines } from "@/domain/execution/results";

/**
 * Lot 1 Distance / GPS — paramètres v6 (réponse 8 de Hermann) : mode `DISTANCE` (D-656), prescription en micromètres et unité
 * commune (D-657, RM-285), choix de mesure GPS / saisie (D-658), mesure du résultat en Durée à l'objectif (D-659), unité mémorisée du
 * résultat (réponse 4) ; lecture v5 inchangée.
 */

const M = 1_000_000;
const distance = (target: number | "FAILURE", count = 3, pauseSeconds = 45, unit: "m" | "km" | "ft" | "yd" | "mi" = "m"): ExecutionParameters => ({
  ...uniformParameters({ mode: "DISTANCE", count, target, pauseSeconds }),
  distance: { unit, measurement: "GPS" },
});

describe("validation (D-656, D-657, RM-285)", () => {
  it("3 × 400 m : valide ; la prescription est obligatoire en Distance, interdite ailleurs", () => {
    expect(validateForSave(distance(400 * M), null).ok).toBe(true);
    const withoutPrescription = { ...uniformParameters({ mode: "DISTANCE", count: 3, target: 400 * M }) };
    expect(validateForSave(withoutPrescription, null)).toEqual({ ok: false, violations: [{ code: "REQUIRED", field: "distance", level: "STRUCTURE" }] });
    const onRepetitions = { ...repetitionParameters(10, 3, 45), distance: { unit: "m" as const, measurement: "GPS" as const } };
    expect(validateForSave(onRepetitions, null)).toEqual({ ok: false, violations: [{ code: "UNRECOGNIZED", field: "distance", level: "STRUCTURE" }] });
    const badUnit = { ...distance(400 * M), distance: { unit: "furlong", measurement: "GPS" } } as unknown as ExecutionParameters;
    expect(validateForSave(badUnit, "STORAGE").ok).toBe(false);
  });

  it("bornes de saisie sur la valeur exacte : sous 1 m ou au-delà de 180 km refusés ; 0 volontaire admis si une série a du volume ; à l'échec admis", () => {
    expect(validateForSave(distance(914_400 /* 3 ft */, 1, 0, "ft"), null)).toEqual({
      ok: false,
      violations: [{ code: "OUT_OF_RANGE", field: "target", level: "INPUT", details: { min: 1_000_000, max: 180_000_000_000 } }],
    });
    expect(validateForSave(distance(180_000_000_001, 1, 0), null).ok).toBe(false);
    expect(validateForSave(distance(180_000_000_000, 1, 0, "km"), null).ok).toBe(true);
    const zeroAndFour = { ...variableParameters({ mode: "DISTANCE", rows: [[0, 30], [400 * M, 0]] }), distance: { unit: "m" as const, measurement: "MANUAL" as const } };
    expect(validateForSave(zeroAndFour, null).ok).toBe(true);
    expect(validateForSave(distance(0, 2), null).ok).toBe(false); // volume nul
    expect(validateForSave(distance("FAILURE"), null).ok).toBe(true);
    // Une valeur héritée hors bornes non modifiée reste tolérée (H25), comme dans les autres modes.
    expect(validateForSave(distance(914_400, 1, 0, "ft"), distance(914_400, 1, 0, "ft")).ok).toBe(true);
  });

  it("mesure du résultat : Durée à l'objectif seulement (D-659) ; unité du résultat seulement si une distance est produite", () => {
    expect(validateForSave({ ...durationParameters(60, 1), resultMeasure: { kind: "DISTANCE", measurement: "GPS" } }, null).ok).toBe(true);
    expect(validateForSave({ ...durationParameters(60, 1), resultMeasure: { kind: "REPETITIONS" } }, null).ok).toBe(true);
    expect(validateForSave({ ...durationParameters("FAILURE", 1), resultMeasure: { kind: "REPETITIONS" } }, null)).toEqual({
      ok: false,
      violations: [{ code: "UNRECOGNIZED", field: "resultMeasure", level: "STRUCTURE" }],
    });
    expect(validateForSave({ ...repetitionParameters(10, 1), resultMeasure: { kind: "REPETITIONS" } }, null).ok).toBe(false);
    expect(validateForSave({ ...durationParameters(60, 1), resultMeasure: { kind: "DISTANCE", measurement: "MANUAL" }, resultDistanceUnit: "km" }, null).ok).toBe(true);
    expect(validateForSave({ ...distance(400 * M), resultDistanceUnit: "km" }, null).ok).toBe(true);
    expect(validateForSave({ ...durationParameters(60, 1), resultDistanceUnit: "km" }, null)).toEqual({
      ok: false,
      violations: [{ code: "UNRECOGNIZED", field: "resultDistanceUnit", level: "STRUCTURE" }],
    });
  });
});

describe("sérialisation v6, lecture v5 (réponse 8)", () => {
  it("aller-retour exact des formes canonique, résolue et Catalogue, clés de distance après les autres", () => {
    const parameters: ExecutionParameters = { ...distance(400 * M), resultDistanceUnit: "km" };
    const json = serializeExecutionParameters(parameters);
    expect(json.startsWith(`{"version":${EXECUTION_PARAMETERS_VERSION},"mode":"DISTANCE",`)).toBe(true);
    expect(json.endsWith(`"loadEnabled":false,"distance":{"unit":"m","measurement":"GPS"},"resultDistanceUnit":"km"}`)).toBe(true);
    expect(readExecutionParameters(json)).toEqual(parameters);
    expect(readResolvedExecutionParameters(serializeResolvedExecutionParameters(parameters))).toEqual(parameters);
    const timed: ExecutionParameters = { ...durationParameters(720, 1), resultMeasure: { kind: "DISTANCE", measurement: "MANUAL" } };
    expect(readExecutionParameters(serializeExecutionParameters(timed))).toEqual(timed);
    const catalog = { ...parameters, version: 6 as const, series: { kind: "UNIFORM" as const, count: 3, target: { kind: "NUMBER" as const, value: 400 * M }, pauseSeconds: 45, loadKg: 0, phaseDurations: [] } };
    expect(readCatalogExecutionParameters(serializeCatalogExecutionParameters(catalog))).toEqual(catalog);
  });

  it("une donnée v5 (sans clé de distance) est relue telle quelle, en mémoire v6 ; une v5 en Distance est refusée", () => {
    const v5 = serializeExecutionParameters(repetitionParameters(12, 3, 60)).replace('"version":6', '"version":5');
    expect(readExecutionParameters(v5)).toEqual(repetitionParameters(12, 3, 60));
    expect(readResolvedExecutionParameters(v5)).toEqual(repetitionParameters(12, 3, 60));
    const v5Distance = serializeExecutionParameters(distance(400 * M)).replace('"version":6', '"version":5');
    expect(() => readExecutionParameters(v5Distance)).toThrow(ExecutionParametersDataError);
    expect(() => readResolvedExecutionParameters(v5Distance)).toThrow(ExecutionParametersDataError);
  });

  it("v6 strict : prescription absente en Distance, mesure du résultat hors Durée, unité inconnue → erreur de données", () => {
    const json = serializeExecutionParameters(distance(400 * M));
    expect(() => readExecutionParameters(json.replace(',"distance":{"unit":"m","measurement":"GPS"}', ""))).toThrow(ExecutionParametersDataError);
    expect(() => readExecutionParameters(json.replace('"unit":"m"', '"unit":"league"'))).toThrow(ExecutionParametersDataError);
    expect(() => readExecutionParameters(`${json.slice(0, -1)},"resultMeasure":{"kind":"REPETITIONS"}}`)).toThrow(ExecutionParametersDataError);
  });

  it("égalité et copie profonde prennent en compte les clés de distance", () => {
    const a = distance(400 * M);
    const copy = cloneExecutionParameters(a);
    expect(copy).toEqual(a);
    expect(copy.distance).not.toBe(a.distance);
    expect(executionParametersEqual(a, copy)).toBe(true);
    expect(executionParametersEqual(a, { ...a, distance: { unit: "km", measurement: "GPS" } })).toBe(false);
    expect(executionParametersEqual(a, { ...a, distance: { unit: "m", measurement: "MANUAL" } })).toBe(false);
    expect(executionParametersEqual(a, { ...a, resultDistanceUnit: "km" })).toBe(false);
  });
});

describe("projections, durée, phrase, résultats", () => {
  it("colonnes scalaires : ni durée ni répétitions en Distance (CHECK de la migration 049)", () => {
    expect(projectScalars(distance(400 * M))).toEqual(
      expect.objectContaining({ executionMode: "DISTANCE", durationSeconds: null, repetitionCount: null, seriesCount: 3, pauseSeconds: 45 }),
    );
  });

  it("durée d'une série en Distance : omise, exactement comme des répétitions non cadencées ; seules les pauses sont connues (« ≥ »)", () => {
    const result = computeIntrinsicDuration(distance(400 * M));
    const repetitions = computeIntrinsicDuration(repetitionParameters(10, 3, 45));
    expect(result.kind).toBe("omitted");
    expect(repetitions.kind).toBe("omitted");
    expect(result.knownSeconds).toBe(repetitions.knownSeconds);
    expect(result.knownSeconds).toBe(135); // trois pauses de 45″ (la dernière est remplacée par la Récupération à l'occurrence)
  });

  it("phrase : « 3 séries de 400 m » ; unité commune de l'exercice", () => {
    expect(phraseText(generateExecutionPhrase(distance(400 * M))!)).toContain("3 séries de 400 m");
    expect(phraseText(generateExecutionPhrase(distance(2_400 * M, 1, 0, "km"))!)).toContain("de 2,4 km");
    const variable = { ...variableParameters({ mode: "DISTANCE", rows: [[400 * M, 30], [800 * M, 0]] }), distance: { unit: "m" as const, measurement: "GPS" as const } };
    expect(phraseText(generateExecutionPhrase(variable)!)).toContain("de distance variable (400 m");
  });

  it("résultats : une série en Distance garde son mode (non-régression de la ligne qui classait tout mode non Durée en Répétitions)", () => {
    const lines = seriesLines(
      { exerciseId: "e", occurrenceKey: "o", status: "COMPLETED", activeMs: 0, series: [{ key: "k1", series: 1, completion: "COMPLETED" }] } as never,
      () => ({ mode: "DISTANCE", target: { kind: "NUMBER", value: 400 * M } }),
      new Map(),
    );
    expect(lines).toEqual([expect.objectContaining({ mode: "DISTANCE", target: 400 * M, done: 400 * M, partialKey: null })]);
  });
});
