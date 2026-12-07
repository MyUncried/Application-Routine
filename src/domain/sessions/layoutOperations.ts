/**
 * PRE-9 (story B.1b, D-451, COMP §2 et §4, ARB-13) — opérations de Composition sur une disposition
 * générale (`SessionDraft.structure` plus riche que l'ancien modèle : plusieurs Circuits, Cycles).
 *
 * Mêmes règles que pour le Circuit unique (`circuit.ts`), appliquées au Circuit désigné :
 * - compte du Circuit 1..99 ; en séries alternées, chaque Exercice du Circuit suit N, la diminution
 *   met les lignes retirées en réserve, l'augmentation restaure d'abord depuis la réserve (AD-38) ;
 * - nature : groupées → alternées adapte chaque Exercice à N, perte annoncée avant toute mutation
 *   (`prepareLayoutNatureChange`) et troncature définitive à la confirmation ; alternées → groupées
 *   ne change que la nature (COMP §2) ;
 * - compte du Cycle 1..99 (D-451).
 * [B.1b : « Les Points d'arrêt ne sont pas concernés : une disposition générale n'en porte pas avant
 * B.6. » — remplacé le 31/10/2026 par B.6.] PRE-9 B.6 (ARB-02, ARB-02a/b, ARB-06, D-441, D-442) : une
 * disposition générale porte ses Points d'arrêt (`layoutStopPoints.ts`) ; chaque opération les laisse à
 * leur place dans la séquence (`layoutTree.ts`), un nouveau conteneur posé sur plusieurs contenus
 * reçoit ceux qui les séparaient, et un changement de compte (Circuit ou Cycle) applique D-442 —
 * Points devenus interdits retirés sans message au passage à 1, choix de début ou de fin de répétition
 * au passage à 2 ou plus (`layoutCircuitCountOutcome`, `layoutCycleCountOutcome`).
 *
 * PRE-9 (B.3, COMP §2 et §6, ch10 « Ajout et sortie du circuit », D-07, D-09, §2.4 des Arbitrages
 * consolidés du 30/10) : ces règles valent pour CHAQUE Circuit de la Séance —
 * - entrée d'un Exercice dans un Circuit alterné (nouvel Exercice inséré, déplacement) : son nombre
 *   actif de séries est adapté au N de CE Circuit (extension par la dernière ligne, troncature au-delà),
 *   régime et autres paramètres conservés ; pertes calculées avant toute mutation, confirmation si et
 *   seulement si des valeurs sont perdues (`settleLayoutCircuitMembership`, `moveExerciseToCircuit`) ;
 * - sortie d'un Circuit : nombre actif et paramètres conservés, réserve de brouillon retirée ;
 * - un Circuit vidé par un déplacement disparaît (COMP §1, §6) ;
 * - Exercice formaté (D-05, matrice §2.2, `circuitCompatibility`) : combinaison refusée par la
 *   matrice ou exigeant une adaptation de ses réglages de Format (C.4) refusée sans altération ; de
 *   même, un compte ou une nature de Circuit qui exigerait de modifier les séries d'un membre formaté
 *   n'est pas appliqué (« Les constantes des Formats ne sont jamais effacées ou modifiées
 *   silencieusement », D-17).
 *
 * Lettres de désignation (COMP §4, ARB-13) : Circuit A, B… dans l'ordre de Composition, à
 * l'échelle de la Séance (sans repartir dans chaque Cycle), Cycle A, B… de même ; aucune lettre
 * lorsqu'un seul conteneur de cette nature est présent ; après Z : AA, AB…, réattribuées selon
 * l'ordre. Une lettre désigne, elle n'est pas un identifiant.
 *
 * Fonctions pures ; même référence lorsque rien ne change.
 */

import { clampSeriesCount, seriesCountOf, seriesRowsOf, unsetTarget, type SeriesRow } from "@/domain/activities/ExecutionParameters";

import { adaptEnteringExercise, adaptExercise, DEFAULT_CIRCUIT_NATURE, lostSeriesCount, type CircuitLoss, type CircuitLossReport, type CircuitNature } from "./circuit";
import { enterCarrier, freeExerciseOf, leaveFormat, withFreeValues } from "./carrierMembership";
import { entryExceedsMemberLimit, exitBreaksMemberMinimum } from "./circuitMemberLimit";
import { circuitCompatibility, isSinglePassage, PRECONFIGURATION_KEYS, type ElementFormat } from "./formats";
import { seriesForRounds } from "./forTimeSeries";
import type { FormatModelKey } from "./formatModels";
import { DEFAULT_TOUR_REPEAT_COUNT } from "./defaults";
import {
  layoutStopPointId,
  sameStopPointContainer,
  stopPointContainerOf,
  stopPointsAfterGrouping,
  stopPointsAfterInsertion,
  type LayoutRepetitionConflictInfo,
  type StopPointContainer,
  type StopPointGroupingBoundary,
} from "./layoutStopPoints";
import { attach, detach, layoutItemLocation, pruneEmpty, withSettledStopPoints, type LayoutContainerRef } from "./layoutTree";
import { cardIsFormatObject } from "./formatObjectConversion";
import { alternatedCircuitRefusesFormats, circuitAsNestedFormat, replaceNestedFormat, withNestedFormatCircuits } from "./nestedFormats";
import type { StructuralPosition } from "./Session";
import type { SessionDraft, SessionDraftExercise } from "./SessionDraft";
import type { StopPoint, TourBoundaryChoice } from "./StopPoint";
import {
  CYCLE_REPEAT_COUNT_MAX,
  CYCLE_REPEAT_COUNT_MIN,
  isEditedAsLegacy, legacyFromStructure,
  NO_CIRCUIT_ID,
  structureCircuits,
  structureFromLegacy,
  withoutEmptyLegacyCircuit,
  type SessionStructure,
  type StructureCircuit,
  type StructureCycleMember,
  type StructureElement,
  type StructureStopPointLocation,
} from "./structure";

type Layout = SessionStructure<string, StructureStopPointLocation>;

/** Lettre de rang `index` (0 → A, 25 → Z, 26 → AA, 27 → AB…). */
export function designationLetter(index: number): string {
  let rest = index;
  let letters = "";
  do {
    letters = String.fromCharCode(65 + (rest % 26)) + letters;
    rest = Math.floor(rest / 26) - 1;
  } while (rest >= 0);
  return letters;
}

/** Lettres des Circuits et des Cycles par identifiant ; absente quand le conteneur est seul de sa nature. */
export function containerLetters(layout: Pick<Layout, "elements">): ReadonlyMap<string, string> {
  const circuits = structureCircuits(layout).map((circuit) => circuit.id);
  const cycles = layout.elements.flatMap((element) => (element.kind === "CYCLE" ? [element.cycle.id] : []));
  const letters = new Map<string, string>();
  for (const ids of [circuits, cycles]) {
    if (ids.length > 1) {
      ids.forEach((id, index) => letters.set(id, designationLetter(index)));
    }
  }
  return letters;
}

/** Remplace le Circuit `circuitId` de la disposition (même référence si absent ou inchangé). */
function withLayoutCircuit(layout: Layout, circuitId: string, update: (circuit: StructureCircuit<string>) => StructureCircuit<string>): Layout {
  let changed = false;
  const apply = (circuit: StructureCircuit<string>) => {
    if (circuit.id !== circuitId) {
      // D-631 (étape 4) : carte de format posée dans ce Circuit.
      const nested = replaceNestedFormat(circuit, circuitId, update);
      changed ||= nested !== circuit;
      return nested;
    }
    const next = update(circuit);
    changed ||= next !== circuit;
    return next;
  };
  const elements = layout.elements.map((element): StructureElement<string> => {
    switch (element.kind) {
      case "EXERCISE":
        return element;
      case "CIRCUIT":
        return { kind: "CIRCUIT", circuit: apply(element.circuit) };
      case "CYCLE":
        return {
          kind: "CYCLE",
          cycle: {
            ...element.cycle,
            members: element.cycle.members.map((member) => (member.kind === "CIRCUIT" ? { kind: "CIRCUIT", circuit: apply(member.circuit) } : member)),
          },
        };
      default: {
        const unreachable: never = element;
        return unreachable;
      }
    }
  });
  return changed ? { ...layout, elements } : layout;
}

function layoutCircuit(draft: SessionDraft, circuitId: string): StructureCircuit<string> | undefined {
  // D-631 (étape 4) : carte de format posée dans un Circuit comprise.
  return draft.structure === undefined ? undefined : withNestedFormatCircuits(structureCircuits(draft.structure)).find((circuit) => circuit.id === circuitId);
}

/** Exercices du Circuit qui suivent N : ceux de type `EXERCISE` (AD-37). */
function followsCount(draft: SessionDraft, circuit: StructureCircuit<string>): (exercise: SessionDraftExercise) => boolean {
  const members = new Set(circuit.exercises);
  return (exercise) => members.has(exercise.id) && exercise.type === "EXERCISE";
}

/**
 * PRE-9 (B.3, D-05, D-17, matrice §2.2) : un Exercice formaté peut-il être membre d'un Circuit de
 * cette nature et de ce compte SANS que ses séries ou ses réglages de Format soient modifiés ? Libre :
 * toujours. Groupées : la matrice admet les six Formats, rien n'est modifié (D-08). Alternées : la
 * matrice doit l'admettre (`UNDECIDED` n'est jamais un refus, mais l'adaptation n'est pas décidée)
 * sans réglage à adapter (EMOM : C.4), et son nombre de séries doit déjà valoir N.
 */
