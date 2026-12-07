/**
 * PRE-8 (story A.2, D-449 §4 et §6) — structure générale de la composition d'une Séance.
 *
 * Le niveau principal est une séquence ordonnée d'éléments : un Exercice, un Circuit (groupe
 * ordonné d'Exercices, nature Tours ou Séries, compte 1..99) ou un Cycle. Plusieurs Cycles
 * peuvent se succéder. PRE-9 (A.1, D-451) : un Cycle est une séquence ordonnée non vide
 * d'Exercices directs et de Circuits, de compte 1..99 ; un Exercice direct est exécuté une fois
 * par répétition du Cycle (RM-252). Aucune imbrication n'est représentable : ni Cycle dans un
 * Cycle ou un Circuit, ni Circuit dans un Circuit ; un Circuit ne contient que des Exercices.
 *
 * L'ancien modèle à Cycle technique unique (`Session.cycle` : avant le Circuit, Circuit, après
 * le Circuit) est exactement la structure `[Exercices…, Circuit, Exercices…]` sans Cycle. Les
 * conversions des deux sens sont pures et sans perte (`structureFromLegacy`,
 * `legacyFromStructure`) : l'interface actuelle lit cette projection, inchangée.
 *
 * Point d'arrêt : conteneur et `position`, nombre d'éléments du conteneur qui le précèdent (au
 * niveau principal : Exercices, Circuits et Cycles ; dans un Cycle : ses Exercices directs et
 * Circuits ; dans un Circuit : ses Exercices). Conteneur : `circuitId` (Circuit), sinon `cycleId`
 * (Cycle, PRE-9 A.1, ARB-06), sinon le niveau principal. [A.1 : « Les règles RM-219, RM-251 et D-442
 * restent celles du modèle à Circuit unique ; leur généralisation à toute la structure relève de
 * PRE-9 B.6 (ARB-02a/b). Jusque-là, une structure non représentable dans l'ancien modèle
 * n'accepte aucun Point d'arrêt (`STRUCTURE_STOP_POINTS_UNSUPPORTED`). » — remplacé le 31/10/2026 par
 * B.6 :] les règles s'évaluent sur la séquence fonctionnelle de toute la structure
 * (`layoutStopPoints.ts`, ARB-02) ; la forme est contrôlée ici, RM-219 à l'écriture
 * (`validateStructuredSessionInput`).
 *
 * Fonctions pures, sans React ni SQLite.
 */

import {
  aggregateSessionDuration,
  type SessionDurationContribution,
  type SessionDurationResult,
} from "@/domain/activities/executionCalculations";

import {
  carrierCircuitDuration,
  computeActivityDurationResult,
  seriesCircuitContribution,
  type ActivityDurationFacts,
} from "./calculations";
import { isCircuitNature, type CircuitNature } from "./circuit";
import type { FormatModelKey } from "./formatModels";
import type { ElementFormat } from "./formats/elementFormat";
import { circuitAllExercises, circuitMemberViews, mapCircuitMembers, nestedFormatAsCircuit } from "./nestedFormats";
import type { StructuralPosition } from "./Session";

/** Borne du compte d'un Circuit, inchangée (D-058). */
export const CIRCUIT_REPEAT_COUNT_MIN = 1;
export const CIRCUIT_REPEAT_COUNT_MAX = 99;
/** Bornes des répétitions d'un Cycle : 1..99, défaut 1 (D-451 ; remplace « aucune borne haute » de D-449 §4). */
export const CYCLE_REPEAT_COUNT_MIN = 1;
export const CYCLE_REPEAT_COUNT_MAX = 99;

