/**
 * PRE-3 — machine de brouillon PURE de la feuille Paramètres (v13 §3,
 * `perimetre-et-couverture.md` §5).
 *
 * Ouvrir la feuille copie les paramètres du parent dans un sous-brouillon
 * isolé ; ✕/retour système l'abandonne simplement (le parent n'a jamais été
 * touché) ; ✓ (`commitSheetDraft`) produit atomiquement les paramètres
 * EFFECTIFS valides à appliquer au parent, sans aucune persistance. Les
 * réserves (lignes retirées par réduction de N, dernier tableau variable,
 * cibles par mode, ordre des côtés demandé à N≥2) sont volatiles : elles
 * n'existent que pendant cette ouverture et ne sont jamais transmises.
 *
 * Correction revue 1 (REV-01) : chaque ligne (active, retirée ou réservée
 * dans le dernier tableau variable) et la valeur uniforme portent une
 * IDENTITÉ volatile ; leurs cibles sont mémorisées PAR MODE et par identité.
 * Une réserve créée dans un mode ne fournit donc jamais de cible active
 * dans un autre mode (« — », jamais une conversion), quel que soit le
 * chemin (variable ↔ uniforme, N, déplacement) ; revenir au mode précédent
 * avant ✓ restaure ses dernières cibles.
 *
 * PRE-4 (story 1.1, adaptation mécanique) : les Cibles sont typées
 * (`SeriesTarget`) ; une Cible à renseigner est `UNSET` (jamais `null`). Une
 * Cible `FAILURE` est conservée au changement de Mode et recopiée quand N
 * augmente depuis une dernière ligne à l'échec. Réserves et identités de
 * ligne : étendues par la story 3.2 (ci-dessous).
 *
 * PRE-4 (story 3.2, AD-2, AD-13) : extension sans réécriture.
 * - Retrait d'une ligne (`removeRow`) et son instantané d'annulation
 *   (`pendingRemoval`, `undoRemoval`). TOUTE transition qui modifie le
 *   Brouillon l'invalide (Q29 : Cible, Pause, N, Mode, Régime, Bip, Pause
 *   commune, réordonnancement, autre retrait, et les autres réglages). Le
 *   Brouillon n'expose aucune transition d'ouverture ou de fermeture de
 *   surface : ces gestes, sans application, ne l'invalident donc jamais.
 *   Seules les transitions sans effet déjà existantes (même Mode, même
 *   Régime, déplacement sur place ou hors bornes) rendent le Brouillon
 *   inchangé, annulation comprise.
 * - Ligne de base alignée par identité (`originById`) : chaque identité
 *   issue du parent garde le rang de sa ligne d'origine dans les paramètres
 *   ouverts (`openedRows`) ; une ligne ajoutée par N n'en a pas. Au ✓,
 *   `commitSheetDraft` rapproche ces rangs de la ligne de base par valeur
 *   (`alignRowsToBaseline`), puis transmet l'alignement à `validateForSave`.
 *   Index de ligne hors bornes ou annulation devenue incohérente : Brouillon
 *   inchangé.
 * - Indicateur « N hérité » (`inheritedSeriesCount`, P42) : entrée
 *   d'ouverture, jamais persistée ni transmise ; il ne rend indisponible
 *   que l'Inversion du total.
 *
 * PRE-5 (story 1.1, AD-25, AD-33) : transport seulement, sans transition
 * nouvelle. Le Brouillon porte les phases (`workPhases`, forme brouillon
 * d'AD-20, et `nextPhaseId`), l'activation de la charge (`loadEnabled`) et
 * `loadKg` dans l'uniforme et dans chaque ligne (actives, retirées, réservées) :
 * `openSheetDraft`, `plain` et `requestedParameters` les recopient, pour
 * qu'aucun ✓ ne perde une donnée lue (`requestedParameters(openSheetDraft(p))` = `p`).
 *
 * PRE-5 (story 2.1, AD-19, AD-20, AD-21, AD-23, AD-25) : transitions pures des
 * phases (`canEnableWorkPhases`, `setWorkPhasesEnabled`, `setWorkPhaseCount`,
 * `removeWorkPhase`, `moveWorkPhase`, `setWorkPhaseLabel`, `setWorkPhaseDuration`,
 * `normalizeWorkPhases` ; `deriveSeriesDuration` seul écrivain de D, supprimée par
 * D-446), de la charge
 * (`setLoadEnabled`, `setLoadValue`, `normalizeDraftLoad`, par `exerciseLoad.ts`
 * seulement) et de la Condition d'arrêt (`setStopCondition`, mémoire « À la cible »
 * `lastNumberById`, jamais persistée). Avec des phases, seules les séries
 * Variables sont refusées (FR-2, aucune conversion destructive) ; Répétitions,
 * À l'échec et la Cible commune, refusés par PRE-5, sont permis depuis D-446.
 * `pendingRemoval` couvre une série ou une phase (une seule annulation en attente).
 * Le ✓ passe par la fonction unique `sheetDraftResult` (phases, charge, puis
 * `validateForSave`), qui sert aussi la disponibilité du ✓ (FR-3, FR-9).
 *
 * PRE-7 (A1.1, D-438, MFN-02) : fin du nettoyage silencieux. Une durée de phase
 * 0 ou `null` reste présente, non renseignée (ouverte `null`), et bloque le ✓
 * (`REQUIRED` `workPhases` par `phaseId`) ; `normalizeWorkPhases` ne fait plus
 * que le nommage par défaut. Le retrait est explicite : la croix est permise dès
 * deux phases et le passage de 2 à 1 donne Sans, annulable ; la Cible est
 * conservée (D-446 §4 remplace « la durée restante devient la durée de série »). Le compteur d'identités
 * de phase est monotone : `openSheetDraft(…, { nextPhaseId })` reçoit celui du
 * Mouvement, jamais rabaissé sous max(`id`) + 1.
 *
 * PRE-7 (D-446, arbitrage de Hermann du 26/10/2026) : les phases sont un motif
 * cyclique de guidage, compatibles avec les deux Modes (durées toujours en
 * secondes) et avec À l'échec. `canEnableWorkPhases` n'exige plus que des
 * séries identiques effectives et un Mode renseigné ; `setMode`,
 * `setUniformTarget` et `setStopCondition` ne sont plus refusés avec des
 * phases ; seul `setVariable(true)` l'est encore (phases + séries variables).
 * La durée de série n'est plus la somme des phases : `deriveSeriesDuration`
 * est supprimée, la Cible reste saisie, indépendante, et aucune transition de
 * phase (activation, ajout, retrait, durée, Sans, retrait 2 → Sans,
 * annulation) ne la modifie ; aucune transition ne redimensionne les phases.
 */

import {
  alignRowsToBaseline,
  clampSeriesCount,
  cloneExecutionParameters,
  EXECUTION_PARAMETERS_VERSION,
  failureTarget,
  normalizeEffective,
  numberTarget,
  producesDistance,
  resizeWithReserve,
  stopConditionOf,
  seriesCountOf,
  seriesRowsOf,
  targetsEqual,
  unsetTarget,
  validateForSave,
  WORK_PHASE_LIMITS,
  type DistanceMeasurement,
  type DistancePrescription,
  type ExecutionMode,
  type ExecutionParameters,
  type ExecutionParametersInput,
  type ExecutionParametersViolation,
  type ResultMeasure,
  type SeriesRow,
  type SeriesTarget,
  type SideOrder,
  type WorkPhase,
} from "./ExecutionParameters";
import { parseDistanceInput, readableUnit, type DistanceUnit, type DistanceUnitSystem } from "./distance";
import { invertTotalDuration, isTotalDurationInvertible, type TotalDurationInversion } from "./executionCalculations";
import { loadToFill, normalizeLoad, reactivateLoad, roundLoadUp } from "./exerciseLoad";
import type { SideMode } from "@/domain/sessions/sideMode";
import { codePointLength } from "@/domain/sessions/validation";

/** Cibles mémorisées d'une identité de ligne, par mode visité pendant l'ouverture. */
type TargetsByMode = Readonly<Partial<Record<ExecutionMode, SeriesTarget>>>;

/**
 * PRE-5 (story 2.1, AD-23, FR-19) : dernière valeur `NUMBER` connue d'une
 * identité, par Mode. Jamais écrasée par `FAILURE` ni `UNSET`, jamais persistée.
 */
type NumbersByMode = Readonly<Partial<Record<ExecutionMode, number>>>;

/**
 * Instantané d'annulation d'un retrait (story 3.2, AC10) : la ligne retirée,
 * son identité et sa position 0-indexée dans l'ordre d'alors. PRE-5 (story 2.1,
 * AD-25, Q29) : union `series` | `phase`, une seule annulation en attente.
 */
export type PendingRemoval =
  | {
      readonly kind: "series";
      readonly index: number;
      readonly row: SeriesRow;
      readonly rowId: number;
    }
  | {
      readonly kind: "phase";
      readonly index: number;
      readonly phase: DraftWorkPhase;
      /**
       * PRE-7 (A1.1, D-438) : présent seulement quand le retrait de l'avant-dernière
       * phase a effacé la structure (passage à Sans) : les deux phases d'avant le
       * retrait, dans leur ordre, restituées par l'annulation.
       */
      readonly clearedPhases?: readonly DraftWorkPhase[];
    };

/** Libellé par défaut d'une phase selon sa position 1-indexée (« Phase n »), fourni depuis `strings` par l'appelant (AD-20). */
export type DefaultWorkPhaseLabel = (position: number) => string;

export type OpenSheetDraftOptions = {
  /** N marqué hérité d'un circuit de séries (P42) : entrée seulement, jamais persistée. */
  readonly inheritedSeriesCount?: boolean;
  /**
   * PRE-7 (A1.1, MFN-02, MFN/AC30) : compteur monotone de phase du Mouvement. La
   * prochaine identité vaut le plus grand de ce compteur et de max(`id`) + 1 :
   * une identité retirée n'est jamais réallouée. Absent : max(`id`) + 1
   * (comportement antérieur, Feuille sans Mouvement).
   */
  readonly nextPhaseId?: number;
};

