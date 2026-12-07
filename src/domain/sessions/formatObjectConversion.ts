/**
 * Lot « Format objet », étape 1 — passage de la structure actuelle (circuits porteurs, circuits « hybrides », exercices formatés
 * autonomes) au modèle cible (Format conteneur, `formatObject.ts`), et retour.
 *
 * ## `legacyToFormatStructure` — reconnaissance (plan « Migration 046 », réponses de Hermann Q1 à Q8 du 02/12/2026)
 *
 * Source de vérité côté domaine de la correspondance : l'adaptateur de lecture des instantanés v1 (`upgradeSnapshot`) l'applique ;
 * la migration 046 (étape 2) en recopiera une version figée. Règles, dans l'ordre, pour chaque circuit et chaque exercice, où qu'il
 * soit (Séance, Cycle, circuit) :
 *
 * 1. **Circuit porteur** (`circuit.format` de clé AMRAP, For time, EMOM ou Death by) → un Format au même emplacement, même
 *    identité, membres et réglages de membre (rôles, incréments, intervalles propres) inchangés, nom et modèle d'origine repris :
 *    - **AMRAP** : Durée = `blockSeconds`. N blocs (N > 1) → circuit groupé de N tours (identité du circuit porteur) contenant ce
 *      Format, buy-in gardé en rôle (joué au tour 1 par le moteur, D-626 (1), (2)), récupération du circuit =
 *      `restBetweenBlocksSeconds` (D-619, Q5). Un bloc avec un repos nul ou le repos par défaut de 120 s → Format seul, repos
 *      supprimé (D-626 (5) : jamais joué) ; un bloc avec un autre repos (jamais produit par l'application) → circuit d'un tour,
 *      repos gardé (choix conservateur, sans perte).
 *    - **For time alterné** (`SERIES`) : Format, tours = compte du circuit, repos entre les tours et plafond repris.
 *    - **For time « À la suite »** (`TOURS`, toutes les séries de A, puis de B) → **un seul Format For time à un tour** (D-626 (4)),
 *      identité du circuit porteur, mouvements dans l'ordre, buy-in et buy-out en rôles, chacun avec **le total de ses séries**
 *      (21-15-9 → 45, une seule série), plafond et repos du circuit portés par le Format. Perte assumée (D-626 (4)) : les
 *      « Suivant » par série disparaissent ; l'abaissement ne redonne plus la forme d'origine. **Non convertible**
 *      (`legacyConversionBlocks`, séance non migrée et listée pour arbitrage) : séries d'un mouvement de charges différentes,
 *      objectif non chiffré, total hors des bornes de saisie, ou repos entre les séries non nul (joué aujourd'hui entre deux
 *      séries ; sa disparition n'est pas couverte par D-626, À CLARIFIER). En mémoire, un tel circuit garde la forme sans perte
 *      de l'étape 1 (circuit groupé d'un tour de For time à un mouvement).
 *    - **EMOM « Dans chaque intervalle »** : `SHARED_INTERVAL`, intervalle de base = `windowSeconds`, intervalles par tour =
 *      `windowsSeconds`, tours = compte du circuit.
 *    - **Death by « Dans chaque intervalle »** (`TOURS`) : `SHARED_INTERVAL`, intervalle = `windowSeconds` ; **en alternance**
 *      (`SERIES`) : `IN_SEQUENCE` (Q3), intervalle de base = celui du premier membre, chaque membre gardant le sien.
 * 2. **Circuit alterné standard dont tous les membres sont des exercices EMOM** (ancien EMOM « En alternance », ou circuit composé
 *    à la main, Q2 et Q4) → Format EMOM `IN_SEQUENCE` au même emplacement (identité du circuit), tours = compte du circuit,
 *    intervalle de base = celui du premier membre ; chaque membre garde son intervalle propre et ses intervalles par série.
 * 3. **Exercice formaté autonome** (clé AMRAP, For time, EMOM, Death by) → Format à un mouvement au même emplacement, y compris
 *    dans un circuit standard (identité `<exercice>#format`) : ancien EMOM et Death by « À la suite » (circuit groupé d'exercices
 *    formatés) → circuit groupé de Formats à un mouvement (Q2). Les réglages propres à l'exercice autonome passent au conteneur
 *    (AMRAP : Durée ; For time : plafond ; EMOM, Death by : intervalle, recopié) ; les autres restent au membre.
 * 4. **Tabata, 30/30 et clés anciennes** : exercices libres, inchangés.
 *
 * Tout circuit du modèle cible reçoit `recoverySeconds` = Récupération de son dernier exercice (Q8), sauf le circuit issu d'un AMRAP
 * à blocs (repos entre blocs) ; la Récupération du dernier exercice reste inchangée.
 *
 * ## Limites (signalées, sans perte)
 *
 * - Un circuit alterné qui mêle exercices EMOM et autres exercices, ou qui contient un autre exercice formaté, reste un circuit
 *   alterné dont les exercices formatés deviennent des Formats à un mouvement : D-620 les refuse, la validation le signale
 *   (`FORMAT_IN_ALTERNATED_CIRCUIT`) — cas bloquant du plan, à reprendre par l'utilisateur.
 * - Un Point d'arrêt situé dans un ancien circuit porteur reste attaché à l'identité du Format (ou du circuit d'un AMRAP à blocs) :
 *   D-618 l'interdit, la validation le signale (`FORMAT_STOP_POINT_INSIDE`) ; aucun Point n'est déplacé ni supprimé. [Remplacé le
 *   02/12/2026 (précision de D-626, Hermann, « Réponse B ») : le Point est déplacé après le Format (`movedStopPoints`).]
 * - Un circuit porteur d'une nature non admise par son format, ou d'une clé ancienne (Tabata, 30/30), n'existe pas dans les données
 *   produites par l'application : le premier est converti selon sa nature et ses réglages inconnus sont signalés ; le second est lu
 *   comme un circuit standard (le format d'une clé ancienne se relit libre, registre).
 * - Death by porteur : le compte du circuit (toujours 1, compte ouvert) n'est pas repris.
 * - For time « À la suite » non convertible (voir la règle 1) : forme provisoire de l'étape 1 en mémoire ; jamais écrite en base
 *   (la séance reste dans l'ancienne forme, `legacyConversionBlocks`).
 *
 * ## `formatToLegacy` — abaissement à la frontière (stockage, moteur), jusqu'à la migration 046 et à l'étape moteur
 *
 * Inverse exact de la reconnaissance pour toute composition que l'ancien modèle représente, **sauf les pertes assumées par
 * D-626** : For time « À la suite » (un Format à un tour, séries totalisées : il s'abaisse en For time d'un tour) et AMRAP d'un
 * bloc avec le repos de 120 s (le repos, jamais joué, revient à 0). Durée et déroulé de l'AMRAP inchangés ; For time : mêmes
 * volumes, une seule série par mouvement. Un Format à un mouvement sans modèle d'origine ni nom redevient un exercice formaté autonome ;
 * tout autre Format redevient le circuit porteur (ou, pour l'EMOM « À la suite », le circuit alterné standard) de même identité.
 * **Sans équivalent** : un Format à plusieurs mouvements (ou issu d'un circuit) dans un circuit groupé, hors des deux formes
 * reconnues (AMRAP à blocs, For time « À la suite ») — rendu `UNAVAILABLE` avec la liste des Formats en cause ; la validation le
 * refuse (« disponible après la mise à jour du moteur »).
 *
 * Fonctions pures, sans React ni SQLite.
 */

