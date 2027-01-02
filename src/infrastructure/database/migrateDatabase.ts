import { canonicalBodyZoneKey } from "@/domain/body-zones/BodyZone";
import { canonicalLabelKey } from "@/domain/labels/Label";
import { DATABASE_VERSION, LOCAL_USER_SINGLETON_KEY } from "./constants";
import type { Database } from "./Database";
import { MIGRATION_001 } from "./migrations/migration001";
import { MIGRATION_002 } from "./migrations/migration002";
import { MIGRATION_003 } from "./migrations/migration003";
import { MIGRATION_004 } from "./migrations/migration004";
import { MIGRATION_005 } from "./migrations/migration005";
import { MIGRATION_006 } from "./migrations/migration006";
import { MIGRATION_007 } from "./migrations/migration007";
import { MIGRATION_008_COLUMNS, MIGRATION_008_FINALIZE } from "./migrations/migration008";
import { MIGRATION_009 } from "./migrations/migration009";
import { applyMigration010 } from "./migrations/migration010";
import { applyMigration011 } from "./migrations/migration011";
import { applyMigration012 } from "./migrations/migration012";
import { applyMigration013 } from "./migrations/migration013";
import { applyMigration014 } from "./migrations/migration014";
import { applyMigration015 } from "./migrations/migration015";
import { applyMigration016 } from "./migrations/migration016";
import { applyMigration017 } from "./migrations/migration017";
import { applyMigration018 } from "./migrations/migration018";
import { applyMigration019 } from "./migrations/migration019";
import { applyMigration020 } from "./migrations/migration020";
import { applyMigration021 } from "./migrations/migration021";
import { applyMigration022 } from "./migrations/migration022";
import { applyMigration023 } from "./migrations/migration023";
import { applyMigration024 } from "./migrations/migration024";
import { applyMigration025 } from "./migrations/migration025";
import { applyMigration026 } from "./migrations/migration026";
import { applyMigration027 } from "./migrations/migration027";
import { applyMigration028 } from "./migrations/migration028";
import { applyMigration029 } from "./migrations/migration029";
import { applyMigration030, MIGRATION_030_CATALOGUE_PREFERENCES } from "./migrations/migration030";
import { applyMigration031, MIGRATION_031_ROUTINES } from "./migrations/migration031";
import { applyMigration032 } from "./migrations/migration032";
import { applyMigration033 } from "./migrations/migration033";
import { applyMigration034 } from "./migrations/migration034";
import { applyMigration036 } from "./migrations/migration036";
import { applyMigration037 } from "./migrations/migration037";
import { applyMigration038 } from "./migrations/migration038";
import { applyMigration039 } from "./migrations/migration039";
import { applyMigration040, MIGRATION_040_MEDIA_VIEW } from "./migrations/migration040";
import { applyMigration041 } from "./migrations/migration041";
import { applyMigration042, MIGRATION_042_ACCOUNT } from "./migrations/migration042";
import { applyMigration043, MIGRATION_043_PAIN_READINGS } from "./migrations/migration043";
import { applyMigration044, MIGRATION_044_FEEDBACK } from "./migrations/migration044";
import { applyMigration045 } from "./migrations/migration045";
import { applyMigration046 } from "./migrations/migration046";
import { applyMigration047 } from "./migrations/migration047";
import { applyMigration048 } from "./migrations/migration048";
import { applyMigration049 } from "./migrations/migration049";
import { applyMigration050 } from "./migrations/migration050";
import { applyMigration051 } from "./migrations/migration051";
import { applyMigration052 } from "./migrations/migration052";
import { applyMigration053 } from "./migrations/migration053";
import { applyMigration054 } from "./migrations/migration054";
import { applyMigration055 } from "./migrations/migration055";
import { applyMigration056 } from "./migrations/migration056";
import { applyMigration057 } from "./migrations/migration057";
import { applyMigration058 } from "./migrations/migration058";
import { applyMigration059 } from "./migrations/migration059";
import { applyMigration060 } from "./migrations/migration060";
import { applyMigration061 } from "./migrations/migration061";
import { applyMigration062 } from "./migrations/migration062";
import { applyMigration063 } from "./migrations/migration063";
import { applyMigration064 } from "./migrations/migration064";
import { applyMigration065 } from "./migrations/migration065";
import { applyMigration067 } from "./migrations/migration067";
import { applyMigration068 } from "./migrations/migration068";
import { applyMigration069 } from "./migrations/migration069";
import { applyMigration070 } from "./migrations/migration070";
import { applyMigration071 } from "./migrations/migration071";
import { applyMigration072 } from "./migrations/migration072";
import { applyMigration073 } from "./migrations/migration073";
import { applyMigration074 } from "./migrations/migration074";
import { applyMigration075 } from "./migrations/migration075";
import { applyMigration076 } from "./migrations/migration076";
import { applyMigration077 } from "./migrations/migration077";
import { applyMigration078 } from "./migrations/migration078";
import { applyMigration079 } from "./migrations/migration079";
import { applyMigration080 } from "./migrations/migration080";
import { applyMigration081 } from "./migrations/migration081";
import { applyMigration082 } from "./migrations/migration082";
import { applyMigration083 } from "./migrations/migration083";
import { applyMigration084 } from "./migrations/migration084";
import { applyMigration085 } from "./migrations/migration085";
import { applyMigration086 } from "./migrations/migration086";
import { backupDatabase } from "./backupDatabase";
import { mergeAliasBodyZones } from "./mergeAliasBodyZones";
import { repairOrphanRows, SESSION_TREE_TABLES } from "./repairOrphanRows";

