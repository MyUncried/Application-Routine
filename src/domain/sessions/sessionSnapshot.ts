/**
 * PRE-9 (story D.2, SU-07, ch09 l.593-598, ARB-03) — instantané de Séance : copie profonde gelée,
 * versionnée, de tout ce dont l'exécution aura besoin, indépendante des modifications ultérieures
 * de la Séance et des Mouvements (FMT-06 : modifier la Séance ne modifie pas rétroactivement une
 * exécution).
 *
 * Contenu : identité, nom et origine de la Séance ; Compte à rebours initial et Fin ; structure
 * complète avec ses identifiants stables (Exercices, Circuits, Cycles, Points d'arrêt) ; pour
 * chaque Exercice, l'instantané d'Exercice existant (`createExerciseSnapshot` v3 : contenu du
 * Mouvement résolu — nom, Catégorie, Zones, médias, phases —, paramètres, récupération) ; **par
 * Exercice formaté** (où qu'il soit, Circuit compris) : Format, réglages effectifs et version de
 * règle. Correction C.1 du 30/10 (D-02) : un Circuit de l'instantané ne porte que son identité, son
 * organisation, son compte et ses Exercices — jamais de Format.
 *
 * Aucune phrase, aucun total, aucun plan développé n'y est stocké : le plan se développe depuis
 * l'instantané (`expandStructure`, D.1), dont les Exercices en sont directement lisibles. La
 * sérialisation et la persistance sont reportées à PRE-10, premier consommateur (architecture
 * §6) ; aucun moteur.
 *
 * Fonction pure, sans React ni SQLite. Entrée invalide (lève `ExerciseSnapshotDataError`) : un
 * Exercice sans filiation ou incomplet, comme pour l'instantané d'Exercice (MFN-08) — la validité
 * de configuration se contrôle avant (D.4).
 */

import type { DistanceUnitSystem } from "@/domain/activities/distance";
import { createExerciseSnapshot, type ExerciseSnapshot } from "@/domain/activities/exerciseSnapshot";
import { cloneExecutionParameters, type ExecutionParameters } from "@/domain/activities/ExecutionParameters";

import type { Activity, ActivityType } from "./Session";
import type { StructuredSession } from "./SessionRepository";
import { cloneElementFormat, FORMAT_RULES_VERSION, type ElementFormat, type SessionOrigin } from "./formats";
import { composedViolations, type ComposedStructure } from "./formatObject";
import { formatToLegacy, legacyConversionBlocks, legacyToFormatStructure } from "./formatObjectConversion";
import { normalizedGuidance, type SessionGuidance } from "./sessionGuidance";
import { mapStructure, type SessionStructure, type StructureCircuit, type StructureElement, type StructureNestedFormat } from "./structure";
import { circuitAsNestedFormat } from "./nestedFormats";

/**
 * Version de l'instantané dans la structure actuelle (`createSessionSnapshot`, lu par les écrans d'avant et de fin de séance et par
 * l'Agenda). Lot « Format objet », étape 1 (02/12/2026) : la version 2 (structure en Formats conteneurs, `SessionSnapshotV2`) est
 * définie et relue (`upgradeSnapshot`, `readSessionSnapshot`). [« L'écriture reste en version 1 tant que le moteur ne lit pas les
 * Formats (étape 3 du lot) » — remplacé le 02/12/2026 (étape 3) : l'instantané d'une exécution est écrit en version 2
 * (`createExecutionSnapshot`), que le moteur compile directement ; un instantané v1 déjà enregistré garde l'ancien chemin (Q6).]
 */
export const SESSION_SNAPSHOT_VERSION = 1 as const;

/** Lot « Format objet » : version de l'instantané dont la structure est en Formats conteneurs (D-618). */
export const SESSION_SNAPSHOT_FORMAT_VERSION = 2 as const;

/** Format figé d'un élément : clé, réglages effectifs et version des règles appliquées. */
export type SnapshotFormat = ElementFormat & { readonly ruleVersion: number };

/** Exercice de l'instantané : lisible par le développement du plan (`PlanExercise`). */
export type SessionSnapshotExercise = {
  readonly id: string;
  readonly type: ActivityType;
  readonly executionParameters: ExecutionParameters;
  readonly postActivityRecoverySeconds: number | null;
  readonly format: SnapshotFormat | null;
  /** Instantané d'Exercice (contenu du Mouvement résolu) ; `null` pour une ancienne Récupération autonome. */
  readonly exercise: ExerciseSnapshot | null;
};

export type SessionSnapshot = {
  readonly snapshotVersion: typeof SESSION_SNAPSHOT_VERSION;
  readonly sessionId: string;
  readonly name: string;
  readonly origin: SessionOrigin | null;
  readonly initialCountdownSeconds: number;
  readonly finalPhaseSeconds: number;
  /** Fin de PRE-10 (spec `spec-guidage-reglages` §3.2) : guidage propre à la Séance ; absent = comme le Profil. Champ facultatif : les instantanés antérieurs restent lisibles (version inchangée). */
  readonly guidance?: SessionGuidance;
  /**
   * Lot 1 Distance / GPS : « Unités de distance » du Profil figées au lancement (D-657), pour présenter un résultat mesuré dans l'unité la
   * plus lisible du système (lot final). Champ facultatif, version inchangée : un instantané antérieur reste lisible.
   */
  readonly distanceUnitSystem?: DistanceUnitSystem;
  readonly structure: SessionStructure<SessionSnapshotExercise>;
};

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value as object)) {
      deepFreeze((value as Record<string, unknown>)[key]);
    }
  }
  return value;
}