import { EXECUTION_BOUNDS, type ExecutionMode, type ExecutionSeries, type SeriesRow } from "@/domain/activities/ExecutionParameters";

import type { FormatModelKey } from "./formatModels";
import {
  formatRoundsOf,
  mapComposedStructure,
  type ComposedCircuit,
  type ComposedCircuitMember,
  type ComposedCycleMember,
  type ComposedElement,
  type ComposedStructure,
  type FormatOption,
  type StructureFormat,
} from "./formatObject";
import { circuitRoleOf, isElementFormatKey, type ElementFormat, type ElementFormatKey, type FormatSettings } from "./formats";
import { circuitAsNestedFormat, nestedFormatAnchoredBy, nestedFormatAsCircuit } from "./nestedFormats";
import { mapStructure, type SessionStructure, type StructureCircuit, type StructureCycleMember, type StructureElement, type StructureStopPointLocation } from "./structure";

/** Exercice convertible : identité, Format éventuel, Récupération, séries. */
export type ConvertibleExercise = {
  readonly id: string;
  readonly format?: ElementFormat | null;
  readonly postActivityRecoverySeconds?: number | null;
  readonly executionParameters: { readonly series: ExecutionSeries; readonly mode?: ExecutionMode | null };
};

/** Identité du Format à un mouvement issu de l'exercice `exerciseId` (déterministe : l'adaptateur des instantanés reste pur). */
export const exerciseFormatId = (exerciseId: string): string => `${exerciseId}#format`;

/** Identité du Format AMRAP placé dans le circuit issu d'un AMRAP à blocs. */
export const blockFormatId = (circuitId: string): string => `${circuitId}#format`;

const numberSetting = (settings: FormatSettings, id: string): number | undefined => {
  const value = settings[id];
  return typeof value === "number" ? value : undefined;
};

const listSetting = (settings: FormatSettings, id: string): readonly number[] | undefined => {
  const value = settings[id];
  return Array.isArray(value) ? value : undefined;
};

/** Réglages définis seulement (une clé absente reste absente : aller-retour exact). */
function defined(entries: Record<string, number | readonly number[] | undefined>): FormatSettings {
  return Object.fromEntries(Object.entries(entries).filter((entry): entry is [string, number | readonly number[]] => entry[1] !== undefined));
}

function withFormat<E extends ConvertibleExercise>(exercise: E, settings: FormatSettings): E {
  return { ...exercise, format: { ...exercise.format!, settings } };
}

const isFormatted = (exercise: ConvertibleExercise): boolean => isElementFormatKey(exercise.format?.key);

const optionalFields = (source: { readonly originModel?: FormatModelKey | null; readonly name?: string | null }) => ({
  ...(source.originModel !== undefined ? { originModel: source.originModel } : {}),
  ...(source.name !== undefined ? { name: source.name } : {}),
});

/**
 * Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : Récupération entre les blocs d'un format, recopiée
 * telle quelle dans les deux sens (aller-retour exact) ; absente ou `null` : rien n'est porté (aucune valeur par défaut).
 */
const blockRecoveryField = (source: { readonly blockRecoverySeconds?: number | null }): { readonly blockRecoverySeconds?: number } =>
  typeof source.blockRecoverySeconds === "number" ? { blockRecoverySeconds: source.blockRecoverySeconds } : {};

const lastRecovery = (exercises: readonly ConvertibleExercise[]): number | null => exercises[exercises.length - 1]?.postActivityRecoverySeconds ?? null;

// ---------------------------------------------------------------------------
// D-626 — For time « À la suite » : séries totalisées ; AMRAP d'un bloc
// ---------------------------------------------------------------------------

/** D-626 (5) : repos entre blocs supprimé pour un AMRAP d'un bloc (repos nul ou par défaut, jamais joué). */
export const AMRAP_DEFAULT_REST_BETWEEN_BLOCKS_SECONDS = 120;

/** Cause pour laquelle une séance de l'ancien modèle n'est pas convertie (migration 046, écriture) : listée pour arbitrage. */
export type LegacyConversionBlockReason =
  /** D-626 (4) : séries d'un même mouvement de charges différentes. */
  | "FOR_TIME_SEQUENCE_LOADS_DIFFER"
  /** D-626 (4) (« unité ») : objectif non chiffré (à renseigner, à l'échec) parmi plusieurs séries ; aucun total possible. */
  | "FOR_TIME_SEQUENCE_TARGET_NOT_NUMBER"
  /** Total au-delà de la borne de saisie de l'objectif (100 répétitions, 3 535 s). */
  | "FOR_TIME_SEQUENCE_TOTAL_OUT_OF_BOUNDS"
  /** Repos entre les séries non nul : joué aujourd'hui entre deux séries ; D-626 n'en dit rien (À CLARIFIER). */
  | "FOR_TIME_SEQUENCE_REST_BETWEEN_SERIES"
  /** Circuit porteur d'une nature que son format n'admet pas (jamais produit par l'application). */
  | "CARRIER_NATURE_UNEXPECTED"
  /** D-620 : circuit alterné mêlant exercices formatés et autres exercices (cas bloquant du plan). */
  | "ALTERNATED_CIRCUIT_MIXED"
  /** Circuit alterné d'un seul exercice EMOM, sans nom ni modèle : sa conversion ne se relit pas à l'identique. */
  | "ALTERNATED_CIRCUIT_SINGLE_EMOM";

