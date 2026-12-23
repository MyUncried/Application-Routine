/**
 * PRE-9 C.4 — entrée dans un Circuit porteur d'un Format et sortie (référence Formats du 02/11/2026 §6,
 * §13 ; CE-FMT-03).
 *
 * **Entrée** (§6 point 1, 3, 6) : tout Exercice ajouté ou déplacé dans un Circuit porteur suit les règles
 * du Circuit d'arrivée. Il reprend ses paramètres compatibles ; les valeurs incompatibles ou ambiguës
 * restent à renseigner (cible « à compléter ») — aucune somme, moyenne, conversion de durée en
 * répétitions, ni confirmation de perte. Il reçoit la clé du Format d'origine et ses réglages de membre
 * (Passage « À chaque tour », incrément repris s'il est compatible, sinon valeur initiale ; intervalle
 * propre du Death by alterné). Séries et durée globale portées par le Circuit retirées de la saisie
 * locale ; For time : une série par tour.
 *
 * **Sortie** (§13) : « Conserver le format » rend un Exercice formaté simple (paramètres compatibles de
 * l'Exercice et ceux jusque-là portés par le Circuit) ; « Adopter un format libre » rend un Exercice
 * standard, paramètres compatibles conservés. Buy-in et buy-out sortent directement libres (§6 point 4).
 * [Remplacé le 02/12/2026 (D-622, Hermann, 01/12/2026 et réponses du 02/12/2026) : plus de choix de sortie ni de
 * confirmation, pour tous les formats (Death by compris) — l'exercice sorti devient libre avec tous ses paramètres
 * (`leaveFormat`). Entrée : valeurs propres compatibles reprises, rien n'est masqué (plus de `withFreeValues` pour un
 * Circuit porteur) ; Death by : incrément jamais inventé (absent : à compléter).]
 *
 * Fonctions pures.
 */

import {
  createFreeExerciseParameters,
  seriesRowsOf,
  unsetTarget,
  type ExecutionParametersInput,
  type SeriesTarget,
} from "@/domain/activities/ExecutionParameters";

import {
  initialFormatSettings,
  type ElementFormat,
} from "./formats";
import type { CircuitNature } from "./circuit";
import { seriesForRounds } from "./forTimeSeries";
import type { SessionDraftExercise } from "./SessionDraft";

type CarrierCircuit = { readonly nature: CircuitNature; readonly repeatCount: number; readonly format?: ElementFormat | null };

/** Cible commune des séries ; « à compléter » si les cibles diffèrent ou mêlent chiffré et échec (§6 point 1). */
function commonTarget(parameters: ExecutionParametersInput): SeriesTarget {
  const targets = seriesRowsOf(parameters).map((row) => row.target);
  const [first] = targets;
  if (first === undefined) return unsetTarget();
  const same = targets.every((item) => item.kind === first.kind && (item.kind !== "NUMBER" || (first.kind === "NUMBER" && item.value === first.value)));
  return same ? first : unsetTarget();
}

/** Charge commune ; `null` si les charges varient (reste à compléter, §6 point 1). */
function commonLoad(parameters: ExecutionParametersInput): number | null {
  const loads = seriesRowsOf(parameters).map((row) => row.loadKg);
  return loads.every((load) => load === loads[0]) ? (loads[0] ?? 0) : null;
}

function uniform(parameters: ExecutionParametersInput, mode: ExecutionParametersInput["mode"], count: number, target: SeriesTarget, pauseSeconds: number): ExecutionParametersInput {
  return {
    ...parameters,
    mode,
    series: { kind: "UNIFORM", count, target, pauseSeconds, loadKg: commonLoad(parameters) ?? 0, workPhases: parameters.series.workPhases },
  };
}

function withFormat(exercise: SessionDraftExercise, format: ElementFormat | null, executionParameters: ExecutionParametersInput, recovery?: number): SessionDraftExercise {
  const { format: _previous, ...rest } = exercise;
  return {
    ...rest,
    executionParameters,
    ...(recovery !== undefined ? { postActivityRecoverySeconds: recovery } : {}),
    ...(format !== null ? { format } : {}),
  };
}

const ownSetting = (exercise: SessionDraftExercise, id: string): number | undefined => {
  const value = exercise.format?.settings[id];
  return typeof value === "number" ? value : undefined;
};

/** Recette iPhone du 26/11/2026 (après-midi), D-607 : incrément AMRAP écrit seulement s'il a été saisi. */
const incrementSetting = (value: number | undefined): Record<string, number> => (value === undefined ? {} : { incrementPerRound: value });

