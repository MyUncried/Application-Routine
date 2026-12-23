/**
 * PRE-4 (story 1.1, AD-1, AD-3, AD-13) — représentation canonique des
 * paramètres d'exécution d'un Exercice : DEUX Modes (`DURATION`,
 * `REPETITIONS`) et une Cible TYPÉE par Série (`SeriesTarget`).
 *
 * Ce module est le seul à définir le Mode, la Cible, leurs bornes, leur
 * validation d'enregistrement (`validateForSave`), leur sérialisation
 * (`serializeExecutionParameters`), leur lecture (`readExecutionParameters`,
 * qui délègue à `readV2` ou `readV3`) et la projection scalaire unique
 * (`projectScalars`). L'ancien troisième mode et la lecture des formes v1
 * (JSON PRE-3 ou scalaires seuls) sont cantonnés à `readV1.ts` (AD-3) et à
 * `migration010` ; aucun autre module ne les connaît.
 *
 * Une Cible n'est jamais `null` ni une valeur numérique sentinelle (AD-1) :
 * `NUMBER` porte une valeur, `FAILURE` désigne une Série menée jusqu'à
 * l'échec, `UNSET` une Cible à renseigner (brouillon, ou héritée d'une donnée
 * ancienne sans valeur, H7). La Récupération (R) n'en fait jamais partie :
 * elle reste portée par l'occurrence.
 *
 * PRE-5 (story 1.1, AD-18 à AD-20, AD-23, AD-31) : format v3. Charge
 * (`loadEnabled`, `loadKg`, FR-10) et phases (`workPhases`, FR-1) sont
 * obligatoires dans les types. `serializeExecutionParameters` est le seul
 * écrivain et `readExecutionParameters` le seul lecteur (v2 par `readV2`,
 * grammaire inchangée ; v3 par `readV3`, strict) des repositories et de
 * l'Instantané. `serializeV2` n'a plus d'appelant de production : il reste
 * réservé aux tests de parité de `migration010` (AD-10).
 *
 * PRE-7 (A1.1, D-437, D-438, MFN-02) : forme CATALOGUE v4
 * (`CatalogExecutionParameters`, couples `{ phaseId, durationSeconds | null }`
 * sans libellé), écrite par `serializeCatalogExecutionParameters` et lue par
 * `readCatalogExecutionParameters`, strict. La v3 reste la représentation
 * résolue. Une durée de phase 0 n'est plus nettoyée : elle est non renseignée
 * et bloque l'enregistrement (D-438).
 *
 * PRE-7 (A1.2, D-440) : après la migration 012, la persistance lit et écrit la
 * seule v4 — forme Catalogue pour les définitions, forme RÉSOLUE v4
 * (`serializeResolvedExecutionParameters`, `readResolvedExecutionParameters`)
 * pour les copies. `readExecutionParameters` (v2, v3) reste dans le domaine
 * (Instantané, A1.3 ; preuves des migrations historiques), sans appelant de
 * persistance.
 *
 * PRE-7 (D-446, complément de Hermann du 26/10/2026 ; R-2) : les phases sont
 * un motif commun aux séries identiques ET variables (`ExecutionSeries.workPhases`).
 * Les trois formes passent en version 5 — représentation en mémoire et forme
 * canonique (`serializeExecutionParameters`), forme RÉSOLUE, forme CATALOGUE —
 * avec les phases (ou leurs durées) dans les deux régimes. La v4 n'est plus lue :
 * la migration 013 réinitialise les Exercices et les Séances (Q2). La v3 reste
 * lue par `readExecutionParameters` (régime variable sans phase).
 *
 * Fonctions pures — sans React, SQLite, Expo, Profil implicite ni horloge.
 */

import { DISTANCE_BOUNDS_MICROMETRES, isDistanceUnit, isDistanceWithinBounds, type DistanceUnit } from "@/domain/activities/distance";
import { isSideMode, type SideMode } from "@/domain/sessions/sideMode";

/**
 * Version du JSON canonique (AD-18, FR-39), écrite par `serializeExecutionParameters`.
 * PRE-7 (D-446, R-2) : v5, phases dans les deux régimes de séries.
 * Lot 1 Distance / GPS (réponse 8 de Hermann, 07/12/2026) : v6 — mode `DISTANCE` et sa prescription (`distance`), mesure du
 * résultat d'un exercice en Durée (`resultMeasure`), unité mémorisée du résultat saisi (`resultDistanceUnit`). La v5 reste lue
 * (même grammaire, sans ces clés) ; toute écriture est en v6.
 */
export const EXECUTION_PARAMETERS_VERSION = 6 as const;

/** Version PRE-7 (D-446, R-2), lue telle quelle (aucune clé de distance). */
export const EXECUTION_PARAMETERS_V5 = 5 as const;

/** Version PRE-5 (AD-18) : phases dans le seul régime identique ; lue par `readExecutionParameters`. */
export const EXECUTION_PARAMETERS_V3 = 3 as const;

/**
 * Version figée par `migration010` (AD-4, AD-18) : `readV2` et `serializeV2`
 * comparent ou écrivent ce littéral, jamais `EXECUTION_PARAMETERS_VERSION`.
 */
export const EXECUTION_PARAMETERS_V2 = 2 as const;

/** Mode d'un Exercice (FR-05-01, AD-1) ; `DISTANCE` depuis le lot 1 Distance / GPS (D-656, RM-284). */
export type ExecutionMode = "DURATION" | "REPETITIONS" | "DISTANCE";
export type SideOrder = "BY_SIDE" | "BY_SERIES";

export const EXECUTION_MODES: readonly ExecutionMode[] = ["DURATION", "REPETITIONS", "DISTANCE"];

/**
 * Modes d'une ligne de format (bascule Répétitions | Durée de la barre du clavier) : la Distance n'entre dans les formats qu'aux lots 2
 * à 5 du programme Distance / GPS.
 */
export type TimedOrCountedMode = Exclude<ExecutionMode, "DISTANCE">;

/** Mesure d'une distance (D-658, RM-286) : par le GPS du téléphone, ou saisie en fin de série. GPS par défaut. */
export type DistanceMeasurement = "GPS" | "MANUAL";
export const DISTANCE_MEASUREMENTS: readonly DistanceMeasurement[] = ["GPS", "MANUAL"];

/**
 * Prescription d'un exercice en mode `DISTANCE` (D-657, RM-285) : unité commune à toutes les séries et choix de mesure. Les Cibles
 * `NUMBER` portent la longueur exacte de chaque série en micromètres entiers (`distance.ts`).
 */
export type DistancePrescription = { readonly unit: DistanceUnit; readonly measurement: DistanceMeasurement };

/**
 * Mesure du résultat d'un exercice en Durée à l'objectif (D-659, RM-287) : « Nombre de répétitions » ou « Distance parcourue » (avec
 * son choix de mesure), sans cible. Absente : « Aucune ».
 */
export type ResultMeasure = { readonly kind: "REPETITIONS" } | { readonly kind: "DISTANCE"; readonly measurement: DistanceMeasurement };
export const SIDE_ORDERS: readonly SideOrder[] = ["BY_SIDE", "BY_SERIES"];

/**
 * Cible d'une Série (AD-1, FR-18-01, FR-06-02). Seul type de Cible de
 * l'application : jamais `number | null`.
 */
export type SeriesTarget =
  | { readonly kind: "NUMBER"; readonly value: number }
  | { readonly kind: "FAILURE" }
  | { readonly kind: "UNSET" };

export type SeriesTargetKind = SeriesTarget["kind"];

const TARGET_KINDS: readonly SeriesTargetKind[] = ["NUMBER", "FAILURE", "UNSET"];

export function numberTarget(value: number): SeriesTarget {
  return { kind: "NUMBER", value };
}

export function failureTarget(): SeriesTarget {
  return { kind: "FAILURE" };
}

export function unsetTarget(): SeriesTarget {
  return { kind: "UNSET" };
}

export function isNumberTarget(target: SeriesTarget): target is { readonly kind: "NUMBER"; readonly value: number } {
  return target.kind === "NUMBER";
}

/** Égalité par `kind` et `value` — jamais par référence (piège de l'ancien `===`). */
export function targetsEqual(a: SeriesTarget, b: SeriesTarget): boolean {
  if (a.kind !== b.kind) {
    return false;
  }
  return a.kind !== "NUMBER" || a.value === (b as { readonly value: number }).value;
}

function cloneTarget(target: SeriesTarget): SeriesTarget {
  return target.kind === "NUMBER" ? { kind: "NUMBER", value: target.value } : { kind: target.kind };
}

/**
 * Bornes du NIVEAU SAISIE (AD-13, FR-09-01 à FR-09-03) : appliquées aux
 * seules valeurs nouvelles ou modifiées. Une valeur héritée positive hors de
 * ces bornes, non modifiée, reste enregistrable (H25).
 */
export const EXECUTION_BOUNDS = {
  seriesCount: { min: 1, max: 99 },
  /**
   * Cible Durée : 1 s à 58 min 55 s, à la seconde. Décision Q36 de Hermann du
   * 2026-10-17 (recette iPhone) : une durée n'est pas obligatoirement un
   * multiple de 5 s. PRE-5 (D-430, AD-31, FR-45) : le minimum passe de 5 s à
   * 1 s ; c'est le seul changement de valeur, le maximum est inchangé.
   *
   * PRE-9 (B.3, COMP §3 du 28/10, ARB-10) : « Les bornes numériques de cible deviennent 0..100
   * répétitions et 0..3535 s par série » ; une cible 0 est une participation volontairement
   * absente, l'Exercice gardant un volume total non nul (`ZERO_VOLUME`). [D-232, D-430, RM-234 :
   * minimum de cible de série de 1 remplacé par 0.] Les phases du Mouvement gardent leur minimum
   * propre (`WORK_PATTERN_DURATION_BOUNDS`).
   */
  durationTarget: { min: 0, max: 3535 },
  // Recette iPhone du 07/12/2026 (Hermann : « retirer la limite de 100 répétitions, la mettre à 999 ») ; D-666 (6). [0..100 — remplacé.]
  repetitionTarget: { min: 0, max: 999 },
  // Recette iPhone du 07/12/2026 (Hermann : « Pause : changer le seuil de 5 minutes pour la pause entre les séries […], mettre 90
  // minutes ») : 0 à 5 400 s (D-666 (4)). [0..300 s (D-232, RM-234) — remplacé.]
  pauseSeconds: { min: 0, max: 5400 },
  // Hermann, 23/12/2026 : « Retire la limite de temps du champ pause entre les côtés » — même borne que la pause entre les séries.
  // [0..300 s (D-232) — remplacé.]
  sideRecoverySeconds: { min: 0, max: 5400 },
  cadenceBeepIntervalSeconds: { min: 0, max: 10 },
  countdownSeconds: { min: 0, max: 60 },
  endSeconds: { min: 0, max: 60 },
} as const;

/**
 * PRE-9 (B.3, COMP §3 : « Cette ouverture ne rend pas nulles les durées de phases du mouvement, qui
 * conservent leur minimum propre ») — durée du motif des phases (Σ) et saisie d'une durée de phase :
 * 1..3535 s, bornes de la Cible Durée antérieures au 28/10 (D-430, D-446), inchangées.
 */
export const WORK_PATTERN_DURATION_BOUNDS = { min: 1, max: 3535 } as const;

/**
 * PRE-9 (B.3) : plus petite Cible positive, position d'ouverture d'un Sélecteur ou d'un ± depuis
 * « — » (Q25, Q26 : inchangées par l'ouverture à 0, qui n'est jamais proposée d'office).
 */
export const FIRST_POSITIVE_TARGET = 1;

/**
 * Nombre de Séries borné à `EXECUTION_BOUNDS.seriesCount` (1..99), tronqué à
 * l'entier — partagé par la Feuille (`setSeriesCount`) et le Circuit
 * (`setCircuitCount`, PRE-6 story 1.4).
 */
export function clampSeriesCount(count: number): number {
  return Math.min(Math.max(Math.trunc(count), EXECUTION_BOUNDS.seriesCount.min), EXECUTION_BOUNDS.seriesCount.max);
}

/**
 * Bornes du CHECK composite d'`activities` (bornes de `migration004`
 * reprises à l'identique par `migration010`, AD-4) : contrainte de la base,
 * appliquée par le repository des Séances, jamais par le niveau structurel.
 */
export const ACTIVITY_STORAGE_BOUNDS = {
  durationTarget: { min: 1, max: 5999 },
  repetitionTargetMin: 1,
  pauseSeconds: { min: 0, max: 5999 },
  postActivityRecoverySeconds: { min: 0, max: 5999 },
  seriesCountMin: 1,
} as const;

/**
 * PRE-5 (AD-20, FR-1, FR-3) — bornes des phases de l'exercice. `controlMinCount`
 * ne borne que le contrôle de la Feuille et les transitions du Brouillon
 * (D-432, QR-1), jamais la lecture ni `validateForSave` : le modèle admet une
 * seule phase (spécification des phases §2.1).
 */
export const WORK_PHASE_LIMITS = { maxCount: 6, controlMinCount: 2, labelMaxLength: 20, durationMin: 1 } as const;

/**
 * Phase de l'exercice (AD-20, FR-1) : identité entière ≥ 1, unique dans la
 * liste, persistée et conservée par le clonage ; libellé de 1 à 20 points de
 * code, non blanc ; durée entière ≥ 1 s (D-430).
 */
