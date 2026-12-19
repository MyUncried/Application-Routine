import { describe, expect, it } from "@jest/globals";

import { durationParameters, repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { seriesCountOf, seriesRowsOf } from "@/domain/activities/ExecutionParameters";
import { configurationValidity } from "@/domain/sessions/configurationValidity";
import {
  adaptMovementsToAnswers,
  appendModelToDraft,
  buildModelElements,
  executionOptions,
  initialAnswers,
  initialMovementValues,
  modelDuration,
  withAnswer,
  type FormatModelKey,
  type ModelAnswers,
  type ModelMovement,
} from "@/domain/sessions/formatModels";
import { modelTimeline } from "@/domain/sessions/formatTimeline";
import { createEmptyDraft, toStructuredSessionInput, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { structureCircuits, type StructureElement } from "@/domain/sessions/structure";

/**
 * PRE-9 C.3 / C.4 (référence Formats du 02/11/2026 §1, §2, §7, §9 à §12, §15 ; CE-FMT-02 critères
 * d'acceptation) — questionnaires, valeurs par mouvement, structure ajoutée au brouillon.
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

const movementsOf = (key: FormatModelKey, answers: ModelAnswers, ids: readonly string[], parameters?: Parameters<typeof base>[1]): ModelMovement[] =>
  ids.map((id) => {
    const exercise = base(id, parameters);
    return { exercise, values: initialMovementValues(key, answers, exercise) };
  });

let next = 0;
const newId = () => `c${++next}`;
const build = (key: FormatModelKey, answers: ModelAnswers, movements: readonly ModelMovement[]) => buildModelElements(key, answers, movements, newId);
const seconds = (elements: readonly StructureElement<SessionDraftExercise>[]) => modelDuration(elements)?.seconds;

describe("valeurs initiales décidées (aucune valeur de maquette)", () => {
  it("Tabata 8 × 20 s / 10 s ; 30/30 6 × 30/30 ; EMOM 6 × 1 min ; AMRAP 12 min, 1 bloc, repos de boucle 0 s ; For time 3 tours sans limite ; Death by 1 min, 1, +1", () => {
    expect(initialAnswers("TABATA")).toMatchObject({ seriesCount: 8, workSeconds: 20, pauseSeconds: 10 });
    expect(initialAnswers("INTERVALS_30_30")).toMatchObject({ seriesCount: 6, workSeconds: 30, pauseSeconds: 30 });
    expect(initialAnswers("EMOM")).toMatchObject({ seriesCount: 6, intervalSeconds: 60, execution: "EACH_INTERVAL" });
    expect(initialAnswers("AMRAP")).toMatchObject({ durationSeconds: 720, blockCount: 1, buyIn: false, increasingVolume: false });
    // D-675 (Hermann, 10/12/2026) : « Pas de valeur par défaut pour les pauses et les repos » (paramètres globaux).
    for (const key of ["TABATA", "EMOM", "DEATH_BY"] as const) expect(initialAnswers(key)).not.toHaveProperty("recoveryBetweenSeconds");
    expect(initialAnswers("AMRAP")).not.toHaveProperty("restBetweenBlocksSeconds");
    expect(initialAnswers("AMRAP")).not.toHaveProperty("loopRestSeconds");
    // MAJ 04/11 §6 quater bis : « Avec charge » désactivé par défaut.
    // Recette du 04/11/2026 : interrupteurs Buy-in et Buy-out du For time, désactivés par défaut.
    expect(initialAnswers("FOR_TIME")).toEqual({ roundCount: 3, timeCapSeconds: null, buyIn: false, buyOut: false, withLoad: false });
    // Recette du 16/11/2026 (r16-deathby-depart) : Départ et Incrément sans valeur par défaut. [1 et + 1 — remplacé.]
    expect(initialAnswers("DEATH_BY")).toMatchObject({ intervalSeconds: 60 });
    expect(initialAnswers("DEATH_BY")).not.toHaveProperty("startRepetitions");
    expect(initialAnswers("DEATH_BY")).not.toHaveProperty("increment");
    expect(initialAnswers("STRENGTH")).toMatchObject({ seriesCount: 3, repetitions: 15 });
    expect(initialAnswers("PROGRESSION")).not.toHaveProperty("repetitions");
    // Décision de Hermann du 14/11/2026 (FT-20 à FT-23) : En alternance (défaut) ou À la suite. [Aucun choix — remplacé.]
    expect(executionOptions("FOR_TIME")).toEqual(["ALTERNATED", "SEQUENCE"]);
    expect(executionOptions("EMOM")).toEqual(["EACH_INTERVAL", "SEQUENCE", "ALTERNATED"]);
  });

  it("temps limite For time : sous le minimum, « Sans limite » (null) ; bornes de saisie conservées", () => {
    expect(withAnswer(initialAnswers("FOR_TIME"), "timeCapSeconds", null).timeCapSeconds).toBeNull();
    expect(withAnswer(initialAnswers("STRENGTH"), "seriesCount", 0).seriesCount).toBe(1);
  });
});

describe("Tabata et 30/30 : Exercices standards (§9, FMT-10 à FMT-13)", () => {
  const answers = initialAnswers("TABATA");

  it("un mouvement : 1 Exercice standard, 4 min, sans Format", () => {
    const elements = build("TABATA", answers, movementsOf("TABATA", answers, ["a"]));
    expect(elements).toHaveLength(1);
    const exercise = elements[0]!.kind === "EXERCISE" ? elements[0]!.exercise : null;
    expect(exercise).not.toHaveProperty("format");
    expect(exercise!.executionParameters.mode).toBe("DURATION");
    expect(seriesCountOf(exercise!.executionParameters)).toBe(8);
    expect(seconds(elements)).toBe(240);
  });

  it("À la suite : Circuit standard « groupées » à 1 tour (MAJ 04/11 §6 ter), récupération entre les mouvements (1 min) sur le premier : 8 min 50 s (A1) ; en alternance : Circuit standard 8 tours alternés, 8 min", () => {
    // D-675 : récupération entre les mouvements saisie (plus de valeur par défaut).
    const sequence = build("TABATA", { ...answers, recoveryBetweenSeconds: 60 }, movementsOf("TABATA", answers, ["a", "b"]));
    expect(sequence.map((element) => element.kind)).toEqual(["CIRCUIT"]);
    const grouped = sequence[0]!.kind === "CIRCUIT" ? sequence[0]!.circuit : null;
    expect(grouped).toMatchObject({ nature: "TOURS", repeatCount: 1, originModel: "TABATA" });
    expect(grouped).not.toHaveProperty("format");
    expect(grouped!.exercises.map((exercise) => exercise.postActivityRecoverySeconds)).toEqual([60, 0]);
    expect(seconds(sequence)).toBe(530);
    const alternated = build("TABATA", { ...answers, execution: "ALTERNATED" }, movementsOf("TABATA", answers, ["a", "b"]));
    expect(alternated).toHaveLength(1);
    const circuit = alternated[0]!.kind === "CIRCUIT" ? alternated[0]!.circuit : null;
    expect(circuit).toMatchObject({ nature: "SERIES", repeatCount: 8 });
    expect(circuit).not.toHaveProperty("format");
    expect(seconds(alternated)).toBe(480);
  });

  it("valeurs modifiables : 4 séries en alternance → Circuit de 4 tours (aucun verrouillage N = 8)", () => {
    const changed = { ...withAnswer(answers, "seriesCount", 4), execution: "ALTERNATED" as const };
    const [element] = build("TABATA", changed, movementsOf("TABATA", changed, ["a", "b"]));
    expect(element!.kind === "CIRCUIT" && element!.circuit.repeatCount).toBe(4);
  });
});

describe("EMOM (§10, FMT-21) : 2 mouvements, 6 séries, 1 min", () => {
  const answers = initialAnswers("EMOM");
  const two = () => movementsOf("EMOM", answers, ["a", "b"]);

  // [Complément du 5 novembre 2026 (§14, §17) : chaque membre porte une série par tour (S1…S6), sans multiplication N × N ;
  // « membres sans Séries » — remplacé.]
  it("dans chaque intervalle : Circuit porteur EMOM, 6 tours groupés, durée de chaque tour 1 min ; membres à une série par tour, sans Intervalle : 6 min", () => {
    const [element] = build("EMOM", answers, two());
    const circuit = element!.kind === "CIRCUIT" ? element!.circuit : null;
    expect(circuit).toMatchObject({ nature: "TOURS", repeatCount: 6, format: { key: "EMOM", settings: { windowSeconds: 60 } } });
    expect(circuit!.exercises.map((exercise) => [seriesCountOf(exercise.executionParameters), exercise.format])).toEqual([
      [6, { key: "EMOM", settings: {} }],
      [6, { key: "EMOM", settings: {} }],
    ]);
    expect(seconds([element!])).toBe(360);
  });

  it("à la suite : 2 Exercices EMOM, récupération 1 min sur le premier : 13 min ; en alternance : Circuit standard 6 tours : 12 min", () => {
    // D-675 : récupération saisie ; sans valeur, aucune.
    expect(seconds(build("EMOM", { ...answers, execution: "SEQUENCE", recoveryBetweenSeconds: 60 }, two()))).toBe(780);
    expect(seconds(build("EMOM", { ...answers, execution: "SEQUENCE" }, two()))).toBe(720);
    const alternated = build("EMOM", { ...answers, execution: "ALTERNATED" }, two());
    expect(alternated[0]!.kind === "CIRCUIT" && alternated[0]!.circuit).toMatchObject({ nature: "SERIES", repeatCount: 6 });
    expect(alternated[0]!.kind === "CIRCUIT" && alternated[0]!.circuit).not.toHaveProperty("format");
    expect(seconds(alternated)).toBe(720);
  });
});

describe("AMRAP (§1, §2, §2.1, §2.2)", () => {
  const answers = initialAnswers("AMRAP");

  it("un mouvement, un bloc, sans repos de boucle : Exercice autonome AMRAP, Durée 12 min", () => {
    const [element] = build("AMRAP", answers, movementsOf("AMRAP", answers, ["a"]));
    // Recette du 26/11/2026 (D-607, réponse de Hermann) : incrément non saisi absent (volume non croissant). [`incrementPerRound: 0` — remplacé.]
    expect(element!.kind === "EXERCISE" && element!.exercise.format).toEqual({ key: "AMRAP", settings: { durationSeconds: 720 } });
  });

  it("recette du 26/11 (D-607, réponse de Hermann) : volume croissant — incrément saisi (0 compris) écrit tel quel ; case vide : absent, jamais 0", () => {
    const changed: ModelAnswers = { ...answers, increasingVolume: true };
    const movements = movementsOf("AMRAP", changed, ["a", "b", "c"]).map((item, index) => ({
      ...item,
      values: index === 0 ? { ...item.values, increment: 0 } : index === 1 ? { ...item.values, increment: 2 } : item.values,
    }));
    const [element] = build("AMRAP", changed, movements);
    const exercises = element!.kind === "CIRCUIT" ? element!.circuit.exercises : [];
    expect(exercises.map((exercise) => exercise.format?.settings.incrementPerRound)).toEqual([0, 2, undefined]);
    expect(exercises.map((exercise) => "incrementPerRound" in (exercise.format?.settings ?? {}))).toEqual([true, true, false]);
    // [« Réglage facultatif : la séance reste valide » — remplacé le 26/11/2026 (complément, Hermann : « soit il est égal à 0 et c'est
    // voulu, soit il manque et les paramètres doivent être renseignés, l'utilisateur ne peut pas valider »).] Incrément manquant d'un
    // exercice de la boucle : paramètres à compléter, séance non lançable ; 0 saisi : valide.
    expect(configurationValidity({ elements: [element!], stopPoints: [] })).toEqual({
      status: "invalid",
      issues: [{ elementId: exercises[2]!.id, reason: "MISSING_SETTING" }],
    });
    const filled = movements.map((item, index) => (index === 2 ? { ...item, values: { ...item.values, increment: 0 } } : item));
    expect(configurationValidity({ elements: build("AMRAP", changed, filled), stopPoints: [] }).status).toBe("valid");
  });

  it("recette du 26/11 (D-607, complément) : AMRAP autonome sans incrément — à compléter ; À l'échec (Max) et buy-in sans incrément — valides", () => {
    const changed: ModelAnswers = { ...answers, increasingVolume: true };
    const single = movementsOf("AMRAP", changed, ["a"]);
    expect(configurationValidity({ elements: build("AMRAP", changed, single), stopPoints: [] }).status).toBe("invalid");
    const withZero = single.map((item) => ({ ...item, values: { ...item.values, increment: 0 } }));
    expect(configurationValidity({ elements: build("AMRAP", changed, withZero), stopPoints: [] }).status).toBe("valid");
    const max = single.map((item) => ({ ...item, values: { ...item.values, max: true } }));
    expect(configurationValidity({ elements: build("AMRAP", changed, max), stopPoints: [] }).status).toBe("valid");
    const buyIn: ModelAnswers = { ...changed, buyIn: true };
    const pair = movementsOf("AMRAP", buyIn, ["in", "a"]).map((item, index) =>
      index === 0 ? { ...item, buyIn: true as const } : { ...item, values: { ...item.values, increment: 2 } },
    );
    expect(configurationValidity({ elements: build("AMRAP", buyIn, pair), stopPoints: [] }).status).toBe("valid");
  });

  it("un mouvement avec repos après chaque tour > 0 : Circuit d'un membre, récupération du membre = repos de boucle (A3)", () => {
    const changed = withAnswer(answers, "loopRestSeconds", 30);
    const [element] = build("AMRAP", changed, movementsOf("AMRAP", changed, ["a"]));
    const circuit = element!.kind === "CIRCUIT" ? element!.circuit : null;
    expect(circuit).toMatchObject({ nature: "TOURS", repeatCount: 1, format: { key: "AMRAP" } });
    expect(circuit!.exercises[0]!.postActivityRecoverySeconds).toBe(30);
  });

  it("3 blocs de 12 min, repos 2 min : 40 min ; buy-in en premier, une fois, récupération 0 s ; repos de boucle sur le dernier membre seulement", () => {
    // Recette du 26/11/2026 (D-607, complément) : AMRAP toujours à volume croissant, incréments des exercices de la boucle renseignés (0) ;
    // le buy-in n'en a pas. [Sans incrément (volume non croissant) — remplacé.]
    const changed: ModelAnswers = { ...withAnswer(answers, "blockCount", 3), restBetweenBlocksSeconds: 120, buyIn: true, loopRestSeconds: 30, increasingVolume: true };
    const movements = movementsOf("AMRAP", changed, ["in", "a", "b"]).map((item, index) =>
      index === 0 ? { ...item, buyIn: true as const } : { ...item, values: { ...item.values, increment: 0 } },
    );
    const [element] = build("AMRAP", changed, movements);
    const circuit = element!.kind === "CIRCUIT" ? element!.circuit : null;
    expect(circuit).toMatchObject({ repeatCount: 3, format: { key: "AMRAP", settings: { blockSeconds: 720, restBetweenBlocksSeconds: 120 } } });
    // MAJ 04/11 §6 bis 2 : Rôle dans le circuit (1 = Buy-in), qui remplace le Passage « Une fois ».
    expect(circuit!.exercises.map((exercise) => [exercise.format?.settings.circuitRole ?? 0, exercise.postActivityRecoverySeconds])).toEqual([
      [1, 0],
      [0, 0],
      [0, 30],
    ]);
    expect(seconds([element!])).toBe(2400);
    expect(configurationValidity({ elements: [element!], stopPoints: [] }).status).toBe("valid");
  });

  it("recette n° 3 du 03/11 : Buy-in activé sans mouvement de buy-in choisi — aucun mouvement de boucle n'est pris pour le buy-in", () => {
    const changed: ModelAnswers = { ...answers, buyIn: true };
    const [element] = build("AMRAP", changed, movementsOf("AMRAP", changed, ["a", "b"]));
    const circuit = element!.kind === "CIRCUIT" ? element!.circuit : null;
    expect(circuit!.exercises.map((exercise) => exercise.format?.settings.passageOnce ?? 0)).toEqual([0, 0]);
  });

  it("Max : condition À l'échec, incrément masqué (0) ; Volume croissant : incrément par tour du membre", () => {
    const changed: ModelAnswers = { ...answers, increasingVolume: true };
    const movements = movementsOf("AMRAP", changed, ["a", "b"]).map((item, index) => ({
      ...item,
      values: index === 0 ? { ...item.values, increment: 2 } : { ...item.values, max: true, increment: 3 },
    }));
    const [element] = build("AMRAP", changed, movements);
    const [first, second] = element!.kind === "CIRCUIT" ? element!.circuit.exercises : [];
    expect(first!.format?.settings.incrementPerRound).toBe(2);
    // Recette du 26/11/2026 (D-607) : Max, aucun incrément = absent. [`toBe(0)` — remplacé.]
    expect(second!.format?.settings.incrementPerRound).toBeUndefined();
    expect(seriesRowsOf(second!.executionParameters)[0]!.target).toEqual({ kind: "FAILURE" });
  });
});

describe("For time (§11, A6)", () => {
  const answers = initialAnswers("FOR_TIME");

  it("plusieurs mouvements : Circuit porteur alterné, N tours, séries variables 21-15-9 ; temps mesuré (≥)", () => {
    const [element] = build("FOR_TIME", answers, movementsOf("FOR_TIME", answers, ["a", "b"]));
    const circuit = element!.kind === "CIRCUIT" ? element!.circuit : null;
    expect(circuit).toMatchObject({ nature: "SERIES", repeatCount: 3, format: { key: "FOR_TIME", settings: { restBetweenRoundsSeconds: 0 } } });
    expect(seriesRowsOf(circuit!.exercises[0]!.executionParameters).map((row) => row.target)).toEqual([21, 15, 9].map((value) => ({ kind: "NUMBER", value })));
    expect(modelDuration([element!])?.kind).toBe("lowerBound");
    expect(modelTimeline("FOR_TIME", answers, movementsOf("FOR_TIME", answers, ["a", "b"])).end).toEqual({ kind: "MEASURED" });
  });

  // Règles de Hermann du 14/11/2026, FT-7 : séries variables complétées avec la dernière valeur, dernières séries supprimées à la
  // diminution. [« 21-15-9-à compléter », valeur du tour 3 gardée en réserve (contre-recette n° 3 ter du 03/11/2026) — remplacé.]
  it("N passé à 4 : 21-15-9 puis série à renseigner (recette du 15/11/2026) ; à 2 : 21-15, dernière série supprimée (FT-7)", () => {
    const movements = movementsOf("FOR_TIME", answers, ["a"]);
    const four = adaptMovementsToAnswers("FOR_TIME", withAnswer(answers, "roundCount", 4), movements);
    // Recette du 15/11/2026 (Hermann, ft-i6 : « La dernière valeur ne doit pas être reprise » ; h1 : « les valeurs des Nouvelles séries doivent être entrée manuellement ») : séries ajoutées à renseigner. [Dernière valeur reprise (FT-7, FT-10) — remplacé.]
    expect(four[0]!.values.volumes).toEqual([21, 15, 9, null]);
    const two = adaptMovementsToAnswers("FOR_TIME", withAnswer(answers, "roundCount", 2), movements);
    expect(two[0]!.values.volumes).toEqual([21, 15]);
    const [built] = build("FOR_TIME", withAnswer(answers, "roundCount", 2), two);
    expect(built!.kind === "EXERCISE" && seriesRowsOf(built!.exercise.executionParameters).map((row) => row.target)).toEqual([
      { kind: "NUMBER", value: 21 },
      { kind: "NUMBER", value: 15 },
    ]);
    expect(adaptMovementsToAnswers("FOR_TIME", withAnswer(answers, "roundCount", 3), two)[0]!.values.volumes).toEqual([21, 15, null]);
  });
});

describe("Death by (§12, A2)", () => {
  const answers = initialAnswers("DEATH_BY");

  it("un mouvement : Exercice autonome (intervalle, incrément), départ 1 répétition ; Déroulé « jusqu'à l'échec »", () => {
    const [element] = build("DEATH_BY", answers, movementsOf("DEATH_BY", answers, ["a"]));
    expect(element!.kind === "EXERCISE" && element!.exercise.format).toEqual({ key: "DEATH_BY", settings: { intervalSeconds: 60, incrementPerRound: 1 } });
    expect(modelTimeline("DEATH_BY", answers, []).end).toEqual({ kind: "UNTIL_FAILURE" });
  });

  it("en alternance : Circuit porteur alterné sans durée, intervalle propre à chaque membre ; dans chaque intervalle : Circuit groupé, intervalle commun", () => {
    const filled = movementsOf("DEATH_BY", answers, ["a", "b"]).map((movement) => ({ ...movement, values: { ...movement.values, start: 1, startIncrement: 1 } }));
    const alternated = build("DEATH_BY", { ...answers, execution: "ALTERNATED" }, filled);
    const circuit = alternated[0]!.kind === "CIRCUIT" ? alternated[0]!.circuit : null;
    expect(circuit).toMatchObject({ nature: "SERIES", format: { key: "DEATH_BY", settings: {} } });
    expect(circuit!.exercises[0]!.format).toEqual({ key: "DEATH_BY", settings: { incrementPerRound: 1, intervalSeconds: 60 } });
    const grouped = build("DEATH_BY", { ...answers, execution: "EACH_INTERVAL" }, filled);
    expect(grouped[0]!.kind === "CIRCUIT" && grouped[0]!.circuit).toMatchObject({ nature: "TOURS", format: { key: "DEATH_BY", settings: { windowSeconds: 60 } } });
    for (const elements of [alternated, grouped]) expect(configurationValidity({ elements, stopPoints: [] }).status).toBe("valid");
  });
});

describe("départs rapides (§9.2, §9.3)", () => {
  it("Renforcement 3 × 15 ; À l'échec 3 séries à l'échec ; pause et récupération du Profil (aucune valeur de maquette)", () => {
    const strength = build("STRENGTH", initialAnswers("STRENGTH"), movementsOf("STRENGTH", initialAnswers("STRENGTH"), ["a"]));
    const exercise = strength[0]!.kind === "EXERCISE" ? strength[0]!.exercise : null;
    expect(seriesRowsOf(exercise!.executionParameters).map((row) => [row.target, row.pauseSeconds])).toEqual(
      Array.from({ length: 3 }, () => [{ kind: "NUMBER", value: 15 }, 45]),
    );
    expect(exercise!.postActivityRecoverySeconds).toBe(90);
    const failure = build("UNTIL_FAILURE", initialAnswers("UNTIL_FAILURE"), movementsOf("UNTIL_FAILURE", initialAnswers("UNTIL_FAILURE"), ["a"]));
    expect(failure[0]!.kind === "EXERCISE" && seriesRowsOf(failure[0]!.exercise.executionParameters).every((row) => row.target.kind === "FAILURE")).toBe(true);
  });

  // [Complément du 5 novembre 2026 (§11) : Circuit standard à séries alternées, 3 tours par défaut — « groupé d'un passage »
  // remplacé.]
  it("Superset : deux mouvements choisis, Circuit standard à séries alternées de 3 tours, objectifs à compléter (A4)", () => {
    const [element] = build("SUPERSET", initialAnswers("SUPERSET"), movementsOf("SUPERSET", initialAnswers("SUPERSET"), ["a", "b"]));
    const circuit = element!.kind === "CIRCUIT" ? element!.circuit : null;
    expect(circuit).toMatchObject({ nature: "SERIES", repeatCount: 3 });
    expect(circuit!.exercises.every((exercise) => seriesRowsOf(exercise.executionParameters).length === 3)).toBe(true);
    expect(circuit).not.toHaveProperty("format");
    expect(circuit!.exercises.every((exercise) => seriesRowsOf(exercise.executionParameters)[0]!.target.kind === "UNSET")).toBe(true);
  });

  it("Progression : 10/12/14 par mouvement ; charge par série seulement avec « Avec charge » (MAJ 04/11 §6 quater) ; N 3→4 : colonne à compléter, 3→2 : dernière retirée", () => {
    const answers = initialAnswers("PROGRESSION");
    const withLoad = { ...base("l"), executionParameters: { ...repetitionParameters(10, 3, 45), loadEnabled: true } };
    const movements: ModelMovement[] = [
      { exercise: base("a"), values: initialMovementValues("PROGRESSION", answers, base("a")) },
      { exercise: withLoad, values: initialMovementValues("PROGRESSION", answers, withLoad) },
    ];
    expect(movements[0]!.values.cells).toEqual([10, 12, 14].map((repetitions) => ({ repetitions, loadKg: null })));
    // Aucune charge initiale inventée : la case vide est une série sans charge.
    expect(movements[1]!.values.cells!.every((cell) => cell.loadKg === null)).toBe(true);
    const four = adaptMovementsToAnswers("PROGRESSION", withAnswer(answers, "seriesCount", 4), movements);
    expect(four[0]!.values.cells).toEqual([...[10, 12, 14].map((repetitions) => ({ repetitions, loadKg: null })), { repetitions: null, loadKg: null }]);
    // Contre-recette n° 3 ter (f3-fortime) : la série 3 reste en réserve à N = 2.
    expect(adaptMovementsToAnswers("PROGRESSION", withAnswer(answers, "seriesCount", 2), movements)[0]!.values.cells).toHaveLength(3);
    const [element] = build("PROGRESSION", withAnswer(answers, "seriesCount", 4), four);
    // MAJ 04/11 §6 ter : deux Exercices, Circuit standard groupé à 1 tour.
    const first = element!.kind === "CIRCUIT" ? element!.circuit.exercises[0]! : null;
    expect(seriesRowsOf(first!.executionParameters).map((row) => row.target.kind)).toEqual(["NUMBER", "NUMBER", "NUMBER", "UNSET"]);
    expect(element!.kind === "CIRCUIT" && element!.circuit.exercises[1]!.executionParameters.loadEnabled).toBe(false);
  });
});

describe("Enregistrer dans la séance (C.4) : ajout au brouillon, Composition multi-conteneurs conservée", () => {
  it("la structure rejoint la fin du brouillon ; un Exercice existant reste en tête ; la Séance se valide comme structure générale", () => {
    const existing = base("x", durationParameters(30));
    const draft = { ...createEmptyDraft(), name: "Séance", exercises: [existing] };
    const answers: ModelAnswers = { ...initialAnswers("AMRAP"), blockCount: 2 };
    const elements = build("AMRAP", answers, movementsOf("AMRAP", answers, ["a", "b"]));
    const appended = appendModelToDraft(draft, elements, newId);
    expect(appended.exercises.map((exercise) => exercise.id)).toEqual(["x", "a", "b"]);
    expect(appended.structure!.elements.map((element) => element.kind)).toEqual(["EXERCISE", "CIRCUIT"]);
    expect(structureCircuits(appended.structure!)[0]!.format?.key).toBe("AMRAP");
    const input = toStructuredSessionInput(appended, newId);
    if (!input.ok) throw new Error(JSON.stringify(input.violations));
    expect(structureCircuits(input.value.structure)[0]).toMatchObject({ repeatCount: 2, nature: "TOURS", format: { key: "AMRAP" } });
  });

  it("aucun mouvement : rien n'est ajouté (B10 différé)", () => {
    const draft = createEmptyDraft();
    expect(appendModelToDraft(draft, build("TABATA", initialAnswers("TABATA"), []), newId)).toBe(draft);
  });

  it("recette n° 3 (f3-questionnaire) : une identité d'Exercice déjà présente est remplacée — jamais deux occurrences de même identité", () => {
    const answers = { ...initialAnswers("TABATA"), execution: "ALTERNATED" as const };
    const once = appendModelToDraft(createEmptyDraft(), build("TABATA", answers, movementsOf("TABATA", answers, ["a", "b"])), newId);
    const twice = appendModelToDraft(once, build("TABATA", answers, movementsOf("TABATA", answers, ["a", "b"])), newId);
    const ids = twice.exercises.map((exercise) => exercise.id);
    expect(ids).toHaveLength(4);
    expect(new Set(ids).size).toBe(4);
    const circuits = structureCircuits(twice.structure!);
    expect(circuits.flatMap((circuit) => circuit.exercises).sort()).toEqual([...ids].sort());
  });
});

describe("D-676 — Tabata, 30/30, HIIT : « Résultat mesuré » du mouvement (Hermann, 10/12/2026)", () => {
  it.each(["TABATA", "INTERVALS_30_30", "HIIT"] as const)("%s : la mesure choisie dans la feuille du mouvement est conservée par l'exercice produit", (key) => {
    const answers = initialAnswers(key);
    const [movement] = movementsOf(key, answers, ["a"]);
    const measured: ModelMovement = {
      ...movement!,
      exercise: { ...movement!.exercise, executionParameters: { ...movement!.exercise.executionParameters, resultMeasure: { kind: "REPETITIONS" } } },
    };
    const [element] = build(key, answers, [measured]);
    const exercise = element!.kind === "EXERCISE" ? element!.exercise : null;
    expect(exercise!.executionParameters.resultMeasure).toEqual({ kind: "REPETITIONS" });
  });
});
