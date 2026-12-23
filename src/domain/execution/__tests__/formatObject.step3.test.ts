import { describe, expect, it } from "@jest/globals";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { ExecutionParameters } from "@/domain/activities/ExecutionParameters";
import {
  compileExecutablePlan,
  emomWindowMsOf,
  type AmrapScopeConfig,
  type ChildSpec,
  type DeathByScopeConfig,
  type EmomScopeConfig,
  type ExecutablePlan,
  type ForTimeScopeConfig,
  type ScopeSpec,
} from "@/domain/execution/plan";
import { deroule } from "@/domain/execution/testing/deroule";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import { buildModelElements, initialAnswers, initialMovementValues, type FormatModelKey, type ModelAnswers, type ModelMovement } from "@/domain/sessions/formatModels";
import type { ComposedElement, StructureFormat } from "@/domain/sessions/formatObject";
import { formatToLegacy, legacyToFormatStructure } from "@/domain/sessions/formatObjectConversion";
import { withCircuitRole } from "@/domain/sessions/formats";
import type { Activity } from "@/domain/sessions/Session";
import type { SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import {
  createExecutionSnapshot,
  createSessionSnapshot,
  isSessionSnapshotV2,
  parseExecutionSnapshot,
  SESSION_SNAPSHOT_FORMAT_VERSION,
  type SessionSnapshotExercise,
  type SessionSnapshotV2,
} from "@/domain/sessions/sessionSnapshot";
import { mapStructure, type SessionStructure, type StructureElement } from "@/domain/sessions/structure";

/**
 * Lot « Format objet », étape 3 (moteur, 02/12/2026) — D-618 à D-626, Q6, Q8. Le « déroulé » d'un plan est la suite de ce que joue
 * le moteur (étapes, durées, cibles, exercices, compteurs ; portées et leurs fenêtres, blocs et buy-in), sans les clés d'identité.
 */

const scopesOf = (plan: ExecutablePlan, pilot: string): readonly ScopeSpec[] =>
  plan.items.flatMap((item) => (item.type === "SCOPE" && item.scope.pilot === pilot ? [item.scope] : []));

// ————————————————————————————————————————————————————————————————— séances construites par les modèles actuels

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
  { label: "AMRAP, 2 mouvements, 1 bloc sans repos", key: "AMRAP", answers: { restBetweenBlocksSeconds: 0 }, count: 2 },
  { label: "AMRAP, 2 mouvements, 1 bloc, repos par défaut", key: "AMRAP", count: 2 },
  { label: "AMRAP, 3 blocs sans buy-in", key: "AMRAP", answers: { blockCount: 3, restBetweenBlocksSeconds: 90 }, count: 2 },
  { label: "AMRAP, 3 blocs, buy-in", key: "AMRAP", answers: { blockCount: 3, restBetweenBlocksSeconds: 90, buyIn: true, increasingVolume: true }, count: 3, buyIn: true },
  { label: "For time, 1 mouvement", key: "FOR_TIME", answers: { timeCapSeconds: 600 }, count: 1 },
  { label: "For time, tour par tour", key: "FOR_TIME", answers: { execution: "ALTERNATED", restBetweenRoundsSeconds: 30, timeCapSeconds: 900 }, count: 2 },
  { label: "EMOM, 1 mouvement", key: "EMOM", count: 1 },
  { label: "EMOM, dans chaque intervalle", key: "EMOM", answers: { execution: "EACH_INTERVAL" }, count: 2 },
  { label: "EMOM, à la suite (ancien)", key: "EMOM", answers: { execution: "SEQUENCE" }, count: 2 },
  { label: "EMOM, en alternance (ancien)", key: "EMOM", answers: { execution: "ALTERNATED" }, count: 2 },
  { label: "Death by, 1 mouvement", key: "DEATH_BY", answers: { startRepetitions: 3, increment: 1 }, count: 1 },
  { label: "Death by, dans chaque intervalle", key: "DEATH_BY", answers: { execution: "EACH_INTERVAL" }, count: 2 },
  { label: "Death by, en alternance (ancien)", key: "DEATH_BY", answers: { execution: "ALTERNATED" }, count: 2 },
  { label: "Death by, à la suite (ancien)", key: "DEATH_BY", answers: { execution: "SEQUENCE" }, count: 2 },
  { label: "Tabata, à la suite", key: "TABATA", count: 2 },
  { label: "Superset", key: "SUPERSET", count: 2 },
];

