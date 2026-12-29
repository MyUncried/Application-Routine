import type { StructuredSession } from "@/domain/sessions/SessionRepository";
import { transferParametersByRank, type MovementPhase } from "@/domain/activities/Movement";
import type { MediaAsset, MediaView } from "@/domain/media/MediaAsset";
import type { Activity } from "@/domain/sessions/Session";
import type { ElementFormat } from "@/domain/sessions/formats/elementFormat";
import type { StructureCircuit, StructureElement } from "@/domain/sessions/structure";
import { reduceElementVolume } from "@/domain/planning/deloadVolume";

/**
 * Application d'un palier à une séance — lot 5, étape 5B (14/12/2026 ; plan détaillé § 1.2, étape 3 ; réconciliation § 2.3, § 2.6 ;
 * paramètres éligibles : conception du 4/12 § 6, D-666 ; Q5-4, Hermann, 14/12/2026 : objectif en distance éligible si le mouvement
 * est en mode Distance). Fonctions pures.
 *
 * Un palier ne change que des valeurs : copie de la séance de référence où seuls les paramètres suivis prennent la valeur du palier ;
 * aucune modification structurelle (composition, mode, format, organisation, guidage). Un paramètre devenu inapplicable (élément
 * retiré, mode ou forme des séries changés) est écarté et signalé (A-P3), jamais forcé.
 */

/**
 * Paramètre éligible (§ 6) :
 * - exercice : nombre de séries et objectif, charge, pause (séries identiques) ; tableau des séries variables, en bloc ;
 * - circuit et cycle : nombre de tours ;
 * - formats à réglages propres (AMRAP, For time, Death by, EMOM) : `FORMAT:<réglage>`.
 * [Mouvement : autre niveau de sa famille — éligible (§ 6), non proposé à ce premier jet : il remplace le mouvement lu par
 * l'occurrence (nom, médias, phases) ; à traiter avec la matrice (5C).]
 */
/**
 * `MOVEMENT` : « Mouvement : autre niveau de sa famille » (réconciliation § 6, choix C46 ; Hermann, 14/12/2026 : « Il manque le niveau
 * comme paramètre de palier à sélectionner »). Valeur stockée : identifiant du Mouvement choisi dans la famille.
 */
export type LevelParameterKey = "SERIES_COUNT" | "TARGET" | "SERIES_TABLE" | "LOAD" | "PAUSE" | "ROUNDS" | "MOVEMENT" | `FORMAT:${string}`;

/** Contenu d'un Mouvement lu par l'occurrence (comme `withOccurrenceMovement`), joint à la valeur au lancement. */
export type LevelMovementContent = {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  readonly categoryId: string | null;
  readonly bodyZoneIds: readonly string[];
  readonly media: readonly { readonly assetId: string; readonly asset: MediaAsset }[];
  readonly phases: readonly MovementPhase[];
};

/** Valeur d'un niveau de mouvement prête à appliquer : identifiant et contenu du Mouvement (résolus au lancement). */
export type ResolvedMovementLevel = { readonly kind: "MOVEMENT"; readonly movementId: string; readonly content: LevelMovementContent };

/** Niveaux de la famille d'un Mouvement (matrice) : identifiant, nom, rang (1 = le plus facile). */
export type MovementLevelChoice = { readonly id: string; readonly name: string; readonly rank: number };

/** Réglages de format éligibles (§ 6) : durée d'AMRAP, incrément par tour, temps limite, intervalle. */
export const ELIGIBLE_FORMAT_SETTINGS: readonly string[] = ["durationSeconds", "blockSeconds", "incrementPerRound", "timeCapSeconds", "intervalSeconds", "windowSeconds"];

export type LevelParameterRef = { readonly elementId: string; readonly parameterKey: LevelParameterKey };

