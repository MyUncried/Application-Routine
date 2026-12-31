/**
 * PRE-7 (A1.1, D-437 à D-439, MFN-01 à MFN-05, MFN-08) — domaine du Mouvement :
 * contenu PARTAGÉ d'un geste (ou de sa variante précise) entre les Exercices du
 * Catalogue qui le référencent (`ActivityDefinition.movementId`). « Mouvement »
 * est un terme interne au code ; l'interface dit exercice, geste ou niveau
 * (MFN/AC37).
 *
 * Répartition (ch10 MFN-01, tableau « Répartition des propriétés » ; ch09
 * « Modèle cible Mouvement et filiation ») :
 * - Mouvement : nom, description en étapes, médias ordonnés, Catégorie, Zones
 *   corporelles 1..n, structure ordonnée des phases `(id, label)`, compteur
 *   monotone de phase, état durable « déjà utilisé », groupe de niveaux ;
 * - Exercice du Catalogue : paramètres d'exécution propres, forme Catalogue v4
 *   (`CatalogExecutionParameters`, durées associées par `phaseId`, sans libellé).
 *
 * Ce module relie les deux formes : `splitResolvedParameters` scinde la
 * représentation RÉSOLUE (v3, avec libellés : Feuille, phrase, calculs, copies,
 * Instantané) en structure + valeurs ; `resolveCatalogParameters` la reconstitue
 * et dit si l'Exercice est exécutable ou incomplet (exercice frère après une
 * correction partagée, MFN-08). Les cas métier attendus sont des unions
 * discriminées ; une donnée corrompue (structure ≠ valeurs) lève
 * `ExecutionParametersDataError`. Aucune persistance ici (A1.2), aucun service
 * (A1.3), aucune réassociation des frères.
 *
 * Fonctions pures — sans React, SQLite, Expo, i18n ni horloge.
 */

import { SPECIALTIES } from "@/domain/catalogue/dimensionReferentials";
import type { DraftMediaItem } from "@/domain/media/ActivityMedia";
import { codePointLength, validateExerciseName, validateInstruction } from "@/domain/sessions/validation";

import {
  CATALOG_EXECUTION_PARAMETERS_VERSION,
  EXECUTION_PARAMETERS_VERSION,
  ExecutionParametersDataError,
  normalizeEffective,
  phaseDurationsProblem,
  resolvedWorkPhasesProblem,
  unsetTarget,
  validateForSave,
  WORK_PATTERN_DURATION_BOUNDS,
  WORK_PHASE_LIMITS,
  type CatalogExecutionParameters,
  type ExecutionParameters,
  type ExecutionParametersInput,
  type ExecutionParametersViolation,
  type PhaseDuration,
  type WorkPhase,
} from "./ExecutionParameters";

/**
 * Phase de la structure d'un Mouvement (MFN-02) : identité entière ≥ 1, unique
 * dans le Mouvement (clé complète : Mouvement + phase), conservée au déplacement
 * et au clonage ; libellé de 1 à 20 points de code, non blanc. Aucune durée :
 * les durées appartiennent aux paramètres de chaque Exercice.
 * [Remplacé le 31/10/2026, PRE-9 A.2b — décision de Hermann du 30/10/2026 : « les durées de la
 * phase peuvent faire partie du mouvement, si elles sont renseignées elles sont reprises par
 * défaut et peuvent être changées dans la séance ». La phase porte une durée FACULTATIVE
 * (`durationSeconds`), valeur par défaut d'un NOUVEL Exercice seulement ; les durées de chaque
 * Exercice restent ses paramètres locaux, jamais réécrits par le Mouvement (Hermann, 31/10 :
 * « Inchangés »).]
 * [Remplacé en partie le 31/10/2026, recette iPhone n° 2, constat e : une valeur par défaut AJOUTÉE
 * remplit les durées VIDES des Exercices liés, marqués « Paramètre à vérifier »
 * (`parametersToVerify.ts`, `updateMovementContent`) ; une durée renseignée reste inchangée.]
 */
export type MovementPhase = {
  readonly id: number;
  readonly label: string;
  /**
   * PRE-9 A.2b : durée par défaut de la phase, 1..3535 s (`WORK_PATTERN_DURATION_BOUNDS`) ;
   * `null` = aucune durée (explicitement retirée ou jamais saisie). ABSENTE (`undefined`) : non
   * renseignée par l'appelant — un Mouvement relu sans durée, ou une structure reconstruite depuis
   * les paramètres d'un Exercice ; une mise à jour conserve alors la durée enregistrée de la même
   * identité de phase (l'Exercice ne réécrit jamais le Mouvement).
   */
  readonly durationSeconds?: number | null;
};

/** PRE-9 A.2b : durée par défaut renseignée d'une phase du Mouvement, `null` sinon. */
export function movementPhaseDefaultDuration(phase: MovementPhase): number | null {
  return typeof phase.durationSeconds === "number" ? phase.durationSeconds : null;
}

/**
 * Appartenance à un groupe de niveaux (MFN-05, D-439) : identifiant de groupe et
 * clé de tri, toujours présents ensemble ; au plus un groupe par Mouvement. Aucun
 * objet Niveau ni rang persisté : rang et total sont dérivés de l'ordre des clés.
 * Un groupe réduit à un membre conserve son identifiant.
 */
