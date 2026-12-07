/**
 * Lot « Format objet », étape 3 (moteur, 02/12/2026) — développement du plan d'une structure à Formats conteneurs (instantané v2,
 * `formatObject.ts`), pour D-618 à D-626 (registre ch. 07) et les réponses Q1 à Q8 de Hermann (plan
 * `.github/orchestration/reports/2026-12-02_FORMAT-OBJET-PLAN.md`).
 *
 * Même développement que `expandStructure` (D.1), dont il réutilise les fonctions telles quelles (`createExpander`) : un Format est
 * joué, à chacun de ses passages, comme la forme qu'il abaisse (`lowerFormat` : exercice formaté autonome, ou circuit porteur de
 * même identité). Ce qui change, seulement pour la structure à Formats (l'instantané v1 garde l'ancien chemin, Q6) :
 *
 * - **Format dans un circuit groupé** (D-620) : joué en entier à chaque passage du circuit ; un Format issu d'un circuit (plusieurs
 *   mouvements, nom ou modèle d'origine) est développé sous `…/passage:<circuit>#<tour>/…` et ses étapes portent le passage
 *   (`PlanContext.pass`) : une portée par passage, un résultat par passage (D-619). For time : l'échelle repart du début ; Death by :
 *   rejoue depuis son départ, son échec ne termine que ce Format (D-619) ; AMRAP : une Durée par passage, compteurs du passage
 *   (tour du circuit, comme les anciens blocs).
 * - **Buy-in et buy-out** (D-626 (1)) : le rôle Buy-in n'est joué qu'au premier passage du Format, le rôle Buy-out qu'au dernier,
 *   quel que soit le contenant (circuit groupé, cycle) ; ils restent dans le Format et consomment son chrono.
 * - **Récupération du circuit** (Q8, D-625 (5), D-624 (4)) : entre deux passes, la récupération du circuit (`recoverySeconds`)
 *   remplace la récupération qui suit le dernier membre ; après la dernière passe, celle du dernier exercice est jouée comme avant.
 *   Pour un dernier membre exercice, la Récupération garde sa place (substitution de la dernière Pause, D-248) ; pour un dernier
 *   membre Format, la récupération du circuit est une étape du circuit, hors du Format. Une passe où le dernier membre ne joue pas
 *   (circuit alterné, séries de nombres différents) garde son déroulé.
 *
 * Fonction pure, sans React ni SQLite.
 */

import type { ComposedCircuit, ComposedCircuitMember, ComposedStructure, StructureFormat, StructureModelFormat } from "./formatObject";
import { isExerciseBornFormat, lowerFormat, type ConvertibleExercise } from "./formatObjectConversion";
import { circuitRoleOf } from "./formats";
import {
  createExpander,
  finishExpansion,
  progressiveInCircuitQuestion,
  type PlanCircuitContext,
  type PlanContext,
  type PlanCycleContext,
  type PlanExercise,
  type PlanStep,
} from "./planExpansion";
import type { SessionStructure, StructureCircuit, StructureCycleMember, StructureElement, StructureStopPointLocation } from "./structure";

export type ComposedExpansionInput<E extends PlanExercise & ConvertibleExercise> = {
  readonly structure: ComposedStructure<E, StructureStopPointLocation & { readonly id: string }>;
  readonly initialCountdownSeconds?: number;
  readonly finalPhaseSeconds?: number;
};

/** Premier et dernier passage d'un Format dans la Séance (D-626 (1)). */
type Passage = { readonly first: boolean; readonly last: boolean };

/** Circuit groupé (ou alterné) englobant le passage d'un Format. */
type Outer = { readonly context: PlanCircuitContext; readonly alternated: boolean };

const ONCE: Passage = { first: true, last: true };

function seriesCount(exercise: PlanExercise): number {
  const series = exercise.executionParameters.series;
  if (exercise.type === "RECOVERY" || exercise.executionParameters.mode === null) return 1;
  return series.kind === "UNIFORM" ? series.count : series.rows.length;
}

/** Circuit porteur d'un passage : buy-in au premier passage seulement, buy-out au dernier seulement (D-626 (1)). */
function passageCarrier<E extends PlanExercise>(carrier: StructureCircuit<E>, passage: Passage): StructureCircuit<E> {
  const exercises = carrier.exercises.filter((exercise, index) => {
    const role = circuitRoleOf(exercise.format, index);
    return (role !== "BUY_IN" || passage.first) && (role !== "BUY_OUT" || passage.last);
  });
  return exercises.length === carrier.exercises.length ? carrier : { ...carrier, exercises };
}

