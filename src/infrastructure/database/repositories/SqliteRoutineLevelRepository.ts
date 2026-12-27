import type {
  LevelEvent,
  LevelEventKind,
  PlanningTracked,
  RoutineLevelRepository,
  RoutineLevelsSnapshot,
  RoutineLevelState,
  StoredLevelPassage,
  TrackedParameter,
} from "@/domain/planning/RoutineLevelRepository";
import type { LevelScheduleSegment, Weekday } from "@/domain/planning/Routine";
import type { LevelNature, LevelNatureChange, LevelPassageOrigin, LevelPassUnit, RoutineLevel } from "@/domain/planning/routineLevels";

import type { Database } from "../Database";

type LevelRow = {
  id: string;
  routine_id: string;
  position: number;
  name: string | null;
  pass_value: number | null;
  pass_unit: string | null;
  phase_id: string | null;
  repetition_json?: string | null;
  weekdays_json?: string | null;
};
type ParameterRow = {
  id: string;
  routine_id: string;
  session_id: string;
  element_id: string;
  parameter_key: string;
  added_on: string;
  last_reference_json: string | null;
  position: number;
};
type NatureRow = { effective_from: string; nature: string };
type ValueRow = { level_id: string; parameter_id: string; value_json: string };
type PassageRow = { level_id: string; effective_on: string; noted_at: string; origin: string; reference_json: string | null };
type EventRow = { id: string; routine_id: string; kind: string; execution_id: string | null; payload_json: string; at: string };

const parse = (json: string | null): unknown => (json === null ? null : (JSON.parse(json) as unknown));
const PASS_UNITS: readonly LevelPassUnit[] = ["DAY", "WEEK", "SESSION"];

/** D-713 (migration 073) : répétition et jours propres d'un palier ; illisibles ou absents : Réf. */
function levelPlanningOf(row: LevelRow): Pick<RoutineLevel, "repetition" | "weekdays"> {
  const repetition = parse(row.repetition_json ?? null) as { unit?: unknown; every?: unknown } | null;
  const weekdays = parse(row.weekdays_json ?? null);
  return {
    ...(repetition !== null && (repetition.unit === "DAY" || repetition.unit === "WEEK") && typeof repetition.every === "number" ? { repetition: { unit: repetition.unit, every: repetition.every } } : {}),
    ...(Array.isArray(weekdays) && weekdays.length > 0 && weekdays.every((day) => Number.isInteger(day) && day >= 1 && day <= 7) ? { weekdays: weekdays as Weekday[] } : {}),
  };
}

/** D-713 : planification datée lue (`routine_level_schedules`) ; illisible : aucune. */
export function parseLevelSchedule(value: string | null): LevelScheduleSegment[] {
  const parsed = parse(value);
  if (!Array.isArray(parsed)) return [];
  return parsed.flatMap((item): LevelScheduleSegment[] => {
    if (item === null || typeof item !== "object" || typeof (item as { from?: unknown }).from !== "string") return [];
    const raw = item as { from: string; unit?: unknown; every?: unknown; weekdays?: unknown };
    return [
      {
        from: raw.from,
        ...((raw.unit === "DAY" || raw.unit === "WEEK") && typeof raw.every === "number" ? { unit: raw.unit, every: raw.every } : {}),
        ...(Array.isArray(raw.weekdays) && raw.weekdays.length > 0 ? { weekdays: raw.weekdays as Weekday[] } : {}),
      },
    ];
  });
}
const NATURES: readonly LevelNature[] = ["MANUAL", "DURATION", "SESSIONS", "PHASE_TRANSITION"];
const ORIGINS: readonly LevelPassageOrigin[] = ["START", "RULE", "MANUAL"];
const KINDS: readonly LevelEventKind[] = ["ACTIVE_EDITED", "ALIGNED", "PARAMETER_DROPPED"];