export function formattedMemberFits(exercise: SessionDraftExercise, nature: CircuitNature, count: number): boolean {
  const format = exercise.format ?? null;
  if (format === null || exercise.type !== "EXERCISE") {
    return true;
  }
  // Réalignement du 02/11/2026 (§6.1) : matrice des Exercices formatés autonomes dans un Circuit standard.
  const compatibility = circuitCompatibility(format.key, { nature });
  if (compatibility.status === "REFUSED") {
    return false;
  }
  // EMOM alterné : compte de séries adapté au Circuit, comme un Exercice standard (§6.1, §10).
  return nature === "TOURS" || compatibility.adaptsSeriesCount || seriesCountOf(exercise.executionParameters) === count;
}

/** Vrai si un membre formaté du Circuit ne supporterait pas la nature ou le compte demandés (voir l'en-tête). */
function blockedByFormattedMember(draft: SessionDraft, circuit: StructureCircuit<string>, nature: CircuitNature, count: number): boolean {
  // Circuit porteur : ses membres suivent les règles du Format d'origine (§6), pas la matrice §6.1.
  if ((circuit.format ?? null) !== null) return false;
  // D-631, D-620 : un Format posé dans un Circuit le garde en séries groupées (refus existant des séries alternées).
  if (nature === "SERIES" && (circuit.formats?.length ?? 0) > 0) return true;
  const inCircuit = followsCount(draft, circuit);
  // D-631 : un exercice formaté est un format — refusé dans un circuit alterné.
  if (alternatedCircuitRefusesFormats(circuit, nature) && draft.exercises.some((exercise) => inCircuit(exercise) && (exercise.format ?? null) !== null)) return true;
  return draft.exercises.some((exercise) => inCircuit(exercise) && !formattedMemberFits(exercise, nature, count));
}

/**
 * PRE-9 C.4 (référence Formats §1, §5, §7.5, §11, §14) : réglage d'un Circuit porteur — durée de chaque
 * bloc AMRAP, durée de chaque tour (EMOM, Death by groupé), temps limite For time (`null` : « Sans
 * limite »), repos entre les blocs ou les tours. Le Format d'origine et la nature restent fixés ; un
 * réglage modifié ne retire pas le Format. Sans effet sur un Circuit standard.
 */
export function setLayoutCircuitFormatSetting(draft: SessionDraft, circuitId: string, id: string, value: number | null): SessionDraft {
  const circuit = layoutCircuit(draft, circuitId);
  const carried = circuit?.format ?? null;
  if (circuit === undefined || carried === null || draft.structure === undefined) return draft;
  const { [id]: _previous, ...others } = carried.settings;
  const format: ElementFormat = { key: carried.key, settings: value === null ? others : { ...others, [id]: Math.max(0, Math.round(value)) } };
  return { ...draft, structure: withLayoutCircuit(draft.structure, circuitId, (current) => ({ ...current, format })) };
}

/**
 * D-607 (D-572 point 6, D-573 point 1, Hermann, 25-26/11/2026) : réglages d'un Circuit porteur remplacés en une fois — intervalle de
 * chaque tour d'un EMOM « Dans chaque intervalle », réglé depuis la modale d'un de ses mouvements et partagé par tous. Le Format
 * d'origine et la nature restent fixés. Sans effet sur un Circuit standard.
 */
export function replaceLayoutCircuitFormatSettings(draft: SessionDraft, circuitId: string, settings: ElementFormat["settings"]): SessionDraft {
  const circuit = layoutCircuit(draft, circuitId);
  const carried = circuit?.format ?? null;
  if (circuit === undefined || carried === null || draft.structure === undefined) return draft;
  const format: ElementFormat = { key: carried.key, settings };
  return { ...draft, structure: withLayoutCircuit(draft.structure, circuitId, (current) => ({ ...current, format })) };
}

/**
 * D-645 (ex-D-628, réponse de Hermann du 03/12/2026 : « Poser et définir un format sans quitter la composition ») : pose, à la fin du
 * niveau principal, un Circuit issu du modèle `model`, encore vide — le format déplié en place y définit ses réglages et ses mouvements
 * (réédition existante, `applyModelReedit`). Aucune nouvelle donnée : un Circuit et son modèle d'origine.
 */
export function placeEmptyFormatCircuit(draft: SessionDraft, model: FormatModelKey, circuitId: string, newContainerId: () => string): SessionDraft {
  const layout = currentLayout(draft, newContainerId);
  const circuit: StructureCircuit<string> = { id: circuitId, repeatCount: 1, nature: "TOURS", exercises: [], originModel: model };
  return withLayout(draft, { ...layout, elements: [...layout.elements, { kind: "CIRCUIT", circuit }] });
}

/** Bornes du repos entre les tours (colonne `tours.recovery_seconds`, migration 046). */
export const CIRCUIT_RECOVERY_SECONDS_MAX = 5999;

/**
 * D-638 (réponse de Hermann du 03/12/2026, « Valeur propre au Circuit ») : repos entre les tours propre au Circuit standard désigné,
 * borné `0..5999` s. La Récupération de son dernier exercice n'est pas modifiée. Sans effet sur un Circuit porteur d'un Format.
 */
export function setLayoutCircuitRecovery(draft: SessionDraft, circuitId: string, seconds: number): SessionDraft {
  const circuit = layoutCircuit(draft, circuitId);
  if (circuit === undefined || (circuit.format ?? null) !== null || draft.structure === undefined) return draft;
  const recoverySeconds = Math.min(CIRCUIT_RECOVERY_SECONDS_MAX, Math.max(0, Math.round(seconds)));
  if (circuit.recoverySeconds === recoverySeconds) return draft;
  return { ...draft, structure: withLayoutCircuit(draft.structure, circuitId, (current) => ({ ...current, recoverySeconds })) };
}

/** Bornes de la Récupération entre les blocs (colonnes `tours.block_recovery_seconds`, `formats.block_recovery_seconds`, migration 048). */
export const FORMAT_BLOCK_RECOVERY_SECONDS_MAX = 5999;

/**
 * Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : Récupération entre les blocs du format désigné —
 * Circuit d'un modèle (`originModel`) ou Circuit porteur (`format`), au niveau Séance, dans un Cycle ou posé dans un Circuit (D-631) —,
 * bornée `0..5999` s ; `null` la retire (aucune). Sans effet sur un Circuit standard (ni modèle ni format : il a déjà son repos entre
 * les tours, D-638). La Récupération de chaque exercice et le repos entre les tours ne sont pas modifiés.
 */
export function setLayoutFormatBlockRecovery(draft: SessionDraft, circuitId: string, seconds: number | null): SessionDraft {
  const circuit = layoutCircuit(draft, circuitId);
  if (circuit === undefined || draft.structure === undefined) return draft;
  if ((circuit.originModel ?? null) === null && (circuit.format ?? null) === null) return draft;
  const blockRecoverySeconds = seconds === null ? null : Math.min(FORMAT_BLOCK_RECOVERY_SECONDS_MAX, Math.max(0, Math.round(seconds)));
  if ((circuit.blockRecoverySeconds ?? null) === blockRecoverySeconds) return draft;
  return {
    ...draft,
    structure: withLayoutCircuit(draft.structure, circuitId, (current) => {
      if (blockRecoverySeconds !== null) return { ...current, blockRecoverySeconds };
      const { blockRecoverySeconds: _removed, ...rest } = current;
      return rest;
    }),
  };
}

/**
 * Compte du Circuit désigné, borné 1..99 (voir l'en-tête). PRE-9 B.6 : Points réglés selon D-442
 * (`layoutCircuitCountOutcome`) ; un passage qui demanderait le choix de début ou de fin de Tour
 * n'est pas appliqué par cette forme (brouillon rendu tel quel : rien sans le choix de l'utilisateur).
 */
export function setLayoutCircuitCount(draft: SessionDraft, circuitId: string, requested: number): SessionDraft {
  const outcome = layoutCircuitCountOutcome(draft, circuitId, requested);
  return outcome.status === "APPLIED" ? outcome.draft : draft;
}

/** Issue d'un changement de compte de Circuit ou de Cycle (PRE-9 B.6, D-442, ARB-02b). */
export type LayoutCountOutcome =
  | { readonly status: "APPLIED"; readonly draft: SessionDraft; readonly removedStopPointIds: readonly string[] }
  | {
      readonly status: "CHOICE_REQUIRED";
      readonly conflict: LayoutRepetitionConflictInfo;
      readonly resolutions: Readonly<Record<TourBoundaryChoice, { readonly status: "APPLIED"; readonly draft: SessionDraft; readonly removedStopPointIds: readonly string[] }>>;
    };

/**
 * PRE-9 B.6 (D-442 : « le passage de N = 1 à N ≥ 2 » demande le choix ; « un Point devenu interdit par
 * le passage à N = 1 est retiré sans message » ; ARB-02b : mêmes règles pour le Cycle) — réglage des
 * Points après le changement de compte `next` du brouillon `draft` (disposition générale).
 */
function settleCountChange(draft: SessionDraft, next: SessionDraft): LayoutCountOutcome {
  if (next === draft || draft.structure === undefined || next.structure === undefined) {
    return { status: "APPLIED", draft: next, removedStopPointIds: [] };
  }
  const structure = next.structure;
  return withSettledStopPoints(draft, draft.structure, structure, (layout, removedStopPointIds) => ({
    status: "APPLIED" as const,
    draft: removedStopPointIds.length === 0 ? next : { ...next, structure: { ...structure, stopPoints: layout.stopPoints } },
    removedStopPointIds,
  }));
}

/** Compte du Circuit désigné (voir `setLayoutCircuitCount`), Points réglés : appliqué ou choix requis. */
export function layoutCircuitCountOutcome(draft: SessionDraft, circuitId: string, requested: number): LayoutCountOutcome {
  return settleCountChange(draft, circuitCountChanged(draft, circuitId, requested));
}

