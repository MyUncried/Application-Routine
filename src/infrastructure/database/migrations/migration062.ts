import { addDays, endDateForCount, mondayOf, type RoutineEndUnit } from "@/domain/planning/Routine";

import type { Database } from "../Database";

/**
 * Échéances des routines (version 62, `migration062`, 15/12/2026) — D-698 (Hermann, 14/12/2026 ; modèle validé le 15/12/2026) :
 * colonnes `routines.start_milestone` et `routines.end_milestone` (référence d'échéance du programme, JSON), nulles = « À une date ».
 *
 * Reprise des bornes liées implicites (D-635), Hermann, 15/12/2026 : « dans la migration 062, les routines rattachées dont la fin est
 * égale à la fin du programme reçoivent l'échéance « Fin du programme » ; même chose pour un début égal au début du programme, avec
 * « Début du programme ». Le comportement actuel est ainsi préservé ». Fin : seulement pour une routine répétée (sans répétition, pas
 * de ligne Fin). Dates inchangées. 001..061 inchangées. Un échec laisse `user_version` à 61.
 */
async function addColumn(transaction: Database, column: string): Promise<void> {
  const columns = await transaction.getAllAsync<{ name: string }>("PRAGMA table_info(routines)");
  if (!columns.some((existing) => existing.name === column)) await transaction.execAsync(`ALTER TABLE routines ADD COLUMN ${column} TEXT`);
}

type Row = {
  id: string;
  start_date: string;
  repeat_unit: string | null;
  repeat_every: number | null;
  end_kind: string | null;
  end_date: string | null;
  end_count: number | null;
  end_unit: string | null;
  end_count_unit: string | null;
  program_start: string;
  program_end: string;
};

function lastDay(row: Row): string | null {
  if (row.repeat_every === null || (row.repeat_unit !== "WEEK" && row.repeat_unit !== "DAY")) return null;
  if (row.end_kind === "FOR" && row.end_count !== null) {
    const raw = row.end_count_unit ?? row.end_unit;
    const unit: RoutineEndUnit = raw === "DAY" || raw === "WEEK" || raw === "MONTH" ? raw : row.repeat_unit === "DAY" ? "DAY" : "WEEK";
    // Semaines civiles, comme à la version 62 (le domaine compte des semaines de 7 jours depuis le 18/12/2026, migration 069).
    if (unit === "WEEK") return addDays(mondayOf(row.start_date), row.end_count * 7 - 1);
    return endDateForCount(unit, row.start_date, row.end_count);
  }
  return row.end_date ?? row.start_date;
}

/** Idempotente : colonnes ajoutées si absentes ; échéances posées seulement là où elles sont encore nulles. */
export async function applyMigration062(transaction: Database): Promise<void> {
  await addColumn(transaction, "start_milestone");
  await addColumn(transaction, "end_milestone");
  const rows = await transaction.getAllAsync<Row>(
    `SELECT r.id, r.start_date, r.repeat_unit, r.repeat_every, r.end_kind, r.end_date, r.end_count, r.end_unit, r.end_count_unit,
            p.start_date AS program_start, p.end_date AS program_end
       FROM routines r JOIN programs p ON p.id = r.program_id
      WHERE r.start_milestone IS NULL AND r.end_milestone IS NULL`,
  );
  for (const row of rows) {
    const start = row.start_date === row.program_start ? '{"kind":"PROGRAM_START"}' : null;
    const end = lastDay(row) === row.program_end ? '{"kind":"PROGRAM_END"}' : null;
    if (start !== null || end !== null) await transaction.runAsync("UPDATE routines SET start_milestone = ?, end_milestone = ? WHERE id = ?", [start, end, row.id]);
  }
}