export type EligibleParameter = LevelParameterRef & {
  readonly elementKind: "EXERCISE" | "CIRCUIT" | "CYCLE";
  /** Nom de l'exercice, ou `null` pour un circuit ou un cycle (libellé construit par l'écran). */
  readonly elementName: string | null;
  /** Valeur de référence (séance de référence). */
  readonly reference: unknown;
  /** Exercice : mode (lecture de l'objectif) et unité de distance (mode Distance, Q5-4). */
  readonly mode?: "DURATION" | "REPETITIONS" | "DISTANCE";
  readonly distanceUnit?: string;
  /** Exercice : premier média, pour la photo de la ligne de l'exercice dans la matrice (recette du 14/12/2026). */
  readonly photo?: { readonly uri: string; readonly isVideo: boolean; readonly view: MediaView | null } | null;
  /** `MOVEMENT` : niveaux de la famille, complétés par le service (absents : paramètre non proposé). */
  readonly movementLevels?: readonly MovementLevelChoice[];
  /**
   * Circuit : format porté (AMRAP, For time, EMOM, Death by), `null` pour un circuit sans format (circuit libre, Tabata, 30/30, HIIT).
   * Hermann, 29/12/2026 (« Choisir les paramètres ») : « Ne garder, par circuit, que le réglage qui fait progresser son format ».
   */
  readonly formatKey?: ElementFormat["key"] | null;
  /**
   * Circuit : nombre de tours (de blocs pour un AMRAP) et intervalle d'un EMOM (`windowSeconds`), en lecture seule pour les libellés
   * et l'affichage. Hermann, 29/12/2026 : « EMOM : […] La matrice affiche une durée (« 12 min »), calculée comme nombre de tours ×
   * intervalle ; la valeur enregistrée reste le nombre de tours » ; « AMRAP en plusieurs blocs : […] « Durée par bloc · <circuit> »
   * (« Durée · <circuit> » pour un AMRAP d'un seul bloc) ».
   */
  readonly circuitRepeatCount?: number;
  readonly emomIntervalSeconds?: number;
};

const isResolvedMovement = (value: unknown): value is ResolvedMovementLevel =>
  typeof value === "object" && value !== null && (value as { kind?: unknown }).kind === "MOVEMENT" && typeof (value as { content?: unknown }).content === "object";

/** Occurrence lue dans un autre Mouvement : contenu et structure des phases du Mouvement, paramètres transférés par rang. */
function withActivityMovement(activity: Activity, content: LevelMovementContent): Activity {
  const executionParameters = transferParametersByRank(activity.executionParameters as never, content.phases) as unknown as Activity["executionParameters"];
  return {
    ...activity,
    name: content.name,
    instruction: content.description,
    categoryId: content.categoryId,
    bodyZoneIds: [...content.bodyZoneIds],
    media: content.media.map((item, position) => ({ id: `${activity.id}:${item.assetId}`, activityId: activity.id, assetId: item.assetId, position, asset: item.asset })),
    executionParameters,
    sourceMovementId: content.id,
  };
}

/** Premier média d'un exercice (même règle que `firstMediaPreviewSource` : sans `kind`, le type MIME décide). */
function firstPhoto(activity: Activity): EligibleParameter["photo"] {
  const first = activity.media?.[0];
  if (first === undefined) return null;
  const { kind, mimeType, uri } = first.asset;
  const isVideo = kind != null ? kind === "VIDEO" : typeof mimeType === "string" && mimeType.toLowerCase().startsWith("video/");
  return { uri, isVideo, view: first.asset.view ?? null };
}

export type LevelAssignment = LevelParameterRef & { readonly value: unknown };