/**
 * Hermann, 21/12/2026 (recette, point 4) : paramètres de Planification suivis, enregistrés comme des paramètres suivis sans séance
 * (séance vide, élément « PLANNING ») ; jamais rendus parmi les paramètres des éléments. Choix technique : aucune migration.
 */
const PLANNING_SESSION = "";
const PLANNING_ELEMENT = "PLANNING";
const PLANNING_KEYS = { repetition: "REPETITION", weekdays: "WEEKDAYS" } as const;
const isPlanningRow = (row: { readonly session_id: string; readonly element_id: string }) => row.session_id === PLANNING_SESSION && row.element_id === PLANNING_ELEMENT;

/** Paliers des routines (migration 061). Les écritures se font dans la transaction de l'appelant lorsqu'il en ouvre une (T3). */
/**
 * Tables des paliers d'une routine, clé primaire et sélection des lignes d'un ensemble de routines (`?` répété). Ordre : celui
 * des insertions (clés étrangères) ; les suppressions se font à rebours.
 */
const LEVEL_TABLES: readonly { readonly name: string; readonly key: readonly string[]; readonly where: (marks: string) => string }[] = [
  { name: "routine_levels", key: ["id"], where: (marks) => `routine_id IN (${marks})` },
  { name: "routine_tracked_parameters", key: ["id"], where: (marks) => `routine_id IN (${marks})` },
  { name: "routine_level_values", key: ["level_id", "parameter_id"], where: (marks) => `level_id IN (SELECT id FROM routine_levels WHERE routine_id IN (${marks}))` },
  { name: "routine_level_natures", key: ["routine_id", "effective_from"], where: (marks) => `routine_id IN (${marks})` },
  { name: "routine_level_passages", key: ["routine_id", "level_id"], where: (marks) => `routine_id IN (${marks})` },
  { name: "routine_level_events", key: ["id"], where: (marks) => `routine_id IN (${marks})` },
  // D-713 : planification datée (créneaux par palier), annulée avec les paliers.
  { name: "routine_level_schedules", key: ["routine_id"], where: (marks) => `routine_id IN (${marks})` },
];

export class SqliteRoutineLevelRepository implements RoutineLevelRepository {
  constructor(private readonly database: Database) {}

  async snapshot(routineIds: readonly string[]): Promise<RoutineLevelsSnapshot> {
    const tables: Record<string, readonly Record<string, unknown>[]> = {};
    if (routineIds.length === 0) return { routineIds, tables };
    const marks = routineIds.map(() => "?").join(", ");
    for (const table of LEVEL_TABLES) tables[table.name] = await this.database.getAllAsync<Record<string, unknown>>(`SELECT * FROM ${table.name} WHERE ${table.where(marks)}`, [...routineIds]);
    return { routineIds, tables };
  }

  /**
   * Retour à l'instantané, dans la transaction de l'appelant : lignes ajoutées depuis supprimées (à rebours), lignes de l'instantané
   * rétablies en place (`ON CONFLICT … DO UPDATE`, sans suppression : les références vers un palier existant sont conservées).
   */
  async restore(snapshot: RoutineLevelsSnapshot): Promise<void> {
    if (snapshot.routineIds.length === 0) return;
    const marks = snapshot.routineIds.map(() => "?").join(", ");
    const keyOf = (key: readonly string[], row: Record<string, unknown>) => JSON.stringify(key.map((column) => row[column]));
    for (const table of [...LEVEL_TABLES].reverse()) {
      const kept = new Set((snapshot.tables[table.name] ?? []).map((row) => keyOf(table.key, row)));
      const current = await this.database.getAllAsync<Record<string, unknown>>(`SELECT ${table.key.join(", ")} FROM ${table.name} WHERE ${table.where(marks)}`, [...snapshot.routineIds]);
      for (const row of current) {
        if (kept.has(keyOf(table.key, row))) continue;
        await this.database.runAsync(`DELETE FROM ${table.name} WHERE ${table.key.map((column) => `${column} = ?`).join(" AND ")}`, table.key.map((column) => row[column] as string));
      }
    }
    for (const table of LEVEL_TABLES) {
      for (const row of snapshot.tables[table.name] ?? []) {
        const columns = Object.keys(row);
        const others = columns.filter((column) => !table.key.includes(column));
        const update = others.length === 0 ? "NOTHING" : `UPDATE SET ${others.map((column) => `${column} = excluded.${column}`).join(", ")}`;
        await this.database.runAsync(
          `INSERT INTO ${table.name} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")}) ON CONFLICT(${table.key.join(", ")}) DO ${update}`,
          columns.map((column) => row[column] as string | number | null),
        );
      }
    }
  }