/** Exercice entré dans le Circuit porteur `circuit` (voir l'en-tête) ; inchangé s'il en est déjà membre. */
export function enterCarrier(exercise: SessionDraftExercise, circuit: CarrierCircuit): SessionDraftExercise {
  const carried = circuit.format ?? null;
  if (carried === null || exercise.type !== "EXERCISE") return exercise;
  if (exercise.format?.key === carried.key && isMemberShaped(exercise, carried.key, circuit.nature, circuit.repeatCount)) {
    // Décision de Hermann du 07/11/2026 (EMOM), réponse 3 : membre EMOM « dans chaque intervalle » — Récupération à 0 s dans les données.
    return carried.key === "EMOM" && (exercise.postActivityRecoverySeconds ?? 0) !== 0 ? { ...exercise, postActivityRecoverySeconds: 0 } : exercise;
  }
  const parameters = exercise.executionParameters;
  const target = commonTarget(parameters);
  const numeric: SeriesTarget = target.kind === "NUMBER" ? target : unsetTarget();
  const role = { kind: "MEMBER" as const, nature: circuit.nature };
  const initial = initialFormatSettings(carried.key, role);
  const increment = ownSetting(exercise, "incrementPerRound");
  const keepIncrement = (min: number) => (increment !== undefined && increment >= min ? increment : initial.incrementPerRound);
  switch (carried.key) {
    case "AMRAP": {
      // Mode Répétitions ou Durée ; cible par passage, ou À l'échec ; Passage À chaque tour, incrément 0 sauf repris.
      const kept = target;
      // Recette iPhone du 26/11/2026 (après-midi), réponse de Hermann (D-607) : incrément repris s'il a été saisi, sinon absent (à
      // renseigner, « — » sur fond rouge dans la modale) ; jamais 0 écrit par défaut. [`?? 0`, et 0 en Durée — remplacé.]
      const keptIncrement = parameters.mode === "REPETITIONS" ? keepIncrement(0) : undefined;
      const settings = incrementSetting(keptIncrement);
      return withFormat(exercise, { key: "AMRAP", settings }, uniform(parameters, parameters.mode, 1, kept, 0));
    }
    case "FOR_TIME": {
      // Rôle Tour, À l'objectif ; une série par tour ; cible commune chiffrée reprise, sinon à compléter. MAJ 04/11/2026
      // §6 bis 2 : Répétitions ou Durée, le Mode est conservé (sans conversion). [Passage en Répétitions — remplacé.]
      // Règles de Hermann du 14/11/2026, FT-8 : « Un exercice ajouté en rôle Tour est créé avec autant de séries identiques que
      // de tours. » [Séries Variables de même cible — remplacé.] Correction 1 du 14/11/2026 (FT-5) : « Identiques » n'est qu'un
      // raccourci de saisie — la cible est enregistrée une fois par tour (`seriesForRounds`, séries Variables de même cible).
      return withFormat(
        exercise,
        { key: "FOR_TIME", settings: {} },
        seriesForRounds(uniform(parameters, parameters.mode ?? "REPETITIONS", Math.max(1, circuit.repeatCount), numeric, 0), circuit.repeatCount),
        0,
      );
    }
    case "EMOM": {
      // Intervalle et Durée de l'exercice portés par le Circuit ; récupération 0 s. Complément du 5 novembre 2026 (Hermann), §14 : une série par tour (S1…Sn),
      // cible commune reprise sur chaque série. [Une série jouée à chaque tour — remplacé.]
      // Décisions de Hermann du 07/11/2026 (EMOM), A2 et D14 : « À l'objectif » seul — cible commune chiffrée reprise ; cibles différentes ou « à l'échec » → à
      // renseigner, sans somme. [Cible commune « à l'échec » reprise — remplacé.]
      return withFormat(exercise, { key: "EMOM", settings: {} }, uniform(parameters, parameters.mode, Math.max(1, circuit.repeatCount), numeric, 0), 0);
    }
    case "DEATH_BY": {
      // Départ repris s'il est chiffré ; incrément ≥ 1 ; intervalle propre en alternance. Complément du 5 novembre 2026 (Hermann), §13 : Répétitions ou Durée, le
      // Mode est conservé, sans conversion. [Répétitions imposées — remplacé.]
      // D-622, réponse de Hermann du 02/12/2026 (2) : « l'incrément reste vide, rouge, à compléter, comme pour l'AMRAP » — repris s'il est
      // compatible (≥ 1), sinon absent ; jamais 1 inventé. [`keepIncrement(1) ?? 1` (valeur initiale 1 du registre) — remplacé le 02/12/2026.]
      // D-667 (09/12/2026) : incrément signé, jamais nul — compatible s'il est non nul. [`increment >= 1` — remplacé le 09/12/2026 au soir.]
      const settings: Record<string, number> = increment !== undefined && increment !== 0 ? { incrementPerRound: increment } : {};
      if (circuit.nature === "SERIES") settings.intervalSeconds = ownSetting(exercise, "intervalSeconds") ?? initial.intervalSeconds ?? 60;
      return withFormat(exercise, { key: "DEATH_BY", settings }, uniform(parameters, parameters.mode ?? "REPETITIONS", 1, numeric, 0), 0);
    }
    default: {
      const unreachable: never = carried.key;
      return unreachable;
    }
  }
}

