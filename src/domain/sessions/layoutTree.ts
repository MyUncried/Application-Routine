/**
 * PRE-9 (stories B.4, B.5, B.6) — opérations élémentaires sur l'arbre d'une disposition générale,
 * partagées par les déplacements (`layoutMoves.ts`) et les opérations de Composition
 * (`layoutOperations.ts`) : retrait d'un élément (`detach`), insertion à un rang (`attach`, règles
 * d'imbrication D-451), retrait des conteneurs vidés (`pruneEmpty`, COMP §1), emplacement d'un
 * élément (`layoutItemLocation`).
 *
 * PRE-9 B.6 (D-441 : « les points restent à leur place dans la séquence » ; ARB-02) : chaque opération
 * tient à jour les Points d'arrêt de la disposition (`layoutStopPoints.ts`) ; `withSettledStopPoints`
 * applique ensuite la règle tolérante de D-442 et rend le choix de répétition le cas échéant.
 *
 * Extrait de `layoutMoves.ts` (B.4 / B.5) le 31/10/2026, sans changement de comportement hors Points.
 * Fonctions pures.
 */

import {
  layoutStopPointKey,
  separatorOf,
  settleLayoutStopPoints,
  stopPointsAfterInsertion,
  stopPointsAfterRemoval,
  type LayoutRepetitionConflictInfo,
} from "./layoutStopPoints";
import type { SessionDraft } from "./SessionDraft";
import type { TourBoundaryChoice } from "./StopPoint";
import { circuitAsNestedFormat, nestedFormatAsCircuit, nestedFormatById } from "./nestedFormats";
import type { SessionStructure, StructureCircuit, StructureCycle, StructureCycleMember, StructureElement, StructureNestedFormat, StructureStopPointLocation } from "./structure";

type Layout = SessionStructure<string, StructureStopPointLocation>;

/** Élément déplaçable : Exercice (identifiant d'occurrence), Circuit ou Cycle (identifiant de conteneur). */
export type LayoutItemRef = { readonly kind: "EXERCISE" | "CIRCUIT" | "CYCLE"; readonly id: string };

/** Conteneur de destination : niveau Séance, Cycle ou Circuit. */
export type LayoutContainerRef = { readonly kind: "SESSION" } | { readonly kind: "CYCLE" | "CIRCUIT"; readonly id: string };

/**
 * Destination : conteneur et rang parmi ses membres, l'élément déplacé retiré (les conteneurs vidés
 * par ce retrait comptent encore : ils ne disparaissent qu'à l'application).
 */
export type LayoutDestination = {
  readonly container: LayoutContainerRef;
  readonly index: number;
  /**
   * Recette iPhone n° 2 du 31/10/2026 (b6-deplacer) : insertion APRÈS les Points d'arrêt de ce rang
   * (ils restent devant l'élément inséré). Absent : avant eux (convention de `stopPointsAfterInsertion`).
   */
  readonly afterStopPoints?: boolean;
};

/** Nœud détaché par le retrait de la source. */
export type Detached =
  | { readonly kind: "EXERCISE"; readonly id: string }
  | { readonly kind: "CIRCUIT"; readonly circuit: StructureCircuit<string> }
  | { readonly kind: "CYCLE"; readonly cycle: StructureCycle<string> };

/**
 * Retire la source de la disposition, conteneurs vidés CONSERVÉS ; `null` si elle est absente. B.6 :
 * les Points de son conteneur qui la suivaient reculent d'un rang (D-441 : à leur place dans la
 * séquence) ; un conteneur détaché garde les siens.
 */
