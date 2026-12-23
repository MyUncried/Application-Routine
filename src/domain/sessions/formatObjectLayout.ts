/**
 * Lot « Format objet », étape 1 — opérations de Composition sur le modèle cible (D-618 : le Format « s'ajoute, se déplace, se
 * répète et se déplie comme un exercice » ; D-620 : refusé en circuit alterné ; D-622 : entrée et sortie d'un format).
 *
 * **Brouillon cible** (`ComposedDraft`) : le brouillon de Composition actuel dont la disposition est en Formats conteneurs
 * (`composedDraftOf`) ; `legacyDraftOf` le rend à la forme que lisent l'enregistrement (`toStructuredSessionInput`), le calcul et le
 * moteur — frontière d'abaissement jusqu'à la migration 046 et à l'étape moteur.
 *
 * **Règles D-622 rebranchées, non réécrites** : un déplacement, une suppression ou une duplication passe par l'opération existante
 * de la disposition (`moveLayoutItem`, `stepLayoutItem`, `removeLayoutExercise`, `duplicateLayoutExercise`) appliquée au brouillon
 * abaissé, où un Format est le circuit porteur (ou l'exercice formaté autonome) de même identité. Toutes les règles déjà validées
 * s'appliquent donc telles quelles : entrée (`enterCarrier`, valeurs compatibles reprises, à compléter sans orange), sortie libre
 * sans dialogue (`leaveFormat`, dans `settleLayoutCircuitMembership`), Format vide retiré comme un circuit (`pruneEmpty`), rôles
 * buy-in / buy-out et derniers membres de la boucle (`memberRemovalBlock`, `breaksFixedPassage`), Points d'arrêt (D-442).
 * Ce qui change avec le conteneur :
 * - placement (`composedPlacementRefusal`) : Format refusé en circuit alterné ; rien d'autre qu'un exercice dans un Format ;
 * - entrée dans un Format : `enterFormat` (option = nature, tours = compte), aussi pour l'EMOM « À la suite » qui n'était pas un
 *   circuit porteur ;
 * - sortie d'un Format vers un emplacement qui n'est pas un Format : `leaveFormat` pour tout format (l'EMOM « À la suite » compris,
 *   qui restait EMOM en sortant d'un circuit standard) ;
 * - un exercice déplacé dans un Format à un mouvement en fait un Format à deux mouvements (le Format « promu » garde son identité).
 * Chaque issue est contrôlée contre le même déplacement fait directement dans l'arbre cible (`detachComposed`, `attachComposed`,
 * `pruneComposed`) : un écart, ou une disposition sans équivalent dans l'ancien modèle, est refusé
 * (`ENGINE_UPDATE_REQUIRED`, « disponible après la mise à jour du moteur ») — jamais appliqué autrement que demandé.
 *
 * Fonctions pures.
 */

import type { CircuitLoss } from "./circuit";
import { enterFormat, leaveFormat } from "./carrierMembership";
import { duplicateActivity } from "./composition";
import {
  composedCircuits,
  composedFormats,
  composedPlacementRefusal,
  type ComposedCircuit,
  type ComposedCircuitMember,
  type ComposedContainerKind,
  type ComposedCycle,
  type ComposedCycleMember,
  type ComposedElement,
  type ComposedItemKind,
  type ComposedStructure,
  type StructureFormat,
} from "./formatObject";
import { composedLayoutToLegacy, exerciseFormatId, isExerciseBornFormat, legacyLayoutToComposed } from "./formatObjectConversion";
import { currentLayout, settleLayoutCircuitMembership, withLayout } from "./layoutOperations";
import {
  duplicateLayoutExercise,
  moveLayoutItem,
  neutralDropControl,
  removeLayoutExercise,
  stepLayoutItem,
  type LayoutDropControl,
  type LayoutExerciseEditOutcome,
  type LayoutItemMoveOutcome,
  type LayoutItemMoveRefusal,
} from "./layoutMoves";
import { stopPointsAfterInsertion, stopPointsAfterRemoval, type LayoutRepetitionConflictInfo } from "./layoutStopPoints";
import { clampIndex, insertAt, withSettledStopPoints, type LayoutContainerRef, type LayoutItemRef } from "./layoutTree";
import type { SessionDraft, SessionDraftExercise } from "./SessionDraft";
import type { TourBoundaryChoice } from "./StopPoint";
import type { StructureStopPointLocation } from "./structure";

export type ComposedLayout = ComposedStructure<string, StructureStopPointLocation>;

/** Brouillon de Composition dont la disposition est en Formats conteneurs. */
export type ComposedDraft = Omit<SessionDraft, "structure"> & { readonly structure: ComposedLayout };

export type ComposedItemRef = { readonly kind: ComposedItemKind; readonly id: string };

export type ComposedContainerRef = { readonly kind: "SESSION" } | { readonly kind: "CYCLE"; readonly id: string } | { readonly kind: "CIRCUIT"; readonly id: string } | { readonly kind: "FORMAT"; readonly id: string };

export type ComposedDestination = { readonly container: ComposedContainerRef; readonly index: number; readonly afterStopPoints?: boolean };

// ---------------------------------------------------------------------------
// Brouillon : modèle cible ↔ forme actuelle
// ---------------------------------------------------------------------------

/** Brouillon dans le modèle cible (`legacyToFormatStructure` sur sa disposition). */
export function composedDraftOf(draft: SessionDraft, newContainerId: () => string): ComposedDraft {
  const { structure, exercises } = legacyLayoutToComposed(currentLayout(draft, newContainerId), draft.exercises);
  return { ...draft, exercises, structure };
}

