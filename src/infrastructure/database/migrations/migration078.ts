import { canonicalBodyZoneKey } from "@/domain/body-zones/BodyZone";
import { ADDED_BODY_ZONES, dimensionNameKey } from "@/domain/catalogue/dimensionReferentials";
import { canonicalEquipmentKey } from "@/domain/equipment/Equipment";

import type { Database } from "../Database";

/**
 * Filtres des catalogues en pastilles (version 78, `migration078`, 27/12/2026) — D-722 / D-723, arbitrages de Hermann du 27/12/2026.
 * 001..077 inchangées. Un échec laisse `user_version` à 77. Rejouable sans effet.
 *
 * 1. `sessions.specialty_ids_json` (nullable) : spécialités d'une séance figées par une modification manuelle ; `NULL` = calculées à la
 *    lecture (« Valeur figée des spécialités d'une séance : migration 078, colonne nullable ; NULL = calculée »).
 * 2. Zones corporelles (arbitrage C : « ajoute Pectoraux, Abdos / Core et Fessier […] sans perte des zones existantes ni de leurs
 *    rattachements ») : trois zones ajoutées si aucune zone de même nom (clé normalisée) n'existe ; aucune zone existante modifiée.
 * 3. Matériel (arbitrage B : « aligne sur les 14 en 4 familles. Rattache l'existant par nom ; signale les valeurs orphelines dans le
 *    rapport, sans les supprimer ») : les matériels fournis en 075 prennent le libellé de leur emplacement (identifiant et liens des
 *    mouvements inchangés) quand aucun autre matériel ne porte déjà ce nom ; les emplacements manquants sont ajoutés. Orphelins
 *    (« Chaise », « Corde à sauter », matériels créés) : conservés tels quels.
 */
/**
 * Copie figée des 14 emplacements et de leurs noms rattachés tels qu'au 27/12/2026 (D-724, arbitrage B) : le référentiel courant
 * (`dimensionReferentials`) est passé à 16 valeurs (liste de Hermann du 27/12/2026, migration 079) ; la 078 reste inchangée dans son
 * effet. [Lecture du référentiel courant (`EQUIPMENT_SLOTS`, `equipmentSlotOfName`) — remplacée le 27/12/2026 par cette copie.]
 */
const SLOTS_078: readonly { readonly id: string; readonly label: string; readonly names: readonly string[] }[] = [
  { id: "poids-du-corps", label: "Poids du corps", names: ["Poids du corps"] },
  { id: "tapis", label: "Tapis / Sol", names: ["Tapis / Sol", "Tapis", "Sol"] },
  { id: "banc", label: "Mur / Banc", names: ["Mur / Banc", "Mur", "Banc"] },
  { id: "halteres", label: "Haltères", names: ["Haltères", "Haltère"] },
  { id: "kettlebell", label: "Kettlebell", names: ["Kettlebell", "Kettlebells"] },
  { id: "barre", label: "Barre & disques", names: ["Barre & disques", "Barre", "Disques", "Barre et disques"] },
  { id: "medecine-ball", label: "Médecine ball", names: ["Médecine ball", "Médecine-ball"] },
  { id: "elastique", label: "Élastiques", names: ["Élastiques", "Élastique"] },
  { id: "sangles-trx", label: "Sangles (TRX)", names: ["Sangles (TRX)", "Sangles", "TRX"] },
  { id: "barre-de-traction", label: "Barre de traction", names: ["Barre de traction"] },
  { id: "box", label: "Box / Step", names: ["Box / Step", "Box", "Step"] },
  { id: "swiss-ball", label: "Swiss ball", names: ["Swiss ball"] },
  { id: "rouleau-balle", label: "Rouleau / Balle", names: ["Rouleau / Balle", "Rouleau", "Balle"] },
  { id: "ergometre", label: "Ergomètre", names: ["Ergomètre"] },
];
const slotOfName078 = (name: string): string | null =>
  SLOTS_078.find((slot) => slot.names.some((value) => dimensionNameKey(value) === dimensionNameKey(name)))?.id ?? null;

export const MIGRATION_078_SESSION_SPECIALTIES = "ALTER TABLE sessions ADD COLUMN specialty_ids_json TEXT NULL";

export async function applyMigration078(transaction: Database, now: string): Promise<void> {
  const columns = await transaction.getAllAsync<{ name: string }>("PRAGMA table_info(sessions)");
  if (!columns.some((column) => column.name === "specialty_ids_json")) await transaction.execAsync(MIGRATION_078_SESSION_SPECIALTIES);

  for (const zone of ADDED_BODY_ZONES) {
    const key = canonicalBodyZoneKey(zone.label);
    const existing = await transaction.getFirstAsync<{ id: string }>("SELECT id FROM body_zones WHERE canonical_key = ? OR id = ?", [key, zone.id]);
    if (existing === null) {
      await transaction.runAsync("INSERT INTO body_zones (id, name, canonical_key, is_active, created_at) VALUES (?, ?, ?, 1, ?)", [zone.id, zone.label, key, now]);
    }
  }

  for (const slot of SLOTS_078) {
    const key = canonicalEquipmentKey(slot.label);
    const taken = await transaction.getFirstAsync<{ id: string }>("SELECT id FROM equipment WHERE canonical_key = ? AND id <> ?", [key, slot.id]);
    if (taken !== null) continue;
    const own = await transaction.getFirstAsync<{ id: string; name: string }>("SELECT id, name FROM equipment WHERE id = ?", [slot.id]);
    if (own === null) {
      await transaction.runAsync("INSERT INTO equipment (id, name, canonical_key, is_active, created_at) VALUES (?, ?, ?, 1, ?)", [slot.id, slot.label, key, now]);
    } else if (slotOfName078(own.name) === slot.id && own.name !== slot.label) {
      // Rattachement par nom seulement : un matériel de cet identifiant portant un autre nom n'est pas touché.
      await transaction.runAsync("UPDATE equipment SET name = ?, canonical_key = ? WHERE id = ?", [slot.label, key, slot.id]);
    }
  }
}
