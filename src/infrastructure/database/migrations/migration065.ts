import { firstRealizedDates } from "@/domain/planning/occurrenceExecutions";

import type { Database } from "../Database";

/**
 * Début des routines commencées (version 65, `migration065`, 17/12/2026) — D-706 (Hermann, 17/12/2026 : « on ne peut pas déplacer le
 * début d'une routine qui a déjà commencé »). Chaîne linéaire, appliquée depuis 64 seulement ; 001..064 inchangées. Un échec laisse
 * `user_version` à 64.
 *
 * Une routine dont la date de début est postérieure à sa première séance réalisée (Exécution enregistrée — complétée, partielle ou
 * interrompue, correction D-706 du 17/12/2026 [complétée seulement — remplacé] — liée à l'une de ses occurrences, jour local de son départ) reprend comme début la date de cette séance ; son échéance de début est retirée. Les autres routines ne
 * changent pas. Idempotente.
 */
type ExecutionRow = { routine_id: string; started_at: string; business_status: "COMPLETED" | "PARTIAL" | "INTERRUPTED" | null };
type RoutineRow = { id: string; start_date: string };

export async function applyMigration065(transaction: Database): Promise<void> {
  const executions = await transaction.getAllAsync<ExecutionRow>(
    `SELECT link.routine_id, execution.started_at, execution.business_status
       FROM occurrence_executions link JOIN executions execution ON execution.id = link.execution_id
      WHERE execution.business_status IS NOT NULL`,
  );
  const started = firstRealizedDates(executions.map((row) => ({ routineId: row.routine_id, startedAt: row.started_at, businessStatus: row.business_status })));
  if (started.size === 0) return;
  const routines = await transaction.getAllAsync<RoutineRow>("SELECT id, start_date FROM routines");
  for (const routine of routines) {
    const first = started.get(routine.id);
    if (first === undefined || routine.start_date <= first) continue;
    await transaction.runAsync("UPDATE routines SET start_date = ?, start_milestone = NULL WHERE id = ?", [first, routine.id]);
  }
}