export type LoweredDraft = { readonly status: "LOWERED"; readonly draft: SessionDraft } | { readonly status: "UNAVAILABLE"; readonly formatIds: readonly string[] };

/**
 * Frontière d'abaissement : brouillon dans la forme actuelle, celle que lisent l'enregistrement (`toStructuredSessionInput`), le
 * calcul et le moteur ; `UNAVAILABLE` (Formats en cause) pour un Format sans équivalent avant l'étape moteur.
 */
export function legacyDraftOf(draft: ComposedDraft): LoweredDraft {
  const lowered = composedLayoutToLegacy(draft.structure, draft.exercises);
  if (lowered.status !== "LOWERED") return lowered;
  const { structure: _structure, ...rest } = draft;
  return { status: "LOWERED", draft: withLayout({ ...rest, exercises: lowered.exercises }, lowered.structure) };
}

/** Le brouillon relevé garde la récupération propre de ses circuits (Q8), que l'ancien modèle ne porte pas. */
function lifted(before: ComposedLayout, draft: SessionDraft, newContainerId: () => string): ComposedDraft {
  const next = composedDraftOf(draft, newContainerId);
  const previous = new Map(composedCircuits(before).map((circuit) => [circuit.id, circuit]));
  const keep = (circuit: ComposedCircuit<string>): ComposedCircuit<string> => {
    const old = previous.get(circuit.id);
    const blocks = circuit.members.length === 1 && circuit.members[0]!.kind === "FORMAT" && circuit.members[0]!.format.format.key === "AMRAP";
    return old === undefined || blocks || old.recoverySeconds === circuit.recoverySeconds ? circuit : { ...circuit, recoverySeconds: old.recoverySeconds ?? null };
  };
  const elements = next.structure.elements.map((element): ComposedElement<string> =>
    element.kind === "CIRCUIT"
      ? { kind: "CIRCUIT", circuit: keep(element.circuit) }
      : element.kind === "CYCLE"
        ? { kind: "CYCLE", cycle: { ...element.cycle, members: element.cycle.members.map((member) => (member.kind === "CIRCUIT" ? { kind: "CIRCUIT", circuit: keep(member.circuit) } : member)) } }
        : element,
  );
  return { ...next, structure: { ...next.structure, elements } };
}

// ---------------------------------------------------------------------------
// Arbre cible : emplacement, retrait, insertion, conteneurs vides
// ---------------------------------------------------------------------------

type ComposedNode =
  | { readonly kind: "EXERCISE"; readonly id: string }
  | { readonly kind: "FORMAT"; readonly format: StructureFormat<string> }
  | { readonly kind: "CIRCUIT"; readonly circuit: ComposedCircuit<string> }
  | { readonly kind: "CYCLE"; readonly cycle: ComposedCycle<string> };

/** Conteneur et rang d'un élément de la disposition cible. */
export function locateComposed(layout: Pick<ComposedLayout, "elements">, item: ComposedItemRef): ComposedDestination | null {
  const inFormat = (format: StructureFormat<string>): ComposedDestination | null => {
    const index = item.kind === "EXERCISE" ? format.members.indexOf(item.id) : -1;
    return index < 0 ? null : { container: { kind: "FORMAT", id: format.id }, index };
  };
  const inCircuit = (circuit: ComposedCircuit<string>): ComposedDestination | null => {
    for (const [index, member] of circuit.members.entries()) {
      if (member.kind === "EXERCISE" && item.kind === "EXERCISE" && member.exercise === item.id) return { container: { kind: "CIRCUIT", id: circuit.id }, index };
      if (member.kind === "FORMAT") {
        if (item.kind === "FORMAT" && member.format.id === item.id) return { container: { kind: "CIRCUIT", id: circuit.id }, index };
        const found = inFormat(member.format);
        if (found !== null) return found;
      }
    }
    return null;
  };
  const own = (member: ComposedElement<string> | ComposedCycleMember<string>): boolean =>
    (member.kind === "EXERCISE" && item.kind === "EXERCISE" && member.exercise === item.id) ||
    (member.kind === "FORMAT" && item.kind === "FORMAT" && member.format.id === item.id) ||
    (member.kind === "CIRCUIT" && item.kind === "CIRCUIT" && member.circuit.id === item.id) ||
    (member.kind === "CYCLE" && item.kind === "CYCLE" && member.cycle.id === item.id);
  const inner = (member: ComposedElement<string> | ComposedCycleMember<string>): ComposedDestination | null =>
    member.kind === "FORMAT" ? inFormat(member.format) : member.kind === "CIRCUIT" ? inCircuit(member.circuit) : null;
  for (const [at, element] of layout.elements.entries()) {
    if (own(element)) return { container: { kind: "SESSION" }, index: at };
    const found = inner(element);
    if (found !== null) return found;
    if (element.kind === "CYCLE") {
      for (const [index, member] of element.cycle.members.entries()) {
        if (own(member)) return { container: { kind: "CYCLE", id: element.cycle.id }, index };
        const deeper = inner(member);
        if (deeper !== null) return deeper;
      }
    }
  }
  return null;
}

/** Format de la disposition, où qu'il soit. */
export function findComposedFormat(layout: Pick<ComposedLayout, "elements">, formatId: string): StructureFormat<string> | undefined {
  return composedFormats(layout).find((format) => format.id === formatId);
}