export function detach(layout: Layout, source: LayoutItemRef): { readonly layout: Layout; readonly node: Detached } | null {
  const location = layoutItemLocation(layout, source);
  let node: Detached | null = null;
  const fromCircuit = (circuit: StructureCircuit<string>): StructureCircuit<string> => {
    // D-631 (étape 4) : une carte de format posée dans ce Circuit en sort avec tous ses mouvements (son ancre retirée).
    const card = source.kind === "CIRCUIT" ? nestedFormatById(circuit, source.id) : null;
    if (card !== null) {
      const nested = card as StructureNestedFormat<string>;
      node = { kind: "CIRCUIT", circuit: nestedFormatAsCircuit(nested) };
      const formats = (circuit.formats ?? []).filter((item: StructureNestedFormat<string>) => item.id !== source.id);
      const { formats: _formats, ...rest } = circuit;
      return { ...rest, exercises: circuit.exercises.filter((id) => id !== nested.exercises[0]), ...(formats.length > 0 ? { formats } : {}) };
    }
    if (source.kind !== "EXERCISE" || !circuit.exercises.includes(source.id)) return circuit;
    node = { kind: "EXERCISE", id: source.id };
    return { ...circuit, exercises: circuit.exercises.filter((id) => id !== source.id) };
  };
  const elements: StructureElement<string>[] = [];
  for (const element of layout.elements) {
    switch (element.kind) {
      case "EXERCISE":
        if (source.kind === "EXERCISE" && element.exercise === source.id) node = { kind: "EXERCISE", id: source.id };
        else elements.push(element);
        break;
      case "CIRCUIT":
        if (source.kind === "CIRCUIT" && element.circuit.id === source.id) node = { kind: "CIRCUIT", circuit: element.circuit };
        else elements.push({ kind: "CIRCUIT", circuit: fromCircuit(element.circuit) });
        break;
      case "CYCLE": {
        if (source.kind === "CYCLE" && element.cycle.id === source.id) {
          node = { kind: "CYCLE", cycle: element.cycle };
          break;
        }
        const members = element.cycle.members.flatMap((member): StructureCycleMember<string>[] => {
          if (member.kind === "EXERCISE") {
            if (source.kind === "EXERCISE" && member.exercise === source.id) {
              node = { kind: "EXERCISE", id: source.id };
              return [];
            }
            return [member];
          }
          if (source.kind === "CIRCUIT" && member.circuit.id === source.id) {
            node = { kind: "CIRCUIT", circuit: member.circuit };
            return [];
          }
          return [{ kind: "CIRCUIT", circuit: fromCircuit(member.circuit) }];
        });
        elements.push({ kind: "CYCLE", cycle: { ...element.cycle, members } });
        break;
      }
      default: {
        const unreachable: never = element;
        return unreachable;
      }
    }
  }
  if (node === null || location === null) return null;
  return { layout: { elements, stopPoints: stopPointsAfterRemoval(layout.stopPoints, location.container, location.index) }, node };
}

export const clampIndex = (index: number, length: number) =>
  Math.max(0, Math.min(Number.isFinite(index) ? Math.trunc(index) : length, length));

export function insertAt<T>(items: readonly T[], index: number, item: T): T[] {
  const at = clampIndex(index, items.length);
  return [...items.slice(0, at), item, ...items.slice(at)];
}

/**
 * D-631 (étape 4) : entrée d'une carte de format dans un Circuit — `FORMAT` (objet Format : ancre + carte, tous les formats, dans un
 * circuit groupé), `null` (refusée : un circuit ne contient jamais un autre circuit). [`EXERCISE` (circuit standard à un mouvement :
 * son mouvement seul) — retiré l'après-midi du 04/12/2026, D-631 : tout format est un objet.]
 */
export type CardEntry = (card: StructureCircuit<string>) => "FORMAT" | null;