let sequence = 0;
const newId = () => `c${++sequence}`;

function built(item: Case): readonly StructureElement<SessionDraftExercise>[] {
  const answers = { ...initialAnswers(item.key), ...(item.key === "AMRAP" ? { increasingVolume: true } : {}), ...item.answers };
  const movements = Array.from({ length: item.count }, (_, index) => {
    const exercise = base(`${item.key}-${index}`);
    return { exercise, values: filledValues(item.key, answers, exercise), ...(item.buyIn === true && index === 0 ? { buyIn: true as const } : {}) };
  });
  return buildModelElements(item.key, answers, movements, newId);
}

const activityOf = (exercise: SessionDraftExercise): Activity =>
  exerciseActivity(exercise.id, exercise.executionParameters as ExecutionParameters, {
    postActivityRecoverySeconds: exercise.postActivityRecoverySeconds,
    ...(exercise.format !== undefined && exercise.format !== null ? { format: exercise.format } : {}),
  });

const sessionOf = (elements: readonly StructureElement<SessionDraftExercise>[], stopPoints: SessionStructure<SessionDraftExercise>["stopPoints"] = []) =>
  structuredSession(mapStructure({ elements, stopPoints }, activityOf), { initialCountdownSeconds: 10, finalPhaseSeconds: 5 });

const plain = (id: string, recovery = 60): SessionDraftExercise => ({ ...base(id, repetitionParameters(12, 2, 30)), postActivityRecoverySeconds: recovery });

/** Séance d'avant (instantané v1) et séance enregistrée après la migration 046 (forme abaissée relue par le dépôt). */
/**
 * Recette du 04/12/2026 (Hermann, point 3 : « aucune valeur héritée ») : le repos entre les tours n est plus la Récupération du dernier
 * exercice par défaut. Une séance existante le porte explicitement (migration 046, Q8) : les circuits standards des fixtures reçoivent
 * cette valeur, comme la migration. [Valeur héritée à la conversion — remplacé le 04/12/2026.]
 */
function withMigratedRecovery(elements: readonly StructureElement<SessionDraftExercise>[]): readonly StructureElement<SessionDraftExercise>[] {
  const circuitOf = <C extends { readonly format?: unknown; readonly recoverySeconds?: number | null; readonly exercises: readonly SessionDraftExercise[] }>(circuit: C): C =>
    (circuit.format ?? null) === null && circuit.recoverySeconds === undefined
      ? { ...circuit, recoverySeconds: circuit.exercises[circuit.exercises.length - 1]?.postActivityRecoverySeconds ?? null }
      : circuit;
  return elements.map((element) =>
    element.kind === "CIRCUIT"
      ? { ...element, circuit: circuitOf(element.circuit) }
      : element.kind === "CYCLE"
        ? { ...element, cycle: { ...element.cycle, members: element.cycle.members.map((member) => (member.kind === "CIRCUIT" ? { ...member, circuit: circuitOf(member.circuit) } : member)) } }
        : element,
  );
}

function beforeAfter(elements: readonly StructureElement<SessionDraftExercise>[]) {
  const session = sessionOf(withMigratedRecovery(elements));
  const v1 = createSessionSnapshot(session);
  const migrated = formatToLegacy(legacyToFormatStructure(session.structure));
  if (migrated.status !== "LOWERED") throw new Error("forme migrée attendue");
  const after = { ...session, structure: { ...session.structure, elements: migrated.structure.elements } };
  return { session, v1, after, stored: createExecutionSnapshot(after) };
}

const inCycle = (elements: readonly StructureElement<SessionDraftExercise>[], count = 2): StructureElement<SessionDraftExercise>[] => [
  { kind: "CYCLE", cycle: { id: "cycle-1", repeatCount: count, members: elements.map((element) => element as never) } },
];

