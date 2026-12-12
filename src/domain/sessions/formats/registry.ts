/**
 * PRE-9 (C.1, réalignement du 02/11/2026) — registre déclaratif des Formats.
 *
 * Référence active : `docs/KODJO-Formats-entrainement-2026-11-02.md` (§1, §2, §6, §10 à §14), FMT-01
 * à FMT-04 du chapitre 10. Elle remplace la correction du 30/10 (« le Circuit ne porte aucun
 * Format », D-02) dans les cas de son tableau de portage.
 *
 * - **Quatre Formats spécialisés** : AMRAP, EMOM, For time, Death by. Tabata et les cinq départs
 *   rapides (30/30, Renforcement, Superset, Progression, À l'échec) sont des **préconfigurations
 *   standards modifiables** : ils ne créent aucune identité de Format (§9, FMT-02, FMT-10).
 * - **Porteur** (§1) : l'Exercice autonome, ou le Circuit qui porte le temps commun ou coordonne la
 *   fin du défi (« Format d'origine », hérité du questionnaire, non modifiable ; nature fixée). Les
 *   membres d'un Circuit porteur gardent leurs paramètres d'Exercice et les réglages de membre du
 *   Format (Passage, Incrément, Intervalle local du Death by alterné, §14).
 * - **Exercice formaté autonome dans un Circuit standard** (§6.1, A5) : matrice `inStandardCircuit`.
 *
 * Stockage (classe D) : les réglages de chaque rôle sont des valeurs numériques (`FormatSettings`).
 * Un membre d'un Circuit porteur enregistre la clé du Format de son Circuit et ses seuls réglages de
 * membre ; son rôle se lit de son contexte (`exerciseFormatRole`). Les clés Tabata et 30/30 écrites
 * avant le 02/11 (`LEGACY_PRECONFIGURATION_FORMAT_KEYS`) se relisent comme des Exercices standards :
 * leurs valeurs vivent déjà dans les paramètres d'exécution.
 *
 * Fonctions pures, sans React ni SQLite.
 */

import type { CircuitNature } from "../circuit";

/**
 * PRE-9 (D.2) : version des règles de Format du registre, figée par élément formaté dans
 * l'instantané de Séance (ch09 l.593-598) ; incrémentée à tout changement de règle d'un Format.
 * 2 : référence du 02/11/2026 (quatre Formats, portage par le Circuit).
 * 3 : décisions du 04/11/2026 (Rôle dans le circuit, buy-in / buy-out multiples, Durée et À l'échec admis selon le Rôle).
 */
export const FORMAT_RULES_VERSION = 3;

/** Formats spécialisés (FMT-01, référence du 02/11/2026). */
export const ELEMENT_FORMAT_KEYS = ["EMOM", "AMRAP", "FOR_TIME", "DEATH_BY"] as const;

export type ElementFormatKey = (typeof ELEMENT_FORMAT_KEYS)[number];

/** Clés écrites avant le 02/11 pour Tabata et 30/30, désormais préconfigurations : relues libres. */
export const LEGACY_PRECONFIGURATION_FORMAT_KEYS = ["TABATA", "INTERVALS_30_30"] as const;

/** Toutes les clés admises par le stockage (migration 017, inchangée). */
export const STORABLE_FORMAT_KEYS = ["TABATA", "INTERVALS_30_30", "EMOM", "AMRAP", "FOR_TIME", "DEATH_BY"] as const;

/**
 * Départs rapides (§9.2) : préconfigurations standards librement modifiables. D-608 (D-573 de la branche de documentation, point 3,
 * Hermann, 26/11/2026 ; Formats § 9.10) : HIIT, préconfiguration sur le modèle du 30/30.
 */
export const QUICK_START_KEYS = ["INTERVALS_30_30", "HIIT", "STRENGTH", "SUPERSET", "PROGRESSION", "UNTIL_FAILURE"] as const;

export type QuickStartKey = (typeof QUICK_START_KEYS)[number];

/** Préconfigurations standards de la fenêtre Formats : Tabata et les cinq départs rapides. */
export const PRECONFIGURATION_KEYS = ["TABATA", ...QUICK_START_KEYS] as const;