export type LegacyConversionBlock = { readonly elementId: string; readonly reason: LegacyConversionBlockReason };

const rowsOf = (series: ExecutionSeries): readonly SeriesRow[] =>
  series.kind === "UNIFORM" ? Array.from({ length: Math.max(1, series.count) }, () => ({ target: series.target, pauseSeconds: series.pauseSeconds, loadKg: series.loadKg })) : series.rows;

/**
 * D-626 (4) : séries d'un mouvement totalisées en une seule (21-15-9 → 45), ou la cause qui l'empêche. Une seule série : inchangée.
 * Résultat : une série Identiques (forme normalisée d'une série unique), pause et charge de la première série.
 */
export function totalizedSeries(parameters: { readonly series: ExecutionSeries; readonly mode?: ExecutionMode | null }): { readonly series: ExecutionSeries } | { readonly blocked: LegacyConversionBlockReason } {
  const rows = rowsOf(parameters.series);
  if (rows.length <= 1) return { series: parameters.series };
  const first = rows[0]!;
  if (rows.some((row) => row.loadKg !== first.loadKg)) return { blocked: "FOR_TIME_SEQUENCE_LOADS_DIFFER" };
  if (rows.some((row) => row.target.kind !== "NUMBER")) return { blocked: "FOR_TIME_SEQUENCE_TARGET_NOT_NUMBER" };
  const total = rows.reduce((sum, row) => sum + (row.target.kind === "NUMBER" ? row.target.value : 0), 0);
  const bound = parameters.mode === "DURATION" ? EXECUTION_BOUNDS.durationTarget.max : EXECUTION_BOUNDS.repetitionTarget.max;
  if (total > bound) return { blocked: "FOR_TIME_SEQUENCE_TOTAL_OUT_OF_BOUNDS" };
  // Une seule série : forme Identiques (forme normalisée d'une série unique, `normalizeEffective`), stable à l'enregistrement.
  const series: ExecutionSeries = { kind: "UNIFORM", count: 1, target: { kind: "NUMBER", value: total }, pauseSeconds: first.pauseSeconds, loadKg: first.loadKg, workPhases: parameters.series.workPhases };
  return { series };
}

/** D-626 (4) : For time « À la suite » convertible en un seul Format ; sinon la première cause rencontrée. */
function forTimeSequenceBlock(circuit: StructureCircuit<ConvertibleExercise>): LegacyConversionBlockReason | null {
  const rest = numberSetting(circuit.format?.settings ?? {}, "restBetweenRoundsSeconds") ?? 0;
  const played = circuit.exercises.reduce((sum, exercise, index) => sum + (circuitRoleOf(exercise.format, index) === "TOUR" ? rowsOf(exercise.executionParameters.series).length : 0), 0);
  if (rest > 0 && played > 1) return "FOR_TIME_SEQUENCE_REST_BETWEEN_SERIES";
  for (const exercise of circuit.exercises) {
    const outcome = totalizedSeries(exercise.executionParameters);
    if ("blocked" in outcome) return outcome.blocked;
  }
  return null;
}

/** Natures admises par un circuit porteur (registre, `FORMAT_REGISTRY[key].circuit.natures`). */
const CARRIER_NATURES: Readonly<Record<ElementFormatKey, readonly StructureCircuit<unknown>["nature"][]>> = {
  AMRAP: ["TOURS"],
  FOR_TIME: ["SERIES", "TOURS"],
  EMOM: ["TOURS"],
  DEATH_BY: ["TOURS", "SERIES"],
};

/** Circuit dont la conversion remplace le circuit par un Format, ou change ses membres (Point d'arrêt intérieur intenable). */
// [Fonction locale — exportée le 03/12/2026 (D-638) pour la ligne « Repos entre les tours » de la Composition.]
export function circuitBecomesFormat(circuit: StructureCircuit<ConvertibleExercise>): boolean {
  if (isElementFormatKey(circuit.format?.key)) return true;
  return circuit.nature === "SERIES" && circuit.exercises.length > 0 && circuit.exercises.every((exercise) => exercise.format?.key === "EMOM");
}

/**
 * D-638 (réponse de Hermann du 03/12/2026, « Valeur propre au Circuit ») : repos entre les tours lu en base (`tours.recovery_seconds`)
 * porté par le Circuit de l'ancien modèle (brouillon, instantané) seulement s'il diffère de la règle Q8 (Récupération du dernier
 * exercice) : une valeur égale reste implicite, ce qui garde exact l'aller-retour ancien → Format → ancien (D-626) ; une valeur
 * modifiée sur la ligne « Repos entre les tours » et différente est portée telle quelle. Choix technique — À CLARIFIER : tant que la
 * valeur du Circuit égale la Récupération du dernier exercice, une modification de cette dernière déplace aussi le repos entre les tours.
 */
/**
 * Recette du 04/12/2026 (Hermann, point 3 : « Récupération et Repos entre les tours ont comme valeur par défaut un trait horizontal sur
 * fond orange et aucune valeur héritée ») : la valeur du Circuit est toujours portée telle quelle, même égale à la Récupération du
 * dernier exercice ; sans valeur, rien. [Valeur égale laissée implicite (règle Q8 d'héritage) — remplacé le 04/12/2026.]
 */
export function ownCircuitRecovery(recovery: number | null | undefined, _exercises: readonly ConvertibleExercise[]): { readonly recoverySeconds?: number } {
  return recovery === undefined || recovery === null ? {} : { recoverySeconds: recovery };
}

/**
 * D-638 (DSF §1 ; réponse de Hermann du 03/12/2026, « Valeur propre au Circuit ») : repos entre les tours affiché par la ligne de fin
 * d'un Circuit de la Composition — `null` si la ligne n'existe pas : Circuit d'un seul tour, ou Circuit qui devient un Format (porteur,
 * EMOM « À la suite » : leur repos est un réglage du Format). Valeur : celle du Circuit, sinon la règle Q8 (Récupération du dernier
 * exercice, celle qui serait enregistrée), sinon 0 (plusieurs tours sans repos : ligne à 0, choix technique — À CLARIFIER).
 */
export function circuitRestBetweenRounds(circuit: StructureCircuit<ConvertibleExercise>): number | null {
  if (circuit.repeatCount <= 1 || circuitBecomesFormat(circuit)) return null;
  // Recette du 04/12/2026 (Hermann, point 3) : aucune valeur héritée — sans valeur du Circuit, 0 (ligne affichée « — » sur fond orange).
  // [Repli sur la Récupération du dernier exercice (Q8) — remplacé le 04/12/2026.]
  return circuit.recoverySeconds ?? 0;
}