/**
 * Phase dans le Brouillon (AD-20, AD-25) : une durée `null` est à renseigner
 * (fond rouge pâle), 0 est admise pendant l'édition ; un libellé vide affiche le
 * libellé par défaut selon la position. PRE-7 (D-438) : `normalizeWorkPhases` (au
 * ✓) ne fait que remplacer les libellés vides ; une durée 0 ou `null` reste non
 * renseignée et bloque le ✓, sans retrait.
 */
export type DraftWorkPhase = {
  readonly id: number;
  readonly label: string;
  readonly durationSeconds: number | null;
  /** D-608 (D-573 point 6) : son de la phase désactivé (`WorkPhase.soundOff`) ; absent : son actif. */
  readonly soundOff?: true;
};

export type ExecutionSheetDraft = {
  readonly mode: ExecutionMode | null;
  /** N demandé (par côté). */
  readonly count: number;
  /** État variable DEMANDÉ — l'état effectif est uniforme à N=1. */
  readonly variable: boolean;
  /** Cible/Pause uniformes communes (cible du mode courant). */
  readonly uniform: SeriesRow;
  /** Lignes variables actives (longueur N quand `variable`), cibles du mode courant. */
  readonly rows: readonly SeriesRow[];
  /** Lignes retirées par une réduction de N, dans leur ordre relatif d'origine. */
  readonly hiddenRows: readonly SeriesRow[];
  /** Dernier tableau variable, restitué à la réactivation avant ✓. */
  readonly savedVariableRows: readonly SeriesRow[] | null;
  /** Identités volatiles alignées sur `rows`, `hiddenRows` et `savedVariableRows`. */
  readonly rowIds: readonly number[];
  readonly hiddenIds: readonly number[];
  readonly savedIds: readonly number[] | null;
  readonly uniformId: number;
  /** Cibles par identité et par mode (le mode courant est relu des lignes elles-mêmes). */
  readonly targetsById: Readonly<Record<number, TargetsByMode>>;
  /**
   * PRE-5 (story 2.1, AD-23) : mémoire « À la cible », distincte de `targetsById` :
   * dernière Cible `NUMBER` connue par identité et par Mode, restituée au retour de
   * À l'échec vers À la cible. Volatile : jamais transmise ni persistée.
   */
  readonly lastNumberById: Readonly<Record<number, NumbersByMode>>;
  /**
   * Rang 0-indexé, dans les paramètres ouverts, de la ligne d'origine de
   * chaque identité (AD-13). Absent : ligne nouvelle, sans ligne de base.
   */
  readonly originById: Readonly<Record<number, number>>;
  /** Lignes des paramètres ouverts (uniforme développé), pour rapprocher `originById` de la ligne de base au ✓. */
  readonly openedRows: readonly SeriesRow[];
  readonly nextId: number;
  /** Annulation du dernier retrait, `null` si aucune ou invalidée (Q29). */
  readonly pendingRemoval: PendingRemoval | null;
  /** N hérité (P42) : rend l'Inversion du total indisponible ; aucune autre règle. */
  readonly inheritedSeriesCount: boolean;
  readonly sideMode: SideMode | null;
  /** Ordre DEMANDÉ — l'ordre effectif est « Un côté après l'autre » à N=1. */
  readonly sideOrder: SideOrder;
  readonly sideRecoverySeconds: number;
  readonly cadenceBeepIntervalSeconds: number;
  readonly countdownSeconds: number;
  readonly endSeconds: number;
  /** Phases de l'exercice (AD-20, AD-25), dans l'ordre d'exécution ; `[]` = « Aucune ». */
  readonly workPhases: readonly DraftWorkPhase[];
  /**
   * Prochaine identité de phase (AD-27) : à l'ouverture, le plus grand du compteur
   * du Mouvement (`OpenSheetDraftOptions.nextPhaseId`) et de max(`id`) + 1 (1 si
   * aucune phase) ; ne décroît jamais pendant l'ouverture (MFN-02).
   */
  readonly nextPhaseId: number;
  /**
   * PRE-7 (D-448, point 4, recette JA2 ph-1) : phases retirées par l'option Sans (libellés,
   * durées, identités, nombre), restituées par Avec pendant la même ouverture. `null` : aucune
   * (ouverture, ou mémoire déjà restituée). Volatile : jamais transmise ni persistée.
   */
  readonly disabledWorkPhases: readonly DraftWorkPhase[] | null;
  /** Charge Avec / Sans (AD-19) ; les `loadKg` restent portés sous Sans. */
  readonly loadEnabled: boolean;
  /** D-607 (Tabata, 30/30, HIIT) : objectif de répétitions facultatif, distinct de la Cible ; absent : aucun. */
  readonly repetitionsGoal?: number;
  /**
   * Lot 1 Distance / GPS (D-657, D-658) : prescription de distance (unité commune, GPS ou saisie). Gardée quand le Mode change pendant
   * l'ouverture (retour à Distance : mêmes unité et mesure) ; transmise seulement en mode Distance.
   */
  readonly distance?: DistancePrescription;
  /**
   * D-659 : mesure du résultat (« Aucune » si absente). Gardée pendant l'ouverture ; transmise seulement en Durée à l'objectif.
   */
  readonly resultMeasure?: ResultMeasure;
  /** Réponse 4 de Hermann : unité mémorisée du résultat saisi ; transmise seulement quand l'exercice produit une distance. */
  readonly resultDistanceUnit?: DistanceUnit;
  /**
   * Réponse 2 de Hermann : unité choisie par le bouton du clavier pendant la saisie d'une distance, en attente — appliquée avec le nombre
   * saisi quand la cellule est validée (`applyDistanceTargetText`), jamais transmise. Volatile.
   */
  readonly pendingDistanceUnit?: DistanceUnit;
};

/** Copie des paramètres du parent à l'ouverture — aucune réserve héritée. */
export function openSheetDraft(parent: ExecutionParametersInput, options: OpenSheetDraftOptions = {}): ExecutionSheetDraft {
  const parameters = cloneExecutionParameters(parent);
  const rows = seriesRowsOf(parameters).map((row) => ({ ...row }));
  const variable = parameters.series.kind === "VARIABLE";
  const activeRows = variable ? rows : [];
  const rowIds = activeRows.map((_, index) => index + 1);
  const uniformId = rowIds.length + 1;
  // AD-13 : chaque ligne ouverte a pour base la ligne de même rang du parent ;
  // la valeur uniforme est celle de la première ligne.
  const originById: Record<number, number> = { [uniformId]: 0 };
  rowIds.forEach((id, index) => (originById[id] = index));
  const targetsById: Record<number, TargetsByMode> = {};
  const lastNumberById: Record<number, NumbersByMode> = {};
  const first = rows[0];
  const uniform = first ? plain(first) : { target: unsetTarget(), pauseSeconds: 0, loadKg: 0 };
  // PRE-7 (D-446) : motif commun, lu dans les deux régimes.
  const workPhases: readonly WorkPhase[] = parameters.series.workPhases;
  if (parameters.mode !== null) {
    const mode = parameters.mode;
    // PRE-5 (AD-23) : les Cibles `NUMBER` ouvertes sont les premières valeurs connues « À la cible ».
    const remember = (id: number, target: SeriesTarget) => {
      targetsById[id] = { [mode]: target };
      if (target.kind === "NUMBER") {
        lastNumberById[id] = { [mode]: target.value };
      }
    };
    activeRows.forEach((row, index) => remember(rowIds[index]!, row.target));
    remember(uniformId, uniform.target);
  }
  const opened: ExecutionSheetDraft = {
    mode: parameters.mode,
    count: seriesCountOf(parameters),
    variable,
    uniform,
    rows: activeRows,
    hiddenRows: [],
    savedVariableRows: null,
    rowIds,
    hiddenIds: [],
    savedIds: null,
    uniformId,
    targetsById,
    lastNumberById,
    originById,
    openedRows: rows.map(plain),
    nextId: uniformId + 1,
    pendingRemoval: null,
    inheritedSeriesCount: options.inheritedSeriesCount ?? false,
    sideMode: parameters.sideMode,
    sideOrder: parameters.sideOrder,
    sideRecoverySeconds: parameters.sideRecoverySeconds,
    cadenceBeepIntervalSeconds: parameters.cadenceBeepIntervalSeconds,
    countdownSeconds: parameters.countdownSeconds,
    endSeconds: parameters.endSeconds,
    // PRE-7 (D-438) : une durée < 1 s (0 de la représentation résolue d'un frère incomplet) est ouverte non renseignée.
    workPhases: workPhases.map((phase) => ({
      id: phase.id,
      label: phase.label,
      durationSeconds: phase.durationSeconds < WORK_PHASE_LIMITS.durationMin ? null : phase.durationSeconds,
      ...(phase.soundOff === true ? { soundOff: true as const } : {}),
    })),
    nextPhaseId: openingNextPhaseId(workPhases, options.nextPhaseId),
    disabledWorkPhases: null,
    loadEnabled: parameters.loadEnabled,
    ...(parameters.repetitionsGoal !== undefined ? { repetitionsGoal: parameters.repetitionsGoal } : {}),
    ...(parameters.distance !== undefined ? { distance: { ...parameters.distance } } : {}),
    ...(parameters.resultMeasure !== undefined ? { resultMeasure: { ...parameters.resultMeasure } } : {}),
    ...(parameters.resultDistanceUnit !== undefined ? { resultDistanceUnit: parameters.resultDistanceUnit } : {}),
  };
  // PRE-7 (D-446, remplace l'ouverture de D à renseigner d'A2.1) : la Cible est lue telle quelle,
  // liste de phases complète ou non (`requestedParameters(openSheetDraft(p))` = `p`).
  return opened;
}

/**
 * PRE-7 (A1.1, MFN-02) : prochaine identité de phase à l'ouverture, jamais sous
 * max(`id`) + 1 ; un compteur non entier est ignoré.
 */
function openingNextPhaseId(workPhases: readonly WorkPhase[], counter: number | undefined): number {
  const floor = workPhases.reduce((max, phase) => Math.max(max, phase.id), 0) + 1;
  return counter !== undefined && Number.isInteger(counter) && counter > floor ? counter : floor;
}

/**
 * Lignes sans propriété volatile (jamais d'identité transmise au parent).
 * PRE-5 (AD-19, AD-25) : la charge suit la ligne.
 */
