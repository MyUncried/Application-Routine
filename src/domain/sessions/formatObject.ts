/**
 * Lot « Format objet », étape 1 (modèle de domaine) — D-618 à D-624 (registre ch. 07, décisions de Hermann du 01/12 et du
 * 02/12/2026 ; plan `.github/orchestration/reports/2026-12-02_FORMAT-OBJET-PLAN.md`, réponses Q1 à Q8).
 *
 * **Format conteneur** (`StructureFormat`) : objet de la composition, distinct du circuit, qui porte l'un des quatre formats
 * (AMRAP, For time, EMOM, Death by) pour 1 à n mouvements (D-618, D-624 (1)).
 * - `format` : clé et réglages du conteneur (`FORMAT_CONTAINER_PARAMETERS`) — AMRAP : Durée (D-619, plus de blocs) ; For time :
 *   tours (ordre tour par tour seulement, Q1), plafond facultatif, repos entre les tours ; EMOM : intervalle de base, intervalle par
 *   tour facultatif, tours (D-624 (3)) ; Death by : intervalle (D-624 (3), un seul incrément linéaire, porté par chaque mouvement).
 * - `option` : `IN_SEQUENCE` (« À la suite » : chaque mouvement sur son propre intervalle, A, B, A, B… répété par tour, Q2) ou
 *   `SHARED_INTERVAL` (« Dans chaque intervalle ») pour l'EMOM et le Death by ; `null` pour l'AMRAP et le For time (Q1).
 * - `members` : exercices seulement — ni circuit, ni format, ni point d'arrêt (D-618). Les réglages de membre (rôle buy-in / tour /
 *   buy-out, incrément, intervalle propre) restent dans `exercise.format.settings`, comme avant (plan, « Modèle cible »).
 * - `originModel`, `name` : modèle d'origine et nom d'un Format issu d'un circuit (porteur ou hybride) — nom affiché et réédition,
 *   comme pour le circuit (§6 quinquies, §6 sexies.2). Absent : Format issu d'un exercice formaté autonome.
 *
 * **Placement** (D-618, D-620, plan « Placement ») : Séance et Cycle admettent exercices, circuits et formats (le Cycle : pas de
 * cycle) ; un circuit groupé (`TOURS`) admet exercices et formats ; un circuit alterné (`SERIES`) des exercices seulement ; un
 * Format des exercices seulement.
 *
 * **Circuit** (`ComposedCircuit`) : ses membres sont des exercices ou des Formats ; il ne porte plus de format (`circuit.format`
 * disparaît, plan « Modèle cible ») ; `recoverySeconds` (Q8) : récupération entre ses passes, propre au circuit.
 *
 * Choix de structure (technique, classe D) : le modèle cible est une famille de types distincte (`Composed…`) de la structure
 * actuelle (`StructureElement`, `SessionStructure`), et non un quatrième cas ajouté à `StructureElement`. Les écrans, le
 * stockage et le moteur lisent encore la structure actuelle (étapes 2 à 4 du lot) : ajouter `FORMAT` à leur union casserait la
 * compilation de chacun de leurs parcours exhaustifs. Le passage d'un modèle à l'autre est pur et sans perte pour toute
 * composition que l'ancien modèle représente (`formatObjectConversion.ts`).
 *
 * Fonctions pures, sans React ni SQLite.
 */

import { seriesCountOf, type ExecutionSeries } from "@/domain/activities/ExecutionParameters";

import type { CircuitNature } from "./circuit";
import type { FormatModelKey } from "./formatModels";
import { circuitRoleOf, formatParametersOf, type ElementFormat, type ElementFormatKey, type FormatParameter } from "./formats";
import type { StructureStopPoint, StructureStopPointLocation } from "./structure";

/** Options d'un Format (D-624 (2)). */
export const FORMAT_OPTIONS = ["IN_SEQUENCE", "SHARED_INTERVAL"] as const;

export type FormatOption = (typeof FORMAT_OPTIONS)[number];

