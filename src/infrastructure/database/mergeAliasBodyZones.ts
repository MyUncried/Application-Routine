import { BODY_ZONE_ALIASES, dimensionNameKey } from "@/domain/catalogue/dimensionReferentials";

import type { Database } from "./Database";

/**
 * Recette du 02/01/2027 (Hermann, D-734) : « des pastilles de zone se retrouvent en dehors des familles, les remplacer par l'une des
 * zones existantes ». Une zone créée sous un nom de `BODY_ZONE_ALIASES` (« Mains », « Mollet », « Fessiers », « Quadriceps »,
 * « Aducteurs »…) est remplacée par la zone des familles correspondante : ses mouvements sont rattachés à cette zone (sans doublon),
 * puis elle est retirée (`is_active = 0`, comme un retrait ; la ligne reste, aucune suppression). Au démarrage, base courante, comme
 * `repairOrphanRows` ; aucune écriture quand il n'y a rien à remplacer. Choix technique : réparation au démarrage plutôt qu'une
 * migration numérotée (rejouable, aucune collision de numéro avec les migrations des autres lots) ; une zone de ces noms créée plus tard
 * est remplacée au démarrage suivant.
 */
export async function mergeAliasBodyZones(database: Database): Promise<number> {
  const zones = await database.getAllAsync<{ id: string; name: string; is_active: number }>("SELECT id, name, is_active FROM body_zones");
  const activeByKey = new Map<string, string>();
  for (const zone of zones) if (zone.is_active === 1) activeByKey.set(dimensionNameKey(zone.name), zone.id);
  let merged = 0;
  for (const zone of zones) {
    const targetName = BODY_ZONE_ALIASES[dimensionNameKey(zone.name)];
    if (targetName === undefined) continue;
    const targetId = activeByKey.get(dimensionNameKey(targetName));
    if (targetId === undefined || targetId === zone.id) continue;
    const links = await database.getFirstAsync<{ n: number }>("SELECT COUNT(*) AS n FROM movement_body_zones WHERE body_zone_id = ?", [zone.id]);
    if (zone.is_active === 0 && (links?.n ?? 0) === 0) continue;
    await database.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.runAsync(
        "INSERT OR IGNORE INTO movement_body_zones (movement_id, body_zone_id) SELECT movement_id, ? FROM movement_body_zones WHERE body_zone_id = ?",
        [targetId, zone.id],
      );
      await transaction.runAsync("DELETE FROM movement_body_zones WHERE body_zone_id = ?", [zone.id]);
      await transaction.runAsync("UPDATE body_zones SET is_active = 0 WHERE id = ?", [zone.id]);
    });
    merged += 1;
  }
  return merged;
}