function plain(row: SeriesRow): SeriesRow {
  return { target: row.target, pauseSeconds: row.pauseSeconds, loadKg: row.loadKg, ...(row.distanceUnit !== undefined ? { distanceUnit: row.distanceUnit } : {}) };
}

/**
 * Paramètres DEMANDÉS (avant normalisation N=1), état variable/ordre compris.
 * PRE-5 (AD-25) : phases, charge commune et activation de la charge comprises ;
 * une durée de phase `null` (à renseigner) est transmise comme 0, que la
 * validation refuse. Exportée pour le test d'aller-retour.
 */
export function requestedParameters(draft: ExecutionSheetDraft): ExecutionParametersInput {
  const base: ExecutionParametersInput = requestedBase(draft);
  return withDistanceFields(base, draft);
}

function requestedBase(draft: ExecutionSheetDraft): ExecutionParametersInput {
  // PRE-7 (D-446) : une seule liste de phases, écrite dans le régime courant.
  const workPhases = draft.workPhases.map((phase) => ({
    id: phase.id,
    label: phase.label,
    durationSeconds: phase.durationSeconds ?? 0,
    ...(phase.soundOff === true ? { soundOff: true as const } : {}),
  }));
  return {
    version: EXECUTION_PARAMETERS_VERSION,
    mode: draft.mode,
    series: draft.variable
      ? { kind: "VARIABLE", rows: draft.rows.map(plain), workPhases }
      : {
          kind: "UNIFORM",
          count: draft.count,
          target: draft.uniform.target,
          pauseSeconds: draft.uniform.pauseSeconds,
          loadKg: draft.uniform.loadKg,
          workPhases,
        },
    sideMode: draft.sideMode,
    sideOrder: draft.sideOrder,
    sideRecoverySeconds: draft.sideRecoverySeconds,
    cadenceBeepIntervalSeconds: draft.cadenceBeepIntervalSeconds,
    countdownSeconds: draft.countdownSeconds,
    endSeconds: draft.endSeconds,
    loadEnabled: draft.loadEnabled,
    ...(draft.repetitionsGoal !== undefined ? { repetitionsGoal: draft.repetitionsGoal } : {}),
  };
}

/**
 * Lot 1 Distance / GPS : clés de distance transmises selon le Mode et la Condition d'arrêt (invariants de `validateForSave`) ;
 * les autres restent dans le brouillon, restituées si l'utilisateur y revient pendant l'ouverture.
 */
function withDistanceFields(base: ExecutionParametersInput, draft: ExecutionSheetDraft): ExecutionParametersInput {
  const distance = base.mode === "DISTANCE" && draft.distance !== undefined ? { distance: draft.distance } : {};
  // Unité par série (08/12/2026) : transmise seulement en Distance.
  if (base.mode !== "DISTANCE" && base.series.kind === "VARIABLE" && base.series.rows.some((row) => row.distanceUnit !== undefined)) {
    base = { ...base, series: { ...base.series, rows: base.series.rows.map(({ distanceUnit: _unit, ...row }) => row) } };
  }
  const resultMeasure =
    base.mode === "DURATION" && draft.resultMeasure !== undefined && stopConditionOf(base) !== "FAILURE" ? { resultMeasure: draft.resultMeasure } : {};
  const withMeasures: ExecutionParametersInput = { ...base, ...distance, ...resultMeasure };
  return draft.resultDistanceUnit !== undefined && producesDistance(withMeasures)
    ? { ...withMeasures, resultDistanceUnit: draft.resultDistanceUnit }
    : withMeasures;
}

/**
 * Lot 1 Distance / GPS (D-656, D-657, D-658) : Mode Distance choisi. Première fois : unité de départ (la plus petite du Profil,
 * réponse 3) et GPS activé par défaut ; ensuite, la prescription gardée pendant l'ouverture. Cibles par Mode : mémoire existante.
 */
export function setModeWithDistance(draft: ExecutionSheetDraft, mode: ExecutionMode, startUnit: DistanceUnit): ExecutionSheetDraft {
  const next = setMode(draft, mode);
  if (mode !== "DISTANCE" || next.distance !== undefined) return next;
  return { ...next, distance: { unit: startUnit, measurement: "GPS" } };
}

/** D-658 : bascule GPS / saisie de l'exercice en Distance (toucher l'option déjà sélectionnée). */
export function toggleDistanceMeasurement(draft: ExecutionSheetDraft): ExecutionSheetDraft {
  if (draft.mode !== "DISTANCE" || draft.distance === undefined) return draft;
  const measurement: DistanceMeasurement = draft.distance.measurement === "GPS" ? "MANUAL" : "GPS";
  return { ...draft, distance: { ...draft.distance, measurement } };
}

/** Bouton d'unité du clavier : unité choisie pour la cellule en cours de saisie, en attente ; `null` la retire. */
export function setPendingDistanceUnit(draft: ExecutionSheetDraft, unit: DistanceUnit | null): ExecutionSheetDraft {
  const { pendingDistanceUnit: _pending, ...rest } = draft;
  return unit === null ? rest : { ...rest, pendingDistanceUnit: unit };
}

/**
 * Validation d'une cellule de distance (RM-285 ; changement validé par Hermann le 08/12/2026, « Unité par série », remplace « une unité
 * par exercice » et la réponse 2 précédente) : le nombre saisi garde sa valeur dans l'unité choisie (en attente, sinon celle de la
 * cellule), qui devient l'unité de CETTE série seulement ; aucune autre série n'est touchée. Champ vidé : à renseigner ; valeur hors
 * bornes ou décimales en trop : Cible et unité inchangées. Valeur et unité inchangées : Brouillon rendu tel quel.
 */
export function applyDistanceTargetText(
  draft: ExecutionSheetDraft,
  current: SeriesTarget,
  cellUnit: DistanceUnit,
  text: string,
  set: (base: ExecutionSheetDraft, target: SeriesTarget, unit: DistanceUnit) => ExecutionSheetDraft,
): ExecutionSheetDraft {
  const unit = draft.pendingDistanceUnit ?? cellUnit;
  const base = setPendingDistanceUnit(draft, null);
  if (text.trim() === "") return current.kind === "UNSET" && unit === cellUnit ? base : set(base, unsetTarget(), unit);
  const parsed = parseDistanceInput(text, unit);
  if (!parsed.ok) return base;
  return current.kind === "NUMBER" && current.value === parsed.micrometres && unit === cellUnit ? base : set(base, numberTarget(parsed.micrometres), unit);
}

/** Unité des séries identiques (celle de l'exercice). */
export function setDistanceUnit(draft: ExecutionSheetDraft, unit: DistanceUnit): ExecutionSheetDraft {
  if (draft.distance === undefined || draft.distance.unit === unit) return draft;
  return { ...draft, distance: { ...draft.distance, unit } };
}

/**
 * Appui long sur le bouton d'unité (recette iPhone du 08/12/2026, Hermann : « un appui long doit ouvrir une fenêtre avec pour choix
 * Système métrique ou Système impérial, au choix de l'un ou de l'autre la valeur est convertie dans l'unité la plus petite (si c'est le
 * plus pertinent) du système, et le bouton permet alors de changer d'unité dans ce système ») : la longueur exacte de la cellule est
 * gardée, son unité devient la plus lisible du système choisi (m ou km ; yd ou mi) ; sans valeur, m ou yd. `row` : rang de la série
 * variable, `null` : séries identiques.
 */
export function convertDistanceCellToSystem(draft: ExecutionSheetDraft, row: number | null, system: DistanceUnitSystem): ExecutionSheetDraft {
  const base = setPendingDistanceUnit(draft, null);
  const target = row === null ? base.uniform.target : base.rows[row]?.target;
  if (target === undefined) return base;
  const unit = target.kind === "NUMBER" && target.value > 0 ? readableUnit(target.value, system) : system === "METRIC" ? "m" : "yd";
  return row === null ? setDistanceUnit(base, unit) : setRowDistanceUnit(base, row, unit);
}

/**
 * Recette iPhone du 08/12/2026 (Hermann, autres remarques, a : « changement d'unité dans le clavier : lorsqu'on a saisi une unité de
 * longueur, puis qu'on passe d'une unité à l'autre sans quitter le focus, la valeur doit être convertie dans l'unité choisie ») — la
 * longueur de la cellule (micromètres) est conservée ; seule son unité change, la valeur affichée est donc convertie. [« Le nombre tapé
 * garde sa valeur avec la nouvelle unité » (conception Distance § 3) — remplacé.] `row` : indice de la série variable, `null` : séries
 * identiques.
 */
export function setDistanceCellUnit(draft: ExecutionSheetDraft, row: number | null, unit: DistanceUnit): ExecutionSheetDraft {
  const base = setPendingDistanceUnit(draft, null);
  return row === null ? setDistanceUnit(base, unit) : setRowDistanceUnit(base, row, unit);
}

/** Unité propre d'une série variable (08/12/2026). */
export function setRowDistanceUnit(draft: ExecutionSheetDraft, index: number, unit: DistanceUnit): ExecutionSheetDraft {
  const row = draft.rows[index];
  if (row === undefined || row.distanceUnit === unit) return draft;
  return { ...draft, rows: draft.rows.map((current, at) => (at === index ? { ...current, distanceUnit: unit } : current)) };
}

/** Choix de « Mesure du résultat » (D-659) : « Aucune », « Nombre de répétitions », « Distance parcourue » (GPS par défaut). */
export type ResultMeasureChoice = "NONE" | "REPETITIONS" | "DISTANCE";

export function setResultMeasure(draft: ExecutionSheetDraft, choice: ResultMeasureChoice): ExecutionSheetDraft {
  const { resultMeasure: current, ...rest } = draft;
  if (choice === "NONE") return rest;
  if (choice === "REPETITIONS") return { ...rest, resultMeasure: { kind: "REPETITIONS" } };
  return { ...rest, resultMeasure: current?.kind === "DISTANCE" ? current : { kind: "DISTANCE", measurement: "GPS" } };
}

/** D-659 : bouton GPS à droite du chevron de « Distance parcourue ». */
export function toggleResultMeasurement(draft: ExecutionSheetDraft): ExecutionSheetDraft {
  if (draft.resultMeasure?.kind !== "DISTANCE") return draft;
  return { ...draft, resultMeasure: { kind: "DISTANCE", measurement: draft.resultMeasure.measurement === "GPS" ? "MANUAL" : "GPS" } };
}