function snapshotFormat(format: ElementFormat | null | undefined): SnapshotFormat | null {
  return format === undefined || format === null ? null : { ...cloneElementFormat(format), ruleVersion: FORMAT_RULES_VERSION };
}

function snapshotExercise(activity: Activity): SessionSnapshotExercise {
  return {
    id: activity.id,
    type: activity.type,
    executionParameters: cloneExecutionParameters(activity.executionParameters),
    postActivityRecoverySeconds: activity.postActivityRecoverySeconds ?? null,
    format: snapshotFormat(activity.format),
    exercise:
      activity.type === "RECOVERY"
        ? null
        : createExerciseSnapshot({
            sourceMovementId: activity.sourceMovementId ?? "",
            name: activity.name,
            categoryId: activity.categoryId ?? null,
            bodyZoneIds: activity.bodyZoneIds,
            executionParameters: activity.executionParameters,
            recoverySeconds: activity.postActivityRecoverySeconds ?? 0,
            media: activity.media ?? [],
          }),
  };
}

/** Instantané gelé d'une Séance relue dans sa structure générale (voir l'en-tête). */
export function createSessionSnapshot(session: StructuredSession, distanceUnitSystem?: DistanceUnitSystem | null): SessionSnapshot {
  const mapped = mapStructure(session.structure, snapshotExercise);
  // Champs du Circuit recopiés un à un. Réalignement du 02/11/2026 : le Format d'origine d'un Circuit
  // porteur entre dans l'instantané avec sa version de règle (ch09 « Instantané »).
  const circuitOf = (circuit: StructureCircuit<SessionSnapshotExercise>): StructureCircuit<SessionSnapshotExercise> => {
    const format = snapshotFormat(circuit.format);
    return {
      id: circuit.id,
      repeatCount: circuit.repeatCount,
      nature: circuit.nature,
      ...(format !== null ? { format } : {}),
      // Recette iPhone n° 3 du 03/11/2026 : modèle d'origine (nom affiché), sans effet sur l'exécution.
      ...((circuit.originModel ?? null) !== null ? { originModel: circuit.originModel } : {}),
      // D-638 (Hermann, 03/12/2026, « Valeur propre au Circuit ») : repos entre les tours propre au Circuit, joué entre deux passes par
      // le moteur (Q8, `composedExpansion`) une fois l'instantané relevé en v2 ; ignoré par le chemin v1 (inchangé).
      ...(circuit.recoverySeconds !== undefined && circuit.recoverySeconds !== null ? { recoverySeconds: circuit.recoverySeconds } : {}),
      // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : Récupération entre les blocs du format, jouée
      // une fois après le bloc entier par le moteur (v1 et v2).
      ...(typeof circuit.blockRecoverySeconds === "number" ? { blockRecoverySeconds: circuit.blockRecoverySeconds } : {}),
      // MAJ 04/11/2026 §6 quinquies : nom du Circuit figé avec la Séance.
      ...((circuit.name ?? null) !== null ? { name: circuit.name } : {}),
      exercises: circuit.exercises,
      // D-631 (étape 4) : Formats posés dans le Circuit (cartes complètes, mêmes champs recopiés).
      ...(circuit.formats !== undefined && circuit.formats.length > 0
        ? { formats: circuit.formats.map((nested: StructureNestedFormat<SessionSnapshotExercise>) => circuitAsNestedFormat(circuitOf(nested))) }
        : {}),
    };
  };
  const elements = mapped.elements.map((element): StructureElement<SessionSnapshotExercise> => {
    switch (element.kind) {
      case "EXERCISE":
        return element;
      case "CIRCUIT":
        return { kind: "CIRCUIT", circuit: circuitOf(element.circuit) };
      case "CYCLE":
        return {
          kind: "CYCLE",
          cycle: {
            ...element.cycle,
            members: element.cycle.members.map((member) => (member.kind === "CIRCUIT" ? { kind: "CIRCUIT", circuit: circuitOf(member.circuit) } : member)),
          },
        };
      default: {
        const unreachable: never = element;
        return unreachable;
      }
    }
  });
  return deepFreeze({
    snapshotVersion: SESSION_SNAPSHOT_VERSION,
    sessionId: session.id,
    name: session.name,
    origin: session.origin ?? null,
    initialCountdownSeconds: session.initialCountdownSeconds,
    finalPhaseSeconds: session.finalPhaseSeconds,
    ...(normalizedGuidance(session.guidance) !== undefined ? { guidance: normalizedGuidance(session.guidance)! } : {}),
    ...(distanceUnitSystem != null ? { distanceUnitSystem } : {}),
    structure: { elements, stopPoints: mapped.stopPoints.map((point) => ({ ...point })) },
  });
}