/** Compte du Cycle désigné (voir `setLayoutCycleCount`), Points réglés : appliqué ou choix requis. */
export function layoutCycleCountOutcome(draft: SessionDraft, cycleId: string, requested: number): LayoutCountOutcome {
  return settleCountChange(draft, cycleCountChanged(draft, cycleId, requested));
}

function circuitCountChanged(draft: SessionDraft, circuitId: string, requested: number): SessionDraft {
  const circuit = layoutCircuit(draft, circuitId);
  if (circuit === undefined || draft.structure === undefined || !Number.isFinite(requested)) {
    return draft;
  }
  const count = clampSeriesCount(requested);
  if (count === circuit.repeatCount) {
    return draft;
  }
  if (circuit.nature === "SERIES" && blockedByFormattedMember(draft, circuit, circuit.nature, count)) {
    return draft;
  }
  const structure = withLayoutCircuit(draft.structure, circuitId, (current) => ({ ...current, repeatCount: count }));
  // Décisions de Hermann du 07/11/2026 (EMOM) (tableau B, cas 4) : Circuit porteur EMOM « dans chaque intervalle » — séries des membres = tours ; séries
  // existantes conservées, lignes ajoutées à renseigner (pause 0), surplus retiré, comme le For time.
  if (circuit.format?.key === "EMOM") {
    const members = followsCount(draft, circuit);
    const exercises = draft.exercises.map((exercise) => {
      if (!members(exercise)) return exercise;
      const parameters = exercise.executionParameters;
      if (parameters.series.kind === "UNIFORM") return { ...exercise, executionParameters: { ...parameters, series: { ...parameters.series, count } } };
      const rows = seriesRowsOf(parameters);
      const last = rows.at(-1);
      const resized = Array.from({ length: count }, (_, index) => rows[index] ?? { target: unsetTarget(), pauseSeconds: 0, loadKg: last?.loadKg ?? 0 });
      return { ...exercise, executionParameters: { ...parameters, series: { kind: "VARIABLE" as const, rows: resized, workPhases: parameters.series.workPhases } } };
    });
    return { ...draft, structure, exercises };
  }
  if (circuit.nature === "TOURS") {
    return { ...draft, structure };
  }
  const inCircuit = followsCount(draft, circuit);
  // PRE-9 C.4 (référence Formats §11, A6) : Circuit porteur For time — séries existantes conservées,
  // lignes ajoutées à compléter, surplus retiré, sans copie, extrapolation ni confirmation ; buy-in et
  // buy-out restent à une exécution. Death by alterné : compte ouvert, inchangé.
  // [« lignes ajoutées à compléter, sans copie », séries passées en Variables — remplacé le 14/11/2026 (règles de Hermann,
  // FT-7) : séries identiques, valeur répétée ; variables, complétées avec la dernière valeur ; diminution, dernières séries
  // supprimées. Buy-in et buy-out : nombre de séries propre, inchangé (FT-4).]
  if (circuit.format?.key === "FOR_TIME") {
    const exercises = draft.exercises.map((exercise) => {
      if (!inCircuit(exercise) || isSinglePassage(exercise.format)) return exercise;
      return { ...exercise, executionParameters: seriesForRounds(exercise.executionParameters, count) };
    });
    return { ...draft, structure, exercises };
  }
  const reserve: Record<string, readonly SeriesRow[]> = { ...(draft.circuitSeriesReserve ?? {}) };
  const exercises = draft.exercises.map((exercise) => {
    if (!inCircuit(exercise)) {
      return exercise;
    }
    const kept = exercise.executionParameters.series.kind === "VARIABLE" ? (reserve[exercise.id] ?? []) : [];
    const adapted = adaptExercise(exercise, count, kept);
    if (adapted.reserve.length > 0) {
      reserve[exercise.id] = adapted.reserve;
    } else {
      delete reserve[exercise.id];
    }
    return adapted.exercise;
  });
  return { ...draft, structure, exercises, circuitSeriesReserve: Object.keys(reserve).length === 0 ? undefined : reserve };
}

/** Pertes d'un changement de nature du Circuit désigné, sans mutation (voir l'en-tête). */
export function prepareLayoutNatureChange(draft: SessionDraft, circuitId: string, nature: CircuitNature): CircuitLossReport {
  const circuit = layoutCircuit(draft, circuitId);
  if (circuit === undefined || nature === circuit.nature || nature === "TOURS" || blockedByFormattedMember(draft, circuit, nature, circuit.repeatCount)) {
    return { losses: [] };
  }
  const inCircuit = followsCount(draft, circuit);
  return {
    losses: draft.exercises.flatMap((exercise) => {
      const lost = inCircuit(exercise) ? lostSeriesCount(exercise, circuit.repeatCount) : 0;
      return lost > 0 ? [{ occurrenceId: exercise.id, lostSeriesCount: lost }] : [];
    }),
  };
}

/** Applique un changement de nature du Circuit désigné, sans confirmation (à la charge de l'appelant). */
export function applyLayoutNatureChange(draft: SessionDraft, circuitId: string, nature: CircuitNature): SessionDraft {
  const circuit = layoutCircuit(draft, circuitId);
  // PRE-9 C.4 (référence Formats §1) : nature d'un Circuit porteur fixée par son Format d'origine.
  if (circuit === undefined || draft.structure === undefined || nature === circuit.nature || (circuit.format ?? null) !== null) {
    return draft;
  }
  if (blockedByFormattedMember(draft, circuit, nature, circuit.repeatCount)) {
    return draft;
  }
  const structure = withLayoutCircuit(draft.structure, circuitId, (current) => ({ ...current, nature }));
  if (nature === "TOURS") {
    return { ...draft, structure };
  }
  const inCircuit = followsCount(draft, circuit);
  const reserve: Record<string, readonly SeriesRow[]> = { ...(draft.circuitSeriesReserve ?? {}) };
  const exercises = draft.exercises.map((exercise) => {
    if (!inCircuit(exercise)) {
      return exercise;
    }
    // Conversion confirmée : troncature définitive, aucune réserve conservée.
    delete reserve[exercise.id];
    return adaptEnteringExercise(exercise, circuit.repeatCount);
  });
  return { ...draft, structure, exercises, circuitSeriesReserve: Object.keys(reserve).length === 0 ? undefined : reserve };
}

/** Compte du Cycle désigné, borné 1..99 (D-451). PRE-9 B.6 : Points réglés comme pour le Circuit (`layoutCycleCountOutcome`). */
export function setLayoutCycleCount(draft: SessionDraft, cycleId: string, requested: number): SessionDraft {
  const outcome = layoutCycleCountOutcome(draft, cycleId, requested);
  return outcome.status === "APPLIED" ? outcome.draft : draft;
}

function cycleCountChanged(draft: SessionDraft, cycleId: string, requested: number): SessionDraft {
  if (draft.structure === undefined || !Number.isFinite(requested)) {
    return draft;
  }
  const count = Math.min(CYCLE_REPEAT_COUNT_MAX, Math.max(CYCLE_REPEAT_COUNT_MIN, Math.round(requested)));
  let changed = false;
  const elements = draft.structure.elements.map((element): StructureElement<string> => {
    if (element.kind !== "CYCLE" || element.cycle.id !== cycleId || element.cycle.repeatCount === count) {
      return element;
    }
    changed = true;
    return { kind: "CYCLE", cycle: { ...element.cycle, repeatCount: count } };
  });
  return changed ? { ...draft, structure: { ...draft.structure, elements } } : draft;
}

// ---------------------------------------------------------------------------
// PRE-9 (B.2, ARB-06, ARB-07, D-451) — création par enveloppe et insertion
// ---------------------------------------------------------------------------

/**
 * Disposition courante du brouillon, que la Composition l'édite dans l'ancien modèle (zones,
 * compte, nature, Points du brouillon ; Circuit vide absent) ou dans la structure générale.
 */
export function currentLayout(draft: SessionDraft, newContainerId: () => string): Layout {
  const layout = draft.structure;
  if (layout !== undefined && !isEditedAsLegacy(layout)) {
    return layout;
  }
  const legacy = layout === undefined ? null : legacyFromStructure(layout);
  const zone = (position: StructuralPosition) => draft.exercises.filter((exercise) => exercise.structuralPosition === position).map((exercise) => exercise.id);
  const tour = legacy?.composition.tour;
  const structure = structureFromLegacy(
    {
      beforeTour: zone("BEFORE_TOUR"),
      tour: {
        id: tour !== undefined && tour.id !== NO_CIRCUIT_ID ? tour.id : newContainerId(),
        repeatCount: draft.tourRepeatCount ?? DEFAULT_TOUR_REPEAT_COUNT,
        nature: draft.circuitNature ?? tour?.nature ?? DEFAULT_CIRCUIT_NATURE,
        exercises: zone("IN_TOUR"),
      },
      afterTour: zone("AFTER_TOUR"),
    },
    (draft.stopPoints ?? []).map((point) => ({ id: point.id, scope: point.scope, position: point.position })),
  );
  return withoutEmptyLegacyCircuit(structure);
}

/**
 * Brouillon portant la disposition `layout` : représentable dans l'ancien modèle, ses zones,
 * compte, nature et Points sont réécrits (la Composition de l'ancien modèle les lit) ; sinon la
 * disposition fait foi (les champs de l'ancien modèle ne sont plus lus).
 */