export type MovementLevelGroup = {
  readonly groupId: string;
  readonly sortKey: number;
};

/** Mouvement (ch09 « Modèle cible Mouvement et filiation »). */
export type Movement = {
  /** Identifiant stable. */
  readonly id: string;
  readonly name: string;
  /** Description en étapes ordonnées, chaîne encodée par `instructionSteps.ts` (D-425) ; `null` si absente. */
  readonly description: string | null;
  /** Médias ordonnés : l'ordre du tableau est la position. */
  readonly media: readonly DraftMediaItem[];
  /** Catégorie obligatoire (D-211). */
  readonly categoryId: string;
  /** Zones corporelles : au moins une, sans doublon. */
  readonly bodyZoneIds: readonly string[];
  /**
   * Matériel (Hermann, 24/12/2026) : facultatif, sans doublon. Lu : absent si le Mouvement n'en a aucun. Écrit : absent, le matériel
   * enregistré est conservé (contextes qui ne le connaissent pas, comme une Séance) ; liste vide, il est retiré.
   */
  readonly equipmentIds?: readonly string[];
  /**
   * Spécialités d'un mouvement personnel (Hermann, 27/12/2026 : « Mouvements personnels […] ce sera renseigné manuellement », puis
   * « Tu peux lancer la saisie manuelle des spécialités des mouvements personnels dans la fiche mouvement. ») : identifiants des 18
   * (`SPECIALTIES`), facultatives, sans doublon. Même règle que le matériel : lu, absent si le Mouvement n'en a aucune ; écrit, absent,
   * les spécialités enregistrées sont conservées ; liste vide, elles sont retirées.
   */
  readonly specialtyIds?: readonly string[];
  /**
   * Familles gestuelles d'un mouvement personnel (Hermann, 31/12/2026 : « la famille gestuelle doit être renseignée pour une fiche créée
   * aussi » ; « Choix multiple limité à 3, avec au moins une famille obligatoire pour un mouvement du catalogue publié. ») : familles des
   * catalogues installés (identité `catalogueId` + `id`, libellé gardé), facultatives, sans doublon, trois au plus. Même règle que les
   * spécialités : lu, absent si le Mouvement n'en a aucune ; écrit, absent, les familles enregistrées sont conservées ; liste vide,
   * elles sont retirées.
   */
  readonly gesturalFamilies?: readonly MovementGesturalFamily[];
  /** Structure ordonnée des phases ; `[]` = sans phases. */
  readonly phases: readonly MovementPhase[];
  /**
   * Compteur MONOTONE de phase (MFN-02, MFN/AC30) : prochaine identité à
   * attribuer, toujours > max(`id`) ; ne décroît jamais, une identité retirée
   * n'est jamais réallouée.
   */
  readonly nextPhaseId: number;
  /**
   * PRE-7 (R-3, D-445 C01, v7 §2 et §6) : alias facultatifs, noms alternatifs du Mouvement,
   * dans l'ordre de saisie ; uniques dans le Mouvement après normalisation, partageables entre
   * Mouvements (aucun rattachement). Ce ne sont pas des noms d'exercice. Le drapeau « déjà
   * utilisé » (MFN-08) est retiré : C03, « aucun indicateur d'utilisation irréversible ».
   */
  readonly aliases: readonly string[];
  /** Groupe de niveaux, `null` pour un Mouvement neuf (MFN-05). */
  readonly levelGroup: MovementLevelGroup | null;
};

/**
 * Nombre maximal de spécialités d'un mouvement personnel. Hermann, 27/12/2026 : « Oui, limiter à trois. La spec dit « une à trois
 * spécialités principales ». Au-delà de trois, une spécialité n'est plus « principale » et les filtres perdent leur sens. » (DSF
 * filtres § 5, D-722 : « Un mouvement ne porte que ses une à trois spécialités principales. »). Une liste plus longue est refusée à
 * l'écriture ; une fiche enregistrée avant cette limite reste lisible telle quelle (`isStoredSpecialtyExcess`).
 */
export const MOVEMENT_SPECIALTY_MAX = 3;

/** Famille gestuelle portée par un mouvement personnel : celle d'un catalogue installé, repérée par son catalogue et son identifiant. */
export type MovementGesturalFamily = { readonly catalogueId: string; readonly id: string; readonly label: string };

/** Hermann, 31/12/2026 : « Choix multiple limité à 3 » (familles gestuelles d'un mouvement personnel). */
export const MOVEMENT_GESTURAL_FAMILY_MAX = 3;

/** Clé d'une famille gestuelle (même clé que les filtres, `classificationKey`). */
export function gesturalFamilyKey(family: { readonly catalogueId: string; readonly id: string }): string {
  return `${family.catalogueId}\u0000${family.id}`;
}

/**
 * Écart toléré à la lecture : spécialités déjà enregistrées au-delà de trois, avant la limite du 27/12/2026. Rien n'est tronqué ; la
 * fiche les affiche et ne peut être réenregistrée qu'à trois au plus.
 */
