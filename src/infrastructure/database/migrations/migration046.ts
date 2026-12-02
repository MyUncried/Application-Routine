import type { Database } from "../Database";

/**
 * Lot « Format objet », étape 2 (02/12/2026) — **version 46** : le Format devient un objet de la composition (D-618 à D-626 ; plan
 * `.github/orchestration/reports/2026-12-02_FORMAT-OBJET-PLAN.md`, « Migration 046 », réponses Q1 à Q8 ; D-625, D-626).
 *
 * ## Schéma (additif)
 *
 * - Table `formats` : identifiant propre et stable (D-626 (6)), séance, emplacement (niveau principal, `tour_id` d'un circuit groupé
 *   ou `cycle_id` d'un cycle, au plus un, `position` partagée avec les autres éléments du conteneur), clé, option
 *   (`IN_SEQUENCE` « À la suite », `SHARED_INTERVAL` « Dans chaque intervalle », `NULL` pour l'AMRAP et le For time), réglages du
 *   conteneur (JSON versionné, clés triées, comme `activities.format_settings`), modèle d'origine et nom.
 * - `activities.format_id` : rattachement d'un exercice à son Format (rang dans le Format = `position`) ; un seul conteneur par
 *   exercice (`CHECK` : `format_id` exclut `tour_id` et `cycle_id`) ; supprimé avec son Format.
 * - `tours.recovery_seconds` : récupération entre les passes du circuit (Q8, D-625 (5)).
 * - `format_migration_issues` : séances non migrées et cause (D-626 (4), plan « Limites ») ; listées pour arbitrage.
 *
 * ## Transformation (JavaScript figé, aucun import du domaine)
 *
 * Copie figée, au 02/12/2026, des règles de `legacyToFormatStructure` et `legacyConversionBlocks`
 * (`src/domain/sessions/formatObjectConversion.ts`) ; la migration n'évolue plus avec le domaine. Par séance :
 * 1. Circuit porteur → Format au même emplacement, identité du circuit, membres et réglages de membre inchangés, nom et modèle
 *    d'origine repris. AMRAP de N blocs (N > 1) → circuit groupé de N tours (le circuit garde son identité) contenant un Format AMRAP
 *    (nouvel identifiant), buy-in gardé en rôle, récupération du circuit = repos entre blocs (D-626 (2)) ; AMRAP d'un bloc, repos nul
 *    ou de 120 s → Format seul, repos supprimé (D-626 (5)) ; un bloc avec un autre repos → circuit d'un tour (conservateur). For time
 *    alterné → Format, tours = compte du circuit. For time « À la suite » → un seul Format à un tour, séries de chaque mouvement
 *    totalisées (D-626 (4)). EMOM « dans chaque intervalle » → `SHARED_INTERVAL`. Death by : `TOURS` → `SHARED_INTERVAL`, `SERIES`
 *    → `IN_SEQUENCE` (Q3).
 * 2. Circuit alterné standard d'exercices EMOM seulement → Format EMOM `IN_SEQUENCE`, identité du circuit (Q2, Q4).
 * 3. Exercice formaté autonome restant (AMRAP, For time, EMOM, Death by) → Format à un mouvement au même emplacement, nouvel
 *    identifiant (D-626 (6)) ; réglages propres au conteneur retirés du membre (AMRAP : Durée ; For time : plafond).
 * 4. Tabata, 30/30, clés anciennes : inchangés.
 * 5. Tout circuit restant : `recovery_seconds` = Récupération de son dernier exercice (Q8), sauf l'AMRAP à blocs (repos entre
 *    blocs) ; la Récupération du dernier exercice reste inchangée.
 *
 * 6. Point d'arrêt situé dans un circuit qui devient un Format (D-618 : aucun Point dans un Format) : **déplacé après le Format**, dans
 *    le conteneur du circuit (précision de D-626, Hermann, 02/12/2026, « Réponse B ») ; pour un AMRAP à blocs, après le circuit qui
 *    contient le Format. Plusieurs Points au même endroit n'en font qu'un. Emplacement sans exercice après lui (fin de la séance, ou
 *    fin d'un cycle joué une fois ; RM-219) : Point retiré — il n'était pas joué (Points d'un porteur ignorés par le moteur).
 *
 * **Séance non migrée** (laissée intacte, listée dans `format_migration_issues`) : For time « À la suite » dont les séries d'un
 * mouvement diffèrent par la charge, ont un objectif non chiffré, dépassent la borne de saisie une fois totalisées, ou sont séparées
 * par un repos non nul ; circuit porteur d'une nature inattendue ; circuit
 * alterné mêlant exercices formatés et autres ; circuit alterné d'un seul exercice EMOM sans nom ni modèle ; données illisibles.
 *
 * Jamais touchée : la table `executions` (instantané figé et point de reprise de chaque exécution, Q6, D-625 (7)). Idempotente : schéma ajouté s'il manque ; un
 * exercice déjà rattaché (`format_id`) et un circuit sans format ne sont pas repris ; `recovery_seconds` écrit seulement s'il est
 * `NULL` ; journal sans doublon. Exécutée dans la transaction exclusive de `migrateDatabase.ts` : un échec laisse `user_version` à 45.
 *
 * Seul import : un type (effacé à l'exécution) — le fichier est aussi chargé tel quel par `node` (outil de simulation
 * `scripts/format-objet-dry-run.mjs`).
 */

export const MIGRATION_046_ELEMENT_FORMAT_KEYS = ["EMOM", "AMRAP", "FOR_TIME", "DEATH_BY"] as const;

