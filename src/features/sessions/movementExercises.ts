import { createEmptyExecutionParameters, createFreeExerciseParameters, type ExecutionParametersInput } from "@/domain/activities/ExecutionParameters";
import { repriseExecutionParameters, type Movement } from "@/domain/activities/Movement";
import { DEFAULT_CIRCUIT_NATURE } from "@/domain/sessions/circuit";
import { settleCircuitMembership } from "@/domain/sessions/circuitMembership";
import { appendActivityAfterLastDisplayed } from "@/domain/sessions/composition";
import {
  createExerciseDraft,
  withExerciseRecovery,
  withProfileDefaultsValidated,
  type SessionDraft,
  type SessionDraftExercise,
} from "@/domain/sessions/SessionDraft";
import { circuitRoleOf } from "@/domain/sessions/formats";
import type { FormatModelKey } from "@/domain/sessions/formatModels";
import { structureCircuits } from "@/domain/sessions/structure";
import { insertIntoRichLayout, resolveRichLayout } from "@/features/sessions/compositionLayout";
import { formatOccurrenceSummary, isIncompleteSummary } from "@/features/sessions/compositionPresentation";

/**
 * PRE-9 A.2 (ARB-22a, D-449, ARB-07) — Exercices de Séance créés depuis des Mouvements.
 *
 * Les deux actions du menu Créer de la Composition passent par les écrans de Mouvement de PRE-8 :
 * « Créer un nouvel exercice » ouvre la création d'un Mouvement (CE-MVT-01, route `/movement` en
 * contexte Séance), « Utiliser un mouvement existant » la sélection des Mouvements actifs du
 * Catalogue (Q6, route `/movement-selection`) [cette entrée est retirée du menu le 01/11/2026 — ordre
 * de Hermann, ch13 CE-T03-08 « Menu Créer — état cible » : seul « Créer un exercice » reste, la
 * saisie du nom y propose les Mouvements existants] [entrée rétablie le même jour, recette iPhone du
 * 01/11/2026 (m11-menu, Hermann) : 2e option du menu, après « Créer un exercice »]. Chacun REMET à la Composition, à son retour, le ou
 * les Mouvements choisis (`handMovementsToComposition`) ; la Composition les reprend au retour au
 * premier plan (`takeMovementsHandedToComposition`), en fait des Exercices insérés selon ARB-07
 * (`withMovementExercises`), posés « Paramètres à compléter » sans ouvrir de feuille (demande de
 * Hermann du 29/10/2026) : toucher leur carte ouvre leurs paramètres. Remise en mémoire, à usage unique : la
 * fiche Mouvement est une route de la pile racine, hors du fournisseur du brouillon de Séance.
 */
let handedMovements: readonly Movement[] | null = null;

/**
 * Contre-recette PRE-9 n° 1 (Hermann, 30/10/2026 : « Choisir un mouvement existant : les mouvements
 * déjà présents dans la séance sont identifiables » ; rendu choisi : mention « Dans la séance ») —
 * Mouvements dont la Séance en cours contient déjà un Exercice, remis par la Composition à la
 * sélection au moment de l'ouvrir (même raison que `handedMovements` : route hors du brouillon).
 */
let movementIdsInSession: ReadonlySet<string> = new Set();

/** Mouvements déjà présents dans la Séance, pour la sélection qui va s'ouvrir. */
export function markMovementsInSession(movementIds: Iterable<string>): void {
  movementIdsInSession = new Set(movementIds);
}

/** Lecture (sans consommation) des Mouvements déjà présents dans la Séance. */
export function movementsInSession(): ReadonlySet<string> {
  return movementIdsInSession;
}

/** Remet à la Composition les Mouvements choisis, dans l'ordre d'insertion voulu. */
export function handMovementsToComposition(movements: readonly Movement[]): void {
  handedMovements = movements.length > 0 ? [...movements] : null;
}

/**
 * Recette du 05/11/2026 au soir (r-creer, Hermann) : la fiche ouverte par « Exercice libre » revient directement à la Composition
 * (coche : avec l'exercice ; croix : Composition vide) — la modale « Créer un exercice » restée dessous se retire à son retour au
 * premier plan. Signal consommé une seule fois : un second passage au premier plan ne referme rien de plus.
 */
let formatsWindowCloseRequested = false;

export function requestFormatsWindowClose(): void {
  formatsWindowCloseRequested = true;
}

export function takeFormatsWindowCloseRequest(): boolean {
  const requested = formatsWindowCloseRequested;
  formatsWindowCloseRequested = false;
  return requested;
}