/** Insère le nœud à la destination ; `null` si le conteneur est absent ou si l'imbrication est interdite (D-451). */
export function attach(layout: Layout, node: Detached, destination: LayoutDestination, cardEntry?: CardEntry): Layout | "NESTING" | null {
  const { container, index } = destination;
  const afterStopPoints = destination.afterStopPoints === true;
  switch (container.kind) {
    case "SESSION": {
      const element: StructureElement<string> =
        node.kind === "EXERCISE"
          ? { kind: "EXERCISE", exercise: node.id }
          : node.kind === "CIRCUIT"
            ? { kind: "CIRCUIT", circuit: node.circuit }
            : { kind: "CYCLE", cycle: node.cycle };
      return {
        elements: insertAt(layout.elements, index, element),
        stopPoints: stopPointsAfterInsertion(layout.stopPoints, container, clampIndex(index, layout.elements.length), afterStopPoints),
      };
    }
    case "CYCLE": {
      if (node.kind === "CYCLE") return "NESTING";
      const member: StructureCycleMember<string> =
        node.kind === "EXERCISE" ? { kind: "EXERCISE", exercise: node.id } : { kind: "CIRCUIT", circuit: node.circuit };
      let size: number | null = null;
      const elements = layout.elements.map((element): StructureElement<string> => {
        if (element.kind !== "CYCLE" || element.cycle.id !== container.id) return element;
        size = element.cycle.members.length;
        return { kind: "CYCLE", cycle: { ...element.cycle, members: insertAt(element.cycle.members, index, member) } };
      });
      return size === null ? null : { elements, stopPoints: stopPointsAfterInsertion(layout.stopPoints, container, clampIndex(index, size), afterStopPoints) };
    }
    case "CIRCUIT": {
      // D-631 (étape 4) : une carte de format admise entre (jamais dans un circuit alterné, D-620) ; tout autre circuit : refus existant.
      const entry = node.kind === "CIRCUIT" && cardEntry !== undefined ? cardEntry(node.circuit) : null;
      if (node.kind === "CYCLE" || (node.kind === "CIRCUIT" && entry === null)) return "NESTING";
      let size: number | null = null;
      let refused = false;
      const into = (circuit: StructureCircuit<string>): StructureCircuit<string> => {
        if (circuit.id !== container.id) return circuit;
        size = circuit.exercises.length;
        if (node.kind === "EXERCISE") return { ...circuit, exercises: insertAt(circuit.exercises, index, node.id) };
        const card = node.circuit;
        // Une carte de format ne contient que des mouvements : aucune carte n'entre dans une carte (Circuit d'origine format).
        const isCard = (circuit.originModel ?? null) !== null || (circuit.format ?? null) !== null;
        if (isCard || (entry === "FORMAT" && circuit.nature !== "TOURS")) {
          refused = true;
          return circuit;
        }
        const anchor = card.exercises[0]!;
        const formats = entry === "FORMAT" ? [...(circuit.formats ?? []), circuitAsNestedFormat(card)] : (circuit.formats ?? []);
        return { ...circuit, exercises: insertAt(circuit.exercises, index, anchor), ...(formats.length > 0 ? { formats } : {}) };
      };
      const elements = layout.elements.map((element): StructureElement<string> => {
        switch (element.kind) {
          case "EXERCISE":
            return element;
          case "CIRCUIT":
            return { kind: "CIRCUIT", circuit: into(element.circuit) };
          case "CYCLE":
            return {
              kind: "CYCLE",
              cycle: {
                ...element.cycle,
                members: element.cycle.members.map((member) => (member.kind === "CIRCUIT" ? { kind: "CIRCUIT", circuit: into(member.circuit) } : member)),
              },
            };
          default: {
            const unreachable: never = element;
            return unreachable;
          }
        }
      });
      if (refused) return "NESTING";
      return size === null ? null : { elements, stopPoints: stopPointsAfterInsertion(layout.stopPoints, container, clampIndex(index, size), afterStopPoints) };
    }
    default: {
      const unreachable: never = container;
      return unreachable;
    }
  }
}

/** Premier conteneur vide (Circuit, puis Cycle devenu vide), avec son parent et son rang. */
function firstEmptyContainer(layout: Layout): { readonly ref: LayoutItemRef; readonly parent: LayoutContainerRef; readonly index: number } | null {
  for (const [at, element] of layout.elements.entries()) {
    if (element.kind === "CIRCUIT" && element.circuit.exercises.length === 0) {
      return { ref: { kind: "CIRCUIT", id: element.circuit.id }, parent: { kind: "SESSION" }, index: at };
    }
    if (element.kind === "CYCLE") {
      for (const [index, member] of element.cycle.members.entries()) {
        if (member.kind === "CIRCUIT" && member.circuit.exercises.length === 0) {
          return { ref: { kind: "CIRCUIT", id: member.circuit.id }, parent: { kind: "CYCLE", id: element.cycle.id }, index };
        }
      }
      if (element.cycle.members.length === 0) return { ref: { kind: "CYCLE", id: element.cycle.id }, parent: { kind: "SESSION" }, index: at };
    }
  }
  return null;
}

/**
 * COMP §1 : retire les Circuits puis les Cycles devenus vides ; rend les conteneurs retirés. B.6 : les
 * Points qui suivaient un conteneur retiré reculent d'un rang ; les siens restent sans emplacement et
 * sont retirés sans message par `settleLayoutStopPoints` (comme ceux d'un Circuit vidé de l'ancien
 * modèle).
 */
export function pruneEmpty(layout: Layout): { readonly layout: Layout; readonly removed: readonly LayoutItemRef[] } {
  const removed: LayoutItemRef[] = [];
  let current = layout;
  for (let empty = firstEmptyContainer(current); empty !== null; empty = firstEmptyContainer(current)) {
    const { ref, parent, index } = empty;
    removed.push(ref);
    const elements =
      parent.kind === "SESSION"
        ? current.elements.filter((_, at) => at !== index)
        : current.elements.map((element): StructureElement<string> =>
            element.kind === "CYCLE" && element.cycle.id === parent.id
              ? { kind: "CYCLE", cycle: { ...element.cycle, members: element.cycle.members.filter((_, at) => at !== index) } }
              : element,
          );
    current = { elements, stopPoints: stopPointsAfterRemoval(current.stopPoints, parent, index) };
  }
  return { layout: current, removed };
}

