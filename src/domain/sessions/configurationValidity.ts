/**
 * PRE-9 (story D.4, ARB-21, CE-FMT-02 §14, CE-FMT-04 §14, COMP §3 ; réalignement du 02/11/2026,
 * référence Formats §1, §3, §6, §6.1, §14) — validité de configuration d'une Séance, par élément et
 * pour la Séance, distincte de la disponibilité du moteur.
 *
 * - **Validité de configuration** : `valid`, ou `invalid` avec des motifs lisibles par code, sans
 *   aucune réparation silencieuse (rien n'est corrigé ni retiré) :
 *   - `MISSING_TARGET` : une cible à renseigner (tiret, COMP §3 ; série ajoutée à compléter, A6) ;
 *   - `ZERO_VOLUME` : toutes les cibles numériques d'un Exercice valent 0 (COMP §3, ARB-10) ;
 *   - `LOCKED_CONSTANT_CHANGED` : un Exercice s'écarte d'une valeur imposée par un Format
 *     spécialisé (AMRAP autonome, For time seul et Death by en Répétitions ; For time à l'objectif, buy-in
 *     et buy-out compris, §3, §11, §12). [Buy-in / buy-out et membres For time en Répétitions — remplacé le
 *     04/11/2026 : Répétitions ou Durée ; buy-in AMRAP à l'échec admis.] Tabata et 30/30 n'imposent rien (FMT-10,
 *     FMT-19, CE-FMT-04 : « aucun refus fondé sur d'anciennes constantes Tabata/30/30 ») ;
 *   - `MISSING_SETTING` : un réglage obligatoire du rôle non renseigné [26/11/2026, D-607 : y compris l'Incrément par tour d'un
 *     exercice de la boucle d'un AMRAP, hors À l'échec — `amrapIncrementMissing`] ;
 *   - `INCOMPATIBLE_CIRCUIT` : un Exercice formaté autonome est membre d'un Circuit standard dont
 *     l'organisation est refusée (§6.1 : AMRAP, For time et Death by alternés) ;
 *   - `EMPTY_LOOP` : Circuit porteur AMRAP ou For time sans membre de Rôle Tour (§6.1, R09 ; MAJ 04/11 §6 bis 2) ;
 *   - `ROLE_ZONES` : membres d'un Circuit AMRAP ou For time hors de l'ordre des zones buy-in, tour, buy-out, ou
 *     buy-out dans un AMRAP (MAJ 04/11 §6 bis 2) ;
 *   - `NO_REPETITIONS` : Circuit For time sans aucun Exercice de la boucle (Rôle Tour) en Répétitions (recette du 16/11/2026,
 *     mp-duree-refusee : buy-in et buy-out exclus) [buy-in et buy-out compris (§11) — remplacé le 16/11/2026] ;
 *   - `EMOM_DURATION` : travail prévu en Durée (× 2 de chaque côté, plus la pause entre les côtés) qui atteint
 *     ou dépasse l'intervalle — de l'Exercice, ou commun dans chaque intervalle (somme des membres) ; seuil
 *     inclusif (décision de Hermann du 03/11/2026, MAJ 04/11 §4.4) ;
 *   - `INVALID_STRUCTURE` : forme de la structure, Format porté invalide (registre, nature non
 *     admise, membre d'un Circuit porteur d'une autre clé), Séance sans Exercice.
 * - **Disponibilité du moteur** (`engineAvailability`) : lue dans le descripteur de capacités
 *   (D.3), jamais déduite de la validité. Aucun affichage nouveau (« Lecture indisponible »
 *   inchangé, ARB-21).
 *
 * [Correction C.1 du 30/10 (D-02) : « le Format est porté par l'Exercice seul » — remplacée le
 * 02/11/2026 : Exercice autonome ou Circuit porteur.] Fonctions pures.
 */