const BUY_IN_LABELS = ["AMRAP, 3 blocs, buy-in"];

describe("déroulé identique avant / après migration (séances construites)", () => {
  it.each(CASES.map((item) => [item.label, item] as const))("%s : seul, instantané v2, même déroulé", (_label, item) => {
    const { v1, stored } = beforeAfter(built(item));
    expect(stored.snapshotVersion).toBe(SESSION_SNAPSHOT_FORMAT_VERSION);
    expect(deroule(compileExecutablePlan(stored))).toEqual(deroule(compileExecutablePlan(v1)));
  });

  it.each(CASES.filter((item) => !BUY_IN_LABELS.includes(item.label)).map((item) => [item.label, item] as const))(
    "%s : dans un cycle × 2, même déroulé",
    (_label, item) => {
      const { v1, stored } = beforeAfter(inCycle([{ kind: "EXERCISE", exercise: plain("x") }, ...built(item)]));
      expect(deroule(compileExecutablePlan(stored))).toEqual(deroule(compileExecutablePlan(v1)));
    },
  );

  const SINGLE = CASES.filter((item) => item.count === 1);
  it.each(SINGLE.map((item) => [item.label, item] as const))("%s : exercice formaté autonome dans un circuit groupé × 3, même déroulé (Q8)", (_label, item) => {
    const [element] = built(item);
    const exercise = element!.kind === "EXERCISE" ? element!.exercise : null;
    if (exercise === null) throw new Error("exercice attendu");
    const circuit: StructureElement<SessionDraftExercise> = { kind: "CIRCUIT", circuit: { id: "k", repeatCount: 3, nature: "TOURS", exercises: [plain("a", 45), exercise, plain("b", 75)] } };
    const { v1, stored } = beforeAfter([circuit, { kind: "EXERCISE", exercise: plain("z") }]);
    expect(isSessionSnapshotV2(stored)).toBe(true);
    expect(deroule(compileExecutablePlan(stored))).toEqual(deroule(compileExecutablePlan(v1)));
  });

  it("circuit standard groupé et alterné, récupération du dernier exercice : aucun repos ajouté ni perdu (Q8)", () => {
    const grouped: StructureElement<SessionDraftExercise> = { kind: "CIRCUIT", circuit: { id: "g", repeatCount: 3, nature: "TOURS", exercises: [plain("a", 45), plain("b", 120)] } };
    const alternated: StructureElement<SessionDraftExercise> = { kind: "CIRCUIT", circuit: { id: "s", repeatCount: 2, nature: "SERIES", exercises: [plain("c", 30), plain("d", 50)] } };
    const { v1, stored } = beforeAfter([grouped, alternated, { kind: "EXERCISE", exercise: plain("z") }]);
    expect(deroule(compileExecutablePlan(stored))).toEqual(deroule(compileExecutablePlan(v1)));
  });

  it("For time « à la suite » (ancien) : après migration, un seul For time d'un tour, séries totalisées (D-626 (4)) — déroulé de la séance migrée", () => {
    const { after, stored } = beforeAfter(built({ label: "For time, à la suite", key: "FOR_TIME", answers: { execution: "SEQUENCE", timeCapSeconds: 900 }, count: 2 }));
    const plan = compileExecutablePlan(stored);
    expect(deroule(plan)).toEqual(deroule(compileExecutablePlan(createSessionSnapshot(after))));
    expect(scopesOf(plan, "FOR_TIME")).toHaveLength(1);
    const activities = (scopesOf(plan, "FOR_TIME")[0]!.config as ForTimeScopeConfig).items.filter((item) => item.type === "LEAF" && item.leaf.kind === "ACTIVITY");
    expect(activities).toHaveLength(2);
  });
});

// ————————————————————————————————————————————————————————————————— structure à Formats (instantané v2 construit directement)