export function withLayout(draft: SessionDraft, layout: Layout): SessionDraft {
  const legacy = isEditedAsLegacy(layout) ? legacyFromStructure(layout) : null;
  if (legacy === null) {
    // PRE-9 B.6 : les Points sont ceux de la disposition ; les Points de l'ancien modèle ne sont plus lus.
    return { ...draft, structure: layout, ...(draft.stopPoints !== undefined && draft.stopPoints.length > 0 ? { stopPoints: [] } : {}) };
  }
  const byId = new Map(draft.exercises.map((exercise) => [exercise.id, exercise]));
  const placed = (ids: readonly string[], structuralPosition: StructuralPosition) =>
    ids.flatMap((id) => {
      const exercise = byId.get(id);
      return exercise === undefined ? [] : [exercise.structuralPosition === structuralPosition ? exercise : { ...exercise, structuralPosition }];
    });
  const { beforeTour, tour, afterTour } = legacy.composition;
  // Les Points de la disposition portent l'identité de ceux du brouillon (`currentLayout`).
  const stopPoints: StopPoint[] = legacy.stopPoints.map((point) => ({
    id: (point as { readonly id?: string }).id ?? `${point.scope}-${point.position}`,
    scope: point.scope,
    position: point.position,
  }));
  return {
    ...draft,
    exercises: [...placed(beforeTour, "BEFORE_TOUR"), ...placed(tour.exercises, "IN_TOUR"), ...placed(afterTour, "AFTER_TOUR")],
    tourRepeatCount: tour.repeatCount,
    circuitNature: tour.nature,
    ...(stopPoints.length > 0 || draft.stopPoints !== undefined ? { stopPoints } : {}),
    structure: layout,
  };
}

/** Contenu qu'un nouveau conteneur peut envelopper (ARB-06 ; règles d'imbrication D-451). */
export type EnvelopeTarget = { readonly kind: "EXERCISE" | "CIRCUIT"; readonly id: string };

/*
 * [B.2 : « Une disposition générale ne porte aucun Point d'arrêt avant B.6 : tant qu'une Séance en a,
 * aucun conteneur qui la ferait sortir de l'ancien modèle n'est proposé » (`blockedByStopPoints`) —
 * retiré le 31/10/2026 par B.6 : les Points d'arrêt existent dans toute la structure.]
 */

function eligibleExercise(draft: SessionDraft, id: string, container: "CIRCUIT" | "CYCLE"): boolean {
  const exercise = draft.exercises.find((item) => item.id === id);
  if (exercise === undefined || exercise.type !== "EXERCISE") return false;
  // [Exercice formaté : « poser un Circuit dessus relève d'ARB-27 (C.4), refusé sans altération d'ici là » — remplacé le
  // 03/12/2026, ARB-27 tranché par Hermann (D-636) : « Option 1, étendue aux quatre formats. Création en séries groupées.
  // Séries alternées inchangées (§6.1). Le réglage du circuit ne change pas. »] Un Exercice AMRAP, For time, EMOM ou Death by
  // est éligible à la pose d'un Circuit, créé en séries groupées (compte 1), sans altération de ses séries ni de son Format
  // (`formattedMemberFits`). Le passage ultérieur en séries alternées reste soumis à §6.1. Pose d'un Cycle : inchangée.
  if ((exercise.format ?? null) === null) return true;
  return container === "CIRCUIT" && formattedMemberFits(exercise, DEFAULT_CIRCUIT_NATURE, 1);
}

/**
 * D-631 (Hermann, 04/12/2026, branche docs/planification-grille-creneaux) — entrée d'une **carte de format** (Circuit d'origine format
 * posé au niveau Séance ou Cycle) dans un Circuit. « Un format (AMRAP, For time, EMOM, Death by, Tabata, 30/30, HIIT, Renforcement,
 * Progression, À l'échec, Superset) et l'exercice libre sont des objets de la séance […], à un ou plusieurs mouvements » ; « Circuit à
 * séries groupées : valable pour tous les formats et l'exercice libre, sans exception ». Décidé d'après la nature de la carte
 * (`cardIsFormatObject`), jamais d'après son nom : la carte entre telle quelle, objet Format (`FORMAT`) ; `null` : refusée — circuit
 * sans origine format (« un circuit ne contient jamais un autre circuit »), carte qui contient déjà des formats, AMRAP à blocs (circuit
 * de blocs, D-619). Le circuit alterné la refuse (`attach`, `alternatedCircuitRefusesFormats`).
 * [Version du matin du 04/12/2026 : `EXERCISE` pour une carte de circuit standard à un mouvement (son mouvement entrait seul, la carte
 * disparaissait), refus d'un circuit standard à plusieurs mouvements (Tabata, Renforcement, Superset…) — remplacé l'après-midi.]
 */
export function nestedFormatEntry(draft: Pick<SessionDraft, "exercises">, circuit: StructureCircuit<string>): "FORMAT" | null {
  if ((circuit.originModel ?? null) === null && (circuit.format ?? null) === null) return null;
  if ((circuit.formats?.length ?? 0) > 0 || circuit.exercises.length === 0) return null;
  const byId = new Map(draft.exercises.map((exercise) => [exercise.id, exercise]));
  const exercises = circuit.exercises.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
  if (exercises.length !== circuit.exercises.length) return null;
  return cardIsFormatObject({ ...circuit, exercises }) ? "FORMAT" : null;
}

/** D-631 : contenu d'un nouveau Circuit apporté par une carte de format admise (`nestedFormatEntry`) : son ancre et la carte. */
function cardMembers(_entry: "FORMAT", card: StructureCircuit<string>): Pick<StructureCircuit<string>, "exercises" | "formats"> {
  return { exercises: [card.exercises[0]!], formats: [circuitAsNestedFormat(card)] };
}

function wrapped(layout: Layout, target: EnvelopeTarget, container: "CIRCUIT" | "CYCLE", newId: string, draft?: Pick<SessionDraft, "exercises">): Layout | null {
  const circuitAround = (id: string): StructureCircuit<string> => ({ id: newId, repeatCount: 1, nature: DEFAULT_CIRCUIT_NATURE, exercises: [id] });
  // D-631 : Circuit posé autour d'une carte de format admise.
  const circuitAroundCard = (card: StructureCircuit<string>): StructureCircuit<string> | null => {
    const entry = draft === undefined ? null : nestedFormatEntry(draft, card);
    return entry === null ? null : { id: newId, repeatCount: 1, nature: DEFAULT_CIRCUIT_NATURE, ...cardMembers(entry, card) };
  };
  let found = false;
  const elements = layout.elements.map((element): StructureElement<string> => {
    if (container === "CIRCUIT" && target.kind === "CIRCUIT") {
      if (element.kind === "CIRCUIT" && element.circuit.id === target.id) {
        const around = circuitAroundCard(element.circuit);
        if (around === null) return element;
        found = true;
        return { kind: "CIRCUIT", circuit: around };
      }
      if (element.kind === "CYCLE" && element.cycle.members.some((member) => member.kind === "CIRCUIT" && member.circuit.id === target.id)) {
        const members = element.cycle.members.map((member): StructureCycleMember<string> => {
          if (member.kind !== "CIRCUIT" || member.circuit.id !== target.id) return member;
          const around = circuitAroundCard(member.circuit);
          if (around === null) return member;
          found = true;
          return { kind: "CIRCUIT", circuit: around };
        });
        return { kind: "CYCLE", cycle: { ...element.cycle, members } };
      }
    }
    if (container === "CIRCUIT" && target.kind === "EXERCISE") {
      if (element.kind === "EXERCISE" && element.exercise === target.id) {
        found = true;
        return { kind: "CIRCUIT", circuit: circuitAround(target.id) };
      }
      if (element.kind === "CYCLE" && element.cycle.members.some((member) => member.kind === "EXERCISE" && member.exercise === target.id)) {
        found = true;
        const members = element.cycle.members.map((member): StructureCycleMember<string> =>
          member.kind === "EXERCISE" && member.exercise === target.id ? { kind: "CIRCUIT", circuit: circuitAround(target.id) } : member,
        );
        return { kind: "CYCLE", cycle: { ...element.cycle, members } };
      }
    }
    if (container === "CYCLE") {
      if (element.kind === "EXERCISE" && target.kind === "EXERCISE" && element.exercise === target.id) {
        found = true;
        return { kind: "CYCLE", cycle: { id: newId, repeatCount: CYCLE_REPEAT_COUNT_MIN, members: [element] } };
      }
      if (element.kind === "CIRCUIT" && target.kind === "CIRCUIT" && element.circuit.id === target.id) {
        found = true;
        return { kind: "CYCLE", cycle: { id: newId, repeatCount: CYCLE_REPEAT_COUNT_MIN, members: [element] } };
      }
    }
    return element;
  });
  // Un Point du niveau principal garde sa place : le nombre d'éléments ne change pas.
  return found ? { ...layout, elements } : null;
}

/** Contenus éligibles pour poser un Circuit (Exercice du niveau Séance ou d'un Cycle) ou un Cycle (Exercice ou Circuit du niveau Séance). */
export function envelopeCandidates(draft: SessionDraft, container: "CIRCUIT" | "CYCLE"): readonly EnvelopeTarget[] {
  const layout = currentLayout(draft, () => "candidate");
  const targets: EnvelopeTarget[] = [];
  for (const element of layout.elements) {
    if (element.kind === "EXERCISE" && eligibleExercise(draft, element.exercise, container)) {
      targets.push({ kind: "EXERCISE", id: element.exercise });
    } else if (container === "CYCLE" && element.kind === "CIRCUIT") {
      targets.push({ kind: "CIRCUIT", id: element.circuit.id });
    } else if (container === "CIRCUIT" && element.kind === "CIRCUIT" && nestedFormatEntry(draft, element.circuit) !== null) {
      // D-631 : une carte de format admise (règle générale, d'après la nature du format).
      targets.push({ kind: "CIRCUIT", id: element.circuit.id });
    } else if (container === "CIRCUIT" && element.kind === "CYCLE") {
      for (const member of element.cycle.members) {
        if (member.kind === "EXERCISE" && eligibleExercise(draft, member.exercise, container)) {
          targets.push({ kind: "EXERCISE", id: member.exercise });
        } else if (member.kind === "CIRCUIT" && nestedFormatEntry(draft, member.circuit) !== null) {
          targets.push({ kind: "CIRCUIT", id: member.circuit.id });
        }
      }
    }
  }
  return targets.filter((target) => wrapped(layout, target, container, "candidate", draft) !== null);
}