type UserVersionRow = { user_version: number };
type CountRow = { count: number };
type NamedRow = { id: string; name: string };

/**
 * Applique séquentiellement chaque migration additive manquante, jamais en
 * bloc : une base à la version 1 (T01-S01…S08) ne rejoue jamais
 * `MIGRATION_001` (déjà appliquée, immuable — « Conservation des acquis »).
 * `MIGRATION_002` (T01-S09) porte à la version 2, `MIGRATION_003` (T01-S10,
 * mode `TO_FAILURE` — reconstruction additive de `activities`) à la version
 * 3, `MIGRATION_004` (T02-S02, Récupération attachée + suppression des
 * Activités `RECOVERY`) à la version 4, `MIGRATION_005` (V2-BILAT-01,
 * configuration de bilatéralité `activities.side_mode`/`tours.side_mode`)
 * à la version 5. Une base neuve (version 0) les traverse toutes à la suite,
 * dans le même ordre. `migration001.ts` n'est
 * jamais modifié : chaque migration reste un fichier indépendant, exécuté une
 * fois, jamais réécrit.
 *
 * `PRAGMA foreign_keys` étant un no-op dans une transaction (SQLite),
 * `MIGRATION_003` et `MIGRATION_004` s'appuient sur
 * `PRAGMA defer_foreign_keys=ON` dans cette même transaction partagée (Q2-A)
 * — le runner n'est pas restructuré.
 *
 * Toute la séquence s'exécute dans UNE transaction exclusive : un échec à
 * n'importe quelle étape annule l'intégralité des migrations appliquées
 * pendant ce run et laisse `user_version` inchangé (aucun état intermédiaire
 * persisté, aucune Récupération à moitié convertie).
 *
 * PRE-7 (A1.2) : `targetVersion` (défaut `DATABASE_VERSION`) arrête la chaîne
 * à une version antérieure — réservé aux preuves des migrations historiques,
 * qui lisent une base v11 sans la transition de `migration012`. L'application
 * appelle toujours la forme par défaut.
 */