export type WorkPhase = {
  readonly id: number;
  readonly label: string;
  readonly durationSeconds: number;
  /**
   * D-608 (D-573 point 6, Hermann, 26/11/2026 ; Formats § 9.10) : son de la phase désactivé pour cet Exercice (bip et annonce
   * du changement de phase). Clé facultative, écrite seulement si le son est désactivé ; absente : son actif.
   */
  readonly soundOff?: true;
};

/**
 * Une Série : sa Cible typée, sa Pause après Série et sa charge en kg (AD-19,
 * FR-10 ; conservée sous Sans ; 0 = aucune charge pour cette Série).
 */
export type SeriesRow = {
  readonly target: SeriesTarget;
  readonly pauseSeconds: number;
  readonly loadKg: number;
  /**
   * Mode Distance, séries variables : unité propre à la série (D-656, D-657, RM-285 ; changement validé par Hermann le 08/12/2026,
   * « Unité par série : chaque série garde sa propre unité », remplace « une unité par exercice »). Absente : unité de l'exercice
   * (`distance.unit`, celle des séries identiques).
   */
  readonly distanceUnit?: DistanceUnit;
};

/** Unité d'affichage et de saisie d'une série en Distance : la sienne, sinon celle de l'exercice. */
export function rowDistanceUnit(row: Pick<SeriesRow, "distanceUnit">, parameters: { readonly distance?: DistancePrescription }): DistanceUnit {
  return row.distanceUnit ?? parameters.distance?.unit ?? "m";
}

/**
 * Séries identiques. PRE-5 : `loadKg` est la charge commune (AD-19) et
 * `workPhases` les phases de l'exercice (AD-20 ; `[]` = « Aucune »).
 *
 * PRE-7 (D-446, complément de Hermann du 26/10/2026) : les phases sont un
 * motif commun à TOUTES les séries, identiques comme variables. Elles sont
 * portées par l'ensemble des séries (`ExecutionSeries.workPhases`), jamais
 * par une ligne : aucune durée de phase n'est propre à une série.
 */
export type UniformSeries = {
  readonly kind: "UNIFORM";
  readonly count: number;
  readonly target: SeriesTarget;
  readonly pauseSeconds: number;
  readonly loadKg: number;
  readonly workPhases: readonly WorkPhase[];
};

/**
 * Régime variables explicite : la longueur de `rows` est N. Aucune valeur commune concurrente,
 * hormis le motif des phases (D-446 : une seule séquence, mêmes durées, pour toutes les lignes).
 */
export type VariableSeries = {
  readonly kind: "VARIABLE";
  readonly rows: readonly SeriesRow[];
  readonly workPhases: readonly WorkPhase[];
};

export type ExecutionSeries = UniformSeries | VariableSeries;

/** Paramètres complets (Mode et côté renseignés). */
export type ExecutionParameters = {
  readonly version: typeof EXECUTION_PARAMETERS_VERSION;
  readonly mode: ExecutionMode;
  readonly series: ExecutionSeries;
  readonly sideMode: SideMode;
  readonly sideOrder: SideOrder;
  readonly sideRecoverySeconds: number;
  /** Bip unique au niveau de l'Exercice, aucun Bip par Série (P22). */
  readonly cadenceBeepIntervalSeconds: number;
  readonly countdownSeconds: number;
  readonly endSeconds: number;
  /** Charge Avec / Sans (AD-19, FR-10) : distincte des valeurs, qui restent conservées sous Sans. */
  readonly loadEnabled: boolean;
  /**
   * D-607 (D-572 point 3, Hermann, 25/11/2026 ; Formats § 9.9) : Tabata, 30/30 et HIIT — objectif de répétitions facultatif, distinct de
   * la Cible de durée (qui reste la durée de la série). Absent : aucun objectif (et aucun résultat à saisir après l'exécution). Écrit
   * seulement s'il est renseigné : les paramètres existants sont relus et réécrits à l'identique.
   */
  readonly repetitionsGoal?: number;
  /** v6 — prescription de distance : présente si et seulement si le Mode est `DISTANCE`. */
  readonly distance?: DistancePrescription;
  /** v6 — mesure du résultat : Mode `DURATION` à l'objectif seulement ; absente = « Aucune ». */
  readonly resultMeasure?: ResultMeasure;
  /**
   * v6 — unité du résultat saisi choisie par l'utilisateur, mémorisée sur l'exercice de la séance (réponse 4 de Hermann) ; absente :
   * la plus petite unité du Profil. Admise seulement quand l'exercice produit une distance (mode Distance ou distance parcourue).
   */
  readonly resultDistanceUnit?: DistanceUnit;
};

/**
 * Brouillon de paramètres porté par l'Éditeur : le Mode et le côté peuvent
 * rester non renseignés (« — »). Jamais persisté tel quel : `validateForSave`
 * le contrôle et le normalise.
 */
export type ExecutionParametersInput = Omit<ExecutionParameters, "mode" | "sideMode"> & {
  readonly mode: ExecutionMode | null;
  readonly sideMode: SideMode | null;
};

export type ExecutionParametersField =
  | "version"
  | "mode"
  | "series"
  | "seriesCount"
  | "target"
  | "pauseSeconds"
  | "sideMode"
  | "sideOrder"
  | "sideRecoverySeconds"
  | "cadenceBeepIntervalSeconds"
  | "countdownSeconds"
  | "endSeconds"
  | "loadEnabled"
  | "loadKg"
  | "workPhases"
  | "distance"
  | "resultMeasure"
  | "resultDistanceUnit";

/** Niveau de la règle violée (AD-13) : forme et types, ou bornes de saisie. */
export type ExecutionValidationLevel = "STRUCTURE" | "INPUT";

export type ExecutionParametersViolation = {
  /**
   * PRE-9 (B.3, COMP §3, ARB-10) : `ZERO_VOLUME` — toutes les Cibles de l'Exercice sont des
   * nombres nuls (« Un exercice dont toutes les cibles numériques sont nulles est refusé ») ; une
   * violation par Série (`seriesNumber`) en variables, une seule en identiques.
   */
  readonly code: "REQUIRED" | "OUT_OF_RANGE" | "NOT_INTEGER" | "UNRECOGNIZED" | "ZERO_VOLUME";
  readonly field: ExecutionParametersField;
  readonly level: ExecutionValidationLevel;
  /** Rang 1-indexé de la Série concernée (Régime variables), pour signaler la cellule. */
  readonly seriesNumber?: number;
  /**
   * PRE-7 (A1.1, D-438, MFN-02) : identité de la phase dont la durée manque
   * (`REQUIRED` `workPhases`), pour signaler sa cellule ; la phase est conservée.
   */
  readonly phaseId?: number;
  readonly details?: { readonly min: number; readonly max: number; readonly step?: number };
};

export type ExecutionParametersResult =
  | { readonly ok: true; readonly value: ExecutionParameters }
  | { readonly ok: false; readonly violations: readonly ExecutionParametersViolation[] };

/** Erreur de DONNÉES persistées (NULL, JSON corrompu, version inconnue) — jamais convertie silencieusement. */
export class ExecutionParametersDataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExecutionParametersDataError";
  }
}

/**
 * Refus d'enregistrement levé par un repository (défense, AD-13) quand
 * `validateForSave(params, "STORAGE")` échoue : l'entrée est invalide, aucune
 * écriture n'a lieu. Le domaine lui-même ne lève jamais : il retourne les
 * violations.
 */
export class ExecutionParametersValidationError extends Error {
  readonly violations: readonly ExecutionParametersViolation[];

  constructor(violations: readonly ExecutionParametersViolation[]) {
    super("EXECUTION_PARAMETERS_VALIDATION_FAILED");
    this.name = "ExecutionParametersValidationError";
    this.violations = violations;
  }
}

export function seriesCountOf(parameters: { readonly series: ExecutionSeries }): number {
  return parameters.series.kind === "UNIFORM" ? parameters.series.count : parameters.series.rows.length;
}

/** Lignes effectives dans l'ordre courant (l'uniforme est développé en N lignes identiques). */
export function seriesRowsOf(parameters: { readonly series: ExecutionSeries }): readonly SeriesRow[] {
  const { series } = parameters;
  if (series.kind === "VARIABLE") {
    return series.rows;
  }
  return Array.from({ length: series.count }, () => ({
    target: series.target,
    pauseSeconds: series.pauseSeconds,
    loadKg: series.loadKg,
  }));
}

/**
 * PRE-6 (story 1.4, AD-38, AD-39) — règle UNIQUE « le tableau suit N »,
 * partagée par la Feuille (`setSeriesCount`, P3-06) et le Circuit de Séries
 * (`circuit.ts`) :
 * - réduire : les éléments au-delà de `count` passent EN TÊTE de la réserve,
 *   dans leur ordre relatif d'origine ;
 * - augmenter : restauration d'abord depuis la tête de la réserve, puis
 *   `copyLast(dernier actif)` (`undefined` si aucun actif) ;
 * - `count` égal à la longueur : rien ne change.
 * Fonction pure : les tableaux reçus ne sont jamais modifiés ; un élément
 * restauré est rendu tel quel (à l'appelant de le copier s'il le faut).
 *
 * Contrat de `copyLast` : appelé une fois par élément AJOUTÉ, dans l'ordre,
 * et seulement après épuisement de la réserve (jamais lors d'une réduction
 * ni d'une restauration) ; il reçoit le dernier actif courant, y compris
 * l'élément qu'il vient de produire. La Feuille s'appuie sur cet ordre pour
 * attribuer ses identités (`nextId`).
 */
export function resizeWithReserve<T>(
  active: readonly T[],
  reserve: readonly T[],
  count: number,
  copyLast: (last: T | undefined) => T,
): { readonly active: readonly T[]; readonly reserve: readonly T[] } {
  if (count < active.length) {
    return { active: active.slice(0, count), reserve: [...active.slice(count), ...reserve] };
  }
  const nextActive = [...active];
  const nextReserve = [...reserve];
  while (nextActive.length < count) {
    if (nextReserve.length > 0) {
      nextActive.push(nextReserve.shift() as T);
    } else {
      nextActive.push(copyLast(nextActive[nextActive.length - 1]));
    }
  }
  return { active: nextActive, reserve: nextReserve };
}

/** Copie d'une Série sans partage d'objet (Cible comprise, AD-9). */
function copySeriesRow(row: SeriesRow): SeriesRow {
  return { ...row, target: { ...row.target } };
}

/**
 * PRE-6 (story 1.4, AD-37, AD-38) — adaptation d'une `ExecutionSeries` à N
 * par `resizeWithReserve`. Identiques : seul `count` suit N, réserve rendue
 * inchangée. Variables : lignes ramenées à N, lignes retirées en réserve,
 * restauration puis copie de la dernière ligne active (Cible, Pause, charge ;
 * objets non partagés). Le régime ne change jamais. `count` doit être déjà
 * borné par l'appelant (`EXECUTION_BOUNDS.seriesCount`).
 */
export function resizeSeriesWithReserve(
  series: ExecutionSeries,
  reserve: readonly SeriesRow[],
  count: number,
): { readonly series: ExecutionSeries; readonly reserve: readonly SeriesRow[] } {
  if (series.kind === "UNIFORM") {
    return { series: series.count === count ? series : { ...series, count }, reserve };
  }
  if (series.rows.length === count) {
    return { series, reserve };
  }
  const resized = resizeWithReserve(series.rows, reserve, count, (last) =>
    // Régime variables sans ligne (forme invalide, lue défensivement) : Série à renseigner.
    last === undefined ? { target: unsetTarget(), pauseSeconds: 0, loadKg: 0 } : copySeriesRow(last),
  );
  return { series: { kind: "VARIABLE", rows: resized.active, workPhases: series.workPhases }, reserve: resized.reserve };
}

/** Vrai si toutes les Cibles effectives sont à l'échec (gabarit « tout échec », P26). */
export function allTargetsFailure(parameters: { readonly series: ExecutionSeries }): boolean {
  return seriesRowsOf(parameters).every((row) => row.target.kind === "FAILURE");
}

/** Vrai si au moins une Cible effective est à l'échec : le total de l'Exercice est alors omis (story 1.1). */
export function hasFailureTarget(parameters: { readonly series: ExecutionSeries }): boolean {
  return seriesRowsOf(parameters).some((row) => row.target.kind === "FAILURE");
}

/** Vrai si au moins une Cible effective est à renseigner. */
export function hasUnsetTarget(parameters: { readonly series: ExecutionSeries }): boolean {
  return seriesRowsOf(parameters).some((row) => row.target.kind === "UNSET");
}

/**
 * PRE-7 (D-446, MFN-08) : vrai si une durée de phase manque (< 1 s, 0 de la représentation
 * résolue d'un Exercice frère incomplet). Avant D-446, ce cas imposait la Cible `UNSET`, que
 * les présentations lisaient seule (« Paramètres à compléter. ») ; la Cible étant désormais
 * indépendante des phases, elles lisent aussi ce prédicat. Aucune règle nouvelle.
 */
export function hasMissingPhaseDuration(parameters: { readonly series: ExecutionSeries }): boolean {
  return parameters.series.workPhases.some((phase) => !(phase.durationSeconds >= WORK_PHASE_LIMITS.durationMin));
}

/** Condition d'arrêt dérivée (AD-23, FR-20) : jamais persistée. */
export type StopCondition = "TARGET" | "FAILURE" | "MIXED" | "NONE";