/** Lecture (sans consommation) : des Mouvements attendent la Composition. */
export function hasMovementsHandedToComposition(): boolean {
  return handedMovements !== null;
}

/** Reprend (une seule fois) les Mouvements remis ; `null` : aucun. */
export function takeMovementsHandedToComposition(): readonly Movement[] | null {
  const taken = handedMovements;
  handedMovements = null;
  return taken;
}

/**
 * PRE-9 C.3 (référence Formats du 02/11/2026 §7.2, §7.3) : Mouvements choisis dans la modale du
 * Catalogue pour un questionnaire ou un récapitulatif de Format — canal distinct de la Composition.
 */
let movementsForFormat: { readonly movements: readonly Movement[]; readonly role: "LOOP" | "BUY_IN" | "BUY_OUT" } | null = null;

export function handMovementsToFormat(movements: readonly Movement[], role: "LOOP" | "BUY_IN" | "BUY_OUT"): void {
  movementsForFormat = movements.length > 0 ? { movements: [...movements], role } : null;
}

/** Reprend (une seule fois) les Mouvements remis au parcours Formats ; `null` : aucun. */
export function takeMovementsHandedToFormat(): { readonly movements: readonly Movement[]; readonly role: "LOOP" | "BUY_IN" | "BUY_OUT" } | null {
  const taken = movementsForFormat;
  movementsForFormat = null;
  return taken;
}

/**
 * D-645 (ex-D-628, réponse de Hermann du 03/12/2026 : « Poser et définir un format sans quitter la composition ») : Format choisi dans la
 * modale de création, remis à la Composition qui le pose déplié — même canal que les Mouvements remis (module, repris une seule fois).
 */
let formatForComposition: FormatModelKey | null = null;

export function handFormatToComposition(model: FormatModelKey): void {
  formatForComposition = model;
}

/** Reprend (une seule fois) le Format remis à la Composition ; `null` : aucun. */
export function takeFormatHandedToComposition(): FormatModelKey | null {
  const taken = formatForComposition;
  formatForComposition = null;
  return taken;
}

/**
 * D-608 (D-573 point 5, Hermann, 26/11/2026 ; Formats § 9.10) : page « Exercice libre » de la création — Récupération proposée par
 * défaut (30″). Appliquée au seul exercice créé par cette page.
 */
export const FREE_EXERCISE_RECOVERY_SECONDS = 30;

/** Exercice libre réglé sur sa page de création : mouvement, paramètres validés (✓) et Récupération. */
export type FreeExerciseHandoff = {
  readonly movement: Movement;
  readonly parameters: ExecutionParametersInput;
  /** `null` (recette du 04/12/2026, remarque m) : aucune Récupération — trait, non bloquant. */
  readonly recoverySeconds: number | null;
};

let handedFreeExercises: readonly FreeExerciseHandoff[] | null = null;

/** D-608 : remet à la Composition l'exercice libre réglé sur sa page (même canal à usage unique que les Mouvements). */
export function handFreeExerciseToComposition(handoff: FreeExerciseHandoff): void {
  handedFreeExercises = [handoff];
}

/**
 * Recette du 11/12/2026 (Hermann : « Il faut pouvoir apposer plusieurs cartes d'exercice en une fois sur une séance, donc sélectionner
 * plusieurs exercices de la page du catalogue, et que toutes les cartes soient posées sur la séance. ») : plusieurs exercices libres
 * remis en une fois, dans l'ordre de la sélection. [Un seul exercice libre remis — remplacé le 11/12/2026.]
 */
export function handFreeExercisesToComposition(handoffs: readonly FreeExerciseHandoff[]): void {
  handedFreeExercises = handoffs.length > 0 ? [...handoffs] : null;
}

/** Reprend (une seule fois) les exercices libres remis ; `null` : aucun. */
export function takeFreeExercisesHandedToComposition(): readonly FreeExerciseHandoff[] | null {
  const taken = handedFreeExercises;
  handedFreeExercises = null;
  return taken;
}

/**
 * D-608 : Mouvement créé par la fiche de création (nom inexistant validé sur l'écran « Exercice libre — Choix du mouvement »),
 * rendu à cet écran, qui ouvre alors la page de l'exercice libre.
 */
let movementForFreeExercise: Movement | null = null;

export function handMovementToFreeExercise(movement: Movement): void {
  movementForFreeExercise = movement;
}

export function takeMovementHandedToFreeExercise(): Movement | null {
  const taken = movementForFreeExercise;
  movementForFreeExercise = null;
  return taken;
}