export function isStoredSpecialtyExcess(violation: MovementViolation): boolean {
  return violation.field === "movement.specialtyIds" && violation.code === "OUT_OF_RANGE";
}

export type MovementValidationField =
  | "movement.id"
  | "movement.name"
  | "movement.description"
  | "movement.media"
  | "movement.category"
  | "movement.bodyZoneIds"
  | "movement.equipmentIds"
  | "movement.specialtyIds"
  | "movement.gesturalFamilies"
  | "movement.phases"
  | "movement.nextPhaseId"
  | "movement.aliases"
  | "movement.levelGroup";

export type MovementViolation = {
  readonly code: "REQUIRED" | "TOO_LONG" | "DUPLICATE" | "OUT_OF_RANGE" | "UNRECOGNIZED";
  readonly field: MovementValidationField;
};

export type MovementValidationResult =
  | { readonly ok: true; readonly value: Movement }
  | { readonly ok: false; readonly violations: readonly MovementViolation[] };

function isBlank(value: unknown): boolean {
  return typeof value !== "string" || value.trim().length === 0;
}

/**
 * Invariant de la structure des phases (MFN-02, AD-20) : au plus 6 phases,
 * identités entières ≥ 1 uniques, libellés de 1 à 20 points de code non blancs.
 * Retourne la raison d'un écart, `null` s'il tient.
 */
export function movementPhasesProblem(phases: unknown): string | null {
  if (!Array.isArray(phases)) {
    return "movement phases are not a list";
  }
  if (phases.length > WORK_PHASE_LIMITS.maxCount) {
    return "too many movement phases";
  }
  const ids = new Set<number>();
  for (const phase of phases as unknown[]) {
    if (typeof phase !== "object" || phase === null || Array.isArray(phase)) {
      return "malformed movement phase";
    }
    const { id, label } = phase as { id?: unknown; label?: unknown };
    if (typeof id !== "number" || !Number.isInteger(id) || id < 1 || ids.has(id)) {
      return "malformed or duplicated movement phase id";
    }
    ids.add(id);
    if (isBlank(label) || codePointLength(label as string) > WORK_PHASE_LIMITS.labelMaxLength) {
      return "malformed movement phase label";
    }
    // PRE-9 A.2b : durée par défaut facultative, entière dans 1..3535 s.
    const { durationSeconds } = phase as { durationSeconds?: unknown };
    if (
      durationSeconds !== undefined &&
      durationSeconds !== null &&
      (typeof durationSeconds !== "number" ||
        !Number.isInteger(durationSeconds) ||
        durationSeconds < WORK_PATTERN_DURATION_BOUNDS.min ||
        durationSeconds > WORK_PATTERN_DURATION_BOUNDS.max)
    ) {
      return "malformed movement phase duration";
    }
  }
  return null;
}

/** Plus petite valeur admise du compteur : max(`id`) + 1, 1 sans phase. */
function phaseCounterFloor(phases: readonly { readonly id: number }[]): number {
  return phases.reduce((max, phase) => Math.max(max, phase.id), 0) + 1;
}

/**
 * Validation d'un Mouvement (ch09, MFN-02, MFN-05). Agrège toutes les
 * violations, ne lève jamais. Nom et description sont contrôlés et normalisés
 * par les validateurs de l'Exercice (`validateExerciseName`,
 * `validateInstruction`) ; Catégorie non vide ; Zones corporelles non vides et
 * distinctes ; médias à identifiant non vide et cohérent avec l'asset ; structure
 * des phases (`movementPhasesProblem`) ; compteur entier > max(`id`) (un
 * compteur ≤ max(`id`) pourrait réallouer une identité) ; alias (R-3) : liste de
 * noms valides, uniques après normalisation ; groupe
 * `null` ou identifiant non vide ET clé de tri finie, toujours ensemble.
 * Succès : Mouvement normalisé (nom et description).
 */