/**
 * Causes pour lesquelles une structure de l'ancien modèle n'est pas convertie en base (migration 046 et écriture du dépôt) : la
 * séance reste dans l'ancienne forme et est listée pour arbitrage (D-626 (4), plan « Limites de la reconnaissance »). Vide :
 * convertible. Même règle que la copie figée de la migration 046.
 */
export function legacyConversionBlocks<E extends ConvertibleExercise, P extends StructureStopPointLocation>(structure: SessionStructure<E, P>): readonly LegacyConversionBlock[] {
  const blocks: LegacyConversionBlock[] = [];
  const circuits = structure.elements.flatMap((element) =>
    element.kind === "CIRCUIT" ? [element.circuit] : element.kind === "CYCLE" ? element.cycle.members.flatMap((member) => (member.kind === "CIRCUIT" ? [member.circuit] : [])) : [],
  );
  for (const circuit of circuits) {
    const carried = circuit.format ?? null;
    if (carried !== null && isElementFormatKey(carried.key)) {
      if (!CARRIER_NATURES[carried.key].includes(circuit.nature)) blocks.push({ elementId: circuit.id, reason: "CARRIER_NATURE_UNEXPECTED" });
      else if (carried.key === "FOR_TIME" && circuit.nature === "TOURS") {
        const reason = forTimeSequenceBlock(circuit);
        if (reason !== null) blocks.push({ elementId: circuit.id, reason });
      }
    } else if (circuit.nature === "SERIES" && circuit.exercises.some(isFormatted)) {
      if (!circuit.exercises.every((exercise) => exercise.format?.key === "EMOM")) blocks.push({ elementId: circuit.id, reason: "ALTERNATED_CIRCUIT_MIXED" });
      else if (circuit.exercises.length === 1 && (circuit.originModel ?? null) === null && (circuit.name ?? null) === null) {
        blocks.push({ elementId: circuit.id, reason: "ALTERNATED_CIRCUIT_SINGLE_EMOM" });
      }
    }
  }
  return blocks;
}

// ---------------------------------------------------------------------------
// Exercice formaté autonome ↔ Format à un mouvement
// ---------------------------------------------------------------------------

/** Réglages de l'exercice autonome portés par le conteneur seul (retirés du membre). */
const CONTAINER_ONLY: Readonly<Record<ElementFormatKey, readonly string[]>> = {
  AMRAP: ["durationSeconds"],
  FOR_TIME: ["timeCapSeconds"],
  EMOM: [],
  DEATH_BY: [],
};

/** Règle 3 : Format à un mouvement issu d'un exercice formaté autonome. */
function exerciseToFormat<E extends ConvertibleExercise>(exercise: E): StructureFormat<E> {
  const format = exercise.format!;
  const key = format.key as ElementFormatKey;
  const settings = format.settings;
  const member = withFormat(exercise, Object.fromEntries(Object.entries(settings).filter(([id]) => !CONTAINER_ONLY[key].includes(id))));
  const rounds = Math.max(1, seriesCount(exercise));
  let container: FormatSettings;
  let option: FormatOption | null;
  switch (key) {
    case "AMRAP":
      container = defined({ durationSeconds: numberSetting(settings, "durationSeconds") });
      option = null;
      break;
    case "FOR_TIME":
      container = defined({ rounds, timeCapSeconds: numberSetting(settings, "timeCapSeconds") });
      option = null;
      break;
    case "EMOM":
      container = defined({ intervalSeconds: numberSetting(settings, "intervalSeconds"), intervalsSeconds: listSetting(settings, "intervalsSeconds"), rounds });
      option = "IN_SEQUENCE";
      break;
    case "DEATH_BY":
      container = defined({ intervalSeconds: numberSetting(settings, "intervalSeconds") });
      option = "IN_SEQUENCE";
      break;
    default: {
      const unreachable: never = key;
      return unreachable;
    }
  }
  return { id: exerciseFormatId(exercise.id), format: { key, settings: container }, option, members: [member] };
}

function seriesCount(exercise: ConvertibleExercise): number {
  const series = exercise.executionParameters.series;
  return series.kind === "UNIFORM" ? series.count : series.rows.length;
}

/** Format à un mouvement sans modèle d'origine ni nom : il redevient un exercice formaté autonome. */
export function isExerciseBornFormat(format: StructureFormat<unknown>): boolean {
  return format.members.length === 1 && (format.originModel ?? null) === null && (format.name ?? null) === null;
}

/** Inverse de `exerciseToFormat` : réglages du membre, plus ceux que seul le conteneur porte (intervalle recopié si absent). */
function formatToExercise<E extends ConvertibleExercise>(format: StructureFormat<E>): E {
  const member = format.members[0]!;
  const key = format.format.key;
  const own = member.format?.settings ?? {};
  const container = format.format.settings;
  const added: Record<string, number | readonly number[] | undefined> = {};
  for (const id of CONTAINER_ONLY[key] ?? []) added[id] = container[id];
  if ((key === "EMOM" || key === "DEATH_BY") && own.intervalSeconds === undefined) added.intervalSeconds = numberSetting(container, "intervalSeconds");
  return { ...member, format: { ...(member.format ?? {}), key, settings: { ...own, ...defined(added) } } };
}

// ---------------------------------------------------------------------------
// Reconnaissance (ancien modèle → modèle cible)
// ---------------------------------------------------------------------------

type Converted<E> = ComposedElement<E> & ComposedCycleMember<E>;

function memberOf<E extends ConvertibleExercise>(exercise: E): ComposedCircuitMember<E> {
  return isFormatted(exercise) ? { kind: "FORMAT", format: exerciseToFormat(exercise) } : { kind: "EXERCISE", exercise };
}

function exerciseElement<E extends ConvertibleExercise>(exercise: E): Converted<E> {
  return isFormatted(exercise) ? { kind: "FORMAT", format: exerciseToFormat(exercise) } : { kind: "EXERCISE", exercise };
}

