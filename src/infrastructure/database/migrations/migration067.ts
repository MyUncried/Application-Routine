import { levelPhasesInOrder, routineLastDay, routinePhaseIds } from "@/domain/planning/levelPhases";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { parseCalendarSetting } from "@/domain/programs/ProgramStructure";

import type { Database } from "../Database";
import { SqliteRoutineRepository } from "../repositories/SqliteRoutineRepository";

/**
 * Paliers « Par phase » (version 67, `migration067`, 17/12/2026) — D-705 (registre ch. 07, point « Mode Par phase » ; Hermann,
 * 17/12/2026 : « chaque palier choisit sa phase conformément à leur progression »). Chaîne linéaire, appliquée depuis 66 seulement ;
 * 001..066 inchangées. Un échec laisse `user_version` à 66.
 *
 * - `routine_levels.phase_id` : phase au début de laquelle le palier commence (`NULL` : aucune ; hors Par phase : sans objet).
 * - Reprise : les routines dont la nature en vigueur est « Au début de chaque phase » (`PHASE_TRANSITION`) reçoivent une phase par
 *   palier, dans l'ordre : P1 sur la phase où commence la routine, P2 sur la suivante, etc. Un palier déjà activé garde la phase de son
 *   activation (même résultat que l'ancienne règle, un palier par phase). Les paliers sans phase disponible avant la fin de la routine
 *   restent sans phase (« Non atteint ») et sont signalés dans le journal de l'application. Idempotente : un palier qui a déjà une
 *   phase n'est pas modifié.
 */
type NatureRow = { routine_id: string; nature: string };
type LevelRow = { id: string; position: number; phase_id: string | null };
type PassageRow = { level_id: string; effective_on: string };
type VersionRow = { effective_from: string; anchor_date: string; setting_json: string };

export async function applyMigration067(transaction: Database): Promise<void> {
  const columns = await transaction.getAllAsync<{ name: string }>("PRAGMA table_info(routine_levels)");
  if (!columns.some((column) => column.name === "phase_id")) await transaction.execAsync("ALTER TABLE routine_levels ADD COLUMN phase_id TEXT");
  const natures = await transaction.getAllAsync<NatureRow>(
    `SELECT n.routine_id, n.nature FROM routine_level_natures n
      WHERE n.effective_from = (SELECT MAX(effective_from) FROM routine_level_natures WHERE routine_id = n.routine_id)`,
  );
  const routines = new SqliteRoutineRepository(transaction, { inTransaction: true });
  for (const { routine_id: routineId } of natures.filter((row) => row.nature === "PHASE_TRANSITION")) {
    const routine = await routines.get(routineId);
    if (routine === null || routine.programId == null) continue;
    const versions = await transaction.getAllAsync<VersionRow>(
      "SELECT effective_from, anchor_date, setting_json FROM program_calendar_versions WHERE program_id = ? ORDER BY effective_from",
      [routine.programId],
    );
    if (versions.length === 0) continue;
    const calendar = computeProgramCalendar(versions.map((row) => ({ effectiveFrom: row.effective_from, anchorDate: row.anchor_date, setting: parseCalendarSetting(row.setting_json) })));
    const phases = routinePhaseIds(calendar.days, routine.startDate, routineLastDay(routine));
    const levels = await transaction.getAllAsync<LevelRow>("SELECT id, position, phase_id FROM routine_levels WHERE routine_id = ? ORDER BY position", [routineId]);
    if (levels.every((level) => level.phase_id !== null)) continue;
    const passages = await transaction.getAllAsync<PassageRow>("SELECT level_id, effective_on FROM routine_level_passages WHERE routine_id = ? ORDER BY effective_on", [routineId]);
    // Phase d'activation d'un palier déjà activé : celle du premier jour qui a une phase à partir de sa date d'effet.
    const activated = new Map<string, string>();
    for (const passage of passages) {
      const day = calendar.days.find((candidate) => candidate.date >= passage.effective_on && candidate.phaseId !== null);
      if (day?.phaseId != null && !activated.has(passage.level_id)) activated.set(passage.level_id, day.phaseId);
    }
    const assigned = levelPhasesInOrder(levels, phases, (levelId) => levels.find((level) => level.id === levelId)?.phase_id ?? activated.get(levelId));
    const unreached: number[] = [];
    for (const level of levels) {
      const phaseId = assigned.get(level.id) ?? null;
      if (phaseId === null) unreached.push(level.position);
      if (level.phase_id === null && phaseId !== null) await transaction.runAsync("UPDATE routine_levels SET phase_id = ? WHERE id = ?", [phaseId, level.id]);
    }
    if (unreached.length > 0) console.info(`[migration 067] Routine « ${routine.name} » : paliers non atteints P${unreached.join(", P")}.`);
  }
}