export function validateMovement(movement: Movement): MovementValidationResult {
  const violations: MovementViolation[] = [];
  if (isBlank(movement.id)) {
    violations.push({ code: "REQUIRED", field: "movement.id" });
  }
  const name = validateExerciseName(movement.name);
  if (!name.ok) {
    violations.push({
      code: name.violations.some((violation) => violation.code === "TOO_LONG") ? "TOO_LONG" : "REQUIRED",
      field: "movement.name",
    });
  }
  const description = validateInstruction(movement.description);
  if (!description.ok) {
    violations.push({ code: "TOO_LONG", field: "movement.description" });
  }
  if (
    !Array.isArray(movement.media) ||
    movement.media.some((item) => isBlank(item.assetId) || item.asset === undefined || item.asset.id !== item.assetId)
  ) {
    violations.push({ code: "REQUIRED", field: "movement.media" });
  }
  if (isBlank(movement.categoryId)) {
    violations.push({ code: "REQUIRED", field: "movement.category" });
  }
  if (!Array.isArray(movement.bodyZoneIds) || movement.bodyZoneIds.length === 0 || movement.bodyZoneIds.some(isBlank)) {
    violations.push({ code: "REQUIRED", field: "movement.bodyZoneIds" });
  } else if (new Set(movement.bodyZoneIds).size !== movement.bodyZoneIds.length) {
    violations.push({ code: "DUPLICATE", field: "movement.bodyZoneIds" });
  }
  if (movement.equipmentIds !== undefined && new Set(movement.equipmentIds).size !== movement.equipmentIds.length) {
    violations.push({ code: "DUPLICATE", field: "movement.equipmentIds" });
  }
  // Spécialités (27/12/2026) : identifiants des 18 seulement, sans doublon, trois au plus (`MOVEMENT_SPECIALTY_MAX`).
  if (movement.specialtyIds !== undefined) {
    if (movement.specialtyIds.some((id) => !SPECIALTIES.some((value) => value.id === id))) {
      violations.push({ code: "UNRECOGNIZED", field: "movement.specialtyIds" });
    } else if (new Set(movement.specialtyIds).size !== movement.specialtyIds.length) {
      violations.push({ code: "DUPLICATE", field: "movement.specialtyIds" });
    } else if (movement.specialtyIds.length > MOVEMENT_SPECIALTY_MAX) {
      violations.push({ code: "OUT_OF_RANGE", field: "movement.specialtyIds" });
    }
  }
  // Familles gestuelles (31/12/2026) : identité renseignée, sans doublon, trois au plus (`MOVEMENT_GESTURAL_FAMILY_MAX`).
  if (movement.gesturalFamilies !== undefined) {
    if (movement.gesturalFamilies.some((family) => isBlank(family.catalogueId) || isBlank(family.id))) {
      violations.push({ code: "UNRECOGNIZED", field: "movement.gesturalFamilies" });
    } else if (new Set(movement.gesturalFamilies.map(gesturalFamilyKey)).size !== movement.gesturalFamilies.length) {
      violations.push({ code: "DUPLICATE", field: "movement.gesturalFamilies" });
    } else if (movement.gesturalFamilies.length > MOVEMENT_GESTURAL_FAMILY_MAX) {
      violations.push({ code: "OUT_OF_RANGE", field: "movement.gesturalFamilies" });
    }
  }
  const phasesValid = movementPhasesProblem(movement.phases) === null;
  if (!phasesValid) {
    violations.push({ code: "UNRECOGNIZED", field: "movement.phases" });
  }
  const counter = movement.nextPhaseId;
  if (
    typeof counter !== "number" ||
    !Number.isInteger(counter) ||
    counter < 1 ||
    (phasesValid && counter < phaseCounterFloor(movement.phases))
  ) {
    violations.push({ code: "OUT_OF_RANGE", field: "movement.nextPhaseId" });
  }
  if (!Array.isArray(movement.aliases)) {
    violations.push({ code: "UNRECOGNIZED", field: "movement.aliases" });
  } else if (movement.aliases.some((alias) => !validateExerciseName(alias).ok)) {
    violations.push({ code: "REQUIRED", field: "movement.aliases" });
  } else if (new Set(movement.aliases.map(normalizeMovementName)).size !== movement.aliases.length) {
    violations.push({ code: "DUPLICATE", field: "movement.aliases" });
  }
  const group = movement.levelGroup;
  if (
    group !== null &&
    (typeof group !== "object" || isBlank(group.groupId) || typeof group.sortKey !== "number" || !Number.isFinite(group.sortKey))
  ) {
    violations.push({ code: "REQUIRED", field: "movement.levelGroup" });
  }
  if (violations.length > 0 || !name.ok || !description.ok) {
    return { ok: false, violations };
  }
  return {
    ok: true,
    value: { ...movement, name: name.value, description: description.value, aliases: movement.aliases.map((alias) => alias.trim()) },
  };
}

/**
 * Avance le compteur de phase (MFN-02, MFN/AC30) : le plus grand du compteur
 * courant, de `nextPhaseId` (par exemple celui d'un Brouillon de Feuille après
 * des ajouts) et de max(`id`) + 1. Jamais de recul : une valeur inférieure ou
 * non entière est ignorée.
 */
export function advancePhaseCounter(movement: Movement, nextPhaseId: number): Movement {
  const candidate = Number.isInteger(nextPhaseId) ? nextPhaseId : 0;
  const advanced = Math.max(movement.nextPhaseId, candidate, phaseCounterFloor(movement.phases));
  return advanced === movement.nextPhaseId ? movement : { ...movement, nextPhaseId: advanced };
}

/**
 * Remplace la structure des phases (ordre, libellés, identités) et avance le
 * compteur par `advancePhaseCounter` : une identité retirée de la structure
 * reste consommée. Aucune durée n'est portée. [PRE-9 A.2b, 31/10/2026 : la durée par
 * défaut du Mouvement suit l'identité de phase, voir le corps.] La validité de la structure reste
 * à la charge de `validateMovement`.
 *
 * Entrée invalide (lève, MFN-02, MFN/AC30) : une identité absente de la
 * structure précédente et inférieure au compteur précédent est une identité
 * RETIRÉE ; la réintroduire réallouerait un identifiant supprimé. Une identité
 * ≥ au compteur précédent est une allocation nouvelle, admise.
 */