/**
 * PRE-5 (AD-23, FR-19, FR-20, QN-2) — Condition d'arrêt, seule autorité, lue
 * sur l'état EFFECTIF (N = 1 = identiques) :
 * - identiques (et Mode non renseigné) : `FAILURE` si et seulement si la Cible
 *   commune est `FAILURE`, sinon `TARGET` (une Cible `UNSET` est « À la cible,
 *   valeur à renseigner ») ;
 * - variables : les lignes `UNSET` ne sont pas comptées ; `TARGET` si les
 *   lignes renseignées sont toutes `NUMBER`, `FAILURE` si elles sont toutes à
 *   l'échec, `MIXED` sinon, `NONE` si aucune ligne n'est renseignée (« — »).
 * Aucune valeur « Mixte » ni aucun champ de condition n'est persisté.
 */
export function stopConditionOf(parameters: ExecutionParametersInput): StopCondition {
  const effective = normalizeEffective(parameters);
  if (effective.series.kind === "UNIFORM") {
    return effective.series.target.kind === "FAILURE" ? "FAILURE" : "TARGET";
  }
  // Seules les lignes renseignées comptent (QN-2) : les prédicats existants s'appliquent à elles.
  const rows = hasUnsetTarget(effective) ? effective.series.rows.filter((row) => row.target.kind !== "UNSET") : effective.series.rows;
  const filled = { series: { kind: "VARIABLE", rows, workPhases: [] } } as const;
  if (rows.length === 0) {
    return "NONE";
  }
  if (allTargetsFailure(filled)) {
    return "FAILURE";
  }
  return hasFailureTarget(filled) ? "MIXED" : "TARGET";
}

export function isBilateral(sideMode: SideMode | null): boolean {
  return sideMode === "RIGHT_LEFT" || sideMode === "LEFT_RIGHT";
}

/** Cible à l'échec, seule Cible non numérique qu'un Sélecteur de cible émet (AD-7). */
export type FailureSeriesTarget = Extract<SeriesTarget, { readonly kind: "FAILURE" }>;

/** Position d'ouverture d'un Sélecteur de cible : une valeur de la roue, ou l'option échec. */
export type SelectorOpeningPosition = Exclude<SeriesTarget, { readonly kind: "UNSET" }>;

/**
 * Story 3.4 (AD-16, FR-07-04, FR-09-05) — valeur valide la plus proche d'une Cible
 * numérique, pour la position d'ouverture d'un Sélecteur. Nom gardé d'AD-16, mais il
 * n'y a plus de grille : depuis Q36 (Hermann, 2026-10-17), c'est un simple BORNAGE,
 * 1..3535 s en Durée (minimum de 1 s, D-430), 1..100 en Répétitions, sans multiple
 * de 5 (Q21 adaptée : 5999 → 3535, 0 → 1 [PRE-9 B.3, COMP §3 : 0 → 0], 7 → 7, 150 → 100). Une valeur non entière est arrondie à
 * l'entier le plus proche (7,4 → 7 ; 7,5 → 8) ; +∞ → borne haute ; −∞ et NaN → borne basse.
 */
export function nearestGridValue(mode: ExecutionMode, value: number): number {
  const bounds = targetBounds(mode);
  if (Number.isNaN(value)) {
    return bounds.min;
  }
  // ±∞ restent infinis après `Math.round` et sont ramenés à la borne de leur côté.
  return Math.min(bounds.max, Math.max(bounds.min, Math.round(value)));
}

/**
 * Story 3.4 (AD-16, FR-07-04, Q25) — position d'ouverture d'un Sélecteur de cible :
 * `NUMBER` → `nearestGridValue` ; `FAILURE` → l'option échec ; `UNSET` (« — ») → la
 * plus petite valeur valide, 1 s en Durée (00:01, D-430), 1 en Répétitions. Rien n'est appliqué
 * au Brouillon par cette position : seul le ✓ du Sélecteur applique (Q12). PRE-9 (B.3) : « — »
 * reste ouvert sur la plus petite Cible POSITIVE (`FIRST_POSITIVE_TARGET`), jamais sur 0.
 */
export function selectorOpeningPosition(mode: ExecutionMode, target: SeriesTarget): SelectorOpeningPosition {
  if (target.kind === "FAILURE") {
    return { kind: "FAILURE" };
  }
  if (target.kind === "UNSET") {
    return { kind: "NUMBER", value: Math.max(targetBounds(mode).min, FIRST_POSITIVE_TARGET) };
  }
  return { kind: "NUMBER", value: nearestGridValue(mode, target.value) };
}

/** Sens d'un pas ± : `1` pour +, `-1` pour −. */
export type StepDirection = 1 | -1;

/**
 * Story 3.6 (AD-16, P38, Q36) — pas ± borné, en multiples DIRECTIONNELS du pas
 * (au pas 5 : 37 monte à 40 et descend à 35 ; au pas 1 : ±1), puis ramené dans
 * `[min, max]`. Correction de l'écart d'AD-16 : le résultat n'est JAMAIS en deçà
 * de la valeur courante pour + ni au-delà pour − ; dans ce cas, la valeur
 * courante est renvoyée (le bouton est indisponible). Ainsi, depuis 5999 au-dessus
 * de la borne 3535, + rend 5999 (indisponible) et − rend 3535 ; depuis 2 sous la
 * borne 5, − rend 2 (indisponible) et + rend 5. Source unique de `steppedValue`
 * (`ProfileStepper.tsx`) et de `stepTarget`.
 */
export function stepWithinBounds(current: number, direction: StepDirection, stepSize: number, min: number, max: number): number {
  const next =
    stepSize <= 1
      ? current + direction
      : direction === 1
        ? Math.floor(current / stepSize) * stepSize + stepSize
        : Math.ceil(current / stepSize) * stepSize - stepSize;
  const bounded = Math.min(max, Math.max(min, next));
  if (direction === 1 ? bounded < current : bounded > current) {
    return current;
  }
  return bounded;
}

/** Résultat d'un pas ± sur une Cible : nouvelle Cible numérique, ou bouton indisponible. */
export type StepTargetResult = Extract<SeriesTarget, { readonly kind: "NUMBER" }> | "unavailable";

/**
 * Story 3.6 (AD-16, FR-09-05, Q13, Q21, Q26, Q36, P38 ; Q44) — pas ± sur une Cible, pour
 * les ± des cellules du tableau et de la Cible commune :
 * - `NUMBER` → valeur voisine dans le sens du geste, dans les bornes de saisie
 *   (1..3535 s, à la seconde, D-430, ou 1..100), ou `unavailable` si aucune n'existe
 *   (7 s → 8 / 6 ; 5999 s → + `unavailable`, − 3535 ; 150 → + `unavailable`, − 100) ;
 * - `UNSET` → + donne la valeur minimale (1 s, 1), − `unavailable` (Q26) ; PRE-9 (B.3) : la
 *   plus petite Cible positive, 0 n'étant atteint que par − depuis 1 ;
 * - `FAILURE` → `unavailable` dans les deux sens (Q13).
 * `stepSize` (défaut 1) porte les paliers du maintien (`EXECUTION_ACCELERATED_HOLD_POLICY`,
 * Q36, H19) ; il ne change jamais la valeur d'une Cible `UNSET`.
 */
export function stepTarget(mode: ExecutionMode, target: SeriesTarget, direction: StepDirection, stepSize = 1): StepTargetResult {
  const bounds = targetBounds(mode);
  if (target.kind === "FAILURE") {
    return "unavailable";
  }
  if (target.kind === "UNSET") {
    return direction === 1 ? { kind: "NUMBER", value: Math.max(bounds.min, FIRST_POSITIVE_TARGET) } : "unavailable";
  }
  const next = stepWithinBounds(target.value, direction, stepSize, bounds.min, bounds.max);
  return next === target.value ? "unavailable" : { kind: "NUMBER", value: next };
}

/**
 * Normalisation EFFECTIVE (v13 §3, arbitrage N=1) : à N=1 l'état est
 * uniforme sur la première ligne courante et l'ordre des côtés est « Un côté
 * après l'autre ». Les Cibles typées sont conservées telles quelles
 * (`FAILURE` compris). Les réserves temporaires du brouillon ne sont jamais ici.
 */
export function normalizeEffective<T extends ExecutionParametersInput>(parameters: T): T {
  const count = seriesCountOf(parameters);
  let series = parameters.series;
  if (count === 1 && series.kind === "VARIABLE") {
    // PRE-5 (AD-19, AD-20) : l'uniforme reprend la charge de la première ligne ; `loadEnabled`
    // est inchangé. PRE-7 (D-446) : le motif commun des phases est conservé.
    const first = series.rows[0]!;
    series = {
      kind: "UNIFORM",
      count: 1,
      target: first.target,
      pauseSeconds: first.pauseSeconds,
      loadKg: first.loadKg,
      workPhases: series.workPhases,
    };
    // Unité par série (08/12/2026) : l'uniforme reprend l'unité de la première ligne.
    if (first.distanceUnit !== undefined && parameters.distance !== undefined) {
      return { ...parameters, series, distance: { ...parameters.distance, unit: first.distanceUnit }, sideOrder: "BY_SIDE" };
    }
  }
  return {
    ...parameters,
    series,
    sideOrder: count === 1 ? "BY_SIDE" : parameters.sideOrder,
  };
}

// --- Validation d'enregistrement unique (AD-13) ------------------------------

/**
 * Ligne de base d'une validation : paramètres relus à l'ouverture de
 * l'Éditeur (modification), `null` en création (aucune base : les bornes de
 * saisie s'appliquent partout), ou `"STORAGE"` (validation de Séance au
 * `Continuer` et repositories : niveau structurel seul).
 */
export type ExecutionValidationBaseline = ExecutionParametersInput | null | "STORAGE";

/**
 * Alignement optionnel des Séries sur la ligne de base (story 3.2, AC12) :
 * pour chaque Série de l'entrée, dans son ordre, le rang 0-indexé de sa
 * ligne dans `seriesRowsOf(baseline)`, ou `null` pour une ligne nouvelle
 * (aucune base). Absent : alignement par valeur puis par rang
 * (`alignRowsToBaseline`).
 *
 * Garde : une liste dont la longueur diffère du nombre de Séries de l'entrée
 * est ignorée en entier (aucune Série n'a de base) ; une entrée non entière,
 * hors des rangs de la base ou présente plusieurs fois est ignorée pour
 * chaque Série qui la porte (pas de base pour ces Séries).
 */