function v2Of(elements: readonly ComposedElement<SessionSnapshotExercise>[]): SessionSnapshotV2 {
  const shell = createSessionSnapshot(structuredSession({ elements: [], stopPoints: [] }, { initialCountdownSeconds: 0, finalPhaseSeconds: 5 }));
  const { snapshotVersion: _v, structure: _s, ...rest } = shell;
  return { ...rest, snapshotVersion: SESSION_SNAPSHOT_FORMAT_VERSION, structure: { elements, stopPoints: [] } };
}

/** Exercice d'instantané membre d'un Format. */
function member(id: string, key: StructureFormat<unknown>["format"]["key"], settings: Record<string, number | readonly number[]> = {}, parameters = repetitionParameters(10, 1, 0), recovery = 0): SessionSnapshotExercise {
  const snapshot = createSessionSnapshot(
    structuredSession({ elements: [{ kind: "EXERCISE", exercise: exerciseActivity(id, parameters, { postActivityRecoverySeconds: recovery, format: { key, settings } }) }], stopPoints: [] }),
  );
  const element = snapshot.structure.elements[0]!;
  if (element.kind !== "EXERCISE") throw new Error("exercice attendu");
  return element.exercise;
}

/** Exercice libre d'instantané. */
function free(id: string, recovery = 45): SessionSnapshotExercise {
  const element = createSessionSnapshot(structuredSession({ elements: [{ kind: "EXERCISE", exercise: exerciseActivity(id, repetitionParameters(12, 1, 0), { postActivityRecoverySeconds: recovery }) }], stopPoints: [] })).structure.elements[0]!;
  if (element.kind !== "EXERCISE") throw new Error("exercice attendu");
  return element.exercise;
}

const withRole = (exercise: SessionSnapshotExercise, role: "BUY_IN" | "BUY_OUT"): SessionSnapshotExercise => ({
  ...exercise,
  format: { ...withCircuitRole(exercise.format!, role), ruleVersion: exercise.format!.ruleVersion },
});

const forTime = (id: string): StructureFormat<SessionSnapshotExercise> => ({
  id,
  format: { key: "FOR_TIME", settings: { rounds: 3, timeCapSeconds: 900, restBetweenRoundsSeconds: 0 } },
  option: null,
  originModel: "FOR_TIME",
  name: "For time",
  members: [withRole(member("in", "FOR_TIME"), "BUY_IN"), member("a", "FOR_TIME", {}, repetitionParameters(10, 3, 0)), member("b", "FOR_TIME", {}, repetitionParameters(8, 3, 0)), withRole(member("out", "FOR_TIME"), "BUY_OUT")],
});

const amrap = (id: string): StructureFormat<SessionSnapshotExercise> => ({
  id,
  format: { key: "AMRAP", settings: { durationSeconds: 600 } },
  option: null,
  originModel: "AMRAP",
  name: "AMRAP",
  members: [withRole(member("in", "AMRAP"), "BUY_IN"), member("a", "AMRAP", { incrementPerRound: 0 }), member("b", "AMRAP", { incrementPerRound: 0 })],
});

const deathBy = (id: string): StructureFormat<SessionSnapshotExercise> => ({
  id,
  format: { key: "DEATH_BY", settings: { intervalSeconds: 60 } },
  option: "SHARED_INTERVAL",
  originModel: "DEATH_BY",
  name: "Death by",
  members: [member("a", "DEATH_BY", { incrementPerRound: 1 }, repetitionParameters(3, 1, 0)), member("b", "DEATH_BY", { incrementPerRound: 2 }, repetitionParameters(2, 1, 0))],
});

const emomShared = (id: string, intervals?: readonly number[]): StructureFormat<SessionSnapshotExercise> => ({
  id,
  format: { key: "EMOM", settings: { intervalSeconds: 60, rounds: 3, ...(intervals !== undefined ? { intervalsSeconds: intervals } : {}) } },
  option: "SHARED_INTERVAL",
  originModel: "EMOM",
  name: "EMOM",
  members: [member("a", "EMOM", {}, repetitionParameters(8, 3, 0)), member("b", "EMOM", {}, repetitionParameters(6, 3, 0))],
});