const stopPointContainer = (container: ComposedContainerRef): LayoutContainerRef | null => (container.kind === "FORMAT" ? null : container);

function containerKindOf(layout: ComposedLayout, container: ComposedContainerRef): ComposedContainerKind | null {
  switch (container.kind) {
    case "SESSION":
      return { kind: "SESSION" };
    case "CYCLE":
      return layout.elements.some((element) => element.kind === "CYCLE" && element.cycle.id === container.id) ? { kind: "CYCLE" } : null;
    case "CIRCUIT": {
      const circuit = composedCircuits(layout).find((item) => item.id === container.id);
      return circuit === undefined ? null : { kind: "CIRCUIT", nature: circuit.nature };
    }
    case "FORMAT":
      return findComposedFormat(layout, container.id) === undefined ? null : { kind: "FORMAT" };
    default: {
      const unreachable: never = container;
      return unreachable;
    }
  }
}

/** Retire l'élément (conteneurs vidés conservés) ; Points du conteneur qui le suivaient reculés d'un rang. */
export function detachComposed(layout: ComposedLayout, item: ComposedItemRef): { readonly layout: ComposedLayout; readonly node: ComposedNode } | null {
  const location = locateComposed(layout, item);
  if (location === null) return null;
  let node: ComposedNode | null = null;
  const fromFormat = (format: StructureFormat<string>): StructureFormat<string> => {
    if (item.kind !== "EXERCISE" || !format.members.includes(item.id)) return format;
    node = { kind: "EXERCISE", id: item.id };
    return { ...format, members: format.members.filter((id) => id !== item.id) };
  };
  const fromCircuit = (circuit: ComposedCircuit<string>): ComposedCircuit<string> => ({
    ...circuit,
    members: circuit.members.flatMap((member): ComposedCircuitMember<string>[] => {
      if (member.kind === "EXERCISE") {
        if (item.kind === "EXERCISE" && member.exercise === item.id) {
          node = { kind: "EXERCISE", id: item.id };
          return [];
        }
        return [member];
      }
      // D-631 : format d'un modèle dans un circuit — objet entier, déplacé par son circuit (aucun exercice n'en sort ici).
      if (member.kind === "MODEL") return [member];
      if (item.kind === "FORMAT" && member.format.id === item.id) {
        node = { kind: "FORMAT", format: member.format };
        return [];
      }
      return [{ kind: "FORMAT", format: fromFormat(member.format) }];
    }),
  });
  const take = <M extends ComposedElement<string> | ComposedCycleMember<string>>(member: M): M[] => {
    switch (member.kind) {
      case "EXERCISE":
        if (item.kind === "EXERCISE" && member.exercise === item.id) {
          node = { kind: "EXERCISE", id: item.id };
          return [];
        }
        return [member];
      case "FORMAT":
        if (item.kind === "FORMAT" && member.format.id === item.id) {
          node = { kind: "FORMAT", format: member.format };
          return [];
        }
        return [{ ...member, format: fromFormat(member.format) }];
      case "CIRCUIT":
        if (item.kind === "CIRCUIT" && member.circuit.id === item.id) {
          node = { kind: "CIRCUIT", circuit: member.circuit };
          return [];
        }
        return [{ ...member, circuit: fromCircuit(member.circuit) }];
      case "CYCLE":
        if (item.kind === "CYCLE" && member.cycle.id === item.id) {
          node = { kind: "CYCLE", cycle: member.cycle };
          return [];
        }
        return [{ ...member, cycle: { ...member.cycle, members: member.cycle.members.flatMap(take) } }];
      default:
        return [member];
    }
  };
  const elements = layout.elements.flatMap(take);
  if (node === null) return null;
  const container = stopPointContainer(location.container);
  return { layout: { elements, stopPoints: container === null ? layout.stopPoints : stopPointsAfterRemoval(layout.stopPoints, container, location.index) }, node };
}

/** Insère le nœud (règles de placement du modèle cible) ; `null` : conteneur absent. */
export function attachComposed(layout: ComposedLayout, node: ComposedNode, destination: ComposedDestination): ComposedLayout | "NESTING" | "FORMAT_IN_ALTERNATED_CIRCUIT" | null {
  const kind = containerKindOf(layout, destination.container);
  if (kind === null) return null;
  const refusal = composedPlacementRefusal(node.kind, kind);
  if (refusal !== null) return refusal;
  const { container, index } = destination;
  let size = 0;
  const asMember = (): ComposedElement<string> & ComposedCycleMember<string> =>
    node.kind === "EXERCISE"
      ? { kind: "EXERCISE", exercise: node.id }
      : node.kind === "FORMAT"
        ? { kind: "FORMAT", format: node.format }
        : node.kind === "CIRCUIT"
          ? { kind: "CIRCUIT", circuit: node.circuit }
          : ({ kind: "CYCLE", cycle: node.cycle } as never);
  const intoFormat = (format: StructureFormat<string>): StructureFormat<string> => {
    if (container.kind !== "FORMAT" || format.id !== container.id || node.kind !== "EXERCISE") return format;
    size = format.members.length;
    return { ...format, members: insertAt(format.members, index, node.id) };
  };
  const intoCircuit = (circuit: ComposedCircuit<string>): ComposedCircuit<string> => {
    if (container.kind === "CIRCUIT" && circuit.id === container.id) {
      size = circuit.members.length;
      return { ...circuit, members: insertAt(circuit.members, index, asMember() as ComposedCircuitMember<string>) };
    }
    return { ...circuit, members: circuit.members.map((member) => (member.kind === "FORMAT" ? { kind: "FORMAT", format: intoFormat(member.format) } : member)) };
  };
  const visit = <M extends ComposedElement<string> | ComposedCycleMember<string>>(member: M): M => {
    switch (member.kind) {
      case "FORMAT":
        return { ...member, format: intoFormat(member.format) };
      case "CIRCUIT":
        return { ...member, circuit: intoCircuit(member.circuit) };
      case "CYCLE": {
        const members = member.cycle.members.map(visit);
        if (container.kind === "CYCLE" && member.cycle.id === container.id) {
          size = members.length;
          return { ...member, cycle: { ...member.cycle, members: insertAt(members, index, asMember() as ComposedCycleMember<string>) } };
        }
        return { ...member, cycle: { ...member.cycle, members } };
      }
      default:
        return member;
    }
  };
  let elements = layout.elements.map(visit);
  if (container.kind === "SESSION") {
    size = elements.length;
    elements = insertAt(elements, index, asMember());
  }
  const pointContainer = stopPointContainer(container);
  return {
    elements,
    stopPoints: pointContainer === null ? layout.stopPoints : stopPointsAfterInsertion(layout.stopPoints, pointContainer, clampIndex(index, size), destination.afterStopPoints === true),
  };
}