/** Valeurs du Profil copiées dans un nouvel Exercice (P3-10 : jamais relues ensuite). */
export type MovementExerciseDefaults = {
  readonly countdownSeconds: number;
  readonly endSeconds: number;
  /** [PRE-9 (01/11/2026, point 2) : « Récupération après un exercice » du Profil — retiré le 14/11/2026.] */
};

/**
 * Nouvel Exercice de Séance, occurrence d'un Mouvement enregistré — mêmes valeurs que l'ancien
 * éditeur pour « Utiliser ce mouvement » (PRE-7 A2.3, MFN-09) : contenu du Mouvement (vue, jamais
 * persistée avec l'occurrence, R-3), filiation `sourceMovementId`, paramètres vierges avec Compte à
 * rebours et Fin du Profil, phases du Mouvement à durées vides (`repriseExecutionParameters`) ;
 * aucune Récupération automatique (`null`, AD-35) [remplacé le 01/11/2026 (ordre de Hermann, point 2 ;
 * ch07 « Récupération de l'Exercice et défauts du Profil ») : la Récupération de l'Exercice reprend
 * « Récupération après un exercice » du Profil, et les défauts du Profil repris restent « en attente »
 * (`profileDefaultsPending`, fond orange dans la feuille) jusqu'au premier ✓] [Récupération du Profil remplacée le 14/11/2026 —
 * Correction de Hermann du 14/11/2026 : « Retirer l'enregistrement par défaut de la valeur Récupération du Profil dans les paramètres d'exécution (plus de valeur par défaut pour la récupération) » : de nouveau aucune Récupération (`null`) ; seuls Compte à rebours et Fin restent des défauts du Profil]. Paramètres incomplets tant qu'ils ne sont pas
 * réglés : la Composition le signale et bloque l'enregistrement (D-389).
 * [PRE-9 A.2b, 31/10/2026 — décision de Hermann du 30/10 : « à durées vides » est remplacé par
 * « durées par défaut du Mouvement reprises par identité de phase, vides où le Mouvement n'en a
 * pas ». Valeurs copiées dans l'Exercice : ni sa modification dans la Séance ne touche le
 * Mouvement, ni une modification ultérieure du Mouvement ne touche l'Exercice (31/10 : « Inchangés »).]
 * [Remplacé en partie le 31/10/2026, recette iPhone n° 2, constat e : une durée restée VIDE dans un
 * Exercice enregistré reçoit une valeur par défaut ajoutée ensuite au Mouvement (« Paramètre à
 * vérifier », `parametersToVerify.ts`).]
 */
/** `free` (D-606, 25/11/2026) : exercice libre de la Composition — Mode Répétitions par défaut, « À l’objectif » (`createFreeExerciseParameters`). */
export function exerciseOfMovement(movement: Movement, id: string, defaults: MovementExerciseDefaults, free = false): SessionDraftExercise {
  return {
    ...createExerciseDraft(id),
    name: movement.name,
    instruction: movement.description,
    categoryId: movement.categoryId,
    bodyZoneIds: [...movement.bodyZoneIds],
    media: [...movement.media],
    executionParameters: repriseExecutionParameters(movement, free ? createFreeExerciseParameters(defaults) : createEmptyExecutionParameters(defaults)),
    sourceMovementId: movement.id,
    profileDefaultsPending: true,
  };
}

/**
 * D-608 (D-573 point 5) : exercice libre réglé sur sa page de création — occurrence du Mouvement (`exerciseOfMovement`, défauts d'un
 * exercice libre) portant les paramètres validés par ✓ et la Récupération de la page, comme le ✓ de la feuille de la Composition :
 * défauts du Profil validés, Enchaînement des côtés repris des paramètres. Aucun second stockage : les champs standards de l'Exercice.
 */
export function exerciseOfFreePage(handoff: FreeExerciseHandoff, id: string, defaults: MovementExerciseDefaults): SessionDraftExercise {
  const created = withProfileDefaultsValidated(exerciseOfMovement(handoff.movement, id, defaults, true));
  const recovered = handoff.recoverySeconds === null ? { ...created, postActivityRecoverySeconds: null } : withExerciseRecovery(created, handoff.recoverySeconds);
  return { ...recovered, executionParameters: handoff.parameters, sideMode: handoff.parameters.sideMode ?? recovered.sideMode };
}

