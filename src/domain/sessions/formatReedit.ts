/**
 * PRE-9 — « Modifier le format » : réédition d'un Circuit issu d'un modèle depuis la Composition (mise à jour
 * consolidée des écrans Formats du 04/11/2026 §6 sexies ; décisions de Hermann du 4 novembre 2026).
 *
 * - **Préremplissage** (`modelStateOfCircuit`) : le questionnaire et le récapitulatif sont reconstruits depuis
 *   l'état ACTUEL du Circuit et de ses Exercices (les réponses d'origine ne sont pas stockées) — y compris les
 *   modifications faites après coup. Avec / Sans charge reprend l'état effectif (au moins un Exercice « Avec ») ;
 *   des charges conservées sous « Sans » ne le réactivent pas. Un réglage commun hétérogène est **variable**
 *   (`variable`) : jamais uniformisé, il ne bloque pas l'enregistrement ; seule une saisie explicite le remplace.
 * - **Enregistrement en place** (`applyModelReedit`) : le Circuit est mis à jour, pas recréé — mêmes identifiants
 *   d'Exercices conservés, même position, même nom ; seuls les champs effectivement modifiés changent : la
 *   structure est reconstruite deux fois (état d'ouverture, état édité) et seule leur différence est appliquée
 *   aux Exercices et au Circuit actuels (phases, cadence, côtés, réglages faits dans la modale conservés).
 *   Changement de structure : le Format d'origine suit la nouvelle structure ; le Modèle d'origine et le nom sont
 *   conservés. Fermer sans enregistrer ne change rien (aucune écriture avant l'appel).
 * - Instantanés figés, historique et records : non concernés (la Séance enregistrée seule change).
 *
 * Fonctions pures.
 */

import { seriesRowsOf, type ExecutionParametersInput, type SeriesRow } from "@/domain/activities/ExecutionParameters";

import { emomIntervalsOf } from "./emomIntervals";
import { circuitRoleOf, type ElementFormat } from "./formats";
import {
  buildModelElements,
  initialAnswers,
  type FormatModelKey,
  type ModelAnswerKey,
  type ModelAnswers,
  type ModelMovement,
  type MovementValues,
} from "./formatModels";
import { currentLayout, withLayout } from "./layoutOperations";
import type { SessionDraft, SessionDraftExercise } from "./SessionDraft";
import { structureCircuits, type StructureCircuit, type StructureElement } from "./structure";
import { replaceNestedFormat, withNestedFormatCircuits } from "./nestedFormats";

/** État du formulaire reconstruit depuis le Circuit. */
export type ModelReeditState = {
  readonly model: FormatModelKey;
  readonly answers: ModelAnswers;
  readonly movements: readonly ModelMovement[];
  /** Réglages communs hétérogènes, affichés « variable » (§6 sexies.7). */
  readonly variable: ReadonlySet<ModelAnswerKey>;
};

/** Valeur commune d'une liste, `undefined` si vide, `"variable"` si hétérogène. */
function common<T>(values: readonly T[]): T | undefined | "variable" {
  if (values.length === 0) return undefined;
  const [first] = values;
  return values.every((value) => JSON.stringify(value) === JSON.stringify(first)) ? first : "variable";
}

function firstNumber(rows: readonly SeriesRow[]): number | null {
  const target = rows[0]?.target;
  return target !== undefined && target.kind === "NUMBER" ? target.value : null;
}

function valuesOf(model: FormatModelKey, exercise: SessionDraftExercise): MovementValues {
  const values = modelValuesOf(model, exercise);
  // D-693 (Hermann, 15/12/2026, « À tous ») : unité et mesure d'un mouvement en Distance relues pour tout format.
  const parameters = exercise.executionParameters;
  return parameters.mode === "DISTANCE" && parameters.distance !== undefined && values.distance === undefined ? { ...values, distance: parameters.distance } : values;
}

