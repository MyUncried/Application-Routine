import type { Database } from "../Database";

/**
 * Familles gestuelles des mouvements personnels (version 84, `migration084`, 31/12/2026) — Hermann : « la famille gestuelle doit être
 * renseignée pour une fiche créée aussi » ; « Choix multiple limité à 3, avec au moins une famille obligatoire pour un mouvement du
 * catalogue publié. ». 001..083 inchangées. Un échec laisse `user_version` à 83.
 *
 * Additive, même patron que les spécialités (`movement_specialties`, 080) : un lien par mouvement et par famille, famille d'un catalogue
 * installé repérée par son catalogue et son identifiant (même identité que les filtres), libellé gardé pour l'affichage. La limite de
 * trois est contrôlée à l'écriture par la validation du Mouvement. Aucun mouvement existant n'est modifié : sans lien, un mouvement
 * personnel n'a pas de famille renseignée ; les mouvements importés gardent celles de leur fiche, lues dans le registre des catalogues.
 * Rejouable sans effet.
 */
const MIGRATION_084_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS movement_gestural_families (
  movement_id TEXT NOT NULL REFERENCES movements(id) ON UPDATE RESTRICT ON DELETE CASCADE,
  catalogue_id TEXT NOT NULL,
  family_id TEXT NOT NULL,
  label TEXT NOT NULL,
  position INTEGER NOT NULL,
  PRIMARY KEY (movement_id, catalogue_id, family_id)
)`,
];

export async function applyMigration084(transaction: Database): Promise<void> {
  for (const statement of MIGRATION_084_STATEMENTS) await transaction.execAsync(statement);
}