export type PreconfigurationKey = (typeof PRECONFIGURATION_KEYS)[number];

/**
 * Origine de création d'une Séance (FMT-02) : modèle de la fenêtre Formats. Les valeurs
 * `EXERCISE_CARD`, `SESSION_CARD` (cartes retirées le 02/11) et `CORE_MOBILITY` (D-25) restent
 * lisibles pour les Séances déjà enregistrées. Absente (`null`) hors de la fenêtre Formats.
 */
export const SESSION_ORIGINS = [
  "EXERCISE_CARD",
  "SESSION_CARD",
  "TABATA",
  "INTERVALS_30_30",
  "EMOM",
  "AMRAP",
  "FOR_TIME",
  "DEATH_BY",
  "STRENGTH",
  "CORE_MOBILITY",
  "SUPERSET",
  "PROGRESSION",
  "UNTIL_FAILURE",
  // D-608 (HIIT) : origine admise par le stockage depuis la migration 041.
  "HIIT",
] as const;

export type SessionOrigin = (typeof SESSION_ORIGINS)[number];

/**
 * Unité d'un réglage. `FLAG` : 1 = vrai (ancien Passage « Une fois »). `ROLE` : Rôle dans le circuit (1 = Buy-in,
 * 2 = Buy-out ; absent = Tour). `TARGET` : dans l'unité de l'objectif de l'Exercice (répétitions ou secondes).
 */
export type FormatParameterUnit = "SECONDS" | "REPETITIONS" | "FLAG" | "ROLE" | "TARGET";

export type FormatParameter = {
  readonly id: string;
  readonly unit: FormatParameterUnit;
  /** Borne de saisie (entier ≥ `min`) ; les valeurs calculées peuvent la dépasser (§14.1). */
  readonly min?: number;
  /** Recette iPhone du 09/12/2026 (Death by, incrément signé) : toute valeur entière sauf 0. */
  readonly nonZero?: true;
  /** Valeur initiale (questionnaire ou entrée dans le rôle). Absente : facultatif ou à renseigner. */
  readonly initial?: number;
  /** Réglage facultatif (absence = « Aucune », « Sans limite », « À chaque tour »). */
  readonly optional?: true;
  /**
   * D-607 (D-572 point 6, Hermann, 25/11/2026) : liste d'entiers (une valeur par série ou par tour), chacun au-dessus de `min`
   * (`emomIntervals.ts`). Absent : un seul entier.
   */
  readonly list?: true;
  readonly sources: readonly string[];
};

/** Rôle d'un porteur de réglages de Format. */
export type FormatRole =
  | { readonly kind: "EXERCISE" }
  | { readonly kind: "CIRCUIT"; readonly nature: CircuitNature }
  | { readonly kind: "MEMBER"; readonly nature: CircuitNature };

/** Exercice formaté autonome dans un Circuit standard (§6.1). */
export type StandardCircuitRule =
  | { readonly status: "ADMITTED"; readonly adaptsSeriesCount?: true; readonly sources: readonly string[] }
  | { readonly status: "REFUSED"; readonly sources: readonly string[] };

export type FormatDescriptor = {
  readonly key: ElementFormatKey;
  /** Réglages de l'Exercice autonome qui porte le Format (§14, « champs propres au format »). */
  readonly exercise: readonly FormatParameter[];
  /** Circuit porteur : natures admises (fixées) et réglages portés par le Circuit (§1, §14). */
  readonly circuit: { readonly natures: readonly CircuitNature[]; readonly parameters: readonly FormatParameter[] };
  /** Réglages de membre d'un Circuit porteur, par nature (§6 point 5, §14). */
  readonly member: Readonly<Partial<Record<CircuitNature, readonly FormatParameter[]>>>;
  /** Compte du Circuit porteur : ouvert (« jusqu'à l'échec ») ou fini (tours, blocs). */
  readonly openRounds: boolean;
  readonly inStandardCircuit: Readonly<Record<CircuitNature, StandardCircuitRule>>;
};