function modelValuesOf(model: FormatModelKey, exercise: SessionDraftExercise): MovementValues {
  const parameters = exercise.executionParameters;
  const rows = seriesRowsOf(parameters);
  const mode = parameters.mode ?? "REPETITIONS";
  const loads = rows.map((row) => row.loadKg);
  const loadOf = (load: number | undefined) => (parameters.loadEnabled && load !== undefined && load > 0 ? load : null);
  const settings = exercise.format?.settings ?? {};
  const failure = rows.length > 0 && rows.every((row) => row.target.kind === "FAILURE");
  // Complément du 5 novembre 2026 (Hermann), §16 : chaque mouvement reprend son état de charge effectif enregistré ; les charges conservées sous « Sans » ne
  // reconstruisent pas l'activation (ch09).
  const loadOn = parameters.loadEnabled === true ? { loadOn: true as const } : {};
  const cells = () => rows.map((row) => ({ repetitions: row.target.kind === "NUMBER" ? row.target.value : null, loadKg: loadOf(row.loadKg) }));
  switch (model) {
    case "AMRAP":
      return {
        mode,
        repetitions: firstNumber(rows),
        max: failure,
        // Recette iPhone du 26/11/2026 (après-midi), réponse de Hermann (D-607) : un incrément absent (jamais saisi) se relit absent, pas 0.
        ...(typeof settings.incrementPerRound === "number" ? { increment: settings.incrementPerRound } : {}),
        loadKg: loadOf(loads[0]),
        ...loadOn,
        // D-692 (14/12/2026) : unité et mesure d'un mouvement AMRAP en Distance, comme au For time.
        ...(parameters.mode === "DISTANCE" && parameters.distance !== undefined ? { distance: parameters.distance } : {}),
      };
    case "EMOM":
    case "SUPERSET":
      // Complément du 5 novembre 2026 (Hermann), §11, §14 : valeurs effectives de chaque série, sans réinitialisation.
      return { mode, cells: cells(), ...loadOn };
    case "DEATH_BY":
      // D-622, réponse de Hermann du 02/12/2026 (2) : incrément absent relu absent (case rouge à renseigner), jamais 1. [`: 1` — remplacé le 02/12/2026.]
      return { mode, start: firstNumber(rows), startIncrement: typeof settings.incrementPerRound === "number" ? settings.incrementPerRound : null, loadKg: loadOf(loads[0]), ...loadOn };
    case "FOR_TIME":
      return forTimeValuesOf(parameters, exercise.format);
    case "PROGRESSION": {
      // D-632 (Hermann, 04/12/2026) : pause de chaque série et régime Identiques / Variables relus de la configuration enregistrée.
      const read = cells();
      return { mode, cells: rows.map((row, at) => ({ ...read[at]!, pauseSeconds: row.pauseSeconds })), seriesKind: parameters.series.kind, ...loadOn };
    }
    case "TABATA":
    case "INTERVALS_30_30":
    case "HIIT":
    case "STRENGTH":
    case "UNTIL_FAILURE":
      // Complément du 5 novembre 2026 (Hermann), §15–§17 : objectif, pause et charge commune propres à l'Exercice.
      // Objectif et Pause propres : repris seulement s'ils diffèrent entre les Exercices (`modelStateOfCircuit`).
      return { mode, loadKg: loadOf(loads[0]), ...loadOn };
    default:
      return {};
  }
}

/**
 * For time — valeurs du récapitulatif lues dans la configuration d'exécution de l'Exercice (règles de Hermann du 14/11/2026, FT-3,
 * FT-12) : ses séries réelles, nombre, cibles, charges et type (Identiques / Variables) ; rien n'est déduit du Rôle.
 */