export type ExecutionValidationOptions = {
  readonly baselineRowIndexes?: readonly (number | null)[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Égalité de valeur d'une ligne quelconque (éventuellement malformée) avec une ligne de base.
 * PRE-5 (AD-19) : la charge est ignorée, elle n'a aucune ligne de base.
 */
function sameRowValue(row: unknown, base: SeriesRow): boolean {
  if (typeof row !== "object" || row === null) {
    return false;
  }
  const candidate = row as { target?: unknown; pauseSeconds?: unknown };
  const target = candidate.target;
  if (candidate.pauseSeconds !== base.pauseSeconds || !isRecord(target)) {
    return false;
  }
  return target.kind === base.target.kind && (base.target.kind !== "NUMBER" || target.value === base.target.value);
}

/**
 * Alignement des Séries sur la ligne de base quand aucune identité de ligne
 * n'est disponible (AD-13, H25 ; Éditeur, `Terminer`, Catalogue) :
 *
 * 1. chaque Série, dans l'ordre, est appariée à la première ligne de base
 *    encore libre de MÊME valeur (Cible typée et Pause égales) ; chaque ligne
 *    de base sert au plus une fois ;
 * 2. à défaut, la Série garde la ligne de base de même rang (comportement
 *    historique). Avec `exclusive`, ce repli n'est retenu que si cette ligne
 *    n'est pas déjà appariée, afin que l'alignement reste injectif.
 *
 * Une Série au-delà des lignes de base n'a pas de base (`null`).
 */
export function alignRowsToBaseline(
  rows: readonly unknown[],
  baseRows: readonly SeriesRow[],
  options: { readonly exclusive?: boolean } = {},
): (number | null)[] {
  const used = new Set<number>();
  const matched = rows.map((row) => {
    const index = baseRows.findIndex((base, candidate) => !used.has(candidate) && sameRowValue(row, base));
    if (index < 0) {
      return null;
    }
    used.add(index);
    return index;
  });
  return matched.map((index, rank) => {
    if (index !== null) {
      return index;
    }
    if (rank >= baseRows.length || (options.exclusive === true && used.has(rank))) {
      return null;
    }
    return rank;
  });
}

/** Applique la garde d'`ExecutionValidationOptions.baselineRowIndexes`. */
function guardedBaselineIndexes(
  indexes: readonly unknown[],
  rowCount: number,
  baseCount: number,
): (number | null)[] {
  if (indexes.length !== rowCount) {
    return Array.from({ length: rowCount }, () => null);
  }
  const valid = (value: unknown): value is number =>
    typeof value === "number" && Number.isInteger(value) && value >= 0 && value < baseCount;
  const occurrences = new Map<number, number>();
  indexes.forEach((value) => {
    if (valid(value)) {
      occurrences.set(value, (occurrences.get(value) ?? 0) + 1);
    }
  });
  return indexes.map((value) => (valid(value) && occurrences.get(value) === 1 ? value : null));
}

type Bounds = { readonly min: number; readonly max: number; readonly step?: number };

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Niveau structurel d'un nombre : entier non négatif (Q28), sans borne haute. */
function checkStructuralNumber(
  value: unknown,
  field: ExecutionParametersField,
  violations: ExecutionParametersViolation[],
  options: { readonly min?: number; readonly seriesNumber?: number } = {},
): value is number {
  const min = options.min ?? 0;
  const seriesNumber = options.seriesNumber !== undefined ? { seriesNumber: options.seriesNumber } : {};
  if (value === null || value === undefined) {
    violations.push({ code: "REQUIRED", field, level: "STRUCTURE", ...seriesNumber });
    return false;
  }
  if (!isFiniteNumber(value) || !Number.isInteger(value)) {
    violations.push({ code: "NOT_INTEGER", field, level: "STRUCTURE", ...seriesNumber });
    return false;
  }
  if (value < min) {
    // Aucune borne haute au niveau structurel (P44 amendée par Q28) : pas de `details`.
    violations.push({ code: "OUT_OF_RANGE", field, level: "STRUCTURE", ...seriesNumber });
    return false;
  }
  return true;
}

/**
 * Niveau saisie d'un nombre structurellement valide : bornes, et pas s'il est
 * défini (aucune borne d'`EXECUTION_BOUNDS` n'en porte depuis Q36).
 */
function checkInputBounds(
  value: number,
  field: ExecutionParametersField,
  bounds: Bounds,
  violations: ExecutionParametersViolation[],
  seriesNumber?: number,
): void {
  const offGrid = bounds.step !== undefined && (value - bounds.min) % bounds.step !== 0;
  if (value < bounds.min || value > bounds.max || offGrid) {
    violations.push({
      code: "OUT_OF_RANGE",
      field,
      level: "INPUT",
      details: { min: bounds.min, max: bounds.max, ...(bounds.step !== undefined ? { step: bounds.step } : {}) },
      ...(seriesNumber !== undefined ? { seriesNumber } : {}),
    });
  }
}

/**
 * PRE-5 (AD-19, FR-10) — valeur de charge valide : en kg, finie, ≥ 0, multiple
 * de 0,25 (`Number.isInteger(loadKg * 4)`), sans plafond. Les multiples de
 * 0,25 sont exacts en binaire : aucune unité technique.
 */
export function isValidLoadKg(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && Number.isInteger(value * 4);
}

/**
 * Contrôle structurel propre à la charge (AD-19) : `checkStructuralNumber`
 * (entier) reste inchangé ; aucune borne de niveau saisie n'existe pour la charge.
 */
function checkStructuralLoad(value: unknown, violations: ExecutionParametersViolation[], seriesNumber?: number): void {
  const withSeries = seriesNumber !== undefined ? { seriesNumber } : {};
  if (value === null || value === undefined) {
    violations.push({ code: "REQUIRED", field: "loadKg", level: "STRUCTURE", ...withSeries });
  } else if (typeof value !== "number" || !Number.isFinite(value)) {
    violations.push({ code: "UNRECOGNIZED", field: "loadKg", level: "STRUCTURE", ...withSeries });
  } else if (!isValidLoadKg(value)) {
    violations.push({ code: "OUT_OF_RANGE", field: "loadKg", level: "STRUCTURE", ...withSeries });
  }
}

/** Longueur en points de code, comme `length()` de SQLite (AD-20, AD-26). */
function codePointLength(text: string): number {
  return Array.from(text).length;
}

/**
 * Écart à l'invariant des phases : durées manquantes (`MISSING`, D-438), ou
 * forme invalide (`INVALID`, avec sa raison ; `sumOutOfRange` si seule la
 * somme sort de 1..3535). `null` si l'invariant tient.
 */
type WorkPhasesProblem =
  | { readonly kind: "MISSING"; readonly phaseIds: readonly number[] }
  | { readonly kind: "INVALID"; readonly reason: string; readonly sumOutOfRange?: true };

function invalidPhases(reason: string): WorkPhasesProblem {
  return { kind: "INVALID", reason };
}

/**
 * PRE-5 (AD-20, FR-1, FR-3, FR-40) — invariant structurel des phases, partagé
 * par `validateForSave` et `readV3`. Une liste vide (« Aucune ») est toujours
 * valide. Sinon : 1 à 6 phases, `id` entier ≥ 1 unique, durée entière ≥ 1 s
 * (D-430), libellé de 1 à 20 points de code non blanc, Σ dans 1..3535. Aucune
 * tolérance de ligne de base (H25 ne s'applique pas à la somme). Les exigences
 * PRE-5 « Mode `DURATION` », « Cible `NUMBER` » et « `target.value` = Σ » sont
 * retirées par D-446 (ci-dessous).
 *
 * PRE-7 (A1.1, D-438, MFN-02, ch11 « Contrats internes des phases ») : une
 * durée 0 ou `null` est une durée NON RENSEIGNÉE, distinguée d'une forme
 * invalide (`MISSING`, identités dans l'ordre de la liste) ; la somme n'est
 * alors pas contrôlée (aucun total à comparer). Les autres contrôles (nombre,
 * identités, libellés, durée négative ou non entière) priment. `readV3` refuse
 * les deux cas (durée manquante, forme invalide) : une donnée stockée n'est
 * jamais effacée ni complétée silencieusement. Depuis D-446, il ne refuse plus
 * un Mode Répétitions, une Cible à l'échec ni une Cible ≠ Σ.
 *
 * PRE-7 (D-446, arbitrage de Hermann du 26/10/2026) : les phases sont un motif
 * cyclique de guidage, compatibles avec les deux Modes (durées toujours en
 * secondes) et avec une Cible `NUMBER` ou À l'échec. Les exigences « Mode
 * `DURATION` », « Cible `NUMBER` » et « Cible = Σ » sont retirées : la Cible
 * est indépendante du motif et contrôlée par `checkRow` selon le Mode. Σ
 * reste bornée à 1..3535 (D-430, borne de la durée du motif). Une donnée
 * antérieure (Durée, Cible = Σ) reste valide.
 */
function workPhasesProblem(workPhases: unknown): WorkPhasesProblem | null {
  if (!Array.isArray(workPhases)) {
    return invalidPhases("work phases are not a list");
  }
  if (workPhases.length === 0) {
    return null;
  }
  if (workPhases.length > WORK_PHASE_LIMITS.maxCount) {
    return invalidPhases("too many work phases");
  }
  const ids = new Set<number>();
  const missing: number[] = [];
  let sum = 0;
  for (const phase of workPhases as unknown[]) {
    if (!isRecord(phase) || Array.isArray(phase)) {
      return invalidPhases("malformed work phase");
    }
    const { id, label, durationSeconds } = phase as { id?: unknown; label?: unknown; durationSeconds?: unknown };
    if (typeof id !== "number" || !Number.isInteger(id) || id < 1 || ids.has(id)) {
      return invalidPhases("malformed or duplicated work phase id");
    }
    ids.add(id);
    if (
      typeof label !== "string" ||
      label.trim().length === 0 ||
      codePointLength(label) > WORK_PHASE_LIMITS.labelMaxLength
    ) {
      return invalidPhases("malformed work phase label");
    }
    if (durationSeconds === null || durationSeconds === 0) {
      // D-438 : durée non renseignée, phase conservée.
      missing.push(id);
      continue;
    }
    if (typeof durationSeconds !== "number" || !Number.isInteger(durationSeconds) || durationSeconds < WORK_PHASE_LIMITS.durationMin) {
      return invalidPhases("malformed work phase duration");
    }
    sum += durationSeconds;
  }
  // D-608 (D-573 point 6) : son désactivé — clé absente, ou `true` seulement.
  if ((workPhases as Record<string, unknown>[]).some((phase) => phase.soundOff !== undefined && phase.soundOff !== true)) {
    return invalidPhases("malformed work phase sound");
  }
  if (missing.length > 0) {
    return { kind: "MISSING", phaseIds: missing };
  }
  // D-446 : seule la durée du motif est bornée ; la Cible n'est plus comparée à Σ.
  const bounds = WORK_PATTERN_DURATION_BOUNDS;
  if (sum < bounds.min || sum > bounds.max) {
    return { kind: "INVALID", reason: "work phases sum out of range", sumOutOfRange: true };
  }
  return null;
}

/** Raison lisible d'un écart (messages d'erreur de données). */
function workPhasesProblemReason(problem: WorkPhasesProblem): string {
  return problem.kind === "MISSING" ? `missing work phase duration (${problem.phaseIds.join(", ")})` : problem.reason;
}

function targetBounds(mode: ExecutionMode): Bounds {
  if (mode === "DISTANCE") return { min: 0, max: DISTANCE_BOUNDS_MICROMETRES.max };
  return mode === "DURATION" ? EXECUTION_BOUNDS.durationTarget : EXECUTION_BOUNDS.repetitionTarget;
}

/** Bornes de saisie d'une Cible : en Distance, 0 volontaire ou 1 m à 180 km sur la valeur exacte (conception § 2). */
function checkTargetInputBounds(mode: ExecutionMode, value: number, violations: ExecutionParametersViolation[], seriesNumber?: number): void {
  if (mode !== "DISTANCE") {
    checkInputBounds(value, "target", targetBounds(mode), violations, seriesNumber);
    return;
  }
  if (!isDistanceWithinBounds(value)) {
    violations.push({
      code: "OUT_OF_RANGE",
      field: "target",
      level: "INPUT",
      ...(seriesNumber !== undefined ? { seriesNumber } : {}),
      details: { min: DISTANCE_BOUNDS_MICROMETRES.min, max: DISTANCE_BOUNDS_MICROMETRES.max },
    });
  }
}

function isDistancePrescription(value: unknown): value is DistancePrescription {
  return (
    isRecord(value) &&
    !Array.isArray(value) &&
    isDistanceUnit(value.unit) &&
    DISTANCE_MEASUREMENTS.includes(value.measurement as DistanceMeasurement)
  );
}

function isResultMeasure(value: unknown): value is ResultMeasure {
  if (!isRecord(value) || Array.isArray(value)) return false;
  if (value.kind === "REPETITIONS") return true;
  return value.kind === "DISTANCE" && DISTANCE_MEASUREMENTS.includes(value.measurement as DistanceMeasurement);
}

/** L'exercice produit-il une distance (prescrite ou mesurée en résultat) ? */
export function producesDistance(parameters: Pick<ExecutionParametersInput, "mode" | "resultMeasure">): boolean {
  return parameters.mode === "DISTANCE" || parameters.resultMeasure?.kind === "DISTANCE";
}

/**
 * Invariants v6 (structurels) : prescription présente si et seulement si le Mode est `DISTANCE` ; mesure du résultat en Durée à
 * l'objectif seulement ; unité du résultat seulement quand l'exercice produit une distance.
 */
function checkDistanceFields(raw: Record<string, unknown>, mode: unknown, violations: ExecutionParametersViolation[]): void {
  if (mode === "DISTANCE") {
    if (raw.distance === undefined || raw.distance === null) {
      violations.push({ code: "REQUIRED", field: "distance", level: "STRUCTURE" });
    } else if (!isDistancePrescription(raw.distance)) {
      violations.push({ code: "UNRECOGNIZED", field: "distance", level: "STRUCTURE" });
    }
  } else if (raw.distance !== undefined) {
    violations.push({ code: "UNRECOGNIZED", field: "distance", level: "STRUCTURE" });
  }
  if (raw.resultMeasure !== undefined) {
    // Recette du 07/12/2026 : admise en Durée dès qu'une série n'est pas à l'échec (séries variables en cours de saisie comprises).
    const atTarget = mode === "DURATION" && stopConditionOf(raw as unknown as ExecutionParametersInput) !== "FAILURE";
    if (!isResultMeasure(raw.resultMeasure) || !atTarget) {
      violations.push({ code: "UNRECOGNIZED", field: "resultMeasure", level: "STRUCTURE" });
    }
  }
  if (raw.resultDistanceUnit !== undefined) {
    const distanceProduced = mode === "DISTANCE" || (isResultMeasure(raw.resultMeasure) && raw.resultMeasure.kind === "DISTANCE");
    if (!isDistanceUnit(raw.resultDistanceUnit) || !distanceProduced) {
      violations.push({ code: "UNRECOGNIZED", field: "resultDistanceUnit", level: "STRUCTURE" });
    }
  }
}

/**
 * Contrôle structurel d'une Cible : `kind` connu, `NUMBER` entier ≥ 0 (PRE-9 B.3, COMP §3 ; ≥ 1
 * auparavant), `UNSET` interdit (H25).
 */
function checkStructuralTarget(
  value: unknown,
  violations: ExecutionParametersViolation[],
  seriesNumber?: number,
): value is SeriesTarget {
  const withSeries = seriesNumber !== undefined ? { seriesNumber } : {};
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    violations.push({ code: "UNRECOGNIZED", field: "target", level: "STRUCTURE", ...withSeries });
    return false;
  }
  const kind = (value as { kind?: unknown }).kind;
  if (!TARGET_KINDS.includes(kind as SeriesTargetKind)) {
    violations.push({ code: "UNRECOGNIZED", field: "target", level: "STRUCTURE", ...withSeries });
    return false;
  }
  if (kind === "UNSET") {
    // Cible à renseigner, héritée comprise : bloque ✓ et `Terminer` (H25, AC7).
    violations.push({ code: "REQUIRED", field: "target", level: "STRUCTURE", ...withSeries });
    return false;
  }
  if (kind === "NUMBER") {
    return checkStructuralNumber((value as { value?: unknown }).value, "target", violations, {
      min: EXECUTION_BOUNDS.durationTarget.min,
      ...(seriesNumber !== undefined ? { seriesNumber } : {}),
    });
  }
  return true;
}

function baselineOf(baseline: ExecutionValidationBaseline): ExecutionParametersInput | null {
  return baseline === "STORAGE" ? null : baseline;
}

/**
 * Validation d'enregistrement UNIQUE (AD-13, FR-18-03) : ✓ de la Feuille et
 * `Terminer` avec la ligne de base relue à l'ouverture de l'Éditeur (`null`
 * en création) ; `Continuer` de Séance et repositories avec `"STORAGE"`.
 * Agrège toutes les violations, ne lève jamais.
 *
 * - Niveau structurel, toujours appliqué : forme et types, nombres entiers
 *   non négatifs (Q28), Mode à deux valeurs, `kind` connus, au moins une
 *   Série, aucune Cible `UNSET`. Aucune borne haute (P44 amendée par Q28).
 * - Niveau saisie (hors `"STORAGE"`) : bornes d'`EXECUTION_BOUNDS`,
 *   appliquées champ par champ aux seules valeurs différentes de la ligne de
 *   base ; une Cible n'est tolérée que si le Mode est celui de la base (H25).
 *   Sans `options.baselineRowIndexes` (Éditeur, `Terminer`, Catalogue), les
 *   Séries sont alignées par VALEUR puis par rang (`alignRowsToBaseline`) :
 *   une ligne historique déplacée sans modification reste tolérée. Story 3.2
 *   (AC12, AD-13) : le Brouillon de la Feuille fournit, pour chaque Série
 *   effective, le rang de sa ligne de base selon l'IDENTITÉ de la ligne
 *   (`null` : ligne nouvelle, sans base, les bornes s'y appliquent).
 *
 * PRE-5 (AD-19, AD-20) : `loadEnabled` booléen et chaque `loadKg` valide
 * (`isValidLoadKg`) au niveau structurel seulement ; invariant des phases
 * (`workPhasesProblem`) au niveau structurel, sans tolérance de ligne de base.
 * PRE-7 (A1.1, D-438) : une durée de phase manquante (0) donne une violation
 * `REQUIRED` `workPhases` portant son `phaseId`, une par phase ; aucune phase
 * n'est retirée.
 *
 * Succès : paramètres EFFECTIFS normalisés (N=1, côté non renseigné →
 * `UNILATERAL`).
 */
export function validateForSave(
  input: ExecutionParametersInput,
  baseline: ExecutionValidationBaseline,
  options: ExecutionValidationOptions = {},
): ExecutionParametersResult {
  const violations: ExecutionParametersViolation[] = [];
  // Entrée absente ou non objet : violation structurelle, jamais une exception (contrat AD-13).
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ok: false, violations: [{ code: "REQUIRED", field: "mode", level: "STRUCTURE" }] };
  }
  const raw = input as unknown as Record<string, unknown>;
  const checkInput = baseline !== "STORAGE";
  const base = baselineOf(baseline);

  if (raw.version !== EXECUTION_PARAMETERS_VERSION) {
    violations.push({ code: "UNRECOGNIZED", field: "version", level: "STRUCTURE" });
  }
  const mode = raw.mode;
  const modeValid = EXECUTION_MODES.includes(mode as ExecutionMode);
  if (mode === null || mode === undefined) {
    violations.push({ code: "REQUIRED", field: "mode", level: "STRUCTURE" });
  } else if (!modeValid) {
    violations.push({ code: "UNRECOGNIZED", field: "mode", level: "STRUCTURE" });
  }
  const sideMode = raw.sideMode === null || raw.sideMode === undefined ? "UNILATERAL" : raw.sideMode;
  if (!isSideMode(sideMode)) {
    violations.push({ code: "UNRECOGNIZED", field: "sideMode", level: "STRUCTURE" });
  }
  if (!SIDE_ORDERS.includes(raw.sideOrder as SideOrder)) {
    violations.push({ code: "UNRECOGNIZED", field: "sideOrder", level: "STRUCTURE" });
  }
  if (isWellFormedSeries(raw.series)) {
    checkDistanceFields(raw, mode, violations);
  }
  // PRE-5 (AD-19) : l'activation de la charge est un booléen obligatoire.
  if (raw.loadEnabled === null || raw.loadEnabled === undefined) {
    violations.push({ code: "REQUIRED", field: "loadEnabled", level: "STRUCTURE" });
  } else if (typeof raw.loadEnabled !== "boolean") {
    violations.push({ code: "UNRECOGNIZED", field: "loadEnabled", level: "STRUCTURE" });
  }

  // Champs communs : structure, puis bornes de saisie si la valeur diffère de la base.
  const commonFields = [
    ["sideRecoverySeconds", EXECUTION_BOUNDS.sideRecoverySeconds],
    ["cadenceBeepIntervalSeconds", EXECUTION_BOUNDS.cadenceBeepIntervalSeconds],
    ["countdownSeconds", EXECUTION_BOUNDS.countdownSeconds],
    ["endSeconds", EXECUTION_BOUNDS.endSeconds],
  ] as const;
  for (const [field, bounds] of commonFields) {
    const value = raw[field];
    if (checkStructuralNumber(value, field, violations) && checkInput) {
      const baseValue = base ? (base as Record<string, unknown>)[field] : undefined;
      if (baseValue !== value) {
        checkInputBounds(value, field, bounds, violations);
      }
    }
  }

  // Séries.
  const series = raw.series as Record<string, unknown> | null | undefined;
  const baseRows = base && isWellFormedSeries(base.series) ? seriesRowsOf(base) : [];
  const baseCount = base && isWellFormedSeries(base.series) ? seriesCountOf(base) : null;
  const targetToleratedMode = base !== null && base.mode === mode;
  // Rang de la ligne de base de chaque Série : identité fournie par la Feuille (gardée), sinon valeur puis rang.
  const alignmentFor = (rows: readonly unknown[]): readonly (number | null)[] =>
    options.baselineRowIndexes !== undefined
      ? guardedBaselineIndexes(options.baselineRowIndexes, rows.length, baseRows.length)
      : alignRowsToBaseline(rows, baseRows);

  const checkRow = (rowValue: unknown, baseIndex: number | null, seriesNumber: number | undefined) => {
    if (typeof rowValue !== "object" || rowValue === null || Array.isArray(rowValue)) {
      violations.push({
        code: "UNRECOGNIZED",
        field: "series",
        level: "STRUCTURE",
        ...(seriesNumber !== undefined ? { seriesNumber } : {}),
      });
      return;
    }
    const row = rowValue as { target?: unknown; pauseSeconds?: unknown; loadKg?: unknown };
    const baseRow = baseIndex === null ? undefined : baseRows[baseIndex];
    if (checkStructuralTarget(row.target, violations, seriesNumber) && checkInput && modeValid) {
      const target = row.target as SeriesTarget;
      const tolerated = targetToleratedMode && baseRow !== undefined && targetsEqual(baseRow.target, target);
      if (target.kind === "NUMBER" && !tolerated) {
        checkTargetInputBounds(mode as ExecutionMode, target.value, violations, seriesNumber);
      }
    }
    if (
      checkStructuralNumber(row.pauseSeconds, "pauseSeconds", violations, {
        ...(seriesNumber !== undefined ? { seriesNumber } : {}),
      }) &&
      checkInput
    ) {
      if (baseRow === undefined || baseRow.pauseSeconds !== row.pauseSeconds) {
        checkInputBounds(row.pauseSeconds as number, "pauseSeconds", EXECUTION_BOUNDS.pauseSeconds, violations, seriesNumber);
      }
    }
    // PRE-5 (AD-19) : charge contrôlée au seul niveau structurel, sans ligne de base ni borne de saisie.
    checkStructuralLoad(row.loadKg, violations, seriesNumber);
  };

  // PRE-5 (AD-20, FR-3) : invariant des phases, structurel, sans tolérance de ligne de base.
  // PRE-7 (D-446) : appliqué au motif commun, en séries identiques comme variables.
  const checkWorkPhases = (workPhases: unknown) => {
    if (workPhases === null || workPhases === undefined) {
      violations.push({ code: "REQUIRED", field: "workPhases", level: "STRUCTURE" });
    } else if (!Array.isArray(workPhases)) {
      violations.push({ code: "UNRECOGNIZED", field: "workPhases", level: "STRUCTURE" });
    } else {
      const problem = workPhasesProblem(workPhases);
      if (problem !== null && problem.kind === "MISSING") {
        // PRE-7 (A1.1, D-438, MFN/AC15, AC25) : une violation par durée manquante, la phase
        // restant présente ; ✓ et enregistrement de l'Exercice édité refusés.
        for (const phaseId of problem.phaseIds) {
          violations.push({ code: "REQUIRED", field: "workPhases", level: "STRUCTURE", phaseId });
        }
      } else if (problem !== null) {
        // PRE-5 (story 2.1, FR-3) : une somme hors de 1..3535 rend ✓ indisponible ; la
        // violation porte alors les bornes de la somme, comme une durée de série invalide.
        const { min, max } = WORK_PATTERN_DURATION_BOUNDS;
        violations.push({
          code: "OUT_OF_RANGE",
          field: "workPhases",
          level: "STRUCTURE",
          ...(problem.sumOutOfRange === true ? { details: { min, max } } : {}),
        });
      }
    }
  };

  let count: number | null = null;
  if (typeof series !== "object" || series === null || Array.isArray(series)) {
    violations.push({ code: "UNRECOGNIZED", field: "series", level: "STRUCTURE" });
  } else if (series.kind === "UNIFORM") {
    if (checkStructuralNumber(series.count, "seriesCount", violations, { min: 1 })) {
      count = series.count as number;
    }
    // En uniforme, une seule Cible et une seule Pause communes : signalées une fois.
    const common = { target: series.target, pauseSeconds: series.pauseSeconds, loadKg: series.loadKg };
    checkRow(common, alignmentFor([common])[0] ?? null, undefined);
    checkWorkPhases(series.workPhases);
  } else if (series.kind === "VARIABLE") {
    if (!Array.isArray(series.rows) || series.rows.length === 0) {
      violations.push({ code: "REQUIRED", field: "series", level: "STRUCTURE" });
    } else {
      count = series.rows.length;
      const alignment = alignmentFor(series.rows);
      series.rows.forEach((row: unknown, index: number) => checkRow(row, alignment[index] ?? null, index + 1));
    }
    checkWorkPhases(series.workPhases);
  } else {
    violations.push({ code: "UNRECOGNIZED", field: "series", level: "STRUCTURE" });
  }
  if (count !== null && checkInput && count !== baseCount) {
    checkInputBounds(count, "seriesCount", EXECUTION_BOUNDS.seriesCount, violations);
  }
  // PRE-9 (B.3, COMP §3, ARB-10) : volume total non nul, aux deux niveaux. Une Cible à l'échec
  // n'est pas un volume nul (« ne pas assimiler l'absence de durée calculable à un volume nul »).
  if (count !== null && isWellFormedSeries(series)) {
    violations.push(...zeroVolumeViolations(series as ExecutionSeries));
  }

  if (violations.length > 0) {
    return { ok: false, violations };
  }
  const normalized = normalizeEffective({ ...input, sideMode: sideMode as SideMode });
  return { ok: true, value: { ...normalized, mode: mode as ExecutionMode, sideMode: sideMode as SideMode } };
}