/** Retire les Formats, puis les circuits, puis les cycles devenus vides (D-622 (3), COMP §1) ; conteneurs retirés. */
export function pruneComposed(layout: ComposedLayout): { readonly layout: ComposedLayout; readonly removed: readonly ComposedItemRef[] } {
  const removed: ComposedItemRef[] = [];
  let points = layout.stopPoints;
  // Retrait rang par rang, du dernier au premier, pour que chaque rang des Points reste exact.
  const prune = <M extends ComposedElement<string> | ComposedCycleMember<string>>(members: readonly M[], parent: LayoutContainerRef): M[] => {
    const kept: M[] = [];
    for (let at = members.length - 1; at >= 0; at -= 1) {
      let member = members[at]!;
      if (member.kind === "CIRCUIT") {
        const circuit = member.circuit;
        const formatsLeft: ComposedCircuitMember<string>[] = [];
        for (let rank = circuit.members.length - 1; rank >= 0; rank -= 1) {
          const inner = circuit.members[rank]!;
          if (inner.kind === "FORMAT" && inner.format.members.length === 0) {
            removed.push({ kind: "FORMAT", id: inner.format.id });
            points = stopPointsAfterRemoval(points, { kind: "CIRCUIT", id: circuit.id }, rank);
          } else formatsLeft.unshift(inner);
        }
        member = { ...member, circuit: { ...circuit, members: formatsLeft } };
      }
      if (member.kind === "CYCLE") member = { ...member, cycle: { ...member.cycle, members: prune(member.cycle.members, { kind: "CYCLE", id: member.cycle.id }) } };
      const empty =
        (member.kind === "FORMAT" && member.format.members.length === 0) ||
        (member.kind === "CIRCUIT" && member.circuit.members.length === 0) ||
        (member.kind === "CYCLE" && member.cycle.members.length === 0);
      if (empty) {
        removed.push({ kind: member.kind as ComposedItemKind, id: member.kind === "FORMAT" ? member.format.id : member.kind === "CIRCUIT" ? member.circuit.id : (member as { cycle: { id: string } }).cycle.id });
        points = stopPointsAfterRemoval(points, parent, at);
      } else kept.unshift(member);
    }
    return kept;
  };
  const elements = prune(layout.elements, { kind: "SESSION" });
  return { layout: { elements, stopPoints: points }, removed: removed.reverse() };
}

/** Forme comparée (identités, genres, ordre, comptes, natures) : les contenus d'exercices et les réglages n'y entrent pas. */
function shapeOf(layout: Pick<ComposedLayout, "elements">): string {
  const format = (item: StructureFormat<string>) => ["F", item.id, item.format.key, item.option, item.members];
  const circuit = (item: ComposedCircuit<string>) => ["C", item.id, item.nature, item.repeatCount, item.members.map((member) => (member.kind === "FORMAT" ? format(member.format) : member.kind === "MODEL" ? ["M", member.model.id, member.model.nature, member.model.repeatCount, member.model.members] : member.exercise))];
  const member = (item: ComposedElement<string> | ComposedCycleMember<string>): unknown =>
    item.kind === "EXERCISE"
      ? item.exercise
      : item.kind === "FORMAT"
        ? format(item.format)
        : item.kind === "CIRCUIT"
          ? circuit(item.circuit)
          : ["Y", item.cycle.id, item.cycle.repeatCount, item.cycle.members.map(member)];
  return JSON.stringify(layout.elements.map(member));
}

/** Format à un mouvement dont un exercice va devenir membre : il garde son identité et devient un Format à plusieurs mouvements. */
function promoted(layout: ComposedLayout, formatId: string): ComposedLayout {
  const promote = (format: StructureFormat<string>): StructureFormat<string> =>
    format.id === formatId && isExerciseBornFormat(format) ? { ...format, originModel: format.format.key } : format;
  const circuit = (item: ComposedCircuit<string>): ComposedCircuit<string> => ({ ...item, members: item.members.map((member) => (member.kind === "FORMAT" ? { kind: "FORMAT", format: promote(member.format) } : member)) });
  const visit = <M extends ComposedElement<string> | ComposedCycleMember<string>>(member: M): M =>
    member.kind === "FORMAT"
      ? { ...member, format: promote(member.format) }
      : member.kind === "CIRCUIT"
        ? { ...member, circuit: circuit(member.circuit) }
        : member.kind === "CYCLE"
          ? { ...member, cycle: { ...member.cycle, members: member.cycle.members.map(visit) } }
          : member;
  return { ...layout, elements: layout.elements.map(visit) };
}