  async schedule(routineId: string): Promise<readonly LevelScheduleSegment[]> {
    const row = await this.database.getFirstAsync<{ segments_json: string }>("SELECT segments_json FROM routine_level_schedules WHERE routine_id = ?", [routineId]);
    return parseLevelSchedule(row?.segments_json ?? null);
  }

  async setSchedule(routineId: string, segments: readonly LevelScheduleSegment[]): Promise<void> {
    if (segments.length === 0) {
      await this.database.runAsync("DELETE FROM routine_level_schedules WHERE routine_id = ?", [routineId]);
      return;
    }
    await this.database.runAsync(
      "INSERT INTO routine_level_schedules (routine_id, segments_json) VALUES (?, ?) ON CONFLICT(routine_id) DO UPDATE SET segments_json = excluded.segments_json",
      [routineId, JSON.stringify(segments)],
    );
  }

  async load(routineId: string): Promise<RoutineLevelState> {
    const levels = await this.database.getAllAsync<LevelRow>("SELECT * FROM routine_levels WHERE routine_id = ? ORDER BY position", [routineId]);
    const natures = await this.database.getAllAsync<NatureRow>(
      "SELECT effective_from, nature FROM routine_level_natures WHERE routine_id = ? ORDER BY effective_from",
      [routineId],
    );
    const allParameters = await this.database.getAllAsync<ParameterRow>("SELECT * FROM routine_tracked_parameters WHERE routine_id = ? ORDER BY position", [routineId]);
    const values = await this.database.getAllAsync<ValueRow>(
      "SELECT v.level_id, v.parameter_id, v.value_json FROM routine_level_values v JOIN routine_levels l ON l.id = v.level_id WHERE l.routine_id = ?",
      [routineId],
    );
    const passages = await this.database.getAllAsync<PassageRow>(
      "SELECT level_id, effective_on, noted_at, origin, reference_json FROM routine_level_passages WHERE routine_id = ? ORDER BY effective_on, noted_at",
      [routineId],
    );
    return levelStateOf(levels, natures, allParameters, values, passages);
  }

