import { dimensionNameKey, EQUIPMENT_FUSIONS, EQUIPMENT_SLOTS, equipmentSlotOfName } from "@/domain/catalogue/dimensionReferentials";
import { canonicalEquipmentKey } from "@/domain/equipment/Equipment";

import type { Database } from "../Database";

/**
 * Matériel en 16 valeurs (version 79, `migration079`, 27/12/2026) — liste de Hermann du 27/12/2026 (recette des filtres), qui remplace
 * les 14 de D-724. 001..078 inchangées. Un échec laisse `user_version` à 78. Rejouable sans effet.
 *
 * 1. Fusions (« Une fusion déplace les rattachements vers la valeur cible, sans doublon, puis retire la valeur fusionnée ») :
 *    « Mur / Banc » et « Chaise » → « Chaise / Banc / Mur » (`banc`) ; « Médecine ball » et « Sandbag » → « Medecine ball / Sandbag »
 *    (`medecine-ball`) ; « Traîneau » → « Traîneau (Sled) » (`traineau`). Chaque lien `movement_equipment` d'une valeur fusionnée passe
 *    à la cible (un mouvement déjà lié à la cible n'est pas doublé), puis la valeur fusionnée est retirée du référentiel.
 * 2. Libellés : chaque matériel fourni prend le libellé exact de son emplacement (identifiant et liens inchangés) quand aucun autre
 *    matériel ne porte déjà ce nom ; les emplacements manquants (« Traîneau (Sled) ») sont ajoutés.
 * 3. Matériels créés par l'utilisateur (sans emplacement) : conservés tels quels. Rameur, SkiErg et Aucun, rattachés par déduction à
 *    « Ergomètre » et « Poids du corps » (à confirmer par Hermann), ne sont pas fusionnés : rattachement à la lecture seulement.
 */
export async function applyMigration079(transaction: Database, now: string): Promise<void> {
  for (const fusion of EQUIPMENT_FUSIONS) {
    const keys = new Set(fusion.names.map(dimensionNameKey));
    const rows = await transaction.getAllAsync<{ id: string; name: string }>("SELECT id, name FROM equipment");
    const sources = rows.filter((row) => row.id !== fusion.target && keys.has(dimensionNameKey(row.name)));
    if (sources.length === 0) continue;
    const target = await fusionTarget(transaction, fusion.target, now);
    for (const source of sources) {
      if (source.id === target) continue;
      await transaction.runAsync("INSERT OR IGNORE INTO movement_equipment (movement_id, equipment_id) SELECT movement_id, ? FROM movement_equipment WHERE equipment_id = ?", [target, source.id]);
      await transaction.runAsync("DELETE FROM movement_equipment WHERE equipment_id = ?", [source.id]);
      await transaction.runAsync("DELETE FROM equipment WHERE id = ?", [source.id]);
    }
  }

  for (const slot of EQUIPMENT_SLOTS) {
    const key = canonicalEquipmentKey(slot.label);
    const taken = await transaction.getFirstAsync<{ id: string }>("SELECT id FROM equipment WHERE canonical_key = ? AND id <> ?", [key, slot.id]);
    if (taken !== null) continue;
    const own = await transaction.getFirstAsync<{ id: string; name: string }>("SELECT id, name FROM equipment WHERE id = ?", [slot.id]);
    if (own === null) {
      await transaction.runAsync("INSERT INTO equipment (id, name, canonical_key, is_active, created_at) VALUES (?, ?, ?, 1, ?)", [slot.id, slot.label, key, now]);
    } else if (equipmentSlotOfName(own.name) === slot.id && own.name !== slot.label) {
      // Rattachement par nom seulement : un matériel de cet identifiant portant un autre nom (renommé par l'utilisateur) n'est pas touché.
      await transaction.runAsync("UPDATE equipment SET name = ?, canonical_key = ? WHERE id = ?", [slot.label, key, slot.id]);
    }
  }
}

/**
 * Cible d'une fusion : le matériel de l'identifiant de l'emplacement ; à défaut, celui qui porte déjà son libellé ; à défaut, il est
 * créé avec son libellé.
 */
async function fusionTarget(transaction: Database, slotId: string, now: string): Promise<string> {
  const own = await transaction.getFirstAsync<{ id: string }>("SELECT id FROM equipment WHERE id = ?", [slotId]);
  if (own !== null) return own.id;
  const label = EQUIPMENT_SLOTS.find((slot) => slot.id === slotId)?.label ?? slotId;
  const key = canonicalEquipmentKey(label);
  const named = await transaction.getFirstAsync<{ id: string }>("SELECT id FROM equipment WHERE canonical_key = ?", [key]);
  if (named !== null) return named.id;
  await transaction.runAsync("INSERT INTO equipment (id, name, canonical_key, is_active, created_at) VALUES (?, ?, ?, 1, ?)", [slotId, label, key, now]);
  return slotId;
}