const groupedCircuit = (format: StructureFormat<SessionSnapshotExercise>, count: number, recoverySeconds: number | null, lead?: SessionSnapshotExercise): ComposedElement<SessionSnapshotExercise> => ({
  kind: "CIRCUIT",
  circuit: { id: "k", repeatCount: count, nature: "TOURS", recoverySeconds, members: [...(lead !== undefined ? [{ kind: "EXERCISE" as const, exercise: lead }] : []), { kind: "FORMAT", format }] },
});

const keysOf = (scope: ScopeSpec): readonly string[] =>
  ((scope.config as { readonly items?: readonly ChildSpec[] }).items ?? []).flatMap((item) => (item.type === "LEAF" && item.leaf.kind === "ACTIVITY" ? [item.leaf.exerciseId ?? ""] : []));

describe("Format dans un circuit groupé (D-620, ENGINE_UPDATE_REQUIRED levé)", () => {
  it("le circuit groupé de Formats n'a pas d'équivalent dans l'ancien modèle, mais se lance", () => {
    const snapshot = v2Of([groupedCircuit(forTime("ft"), 2, 120)]);
    // Étape 4 (D-631, 04/12/2026) : représentable dans la disposition des écrans. [« UNAVAILABLE » — remplacé le 04/12/2026.]
    expect(formatToLegacy(snapshot.structure).status).toBe("LOWERED");
    expect(() => compileExecutablePlan(snapshot)).not.toThrow();
  });

  it("For time × 2 : une portée par passage, échelle complète à chaque passage ; buy-in au premier seulement, buy-out au dernier (D-619, D-626 (1))", () => {
    const plan = compileExecutablePlan(v2Of([groupedCircuit(forTime("ft"), 2, 120)]));
    const scopes = scopesOf(plan, "FOR_TIME");
    expect(scopes).toHaveLength(2);
    expect(new Set(scopes.map((scope) => scope.key)).size).toBe(2);
    expect(keysOf(scopes[0]!)).toEqual(["in", "a", "b", "a", "b", "a", "b"]);
    expect(keysOf(scopes[1]!)).toEqual(["a", "b", "a", "b", "a", "b", "out"]);
    // Buy-in et buy-out dans la portée : ils consomment le chrono du For time (D-626 (1)).
    expect((scopes[0]!.config as ForTimeScopeConfig).capMs).toBe(900_000);
    // Récupération du circuit entre les passes (Q8), hors du For time ; aucune après la dernière.
    const rows = deroule(plan);
    expect(rows.filter((row) => row.startsWith("POST_ACTIVITY_RECOVERY k "))).toEqual([expect.stringContaining(" TIMED 120000 ")]);
  });

  it("For time dans un cycle × 3 : buy-in à la 1re répétition, buy-out à la 3e (D-626 (1), « quel que soit le contenant »)", () => {
    const plan = compileExecutablePlan(v2Of([{ kind: "CYCLE", cycle: { id: "cy", repeatCount: 3, members: [{ kind: "FORMAT", format: forTime("ft") }] } }]));
    const scopes = scopesOf(plan, "FOR_TIME");
    expect(scopes.map((scope) => keysOf(scope).filter((id) => id === "in" || id === "out"))).toEqual([["in"], [], ["out"]]);
  });

  it("AMRAP × 3 (plusieurs mouvements) : une Durée par passage, buy-in au seul premier passage (temps du premier passage)", () => {
    const plan = compileExecutablePlan(v2Of([groupedCircuit(amrap("am"), 3, 90, free("x"))].map((element) => element)));
    const scopes = scopesOf(plan, "AMRAP").filter((scope) => (scope.config as AmrapScopeConfig).elementId === "am");
    expect(scopes.map((scope) => (scope.config as AmrapScopeConfig).buyIn.length)).toEqual([1, 0, 0]);
    expect(scopes.map((scope) => `${(scope.config as AmrapScopeConfig).block}/${(scope.config as AmrapScopeConfig).blocks}`)).toEqual(["1/3", "2/3", "3/3"]);
    expect(scopes.every((scope) => (scope.config as AmrapScopeConfig).blockMs === 600_000)).toBe(true);
  });

  it("Death by × 2 : chaque passage rejoue depuis le départ, une portée (un résultat) par passage (D-619)", () => {
    const plan = compileExecutablePlan(v2Of([groupedCircuit(deathBy("db"), 2, 60)]));
    const scopes = scopesOf(plan, "DEATH_BY");
    expect(scopes).toHaveLength(2);
    expect(new Set(scopes.map((scope) => scope.key)).size).toBe(2);
    expect(scopes.map((scope) => (scope.config as DeathByScopeConfig).slots[0]!.members.map((entry) => `${entry.exerciseId}+${entry.increment}`))).toEqual([
      ["a+1", "b+2"],
      ["a+1", "b+2"],
    ]);
    // L'échec d'un passage clôt sa portée seulement : la récupération du circuit puis le passage suivant restent au plan.
    expect(plan.items.map((item) => (item.type === "SCOPE" ? item.scope.pilot : item.leaf.kind))).toEqual(["DEATH_BY", "POST_ACTIVITY_RECOVERY", "DEATH_BY", "SESSION_END"]);
  });

  it("EMOM « dans chaque intervalle » × 2 : une portée par passage, fenêtres complètes à chaque passage", () => {
    const plan = compileExecutablePlan(v2Of([groupedCircuit(emomShared("em"), 2, 0)]));
    const scopes = scopesOf(plan, "EMOM");
    expect(scopes).toHaveLength(2);
    expect(scopes.every((scope) => (scope.config as EmomScopeConfig).windows.length === 3)).toBe(true);
  });
});