/**
 * PRE-9 (B.3, COMP §3 l.40, ARB-10) : violations `ZERO_VOLUME` d'un Exercice dont toutes les Cibles
 * sont des nombres nuls ; aucune si une Cible est positive, à l'échec ou à renseigner (le tiret a
 * déjà sa propre violation `REQUIRED`).
 */
export function zeroVolumeViolations(series: ExecutionSeries): readonly ExecutionParametersViolation[] {
  if (series.kind === "UNIFORM") {
    return isZeroTarget(series.target) ? [{ code: "ZERO_VOLUME", field: "target", level: "STRUCTURE" }] : [];
  }
  const rows = series.rows as readonly { readonly target?: unknown }[];
  if (rows.length === 0 || !rows.every((row) => isZeroTarget(row?.target))) {
    return [];
  }
  return rows.map((_, index) => ({ code: "ZERO_VOLUME", field: "target", level: "STRUCTURE", seriesNumber: index + 1 }));
}

/** Cible numérique nulle (COMP §3 : « participation volontairement absente »). */
export function isZeroTarget(candidate: unknown): boolean {
  return isRecord(candidate) && candidate.kind === "NUMBER" && candidate.value === 0;
}

function isWellFormedSeries(series: unknown): series is ExecutionSeries {
  if (typeof series !== "object" || series === null) {
    return false;
  }
  const value = series as { kind?: unknown; rows?: unknown; count?: unknown };
  return (
    (value.kind === "UNIFORM" && typeof value.count === "number" && value.count >= 1) ||
    (value.kind === "VARIABLE" && Array.isArray(value.rows))
  );
}

// --- Formats canoniques v2 (figé) et v3 (AD-3, AD-18) --------------------------

function encodeTarget(target: SeriesTarget): Record<string, unknown> {
  return target.kind === "NUMBER" ? { kind: "NUMBER", value: target.value } : { kind: target.kind };
}