export function withPhaseStructure(movement: Movement, phases: readonly MovementPhase[], nextPhaseId: number): Movement {
  const previous = new Set(movement.phases.map((phase) => phase.id));
  const retired = phases.find((phase) => !previous.has(phase.id) && phase.id < movement.nextPhaseId);
  if (retired !== undefined) {
    throw new Error(`withPhaseStructure: retired phase id ${retired.id} cannot be reallocated (MFN-02).`);
  }
  // PRE-9 A.2b : la durée par défaut suit l'identité de phase — celle reçue si elle est renseignée
  // (`null` compris), sinon celle de la même identité dans la structure précédente ; une phase
  // nouvelle n'en a aucune, une phase retirée perd la sienne.
  const previousDurations = new Map(movement.phases.map((phase) => [phase.id, phase.durationSeconds] as const));
  return advancePhaseCounter(
    {
      ...movement,
      phases: phases.map((phase) => {
        const durationSeconds = phase.durationSeconds !== undefined ? phase.durationSeconds : previousDurations.get(phase.id);
        return durationSeconds === undefined ? { id: phase.id, label: phase.label } : { id: phase.id, label: phase.label, durationSeconds };
      }),
    },
    nextPhaseId,
  );
}


/** Structure et valeurs Catalogue issues d'une représentation résolue. */
export type SplitParameters = {
  readonly phases: readonly MovementPhase[];
  readonly parameters: CatalogExecutionParameters;
};

/**
 * Scinde des paramètres RÉSOLUS (v3) en structure `(id, label)` du Mouvement et
 * paramètres Catalogue v4 `{ phaseId, durationSeconds }` (MFN-02, MFN/AC35), dans
 * l'ordre des phases. Une durée < 1 s (0 de la représentation résolue d'un frère
 * incomplet) devient `null`, seule absence stockable. PRE-7 (D-446) : la Cible
 * est conservée telle quelle, liste complète ou non — elle est indépendante du
 * motif des phases (elle n'était forcée à `UNSET` que parce qu'elle valait Σ).
 * PRE-7 (D-446, R-2) : le motif est commun aux deux régimes ; une série variable porte
 * les mêmes durées de phases qu'une série identique. Aucune validation : le
 * sérialiseur et la résolution appliquent l'invariant.
 */
export function splitResolvedParameters(parameters: ExecutionParameters): SplitParameters {
  const { series } = parameters;
  const root = { ...parameters, version: CATALOG_EXECUTION_PARAMETERS_VERSION };
  const phaseDurations: PhaseDuration[] = series.workPhases.map((phase) => ({
    phaseId: phase.id,
    durationSeconds: phase.durationSeconds >= WORK_PHASE_LIMITS.durationMin ? phase.durationSeconds : null,
  }));
  const phases = series.workPhases.map((phase) => ({ id: phase.id, label: phase.label }));
  if (series.kind === "VARIABLE") {
    return {
      phases,
      parameters: {
        ...root,
        series: {
          kind: "VARIABLE",
          rows: series.rows.map((row) => ({ target: { ...row.target }, pauseSeconds: row.pauseSeconds, loadKg: row.loadKg, ...(row.distanceUnit !== undefined ? { distanceUnit: row.distanceUnit } : {}) })),
          phaseDurations,
        },
      },
    };
  }
  const { workPhases: _workPhases, ...uniform } = series;
  return {
    phases,
    parameters: {
      ...root,
      series: { ...uniform, target: { ...series.target }, phaseDurations },
    },
  };
}

/**
 * Résolution structure + valeurs (MFN-02, MFN-08, MFN/AC24, AC35) :
 * - `EXECUTABLE` : toutes les durées renseignées, paramètres résolus complets ;
 * - `INCOMPLETE` : au moins une durée `null` (exercice frère incomplet) ;
 *   `parameters` reste éditable (durée manquante à 0, ouverte `null` par le
 *   Brouillon ; Cible conservée, D-446) et `missingPhaseIds` liste les phases à
 *   compléter dans l'ordre de la structure. Jamais exécutable.
 *   PRE-7 (A1.3, MFN-08) : `missingPhaseIds` est VIDE pour un frère sans phase
 *   dont la durée de série reste à renseigner (Cible `UNSET` : structure
 *   retirée par une correction partagée alors que ses durées étaient
 *   incomplètes, complétion explicitement passée).
 */
export type CatalogResolution =
  | { readonly status: "EXECUTABLE"; readonly parameters: ExecutionParameters }
  | {
      readonly status: "INCOMPLETE";
      readonly parameters: ExecutionParameters;
      readonly missingPhaseIds: readonly number[];
    };

/**
 * Reconstitue la représentation résolue depuis la structure du Mouvement et les
 * paramètres Catalogue (MFN-02, ch10 « Nature, libellés et ordre des phases →
 * Mouvement ») : l'ordre et les libellés sont ceux de la structure, les durées
 * sont associées par `phaseId` (D-446 : dans les deux régimes de séries). Une
 * structure invalide ou un invariant des durées rompu est une donnée corrompue →
 * `ExecutionParametersDataError`.
 *
 * PRE-7 (R-3, D-445 C05, v7 §2 : « les exercices concernés peuvent rester
 * explicitement incomplets après la correction partagée ») : le contenu étant lu
 * dans le Mouvement, sa structure peut avoir changé depuis l'écriture des durées
 * d'une occurrence ou d'une définition. Une phase du Mouvement sans durée est
 * MANQUANTE (`INCOMPLETE`, signalée, jamais exécutable) ; une durée dont la phase a
 * été retirée est ignorée. Aucune durée n'est inventée.
 */