  /**
   * Règle de performance des listes (Hermann, 27/12/2026 : « La performance s'est dégradée sérieusement sur l'ensemble […] de
   * l'affichage des listes ») : états de plusieurs routines en cinq lectures (`IN (…)`), chacun identique à `load` ; une routine sans
   * palier a son état vide. [Une lecture `load` par routine (Agenda, Journal) — remplacé ; choix technique.]
   */
  async loadMany(routineIds: readonly string[]): Promise<ReadonlyMap<string, RoutineLevelState>> {
    const ids = [...new Set(routineIds)];
    const result = new Map<string, RoutineLevelState>();
    if (ids.length === 0) return result;
    const marks = ids.map(() => "?").join(", ");
    const levels = await this.database.getAllAsync<LevelRow>(`SELECT * FROM routine_levels WHERE routine_id IN (${marks}) ORDER BY routine_id, position`, ids);
    const natures = await this.database.getAllAsync<{ routine_id: string; effective_from: string; nature: string }>(
      `SELECT routine_id, effective_from, nature FROM routine_level_natures WHERE routine_id IN (${marks}) ORDER BY routine_id, effective_from`,
      ids,
    );
    const allParameters = await this.database.getAllAsync<ParameterRow>(`SELECT * FROM routine_tracked_parameters WHERE routine_id IN (${marks}) ORDER BY routine_id, position`, ids);
    const values = await this.database.getAllAsync<{ routine_id: string; level_id: string; parameter_id: string; value_json: string }>(
      `SELECT l.routine_id, v.level_id, v.parameter_id, v.value_json FROM routine_level_values v JOIN routine_levels l ON l.id = v.level_id WHERE l.routine_id IN (${marks})`,
      ids,
    );
    const passages = await this.database.getAllAsync<PassageRow & { routine_id: string }>(
      `SELECT routine_id, level_id, effective_on, noted_at, origin, reference_json FROM routine_level_passages WHERE routine_id IN (${marks}) ORDER BY routine_id, effective_on, noted_at`,
      ids,
    );
    const group = <T extends { readonly routine_id: string }>(rows: readonly T[]) => {
      const byRoutine = new Map<string, T[]>();
      for (const row of rows) {
        const list = byRoutine.get(row.routine_id);
        if (list === undefined) byRoutine.set(row.routine_id, [row]);
        else list.push(row);
      }
      return byRoutine;
    };
    const [levelsOf, naturesOf, parametersOf, valuesOf, passagesOf] = [group(levels), group(natures), group(allParameters), group(values), group(passages)];
    for (const id of ids) result.set(id, levelStateOf(levelsOf.get(id) ?? [], naturesOf.get(id) ?? [], parametersOf.get(id) ?? [], valuesOf.get(id) ?? [], passagesOf.get(id) ?? []));
    return result;
  }

  /** Règle de performance (27/12/2026) : `executionLevels` de plusieurs routines en une lecture ; routine sans exécution : table vide. */
  async executionLevelsMany(routineIds: readonly string[]): Promise<ReadonlyMap<string, ReadonlyMap<string, string>>> {
    const ids = [...new Set(routineIds)];
    const result = new Map<string, Map<string, string>>(ids.map((id) => [id, new Map<string, string>()]));
    if (ids.length === 0) return result;
    const rows = await this.database.getAllAsync<{ routine_id: string; id: string; level_id: string }>(
      `SELECT link.routine_id, e.id, e.level_id FROM occurrence_executions link JOIN executions e ON e.id = link.execution_id WHERE link.routine_id IN (${ids.map(() => "?").join(", ")}) AND e.level_id IS NOT NULL`,
      ids,
    );
    for (const row of rows) result.get(row.routine_id)?.set(row.id, row.level_id);
    return result;
  }

  /** Règle de performance (27/12/2026) : paliers figés des créneaux de plusieurs routines, par routine puis par clé d'occurrence. */
  async occurrenceLevelsMany(routineIds: readonly string[]): Promise<ReadonlyMap<string, ReadonlyMap<string, string | null>>> {
    const ids = [...new Set(routineIds)];
    const result = new Map<string, Map<string, string | null>>(ids.map((id) => [id, new Map<string, string | null>()]));
    if (ids.length === 0) return result;
    const rows = await this.database.getAllAsync<{ routine_id: string; occurrence_key: string; level_id: string | null }>(
      `SELECT routine_id, occurrence_key, level_id FROM routine_occurrence_levels WHERE routine_id IN (${ids.map(() => "?").join(", ")})`,
      ids,
    );
    for (const row of rows) result.get(row.routine_id)?.set(row.occurrence_key, row.level_id);
    return result;
  }

  async routinesWithLevels(): Promise<readonly string[]> {
    const rows = await this.database.getAllAsync<{ routine_id: string }>("SELECT DISTINCT routine_id FROM routine_levels");
    return rows.map((row) => row.routine_id);
  }

  async clearVanishedPhases(routineIds: readonly string[], phaseIds: readonly string[]): Promise<number> {
    if (routineIds.length === 0) return 0;
    const routines = routineIds.map(() => "?").join(", ");
    const kept = phaseIds.length === 0 ? "" : ` AND phase_id NOT IN (${phaseIds.map(() => "?").join(", ")})`;
    const result = await this.database.runAsync(
      `UPDATE routine_levels SET phase_id = NULL WHERE phase_id IS NOT NULL AND routine_id IN (${routines})${kept}
         AND id NOT IN (SELECT level_id FROM routine_level_passages WHERE routine_id IN (${routines}))`,
      [...routineIds, ...phaseIds, ...routineIds],
    );
    return result.changes;
  }