/**
 * Pose un Circuit ou un Cycle sur un premier contenu (ARB-06) : le conteneur est créé autour de
 * lui, compte 1 (Circuit à séries groupées), jamais vide. Contenu non éligible : brouillon inchangé.
 * Les contenus suivants rejoignent le conteneur par glisser-déposer (B.4).
 */
export function wrapInContainer(
  draft: SessionDraft,
  target: EnvelopeTarget,
  container: "CIRCUIT" | "CYCLE",
  newContainerId: () => string,
): SessionDraft {
  if (!envelopeCandidates(draft, container).some((candidate) => candidate.kind === target.kind && candidate.id === target.id)) {
    return draft;
  }
  const result = wrapped(currentLayout(draft, newContainerId), target, container, newContainerId(), draft);
  return result === null ? draft : withLayout(draft, result);
}

// ---------------------------------------------------------------------------
// PRE-9 (B.4b) — enveloppe multiple et périmètre ajustable
// ---------------------------------------------------------------------------

/**
 * Périmètre d'un conteneur en cours de pose (B.4b) : contenus frères contigus d'un même parent
 * (niveau Séance, ou Cycle pour un Circuit), dans l'ordre d'affichage, au moins un. Chaque périmètre
 * désigné devient UN conteneur à la confirmation.
 */
export type EnvelopeSpan = {
  readonly members: readonly EnvelopeTarget[];
  /**
   * Recette iPhone n° 2 du 31/10/2026 (b4b-saisie ; règle de Hermann du 31/10 : un Point d'arrêt
   * inclus dans le périmètre d'un nouveau conteneur « entre dans le conteneur ») : Points d'arrêt du
   * bord désignés avec le périmètre — au rang de tête (`leading`), au rang qui suit son dernier contenu
   * (`trailing`). Les Points situés entre ses contenus en font toujours partie. Absents : aucun.
   */
  readonly leadingStopPointIds?: readonly string[];
  readonly trailingStopPointIds?: readonly string[];
};

/** Bord d'un périmètre, déplacé par son trait (haut ou bas). */
export type EnvelopeEdge = "TOP" | "BOTTOM";

/**
 * Unité d'un périmètre (recette n° 2 du 31/10) : un contenu, ou un Point d'arrêt du même parent — le
 * bord d'un périmètre peut s'arrêter sur un Point (qui entre alors dans le conteneur).
 */
export type EnvelopeUnit = EnvelopeTarget | { readonly kind: "STOP_POINT"; readonly id: string };

/**
 * Étendue atteignable d'un périmètre : suite contiguë d'unités libres (contenus éligibles, Points
 * d'arrêt du même parent), et la place du périmètre dans cette suite (`start` … `end`, unités).
 * [B.4b : `run` ne portait que des contenus — étendu aux Points d'arrêt le 31/10/2026, recette n° 2.]
 */
export type EnvelopeSpanReach = {
  readonly run: readonly EnvelopeUnit[];
  readonly start: number;
  readonly end: number;
};

const sameTarget = (a: EnvelopeTarget, b: EnvelopeTarget) => a.kind === b.kind && a.id === b.id;
const sameUnit = (a: EnvelopeUnit, b: EnvelopeUnit) => a.kind === b.kind && a.id === b.id;
const isContent = (unit: EnvelopeUnit): unit is EnvelopeTarget => unit.kind !== "STOP_POINT";

function nodeTarget(node: StructureElement<string> | StructureCycleMember<string>): EnvelopeTarget | null {
  switch (node.kind) {
    case "EXERCISE":
      return { kind: "EXERCISE", id: node.exercise };
    case "CIRCUIT":
      return { kind: "CIRCUIT", id: node.circuit.id };
    default:
      return null;
  }
}

/**
 * Unités du parent (niveau Séance, ou membres d'un Cycle) du contenu `first`, dans l'ordre d'affichage :
 * les Points d'arrêt de chaque rang, puis le contenu de ce rang (`null` : contenu jamais éligible, un
 * Cycle) ; `null` si `first` est absent. [B.4b : contenus seuls — Points ajoutés le 31/10/2026.]
 */
function siblingsOf(layout: Layout, first: EnvelopeTarget): readonly (EnvelopeUnit | null)[] | null {
  const unitsOf = (nodes: readonly (StructureElement<string> | StructureCycleMember<string>)[], container: StopPointContainer) => {
    const pointsAt = (rank: number): EnvelopeUnit[] =>
      layout.stopPoints.flatMap((point) => {
        const own = stopPointContainerOf(point);
        return own !== null && sameStopPointContainer(own, container) && point.position === rank
          ? [{ kind: "STOP_POINT" as const, id: layoutStopPointId(point) }]
          : [];
      });
    const units: (EnvelopeUnit | null)[] = [];
    nodes.forEach((node, rank) => units.push(...pointsAt(rank), nodeTarget(node)));
    units.push(...pointsAt(nodes.length));
    return units;
  };
  const holds = (nodes: readonly (StructureElement<string> | StructureCycleMember<string>)[]) =>
    nodes.some((node) => {
      const content = nodeTarget(node);
      return content !== null && sameTarget(content, first);
    });
  if (holds(layout.elements)) {
    return unitsOf(layout.elements, { kind: "SESSION" });
  }
  for (const element of layout.elements) {
    if (element.kind === "CYCLE" && holds(element.cycle.members)) {
      return unitsOf(element.cycle.members, { kind: "CYCLE", id: element.cycle.id });
    }
  }
  return null;
}

/** Unités d'un périmètre, dans l'ordre : Points de tête, contenus et Points entre eux, Points de fin. */
function spanUnitsIn(siblings: readonly (EnvelopeUnit | null)[], span: EnvelopeSpan): { readonly start: number; readonly end: number } | null {
  const first = span.members[0];
  if (first === undefined) return null;
  const at = siblings.findIndex((unit) => unit !== null && sameUnit(unit, first));
  if (at < 0) return null;
  let index = at;
  for (const [offset, member] of span.members.entries()) {
    if (offset > 0) {
      index += 1;
      // Entre deux contenus du périmètre, seuls des Points d'arrêt (ils en font partie).
      while (siblings[index]?.kind === "STOP_POINT") index += 1;
    }
    const unit = siblings[index];
    if (unit === null || unit === undefined || !sameUnit(unit, member)) return null;
  }
  const leading = span.leadingStopPointIds ?? [];
  const trailing = span.trailingStopPointIds ?? [];
  const matches = (ids: readonly string[], from: number) =>
    ids.every((id, offset) => {
      const unit = siblings[from + offset];
      return unit !== null && unit !== undefined && unit.kind === "STOP_POINT" && unit.id === id;
    });
  if (!matches(leading, at - leading.length) || !matches(trailing, index + 1)) return null;
  return { start: at - leading.length, end: index + trailing.length };
}

/** Unités d'un périmètre valide, dans l'ordre d'affichage (`[]` s'il ne l'est pas) : cadre continu, traits. */
export function envelopeSpanUnits(
  draft: SessionDraft,
  container: "CIRCUIT" | "CYCLE",
  span: EnvelopeSpan,
  others: readonly EnvelopeSpan[] = [],
): readonly EnvelopeUnit[] {
  const reach = envelopeSpanReach(draft, container, span, others);
  return reach === null ? [] : reach.run.slice(reach.start, reach.end + 1);
}

/** Périmètre formé des unités `units` (au moins un contenu) : contenus, Points de tête et de fin. */
function spanOfUnits(units: readonly EnvelopeUnit[]): EnvelopeSpan {
  const firstContent = units.findIndex(isContent);
  let lastContent = units.length - 1;
  while (lastContent >= 0 && !isContent(units[lastContent]!)) lastContent -= 1;
  const leading = units.slice(0, firstContent).map((unit) => unit.id);
  const trailing = units.slice(lastContent + 1).map((unit) => unit.id);
  return {
    members: units.filter(isContent),
    ...(leading.length > 0 ? { leadingStopPointIds: leading } : {}),
    ...(trailing.length > 0 ? { trailingStopPointIds: trailing } : {}),
  };
}

/**
 * Étendue atteignable du périmètre `span` (B.4b) : la suite contiguë, chez ses frères, des contenus
 * éligibles (`envelopeCandidates`, règles d'imbrication D-451 : pour un Circuit, des Exercices ; pour
 * un Cycle, des Exercices et des Circuits du niveau Séance) qui n'appartiennent à aucun autre
 * périmètre désigné (`others`). `null` si le périmètre n'est pas valide (vide, non contigu,
 * inéligible). [B.4b : « Une Séance portant des Points d'arrêt ne s'étend pas au-delà du périmètre
 * (leur suivi relève de B.6, comme les déplacements B.3 / B.4) » — retiré le 31/10/2026 par B.6.]
 */