/** Développement de la structure à Formats (voir l'en-tête). Ne modifie rien. */
export function expandComposedStructure<E extends PlanExercise & ConvertibleExercise>(input: ComposedExpansionInput<E>): readonly PlanStep[] {
  const expander = createExpander<E>(input.structure.stopPoints);
  const { steps, separators, pointsAt, occurrence, progressive, directExercise, progressiveFormat, circuit, blockRecovery } = expander;

  /** Remplace l'étape `at` (les séparatrices de Points suivent leur étape). */
  const replaceAt = (at: number, next: PlanStep) => {
    const previous = steps[at]!;
    if (separators.has(previous)) {
      separators.delete(previous);
      separators.add(next);
    }
    steps[at] = next;
  };

  /** Membre exercice d'un circuit, au tour `outer` : comme avant (membre libre, ou exercice formaté rattaché à lui-même). */
  const circuitExercise = (exercise: E, prefix: string, cycle: PlanCycleContext | null, outer: Outer) => {
    const context: PlanContext = { cycle, circuit: outer.context, formattedElementId: (exercise.format ?? null) === null ? null : exercise.id };
    const open = progressiveFormat(exercise);
    if (open !== null) progressive(exercise.id, open, prefix, context, progressiveInCircuitQuestion(open, outer.alternated));
    else occurrence(exercise, outer.alternated ? outer.context.tour : null, prefix, context);
  };

  /** Un passage d'un Format, comme sa forme abaissée ; `outer` : passage du circuit englobant (préfixe déjà posé). */
  const formatPass = (format: StructureFormat<E>, prefix: string, cycle: PlanCycleContext | null, passage: Passage, outer: Outer | null) => {
    const lowered = lowerFormat(format);
    if (lowered.kind === "EXERCISE") {
      // Format à un mouvement : exactement l'exercice formaté autonome d'avant (dans un circuit : membre rejoué à chaque tour).
      const exercise = lowered.exercise;
      if (outer === null) {
        directExercise(exercise, prefix, cycle);
        return;
      }
      circuitExercise(exercise, prefix, cycle, outer);
      return;
    }
    if (lowered.kind !== "CIRCUIT") return;
    const start = steps.length;
    circuit(passageCarrier(lowered.circuit, passage), prefix, cycle);
    const pass = outer === null ? undefined : `${outer.context.id}#${outer.context.tour}`;
    for (let at = start; at < steps.length; at += 1) {
      const step = steps[at]!;
      if (step.kind === "COUNTDOWN" || step.kind === "FINAL_PHASE") continue;
      const context: PlanContext = pass === undefined ? step.context : { ...step.context, pass };
      if (step.kind === "PROGRESSIVE_SEGMENT" && step.format.key === "AMRAP") {
        // AMRAP joué une fois par passage (D-619) : compteurs du passage du circuit (comme les anciens blocs) ; buy-in au premier.
        replaceAt(at, { ...step, playBuyIn: passage.first, ...(outer !== null ? { block: outer.context.tour, context: { ...context, circuit: outer.context } } : { context }) });
      } else if (pass !== undefined) {
        replaceAt(at, { ...step, context });
      }
    }
  };

  /**
   * D-631 (après-midi du 04/12/2026) : format d'un modèle (Tabata, Superset, Renforcement…) posé dans un circuit groupé — joué en entier
   * à chaque tour du circuit (sa carte, mode et séries internes), comme un Format issu d'une carte ; étapes rattachées au passage.
   */
  const modelPass = (model: StructureModelFormat<E>, prefix: string, cycle: PlanCycleContext | null, outer: Outer) => {
    // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : jouée après la carte entière, à chaque passage.
    const card: StructureCircuit<E> = {
      id: model.id,
      repeatCount: model.repeatCount,
      nature: model.nature,
      originModel: model.originModel,
      exercises: model.members,
      ...(typeof model.blockRecoverySeconds === "number" ? { blockRecoverySeconds: model.blockRecoverySeconds } : {}),
    };
    const start = steps.length;
    circuit(card, prefix, cycle);
    const pass = `${outer.context.id}#${outer.context.tour}`;
    for (let at = start; at < steps.length; at += 1) {
      const step = steps[at]!;
      if (step.kind === "COUNTDOWN" || step.kind === "FINAL_PHASE") continue;
      replaceAt(at, { ...step, context: { ...step.context, pass } });
    }
  };

  /** Q8 : entre deux passes, la récupération du circuit remplace celle qui suit le dernier membre (voir l'en-tête). */
  const betweenPasses = (item: ComposedCircuit<E>, member: ComposedCircuitMember<E>, memberStart: number, tourPrefix: string, context: PlanContext) => {
    const seconds = item.recoverySeconds ?? 0;
    const lastAt = steps.length - 1;
    const last = lastAt >= memberStart ? steps[lastAt] : undefined;
    const trailing = last !== undefined && last.kind === "RECOVERY" && last.stepId.endsWith("/recovery") ? last : null;
    if (member.kind === "EXERCISE" && trailing !== null) {
      if (seconds > 0) replaceAt(lastAt, { ...trailing, seconds });
      else steps.pop();
      return;
    }
    if (trailing !== null) steps.pop();
    if (seconds > 0) steps.push({ kind: "RECOVERY", stepId: `${tourPrefix}/circuit-recovery`, exerciseId: item.id, seconds, context });
  };

  const composedCircuit = (item: ComposedCircuit<E>, prefix: string, cycle: PlanCycleContext | null, enclosing: Passage) => {
    const alternated = item.nature === "SERIES";
    const count = item.repeatCount;
    const lastIndex = item.members.length - 1;
    for (let tour = 1; tour <= count; tour += 1) {
      const circuitContext: PlanCircuitContext = { id: item.id, tour, count };
      const context: PlanContext = { cycle, circuit: circuitContext, formattedElementId: null };
      const tourPrefix = `${prefix}/circuit:${item.id}#${tour}`;
      const passage: Passage = { first: enclosing.first && tour === 1, last: enclosing.last && tour === count };
      const outer: Outer = { context: circuitContext, alternated };
      const plays = (member: ComposedCircuitMember<E>): boolean => {
        if (!alternated) return true;
        if (member.kind === "EXERCISE") return progressiveFormat(member.exercise) !== null || seriesCount(member.exercise) >= tour;
        if (member.kind === "MODEL" || !isExerciseBornFormat(member.format)) return true;
        const lowered = lowerFormat(member.format);
        return lowered.kind !== "EXERCISE" || progressiveFormat(lowered.exercise) !== null || seriesCount(lowered.exercise) >= tour;
      };
      // Un tour où aucun membre ne joue est omis en entier, points compris (alternées), comme avant.
      if (!item.members.some(plays)) continue;
      pointsAt({ circuitId: item.id, cycleId: null }, 0, tourPrefix, context);
      item.members.forEach((member, index) => {
        const memberStart = steps.length;
        if (plays(member)) {
          if (member.kind === "EXERCISE") circuitExercise(member.exercise, tourPrefix, cycle, outer);
          else if (member.kind === "MODEL") modelPass(member.model, `${prefix}/passage:${item.id}#${tour}`, cycle, outer);
          else if (isExerciseBornFormat(member.format)) formatPass(member.format, tourPrefix, cycle, passage, outer);
          else formatPass(member.format, `${prefix}/passage:${item.id}#${tour}`, cycle, passage, outer);
        }
        if (index === lastIndex && tour < count && steps.length > memberStart) betweenPasses(item, member, memberStart, tourPrefix, context);
        pointsAt({ circuitId: item.id, cycleId: null }, index + 1, tourPrefix, context);
      });
    }
    // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : circuit issu d'un format (modèle d'origine, AMRAP
    // à blocs) — une fois après sa dernière passe (et la Récupération de son dernier membre), jamais entre deux passes.
    blockRecovery(item, prefix, cycle);
  };

  const { structure } = input;
  if (input.initialCountdownSeconds !== undefined) {
    steps.push({ kind: "COUNTDOWN", stepId: "countdown", seconds: input.initialCountdownSeconds });
  }
  const main: PlanContext = { cycle: null, circuit: null, formattedElementId: null };
  pointsAt({ circuitId: null, cycleId: null }, 0, "session", main);
  structure.elements.forEach((element, index) => {
    switch (element.kind) {
      case "EXERCISE":
        directExercise(element.exercise, "session", null);
        break;
      case "FORMAT":
        formatPass(element.format, "session", null, ONCE, null);
        break;
      case "CIRCUIT":
        composedCircuit(element.circuit, "session", null, ONCE);
        break;
      case "CYCLE": {
        const { cycle } = element;
        for (let repetition = 1; repetition <= cycle.repeatCount; repetition += 1) {
          const cycleContext: PlanCycleContext = { id: cycle.id, repetition, count: cycle.repeatCount };
          const prefix = `session/cycle:${cycle.id}#${repetition}`;
          const inCycle: PlanContext = { cycle: cycleContext, circuit: null, formattedElementId: null };
          const passage: Passage = { first: repetition === 1, last: repetition === cycle.repeatCount };
          pointsAt({ circuitId: null, cycleId: cycle.id }, 0, prefix, inCycle);
          cycle.members.forEach((member, memberIndex) => {
            if (member.kind === "CIRCUIT") composedCircuit(member.circuit, prefix, cycleContext, passage);
            else if (member.kind === "FORMAT") formatPass(member.format, prefix, cycleContext, passage, null);
            else directExercise(member.exercise, prefix, cycleContext);
            pointsAt({ circuitId: null, cycleId: cycle.id }, memberIndex + 1, prefix, inCycle);
          });
        }
        break;
      }
      default: {
        const unreachable: never = element;
        return unreachable;
      }
    }
    pointsAt({ circuitId: null, cycleId: null }, index + 1, "session", main);
  });
  return finishExpansion(expander, input.finalPhaseSeconds);
}