/**
 * ARB-07 (« après le dernier Exercice entré, dans son conteneur, comme actuellement ») — même
 * insertion que les anciens parcours (B.2) : disposition générale (`insertIntoRichLayout`), sinon
 * ancien modèle (`appendActivityAfterLastDisplayed` puis réglage du Circuit). Un nouvel Exercice a
 * une seule série : son entrée dans un Circuit de Séries ne retire aucune série (aucune perte à
 * confirmer). PRE-9 (B.3) : en disposition générale aussi, il est porté au N du Circuit alterné qui
 * le reçoit (extension par sa ligne, sans perte).
 */
export function withMovementExercises(
  draft: SessionDraft,
  additions: readonly SessionDraftExercise[],
): Pick<SessionDraft, "exercises"> & Partial<Pick<SessionDraft, "structure">> {
  const rich = insertIntoRichLayout(draft, additions);
  if (rich !== null) {
    return { exercises: rich.exercises, structure: rich.structure };
  }
  let next = draft.exercises;
  for (const addition of additions) {
    next = appendActivityAfterLastDisplayed(next, addition);
  }
  return { exercises: settleCircuitMembership(draft, next).exercises };
}

/**
 * Demande de Hermann du 29/10/2026 (recette iPhone n° 1) : une carte d'Exercice « Paramètres à
 * compléter » (carte rouge, D-448 point 7 ; même règle que sa synthèse, `formatOccurrenceSummary`)
 * ouvre directement la feuille de paramètres, sans ouvrir l'éditeur ; complète, elle ouvre
 * l'éditeur comme avant.
 */
export function isExerciseParametersIncomplete(exercise: Pick<SessionDraftExercise, "type" | "executionParameters">): boolean {
  return exercise.type === "EXERCISE" && isIncompleteSummary(formatOccurrenceSummary(exercise));
}

/**
 * N hérité d'un Circuit de Séries (AD-37) — même règle que l'éditeur en Séance : ancien modèle,
 * Exercice du Circuit unique de nature Séries ; disposition générale, Exercice d'un Circuit de Séries.
 */
export function inheritsCircuitSeriesCount(
  draft: Pick<SessionDraft, "structure" | "exercises" | "circuitNature">,
  exercise: Pick<SessionDraftExercise, "id" | "type" | "structuralPosition">,
): boolean {
  if (exercise.type !== "EXERCISE") {
    return false;
  }
  const rich = resolveRichLayout(draft);
  if (rich !== null) {
    return structureCircuits(rich).some(
      // Décision de Hermann du 07/11/2026 (EMOM, tableau B, cas 4) : dans un Circuit porteur EMOM « dans chaque intervalle »,
      // N = tours du Circuit, non modifiable dans la modale.
      (circuit) => {
        const index = circuit.exercises.findIndex((member) => member.id === exercise.id);
        if (index < 0) return false;
        // Règles de Hermann du 14/11/2026 (For time, FT-4, FT-5) : en tour, N = nombre de tours, non réglable exercice par
        // exercice ; buy-in et buy-out, nombre de séries libre (au moins 1). [Buy-in et buy-out réglables dans la modale — remplacé
        // le 14/11/2026, correction 2 de Hermann : le nombre de séries est propre au bloc, commun à ses exercices, et se choisit
        // au questionnaire du For time.]
        // [Tous les membres du For time — remplacé le 14/11/2026.] Demande de Hermann du 14/11/2026 (soir) : « Pour les exercices en buy in et en buy out, je dois pouvoir ajouter ou supprimer des séries dans la composition de séance » : seul l'exercice en tour hérite ; en buy-in et en
        // buy-out, la modale ajoute ou retire des séries, appliquées à tout le bloc (nombre commun, `withForTimeSeries`).
        if (circuit.format?.key === "FOR_TIME") return circuitRoleOf(draft.exercises.find((member) => member.id === exercise.id)?.format, index) === "TOUR";
        return circuit.nature === "SERIES" || circuit.format?.key === "EMOM";
      },
    );
  }
  return exercise.structuralPosition === "IN_TOUR" && (draft.circuitNature ?? DEFAULT_CIRCUIT_NATURE) === "SERIES";
}

/**
 * PRE-7 (R-3, C05) : l'occurrence référence un Mouvement déjà enregistré (et non un Mouvement
 * NOUVEAU de la table du brouillon) — structure de ses phases verrouillée (MFN-09), comme dans
 * l'éditeur en Séance.
 */
export function isPersistedMovementOccurrence(
  exercise: Pick<SessionDraftExercise, "sourceMovementId">,
  movements: SessionDraft["movements"],
): boolean {
  const movementId = (exercise.sourceMovementId ?? "").trim();
  return movementId.length > 0 && movements?.[movementId]?.change !== "NEW";
}