/** Tours d'un Format pour la règle d'entrée : réglage `rounds`, sinon séries de son premier membre. */
function roundsOf(draft: ComposedDraft, format: StructureFormat<string>): number {
  const rounds = format.format.settings.rounds;
  if (typeof rounds === "number" && rounds >= 1) return rounds;
  const first = draft.exercises.find((exercise) => exercise.id === format.members[0]);
  const series = first?.executionParameters.series;
  return series === undefined ? 1 : Math.max(1, series.kind === "UNIFORM" ? series.count : series.rows.length);
}

/** Élément de la forme actuelle correspondant à un élément cible (Format : son exercice, ou le circuit de même identité). */
function legacyItemOf(layout: ComposedLayout, item: ComposedItemRef): LayoutItemRef {
  if (item.kind !== "FORMAT") return item as LayoutItemRef;
  const format = findComposedFormat(layout, item.id);
  return format !== undefined && isExerciseBornFormat(format) ? { kind: "EXERCISE", id: format.members[0]! } : { kind: "CIRCUIT", id: item.id };
}

/** Conteneur de la forme actuelle d'un conteneur cible (Format : circuit de même identité, ou circuit de l'AMRAP à blocs). */
function legacyContainerOf(layout: ComposedLayout, container: ComposedContainerRef): LayoutContainerRef {
  if (container.kind !== "FORMAT") return container;
  const holder = composedCircuits(layout).find(
    (circuit) => circuit.nature === "TOURS" && circuit.members.length === 1 && circuit.members[0]!.kind === "FORMAT" && circuit.members[0]!.format.id === container.id && circuit.members[0]!.format.format.key === "AMRAP",
  );
  return { kind: "CIRCUIT", id: holder?.id ?? container.id };
}

// ---------------------------------------------------------------------------
// Déplacement (glisser-déposer, Monter / Descendre)
// ---------------------------------------------------------------------------

export type ComposedMoveRefusal = LayoutItemMoveRefusal | "FORMAT_IN_ALTERNATED_CIRCUIT" | "ENGINE_UPDATE_REQUIRED";

export type ComposedMoveResult =
  | { readonly status: "APPLIED"; readonly draft: ComposedDraft; readonly removedContainers: readonly ComposedItemRef[]; readonly removedStopPointIds: readonly string[] }
  | {
      readonly status: "CONFIRMATION_REQUIRED";
      readonly losses: readonly CircuitLoss[];
      readonly targetCount: number;
      readonly controlReason?: string;
      readonly draft: ComposedDraft;
      readonly removedContainers: readonly ComposedItemRef[];
      readonly removedStopPointIds: readonly string[];
    };

export type ComposedMoveOutcome =
  | ComposedMoveResult
  | { readonly status: "CHOICE_REQUIRED"; readonly conflict: LayoutRepetitionConflictInfo; readonly resolutions: Readonly<Record<TourBoundaryChoice, ComposedMoveResult>> }
  | { readonly status: "UNCHANGED" }
  | { readonly status: "REFUSED"; readonly reason: ComposedMoveRefusal; readonly controlReason?: string };

const REFUSED_ENGINE = { status: "REFUSED", reason: "ENGINE_UPDATE_REQUIRED" } as const;

/** Conteneurs présents avant et absents après (effacement progressif côté écran). */
function removedBetween(before: ComposedLayout, after: ComposedLayout): ComposedItemRef[] {
  const ids = (layout: ComposedLayout) => {
    const items: ComposedItemRef[] = [
      ...composedFormats(layout).map((format) => ({ kind: "FORMAT" as const, id: format.id })),
      ...composedCircuits(layout).map((circuit) => ({ kind: "CIRCUIT" as const, id: circuit.id })),
      ...layout.elements.flatMap((element) => (element.kind === "CYCLE" ? [{ kind: "CYCLE" as const, id: element.cycle.id }] : [])),
    ];
    return items;
  };
  const kept = new Set(ids(after).map((item) => `${item.kind}:${item.id}`));
  return ids(before).filter((item) => !kept.has(`${item.kind}:${item.id}`));
}

/**
 * Déplace `source` à `destination` dans le modèle cible (voir l'en-tête). Refus avant toute écriture : élément ou conteneur
 * inconnus ; placement (`NESTING`, `FORMAT_IN_ALTERNATED_CIRCUIT`) ; disposition sans équivalent avant l'étape moteur
 * (`ENGINE_UPDATE_REQUIRED`) ; puis tous les refus de `moveLayoutItem` (rôles, Superset, contrôle…).
 */