export function envelopeSpanReach(
  draft: SessionDraft,
  container: "CIRCUIT" | "CYCLE",
  span: EnvelopeSpan,
  others: readonly EnvelopeSpan[] = [],
): EnvelopeSpanReach | null {
  const first = span.members[0];
  if (first === undefined) {
    return null;
  }
  const layout = currentLayout(draft, () => "candidate");
  const siblings = siblingsOf(layout, first);
  if (siblings === null) {
    return null;
  }
  const candidates = envelopeCandidates(draft, container);
  const rest = others.filter((other) => other !== span);
  const taken = rest.flatMap((other) => other.members);
  const takenPoints = new Set(rest.flatMap((other) => [...(other.leadingStopPointIds ?? []), ...(other.trailingStopPointIds ?? [])]));
  // Recette n° 2 du 31/10 : un Point d'arrêt du parent est libre s'il n'est au bord d'aucun autre périmètre.
  const free = (item: EnvelopeUnit | null): item is EnvelopeUnit =>
    item !== null &&
    (item.kind === "STOP_POINT"
      ? !takenPoints.has(item.id)
      : candidates.some((candidate) => sameTarget(candidate, item)) && !taken.some((other) => sameTarget(other, item)));
  const bounds = spanUnitsIn(siblings, span);
  if (bounds === null || !siblings.slice(bounds.start, bounds.end + 1).every(free)) {
    return null;
  }
  // [B.4b : « Une Séance portant des Points d'arrêt ne s'étend pas au-delà du périmètre » — retiré le
  // 31/10/2026 par B.6 : les Points situés entre les contenus réunis entrent dans le conteneur.]
  let low = bounds.start;
  while (low > 0 && free(siblings[low - 1] ?? null)) low -= 1;
  let high = bounds.end;
  while (high < siblings.length - 1 && free(siblings[high + 1] ?? null)) high += 1;
  const run = siblings.slice(low, high + 1).filter((item): item is EnvelopeUnit => item !== null);
  return { run, start: bounds.start - low, end: bounds.end - low };
}

/**
 * Déplace le bord `edge` du périmètre de `delta` contenus (B.4b) : vers le haut (négatif) ou le bas
 * (positif) ; un bord haut qui monte et un bord bas qui descend étendent, l'inverse réduit. Borné à
 * l'étendue atteignable (`envelopeSpanReach`) et à un contenu au moins. Même référence si rien ne change.
 */
export function adjustEnvelopeSpan(
  draft: SessionDraft,
  container: "CIRCUIT" | "CYCLE",
  span: EnvelopeSpan,
  edge: EnvelopeEdge,
  delta: number,
  others: readonly EnvelopeSpan[] = [],
): EnvelopeSpan {
  const reach = envelopeSpanReach(draft, container, span, others);
  if (reach === null || !Number.isFinite(delta)) {
    return span;
  }
  const step = Math.trunc(delta);
  // Recette n° 2 du 31/10 : le pas est une unité (contenu ou Point d'arrêt) ; le périmètre garde au
  // moins un contenu (« La création effective exige au moins un membre », COMP §5).
  let lastContent = reach.end;
  while (lastContent > reach.start && !isContent(reach.run[lastContent]!)) lastContent -= 1;
  let firstContent = reach.start;
  while (firstContent < reach.end && !isContent(reach.run[firstContent]!)) firstContent += 1;
  const start = edge === "TOP" ? Math.max(0, Math.min(reach.start + step, lastContent)) : reach.start;
  const end = edge === "BOTTOM" ? Math.min(reach.run.length - 1, Math.max(reach.end + step, firstContent)) : reach.end;
  return start === reach.start && end === reach.end ? span : spanOfUnits(reach.run.slice(start, end + 1));
}

/**
 * Sélection multiple (B.4b) : toucher un contenu éligible libre ajoute un périmètre à un seul contenu ;
 * toucher un contenu d'un périmètre désigné retire ce périmètre. Contenu inéligible : inchangé.
 */
export function toggleEnvelopeDesignation(
  draft: SessionDraft,
  container: "CIRCUIT" | "CYCLE",
  spans: readonly EnvelopeSpan[],
  target: EnvelopeTarget,
): readonly EnvelopeSpan[] {
  const holder = spans.find((span) => span.members.some((member) => sameTarget(member, target)));
  if (holder !== undefined) {
    return spans.filter((span) => span !== holder);
  }
  const added: EnvelopeSpan = { members: [target] };
  return envelopeSpanReach(draft, container, added, spans) === null ? spans : [...spans, added];
}

/**
 * Pose (B.4b) un conteneur par périmètre désigné : « Un Circuit par Exercice » (Hermann, 31/10/2026 ;
 * chaque périmètre devient un Circuit dont ses Exercices sont les membres) ; de même un Cycle par
 * périmètre (lecture par analogie, à confirmer). Circuit : compte 1, séries groupées ; Cycle :
 * répétition 1 ; jamais vide ; règles d'imbrication D-451 respectées par l'éligibilité. Brouillon
 * inchangé si un périmètre est invalide ou chevauche un autre. [B.4b : « ou si le résultat ferait
 * sortir de l'ancien modèle une Séance portant des Points d'arrêt (B.6) ; un périmètre de plusieurs
 * contenus n'est pas posé dans une Séance à Points d'arrêt » — retiré le 31/10/2026 par B.6.] PRE-9 B.6
 * (ARB-06 : un Point entre dans le conteneur « selon les règles applicables à sa position de
 * destination ») : les Points situés entre les contenus d'un périmètre entrent dans le nouveau
 * conteneur à leur place ; ceux d'avant et d'après restent autour (`stopPointsAfterGrouping`). Un
 * conteneur posé est de compte 1 : la séquence fonctionnelle, donc la validité des Points, est inchangée.
 */
export function wrapSpansInContainers(
  draft: SessionDraft,
  spans: readonly EnvelopeSpan[],
  container: "CIRCUIT" | "CYCLE",
  newContainerId: () => string,
): SessionDraft {
  if (draft.structure === undefined && spans.length > 0) {
    // Brouillon de l'ancien modèle jamais enregistré : son Circuit n'a pas d'identifiant stable. Sa
    // disposition lui est d'abord donnée ; un Circuit désigné est celui qu'elle porte (au plus un).
    const seeded = withLayout(draft, currentLayout(draft, newContainerId));
    const legacyCircuit = seeded.structure === undefined ? undefined : structureCircuits(seeded.structure)[0];
    const remapped = spans.map((span): EnvelopeSpan => ({
      ...span,
      members: span.members.map((member) => (member.kind === "CIRCUIT" && legacyCircuit !== undefined ? { kind: "CIRCUIT" as const, id: legacyCircuit.id } : member)),
    }));
    const next = wrapSpansInContainers(seeded, remapped, container, newContainerId);
    return next === seeded ? draft : next;
  }
  if (spans.length === 0 || spans.some((span) => envelopeSpanReach(draft, container, span, spans) === null)) {
    return draft;
  }
  const layout = currentLayout(draft, newContainerId);
  const spanStartingAt = (node: StructureElement<string> | StructureCycleMember<string>) => {
    const content = nodeTarget(node);
    return content === null ? undefined : spans.find((span) => sameTarget(span.members[0]!, content));
  };
  /** B.6 : regroupements réalisés (parent, premier rang, nombre de contenus, nouveau conteneur), pour les Points. */
  const groupings: {
    readonly parent: StopPointContainer;
    readonly start: number;
    readonly count: number;
    readonly into: StopPointContainer;
    readonly boundary: StopPointGroupingBoundary;
  }[] = [];
  const containerOfNode = (node: StructureElement<string> | StructureCycleMember<string>): StopPointContainer =>
    node.kind === "CIRCUIT" ? { kind: "CIRCUIT", id: node.circuit.id } : node.kind === "CYCLE" ? { kind: "CYCLE", id: node.cycle.id } : { kind: "SESSION" };
  /** Regroupe, dans une suite de frères, chaque périmètre en un nœud produit par `make`. */
  const group = <N extends StructureElement<string> | StructureCycleMember<string>>(
    nodes: readonly N[],
    make: (members: readonly N[]) => N,
    parent: StopPointContainer,
  ): N[] => {
    const result: N[] = [];
    for (let index = 0; index < nodes.length; index += 1) {
      const span = spanStartingAt(nodes[index]!);
      if (span === undefined) {
        result.push(nodes[index]!);
        continue;
      }
      const made = make(nodes.slice(index, index + span.members.length));
      groupings.push({
        parent,
        start: index,
        count: span.members.length,
        into: containerOfNode(made),
        // Recette n° 2 du 31/10 : Points du bord désignés avec le périmètre — ils entrent dans le conteneur.
        boundary: { leading: new Set(span.leadingStopPointIds ?? []), trailing: new Set(span.trailingStopPointIds ?? []) },
      });
      result.push(made);
      index += span.members.length - 1;
    }
    return result;
  };
  const circuitOf = (members: readonly (StructureElement<string> | StructureCycleMember<string>)[]): StructureCircuit<string> => {
    // D-631 : une carte de format admise entre comme objet Format (ancre + carte) ou, circuit standard à un mouvement, comme exercice.
    const parts = members.map((member): Pick<StructureCircuit<string>, "exercises" | "formats"> => {
      if (member.kind === "EXERCISE") return { exercises: [member.exercise] };
      if (member.kind !== "CIRCUIT") return { exercises: [] };
      const entry = nestedFormatEntry(draft, member.circuit);
      return entry === null ? { exercises: [] } : cardMembers(entry, member.circuit);
    });
    const formats = parts.flatMap((part) => part.formats ?? []);
    return {
      id: newContainerId(),
      repeatCount: 1,
      nature: DEFAULT_CIRCUIT_NATURE,
      exercises: parts.flatMap((part) => part.exercises),
      ...(formats.length > 0 ? { formats } : {}),
    };
  };
  const session: StopPointContainer = { kind: "SESSION" };
  const elements =
    container === "CIRCUIT"
      ? group(layout.elements, (members): StructureElement<string> => ({ kind: "CIRCUIT", circuit: circuitOf(members) }), session).map(
          (element): StructureElement<string> =>
            element.kind === "CYCLE"
              ? {
                  kind: "CYCLE",
                  cycle: {
                    ...element.cycle,
                    members: group(
                      element.cycle.members,
                      (members): StructureCycleMember<string> => ({ kind: "CIRCUIT", circuit: circuitOf(members) }),
                      { kind: "CYCLE", id: element.cycle.id },
                    ),
                  },
                }
              : element,
        )
      : group(layout.elements, (members): StructureElement<string> => ({
          kind: "CYCLE",
          cycle: {
            id: newContainerId(),
            repeatCount: CYCLE_REPEAT_COUNT_MIN,
            members: members.flatMap((member): StructureCycleMember<string>[] =>
              member.kind === "EXERCISE" ? [{ kind: "EXERCISE", exercise: member.exercise }] : member.kind === "CIRCUIT" ? [member] : [],
            ),
          },
        }), session);
  // Du dernier regroupement au premier : les rangs des précédents restent ceux d'origine.
  const stopPoints = [...groupings]
    .reverse()
    .reduce((points, grouping) => stopPointsAfterGrouping(points, grouping.parent, grouping.start, grouping.count, grouping.into, grouping.boundary), layout.stopPoints);
  return withLayout(draft, { elements, stopPoints });
}

