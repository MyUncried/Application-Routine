import type { Database } from "../Database";

/**
 * Programmes, rythme des repos (version 55, `migration055`, 12/12/2026) — récurrence calée sur les périodes (D-690 mis à jour, RP-7 ;
 * spec `_bmad-output/programmes-structure-d690/`). Arbitrage M-1 (protocole T4) : chaîne linéaire, appliquée depuis 54 seulement ;
 * 001..054 inchangées. Un échec laisse `user_version` à 54.
 *
 * Instruction de Hermann (12/12/2026) : « Persister le mode (début, fin, personnalisé) et N périodes dans la version de calendrier. Les
 * programmes existants et les réglages déjà saisis avec une date passent en Personnalisé. » Tout repos sans rythme reçoit
 * `rhythm: "CUSTOM"` et `everyPeriods: 1` ; jours de repos inchangés. Versions sans repos ou déjà pourvues : intactes (idempotente).
 */
type VersionRow = { program_id: string; effective_from: string; setting_json: string };

export async function applyMigration055(transaction: Database): Promise<void> {
  const rows = await transaction.getAllAsync<VersionRow>("SELECT program_id, effective_from, setting_json FROM program_calendar_versions");
  for (const row of rows) {
    const setting = JSON.parse(row.setting_json) as { rest?: { rhythm?: string; everyPeriods?: number } | null };
    const rest = setting.rest;
    if (rest === null || rest === undefined || typeof rest.rhythm === "string") continue;
    const next = { ...setting, rest: { ...rest, rhythm: "CUSTOM", everyPeriods: 1 } };
    await transaction.runAsync("UPDATE program_calendar_versions SET setting_json = ? WHERE program_id = ? AND effective_from = ?", [
      JSON.stringify(next),
      row.program_id,
      row.effective_from,
    ]);
  }
}