export async function migrateDatabase(
  database: Database,
  /** Horloge des avis de `migration010` et `migration012` (ISO 8601 UTC) — injectable pour les tests. */
  now: () => string = () => new Date().toISOString(),
  targetVersion: number = DATABASE_VERSION,
): Promise<void> {
  if (!Number.isInteger(targetVersion) || targetVersion < 1 || targetVersion > DATABASE_VERSION) {
    throw new Error(`Unsupported target database version ${targetVersion}.`);
  }
  const versionRow = await database.getFirstAsync<UserVersionRow>("PRAGMA user_version");
  const currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion > DATABASE_VERSION) {
    throw new Error(
      `Database version ${currentVersion} is newer than supported version ${DATABASE_VERSION}.`,
    );
  }

  // Recette iPhone du 20/11/2026 : tables additives 030 et 031 absentes d'une base qui les annonce, recréées
  // avant toute migration suivante (032 et 034 modifient la table des Routines).
  await repairMissingTables(database, currentVersion);

  if (currentVersion >= targetVersion) {
    if (targetVersion === DATABASE_VERSION) {
      await repairOrphanRows(database, SESSION_TREE_TABLES);
      await mergeAliasBodyZones(database);
    }
    return;
  }

  // Lot « Format objet », étape 2 (02/12/2026) : copie contrôlée du fichier de base avant la migration 046 (séances transformées en
  // Formats) ; un échec lève une erreur et aucune migration n'est appliquée (`backupDatabase`). Base en mémoire : sans objet.
  // Lot 1 Distance (07/12/2026) : même copie avant la migration 049 (reconstruction de la table des exercices).
  // Programmes, lot 1 (11/12/2026) : même copie avant la migration 050 (première recette sur une base réelle).
  if (
    currentVersion >= 1 &&
    ((currentVersion < 46 && targetVersion >= 46) || (currentVersion < 49 && targetVersion >= 49) || (currentVersion < 50 && targetVersion >= 50))
  ) {
    await backupDatabase(database, currentVersion, now);
  }

  await database.withExclusiveTransactionAsync(async (transaction) => {
    let version = currentVersion;

    // Chaque étape s'arrête à `targetVersion` (défaut : la dernière).
    const pending = (step: number): boolean => version === step && version < targetVersion;

    if (pending(0)) {
      await transaction.execAsync(MIGRATION_001);
      await transaction.runAsync(
        `INSERT OR IGNORE INTO users (singleton_key, id, created_at)
         VALUES (?, 'usr_' || lower(hex(randomblob(16))), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`,
        [LOCAL_USER_SINGLETON_KEY],
      );
      version = 1;
    }

    if (pending(1)) {
      await transaction.execAsync(MIGRATION_002);
      version = 2;
    }

    if (pending(2)) {
      await transaction.execAsync(MIGRATION_003);
      version = 3;
    }

    if (pending(3)) {
      await transaction.execAsync(MIGRATION_004);
      version = 4;
    }

    if (pending(4)) {
      await transaction.execAsync(MIGRATION_005);
      version = 5;
    }

    if (pending(5)) {
      await transaction.execAsync(MIGRATION_006);
      version = 6;
    }

    if (pending(6)) {
      await transaction.execAsync(MIGRATION_007);
      version = 7;
    }

    if (pending(7)) {
      await transaction.execAsync(MIGRATION_008_COLUMNS);

      // Les clés normalisées (NFD, casse) ne sont pas exprimables en SQL
      // pur : chaque Étiquette/Zone déjà persistée (seed `migration007`, ou
      // une installation antérieure) reçoit la sienne, calculée en
      // JavaScript par la MÊME fonction que `LabelRepository.create`/
      // `BodyZoneRepository.create` — jamais une seconde implémentation
      // divergente.
      const labelRows = await transaction.getAllAsync<NamedRow>("SELECT id, name FROM labels");
      for (const row of labelRows) {
        await transaction.runAsync("UPDATE labels SET canonical_key = ? WHERE id = ?", [
          canonicalLabelKey(row.name),
          row.id,
        ]);
      }
      const bodyZoneRows = await transaction.getAllAsync<NamedRow>(
        "SELECT id, name FROM body_zones",
      );
      for (const row of bodyZoneRows) {
        await transaction.runAsync("UPDATE body_zones SET canonical_key = ? WHERE id = ?", [
          canonicalBodyZoneKey(row.name),
          row.id,
        ]);
      }

      await transaction.execAsync(MIGRATION_008_FINALIZE);
      version = 8;
    }

    // PRE-3 : colonnes et table additives uniquement — aucun backfill,
    // aucune lecture du Profil, aucune réécriture des valeurs existantes.
    if (pending(8)) {
      await transaction.execAsync(MIGRATION_009);
      version = 9;
    }

    // PRE-4 (story 1.1, AD-4) : deux Modes et Cible typée — étape JavaScript
    // (classement, écart des illisibles, conversion v2, reconstruction
    // d'`activities`, avis), dans CETTE transaction : toute erreur
    // structurelle annule l'ensemble et laisse `user_version` inchangé (H6).
    if (pending(9)) {
      await applyMigration010(transaction, now);
      version = 10;
    }

    // PRE-6 (story 1.1, AD-34, AD-35) : nature du Circuit et présence de la
    // récupération — `ADD COLUMN` idempotents et reprise, dans CETTE
    // transaction : un échec annule tout et laisse `user_version` inchangé.
    if (pending(10)) {
      await applyMigration011(transaction);
      version = 11;
    }

    // PRE-7 (A1.2, D-440 assouplie) : schéma MFN et transition PONCTUELLE —
    // Exercices et Séances supprimés une seule fois, Profil, Catégories et
    // Zones conservés, avis ; dans CETTE transaction : un échec annule tout et
    // laisse `user_version` à 11. Jamais rejouée (garde `user_version`).
    if (pending(11)) {
      await applyMigration012(transaction, now);
      version = 12;
    }

    // PRE-7 (R-3, D-445 C05, Q1 et Q2 de Hermann du 26/10/2026) : occurrence sans copie de
    // contenu, nom unique, alias ; réinitialisation PONCTUELLE des Mouvements, Niveaux,
    // Exercices et Séances, Profil et référentiels conservés, avis ; dans CETTE transaction :
    // un échec annule tout et laisse `user_version` à 12. Jamais rejouée.
    if (pending(12)) {
      await applyMigration013(transaction, now);
      version = 13;
    }

    // PRE-8 (A.3, D-449 §4) : structure générale de la Séance, conversion SANS PERTE des Séances
    // existantes (aucune réinitialisation) ; un échec annule tout et laisse `user_version` à 13.
    if (pending(13)) {
      await applyMigration014(transaction);
      version = 14;
    }

    // PRE-8 (B.8, arbitrages Q5 à Q8 du 27/10/2026) : archivage du Mouvement, colonne additive
    // `movements.archived_at` ; aucun Mouvement n'est archivé par la migration. Un échec annule
    // tout et laisse `user_version` à 14.
    if (pending(14)) {
      await applyMigration015(transaction);
      version = 15;
    }

    // PRE-9 (A.1, D-451, ARB-06) : Exercice direct de Cycle et Point d'arrêt dans un Cycle ;
    // `activities` et `session_stop_points` reconstruites SANS PERTE (lignes recopiées, aucune
    // Séance modifiée). Un échec annule tout et laisse `user_version` à 15.
    if (pending(15)) {
      await applyMigration016(transaction);
      version = 16;
    }

    // PRE-9 (C.1, ARB-03, FMT-02) : Format porté par un Circuit ou un Exercice et origine de
    // [Correction du 30/10 : Format porté par l'Exercice seul (D-02) ; `tours.format_*` vestiges inutilisés.]
    // création de la Séance ; colonnes additives nullables, toute Séance existante reste libre
    // (FMT-40). Un échec annule tout et laisse `user_version` à 16.
    if (pending(16)) {
      await applyMigration017(transaction);
      version = 17;
    }

    // PRE-9 (A.2b, décisions de Hermann des 30 et 31/10/2026) : durée facultative d'une phase du
    // Mouvement, colonne additive nullable `movement_phases.duration_seconds` ; toute phase existante
    // reste sans durée. Un échec annule tout et laisse `user_version` à 17.
    if (pending(17)) {
      await applyMigration018(transaction);
      version = 18;
    }

    // PRE-9 (recette iPhone n° 2 du 31/10/2026, constat e, décisions de Hermann du 31/10) : marque
    // « Paramètre à vérifier » d'un Exercice, colonnes additives nullables
    // `activities.phases_to_verify` et `activity_definitions.phases_to_verify` ; tout Exercice
    // existant reste sans marque. Un échec annule tout et laisse `user_version` à 18.
    if (pending(18)) {
      await applyMigration019(transaction);
      version = 19;
    }

    // PRE-9 (recette iPhone n° 3 du 03/11/2026, autres constats, décision de Hermann du 03/11) : modèle
    // d'origine d'un Circuit créé par la fenêtre Formats, colonne additive nullable `tours.origin_model`
    // (CHECK sur les dix clés de modèle) ; tout Circuit existant reste « Circuit ». Un échec annule tout
    // et laisse `user_version` à 19.
    if (pending(19)) {
      await applyMigration020(transaction);
      version = 20;
    }

    // PRE-9 (A.3, décision de Hermann du 04/11/2026 : « Hermann abandonne la conversion sans perte
    // prévue par A.4 : les anciens exercices concernés par cette conversion peuvent être supprimés
    // plutôt que migrés. ») : suppression des anciennes définitions du Catalogue, table conservée
    // vide (sa suppression, A.5, reste non autorisée). Un échec annule tout et laisse
    // `user_version` à 20.
    if (pending(20)) {
      await applyMigration021(transaction);
      version = 21;
    }

    // PRE-9 (reprise Formats du 04/11/2026, §6 quinquies) : nom du Circuit, colonne additive nullable
    // `tours.name` ; tout Circuit existant garde son nom par défaut. Un échec laisse `user_version` à 21.
    if (pending(21)) {
      await applyMigration022(transaction);
      version = 22;
    }

    // PRE-9 (décisions EMOM du 07/11/2026, réponse 3 de Hermann) : Récupération à 0 s des EMOM d'un Circuit alterné
    // ou d'un Circuit porteur EMOM, reprise de données sans changement de schéma. Un échec laisse `user_version` à 22.
    if (pending(22)) {
      await applyMigration023(transaction);
      version = 23;
    }

    // PRE-10 (moteur d'exécution) : tables additives `executions` et `execution_results`. Un échec laisse `user_version` à 23.
    if (pending(23)) {
      await applyMigration024(transaction);
      version = 24;
    }

    // Suite PRE-10 son et voix : préférence « Annoncer les répétitions ou la durée ». Un échec laisse `user_version` à 24.
    if (pending(24)) {
      await applyMigration025(transaction);
      version = 25;
    }

    // Suite PRE-10 son et voix : catégories d'annonces séparées. Un échec laisse `user_version` à 25.
    if (pending(25)) {
      await applyMigration026(transaction);
      version = 26;
    }

    // Suite PRE-10 son et voix : annonce des phases du mouvement. Un échec laisse `user_version` à 26.
    if (pending(26)) {
      await applyMigration027(transaction);
      version = 27;
    }

    // Fin de PRE-10 : guidage propre à une Séance. Un échec laisse `user_version` à 27.
    if (pending(27)) {
      await applyMigration028(transaction);
      version = 28;
    }

    // Guidage sonore par événement (Profil et Séance). Un échec laisse `user_version` à 28.
    if (pending(28)) {
      await applyMigration029(transaction);
      version = 29;
    }

    // Catalogue des Mouvements : présentation liste / grille mémorisée (16/11/2026). Un échec laisse `user_version` à 29.
    if (pending(29)) {
      await applyMigration030(transaction);
      version = 30;
    }

    // Planification : Routines, entrées et retraits d’occurrence (13/11/2026). Un échec laisse `user_version` à 30.
    if (pending(30)) {
      await applyMigration031(transaction);
      version = 31;
    }

    // Planification : nom des planifications (18/11/2026, D-522). Un échec laisse `user_version` à 31.
    if (pending(31)) {
      await applyMigration032(transaction);
      version = 32;
    }

    // Planification : lien occurrence ↔ Exécution (19/11/2026, statuts des occurrences). Un échec laisse `user_version` à 32.
    if (pending(32)) {
      await applyMigration033(transaction);
      version = 33;
    }

    // Planification : occurrences enregistrées et archivage des routines (20/11/2026, D-536, D-537). Un échec laisse `user_version` à 33.
    if (pending(33)) {
      await applyMigration034(transaction);
      version = 34;
    }

    // Version 35 : réservée à la migration 035 des Programmes (mission parallèle PROG-CAT-01), absente de cette branche. Elle
    // s'insère ici à l'intégration ; une base passée en 36 par cette branche seule doit alors recevoir 035, idempotente.
    if (pending(34)) {
      version = 35;
    }

    // Planification : mode du nom des routines (21/11/2026, D-553). Un échec laisse `user_version` à 35.
    if (pending(35)) {
      await applyMigration036(transaction);
      version = 36;
    }

    // Planification : créneau ajouté hors de la répétition (21/11/2026, D-554, RM-273). Un échec laisse `user_version` à 36.
    if (pending(36)) {
      await applyMigration037(transaction);
      version = 37;
    }

    // Programmes : table `programs`, rattachement des routines, programme figé sur l'exécution, accord au suivi de la
    // douleur (21/11/2026, PROG-CAT-01, D-543 à D-552). Un échec laisse `user_version` à 37.
    if (pending(37)) {
      await applyMigration038(transaction);
      version = 38;
    }

    // D-530 (18/11/2026) : interrupteur « Annonce des tours » (développé comme version 31 sur la branche Formats, renuméroté 39
    // à la consolidation du 24/11/2026). Un échec laisse `user_version` à 38.
    if (pending(38)) {
      await applyMigration039(transaction);
      version = 39;
    }

    // D-600 (24-25/11/2026) : vue retenue d'une photo (marquage des photos), colonnes additives de `media_assets`.
    // Un échec laisse `user_version` à 39.
    if (pending(39)) {
      await applyMigration040(transaction);
      version = 40;
    }

    // D-608 (26/11/2026) : HIIT, clé admise par `sessions.origin` et `tours.origin_model`. Un échec laisse `user_version` à 40.
    if (pending(40)) {
      await applyMigration041(transaction);
      version = 41;
    }

    // T1 Compte (25/11/2026, CPT-02, CPT-14, CPT-32) : lien de compte et état du rattachement, tables additives.
    // Développée comme version 40 sur `compte/lot-1`, renumérotée 42 (intégration du 26/11/2026). Un échec laisse `user_version` à 41.
    if (pending(41)) {
      await applyMigration042(transaction);
      version = 42;
    }

    // D-427 / D-577 (réponse de Hermann du 27/11/2026, « Oui il faut la stocker ») : relevés de douleur avant la séance, table
    // additive. Un échec laisse `user_version` à 42.
    if (pending(42)) {
      await applyMigration043(transaction);
      version = 43;
    }

    // D-578 à D-581 / D-427 (27/11/2026) : fin de séance — ressenti à cinq niveaux et commentaire, douleur après la séance.
    // Un échec laisse `user_version` à 43.
    if (pending(43)) {
      await applyMigration044(transaction);
      version = 44;
    }

    // Photo de fin de séance (décision de Hermann du 27/11/2026, point 4) : adresse de la copie privée. Un échec laisse `user_version` à 44.
    if (pending(44)) {
      await applyMigration045(transaction);
      version = 45;
    }

    // Lot « Format objet », étape 2 (D-618 à D-626, 02/12/2026) : table `formats`, rattachement des exercices, récupération du
    // circuit, transformation figée des séances ; séances non migrables laissées intactes et listées. Un échec laisse `user_version` à 45.
    if (pending(45)) {
      await applyMigration046(transaction, { now });
      version = 46;
    }

    // D-631 (04/12/2026) : format d'un modèle (Tabata, Superset…) dans un circuit groupé — `tours.parent_tour_id`. Un échec laisse
    // `user_version` à 46.
    if (pending(46)) {
      await applyMigration047(transaction);
      version = 47;
    }

    // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : Récupération entre les blocs propre à chaque
    // format — `tours.block_recovery_seconds`, `formats.block_recovery_seconds`. Un échec laisse `user_version` à 47.
    if (pending(47)) {
      await applyMigration048(transaction);
      version = 48;
    }

    if (pending(48)) {
      await applyMigration049(transaction);
      version = 49;
    }

    // Programmes, lot 1 (11/12/2026) : calendrier versionné, fin fixe (D-673), marque de placement à la main (D-674 B2).
    // Arbitrage M-1 : après la chaîne 046 à 049 des Formats. Un échec laisse `user_version` à 49.
    if (pending(49)) {
      await applyMigration050(transaction);
      version = 50;
    }

    // Programmes, lot 2b (12/12/2026) : « Garder les deux » mémorisé (B16). Un échec laisse `user_version` à 50.
    if (pending(50)) {
      await applyMigration051(transaction);
      version = 51;
    }

    // Programmes, lot 4 (12/12/2026) : vue du plan mémorisée par programme (D-672). Un échec laisse `user_version` à 51.
    if (pending(51)) {
      await applyMigration052(transaction);
      version = 52;
    }

    // Programmes, structure (12/12/2026) : date du premier repos F dans chaque version (D-690). Un échec laisse `user_version` à 52.
    if (pending(52)) {
      await applyMigration053(transaction);
      version = 53;
    }

    // Programmes, phase unique (12/12/2026) : une phase sans nom dans chaque version qui n'en a pas (P-6). Un échec laisse
    // `user_version` à 53.
    if (pending(53)) {
      await applyMigration054(transaction);
      version = 54;
    }

    // Programmes, rythme des repos (12/12/2026) : repos existants en personnalisé (RP-7). Un échec laisse `user_version` à 54.
    if (pending(54)) {
      await applyMigration055(transaction);
      version = 55;
    }

    // Programmes, vues descriptives (13/12/2026) : vues « liste » et « tableau » mémorisées (D-692, essai). Un échec laisse
    // `user_version` à 55.
    if (pending(55)) {
      await applyMigration056(transaction);
      version = 56;
    }

    // Programmes, couleurs des phases (13/12/2026) : thème de couleurs de chaque programme, « Doux » par défaut (D-694). Un échec laisse
    // `user_version` à 56.
    if (pending(56)) {
      await applyMigration057(transaction);
      version = 57;
    }

    // Planification, unité du « pendant » (14/12/2026, recette — KO « Fin ») : colonne `routines.end_unit`. Un échec laisse
    // `user_version` à 57.
    if (pending(57)) {
      await applyMigration058(transaction);
      version = 58;
    }

    // Planification, unité Mois du « pendant » (14/12/2026, recette, 15 h 45) : colonne `routines.end_count_unit`. Un échec laisse
    // `user_version` à 58.
    if (pending(58)) {
      await applyMigration059(transaction);
      version = 59;
    }

    // Routines, noms sans « (2) » des anciennes copies (14/12/2026, Hermann : « Oui tu peux les retirer »). Un échec laisse
    // `user_version` à 59.
    if (pending(59)) {
      await applyMigration060(transaction);
      version = 60;
    }

    // Lot 5 des programmes : paliers des routines (tables vides, colonnes nulles). Un échec laisse `user_version` à 60.
    if (pending(60)) {
      await applyMigration061(transaction);
      version = 61;
    }

    // D-698 : échéances des routines (colonnes, bornes liées D-635 reprises en échéances). Un échec laisse `user_version` à 61.
    if (pending(61)) {
      await applyMigration062(transaction);
      version = 62;
    }

    // D-702 : plusieurs repos par programme (`rest` + `restMode` → liste `rests`). Un échec laisse `user_version` à 62.
    if (pending(62)) {
      await applyMigration063(transaction);
      version = 63;
    }

    // D-703 : les phases font la durée (semaine partielle dans la première phase, durée = somme des phases). Un échec laisse
    // `user_version` à 63.
    if (pending(63)) {
      await applyMigration064(transaction);
      version = 64;
    }

    // D-706 : début d'une routine commencée ramené à sa première séance réalisée, sans échéance de début. Un échec laisse
    // `user_version` à 64.
    if (pending(64)) {
      await applyMigration065(transaction);
      version = 65;
    }

    // Correction D-706 (Hermann, 17/12/2026) : séance réalisée = complétée, partielle ou interrompue. La 065 corrigée est rejouée pour
    // les bases déjà en 65 (idempotente). Un échec laisse `user_version` à 65.
    if (pending(65)) {
      await applyMigration065(transaction);
      version = 66;
    }

    // D-705, mode « Par phase » : phase de départ de chaque palier, reprise des routines « Au début de chaque phase ». Un échec laisse
    // `user_version` à 66.
    if (pending(66)) {
      await applyMigration067(transaction);
      version = 67;
    }

    // D-708 : chaque palier porte ce qui le déclenche — la durée de chaque palier devient le déclenchement du suivant, P1 à 0. Un échec
    // laisse `user_version` à 67.
    if (pending(67)) {
      await applyMigration068(transaction);
      version = 68;
    }

    // « Pendant N semaines » en semaines de 7 jours (Hermann, 18/12/2026) : routines en semaines civiles hors lundi passées en
    // « jusqu’au » leur date de fin actuelle. Un échec laisse `user_version` à 68.
    if (pending(68)) {
      await applyMigration069(transaction);
      version = 69;
    }

    // Unité de la durée d'un programme (Hermann, 19/12/2026) : colonne `programs.duration_unit`. Un échec laisse `user_version` à 69.
    if (pending(69)) {
      await applyMigration070(transaction);
      version = 70;
    }

    // « Pendant N mois » compté depuis le début (Hermann, 19/12/2026) : routines en mois civils passées en « jusqu’au » leur date de
    // fin actuelle. Un échec laisse `user_version` à 70.
    if (pending(70)) {
      await applyMigration071(transaction);
      version = 71;
    }

    // D-711 (Hermann, 20/12/2026) : semaines allégées des routines, colonne `routines.deload_json`. Un échec laisse `user_version` à 71.
    if (pending(71)) {
      await applyMigration072(transaction);
      version = 72;
    }

    // D-713 (Hermann, 21/12/2026) : répétition et jours par palier, planification datée des routines. Un échec laisse `user_version` à 72.
    if (pending(72)) {
      await applyMigration073(transaction);
      version = 73;
    }

    // Hermann, 23/12/2026 (« Oui supprime. ») : créneaux nommés, antérieurs à la création de leur routine. Un échec laisse `user_version` à 73.
    if (pending(73)) {
      await applyMigration074(transaction, now());
      version = 74;
    }

    // Hermann, 24/12/2026 (« Je veux l'ajouter aux mouvements ») : référentiel Matériel et liens des mouvements. Un échec laisse `user_version` à 74.
    if (pending(74)) {
      await applyMigration075(transaction, now());
      version = 75;
    }

    // Hermann, 24/12/2026 (carte « PROG 7f ») : format utilisé d'un programme. Un échec laisse `user_version` à 75.
    if (pending(75)) {
      await applyMigration076(transaction);
      version = 76;
    }

    // D-719 (Hermann, 26/12/2026) : position d'une routine dans le cycle. Un échec laisse `user_version` à 76.
    if (pending(76)) {
      await applyMigration077(transaction);
      version = 77;
    }

    // D-722 / D-723 (Hermann, 27/12/2026) : spécialités figées d'une séance, zones et matériel alignés sur la spécification. Un échec laisse `user_version` à 77.
    if (pending(77)) {
      await applyMigration078(transaction, now());
      version = 78;
    }

    // Liste de Hermann du 27/12/2026 : matériel en 16 valeurs, fusions sans perte de rattachement. Un échec laisse `user_version` à 78.
    if (pending(78)) {
      await applyMigration079(transaction, now());
      version = 79;
    }

    // Hermann, 27/12/2026 (« Tu peux lancer la saisie manuelle des spécialités des mouvements personnels dans la fiche mouvement. ») :
    // spécialités d'un mouvement personnel. Un échec laisse `user_version` à 79.
    if (pending(79)) {
      await applyMigration080(transaction);
      version = 80;
    }

    // D-721 (Hermann, 28/12/2026) : séance replanifiée depuis le tableau de bord du programme, liée au créneau manqué qu'elle remplace.
    // Un échec laisse `user_version` à 80.
    if (pending(80)) {
      await applyMigration081(transaction);
      version = 81;
    }

    // D-723 (Hermann, 28/12/2026 : « relier la douleur à l'exercice ») : mouvements rattachés à la douleur de fin de séance (6 à 10).
    // Un échec laisse `user_version` à 81.
    if (pending(81)) {
      await applyMigration082(transaction);
      version = 82;
    }

    // D-721, complément de Hermann du 29/12/2026 (« Ignorer » : « retire la séance de la liste, elle reste comptée comme manquée ») :
    // séances manquées ignorées. Un échec laisse `user_version` à 82.
    if (pending(82)) {
      await applyMigration083(transaction);
      version = 83;
    }

    // Hermann, 31/12/2026 (« la famille gestuelle doit être renseignée pour une fiche créée aussi ») : familles gestuelles des
    // mouvements personnels. Un échec laisse `user_version` à 83.
    if (pending(83)) {
      await applyMigration084(transaction);
      version = 84;
    }

    // D-733 et D-729 (Hermann, 31/12/2026) : raisons des arrêts, effort de la séance, option du programme et action appliquée de l'écran
    // Complètes. Un échec laisse `user_version` à 84.
    if (pending(84)) {
      await applyMigration085(transaction);
      version = 85;
    }

    // Hermann, 01/01/2027 : ressenti retiré de la synthèse d'une séance arrêtée — `execution_feedback.feeling` facultatif. Un échec
    // laisse `user_version` à 85.
    if (pending(85)) {
      await applyMigration086(transaction);
      version = 86;
    }

    if (version !== targetVersion) {
      throw new Error(`Database migration stopped at version ${version} instead of ${targetVersion}.`);
    }

    const userCount = await transaction.getFirstAsync<CountRow>(
      "SELECT COUNT(*) AS count FROM users WHERE singleton_key = ?",
      [LOCAL_USER_SINGLETON_KEY],
    );

    if (userCount?.count !== 1) {
      throw new Error("The local user could not be initialized.");
    }

    await transaction.execAsync(`PRAGMA user_version = ${targetVersion}`);
  });

  // Recette iPhone du 20/11/2026 : Exercices, Circuits, Cycles et Points d'arrêt restés après la suppression de leur
  // Séance quand les clés étrangères étaient inactives dans les transactions de l'appareil (`repairOrphanRows`). Base courante seulement : les preuves des migrations
  // historiques (`targetVersion` antérieure) lisent la base telle quelle.
  if (targetVersion === DATABASE_VERSION) {
    await repairOrphanRows(database, SESSION_TREE_TABLES);
    // Recette du 02/01/2027 (D-734) : zones hors famille remplacées par une zone des familles (`mergeAliasBodyZones`).
    await mergeAliasBodyZones(database);
  }
}