const MINUTE = 60;
/**
 * Mise à jour consolidée du 04/11/2026 (§6 bis 2 ; référence Formats §3, §6) : « Rôle dans le circuit » (Buy-in /
 * Tour / Buy-out) remplace « Passage » (Une fois / À chaque tour). Donnée explicite : la position en découle.
 * `passageOnce` (écrit avant le 04/11) reste lisible : relu Buy-in en tête, Buy-out ailleurs (`circuitRoleOf`).
 */
const ROLE: FormatParameter = { id: "circuitRole", unit: "ROLE", min: 1, optional: true, sources: ["§3", "§6", "MAJ 04/11 §6 bis 2"] };
const LEGACY_PASSAGE: FormatParameter = { id: "passageOnce", unit: "FLAG", min: 0, optional: true, sources: ["§2", "§3", "§11"] };
/**
 * For time — Hermann, 11/12/2026 (« Oui » : séries Identiques conservées à la réouverture d'un mouvement en tour) : choix Identiques du
 * mouvement en tour, 1 = Identiques. Les séries restent enregistrées tour par tour (FT-5), dernière série sans pause (D-681).
 */
const IDENTICAL_SERIES: FormatParameter = { id: "identicalSeries", unit: "FLAG", min: 1, optional: true, sources: ["D-681"] };
/**
 * Incrément par tour : dans l'unité de l'objectif (« + 2 rép. », « + 5 s »), mise à jour du 04/11/2026 §6 bis 2. Complément du 5 novembre 2026 (Hermann), §8 :
 * incrément signé (échelle descendante « − 1 rép. », « − 5 s ») ; objectif calculé borné à 1 (`amrapRoundTarget`). [≥ 0 — remplacé.]
 */
/*
 * Recette iPhone du 26/11/2026 (après-midi), réponse de Hermann (D-607) : « fond rouge lorsque la donnée n'est pas renseignée, +0 rép.
 * lorsqu'elle a été renseignée ». L'incrément jamais saisi reste ABSENT des réglages (un 0 saisi reste 0) : réglage facultatif, sans
 * valeur initiale ; absent, aucun incrément n'est appliqué à l'exécution (comme 0) et la séance reste lançable ; la modale
 * « Paramètres d'exécution » l'affiche « — » sur fond rouge quand il est requis. [`initial: 0`, non facultatif — remplacé.]
 * [« la séance reste lançable » — remplacé le 26/11/2026 (complément, réponse de Hermann : « soit il est égal à 0 et c'est voulu, soit il
 * manque et les paramètres doivent être renseignés, l'utilisateur ne peut pas valider ») : l'AMRAP est toujours à volume croissant
 * (interrupteur « Volume croissant » retiré) ; requis et absent (exercice de la boucle, pas À l'échec), l'exercice est « Paramètres à
 * compléter » et la séance n'est pas lançable (`amrapIncrementMissing`, `configurationValidity`). Buy-in et À l'échec : non requis.
 * Le réglage reste « facultatif » au sens du registre (absent sans erreur pour le buy-in et À l'échec).]
 */
const AMRAP_INCREMENT: FormatParameter = { id: "incrementPerRound", unit: "TARGET", optional: true, sources: ["§2", "§14.1", "MAJ 04/11 §6 bis 2", "complément du 05/11 §8"] };
/** Complément du 5 novembre 2026 (Hermann), §13 : incrément ≥ + 1 dans l'unité de l'Exercice (Répétitions ou Durée). [Répétitions seulement — remplacé.] */
// Recette iPhone du 09/12/2026 (Hermann, autres remarques b, arbitrage A) : incrément signé (« ± »), la cible ne descend pas sous 1. [min 1 — remplacé.]
const DEATH_BY_INCREMENT: FormatParameter = { id: "incrementPerRound", unit: "TARGET", nonZero: true, initial: 1, sources: ["§12", "§14.1", "complément du 05/11 §13"] };
const INTERVAL: FormatParameter = { id: "intervalSeconds", unit: "SECONDS", min: 1, initial: MINUTE, sources: ["§10", "§12", "§14"] };
/** D-607 (D-572 point 6, Hermann, 25/11/2026 ; Formats § 9.9) : EMOM — intervalle de chaque série (ou tour), liste facultative. */
const EMOM_SERIES_INTERVALS: FormatParameter = { id: "intervalsSeconds", unit: "SECONDS", min: 1, optional: true, list: true, sources: ["§ 9.9", "D-572"] };