function standardCircuit<E extends ConvertibleExercise>(circuit: StructureCircuit<E>): ComposedCircuit<E> {
  return {
    id: circuit.id,
    repeatCount: circuit.repeatCount,
    nature: circuit.nature,
    ...optionalFields(circuit),
    // Q8 : récupération du circuit = celle de son dernier exercice ; celle-ci reste inchangée.
    // D-638 (Hermann, 03/12/2026, « Valeur propre au Circuit ») : la valeur propre du Circuit, quand il en porte une, prime.
    // Recette du 04/12/2026 (Hermann, point 3) : aucune valeur héritée — sans valeur du Circuit, aucun repos entre les tours.
    // [Repli sur la Récupération du dernier exercice — remplacé le 04/12/2026.]
    recoverySeconds: circuit.recoverySeconds ?? null,
    // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : circuit d'un modèle (Tabata, Superset…).
    ...blockRecoveryField(circuit),
    members: circuit.exercises.flatMap((exercise) => nestedMemberOf(circuit, exercise) ?? [memberOf(exercise)]),
  };
}

/**
 * D-631 : Format posé dans un Circuit (carte de format portée par `circuit.formats`, ancrée sur `exercise`) → membre `FORMAT` du
 * circuit, avec l'identité de la carte. `null` : `exercise` n'est pas une ancre. Version de l'après-midi du 04/12/2026 (D-631,
 * branche docs/planification-grille-creneaux : « Tabata, 30/30, HIIT, Renforcement, Progression, À l'échec et Superset sont aussi des
 * formats, donc des objets ») : une carte sans format d'exécution propre devient un membre `MODEL` (objet Format du modèle, mode et
 * nombre de séries internes). [« Une carte qui ne devient pas un Format (circuit standard) garde ses mouvements comme membres du
 * circuit » — remplacé le 04/12/2026.] Une carte jamais admise (AMRAP à blocs) garde ses mouvements.
 */
function nestedMemberOf<E extends ConvertibleExercise>(circuit: StructureCircuit<E>, exercise: E): ComposedCircuitMember<E>[] | null {
  const nested = nestedFormatAnchoredBy(circuit, exercise);
  if (nested === null) return null;
  const converted = circuitToComposed(nestedFormatAsCircuit(nested));
  if (converted.kind === "FORMAT") return [{ kind: "FORMAT", format: converted.format }];
  // [Carte d'un format à un seul mouvement dont le mouvement porte le format : « exercice formaté, gardé comme objet Format avec
  // l'identité de sa carte » — remplacé l'après-midi du 04/12/2026 : abaissé en circuit porteur, un For time à un mouvement n'était plus
  // valide (repos entre les tours absent). Toute carte sans format d'exécution propre, à un ou plusieurs mouvements, est désormais un
  // membre `MODEL` rejoué comme sa carte (nature de l'objet, D-631).]
  const model = (nested.format ?? null) === null ? (nested.originModel ?? null) : null;
  if (model !== null && nested.exercises.length > 0) {
    // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : celle de la carte, jouée à chaque passage.
    return [{ kind: "MODEL", model: { id: nested.id, originModel: model, ...((nested.name ?? null) !== null ? { name: nested.name } : {}), nature: nested.nature, repeatCount: nested.repeatCount, members: nested.exercises, ...blockRecoveryField(nested) } }];
  }
  return nested.exercises.map(memberOf);
}

/**
 * D-631 : la carte `circuit` (Circuit d'origine format, ancien modèle) est-elle un objet Format qui peut entrer dans un circuit groupé ?
 * Décidé d'après la nature de la carte, jamais d'après le nom du modèle : une carte qui porte un format d'exécution est un objet Format si
 * sa conversion en est un (un AMRAP à blocs est un circuit de blocs, D-619 : un circuit ne contient jamais un autre circuit) ; une carte
 * sans format d'exécution (modèle : Tabata, Superset, Renforcement…) est toujours un objet Format, ses modes étant internes.
 * [Version du matin du 04/12/2026 : « un format à plusieurs mouvements qui est un circuit standard n'entre pas » — remplacé.]
 */
export function cardIsFormatObject<E extends ConvertibleExercise>(circuit: StructureCircuit<E>): boolean {
  if (circuit.exercises.length === 0 || (circuit.formats?.length ?? 0) > 0) return false;
  if ((circuit.format ?? null) === null) return (circuit.originModel ?? null) !== null;
  return circuitToComposed(circuit).kind === "FORMAT";
}