export function moveComposedItem(
  draft: ComposedDraft,
  source: ComposedItemRef,
  destination: ComposedDestination,
  newContainerId: () => string,
  control: LayoutDropControl = neutralDropControl,
): ComposedMoveOutcome {
  const origin = locateComposed(draft.structure, source);
  if (origin === null) return { status: "REFUSED", reason: "NOT_FOUND" };
  const target = destination.container.kind === "FORMAT" ? findComposedFormat(draft.structure, destination.container.id) : undefined;
  if (destination.container.kind === "FORMAT" && target === undefined) return { status: "REFUSED", reason: "NOT_FOUND" };
  const staying = destination.container.kind === "FORMAT" && origin.container.kind === "FORMAT" && origin.container.id === destination.container.id;
  // Un exercice qui entre dans un Format à un mouvement en fait un Format à plusieurs mouvements (même identité).
  const layout = target !== undefined && !staying ? promoted(draft.structure, target.id) : draft.structure;

  const detached = detachComposed(layout, source);
  if (detached === null) return { status: "REFUSED", reason: "NOT_FOUND" };
  const attached = attachComposed(detached.layout, detached.node, destination);
  if (attached === null) return { status: "REFUSED", reason: "NOT_FOUND" };
  if (attached === "NESTING" || attached === "FORMAT_IN_ALTERNATED_CIRCUIT") return { status: "REFUSED", reason: attached };
  const expected = pruneComposed(attached).layout;
  if (shapeOf(expected) === shapeOf(draft.structure) && JSON.stringify(expected.stopPoints) === JSON.stringify(draft.structure.stopPoints)) return { status: "UNCHANGED" };
  if (composedLayoutToLegacy(expected, draft.exercises).status !== "LOWERED") return REFUSED_ENGINE;

  // D-622 (1) : entrée dans un Format — règle du format d'arrivée (`enterFormat`), avant l'opération existante.
  const exercises =
    target !== undefined && source.kind === "EXERCISE" && !staying
      ? draft.exercises.map((exercise) => (exercise.id === source.id ? enterFormat(exercise, target.format, target.option, roundsOf(draft, target)) : exercise))
      : draft.exercises;
  const lowered = legacyDraftOf({ ...draft, exercises, structure: layout });
  if (lowered.status !== "LOWERED") return REFUSED_ENGINE;
  const outcome = moveLayoutItem(
    lowered.draft,
    legacyItemOf(layout, source),
    { ...destination, container: legacyContainerOf(layout, destination.container) },
    newContainerId,
    control,
  );
  // D-622 (2) : sortie d'un Format vers un emplacement qui n'est pas un Format — exercice libre, tous ses paramètres.
  const leaving = source.kind === "EXERCISE" && origin.container.kind === "FORMAT" && destination.container.kind !== "FORMAT";
  const settle = (result: SessionDraft): ComposedDraft | null => {
    const freed = leaving ? { ...result, exercises: result.exercises.map((exercise) => (exercise.id === source.id ? leaveFormat(exercise) : exercise)) } : result;
    const next = lifted(draft.structure, freed, newContainerId);
    return shapeOf(next.structure) === shapeOf(expected) ? next : null;
  };
  return liftMoveOutcome(outcome, draft.structure, settle);
}

function liftMoveOutcome(outcome: LayoutItemMoveOutcome, before: ComposedLayout, settle: (draft: SessionDraft) => ComposedDraft | null): ComposedMoveOutcome {
  const result = (item: Extract<LayoutItemMoveOutcome, { status: "APPLIED" | "CONFIRMATION_REQUIRED" }>): ComposedMoveResult | null => {
    const next = settle(item.draft);
    if (next === null) return null;
    return { ...item, draft: next, removedContainers: removedBetween(before, next.structure) };
  };
  switch (outcome.status) {
    case "APPLIED":
    case "CONFIRMATION_REQUIRED":
      return result(outcome) ?? REFUSED_ENGINE;
    case "CHOICE_REQUIRED": {
      const head = result(outcome.resolutions.HEAD);
      const tail = result(outcome.resolutions.TAIL);
      return head === null || tail === null ? REFUSED_ENGINE : { status: "CHOICE_REQUIRED", conflict: outcome.conflict, resolutions: { HEAD: head, TAIL: tail } };
    }
    case "UNCHANGED":
      return outcome;
    case "REFUSED":
      // Élément trouvé dans le modèle cible mais sans place identique dans la forme actuelle : disposition propre au modèle cible.
      return outcome.reason === "NOT_FOUND" ? REFUSED_ENGINE : outcome;
    default: {
      const unreachable: never = outcome;
      return unreachable;
    }
  }
}

/**
 * Emplacements admis pour `source`, dans l'ordre d'affichage, sur la disposition SANS la source (conteneurs vidés conservés) :
 * ceux de `layoutSlots`, plus chaque rang d'un Format pour un exercice ; un Format se place comme un exercice (circuits compris).
 */
export function composedSlots(layoutWithoutSource: Pick<ComposedLayout, "elements">, sourceKind: ComposedItemKind): readonly ComposedDestination[] {
  const slots: ComposedDestination[] = [];
  const formatSlots = (format: StructureFormat<string>) => {
    if (sourceKind !== "EXERCISE") return;
    for (let index = 0; index <= format.members.length; index += 1) slots.push({ container: { kind: "FORMAT", id: format.id }, index });
  };
  const circuitSlots = (circuit: ComposedCircuit<string>) => {
    if (sourceKind !== "EXERCISE" && sourceKind !== "FORMAT") return;
    circuit.members.forEach((member, index) => {
      slots.push({ container: { kind: "CIRCUIT", id: circuit.id }, index });
      if (member.kind === "FORMAT") formatSlots(member.format);
    });
    slots.push({ container: { kind: "CIRCUIT", id: circuit.id }, index: circuit.members.length });
  };
  const elements = layoutWithoutSource.elements;
  elements.forEach((element, at) => {
    slots.push({ container: { kind: "SESSION" }, index: at });
    if (element.kind === "FORMAT") formatSlots(element.format);
    if (element.kind === "CIRCUIT") circuitSlots(element.circuit);
    if (element.kind === "CYCLE" && sourceKind !== "CYCLE") {
      element.cycle.members.forEach((member, index) => {
        slots.push({ container: { kind: "CYCLE", id: element.cycle.id }, index });
        if (member.kind === "FORMAT") formatSlots(member.format);
        if (member.kind === "CIRCUIT") circuitSlots(member.circuit);
      });
      slots.push({ container: { kind: "CYCLE", id: element.cycle.id }, index: element.cycle.members.length });
    }
  });
  slots.push({ container: { kind: "SESSION" }, index: elements.length });
  return slots;
}