/**
 * Sérialisation canonique v2 (AD-3, FR-18-02) : mêmes clés et même ordre que
 * le sérialiseur v1 de PRE-3, `JSON.stringify` sans espace ; seuls `version`
 * et l'encodage de la Cible changent. Aucune identité de ligne, Réserve,
 * mémoire de Mode, phrase ni total ; aucun Bip par Série (P22).
 *
 * PRE-5 (AD-18) : SANS appelant de production, réservé aux tests de parité de
 * `migration010` (AD-10) ; écrit le littéral 2 (`EXECUTION_PARAMETERS_V2`).
 * Lève une erreur sur des paramètres que la v2 ne sait pas porter (phases,
 * charge active ou valeur de charge non nulle) : aucune perte silencieuse.
 */
export function serializeV2(parameters: ExecutionParameters): string {
  const { series } = parameters;
  const loads = series.kind === "UNIFORM" ? [series.loadKg] : series.rows.map((row) => row.loadKg);
  if (
    parameters.loadEnabled ||
    loads.some((loadKg) => loadKg !== 0) ||
    series.workPhases.length > 0
  ) {
    throw new Error("serializeV2 cannot carry work phases or a load (AD-18).");
  }
  const encoded =
    series.kind === "UNIFORM"
      ? {
          kind: "UNIFORM",
          count: series.count,
          target: encodeTarget(series.target),
          pauseSeconds: series.pauseSeconds,
        }
      : {
          kind: "VARIABLE",
          rows: series.rows.map((row) => ({ target: encodeTarget(row.target), pauseSeconds: row.pauseSeconds })),
        };
  return JSON.stringify({
    version: EXECUTION_PARAMETERS_V2,
    mode: parameters.mode,
    series: encoded,
    sideMode: parameters.sideMode,
    sideOrder: parameters.sideOrder,
    sideRecoverySeconds: parameters.sideRecoverySeconds,
    cadenceBeepIntervalSeconds: parameters.cadenceBeepIntervalSeconds,
    countdownSeconds: parameters.countdownSeconds,
    endSeconds: parameters.endSeconds,
  });
}

/**
 * PRE-5 (AD-18, FR-39) — SEUL écrivain des repositories et de l'Instantané.
 * Forme v3 : clés et ordre de la v2, `JSON.stringify` sans espace, plus
 * `"loadEnabled"` à la racine après `"endSeconds"`, `"loadKg"` et
 * `"workPhases"` dans l'uniforme, `"loadKg"` dans chaque ligne, TOUJOURS
 * écrits (`false`, `0` et `[]` compris). La charge est écrite sous Sans.
 */
export function serializeExecutionParameters(parameters: ExecutionParameters): string {
  return encodeResolvedParameters(parameters, EXECUTION_PARAMETERS_VERSION);
}

/** Encodage canonique de la représentation résolue (v5 : forme canonique et forme résolue des copies). */
function encodeResolvedParameters(parameters: ExecutionParameters, version: typeof EXECUTION_PARAMETERS_VERSION): string {
  const { series } = parameters;
  const encoded =
    series.kind === "UNIFORM"
      ? {
          kind: "UNIFORM",
          count: series.count,
          target: encodeTarget(series.target),
          pauseSeconds: series.pauseSeconds,
          loadKg: series.loadKg,
          workPhases: series.workPhases.map((phase) => ({
            id: phase.id,
            label: phase.label,
            durationSeconds: phase.durationSeconds,
            ...(phase.soundOff === true ? { soundOff: true } : {}),
          })),
        }
      : {
          kind: "VARIABLE",
          rows: series.rows.map((row) => ({
            target: encodeTarget(row.target),
            pauseSeconds: row.pauseSeconds,
            loadKg: row.loadKg,
            ...(row.distanceUnit !== undefined ? { distanceUnit: row.distanceUnit } : {}),
          })),
          // PRE-7 (D-446) : motif commun, après les lignes.
          workPhases: series.workPhases.map((phase) => ({
            id: phase.id,
            label: phase.label,
            durationSeconds: phase.durationSeconds,
            ...(phase.soundOff === true ? { soundOff: true } : {}),
          })),
        };
  return JSON.stringify({
    version,
    mode: parameters.mode,
    series: encoded,
    sideMode: parameters.sideMode,
    sideOrder: parameters.sideOrder,
    sideRecoverySeconds: parameters.sideRecoverySeconds,
    cadenceBeepIntervalSeconds: parameters.cadenceBeepIntervalSeconds,
    countdownSeconds: parameters.countdownSeconds,
    endSeconds: parameters.endSeconds,
    loadEnabled: parameters.loadEnabled,
    // D-607 : clé facultative, après `loadEnabled`, écrite seulement si l'objectif est renseigné.
    ...(parameters.repetitionsGoal !== undefined ? { repetitionsGoal: parameters.repetitionsGoal } : {}),
    ...encodeDistanceFields(parameters),
  });
}

/** v6 : clés de distance, facultatives, après `repetitionsGoal`, écrites seulement si présentes. */
function encodeDistanceFields(parameters: Pick<ExecutionParameters, "distance" | "resultMeasure" | "resultDistanceUnit">): Record<string, unknown> {
  return {
    ...(parameters.distance !== undefined ? { distance: { unit: parameters.distance.unit, measurement: parameters.distance.measurement } } : {}),
    ...(parameters.resultMeasure !== undefined
      ? {
          resultMeasure:
            parameters.resultMeasure.kind === "DISTANCE"
              ? { kind: "DISTANCE", measurement: parameters.resultMeasure.measurement }
              : { kind: "REPETITIONS" },
        }
      : {}),
    ...(parameters.resultDistanceUnit !== undefined ? { resultDistanceUnit: parameters.resultDistanceUnit } : {}),
  };
}

/**
 * v6 : clés de distance lues strictement, avec leurs invariants (prescription si et seulement si le Mode est `DISTANCE`, mesure du
 * résultat en Durée seulement, unité du résultat quand une distance est produite) ; v2, v3 et v5 n'en portent aucune.
 */
function readDistanceFields(
  value: Record<string, unknown>,
  mode: ExecutionMode,
  withDistance: boolean,
): Pick<ExecutionParameters, "distance" | "resultMeasure" | "resultDistanceUnit"> {
  if (!withDistance) {
    if (mode === "DISTANCE") throw new ExecutionParametersDataError("Unknown execution mode.");
    return {};
  }
  if (mode === "DISTANCE" ? !isDistancePrescription(value.distance) : value.distance !== undefined) {
    throw new ExecutionParametersDataError("Malformed distance.");
  }
  if (value.resultMeasure !== undefined && (mode !== "DURATION" || !isResultMeasure(value.resultMeasure))) {
    throw new ExecutionParametersDataError("Malformed resultMeasure.");
  }
  const distanceProduced = mode === "DISTANCE" || (isResultMeasure(value.resultMeasure) && value.resultMeasure.kind === "DISTANCE");
  if (value.resultDistanceUnit !== undefined && (!isDistanceUnit(value.resultDistanceUnit) || !distanceProduced)) {
    throw new ExecutionParametersDataError("Malformed resultDistanceUnit.");
  }
  return {
    ...(mode === "DISTANCE" ? { distance: { unit: (value.distance as DistancePrescription).unit, measurement: (value.distance as DistancePrescription).measurement } } : {}),
    ...(isResultMeasure(value.resultMeasure)
      ? { resultMeasure: value.resultMeasure.kind === "DISTANCE" ? { kind: "DISTANCE" as const, measurement: value.resultMeasure.measurement } : { kind: "REPETITIONS" as const } }
      : {}),
    ...(value.resultDistanceUnit !== undefined ? { resultDistanceUnit: value.resultDistanceUnit as DistanceUnit } : {}),
  };
}

/** D-607 : objectif de répétitions facultatif — absent ; présent, entier strictement positif (sinon erreur). */
function readRepetitionsGoal(value: Record<string, unknown>): { readonly repetitionsGoal?: number } {
  if (value.repetitionsGoal === undefined) return {};
  if (typeof value.repetitionsGoal !== "number" || !Number.isInteger(value.repetitionsGoal) || value.repetitionsGoal < 1) {
    throw new ExecutionParametersDataError("Malformed repetitionsGoal.");
  }
  return { repetitionsGoal: value.repetitionsGoal };
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function readTarget(value: unknown): SeriesTarget {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new ExecutionParametersDataError("Malformed series target.");
  }
  const target = value as { kind?: unknown; value?: unknown };
  if (target.kind === "FAILURE" || target.kind === "UNSET") {
    return { kind: target.kind };
  }
  // PRE-9 (B.3, COMP §3) : une Cible 0 est une donnée valide.
  if (target.kind === "NUMBER" && isNonNegativeInteger(target.value)) {
    return { kind: "NUMBER", value: target.value };
  }
  throw new ExecutionParametersDataError("Malformed series target.");
}

/** Cible et Pause d'une ligne (grammaire v2, reprise telle quelle par la v3). */
function readTargetAndPause(value: unknown): { readonly target: SeriesTarget; readonly pauseSeconds: number } {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new ExecutionParametersDataError("Malformed series row.");
  }
  const row = value as { target?: unknown; pauseSeconds?: unknown };
  if (!isNonNegativeInteger(row.pauseSeconds)) {
    throw new ExecutionParametersDataError("Malformed series pause.");
  }
  return { target: readTarget(row.target), pauseSeconds: row.pauseSeconds };
}

/** Charge v3, stricte (AD-18, AD-19) : absente ou invalide → `ExecutionParametersDataError`. */
/** Unité propre à une série (v6, Distance) : absente ou unité connue ; toute autre valeur est une donnée illisible. */
function readRowDistanceUnit(row: unknown, withDistance: boolean): { readonly distanceUnit?: DistanceUnit } {
  const unit = (row as { distanceUnit?: unknown }).distanceUnit;
  if (unit === undefined) return {};
  if (!withDistance || !isDistanceUnit(unit)) throw new ExecutionParametersDataError("Invalid series distance unit.");
  return { distanceUnit: unit };
}

function readLoadKg(value: unknown): number {
  if (!isValidLoadKg(value)) {
    throw new ExecutionParametersDataError("Malformed load.");
  }
  return value;
}

/** NULL ou JSON corrompu → `ExecutionParametersDataError`. */
function parseParametersJson(json: string | null | undefined): Record<string, unknown> {
  if (json === null || json === undefined) {
    throw new ExecutionParametersDataError("Execution parameters are missing.");
  }
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new ExecutionParametersDataError("Execution parameters JSON is malformed.");
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new ExecutionParametersDataError("Execution parameters JSON is malformed.");
  }
  return raw as Record<string, unknown>;
}

function unknownVersion(version: unknown): never {
  throw new ExecutionParametersDataError(`Unknown execution parameters version: ${String(version)}.`);
}

/** Champs racine communs à la v2 et à la v3 (grammaire v2 inchangée). */
function readRootFields(value: Record<string, unknown>) {
  const mode = value.mode as ExecutionMode;
  if (!EXECUTION_MODES.includes(mode)) {
    throw new ExecutionParametersDataError("Unknown execution mode.");
  }
  if (!isSideMode(value.sideMode) || !SIDE_ORDERS.includes(value.sideOrder as SideOrder)) {
    throw new ExecutionParametersDataError("Unknown side mode or order.");
  }
  for (const key of ["sideRecoverySeconds", "cadenceBeepIntervalSeconds", "countdownSeconds", "endSeconds"]) {
    if (!isNonNegativeInteger(value[key])) {
      throw new ExecutionParametersDataError(`Malformed ${key}.`);
    }
  }
  const seriesValue = value.series as Record<string, unknown> | null;
  if (typeof seriesValue !== "object" || seriesValue === null || Array.isArray(seriesValue)) {
    throw new ExecutionParametersDataError("Malformed series.");
  }
  return {
    mode,
    seriesValue,
    root: {
      sideMode: value.sideMode,
      sideOrder: value.sideOrder as SideOrder,
      sideRecoverySeconds: value.sideRecoverySeconds as number,
      cadenceBeepIntervalSeconds: value.cadenceBeepIntervalSeconds as number,
      countdownSeconds: value.countdownSeconds as number,
      endSeconds: value.endSeconds as number,
    },
  };
}

function readUniformCount(seriesValue: Record<string, unknown>): number {
  if (!isNonNegativeInteger(seriesValue.count) || seriesValue.count < 1) {
    throw new ExecutionParametersDataError("Malformed series count.");
  }
  return seriesValue.count;
}

/** Grammaire v2 inchangée ; le modèle courant porte « sans phases, charge Sans » (AD-18, SM-3). */
function readV2Object(value: Record<string, unknown>): ExecutionParameters {
  const { mode, seriesValue, root } = readRootFields(value);
  let series: ExecutionSeries;
  if (seriesValue.kind === "UNIFORM") {
    const count = readUniformCount(seriesValue);
    const row = readTargetAndPause({ target: seriesValue.target, pauseSeconds: seriesValue.pauseSeconds });
    series = { kind: "UNIFORM", count, target: row.target, pauseSeconds: row.pauseSeconds, loadKg: 0, workPhases: [] };
  } else if (seriesValue.kind === "VARIABLE" && Array.isArray(seriesValue.rows) && seriesValue.rows.length >= 1) {
    series = { kind: "VARIABLE", rows: seriesValue.rows.map((row) => ({ ...readTargetAndPause(row), loadKg: 0 })), workPhases: [] };
  } else {
    throw new ExecutionParametersDataError("Unknown series kind.");
  }
  if (mode === "DISTANCE") throw new ExecutionParametersDataError("Unknown execution mode.");
  return { version: EXECUTION_PARAMETERS_VERSION, mode, series, ...root, loadEnabled: false };
}