export function resolveCatalogParameters(
  phases: readonly MovementPhase[],
  parameters: CatalogExecutionParameters,
): CatalogResolution {
  const structureProblem = movementPhasesProblem(phases);
  if (structureProblem !== null) {
    throw new ExecutionParametersDataError(`Malformed movement structure: ${structureProblem}.`);
  }
  if (parameters.version !== CATALOG_EXECUTION_PARAMETERS_VERSION) {
    throw new ExecutionParametersDataError(`Unknown catalog execution parameters version: ${String(parameters.version)}.`);
  }
  const { series } = parameters;
  const root = { ...parameters, version: EXECUTION_PARAMETERS_VERSION };
  const durationsProblem = phaseDurationsProblem(series.phaseDurations);
  if (durationsProblem !== null) {
    throw new ExecutionParametersDataError(`Malformed phase durations: ${durationsProblem}.`);
  }
  const byId = new Map(series.phaseDurations.map((entry) => [entry.phaseId, entry.durationSeconds] as const));
  const workPhases: WorkPhase[] = phases.map((phase) => ({
    id: phase.id,
    label: phase.label,
    durationSeconds: byId.get(phase.id) ?? 0,
  }));
  const missingPhaseIds = phases.filter((phase) => (byId.get(phase.id) ?? null) === null).map((phase) => phase.id);
  let resolved: ExecutionParameters;
  let unsetTargetPresent: boolean;
  if (series.kind === "VARIABLE") {
    resolved = {
      ...root,
      series: {
        kind: "VARIABLE",
        rows: series.rows.map((row) => ({ target: { ...row.target }, pauseSeconds: row.pauseSeconds, loadKg: row.loadKg, ...(row.distanceUnit !== undefined ? { distanceUnit: row.distanceUnit } : {}) })),
        workPhases,
      },
    };
    // Une Cible `UNSET` dans une ligne variable reste admise comme avant (PRE-4, story 2.1 AC8) :
    // seule une durée de phase manquante rend une série variable incomplète.
    unsetTargetPresent = false;
  } else {
    const { phaseDurations: _phaseDurations, ...uniform } = series;
    resolved = { ...root, series: { ...uniform, target: { ...series.target }, workPhases } };
    unsetTargetPresent = series.target.kind === "UNSET";
  }
  // PRE-7 (A1.3) : une Cible `UNSET` n'est jamais exécutable — sans phase
  // manquante, c'est la durée de série elle-même qui reste à renseigner.
  if (missingPhaseIds.length > 0 || unsetTargetPresent) {
    return { status: "INCOMPLETE", parameters: resolved, missingPhaseIds };
  }
  const problem = resolvedWorkPhasesProblem(workPhases);
  if (problem !== null) {
    throw new ExecutionParametersDataError(`Malformed resolved work phases: ${problem}.`);
  }
  return { status: "EXECUTABLE", parameters: resolved };
}

/**
 * Portée de la validation Catalogue (MFN-08) : `EDITED` pour l'Exercice
 * directement édité, qui doit être complet (MFN/AC25) ; `SIBLING_ACCEPTED` pour
 * un exercice frère dont l'utilisateur a explicitement passé la complétion
 * (MFN/AC24), persistable incomplet.
 */
export type CatalogValidationScope = "EDITED" | "SIBLING_ACCEPTED";

export type CatalogValidationResult =
  | { readonly ok: true; readonly value: CatalogResolution }
  | { readonly ok: false; readonly violations: readonly ExecutionParametersViolation[] };

/** Violation attendue d'un frère incomplet : Cible commune à renseigner, ou durée manquante de phase. */
function isIncompletenessViolation(violation: ExecutionParametersViolation, missing: ReadonlySet<number>): boolean {
  if (violation.code !== "REQUIRED" || violation.seriesNumber !== undefined) {
    return false;
  }
  return (
    violation.field === "target" ||
    (violation.field === "workPhases" && violation.phaseId !== undefined && missing.has(violation.phaseId))
  );
}

/**
 * Validation d'enregistrement des paramètres Catalogue d'un Exercice (MFN-02,
 * MFN-08), au niveau structurel (`validateForSave(…, "STORAGE")`) sur la
 * représentation résolue. Un écart structure ≠ valeurs (`ExecutionParametersDataError`
 * de la résolution) donne une violation `UNRECOGNIZED` `workPhases` ; toute autre
 * erreur levée n'est pas convertie. Le succès porte des paramètres EFFECTIFS
 * normalisés (`normalizeEffective` : N = 1, ordre des côtés), incomplets compris.
 * - Complet : mêmes règles que tout Exercice ; succès `EXECUTABLE`.
 * - Incomplet, `EDITED` : refusé, une violation `REQUIRED` `workPhases` par
 *   `phaseId` manquant (et la Cible commune à renseigner) ; phases conservées.
 * - Incomplet, `SIBLING_ACCEPTED` : accepté s'il ne viole rien d'autre que son
 *   incomplétude ; succès `INCOMPLETE`, jamais `EXECUTABLE`.
 */