/** Clés de modèle admises par `tours.origin_model` (migrations 020 et 041), figées. */
export const MIGRATION_046_MODEL_KEYS = [
  "TABATA",
  "INTERVALS_30_30",
  "EMOM",
  "AMRAP",
  "FOR_TIME",
  "DEATH_BY",
  "STRENGTH",
  "SUPERSET",
  "PROGRESSION",
  "UNTIL_FAILURE",
  "HIIT",
] as const;

const quoted = (values: readonly string[]) => values.map((value) => `'${value}'`).join(", ");

export const MIGRATION_046_FORMATS_TABLE = `CREATE TABLE IF NOT EXISTS formats (
  id TEXT PRIMARY KEY NOT NULL,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON UPDATE RESTRICT ON DELETE CASCADE,
  tour_id TEXT,
  cycle_id TEXT,
  position INTEGER NOT NULL CHECK (position >= 0),
  format_key TEXT NOT NULL CHECK (format_key IN (${quoted(MIGRATION_046_ELEMENT_FORMAT_KEYS)})),
  format_option TEXT CHECK ((format_option IS NULL) OR (format_option IN ('IN_SEQUENCE', 'SHARED_INTERVAL'))),
  format_settings TEXT NOT NULL CHECK (length(format_settings) >= 1),
  origin_model TEXT CHECK ((origin_model IS NULL) OR (origin_model IN (${quoted(MIGRATION_046_MODEL_KEYS)}))),
  name TEXT,
  UNIQUE (id, session_id),
  FOREIGN KEY (tour_id, session_id)
    REFERENCES tours(id, session_id)
    ON UPDATE RESTRICT
    ON DELETE CASCADE,
  FOREIGN KEY (cycle_id, session_id)
    REFERENCES cycles(id, session_id)
    ON UPDATE RESTRICT
    ON DELETE CASCADE,
  CHECK ((tour_id IS NULL) OR (cycle_id IS NULL))
)`;

export const MIGRATION_046_ISSUES_TABLE = `CREATE TABLE IF NOT EXISTS format_migration_issues (
  session_id TEXT NOT NULL REFERENCES sessions(id) ON UPDATE RESTRICT ON DELETE CASCADE,
  element_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  PRIMARY KEY (session_id, element_id, reason)
)`;

const INDEXES: readonly string[] = [
  "CREATE INDEX IF NOT EXISTS formats_session_idx ON formats(session_id, position)",
  "CREATE UNIQUE INDEX IF NOT EXISTS formats_tour_position_unique ON formats(tour_id, position) WHERE tour_id IS NOT NULL",
  "CREATE UNIQUE INDEX IF NOT EXISTS formats_cycle_position_unique ON formats(cycle_id, position) WHERE cycle_id IS NOT NULL",
  "CREATE UNIQUE INDEX IF NOT EXISTS activities_format_position_unique ON activities(format_id, position) WHERE format_id IS NOT NULL",
];

const ADDED_COLUMNS: readonly (readonly [table: string, column: string, definition: string])[] = [
  [
    "activities",
    "format_id",
    "TEXT REFERENCES formats(id) ON UPDATE RESTRICT ON DELETE CASCADE CHECK ((format_id IS NULL) OR ((tour_id IS NULL) AND (cycle_id IS NULL)))",
  ],
  ["tours", "recovery_seconds", "INTEGER CHECK ((recovery_seconds IS NULL) OR (recovery_seconds BETWEEN 0 AND 5999))"],
];