  async saveMatrix(
    routineId: string,
    matrix: {
      readonly levels: readonly RoutineLevel[];
      readonly parameters: readonly TrackedParameter[];
      readonly values: ReadonlyMap<string, ReadonlyMap<string, unknown>>;
      readonly planningTracked?: PlanningTracked;
    },
    createdAt: string,
  ): Promise<void> {
    const keepLevels = new Set(matrix.levels.map((level) => level.id));
    const keepParameters = new Set(matrix.parameters.map((parameter) => parameter.id));
    const existingLevels = await this.database.getAllAsync<{ id: string }>("SELECT id FROM routine_levels WHERE routine_id = ?", [routineId]);
    for (const row of existingLevels) if (!keepLevels.has(row.id)) await this.database.runAsync("DELETE FROM routine_levels WHERE id = ?", [row.id]);
    const existingParameters = await this.database.getAllAsync<{ id: string; session_id: string; element_id: string }>(
      "SELECT id, session_id, element_id FROM routine_tracked_parameters WHERE routine_id = ?",
      [routineId],
    );
    for (const row of existingParameters) {
      // Paramètres de Planification : remplacés seulement lorsque la matrice les donne.
      if (isPlanningRow(row) ? matrix.planningTracked !== undefined : !keepParameters.has(row.id)) await this.database.runAsync("DELETE FROM routine_tracked_parameters WHERE id = ?", [row.id]);
    }
    for (const level of matrix.levels) {
      await this.database.runAsync(
        `INSERT INTO routine_levels (id, routine_id, position, name, pass_value, pass_unit, phase_id, repetition_json, weekdays_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET position = excluded.position, name = excluded.name, pass_value = excluded.pass_value, pass_unit = excluded.pass_unit, phase_id = excluded.phase_id,
         repetition_json = excluded.repetition_json, weekdays_json = excluded.weekdays_json`,
        [
          level.id,
          routineId,
          level.position,
          level.name,
          level.passValue !== null && level.passValue < 1 ? null : level.passValue,
          level.passUnit,
          level.startPhaseId ?? null,
          level.repetition == null ? null : JSON.stringify({ unit: level.repetition.unit, every: level.repetition.every }),
          level.weekdays == null || level.weekdays.length === 0 ? null : JSON.stringify([...level.weekdays].sort((a, b) => a - b)),
          createdAt,
        ],
      );
    }
    for (const parameter of matrix.parameters) {
      await this.database.runAsync(
        `INSERT INTO routine_tracked_parameters (id, routine_id, session_id, element_id, parameter_key, added_on, last_reference_json, position)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET last_reference_json = excluded.last_reference_json, position = excluded.position`,
        [
          parameter.id,
          routineId,
          parameter.sessionId,
          parameter.elementId,
          parameter.parameterKey,
          parameter.addedOn,
          parameter.lastReference === null || parameter.lastReference === undefined ? null : JSON.stringify(parameter.lastReference),
          parameter.position,
        ],
      );
    }
    for (const kind of ["repetition", "weekdays"] as const) {
      if (matrix.planningTracked?.[kind] !== true) continue;
      await this.database.runAsync(
        `INSERT INTO routine_tracked_parameters (id, routine_id, session_id, element_id, parameter_key, added_on, last_reference_json, position) VALUES (?, ?, ?, ?, ?, ?, NULL, 0)`,
        [`${routineId}|${PLANNING_ELEMENT}|${PLANNING_KEYS[kind]}`, routineId, PLANNING_SESSION, PLANNING_ELEMENT, PLANNING_KEYS[kind], createdAt.slice(0, 10)],
      );
    }
    await this.database.runAsync("DELETE FROM routine_level_values WHERE level_id IN (SELECT id FROM routine_levels WHERE routine_id = ?)", [routineId]);
    for (const [levelId, row] of matrix.values) {
      if (!keepLevels.has(levelId)) continue;
      for (const [parameterId, value] of row) {
        if (!keepParameters.has(parameterId)) continue;
        await this.database.runAsync("INSERT INTO routine_level_values (level_id, parameter_id, value_json) VALUES (?, ?, ?)", [levelId, parameterId, JSON.stringify(value)]);
      }
    }
  }