/** Comparaison structurelle de deux séquences d'éléments (identités et ordre). */
export const sameElements = (a: Layout, b: Layout) => JSON.stringify(a.elements) === JSON.stringify(b.elements);

/**
 * Recette iPhone n° 2 du 31/10/2026 (b6-deplacer) : mêmes éléments ET mêmes emplacements de Points
 * d'arrêt — un Exercice qui passe de l'autre côté d'un Point de son rang change la disposition même si
 * l'ordre des éléments est inchangé (`[P, E]` → `[E, P]`).
 */
export const sameLayout = (a: Layout, b: Layout) =>
  sameElements(a, b) &&
  a.stopPoints.length === b.stopPoints.length &&
  a.stopPoints.every((point, index) => {
    const other = b.stopPoints[index]!;
    return layoutStopPointKey(point) === layoutStopPointKey(other) && (point as { id?: string }).id === (other as { id?: string }).id;
  });

/** Lecture des séparateurs du brouillon (occurrences `EXERCISE`, RM-251). */
export const separatorsOfDraft = (draft: SessionDraft) => separatorOf(draft.exercises);

/**
 * PRE-9 B.6 : issue d'une opération de structure, Points réglés (`settleLayoutStopPoints`) — `finish`
 * produit l'issue pour une disposition dont les Points sont retenus ; un conflit de répétition créé
 * rend le choix requis, chaque résolution passant par `finish`. Un refus de `finish` (Format, contrôle)
 * ne dépend pas des Points : il est rendu tel quel.
 */
export function withSettledStopPoints<R extends { readonly status: string }>(
  draft: SessionDraft,
  before: Layout,
  after: Layout,
  finish: (layout: Layout, removedStopPointIds: readonly string[]) => R,
): R | { readonly status: "CHOICE_REQUIRED"; readonly conflict: LayoutRepetitionConflictInfo; readonly resolutions: Readonly<Record<TourBoundaryChoice, R>> } {
  const isSeparator = separatorsOfDraft(draft);
  const settled = settleLayoutStopPoints({ layout: before, isSeparator }, { layout: after, isSeparator });
  if (settled.status === "APPLIED") return finish({ ...after, stopPoints: settled.stopPoints }, settled.removedStopPointIds);
  const head = finish({ ...after, stopPoints: settled.resolutions.HEAD.stopPoints }, settled.resolutions.HEAD.removedStopPointIds);
  const tail = finish({ ...after, stopPoints: settled.resolutions.TAIL.stopPoints }, settled.resolutions.TAIL.removedStopPointIds);
  return { status: "CHOICE_REQUIRED", conflict: settled.conflict, resolutions: { HEAD: head, TAIL: tail } };
}

/** Emplacement actuel d'un élément : son conteneur et son rang. */
export function layoutItemLocation(layout: Pick<Layout, "elements">, source: LayoutItemRef): LayoutDestination | null {
  const inCircuit = (circuit: StructureCircuit<string>): LayoutDestination | null => {
    // D-631 (étape 4) : une carte de format posée dans le Circuit est au rang de son ancre.
    const card = source.kind === "CIRCUIT" ? nestedFormatById(circuit, source.id) : null;
    const index = source.kind === "EXERCISE" ? circuit.exercises.indexOf(source.id) : card !== null ? circuit.exercises.indexOf((card as StructureNestedFormat<string>).exercises[0]!) : -1;
    return index < 0 ? null : { container: { kind: "CIRCUIT", id: circuit.id }, index };
  };
  for (const [at, element] of layout.elements.entries()) {
    if (element.kind === "EXERCISE" && source.kind === "EXERCISE" && element.exercise === source.id) return { container: { kind: "SESSION" }, index: at };
    if (element.kind === "CIRCUIT") {
      if (source.kind === "CIRCUIT" && element.circuit.id === source.id) return { container: { kind: "SESSION" }, index: at };
      const found = inCircuit(element.circuit);
      if (found !== null) return found;
    }
    if (element.kind === "CYCLE") {
      if (source.kind === "CYCLE" && element.cycle.id === source.id) return { container: { kind: "SESSION" }, index: at };
      for (const [index, member] of element.cycle.members.entries()) {
        if (member.kind === "EXERCISE" && source.kind === "EXERCISE" && member.exercise === source.id) {
          return { container: { kind: "CYCLE", id: element.cycle.id }, index };
        }
        if (member.kind === "CIRCUIT") {
          if (source.kind === "CIRCUIT" && member.circuit.id === source.id) return { container: { kind: "CYCLE", id: element.cycle.id }, index };
          const found = inCircuit(member.circuit);
          if (found !== null) return found;
        }
      }
    }
  }
  return null;
}