function carrierToComposed<E extends ConvertibleExercise>(circuit: StructureCircuit<E>, carried: ElementFormat & { readonly key: ElementFormatKey }): Converted<E> {
  const settings = carried.settings;
  // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : la Récupération entre les blocs du circuit porteur
  // passe au Format (ou au circuit qui le remplace : AMRAP à blocs, For time « À la suite » non convertible).
  const origin = { originModel: circuit.originModel ?? carried.key, ...(circuit.name !== undefined ? { name: circuit.name } : {}), ...blockRecoveryField(circuit) };
  const asFormat = (format: FormatSettings, option: FormatOption | null): Converted<E> => ({
    kind: "FORMAT",
    format: { id: circuit.id, format: { ...carried, settings: format }, option, members: circuit.exercises, ...origin },
  });
  switch (carried.key) {
    case "AMRAP": {
      const container = defined({ durationSeconds: numberSetting(settings, "blockSeconds") });
      const rest = numberSetting(settings, "restBetweenBlocksSeconds");
      // D-626 (5) : un bloc, repos nul ou par défaut (jamais joué) → Format seul, repos supprimé.
      if (circuit.repeatCount <= 1 && ((rest ?? 0) === 0 || rest === AMRAP_DEFAULT_REST_BETWEEN_BLOCKS_SECONDS)) return asFormat(container, null);
      // D-619, Q5 : plus de blocs — circuit groupé de N tours contenant l'AMRAP ; récupération du circuit = repos entre blocs.
      const inner: StructureFormat<E> = { id: blockFormatId(circuit.id), format: { ...carried, settings: container }, option: null, members: circuit.exercises, originModel: carried.key };
      return {
        kind: "CIRCUIT",
        circuit: { id: circuit.id, repeatCount: circuit.repeatCount, nature: "TOURS", ...optionalFields(circuit), recoverySeconds: rest ?? null, ...blockRecoveryField(circuit), members: [{ kind: "FORMAT", format: inner }] },
      };
    }
    case "FOR_TIME": {
      const container = defined({
        rounds: circuit.repeatCount,
        restBetweenRoundsSeconds: numberSetting(settings, "restBetweenRoundsSeconds"),
        timeCapSeconds: numberSetting(settings, "timeCapSeconds"),
      });
      if (circuit.nature !== "TOURS") return asFormat(container, null);
      // D-626 (4) : l'ancien « À la suite » devient un seul Format For time à un tour, séries de chaque mouvement totalisées.
      if (forTimeSequenceBlock(circuit) === null) {
        const members = circuit.exercises.map((exercise) => {
          const outcome = totalizedSeries(exercise.executionParameters);
          return "series" in outcome && outcome.series !== exercise.executionParameters.series
            ? ({ ...exercise, executionParameters: { ...exercise.executionParameters, series: outcome.series } } as E)
            : exercise;
        });
        return {
          kind: "FORMAT",
          format: { id: circuit.id, format: { ...carried, settings: { ...container, rounds: 1 } }, option: null, members, ...origin },
        };
      }
      // Non convertible (séance non migrée, listée) : forme sans perte de l'étape 1, en mémoire seulement (Q1).
      return {
        kind: "CIRCUIT",
        circuit: {
          id: circuit.id,
          repeatCount: 1,
          nature: "TOURS",
          ...optionalFields(circuit),
          recoverySeconds: lastRecovery(circuit.exercises),
          ...blockRecoveryField(circuit),
          members: circuit.exercises.map((exercise) => ({
            kind: "FORMAT",
            format: { id: exerciseFormatId(exercise.id), format: { ...carried, settings: container }, option: null, members: [exercise], originModel: carried.key },
          })),
        },
      };
    }
    case "EMOM":
      return asFormat(
        defined({ intervalSeconds: numberSetting(settings, "windowSeconds"), intervalsSeconds: listSetting(settings, "windowsSeconds"), rounds: circuit.repeatCount }),
        circuit.nature === "SERIES" ? "IN_SEQUENCE" : "SHARED_INTERVAL",
      );
    case "DEATH_BY":
      return circuit.nature === "SERIES"
        ? asFormat(defined({ intervalSeconds: numberSetting(circuit.exercises[0]?.format?.settings ?? {}, "intervalSeconds") }), "IN_SEQUENCE")
        : asFormat(defined({ intervalSeconds: numberSetting(settings, "windowSeconds") }), "SHARED_INTERVAL");
    default: {
      const unreachable: never = carried.key;
      return unreachable;
    }
  }
}

function circuitToComposed<E extends ConvertibleExercise>(circuit: StructureCircuit<E>): Converted<E> {
  const carried = circuit.format ?? null;
  if (carried !== null && isElementFormatKey(carried.key)) return carrierToComposed(circuit, carried as ElementFormat & { readonly key: ElementFormatKey });
  // Règle 2 (Q2, Q4) : circuit alterné d'exercices EMOM → Format EMOM « À la suite ».
  if (circuit.nature === "SERIES" && circuit.exercises.length > 0 && circuit.exercises.every((exercise) => exercise.format?.key === "EMOM")) {
    const first = circuit.exercises[0]!.format!.settings;
    return {
      kind: "FORMAT",
      format: {
        id: circuit.id,
        format: { key: "EMOM", settings: defined({ intervalSeconds: numberSetting(first, "intervalSeconds"), rounds: circuit.repeatCount }) },
        option: "IN_SEQUENCE",
        members: circuit.exercises,
        ...optionalFields(circuit),
        // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs »).
        ...blockRecoveryField(circuit),
      },
    };
  }
  return { kind: "CIRCUIT", circuit: standardCircuit(circuit) };
}

/**
 * Précision de D-626 (Hermann, 02/12/2026, « Réponse B ») : un Point d'arrêt placé dans un circuit qui devient un Format (D-618 : aucun
 * Point dans un Format) est déplacé après le Format, dans le conteneur du circuit (AMRAP à blocs : après le circuit qui contient le
 * Format) ; plusieurs Points au même endroit n'en font qu'un (le premier). Un emplacement sans exercice après lui (fin de la séance,
 * ou fin d'un cycle joué une fois) n'est pas admis (RM-219) : le Point y est retiré — il n'était pas joué (le moteur ignore les Points
 * d'un circuit porteur) et un Point final ne l'est jamais. Les autres Points sont inchangés.
 */
function movedStopPoints<E extends ConvertibleExercise, P extends StructureStopPointLocation>(structure: SessionStructure<E, P>): readonly P[] {
  const targets = new Map<string, { readonly cycleId: string | null; readonly position: number; readonly atEnd: boolean }>();
  structure.elements.forEach((element, index) => {
    if (element.kind === "CIRCUIT" && circuitBecomesFormat(element.circuit)) {
      targets.set(element.circuit.id, { cycleId: null, position: index + 1, atEnd: index + 1 === structure.elements.length });
    }
    if (element.kind === "CYCLE") {
      element.cycle.members.forEach((member, rank) => {
        if (member.kind === "CIRCUIT" && circuitBecomesFormat(member.circuit)) {
          targets.set(member.circuit.id, { cycleId: element.cycle.id, position: rank + 1, atEnd: rank + 1 === element.cycle.members.length && element.cycle.repeatCount <= 1 });
        }
      });
    }
  });
  if (!structure.stopPoints.some((point) => point.circuitId !== null && targets.has(point.circuitId))) return structure.stopPoints;
  const key = (point: { readonly circuitId: string | null; readonly cycleId?: string | null; readonly position: number }) => `${point.circuitId ?? ""}|${point.cycleId ?? ""}|${point.position}`;
  const taken = new Set(structure.stopPoints.filter((point) => point.circuitId === null || !targets.has(point.circuitId)).map(key));
  return structure.stopPoints.flatMap((point): P[] => {
    const target = point.circuitId === null ? undefined : targets.get(point.circuitId);
    if (target === undefined) return [point];
    if (target.atEnd) return [];
    const { cycleId: _cycle, ...rest } = point as P & { readonly cycleId?: string | null };
    const moved = { ...rest, circuitId: null, ...(target.cycleId !== null ? { cycleId: target.cycleId } : {}), position: target.position } as unknown as P;
    if (taken.has(key(moved))) return [];
    taken.add(key(moved));
    return [moved];
  });
}