/**
 * ARB-07 : un nouvel Exercice est inséré après le dernier Exercice entré, dans son conteneur ; sans
 * repère (ou repère absent), à la fin du niveau principal. Disposition générale seulement : dans
 * l'ancien modèle, l'insertion existante s'applique.
 *
 * PRE-9 B.6 (D-441 ; « comme actuellement », ARB-07) : comme l'insertion de l'ancien modèle
 * (`appendActivityAfterLastDisplayed`, Points inchangés), le nouvel Exercice prend place après le
 * repère ET après le Point qui le suit éventuellement ; les Points suivants restent à leur place.
 *
 * Recette iPhone du 04/11/2026 (constat général a) : le repère peut aussi être un Circuit
 * (`{ kind: "CIRCUIT", id }`) — l'Exercice est alors placé juste après ce Circuit, dans le conteneur du
 * Circuit, hors de lui (Circuit issu d'un format : `insertIntoRichLayout`).
 */
export function insertExerciseInLayout(
  draft: SessionDraft,
  exercise: SessionDraftExercise,
  after: string | { readonly kind: "CIRCUIT"; readonly id: string } | null,
): SessionDraft {
  const layout = draft.structure;
  if (layout === undefined || isEditedAsLegacy(layout)) {
    return { ...draft, exercises: [...draft.exercises, exercise] };
  }
  const anchor = after === null ? null : layoutItemLocation(layout, typeof after === "string" ? { kind: "EXERCISE", id: after } : after);
  const container: LayoutContainerRef = anchor?.container ?? { kind: "SESSION" };
  const index = anchor === null ? layout.elements.length : anchor.index + 1;
  const attached = attach({ elements: layout.elements, stopPoints: [] }, { kind: "EXERCISE", id: exercise.id }, { container, index });
  const elements = attached === null || attached === "NESTING" ? [...layout.elements, { kind: "EXERCISE" as const, exercise: exercise.id }] : attached.elements;
  return {
    ...draft,
    exercises: [...draft.exercises, exercise],
    structure: { elements, stopPoints: stopPointsAfterInsertion(layout.stopPoints, container, index + 1) },
  };
}

// ---------------------------------------------------------------------------
// PRE-9 (B.3) — entrée et sortie d'un Circuit de la disposition générale
// ---------------------------------------------------------------------------

/** Circuit de la disposition qui contient l'Exercice `exerciseId` (Cycles compris), s'il existe. */
export function circuitOfExercise(layout: Pick<Layout, "elements"> | undefined, exerciseId: string): StructureCircuit<string> | undefined {
  if (layout === undefined) return undefined;
  // D-631 (étape 4) : le Circuit d'un mouvement d'une carte de format posée dans un Circuit est cette carte (cherchée en premier).
  const circuits = structureCircuits(layout);
  const cards = withNestedFormatCircuits(circuits).slice(circuits.length);
  return [...cards, ...circuits].find((circuit) => circuit.exercises.includes(exerciseId));
}

/** Réglage de l'appartenance aux Circuits après une opération de Composition (voir `settleLayoutCircuitMembership`). */
export type LayoutCircuitMembershipSettlement = {
  /** Occurrences après adaptation ; `next.exercises` lui-même si aucune n'est adaptée. */
  readonly exercises: readonly SessionDraftExercise[];
  /** Pertes des Exercices entrants, sur leur état avant adaptation ; vide = aucune confirmation. */
  readonly losses: readonly CircuitLoss[];
  /** N du Circuit alterné de la première perte (texte du dialogue) ; 0 sans perte. */
  readonly targetCount: number;
  /** Exercices formatés entrés dans un Circuit qui ne les admet pas sans altération : opération à refuser. */
  readonly refusedExerciseIds: readonly string[];
  /** Réserve du brouillon, présente (éventuellement `undefined`) si une sortie l'a modifiée. */
  readonly reservePatch: Pick<SessionDraft, "circuitSeriesReserve"> | Record<string, never>;
  /*
   * [PRE-9 C.4 (référence Formats §13) : `pendingExits` — Exercices sortis d'un Circuit porteur, dont la destination dépendait du
   * choix « Conserver le format » ou « Adopter un format libre ». Retiré le 02/12/2026 (D-622) : plus de choix de sortie.]
   */
};

/**
 * PRE-9 (B.3, COMP §6, ch10 « Ajout et sortie du circuit », D-07, D-09, §2.4) — même règle que
 * `settleCircuitMembership` (ancien modèle), appliquée à chaque Circuit d'une disposition générale :
 * compare l'appartenance de chaque Exercice avant (`previous.structure`) et après (`next.structure`).
 * - Un Exercice qui ENTRE dans un Circuit alterné (nouveau, ou venu d'ailleurs, y compris d'un autre
 *   Circuit) est adapté au N de ce Circuit (`adaptExercise`, sans réserve : une troncature confirmée
 *   est définitive) ; ses pertes sont rendues pour confirmation AVANT toute écriture. Dans un Circuit
 *   groupé, il est inchangé (D-08 : séries intrinsèques non modifiées).
 * - Un Exercice qui QUITTE son Circuit (ou est retiré) perd son entrée de réserve ; son nombre actif et
 *   ses paramètres sont conservés, sans message.
 * - Un Exercice formaté qui entre dans un Circuit ne l'admettant pas sans altération
 *   (`formattedMemberFits`) est signalé dans `refusedExerciseIds` : l'appelant refuse l'opération.
 * Fonction pure : rien n'est écrit ; l'appelant applique `exercises` et `reservePatch` avec la
 * structure produite par son opération.
 */
/** D-604 : Circuit d'un format à départ rapide (Tabata, 30/30, Renforcement, Progression, À l'échec, Superset) — sans format porteur. */
function isQuickStartCircuit(circuit: { readonly format?: ElementFormat | null; readonly originModel?: string | null } | undefined): boolean {
  return (
    circuit !== undefined &&
    (circuit.format ?? null) === null &&
    circuit.originModel !== undefined &&
    circuit.originModel !== null &&
    (PRECONFIGURATION_KEYS as readonly string[]).includes(circuit.originModel)
  );
}