export function validateCatalogParameters(
  phases: readonly MovementPhase[],
  parameters: CatalogExecutionParameters,
  scope: CatalogValidationScope,
): CatalogValidationResult {
  let resolution: CatalogResolution;
  try {
    resolution = resolveCatalogParameters(phases, parameters);
  } catch (error) {
    if (error instanceof ExecutionParametersDataError) {
      return { ok: false, violations: [{ code: "UNRECOGNIZED", field: "workPhases", level: "STRUCTURE" }] };
    }
    throw error;
  }
  const result = validateForSave(resolution.parameters, "STORAGE");
  if (resolution.status === "EXECUTABLE") {
    return result.ok ? { ok: true, value: { status: "EXECUTABLE", parameters: result.value } } : result;
  }
  const normalized: CatalogResolution = { ...resolution, parameters: normalizeEffective(resolution.parameters) };
  if (result.ok) {
    // Inatteignable : une durée manquante est toujours une violation de `validateForSave`.
    return { ok: true, value: normalized };
  }
  if (scope === "EDITED") {
    return result;
  }
  const missing = new Set(resolution.missingPhaseIds);
  const others = result.violations.filter((violation) => !isIncompletenessViolation(violation, missing));
  return others.length > 0 ? { ok: false, violations: others } : { ok: true, value: normalized };
}

/** Résultat de l'allocation des phases d'une mise à jour (`allocatePhaseIdentities`). */
export type PhaseAllocation = {
  /** Mouvement à la nouvelle structure, compteur avancé. */
  readonly movement: Movement;
  /** Paramètres résolus dont les identités de phases sont celles du Mouvement. */
  readonly parameters: ExecutionParameters;
};

/**
 * PRE-7 (A1.2, MFN-02, MFN/AC30 : « un compteur monotone porté par le
 * mouvement attribue les identifiants ») — allocation des identités de phases
 * d'une mise à jour. Une phase dont l'identité figure déjà dans la structure du
 * Mouvement la garde (déplacement, renommage, durée) ; toute autre phase reçoit
 * la valeur courante du compteur, qui avance d'autant. Garantie : une identité
 * absente de la structure PERSISTÉE n'est jamais reprise (une phase retirée et
 * enregistrée, puis réintroduite par un max + 1 du Brouillon, reçoit le
 * compteur). Limite : une identité encore présente dans la structure persistée
 * est conservée telle quelle ; si le Brouillon retire une phase sans
 * enregistrer puis en ajoute une qui recalcule la même identité par max + 1
 * (structure [1, 2, 3], 3 retirée puis rajoutée dans la même Feuille), elle est
 * gardée comme la phase 3 d'origine. Fermer ce cas suppose que la Feuille
 * reçoive le compteur du Mouvement (`openSheetDraft(…, { nextPhaseId })`,
 * câblage A2.1). PRE-7 (D-446, R-2) : même allocation pour une série variable,
 * dont le motif est commun à toutes les lignes.
 *
 * L'ordre et les libellés sont ceux des paramètres reçus ; les durées sont
 * reportées sur l'identité allouée. Aucune validation : le sérialiseur et la
 * résolution appliquent l'invariant.
 */
export function allocatePhaseIdentities(movement: Movement, parameters: ExecutionParameters): PhaseAllocation {
  const { series } = parameters;
  const present = new Set(movement.phases.map((phase) => phase.id));
  const kept = new Set<number>();
  let counter = movement.nextPhaseId;
  const workPhases: WorkPhase[] = series.workPhases.map((phase) => {
    let id: number;
    if (present.has(phase.id) && !kept.has(phase.id)) {
      id = phase.id;
    } else {
      id = counter;
      counter += 1;
    }
    kept.add(id);
    return { id, label: phase.label, durationSeconds: phase.durationSeconds };
  });
  const next = withPhaseStructure(
    movement,
    workPhases.map((phase) => ({ id: phase.id, label: phase.label })),
    counter,
  );
  return { movement: next, parameters: { ...parameters, series: { ...series, workPhases } } };
}

/**
 * Clé canonique d'un nom de Mouvement : espaces réduits, casse et accents
 * neutralisés — même normalisation que les clés canoniques des référentiels.
 * PRE-7 (R-3, R-5, D-445 C01, v7 l.35) : clé d'UNICITÉ du nom principal
 * (index UNIQUE `normalized_name`, `findMovementNameConflict`), qui remplace
 * l'ancienne règle MFN-05 « aucune contrainte d'unicité ». La proximité de
 * recherche est un mécanisme distinct (`movementSuggestion.ts`, R02).
 */