  async setNature(routineId: string, change: LevelNatureChange): Promise<void> {
    await this.database.runAsync(
      "INSERT INTO routine_level_natures (routine_id, effective_from, nature) VALUES (?, ?, ?) ON CONFLICT(routine_id, effective_from) DO UPDATE SET nature = excluded.nature",
      [routineId, change.effectiveFrom, change.nature],
    );
  }

  /**
   * Passages enregistrés une seule fois par palier (idempotent, P5B-7). D-708 : P1 déclenché après la référence — son passage `START`
   * (début de la référence) devient le passage du déclenchement (date d'effet, origine) ; aucun autre passage n'est réécrit.
   */
  async recordPassages(routineId: string, passages: readonly StoredLevelPassage[]): Promise<void> {
    for (const passage of passages) {
      await this.database.runAsync(
        `INSERT INTO routine_level_passages (routine_id, level_id, effective_on, noted_at, origin, reference_json) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(routine_id, level_id) DO UPDATE SET effective_on = excluded.effective_on, noted_at = excluded.noted_at, origin = excluded.origin, reference_json = excluded.reference_json
         WHERE routine_level_passages.origin = 'START' AND excluded.origin <> 'START'`,
        [routineId, passage.levelId, passage.effectiveOn, passage.notedAt, passage.origin, passage.reference === null || passage.reference === undefined ? null : JSON.stringify(passage.reference)],
      );
    }
  }

  async recordEvent(event: LevelEvent): Promise<void> {
    await this.database.runAsync("INSERT INTO routine_level_events (id, routine_id, kind, execution_id, payload_json, at) VALUES (?, ?, ?, ?, ?, ?)", [
      event.id,
      event.routineId,
      event.kind,
      event.executionId,
      JSON.stringify(event.payload ?? null),
      event.at,
    ]);
  }

  async events(routineId: string): Promise<readonly LevelEvent[]> {
    const rows = await this.database.getAllAsync<EventRow>("SELECT * FROM routine_level_events WHERE routine_id = ? ORDER BY at, id", [routineId]);
    return rows.map((row) => ({
      id: row.id,
      routineId: row.routine_id,
      kind: KINDS.find((kind) => kind === row.kind) ?? "ACTIVE_EDITED",
      executionId: row.execution_id,
      payload: parse(row.payload_json),
      at: row.at,
    }));
  }

  async setExecutionLevel(executionId: string, levelId: string | null): Promise<void> {
    await this.database.runAsync("UPDATE executions SET level_id = ? WHERE id = ?", [levelId, executionId]);
  }

  async occurrenceLevel(routineId: string, occurrenceKey: string): Promise<string | null> {
    const row = await this.database.getFirstAsync<{ level_id: string | null }>("SELECT level_id FROM routine_occurrence_levels WHERE routine_id = ? AND occurrence_key = ?", [routineId, occurrenceKey]);
    return row?.level_id ?? null;
  }

  async setOccurrenceLevel(routineId: string, occurrenceKey: string, levelId: string): Promise<void> {
    await this.database.runAsync("INSERT OR IGNORE INTO routine_occurrence_levels (routine_id, occurrence_key, level_id) VALUES (?, ?, ?)", [routineId, occurrenceKey, levelId]);
  }