/**
 * Lot « Format objet » (D-618, D-622 (1), D-624) — règle d'entrée rebranchée sur le Format conteneur : la règle du circuit porteur
 * (`enterCarrier`) s'applique telle quelle, l'option du Format jouant le rôle de la nature (« Dans chaque intervalle » = groupé ;
 * « À la suite » du Death by = alterné, intervalle propre ; For time = tour par tour, Q1) et les tours du Format celui du compte.
 * EMOM « À la suite » (Q2 : A, B, A, B…, chacun sur son propre intervalle) : une série par tour comme l'EMOM « Dans chaque
 * intervalle », plus l'intervalle propre du mouvement — le sien s'il en a un, sinon l'intervalle de base du Format. Death by « À la
 * suite » : intervalle propre repris, sinon celui du Format. Paramètres compatibles repris, le reste à compléter, rien n'est masqué
 * ni signalé « à vérifier » (D-622 (1)).
 */
export function enterFormat(exercise: SessionDraftExercise, container: ElementFormat, option: "IN_SEQUENCE" | "SHARED_INTERVAL" | null, rounds: number): SessionDraftExercise {
  if (exercise.type !== "EXERCISE") return exercise;
  const baseInterval = typeof container.settings.intervalSeconds === "number" ? container.settings.intervalSeconds : undefined;
  const ownInterval = ownSetting(exercise, "intervalSeconds");
  switch (container.key) {
    case "AMRAP":
      return enterCarrier(exercise, { nature: "TOURS", repeatCount: 1, format: container });
    case "FOR_TIME":
      return enterCarrier(exercise, { nature: "SERIES", repeatCount: rounds, format: container });
    case "DEATH_BY": {
      const nature = option === "IN_SEQUENCE" ? "SERIES" : "TOURS";
      const entered = enterCarrier(exercise, { nature, repeatCount: 1, format: container });
      if (nature !== "SERIES" || ownInterval !== undefined || baseInterval === undefined || entered.format === undefined || entered.format === null) return entered;
      return { ...entered, format: { key: "DEATH_BY", settings: { ...entered.format.settings, intervalSeconds: baseInterval } } };
    }
    case "EMOM": {
      if (option !== "IN_SEQUENCE") return enterCarrier(exercise, { nature: "TOURS", repeatCount: rounds, format: container });
      if (exercise.format?.key === "EMOM" && seriesRowsOf(exercise.executionParameters).length === Math.max(1, rounds) && ownInterval !== undefined) {
        return (exercise.postActivityRecoverySeconds ?? 0) !== 0 ? { ...exercise, postActivityRecoverySeconds: 0 } : exercise;
      }
      const entered = enterCarrier(exercise, { nature: "TOURS", repeatCount: rounds, format: { key: "EMOM", settings: {} } });
      const interval = ownInterval ?? baseInterval;
      return { ...entered, format: { key: "EMOM", settings: interval === undefined ? {} : { intervalSeconds: interval } } };
    }
    default: {
      const unreachable: never = container.key;
      return unreachable;
    }
  }
}

/** Membre déjà au format de son Circuit (aucune conversion à refaire lors d'un réordonnancement). */
function isMemberShaped(exercise: SessionDraftExercise, key: ElementFormat["key"], nature: CircuitNature, repeatCount: number): boolean {
  const settings = exercise.format?.settings ?? {};
  if ("durationSeconds" in settings || "timeCapSeconds" in settings) return false;
  // Décisions de Hermann du 07/11/2026 (EMOM), D14 : un EMOM simple qui entre (Intervalle propre, ou séries ≠ tours) est converti — Séries, Intervalle, Durée et
  // Récupération retirés de la saisie locale, séries = tours.
  if (key === "EMOM" && ("intervalSeconds" in settings || seriesRowsOf(exercise.executionParameters).length !== Math.max(1, repeatCount))) return false;
  if (key === "DEATH_BY" && nature === "TOURS" && "intervalSeconds" in settings) return false;
  // Complément du 5 novembre 2026 (Hermann), §14 : un membre EMOM porte une série par tour (S1…Sn) ; seul le Death by garde une série unique.
  if (key === "DEATH_BY" && seriesRowsOf(exercise.executionParameters).length > 1) return false;
  return true;
}