export type StructureFormat<E> = {
  readonly id: string;
  /** Clé et réglages du conteneur. */
  readonly format: ElementFormat;
  readonly option: FormatOption | null;
  readonly members: readonly E[];
  /** Modèle d'origine d'un Format issu d'un circuit ; absent (`null`) : issu d'un exercice formaté autonome. */
  readonly originModel?: FormatModelKey | null;
  /** Nom choisi par Renommer (repris du circuit d'origine) ; absent : nom du format. */
  readonly name?: string | null;
  /**
   * Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : Récupération entre les blocs du Format, jouée une
   * fois après le Format entier (à chacun de ses passages) ; `0..5999` s ; absente (`null`) : aucune. `formats.block_recovery_seconds`.
   */
  readonly blockRecoverySeconds?: number | null;
};

/**
 * D-631 (Hermann, 04/12/2026, branche docs/planification-grille-creneaux) : format sans format d'exécution propre (Tabata, 30/30, HIIT,
 * Renforcement, Progression, À l'échec, Superset, EMOM « À la suite » ou « En alternance »…) posé dans un circuit groupé — objet de la
 * séance (nom du modèle), dont le mode (« À la suite », « En alternance ») et le nombre de séries ou de tours sont des réglages
 * **internes** (`nature`, `repeatCount`), pas un circuit posé par l'utilisateur. Joué en entier à chaque tour du circuit qui l'entoure.
 */
export type StructureModelFormat<E> = {
  readonly id: string;
  readonly originModel: FormatModelKey;
  readonly name?: string | null;
  /** Mode interne : « À la suite » (`TOURS`) ou « En alternance » (`SERIES`). */
  readonly nature: CircuitNature;
  readonly repeatCount: number;
  readonly members: readonly E[];
  /**
   * Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : Récupération entre les blocs du format, jouée une
   * fois après sa carte entière, à chaque tour du circuit qui l'entoure ; absente (`null`) : aucune. `tours.block_recovery_seconds`.
   */
  readonly blockRecoverySeconds?: number | null;
};

export type ComposedCircuitMember<E> =
  | { readonly kind: "EXERCISE"; readonly exercise: E }
  | { readonly kind: "FORMAT"; readonly format: StructureFormat<E> }
  | { readonly kind: "MODEL"; readonly model: StructureModelFormat<E> };

export type ComposedCircuit<E> = {
  readonly id: string;
  readonly repeatCount: number;
  readonly nature: CircuitNature;
  readonly members: readonly ComposedCircuitMember<E>[];
  readonly originModel?: FormatModelKey | null;
  readonly name?: string | null;
  /** Q8 (Hermann, 02/12/2026) : récupération entre les passes du circuit ; absente (`null`) : aucune. */
  readonly recoverySeconds?: number | null;
  /**
   * Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : Récupération entre les blocs d'un circuit issu
   * d'un format (modèle d'origine : Tabata, Superset… ; AMRAP à blocs), jouée une fois après sa dernière passe ; distincte de
   * `recoverySeconds` (entre les passes). Absente (`null`) : aucune. `tours.block_recovery_seconds`.
   */
  readonly blockRecoverySeconds?: number | null;
};

export type ComposedCycleMember<E> =
  | { readonly kind: "EXERCISE"; readonly exercise: E }
  | { readonly kind: "CIRCUIT"; readonly circuit: ComposedCircuit<E> }
  | { readonly kind: "FORMAT"; readonly format: StructureFormat<E> };

export type ComposedCycle<E> = {
  readonly id: string;
  readonly repeatCount: number;
  readonly members: readonly ComposedCycleMember<E>[];
};

export type ComposedElement<E> =
  | { readonly kind: "EXERCISE"; readonly exercise: E }
  | { readonly kind: "CIRCUIT"; readonly circuit: ComposedCircuit<E> }
  | { readonly kind: "CYCLE"; readonly cycle: ComposedCycle<E> }
  | { readonly kind: "FORMAT"; readonly format: StructureFormat<E> };