/**
 * Registre des formes abaissées d'une structure à Formats (instantané v2) : chaque Format sous la forme qu'il joue (exercice formaté
 * autonome, ou circuit porteur de même identité, `lowerFormat`), chaque circuit avec ses membres exercices (Formats à un mouvement
 * redevenus exercices formatés). Il sert aux lectures par identité du compilateur du moteur (`plan.ts`) (exercices, portées For time / EMOM / AMRAP /
 * Death by, Rôle Tour, nature des circuits pour l'affichage) — jamais à l'ordre, qui vient de `expandComposedStructure`.
 * Un Format placé dans un circuit groupé y est sorti, à la suite du circuit (pas d'imbrication dans l'ancien modèle) ; sert aussi à la
 * validité d'une structure sans équivalent dans l'ancien modèle (`composedConfigurationValidity`), chaque Format contrôlé comme sa forme.
 */
export function composedEngineRegistry<E extends ConvertibleExercise, P extends StructureStopPointLocation>(structure: ComposedStructure<E, P>): SessionStructure<E, P> {
  const circuitOf = (circuit: ComposedCircuit<E>): StructureElement<E>[] => {
    const exercises: E[] = [];
    const hoisted: StructureElement<E>[] = [];
    for (const member of circuit.members) {
      if (member.kind === "EXERCISE") exercises.push(member.exercise);
      else if (member.kind === "MODEL") {
        // D-631 : format d'un modèle, sorti à la suite du circuit sous la forme de sa carte (lectures par identité).
        const { model } = member;
        hoisted.push({ kind: "CIRCUIT", circuit: { id: model.id, repeatCount: model.repeatCount, nature: model.nature, originModel: model.originModel, ...((model.name ?? null) !== null ? { name: model.name } : {}), exercises: model.members } });
      } else if (isExerciseBornFormat(member.format)) {
        const lowered = lowerFormat(member.format);
        if (lowered.kind === "EXERCISE") exercises.push(lowered.exercise);
      } else hoisted.push(lowerFormat(member.format));
    }
    const own: StructureCircuit<E> = {
      id: circuit.id,
      repeatCount: circuit.repeatCount,
      nature: circuit.nature,
      ...((circuit.originModel ?? null) !== null ? { originModel: circuit.originModel } : {}),
      ...((circuit.name ?? null) !== null ? { name: circuit.name } : {}),
      exercises,
    };
    return [...(exercises.length > 0 ? [{ kind: "CIRCUIT" as const, circuit: own }] : []), ...hoisted];
  };
  const elements = structure.elements.flatMap((element): StructureElement<E>[] => {
    switch (element.kind) {
      case "EXERCISE":
        return [element];
      case "FORMAT":
        return [lowerFormat(element.format)];
      case "CIRCUIT":
        return circuitOf(element.circuit);
      case "CYCLE":
        return [
          {
            kind: "CYCLE",
            cycle: {
              id: element.cycle.id,
              repeatCount: element.cycle.repeatCount,
              members: element.cycle.members.flatMap((member): StructureCycleMember<E>[] =>
                member.kind === "EXERCISE" ? [member] : member.kind === "FORMAT" ? [lowerFormat(member.format)] : (circuitOf(member.circuit) as StructureCycleMember<E>[]),
              ),
            },
          },
        ];
      default: {
        const unreachable: never = element;
        return unreachable;
      }
    }
  });
  return { elements, stopPoints: [] };
}