export const FORMAT_REGISTRY: Readonly<Record<ElementFormatKey, FormatDescriptor>> = {
  AMRAP: {
    key: "AMRAP",
    exercise: [
      // Durée de l'exercice : 12 min par défaut (§2, ch07 « Défauts validés »).
      { id: "durationSeconds", unit: "SECONDS", min: 1, initial: 12 * MINUTE, sources: ["§2", "FMT-26"] },
      AMRAP_INCREMENT,
    ],
    circuit: {
      natures: ["TOURS"],
      parameters: [
        // Durée de chaque bloc ; le nombre de blocs est le compte du Circuit (§2, §2.1).
        { id: "blockSeconds", unit: "SECONDS", min: 1, initial: 12 * MINUTE, sources: ["§2", "§2.1"] },
        { id: "restBetweenBlocksSeconds", unit: "SECONDS", min: 0, initial: 2 * MINUTE, sources: ["§2", "§7.1"] },
      ],
    },
    member: { TOURS: [AMRAP_INCREMENT, ROLE, LEGACY_PASSAGE] },
    openRounds: false,
    inStandardCircuit: {
      TOURS: { status: "ADMITTED", sources: ["§6.1", "A5"] },
      SERIES: { status: "REFUSED", sources: ["§6.1", "A5"] },
    },
  },
  FOR_TIME: {
    key: "FOR_TIME",
    // « Durée maximum du For time » : temps limite facultatif, « Aucune » par défaut (§11).
    exercise: [{ id: "timeCapSeconds", unit: "SECONDS", min: 1, optional: true, sources: ["§11"] }],
    circuit: {
      // Décision de Hermann du 14/11/2026 (« C'est exactement ça, Buy In, tous les tours de A, tous les tours de B..., Buy out ») : « À la suite » = séries groupées (TOURS). [Nature fixée « alternées » — remplacé.]
      natures: ["SERIES", "TOURS"],
      parameters: [
        { id: "timeCapSeconds", unit: "SECONDS", min: 1, optional: true, sources: ["§11"] },
        { id: "restBetweenRoundsSeconds", unit: "SECONDS", min: 0, initial: 0, sources: ["§11"] },
      ],
    },
    member: { SERIES: [ROLE, LEGACY_PASSAGE, IDENTICAL_SERIES], TOURS: [ROLE, LEGACY_PASSAGE, IDENTICAL_SERIES] },
    openRounds: false,
    inStandardCircuit: {
      TOURS: { status: "ADMITTED", sources: ["§6.1", "A5"] },
      SERIES: { status: "REFUSED", sources: ["§6.1", "§11"] },
    },
  },
  EMOM: {
    key: "EMOM",
    // Intervalle, qui remplace la Pause ; le nombre de séries est celui des paramètres d'exécution (§10).
    // D-607 (D-572 point 6, Hermann, 25/11/2026) : intervalle propre à chaque série (`intervalsSeconds`, facultatif : absent = Intervalle).
    exercise: [INTERVAL, EMOM_SERIES_INTERVALS],
    // « Dans chaque intervalle » : Durée de chaque tour = intervalle, porté par le Circuit (§10) ; D-607 : intervalle propre à chaque
    // tour, partagé par les membres (`windowsSeconds`, facultatif : absent = Durée de chaque tour).
    circuit: { natures: ["TOURS"], parameters: [{ ...INTERVAL, id: "windowSeconds" }, { ...EMOM_SERIES_INTERVALS, id: "windowsSeconds" }] },
    member: { TOURS: [] },
    openRounds: false,
    inStandardCircuit: {
      TOURS: { status: "ADMITTED", sources: ["§6.1"] },
      // Admis ; compte de séries adapté au Circuit (§6.1, §10).
      SERIES: { status: "ADMITTED", adaptsSeriesCount: true, sources: ["§6.1", "§10"] },
    },
  },
  DEATH_BY: {
    key: "DEATH_BY",
    exercise: [INTERVAL, DEATH_BY_INCREMENT],
    circuit: {
      // Dans chaque intervalle : intervalle commun ; en alternance : aucune durée au Circuit (§12, A2).
      natures: ["TOURS", "SERIES"],
      parameters: [{ ...INTERVAL, id: "windowSeconds" }],
    },
    member: { TOURS: [DEATH_BY_INCREMENT], SERIES: [DEATH_BY_INCREMENT, INTERVAL] },
    openRounds: true,
    inStandardCircuit: {
      TOURS: { status: "ADMITTED", sources: ["§6.1", "décision complémentaire de Hermann"] },
      SERIES: { status: "REFUSED", sources: ["§6.1", "décision complémentaire de Hermann"] },
    },
  },
};

