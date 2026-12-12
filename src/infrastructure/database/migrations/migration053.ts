import type { Database } from "../Database";

/**
 * Programmes, structure (version 53, `migration053`, 12/12/2026) — date du premier repos F (D-690 ; spec
 * `_bmad-output/programmes-structure-d690/`). Arbitrage M-1 (protocole T4) : chaîne linéaire, appliquée depuis 52 seulement ;
 * 001..052 inchangées. Un échec laisse `user_version` à 52.
 *
 * Les repos sont désormais calés sur F, persistée dans le réglage de chaque version (`program_calendar_versions.setting_json`,
 * `rest.firstDate`). Instruction de Hermann (12/12/2026) : « Les programmes existants reçoivent F = valeur par défaut et aucun dernier
 * repos. » Valeur par défaut : ancrage de la version + cadence − durée (D-669 A02), soit le placement d'avant, inchangé. Versions sans
 * repos, ou déjà pourvues de F : intactes (idempotente).
 */
type VersionRow = { program_id: string; effective_from: string; anchor_date: string; setting_json: string };

/** Ancrage + n jours, en date locale (calcul UTC, sans fuseau). */
function plusDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

export async function applyMigration053(transaction: Database): Promise<void> {
  const rows = await transaction.getAllAsync<VersionRow>("SELECT program_id, effective_from, anchor_date, setting_json FROM program_calendar_versions");
  for (const row of rows) {
    const setting = JSON.parse(row.setting_json) as { rest?: { durationDays: number; cadenceDays: number; firstDate?: string; lastDate?: string } | null };
    const rest = setting.rest;
    if (rest === null || rest === undefined || typeof rest.firstDate === "string") continue;
    const { lastDate: _ignored, ...kept } = rest;
    const next = { ...setting, rest: { ...kept, firstDate: plusDays(row.anchor_date, Number(rest.cadenceDays) - Number(rest.durationDays)) } };
    await transaction.runAsync("UPDATE program_calendar_versions SET setting_json = ? WHERE program_id = ? AND effective_from = ?", [
      JSON.stringify(next),
      row.program_id,
      row.effective_from,
    ]);
  }
}