/**
 * Structure de la composition dans le modèle cible. Points d'arrêt : mêmes emplacements qu'aujourd'hui (`circuitId`, `cycleId`,
 * `position` comptée en éléments du conteneur, un Format comptant pour un) ; aucun Point dans un Format (D-618).
 */
export type ComposedStructure<E, P extends StructureStopPointLocation = StructureStopPoint> = {
  readonly elements: readonly ComposedElement<E>[];
  readonly stopPoints: readonly P[];
};

// ---------------------------------------------------------------------------
// Placement (D-618, D-620)
// ---------------------------------------------------------------------------

/** Conteneur d'accueil d'un élément. */
export type ComposedContainerKind = { readonly kind: "SESSION" } | { readonly kind: "CYCLE" } | { readonly kind: "CIRCUIT"; readonly nature: CircuitNature } | { readonly kind: "FORMAT" };

/** Élément placé. */
export type ComposedItemKind = "EXERCISE" | "CIRCUIT" | "CYCLE" | "FORMAT";

/** Refus de placement du modèle cible ; `null` : admis. */
export type ComposedPlacementRefusal = "NESTING" | "FORMAT_IN_ALTERNATED_CIRCUIT";

/**
 * Règle de placement du plan (tableau « Placement ») : un Format se place comme un exercice (D-618), sauf dans un circuit alterné
 * (D-620) ; un Format ne contient que des exercices.
 */
export function composedPlacementRefusal(item: ComposedItemKind, container: ComposedContainerKind): ComposedPlacementRefusal | null {
  switch (container.kind) {
    case "SESSION":
      return null;
    case "CYCLE":
      return item === "CYCLE" ? "NESTING" : null;
    case "CIRCUIT":
      if (item === "EXERCISE") return null;
      if (item === "FORMAT") return container.nature === "SERIES" ? "FORMAT_IN_ALTERNATED_CIRCUIT" : null;
      return "NESTING";
    case "FORMAT":
      return item === "EXERCISE" ? null : "NESTING";
    default: {
      const unreachable: never = container;
      return unreachable;
    }
  }
}

// ---------------------------------------------------------------------------
// Réglages du conteneur et des membres
// ---------------------------------------------------------------------------

const MINUTE = 60;
const ROUNDS: FormatParameter = { id: "rounds", unit: "REPETITIONS", min: 1, sources: ["D-624 (3)", "Q1"] };

/**
 * Réglages du conteneur, par format (plan « Modèle cible », D-619, D-624). L'incrément de l'AMRAP (fixe = 0 ou linéaire, D-624 (4))
 * et celui du Death by restent des réglages de membre : chaque mouvement a le sien, comme aujourd'hui.
 */
export const FORMAT_CONTAINER_PARAMETERS: Readonly<Record<ElementFormatKey, readonly FormatParameter[]>> = {
  AMRAP: [{ id: "durationSeconds", unit: "SECONDS", min: 1, initial: 12 * MINUTE, sources: ["§2", "D-619"] }],
  FOR_TIME: [
    { ...ROUNDS, initial: 3 },
    { id: "timeCapSeconds", unit: "SECONDS", min: 1, optional: true, sources: ["§11", "D-624 (3)"] },
    { id: "restBetweenRoundsSeconds", unit: "SECONDS", min: 0, optional: true, sources: ["§11"] },
  ],
  EMOM: [
    { id: "intervalSeconds", unit: "SECONDS", min: 1, initial: MINUTE, sources: ["§10", "D-624 (3)"] },
    { id: "intervalsSeconds", unit: "SECONDS", min: 1, optional: true, list: true, sources: ["D-607", "D-624 (3)"] },
    { ...ROUNDS, initial: 6 },
  ],
  DEATH_BY: [{ id: "intervalSeconds", unit: "SECONDS", min: 1, initial: MINUTE, sources: ["§12", "D-624 (3)"] }],
};