export type StructureCircuit<E> = {
  readonly id: string;
  readonly repeatCount: number;
  readonly nature: CircuitNature;
  readonly exercises: readonly E[];
  /**
   * PRE-9 (réalignement C.1 du 02/11/2026, référence Formats §1, FMT-01) : **Format d'origine** d'un
   * Circuit porteur (AMRAP, For time, EMOM, Death by), hérité du questionnaire et non modifiable ; nature
   * fixée par le Format ; réglages du Circuit (durée de bloc, intervalle commun, temps limite…). Absent
   * (`null`) : Circuit standard. [30/10, correction C.1 : « le Circuit ne porte aucun Format » —
   * remplacé le 02/11/2026.] Colonnes `tours.format_*` (migration 017).
   */
  readonly format?: ElementFormat | null;
  /**
   * Recette iPhone n° 3 du 03/11/2026 (autres constats, Hermann : « Tabata deux mouvements en alterné :
   * il faut que le nom du circuit soit "Tabata", idem pour tous les formats, remplacer le nom mot
   * "Circuit" par le nom du format ») : **modèle d'origine** d'un Circuit créé par la fenêtre Formats
   * (`buildModelElements`) — nom affiché à la place de « Circuit ». Simple marque d'origine : aucune règle
   * de calcul ni de validation n'en dépend ; conservé quand le Circuit est déplacé, renommé d'une lettre,
   * réglé (compte, nature) ou enveloppé dans un Cycle ; absent (`null`) pour un Circuit créé dans la
   * Composition. Colonne `tours.origin_model` (migration 020) ; les Circuits antérieurs restent
   * « Circuit ».
   *
   * Mise à jour consolidée du 04/11/2026 (§6 sexies.2) : **Modèle d'origine**, distinct du Format d'origine
   * (`format`, qui gouverne l'exécution d'un Circuit porteur) — il rouvre le parcours du modèle (« Modifier le
   * format ») et ne change rien à l'exécution d'un Circuit standard.
   */
  readonly originModel?: FormatModelKey | null;
  /**
   * Mise à jour consolidée du 04/11/2026 (§6 quinquies) : **Nom du Circuit**, choisi par Renommer. Absent
   * (`null`) : nom par défaut — celui du Modèle d'origine, sinon « Circuit ». Le nom ne remplace que le titre ;
   * renommer ne modifie ni le Format ni sa nature. Colonne `tours.name` (migration 022).
   */
  readonly name?: string | null;
  /**
   * D-638 (réponse de Hermann du 03/12/2026, « Valeur propre au Circuit ») : **repos entre les tours** propre au Circuit standard
   * (`tours.recovery_seconds`, migration 046, Q8), distinct de la Récupération de son dernier exercice ; `0..5999` s. Absent
   * (`undefined`) : Circuit qui n'en a pas encore reçu (créé dans la Composition, ou relu d'une forme qui ne le porte pas) — la règle
   * Q8 s'applique (Récupération du dernier exercice). `null` : aucun repos enregistré. Sans effet sur un Circuit porteur d'un Format.
   */
  readonly recoverySeconds?: number | null;
  /**
   * Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : **Récupération entre les blocs** propre à un
   * format — Circuit d'un modèle (`originModel` : Tabata, 30/30, HIIT, Renforcement, Progression, À l'échec, Superset, EMOM…) ou
   * Circuit porteur (`format` : AMRAP, For time, EMOM, Death by) —, `0..5999` s, jouée **une fois après le bloc entier** (après tous
   * ses tours, séries ou passes et ses autres repos internes), avant l'élément suivant ; dans un Cycle × k, à chaque répétition ; dans
   * un Circuit qui contient le format (D-631), à chaque passage du format. Distincte de la Récupération de chaque exercice
   * (`postActivityRecoverySeconds`) et du repos entre les tours d'un Circuit (`recoverySeconds`, D-638). Absente ou `null` : aucune
   * (aucune valeur par défaut). Colonnes `tours.block_recovery_seconds` et `formats.block_recovery_seconds` (migration 048).
   */
  readonly blockRecoverySeconds?: number | null;
  /**
   * D-631 (Hermann, 04/12/2026, « Option complète » : étape 4 du lot « Format objet ») : **Formats posés dans ce Circuit** (objets
   * Format, cartes de la Composition). Chacun est représenté dans `exercises` par son premier mouvement (son **ancre**, à la place de
   * la carte) et porte ici tous ses mouvements avec son identité (Circuit porteur ou modèle d'origine de la carte). Un circuit ne
   * contient jamais un autre circuit : seul un Format y entre (`nestedFormats.ts`). Absent : aucun.
   */
  // Type des mouvements volontairement ouvert : un Circuit recopié avec d'autres exercices (`{ ...circuit, exercises }`) reste
  // assignable ; les transformations passent par `mapCircuitMembers` (nestedFormats.ts), qui transforme aussi les Formats, et la
  // lecture par `nestedFormatsOf` (typée).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly formats?: readonly StructureNestedFormat<any>[];
};