/** Phases lues strictement : invariant rompu (durée manquante comprise) → erreur. */
function readWorkPhases(value: unknown): WorkPhase[] {
  const problem = workPhasesProblem(value);
  if (problem !== null) {
    throw new ExecutionParametersDataError(`Malformed work phases: ${workPhasesProblemReason(problem)}.`);
  }
  return (value as WorkPhase[]).map((phase) => ({
    id: phase.id,
    label: phase.label,
    durationSeconds: phase.durationSeconds,
    ...(phase.soundOff === true ? { soundOff: true as const } : {}),
  }));
}

/**
 * Lecture stricte de la grammaire résolue (AD-18) : clé absente ou mal typée, ou invariant des
 * phases rompu → erreur. `variablePhases` : v5 (D-446), le régime variable porte `workPhases`
 * (obligatoire) ; v3, il n'en porte aucune (`[]`, clé ignorée).
 */
function readResolvedObject(value: Record<string, unknown>, variablePhases: boolean, withDistance = false): ExecutionParameters {
  const { mode, seriesValue, root } = readRootFields(value);
  if (typeof value.loadEnabled !== "boolean") {
    throw new ExecutionParametersDataError("Malformed loadEnabled.");
  }
  let series: ExecutionSeries;
  if (seriesValue.kind === "UNIFORM") {
    const count = readUniformCount(seriesValue);
    const row = readTargetAndPause({ target: seriesValue.target, pauseSeconds: seriesValue.pauseSeconds });
    const loadKg = readLoadKg(seriesValue.loadKg);
    const workPhases = readWorkPhases(seriesValue.workPhases);
    series = { kind: "UNIFORM", count, target: row.target, pauseSeconds: row.pauseSeconds, loadKg, workPhases };
  } else if (seriesValue.kind === "VARIABLE" && Array.isArray(seriesValue.rows) && seriesValue.rows.length >= 1) {
    series = {
      kind: "VARIABLE",
      rows: seriesValue.rows.map((row: unknown) => ({
        ...readTargetAndPause(row),
        loadKg: readLoadKg((row as { loadKg?: unknown }).loadKg),
        ...readRowDistanceUnit(row, withDistance),
      })),
      workPhases: variablePhases ? readWorkPhases(seriesValue.workPhases) : [],
    };
  } else {
    throw new ExecutionParametersDataError("Unknown series kind.");
  }
  return {
    version: EXECUTION_PARAMETERS_VERSION,
    mode,
    series,
    ...root,
    loadEnabled: value.loadEnabled,
    ...readRepetitionsGoal(value),
    ...readDistanceFields(value, mode, withDistance),
  };
}

/**
 * Lecteur de la v2 (AD-3, AD-18) : NULL, JSON corrompu, v1 ou toute version
 * autre que 2 → `ExecutionParametersDataError`, jamais un repli sur les
 * scalaires. Les bornes de saisie ne sont pas réappliquées : une valeur
 * héritée positive hors bornes reste lue telle quelle (H25). PRE-5 : retourne
 * le modèle courant avec `workPhases: []`, `loadEnabled: false` et `loadKg: 0`
 * partout. Seul `readExecutionParameters` l'emploie en production.
 */
export function readV2(json: string | null | undefined): ExecutionParameters {
  const value = parseParametersJson(json);
  if (value.version !== EXECUTION_PARAMETERS_V2) {
    unknownVersion(value.version);
  }
  return readV2Object(value);
}

/**
 * Lecteur de la v3 (AD-18), strict : une clé `loadEnabled`, `loadKg` ou
 * `workPhases` absente ou mal typée, ou un invariant des phases rompu (AD-20)
 * → `ExecutionParametersDataError`. Les clés inconnues sont ignorées, comme en v2.
 */
export function readV3(json: string | null | undefined): ExecutionParameters {
  const value = parseParametersJson(json);
  if (value.version !== EXECUTION_PARAMETERS_V3) {
    unknownVersion(value.version);
  }
  return readResolvedObject(value, false);
}

/**
 * PRE-5 (AD-18, FR-39, NFR-10) — SEUL lecteur des repositories et de
 * l'Instantané : version 2 → `readV2` (donnée PRE-4 ou issue de
 * `migration010`, lue « sans phases, charge Sans ») ; version 3 → `readV3` ;
 * toute autre version (une v3 lue par un build PRE-4 comprise, de l'autre
 * côté) → `ExecutionParametersDataError`, sans perte silencieuse.
 */
export function readExecutionParameters(json: string | null | undefined): ExecutionParameters {
  const value = parseParametersJson(json);
  if (value.version === EXECUTION_PARAMETERS_V2) {
    return readV2Object(value);
  }
  if (value.version === EXECUTION_PARAMETERS_V3) {
    return readResolvedObject(value, false);
  }
  if (value.version === EXECUTION_PARAMETERS_V5) {
    return readResolvedObject(value, true);
  }
  if (value.version === EXECUTION_PARAMETERS_VERSION) {
    return readResolvedObject(value, true, true);
  }
  return unknownVersion(value.version);
}

// --- Format Catalogue (PRE-7, A1.1, D-437, D-438, MFN-02 ; v5 depuis R-2) ------

/**
 * PRE-7 (A1.1, MFN-02, ch09 « contrat canonique versionné », ch12 §12.5) —
 * version de la forme CATALOGUE des paramètres d'exécution : valeurs propres à
 * un Exercice du Catalogue, sans libellé de phase. La structure des phases
 * `(id, label)` appartient au Mouvement (`Movement.ts`) ; la représentation
 * RÉSOLUE (`ExecutionParameters`, avec les libellés) reste celle des
 * copies, de la Feuille, de la phrase, des calculs et de l'Instantané.
 * PRE-7 (R-2, D-446) : version 5, durées de phases dans les deux régimes.
 * Lot 1 Distance / GPS : version 6, mêmes clés de distance que la forme résolue ; la v5 reste lue.
 */
export const CATALOG_EXECUTION_PARAMETERS_VERSION = 6 as const;

/**
 * Durée d'une phase dans la forme Catalogue (MFN-02) : associée à la phase du
 * Mouvement par `phaseId`. `null` = durée non renseignée (exercice frère
 * incomplet après une correction partagée, MFN-08) ; une durée 0 n'est jamais
 * stockée, `null` est la seule absence.
 */
export type PhaseDuration = {
  readonly phaseId: number;
  readonly durationSeconds: number | null;
};

/** Séries identiques de la forme Catalogue : `phaseDurations` remplace `workPhases` (aucun libellé). */
export type CatalogUniformSeries = Omit<UniformSeries, "workPhases"> & {
  readonly phaseDurations: readonly PhaseDuration[];
};

/** PRE-7 (D-446, R-2) : séries variables de la forme Catalogue v5, motif commun compris. */
export type CatalogVariableSeries = Omit<VariableSeries, "workPhases"> & {
  readonly phaseDurations: readonly PhaseDuration[];
};

export type CatalogExecutionSeries = CatalogUniformSeries | CatalogVariableSeries;

/** Paramètres Catalogue v5 : mêmes champs racine que la forme résolue, séries Catalogue. */
export type CatalogExecutionParameters = Omit<ExecutionParameters, "version" | "series"> & {
  readonly version: typeof CATALOG_EXECUTION_PARAMETERS_VERSION;
  readonly series: CatalogExecutionSeries;
};

/**
 * Invariant des durées de phases de la forme Catalogue (MFN-02, MFN-08,
 * D-430) : liste (vide = « Aucune », toujours valide) ; sinon au plus 6
 * entrées, `phaseId` entier ≥ 1 unique, durée entière ≥ 1 s ou `null`
 * (exercice frère incomplet, aucun total inventé). Toutes renseignées : Σ
 * (durée du motif) dans 1..3535, borne de D-430 conservée par D-446 pour le
 * motif. Partagé par le sérialiseur, le lecteur Catalogue et la résolution
 * (`Movement.ts`). Retourne la raison d'un écart, `null` si l'invariant tient.
 *
 * PRE-7 (D-446) : les exigences « Mode `DURATION` », « liste incomplète ⇒
 * Cible `UNSET` » et « liste complète ⇒ Cible `NUMBER` = Σ » sont retirées :
 * la Cible est indépendante du motif (Répétitions, À l'échec ou durée saisie) ;
 * le Mode n'est plus un paramètre ; la Cible n'est plus contrôlée ici (R-2).
 */
export function phaseDurationsProblem(phaseDurations: unknown): string | null {
  if (!Array.isArray(phaseDurations)) {
    return "phase durations are not a list";
  }
  if (phaseDurations.length === 0) {
    return null;
  }
  if (phaseDurations.length > WORK_PHASE_LIMITS.maxCount) {
    return "too many phase durations";
  }
  const ids = new Set<number>();
  let sum = 0;
  let incomplete = false;
  for (const entry of phaseDurations as unknown[]) {
    if (!isRecord(entry) || Array.isArray(entry)) {
      return "malformed phase duration";
    }
    const { phaseId, durationSeconds } = entry as { phaseId?: unknown; durationSeconds?: unknown };
    if (typeof phaseId !== "number" || !Number.isInteger(phaseId) || phaseId < 1 || ids.has(phaseId)) {
      return "malformed or duplicated phase id";
    }
    ids.add(phaseId);
    if (durationSeconds === null) {
      incomplete = true;
      continue;
    }
    if (typeof durationSeconds !== "number" || !Number.isInteger(durationSeconds) || durationSeconds < WORK_PHASE_LIMITS.durationMin) {
      return "malformed phase duration value";
    }
    sum += durationSeconds;
  }
  if (incomplete) {
    // D-446 : la Cible d'un frère incomplet est conservée telle quelle (aucun total inventé).
    return null;
  }
  const bounds = WORK_PATTERN_DURATION_BOUNDS;
  if (sum < bounds.min || sum > bounds.max) {
    return "phase durations sum out of range";
  }
  return null;
}

/**
 * Sérialisation canonique Catalogue v5 (MFN-02, D-446) : clés et ordre de la forme
 * résolue, `JSON.stringify` sans espace ; dans les deux régimes, `"phaseDurations"`
 * (couples `phaseId`, `durationSeconds`, `null` compris) remplace `"workPhases"`.
 * Lève une erreur si l'invariant `phaseDurationsProblem` est rompu : une durée 0
 * ou une identité dupliquée n'est jamais écrite.
 */
export function serializeCatalogExecutionParameters(parameters: CatalogExecutionParameters): string {
  const { series } = parameters;
  const problem = phaseDurationsProblem(series.phaseDurations);
  if (problem !== null) {
    throw new Error(`serializeCatalogExecutionParameters: ${problem} (MFN-02).`);
  }
  const phaseDurations = series.phaseDurations.map((entry) => ({
    phaseId: entry.phaseId,
    durationSeconds: entry.durationSeconds,
  }));
  const encoded =
    series.kind === "UNIFORM"
      ? {
          kind: "UNIFORM",
          count: series.count,
          target: encodeTarget(series.target),
          pauseSeconds: series.pauseSeconds,
          loadKg: series.loadKg,
          phaseDurations,
        }
      : {
          kind: "VARIABLE",
          rows: series.rows.map((row) => ({
            target: encodeTarget(row.target),
            pauseSeconds: row.pauseSeconds,
            loadKg: row.loadKg,
            ...(row.distanceUnit !== undefined ? { distanceUnit: row.distanceUnit } : {}),
          })),
          phaseDurations,
        };
  return JSON.stringify({
    version: CATALOG_EXECUTION_PARAMETERS_VERSION,
    mode: parameters.mode,
    series: encoded,
    sideMode: parameters.sideMode,
    sideOrder: parameters.sideOrder,
    sideRecoverySeconds: parameters.sideRecoverySeconds,
    cadenceBeepIntervalSeconds: parameters.cadenceBeepIntervalSeconds,
    countdownSeconds: parameters.countdownSeconds,
    endSeconds: parameters.endSeconds,
    loadEnabled: parameters.loadEnabled,
    ...encodeDistanceFields(parameters),
  });
}

/** Durées de phases lues strictement (`phaseDurationsProblem`), dans les deux régimes (D-446). */
function readPhaseDurations(value: unknown): PhaseDuration[] {
  const problem = phaseDurationsProblem(value);
  if (problem !== null) {
    throw new ExecutionParametersDataError(`Malformed phase durations: ${problem}.`);
  }
  return (value as PhaseDuration[]).map((entry) => ({ phaseId: entry.phaseId, durationSeconds: entry.durationSeconds }));
}

/**
 * Lecteur Catalogue STRICT (MFN-02, ch09 : « une version inconnue ne doit jamais être
 * rabattue silencieusement sur une durée scalaire ») : NULL, JSON corrompu,
 * toute version autre que 5 (v4 comprise, R-2), clé `loadEnabled`, `loadKg`
 * ou `phaseDurations` absente ou mal typée (dans les deux régimes, D-446),
 * invariant `phaseDurationsProblem` rompu (durée 0, phase dupliquée…) →
 * `ExecutionParametersDataError`, jamais un repli. Grammaire racine, Cible, Pause
 * et charge identiques à la forme résolue ; les clés inconnues sont ignorées.
 */
