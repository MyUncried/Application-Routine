import { describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { ExecutionParameters } from "@/domain/activities/ExecutionParameters";
import { seriesRowsOf } from "@/domain/activities/ExecutionParameters";
import { compileExecutablePlan } from "@/domain/execution/plan";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import { appendModelToDraft, buildModelElements, initialAnswers, initialMovementValues, type FormatModelKey, type ModelAnswers, type ModelMovement } from "@/domain/sessions/formatModels";
import {
  composedFormats,
  composedPlacementRefusal,
  composedViolations,
  type ComposedCircuitMember,
  type ComposedElement,
  type ComposedStructure,
  type StructureFormat,
} from "@/domain/sessions/formatObject";
import { formatToLegacy, formatsAwaitingEngine, legacyConversionBlocks, legacyToFormatStructure, totalizedSeries } from "@/domain/sessions/formatObjectConversion";
import {
  composedDraftOf,
  duplicateComposedFormat,
  legacyDraftOf,
  moveComposedItem,
  removeComposedExercise,
  removeComposedFormat,
  stepComposedItem,
  type ComposedDraft,
} from "@/domain/sessions/formatObjectLayout";
import { buildComposedModelElements, composedConfigurationValidity, composedMemberRemovalBlock, computeComposedStructureDuration } from "@/domain/sessions/formatObjectRules";
import { createEmptyDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { createSessionSnapshot, readSessionSnapshot, upgradeSnapshot, SESSION_SNAPSHOT_FORMAT_VERSION } from "@/domain/sessions/sessionSnapshot";
import { computeStructureDuration, mapStructure, type SessionStructure, type StructureElement } from "@/domain/sessions/structure";

/**
 * Lot « Format objet », étape 1 (02/12/2026) — modèle cible (D-618 à D-624), reconnaissance des anciennes formes (plan, Q1 à Q8),
 * abaissement exact, instantané v2, D-622 rebranché sur le Format conteneur.
 */

const base = (id: string, parameters = repetitionParameters(10, 3, 45)): SessionDraftExercise => ({
  id,
  type: "EXERCISE",
  structuralPosition: "BEFORE_TOUR",
  name: `Mouvement ${id}`,
  executionParameters: parameters,
  postActivityRecoverySeconds: 90,
  instruction: null,
  bodyZoneIds: [],
  sideMode: "UNILATERAL",
  sourceMovementId: `mv-${id}`,
});

/** Valeurs complètes (objectifs renseignés) pour que l'instantané et le plan se construisent. */
function filledValues(key: FormatModelKey, answers: ModelAnswers, exercise: SessionDraftExercise): ModelMovement["values"] {
  const values = initialMovementValues(key, answers, exercise);
  switch (key) {
    case "EMOM":
      return { ...values, cells: Array.from({ length: answers.seriesCount ?? 6 }, () => ({ repetitions: 8, loadKg: null })) };
    case "SUPERSET":
      return { ...values, cells: Array.from({ length: answers.roundCount ?? 3 }, () => ({ repetitions: 8, loadKg: null })) };
    case "DEATH_BY":
      return { ...values, start: 3, startIncrement: 1 };
    case "AMRAP":
      return { ...values, increment: 0 };
    default:
      return values;
  }
}

type Case = { readonly label: string; readonly key: FormatModelKey; readonly answers?: ModelAnswers; readonly count: number; readonly buyIn?: boolean };

const CASES: readonly Case[] = [
  { label: "AMRAP, 1 mouvement", key: "AMRAP", count: 1 },
  { label: "AMRAP, 2 mouvements, 1 bloc, repos par défaut", key: "AMRAP", count: 2 },
  { label: "AMRAP, 2 mouvements, 1 bloc sans repos", key: "AMRAP", answers: { restBetweenBlocksSeconds: 0 }, count: 2 },
  { label: "AMRAP, 3 blocs, buy-in", key: "AMRAP", answers: { blockCount: 3, restBetweenBlocksSeconds: 90, buyIn: true, increasingVolume: true }, count: 3, buyIn: true },
  { label: "For time, 1 mouvement", key: "FOR_TIME", answers: { timeCapSeconds: 600 }, count: 1 },
  { label: "For time, en alternance", key: "FOR_TIME", answers: { execution: "ALTERNATED", restBetweenRoundsSeconds: 30, timeCapSeconds: 900 }, count: 2 },
  { label: "For time, à la suite", key: "FOR_TIME", answers: { execution: "SEQUENCE", timeCapSeconds: 900 }, count: 2 },
  { label: "EMOM, 1 mouvement", key: "EMOM", count: 1 },
  { label: "EMOM, dans chaque intervalle", key: "EMOM", answers: { execution: "EACH_INTERVAL" }, count: 2 },
  { label: "EMOM, à la suite", key: "EMOM", answers: { execution: "SEQUENCE" }, count: 2 },
  { label: "EMOM, en alternance", key: "EMOM", answers: { execution: "ALTERNATED" }, count: 2 },
  { label: "Death by, 1 mouvement", key: "DEATH_BY", answers: { startRepetitions: 3, increment: 1 }, count: 1 },
  { label: "Death by, dans chaque intervalle", key: "DEATH_BY", answers: { execution: "EACH_INTERVAL" }, count: 2 },
  { label: "Death by, en alternance", key: "DEATH_BY", answers: { execution: "ALTERNATED" }, count: 2 },
  { label: "Death by, à la suite", key: "DEATH_BY", answers: { execution: "SEQUENCE" }, count: 2 },
  { label: "Tabata, à la suite", key: "TABATA", count: 2 },
  { label: "Superset", key: "SUPERSET", count: 2 },
  { label: "Renforcement, en alternance", key: "STRENGTH", answers: { execution: "ALTERNATED" }, count: 2 },
];

let sequence = 0;
const newId = () => `c${++sequence}`;

function movementsOf(item: Case, answers: ModelAnswers): ModelMovement[] {
  return Array.from({ length: item.count }, (_, index) => {
    const exercise = base(`${item.key}-${index}`);
    return { exercise, values: filledValues(item.key, answers, exercise), ...(item.buyIn === true && index === 0 ? { buyIn: true as const } : {}) };
  });
}

function built(item: Case): readonly StructureElement<SessionDraftExercise>[] {
  // AMRAP : incrément saisi (D-607 complément : absent, la séance n'est pas lançable).
  const answers = { ...initialAnswers(item.key), ...(item.key === "AMRAP" ? { increasingVolume: true } : {}), ...item.answers };
  return buildModelElements(item.key, answers, movementsOf(item, answers), newId);
}

const structureOf = (elements: readonly StructureElement<SessionDraftExercise>[]): SessionStructure<SessionDraftExercise> => ({ elements, stopPoints: [] });
const only = <E,>(structure: ComposedStructure<E>): ComposedElement<E> => {
  expect(structure.elements).toHaveLength(1);
  return structure.elements[0]!;
};
// D-631 (04/12/2026) : un membre de circuit peut aussi être le format d'un modèle (`MODEL`) — type élargi, attendu inchangé.
const formatOf = <E,>(element: ComposedElement<E> | ComposedCircuitMember<E> | undefined): StructureFormat<E> => {
  if (element?.kind !== "FORMAT") throw new Error(`Format attendu, ${element?.kind} reçu.`);
  return element.format;
};
const byLabel = (label: string) => CASES.find((item) => item.label === label)!;
/** D-626 (02/12/2026) : formes dont la conversion n'est plus un inverse exact (pertes assumées). */
const LOSSY_LABELS: readonly string[] = ["AMRAP, 2 mouvements, 1 bloc, repos par défaut", "For time, à la suite"];
const EXACT_CASES = CASES.filter((item) => !LOSSY_LABELS.includes(item.label));
const LOSSY_CASES = CASES.filter((item) => LOSSY_LABELS.includes(item.label));

describe("placement du Format (D-618, D-620)", () => {
  it("Séance et Cycle : exercices, circuits, formats ; circuit groupé : exercices et formats ; circuit alterné : exercices seulement ; Format : exercices seulement", () => {
    expect(composedPlacementRefusal("FORMAT", { kind: "SESSION" })).toBeNull();
    expect(composedPlacementRefusal("FORMAT", { kind: "CYCLE" })).toBeNull();
    expect(composedPlacementRefusal("FORMAT", { kind: "CIRCUIT", nature: "TOURS" })).toBeNull();
    expect(composedPlacementRefusal("FORMAT", { kind: "CIRCUIT", nature: "SERIES" })).toBe("FORMAT_IN_ALTERNATED_CIRCUIT");
    expect(composedPlacementRefusal("EXERCISE", { kind: "FORMAT" })).toBeNull();
    expect(composedPlacementRefusal("FORMAT", { kind: "FORMAT" })).toBe("NESTING");
    expect(composedPlacementRefusal("CIRCUIT", { kind: "FORMAT" })).toBe("NESTING");
    expect(composedPlacementRefusal("CIRCUIT", { kind: "CIRCUIT", nature: "TOURS" })).toBe("NESTING");
    expect(composedPlacementRefusal("CYCLE", { kind: "CYCLE" })).toBe("NESTING");
  });
});

describe("legacyToFormatStructure — reconnaissance des sorties réelles des constructeurs (plan, Q1 à Q8)", () => {
  it("exercice formaté autonome → Format à un mouvement au même emplacement ; réglages propres au conteneur, réglages de membre au membre", () => {
    const amrap = formatOf(only(legacyToFormatStructure(structureOf(built(byLabel("AMRAP, 1 mouvement"))))));
    expect(amrap).toMatchObject({ option: null, format: { key: "AMRAP", settings: { durationSeconds: 720 } } });
    expect(amrap.members).toHaveLength(1);
    expect(amrap.members[0]!.format).toEqual({ key: "AMRAP", settings: { incrementPerRound: 0 } });
    const forTime = formatOf(only(legacyToFormatStructure(structureOf(built(byLabel("For time, 1 mouvement"))))));
    expect(forTime).toMatchObject({ option: null, format: { key: "FOR_TIME", settings: { timeCapSeconds: 600, rounds: 3 } } });
    expect(forTime.members[0]!.format).toEqual({ key: "FOR_TIME", settings: {} });
    const emom = formatOf(only(legacyToFormatStructure(structureOf(built(byLabel("EMOM, 1 mouvement"))))));
    expect(emom).toMatchObject({ option: "IN_SEQUENCE", format: { key: "EMOM", settings: { intervalSeconds: 60, rounds: 6 } } });
    const deathBy = formatOf(only(legacyToFormatStructure(structureOf(built(byLabel("Death by, 1 mouvement"))))));
    expect(deathBy).toMatchObject({ option: "IN_SEQUENCE", format: { key: "DEATH_BY", settings: { intervalSeconds: 60 } } });
    expect(deathBy.members[0]!.format!.settings).toMatchObject({ incrementPerRound: 1 });
  });

  it("AMRAP (D-619, Q5) : un bloc sans repos → Format seul ; N blocs → circuit groupé de N tours contenant l'AMRAP, récupération = repos entre blocs, buy-in gardé", () => {
    const single = formatOf(only(legacyToFormatStructure(structureOf(built(byLabel("AMRAP, 2 mouvements, 1 bloc sans repos"))))));
    expect(single).toMatchObject({ option: null, format: { key: "AMRAP", settings: { durationSeconds: 720 } }, originModel: "AMRAP" });
    expect(single.members).toHaveLength(2);
    const legacy = built(byLabel("AMRAP, 3 blocs, buy-in"));
    const element = only(legacyToFormatStructure(structureOf(legacy)));
    if (element.kind !== "CIRCUIT") throw new Error("circuit attendu");
    expect(element.circuit).toMatchObject({ nature: "TOURS", repeatCount: 3, recoverySeconds: 90 });
    expect(element.circuit.id).toBe(legacy[0]!.kind === "CIRCUIT" ? legacy[0]!.circuit.id : "");
    const amrap = formatOf(element.circuit.members[0]);
    expect(amrap.format).toEqual({ key: "AMRAP", settings: { durationSeconds: 720 } });
    expect(amrap.members[0]!.format!.settings.circuitRole).toBe(1);
    // D-626 (5) (02/12/2026) : un bloc avec le repos par défaut de 120 s → Format seul, repos supprimé (jamais joué). [Circuit d'un tour
    // gardant le repos — remplacé.] Un bloc avec un autre repos (jamais produit par l'application) : circuit d'un tour, sans perte.
    const defaultRest = formatOf(only(legacyToFormatStructure(structureOf(built(byLabel("AMRAP, 2 mouvements, 1 bloc, repos par défaut"))))));
    expect(defaultRest).toMatchObject({ option: null, format: { key: "AMRAP", settings: { durationSeconds: 720 } }, originModel: "AMRAP" });
    const otherRest = only(legacyToFormatStructure(structureOf(built({ label: "", key: "AMRAP", answers: { restBetweenBlocksSeconds: 90, increasingVolume: true }, count: 2 }))));
    expect(otherRest).toMatchObject({ kind: "CIRCUIT", circuit: { repeatCount: 1, recoverySeconds: 90 } });
  });

  it("For time : en alternance → Format tour par tour ; à la suite → un seul Format à un tour, séries totalisées (D-626 (4))", () => {
    const alternated = formatOf(only(legacyToFormatStructure(structureOf(built(byLabel("For time, en alternance"))))));
    expect(alternated).toMatchObject({ option: null, format: { key: "FOR_TIME", settings: { rounds: 3, restBetweenRoundsSeconds: 30, timeCapSeconds: 900 } } });
    expect(alternated.members).toHaveLength(2);
    const legacy = built(byLabel("For time, à la suite"));
    const sequence = formatOf(only(legacyToFormatStructure(structureOf(legacy))));
    expect(sequence).toMatchObject({ option: null, format: { key: "FOR_TIME", settings: { rounds: 1, timeCapSeconds: 900 } }, originModel: "FOR_TIME" });
    expect(sequence.id).toBe(legacy[0]!.kind === "CIRCUIT" ? legacy[0]!.circuit.id : "");
    // 21-15-9 → 45 : une seule série par mouvement, mouvements dans l'ordre.
    expect(sequence.members.map((member) => seriesRowsOf(member.executionParameters as ExecutionParameters).map((row) => row.target))).toEqual([
      [{ kind: "NUMBER", value: 45 }],
      [{ kind: "NUMBER", value: 45 }],
    ]);
  });

  it("EMOM (Q2, D-624) : dans chaque intervalle → SHARED_INTERVAL ; en alternance → « À la suite » (A, B, A, B…) ; ancien à la suite → circuit groupé de Formats à un mouvement", () => {
    const shared = formatOf(only(legacyToFormatStructure(structureOf(built(byLabel("EMOM, dans chaque intervalle"))))));
    expect(shared).toMatchObject({ option: "SHARED_INTERVAL", format: { key: "EMOM", settings: { intervalSeconds: 60, rounds: 6 } } });
    const alternated = formatOf(only(legacyToFormatStructure(structureOf(built(byLabel("EMOM, en alternance"))))));
    expect(alternated).toMatchObject({ option: "IN_SEQUENCE", format: { key: "EMOM", settings: { intervalSeconds: 60, rounds: 6 } } });
    expect(alternated.members.every((member) => member.format?.settings.intervalSeconds === 60)).toBe(true);
    const sequence = only(legacyToFormatStructure(structureOf(built(byLabel("EMOM, à la suite")))));
    expect(sequence).toMatchObject({ kind: "CIRCUIT", circuit: { nature: "TOURS", repeatCount: 1, originModel: "EMOM" } });
    if (sequence.kind === "CIRCUIT") expect(sequence.circuit.members.every((member) => member.kind === "FORMAT" && member.format.members.length === 1)).toBe(true);
  });

  it("Death by : dans chaque intervalle → SHARED_INTERVAL ; en alternance → « À la suite » (Q3), intervalle propre gardé ; à la suite → circuit groupé de Formats à un mouvement", () => {
    expect(formatOf(only(legacyToFormatStructure(structureOf(built(byLabel("Death by, dans chaque intervalle"))))))).toMatchObject({
      option: "SHARED_INTERVAL",
      format: { key: "DEATH_BY", settings: { intervalSeconds: 60 } },
    });
    const alternated = formatOf(only(legacyToFormatStructure(structureOf(built(byLabel("Death by, en alternance"))))));
    expect(alternated).toMatchObject({ option: "IN_SEQUENCE", format: { key: "DEATH_BY", settings: { intervalSeconds: 60 } } });
    expect(alternated.members.every((member) => member.format?.settings.intervalSeconds === 60)).toBe(true);
    expect(only(legacyToFormatStructure(structureOf(built(byLabel("Death by, à la suite")))))).toMatchObject({ kind: "CIRCUIT", circuit: { nature: "TOURS" } });
  });

  it("préconfigurations standards (Tabata, Superset, Renforcement) : inchangées, sans Format", () => {
    for (const label of ["Tabata, à la suite", "Superset", "Renforcement, en alternance"]) {
      expect(composedFormats(legacyToFormatStructure(structureOf(built(byLabel(label)))))).toHaveLength(0);
    }
  });

  it("Q8 : récupération du circuit = celle de son dernier exercice ; celle-ci reste inchangée", () => {
    const legacy = built(byLabel("Superset"));
    const element = only(legacyToFormatStructure(structureOf(legacy)));
    if (element.kind !== "CIRCUIT" || legacy[0]!.kind !== "CIRCUIT") throw new Error("circuit attendu");
    const last = legacy[0]!.circuit.exercises[1]!;
    // Recette du 04/12/2026 (Hermann, point 3) : aucune valeur héritée. [toBe(last.postActivityRecoverySeconds) — remplacé le 04/12/2026.]
    expect(element.circuit.recoverySeconds).toBeNull();
    expect(element.circuit.members[1]).toEqual({ kind: "EXERCISE", exercise: last });
  });

  it("Q4 : circuit alterné composé à la main d'exercices EMOM → Format EMOM « À la suite » ; mêlé à un exercice libre → cas bloquant signalé", () => {
    const emom = (id: string): SessionDraftExercise => ({ ...base(id, repetitionParameters(10, 4, 0)), format: { key: "EMOM", settings: { intervalSeconds: 45 } } });
    const pure = legacyToFormatStructure({ elements: [{ kind: "CIRCUIT", circuit: { id: "k", nature: "SERIES", repeatCount: 4, exercises: [emom("a"), emom("b")] } }], stopPoints: [] });
    expect(formatOf(only(pure))).toMatchObject({ id: "k", option: "IN_SEQUENCE", format: { key: "EMOM", settings: { intervalSeconds: 45, rounds: 4 } } });
    const mixed = legacyToFormatStructure({ elements: [{ kind: "CIRCUIT", circuit: { id: "k", nature: "SERIES", repeatCount: 4, exercises: [emom("a"), base("b")] } }], stopPoints: [] });
    expect(composedViolations(mixed).map((violation) => violation.code)).toContain("FORMAT_IN_ALTERNATED_CIRCUIT");
    expect(formatToLegacy(mixed)).toEqual({ status: "LOWERED", structure: { elements: [{ kind: "CIRCUIT", circuit: { id: "k", nature: "SERIES", repeatCount: 4, exercises: [emom("a"), base("b")] } }], stopPoints: [] } });
  });

  it("cycle : exercice formaté direct et circuit porteur deviennent des Formats du cycle ; Point d'arrêt d'un ancien porteur déplacé après le Format (précision de D-626, « Réponse B »)", () => {
    const carrier = built(byLabel("EMOM, dans chaque intervalle"))[0]!;
    if (carrier.kind !== "CIRCUIT") throw new Error("circuit attendu");
    const single = built(byLabel("AMRAP, 1 mouvement"))[0]!;
    if (single.kind !== "EXERCISE") throw new Error("exercice attendu");
    const legacy: SessionStructure<SessionDraftExercise> = {
      elements: [{ kind: "CYCLE", cycle: { id: "y", repeatCount: 2, members: [{ kind: "EXERCISE", exercise: single.exercise }, { kind: "CIRCUIT", circuit: carrier.circuit }] } }],
      stopPoints: [{ id: "p", circuitId: carrier.circuit.id, position: 1 }],
    };
    const composed = legacyToFormatStructure(legacy);
    const cycle = only(composed);
    if (cycle.kind !== "CYCLE") throw new Error("cycle attendu");
    expect(cycle.cycle.members.map((member) => member.kind)).toEqual(["FORMAT", "FORMAT"]);
    // [Point gardé dans le Format et signalé — remplacé le 02/12/2026 (Hermann, « Réponse B ») : déplacé après le Format.]
    expect(composed.stopPoints).toEqual([{ id: "p", circuitId: null, cycleId: "y", position: 2 }]);
    expect(composedViolations(composed).map((violation) => violation.code)).not.toContain("FORMAT_STOP_POINT_INSIDE");
    expect(formatToLegacy(composed)).toEqual({ status: "LOWERED", structure: { ...legacy, stopPoints: composed.stopPoints } });
    // Plusieurs Points dans le même porteur, ou un Point déjà présent à l'arrivée : un seul Point après le Format.
    const crowded = legacyToFormatStructure({ ...legacy, stopPoints: [{ id: "p", circuitId: carrier.circuit.id, position: 1 }, { id: "q", circuitId: carrier.circuit.id, position: 2 }, { id: "r", circuitId: null, cycleId: "y", position: 2 }] });
    expect(crowded.stopPoints).toEqual([{ id: "r", circuitId: null, cycleId: "y", position: 2 }]);
  });
});

describe("abaissement à la frontière (stockage, moteur) — aller-retour exact", () => {
  it.each(EXACT_CASES.map((item) => [item.label, item] as const))("%s : ancien → Format → ancien identique", (_label, item) => {
    const legacy = structureOf(built(item));
    expect(formatToLegacy(legacyToFormatStructure(legacy))).toEqual({ status: "LOWERED", structure: legacy });
  });

  it("D-626 : pertes assumées — AMRAP d'un bloc (repos de 120 s → 0, jamais joué : même durée) ; For time à la suite (un tour, séries totalisées)", () => {
    const amrap = structureOf(built(byLabel("AMRAP, 2 mouvements, 1 bloc, repos par défaut")));
    const lowered = formatToLegacy(legacyToFormatStructure(amrap));
    if (lowered.status !== "LOWERED" || amrap.elements[0]!.kind !== "CIRCUIT") throw new Error("abaissement attendu");
    expect(lowered.structure).toEqual({ ...amrap, elements: [{ kind: "CIRCUIT", circuit: { ...amrap.elements[0]!.circuit, format: { key: "AMRAP", settings: { blockSeconds: 720, restBetweenBlocksSeconds: 0 } } } }] });
    expect(computeStructureDuration(lowered.structure)).toEqual(computeStructureDuration(amrap));
    const forTime = structureOf(built(byLabel("For time, à la suite")));
    const back = formatToLegacy(legacyToFormatStructure(forTime));
    if (back.status !== "LOWERED" || back.structure.elements[0]!.kind !== "CIRCUIT") throw new Error("circuit attendu");
    expect(back.structure.elements[0]!.circuit).toMatchObject({ nature: "SERIES", repeatCount: 1, format: { key: "FOR_TIME", settings: { timeCapSeconds: 900 } } });
  });

  it("toutes les sorties réunies dans une même séance, dans un cycle compris : aller-retour identique (hors pertes assumées D-626)", () => {
    const elements = EXACT_CASES.flatMap((item) => built(item));
    const legacy: SessionStructure<SessionDraftExercise> = {
      elements: [...elements, { kind: "CYCLE", cycle: { id: "cycle", repeatCount: 2, members: built(byLabel("For time, en alternance")) as never } }],
      stopPoints: [{ id: "p1", circuitId: null, position: 2 }],
    };
    expect(formatToLegacy(legacyToFormatStructure(legacy))).toEqual({ status: "LOWERED", structure: legacy });
  });

  it("Format à plusieurs mouvements dans un circuit groupé : sans équivalent dans l'ancien modèle ; valide depuis l'étape 3 (moteur), durée non calculée avant l'étape 4", () => {
    const amrap = formatOf(only(legacyToFormatStructure(structureOf(built(byLabel("AMRAP, 2 mouvements, 1 bloc sans repos"))))));
    const emom = formatOf(only(legacyToFormatStructure(structureOf(built(byLabel("EMOM, dans chaque intervalle"))))));
    const structure: ComposedStructure<SessionDraftExercise> = {
      elements: [{ kind: "CIRCUIT", circuit: { id: "g", nature: "TOURS", repeatCount: 2, recoverySeconds: 60, members: [{ kind: "FORMAT", format: amrap }, { kind: "FORMAT", format: emom }] } }],
      stopPoints: [],
    };
    // Étape 4 (D-631, 04/12/2026) : le Format est posé dans le circuit de la disposition des écrans (`StructureCircuit.formats`).
    // [« UNAVAILABLE », formats en attente du moteur et durée `null` — remplacé le 04/12/2026.]
    expect(formatToLegacy(structure).status).toBe("LOWERED");
    expect(formatsAwaitingEngine(structure)).toEqual([]);
    // [« refusé (ENGINE_UPDATE_REQUIRED) » — remplacé le 02/12/2026, étape 3 : le moteur joue un Format dans un circuit groupé.]
    expect(composedConfigurationValidity(structure)).toEqual({ status: "valid" });
    expect(computeComposedStructureDuration(structure)).not.toBeNull();
  });

  it("durée : la même que celle de l'ancienne forme, pour chaque sortie des constructeurs", () => {
    for (const item of CASES) {
      const legacy = structureOf(built(item));
      expect(computeComposedStructureDuration(legacyToFormatStructure(legacy))).toEqual(computeStructureDuration(legacy));
    }
  });

  it("constructeurs du modèle cible : AMRAP d'un bloc sans circuit (D-619) ; For time à la suite en un seul Format (D-626 (4))", () => {
    const answers = { ...initialAnswers("AMRAP") };
    const movements = movementsOf({ label: "", key: "AMRAP", count: 2 }, answers);
    expect(formatOf(buildComposedModelElements("AMRAP", answers, movements, newId)[0])).toMatchObject({ format: { key: "AMRAP" } });
    const forTime = { ...initialAnswers("FOR_TIME"), execution: "SEQUENCE" as const };
    const elements = buildComposedModelElements("FOR_TIME", forTime, movementsOf({ label: "", key: "FOR_TIME", count: 2 }, forTime), newId);
    expect(elements).toHaveLength(1);
    expect(elements[0]).toMatchObject({ kind: "FORMAT", format: { format: { key: "FOR_TIME", settings: { rounds: 1 } } } });
  });
});

describe("instantané v2 et lecture des instantanés v1 (plan « Historique », Q6)", () => {
  const activityOf = (exercise: SessionDraftExercise) =>
    exerciseActivity(exercise.id, exercise.executionParameters as ExecutionParameters, {
      postActivityRecoverySeconds: exercise.postActivityRecoverySeconds,
      ...(exercise.format !== undefined && exercise.format !== null ? { format: exercise.format } : {}),
    });

  it.each(EXACT_CASES.map((item) => [item.label, item] as const))("%s : v1 → v2 en mémoire, relu identique ; plan compilé identique au plan de reprise", (_label, item) => {
    const session = structuredSession(mapStructure(structureOf(built(item)), activityOf));
    const v1 = createSessionSnapshot(session);
    const v2 = upgradeSnapshot(v1);
    expect(v2.snapshotVersion).toBe(SESSION_SNAPSHOT_FORMAT_VERSION);
    expect(v2.structure).toEqual(legacyToFormatStructure(v1.structure));
    expect(upgradeSnapshot(v2)).toBe(v2);
    expect(readSessionSnapshot(v1)).toBe(v1);
    const reread = readSessionSnapshot(JSON.parse(JSON.stringify(v2)));
    expect(reread).toEqual(JSON.parse(JSON.stringify(v1)));
    expect(compileExecutablePlan(reread)).toEqual(compileExecutablePlan(JSON.parse(JSON.stringify(v1))));
  });
});

describe("Q6 — une exécution en cours reprend sur son instantané v1, jamais par la transformation avec perte (D-626)", () => {
  const activityOf = (exercise: SessionDraftExercise) =>
    exerciseActivity(exercise.id, exercise.executionParameters as ExecutionParameters, {
      postActivityRecoverySeconds: exercise.postActivityRecoverySeconds,
      ...(exercise.format !== undefined && exercise.format !== null ? { format: exercise.format } : {}),
    });

  it.each(LOSSY_CASES.map((item) => [item.label, item] as const))("%s : la lecture rend l'instantané v1 tel quel, même plan que le point de reprise", (_label, item) => {
    const session = structuredSession(mapStructure(structureOf(built(item)), activityOf));
    const v1 = JSON.parse(JSON.stringify(createSessionSnapshot(session)));
    const read = readSessionSnapshot(v1);
    expect(read).toBe(v1);
    expect(compileExecutablePlan(read)).toEqual(compileExecutablePlan(JSON.parse(JSON.stringify(createSessionSnapshot(session)))));
  });

  it("For time à la suite : l'adaptateur v1 → v2 change le déroulé (séries totalisées) — c'est pourquoi la reprise ne l'emprunte pas", () => {
    const session = structuredSession(mapStructure(structureOf(built(byLabel("For time, à la suite"))), activityOf));
    const v1 = createSessionSnapshot(session);
    const transformed = readSessionSnapshot(JSON.parse(JSON.stringify(upgradeSnapshot(v1))));
    expect(compileExecutablePlan(transformed)).not.toEqual(compileExecutablePlan(v1));
  });

  it("AMRAP d'un bloc avec repos de 120 s : même après l'adaptateur, plan identique (repos jamais joué)", () => {
    const session = structuredSession(mapStructure(structureOf(built(byLabel("AMRAP, 2 mouvements, 1 bloc, repos par défaut"))), activityOf));
    const v1 = JSON.parse(JSON.stringify(createSessionSnapshot(session)));
    expect(compileExecutablePlan(readSessionSnapshot(JSON.parse(JSON.stringify(upgradeSnapshot(v1)))))).toEqual(compileExecutablePlan(v1));
  });
});

describe("legacyConversionBlocks — séances non migrées, listées pour arbitrage (D-626 (4), plan « Limites »)", () => {
  const forTimeSequence = (rows: readonly { readonly target: number | null; readonly loadKg?: number }[], rest = 0): SessionStructure<SessionDraftExercise> => {
    const parameters = (): ExecutionParameters => ({
      ...(repetitionParameters(10, 1, 0) as ExecutionParameters),
      series: { kind: "VARIABLE", rows: rows.map((row) => ({ target: row.target === null ? { kind: "UNSET" } : { kind: "NUMBER", value: row.target }, pauseSeconds: 0, loadKg: row.loadKg ?? 0 })), workPhases: [] },
    });
    return {
      elements: [
        {
          kind: "CIRCUIT",
          circuit: {
            id: "ft",
            repeatCount: rows.length,
            nature: "TOURS",
            format: { key: "FOR_TIME", settings: { restBetweenRoundsSeconds: rest } },
            exercises: [{ ...base("a", parameters()), format: { key: "FOR_TIME", settings: {} } }, { ...base("b", parameters()), format: { key: "FOR_TIME", settings: {} } }],
          },
        },
      ],
      stopPoints: [],
    };
  };

  it("For time à la suite convertible : aucune cause ; totaux par mouvement", () => {
    expect(legacyConversionBlocks(forTimeSequence([{ target: 21 }, { target: 15 }, { target: 9 }]))).toEqual([]);
    expect(totalizedSeries({ mode: "REPETITIONS", series: { kind: "UNIFORM", count: 3, target: { kind: "NUMBER", value: 10 }, pauseSeconds: 5, loadKg: 0, workPhases: [] } })).toEqual({
      series: { kind: "UNIFORM", count: 1, target: { kind: "NUMBER", value: 30 }, pauseSeconds: 5, loadKg: 0, workPhases: [] },
    });
  });

  it("charges différentes, objectif à renseigner, total hors bornes, repos entre les séries : non convertis, forme sans perte en mémoire", () => {
    expect(legacyConversionBlocks(forTimeSequence([{ target: 21, loadKg: 20 }, { target: 15, loadKg: 30 }]))).toEqual([{ elementId: "ft", reason: "FOR_TIME_SEQUENCE_LOADS_DIFFER" }]);
    expect(legacyConversionBlocks(forTimeSequence([{ target: 21 }, { target: null }]))).toEqual([{ elementId: "ft", reason: "FOR_TIME_SEQUENCE_TARGET_NOT_NUMBER" }]);
    expect(legacyConversionBlocks(forTimeSequence([{ target: 600 }, { target: 500 }]))).toEqual([{ elementId: "ft", reason: "FOR_TIME_SEQUENCE_TOTAL_OUT_OF_BOUNDS" }]);
    expect(legacyConversionBlocks(forTimeSequence([{ target: 21 }, { target: 15 }], 30))).toEqual([{ elementId: "ft", reason: "FOR_TIME_SEQUENCE_REST_BETWEEN_SERIES" }]);
    const blocked = forTimeSequence([{ target: 21, loadKg: 20 }, { target: 15, loadKg: 30 }]);
    expect(formatToLegacy(legacyToFormatStructure(blocked))).toEqual({ status: "LOWERED", structure: blocked });
  });

  it("Point d'arrêt dans un circuit porteur : convertible (déplacé, « Réponse B ») ; circuit alterné mêlant EMOM et exercice libre ; aucune cause pour les sorties des constructeurs", () => {
    const carrier = built(byLabel("AMRAP, 3 blocs, buy-in"))[0]!;
    if (carrier.kind !== "CIRCUIT") throw new Error("circuit attendu");
    const withPoint = { elements: [carrier], stopPoints: [{ id: "p", circuitId: carrier.circuit.id, position: 1 }] };
    expect(legacyConversionBlocks(withPoint)).toEqual([]);
    // Seul élément : après le Format, aucun exercice ne suit (RM-219) — Point retiré (jamais joué dans un porteur).
    expect(legacyToFormatStructure(withPoint).stopPoints).toEqual([]);
    const followed = { elements: [carrier, { kind: "EXERCISE" as const, exercise: base("after") }], stopPoints: withPoint.stopPoints };
    expect(legacyToFormatStructure(followed).stopPoints).toEqual([{ id: "p", circuitId: null, position: 1 }]);
    const emom = { ...base("e", repetitionParameters(10, 4, 0)), format: { key: "EMOM" as const, settings: { intervalSeconds: 45 } } };
    expect(legacyConversionBlocks({ elements: [{ kind: "CIRCUIT", circuit: { id: "k", nature: "SERIES", repeatCount: 4, exercises: [emom, base("b")] } }], stopPoints: [] })).toEqual([
      { elementId: "k", reason: "ALTERNATED_CIRCUIT_MIXED" },
    ]);
    for (const item of CASES) expect(legacyConversionBlocks(structureOf(built(item)))).toEqual([]);
  });
});

describe("D-622 rebranché sur le Format conteneur (entrée, sortie libre, Format vide supprimé)", () => {
  const draftWith = (...items: readonly (readonly StructureElement<SessionDraftExercise>[])[]): ComposedDraft =>
    composedDraftOf(items.reduce((draft, elements) => appendModelToDraft(draft, elements, newId), createEmptyDraft()), newId);
  const free = (id: string, parameters = repetitionParameters(12, 3, 30)): readonly StructureElement<SessionDraftExercise>[] => [{ kind: "EXERCISE", exercise: base(id, parameters) }];
  // [D-649 (07/12/2026) : aides `exercise` et `applied` (et l'import `findComposedFormat`) retirées avec les tests d'entrée et de
  // sortie qu'elles servaient (conservés en commentaire).]

  // D-649 (décision de Hermann du 07/12/2026 : « Ce déplacement ne marche pas bien : décision de ne plus autoriser de déplacement d'un exercice libre dans un format, et inversement, d'un format vers un exercice libre, ou d'un format vers un autre format. ») : un exercice libre n'entre plus dans un AMRAP. [Avant (test d'origine, remplacé le 07/12/2026) :
  // it("entrée dans un AMRAP : valeurs compatibles reprises, incrément à compléter (absent), rien de masqué ni d'orange ; aucune confirmation", () => {
  //   const draft = draftWith(built(byLabel("AMRAP, 2 mouvements, 1 bloc sans repos")), free("X"));
  //   const amrap = composedFormats(draft.structure)[0]!;
  //   const next = applied(moveComposedItem(draft, { kind: "EXERCISE", id: "X" }, { container: { kind: "FORMAT", id: amrap.id }, index: 2 }, newId));
  //   expect(findComposedFormat(next.structure, amrap.id)!.members).toEqual([...amrap.members, "X"]);
  //   const entered = exercise(next, "X");
  //   expect(entered.format).toEqual({ key: "AMRAP", settings: {} });
  //   expect(entered.freeValues).toBeUndefined();
  //   expect(entered.phasesToVerify).toBeUndefined();
  //   expect(seriesRowsOf(entered.executionParameters).map((row) => row.target)).toEqual([{ kind: "NUMBER", value: 12 }]);
  // });
  // ]
  it("D-649 — entrée dans un AMRAP : refusée, rien ne change", () => {
    const draft = draftWith(built(byLabel("AMRAP, 2 mouvements, 1 bloc sans repos")), free("X"));
    const amrap = composedFormats(draft.structure)[0]!;
    expect(moveComposedItem(draft, { kind: "EXERCISE", id: "X" }, { container: { kind: "FORMAT", id: amrap.id }, index: 2 }, newId)).toEqual({ status: "REFUSED", reason: "FORMAT_CROSSING" });
  });

  // D-649 (décision de Hermann du 07/12/2026 : « Ce déplacement ne marche pas bien : décision de ne plus autoriser de déplacement d'un exercice libre dans un format, et inversement, d'un format vers un exercice libre, ou d'un format vers un autre format. ») : un mouvement ne sort plus d'un format. [Avant (test d'origine, remplacé le 07/12/2026) :
  // it("sortie d'un Format vers la Séance : exercice libre avec tous ses paramètres, sans dialogue ; le dernier membre sorti supprime le Format (D-622 (3))", () => {
  //   const draft = draftWith(built(byLabel("Death by, dans chaque intervalle")));
  //   const format = composedFormats(draft.structure)[0]!;
  //   const [first, second] = format.members as [string, string];
  //   const before = exercise(draft, first);
  //   const out = applied(moveComposedItem(draft, { kind: "EXERCISE", id: first }, { container: { kind: "SESSION" }, index: 1 }, newId));
  //   expect(exercise(out, first).format).toBeUndefined();
  //   expect(exercise(out, first).executionParameters).toEqual(before.executionParameters);
  //   const outcome = moveComposedItem(out, { kind: "EXERCISE", id: second }, { container: { kind: "SESSION" }, index: 0 }, newId);
  //   expect(outcome.status).toBe("APPLIED");
  //   if (outcome.status !== "APPLIED") return;
  //   expect(outcome.removedContainers).toEqual([{ kind: "FORMAT", id: format.id }]);
  //   expect(composedFormats(outcome.draft.structure)).toHaveLength(0);
  // });
  // ]
  it("D-649 — sortie d'un Format vers la Séance : refusée, le Format garde ses mouvements", () => {
    const draft = draftWith(built(byLabel("Death by, dans chaque intervalle")));
    const format = composedFormats(draft.structure)[0]!;
    expect(moveComposedItem(draft, { kind: "EXERCISE", id: format.members[0]! }, { container: { kind: "SESSION" }, index: 1 }, newId)).toEqual({ status: "REFUSED", reason: "FORMAT_CROSSING" });
  });

  // D-649 (décision de Hermann du 07/12/2026 : « Ce déplacement ne marche pas bien : décision de ne plus autoriser de déplacement d'un exercice libre dans un format, et inversement, d'un format vers un exercice libre, ou d'un format vers un autre format. ») : ni entrée dans un EMOM, ni sortie. [Avant (test d'origine, remplacé le 07/12/2026) :
  // it("EMOM « À la suite » (ancien circuit alterné d'exercices EMOM) : l'entrée donne une série par tour et l'intervalle de base ; la sortie rend un exercice libre", () => {
  //   const draft = draftWith(built(byLabel("EMOM, en alternance")), free("X"));
  //   const emom = composedFormats(draft.structure)[0]!;
  //   expect(emom.option).toBe("IN_SEQUENCE");
  //   const next = applied(moveComposedItem(draft, { kind: "EXERCISE", id: "X" }, { container: { kind: "FORMAT", id: emom.id }, index: 0 }, newId));
  //   const entered = exercise(next, "X");
  //   expect(entered.format).toEqual({ key: "EMOM", settings: { intervalSeconds: 60 } });
  //   expect(seriesRowsOf(entered.executionParameters)).toHaveLength(6);
  //   const back = applied(moveComposedItem(next, { kind: "EXERCISE", id: "X" }, { container: { kind: "SESSION" }, index: 0 }, newId));
  //   expect(exercise(back, "X").format).toBeUndefined();
  // });
  // ]
  it("D-649 — EMOM « À la suite » : entrée d'un exercice libre refusée ; un mouvement n'en sort pas", () => {
    const draft = draftWith(built(byLabel("EMOM, en alternance")), free("X"));
    const emom = composedFormats(draft.structure)[0]!;
    expect(emom.option).toBe("IN_SEQUENCE");
    expect(moveComposedItem(draft, { kind: "EXERCISE", id: "X" }, { container: { kind: "FORMAT", id: emom.id }, index: 0 }, newId)).toEqual({ status: "REFUSED", reason: "FORMAT_CROSSING" });
    expect(moveComposedItem(draft, { kind: "EXERCISE", id: emom.members[0]! }, { container: { kind: "SESSION" }, index: 0 }, newId)).toEqual({ status: "REFUSED", reason: "FORMAT_CROSSING" });
  });

  // D-649 (décision de Hermann du 07/12/2026 : « Ce déplacement ne marche pas bien : décision de ne plus autoriser de déplacement d'un exercice libre dans un format, et inversement, d'un format vers un exercice libre, ou d'un format vers un autre format. ») : un exercice libre n'entre plus dans un Format, même à un mouvement. [Avant (test d'origine, remplacé le 07/12/2026) :
  // it("un exercice déplacé dans un Format à un mouvement en fait un Format à deux mouvements, de même identité", () => {
  //   const draft = draftWith(built(byLabel("AMRAP, 1 mouvement")), free("X"));
  //   const amrap = composedFormats(draft.structure)[0]!;
  //   const next = applied(moveComposedItem(draft, { kind: "EXERCISE", id: "X" }, { container: { kind: "FORMAT", id: amrap.id }, index: 1 }, newId));
  //   expect(findComposedFormat(next.structure, amrap.id)).toMatchObject({ id: amrap.id, members: [amrap.members[0], "X"] });
  // });
  // ]
  it("D-649 — un exercice déplacé dans un Format à un mouvement : refusé", () => {
    const draft = draftWith(built(byLabel("AMRAP, 1 mouvement")), free("X"));
    const amrap = composedFormats(draft.structure)[0]!;
    expect(moveComposedItem(draft, { kind: "EXERCISE", id: "X" }, { container: { kind: "FORMAT", id: amrap.id }, index: 1 }, newId)).toEqual({ status: "REFUSED", reason: "FORMAT_CROSSING" });
  });

  it("D-620 : un Format est refusé dans un circuit alterné ; à un mouvement il entre dans un circuit groupé comme un exercice ; à plusieurs, après l'étape moteur", () => {
    const draft = draftWith(built(byLabel("Superset")), built(byLabel("Tabata, à la suite")), built(byLabel("AMRAP, 1 mouvement")), built(byLabel("Death by, dans chaque intervalle")));
    const [superset, tabata] = draft.structure.elements.flatMap((element) => (element.kind === "CIRCUIT" ? [element.circuit] : []));
    const [amrap, deathBy] = composedFormats(draft.structure);
    expect(moveComposedItem(draft, { kind: "FORMAT", id: amrap!.id }, { container: { kind: "CIRCUIT", id: superset!.id }, index: 0 }, newId)).toEqual({
      status: "REFUSED",
      reason: "FORMAT_IN_ALTERNATED_CIRCUIT",
    });
    // D-649 (Hermann, 07/12/2026 : « […] ou d'un format vers un autre format. ») : le Tabata est un format — l'AMRAP à un mouvement n'y
    // entre plus. [Avant : appliqué, `members[1]` = `{ kind: "FORMAT", format: { id: amrap.id } }` — remplacé le 07/12/2026.]
    expect(moveComposedItem(draft, { kind: "FORMAT", id: amrap!.id }, { container: { kind: "CIRCUIT", id: tabata!.id }, index: 1 }, newId)).toEqual({ status: "REFUSED", reason: "FORMAT_CROSSING" });
    // Étape 4 (D-631, 04/12/2026) : la carte est représentable dans un circuit, mais son déplacement par glisser vers un circuit n'est pas
    // livré (création du Circuit autour du format seulement) : refus d'imbrication existant. [« ENGINE_UPDATE_REQUIRED » — remplacé.]
    expect(moveComposedItem(draft, { kind: "FORMAT", id: deathBy!.id }, { container: { kind: "CIRCUIT", id: tabata!.id }, index: 0 }, newId)).toEqual({
      status: "REFUSED",
      reason: "NESTING",
    });
  });

  it("« Descendre » : un Format se déplace comme un exercice, d'un emplacement admis au suivant", () => {
    const draft = draftWith(built(byLabel("EMOM, dans chaque intervalle")), free("X"));
    const emom = composedFormats(draft.structure)[0]!;
    const next = stepComposedItem(draft, { kind: "FORMAT", id: emom.id }, "DOWN", newId);
    if (next.status !== "APPLIED") throw new Error(next.status);
    expect(next.draft.structure.elements.map((element) => element.kind)).toEqual(["EXERCISE", "FORMAT"]);
  });

  it("garde des rôles sur un membre de Format : le dernier Tour ne sort pas tant qu'un buy-in reste", () => {
    const draft = draftWith(built({ label: "", key: "AMRAP", answers: { buyIn: true, restBetweenBlocksSeconds: 0 }, count: 2, buyIn: true }));
    const amrap = composedFormats(draft.structure)[0]!;
    const tour = amrap.members[1]!;
    expect(composedMemberRemovalBlock(draft, tour)).toBe("LAST_TOUR");
    expect(moveComposedItem(draft, { kind: "EXERCISE", id: tour }, { container: { kind: "SESSION" }, index: 0 }, newId)).toEqual({ status: "REFUSED", reason: "LAST_TOUR" });
    expect(removeComposedExercise(draft, tour, newId)).toEqual({ status: "REFUSED", reason: "LAST_TOUR" });
  });

  it("suppression et duplication d'un Format entier (D-618 : comme un exercice)", () => {
    const draft = draftWith(free("A"), built(byLabel("Death by, en alternance")), free("B"));
    const format = composedFormats(draft.structure)[0]!;
    const copy = duplicateComposedFormat(draft, format.id, newId, newId);
    if (copy.status !== "APPLIED") throw new Error(copy.status);
    const formats = composedFormats(copy.draft.structure);
    expect(formats).toHaveLength(2);
    expect(formats[1]!.members).toHaveLength(2);
    expect(formats[1]!.members.every((id) => !format.members.includes(id))).toBe(true);
    expect(copy.draft.structure.elements.map((element) => element.kind)).toEqual(["EXERCISE", "FORMAT", "FORMAT", "EXERCISE"]);
    const removed = removeComposedFormat(copy.draft, format.id, newId);
    if (removed.status !== "APPLIED") throw new Error(removed.status);
    expect(removed.removedContainers).toEqual([{ kind: "FORMAT", id: format.id }]);
    expect(removed.draft.exercises.map((item) => item.id).filter((id) => format.members.includes(id))).toEqual([]);
  });

  it("frontière d'enregistrement : le brouillon cible redevient exactement le brouillon actuel", () => {
    // [For time à la suite — remplacé le 02/12/2026 : D-626 (4) totalise ses séries, perte assumée.]
    const legacyDraft = [built(byLabel("For time, en alternance")), built(byLabel("EMOM, en alternance")), free("X")].reduce((draft, elements) => appendModelToDraft(draft, elements, newId), createEmptyDraft());
    const lowered = legacyDraftOf(composedDraftOf(legacyDraft, newId));
    expect(lowered).toEqual({ status: "LOWERED", draft: legacyDraft });
  });
});