/** D-607 : objectif de répétitions facultatif — `null` le retire (aucun objectif). */
export function setRepetitionsGoal(draft: ExecutionSheetDraft, value: number | null): ExecutionSheetDraft {
  const { repetitionsGoal: _previous, ...rest } = draft;
  return value === null || value < 1 ? rest : { ...rest, repetitionsGoal: Math.round(value) };
}

/**
 * Paramètres EFFECTIFS du brouillon, utilisés pour le calcul, la phrase et
 * l'affichage : à N=1, uniforme sur la première ligne courante et « Un côté
 * après l'autre », immédiatement (P3-08/immediate-N1).
 */
export function effectiveParameters(draft: ExecutionSheetDraft): ExecutionParametersInput {
  return normalizeEffective(requestedParameters(draft));
}

/**
 * Contrôles « sans effet » à N=1 : interrupteur variable grisé ; Ordre des côtés
 * masqué (Q38), sa valeur `sideOrder` restant conservée dans le Brouillon.
 */
export function isSingleSeries(draft: ExecutionSheetDraft): boolean {
  return draft.count === 1;
}

/** Q29 : toute modification du Brouillon invalide l'annulation d'un retrait. */
function modified(draft: ExecutionSheetDraft): ExecutionSheetDraft {
  return draft.pendingRemoval === null ? draft : { ...draft, pendingRemoval: null };
}

/**
 * Une identité qui COPIE une valeur existante sans la modifier (passage de
 * Régime) garde la ligne de base de sa source (AD-13, H25).
 */
function inheritOrigin(originById: Record<number, number>, id: number, sourceId: number): void {
  const origin = originById[sourceId];
  if (origin !== undefined) {
    originById[id] = origin;
  }
}

/** Mémoires volatiles par identité : Cibles par Mode et, PRE-5 (AD-23), dernière valeur `NUMBER`. */
type TargetMemory = {
  readonly targetsById: Record<number, TargetsByMode>;
  readonly lastNumberById: Record<number, NumbersByMode>;
};

/**
 * Mémorise, pour le mode courant, la cible affichée de chaque identité
 * (lignes actives, retirées, réservées, uniforme) avant une transition.
 * PRE-5 (story 2.1, AD-23) : une Cible `NUMBER` alimente aussi `lastNumberById`
 * (jamais `FAILURE` ni `UNSET`).
 */
function rememberCurrentTargets(draft: ExecutionSheetDraft): TargetMemory {
  const targetsById: Record<number, TargetsByMode> = { ...draft.targetsById };
  const lastNumberById: Record<number, NumbersByMode> = { ...draft.lastNumberById };
  if (draft.mode === null) {
    return { targetsById, lastNumberById };
  }
  const mode = draft.mode;
  const remember = (id: number, target: SeriesTarget) => {
    targetsById[id] = { ...targetsById[id], [mode]: target };
    if (target.kind === "NUMBER") {
      lastNumberById[id] = { ...lastNumberById[id], [mode]: target.value };
    }
  };
  draft.rows.forEach((row, index) => remember(draft.rowIds[index]!, row.target));
  draft.hiddenRows.forEach((row, index) => remember(draft.hiddenIds[index]!, row.target));
  (draft.savedVariableRows ?? []).forEach((row, index) => remember(draft.savedIds![index]!, row.target));
  remember(draft.uniformId, draft.uniform.target);
  return { targetsById, lastNumberById };
}

/** Nouvelle identité copiant les cibles mémorisées de `sourceId` (copie de ligne), mémoire « À la cible » comprise (AD-23). */
function cloneIdentity(
  memory: TargetMemory,
  sourceId: number,
  nextId: number,
): { readonly id: number; readonly nextId: number } {
  memory.targetsById[nextId] = { ...memory.targetsById[sourceId] };
  const numbers = memory.lastNumberById[sourceId];
  if (numbers !== undefined) {
    memory.lastNumberById[nextId] = { ...numbers };
  }
  return { id: nextId, nextId: nextId + 1 };
}

/**
 * PRE-5 (story 2.1, AD-23) : écrit la Cible commune et, si elle est `NUMBER`,
 * l'enregistre comme dernière valeur connue « À la cible » de l'uniforme.
 */
function withUniformTarget(draft: ExecutionSheetDraft, target: SeriesTarget): ExecutionSheetDraft {
  const lastNumberById =
    target.kind === "NUMBER" && draft.mode !== null
      ? { ...draft.lastNumberById, [draft.uniformId]: { ...draft.lastNumberById[draft.uniformId], [draft.mode]: target.value } }
      : draft.lastNumberById;
  return { ...draft, uniform: { ...draft.uniform, target }, lastNumberById };
}

/**
 * Change N (P3-06) : réduire retire les dernières lignes actives et les
 * conserve dans leur ordre relatif ; remonter restaure d'abord ces lignes,
 * puis clone la dernière ligne active. Uniforme : seul N change.
 */
export function setSeriesCount(draft: ExecutionSheetDraft, requested: number): ExecutionSheetDraft {
  const count = clampSeriesCount(requested);
  if (!draft.variable) {
    return modified({ ...draft, count });
  }
  const memory = rememberCurrentTargets(draft);
  let nextId = draft.nextId;
  // PRE-6 (story 1.4) : règle « réduire → réserve ; augmenter → restaurer puis
  // copier la dernière » partagée avec le Circuit (`resizeWithReserve`),
  // appliquée aux couples (ligne, identité). Identités et mémoires restent ici.
  type RowWithId = { readonly row: SeriesRow; readonly id: number };
  const hidden: readonly RowWithId[] = draft.hiddenRows.map((row, index) => ({ row, id: draft.hiddenIds[index]! }));
  const resized = resizeWithReserve<RowWithId>(
    draft.rows.map((row, index) => ({ row, id: draft.rowIds[index]! })),
    hidden,
    count,
    (last) => {
      const sourceId = last?.id ?? draft.uniformId;
      const clone = cloneIdentity(memory, sourceId, nextId);
      nextId = clone.nextId;
      // Story 1.3 (AD-9) : la ligne ajoutée copie la dernière (Cible `FAILURE`
      // et Pause comprises) sans partager l'objet de sa Cible.
      const source = last?.row ?? draft.uniform;
      return { row: { ...source, target: { ...source.target } }, id: clone.id };
    },
  );
  const restored = new Set(hidden);
  // Une ligne restaurée est recopiée (Cible comprise), comme avant l'extraction.
  const rows = resized.active.map((item) =>
    restored.has(item) ? { ...item.row, target: { ...item.row.target } } : item.row,
  );
  const rowIds = resized.active.map(({ id }) => id);
  const hiddenRows = resized.reserve.map(({ row }) => row);
  const hiddenIds = resized.reserve.map(({ id }) => id);
  // Une ligne ajoutée par N est NOUVELLE : aucune ligne de base (AD-13).
  return { ...draft, ...memory, count, rows, rowIds, hiddenRows, hiddenIds, nextId, pendingRemoval: null };
}

/**
 * Active/désactive « Séries variables » (P3-05). Activation : chaque ligne
 * copie la cible/Pause uniformes, ou restitue le dernier tableau variable de
 * cette ouverture (avec la cible MÉMORISÉE POUR LE MODE COURANT, « — » sinon).
 * Désactivation : l'uniforme reprend la PREMIÈRE ligne dans l'ordre courant.
 * Jamais déduit de l'égalité des valeurs.
 *
 * PRE-5 (story 2.1) : avec des phases, l'activation était refusée (FR-2, AD-20). PRE-7
 * (D-446, complément de Hermann du 26/10/2026, qui remplace ce refus) : elle est permise,
 * phases et durées conservées telles quelles dans les deux sens (motif commun). La
 * désactivation est suivie de `normalizeLoad` (AD-19, AD-23, §9-9) : une charge commune
 * reprise à 0 fait passer à Sans.
 */
export function setVariable(draft: ExecutionSheetDraft, variable: boolean): ExecutionSheetDraft {
  if (variable === draft.variable) {
    return draft;
  }
  if (!variable) {
    return normalizeDraftLoad(toUniform(draft));
  }
  return toVariable(draft);
}

/**
 * Variables → Identiques, sans normalisation de la charge : l'uniforme reprend la
 * PREMIÈRE ligne dans l'ordre courant (charge comprise). Sert `setVariable(false)`,
 * l'Inversion du total et, à N = 1 avec un état variable demandé, les transitions
 * de phases, de charge commune et de Condition d'arrêt (AD-20 : la Feuille et le
 * Brouillon voient le même uniforme).
 */
function toUniform(draft: ExecutionSheetDraft): ExecutionSheetDraft {
  if (!draft.variable) {
    return draft;
  }
  const memory = rememberCurrentTargets(draft);
  const originById: Record<number, number> = { ...draft.originById };
  const { distanceUnit: firstUnit, ...first } = draft.rows[0] ?? draft.uniform;
  const firstId = draft.rowIds[0] ?? draft.uniformId;
  const uniform = cloneIdentity(memory, firstId, draft.nextId);
  inheritOrigin(originById, uniform.id, firstId);
  return {
    ...draft,
    ...memory,
    // Unité par série (08/12/2026) : les identiques reprennent l'unité de la première série.
    ...(firstUnit !== undefined && draft.distance !== undefined ? { distance: { ...draft.distance, unit: firstUnit } } : {}),
    pendingRemoval: null,
    originById,
    variable: false,
    uniform: { ...first },
    uniformId: uniform.id,
    savedVariableRows: [...draft.rows, ...draft.hiddenRows],
    savedIds: [...draft.rowIds, ...draft.hiddenIds],
    rows: [],
    rowIds: [],
    hiddenRows: [],
    hiddenIds: [],
    nextId: uniform.nextId,
  };
}