export function forTimeValuesOf(parameters: ExecutionParametersInput, format?: ElementFormat | null): MovementValues {
  const rows = seriesRowsOf(parameters);
  // Hermann, 11/12/2026 (« Oui ») : un mouvement en tour enregistré en Identiques (`identicalSeries`) se relit Identiques, tant que ses
  // tours portent encore tous les valeurs du premier (dernière série sans pause) ; sinon Variables, rien n'est perdu.
  const sameAsFirst = (row: SeriesRow, at: number) =>
    JSON.stringify({ ...row, pauseSeconds: at === rows.length - 1 ? rows[0]?.pauseSeconds : row.pauseSeconds }) === JSON.stringify(rows[0]);
  const identical = format?.settings.identicalSeries === 1 && circuitRoleOf(format) === "TOUR" && rows.every(sameAsFirst);
  const loadOf = (load: number | undefined) => (parameters.loadEnabled && load !== undefined && load > 0 ? load : null);
  return {
    mode: parameters.mode ?? "REPETITIONS",
    volumes: rows.map((row) => (row.target.kind === "NUMBER" ? row.target.value : null)),
    loads: rows.map((row) => loadOf(row.loadKg)),
    seriesKind: identical ? "UNIFORM" : parameters.series.kind,
    // D-681 (Hermann, 11/12/2026) : une pause par tour, jamais dans la dernière colonne ; une pause saisie vaut « Avec ».
    // [Pause du mouvement lue dans sa première série (D-680 (2)) — remplacée.]
    // Recette du 11/12/2026 (Hermann, autres remarques, a : « seule la pause du dernier tour du dernier exercice ne doit pas exister, celle du dernier tour des autres mouvements doit être active », buy-in, boucle et buy-out) : la pause du dernier tour se relit aussi (écrite seulement quand un autre mouvement du bloc suit).
    pauses: rows.map((row) => (row.pauseSeconds > 0 ? row.pauseSeconds : null)),
    ...(rows.some((row) => row.pauseSeconds > 0) ? { pauseOn: true as const } : {}),
    // Hermann, 10/12/2026 (« Ajoute la distance au Mode ») : unité et mesure d'un mouvement en Distance.
    ...(parameters.mode === "DISTANCE" && parameters.distance !== undefined ? { distance: parameters.distance } : {}),
    ...(parameters.loadEnabled === true ? { loadOn: true as const } : {}),
  };
}

/**
 * Formats — saisie par la modale des paramètres d'exécution (décision de Hermann du 16/11/2026, registre ch07 ; CE-FMT-02 §8) :
 * valeurs du tableau d'un mouvement après ✓ de la modale, lues dans les paramètres validés (`exercise.executionParameters`), par la
 * même lecture que la réédition d'un Circuit (`valuesOf`). Objectif et Pause des tableaux à dimensions : repris seulement s'ils
 * diffèrent de la valeur affichée (`shown`), pour qu'un réglage commun resté commun continue de s'appliquer. La charge retirée garde
 * sa valeur dans le brouillon (restauration, §16). Incrément (Death by, AMRAP) : celui du tableau, inchangé ici (aucune valeur par
 * défaut inventée) ; un Incrément modifié dans la modale arrive ensuite par `format.onApply`.
 */
export function sheetValuesOf(
  model: FormatModelKey,
  previous: MovementValues,
  exercise: SessionDraftExercise,
  shown: { readonly objective: number | null; readonly pause: number },
): MovementValues {
  const parameters = exercise.executionParameters;
  const rows = seriesRowsOf(parameters);
  // Recette du 11/12/2026 (r1112-identiques@v3 : « quand on repasse variable les colonnes restent en format identique ») : la feuille
  // applique le type de séries choisi ; le réglage `identicalSeries` ne vaut qu'à la réouverture. [`exercise.format` lu ici — remplacé.]
  const read = model === "FOR_TIME" ? forTimeValuesOf(parameters) : valuesOf(model, exercise);
  const on = parameters.loadEnabled === true;
  const next: { -readonly [K in keyof MovementValues]: MovementValues[K] } = { ...previous, ...read, loadOn: on };
  if (!on && previous.loadKg !== undefined) next.loadKg = previous.loadKg;
  // D-681 (11/12/2026) : For time — Sans / Avec et pauses par tour réglés hors de la configuration (ligne de la modale, tableau) : gardés.
  if (model === "FOR_TIME") {
    if (previous.pauseOn !== undefined) next.pauseOn = previous.pauseOn;
    if (previous.pauses !== undefined) next.pauses = previous.pauses;
  }
  switch (model) {
    case "TABATA":
    case "INTERVALS_30_30":
    case "HIIT":
    case "STRENGTH":
    case "UNTIL_FAILURE": {
      const objective = firstNumber(rows);
      if (model !== "UNTIL_FAILURE" && objective !== shown.objective) next.repetitions = objective;
      const pause = rows[0]?.pauseSeconds;
      if (pause !== undefined && pause !== shown.pause) next.pause = pause;
      break;
    }
    case "DEATH_BY":
      next.startIncrement = previous.startIncrement ?? null;
      break;
    case "AMRAP":
      next.increment = previous.increment ?? null;
      break;
    default:
      break;
  }
  return next;
}