/**
 * [Circuit porteur : n'est plus appelé à l'entrée depuis le 02/12/2026 (D-622 : valeurs propres compatibles reprises, rien n'est
 * masqué) ; reste appliqué aux Circuits des départs rapides, hors périmètre de cette livraison.]
 * D-604 (Hermann, 25/11/2026 ; Formats § 9.7) : un exercice libre qui entre dans un format présente les champs du format ; ses autres
 * valeurs sont conservées, masquées et inactives (`freeValues`), et réapparaissent s'il sort du format. Un exercice déjà formaté, ou qui
 * garde des valeurs libres d'une entrée précédente, est rendu tel quel.
 */
export function withFreeValues(exercise: SessionDraftExercise): SessionDraftExercise {
  if (exercise.type !== "EXERCISE" || (exercise.format ?? null) !== null || exercise.freeValues !== undefined) return exercise;
  return { ...exercise, freeValues: { executionParameters: exercise.executionParameters, postActivityRecoverySeconds: exercise.postActivityRecoverySeconds } };
}

/**
 * D-604 (Hermann, 25/11/2026 ; Formats § 9.7) : un exercice déplacé hors du format prend les champs d'un exercice libre, avec les valeurs
 * par défaut d'un exercice libre ; aucune valeur du bloc d'origine n'est reprise. Entré libre dans le format : ses valeurs libres
 * conservées (`freeValues`) réapparaissent. Valeurs par défaut : paramètres vierges d'un nouvel exercice (`createFreeExerciseParameters` depuis le 25/11/2026, D-606 : Mode Répétitions)
 * avec le Compte à rebours et la Fin du Profil déjà portés par l'exercice, sans Récupération, défauts du Profil « en attente »
 * (comme `exerciseOfMovement`). Les durées de phases du Mouvement ne sont pas reprises (le Mouvement n'est pas lu ici).
 * [PRE-9 C.4 : « paramètres compatibles conservés » à la sortie libre — remplacé le 25/11/2026.]
 */
export function freeExerciseOf(exercise: SessionDraftExercise): SessionDraftExercise {
  if (exercise.type !== "EXERCISE") return exercise;
  const { format: _format, freeValues, profileDefaultsPending: _pending, ...rest } = exercise;
  if (freeValues !== undefined) {
    return {
      ...rest,
      executionParameters: freeValues.executionParameters,
      postActivityRecoverySeconds: freeValues.postActivityRecoverySeconds,
      ...(exercise.profileDefaultsPending === true ? { profileDefaultsPending: true as const } : {}),
    };
  }
  const { countdownSeconds, endSeconds } = exercise.executionParameters;
  return {
    ...rest,
    // D-606 : défauts d’un exercice libre (Mode Répétitions, « À l’objectif »).
    executionParameters: createFreeExerciseParameters({ countdownSeconds, endSeconds }),
    postActivityRecoverySeconds: null,
    profileDefaultsPending: true,
  };
}

/**
 * D-622 (2) (Hermann, 01/12/2026 ; réponses du 02/12/2026, 3 et 4) — exercice sorti d'un format (aujourd'hui : Circuit porteur d'un
 * Format ; demain : conteneur de Format, D-618) vers un emplacement qui n'est pas un format : exercice libre avec tous ses paramètres.
 * Mode, séries, cibles, pauses, charges, phases, côtés et Récupération sont repris tels quels (un exercice libre les admet tous) ; une
 * valeur déjà non renseignée reste à compléter (« Paramètres à compléter »). Seuls les réglages du Format (incrément, intervalle, Rôle,
 * Passage) disparaissent. Aucun choix ni confirmation, pour tous les formats (Death by compris) ; buy-in et buy-out de même (libres,
 * inchangés). Valeurs libres masquées d'une entrée antérieure (`freeValues`, D-604) : abandonnées, l'exercice garde ses paramètres
 * actuels. Fonction pure, réutilisable telle quelle par le futur conteneur de Format.
 * [PRE-9 C.4 / Formats §13 : `exitCarrier` — « Conserver le format » (Exercice formaté simple : paramètres compatibles et ceux
 * portés par le Circuit, AMRAP / For time / EMOM / Death by simples) ou « Adopter un format libre » (D-604 : valeurs par défaut d'un
 * exercice libre, ou valeurs libres masquées rendues) ; `exitNeedsChoice` (choix sauf buy-in / buy-out) ; `CarrierExitChoice` ;
 * `withoutFailureTargets` (sortie EMOM) — retirés le 02/12/2026 (D-622 : le choix et sa confirmation sont supprimés).]
 */
export function leaveFormat(exercise: SessionDraftExercise): SessionDraftExercise {
  if (exercise.type !== "EXERCISE" || ((exercise.format ?? null) === null && exercise.freeValues === undefined)) return exercise;
  const { format: _format, freeValues: _freeValues, ...rest } = exercise;
  return rest;
}