const sameSlot = (a: ComposedDestination, b: ComposedDestination) =>
  a.index === b.index && a.container.kind === b.container.kind && (a.container.kind === "SESSION" || (b.container.kind !== "SESSION" && a.container.id === b.container.id));

/** Refus franchis par « Monter » / « Descendre » (emplacement interdit : la carte passe au suivant admis). */
const PASSED: ReadonlySet<ComposedMoveRefusal> = new Set<ComposedMoveRefusal>(["PASSAGE_FIXED", "MEMBER_LIMIT", "NESTING", "FORMAT_IN_ALTERNATED_CIRCUIT", "ENGINE_UPDATE_REQUIRED"]);

/**
 * « Monter » / « Descendre » dans le modèle cible : comme `stepLayoutItem` (Point voisin d'abord franchi, puis emplacement admis
 * voisin), les rangs d'un Format comptant pour un exercice ; les emplacements refusés par le placement sont franchis.
 */
export function stepComposedItem(
  draft: ComposedDraft,
  source: ComposedItemRef,
  direction: "UP" | "DOWN",
  newContainerId: () => string,
  control: LayoutDropControl = neutralDropControl,
): ComposedMoveOutcome {
  const location = locateComposed(draft.structure, source);
  const detached = detachComposed(draft.structure, source);
  if (location === null || detached === null) return { status: "REFUSED", reason: "NOT_FOUND" };
  const container = stopPointContainer(location.container);
  const neighborPosition = direction === "UP" ? location.index : location.index + 1;
  const neighbor =
    container !== null &&
    draft.structure.stopPoints.some(
      (point) =>
        point.position === neighborPosition &&
        (container.kind === "SESSION"
          ? point.circuitId === null && (point.cycleId ?? null) === null
          : container.kind === "CIRCUIT"
            ? point.circuitId === container.id
            : point.circuitId === null && point.cycleId === container.id),
    );
  if (neighbor) {
    // Point voisin : seul ce Point change de place (`stepLayoutItem`), la structure reste la même.
    const lowered = legacyDraftOf(draft);
    if (lowered.status !== "LOWERED") return REFUSED_ENGINE;
    const outcome = stepLayoutItem(lowered.draft, legacyItemOf(draft.structure, source), direction, newContainerId, control);
    return liftMoveOutcome(outcome, draft.structure, (result) => lifted(draft.structure, result, newContainerId));
  }
  const slots = composedSlots(detached.layout, source.kind);
  const current = slots.findIndex((slot) => sameSlot(slot, location));
  const step = direction === "UP" ? -1 : 1;
  for (let at = current + step; current >= 0 && at >= 0 && at < slots.length; at += step) {
    const outcome = moveComposedItem(draft, source, slots[at]!, newContainerId, control);
    if (outcome.status === "UNCHANGED" || (outcome.status === "REFUSED" && PASSED.has(outcome.reason))) continue;
    return outcome;
  }
  return { status: "REFUSED", reason: "AT_BOUNDARY" };
}

// ---------------------------------------------------------------------------
// Suppression et duplication
// ---------------------------------------------------------------------------

export type ComposedEditResult = {
  readonly status: "APPLIED";
  readonly draft: ComposedDraft;
  readonly removedContainers: readonly ComposedItemRef[];
  readonly removedStopPointIds: readonly string[];
};

export type ComposedEditOutcome =
  | ComposedEditResult
  | { readonly status: "CHOICE_REQUIRED"; readonly conflict: LayoutRepetitionConflictInfo; readonly resolutions: Readonly<Record<TourBoundaryChoice, ComposedEditResult>> }
  | { readonly status: "REFUSED"; readonly reason: Extract<LayoutExerciseEditOutcome, { status: "REFUSED" }>["reason"] | "ENGINE_UPDATE_REQUIRED" };

function liftEditOutcome(outcome: LayoutExerciseEditOutcome, before: ComposedLayout, newContainerId: () => string): ComposedEditOutcome {
  const result = (item: Extract<LayoutExerciseEditOutcome, { status: "APPLIED" }>): ComposedEditResult => {
    const next = lifted(before, item.draft, newContainerId);
    return { ...item, draft: next, removedContainers: removedBetween(before, next.structure) };
  };
  switch (outcome.status) {
    case "APPLIED":
      return result(outcome);
    case "CHOICE_REQUIRED":
      return { status: "CHOICE_REQUIRED", conflict: outcome.conflict, resolutions: { HEAD: result(outcome.resolutions.HEAD), TAIL: result(outcome.resolutions.TAIL) } };
    case "REFUSED":
      return outcome;
    default: {
      const unreachable: never = outcome;
      return unreachable;
    }
  }
}

/**
 * Suppression d'un exercice, où qu'il soit (membre d'un Format compris) : `removeLayoutExercise` (rôles, Points) ; le dernier
 * membre retiré supprime le Format (D-622 (3)), puis le circuit ou le cycle vidé.
 */