/** Ancien modèle → modèle cible (voir l'en-tête) ; Points d'arrêt inchangés, sauf ceux d'un circuit devenu Format (`movedStopPoints`). */
export function legacyToFormatStructure<E extends ConvertibleExercise, P extends StructureStopPointLocation>(structure: SessionStructure<E, P>): ComposedStructure<E, P> {
  return {
    elements: structure.elements.map((element): ComposedElement<E> => {
      switch (element.kind) {
        case "EXERCISE":
          return exerciseElement(element.exercise);
        case "CIRCUIT":
          return circuitToComposed(element.circuit);
        case "CYCLE":
          return {
            kind: "CYCLE",
            cycle: {
              id: element.cycle.id,
              repeatCount: element.cycle.repeatCount,
              members: element.cycle.members.map((member) => (member.kind === "EXERCISE" ? exerciseElement(member.exercise) : circuitToComposed(member.circuit))),
            },
          };
        default: {
          const unreachable: never = element;
          return unreachable;
        }
      }
    }),
    stopPoints: movedStopPoints(structure),
  };
}

// ---------------------------------------------------------------------------
// Abaissement (modèle cible → ancien modèle)
// ---------------------------------------------------------------------------

export type LegacyLowering<E, P extends StructureStopPointLocation> =
  | { readonly status: "LOWERED"; readonly structure: SessionStructure<E, P> }
  /** Formats sans équivalent dans l'ancien modèle (« disponible après la mise à jour du moteur »). */
  | { readonly status: "UNAVAILABLE"; readonly formatIds: readonly string[] };

function carrier<E>(format: StructureFormat<E>, nature: StructureCircuit<E>["nature"], repeatCount: number, settings: FormatSettings | null): StructureCircuit<E> {
  return {
    id: format.id,
    repeatCount,
    nature,
    ...(settings !== null ? { format: { ...format.format, settings } } : {}),
    exercises: format.members,
    ...optionalFields(format),
    // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : portée par le circuit porteur abaissé.
    ...blockRecoveryField(format),
  };
}

/** Format de premier niveau (Séance, Cycle) ou isolé : exercice autonome ou circuit de même identité. */
export function lowerFormat<E extends ConvertibleExercise>(format: StructureFormat<E>): StructureElement<E> & StructureCycleMember<E> {
  if (isExerciseBornFormat(format)) return { kind: "EXERCISE", exercise: formatToExercise(format) };
  const settings = format.format.settings;
  const rounds = formatRoundsOf(format);
  switch (format.format.key) {
    case "AMRAP":
      return { kind: "CIRCUIT", circuit: carrier(format, "TOURS", 1, defined({ blockSeconds: numberSetting(settings, "durationSeconds"), restBetweenBlocksSeconds: 0 })) };
    case "FOR_TIME":
      return {
        kind: "CIRCUIT",
        circuit: carrier(format, "SERIES", rounds, defined({ restBetweenRoundsSeconds: numberSetting(settings, "restBetweenRoundsSeconds"), timeCapSeconds: numberSetting(settings, "timeCapSeconds") })),
      };
    case "EMOM":
      return format.option === "SHARED_INTERVAL"
        ? { kind: "CIRCUIT", circuit: carrier(format, "TOURS", rounds, defined({ windowSeconds: numberSetting(settings, "intervalSeconds"), windowsSeconds: listSetting(settings, "intervalsSeconds") })) }
        : { kind: "CIRCUIT", circuit: carrier(format, "SERIES", rounds, null) };
    case "DEATH_BY":
      return format.option === "SHARED_INTERVAL"
        ? { kind: "CIRCUIT", circuit: carrier(format, "TOURS", 1, defined({ windowSeconds: numberSetting(settings, "intervalSeconds") })) }
        : { kind: "CIRCUIT", circuit: carrier(format, "SERIES", 1, {}) };
    default: {
      const unreachable: never = format.format.key;
      return unreachable;
    }
  }
}

function lowerCircuit<E extends ConvertibleExercise>(circuit: ComposedCircuit<E>, unavailable: string[]): StructureCircuit<E> {
  const base = { id: circuit.id, repeatCount: circuit.repeatCount, nature: circuit.nature };
  const formats = circuit.members.flatMap((member) => (member.kind === "FORMAT" ? [member.format] : []));
  // AMRAP à blocs (D-619, Q5) : circuit groupé contenant un seul AMRAP issu d'un circuit → circuit porteur de N blocs.
  const single = formats.length === 1 && circuit.members.length === 1 ? formats[0]! : null;
  // D-631 : seul le circuit de blocs issu d'une carte AMRAP (reconnaissance, migration 046 : il garde le modèle d'origine de la carte)
  // — un Circuit créé autour d'un AMRAP (sans modèle d'origine) garde l'AMRAP comme Format dans ce Circuit.
  const fromCard = (circuit.originModel ?? null) !== null;
  if (circuit.nature === "TOURS" && single !== null && single.format.key === "AMRAP" && !isExerciseBornFormat(single) && (fromCard || single.id === blockFormatId(circuit.id))) {
    const settings = defined({ blockSeconds: numberSetting(single.format.settings, "durationSeconds"), restBetweenBlocksSeconds: circuit.recoverySeconds ?? 0 });
    // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : celle du circuit de blocs, après le dernier bloc.
    return { ...base, format: { ...single.format, settings }, exercises: single.members, ...optionalFields(circuit), ...blockRecoveryField(circuit) };
  }
  // For time « À la suite » (Q1) : circuit groupé d'un tour de For time à un mouvement issus d'un circuit → circuit porteur groupé.
  if (
    circuit.nature === "TOURS" &&
    circuit.repeatCount === 1 &&
    formats.length > 0 &&
    formats.length === circuit.members.length &&
    // D-631 : seulement le circuit issu d'une carte For time (il garde son modèle d'origine), jamais un Circuit créé autour de formats.
    formats.every(
      (format) =>
        format.format.key === "FOR_TIME" &&
        format.members.length === 1 &&
        (format.originModel ?? null) !== null &&
        (fromCard || format.id === exerciseFormatId(format.members[0]!.id)),
    )
  ) {
    const first = formats[0]!;
    const settings = defined({
      restBetweenRoundsSeconds: numberSetting(first.format.settings, "restBetweenRoundsSeconds"),
      timeCapSeconds: numberSetting(first.format.settings, "timeCapSeconds"),
    });
    return { ...base, repeatCount: formatRoundsOf(first), format: { ...first.format, settings }, exercises: formats.map((format) => format.members[0]!), ...optionalFields(circuit), ...blockRecoveryField(circuit) };
  }
  const nested: StructureCircuit<E>[] = [];
  const exercises = circuit.members.flatMap((member): E[] => {
    if (member.kind === "EXERCISE") return [member.exercise];
    if (member.kind === "MODEL") {
      // D-631 : format d'un modèle posé dans un circuit groupé — sa carte (mode et séries internes), ancrée sur son premier mouvement.
      const { model } = member;
      if (circuit.nature !== "TOURS" || model.members.length === 0) {
        unavailable.push(model.id);
        return model.members.slice();
      }
      nested.push({ id: model.id, repeatCount: model.repeatCount, nature: model.nature, originModel: model.originModel, ...((model.name ?? null) !== null ? { name: model.name } : {}), exercises: model.members, ...blockRecoveryField(model) });
      return [model.members[0]!];
    }
    if (isExerciseBornFormat(member.format)) return [formatToExercise(member.format)];
    // D-631 (étape 4) : un Format issu d'une carte est posé dans le Circuit (ancre + carte dans `formats`) ; seul un circuit alterné
    // le refuse encore (D-620). [Refus « disponible après la mise à jour du moteur » — remplacé le 04/12/2026.]
    const lowered = lowerFormat(member.format);
    if (circuit.nature !== "TOURS" || lowered.kind !== "CIRCUIT" || lowered.circuit.exercises.length === 0) {
      unavailable.push(member.format.id);
      return member.format.members.slice();
    }
    nested.push(lowered.circuit);
    return [lowered.circuit.exercises[0]!];
  });
  // D-638 (Hermann, 03/12/2026, « Valeur propre au Circuit ») : le repos entre les tours du Circuit passe dans l'ancien modèle (brouillon
  // d'édition, instantané) quand il diffère de la règle Q8 ; sinon rien n'est porté (aller-retour exact conservé, voir `ownCircuitRecovery`).
  return {
    ...base,
    exercises,
    ...optionalFields(circuit),
    ...ownCircuitRecovery(circuit.recoverySeconds, exercises),
    // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : circuit d'un modèle (Tabata, Superset…).
    ...blockRecoveryField(circuit),
    ...(nested.length > 0 ? { formats: nested.map(circuitAsNestedFormat) } : {}),
  };
}

