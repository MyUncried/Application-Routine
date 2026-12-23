import type { Database } from "../Database";
import { addDays, mondayOf } from "@/domain/planning/Routine";

/**
 * « Pendant N semaines » en semaines de 7 jours (version 69, `migration069`, 18/12/2026) — Hermann, 18/12/2026 : « Pas de semaines
 * civiles ». Chaîne linéaire, appliquée depuis 68 seulement ; 001..068 inchangées. Un échec laisse `user_version` à 68.
 *
 * Le domaine compte désormais « pendant N semaines » en N × 7 jours depuis « Début le » ; une routine enregistrée en semaines civiles
 * qui ne commence pas un lundi finirait plus tôt. Pour ne changer ni sa fin ni ses créneaux, elle passe en « jusqu'au » sa date de fin
 * actuelle (dimanche de la N-ième semaine civile). Les routines concernées sont listées dans le journal de l'application. Idempotente :
 * une routine déjà en « jusqu'au » n'est plus concernée.
 */
type Row = { id: string; name: string | null; start_date: string; repeat_unit: string | null; end_count: number; end_unit: string | null; end_count_unit: string | null };

export async function applyMigration069(transaction: Database): Promise<void> {
  const rows = await transaction.getAllAsync<Row>(
    "SELECT id, name, start_date, repeat_unit, end_count, end_unit, end_count_unit FROM routines WHERE end_kind = 'FOR' AND end_count IS NOT NULL",
  );
  for (const row of rows) {
    const unit = row.end_count_unit ?? row.end_unit ?? (row.repeat_unit === "DAY" ? "DAY" : "WEEK");
    if (unit !== "WEEK" || mondayOf(row.start_date) === row.start_date) continue;
    const endDate = addDays(mondayOf(row.start_date), row.end_count * 7 - 1);
    await transaction.runAsync("UPDATE routines SET end_kind = 'UNTIL', end_date = ?, end_count = NULL, end_unit = NULL, end_count_unit = NULL WHERE id = ?", [endDate, row.id]);
    console.info(`[migration 069] Routine « ${row.name || row.id} » : pendant ${row.end_count} semaine(s) → jusqu'au ${endDate}.`);
  }
}