export function isElementFormatKey(value: unknown): value is ElementFormatKey {
  return typeof value === "string" && (ELEMENT_FORMAT_KEYS as readonly string[]).includes(value);
}

export function isLegacyPreconfigurationFormatKey(value: unknown): boolean {
  return typeof value === "string" && (LEGACY_PRECONFIGURATION_FORMAT_KEYS as readonly string[]).includes(value);
}

export function isSessionOrigin(value: unknown): value is SessionOrigin {
  return typeof value === "string" && (SESSION_ORIGINS as readonly string[]).includes(value);
}

export function formatDescriptorOf(key: ElementFormatKey): FormatDescriptor {
  return FORMAT_REGISTRY[key];
}

/** Réglages d'un rôle ; `null` : rôle impossible (nature non admise pour un Circuit porteur). */
export function formatParametersOf(key: ElementFormatKey, role: FormatRole): readonly FormatParameter[] | null {
  const descriptor = FORMAT_REGISTRY[key];
  switch (role.kind) {
    case "EXERCISE":
      return descriptor.exercise;
    case "CIRCUIT":
      return circuitFormatParametersOf(key, role.nature);
    case "MEMBER":
      return descriptor.member[role.nature] ?? null;
    default: {
      const unreachable: never = role;
      return unreachable;
    }
  }
}

/**
 * Réglages d'un Circuit porteur selon sa nature : en Death by alterné, l'intervalle appartient aux
 * membres, le Circuit n'en porte aucun (§1, §12, A2).
 */
export function circuitFormatParametersOf(key: ElementFormatKey, nature: CircuitNature): readonly FormatParameter[] | null {
  const descriptor = FORMAT_REGISTRY[key];
  if (!descriptor.circuit.natures.includes(nature)) return null;
  return key === "DEATH_BY" && nature === "SERIES" ? [] : descriptor.circuit.parameters;
}

/** Valeurs initiales d'un rôle (réglages non facultatifs dotés d'une valeur initiale). */
export function initialFormatSettings(key: ElementFormatKey, role: FormatRole): Readonly<Record<string, number>> {
  const parameters = formatParametersOf(key, role) ?? [];
  return Object.fromEntries(parameters.flatMap((parameter) => (parameter.initial === undefined ? [] : [[parameter.id, parameter.initial]])));
}

/** Exercice formaté autonome dans un Circuit standard (§6.1). */
export type CircuitCompatibility =
  | { readonly status: "ADMITTED"; readonly adaptsSeriesCount: boolean }
  | { readonly status: "REFUSED"; readonly cause: "ORGANISATION"; readonly sources: readonly string[] };

export function circuitCompatibility(key: ElementFormatKey, circuit: { readonly nature: CircuitNature }): CircuitCompatibility {
  const rule = FORMAT_REGISTRY[key].inStandardCircuit[circuit.nature];
  return rule.status === "ADMITTED"
    ? { status: "ADMITTED", adaptsSeriesCount: rule.adaptsSeriesCount === true }
    : { status: "REFUSED", cause: "ORGANISATION", sources: rule.sources };
}