/**
 * Recette iPhone du 20/11/2026 (Routine BMAD : « no such table: routines » avec une base déclarée en version 31).
 * Une base peut annoncer une version sans contenir les tables additives de cette version : elle a été migrée par un
 * code dont la numérotation différait (branches de travail successives, migration des routines numérotée 030 puis 031).
 * Pour les migrations purement additives 030 (version 30 ou plus) et 031 (version 31 exactement), une table absente
 * est créée telle que la migration la crée, avant les migrations suivantes ; rien n'est modifié ni supprimé, `user_version` est inchangé. Cause exacte de l'état observé : indéterminée.
 */
async function repairMissingTables(database: Database, version: number): Promise<void> {
  const tables = new Set(
    (await database.getAllAsync<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table'")).map((row) => row.name),
  );
  const statements: string[] = [];
  const missing = (name: string) => !tables.has(name);
  if (version >= 30 && missing("catalogue_preferences")) statements.push(MIGRATION_030_CATALOGUE_PREFERENCES);
  // Version 31 seulement : à partir de 32, les Routines ont reçu d'autres colonnes (032, 034) ; une table absente
  // à ce stade n'est pas recréée ici (la forme 031 ne suffirait pas).
  if (version === 31) {
    for (const statement of MIGRATION_031_ROUTINES) {
      const table = /^CREATE TABLE (\w+)/.exec(statement)?.[1];
      const index = /^CREATE INDEX (\w+) ON (\w+)/.exec(statement);
      if (table !== undefined && missing(table)) statements.push(statement);
      else if (index && missing(index[2] as string)) statements.push(statement.replace("CREATE INDEX", "CREATE INDEX IF NOT EXISTS"));
    }
  }
  // Recette iPhone du 26/11/2026 (Routine BMAD : « no such table: account_link » avec une base en version 40) : la
  // version 40 a aussi été prise par la branche du marquage des photos (PR #458, colonnes `view_*` de `media_assets`).
  // Tables du compte absentes d'une base en version 40 ou plus : créées telles que 040 les crée (création idempotente).
  if (version >= 40 && (missing("account_link") || missing("account_lifecycle"))) statements.push(MIGRATION_042_ACCOUNT);
  // Version 43 prise par une autre branche (collision de numéro) : table des relevés de douleur créée telle que 043 la crée.
  if (version >= 43 && missing("execution_pain_readings")) statements.push(MIGRATION_043_PAIN_READINGS);
  // Version 44 prise par une autre branche : table du ressenti créée telle que 044 la crée.
  if (version >= 44 && missing("execution_feedback")) statements.push(MIGRATION_044_FEEDBACK);
  // Cas symétrique (intégration du 26/11/2026) : base passée en version 40 par `compte/lot-1` (tables du compte), sans les
  // colonnes de la vue retenue d'une photo (040 du marquage). Colonnes absentes : ajoutées telles que 040 les ajoute.
  if (version >= 40 && !missing("media_assets")) {
    const columns = await database.getAllAsync<{ name: string }>("PRAGMA table_info(media_assets)");
    if (!columns.some((column) => column.name === "view_x")) statements.push(...MIGRATION_040_MEDIA_VIEW);
  }
  // Base passée en version 41 par la branche du compte (avant HIIT) : `CHECK` HIIT absents. La 041 est idempotente
  // (colonne déjà élargie laissée telle quelle) : elle est rejouée si la clé HIIT manque.
  const sessionsSql = (await database.getFirstAsync<{ sql: string | null }>("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'sessions'"))?.sql;
  const hiitMissing = version >= 41 && typeof sessionsSql === "string" && sessionsSql.includes("origin") && !sessionsSql.includes("'HIIT'");
  if (statements.length === 0 && !hiitMissing) return;
  await database.withExclusiveTransactionAsync(async (transaction) => {
    for (const statement of statements) await transaction.execAsync(statement);
    if (hiitMissing) await applyMigration041(transaction);
  });
}

