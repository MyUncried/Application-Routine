import type { Database } from "../Database";

/**
 * Programmes, plusieurs repos (version 63, `migration063`, 15/12/2026) — D-702 (Hermann : « autoriser de définir plusieurs repos pour
 * un programme, maintenant qu'ils peuvent être bornés par phase » ; registre : « Données existantes : le repos actuel devient le premier
 * de la liste »). Chaîne linéaire, appliquée depuis 62 seulement ; 001..062 inchangées. Un échec laisse `user_version` à 62.
 *
 * Dans `program_calendar_versions.setting_json`, le repos unique `rest` et le placement du réglage `restMode` deviennent la liste
 * `rests` : `[]` sans repos, sinon `[{ ...rest, id: "rest-1", mode: restMode }]`. Jours de repos inchangés. Versions déjà converties :
 * intactes (idempotente). Périodes (D-701) : inchangées — le type « Hebdomadaire » ou « Personnalisée » découle du réglage existant.
 */
type VersionRow = { program_id: string; effective_from: string; setting_json: string };

export async function applyMigration063(transaction: Database): Promise<void> {
  const rows = await transaction.getAllAsync<VersionRow>("SELECT program_id, effective_from, setting_json FROM program_calendar_versions");
  for (const row of rows) {
    const setting = JSON.parse(row.setting_json) as { rest?: Record<string, unknown> | null; restMode?: string; rests?: unknown };
    if (Array.isArray(setting.rests)) continue;
    const { rest, restMode, ...kept } = setting;
    const mode = restMode === "INSERTED" ? "INSERTED" : "INTEGRATED";
    const next = { ...kept, rests: rest === null || rest === undefined ? [] : [{ ...rest, id: "rest-1", mode }] };
    await transaction.runAsync("UPDATE program_calendar_versions SET setting_json = ? WHERE program_id = ? AND effective_from = ?", [
      JSON.stringify(next),
      row.program_id,
      row.effective_from,
    ]);
  }
}