/** Options admises par un format : EMOM et Death by en ont deux, AMRAP et For time aucune (`null`). */
export function formatOptionsOf(key: ElementFormatKey): readonly FormatOption[] {
  return key === "EMOM" || key === "DEATH_BY" ? FORMAT_OPTIONS : [];
}

/**
 * Réglages de membre d'un Format, repris du registre (rôle de membre d'un circuit porteur dont la nature jouait l'option) :
 * AMRAP : incrément, rôle ; For time : rôle ; EMOM « Dans chaque intervalle » : aucun, « À la suite » : intervalle propre et
 * intervalle par tour (ceux de l'EMOM simple) ; Death by : incrément, plus l'intervalle propre « À la suite ».
 */
export function formatMemberParameters(key: ElementFormatKey, option: FormatOption | null): readonly FormatParameter[] {
  switch (key) {
    case "AMRAP":
      return formatParametersOf("AMRAP", { kind: "MEMBER", nature: "TOURS" }) ?? [];
    case "FOR_TIME":
      return formatParametersOf("FOR_TIME", { kind: "MEMBER", nature: "SERIES" }) ?? [];
    case "EMOM":
      return option === "IN_SEQUENCE" ? (formatParametersOf("EMOM", { kind: "EXERCISE" }) ?? []) : [];
    case "DEATH_BY":
      return formatParametersOf("DEATH_BY", { kind: "MEMBER", nature: option === "IN_SEQUENCE" ? "SERIES" : "TOURS" }) ?? [];
    default: {
      const unreachable: never = key;
      return unreachable;
    }
  }
}

/** Nombre de tours d'un Format à tours (For time, EMOM) ; à défaut, séries de son premier membre ; 1 sinon. */
export function formatRoundsOf(format: StructureFormat<{ readonly executionParameters: { readonly series: ExecutionSeries } }>): number {
  const rounds = format.format.settings.rounds;
  if (typeof rounds === "number" && rounds >= 1) return rounds;
  const first = format.members[0];
  return first === undefined ? 1 : Math.max(1, seriesCountOf(first.executionParameters));
}

// ---------------------------------------------------------------------------
// Parcours
// ---------------------------------------------------------------------------

/** Formats de la structure (circuits et cycles compris), dans l'ordre d'affichage. */
export function composedFormats<E>(structure: Pick<ComposedStructure<E>, "elements">): readonly StructureFormat<E>[] {
  const formats: StructureFormat<E>[] = [];
  const ofCircuit = (circuit: ComposedCircuit<E>) => circuit.members.forEach((member) => member.kind === "FORMAT" && formats.push(member.format));
  for (const element of structure.elements) {
    if (element.kind === "FORMAT") formats.push(element.format);
    else if (element.kind === "CIRCUIT") ofCircuit(element.circuit);
    else if (element.kind === "CYCLE") {
      for (const member of element.cycle.members) {
        if (member.kind === "FORMAT") formats.push(member.format);
        else if (member.kind === "CIRCUIT") ofCircuit(member.circuit);
      }
    }
  }
  return formats;
}

/** Circuits de la structure, cycles compris. */
export function composedCircuits<E>(structure: Pick<ComposedStructure<E>, "elements">): readonly ComposedCircuit<E>[] {
  return structure.elements.flatMap((element) =>
    element.kind === "CIRCUIT" ? [element.circuit] : element.kind === "CYCLE" ? element.cycle.members.flatMap((member) => (member.kind === "CIRCUIT" ? [member.circuit] : [])) : [],
  );
}