/**
 * D-631 : Format posé dans un Circuit — la carte de format (Circuit porteur ou Circuit d'origine format de l'ancien modèle) avec
 * tous ses mouvements ; `exercises[0]` est son ancre dans le Circuit qui le contient.
 */
export type StructureNestedFormat<E> = Omit<StructureCircuit<E>, "formats" | "recoverySeconds">;

/** Membre d'un Cycle (D-451) : Exercice direct ou Circuit. */
export type StructureCycleMember<E> =
  | { readonly kind: "EXERCISE"; readonly exercise: E }
  | { readonly kind: "CIRCUIT"; readonly circuit: StructureCircuit<E> };

export type StructureCycle<E> = {
  readonly id: string;
  readonly repeatCount: number;
  readonly members: readonly StructureCycleMember<E>[];
};

export type StructureElement<E> =
  | { readonly kind: "EXERCISE"; readonly exercise: E }
  | { readonly kind: "CIRCUIT"; readonly circuit: StructureCircuit<E> }
  | { readonly kind: "CYCLE"; readonly cycle: StructureCycle<E> };

/**
 * Emplacement d'un Point d'arrêt : conteneur et rang. `circuitId` désigne un Circuit ; à défaut,
 * `cycleId` (facultatif, PRE-9 A.1) désigne un Cycle ; sinon le niveau principal. Les deux
 * renseignés à la fois : emplacement invalide.
 */
export type StructureStopPointLocation = {
  readonly circuitId: string | null;
  readonly cycleId?: string | null;
  readonly position: number;
};

export type StructureStopPoint = StructureStopPointLocation & { readonly id: string };

export type SessionStructure<E, P extends StructureStopPointLocation = StructureStopPoint> = {
  readonly elements: readonly StructureElement<E>[];
  readonly stopPoints: readonly P[];
};

/** Ancien modèle : zones avant, dans et après le Circuit unique. */
export type LegacyComposition<E> = {
  readonly beforeTour: readonly E[];
  readonly tour: StructureCircuit<E>;
  readonly afterTour: readonly E[];
};

/** Point d'arrêt de l'ancien modèle : portée structurelle et emplacement dans cette portée. */
export type LegacyStopPointLocation = {
  readonly scope: StructuralPosition;
  readonly position: number;
};

// ---------------------------------------------------------------------------
// Parcours
// ---------------------------------------------------------------------------

/** Circuits d'un Cycle, dans l'ordre. */
export function cycleCircuits<E>(cycle: StructureCycle<E>): readonly StructureCircuit<E>[] {
  return cycle.members.flatMap((member) => (member.kind === "CIRCUIT" ? [member.circuit] : []));
}

/** Exercices d'un Cycle, directs et de ses Circuits, chacun une fois, dans l'ordre. */
export function cycleExercises<E>(cycle: StructureCycle<E>): readonly E[] {
  // D-631 : mouvements des Formats posés dans un Circuit compris.
  return cycle.members.flatMap((member) => (member.kind === "CIRCUIT" ? circuitAllExercises(member.circuit) : [member.exercise]));
}

/** Circuits de la structure, Cycles compris, dans l'ordre d'affichage. */
export function structureCircuits<E>(structure: Pick<SessionStructure<E>, "elements">): readonly StructureCircuit<E>[] {
  const circuits: StructureCircuit<E>[] = [];
  for (const element of structure.elements) {
    switch (element.kind) {
      case "EXERCISE":
        break;
      case "CIRCUIT":
        circuits.push(element.circuit);
        break;
      case "CYCLE":
        circuits.push(...cycleCircuits(element.cycle));
        break;
      default: {
        const unreachable: never = element;
        return unreachable;
      }
    }
  }
  return circuits;
}

