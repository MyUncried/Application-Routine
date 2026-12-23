import type { Database } from "../Database";
import { lastDayOfMonthAfter, monthsEnd } from "@/domain/planning/Routine";

/**
 * « Pendant N mois » compté depuis « Début le » (version 71, `migration071`, 19/12/2026) — Hermann, 19/12/2026 : « un mois se
 * compte à partir de la date de début (19/12 + 1 mois → 18/01), jamais jusqu'à la fin du mois calendaire ». Chaîne linéaire,
 * appliquée depuis 70 seulement ; 001..070 inchangées. Un échec laisse `user_version` à 70.
 *
 * Le domaine compte désormais « pendant N mois » depuis « Début le » ; une routine enregistrée en mois civils finirait à une autre
 * date. Pour ne changer ni sa fin ni ses créneaux, elle passe en « jusqu'au » sa date de fin actuelle (dernier jour du N-ième mois
 * civil), comme la migration 069 pour les semaines. Une routine dont la fin ne change pas (début un 1er du mois) reste en « pendant ».
 * Idempotente : une routine déjà en « jusqu'au » n'est plus concernée.
 */
type Row = { id: string; name: string | null; start_date: string; end_count: number };

export async function applyMigration071(transaction: Database): Promise<void> {
  const rows = await transaction.getAllAsync<Row>(
    "SELECT id, name, start_date, end_count FROM routines WHERE end_kind = 'FOR' AND end_count IS NOT NULL AND COALESCE(end_count_unit, end_unit) = 'MONTH'",
  );
  for (const row of rows) {
    const endDate = lastDayOfMonthAfter(row.start_date, row.end_count);
    if (monthsEnd(row.start_date, row.end_count) === endDate) continue;
    await transaction.runAsync("UPDATE routines SET end_kind = 'UNTIL', end_date = ?, end_count = NULL, end_unit = NULL, end_count_unit = NULL WHERE id = ?", [endDate, row.id]);
    console.info(`[migration 071] Routine « ${row.name || row.id} » : pendant ${row.end_count} mois → jusqu'au ${endDate}.`);
  }
}
