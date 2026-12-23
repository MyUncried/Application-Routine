import type { BodyZone } from "@/domain/body-zones/BodyZone";
import type { Category } from "@/domain/categories/Category";
import {
  allTargetsFailure,
  hasMissingPhaseDuration,
  hasUnsetTarget,
  isBilateral,
  seriesCountOf,
  seriesRowsOf,
  zeroVolumeViolations,
  type ExecutionParametersInput,
  type SeriesTarget,
} from "@/domain/activities/ExecutionParameters";
import { formatPhraseDuration } from "@/domain/activities/durationFormat";
import { phasesToVerifyIn } from "@/domain/activities/parametersToVerify";
import {
  computeSeriesCircuitOccurrenceDuration,
  hasDurationAmount,
  type ExerciseDurationKind,
  type SessionDurationResult,
} from "@/domain/activities/executionCalculations";
import { computeActivityDurationResult, computeStructuredSessionDuration } from "@/domain/sessions/calculations";
import { DEFAULT_CIRCUIT_NATURE, type CircuitNature } from "@/domain/sessions/circuit";
import { groupActivitiesByZone, occurrenceDisplayName } from "@/domain/sessions/composition";
import { amrapIncrementMissing } from "@/domain/sessions/configurationValidity";
import { DEFAULT_TOUR_REPEAT_COUNT, SESSION_BOUNDARY_SECONDS_MAX } from "@/domain/sessions/defaults";
import { circuitRoleOf } from "@/domain/sessions/formats";
import type { ElementFormat } from "@/domain/sessions/formats/elementFormat";
import type { SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { SideMode } from "@/domain/sessions/sideMode";
import { formatEstimatedDuration } from "@/features/sessions/formatSessionSummary";
import { formatTwoDigits, fromTotalSeconds } from "@/features/sessions/wheelPickerMath";
import { strings } from "@/shared/i18n";
import { formatReadableDistance } from "@/shared/i18n/format";

/**
 * Fonctions de présentation pures de l'écran Composition (T01-S07),
 * séparées de `resources/fr.ts` pour la même raison que
 * `formatSessionSummary.ts` (T01-S06) : ce fichier reste un arbre de
 * chaînes statiques, sans logique d'assemblage ni d'arrondi.
 */

export type CompositionSummaryFacts = {
  /** Collection ORDONNÉE d'Activités (`SessionDraft.exercises`, complétion REWORK12) — remplace l'ancien champ `exercise` singulier. */
  readonly exercises: readonly SessionDraftExercise[];
  /**
   * T02-S01 (D-058/CE-T02-01) : répétition du Tour, entier `1..99`. Champ
   * optionnel — `DEFAULT_TOUR_REPEAT_COUNT` (`1`) par défaut, valeur pour
   * laquelle la synthèse est rigoureusement identique à celle de T01 (les
   * Activités du Tour ne sont alors multipliées par rien).
   */
  readonly tourRepeatCount?: number;
  /** PRE-6 (story 1.3) : nature du Circuit du brouillon, lue `?? "TOURS"`. */
  readonly circuitNature?: CircuitNature;
};

/**
 * PRE-6 story 7.8 (D-443, « Durée de la Séance ») : pas d'arrondi (15 s) de la durée de la Séance
 * affichée dans la zone de contexte.
 */
/** [Tranche de 15 s de la durée affichée — sans effet depuis la décision du 07/12/2026 (valeur exacte).] */
export const SESSION_DURATION_ROUNDING_SECONDS = 15;

/**
 * Durée de séance de la zone de contexte de la Composition (PRE-6 story 2.1, CE-T03-08, RM-159) :
 * TOUTES les occurrences, développées selon la nature du Circuit (`computeStructuredSessionDuration`,
 * autorité unique du Domaine), sans Compte à rebours initial ni Fin de séance.
 *
 * [D-647, 07/12/2026 : valeur exacte, sans tranche de 15 s ni « ≈ » d'une durée exacte — remplace l'estimation ci-dessous.]
 * PRE-6 story 7.8 (D-443, remplace l'arrondi à la minute supérieure de cet affichage) : une
 * ESTIMATION arrondie aux 15 secondes les plus proches (`Math.round`, une demi-tranche monte),
 * précédée de « ≥ » si un travail est inconnu (borne minimale) et de « ≈ » sinon — même règle de
 * choix que l'estimation existante (`SessionDurationResult.kind`), la durée affichée n'étant
 * jamais exacte une fois arrondie. Format en minutes et secondes, sans minute nulle ni seconde
 * nulle (« ≈ 12 min 15 s », « ≈ 45 s », « ≈ 3 min ») ; une séance vide (exactement 0) : « 0 s ».
 * Le calcul de la durée et les autres affichages sont inchangés.
 */
export function formatCompositionSessionDuration(facts: CompositionSummaryFacts): string {
  // Même répartition en zones que l'affichage de la Composition.
  const zones = groupActivitiesByZone(facts.exercises);
  return formatSessionDurationEstimate(
    computeStructuredSessionDuration({
      beforeTour: zones.beforeTour,
      inTour: zones.inTour,
      afterTour: zones.afterTour,
      tourRepeatCount: facts.tourRepeatCount ?? DEFAULT_TOUR_REPEAT_COUNT,
      circuitNature: facts.circuitNature ?? DEFAULT_CIRCUIT_NATURE,
    }),
  );
}

/**
 * PRE-9 B.1a (D-451, complément du 28/10, qui remplace la clause de D-443 masquant la durée ;
 * ch. 10 « Le contrôle » : « La durée figure à droite ») : durée de l'en-tête du Circuit.
 *
 * - Périmètre et calcul (inchangés, ancien résumé du Circuit, D-382, D-390, D-399) : les seules
 *   occurrences `IN_TOUR`, développées selon la nature et N par l'autorité unique du Domaine
 *   (`computeStructuredSessionDuration` restreinte à la zone `IN_TOUR`) ; aucune formule locale.
 * - Format : celui de la durée de la Séance (`formatSessionDurationEstimate`, « ≈ » / « ≥ », tranches
 *   de 15 s), le seul format d'estimation en vigueur — la référence (§4) laisse « l'arrondi précis »
 *   à qualifier ; aucun arrondi propre au Circuit n'est inventé. Circuit vide : « 0 s ».
 */
export function formatCircuitDuration(facts: CompositionSummaryFacts): string {
  const zones = groupActivitiesByZone(facts.exercises);
  return formatSessionDurationEstimate(
    computeStructuredSessionDuration({
      beforeTour: [],
      inTour: zones.inTour,
      afterTour: [],
      tourRepeatCount: facts.tourRepeatCount ?? DEFAULT_TOUR_REPEAT_COUNT,
      circuitNature: facts.circuitNature ?? DEFAULT_CIRCUIT_NATURE,
    }),
  );
}

/**
 * Format partagé d'une durée typée du Domaine. PRE-3 : « ≥ » si un travail est inconnu, « ≈ » si une
 * contribution est estimée (Répétitions avec bip), aucun symbole sinon. PRE-4 (story 2.4, AC5) : la
 * borne minimale garde ses secondes (105 s → « ≥ 1 min 45 s ») ; `exact` et `estimated` gardent
 * `formatEstimatedDuration` et son arrondi à la minute supérieure (P41). Une borne de 0 s garde
 * « ≥ 0 min », jamais « 0 s » (règle P47). Story 7.8 : sert encore au nom accessible d'une carte
 * (la durée de séance a son propre format, `formatSessionDurationEstimate`).
 */
function formatSessionDurationResult(duration: SessionDurationResult): string {
  return duration.kind === "lowerBound" && duration.seconds > 0
    ? `${strings.shared.durationNature.lowerBoundPrefix}${formatPhraseDuration(duration.seconds)}`
    : formatEstimatedDuration(duration.seconds, duration.kind);
}

/**
 * [Story 7.8 : estimation par tranches de 15 s — remplacé le 07/12/2026 par D-647 : valeur exacte, voir le corps de la fonction.]
 * - « ≈ » (exacte ou estimée) : tranche la plus proche (`Math.round`) ; une durée positive ne
 *   s'affiche jamais « ≈ 0 s » (au moins une tranche, 15 s).
 * - « ≥ » (borne minimale) : tranche inférieure (`Math.floor`), pour que le minimum affiché reste
 *   vrai (98 s → « ≥ 1 min 30 s ») ; une borne nulle reste « ≥ 0 s ».
 * - Séance vide (exactement 0) : « 0 s », sans préfixe. Durée non finie : traitée comme 0.
 */
export function formatSessionDurationEstimate(duration: SessionDurationResult): string {
  // Décision de Hermann du 07/12/2026 (« Pas d'arrondi, la valeur exacte partout ») : valeur exacte, sans tranche de 15 s ;
  // « ≥ » si un travail est inconnu, « ≈ » si une contribution est estimée, aucun symbole si la durée est exacte.
  // [Story 7.8, D-443 : tranches de 15 s (`Math.floor` pour « ≥ », `Math.round` sinon) et « ≈ » sur toute durée positive — remplacé.]
  const seconds = Number.isFinite(duration.seconds) ? Math.max(0, duration.seconds) : 0;
  const { estimatedPrefix, lowerBoundPrefix } = strings.shared.durationNature;
  if (duration.kind === "lowerBound") {
    return `${lowerBoundPrefix}${formatPhraseDuration(seconds)}`;
  }
  if (seconds === 0 || duration.kind === "exact") {
    return formatPhraseDuration(seconds);
  }
  return `${estimatedPrefix}${formatPhraseDuration(seconds)}`;
}

/** Story 7.8 : valeur d'une borne de séance, en secondes seulement, bornée à 0..60 (« 45 s »). */
export function formatBoundarySecondsValue(totalSeconds: number): string {
  const seconds = Number.isFinite(totalSeconds) ? Math.min(SESSION_BOUNDARY_SECONDS_MAX, Math.max(0, Math.round(totalSeconds))) : 0;
  // Hermann, 08/11/2026 au soir : « Partout veut bien dire partout » — « 45″ ». [« 45 s » (`boundarySecondsUnit`) — remplacé le
  // 08/11/2026 au soir.]
  return formatPhraseDuration(seconds);
}

/**
 * Historique (story 7.8 : plus aucun consommateur ; les bornes de séance utilisent
 * `formatBoundarySecondsValue`). Valeur affichée sur une ligne `Compte à rebours initial`/`Fin de séance`
 * (Composition) ou `Durée`/`Pause après Série` (Exercice, T01-S08) avant
 * ouverture du sélecteur, ex. `"00 min 10 s"`. `maxTotalSeconds` par défaut
 * inchangé (3599, V1, Composition) ; l'écran Exercice passe explicitement
 * `WHEEL_EXERCISE_DURATION_SECONDS_MAX`/`WHEEL_PAUSE_SECONDS_MAX` (5999).
 */
export function formatDurationRowValue(
  totalSeconds: number,
  maxTotalSeconds?: number,
): string {
  const { minutes, seconds } = fromTotalSeconds(totalSeconds, maxTotalSeconds);
  return `${formatTwoDigits(minutes)} min ${formatTwoDigits(seconds)} s`;
}

export type ExerciseRowSummaryFacts = {
  /**
   * PRE-4 (story 1.1, AD-3, AD-6) : paramètres typés de l'Exercice — seule
   * source du Mode, des Cibles, de N et des Pauses (aucun scalaire, aucun
   * `?? 0`). Une `ActivityDefinition` ou un `SessionDraftExercise` les portent.
   */
  readonly executionParameters: ExecutionParametersInput;
  /**
   * V2-BILAT-01 (plan `## UI`, « Composition cards and summaries ») :
   * direction PROPRE de l'Activité — champ OPTIONNEL, `UNILATERAL` par
   * défaut : un appelant qui ne la transmet pas produit exactement le résumé
   * d'avant cette tranche.
   */
  readonly sideMode?: SideMode;
  /**
   * V2-BILAT-01 : `true` lorsque la direction EFFECTIVEMENT appliquée à
   * cette Activité provient du Tour plutôt que de sa propre configuration —
   * jamais dérivé ici. Aucune clause de direction n'est jamais affichée pour
   * une direction héritée.
   */
  readonly isSideModeInherited?: boolean;
  /**
   * PRE-9 — recette iPhone n° 2 du 31/10/2026, constat e : phases « à vérifier » de l'Exercice
   * (`Activity`, `ActivityDefinition`, `SessionDraftExercise`). Absent : synthèse d'avant.
   */
  readonly phasesToVerify?: readonly number[];
  /** Recette iPhone du 29/11/2026 (Hermann : « … Il manque le tableau des séries variables avec les trois valeurs avec un statut "à vérifier". » ; arbitrage du même jour : toutes les valeurs, statut levé au ✓) : séries recopiées à l'entrée en alternance (`SessionDraftExercise.seriesToVerify`). Absent : rien à vérifier. */
  readonly seriesToVerify?: true;
};

/**
 * PRE-9 — recette iPhone n° 2 du 31/10/2026, constat e (Hermann : « avec le texte « Paramètre à
 * vérifier » à la place de « Paramètre à compléter ». S'il y a à la fois des paramètre à vérifier et
 * à compléter, la codification des paramètres à compléter est prioritaire. ») : une synthèse qui
 * n'est pas « Paramètres à compléter » devient « Paramètre à vérifier » dès qu'une phase encore
 * présente et renseignée est marquée (`phasesToVerifyIn`).
 */
function withParametersToVerify(summary: string, facts: Pick<ExerciseRowSummaryFacts, "executionParameters" | "phasesToVerify" | "seriesToVerify">): string {
  if (isIncompleteSummary(summary)) return summary;
  // Recette iPhone du 29/11/2026 : séries recopiées à l'entrée en alternance, « Paramètre à vérifier » comme les phases.
  return facts.seriesToVerify === true || phasesToVerifyIn(facts.executionParameters, facts.phasesToVerify).length > 0
    ? strings.executionParameters.card.toVerify
    : summary;
}

/**
 * PRE-9 — recette iPhone n° 2 du 31/10/2026, constat e : vrai si la synthèse est « Paramètre à
 * vérifier », que les présentations rendent en orange (carte de Composition sur fond orange pâle).
 */
export function isToVerifySummary(summary: string): boolean {
  return summary === strings.executionParameters.card.toVerify;
}

/**
 * Durée compacte et lisible, sans segment inutile (contrairement à
 * `formatDurationRowValue`, qui affiche toujours minutes ET secondes sur
 * deux chiffres pour une roulette) : `"45 s"` (< 1 min), `"1 min"` (secondes
 * nulles), `"1 min 30 s"` (les deux). Réservée à `formatExerciseRowSummary`
 * ci-dessous — demande CHANGES_REQUESTED T01-S08 (commentaire GitHub
 * 5442860439), format non issu de la documentation fonctionnelle
 * préexistante.
 *
 * PRE-4 (story 2.2, AC1, AD-5) : converge sur le formateur unique du
 * domaine (`durationFormat.ts`), sans borne de roulette : sorties
 * inchangées.
 */
export function formatCompactDuration(totalSeconds: number): string {
  return formatPhraseDuration(totalSeconds);
}

function formatCountWithUnit(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/**
 * Résumé détaillé de la ligne Exercice dans Composition et sur la carte
 * Catalogue (T01-S08, CHANGES_REQUESTED — commentaire GitHub 5442860439,
 * décision D-095).
 *
 * Mode Durée : `N série(s) de X min Y s avec Z min Y s de pause par série`.
 * Mode Répétitions : `N série(s) de X répétition(s) avec Z min Y s de pause
 * par série`. La clause de pause est entièrement omise lorsque la Pause vaut
 * 0 — jamais affichée comme `"avec 0 s de pause"`. La Consigne et les Zones
 * corporelles ne figurent jamais dans ce résumé.
 *
 * **V2-BILAT-01** : lorsque la direction est bilatérale ET PROPRE à
 * l'Activité (jamais `facts.isSideModeInherited`), la clause
 * `exerciseRow.perSide` (« par côté ») s'insère immédiatement après
 * « {N} série(s) » — seule marque de bilatéralité de la carte.
 *
 * **PRE-4 (story 1.1, AD-6, Q24, Q17, H28)** : lecture des Cibles TYPÉES,
 * jamais des scalaires ni d'un `?? 0` :
 * - toutes les Cibles `FAILURE` (ancien mode « à l'échec » migré), en Régime
 *   identiques comme variables : « {N} séries à l’échec » (clause de Pause
 *   commune conservée en identiques) — jamais « 0 s » ni « 0 rép. » ;
 * - Régime variables : indicateur compact « {N} séries variables » (v13 §7) ;
 * - Mode non renseigné ou Cible à renseigner (`UNSET`, héritée) : le texte
 *   existant « Paramètres à compléter. », sans aucune valeur inventée.
 */
export function formatExerciseRowSummary(facts: ExerciseRowSummaryFacts): string {
  return withParametersToVerify(exerciseRowSummaryOf(facts), facts);
}

function exerciseRowSummaryOf(facts: ExerciseRowSummaryFacts): string {
  const exerciseRow = strings.screens.composition.exerciseRow;
  const recap = strings.screens.exercise.recap;
  const parameters = facts.executionParameters;

  const isOwnBilateral = (facts.sideMode ?? "UNILATERAL") !== "UNILATERAL" && !facts.isSideModeInherited;
  const count = seriesCountOf(parameters);
  const seriesLabel = `${formatCountWithUnit(
    count,
    exerciseRow.seriesSingular,
    exerciseRow.seriesPlural,
  )}${isOwnBilateral ? ` ${exerciseRow.perSide}` : ""}`;

  // PRE-7 (D-446) : une durée de phase manquante (Exercice frère incomplet) ne force plus la
  // Cible à `UNSET` ; elle reste « Paramètres à compléter. » (MFN-08), avant tout échec.
  if (hasMissingPhaseDuration(parameters)) {
    return strings.executionParameters.card.incomplete;
  }

  // Tout échec : aucune Cible numérique ; le nom n'est jamais répété dans la
  // synthèse compacte. Clause de Pause omise à 0 s, en Régime variables, ou
  // lorsqu'une seule Série ne crée aucun intervalle.
  if (allTargetsFailure(parameters)) {
    const base = `${seriesLabel} ${exerciseRow.toFailure}`;
    const series = parameters.series;
    if (series.kind !== "UNIFORM" || series.pauseSeconds <= 0 || count <= 1) {
      return base;
    }
    return `${base}, ${exerciseRow.withPause} ${formatCompactDuration(series.pauseSeconds)} ${recap.pauseLabel} ${recap.pauseSuffix}`;
  }

  if (parameters.mode === null || hasUnsetTarget(parameters)) {
    return strings.executionParameters.card.incomplete;
  }

  if (parameters.series.kind === "VARIABLE") {
    const summary = strings.executionParameters.summary;
    return (isOwnBilateral ? summary.variableSeriesPerSide : summary.variableSeries).replace("{n}", String(count));
  }

  const target = parameters.series.target;
  if (target.kind !== "NUMBER") {
    return strings.executionParameters.card.incomplete;
  }

  const activityLabel =
    parameters.mode === "DURATION"
      ? formatCompactDuration(target.value)
      : parameters.mode === "DISTANCE" && parameters.distance !== undefined
        ? formatReadableDistance(target.value)
        : formatCountWithUnit(target.value, exerciseRow.repetitionSingular, exerciseRow.repetitionPlural);

  const base = `${seriesLabel} ${exerciseRow.of} ${activityLabel}`;
  const pauseSeconds = parameters.series.pauseSeconds;

  if (pauseSeconds <= 0) {
    return base;
  }

  return `${base} ${exerciseRow.withPause} ${formatCompactDuration(pauseSeconds)} ${exerciseRow.pauseSuffix}`;
}

/**
 * Séparateur canonique des listes compactes de cette famille d'écrans —
 * historiquement celui de `formatCompositionSummary` (`N activités · durée`,
 * avant PRE-6 story 1.3), extrait ici en constante partagée pour garantir
 * la cohérence demandée entre la synthèse d'une ligne Activité et sa ligne
 * de Zones corporelles, plutôt que deux littéraux pouvant diverger.
 */
export const COMPACT_LIST_SEPARATOR = " · ";

/**
 * Zones corporelles d'UNE Activité, pour la ligne dédiée de sa carte dans
 * Composition (correction compacte LOT_3_OF_3, demande utilisateur directe
 * — autorisée bien qu'absente de Figma ; elle ne crée aucune nouvelle
 * persistance : `bodyZoneIds` existe déjà sur `SessionDraftExercise` depuis
 * T01-S08, seule sa RESTITUTION est ajoutée).
 *
 * Contrat :
 * - restitue EXCLUSIVEMENT les Zones corporelles de l'Activité — jamais une
 *   Catégorie de Séance (celles-ci n'appartiennent pas à l'Activité et ne
 *   figurent que sur la carte du Catalogue, `SessionCard.tsx`) ;
 * - ordre du référentiel PERSISTANT (`bodyZones`, paramètre explicite de
 *   l'appelant — V2-PRE-1, plan §3.1/UI-CDBCCFD16078 : `BODY_ZONES` n'est
 *   plus l'autorité runtime, aucun argument par défaut ne s'y substitue),
 *   jamais l'ordre de sélection de l'utilisateur — même règle que
 *   `SessionSummary.bodyZoneNames` (T01-S09), pour que deux Activités
 *   portant les mêmes Zones s'affichent toujours identiquement ;
 * - un identifiant inconnu du référentiel transmis est ignoré silencieusement
 *   (jamais affiché brut) ; les doublons éventuels sont dédupliqués par
 *   construction (le référentiel est parcouru une fois, jamais la
 *   sélection) ;
 * - `null` — jamais une chaîne vide — lorsqu'aucune Zone connue ne subsiste :
 *   l'appelant omet alors entièrement la ligne plutôt que de rendre un
 *   `Text` vide qui occuperait quand même sa hauteur de ligne.
 */
export function formatExerciseBodyZones(
  bodyZoneIds: readonly string[],
  bodyZones: readonly BodyZone[],
): string | null {
  if (bodyZoneIds.length === 0) {
    return null;
  }
  const selected = new Set(bodyZoneIds);
  const names = bodyZones.filter((zone) => selected.has(zone.id)).map((zone) => zone.name);
  return names.length === 0 ? null : names.join(COMPACT_LIST_SEPARATOR);
}

/**
 * Libellé de la Récupération d'une occurrence dans la Composition (historique :
 * sous-carte attachée de T02-S02, D-095/D-128/D-138, retirée en PRE-6 story 2.1).
 *
 * **PRE-6 (story 2.1, D-303, D-217, écart E5, Figma `8328:28657`)** : la
 * sous-carte devient l'information de la ligne structurelle de récupération
 * sous l'occurrence. `null` lorsque la Récupération est absente (`null`,
 * story 1.1) ou nulle : jamais « Récupération 0 s » (remplace la règle
 * V2-PRE-1 d'une chaîne toujours rendue). Sans libellé ni point d'arrêt,
 * la ligne elle-même n'est pas rendue hors placement (décision Hermann
 * 21/10/2026, remplace D-303 « trait toujours présent »).
 *
 * La durée réutilise `formatCompactDuration` — exactement le format déjà
 * employé par la Pause dans la synthèse de la même carte (`30 s`, `1 min`,
 * `1 min 30 s`). Rendre ici `01 min 30 s` (format de roulette,
 * `formatDurationRowValue`) juxtaposerait deux écritures différentes de la
 * même grandeur dans une même carte.
 */
export function formatActivityRecoveryLabel(
  postActivityRecoverySeconds: number | null | undefined,
): string | null {
  if (postActivityRecoverySeconds === null || postActivityRecoverySeconds === undefined || postActivityRecoverySeconds <= 0) {
    return null;
  }
  return `${strings.screens.composition.activityRecovery.label} ${formatCompactDuration(postActivityRecoverySeconds)}`;
}

/**
 * PRE-7 (D-448, point 7, recette JA2 du 26/10/2026) : vrai si une synthèse
 * (`formatOccurrenceSummary`, `formatExerciseRowSummary`) est le signalement
 * « Paramètres à compléter. », que les présentations rendent en `colors.danger`
 * (et la carte de Composition sur `colors.dangerSurface`). Le texte est une seule
 * clé du lexique : aucune autre synthèse ne lui est égale.
 */
export function isIncompleteSummary(summary: string): boolean {
  return summary === strings.executionParameters.card.incomplete;
}

/** PRE-6 (story 2.2, D-238) : nombre maximal de cibles listées d'une série variable avant « … ». */
export const OCCURRENCE_SUMMARY_MAX_VALUES = 3;

/**
 * Synthèse de la carte d'occurrence de la Composition (PRE-6 story 2.2,
 * D-238 révisant D-095, ch13 « Résumé de la ligne d'un Exercice »,
 * composant Figma `5544:6797`). Fonction pure :
 * - séries identiques : `N × cible` avec unité (« 3 × 1 min 30 s »,
 *   « 3 × 10 rép. ») ; une seule série : la cible seule (« 45 s »,
 *   « 10 rép. ») ;
 * - séries variables : cibles séparées par « · », unité des Répétitions à la
 *   fin, au plus trois valeurs puis « … » (« 10 · 12 · 14 … rép. ») ;
 * - toutes les cibles à l'échec : libellé métier existant (« 1 série à l’échec »,
 *   « 3 séries à l’échec ») ; une cible à l'échec parmi des cibles chiffrées en
 *   variables est écrite « à l’échec » à sa place (rendu des lignes mixtes
 *   encore à aligner, ch13) ;
 * - Mode non renseigné ou cible à renseigner : « Paramètres à compléter. » ; PRE-9 (B.3) : de même
 *   pour un Exercice dont toutes les cibles valent 0 (volume total nul, ARB-10).
 *
 * Durées au format `formatCompactDuration`. Le nom et le Mode ne sont pas
 * répétés ; aucun texte de pause ni de récupération. En Circuit de Séries, N
 * est celui des paramètres déjà adaptés par la story 1.4 : aucune règle propre.
 */
export function formatOccurrenceSummary(
  facts: Pick<ExerciseRowSummaryFacts, "executionParameters" | "phasesToVerify" | "seriesToVerify"> & { readonly format?: ElementFormat | null },
  context: { readonly carrierIntervalSeconds?: number } = {},
): string {
  // Recette iPhone du 26/11/2026 (après-midi), réponse de Hermann (D-607, complément) : « soit il est égal à 0 et c'est voulu, soit il
  // manque et les paramètres doivent être renseignés » — AMRAP, exercice de la boucle (hors À l'échec) sans incrément : à compléter.
  // Rôle explicite (`circuitRole`, Tour par défaut, Exercice autonome compris) ; rang non nul : un ancien « Passage une fois » n'est
  // jamais lu comme un Tour.
  if (facts.format != null && amrapIncrementMissing(facts, circuitRoleOf(facts.format, 1))) return strings.executionParameters.card.incomplete;
  return withParametersToVerify(deathBySummary(occurrenceSummaryOf(facts), facts, context.carrierIntervalSeconds), facts);
}

/**
 * Prescription de la carte d’exercice de la Composition (composant « DSF / Cards / Exercice — Composition »
 * `11810:2159`, D-511 ; demande de Hermann du 08/11/2026) : nombre de séries et cible uniquement, par la synthèse
 * existante (`formatOccurrenceSummary`), avec trois compléments propres à la carte :
 * - une seule série à l’échec (condition d’arrêt à l’échec, AMRAP « Max » compris) : « à l’échec », sans
 *   durée [« 1 série à l’échec » — remplacé sur la carte le 08/11/2026 ; « N séries à l’échec » inchangé] ;
 * - AMRAP « Volume croissant » : départ et incrément par tour (« 10 rép. +2/tour ») ;
 * - Death by : départ et incrément par intervalle (« 1 rép. +1/min »), voir `deathBySummary`.
 * Jamais de durée estimée (« ≈ », « ≥ ») : les estimations appartiennent aux en-têtes de circuit, de cycle et de
 * séance. Les durées suivent `formatPrimeDuration` (« 3 × 1′30″ »).
 */
export function formatOccurrencePrescription(
  exercise: Pick<ExerciseRowSummaryFacts, "executionParameters" | "phasesToVerify" | "seriesToVerify"> & { readonly format?: ElementFormat | null },
  context: { readonly carrierIntervalSeconds?: number } = {},
): string {
  const summary = formatOccurrenceSummary(exercise, context);
  if (isIncompleteSummary(summary) || isToVerifySummary(summary)) return summary;
  const parameters = exercise.executionParameters;
  if (seriesCountOf(parameters) === 1 && allTargetsFailure(parameters)) {
    return strings.screens.composition.exerciseRow.toFailure;
  }
  if (exercise.format?.key === "AMRAP") {
    const setting = exercise.format.settings.incrementPerRound;
    const first = seriesRowsOf(parameters)[0]?.target;
    if (typeof setting === "number" && setting !== 0 && first !== undefined && first.kind === "NUMBER") {
      return incrementPrescription(parameters.mode, first.value, setting, strings.screens.composition.occurrenceCard.incrementPerRound);
    }
  }
  return summary;
}

/**
 * D-582 (Hermann, 29/11/2026 ; DSF Carte d'exercice à deux lignes) : ligne 2 de la carte d'exercice — « N × prescription » (N = nombre
 * de séries ; « 3 × 12 rép. », « 2 × 45″ », « 3 × 10 · 12 · 14 rép. »). La prescription (`formatOccurrencePrescription`) porte déjà
 * « N × » pour des séries identiques ; seul le préfixe des séries variables est ajouté ici, sans rien changer à ses règles. Inchangés :
 * une seule série (la cible seule), séries à l'échec (« N séries à l'échec »), départ et incrément (Death by, AMRAP), « Paramètres à
 * compléter » et « à vérifier ».
 */
export function formatOccurrenceCardPrescription(
  exercise: Pick<ExerciseRowSummaryFacts, "executionParameters" | "phasesToVerify" | "seriesToVerify"> & { readonly format?: ElementFormat | null },
  context: { readonly carrierIntervalSeconds?: number } = {},
): string {
  const prescription = formatOccurrencePrescription(exercise, context);
  if (isIncompleteSummary(prescription) || isToVerifySummary(prescription)) return prescription;
  const parameters = exercise.executionParameters;
  const count = seriesCountOf(parameters);
  if (parameters.series.kind !== "VARIABLE" || count < 2 || allTargetsFailure(parameters)) return prescription;
  if (exercise.format?.key === "DEATH_BY" || exercise.format?.key === "AMRAP") return prescription;
  const card = strings.screens.composition.occurrenceCard;
  const prefix = card.seriesTimes.replace("{n}", String(count)).replace("{target}", "");
  return prescription.startsWith(prefix) ? prescription : card.seriesTimes.replace("{n}", String(count)).replace("{target}", prescription);
}

/** Départ suivi de l’incrément signé et de sa période : « 10 rép. +2/tour », « 30″ +5″/min », « 10 rép. −1/tour ». */
function incrementPrescription(mode: ExecutionParametersInput["mode"], start: number, increment: number, period: string): string {
  const card = strings.screens.composition.occurrenceCard;
  const value = (amount: number) => (mode === "DURATION" ? formatCompactDuration(amount) : String(amount));
  const startText = mode === "DURATION" ? value(start) : `${value(start)} ${strings.executionParameters.sheet.repetitionsUnit}`;
  return card.increment
    .replace("{start}", startText)
    .replace("{sign}", increment < 0 ? card.incrementMinus : card.incrementPlus)
    .replace("{increment}", value(Math.abs(increment)))
    .replace("{period}", period);
}

/**
 * Contre-recette n° 3 ter du 03/11/2026 (f3-deathby, Hermann : « Composition de la séance > carte d'exercice :
 * l'information du chrono devrait être 1 / +1 rép. ») : Exercice Death by — objectif de départ et incrément par
 * intervalle (« 1 / +1 rép. »), à la place de la synthèse des séries. [Référence Formats §12 : « Les cartes
 * montrent « 1 → n rép. » dans l'exemple » — remplacé.] Synthèse à compléter ou à vérifier inchangée.
 */
function deathBySummary(
  summary: string,
  facts: Pick<ExerciseRowSummaryFacts, "executionParameters"> & { readonly format?: ElementFormat | null },
  carrierIntervalSeconds?: number,
): string {
  if (facts.format?.key !== "DEATH_BY" || isIncompleteSummary(summary)) return summary;
  const parameters = facts.executionParameters;
  const first = seriesRowsOf(parameters)[0]?.target;
  // Recette iPhone du 07/11/2026 (y-format-cadres, Hermann : « Death by : j'accède au format, il manque la valeur initiale de l'objectif,
  // mais ni le circuit, ni l'exercice n'étaient rouge ») : sans objectif de départ (non renseigné ou « à l'échec »), l'Exercice est à
  // compléter — son Circuit aussi.
  if (first === undefined || first.kind !== "NUMBER") return strings.executionParameters.card.incomplete;
  const setting = facts.format.settings.incrementPerRound;
  // D-622, réponse de Hermann du 02/12/2026 (2) : incrément absent — à compléter, jamais « +1 » inventé. [`: 1` — remplacé le 02/12/2026.]
  if (typeof setting !== "number") return strings.executionParameters.card.incomplete;
  const increment = setting;
  // Demande de Hermann du 08/11/2026 (carte « DSF / Cards / Exercice — Composition ») : départ et incrément avec son
  // unité, par intervalle — « 1 rép. +1/min ». [« 1 / +1 rép. » (f3-deathby, 03/11/2026) — remplacé le 08/11/2026.]
  // Intervalle : celui de l’Exercice (autonome, ou membre en alternance), sinon celui du Circuit porteur.
  const own = facts.format.settings.intervalSeconds;
  const interval = typeof own === "number" ? own : (carrierIntervalSeconds ?? 60);
  const card = strings.screens.composition.occurrenceCard;
  const period = interval === 60 ? card.incrementPerMinute : formatCompactDuration(interval);
  return incrementPrescription(facts.executionParameters.mode, first.value, increment, period);
}

function occurrenceSummaryOf(facts: Pick<ExerciseRowSummaryFacts, "executionParameters">): string {
  const parameters = facts.executionParameters;
  const card = strings.screens.composition.occurrenceCard;
  const failure = strings.screens.composition.exerciseRow.toFailure;
  const count = seriesCountOf(parameters);

  // Aucune série : paramètres à compléter (`[].every()` rendrait sinon « tout à l'échec »).
  if (count === 0) {
    return strings.executionParameters.card.incomplete;
  }
  // PRE-7 (D-446) : une durée de phase manquante (Exercice frère incomplet) ne force plus la
  // Cible à `UNSET` ; elle reste « Paramètres à compléter. » (MFN-08), avant tout échec.
  if (hasMissingPhaseDuration(parameters)) {
    return strings.executionParameters.card.incomplete;
  }
  // Toutes les cibles à l'échec : libellé métier existant, celui de `formatExerciseRowSummary`
  // (« 1 série à l’échec », « 3 séries à l’échec »), sans pause ni clause de côté.
  if (allTargetsFailure(parameters)) {
    const exerciseRow = strings.screens.composition.exerciseRow;
    return `${formatCountWithUnit(count, exerciseRow.seriesSingular, exerciseRow.seriesPlural)} ${failure}`;
  }
  if (parameters.mode === null || hasUnsetTarget(parameters)) {
    return strings.executionParameters.card.incomplete;
  }
  // PRE-9 (B.3, COMP §3, ARB-10 ; ch10 « Si cette valeur est zéro et que l'adaptation ne laisse aucun
  // volume, la validation de l'exercice tout nul s'applique ») : toutes les Cibles à 0 — volume total
  // nul, enregistrement refusé : même signalement que des paramètres à compléter (D-448 point 7).
  if (zeroVolumeViolations(parameters.series).length > 0) {
    return strings.executionParameters.card.incomplete;
  }

  const mode = parameters.mode;
  const unit = mode === "REPETITIONS" ? ` ${strings.executionParameters.sheet.repetitionsUnit}` : "";
  const formatTarget = (target: SeriesTarget): string => {
    if (target.kind === "NUMBER") {
      if (mode === "DISTANCE" && parameters.distance !== undefined) return formatReadableDistance(target.value);
      return mode === "DURATION" ? formatCompactDuration(target.value) : String(target.value);
    }
    return failure;
  };

  const rows = seriesRowsOf(parameters);
  if (parameters.series.kind === "UNIFORM" || rows.length === 1) {
    const target = `${formatTarget(rows[0].target)}${unit}`;
    return count > 1 ? card.seriesTimes.replace("{n}", String(count)).replace("{target}", target) : target;
  }

  const values = rows.slice(0, OCCURRENCE_SUMMARY_MAX_VALUES).map((row) => formatTarget(row.target));
  const overflow = rows.length > OCCURRENCE_SUMMARY_MAX_VALUES ? ` ${card.valuesOverflow}` : "";
  return `${values.join(COMPACT_LIST_SEPARATOR)}${overflow}${unit}`;
}

/** Contexte de Circuit nécessaire à la durée d'UNE occurrence (PRE-6 story 2.2). */
export type OccurrenceCircuitContext = {
  readonly circuitNature?: CircuitNature;
  readonly tourRepeatCount?: number;
  /** Décisions de Hermann du 07/11/2026 (EMOM), C12 : Exercices dont le travail prévu atteint ou dépasse l'intervalle EMOM (carte en rouge). */
  readonly emomOverflowIds?: ReadonlySet<string>;
  /** 08/11/2026 : intervalle du Circuit porteur (Death by groupé), période de l'incrément de la prescription. */
  readonly carrierIntervalSeconds?: number;
};

/**
 * Durée d'UNE occurrence (PRE-6 story 2.2), par l'autorité du Domaine :
 * `computeStructuredSessionDuration` sur cette seule occurrence. Hors
 * Circuit ou en Circuit de Tours : durée d'occurrence simple (To, un seul
 * passage, jamais × N tours) ; en Circuit de Séries : total de ses passages
 * (story 1.3). Aucune formule locale.
 */
function occurrenceDurationResult(
  exercise: SessionDraftExercise,
  context: OccurrenceCircuitContext,
): SessionDurationResult {
  const nature = context.circuitNature ?? DEFAULT_CIRCUIT_NATURE;
  const inSeriesCircuit = exercise.structuralPosition === "IN_TOUR" && nature === "SERIES";
  return computeStructuredSessionDuration({
    beforeTour: inSeriesCircuit ? [] : [exercise],
    inTour: inSeriesCircuit ? [exercise] : [],
    afterTour: [],
    tourRepeatCount: context.tourRepeatCount ?? DEFAULT_TOUR_REPEAT_COUNT,
    circuitNature: nature,
  });
}

/**
 * Seconde ligne « durée estimée » de la carte d'occurrence (PRE-6 story 2.2,
 * variante Figma « Répétitions + cadence » `9522:43875`) : présente
 * seulement lorsque la durée de l'occurrence est estimée (Répétitions avec
 * bip) ; `null` sinon. Montant au format `formatCompactDuration`, précédé du
 * symbole « ≈ » du lexique (même règle de nature que partout ailleurs).
 */
export function formatOccurrenceEstimatedDuration(
  exercise: SessionDraftExercise,
  context: OccurrenceCircuitContext = {},
): string | null {
  // Décisions de Hermann du 07/11/2026 (EMOM), point 21 : carte EMOM — prescription seule, jamais de durée estimée.
  if (exercise.format?.key === "EMOM") return null;
  const duration = occurrenceDurationResult(exercise, context);
  return duration.kind === "estimated"
    ? `${strings.shared.durationNature.estimatedPrefix}${formatCompactDuration(duration.seconds)}`
    : null;
}

/**
 * Nature de la durée d'UNE occurrence avant agrégation (`omitted`, `incomplete`…),
 * par les mêmes fonctions du Domaine que `computeStructuredSessionDuration`.
 */
function occurrenceDurationKind(
  exercise: SessionDraftExercise,
  context: OccurrenceCircuitContext,
): ExerciseDurationKind {
  const nature = context.circuitNature ?? DEFAULT_CIRCUIT_NATURE;
  const parameters = exercise.executionParameters;
  if (
    exercise.structuralPosition === "IN_TOUR" &&
    nature === "SERIES" &&
    parameters.mode !== null &&
    exercise.type !== "RECOVERY"
  ) {
    return computeSeriesCircuitOccurrenceDuration(
      parameters,
      exercise.postActivityRecoverySeconds ?? 0,
      context.tourRepeatCount ?? DEFAULT_TOUR_REPEAT_COUNT,
    ).kind;
  }
  return computeActivityDurationResult(exercise).kind;
}

/**
 * Nom accessible de la carte d'occurrence (PRE-6 story 2.2, CE-T03-08 §18) :
 * type (« Exercice »), nom, position dans sa zone (« n sur m »), durée
 * d'occurrence (`formatSessionDurationResult` ; story 7.8 : la durée de séance a son propre format
 * par tranches de 15 s) — omise si elle n'a pas de montant
 * (`omitted`, `incomplete` : jamais « ≥ 0 min ») —, puis « changement de côté »
 * si l'occurrence est bilatérale (RM-243, sans direction).
 */
export function formatOccurrenceAccessibilityLabel(
  exercise: SessionDraftExercise,
  position: { readonly index: number; readonly count: number },
  context: OccurrenceCircuitContext = {},
  /** PRE-7 (R-6, C06) : nom affiché par la carte (suffixes de niveau et de copie compris). */
  displayName: string = occurrenceDisplayName(exercise.name, exercise.copyNumber),
): string {
  const card = strings.screens.composition.occurrenceCard;
  const parts = [
    card.accessibilityType,
    displayName,
    card.accessibilityPosition
      .replace("{position}", String(position.index + 1))
      .replace("{count}", String(position.count)),
  ];
  if (hasDurationAmount(occurrenceDurationKind(exercise, context))) {
    parts.push(formatSessionDurationResult(occurrenceDurationResult(exercise, context)));
  }
  if (isBilateral(exercise.sideMode)) {
    parts.push(card.accessibilitySideChange);
  }
  return parts.join(", ");
}

/** Catégorie affichée sur la ligne de classement d'une carte (nom et couleur de pastille). */
export type OccurrenceCategory = { readonly name: string; readonly color: string };

/**
 * PRE-6 (story 2.2) : Catégorie d'une occurrence, résolue dans le référentiel
 * persistant (`Category`, même source que le Catalogue). `null` si l'occurrence
 * n'en porte pas ou si l'identifiant est inconnu du référentiel transmis : la
 * carte n'affiche alors ni pastille ni nom de Catégorie (jamais l'identifiant brut).
 */
export function resolveOccurrenceCategory(
  categoryId: string | null | undefined,
  categories: readonly Category[],
): OccurrenceCategory | null {
  if (!categoryId) {
    return null;
  }
  const category = categories.find((candidate) => candidate.id === categoryId);
  return category ? { name: category.name, color: category.color } : null;
}

/** Tonalité d'un Circuit replié (voir `collapsedCircuitTone`) ; `null` : aplat habituel. */
export type CollapsedCircuitTone = "INCOMPLETE" | "TO_VERIFY" | null;

/**
 * Recette iPhone n° 3 du 03/11/2026 (autres constats, Hermann : « Circuit replié : si des exercices ont
 * des paramètres à compléter ou à vérifier, son format (couleur de fond, liseré) doit le refléter (il
 * reprend sa couleur normale lorsqu'on le déplie et qu'on voit les cartes d'exercices elles mêmes
 * colorées, ou lorsque tous les paramètres ont été complétés / validés). ») — tonalité d'un Circuit
 * replié, d'après la synthèse même de la carte de ses Exercices (`formatOccurrenceSummary`) :
 * « à compléter » (rouge) dès qu'une carte l'est — il prime, comme sur la carte —, sinon « à vérifier »
 * (orange) dès qu'une carte l'est, sinon aucune. L'écran ne l'applique qu'au Circuit replié.
 */
export function collapsedCircuitTone(
  exercises: readonly Pick<ExerciseRowSummaryFacts, "executionParameters" | "phasesToVerify" | "seriesToVerify">[],
  // Réponse 2 de Hermann du 07/11/2026 (EMOM) : une carte d'Exercice en rouge pour dépassement de l'intervalle (C12) teinte aussi son Circuit, comme
  // une carte à compléter (règle générale, sans exception EMOM).
  hasEmomOverflow = false,
): CollapsedCircuitTone {
  const summaries = exercises.map((exercise) => formatOccurrenceSummary(exercise));
  if (hasEmomOverflow || summaries.some(isIncompleteSummary)) return "INCOMPLETE";
  if (summaries.some(isToVerifySummary)) return "TO_VERIFY";
  return null;
}

/**
 * Hermann, 23/12/2026 : « Mets les pastilles sous le nom de l'exercice, il y a l'illustration dans Figma et c'est spécifié » (Figma
 * `15249:27521` : « 3 séries », « 40″ », « 18 kg » ; spec §2 « pastilles sous le nom ») — pastilles de la carte d'exercice libre : séries,
 * objectif, charge (si présente). `null` : prescription conservée en texte (à compléter, à vérifier, format porteur).
 */
export function freeExerciseCardChips(
  exercise: Pick<ExerciseRowSummaryFacts, "executionParameters" | "phasesToVerify" | "seriesToVerify"> & { readonly format?: ElementFormat | null },
): readonly string[] | null {
  if (exercise.format != null) return null;
  const prescription = formatOccurrencePrescription(exercise);
  if (isIncompleteSummary(prescription) || isToVerifySummary(prescription)) return null;
  const parameters = exercise.executionParameters;
  const count = seriesCountOf(parameters);
  const exerciseRow = strings.screens.composition.exerciseRow;
  if (parameters.series.kind === "VARIABLE") return [strings.executionParameters.summary.variableSeries.replace("{n}", String(count))];
  const chips = [formatCountWithUnit(count, exerciseRow.seriesSingular, exerciseRow.seriesPlural)];
  const target = parameters.series.target;
  if (target.kind === "NUMBER") {
    chips.push(
      parameters.mode === "DURATION"
        ? formatCompactDuration(target.value)
        : parameters.mode === "DISTANCE" && parameters.distance !== undefined
          ? formatReadableDistance(target.value)
          : `${target.value} ${strings.executionParameters.sheet.repetitionsUnit}`,
    );
  } else if (allTargetsFailure(parameters)) {
    chips.push(exerciseRow.toFailure.charAt(0).toUpperCase() + exerciseRow.toFailure.slice(1));
  }
  const load = parameters.series.loadKg ?? 0;
  if (load > 0) chips.push(`${String(load).replace(".", ",")} kg`);
  return chips;
}