/** Exercices de la structure, chacun une seule fois, dans l'ordre d'affichage. */
export function structureExercises<E>(structure: Pick<SessionStructure<E>, "elements">): readonly E[] {
  const exercises: E[] = [];
  for (const element of structure.elements) {
    switch (element.kind) {
      case "EXERCISE":
        exercises.push(element.exercise);
        break;
      case "CIRCUIT":
        // D-631 : mouvements des Formats posés dans le Circuit compris.
        exercises.push(...circuitAllExercises(element.circuit));
        break;
      case "CYCLE":
        exercises.push(...cycleExercises(element.cycle));
        break;
      default: {
        const unreachable: never = element;
        return unreachable;
      }
    }
  }
  return exercises;
}

/**
 * D-449 §6 : nombre d'Exercices définis dans la composition, sans multiplier par séries, tours,
 * côtés ni répétitions de Cycle. Deux Exercices du même Mouvement comptent pour deux ; un
 * Exercice d'un Circuit ou d'un Cycle reste un seul Exercice.
 */
export function countStructureExercises<E>(structure: Pick<SessionStructure<E>, "elements">): number {
  return structureExercises(structure).length;
}

/**
 * PRE-9 (A.1) : même structure, chaque Exercice transformé ; identités, ordre, comptes, natures et
 * Points d'arrêt inchangés.
 */
export function mapStructure<E, F, P extends StructureStopPointLocation>(
  structure: SessionStructure<E, P>,
  map: (exercise: E) => F,
): SessionStructure<F, P> {
  // D-631 : les Formats posés dans un Circuit sont transformés avec lui.
  const circuitOf = (circuit: StructureCircuit<E>): StructureCircuit<F> => mapCircuitMembers(circuit, map);
  return {
    elements: structure.elements.map((element): StructureElement<F> => {
      switch (element.kind) {
        case "EXERCISE":
          return { kind: "EXERCISE", exercise: map(element.exercise) };
        case "CIRCUIT":
          return { kind: "CIRCUIT", circuit: circuitOf(element.circuit) };
        case "CYCLE":
          return {
            kind: "CYCLE",
            cycle: {
              ...element.cycle,
              members: element.cycle.members.map((member) =>
                member.kind === "CIRCUIT"
                  ? { kind: "CIRCUIT", circuit: circuitOf(member.circuit) }
                  : { kind: "EXERCISE", exercise: map(member.exercise) },
              ),
            },
          };
        default: {
          const unreachable: never = element;
          return unreachable;
        }
      }
    }),
    stopPoints: structure.stopPoints,
  };
}

// ---------------------------------------------------------------------------
// Durée
// ---------------------------------------------------------------------------

/**
 * Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : Récupération entre les blocs d'un format, en
 * secondes ; absente, `null` ou nulle : 0 (rien n'est joué ni compté).
 */
export function blockRecoveryOf(circuit: { readonly blockRecoverySeconds?: number | null }): number {
  const seconds = circuit.blockRecoverySeconds ?? 0;
  return seconds > 0 ? seconds : 0;
}

function circuitContributions<E extends ActivityDurationFacts>(
  circuit: StructureCircuit<E>,
  cycleRepeatCount: number,
): SessionDurationContribution[] {
  // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : comptée une fois après le bloc entier, à chaque
  // passage du bloc (× répétitions du Cycle ; × passages du Circuit qui contient le format, D-631).
  const block = blockRecoveryOf(circuit);
  const body = circuitBodyContributions(circuit, cycleRepeatCount);
  return block === 0 ? body : [...body, { result: { kind: "exact", knownSeconds: block, seconds: block, events: [] }, multiplicity: cycleRepeatCount }];
}