import { seriesRowsOf, type ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";

import {
  carrierNatureAdmitted,
  circuitCompatibility,
  elementFormatViolations,
  exerciseFormatRole,
  FORMAT_CAPABILITIES,
  circuitRoleOf,
  formatParametersOf,
  loopMembers,
  type ElementFormat,
  type FormatRole,
} from "./formats";
import { emomIntervalsOf } from "./emomIntervals";
import { countsAsFixedLoopMember, distanceCompatibilityIssue } from "./formatDistanceCompatibility";
import { plannedWorkOfParameters } from "./formatModels";
import type { ActivityType } from "./Session";
import { alternatedCircuitRefusesFormats, withNestedFormatCircuits } from "./nestedFormats";
import {
  structureCircuits,
  structureExercises,
  validateStructureShape,
  type SessionStructure,
  type StructureCircuit,
  type StructureStopPointLocation,
} from "./structure";

export type ConfigurationReason =
  | "MISSING_TARGET"
  | "ZERO_VOLUME"
  | "LOCKED_CONSTANT_CHANGED"
  | "MISSING_SETTING"
  | "INCOMPATIBLE_CIRCUIT"
  | "EMPTY_LOOP"
  | "ROLE_ZONES"
  | "NO_REPETITIONS"
  | "EMOM_DURATION"
  | "INVALID_STRUCTURE";

/** Motif rattaché à un élément (Exercice, Circuit) ou à la Séance (`elementId` nul). */
export type ConfigurationIssue = { readonly elementId: string | null; readonly reason: ConfigurationReason };

export type ConfigurationValidity =
  | { readonly status: "valid" }
  | { readonly status: "invalid"; readonly issues: readonly ConfigurationIssue[] };

export type ValidityExercise = {
  readonly id: string;
  readonly type: ActivityType;
  readonly executionParameters: ExecutionParametersInput;
  readonly format?: ElementFormat | null;
};

/** Valeurs imposées par un Format spécialisé à l'Exercice qui le porte ou en est membre. */
function breaksImposedValues(exercise: ValidityExercise, format: ElementFormat, role: FormatRole): boolean {
  if (exercise.type !== "EXERCISE") {
    return false;
  }
  const parameters = exercise.executionParameters;
  // Complément du 5 novembre 2026 (Hermann), §13 : le Death by admet Répétitions ou Durée (le Mode appartient à l'Exercice). [Death by en Répétitions
  // seulement — remplacé.] L'AMRAP autonome reste en Répétitions (§17 : « ne généralise pas Durée à l'AMRAP autonome »).
  // Lot 1 Distance (conception § 5) : membre fixe en Répétitions ou en Distance. [Répétitions seules — complété le 07/12/2026.]
  const repetitionsOnly = role.kind === "EXERCISE" && (format.key === "AMRAP" || format.key === "FOR_TIME");
  if (repetitionsOnly && !countsAsFixedLoopMember(parameters)) {
    return true;
  }
  // For time : Condition d'arrêt À l'objectif, buy-in et buy-out compris (§3, §11 ; MAJ 04/11 §6 bis 2 : le buy-in
  // AMRAP peut être à l'échec).
  // EMOM « À l'objectif » seul (décision de Hermann du 07/11/2026, registre ch07 « EMOM — champs de la modale « Paramètres
  // d'exécution » et règles de conversion » ; spec PRE-11 §6.6, repris en T2) : aucune cible À l'échec.
  const targetOnly = format.key === "FOR_TIME" || format.key === "EMOM";
  return targetOnly && seriesRowsOf(parameters).some((row) => row.target.kind === "FAILURE");
}

/**
 * Recette iPhone du 26/11/2026 (après-midi), réponse de Hermann (D-607, complément) : « soit il est égal à 0 et c'est voulu, soit il manque
 * et les paramètres doivent être renseignés, l'utilisateur ne peut pas valider ». L'AMRAP est toujours à volume croissant (interrupteur
 * retiré, « il n'y a pas d'interrupteur développé ») : Incrément par tour requis et absent pour un exercice de la boucle (Tour), pas À
 * l'échec. Buy-in et À l'échec : jamais requis.
 */
export function amrapIncrementMissing(
  exercise: Pick<ValidityExercise, "executionParameters"> & { readonly format?: ElementFormat | null },
  role: ReturnType<typeof circuitRoleOf>,
): boolean {
  const format = exercise.format ?? null;
  if (format === null || format.key !== "AMRAP" || role !== "TOUR") return false;
  const rows = seriesRowsOf(exercise.executionParameters);
  if (rows.length > 0 && rows.every((row) => row.target.kind === "FAILURE")) return false;
  return typeof format.settings.incrementPerRound !== "number";
}

function missingSetting(format: ElementFormat, role: FormatRole): boolean {
  return (formatParametersOf(format.key, role) ?? []).some(
    (parameter) => parameter.optional !== true && format.settings[parameter.id] === undefined,
  );
}

/** Validité de configuration de la Séance et de chacun de ses éléments (voir l'en-tête). */
export function configurationValidity<E extends ValidityExercise>(
  structure: SessionStructure<E, StructureStopPointLocation>,
): ConfigurationValidity {
  const issues: ConfigurationIssue[] = [];
  const add = (elementId: string | null, reason: ConfigurationReason) => {
    if (!issues.some((issue) => issue.elementId === elementId && issue.reason === reason)) {
      issues.push({ elementId, reason });
    }
  };

  if (validateStructureShape(structure, (exercise) => exercise.id).length > 0) {
    add(null, "INVALID_STRUCTURE");
  }
  const exercises = structureExercises(structure);
  if (!exercises.some((exercise) => exercise.type === "EXERCISE")) {
    add(null, "INVALID_STRUCTURE");
  }

  const circuitOf = new Map<string, StructureCircuit<E>>();
  // D-631 (étape 4) : chaque carte de format posée dans un Circuit est contrôlée comme une carte autonome ; ses mouvements relèvent
  // de sa carte (parcourue après le Circuit qui la contient).
  for (const circuit of withNestedFormatCircuits(structureCircuits(structure))) {
    for (const member of circuit.exercises) circuitOf.set(member.id, circuit);
    const carried = circuit.format ?? null;
    if (carried === null) continue;
    const role: FormatRole = { kind: "CIRCUIT", nature: circuit.nature };
    if (!carrierNatureAdmitted(carried.key, circuit.nature) || elementFormatViolations(carried, role).length > 0) {
      add(circuit.id, "INVALID_STRUCTURE");
      continue;
    }
    if (missingSetting(carried, role)) add(circuit.id, "MISSING_SETTING");
    if ((carried.key === "AMRAP" || carried.key === "FOR_TIME") && loopMembers(circuit.exercises).length === 0) {
      add(circuit.id, "EMPTY_LOOP");
    }
    if (carried.key === "AMRAP" || carried.key === "FOR_TIME") {
      const roles = circuit.exercises.map((exercise, index) => circuitRoleOf(exercise.format, index));
      const ranks = roles.map((value) => (value === "BUY_IN" ? 0 : value === "TOUR" ? 1 : 2));
      if (ranks.some((rank, index) => index > 0 && rank < ranks[index - 1]!) || (carried.key === "AMRAP" && roles.includes("BUY_OUT"))) {
        add(circuit.id, "ROLE_ZONES");
      }
    }
    if (
      carried.key === "FOR_TIME" &&
      circuit.exercises.some((exercise, index) => circuitRoleOf(exercise.format, index) === "TOUR") &&
      circuit.exercises.every(
        (exercise, index) => circuitRoleOf(exercise.format, index) !== "TOUR" || (exercise.type === "EXERCISE" && exercise.executionParameters.mode === "DURATION"),
      )
    ) {
      add(circuit.id, "NO_REPETITIONS");
    }
    // Dans chaque intervalle : pour chaque rang k, somme du travail prévu des membres ≥ intervalle commun (Complément du 5 novembre 2026 (Hermann), §14 : chaque
    // série/fenêtre est vérifiée, aussi après modification depuis la Composition).
    const window = carried.settings.windowSeconds;
    if (carried.key === "EMOM" && typeof window === "number") {
      // D-607 (D-572 point 6) : intervalle de chaque tour.
      const windows = emomIntervalsOf(carried.settings, "windowSeconds", circuit.repeatCount);
      for (let rank = 0; rank < circuit.repeatCount; rank += 1) {
        const sum = circuit.exercises.reduce((total, exercise) => total + plannedWorkOfParameters(exercise.executionParameters, rank), 0);
        if (sum > 0 && sum >= (windows[rank] ?? window)) {
          add(circuit.id, "EMOM_DURATION");
          break;
        }
      }
    }
  }

  for (const exercise of exercises) {
    const circuit = circuitOf.get(exercise.id) ?? null;
    const role = exerciseFormatRole(circuit);
    const format = exercise.format ?? null;
    // Lot 1 Distance (conception § 5, réponse 9) : mode Distance et mesure du résultat selon le format de l'exercice.
    const formatContext = format?.key ?? circuit?.format?.key ?? circuit?.originModel ?? null;
    if (exercise.type === "EXERCISE" && distanceCompatibilityIssue(exercise.executionParameters, formatContext) !== null) {
      add(exercise.id, "LOCKED_CONSTANT_CHANGED");
    }
    if (role.kind === "MEMBER") {
      // Membre d'un Circuit porteur : clé du Format d'origine, réglages de membre (§1, §6).
      if (format === null || format.key !== circuit!.format!.key || elementFormatViolations(format, role).length > 0) {
        add(exercise.id, format === null ? "MISSING_SETTING" : "INVALID_STRUCTURE");
      } else {
        if (missingSetting(format, role)) add(exercise.id, "MISSING_SETTING");
        // Recette du 26/11/2026 (D-607, complément) : incrément AMRAP requis et absent.
        const position = circuit!.exercises.findIndex((member) => member.id === exercise.id);
        if (amrapIncrementMissing(exercise, circuitRoleOf(format, position))) add(exercise.id, "MISSING_SETTING");
        if (breaksImposedValues(exercise, format, role)) add(exercise.id, "LOCKED_CONSTANT_CHANGED");
      }
    } else if (format !== null) {
      if (elementFormatViolations(format, role).length > 0) {
        add(exercise.id, "INVALID_STRUCTURE");
      } else {
        if (missingSetting(format, role)) add(exercise.id, "MISSING_SETTING");
        // Recette du 26/11/2026 (D-607, complément) : AMRAP autonome, incrément requis et absent.
        if (amrapIncrementMissing(exercise, "TOUR")) add(exercise.id, "MISSING_SETTING");
        if (breaksImposedValues(exercise, format, role)) add(exercise.id, "LOCKED_CONSTANT_CHANGED");
        // EMOM (simple, en alternance, À la suite) : travail prévu ≥ son Intervalle.
        const interval = format.settings.intervalSeconds;
        if (format.key === "EMOM" && typeof interval === "number") {
          const count = seriesRowsOf(exercise.executionParameters).length;
          // D-607 (D-572 point 6) : intervalle de chaque série.
          const intervals = emomIntervalsOf(format.settings, "intervalSeconds", count);
          for (let rank = 0; rank < count; rank += 1) {
            const work = plannedWorkOfParameters(exercise.executionParameters, rank);
            if (work > 0 && work >= (intervals[rank] ?? interval)) {
              add(exercise.id, "EMOM_DURATION");
              break;
            }
          }
        }
        // Exercice formaté autonome dans un Circuit standard (§6.1).
        // D-631 (04/12/2026) : un circuit alterné de l'utilisateur n'accepte que des exercices libres.
        if (circuit !== null && (alternatedCircuitRefusesFormats(circuit, circuit.nature) || circuitCompatibility(format.key, circuit).status === "REFUSED")) {
          add(exercise.id, "INCOMPATIBLE_CIRCUIT");
        }
      }
    }
    if (exercise.type !== "EXERCISE" || exercise.executionParameters.mode === null) {
      continue;
    }
    const targets = seriesRowsOf(exercise.executionParameters).map((row) => row.target);
    if (targets.some((target) => target.kind === "UNSET")) {
      add(exercise.id, "MISSING_TARGET");
    }
    const numeric = targets.filter((target) => target.kind === "NUMBER");
    if (numeric.length === targets.length && numeric.every((target) => target.kind === "NUMBER" && target.value === 0)) {
      add(exercise.id, "ZERO_VOLUME");
    }
  }

  return issues.length === 0 ? { status: "valid" } : { status: "invalid", issues };
}

/** Disponibilité du moteur pour un élément formaté ou libre, lue dans son descripteur (D.3). */
export function engineAvailability(format: ElementFormat | null | undefined): boolean {
  return FORMAT_CAPABILITIES[format?.key ?? "FREE"].executionAvailable;
}
