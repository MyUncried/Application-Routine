import type { Database } from "../Database";

/**
 * Spécialités des mouvements personnels (version 80, `migration080`, 27/12/2026) — Hermann : « Mouvements personnels […] ce sera
 * renseigné manuellement », puis « Tu peux lancer la saisie manuelle des spécialités des mouvements personnels dans la fiche
 * mouvement. » (D-724, complément du 27/12/2026). 001..079 inchangées. Un échec laisse `user_version` à 79.
 *
 * Additive, même patron que le matériel (`movement_equipment`, 075) : un lien par mouvement et par spécialité, identifiant d'une des
 * 18 spécialités du référentiel fixe (`SPECIALTIES`, `dimensionReferentials.ts`, contrôlé à l'écriture par la validation du
 * Mouvement). Aucun mouvement existant n'est modifié : sans lien, un mouvement personnel n'a pas de spécialité renseignée ; les
 * mouvements importés gardent celles de leur fiche, lues dans le registre des catalogues. Rejouable sans effet.
 */
const MIGRATION_080_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS movement_specialties (
  movement_id TEXT NOT NULL REFERENCES movements(id) ON UPDATE RESTRICT ON DELETE CASCADE,
  specialty_id TEXT NOT NULL,
  PRIMARY KEY (movement_id, specialty_id)
)`,
  "CREATE INDEX IF NOT EXISTS movement_specialties_specialty_idx ON movement_specialties(specialty_id)",
];

export async function applyMigration080(transaction: Database): Promise<void> {
  for (const statement of MIGRATION_080_STATEMENTS) await transaction.execAsync(statement);
}