function circuitBodyContributions<E extends ActivityDurationFacts>(
  circuit: StructureCircuit<E>,
  cycleRepeatCount: number,
): SessionDurationContribution[] {
  // Réalignement du 02/11/2026 : un Circuit porteur d'un Format a la durée de son Format (§1, §2.1).
  const carried = carrierCircuitDuration(circuit);
  if (carried !== null) {
    return [{ result: carried, multiplicity: cycleRepeatCount }];
  }
  // D-631 : un Format posé dans le Circuit compte pour sa propre durée, à chaque passage du Circuit.
  if (circuit.formats !== undefined && circuit.formats.length > 0) {
    return circuitMemberViews(circuit).flatMap((member) =>
      member.kind === "FORMAT"
        ? circuitContributions(nestedFormatAsCircuit(member.format), circuit.repeatCount * cycleRepeatCount)
        : circuitBodyContributions({ ...circuit, formats: undefined, exercises: [member.exercise] }, cycleRepeatCount),
    );
  }
  switch (circuit.nature) {
    case "TOURS":
      return circuit.exercises.map((exercise) => ({
        result: computeActivityDurationResult(exercise),
        multiplicity: circuit.repeatCount * cycleRepeatCount,
      }));
    case "SERIES":
      return circuit.exercises.map((exercise) => {
        const contribution = seriesCircuitContribution(exercise, circuit.repeatCount);
        return { ...contribution, multiplicity: contribution.multiplicity * cycleRepeatCount };
      });
    default: {
      const unreachable: never = circuit.nature;
      return unreachable;
    }
  }
}

/**
 * Total typé de la composition (exact, ≈, ≥), selon les mêmes contributions que le modèle à
 * Circuit unique (`computeStructuredSessionDuration`) : un Circuit répète ses Exercices selon sa
 * nature, un Cycle multiplie ses Exercices directs et ses Circuits par son nombre de répétitions. Compte à rebours initial
 * et Fin de séance exclus, comme dans la mesure d'occurrence.
 */
export function computeStructureDuration<E extends ActivityDurationFacts>(
  structure: Pick<SessionStructure<E>, "elements">,
): SessionDurationResult {
  const contributions: SessionDurationContribution[] = [];
  for (const element of structure.elements) {
    switch (element.kind) {
      case "EXERCISE":
        contributions.push({ result: computeActivityDurationResult(element.exercise), multiplicity: 1 });
        break;
      case "CIRCUIT":
        contributions.push(...circuitContributions(element.circuit, 1));
        break;
      case "CYCLE":
        // RM-252 (D-451) : un Exercice direct est exécuté une fois par répétition du Cycle.
        for (const member of element.cycle.members) {
          if (member.kind === "EXERCISE") {
            contributions.push({ result: computeActivityDurationResult(member.exercise), multiplicity: element.cycle.repeatCount });
          } else {
            contributions.push(...circuitContributions(member.circuit, element.cycle.repeatCount));
          }
        }
        break;
      default: {
        const unreachable: never = element;
        return unreachable;
      }
    }
  }
  return aggregateSessionDuration(contributions);
}

// ---------------------------------------------------------------------------
// Ancien modèle ↔ structure
// ---------------------------------------------------------------------------

/**
 * PRE-9 (B.2, D-451, COMP §1 : un conteneur n'est jamais vide) : structure sans le Circuit vide de
 * l'ancien modèle. Un Point en tête du Circuit vide prend sa place au niveau principal ; les
 * Points d'après le Circuit reculent d'un rang ; deux Points au même emplacement n'en font qu'un.
 * Toute autre structure est rendue telle quelle.
 */
export function withoutEmptyLegacyCircuit<E, P extends StructureStopPointLocation>(structure: SessionStructure<E, P>): SessionStructure<E, P> {
  const index = structure.elements.findIndex((element) => element.kind === "CIRCUIT");
  const element = structure.elements[index];
  if (element === undefined || element.kind !== "CIRCUIT" || element.circuit.exercises.length > 0 || structureCircuits(structure).length !== 1) {
    return structure;
  }
  const circuitId = element.circuit.id;
  const seen = new Set<number>();
  const stopPoints: P[] = [];
  for (const point of structure.stopPoints) {
    if ((point.cycleId ?? null) !== null) {
      return structure;
    }
    const position = point.circuitId === circuitId ? index : point.circuitId === null && point.position > index ? point.position - 1 : point.position;
    if (point.circuitId !== null && point.circuitId !== circuitId) {
      return structure;
    }
    if (!seen.has(position)) {
      seen.add(position);
      stopPoints.push({ ...point, circuitId: null, position });
    }
  }
  return { elements: structure.elements.filter((_, at) => at !== index), stopPoints };
}