/** Identiques → Variables (P3-05), voir `setVariable`. */
function toVariable(draft: ExecutionSheetDraft): ExecutionSheetDraft {
  const memory = rememberCurrentTargets(draft);
  const originById: Record<number, number> = { ...draft.originById };
  let nextId = draft.nextId;
  const rows: SeriesRow[] = [];
  const rowIds: number[] = [];
  const hiddenRows: SeriesRow[] = [];
  const hiddenIds: number[] = [];
  const saved = draft.savedVariableRows;
  if (saved && saved.length > 0) {
    saved.forEach((row, index) => {
      const target = index < draft.count;
      (target ? rows : hiddenRows).push({ ...row });
      (target ? rowIds : hiddenIds).push(draft.savedIds![index]!);
    });
    while (rows.length < draft.count) {
      const clone = cloneIdentity(memory, rowIds[rowIds.length - 1]!, nextId);
      nextId = clone.nextId;
      rows.push({ ...rows[rows.length - 1]! });
      rowIds.push(clone.id);
    }
  } else {
    for (let index = 0; index < draft.count; index += 1) {
      const clone = cloneIdentity(memory, draft.uniformId, nextId);
      // Sans tableau réservé, l'uniforme est celui ouvert : la k-ième copie a pour
      // origine la k-ième ligne développée du parent (origines distinctes) ; au-delà, aucune.
      if (draft.originById[draft.uniformId] !== undefined && index < draft.openedRows.length) {
        originById[clone.id] = index;
      }
      nextId = clone.nextId;
      // Unité par série (08/12/2026) : chaque série part avec l'unité des identiques.
      rows.push(draft.mode === "DISTANCE" && draft.distance !== undefined ? { ...draft.uniform, distanceUnit: draft.distance.unit } : { ...draft.uniform });
      rowIds.push(clone.id);
    }
  }
  return {
    ...draft,
    ...memory,
    variable: true,
    rows,
    rowIds,
    hiddenRows,
    hiddenIds,
    originById,
    nextId,
    pendingRemoval: null,
  };
}

/**
 * Demande de Hermann du 04/12/2026 (« Il faut rendre cette option active tout le temps et si le nombre de séries identiques est égal
 * à 1, alors appuyer sur Variables fait apparaître le tableau des séries variables avec une deuxième série, et les champs à renseigner
 * avec un trait sur fond rouge ») : à N = 1, Variables passe en séries variables (première ligne : conversion Identiques → Variables
 * inchangée) puis ajoute une deuxième ligne NOUVELLE (identité sans mémoire ni origine, AD-13) dont la Cible est à renseigner
 * (`UNSET`, « — » sur fond rouge) ; Pause et charge reprennent la première ligne (règle de la ligne ajoutée). Les lignes réservées
 * restent réservées. Retourne aussi l'identité et la valeur de la ligne ajoutée (retour sans saisie, voir
 * `withoutUntouchedSecondSeries`).
 */
export function setVariableFromSingleSeries(draft: ExecutionSheetDraft): {
  readonly draft: ExecutionSheetDraft;
  readonly added: { readonly id: number; readonly row: SeriesRow };
} {
  const variable = draft.variable ? draft : toVariable(draft);
  const first = variable.rows[0] ?? variable.uniform;
  const firstId = variable.rowIds[0] ?? variable.uniformId;
  const row: SeriesRow = { ...first, target: unsetTarget() };
  const id = variable.nextId;
  return {
    draft: {
      ...variable,
      count: 2,
      rows: [first, row],
      rowIds: [firstId, id],
      nextId: id + 1,
      pendingRemoval: null,
    },
    added: { id, row },
  };
}

/**
 * Demande de Hermann du 04/12/2026 (« Si rien n'est renseigné et qu'on repasse en Identiques, le tableau se remet en mode fixe avec
 * une seule série ») : si la deuxième ligne est encore celle ajoutée par `setVariableFromSingleSeries` (même identité, mêmes valeurs)
 * et N = 2, elle est retirée (sans réserve) et N revient à 1 ; sinon `null` (conversion Variables → Identiques actuelle).
 */
export function withoutUntouchedSecondSeries(
  draft: ExecutionSheetDraft,
  added: { readonly id: number; readonly row: SeriesRow },
): ExecutionSheetDraft | null {
  const second = draft.rows[1];
  const untouched =
    draft.variable &&
    draft.count === 2 &&
    draft.rows.length === 2 &&
    draft.rowIds[1] === added.id &&
    second !== undefined &&
    targetsEqual(second.target, added.row.target) &&
    second.pauseSeconds === added.row.pauseSeconds &&
    second.loadKg === added.row.loadKg;
  if (!untouched) return null;
  return { ...draft, count: 1, rows: draft.rows.slice(0, 1), rowIds: draft.rowIds.slice(0, 1), pendingRemoval: null };
}

/**
 * Change de mode (P3-04) : N, Pauses, bip, côtés conservés ; cibles
 * incompatibles « — » (`UNSET`, jamais zéro) ; retour à un mode déjà visité
 * pendant cette ouverture → ses cibles sont restaurées, identité par
 * identité (lignes actives, retirées et réservées). Création (mode jusqu'ici
 * non renseigné) en Répétitions uniforme : cible initiale 1. PRE-4 : une
 * Cible `FAILURE` est conservée telle quelle (AC22, H27).
 *
 * PRE-7 (D-446, remplace le refus de PRE-5 story 2.1, FR-2) : le changement de
 * Mode est permis avec des phases, qui sont conservées telles quelles (durées en
 * secondes dans les deux Modes) ; la Cible suit la règle ordinaire ci-dessus.
 */
export function setMode(draft: ExecutionSheetDraft, mode: ExecutionMode): ExecutionSheetDraft {
  if (mode === draft.mode) {
    return draft;
  }
  const memory = rememberCurrentTargets(draft);
  const { targetsById } = memory;
  const targetFor = (id: number, current: SeriesTarget): SeriesTarget =>
    current.kind === "FAILURE" ? current : (targetsById[id]?.[mode] ?? unsetTarget());
  const retarget = (rows: readonly SeriesRow[], ids: readonly number[]) =>
    rows.map((row, index) => ({ ...row, target: targetFor(ids[index]!, row.target) }));
  // Recette PRE-9 n° 1 (29/10) : la création présélectionne Durée ; une Durée encore à renseigner
  // compte comme une création, pour garder la cible initiale 1 en Répétitions.
  // [Cible initiale 1 en Répétitions — remplacée le 26/11/2026, recette iPhone (après-midi), point D, Hermann : « A la sélection du
  // mode dans la modale des paramètres d'exécution, ne pas mettre par défaut "1 rép." pour le nombre de répétitions, mais un cadre fond
  // rouge avec un trait. » : la Cible reste à renseigner (« — » sur fond rouge, ✓ indisponible), comme en Durée.]
  const initialUniform = unsetTarget();
  const uniformTarget =
    draft.uniform.target.kind === "FAILURE" || targetsById[draft.uniformId]?.[mode] !== undefined
      ? targetFor(draft.uniformId, draft.uniform.target)
      : initialUniform;
  return {
    ...draft,
    ...memory,
    pendingRemoval: null,
    mode,
    uniform: { ...draft.uniform, target: uniformTarget },
    rows: retarget(draft.rows, draft.rowIds),
    hiddenRows: retarget(draft.hiddenRows, draft.hiddenIds),
    savedVariableRows: draft.savedVariableRows ? retarget(draft.savedVariableRows, draft.savedIds!) : null,
  };
}

/**
 * Cible/Pause uniformes. À N=1 en état variable DEMANDÉ, l'état effectif est
 * uniforme sur la première ligne : le réglage affiché modifie donc cette
 * ligne (aucun contrôle actif sans effet, REV-02), et la valeur uniforme.
 */
export function setUniformTarget(draft: ExecutionSheetDraft, target: SeriesTarget): ExecutionSheetDraft {
  // PRE-7 (D-446) : la Cible commune reste réglable avec des phases (elle n'est plus Σ).
  const rows = draft.variable && draft.rows.length > 0 ? draft.rows.map((row, index) => (index === 0 ? { ...row, target } : row)) : draft.rows;
  return withUniformTarget({ ...draft, pendingRemoval: null, rows }, target);
}

export function setUniformPause(draft: ExecutionSheetDraft, pauseSeconds: number): ExecutionSheetDraft {
  const rows =
    draft.variable && draft.rows.length > 0 ? draft.rows.map((row, index) => (index === 0 ? { ...row, pauseSeconds } : row)) : draft.rows;
  return { ...draft, pendingRemoval: null, rows, uniform: { ...draft.uniform, pauseSeconds } };
}

const isRowIndex = (draft: ExecutionSheetDraft, index: number): boolean =>
  Number.isInteger(index) && index >= 0 && index < draft.rows.length;

/** Index hors bornes : aucune modification, Brouillon inchangé (annulation comprise). */
export function setRowTarget(draft: ExecutionSheetDraft, index: number, target: SeriesTarget): ExecutionSheetDraft {
  if (!isRowIndex(draft, index)) {
    return draft;
  }
  return { ...draft, pendingRemoval: null, rows: draft.rows.map((row, current) => (current === index ? { ...row, target } : row)) };
}

/** Index hors bornes : aucune modification, Brouillon inchangé (annulation comprise). */
export function setRowPause(draft: ExecutionSheetDraft, index: number, pauseSeconds: number): ExecutionSheetDraft {
  if (!isRowIndex(draft, index)) {
    return draft;
  }
  return {
    ...draft,
    pendingRemoval: null,
    rows: draft.rows.map((row, current) => (current === index ? { ...row, pauseSeconds } : row)),
  };
}

/**
 * PRE-5, D-434 (QD-434-1, AD-23, RM-250) — commande « À l'échec » de la barre du clavier,
 * pour la Cible de la seule ligne `index` : une Cible numérique (ou à renseigner) passe à
 * l'échec, la valeur numérique étant d'abord mémorisée pour cette identité et ce Mode
 * (`lastNumberById`, comme la Condition d'arrêt des séries identiques) ; une Cible à l'échec
 * reprend la dernière valeur numérique mémorisée, sinon redevient à renseigner. Mode non
 * choisi ou index hors bornes : Brouillon inchangé.
 */