  async executionLevels(routineId: string): Promise<ReadonlyMap<string, string>> {
    const rows = await this.database.getAllAsync<{ id: string; level_id: string }>(
      "SELECT e.id, e.level_id FROM occurrence_executions link JOIN executions e ON e.id = link.execution_id WHERE link.routine_id = ? AND e.level_id IS NOT NULL",
      [routineId],
    );
    return new Map(rows.map((row) => [row.id, row.level_id]));
  }
}

/**
 * Transaction des paliers (T3) : verrou d'écriture pris avant toute lecture (écriture sans effet, comme la transaction du
 * programme), dépôt des paliers écrivant dans la transaction. Une consolidation concurrente attend le verrou puis relit l'état :
 * aucun doublon (clé (routine, palier)).
 */
export function sqliteLevelTransaction(database: Database) {
  return async <T>(work: (levels: RoutineLevelRepository) => Promise<T>): Promise<T> => {
    let result: { readonly value: T } | null = null;
    await database.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.runAsync("UPDATE routine_levels SET id = id WHERE 0");
      result = { value: await work(new SqliteRoutineLevelRepository(transaction)) };
    });
    if (result === null) throw new Error("Transaction des paliers sans résultat.");
    return (result as { readonly value: T }).value;
  };
}

/** État des paliers d'une routine à partir de ses lignes (`load`, `loadMany`). */
function levelStateOf(
  levels: readonly LevelRow[],
  natures: readonly { readonly effective_from: string; readonly nature: string }[],
  allParameters: readonly ParameterRow[],
  values: readonly { readonly level_id: string; readonly parameter_id: string; readonly value_json: string }[],
  passages: readonly PassageRow[],
): RoutineLevelState {
  const parameters = allParameters.filter((row) => !isPlanningRow(row));
  const planningKeys = new Set(allParameters.filter(isPlanningRow).map((row) => row.parameter_key));
  const planningTracked: PlanningTracked = { repetition: planningKeys.has(PLANNING_KEYS.repetition), weekdays: planningKeys.has(PLANNING_KEYS.weekdays) };
  const byLevel = new Map<string, Map<string, unknown>>();
  for (const row of values) {
    const map = byLevel.get(row.level_id) ?? new Map<string, unknown>();
    map.set(row.parameter_id, parse(row.value_json));
    byLevel.set(row.level_id, map);
  }
  return {
    levels: levels.map(
      (row): RoutineLevel => ({
        id: row.id,
        routineId: row.routine_id,
        position: row.position,
        name: row.name,
        // D-708 : P1 sans valeur = déclenché dès le début (0) ; la contrainte de la table (≥ 1, migration 061) est conservée.
        passValue: row.pass_value ?? (row.position === 1 ? 0 : null),
        passUnit: PASS_UNITS.find((unit) => unit === row.pass_unit) ?? null,
        // D-705 Par phase (migration 067) : phase de départ ; `null` : aucune (« Non atteint » en Par phase).
        startPhaseId: row.phase_id,
        // D-713 (migration 073) : répétition et jours propres ; absents : Réf.
        ...levelPlanningOf(row),
      }),
    ),
    natures: natures.map((row): LevelNatureChange => ({ effectiveFrom: row.effective_from, nature: NATURES.find((n) => n === row.nature) ?? "MANUAL" })),
    parameters: parameters.map(
      (row): TrackedParameter => ({
        id: row.id,
        routineId: row.routine_id,
        sessionId: row.session_id,
        elementId: row.element_id,
        parameterKey: row.parameter_key,
        addedOn: row.added_on,
        lastReference: parse(row.last_reference_json),
        position: row.position,
      }),
    ),
    values: byLevel,
    passages: passages.map(
      (row): StoredLevelPassage => ({
        levelId: row.level_id,
        effectiveOn: row.effective_on,
        notedAt: row.noted_at,
        origin: ORIGINS.find((origin) => origin === row.origin) ?? "RULE",
        reference: parse(row.reference_json),
      }),
    ),
    ...(planningTracked.repetition || planningTracked.weekdays ? { planningTracked } : {}),
  };
}