/** Schéma 046 seul (idempotent) : tables, colonnes, index. */
export async function applyMigration046Schema(transaction: Database): Promise<void> {
  await transaction.execAsync(MIGRATION_046_FORMATS_TABLE);
  await transaction.execAsync(MIGRATION_046_ISSUES_TABLE);
  for (const [table, column, definition] of ADDED_COLUMNS) {
    const columns = await transaction.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
    if (!columns.some((row) => row.name === column)) await transaction.execAsync(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
  for (const statement of INDEXES) await transaction.execAsync(statement);
}

// ---------------------------------------------------------------------------
// Lignes lues
// ---------------------------------------------------------------------------

type SessionRow = { readonly id: string; readonly name: string };
type TourRow = {
  readonly id: string;
  readonly session_id: string;
  readonly cycle_id: string | null;
  readonly position: number;
  readonly repeat_count: number;
  readonly nature: string;
  readonly format_key: string | null;
  readonly format_settings: string | null;
  readonly origin_model: string | null;
  readonly name: string | null;
  readonly recovery_seconds: number | null;
};
type ActivityRow = {
  readonly id: string;
  readonly session_id: string;
  readonly tour_id: string | null;
  readonly cycle_id: string | null;
  readonly format_id: string | null;
  readonly position: number;
  readonly type: string;
  readonly execution_mode: string;
  readonly execution_parameters: string | null;
  readonly series_count: number | null;
  readonly post_activity_recovery_seconds: number;
  readonly post_activity_recovery_present: number;
  readonly format_key: string | null;
  readonly format_settings: string | null;
  readonly source_movement_id: string;
};
type CycleRow = { readonly id: string; readonly session_id: string; readonly repeat_count: number };
type StopPointRow = { readonly id: string; readonly session_id: string; readonly tour_id: string | null; readonly cycle_id: string | null; readonly position: number };

type Settings = Record<string, number | number[]>;
type ElementKey = (typeof MIGRATION_046_ELEMENT_FORMAT_KEYS)[number];

const isElementKey = (value: unknown): value is ElementKey => typeof value === "string" && (MIGRATION_046_ELEMENT_FORMAT_KEYS as readonly string[]).includes(value);

/** Erreur de données d'une séance : la séance n'est pas migrée (`DATA_UNREADABLE`). */
class UnreadableData extends Error {}

/** Lecture stricte des réglages (`{ version: 1, values }`, valeurs numériques ou listes de nombres), comme le domaine. */
function decodeSettings(json: string | null): Settings {
  if (json === null) throw new UnreadableData("réglages absents");
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new UnreadableData("réglages illisibles");
  }
  const values = (parsed as { version?: unknown; values?: unknown } | null)?.values;
  if ((parsed as { version?: unknown } | null)?.version !== 1 || typeof values !== "object" || values === null || Array.isArray(values)) {
    throw new UnreadableData("réglages illisibles");
  }
  const isNumber = (item: unknown) => typeof item === "number" && Number.isFinite(item);
  for (const value of Object.values(values)) {
    if (!(isNumber(value) || (Array.isArray(value) && value.every(isNumber)))) throw new UnreadableData("réglages illisibles");
  }
  return values as Settings;
}

/** Écriture : JSON versionné, clés triées (une même configuration a une seule écriture). */
export function encodeMigration046Settings(settings: Settings): string {
  const values = Object.fromEntries(Object.keys(settings).sort().map((id) => [id, settings[id]]));
  return JSON.stringify({ version: 1, values });
}

const num = (settings: Settings, id: string): number | undefined => (typeof settings[id] === "number" ? (settings[id] as number) : undefined);
const list = (settings: Settings, id: string): number[] | undefined => (Array.isArray(settings[id]) ? (settings[id] as number[]) : undefined);
function defined(entries: Record<string, number | number[] | undefined>): Settings {
  return Object.fromEntries(Object.entries(entries).filter((entry): entry is [string, number | number[]] => entry[1] !== undefined));
}

type Target = { readonly kind: string; readonly value?: number };
type Row = { readonly target: Target; readonly pauseSeconds: number; readonly loadKg: number };
type Parameters = { readonly series: { readonly kind: string; readonly count?: number; readonly target?: Target; readonly pauseSeconds?: number; readonly loadKg?: number; readonly rows?: readonly Row[] } } & Record<string, unknown>;

function decodeParameters(activity: ActivityRow): Parameters {
  if (activity.execution_parameters === null) throw new UnreadableData("paramètres absents");
  try {
    const parsed = JSON.parse(activity.execution_parameters) as Parameters;
    const series = parsed?.series;
    if (series?.kind === "UNIFORM" && typeof series.count === "number" && series.target !== undefined) return parsed;
    if (series?.kind === "VARIABLE" && Array.isArray(series.rows) && series.rows.length >= 1) return parsed;
  } catch {
    // Signalé ci-dessous.
  }
  throw new UnreadableData("paramètres illisibles");
}

function rowsOf(parameters: Parameters): readonly Row[] {
  const series = parameters.series;
  if (series.kind === "UNIFORM") {
    return Array.from({ length: Math.max(1, series.count ?? 1) }, () => ({ target: series.target!, pauseSeconds: series.pauseSeconds ?? 0, loadKg: series.loadKg ?? 0 }));
  }
  return series.rows ?? [];
}

function seriesCountOf(activity: ActivityRow): number {
  if (activity.execution_parameters === null) return Math.max(1, activity.series_count ?? 1);
  return Math.max(1, rowsOf(decodeParameters(activity)).length);
}

/** Rôle d'un membre de circuit porteur (`circuitRoleOf`) : 1 = Buy-in, 2 = Buy-out (Buy-in en AMRAP), ancien Passage. */
function roleOf(key: string, settings: Settings, index: number): "BUY_IN" | "TOUR" | "BUY_OUT" {
  const code = settings.circuitRole;
  if (code === 1) return "BUY_IN";
  if (code === 2) return key === "AMRAP" ? "BUY_IN" : "BUY_OUT";
  if (settings.passageOnce === 1) return index === 0 || key === "AMRAP" ? "BUY_IN" : "BUY_OUT";
  return "TOUR";
}

/** Bornes de saisie de l'objectif (`EXECUTION_BOUNDS`, figées) : 100 répétitions, 3 535 s. */
const TARGET_MAX = { REPETITIONS: 100, DURATION: 3535 } as const;
const AMRAP_DEFAULT_REST = 120;

export type Migration046BlockReason =
  | "FOR_TIME_SEQUENCE_LOADS_DIFFER"
  | "FOR_TIME_SEQUENCE_TARGET_NOT_NUMBER"
  | "FOR_TIME_SEQUENCE_TOTAL_OUT_OF_BOUNDS"
  | "FOR_TIME_SEQUENCE_REST_BETWEEN_SERIES"
  | "CARRIER_NATURE_UNEXPECTED"
  | "ALTERNATED_CIRCUIT_MIXED"
  | "ALTERNATED_CIRCUIT_SINGLE_EMOM"
  | "DATA_UNREADABLE";

/** Libellés français des causes (rapport de simulation, journal). */
export const MIGRATION_046_BLOCK_LABELS: Readonly<Record<Migration046BlockReason, string>> = {
  FOR_TIME_SEQUENCE_LOADS_DIFFER: "For time « à la suite » : séries d'un même mouvement de charges différentes (D-626 (4), arbitrage)",
  FOR_TIME_SEQUENCE_TARGET_NOT_NUMBER: "For time « à la suite » : objectif non chiffré (à renseigner ou à l'échec) parmi plusieurs séries, aucun total possible",
  FOR_TIME_SEQUENCE_TOTAL_OUT_OF_BOUNDS: "For time « à la suite » : total des séries au-delà de la borne de saisie (100 rép. ou 3 535 s)",
  FOR_TIME_SEQUENCE_REST_BETWEEN_SERIES: "For time « à la suite » : repos entre les séries non nul, joué aujourd'hui (non couvert par D-626, À CLARIFIER)",
  CARRIER_NATURE_UNEXPECTED: "Circuit porteur d'une nature que son format n'admet pas",
  ALTERNATED_CIRCUIT_MIXED: "Circuit alterné mêlant exercices formatés et autres exercices (D-620, cas bloquant du plan)",
  ALTERNATED_CIRCUIT_SINGLE_EMOM: "Circuit alterné d'un seul exercice EMOM, sans nom ni modèle d'origine",
  DATA_UNREADABLE: "Données illisibles (réglages ou paramètres)",
};

const CARRIER_NATURES: Readonly<Record<ElementKey, readonly string[]>> = { AMRAP: ["TOURS"], FOR_TIME: ["SERIES", "TOURS"], EMOM: ["TOURS"], DEATH_BY: ["TOURS", "SERIES"] };

type Block = { readonly elementId: string; readonly reason: Migration046BlockReason };

/** Séries totalisées (D-626 (4)) ; copie figée de `totalizedSeries`. */
function totalized(parameters: Parameters, mode: string): { readonly parameters: Parameters; readonly total: number | null } | { readonly blocked: Migration046BlockReason } {
  const rows = rowsOf(parameters);
  if (rows.length <= 1) return { parameters, total: null };
  const first = rows[0]!;
  if (rows.some((row) => row.loadKg !== first.loadKg)) return { blocked: "FOR_TIME_SEQUENCE_LOADS_DIFFER" };
  if (rows.some((row) => row.target?.kind !== "NUMBER" || typeof row.target.value !== "number")) return { blocked: "FOR_TIME_SEQUENCE_TARGET_NOT_NUMBER" };
  const total = rows.reduce((sum, row) => sum + (row.target.value ?? 0), 0);
  if (total > (mode === "DURATION" ? TARGET_MAX.DURATION : TARGET_MAX.REPETITIONS)) return { blocked: "FOR_TIME_SEQUENCE_TOTAL_OUT_OF_BOUNDS" };
  // Une seule série Identiques (forme normalisée d'une série unique, comme l'écriture du dépôt) ; clés dans l'ordre du sérialiseur.
  const series = { kind: "UNIFORM", count: 1, target: { kind: "NUMBER", value: total }, pauseSeconds: first.pauseSeconds, loadKg: first.loadKg, phaseDurations: (parameters.series as { phaseDurations?: unknown }).phaseDurations ?? [] };
  return { parameters: { ...parameters, series }, total };
}

// ---------------------------------------------------------------------------
// Plan d'une séance
// ---------------------------------------------------------------------------

type Place = { readonly tourId: string | null; readonly cycleId: string | null; readonly position: number };

type PlannedFormat = {
  readonly id: string;
  readonly place: Place;
  readonly key: ElementKey;
  readonly option: "IN_SEQUENCE" | "SHARED_INTERVAL" | null;
  readonly settings: Settings;
  readonly originModel: string | null;
  readonly name: string | null;
  readonly members: readonly { readonly activity: ActivityRow; readonly settings: Settings | null; readonly parameters?: Parameters; readonly total?: number | null }[];
};

type SessionPlan = {
  readonly formats: PlannedFormat[];
  /** Circuits supprimés (remplacés par un Format). */
  readonly removedTours: string[];
  /** Circuits gardés : nouveau `recovery_seconds` ; `clearFormat` : AMRAP à blocs, le circuit ne porte plus de format. */
  readonly tours: { readonly id: string; readonly recovery: number | null; readonly clearFormat: boolean }[];
  /** Points d'arrêt d'un circuit devenu Format, déplacés après lui (précision de D-626, « Réponse B ») : conteneur du circuit, rang + 1. */
  readonly movedStopPoints: { readonly tourId: string; readonly cycleId: string | null; readonly position: number; readonly atEnd: boolean }[];
  readonly changes: string[];
};

export type Migration046SessionReport = {
  readonly sessionId: string;
  readonly name: string;
  /** `MIGRATED` : au moins un Format créé ; `UNCHANGED` : aucun format (seule la récupération des circuits est reprise) ; `NOT_MIGRATED` : laissée intacte. */
  readonly status: "MIGRATED" | "UNCHANGED" | "NOT_MIGRATED";
  readonly blocks: readonly Block[];
  /** Transformations, en français (avant → après). */
  readonly changes: readonly string[];
  /** Identifiants des Formats créés. */
  readonly formatIds: readonly string[];
};

export type Migration046Report = { readonly sessions: readonly Migration046SessionReport[] };

export type Migration046Options = {
  /** Horodatage du journal (ISO 8601). */
  readonly now?: () => string;
  /** Identifiant d'un nouveau Format ; défaut : identifiant aléatoire de forme UUID tiré par SQLite. */
  readonly newId?: () => string;
};

const KEY_LABEL: Readonly<Record<ElementKey, string>> = { AMRAP: "AMRAP", FOR_TIME: "For time", EMOM: "EMOM", DEATH_BY: "Death by" };
const OPTION_LABEL = { IN_SEQUENCE: "« À la suite »", SHARED_INTERVAL: "« Dans chaque intervalle »" } as const;

function planSession(
  tours: readonly TourRow[],
  activities: readonly ActivityRow[],
  stopPoints: readonly StopPointRow[],
  cycles: readonly CycleRow[],
  movementName: (activity: ActivityRow) => string,
  newId: () => string,
): { readonly blocks: Block[] } | { readonly plan: SessionPlan } {
  const blocks: Block[] = [];
  const formats: PlannedFormat[] = [];
  const removedTours: string[] = [];
  const keptTours: { id: string; recovery: number | null; clearFormat: boolean }[] = [];
  const movedStopPoints: SessionPlan["movedStopPoints"] = [];
  const changes: string[] = [];
  const moveStopPoints = (tour: TourRow) => {
    const count = stopPoints.filter((point) => point.tour_id === tour.id).length;
    if (count === 0) return;
    // Taille du conteneur (rangs uniques, comptés avant transformation : un Format remplace un circuit au même rang).
    const siblings = (cycleId: string | null) =>
      activities.filter((row) => row.format_id === null && row.tour_id === null && row.cycle_id === cycleId).length +
      tours.filter((row) => row.cycle_id === cycleId).length +
      (cycleId === null ? cycles.length : 0);
    const cycle = tour.cycle_id === null ? null : cycles.find((row) => row.id === tour.cycle_id);
    const atEnd = tour.position + 1 >= siblings(tour.cycle_id) && (cycle === null || cycle === undefined || cycle.repeat_count <= 1);
    movedStopPoints.push({ tourId: tour.id, cycleId: tour.cycle_id, position: tour.position + 1, atEnd });
    changes.push(
      atEnd
        ? `Point d'arrêt dans ${circuitLabel(tour)} (${count}) → retiré : après le Format, aucun exercice ne le suit (RM-219 ; jamais joué)`
        : `Point d'arrêt dans ${circuitLabel(tour)} (${count}) → déplacé après le Format (précision de D-626)`,
    );
  };
  const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position;
  // Exercices déjà rattachés à un Format (base déjà migrée, ou écrite par le dépôt) : jamais repris.
  const free = activities.filter((activity) => activity.format_id === null);
  const membersOf = (tourId: string) => free.filter((activity) => activity.tour_id === tourId).sort(byPosition);
  const ownKey = (activity: ActivityRow): ElementKey | null => (isElementKey(activity.format_key) ? activity.format_key : null);
  const ownSettings = (activity: ActivityRow) => decodeSettings(activity.format_settings);
  const recoveryOf = (activity: ActivityRow | undefined) => (activity === undefined || activity.post_activity_recovery_present !== 1 ? null : activity.post_activity_recovery_seconds);
  const names = (rows: readonly ActivityRow[]) => rows.map(movementName).join(", ");
  const placeOf = (tour: TourRow): Place => ({ tourId: null, cycleId: tour.cycle_id, position: tour.position });
  const circuitLabel = (tour: TourRow) => (tour.name !== null ? `« ${tour.name} »` : `${tour.id}`);
  const handledActivities = new Set<string>();

  for (const tour of [...tours].sort(byPosition)) {
    const members = membersOf(tour.id);
    const carried = isElementKey(tour.format_key) ? tour.format_key : null;
    const block = (reason: Migration046BlockReason) => blocks.push({ elementId: tour.id, reason });
    if (carried !== null) {
      members.forEach((member) => handledActivities.add(member.id));
      if (!CARRIER_NATURES[carried].includes(tour.nature)) {
        block("CARRIER_NATURE_UNEXPECTED");
        continue;
      }
      const settings = decodeSettings(tour.format_settings);
      const memberSettings = members.map((member) => (ownKey(member) !== null ? ownSettings(member) : null));
      const origin = { originModel: tour.origin_model ?? carried, name: tour.name };
      const asMembers = (extra?: (member: ActivityRow, index: number) => Partial<PlannedFormat["members"][number]>) =>
        members.map((activity, index) => ({ activity, settings: memberSettings[index] ?? null, ...(extra?.(activity, index) ?? {}) }));
      switch (carried) {
        case "AMRAP": {
          const container = defined({ durationSeconds: num(settings, "blockSeconds") });
          const rest = num(settings, "restBetweenBlocksSeconds");
          if (tour.repeat_count <= 1 && ((rest ?? 0) === 0 || rest === AMRAP_DEFAULT_REST)) {
            formats.push({ id: tour.id, place: placeOf(tour), key: "AMRAP", option: null, settings: container, ...origin, members: asMembers() });
            removedTours.push(tour.id);
            moveStopPoints(tour);
            changes.push(`Circuit AMRAP ${circuitLabel(tour)} (1 bloc${(rest ?? 0) > 0 ? `, repos ${rest} s supprimé` : ""}) → Format AMRAP seul [${names(members)}]`);
          } else {
            const id = newId();
            formats.push({ id, place: { tourId: tour.id, cycleId: null, position: 0 }, key: "AMRAP", option: null, settings: container, originModel: "AMRAP", name: null, members: asMembers() });
            keptTours.push({ id: tour.id, recovery: rest ?? null, clearFormat: true });
            moveStopPoints(tour);
            changes.push(`Circuit AMRAP ${circuitLabel(tour)} (${tour.repeat_count} blocs, repos ${rest ?? 0} s) → circuit groupé de ${tour.repeat_count} tours contenant un Format AMRAP [${names(members)}], récupération du circuit ${rest ?? 0} s`);
          }
          break;
        }
        case "FOR_TIME": {
          const container = defined({ rounds: tour.repeat_count, restBetweenRoundsSeconds: num(settings, "restBetweenRoundsSeconds"), timeCapSeconds: num(settings, "timeCapSeconds") });
          if (tour.nature !== "TOURS") {
            formats.push({ id: tour.id, place: placeOf(tour), key: "FOR_TIME", option: null, settings: container, ...origin, members: asMembers() });
            removedTours.push(tour.id);
            moveStopPoints(tour);
            changes.push(`For time en alternance ${circuitLabel(tour)} (${tour.repeat_count} tours) → Format For time [${names(members)}]`);
            break;
          }
          const rest = num(settings, "restBetweenRoundsSeconds") ?? 0;
          const played = members.reduce((sum, member, index) => sum + (roleOf("FOR_TIME", memberSettings[index] ?? {}, index) === "TOUR" ? seriesCountOf(member) : 0), 0);
          if (rest > 0 && played > 1) {
            block("FOR_TIME_SEQUENCE_REST_BETWEEN_SERIES");
            continue;
          }
          const collapsed = members.map((member) => totalized(decodeParameters(member), member.execution_mode));
          const refused = collapsed.find((outcome): outcome is { blocked: Migration046BlockReason } => "blocked" in outcome);
          if (refused !== undefined) {
            block(refused.blocked);
            continue;
          }
          const ok = collapsed as { parameters: Parameters; total: number | null }[];
          formats.push({
            id: tour.id,
            place: placeOf(tour),
            key: "FOR_TIME",
            option: null,
            settings: { ...container, rounds: 1 },
            ...origin,
            members: asMembers((_activity, index) => ({ parameters: ok[index]!.parameters, total: ok[index]!.total })),
          });
          removedTours.push(tour.id);
            moveStopPoints(tour);
          const detail = members
            .map((member, index) => {
              const total = ok[index]!.total;
              return total === null ? movementName(member) : `${movementName(member)} : ${rowsOf(decodeParameters(member)).map((row) => row.target.value).join("-")} → ${total}`;
            })
            .join(" ; ");
          changes.push(`For time « à la suite » ${circuitLabel(tour)} (${tour.repeat_count} tours) → un Format For time à un tour [${detail}]`);
          break;
        }
        case "EMOM": {
          const container = defined({ intervalSeconds: num(settings, "windowSeconds"), intervalsSeconds: list(settings, "windowsSeconds"), rounds: tour.repeat_count });
          formats.push({ id: tour.id, place: placeOf(tour), key: "EMOM", option: "SHARED_INTERVAL", settings: container, ...origin, members: asMembers() });
          removedTours.push(tour.id);
            moveStopPoints(tour);
          changes.push(`EMOM « dans chaque intervalle » ${circuitLabel(tour)} (${tour.repeat_count} tours) → Format EMOM ${OPTION_LABEL.SHARED_INTERVAL} [${names(members)}]`);
          break;
        }
        case "DEATH_BY": {
          const alternated = tour.nature === "SERIES";
          const container = alternated ? defined({ intervalSeconds: num(memberSettings[0] ?? {}, "intervalSeconds") }) : defined({ intervalSeconds: num(settings, "windowSeconds") });
          const option = alternated ? "IN_SEQUENCE" : "SHARED_INTERVAL";
          formats.push({ id: tour.id, place: placeOf(tour), key: "DEATH_BY", option, settings: container, ...origin, members: asMembers() });
          removedTours.push(tour.id);
            moveStopPoints(tour);
          changes.push(`Death by ${alternated ? "en alternance" : "« dans chaque intervalle »"} ${circuitLabel(tour)} → Format Death by ${OPTION_LABEL[option]} [${names(members)}]`);
          break;
        }
      }
      continue;
    }
    const formatted = members.filter((member) => ownKey(member) !== null);
    if (tour.nature === "SERIES" && formatted.length > 0) {
      members.forEach((member) => handledActivities.add(member.id));
      if (formatted.length !== members.length || members.some((member) => ownKey(member) !== "EMOM")) {
        block("ALTERNATED_CIRCUIT_MIXED");
        continue;
      }
      if (members.length === 1 && tour.origin_model === null && tour.name === null) {
        block("ALTERNATED_CIRCUIT_SINGLE_EMOM");
        continue;
      }
      const first = ownSettings(members[0]!);
      formats.push({
        id: tour.id,
        place: placeOf(tour),
        key: "EMOM",
        option: "IN_SEQUENCE",
        settings: defined({ intervalSeconds: num(first, "intervalSeconds"), rounds: tour.repeat_count }),
        originModel: tour.origin_model,
        name: tour.name,
        members: members.map((activity) => ({ activity, settings: ownSettings(activity) })),
      });
      removedTours.push(tour.id);
            moveStopPoints(tour);
      changes.push(`Circuit alterné d'exercices EMOM ${circuitLabel(tour)} (${tour.repeat_count} tours) → Format EMOM ${OPTION_LABEL.IN_SEQUENCE} [${names(members)}]`);
      continue;
    }
    // Circuit standard : gardé ; Q8 : récupération du circuit = celle de son dernier exercice (tous rattachements compris).
    const all = activities.filter((activity) => activity.tour_id === tour.id).sort(byPosition);
    keptTours.push({ id: tour.id, recovery: tour.recovery_seconds ?? recoveryOf(all[all.length - 1]), clearFormat: false });
  }

  // Règle 3 : exercices formatés autonomes restants (niveau principal, cycle, circuit standard) → Formats à un mouvement.
  for (const activity of free) {
    if (handledActivities.has(activity.id)) continue;
    const key = ownKey(activity);
    if (key === null) continue;
    const settings = ownSettings(activity);
    const rounds = seriesCountOf(activity);
    let container: Settings;
    let option: PlannedFormat["option"];
    let member: Settings;
    switch (key) {
      case "AMRAP": {
        const { durationSeconds: _duration, ...rest } = settings;
        container = defined({ durationSeconds: num(settings, "durationSeconds") });
        option = null;
        member = rest;
        break;
      }
      case "FOR_TIME": {
        const { timeCapSeconds: _cap, ...rest } = settings;
        container = defined({ rounds, timeCapSeconds: num(settings, "timeCapSeconds") });
        option = null;
        member = rest;
        break;
      }
      case "EMOM":
        container = defined({ intervalSeconds: num(settings, "intervalSeconds"), intervalsSeconds: list(settings, "intervalsSeconds"), rounds });
        option = "IN_SEQUENCE";
        member = settings;
        break;
      case "DEATH_BY":
        container = defined({ intervalSeconds: num(settings, "intervalSeconds") });
        option = "IN_SEQUENCE";
        member = settings;
        break;
    }
    formats.push({
      id: newId(),
      place: { tourId: activity.tour_id, cycleId: activity.cycle_id, position: activity.position },
      key,
      option,
      settings: container,
      originModel: null,
      name: null,
      members: [{ activity, settings: member }],
    });
    const where = activity.tour_id !== null ? " (dans un circuit)" : activity.cycle_id !== null ? " (dans un cycle)" : "";
    changes.push(`Exercice ${KEY_LABEL[key]} ${movementName(activity)}${where} → Format ${KEY_LABEL[key]} à un mouvement${option !== null ? ` ${OPTION_LABEL[option]}` : ""}`);
  }
  return blocks.length > 0 ? { blocks } : { plan: { formats, removedTours, tours: keptTours, movedStopPoints, changes } };
}

// ---------------------------------------------------------------------------
// Application
// ---------------------------------------------------------------------------

async function sqlUuid(transaction: Database): Promise<string> {
  const row = await transaction.getFirstAsync<{ hex: string }>("SELECT lower(hex(randomblob(16))) AS hex");
  const hex = row!.hex;
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${((parseInt(hex[16]!, 16) & 0x3) | 0x8).toString(16)}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

/** Valeurs scalaires d'un exercice aux séries totalisées (projection unique, comme `projectScalars`). */
function scalarColumns(parameters: Parameters, mode: string): { readonly duration: number | null; readonly repetitions: number | null; readonly pause: number } {
  const first = rowsOf(parameters)[0]!;
  const value = first.target.kind === "NUMBER" && (first.target.value ?? 0) > 0 ? (first.target.value as number) : null;
  return { duration: mode === "DURATION" ? value : null, repetitions: mode === "REPETITIONS" ? value : null, pause: first.pauseSeconds };
}

/**
 * Applique la migration 046 dans la transaction fournie (schéma, puis transformation de chaque séance). Rend le compte rendu par
 * séance (utilisé par l'outil de simulation).
 */
export async function applyMigration046(transaction: Database, options: Migration046Options = {}): Promise<Migration046Report> {
  await applyMigration046Schema(transaction);
  const now = options.now ?? (() => new Date().toISOString());
  const sessions = await transaction.getAllAsync<SessionRow>("SELECT id, name FROM sessions ORDER BY created_at, id");
  const tours = await transaction.getAllAsync<TourRow>(
    "SELECT id, session_id, cycle_id, position, repeat_count, nature, format_key, format_settings, origin_model, name, recovery_seconds FROM tours",
  );
  const activities = await transaction.getAllAsync<ActivityRow>(
    `SELECT id, session_id, tour_id, cycle_id, format_id, position, type, execution_mode, execution_parameters, series_count,
            post_activity_recovery_seconds, post_activity_recovery_present, format_key, format_settings, source_movement_id
     FROM activities`,
  );
  const cycles = await transaction.getAllAsync<CycleRow>("SELECT id, session_id, repeat_count FROM cycles");
  const stopPoints = await transaction.getAllAsync<StopPointRow>("SELECT id, session_id, tour_id, cycle_id, position FROM session_stop_points ORDER BY rowid");
  const movements = new Map((await transaction.getAllAsync<{ id: string; name: string }>("SELECT id, name FROM movements")).map((row) => [row.id, row.name]));
  const movementName = (activity: ActivityRow) => movements.get(activity.source_movement_id) ?? activity.source_movement_id;
  const activityCountBefore = activities.length;

  // Identifiants tirés à l'avance (aucune requête pendant le plan, fonction pure par séance).
  const pool: string[] = [];
  const newId = options.newId ?? (() => {
    const id = pool.shift();
    if (id === undefined) throw new Error("migration046: identifier pool exhausted");
    return id;
  });
  const reports: Migration046SessionReport[] = [];
  for (const session of sessions) {
    const own = <T extends { readonly session_id: string }>(rows: readonly T[]) => rows.filter((row) => row.session_id === session.id);
    const sessionActivities = own(activities);
    if (options.newId === undefined) {
      pool.length = 0;
      for (let index = 0; index < sessionActivities.length + own(tours).length; index += 1) pool.push(await sqlUuid(transaction));
    }
    let outcome: ReturnType<typeof planSession>;
    try {
      outcome = planSession(own(tours), sessionActivities, own(stopPoints), own(cycles), movementName, newId);
    } catch (error) {
      if (!(error instanceof UnreadableData)) throw error;
      outcome = { blocks: [{ elementId: session.id, reason: "DATA_UNREADABLE" }] };
    }
    if ("blocks" in outcome) {
      for (const block of outcome.blocks) {
        await transaction.runAsync("INSERT OR IGNORE INTO format_migration_issues (session_id, element_id, reason, recorded_at) VALUES (?, ?, ?, ?)", [
          session.id,
          block.elementId,
          block.reason,
          now(),
        ]);
      }
      reports.push({ sessionId: session.id, name: session.name, status: "NOT_MIGRATED", blocks: outcome.blocks, changes: [], formatIds: [] });
      continue;
    }
    const { plan } = outcome;
    for (const format of plan.formats) {
      await transaction.runAsync(
        `INSERT INTO formats (id, session_id, tour_id, cycle_id, position, format_key, format_option, format_settings, origin_model, name)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          format.id,
          session.id,
          format.place.tourId,
          format.place.cycleId,
          format.place.position,
          format.key,
          format.option,
          encodeMigration046Settings(format.settings),
          format.originModel,
          format.name,
        ],
      );
      for (const [rank, member] of format.members.entries()) {
        // Réglages de membre : ceux de l'exercice (réglages propres au conteneur retirés) ; un membre sans format garde ses colonnes.
        if (member.settings === null) {
          await transaction.runAsync("UPDATE activities SET format_id = ?, tour_id = NULL, cycle_id = NULL, position = ? WHERE id = ? AND session_id = ?", [
            format.id,
            rank,
            member.activity.id,
            session.id,
          ]);
        } else {
          await transaction.runAsync(
            "UPDATE activities SET format_id = ?, tour_id = NULL, cycle_id = NULL, position = ?, format_settings = ? WHERE id = ? AND session_id = ?",
            [format.id, rank, encodeMigration046Settings(member.settings), member.activity.id, session.id],
          );
        }
        if (member.parameters !== undefined && member.total !== null && member.total !== undefined) {
          const scalars = scalarColumns(member.parameters, member.activity.execution_mode);
          await transaction.runAsync(
            "UPDATE activities SET execution_parameters = ?, series_count = 1, duration_seconds = ?, repetition_count = ?, pause_seconds = ? WHERE id = ? AND session_id = ?",
            [JSON.stringify(member.parameters), scalars.duration, scalars.repetitions, scalars.pause, member.activity.id, session.id],
          );
        }
      }
    }
    // Points d'arrêt déplacés avant la suppression du circuit (qui les emporterait) ; un Point déjà présent à l'arrivée est gardé seul.
    for (const move of plan.movedStopPoints) {
      const inside = own(stopPoints).filter((point) => point.tour_id === move.tourId);
      const occupied = own(stopPoints).some((point) => point.tour_id === null && (point.cycle_id ?? null) === move.cycleId && point.position === move.position);
      for (const [index, point] of inside.entries()) {
        if (index === 0 && !occupied && !move.atEnd) {
          await transaction.runAsync("UPDATE session_stop_points SET tour_id = NULL, cycle_id = ?, position = ? WHERE id = ?", [move.cycleId, move.position, point.id]);
        } else {
          await transaction.runAsync("DELETE FROM session_stop_points WHERE id = ?", [point.id]);
        }
      }
    }
    for (const id of plan.removedTours) {
      await transaction.runAsync("DELETE FROM tours WHERE id = ? AND session_id = ?", [id, session.id]);
    }
    for (const tour of plan.tours) {
      if (tour.clearFormat) {
        await transaction.runAsync("UPDATE tours SET format_key = NULL, format_settings = NULL, nature = 'TOURS', recovery_seconds = ? WHERE id = ? AND session_id = ?", [
          tour.recovery,
          tour.id,
          session.id,
        ]);
      } else if (tour.recovery !== null) {
        await transaction.runAsync("UPDATE tours SET recovery_seconds = ? WHERE id = ? AND session_id = ? AND recovery_seconds IS NULL", [tour.recovery, tour.id, session.id]);
      }
    }
    reports.push({
      sessionId: session.id,
      name: session.name,
      status: plan.formats.length > 0 ? "MIGRATED" : "UNCHANGED",
      blocks: [],
      changes: plan.changes,
      formatIds: plan.formats.map((format) => format.id),
    });
  }

  // Contrôles : aucun exercice perdu ; clés étrangères des tables touchées intactes ; un seul conteneur par exercice.
  const after = await transaction.getFirstAsync<{ count: number }>("SELECT COUNT(*) AS count FROM activities");
  if ((after?.count ?? 0) !== activityCountBefore) throw new Error(`migration046: activity count changed (${activityCountBefore} → ${after?.count ?? 0})`);
  const violations = (await transaction.getAllAsync<{ table: string }>("PRAGMA foreign_key_check")).filter((row) => ["formats", "activities", "tours", "format_migration_issues"].includes(row.table));
  if (violations.length > 0) throw new Error(`migration046: foreign_key_check is not empty (${violations.length})`);
  const misplaced = await transaction.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) AS count FROM activities JOIN formats ON formats.id = activities.format_id
     WHERE activities.session_id <> formats.session_id OR activities.tour_id IS NOT NULL OR activities.cycle_id IS NOT NULL`,
  );
  if ((misplaced?.count ?? 0) > 0) throw new Error("migration046: format members outside their format");
  return { sessions: reports };
}