/**
 * Ancien modèle → structure : `[avant…, Circuit, après…]`. Le Circuit est toujours présent,
 * même vide, pour un aller-retour exact ; le Cycle technique unique (`position = 1`,
 * `repeat_count = 1`) n'est pas un Cycle utilisateur et ne produit aucun élément `CYCLE`.
 */
export function structureFromLegacy<E, P extends LegacyStopPointLocation>(
  legacy: LegacyComposition<E>,
  stopPoints: readonly P[] = [],
): SessionStructure<E, Omit<P, "scope" | "position"> & StructureStopPointLocation> {
  const before = legacy.beforeTour.length;
  return {
    elements: [
      ...legacy.beforeTour.map((exercise) => ({ kind: "EXERCISE" as const, exercise })),
      { kind: "CIRCUIT" as const, circuit: legacy.tour },
      ...legacy.afterTour.map((exercise) => ({ kind: "EXERCISE" as const, exercise })),
    ],
    stopPoints: stopPoints.map((point) => {
      const { scope, position, ...rest } = point;
      switch (scope) {
        case "BEFORE_TOUR":
          return { ...rest, circuitId: null, position };
        case "IN_TOUR":
          return { ...rest, circuitId: legacy.tour.id, position };
        case "AFTER_TOUR":
          return { ...rest, circuitId: null, position: before + 1 + position };
        default: {
          const unreachable: never = scope;
          return unreachable;
        }
      }
    }),
  };
}

/**
 * PRE-9 (B.2, D-451, COMP §1) : identifiant du Circuit absent de l'ancien modèle. Une Séance
 * commence sans Circuit et un conteneur n'est jamais vide : une structure sans Circuit ni Cycle
 * est lue comme l'ancien modèle à Circuit vide, d'identifiant `NO_CIRCUIT_ID`, jamais écrit.
 */
export const NO_CIRCUIT_ID = "";

/**
 * Structure → ancien modèle, ou `null` si elle n'y est pas représentable : aucun Cycle et au plus
 * un Circuit au niveau principal (seule forme produite par l'ancien modèle). PRE-9 (B.2) : sans
 * Circuit, tous les Exercices sont avant un Circuit vide d'identifiant `NO_CIRCUIT_ID`.
 */
/**
 * Composition (rendu et édition) — décision de Hermann du 10/11/2026 (recette c1, « fais le maintenant ») : tout Circuit,
 * même unique et composé à la main, est rendu et édité dans la structure générale (un seul rendu des Circuits : options,
 * nom, cadre, glissement). L'ancien modèle ne sert plus à la Composition que pour une Séance sans Circuit.
 * L'enregistrement n'est pas concerné : il garde `legacyFromStructure` (format de stockage inchangé).
 */
export function isEditedAsLegacy<E, P extends StructureStopPointLocation>(structure: SessionStructure<E, P>): boolean {
  return !structure.elements.some((element) => element.kind === "CIRCUIT") && legacyFromStructure(structure) !== null;
}

