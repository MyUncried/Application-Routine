import type { Database } from "../Database";

/**
 * Programmes, phase unique (version 54, `migration054`, 12/12/2026) — toujours au moins une phase (P-6 ; spec
 * `_bmad-output/programmes-structure-d690/`). Arbitrage M-1 (protocole T4) : chaîne linéaire, appliquée depuis 53 seulement ;
 * 001..053 inchangées. Un échec laisse `user_version` à 53.
 *
 * Instruction de Hermann (12/12/2026) : « Migration : une phase sans nom par programme qui n'en a pas. » Toute version dont le réglage
 * n'a aucune phase reçoit une phase sans nom, d'identité `phase-1` (la même dans toutes les versions du programme, pour la continuité de
 * la marche chronologique), de durée max(1, ⌊L / période⌋) — nominale : la dernière phase s'étend jusqu'à la fin. Jours actifs, repos
 * et fin inchangés. Versions déjà pourvues de phases : intactes (idempotente).
 */
type VersionRow = { program_id: string; effective_from: string; setting_json: string };

export async function applyMigration054(transaction: Database): Promise<void> {
  const rows = await transaction.getAllAsync<VersionRow>("SELECT program_id, effective_from, setting_json FROM program_calendar_versions");
  for (const row of rows) {
    const setting = JSON.parse(row.setting_json) as { prescribedDays?: number; periodDays?: number; phases?: unknown[] };
    if (Array.isArray(setting.phases) && setting.phases.length > 0) continue;
    const periods = Math.max(1, Math.floor(Number(setting.prescribedDays ?? 0) / Math.max(1, Number(setting.periodDays ?? 7))));
    const next = { ...setting, phases: [{ id: "phase-1", periods, adjustDays: 0 }] };
    await transaction.runAsync("UPDATE program_calendar_versions SET setting_json = ? WHERE program_id = ? AND effective_from = ?", [
      JSON.stringify(next),
      row.program_id,
      row.effective_from,
    ]);
  }
}