// ---------------------------------------------------------------------------
// Lot « Format objet » (D-618 à D-624) — instantané v2 et lecture des instantanés v1
// ---------------------------------------------------------------------------

/** Instantané v2 : même contenu, structure en Formats conteneurs (`formatObject.ts`). */
export type SessionSnapshotV2 = Omit<SessionSnapshot, "snapshotVersion" | "structure"> & {
  readonly snapshotVersion: typeof SESSION_SNAPSHOT_FORMAT_VERSION;
  readonly structure: ComposedStructure<SessionSnapshotExercise>;
};

/** Instantané relu, quelle que soit sa version. */
export type AnySessionSnapshot = SessionSnapshot | SessionSnapshotV2;

export function isSessionSnapshotV2(snapshot: AnySessionSnapshot): snapshot is SessionSnapshotV2 {
  return snapshot.snapshotVersion === SESSION_SNAPSHOT_FORMAT_VERSION;
}

/**
 * Adaptateur de lecture (plan « Historique ») : un instantané v1 est converti en mémoire en v2 par les règles de la migration
 * (`legacyToFormatStructure`) ; `snapshot_json` n'est jamais réécrit. Un instantané v2 est rendu tel quel. Fonction pure.
 *
 * Étape 2 (D-626, 02/12/2026) : la conversion n'est plus un inverse exact pour le For time « À la suite » (séries totalisées) et
 * l'AMRAP d'un bloc avec repos par défaut. Q6 : la reprise d'une exécution ne passe **jamais** par cet adaptateur — elle relit son
 * instantané v1 tel quel (`readSessionSnapshot`), avec la sémantique d'origine ; l'adaptateur sert à la lecture dans le modèle cible.
 */
export function upgradeSnapshot(snapshot: AnySessionSnapshot): SessionSnapshotV2 {
  if (isSessionSnapshotV2(snapshot)) return snapshot;
  const { snapshotVersion: _version, structure, ...rest } = snapshot;
  return { ...rest, snapshotVersion: SESSION_SNAPSHOT_FORMAT_VERSION, structure: legacyToFormatStructure(structure) };
}

/**
 * Lot « Format objet », étape 3 (02/12/2026) — instantané écrit au lancement d'une exécution : version 2 (structure à Formats, jouée
 * par le moteur, D-618 à D-626). Exception conservatrice : une séance que la migration 046 n'a pas convertie
 * (`legacyConversionBlocks`, séance laissée dans l'ancienne forme et listée pour arbitrage) ou dont la forme convertie enfreint une
 * règle du Format conteneur reste écrite en version 1 et jouée comme avant.
 */
export function createExecutionSnapshot(session: StructuredSession, distanceUnitSystem?: DistanceUnitSystem | null): AnySessionSnapshot {
  const v1 = createSessionSnapshot(session, distanceUnitSystem);
  if (legacyConversionBlocks(v1.structure).length > 0) return v1;
  const v2 = upgradeSnapshot(v1);
  if (composedViolations(v2.structure).length > 0) return v1;
  return deepFreeze(v2);
}

/**
 * Instantané d'exécution relu pour la compilation du plan (reprise) : rendu tel qu'il a été écrit, v1 ou v2 (Q6, D-625 (7) : une
 * séance en cours continue sur son instantané ; un v1 n'est jamais converti).
 */
export function parseExecutionSnapshot(raw: unknown): AnySessionSnapshot {
  return raw as AnySessionSnapshot;
}

/** Instantané v2 abaissé dans la structure actuelle ; `null` si un Format n'a pas d'équivalent (étape moteur). */
export function downgradeSnapshot(snapshot: SessionSnapshotV2): SessionSnapshot | null {
  const lowered = formatToLegacy(snapshot.structure);
  if (lowered.status !== "LOWERED") return null;
  const { snapshotVersion: _version, structure: _structure, ...rest } = snapshot;
  return { ...rest, snapshotVersion: SESSION_SNAPSHOT_VERSION, structure: lowered.structure };
}

/**
 * Lecture d'un `snapshot_json` déjà décodé par les lecteurs actuels (reprise d'exécution, Agenda) : v1 rendu tel quel (aucun
 * changement, jamais converti : Q6, D-625 (7) — une séance en cours continue sur son instantané, sans la transformation avec
 * perte du For time « À la suite »), v2 abaissé dans la structure que le moteur et l'Agenda lisent encore. Lève une erreur pour un instantané v2 sans
 * équivalent (Q6 : l'exécution n'est alors pas reprise).
 */
export function readSessionSnapshot(raw: unknown): SessionSnapshot {
  const snapshot = raw as AnySessionSnapshot;
  if (!isSessionSnapshotV2(snapshot)) return snapshot;
  const lowered = downgradeSnapshot(snapshot);
  if (lowered === null) throw new Error("Instantané de séance v2 illisible par le moteur actuel (Format sans équivalent).");
  return lowered;
}