export function legacyFromStructure<E, P extends StructureStopPointLocation>(
  structure: SessionStructure<E, P>,
): { readonly composition: LegacyComposition<E>; readonly stopPoints: readonly (Omit<P, "circuitId" | "cycleId" | "position"> & LegacyStopPointLocation)[] } | null {
  const circuitIndexes = structure.elements.flatMap((element, index) => (element.kind === "CIRCUIT" ? [index] : []));
  if (structure.stopPoints.some((point) => (point.cycleId ?? null) !== null)) {
    return null;
  }
  if (structure.elements.some((element) => element.kind === "CYCLE")) {
    return null;
  }
  // Réalignement du 02/11/2026 : un Circuit porteur d'un Format n'existe pas dans l'ancien modèle.
  if (structure.elements.some((element) => element.kind === "CIRCUIT" && (element.circuit.format ?? null) !== null)) {
    return null;
  }
  // Recette iPhone n° 3 du 03/11/2026 : l'ancien modèle ne porte que le compte et la nature du Circuit
  // (`tourRepeatCount`, `circuitNature`) ; un Circuit nommé d'après son modèle d'origine y perdrait ce
  // nom — il reste dans la structure générale, comme un Circuit porteur.
  if (structure.elements.some((element) => element.kind === "CIRCUIT" && (element.circuit.originModel ?? null) !== null)) {
    return null;
  }
  // Recette du 10/11/2026 (constat A) : les options du Circuit unique permettent de le renommer ; l'ancien modèle n'en
  // porte pas le nom, qui serait perdu — un Circuit nommé reste dans la structure générale.
  if (structure.elements.some((element) => element.kind === "CIRCUIT" && (element.circuit.name ?? null) !== null)) {
    return null;
  }
  if (circuitIndexes.length === 0) {
    if (structure.stopPoints.some((point) => point.circuitId !== null)) {
      return null;
    }
    const exercises = structure.elements.flatMap((element) => (element.kind === "EXERCISE" ? [element.exercise] : []));
    return {
      composition: { beforeTour: exercises, tour: { id: NO_CIRCUIT_ID, repeatCount: 1, nature: "TOURS", exercises: [] }, afterTour: [] },
      stopPoints: structure.stopPoints.map((point) => {
        const { circuitId: _circuitId, cycleId: _cycleId, position, ...rest } = point;
        return { ...rest, scope: "BEFORE_TOUR" as const, position };
      }),
    };
  }
  if (circuitIndexes.length !== 1) {
    return null;
  }
  const circuitIndex = circuitIndexes[0]!;
  const circuitElement = structure.elements[circuitIndex]!;
  if (circuitElement.kind !== "CIRCUIT") {
    return null;
  }
  const tour = circuitElement.circuit;
  const exercisesOf = (elements: readonly StructureElement<E>[]): E[] =>
    elements.flatMap((element) => (element.kind === "EXERCISE" ? [element.exercise] : []));
  const beforeTour = exercisesOf(structure.elements.slice(0, circuitIndex));
  const afterTour = exercisesOf(structure.elements.slice(circuitIndex + 1));

  const stopPoints: (Omit<P, "circuitId" | "cycleId" | "position"> & LegacyStopPointLocation)[] = [];
  for (const point of structure.stopPoints) {
    const { circuitId, cycleId: _cycleId, position, ...rest } = point;
    if (circuitId === tour.id) {
      stopPoints.push({ ...rest, scope: "IN_TOUR", position });
    } else if (circuitId !== null) {
      return null;
    } else if (position <= circuitIndex) {
      stopPoints.push({ ...rest, scope: "BEFORE_TOUR", position });
    } else {
      stopPoints.push({ ...rest, scope: "AFTER_TOUR", position: position - circuitIndex - 1 });
    }
  }
  return { composition: { beforeTour, tour, afterTour }, stopPoints };
}

// ---------------------------------------------------------------------------
// Validation de forme
// ---------------------------------------------------------------------------

export type StructureViolationCode =
  | "STRUCTURE_EMPTY_CYCLE"
  | "STRUCTURE_CIRCUIT_REPEAT_OUT_OF_RANGE"
  | "STRUCTURE_CYCLE_REPEAT_OUT_OF_RANGE"
  | "STRUCTURE_CIRCUIT_NATURE_UNRECOGNIZED"
  | "STRUCTURE_DUPLICATE_ID"
  | "STRUCTURE_STOP_POINT_UNKNOWN_CIRCUIT"
  | "STRUCTURE_STOP_POINT_OUT_OF_RANGE"
  | "STRUCTURE_STOP_POINT_DUPLICATE";
// [A.1 : « | "STRUCTURE_STOP_POINTS_UNSUPPORTED" » — code retiré le 31/10/2026 par B.6 (ARB-02a/b).]

export type StructureViolation = { readonly code: StructureViolationCode };

