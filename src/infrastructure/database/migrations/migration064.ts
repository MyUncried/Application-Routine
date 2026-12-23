import { settingAsPhaseSum } from "@/domain/programs/phaseSumMigration";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { parseCalendarSetting, serializeCalendarSetting, type CalendarVersion } from "@/domain/programs/ProgramStructure";

import type { Database } from "../Database";

/**
 * Programmes, les phases font la durée (version 64, `migration064`, 15/12/2026) — D-703 (Hermann : « Les phases font la durée » ;
 * demande du 15/12/2026 : « recalculer durée et fin de chaque programme existant comme somme de ses phases, sans perte de routines ni de
 * paliers »). Chaîne linéaire, appliquée depuis 63 seulement ; 001..063 inchangées. Un échec laisse `user_version` à 63.
 *
 * Chaque version du réglage (`program_calendar_versions.setting_json`) est convertie par `settingAsPhaseSum` (semaine partielle comptée
 * dans la première phase, durée = somme des phases). La fin enregistrée du programme (`programs.end_date`) ne change que si les phases
 * dépassaient la fin : elle devient la fin du calendrier converti. Routines, échéances et paliers ne sont pas touchés (les échéances se
 * résolvent dans le calendrier, les identifiants de phase sont conservés). Un réglage illisible est laissé tel quel (signalé à la
 * lecture, comme avant).
 */
type ProgramRow = { id: string; end_date: string };
type VersionRow = { effective_from: string; anchor_date: string; setting_json: string };

export async function applyMigration064(transaction: Database): Promise<void> {
  const programs = await transaction.getAllAsync<ProgramRow>("SELECT id, end_date FROM programs");
  for (const program of programs) {
    const rows = await transaction.getAllAsync<VersionRow>(
      "SELECT effective_from, anchor_date, setting_json FROM program_calendar_versions WHERE program_id = ? ORDER BY effective_from",
      [program.id],
    );
    if (rows.length === 0) continue;
    let versions: CalendarVersion[];
    try {
      versions = rows.map((row) => ({ effectiveFrom: row.effective_from, anchorDate: row.anchor_date, setting: parseCalendarSetting(row.setting_json) }));
    } catch {
      continue;
    }
    const converted = versions.map((version) => ({ ...version, setting: settingAsPhaseSum(version.setting, version.anchorDate) }));
    for (let index = 0; index < converted.length; index += 1) {
      const json = serializeCalendarSetting(converted[index]!.setting);
      if (json === rows[index]!.setting_json) continue;
      await transaction.runAsync("UPDATE program_calendar_versions SET setting_json = ? WHERE program_id = ? AND effective_from = ?", [json, program.id, rows[index]!.effective_from]);
    }
    const last = versions[versions.length - 1]!.setting;
    const lastConverted = converted[converted.length - 1]!.setting;
    if (lastConverted.prescribedDays <= last.prescribedDays) continue;
    const end = computeProgramCalendar(converted).end;
    if (end !== program.end_date) await transaction.runAsync("UPDATE programs SET end_date = ? WHERE id = ?", [end, program.id]);
  }
}
