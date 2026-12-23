import type { Database } from "../Database";

/**
 * Paliers : chaque palier porte ce qui le déclenche (version 68, `migration068`, 18/12/2026) — D-708 (registre ch. 07 ; Hermann,
 * 18/12/2026 : « Ce doit être simple et cohérent : référence exécutée par défaut ; critère : ce qui déclenche ce palier »). Chaîne
 * linéaire, appliquée depuis 67 seulement ; 001..067 inchangées. Un échec laisse `user_version` à 67.
 *
 * Conversion sans changer le comportement d'une routine : la valeur de passage de chaque palier (sa durée) devient le déclenchement du
 * palier suivant (valeur et unité) ; P1 reçoit 0 (il commençait avec la routine), enregistré `NULL` : la contrainte `pass_value >= 1`
 * de la migration 061 est conservée (reconstruire la table supprimerait en cascade valeurs et passages), et le dépôt relit un P1 sans
 * valeur comme 0 ; la valeur du dernier palier disparaît. Toutes les
 * routines qui ont des paliers sont converties, quelle que soit leur nature (une valeur garde son sens si la nature change ensuite).
 * Les routines converties sont listées dans le journal de l'application. Non rejouable : la chaîne ne l'applique qu'une fois.
 */
type LevelRow = { id: string; routine_id: string; position: number; pass_value: number | null; pass_unit: string | null };
type NameRow = { name: string | null };

export async function applyMigration068(transaction: Database): Promise<void> {
  const rows = await transaction.getAllAsync<LevelRow>("SELECT id, routine_id, position, pass_value, pass_unit FROM routine_levels ORDER BY routine_id, position");
  const byRoutine = new Map<string, LevelRow[]>();
  for (const row of rows) byRoutine.set(row.routine_id, [...(byRoutine.get(row.routine_id) ?? []), row]);
  for (const [routineId, levels] of byRoutine) {
    const triggers: string[] = [];
    for (let index = 0; index < levels.length; index += 1) {
      const level = levels[index]!;
      const previous = index === 0 ? null : levels[index - 1]!;
      const value = previous === null ? null : previous.pass_value;
      const unit = previous === null ? level.pass_unit : previous.pass_unit;
      await transaction.runAsync("UPDATE routine_levels SET pass_value = ?, pass_unit = ? WHERE id = ?", [value, unit, level.id]);
      triggers.push(`P${level.position} ${previous === null ? "0" : value === null ? "—" : `${value}${unit === null ? "" : ` ${unit}`}`}`);
    }
    const name = (await transaction.getFirstAsync<NameRow>("SELECT name FROM routines WHERE id = ?", [routineId]))?.name || routineId;
    console.info(`[migration 068] Routine « ${name} » : déclenchements ${triggers.join(", ")}.`);
  }
}