export type LevelApplication = {
  readonly session: StructuredSession;
  /** Paramètres écartés : inapplicables à la séance actuelle (A-P3 : signalés, confirmation, tracés). */
  readonly dropped: readonly LevelParameterRef[];
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

function activityParameters(activity: Activity): EligibleParameter[] {
  if (activity.type === "RECOVERY") return [];
  const parameters = activity.executionParameters;
  const base = {
    elementId: activity.id,
    elementKind: "EXERCISE" as const,
    elementName: activity.name,
    mode: parameters.mode,
    photo: firstPhoto(activity),
    ...(parameters.distance !== undefined ? { distanceUnit: parameters.distance.unit } : {}),
  };
  const result: EligibleParameter[] = [];
  if (activity.sourceMovementId !== undefined && activity.sourceMovementId !== "") result.push({ ...base, parameterKey: "MOVEMENT", reference: activity.sourceMovementId });
  if (parameters.series.kind === "UNIFORM") {
    result.push({ ...base, parameterKey: "SERIES_COUNT", reference: parameters.series.count });
    result.push({ ...base, parameterKey: "TARGET", reference: parameters.series.target });
    if (parameters.loadEnabled) result.push({ ...base, parameterKey: "LOAD", reference: parameters.series.loadKg });
    result.push({ ...base, parameterKey: "PAUSE", reference: parameters.series.pauseSeconds });
  } else {
    result.push({ ...base, parameterKey: "SERIES_TABLE", reference: parameters.series.rows });
  }
  for (const [id, value] of Object.entries(activity.format?.settings ?? {})) {
    if (ELIGIBLE_FORMAT_SETTINGS.includes(id) && typeof value === "number") result.push({ ...base, parameterKey: `FORMAT:${id}`, reference: value });
  }
  return result;
}

function circuitParameters(circuit: StructureCircuit<Activity>): EligibleParameter[] {
  const window = circuit.format?.key === "EMOM" ? circuit.format.settings?.windowSeconds : undefined;
  const base = {
    elementId: circuit.id,
    elementKind: "CIRCUIT" as const,
    elementName: circuit.name ?? null,
    formatKey: circuit.format?.key ?? null,
    circuitRepeatCount: circuit.repeatCount,
    ...(typeof window === "number" && window > 0 ? { emomIntervalSeconds: window } : {}),
  };
  const result: EligibleParameter[] = [{ ...base, parameterKey: "ROUNDS", reference: circuit.repeatCount }];
  for (const [id, value] of Object.entries(circuit.format?.settings ?? {})) {
    if (ELIGIBLE_FORMAT_SETTINGS.includes(id) && typeof value === "number") result.push({ ...base, parameterKey: `FORMAT:${id}`, reference: value });
  }
  for (const exercise of circuit.exercises) result.push(...activityParameters(exercise));
  return result;
}

/** Paramètres éligibles de la séance, dans l'ordre de la séance (PROG 14b), avec leur valeur de référence. */
export function eligibleParameters(session: StructuredSession): EligibleParameter[] {
  const result: EligibleParameter[] = [];
  const visit = (element: StructureElement<Activity>) => {
    if (element.kind === "EXERCISE") result.push(...activityParameters(element.exercise));
    else if (element.kind === "CIRCUIT") result.push(...circuitParameters(element.circuit));
    else {
      result.push({ elementId: element.cycle.id, elementKind: "CYCLE", elementName: null, parameterKey: "ROUNDS", reference: element.cycle.repeatCount });
      for (const member of element.cycle.members) {
        if (member.kind === "EXERCISE") result.push(...activityParameters(member.exercise));
        else result.push(...circuitParameters(member.circuit));
      }
    }
  };
  for (const element of session.structure.elements) visit(element);
  return result;
}

/** Valeur de référence d'un paramètre suivi ; `undefined` s'il n'est plus applicable. */
export function referenceValue(session: StructuredSession, ref: LevelParameterRef): unknown {
  return eligibleParameters(session).find((parameter) => parameter.elementId === ref.elementId && parameter.parameterKey === ref.parameterKey)?.reference;
}

const positiveInteger = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 1;
const nonNegative = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;

function applyToActivity(activity: Activity, assignments: readonly LevelAssignment[], applied: Set<LevelAssignment>): Activity {
  let next = activity;
  for (const assignment of assignments) {
    if (assignment.elementId !== activity.id || activity.type === "RECOVERY") continue;
    const parameters = next.executionParameters;
    const series = parameters.series;
    const key = assignment.parameterKey;
    const value = assignment.value;
    if (key === "MOVEMENT" && isResolvedMovement(value)) {
      next = value.movementId === next.sourceMovementId ? next : withActivityMovement(next, value.content);
    } else if (key === "SERIES_COUNT" && series.kind === "UNIFORM" && positiveInteger(value)) {
      next = { ...next, executionParameters: { ...parameters, series: { ...series, count: value } } };
    } else if (key === "TARGET" && series.kind === "UNIFORM" && isRecord(value) && typeof value.kind === "string") {
      next = { ...next, executionParameters: { ...parameters, series: { ...series, target: value as typeof series.target } } };
    } else if (key === "LOAD" && series.kind === "UNIFORM" && parameters.loadEnabled && nonNegative(value)) {
      next = { ...next, executionParameters: { ...parameters, series: { ...series, loadKg: value } } };
    } else if (key === "PAUSE" && series.kind === "UNIFORM" && nonNegative(value)) {
      next = { ...next, executionParameters: { ...parameters, series: { ...series, pauseSeconds: value } } };
    } else if (key === "SERIES_TABLE" && series.kind === "VARIABLE" && Array.isArray(value) && value.length > 0) {
      next = { ...next, executionParameters: { ...parameters, series: { ...series, rows: value as typeof series.rows } } };
    } else if (key.startsWith("FORMAT:") && next.format != null && typeof next.format.settings[key.slice(7)] === "number" && nonNegative(value)) {
      next = { ...next, format: { ...next.format, settings: { ...next.format.settings, [key.slice(7)]: value } } };
    } else continue;
    applied.add(assignment);
  }
  return next;
}

function applyToCircuit(circuit: StructureCircuit<Activity>, assignments: readonly LevelAssignment[], applied: Set<LevelAssignment>): StructureCircuit<Activity> {
  let next: StructureCircuit<Activity> = circuit;
  for (const assignment of assignments) {
    if (assignment.elementId !== circuit.id) continue;
    const key = assignment.parameterKey;
    if (key === "ROUNDS" && positiveInteger(assignment.value)) next = { ...next, repeatCount: assignment.value };
    else if (key.startsWith("FORMAT:") && next.format != null && typeof next.format.settings[key.slice(7)] === "number" && nonNegative(assignment.value))
      next = { ...next, format: { ...next.format, settings: { ...next.format.settings, [key.slice(7)]: assignment.value } } };
    else continue;
    applied.add(assignment);
  }
  return {
    ...next,
    exercises: next.exercises.map((exercise) => applyToActivity(exercise, assignments, applied)),
    ...(next.formats !== undefined
      ? { formats: next.formats.map((format) => ({ ...format, exercises: (format.exercises as readonly Activity[]).map((exercise) => applyToActivity(exercise, assignments, applied)) })) }
      : {}),
  };
}

/**
 * Applique les valeurs d'un palier (§ 2.3) : les seuls paramètres suivis sont remplacés ; « — » (aucune valeur) laisse la référence.
 * Les paramètres inapplicables sont renvoyés dans `dropped`.
 */
/** Structure d'une séance avec les valeurs d'un palier (carte dépliée de l'Agenda, recette du 17/12/2026). */
export function applyLevelToStructure<S extends Pick<StructuredSession, "structure">>(session: S, assignments: readonly LevelAssignment[]): S["structure"] {
  return applyLevel(session as unknown as StructuredSession, assignments).session.structure;
}

export function applyLevel(session: StructuredSession, assignments: readonly LevelAssignment[]): LevelApplication {
  if (assignments.length === 0) return { session, dropped: [] };
  const applied = new Set<LevelAssignment>();
  const elements = session.structure.elements.map((element): StructureElement<Activity> => {
    if (element.kind === "EXERCISE") return { kind: "EXERCISE", exercise: applyToActivity(element.exercise, assignments, applied) };
    if (element.kind === "CIRCUIT") return { kind: "CIRCUIT", circuit: applyToCircuit(element.circuit, assignments, applied) };
    let cycle = element.cycle;
    for (const assignment of assignments) {
      if (assignment.elementId === cycle.id && assignment.parameterKey === "ROUNDS" && positiveInteger(assignment.value)) {
        cycle = { ...cycle, repeatCount: assignment.value };
        applied.add(assignment);
      }
    }
    return {
      kind: "CYCLE",
      cycle: {
        ...cycle,
        members: cycle.members.map((member) =>
          member.kind === "EXERCISE"
            ? { kind: "EXERCISE", exercise: applyToActivity(member.exercise, assignments, applied) }
            : { kind: "CIRCUIT", circuit: applyToCircuit(member.circuit, assignments, applied) },
        ),
      },
    };
  });
  const dropped = assignments.filter((assignment) => !applied.has(assignment)).map(({ elementId, parameterKey }) => ({ elementId, parameterKey }));
  return { session: { ...session, structure: { ...session.structure, elements } }, dropped };
}

/**
 * [D-711 — réduction remplacée par D-720 (26/12/2026) ; arrondi conservé.] D-711 (registre ch. 07 ; Hermann, 20/12/2026) : séance d'une semaine allégée — « séries réduites, arrondies au supérieur, au moins
 * 1 ; autres valeurs inchangées ». « La réduction porte sur tout ce qui fait le volume : nombre de séries identiques ; tableau de séries
 * variables, dont on garde les premières lignes en nombre réduit (4 lignes → 2) ; nombre de tours des circuits et des cycles de la
 * séance. » Appliquée après le palier de charge en cours (ou sur la séance de la routine sans palier).
 */
export function reducedCount(count: number, percent: number): number {
  return Math.max(1, Math.ceil((count * (100 - percent)) / 100 - 1e-9));
}

/**
 * D-720 (Hermann, 26/12/2026) : séance d'une semaine allégée — réduction de l'extérieur vers l'intérieur, élément par élément de premier
 * niveau (`deloadVolume.ts`). Appliquée après le palier de charge en cours (ou sur la séance de la routine sans palier). [D-711 : séries,
 * tours des circuits et des cycles réduits chacun du pourcentage — remplacé.]
 */
export function reduceVolume<S extends Pick<StructuredSession, "structure">>(session: S, percent: number): S {
  const elements = session.structure.elements.map((element) => reduceElementVolume(element, percent));
  return { ...session, structure: { ...session.structure, elements } };
}
