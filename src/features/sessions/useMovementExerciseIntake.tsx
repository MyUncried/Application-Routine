import * as Crypto from "expo-crypto";
import { useFocusEffect } from "expo-router";
import { useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import {
  cloneExecutionParameters,
  executionParametersEqual,
  validateForSave,
  type ExecutionParameters,
  type ExecutionParametersInput,
} from "@/domain/activities/ExecutionParameters";
import {
  DEFAULT_EXERCISE_COUNTDOWN_SECONDS,
  DEFAULT_EXERCISE_END_SECONDS,
  DEFAULT_SIDE_CHANGE_RECOVERY_SECONDS,
} from "@/domain/preferences/Profile";
import { exitCircuit } from "@/domain/sessions/circuit";
import { withExerciseRecovery, withoutPhasesToVerify, withProfileDefaultsValidated, withSeriesVerified, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { PreconfigurationKey } from "@/domain/sessions/formats";
import type { MovementLevelPosition } from "@/domain/activities/movementSuggestion";
import type { DistanceUnitSystem } from "@/domain/activities/distance";
import { setDisplayDistanceSystem } from "@/shared/i18n/format";
import { ExecutionParametersSheet } from "@/features/activities/ExecutionParametersSheet";
import { TransientNotification } from "@/shared/ui/TransientNotification";

/** Recette iPhone du 07/12/2026 (Hermann) : message de bascule GPS affiché 2 secondes. */
export const GPS_NOTICE_DURATION_MS = 2000;
import { cachedProfileOf } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import {
  exerciseOfFreePage,
  exerciseOfMovement,
  inheritsCircuitSeriesCount,
  isExerciseParametersIncomplete,
  isPersistedMovementOccurrence,
  takeFreeExercisesHandedToComposition,
  takeMovementsHandedToComposition,
  withMovementExercises,
} from "@/features/sessions/movementExercises";
import { useSessionDraft } from "@/features/sessions/SessionDraftContext";
import { formatSheetContextOf, formatTintModelOf, quickFormatOf, seriesWordingOf } from "@/features/sessions/formatSheetContext";
import { formatModelColors } from "@/features/sessions/FormatsWindow";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";

type ProfileDefaults = {
  readonly countdownSeconds: number;
  readonly endSeconds: number;
  readonly sideRecoverySeconds: number;
  /** Lot 1 Distance / GPS : « Unités de distance » du Profil (unité de départ et défilement des unités) ; Métrique tant qu'inconnues. */
  readonly distanceUnitSystem: DistanceUnitSystem;
  /** [PRE-9 (01/11/2026, point 2) : « Récupération après un exercice », reprise par un nouvel Exercice — retiré le 14/11/2026.] */
};

const NO_LEVEL_POSITIONS: ReadonlyMap<string, MovementLevelPosition> = new Map();

export const DOMAIN_DEFAULTS: ProfileDefaults = {
  countdownSeconds: DEFAULT_EXERCISE_COUNTDOWN_SECONDS,
  endSeconds: DEFAULT_EXERCISE_END_SECONDS,
  sideRecoverySeconds: DEFAULT_SIDE_CHANGE_RECOVERY_SECONDS,
  distanceUnitSystem: "METRIC",
};

export function profileDefaultsOf(profile: {
  readonly exerciseCountdownSecondsDefault: number;
  readonly exerciseEndSecondsDefault: number;
  readonly sideChangeRecoverySecondsDefault: number;
  readonly distanceUnitSystem?: DistanceUnitSystem | null;
}): ProfileDefaults {
  setDisplayDistanceSystem(profile.distanceUnitSystem ?? "METRIC");
  return {
    countdownSeconds: profile.exerciseCountdownSecondsDefault,
    endSeconds: profile.exerciseEndSecondsDefault,
    sideRecoverySeconds: profile.sideChangeRecoverySecondsDefault,
    distanceUnitSystem: profile.distanceUnitSystem ?? "METRIC",
  };
}

export type MovementExerciseIntake = {
  /** Feuille de paramètres ouverte (`null` : aucune), à rendre par-dessus la Composition. */
  readonly sheet: ReactNode;
  /**
   * Ouvre directement la feuille de paramètres de l'Exercice (carte « Paramètres à compléter » ; recette
   * iPhone n° 2 du 31/10/2026, constat c : toute carte d'Exercice).
   */
  readonly openParameters: (exerciseId: string) => void;
  /** D-642 (03/12/2026) : contenu complet de la feuille de l'Exercice, déplié en place dans sa carte. */
  readonly inlineParameters: (
    exerciseId: string,
    opening: { readonly parameters: ExecutionParametersInput; readonly baseline: ExecutionParametersInput | null },
  ) => ReactNode;
  /**
   * Recette du 04/12/2026 (remarque k, Hermann : « Paramètres à vérifier : la mention doit disparaitre dès qu’on déplie les paramètres
   * d’exécution du mouvement ») : marque « à vérifier » levée à l’ouverture (dépliage en place), comme à la fermeture de la feuille.
   */
  readonly acknowledgeToVerify: (exerciseId: string) => void;
  /** Lot 1 Distance / GPS (D-658) : message temporaire de la bascule GPS d'un exercice libre, à placer au-dessus de « Continuer ». */
  readonly notice: ReactNode;
};

/**
 * PRE-9 A.2 (ARB-22a, ARB-07) — au retour au premier plan de la Composition, les Mouvements remis
 * par la création de Mouvement ou par la sélection du Catalogue deviennent des Exercices du
 * brouillon, insérés après le dernier Exercice entré, dans son conteneur.
 *
 * Demande de Hermann du 29/10/2026 (recette iPhone n° 1, remplace l'ouverture automatique des
 * feuilles l'une après l'autre) : « Les cartes se posent dans la composition de séance, elles sont
 * rouges avec écrit Paramètres à compléter, aucune modale ne s'ouvre - Appuyer sur chaque carte
 * ouvre directement la modale du paramètre sans ouvrir la carte. » Aucune feuille ne s'ouvre donc à
 * l'insertion ; `openParameters` ouvre la feuille existante (`ExecutionParametersSheet`, celle de
 * l'éditeur d'Exercice en Séance) sur l'Exercice touché, par-dessus la Composition.
 *
 * ✓ applique les paramètres à l'Exercice ; ✕ le laisse tel quel (paramètres à compléter, signalés
 * sur sa carte, `Continuer` indisponible — D-389). Réglages de la feuille repris de l'éditeur en
 * Séance : Compte à rebours et Fin absents (Séance), N hérité d'un Circuit de Séries, structure des
 * phases verrouillée pour l'occurrence d'un Mouvement enregistré (MFN-09), Pause entre les côtés du
 * Profil.
 *
 * PRE-9 (ordre de Hermann du 01/11/2026, point 2 ; ch07 « Récupération de l'Exercice et défauts du
 * Profil ») : un nouvel Exercice reprend « Récupération après un exercice » du Profil [remplacé le 14/11/2026 — Correction de Hermann du 14/11/2026 : « Retirer l'enregistrement par défaut de la valeur Récupération du Profil dans les paramètres d'exécution (plus de valeur par défaut pour la récupération) » :
 * il naît sans Récupération, la ligne Récupération n'est plus un défaut du Profil (pas de fond orange)] ; la feuille
 * porte le bloc Récupération (valeur de l'Exercice, 0 s sans récupération antérieure) et rend les
 * défauts du Profil sur fond orange jusqu'au premier ✓ (`profileDefaultsPending`). ✓ applique la
 * Récupération et l'état validé au brouillon ; ✕ ne change rien.
 */
export function useMovementExerciseIntake(
  /**
   * D-608 (D-573 point 5) : rang de Niveau des mouvements (`useMovementLevelPositions`), pour la carte du mouvement de l'exercice libre.
   * [Inutilisé depuis le 26/11/2026 : la carte de la Composition ouvre la modale commune ; paramètre conservé pour les appelants.]
   */
  _levelPositions: ReadonlyMap<string, MovementLevelPosition> = NO_LEVEL_POSITIONS,
  /** Recette du 04/12/2026 (remarque b) : exercice libre posé par la création — la Composition le déplie en place, comme un format (D-645). */
  onFreeExercisePlaced?: (exercise: SessionDraftExercise) => void,
): MovementExerciseIntake {
  const { draft, updateDraft } = useSessionDraft();
  const profileService = useContext(ProfileServiceContext);
  const sessionService = useContext(SessionServiceContext);
  // Règle « Affichage en un temps » (Hermann, 27/12/2026, « Tu peux lancer l'inventaire ») : Profil en mémoire (`cachedProfile`) —
  // unités et valeurs du Profil dès le premier rendu, jamais celles du Domaine d'abord.
  const [defaults, setDefaults] = useState<ProfileDefaults>(() => {
    const known = cachedProfileOf(profileService);
    return known === undefined ? DOMAIN_DEFAULTS : profileDefaultsOf(known);
  });
  const [distanceNotice, setDistanceNotice] = useState<string | null>(null);
  /**
   * Feuille ouverte : Exercice, compteur de phases et — recette iPhone n° 2 du 31/10/2026 (constat c :
   * toute carte d'Exercice ouvre la feuille) — paramètres à l'ouverture (`opening`, lus au premier rendu) :
   * ligne de base d'AD-13 pour un Exercice complet (comme l'éditeur, `CompositionExerciseEditor`) et
   * référence de la règle de réserve de Circuit (story 3.3).
   */
  const [opened, setOpened] = useState<{
    readonly exerciseId: string;
    readonly nextPhaseId: number | undefined;
    readonly opening?: { readonly parameters: ExecutionParametersInput; readonly baseline: ExecutionParametersInput | null };
  } | null>(null);
  /** Prochain identifiant de phase des Mouvements remis, par Exercice inséré (MFN-09). */
  const nextPhaseIdsRef = useRef(new Map<string, number>());
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const readProfile = useCallback(
    (): Promise<ProfileDefaults> =>
      profileService
        ? profileService.getProfile().then(profileDefaultsOf, (error: unknown) => {
            console.error("Impossible de charger le Profil.", error);
            return DOMAIN_DEFAULTS;
          })
        : Promise.resolve(DOMAIN_DEFAULTS),
    [profileService],
  );

  // Lot 1 Distance / GPS : unités du Profil connues dès l'affichage (exercice libre déplié en place, sans lecture préalable).
  useEffect(() => {
    void readProfile().then((profile) => {
      if (mountedRef.current) setDefaults(profile);
    });
  }, [readProfile]);

  useFocusEffect(
    useCallback(() => {
      const handed = takeMovementsHandedToComposition();
      // D-608 (D-573 point 5) : exercice libre réglé sur sa page de création — inséré avec ses paramètres, sans feuille.
      // Recette du 11/12/2026 : plusieurs exercices libres remis en une fois — tous posés, dans l'ordre de la sélection, chacun déplié.
      const free = takeFreeExercisesHandedToComposition() ?? [];
      if (handed === null && free.length === 0) return;
      const movements = [...(handed ?? []), ...free.map((handoff) => handoff.movement)];
      void readProfile().then((profile) => {
        if (!mountedRef.current) return;
        const handedExercises = (handed ?? []).map((movement) => exerciseOfMovement(movement, Crypto.randomUUID(), profile, true));
        const freeExercises = free.map((handoff) => exerciseOfFreePage(handoff, Crypto.randomUUID(), profile));
        const exercises = [...handedExercises, ...freeExercises];
        exercises.forEach((exercise, index) => nextPhaseIdsRef.current.set(exercise.id, movements[index]!.nextPhaseId));
        setDefaults(profile);
        updateDraft((current) => withMovementExercises(current, exercises));
        freeExercises.forEach((exercise) => onFreeExercisePlaced?.(exercise));
      });
    }, [onFreeExercisePlaced, readProfile, updateDraft]),
  );

  const openParameters = useCallback(
    (exerciseId: string) => {
      const nextPhaseId = nextPhaseIdsRef.current.get(exerciseId);
      // Pause entre les côtés : valeur courante du Profil, lue avant l'ouverture de la feuille.
      void readProfile().then((profile) => {
        if (!mountedRef.current) return;
        setDefaults(profile);
        setOpened({ exerciseId, nextPhaseId });
      });
    },
    [readProfile],
  );

  type Opening = { readonly parameters: ExecutionParametersInput; readonly baseline: ExecutionParametersInput | null };
  const acknowledgeToVerify = useCallback(
    (exerciseId: string) => {
      const target = draft.exercises.find((candidate) => candidate.id === exerciseId);
      if (target === undefined) return;
      const phases = (target.phasesToVerify ?? []).length > 0;
      if (!phases && target.seriesToVerify !== true) return;
      updateDraft((current) => ({
        exercises: current.exercises.map((candidate) => (candidate.id === exerciseId ? withSeriesVerified(withoutPhasesToVerify(candidate)) : candidate)),
      }));
      if (!phases) return;
      sessionService?.acknowledgeParametersToVerify(exerciseId).catch((error: unknown) => {
        console.error("Impossible de retirer la marque « Paramètre à vérifier ».", error);
      });
    },
    [draft.exercises, sessionService, updateDraft],
  );
  /**
   * Feuille « Paramètres d'exécution » d'un Exercice de la Composition — modale ouverte par sa carte (`compositionCard`), ou, depuis le
   * 03/12/2026 (D-642, réponses de Hermann « Oui, dépliage en place » et « Non fait : le dépliage des formats dans la liste. Fais le ! » ;
   * Figma `13531:24738`), son contenu complet déplié EN PLACE dans la carte (`inline`) : mêmes props, mêmes règles ; en place, chaque
   * modification valide est appliquée sans fermer.
   */
  const parametersElement = (
    exercise: SessionDraftExercise,
    opening: Opening,
    presentation: "compositionCard" | "inline",
    openedNextPhaseId: number | undefined,
    close: () => void,
  ) => {
    /**
     * Recette iPhone n° 2 du 31/10/2026 (constat e, Hermann : « Ouverture de la feuille
     * (Recommandé) ») : la feuille ouverte puis fermée (✓ ou ✕), l'Exercice n'est plus « à vérifier » —
     * marque retirée du brouillon (sans le rendre modifié, `exerciseEquals`) et de la Séance enregistrée.
     */
    const marked = (exercise.phasesToVerify ?? []).length > 0;
    const acknowledge = () => {
      if (!marked) return;
      updateDraft((current) => ({
        exercises: current.exercises.map((candidate) => (candidate.id === exercise.id ? withoutPhasesToVerify(candidate) : candidate)),
      }));
      sessionService?.acknowledgeParametersToVerify(exercise.id).catch((error: unknown) => {
        console.error("Impossible de retirer la marque « Paramètre à vérifier ».", error);
      });
    };
    const formatContext = formatSheetContextOf(draft, exercise.id, (change) => updateDraft((current) => change(current)));
    const quickFormat = quickFormatOf(draft, exercise.id);
    const tintModel = formatTintModelOf(draft, exercise.id);
    // Lot 1 Distance / GPS : exercice libre seulement (ni format, ni départ rapide, ni modèle) — les formats prennent la distance aux lots 2 à 5.
    const freeExercise = formatContext === undefined && quickFormat === undefined && tintModel === undefined;
    const movementId = (exercise.sourceMovementId ?? "").trim();
    const nextPhaseId = openedNextPhaseId ?? draft.movements?.[movementId]?.nextPhaseId;
    return (
      <ExecutionParametersSheet
        key={exercise.id}
        parent={exercise.executionParameters}
        baseline={opening.baseline}
        profileSideRecoverySecondsDefault={defaults.sideRecoverySeconds}
        exerciseSignals="absent"
        inheritedSeriesCount={inheritsCircuitSeriesCount(draft, exercise)}
        seriesWording={seriesWordingOf(draft, exercise.id)}
        phaseStructureLocked={isPersistedMovementOccurrence(exercise, draft.movements)}
        {...(nextPhaseId !== undefined ? { nextPhaseId } : {})}
        // Recette iPhone n° 2 du 31/10/2026 (constat d) : ouverture plus lente et fermeture animée. D-642 (03/12/2026) : ou en place.
        presentation={presentation}
        // Hermann, 03/12/2026 : « Un exercice libre ne respecte pas le nouveau format » — déplié en place : mêmes lignes que le mouvement
        // déployé d'un format (sans cadre gris, hauteurs des paramètres globaux).
        frameless={presentation === "inline"}
        // Hermann, 03/12/2026 : « Il n'y a pas de raison pour que l'exercice libre utilise des composants vraiment différents » — marges et
        // tableaux des séries au rendu du format déplié.
        formatLook={presentation === "inline"}
        // Constat e : phases « à vérifier » en orange dans la feuille.
        {...(marked ? { phasesToVerify: exercise.phasesToVerify } : {})}
        recovery={{
          seconds: exercise.postActivityRecoverySeconds,
          onApply: (seconds) =>
            updateDraft((current) => ({
              exercises: current.exercises.map((candidate) => (candidate.id === exercise.id ? withExerciseRecovery(candidate, seconds) : candidate)),
            })),
        }}
        profileDefaultsPending={exercise.profileDefaultsPending === true}
        // Recette iPhone du 29/11/2026 (Hermann : « … Il manque le tableau des séries variables avec les trois valeurs avec un statut "à vérifier". » ; arbitrage du même jour : toutes les valeurs, statut levé au ✓) : valeurs du tableau en orange.
        seriesToVerify={exercise.seriesToVerify === true}
        // Même recette : départ rapide en séries variables — ligne Séries et tableau affichés dans la modale de la Composition.
        quickVariableTable
        // PRE-9 (CE-FMT-04, MAJ 04/11/2026 §6 bis 2) : réglages de Format selon le porteur, appliqués par le ✓.
        {...withFormat(formatContext)}
        // D-604 (25/11/2026) : membre d'un format à départ rapide — Charge et De chaque côté seulement.
        {...quickFormatProps(quickFormat)}
        {...(freeExercise ? { distance: { unitSystem: defaults.distanceUnitSystem, onNotice: setDistanceNotice } } : {})}
        // D-608 (D-573 point 5, Hermann, 26/11/2026 ; Formats § 9.10) : « Une fois créé, l'exercice se modifie depuis la Composition par
        // la modale « Paramètres d'exécution » allégée, comme tout exercice » — la page « Exercice libre » est celle de la création.
        // [D-606 (25/11/2026) : la carte d'un exercice libre ouvrait la modale de type format (`freeFormat`, `freeMovement`) — remplacé.]
        // D-608 (D-573 points 2 et 7, Hermann, 26/11/2026) : titre = nom du mouvement ; en-tête à la couleur du format (gris neutre sinon).
        movementName={exercise.name}
        {...(tintModel !== undefined ? { headerTint: formatModelColors(tintModel).background } : {})}
        onApply={(parameters) => {
          // 03/12/2026 (D-642) : règle d'application extraite (`withAppliedExerciseParameters`), partagée avec la saisie en place.
          updateDraft((current) => withAppliedExerciseParameters(current, exercise.id, parameters, opening));
          if (marked) {
            sessionService?.acknowledgeParametersToVerify(exercise.id).catch((error: unknown) => {
              console.error("Impossible de retirer la marque « Paramètre à vérifier ».", error);
            });
          }
          close();
        }}
        onCancel={() => {
          acknowledge();
          close();
        }}
      />
    );
  };
  /** D-642 (03/12/2026) : contenu complet de la feuille de l'Exercice `exerciseId`, déplié en place (ligne de base de son dépliage). */
  const notice = (
    // Recette iPhone du 07/12/2026 (Hermann : « gps activé / désactivé : le snackbar doit apparaître 2 secondes »).
    <TransientNotification message={distanceNotice} onDismiss={() => setDistanceNotice(null)} durationMs={GPS_NOTICE_DURATION_MS} testID="composition-gps-notice" />
  );

  const inlineParameters = (exerciseId: string, opening: Opening): ReactNode => {
    const target = draft.exercises.find((candidate) => candidate.id === exerciseId);
    return target === undefined ? null : parametersElement(target, opening, "inline", undefined, () => undefined);
  };

  const exercise = opened === null ? null : (draft.exercises.find((candidate) => candidate.id === opened.exerciseId) ?? null);
  // Exercice retiré entre-temps : rien à régler.
  if (opened !== null && exercise === null) {
    setOpened(null);
  }
  if (opened === null || exercise === null) {
    return { sheet: null, openParameters, inlineParameters, acknowledgeToVerify, notice };
  }
  if (opened.opening === undefined) {
    // Paramètres à l'ouverture, relus une fois (état ajusté au rendu). Carte « Paramètres à compléter » :
    // aucune ligne de base (comportement du 29/10) ; Exercice complet : ligne de base d'AD-13.
    const parameters = cloneExecutionParameters(exercise.executionParameters);
    setOpened({ ...opened, opening: { parameters, baseline: isExerciseParametersIncomplete(exercise) ? null : parameters } });
  }
  const opening = opened.opening ?? { parameters: exercise.executionParameters, baseline: null };
  return {
    openParameters,
    inlineParameters,
    acknowledgeToVerify,
    notice,
    sheet: parametersElement(exercise, opening, "compositionCard", opened.nextPhaseId, () => setOpened(null)),
  };
}


/**
 * Application des paramètres d'un Exercice au brouillon — règle de la feuille de la Composition (✓), extraite le 03/12/2026 sans
 * changement pour être partagée avec la saisie en place des cartes (D-642, réponse de Hermann du 03/12/2026 : « Oui, dépliage en
 * place ») : validation d'enregistrement par rapport à la ligne de base d'ouverture (AD-13), marques « à vérifier » et défauts du
 * Profil levés, côté recopié ; recette n° 2 du 31/10 (constat c), même règle que l'éditeur (PRE-6 story 3.3) — des séries changées
 * depuis l'ouverture retirent l'entrée de réserve de Circuit de l'Exercice.
 */
export function withAppliedExerciseParameters(
  current: SessionDraft,
  exerciseId: string,
  parameters: ExecutionParameters,
  opening: { readonly parameters: ExecutionParametersInput; readonly baseline: ExecutionParametersInput | null },
): Pick<SessionDraft, "exercises"> & Partial<Pick<SessionDraft, "circuitSeriesReserve">> {
  const validated = validateForSave(parameters, opening.baseline);
  const applied = validated.ok ? validated.value : parameters;
  const reopened = validateForSave(opening.parameters, opening.parameters);
  const openedSeries = reopened.ok ? [opening.parameters, reopened.value] : [opening.parameters];
  const seriesChanged = !openedSeries.some((before) => executionParametersEqual(applied, { ...applied, series: before.series }));
  const exercises = current.exercises.map((candidate) =>
    candidate.id === exerciseId
      ? { ...withSeriesVerified(withProfileDefaultsValidated(withoutPhasesToVerify(candidate))), executionParameters: applied, sideMode: applied.sideMode }
      : candidate,
  );
  const hasReserveEntry = current.circuitSeriesReserve !== undefined && Object.prototype.hasOwnProperty.call(current.circuitSeriesReserve, exerciseId);
  if (!seriesChanged || !hasReserveEntry) return { exercises };
  const occurrence = exercises.find((candidate) => candidate.id === exerciseId)!;
  return { exercises, circuitSeriesReserve: exitCircuit(current, occurrence).circuitSeriesReserve };
}

function quickFormatProps(quick: { readonly name: string; readonly unitOpen: boolean; readonly key: PreconfigurationKey } | undefined): {
  readonly quickFormatName?: string;
  readonly quickFormatUnitOpen?: boolean;
  readonly quickFormatKey?: PreconfigurationKey;
} {
  return quick === undefined ? {} : { quickFormatName: quick.name, quickFormatUnitOpen: quick.unitOpen, quickFormatKey: quick.key };
}

function withFormat<T>(context: T | undefined): { readonly format?: T } {
  return context === undefined ? {} : { format: context };
}