export function removeComposedExercise(draft: ComposedDraft, exerciseId: string, newContainerId: () => string): ComposedEditOutcome {
  const lowered = legacyDraftOf(draft);
  if (lowered.status !== "LOWERED") return { status: "REFUSED", reason: "ENGINE_UPDATE_REQUIRED" };
  return liftEditOutcome(removeLayoutExercise(lowered.draft, exerciseId, newContainerId), draft.structure, newContainerId);
}

/**
 * Duplication d'un exercice (`duplicateLayoutExercise`) : la copie suit sa source dans le même conteneur — dans un Format à un
 * mouvement, elle en devient le second mouvement (le Format garde son identité).
 */
export function duplicateComposedExercise(draft: ComposedDraft, exerciseId: string, newId: string, newContainerId: () => string): ComposedEditOutcome {
  const location = locateComposed(draft.structure, { kind: "EXERCISE", id: exerciseId });
  const layout = location?.container.kind === "FORMAT" ? promoted(draft.structure, location.container.id) : draft.structure;
  const lowered = legacyDraftOf({ ...draft, structure: layout });
  if (lowered.status !== "LOWERED") return { status: "REFUSED", reason: "ENGINE_UPDATE_REQUIRED" };
  return liftEditOutcome(duplicateLayoutExercise(lowered.draft, exerciseId, newId, newContainerId), layout, newContainerId);
}

/** Opération faite dans l'arbre cible, puis réglée sur la forme actuelle (appartenance aux circuits, Points d'arrêt D-442). */
function settleComposed(draft: ComposedDraft, after: ComposedLayout, exercises: readonly SessionDraftExercise[], newContainerId: () => string): ComposedEditOutcome {
  const before = legacyDraftOf(draft);
  const next = composedLayoutToLegacy(after, exercises);
  if (before.status !== "LOWERED" || next.status !== "LOWERED") return { status: "REFUSED", reason: "ENGINE_UPDATE_REQUIRED" };
  const beforeLayout = before.draft.structure!;
  const settlement = settleLayoutCircuitMembership(before.draft, { exercises: next.exercises, structure: next.structure });
  const finish = (layout: typeof next.structure, removedStopPointIds: readonly string[]): ComposedEditResult => {
    const result = lifted(draft.structure, withLayout({ ...before.draft, exercises: settlement.exercises, ...settlement.reservePatch }, layout), newContainerId);
    return { status: "APPLIED", draft: result, removedContainers: removedBetween(draft.structure, result.structure), removedStopPointIds };
  };
  const outcome = withSettledStopPoints({ ...before.draft, exercises: next.exercises }, beforeLayout, next.structure, finish);
  return outcome;
}

/** Suppression d'un Format entier (D-618 : comme un exercice) : ses membres, puis le circuit ou le cycle vidé ; Points réglés (D-442). */
export function removeComposedFormat(draft: ComposedDraft, formatId: string, newContainerId: () => string): ComposedEditOutcome {
  const format = findComposedFormat(draft.structure, formatId);
  const detached = detachComposed(draft.structure, { kind: "FORMAT", id: formatId });
  if (format === undefined || detached === null) return { status: "REFUSED", reason: "NOT_FOUND" };
  const gone = new Set(format.members);
  return settleComposed(draft, pruneComposed(detached.layout).layout, draft.exercises.filter((exercise) => !gone.has(exercise.id)), newContainerId);
}

/**
 * Duplication d'un Format entier (D-618 : « se répète comme un exercice ») : copie juste après sa source, dans le même conteneur,
 * chaque membre copié (`duplicateActivity` : même Mouvement, numéro de copie, paramètres indépendants, réglages de membre conservés),
 * avant le Point qui suivait la source. `newId` fournit les identités (membres, puis Format issu d'un circuit).
 */
export function duplicateComposedFormat(draft: ComposedDraft, formatId: string, newId: () => string, newContainerId: () => string): ComposedEditOutcome {
  const format = findComposedFormat(draft.structure, formatId);
  const location = locateComposed(draft.structure, { kind: "FORMAT", id: formatId });
  if (format === undefined || location === null) return { status: "REFUSED", reason: "NOT_FOUND" };
  let exercises: readonly SessionDraftExercise[] = draft.exercises;
  const members = format.members.map((memberId) => {
    const copyId = newId();
    if (exercises.some((exercise) => exercise.id === copyId)) throw new Error(`duplicateComposedFormat : l'identifiant de copie « ${copyId} » existe déjà dans la Composition.`);
    exercises = duplicateActivity(exercises, memberId, copyId);
    return copyId;
  });
  const copy: StructureFormat<string> = { ...format, id: isExerciseBornFormat(format) ? exerciseFormatId(members[0]!) : newId(), members };
  const attached = attachComposed(draft.structure, { kind: "FORMAT", format: copy }, { container: location.container, index: location.index + 1 });
  if (attached === null || attached === "NESTING" || attached === "FORMAT_IN_ALTERNATED_CIRCUIT") return { status: "REFUSED", reason: "NOT_FOUND" };
  const outcome = settleComposed(draft, attached, exercises, newContainerId);
  // Comme `duplicateLayoutExercise` : une copie qui retirerait ou opposerait des Points est refusée (en pratique impossible).
  if (outcome.status === "CHOICE_REQUIRED" || (outcome.status === "APPLIED" && outcome.removedStopPointIds.length > 0)) return { status: "REFUSED", reason: "STOP_POINT_CONFLICT" };
  return outcome;
}