/** Modèle cible → ancien modèle (voir l'en-tête) ; Points d'arrêt inchangés. */
export function formatToLegacy<E extends ConvertibleExercise, P extends StructureStopPointLocation>(structure: ComposedStructure<E, P>): LegacyLowering<E, P> {
  const unavailable: string[] = [];
  const elements = structure.elements.map((element): StructureElement<E> => {
    switch (element.kind) {
      case "EXERCISE":
        return element;
      case "FORMAT":
        return lowerFormat(element.format);
      case "CIRCUIT":
        return { kind: "CIRCUIT", circuit: lowerCircuit(element.circuit, unavailable) };
      case "CYCLE":
        return {
          kind: "CYCLE",
          cycle: {
            id: element.cycle.id,
            repeatCount: element.cycle.repeatCount,
            members: element.cycle.members.map((member): StructureCycleMember<E> =>
              member.kind === "EXERCISE" ? member : member.kind === "FORMAT" ? lowerFormat(member.format) : { kind: "CIRCUIT", circuit: lowerCircuit(member.circuit, unavailable) },
            ),
          },
        };
      default: {
        const unreachable: never = element;
        return unreachable;
      }
    }
  });
  return unavailable.length > 0 ? { status: "UNAVAILABLE", formatIds: unavailable } : { status: "LOWERED", structure: { elements, stopPoints: structure.stopPoints } };
}

/** Formats sans équivalent dans l'ancien modèle (refusés jusqu'à la mise à jour du moteur), dans l'ordre. */
export function formatsAwaitingEngine<E extends ConvertibleExercise, P extends StructureStopPointLocation>(structure: ComposedStructure<E, P>): readonly string[] {
  const lowered = formatToLegacy(structure);
  return lowered.status === "UNAVAILABLE" ? lowered.formatIds : [];
}

// ---------------------------------------------------------------------------
// Disposition par identifiants (brouillon de Composition : structure d'identifiants + liste des exercices)
// ---------------------------------------------------------------------------

function resolver<E extends ConvertibleExercise>(exercises: readonly E[]): (id: string) => E {
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  return (id) => {
    const exercise = byId.get(id);
    if (exercise === undefined) throw new Error(`Format objet : l'exercice « ${id} » de la disposition est absent de la liste des exercices.`);
    return exercise;
  };
}

/** Exercices de la liste, remplacés par leur version convertie (ordre de la liste conservé). */
function replaced<E extends ConvertibleExercise>(exercises: readonly E[], converted: readonly E[]): readonly E[] {
  const byId = new Map(converted.map((exercise) => [exercise.id, exercise]));
  let changed = false;
  const next = exercises.map((exercise) => {
    const other = byId.get(exercise.id);
    if (other === undefined || other === exercise) return exercise;
    changed = true;
    return other;
  });
  return changed ? next : exercises;
}

/** `legacyToFormatStructure` sur une disposition d'identifiants : disposition cible et exercices aux réglages de membre. */
export function legacyLayoutToComposed<E extends ConvertibleExercise, P extends StructureStopPointLocation>(
  layout: SessionStructure<string, P>,
  exercises: readonly E[],
): { readonly structure: ComposedStructure<string, P>; readonly exercises: readonly E[] } {
  const converted = legacyToFormatStructure(mapStructure(layout, resolver(exercises)));
  const collected: E[] = [];
  const structure = mapComposedStructure(converted, (exercise) => {
    collected.push(exercise);
    return exercise.id;
  });
  return { structure, exercises: replaced(exercises, collected) };
}

/** `formatToLegacy` sur une disposition d'identifiants. */
export function composedLayoutToLegacy<E extends ConvertibleExercise, P extends StructureStopPointLocation>(
  layout: ComposedStructure<string, P>,
  exercises: readonly E[],
): { readonly status: "LOWERED"; readonly structure: SessionStructure<string, P>; readonly exercises: readonly E[] } | { readonly status: "UNAVAILABLE"; readonly formatIds: readonly string[] } {
  const lowered = formatToLegacy(mapComposedStructure(layout, resolver(exercises)));
  if (lowered.status === "UNAVAILABLE") return lowered;
  const collected: E[] = [];
  const structure = mapStructure(lowered.structure, (exercise) => {
    collected.push(exercise);
    return exercise.id;
  });
  return { status: "LOWERED", structure, exercises: replaced(exercises, collected) };
}