export function toggleRowFailure(draft: ExecutionSheetDraft, index: number): ExecutionSheetDraft {
  if (!isRowIndex(draft, index) || draft.mode === null) {
    return draft;
  }
  const mode = draft.mode;
  const id = draft.rowIds[index];
  const target = draft.rows[index]!.target;
  if (target.kind === "FAILURE") {
    const remembered = id === undefined ? undefined : draft.lastNumberById[id]?.[mode];
    return setRowTarget(draft, index, remembered === undefined ? unsetTarget() : numberTarget(remembered));
  }
  // Une Cible à renseigner passée à l'échec n'a pas de valeur à restituer : la mémoire de ce
  // Mode est effacée (le retour la rend à renseigner, jamais une valeur plus ancienne).
  const kept: Partial<Record<ExecutionMode, number>> = { ...(id === undefined ? {} : draft.lastNumberById[id]) };
  if (target.kind === "NUMBER") kept[mode] = target.value;
  else delete kept[mode];
  const lastNumberById = id === undefined ? draft.lastNumberById : { ...draft.lastNumberById, [id]: kept };
  return { ...setRowTarget(draft, index, failureTarget()), lastNumberById };
}

/**
 * Déplace une Série (P3-07) : cible, Pause et identité voyagent ensemble,
 * les lignes sont renumérotées par leur position ; la nouvelle dernière
 * ligne porte PN. Indices hors bornes : aucun changement.
 */
export function moveRow(draft: ExecutionSheetDraft, from: number, to: number): ExecutionSheetDraft {
  if (from === to || from < 0 || to < 0 || from >= draft.rows.length || to >= draft.rows.length) {
    return draft;
  }
  const rows = [...draft.rows];
  const rowIds = [...draft.rowIds];
  const [moved] = rows.splice(from, 1);
  const [movedId] = rowIds.splice(from, 1);
  rows.splice(to, 0, moved!);
  rowIds.splice(to, 0, movedId!);
  return { ...draft, pendingRemoval: null, rows, rowIds };
}

/**
 * Retire une ligne du Tableau des séries variables par sa croix (story 3.2,
 * AC10, FR-12-05, H5 confirmée par Q29) : la ligne part avec sa Cible et sa
 * Pause, N diminue de 1 et les lignes suivantes sont renumérotées par leur
 * position. Un instantané d'annulation (`pendingRemoval`) est exposé ; il
 * remplace celui d'un retrait précédent (« autre retrait », Q29). Refusé
 * (Brouillon inchangé) à N = 1, hors Régime `variables` ou hors bornes. Un
 * retrait qui ramène N à 1 laisse la normalisation effective d'AC9 opérer.
 */
export function removeRow(draft: ExecutionSheetDraft, index: number): ExecutionSheetDraft {
  if (!draft.variable || draft.rows.length <= 1 || !Number.isInteger(index) || index < 0 || index >= draft.rows.length) {
    return draft;
  }
  const rows = [...draft.rows];
  const rowIds = [...draft.rowIds];
  const [removed] = rows.splice(index, 1);
  const [removedId] = rowIds.splice(index, 1);
  return {
    ...draft,
    count: rows.length,
    rows,
    rowIds,
    pendingRemoval: { kind: "series", index, row: removed!, rowId: removedId! },
  };
}

/**
 * Annule le dernier retrait encore valide (AC10) : la ligne revient à sa
 * position, avec sa Cible, sa Pause et son identité (donc sa mémoire par
 * Mode et sa ligne de base). Sans annulation valide, ou si sa position
 * n'existe plus (état incohérent), Brouillon inchangé, sans recalage.
 * PRE-5 (story 2.1, AD-25, FR-8) : une phase retirée revient à sa position avec
 * son identité, son libellé et sa durée ; la Cible est inchangée (D-446).
 */
export function undoRemoval(draft: ExecutionSheetDraft): ExecutionSheetDraft {
  const pending = draft.pendingRemoval;
  if (pending !== null && pending.kind === "phase") {
    return undoWorkPhaseRemoval(draft, pending);
  }
  if (pending === null || !draft.variable || !Number.isInteger(pending.index) || pending.index < 0 || pending.index > draft.rows.length) {
    return draft;
  }
  const rows = [...draft.rows];
  const rowIds = [...draft.rowIds];
  rows.splice(pending.index, 0, pending.row);
  rowIds.splice(pending.index, 0, pending.rowId);
  return { ...draft, count: rows.length, rows, rowIds, pendingRemoval: null };
}

export function setSideMode(
  draft: ExecutionSheetDraft,
  sideMode: SideMode,
  profileSideRecoverySecondsDefault: number,
): ExecutionSheetDraft {
  const activating = (draft.sideMode === null || draft.sideMode === "UNILATERAL") && sideMode !== "UNILATERAL";
  return {
    ...draft,
    pendingRemoval: null,
    sideMode,
    // P3-10 : la Pause entre les côtés est copiée du Profil à l'activation, jamais relue ensuite.
    sideRecoverySeconds: activating ? profileSideRecoverySecondsDefault : draft.sideRecoverySeconds,
  };
}

export function setSideOrder(draft: ExecutionSheetDraft, sideOrder: SideOrder): ExecutionSheetDraft {
  return { ...draft, pendingRemoval: null, sideOrder };
}

export function setSideRecovery(draft: ExecutionSheetDraft, sideRecoverySeconds: number): ExecutionSheetDraft {
  return { ...draft, pendingRemoval: null, sideRecoverySeconds };
}

export function setCadenceBeep(draft: ExecutionSheetDraft, cadenceBeepIntervalSeconds: number): ExecutionSheetDraft {
  return { ...draft, pendingRemoval: null, cadenceBeepIntervalSeconds };
}

export function setCountdown(draft: ExecutionSheetDraft, countdownSeconds: number): ExecutionSheetDraft {
  return { ...draft, pendingRemoval: null, countdownSeconds };
}

export function setEnd(draft: ExecutionSheetDraft, endSeconds: number): ExecutionSheetDraft {
  return { ...draft, pendingRemoval: null, endSeconds };
}

/**
 * Le total est éditable (roulette d'inversion) exactement quand l'état
 * EFFECTIF est Durée uniforme renseignée et que N n'est pas hérité (P42).
 */
export function isRequestedTotalEditable(draft: ExecutionSheetDraft): boolean {
  return isTotalDurationInvertible(effectiveParameters(draft), draft.inheritedSeriesCount);
}

/**
 * Inversion de la Durée totale (P3-14) — réservée à la Durée uniforme
 * EFFECTIVE. Correction revue 1 (REV-02) : à N=1 depuis un tableau variable
 * (effectif uniforme sur la première ligne), l'inversion s'applique aussi ;
 * le brouillon passe en uniforme sur cette première ligne — exactement la
 * base du calcul affiché — et le tableau reste réservé (réactivation avant ✓
 * le restitue). Le total réalisé est donc toujours celui annoncé. Story 3.2
 * (AC14, P42) : indisponible sous N hérité.
 */
export function applyRequestedTotal(
  draft: ExecutionSheetDraft,
  requestedSeconds: number,
): { readonly draft: ExecutionSheetDraft; readonly inversion: TotalDurationInversion } | null {
  const parameters = effectiveParameters(draft);
  if (!isTotalDurationInvertible(parameters, draft.inheritedSeriesCount)) {
    return null;
  }
  const inversion = invertTotalDuration(parameters, requestedSeconds, draft.inheritedSeriesCount);
  // PRE-5 (story 2.1) : passage en uniforme sans `normalizeLoad` (l'Inversion ne touche pas la charge).
  const uniform = toUniform(draft);
  return { draft: modified({ ...uniform, count: inversion.seriesCount }), inversion };
}

export type SheetCommitResult =
  | { readonly ok: true; readonly value: ExecutionParameters }
  | { readonly ok: false; readonly violations: readonly ExecutionParametersViolation[] };

/**
 * Rang de la ligne de base de chaque Série EFFECTIVE, par identité (AD-13,
 * story 3.2 AC12) ; `null` pour une ligne nouvelle.
 */
function baselineRowIndexes(draft: ExecutionSheetDraft, baseline: ExecutionParametersInput): readonly (number | null)[] {
  // Le parent ouvert peut différer de la base (Feuille rouverte après un ✓ qui a
  // réordonné) : ses rangs sont rapprochés de la base par valeur, puis par rang
  // libre (alignement injectif).
  const parentToBase = alignRowsToBaseline(draft.openedRows, seriesRowsOf(baseline), { exclusive: true });
  const originOf = (id: number | undefined): number | null => {
    const origin = id === undefined ? undefined : draft.originById[id];
    return origin === undefined ? null : (parentToBase[origin] ?? null);
  };
  if (draft.variable && draft.rows.length > 0) {
    // À N = 1, l'état effectif est uniforme sur la première ligne : sa base est celle de cette ligne.
    return draft.rows.length === 1 ? [originOf(draft.rowIds[0])] : draft.rowIds.map(originOf);
  }
  return [originOf(draft.uniformId)];
}

/**
 * ✓ (P3-16) : valide l'état EFFECTIF (repli du tableau sans effet) par la
 * validation unique (AD-13), avec la ligne de base relue à l'ouverture de
 * l'Éditeur (`null` en création), alignée par IDENTITÉ de ligne (story 3.2,
 * AC12) ; succès → paramètres normalisés à appliquer atomiquement au parent,
 * sans identité, Réserve, mémoire par Mode, `pendingRemoval` ni indicateur
 * d'héritage ; échec → aucune application, violations nommant la Série.
 *
 * PRE-5 (story 2.1, AD-25) : délègue à `sheetDraftResult`, seule fonction du ✓.
 * Sans `defaultLabel` (Feuille actuelle, qui ne crée aucune phase), un libellé
 * vide reste vide et la validation le refuse : aucun texte n'est inventé.
 */
export function commitSheetDraft(
  draft: ExecutionSheetDraft,
  baseline: ExecutionParametersInput | null = null,
  defaultLabel?: DefaultWorkPhaseLabel,
): SheetCommitResult {
  return sheetDraftResult(draft, defaultLabel, baseline);
}