/** Exercices de la structure, chacun une fois, dans l'ordre d'affichage (membres des Formats compris). */
export function composedExercises<E>(structure: Pick<ComposedStructure<E>, "elements">): readonly E[] {
  const ofCircuitMember = (member: ComposedCircuitMember<E>): readonly E[] =>
    member.kind === "FORMAT" ? member.format.members : member.kind === "MODEL" ? member.model.members : [member.exercise];
  return structure.elements.flatMap((element): readonly E[] => {
    switch (element.kind) {
      case "EXERCISE":
        return [element.exercise];
      case "FORMAT":
        return element.format.members;
      case "CIRCUIT":
        return element.circuit.members.flatMap(ofCircuitMember);
      case "CYCLE":
        return element.cycle.members.flatMap((member): readonly E[] =>
          member.kind === "EXERCISE" ? [member.exercise] : member.kind === "FORMAT" ? member.format.members : member.circuit.members.flatMap(ofCircuitMember),
        );
      default: {
        const unreachable: never = element;
        return unreachable;
      }
    }
  });
}

/** Même structure, chaque exercice transformé (identités, ordre, réglages et Points inchangés). */
export function mapComposedStructure<E, F, P extends StructureStopPointLocation>(structure: ComposedStructure<E, P>, map: (exercise: E) => F): ComposedStructure<F, P> {
  const formatOf = (format: StructureFormat<E>): StructureFormat<F> => ({ ...format, members: format.members.map(map) });
  const circuitOf = (circuit: ComposedCircuit<E>): ComposedCircuit<F> => ({
    ...circuit,
    members: circuit.members.map((member): ComposedCircuitMember<F> =>
      member.kind === "FORMAT"
        ? { kind: "FORMAT", format: formatOf(member.format) }
        : member.kind === "MODEL"
          ? { kind: "MODEL", model: { ...member.model, members: member.model.members.map(map) } }
          : { kind: "EXERCISE", exercise: map(member.exercise) },
    ),
  });
  return {
    elements: structure.elements.map((element): ComposedElement<F> => {
      switch (element.kind) {
        case "EXERCISE":
          return { kind: "EXERCISE", exercise: map(element.exercise) };
        case "FORMAT":
          return { kind: "FORMAT", format: formatOf(element.format) };
        case "CIRCUIT":
          return { kind: "CIRCUIT", circuit: circuitOf(element.circuit) };
        case "CYCLE":
          return {
            kind: "CYCLE",
            cycle: {
              ...element.cycle,
              members: element.cycle.members.map((member): ComposedCycleMember<F> =>
                member.kind === "EXERCISE"
                  ? { kind: "EXERCISE", exercise: map(member.exercise) }
                  : member.kind === "FORMAT"
                    ? { kind: "FORMAT", format: formatOf(member.format) }
                    : { kind: "CIRCUIT", circuit: circuitOf(member.circuit) },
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
// Forme (règles propres au Format conteneur)
// ---------------------------------------------------------------------------

export type ComposedViolationCode =
  /** Format sans membre (D-622 (3) : le dernier membre sorti supprime le Format). */
  | "FORMAT_EMPTY"
  /** D-620 : Format dans un circuit alterné. */
  | "FORMAT_IN_ALTERNATED_CIRCUIT"
  /** Option absente pour l'EMOM et le Death by, présente pour l'AMRAP et le For time. */
  | "FORMAT_OPTION_INVALID"
  /** Réglage du conteneur inconnu ou hors bornes. */
  | "FORMAT_SETTING_INVALID"
  /** Réglage du conteneur requis et absent. */
  | "FORMAT_SETTING_MISSING"
  /** Membre libre ou d'une autre clé, ou réglage de membre inconnu. */
  | "FORMAT_MEMBER_INVALID"
  /** AMRAP / For time : aucun membre de la boucle (R09). */
  | "FORMAT_EMPTY_LOOP"
  /** D-618 : Point d'arrêt à l'intérieur d'un Format (Point d'un ancien circuit porteur, conservé sans perte par la conversion). */
  | "FORMAT_STOP_POINT_INSIDE";

export type ComposedViolation = { readonly code: ComposedViolationCode; readonly elementId: string };

type MemberLike = { readonly id: string; readonly format?: ElementFormat | null };

function settingsViolations(format: ElementFormat, parameters: readonly FormatParameter[]): { readonly invalid: boolean; readonly missing: boolean } {
  // Même règle de valeur que le contrôle structurel du registre (`elementFormatViolations`) : entier au-dessus de sa borne ; liste non vide.
  const known = new Set(parameters.map((parameter) => parameter.id));
  const unknown = Object.keys(format.settings).some((id) => !known.has(id));
  const invalidValue = Object.entries(format.settings).some(([id, value]) => {
    const parameter = parameters.find((candidate) => candidate.id === id);
    if (parameter === undefined) return false;
    const valid = (item: unknown) => typeof item === "number" && Number.isInteger(item) && (parameter.min === undefined || item >= parameter.min);
    return parameter.list === true ? !(Array.isArray(value) && value.length > 0 && value.every(valid)) : !valid(value);
  });
  return { invalid: unknown || invalidValue, missing: parameters.some((parameter) => parameter.optional !== true && format.settings[parameter.id] === undefined) };
}

/** Violations propres au Format conteneur (voir `ComposedViolationCode`), sans doublon par élément. */
export function composedViolations<E extends MemberLike, P extends StructureStopPointLocation>(structure: ComposedStructure<E, P>): readonly ComposedViolation[] {
  const violations: ComposedViolation[] = [];
  const push = (code: ComposedViolationCode, elementId: string) => {
    if (!violations.some((violation) => violation.code === code && violation.elementId === elementId)) violations.push({ code, elementId });
  };
  const checkFormat = (format: StructureFormat<E>) => {
    if (format.members.length === 0) push("FORMAT_EMPTY", format.id);
    const options = formatOptionsOf(format.format.key);
    if (options.length === 0 ? format.option !== null : format.option === null || !options.includes(format.option)) push("FORMAT_OPTION_INVALID", format.id);
    const container = settingsViolations(format.format, FORMAT_CONTAINER_PARAMETERS[format.format.key] ?? []);
    if (container.invalid) push("FORMAT_SETTING_INVALID", format.id);
    if (container.missing) push("FORMAT_SETTING_MISSING", format.id);
    const memberParameters = new Set(formatMemberParameters(format.format.key, format.option).map((parameter) => parameter.id));
    for (const member of format.members) {
      const own = member.format ?? null;
      if (own === null || own.key !== format.format.key || Object.keys(own.settings).some((id) => !memberParameters.has(id))) push("FORMAT_MEMBER_INVALID", member.id);
    }
    if ((format.format.key === "AMRAP" || format.format.key === "FOR_TIME") && format.members.length > 0 && format.members.every((member, index) => circuitRoleOf(member.format, index) !== "TOUR")) {
      push("FORMAT_EMPTY_LOOP", format.id);
    }
  };
  for (const element of structure.elements) {
    if (element.kind === "FORMAT") checkFormat(element.format);
    const circuits =
      element.kind === "CIRCUIT" ? [element.circuit] : element.kind === "CYCLE" ? element.cycle.members.flatMap((member) => (member.kind === "CIRCUIT" ? [member.circuit] : [])) : [];
    if (element.kind === "CYCLE") element.cycle.members.forEach((member) => member.kind === "FORMAT" && checkFormat(member.format));
    for (const circuit of circuits) {
      for (const member of circuit.members) {
        // D-631 : un circuit alterné n'accepte que des exercices libres (aucun format, quel qu'il soit).
        if (member.kind === "MODEL" && circuit.nature === "SERIES") push("FORMAT_IN_ALTERNATED_CIRCUIT", member.model.id);
        if (member.kind !== "FORMAT") continue;
        checkFormat(member.format);
        if (circuit.nature === "SERIES") push("FORMAT_IN_ALTERNATED_CIRCUIT", member.format.id);
      }
    }
  }
  const formatIds = new Set(composedFormats(structure).map((format) => format.id));
  for (const point of structure.stopPoints) {
    if (point.circuitId !== null && formatIds.has(point.circuitId)) push("FORMAT_STOP_POINT_INSIDE", point.circuitId);
  }
  return violations;
}