export function settleLayoutCircuitMembership(
  previous: Pick<SessionDraft, "exercises" | "structure" | "circuitSeriesReserve">,
  next: Pick<SessionDraft, "exercises" | "structure">,
): LayoutCircuitMembershipSettlement {
  const previousIds = new Set(previous.exercises.map((exercise) => exercise.id));
  const previousCircuitId = (id: string) => (previousIds.has(id) ? circuitOfExercise(previous.structure, id)?.id : undefined);
  const previousCircuit = (id: string) => (previousIds.has(id) ? circuitOfExercise(previous.structure, id) : undefined);
  const nextIds = new Set(next.exercises.map((exercise) => exercise.id));

  let reserve = previous.circuitSeriesReserve;
  let reserveChanged = false;
  for (const exercise of previous.exercises) {
    const before = previousCircuitId(exercise.id);
    if (before === undefined || reserve?.[exercise.id] === undefined) {
      continue;
    }
    const after = nextIds.has(exercise.id) ? circuitOfExercise(next.structure, exercise.id)?.id : undefined;
    if (after !== before) {
      const { [exercise.id]: _removed, ...rest } = reserve;
      reserve = rest;
      reserveChanged = true;
    }
  }

  const losses: CircuitLoss[] = [];
  const refusedExerciseIds: string[] = [];
  let targetCount = 0;
  let changed = false;
  const settleEntry = (exercise: SessionDraftExercise): SessionDraftExercise => {
    const circuit = circuitOfExercise(next.structure, exercise.id);
    if (circuit === undefined || exercise.type !== "EXERCISE" || previousCircuitId(exercise.id) === circuit.id) {
      return exercise;
    }
    // PRE-9 C.4 (référence Formats §6) : entrée dans un Circuit porteur — paramètres compatibles repris,
    // le reste à compléter, sans conversion ni confirmation de perte.
    if ((circuit.format ?? null) !== null) {
      // D-622 (1) (Hermann, 01/12/2026 ; réponse du 02/12/2026, 1) : paramètres du format, valeurs propres compatibles reprises, le reste
      // à compléter ; rien n'est masqué ni marqué « à vérifier ». [D-604 (25/11/2026) : un exercice libre entré dans le format garde ses
      // valeurs libres, masquées (`withFreeValues`) — remplacé le 02/12/2026 pour le Circuit porteur.]
      const entered = enterCarrier(exercise, circuit);
      changed ||= entered !== exercise;
      return entered;
    }
    // D-631 : un exercice formaté (format) n'entre pas dans un circuit alterné de l'utilisateur.
    if ((alternatedCircuitRefusesFormats(circuit, circuit.nature) && (exercise.format ?? null) !== null) || !formattedMemberFits(exercise, circuit.nature, circuit.repeatCount)) {
      refusedExerciseIds.push(exercise.id);
      return exercise;
    }
    // D-604 (25/11/2026) : entrée dans un départ rapide — mêmes valeurs libres conservées et masquées.
    if (isQuickStartCircuit(circuit)) {
      const kept = withFreeValues(exercise);
      changed ||= kept !== exercise;
      exercise = kept;
    }
    if (circuit.nature !== "SERIES") {
      return exercise;
    }
    const lost = lostSeriesCount(exercise, circuit.repeatCount);
    if (lost > 0) {
      if (losses.length === 0) {
        targetCount = circuit.repeatCount;
      }
      losses.push({ occurrenceId: exercise.id, lostSeriesCount: lost });
    }
    // Décisions de Hermann du 07/11/2026 (EMOM) (tableau B, cas 3 ; point 17) : EMOM simple en alternance — Récupération à 0 s (elle décalerait le top
    // de la minute suivante), séries ajoutées à renseigner ; confirmation de perte seulement s'il a plus de séries que de tours (`adaptExercise`).
    const adapted = adaptEnteringExercise(exercise, circuit.repeatCount);
    changed ||= adapted !== exercise;
    return adapted;
  };
  const exercises = next.exercises.map((exercise) => {
    // D-622 (2) (Hermann, 01/12/2026 ; réponses du 02/12/2026, 3 et 4) : sortie d'un Circuit porteur vers un autre emplacement qu'un
    // Circuit porteur — exercice libre avec tous ses paramètres (`leaveFormat`), sans choix ni message, pour tous les formats ; buy-in
    // et buy-out de même. Vers un autre Circuit porteur : seule la règle d'entrée de celui-ci. Le dernier exercice sorti laisse le
    // format vide, retiré par l'opération (`pruneEmpty`), comme un Circuit. [PRE-9 C.4 (§13) : buy-in / buy-out libres d'office ;
    // sinon choix « Conserver le format » (par défaut) / « Adopter un format libre » — remplacé le 02/12/2026.]
    const before = previousCircuit(exercise.id);
    const after = circuitOfExercise(next.structure, exercise.id);
    if (before !== undefined && (before.format ?? null) !== null && after?.id !== before.id && (after?.format ?? null) === null && exercise.type === "EXERCISE") {
      changed = true;
      return settleEntry(leaveFormat(exercise));
    }
    // D-604 (Hermann, 25/11/2026 ; Formats § 9.7) : sortie d'un départ rapide — champs et valeurs d'un exercice libre (valeurs libres
    // conservées à l'entrée, sinon valeurs par défaut), rien n'est repris du bloc d'origine.
    if (isQuickStartCircuit(before) && after?.id !== before!.id && exercise.type === "EXERCISE" && (exercise.format ?? null) === null) {
      changed = true;
      return settleEntry(freeExerciseOf(exercise));
    }
    // Décisions de Hermann du 07/11/2026 (EMOM), point 18 : sortie d'un Circuit standard (À la suite, En alternance) — l'EMOM simple reste EMOM, sans choix ;
    // Récupération à 0 s (séries modifiables et Intervalle propre conservés).
    if (before !== undefined && (before.format ?? null) === null && after?.id !== before.id && exercise.format?.key === "EMOM" && (exercise.postActivityRecoverySeconds ?? 0) !== 0) {
      changed = true;
      return settleEntry({ ...exercise, postActivityRecoverySeconds: 0 });
    }
    return settleEntry(exercise);
  });

  return {
    exercises: changed ? exercises : next.exercises,
    losses,
    targetCount,
    refusedExerciseIds,
    reservePatch: reserveChanged
      ? { circuitSeriesReserve: reserve === undefined || Object.keys(reserve).length === 0 ? undefined : reserve }
      : {},
  };
}

/** Issue d'un déplacement d'Exercice vers un Circuit (`moveExerciseToCircuit`). */
export type LayoutMoveOutcome =
  | { readonly status: "APPLIED"; readonly draft: SessionDraft; readonly removedStopPointIds: readonly string[] }
  /** Des valeurs seraient perdues (D-09) : `draft` est à écrire après « Confirmer » ; « Annuler » garde l'entrée. */
  | {
      readonly status: "CONFIRMATION_REQUIRED";
      readonly losses: readonly CircuitLoss[];
      readonly targetCount: number;
      readonly draft: SessionDraft;
      readonly removedStopPointIds: readonly string[];
    }
  /** PRE-9 B.6 (D-442, ARB-02b) : choix de début ou de fin de répétition ; chaque résolution est l'issue complète. */
  | {
      readonly status: "CHOICE_REQUIRED";
      readonly conflict: LayoutRepetitionConflictInfo;
      readonly resolutions: Readonly<Record<TourBoundaryChoice, Extract<LayoutMoveOutcome, { status: "APPLIED" | "CONFIRMATION_REQUIRED" }>>>;
    }
  /** [B.3 : refus `STOP_POINTS` — retiré le 31/10/2026 par B.6.] */
  /** Recette du 08/11/2026 au soir : `MEMBER_LIMIT` — le Circuit (Superset) a déjà ses deux membres. */
  | { readonly status: "REFUSED"; readonly reason: "NOT_FOUND" | "FORMAT_INCOMPATIBLE" | "MEMBER_LIMIT" | "MEMBER_MINIMUM" };

/**
 * PRE-9 (B.3, COMP §6 : « Le déplacement d'un exercice vers un circuit alterné respecte le N commun
 * […] confirmation en cas de perte, Annuler conserve emplacement et données d'origine, Confirmer
 * réalise déplacement et adaptation ensemble. Sans perte, les règles existantes d'adaptation
 * s'appliquent. La disparition du conteneur source vidé appartient à l'application effective du
 * déplacement » ; ch10 « Ajout et sortie du circuit » ; D-07, D-09, §2.4) — opération de domaine du
 * déplacement d'un Exercice, depuis n'importe quel niveau (Séance, Cycle, autre Circuit), au rang
 * `index` (borné) du Circuit `circuitId`. Le geste (glisser-déposer) appartient à B.4.
 *
 * Rien n'est muté : l'issue porte le brouillon à écrire (`APPLIED`, ou `CONFIRMATION_REQUIRED`, à
 * écrire seulement après « Confirmer »). Dans le même Circuit : réordonnancement simple, sans
 * adaptation. Refus sans altération : Exercice ou Circuit inconnu ; Exercice formaté que le Circuit
 * n'admet pas sans altération (D-05, matrice §2.2 ; adaptation de ses réglages : C.4). [B.3 : « Séance
 * portant des Points d'arrêt (leur suivi lors d'un déplacement relève de B.4 / B.6) » — remplacé le
 * 31/10/2026 par B.6 :] les Points restent à leur place dans la séquence et la règle tolérante de D-442
 * s'applique (`removedStopPointIds`, choix de répétition `CHOICE_REQUIRED`), comme pour `moveLayoutItem`.
 */
export function moveExerciseToCircuit(
  draft: SessionDraft,
  exerciseId: string,
  circuitId: string,
  index: number,
  newContainerId: () => string,
): LayoutMoveOutcome {
  const layout = currentLayout(draft, newContainerId);
  const exercise = draft.exercises.find((item) => item.id === exerciseId);
  const target = structureCircuits(layout).find((circuit) => circuit.id === circuitId);
  const detached = detach(layout, { kind: "EXERCISE", id: exerciseId });
  if (exercise === undefined || target === undefined || detached === null) {
    return { status: "REFUSED", reason: "NOT_FOUND" };
  }
  // Recette du 08/11/2026 au soir (Superset limité) : pas de troisième membre dans un Superset.
  if (entryExceedsMemberLimit(layout, exerciseId, circuitId)) {
    return { status: "REFUSED", reason: "MEMBER_LIMIT" };
  }
  // Réponse de Hermann du 08/11/2026 (« dans la composition on limite à deux exercices aussi ») : un membre d'un
  // Superset à deux ne le quitte pas pour un autre Circuit.
  if (circuitOfExercise(layout, exerciseId)?.id !== circuitId && exitBreaksMemberMinimum(layout, exerciseId)) {
    return { status: "REFUSED", reason: "MEMBER_MINIMUM" };
  }
  const attached = attach(detached.layout, detached.node, { container: { kind: "CIRCUIT", id: circuitId }, index });
  if (attached === null || attached === "NESTING") {
    return { status: "REFUSED", reason: "NOT_FOUND" };
  }
  // COMP §1 : un conteneur disparaît lorsque son dernier membre en sort.
  const moved = pruneEmpty(attached).layout;
  const settlement = settleLayoutCircuitMembership({ ...draft, structure: layout }, { exercises: draft.exercises, structure: moved });
  if (settlement.refusedExerciseIds.length > 0) {
    return { status: "REFUSED", reason: "FORMAT_INCOMPATIBLE" };
  }
  const finish = (result: Layout, removedStopPointIds: readonly string[]): Extract<LayoutMoveOutcome, { status: "APPLIED" | "CONFIRMATION_REQUIRED" }> => {
    const next = withLayout({ ...draft, exercises: settlement.exercises, ...settlement.reservePatch }, result);
    return settlement.losses.length > 0
      ? { status: "CONFIRMATION_REQUIRED", losses: settlement.losses, targetCount: settlement.targetCount, draft: next, removedStopPointIds }
      : { status: "APPLIED", draft: next, removedStopPointIds };
  };
  return withSettledStopPoints(draft, layout, moved, finish);
}