/**
 * PRE-5 (story 2.1, AD-25, FR-3, FR-9, FR-14) — résultat UNIQUE du ✓, qui sert
 * à la fois sa disponibilité et `commitSheetDraft` : `normalizeWorkPhases`, puis
 * `normalizeLoad` (`exerciseLoad.ts`) sur les paramètres effectifs, puis
 * `validateForSave` (AD-13). Une somme hors de 1..3535 bloque ✓ (violation
 * `workPhases`). PRE-7 (A1.1, D-438, MFN/AC15, AC25) : une phase à 0 ou à
 * renseigner bloque ✓ (`REQUIRED` `workPhases` portant son `phaseId`) et reste
 * dans le Brouillon. `defaultLabel` vient de `strings` (le domaine n'importe pas l'i18n).
 */
export function sheetDraftResult(
  draft: ExecutionSheetDraft,
  defaultLabel: DefaultWorkPhaseLabel | undefined,
  baseline: ExecutionParametersInput | null = null,
): SheetCommitResult {
  const normalized = normalizeWorkPhases(draft, defaultLabel);
  const effective = effectiveParameters(normalized);
  const parameters = normalizeLoad(effective);
  const result =
    baseline === null
      ? validateForSave(parameters, null)
      : validateForSave(parameters, baseline, { baselineRowIndexes: baselineRowIndexes(normalized, baseline) });
  // Décision de Hermann du 16/11/2026 : « Avec » sans charge saisie bloque ✓ (charge à renseigner).
  if (!loadToFill(effective)) return result;
  const required: ExecutionParametersViolation = { code: "REQUIRED", field: "loadKg", level: "INPUT" };
  return { ok: false, violations: [...(result.ok ? [] : result.violations), required] };
}

// --- PRE-5 story 2.1 : phases de l'exercice (AD-20, AD-25, FR-2 à FR-9) -------

/**
 * À N = 1 avec un état variable DEMANDÉ, l'état effectif est uniforme sur la
 * première ligne : les transitions de phases, de charge commune et de Condition
 * d'arrêt passent d'abord par l'uniforme (`setVariable(false)`, sans normalisation
 * de la charge) pour que la Feuille et le Brouillon voient le même uniforme (AD-20).
 */
function effectiveUniform(draft: ExecutionSheetDraft): ExecutionSheetDraft {
  return draft.variable && draft.count === 1 ? toUniform(draft) : draft;
}

/** Séries identiques EFFECTIVES (N = 1 compris). */
function isEffectivelyUniform(draft: ExecutionSheetDraft): boolean {
  return !draft.variable || draft.count === 1;
}

/** Cible commune EFFECTIVE (première ligne à N = 1 en état variable demandé). */
function effectiveUniformTarget(draft: ExecutionSheetDraft): SeriesTarget {
  return draft.variable ? (draft.rows[0] ?? draft.uniform).target : draft.uniform.target;
}

/**
 * Prédicat UNIQUE d'éligibilité des phases (FR-2, AD-20). PRE-7 (D-446, qui
 * retire « Mode `DURATION` » et « Cible non `FAILURE` ») : Mode renseigné, en
 * Durée comme en Répétitions, à la cible comme à l'échec. Complément de Hermann du
 * 26/10/2026 : les séries variables sont éligibles (motif commun à toutes les lignes).
 */
export function canEnableWorkPhases(draft: ExecutionSheetDraft): boolean {
  return draft.mode !== null;
}

/**
 * Phases modifiées par une transition. PRE-7 (D-446) : la Cible n'est plus
 * redérivée (`deriveSeriesDuration`, seul écrivain de D = Σ, est supprimée) ;
 * modifier les phases ne touche jamais la Cible.
 */
function withWorkPhases(draft: ExecutionSheetDraft, workPhases: readonly DraftWorkPhase[]): ExecutionSheetDraft {
  return { ...draft, workPhases, pendingRemoval: null };
}

/**
 * Phases Avec / Sans (FR-5, FR-8, D-432, décision de Hermann du 19/10).
 * - Avec, sans phase et si `canEnableWorkPhases` : DEUX phases à libellé vide,
 *   identités tirées de `nextPhaseId`, durées `null` (à renseigner). PRE-7 (Q5,
 *   arbitrage de Hermann du 26/10/2026, PHC-20261026 : « activer les phases ne
 *   copie pas la cible de série comme durée du motif ») : le préremplissage de la
 *   première phase par D-432 est retiré. Sinon : refus, Brouillon inchangé.
 * - Sans : `workPhases = []`. PRE-7 (D-448, point 4, qui remplace « aucune mémoire des
 *   anciennes phases » pendant l'édition) : les phases retirées sont gardées dans
 *   `disabledWorkPhases` ; revenir à Avec dans la même ouverture les restitue (libellés,
 *   durées, identités, nombre) au lieu de deux phases vides. Hors édition (nouvelle
 *   ouverture), Avec recrée deux phases vides (Q5).
 *
 * PRE-7 (D-446) : la Cible est inchangée dans les deux sens (elle n'est plus la
 * somme des phases).
 */
export function setWorkPhasesEnabled(draft: ExecutionSheetDraft, enabled: boolean): ExecutionSheetDraft {
  if (!enabled) {
    return draft.workPhases.length === 0
      ? draft
      : { ...draft, workPhases: [], disabledWorkPhases: draft.workPhases, pendingRemoval: null };
  }
  if (draft.workPhases.length > 0 || !canEnableWorkPhases(draft)) {
    return draft;
  }
  // AD-20 : à N = 1 en état variable demandé, la transition passe par l'uniforme effectif.
  const uniform = effectiveUniform(draft);
  const remembered = draft.disabledWorkPhases;
  if (remembered !== null && remembered.length > 0) {
    // D-448 (point 4) : identités déjà allouées pendant l'ouverture, `nextPhaseId` inchangé (MFN-02).
    return withWorkPhases({ ...uniform, disabledWorkPhases: null }, remembered);
  }
  const id = uniform.nextPhaseId;
  return withWorkPhases({ ...uniform, nextPhaseId: id + 2 }, [
    { id, label: "", durationSeconds: null },
    { id: id + 1, label: "", durationSeconds: null },
  ]);
}

/**
 * SEULE transition du stepper du nombre de phases (D-432, QR-1), bornée à 2..6
 * et d'un pas : n + 1 ajoute en fin une phase à la durée de la dernière (`null`
 * si la dernière est `null`), refusé à six ; n − 1 retire la dernière par le même
 * retrait annulable que la croix (`removeWorkPhase`). Le refus sous deux vient des
 * bornes 2..6 propres au stepper (D-432), pas de `removeWorkPhase`, qui permet
 * 2 → Sans (D-438). Toute autre valeur : Brouillon inchangé.
 */
export function setWorkPhaseCount(draft: ExecutionSheetDraft, count: number): ExecutionSheetDraft {
  const length = draft.workPhases.length;
  if (
    length === 0 ||
    !Number.isInteger(count) ||
    count < WORK_PHASE_LIMITS.controlMinCount ||
    count > WORK_PHASE_LIMITS.maxCount ||
    Math.abs(count - length) !== 1
  ) {
    return draft;
  }
  if (count < length) {
    return removeWorkPhase(draft, draft.workPhases[length - 1]!.id);
  }
  const last = draft.workPhases[length - 1]!;
  const id = draft.nextPhaseId;
  return withWorkPhases({ ...draft, nextPhaseId: id + 1 }, [
    ...draft.workPhases,
    { id, label: "", durationSeconds: last.durationSeconds },
  ]);
}

/** Rang de la phase d'identité `phaseId`, ou -1. */
function workPhaseIndex(draft: ExecutionSheetDraft, phaseId: number): number {
  return draft.workPhases.findIndex((phase) => phase.id === phaseId);
}

/**
 * Retrait annulable d'une phase par sa croix, ou de la dernière par le stepper −
 * (FR-8, AD-25, Q29) : `pendingRemoval` de type `phase` remplace toute annulation
 * en attente (série ou phase). Refusé pour une identité inconnue.
 *
 * PRE-7 (A1.1, D-438, qui remplace D-371 et D-432 pour le retrait seulement) :
 * permis dès deux phases. Le retrait de l'avant-dernière efface la structure
 * (Sans), et `pendingRemoval.clearedPhases` garde les deux phases pour
 * l'annulation. PRE-7 (D-446 §4, qui remplace « durée restante = durée de
 * série » de D-438) : la Cible est inchangée. Une phase seule (relue des données) n'est pas retirable par la
 * croix : Sans reste le geste. Le stepper reste borné à 2..6 (`setWorkPhaseCount`).
 */
export function removeWorkPhase(draft: ExecutionSheetDraft, phaseId: number): ExecutionSheetDraft {
  const index = workPhaseIndex(draft, phaseId);
  if (index < 0 || draft.workPhases.length < WORK_PHASE_LIMITS.controlMinCount) {
    return draft;
  }
  const workPhases = [...draft.workPhases];
  const [removed] = workPhases.splice(index, 1);
  if (workPhases.length === 1) {
    return {
      ...draft,
      workPhases: [],
      // PRE-7 (D-448, point 4) : passage à Sans par la croix — Avec restitue aussi les deux phases.
      disabledWorkPhases: [...draft.workPhases],
      pendingRemoval: { kind: "phase", index, phase: removed!, clearedPhases: [...draft.workPhases] },
    };
  }
  return { ...withWorkPhases(draft, workPhases), pendingRemoval: { kind: "phase", index, phase: removed! } };
}

/**
 * Annulation du retrait d'une phase : ordre, libellé, durée, identité et nombre restitués (D-446 : Cible inchangée).
 * PRE-7 (D-438) : après un passage à Sans par la croix, les deux phases sont restituées.
 */
function undoWorkPhaseRemoval(
  draft: ExecutionSheetDraft,
  pending: Extract<PendingRemoval, { readonly kind: "phase" }>,
): ExecutionSheetDraft {
  const length = draft.workPhases.length;
  if (pending.clearedPhases !== undefined) {
    return length === 0 && pending.clearedPhases.length > 0 ? withWorkPhases(draft, pending.clearedPhases) : draft;
  }
  if (
    length === 0 ||
    length >= WORK_PHASE_LIMITS.maxCount ||
    !Number.isInteger(pending.index) ||
    pending.index < 0 ||
    pending.index > length ||
    workPhaseIndex(draft, pending.phase.id) >= 0
  ) {
    return draft;
  }
  const workPhases = [...draft.workPhases];
  workPhases.splice(pending.index, 0, pending.phase);
  return withWorkPhases(draft, workPhases);
}