export function normalizeMovementName(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * PRE-7 (R-5, D-445 C01 ; v7 l.35 et l.67, MFN-06 ch10 l.363) — contrôle d'unicité PENDANT LA
 * SAISIE : premier mouvement de `movements` dont la clé canonique est celle de `name`, hors
 * `excludedId` (« le contrôle d'unicité exclut l'identité en cours d'édition ») ; `null` sans
 * conflit ou pour un nom vide. Une création distincte (nouveau mouvement, variante) passe
 * `excludedId = null`. L'enregistrement reste garanti par le repository
 * (`DuplicateMovementNameError`, écriture concurrente comprise).
 */
export function findMovementNameConflict<T extends { readonly id: string; readonly name: string }>(
  name: string,
  movements: readonly T[],
  excludedId: string | null,
): T | null {
  const key = normalizeMovementName(name);
  if (key.length === 0) {
    return null;
  }
  return movements.find((movement) => movement.id !== excludedId && normalizeMovementName(movement.name) === key) ?? null;
}

/**
 * PRE-7 (A2.2, MFN-02, MFN-06 « Même geste, autres paramètres » : « reprendre son contenu ;
 * saisir les paramètres du nouvel exercice ») — paramètres initiaux d'une création sur un geste
 * repris : ceux du brouillon vide `base`, et, si le geste a des phases, sa STRUCTURE (identités et
 * libellés) portée par une série identique en mode Durée avec des durées à renseigner (0, Cible
 * `UNSET`) : aucune valeur n'est inventée, et une reprise inchangée n'est pas une modification de la
 * structure du geste. Fonction pure. PRE-7 (D-446) : le mode Durée n'est plus le seul éligible aux
 * phases (Répétitions et À l'échec le sont aussi) ; il reste le mode initial de la reprise,
 * comportement inchangé, l'utilisateur pouvant ensuite choisir Répétitions ou À l'échec.
 * [PRE-9 A.2b, 31/10/2026 — décision de Hermann du 30/10 : « si elles sont renseignées elles sont
 * reprises par défaut […], si elles n'existent pas elles sont à renseigner dans la séance ». Une
 * phase dont le Mouvement porte une durée la reçoit ; les autres restent à renseigner (0). Valeurs
 * COPIÉES : une modification ultérieure du Mouvement ne les change pas (Hermann, 31/10 : « Inchangés »).]
 * [Remplacé en partie le 31/10/2026, recette iPhone n° 2, constat e : sauf une durée restée VIDE, qui
 * reçoit une valeur par défaut ajoutée ensuite au Mouvement (« Paramètre à vérifier »).]
 */
export function repriseExecutionParameters(movement: Movement, base: ExecutionParametersInput): ExecutionParametersInput {
  if (movement.phases.length === 0 || base.series.kind !== "UNIFORM") {
    return base;
  }
  return {
    ...base,
    mode: "DURATION",
    series: {
      ...base.series,
      target: unsetTarget(),
      // PRE-9 A.2b (Hermann, 30/10/2026) : durée par défaut du Mouvement reprise par identité de
      // phase si elle est renseignée ; sinon 0, à renseigner dans la Séance.
      workPhases: movement.phases.map((phase) => ({
        id: phase.id,
        label: phase.label,
        durationSeconds: movementPhaseDefaultDuration(phase) ?? 0,
      })),
    },
  };
}

/**
 * PRE-7 (R-6, D-445 C09, v7 §4 l.59, MFN-09 l.418 ; ch07 l.936 annoté par PHC-20261026) — paramètres
 * transférés lors d'un CHANGEMENT de mouvement ou de niveau, vers la structure de phases
 * `targetPhases` du mouvement choisi. Transfert PAR RANG, jamais par égalité d'identifiants entre
 * deux mouvements (leurs identités de phase sont indépendantes) :
 * - sans → sans : paramètres repris, cible comprise ;
 * - sans → phases : phases du mouvement choisi, durées vides (0, à compléter ; aucune durée
 *   inventée depuis la cible, PHC) ;
 * - phases → sans : phases retirées, cible de série conservée, jamais remplacée par la somme (PHC) ;
 * - phases → phases : durée du rang i reprise sur la phase de rang i, surplus source abandonné,
 *   surplus cible vide (à compléter).
 * Mode, séries (régime, nombre, cibles, pauses, charges), côtés, cadence, Compte à rebours et Fin
 * sont conservés tels quels : D-446 rend les phases compatibles avec tous les formats (Q9), aucune
 * autre contrainte ne s'applique. Les durées vides laissent l'exercice incomplet, signalé et bloqué
 * par la validation existante (C05, `hasMissingPhaseDuration`). Fonction pure.
 * [31/10/2026, PRE-9 A.2b — réponse de Hermann : « les durées par défaut de toutes les phases sont
 * reprises ». Lecture appliquée : toute phase du mouvement choisi qui porte une durée par défaut la
 * reçoit (elle remplace la durée locale du même rang) ; une phase sans durée par défaut suit la règle
 * ci-dessus (durée locale du même rang, sinon vide). Remplace, pour ces phases, « durée du rang i
 * reprise » et « sans → phases, durées vides ».]
 */
export function transferParametersByRank(
  parameters: ExecutionParametersInput,
  targetPhases: readonly MovementPhase[],
): ExecutionParametersInput {
  const source = parameters.series.workPhases;
  const workPhases: WorkPhase[] = targetPhases.map((phase, rank) => ({
    id: phase.id,
    label: phase.label,
    durationSeconds: movementPhaseDefaultDuration(phase) ?? source[rank]?.durationSeconds ?? 0,
  }));
  return { ...parameters, series: { ...parameters.series, workPhases } };
}