/** Questionnaire et récapitulatif reconstruits depuis l'état actuel du Circuit (§6 sexies.3, §6 sexies.7). */
export function modelStateOfCircuit(model: FormatModelKey, circuit: StructureCircuit<SessionDraftExercise>): ModelReeditState {
  const exercises = circuit.exercises;
  const variable = new Set<ModelAnswerKey>();
  const answers: Record<string, unknown> = { ...initialAnswers(model) };
  const set = (key: ModelAnswerKey, value: unknown) => {
    if (value === "variable") {
      variable.add(key);
      delete answers[key];
    } else if (value !== undefined) answers[key] = value;
  };
  const rowsOf = (exercise: SessionDraftExercise) => seriesRowsOf(exercise.executionParameters);
  const format = circuit.format ?? null;
  const roles = exercises.map((exercise, index) => circuitRoleOf(exercise.format, index));
  const tours = exercises.filter((_, index) => roles[index] === "TOUR");
  const recovery = exercises.map((exercise) => exercise.postActivityRecoverySeconds ?? 0);
  // Complément du 5 novembre 2026 (Hermann), §16 : interrupteur « Avec charge » actif si au moins un membre est effectivement « Avec ».
  answers.withLoad = exercises.some((exercise) => exercise.executionParameters.loadEnabled === true);
  // Exécution : nature et Format du Circuit.
  if (format !== null && (model === "EMOM" || model === "DEATH_BY")) answers.execution = circuit.nature === "SERIES" ? "ALTERNATED" : "EACH_INTERVAL";
  else if (circuit.nature === "SERIES") answers.execution = "ALTERNATED";
  else answers.execution = "SEQUENCE";
  switch (model) {
    case "TABATA":
    case "INTERVALS_30_30":
    case "HIIT":
      set("seriesCount", circuit.nature === "SERIES" ? circuit.repeatCount : common(exercises.map((exercise) => rowsOf(exercise).length)));
      set("workSeconds", common(exercises.map((exercise) => firstNumber(rowsOf(exercise)))));
      set("pauseSeconds", common(exercises.map((exercise) => rowsOf(exercise)[0]?.pauseSeconds ?? 0)));
      if (answers.execution === "SEQUENCE" && exercises.length > 1) set("recoveryBetweenSeconds", common(recovery.slice(0, -1)));
      break;
    case "STRENGTH":
    case "UNTIL_FAILURE":
    case "PROGRESSION":
      set("seriesCount", circuit.nature === "SERIES" ? circuit.repeatCount : common(exercises.map((exercise) => rowsOf(exercise).length)));
      set("pauseSeconds", common(exercises.map((exercise) => rowsOf(exercise)[0]?.pauseSeconds ?? 0)));
      if (model === "STRENGTH") set("repetitions", common(exercises.map((exercise) => firstNumber(rowsOf(exercise)))));
      if (model === "PROGRESSION") answers.withLoad = exercises.some((exercise) => exercise.executionParameters.loadEnabled);
      // Décision de Hermann du 07/12/2026 (« tabata + à la suite : c'est une récupération entre les mouvements ») : « Récupération entre les mouvements » dans tout format « À la suite » à plusieurs mouvements.
      if (answers.execution === "SEQUENCE" && exercises.length > 1) set("recoveryBetweenSeconds", common(recovery.slice(0, -1)));
      break;
    case "SUPERSET":
      answers.roundCount = circuit.repeatCount;
      // Complément du 5 novembre 2026 (Hermann), §11 : Récupération du dernier Exercice actuel ; absente : à renseigner (zéro explicite conservé).
      {
        const last = exercises.at(-1)?.postActivityRecoverySeconds;
        if (last === null || last === undefined) delete answers.recoveryBetweenSeconds;
        else answers.recoveryBetweenSeconds = last;
      }
      break;
    case "EMOM":
      set("seriesCount", format !== null ? circuit.repeatCount : common(exercises.map((exercise) => rowsOf(exercise).length)));
      set(
        "intervalSeconds",
        format !== null && typeof format.settings.windowSeconds === "number" ? format.settings.windowSeconds : common(exercises.map((exercise) => exercise.format?.settings.intervalSeconds)),
      );
      answers.withLoad = exercises.some((exercise) => exercise.executionParameters.loadEnabled);
      if (answers.execution === "SEQUENCE" && exercises.length > 1) set("recoveryBetweenSeconds", common(recovery.slice(0, -1)));
      // D-607 (D-572 point 6) : intervalles différents selon le tour (« Dans chaque intervalle »), repris tels quels.
      if (format !== null) {
        const windows = emomIntervalsOf(format.settings, "windowSeconds", circuit.repeatCount);
        if (windows.some((value) => value !== windows[0])) answers.intervalsSeconds = windows;
      }
      break;
    case "DEATH_BY":
      set(
        "intervalSeconds",
        format !== null && typeof format.settings.windowSeconds === "number" ? format.settings.windowSeconds : common(exercises.map((exercise) => exercise.format?.settings.intervalSeconds)),
      );
      if (answers.execution === "SEQUENCE" && exercises.length > 1) set("recoveryBetweenSeconds", common(recovery.slice(0, -1)));
      // Recette du 16/11/2026 (fmt-un-mouvement) : un seul mouvement — Départ et Incrément communs lus dans l'Exercice (sinon les
      // valeurs initiales 1 / + 1 remplaçaient les valeurs enregistrées).
      if (exercises.length === 1) {
        const only = exercises[0]!;
        const start = firstNumber(rowsOf(only));
        if (start !== null) answers.startRepetitions = start;
        const increment = only.format?.settings.incrementPerRound;
        if (typeof increment === "number") answers.increment = increment;
      }
      break;
    case "AMRAP":
      if (format !== null) {
        set("durationSeconds", format.settings.blockSeconds);
        answers.blockCount = circuit.repeatCount;
        set("restBetweenBlocksSeconds", format.settings.restBetweenBlocksSeconds);
      }
      answers.loopRestSeconds = tours.at(-1)?.postActivityRecoverySeconds ?? 0;
      answers.buyIn = roles.includes("BUY_IN");
      // Recette du 26/11/2026 (D-607, complément ; Hermann : « il n'y a pas d'interrupteur développé, on les a tous abandonnés pour les
      // formats et les paramètres ») : l'AMRAP est toujours à volume croissant, réouverture comprise (colonne « Par tour »).
      // [Déduit des incréments non nuls — remplacé : un AMRAP rouvert dont les incréments valent 0 repassait « non croissant ».]
      answers.increasingVolume = true;
      answers.withLoad = exercises.some((exercise) => exercise.executionParameters.loadEnabled);
      break;
    case "FOR_TIME":
      answers.roundCount = circuit.repeatCount;
      answers.restBetweenRoundsSeconds = typeof format?.settings.restBetweenRoundsSeconds === "number" ? format.settings.restBetweenRoundsSeconds : 0;
      answers.timeCapSeconds = typeof format?.settings.timeCapSeconds === "number" ? format.settings.timeCapSeconds : null;
      // Interrupteurs Buy-in / Buy-out du questionnaire (recette du 04/11/2026) : déduits des Rôles.
      answers.buyIn = roles.includes("BUY_IN");
      answers.buyOut = roles.includes("BUY_OUT");
      // Hermann, 24/12/2026 : « La récupération entre les mouvements doit continuer d'exister, ce qui n'existe pas c'est la récupération après l'exercice » : « À la suite », récupération entre les mouvements relue sur les mouvements de la boucle (sauf le dernier).
      // D-675 (pas de repos par défaut) : 0 partout — rien à relire, la case reste « — ».
      if (circuit.nature === "TOURS" && tours.length > 1) {
        const between = common(tours.slice(0, -1).map((exercise) => exercise.postActivityRecoverySeconds ?? 0));
        if (between !== 0) set("recoveryBetweenSeconds", between);
      }
      // Correction 2 du 14/11/2026 : nombre de séries de chaque bloc, lu dans ses exercices (le plus grand si des données
      // antérieures divergent : rien n'est perdu).
      for (const [role, key] of [["BUY_IN", "buyInSeriesCount"], ["BUY_OUT", "buyOutSeriesCount"]] as const) {
        const counts = exercises.filter((_, index) => roles[index] === role).map((exercise) => rowsOf(exercise).length);
        if (counts.length > 0) answers[key] = Math.max(1, ...counts);
      }
      answers.withLoad = exercises.some((exercise) => exercise.executionParameters.loadEnabled);
      break;
    default:
      break;
  }
  const movements = exercises.map((exercise, index): ModelMovement => {
    let values = valuesOf(model, exercise);
    // D-607 (D-572 point 6) : intervalle propre à chaque série du mouvement (seul, À la suite, En alternance), repris dès qu'il diffère
    // de l'Intervalle du questionnaire.
    if (model === "EMOM" && format === null && exercise.format?.key === "EMOM") {
      const own = emomIntervalsOf(exercise.format.settings, "intervalSeconds", rowsOf(exercise).length);
      if (own.some((value) => value !== answers.intervalSeconds)) values = { ...values, intervals: own };
    }
    // EMOM « dans chaque intervalle » d'avant le 05/11/2026 : membres à une série jouée à chaque tour — la série est reprise
    // pour chacun des N tours (même prescription), sans valeur inventée.
    if (model === "EMOM" && format !== null && values.cells !== undefined && values.cells.length === 1 && circuit.repeatCount > 1) {
      values = { ...values, cells: Array.from({ length: circuit.repeatCount }, () => values.cells![0]!) };
    }
    // Complément du 5 novembre 2026 (§15–§17) : un réglage commun hétérogène (« variable ») est repris par Exercice dans le
    // tableau ; un réglage commun reste porté par le questionnaire, qui modifie ainsi les mêmes prescriptions effectives.
    if (model === "TABATA" || model === "INTERVALS_30_30" || model === "HIIT" || model === "STRENGTH" || model === "UNTIL_FAILURE") {
      const objectiveKey = model === "STRENGTH" ? "repetitions" : "workSeconds";
      const firstRow = rowsOf(exercise)[0];
      if (variable.has("pauseSeconds")) values = { ...values, pause: firstRow?.pauseSeconds ?? 0 };
      if (model !== "UNTIL_FAILURE" && variable.has(objectiveKey)) values = { ...values, repetitions: firstNumber(rowsOf(exercise)) };
      // Renforcement (recette du 26/11/2026 après-midi) : nombre de séries propre au mouvement, repris dès que les mouvements diffèrent.
      // À l'échec : même règle (recette du 29/11/2026, lot 24, constat b).
      if ((model === "STRENGTH" || model === "UNTIL_FAILURE") && circuit.nature !== "SERIES" && variable.has("seriesCount")) values = { ...values, seriesCount: rowsOf(exercise).length };
    }
    return {
      exercise,
      values,
      ...(roles[index] === "BUY_IN" ? { buyIn: true as const } : roles[index] === "BUY_OUT" ? { buyOut: true as const } : {}),
    };
  });
  // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : ligne « Récupération » — valeur du circuit ; un
  // format qui se construit en Exercice seul (un mouvement) : Récupération de cet exercice, quand elle est jouée (> 0). Sinon « — ».
  if (typeof circuit.blockRecoverySeconds === "number") answers.blockRecoverySeconds = circuit.blockRecoverySeconds;
  else if (exercises.length === 1 && buildModelElements(model, answers as ModelAnswers, movements, () => "reedit")[0]?.kind === "EXERCISE") {
    const own = exercises[0]!.postActivityRecoverySeconds;
    if (typeof own === "number" && own > 0) answers.blockRecoverySeconds = own;
  }
  return { model, answers: answers as ModelAnswers, movements, variable };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Applique à `current` la différence entre `before` et `after` (objets imbriqués ; listes remplacées entières). */
export function applyDelta<T>(current: T, before: T, after: T): T {
  if (same(before, after)) return current;
  if (!isPlainObject(before) || !isPlainObject(after) || !isPlainObject(current)) return after;
  const result: Record<string, unknown> = { ...current };
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const was = before[key];
    const now = after[key];
    if (same(was, now)) continue;
    if (now === undefined) delete result[key];
    else result[key] = isPlainObject(was) && isPlainObject(now) && isPlainObject(current[key]) ? applyDelta(current[key], was, now) : now;
  }
  return result as T;
}