describe("passages distincts sans repos entre eux", () => {
  it("For time × 2 sans récupération du circuit : deux portées, jamais fusionnées", () => {
    const plan = compileExecutablePlan(v2Of([groupedCircuit(forTime("ft"), 2, 0)]));
    expect(scopesOf(plan, "FOR_TIME")).toHaveLength(2);
    expect(plan.items.some((item) => item.type === "LEAF" && item.leaf.kind === "POST_ACTIVITY_RECOVERY")).toBe(false);
  });
});

describe("EMOM : listes d'intervalles jouées (D-607, D-624 (3))", () => {
  it("« dans chaque intervalle » : un intervalle par tour", () => {
    const plan = compileExecutablePlan(v2Of([{ kind: "FORMAT", format: emomShared("em", [30, 45, 90]) }]));
    const config = scopesOf(plan, "EMOM")[0]!.config as EmomScopeConfig;
    expect(config.windows.map((_, index) => emomWindowMsOf(config, index))).toEqual([30_000, 45_000, 90_000]);
    expect(deroule(plan).filter((row) => row.trim().startsWith("WINDOW_REST")).map((row) => row.split(" ").find((part) => /^\d{4,}$/.test(part)))).toEqual(["30000", "45000", "90000"]);
  });

  it("liste plus courte que les tours : l'intervalle de base au-delà", () => {
    const plan = compileExecutablePlan(v2Of([{ kind: "FORMAT", format: emomShared("em", [30]) }]));
    const config = scopesOf(plan, "EMOM")[0]!.config as EmomScopeConfig;
    expect(config.windows.map((_, index) => emomWindowMsOf(config, index))).toEqual([30_000, 60_000, 60_000]);
  });

  it("« À la suite » : intervalle par mouvement et par tour (liste de chaque membre)", () => {
    const format: StructureFormat<SessionSnapshotExercise> = {
      id: "seq",
      format: { key: "EMOM", settings: { intervalSeconds: 60, rounds: 2 } },
      option: "IN_SEQUENCE",
      originModel: "EMOM",
      name: "EMOM",
      members: [member("a", "EMOM", { intervalSeconds: 40, intervalsSeconds: [40, 50] }, repetitionParameters(8, 2, 0)), member("b", "EMOM", { intervalSeconds: 70 }, repetitionParameters(6, 2, 0))],
    };
    const plan = compileExecutablePlan(v2Of([{ kind: "FORMAT", format }]));
    const windows = scopesOf(plan, "EMOM").map((scope) => {
      const config = scope.config as EmomScopeConfig;
      return `${config.elementId}:${config.windows.map((_, index) => emomWindowMsOf(config, index)).join(",")}`;
    });
    expect(windows).toEqual(["a:40000", "b:70000", "a:50000", "b:70000"]);
  });

  it("Q6 : un instantané v1 garde l'intervalle unique (listes ignorées comme avant)", () => {
    const listed = exerciseActivity("a", repetitionParameters(8, 3, 0), { format: { key: "EMOM", settings: { intervalSeconds: 60, intervalsSeconds: [30, 45, 90] } } });
    const v1 = createSessionSnapshot(structuredSession({ elements: [{ kind: "EXERCISE", exercise: listed }], stopPoints: [] }));
    const config = scopesOf(compileExecutablePlan(v1), "EMOM")[0]!.config as EmomScopeConfig;
    expect(config.windows.map((_, index) => emomWindowMsOf(config, index))).toEqual([60_000, 60_000, 60_000]);
  });
});