export function readCatalogExecutionParameters(json: string | null | undefined): CatalogExecutionParameters {
  const value = parseParametersJson(json);
  if (value.version !== CATALOG_EXECUTION_PARAMETERS_VERSION && value.version !== EXECUTION_PARAMETERS_V5) {
    unknownVersion(value.version);
  }
  const { mode, seriesValue, root } = readRootFields(value);
  const distanceFields = readDistanceFields(value, mode, value.version === CATALOG_EXECUTION_PARAMETERS_VERSION);
  if (typeof value.loadEnabled !== "boolean") {
    throw new ExecutionParametersDataError("Malformed loadEnabled.");
  }
  let series: CatalogExecutionSeries;
  if (seriesValue.kind === "UNIFORM") {
    const count = readUniformCount(seriesValue);
    const row = readTargetAndPause({ target: seriesValue.target, pauseSeconds: seriesValue.pauseSeconds });
    const loadKg = readLoadKg(seriesValue.loadKg);
    const phaseDurations = readPhaseDurations(seriesValue.phaseDurations);
    series = { kind: "UNIFORM", count, target: row.target, pauseSeconds: row.pauseSeconds, loadKg, phaseDurations };
  } else if (seriesValue.kind === "VARIABLE" && Array.isArray(seriesValue.rows) && seriesValue.rows.length >= 1) {
    series = {
      kind: "VARIABLE",
      rows: seriesValue.rows.map((row: unknown) => ({
        ...readTargetAndPause(row),
        loadKg: readLoadKg((row as { loadKg?: unknown }).loadKg),
        ...readRowDistanceUnit(row, distanceFields.distance !== undefined),
      })),
      phaseDurations: readPhaseDurations(seriesValue.phaseDurations),
    };
  } else {
    throw new ExecutionParametersDataError("Unknown series kind.");
  }
  return { version: CATALOG_EXECUTION_PARAMETERS_VERSION, mode, series, ...root, loadEnabled: value.loadEnabled, ...distanceFields };
}

// --- Forme résolue des copies (PRE-7, A1.2, D-437, D-440, MFN-02 ; v5 depuis R-2) ---

/**
 * PRE-7 (A1.2, ch12 « Architecture cible MFN » : « phases résolues dans les
 * copies ») — version de la forme RÉSOLUE persistée par les copies de Séance
 * (`activities.execution_parameters`) après la migration 012 : grammaire
 * canonique (libellés de phases compris). La colonne détermine la forme :
 * la table des définitions du Catalogue porte la forme Catalogue, `activities` la forme
 * résolue. PRE-7 (R-2, D-446) : version 5, égale à la version canonique en
 * mémoire ; les deux formes ne se distinguent plus par leur numéro, seulement
 * par la colonne (phases avec libellés ou durées par `phaseId`).
 */
export const RESOLVED_EXECUTION_PARAMETERS_VERSION = EXECUTION_PARAMETERS_VERSION;

/**
 * Écrivain STRICT de la forme résolue v5 (MFN-02, D-438) : clés et ordre de
 * `serializeExecutionParameters`. Lève si l'invariant des phases
 * est rompu, durée manquante comprise : une copie de Séance n'est produite que
 * d'une résolution exécutable (ch11 « refuser les exercices incomplets ») ; un
 * exercice frère incomplet ne persiste que sous la forme Catalogue.
 */
export function serializeResolvedExecutionParameters(parameters: ExecutionParameters): string {
  const problem = workPhasesProblem(parameters.series.workPhases);
  if (problem !== null) {
    throw new Error(`serializeResolvedExecutionParameters: ${workPhasesProblemReason(problem)} (MFN-02).`);
  }
  return encodeResolvedParameters(parameters, RESOLVED_EXECUTION_PARAMETERS_VERSION);
}

/**
 * Lecteur STRICT de la forme résolue v5 (D-440 : aucune lecture v2/v3 dans la
 * persistance après 012 ; R-2 : ni v4) : NULL, JSON corrompu, toute version autre
 * que 5, et toute violation de la grammaire (`readResolvedObject`, invariant des
 * phases compris ; une forme Catalogue, sans `workPhases`, est refusée) →
 * `ExecutionParametersDataError`.
 */
export function readResolvedExecutionParameters(json: string | null | undefined): ExecutionParameters {
  const value = parseParametersJson(json);
  if (value.version !== RESOLVED_EXECUTION_PARAMETERS_VERSION && value.version !== EXECUTION_PARAMETERS_V5) {
    unknownVersion(value.version);
  }
  return readResolvedObject(value, true, value.version === RESOLVED_EXECUTION_PARAMETERS_VERSION);
}

/**
 * Invariant des phases RÉSOLUES (v3), exposé pour la résolution Catalogue
 * (`Movement.ts`) : raison d'un écart, `null` s'il tient. Une durée manquante
 * (0) y est un écart. D-446 : ni le Mode ni la Cible n'y entrent plus.
 */
export function resolvedWorkPhasesProblem(workPhases: unknown): string | null {
  const problem = workPhasesProblem(workPhases);
  return problem === null ? null : workPhasesProblemReason(problem);
}

// --- Projection scalaire unique (AD-3) ---------------------------------------

/** Colonnes scalaires historiques d'un Exercice, dérivées des paramètres. */
export type ScalarProjection = {
  readonly executionMode: ExecutionMode;
  readonly durationSeconds: number | null;
  readonly repetitionCount: number | null;
  readonly seriesCount: number;
  readonly pauseSeconds: number;
  readonly sideMode: SideMode;
  readonly sideRecoverySeconds: number;
};

/**
 * Projection scalaire UNIQUE (AD-3), appliquée par le mapping d'écriture des
 * repositories juste avant `INSERT`/`UPDATE` (et reproduite telle quelle,
 * figée, par `migration010`) : Cible de la PREMIÈRE ligne effective si elle
 * est `NUMBER`, sinon NULL — on ne cherche jamais la Cible numérique
 * suivante. Les colonnes scalaires ne sont jamais relues comme source.
 */
export function projectScalars(parameters: ExecutionParameters): ScalarProjection {
  const effective = normalizeEffective(parameters);
  const first = seriesRowsOf(effective)[0]!;
  // PRE-9 (B.3, COMP §3) : une première Cible 0 se projette NULL, comme une Cible non numérique —
  // les colonnes historiques (CHECK de `migration014` : durée 1..5999, répétitions ≥ 1) ne sont
  // jamais relues comme source ; la Cible 0 vit dans `execution_parameters`. Aucune migration.
  const value = first.target.kind === "NUMBER" && first.target.value > 0 ? first.target.value : null;
  return {
    executionMode: effective.mode,
    durationSeconds: effective.mode === "DURATION" ? value : null,
    repetitionCount: effective.mode === "REPETITIONS" ? value : null,
    seriesCount: seriesCountOf(effective),
    pauseSeconds: first.pauseSeconds,
    sideMode: effective.sideMode,
    sideRecoverySeconds: effective.sideRecoverySeconds,
  };
}

// --- Brouillon, égalité, copie -------------------------------------------------

/** Défauts Profil copiés au moment réel de la création (P3-10) — jamais relus ensuite. */
export type ExecutionProfileDefaults = {
  readonly countdownSeconds: number;
  readonly endSeconds: number;
};

/**
 * Brouillon de création (v13 §6) : Série 1 à Cible à renseigner, Pause 0 s, Bip 0 ; Compte à
 * rebours et Fin copiés du Profil. Aucune Cible inventée. PRE-5 (AD-19, AD-20) : charge Sans, 0 kg,
 * aucune phase.
 *
 * Recette iPhone du 29/10/2026 (Hermann : « Sélectionner par défaut Durée, Sans (changement de
 * côté) ») : Mode Durée et changement de côté Sans (`UNILATERAL`) présélectionnés. [Remplace « Mode
 * et côté non renseignés » de v13 §6 pour les seuls NOUVEAUX Exercices ; les paramètres déjà
 * enregistrés ne sont ni relus ni réécrits.] La Cible reste à renseigner.
 */
export function createEmptyExecutionParameters(defaults: ExecutionProfileDefaults): ExecutionParametersInput {
  return {
    version: EXECUTION_PARAMETERS_VERSION,
    mode: "DURATION",
    series: { kind: "UNIFORM", count: 1, target: unsetTarget(), pauseSeconds: 0, loadKg: 0, workPhases: [] },
    sideMode: "UNILATERAL",
    sideOrder: "BY_SIDE",
    sideRecoverySeconds: 0,
    cadenceBeepIntervalSeconds: 0,
    countdownSeconds: defaults.countdownSeconds,
    endSeconds: defaults.endSeconds,
    loadEnabled: false,
  };
}

/**
 * D-606 (D-571 de la branche de documentation, Hermann, 25/11/2026 ; Formats § 9.8) : paramètres d’un nouvel exercice libre — objectif
 * « À l’objectif » (Cible à renseigner). Le reste comme `createEmptyExecutionParameters`. Un Mouvement à phases garde la Durée
 * (`repriseExecutionParameters`). [Mode Durée par défaut (recette du 29/10/2026) — remplacé pour l’exercice libre.]
 * D-689 (Hermann, 14/12/2026 : « aucun mode ne doit être sélectionné par défaut à la création d'un exercice ») : Mode non renseigné.
 * [Mode Répétitions par défaut (D-606) — remplacé.]
 */
export function createFreeExerciseParameters(defaults: ExecutionProfileDefaults): ExecutionParametersInput {
  return { ...createEmptyExecutionParameters(defaults), mode: null };
}

function workPhasesEqual(a: readonly WorkPhase[], b: readonly WorkPhase[]): boolean {
  return (
    a.length === b.length &&
    a.every(
      (phase, index) =>
        phase.id === b[index]!.id &&
        phase.label === b[index]!.label &&
        phase.durationSeconds === b[index]!.durationSeconds &&
        phase.soundOff === b[index]!.soundOff,
    )
  );
}

/**
 * Comparaison structurelle exacte (garde d'abandon, copie, égalité de brouillon), Cibles comparées par `kind`/`value`.
 * PRE-5 (AD-19, AD-20, FR-41) : `loadEnabled`, `loadKg` (uniforme et lignes) et `workPhases` (avec `id`) compris.
 */
export function executionParametersEqual(
  a: ExecutionParametersInput | null | undefined,
  b: ExecutionParametersInput | null | undefined,
): boolean {
  if (!a || !b) {
    return !a && !b;
  }
  if (
    a.version !== b.version ||
    a.mode !== b.mode ||
    a.sideMode !== b.sideMode ||
    a.sideOrder !== b.sideOrder ||
    a.sideRecoverySeconds !== b.sideRecoverySeconds ||
    a.cadenceBeepIntervalSeconds !== b.cadenceBeepIntervalSeconds ||
    a.countdownSeconds !== b.countdownSeconds ||
    a.endSeconds !== b.endSeconds ||
    a.loadEnabled !== b.loadEnabled ||
    a.repetitionsGoal !== b.repetitionsGoal ||
    a.distance?.unit !== b.distance?.unit ||
    a.distance?.measurement !== b.distance?.measurement ||
    a.resultMeasure?.kind !== b.resultMeasure?.kind ||
    (a.resultMeasure?.kind === "DISTANCE" && b.resultMeasure?.kind === "DISTANCE" && a.resultMeasure.measurement !== b.resultMeasure.measurement) ||
    a.resultDistanceUnit !== b.resultDistanceUnit ||
    a.series.kind !== b.series.kind
  ) {
    return false;
  }
  if (!workPhasesEqual(a.series.workPhases, b.series.workPhases)) {
    return false;
  }
  if (a.series.kind === "UNIFORM" && b.series.kind === "UNIFORM") {
    return (
      a.series.count === b.series.count &&
      targetsEqual(a.series.target, b.series.target) &&
      a.series.pauseSeconds === b.series.pauseSeconds &&
      a.series.loadKg === b.series.loadKg
    );
  }
  const rowsA = seriesRowsOf(a);
  const rowsB = seriesRowsOf(b);
  return (
    rowsA.length === rowsB.length &&
    rowsA.every(
      (row, index) =>
        targetsEqual(row.target, rowsB[index]!.target) &&
        row.pauseSeconds === rowsB[index]!.pauseSeconds &&
        row.loadKg === rowsB[index]!.loadKg &&
        row.distanceUnit === rowsB[index]!.distanceUnit,
    )
  );
}

/**
 * Copie profonde : aucune référence partagée (Cibles comprises) entre une source et sa copie (AD-9).
 * PRE-5 (AD-9, AD-19, FR-41) : charge et phases (identités comprises) copiées, sans référence partagée.
 */
export function cloneExecutionParameters<T extends ExecutionParametersInput>(parameters: T): T {
  return {
    ...parameters,
    ...(parameters.distance !== undefined ? { distance: { ...parameters.distance } } : {}),
    ...(parameters.resultMeasure !== undefined ? { resultMeasure: { ...parameters.resultMeasure } } : {}),
    series:
      parameters.series.kind === "UNIFORM"
        ? {
            ...parameters.series,
            target: cloneTarget(parameters.series.target),
            workPhases: parameters.series.workPhases.map((phase) => ({
              id: phase.id,
              label: phase.label,
              durationSeconds: phase.durationSeconds,
              ...(phase.soundOff === true ? { soundOff: true as const } : {}),
            })),
          }
        : {
            kind: "VARIABLE",
            rows: parameters.series.rows.map((row) => ({
              target: cloneTarget(row.target),
              pauseSeconds: row.pauseSeconds,
              loadKg: row.loadKg,
              ...(row.distanceUnit !== undefined ? { distanceUnit: row.distanceUnit } : {}),
            })),
            workPhases: parameters.series.workPhases.map((phase) => ({
              id: phase.id,
              label: phase.label,
              durationSeconds: phase.durationSeconds,
              ...(phase.soundOff === true ? { soundOff: true as const } : {}),
            })),
          },
  };
}