/**
 * « Enregistrer les modifications » : le Circuit `circuitId` est mis à jour en place (voir l'en-tête). `opened` :
 * état reconstruit à l'ouverture ; `edited` : état du formulaire au moment de l'enregistrement.
 */
export function applyModelReedit(draft: SessionDraft, circuitId: string, opened: ModelReeditState, edited: ModelReeditState, newId: () => string): SessionDraft {
  const layout = currentLayout(draft, newId);
  // D-631 (étape 4) : la carte peut être posée dans un Circuit (modification en place d'un Format imbriqué).
  const circuit = withNestedFormatCircuits(structureCircuits(layout)).find((item) => item.id === circuitId);
  if (circuit === undefined) return draft;
  const fixedId = () => "reedit";
  const before = buildModelElements(opened.model, opened.answers, opened.movements, fixedId);
  const after = buildModelElements(edited.model, edited.answers, edited.movements, fixedId);
  const builtExercises = (elements: readonly StructureElement<SessionDraftExercise>[]) =>
    new Map(elements.flatMap((element) => (element.kind === "CIRCUIT" ? element.circuit.exercises : element.kind === "EXERCISE" ? [element.exercise] : [])).map((exercise) => [exercise.id, exercise]));
  const beforeById = builtExercises(before);
  const afterById = builtExercises(after);
  const currentById = new Map(draft.exercises.map((exercise) => [exercise.id, exercise]));
  // Exercices du Circuit après édition, dans l'ordre produit (zones comprises) ; identifiants conservés.
  const afterOrder = [...afterById.keys()];
  const updated = afterOrder.map((id) => {
    const now = afterById.get(id)!;
    const current = currentById.get(id);
    const was = beforeById.get(id);
    return current !== undefined && was !== undefined ? applyDelta(current, was, now) : now;
  });
  const removed = new Set(circuit.exercises.filter((id) => !afterById.has(id)));
  const builtCircuit = (elements: readonly StructureElement<SessionDraftExercise>[]) => (elements[0]?.kind === "CIRCUIT" ? elements[0].circuit : null);
  const beforeCircuit = builtCircuit(before);
  const afterCircuit = builtCircuit(after);
  // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : la Récupération entre les blocs du circuit fait
  // partie de la forme patchée (modification en place du bloc déplié).
  const shape = (item: StructureCircuit<unknown> | null) =>
    item === null ? null : { nature: item.nature, repeatCount: item.repeatCount, format: item.format ?? null, blockRecoverySeconds: item.blockRecoverySeconds ?? null };
  /*
   * Recette iPhone du 01/12/2026, constat « I » (Hermann : « Fort Time, deux mouvements en répétition, 3 tours, sauvegardé : ouverture,
   * suppression d'un mouvement, modification du nombre de tours sur la Page > le nombre de tours ne change pas ») — cause : un For time
   * d'un seul mouvement se construit en Exercice seul (`buildModelElements`, sans Circuit) ; la forme « après » du Circuit était donc
   * nulle et `applyDelta` laissait le Circuit rouvert, qui reste en place, avec son ancien nombre de tours. Le Circuit conservé reçoit
   * désormais la forme qu'aurait le Circuit For time de ce mouvement : nombre de tours, repos et temps limite des réponses, nature
   * inchangée. [Forme nulle pour un seul mouvement — remplacé le 01/12/2026 pour le For time.]
   */
  const stateShape = (state: ModelReeditState, built: StructureCircuit<unknown> | null) => {
    if (built !== null || state.model !== "FOR_TIME" || state.movements.length !== 1) return shape(built);
    const cap = state.answers.timeCapSeconds ?? null;
    return {
      nature: circuit.nature,
      repeatCount: state.answers.roundCount ?? 1,
      format: { key: "FOR_TIME", settings: { restBetweenRoundsSeconds: state.answers.restBetweenRoundsSeconds ?? 0, ...(cap === null ? {} : { timeCapSeconds: cap }) } },
      // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : For time d'un mouvement — portée par l'exercice.
      blockRecoverySeconds: null,
    } as ReturnType<typeof shape>;
  };
  const circuitPatch = applyDelta(shape(circuit as StructureCircuit<unknown>), stateShape(opened, beforeCircuit), stateShape(edited, afterCircuit));
  const nextCircuit: StructureCircuit<string> = {
    ...circuit,
    ...(circuitPatch === null ? {} : { nature: circuitPatch.nature, repeatCount: circuitPatch.repeatCount }),
    exercises: afterOrder,
  };
  const { format: _format, blockRecoverySeconds: _blockRecovery, ...withoutFormat } = nextCircuit;
  // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : valeur patchée (retirée par « — »).
  const blockRecovery = circuitPatch === null ? (nextCircuit.blockRecoverySeconds ?? null) : (circuitPatch.blockRecoverySeconds ?? null);
  const withoutFormatKept: StructureCircuit<string> = blockRecovery === null ? withoutFormat : { ...withoutFormat, blockRecoverySeconds: blockRecovery };
  const withFormat: StructureCircuit<string> = circuitPatch?.format ? { ...withoutFormatKept, format: circuitPatch.format } : withoutFormatKept;
  const visit = (item: StructureCircuit<string>) => (item.id === circuitId ? withFormat : replaceNestedFormat(item, circuitId, () => withFormat));
  const exercises = [
    ...draft.exercises.filter((exercise) => !removed.has(exercise.id) && !afterById.has(exercise.id)),
    ...updated.map((exercise) => ({ ...exercise, structuralPosition: "BEFORE_TOUR" as const })),
  ];
  // Ordre des Exercices du brouillon : celui d'origine, les nouveaux à la fin.
  const rank = new Map(draft.exercises.map((exercise, index) => [exercise.id, index]));
  exercises.sort((left, right) => (rank.get(left.id) ?? Number.MAX_SAFE_INTEGER) - (rank.get(right.id) ?? Number.MAX_SAFE_INTEGER));
  return withLayout(
    { ...draft, exercises },
    {
      ...layout,
      elements: layout.elements.map((element) =>
        element.kind === "CIRCUIT"
          ? { ...element, circuit: visit(element.circuit) }
          : element.kind === "CYCLE"
            ? { ...element, cycle: { ...element.cycle, members: element.cycle.members.map((member) => (member.kind === "CIRCUIT" ? { ...member, circuit: visit(member.circuit) } : member)) } }
            : element,
      ),
    },
  );
}