/**
 * Déplace une phase (FR-4, AD-27) : libellé, durée et identité voyagent ensemble ;
 * la Cible est inchangée. Indices hors bornes ou sur place : Brouillon inchangé.
 */
export function moveWorkPhase(draft: ExecutionSheetDraft, from: number, to: number): ExecutionSheetDraft {
  const length = draft.workPhases.length;
  const valid = (index: number) => Number.isInteger(index) && index >= 0 && index < length;
  if (from === to || !valid(from) || !valid(to)) {
    return draft;
  }
  const workPhases = [...draft.workPhases];
  const [moved] = workPhases.splice(from, 1);
  workPhases.splice(to, 0, moved!);
  return { ...draft, workPhases, pendingRemoval: null };
}

/**
 * Libellé d'une phase (FR-6) : refusé au-delà de 20 points de code (comme le
 * CHECK `length()` de SQLite, AD-26) ou pour une identité inconnue. Un libellé
 * vide reste vide : le libellé par défaut est affiché selon la position, puis
 * stocké au ✓ (`normalizeWorkPhases`, QN-3).
 */
export function setWorkPhaseLabel(draft: ExecutionSheetDraft, phaseId: number, label: string): ExecutionSheetDraft {
  const index = workPhaseIndex(draft, phaseId);
  if (index < 0 || codePointLength(label) > WORK_PHASE_LIMITS.labelMaxLength) {
    return draft;
  }
  return {
    ...draft,
    pendingRemoval: null,
    workPhases: draft.workPhases.map((phase, current) => (current === index ? { ...phase, label } : phase)),
  };
}

/**
 * Durée d'une phase (FR-7) : entier ≥ 0 ou `null` (à renseigner), sans borne
 * propre hors celle de la somme (contrôlée au ✓) ; sinon, ou pour une identité
 * inconnue, Brouillon inchangé. PRE-7 (D-446) : la Cible est inchangée.
 */
export function setWorkPhaseDuration(
  draft: ExecutionSheetDraft,
  phaseId: number,
  durationSeconds: number | null,
): ExecutionSheetDraft {
  const index = workPhaseIndex(draft, phaseId);
  if (index < 0 || (durationSeconds !== null && (!Number.isInteger(durationSeconds) || durationSeconds < 0))) {
    return draft;
  }
  return withWorkPhases(
    draft,
    draft.workPhases.map((phase, current) => (current === index ? { ...phase, durationSeconds } : phase)),
  );
}

/**
 * D-608 (D-573 point 6, Hermann, 26/11/2026 ; Formats § 9.10) : active ou désactive le son de la phase d'identité `phaseId`
 * (bip et annonce du changement de phase à l'exécution). Phase inconnue : Brouillon inchangé.
 */
export function toggleWorkPhaseSound(draft: ExecutionSheetDraft, phaseId: number): ExecutionSheetDraft {
  const index = workPhaseIndex(draft, phaseId);
  if (index < 0) return draft;
  return withWorkPhases(
    draft,
    draft.workPhases.map((phase, current) => {
      if (current !== index) return phase;
      if (phase.soundOff === true) {
        const { soundOff: _soundOff, ...rest } = phase;
        return rest;
      }
      return { ...phase, soundOff: true as const };
    }),
  );
}

/**
 * Normalisation des phases au ✓ (FR-9, AD-20, QN-3) : un libellé vide (après
 * suppression des espaces extérieurs) devient `defaultLabel(n)` selon sa
 * position, stocké ensuite comme un libellé ordinaire (sans `defaultLabel`, il
 * reste vide et la validation le refuse). PRE-7 (D-446) : la Cible est inchangée.
 *
 * PRE-7 (A1.1, D-438, MFN-02 ; D-438 remplace D-373 pour la suppression silencieuse
 * et écarte les consignes de nettoyage FR-3/FR-9/AD-20, le nommage par défaut restant) :
 * plus aucune phase n'est retirée ni aucune structure effacée. Une phase à 0 ou
 * `null` reste présente, non renseignée, et la validation refuse le ✓ ; une
 * phase seule relue des données reste une phase.
 */
export function normalizeWorkPhases(draft: ExecutionSheetDraft, defaultLabel?: DefaultWorkPhaseLabel): ExecutionSheetDraft {
  if (draft.workPhases.length === 0) {
    return draft;
  }
  const named = draft.workPhases.map((phase, index) =>
    phase.label.trim() === "" && defaultLabel !== undefined ? { ...phase, label: defaultLabel(index + 1) } : phase,
  );
  return { ...draft, workPhases: named };
}

// --- PRE-5 story 2.1 : charge (AD-19, FR-10 à FR-14, Δ16 à Δ20, Δ48) -----------

/**
 * Charge Avec / Sans (FR-10, FR-14, AD-19). Sans : seules les valeurs restent,
 * conservées partout (D-249 ne s'applique pas à la charge). Avec : `reactivateLoad`
 * sur les paramètres demandés : les valeurs sont restaurées telles quelles, zéros compris ;
 * toutes nulles (ou aucune mémorisée), la charge est à renseigner (`loadToFill`, décision de
 * Hermann du 16/11/2026). [0,25 kg posé sur chaque valeur à 0 — remplacé le 16/11/2026.]
 * À N = 1 en état variable demandé, l'uniforme est pris d'abord.
 */
export function setLoadEnabled(draft: ExecutionSheetDraft, enabled: boolean): ExecutionSheetDraft {
  if (enabled === draft.loadEnabled) {
    return draft;
  }
  const uniform = effectiveUniform(draft);
  if (!enabled) {
    return { ...uniform, loadEnabled: false, pendingRemoval: null };
  }
  const reactivated = reactivateLoad(requestedParameters(uniform));
  return { ...uniform, loadEnabled: reactivated.loadEnabled, pendingRemoval: null };
}

/** Cible d'une saisie de charge : la charge commune, ou une ligne active désignée par son identité (AD-27). */
export type LoadValueTarget = "uniform" | { readonly rowId: number };

/**
 * Saisie d'une charge (FR-11, FR-13, FR-14, §9-10) : arrondie au 0,25 supérieur
 * (`roundLoadUp`) ; `null` (champ vidé) vaut 0, donc aucune charge pour cette
 * série ; la saisie ne se propage pas aux autres séries. Jamais de `normalizeLoad`
 * ici (Précédent / Suivant ne masquent pas la colonne) : voir `normalizeDraftLoad`.
 * Valeur négative ou non finie, identité inconnue, ou charge commune en variables
 * effectives : Brouillon inchangé. La charge commune à N = 1 en état variable
 * demandé passe d'abord par l'uniforme.
 */
export function setLoadValue(draft: ExecutionSheetDraft, target: LoadValueTarget, kg: number | null): ExecutionSheetDraft {
  if (kg !== null && (!Number.isFinite(kg) || kg < 0)) {
    return draft;
  }
  const loadKg = roundLoadUp(kg ?? 0);
  if (target === "uniform") {
    if (!isEffectivelyUniform(draft)) {
      return draft;
    }
    const uniform = effectiveUniform(draft);
    return { ...uniform, pendingRemoval: null, uniform: { ...uniform.uniform, loadKg } };
  }
  const index = draft.rowIds.indexOf(target.rowId);
  if (!draft.variable || index < 0 || index >= draft.rows.length) {
    return draft;
  }
  return {
    ...draft,
    pendingRemoval: null,
    rows: draft.rows.map((row, current) => (current === index ? { ...row, loadKg } : row)),
  };
}

/**
 * Fermeture du clavier d'une charge (FR-14, AD-19). Décision de Hermann du 16/11/2026 : une charge
 * « Avec » toute à 0 reste à renseigner (`loadToFill` : « — » sur fond rouge, ✓ indisponible) ; seul
 * « Sans » retire la charge. Brouillon inchangé. [Tout à 0 faisait passer à Sans (`normalizeLoad`) —
 * remplacé le 16/11/2026.]
 */
export function normalizeDraftLoad(draft: ExecutionSheetDraft): ExecutionSheetDraft {
  return draft;
}

// --- PRE-5 story 2.1 : Condition d'arrêt (AD-23, FR-19, FR-21) -----------------

/** Choix de la Condition d'arrêt en séries identiques. */
export type StopConditionChoice = "FAILURE" | "TARGET";

/**
 * Condition d'arrêt en séries identiques (FR-19, FR-21, AD-23) : À l'échec écrit
 * `FAILURE` dans la Cible commune (toutes les séries) après avoir mémorisé la
 * valeur `NUMBER` courante ; À la cible restaure la dernière valeur `NUMBER`
 * connue dans le Brouillon pour cette identité et ce Mode (`lastNumberById`),
 * sinon `UNSET`. Refusée en variables effectives (N ≥ 2 : résultat dérivé, FR-20).
 * PRE-7 (D-446, remplace le refus vers À l'échec avec des phases, FR-2) : permise
 * avec des phases, qui sont conservées. À N = 1 en état variable demandé,
 * l'uniforme est pris d'abord. Choix déjà en vigueur : Brouillon inchangé.
 */
export function setStopCondition(draft: ExecutionSheetDraft, condition: StopConditionChoice): ExecutionSheetDraft {
  if (!isEffectivelyUniform(draft)) {
    return draft;
  }
  const current = effectiveUniformTarget(draft);
  if ((condition === "FAILURE") === (current.kind === "FAILURE")) {
    return draft;
  }
  const uniform = effectiveUniform(draft);
  if (condition === "FAILURE") {
    const memory = rememberCurrentTargets(uniform);
    return withUniformTarget({ ...uniform, ...memory, pendingRemoval: null }, failureTarget());
  }
  const remembered = uniform.mode === null ? undefined : uniform.lastNumberById[uniform.uniformId]?.[uniform.mode];
  return withUniformTarget({ ...uniform, pendingRemoval: null }, remembered === undefined ? unsetTarget() : numberTarget(remembered));
}

/** Première Série incomplète (message « Série n », v13 §6), ou `null`. */
export function firstIncompleteSeries(violations: readonly ExecutionParametersViolation[]): number | null {
  const withSeries = violations.find((violation) => violation.field === "target" && violation.seriesNumber);
  return withSeries?.seriesNumber ?? null;
}