/**
 * Règles de forme de la structure, indépendantes du contenu des Exercices (validé par les règles
 * existantes de l'occurrence) : Cycle non vide, comptes entiers dans leurs bornes, nature connue,
 * identités de Circuit et de Cycle uniques, Points d'arrêt dans un seul conteneur connu, uniques
 * par emplacement. [A.1 : « Hors de l'ancien modèle, aucun Point d'arrêt » — retiré le 31/10/2026 par
 * B.6 : un Point peut se trouver dans tout conteneur.]
 */
export function validateStructureShape<E, P extends StructureStopPointLocation>(
  structure: SessionStructure<E, P>,
  idOf: (exercise: E) => string | undefined,
): readonly StructureViolation[] {
  const violations: StructureViolation[] = [];
  const push = (code: StructureViolationCode) => {
    if (!violations.some((violation) => violation.code === code)) {
      violations.push({ code });
    }
  };
  const ids = new Set<string>();
  const claim = (id: string | undefined) => {
    if (id === undefined) {
      return;
    }
    if (ids.has(id)) {
      push("STRUCTURE_DUPLICATE_ID");
    }
    ids.add(id);
  };
  const checkCircuit = (circuit: StructureCircuit<E>) => {
    claim(circuit.id);
    if (
      !Number.isInteger(circuit.repeatCount) ||
      circuit.repeatCount < CIRCUIT_REPEAT_COUNT_MIN ||
      circuit.repeatCount > CIRCUIT_REPEAT_COUNT_MAX
    ) {
      push("STRUCTURE_CIRCUIT_REPEAT_OUT_OF_RANGE");
    }
    if (!isCircuitNature(circuit.nature)) {
      push("STRUCTURE_CIRCUIT_NATURE_UNRECOGNIZED");
    }
    circuit.exercises.forEach((exercise) => claim(idOf(exercise)));
  };

  for (const element of structure.elements) {
    switch (element.kind) {
      case "EXERCISE":
        claim(idOf(element.exercise));
        break;
      case "CIRCUIT":
        checkCircuit(element.circuit);
        break;
      case "CYCLE":
        claim(element.cycle.id);
        if (
          !Number.isInteger(element.cycle.repeatCount) ||
          element.cycle.repeatCount < CYCLE_REPEAT_COUNT_MIN ||
          element.cycle.repeatCount > CYCLE_REPEAT_COUNT_MAX
        ) {
          push("STRUCTURE_CYCLE_REPEAT_OUT_OF_RANGE");
        }
        if (element.cycle.members.length === 0) {
          push("STRUCTURE_EMPTY_CYCLE");
        }
        for (const member of element.cycle.members) {
          if (member.kind === "CIRCUIT") {
            checkCircuit(member.circuit);
          } else {
            claim(idOf(member.exercise));
          }
        }
        break;
      default: {
        const unreachable: never = element;
        return unreachable;
      }
    }
  }

  const circuitSizes = new Map(structureCircuits(structure).map((circuit) => [circuit.id, circuit.exercises.length]));
  const cycleSizes = new Map(
    structure.elements.flatMap((element) => (element.kind === "CYCLE" ? [[element.cycle.id, element.cycle.members.length] as const] : [])),
  );
  const seen = new Set<string>();
  for (const point of structure.stopPoints) {
    const cycleId = point.cycleId ?? null;
    const size =
      point.circuitId !== null
        ? cycleId === null
          ? circuitSizes.get(point.circuitId)
          : undefined
        : cycleId !== null
          ? cycleSizes.get(cycleId)
          : structure.elements.length;
    if (size === undefined) {
      push("STRUCTURE_STOP_POINT_UNKNOWN_CIRCUIT");
      continue;
    }
    if (!Number.isInteger(point.position) || point.position < 0 || point.position > size) {
      push("STRUCTURE_STOP_POINT_OUT_OF_RANGE");
      continue;
    }
    const key = `${point.circuitId ?? ""}:${cycleId ?? ""}:${point.position}`;
    if (seen.has(key)) {
      push("STRUCTURE_STOP_POINT_DUPLICATE");
    }
    seen.add(key);
  }
  return violations;
}