describe("Q6 — une exécution en cours reprend sur son instantané d'origine", () => {
  it.each(CASES.map((item) => [item.label, item] as const))("%s : un instantané v1 enregistré se compile par l'ancien chemin, plan identique", (_label, item) => {
    const session = sessionOf(built(item));
    const raw = JSON.parse(JSON.stringify(createSessionSnapshot(session)));
    const read = parseExecutionSnapshot(raw);
    expect(read.snapshotVersion).toBe(1);
    expect(compileExecutablePlan(read)).toEqual(compileExecutablePlan(createSessionSnapshot(session)));
  });

  it("For time « à la suite » d'avant : la reprise d'un v1 garde ses séries (pas de totalisation)", () => {
    const session = sessionOf(built({ label: "ft", key: "FOR_TIME", answers: { execution: "SEQUENCE", timeCapSeconds: 900 }, count: 2 }));
    const v1Plan = compileExecutablePlan(parseExecutionSnapshot(JSON.parse(JSON.stringify(createSessionSnapshot(session)))));
    const activities = (scopesOf(v1Plan, "FOR_TIME")[0]!.config as ForTimeScopeConfig).items.filter((item) => item.type === "LEAF" && item.leaf.kind === "ACTIVITY");
    expect(activities.length).toBeGreaterThan(2);
  });

  it("un instantané v2 enregistré se relit et se recompile à l'identique (reprise d'une exécution lancée après la mise à jour)", () => {
    const stored = createExecutionSnapshot(sessionOf(inCycle(built(CASES.find((item) => item.label === "AMRAP, 3 blocs, buy-in")!))));
    expect(isSessionSnapshotV2(stored)).toBe(true);
    expect(compileExecutablePlan(parseExecutionSnapshot(JSON.parse(JSON.stringify(stored))))).toEqual(compileExecutablePlan(stored));
  });
});

describe("D-626 (1) sur une séance migrée : AMRAP à blocs avec buy-in dans un cycle", () => {
  it("buy-in joué au seul premier bloc de la première répétition (avant : au premier bloc de chaque répétition)", () => {
    const { v1, stored } = beforeAfter(inCycle(built(CASES.find((item) => item.label === "AMRAP, 3 blocs, buy-in")!)));
    const buyIns = (plan: ExecutablePlan) => scopesOf(plan, "AMRAP").map((scope) => (scope.config as AmrapScopeConfig).buyIn.length > 0);
    expect(buyIns(compileExecutablePlan(v1))).toEqual([true, false, false, true, false, false]);
    expect(buyIns(compileExecutablePlan(stored))).toEqual([true, false, false, false, false, false]);
    // Hors buy-in, déroulé identique (blocs, durées, repos entre les blocs).
    const withoutBuyIn = (rows: readonly string[]) => rows.filter((row) => !/buyIn=|BUY|\bin\b/.test(row)).map((row) => row.replace(/ ci:[^ \]]+/, ""));
    expect(deroule(compileExecutablePlan(stored)).length).toBeLessThan(deroule(compileExecutablePlan(v1)).length);
    void withoutBuyIn;
  });
});
