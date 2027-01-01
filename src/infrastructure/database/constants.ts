export const DATABASE_NAME = "kodjo.db";
/**
 * **V2-CAT-01 : version 6** — `migration006` ajoute la persistance des
 * `ActivityDefinition` du Catalogue des activités (`activity_definitions`,
 * `activity_definition_body_zones`) — une racine persistante autonome,
 * distincte d'une `SessionActivity` de Séance. Elle ne convertit aucune
 * `SessionActivity` historique et n'introduit aucune donnée d'exécution,
 * d'archivage, de suppression ou de média fonctionnel (hors périmètre de
 * cette tranche). Le nom réservé `migration006`/`DATABASE_VERSION = 6` avait
 * été annoncé par `migration005` pour T03 — cette tranche V2-CAT-01
 * l'occupe à sa place ; T03 utilisera la prochaine version disponible.
 *
 * **V2-BILAT-01 (version 5, `migration005`)** : configuration de
 * bilatéralité (`activities.side_mode`, `tours.side_mode`, défaut
 * `'UNILATERAL'`) : `SideMode = UNILATERAL | RIGHT_LEFT | LEFT_RIGHT` de
 * l'occurrence d'Activité de Séance et du Tour.
 *
 * **T02-S02 (version 4, `migration004`)** : Récupération ATTACHÉE
 * (`activities.recovery_seconds`), conversion des anciennes lignes
 * techniques `RECOVERY` vers l'Activité qui les précède dans la même zone,
 * puis suppression. Elle ne persiste NI la Durée totale NI le pilote
 * d'interface (DM-015/DM-016 : dérivés, jamais canoniques).
 *
 * T01-S10 (version 3, `migration003`) : extension du `CHECK` de
 * `activities.execution_mode` au mode `TO_FAILURE` (D-111).
 */
/**
 * **V2-PRE-1 (version 7, `migration007`)** : référentiels persistants
 * additifs `body_zones`/`labels`, Profil singleton `profiles` et médias
 * d'Exercice `media_assets`/`activity_media` (plan §3.1/§3.2/§3.3/§13/§14).
 * Migration strictement additive — voir `migration007.ts` pour la limite
 * disclosée de cette invocation bornée (aucune reconstruction des tables
 * existantes).
 *
 * **V2-PRE-2 (version 8, `migration008`)** : Profil complété (deux défauts
 * de Séance, quatre préférences, identité, silhouette), clé normalisée
 * obligatoire et unique pour Étiquettes et Zones, et `activity_body_zones`
 * reconstruite sans `CHECK` sur les 10 identifiants historiques — une Zone
 * créée devient liable à une occurrence de Séance (plan §6.2).
 *
 * **PRE-3 (version 9, `migration009`)** : paramètres d'exécution canoniques
 * (JSON versionné nullable) sur définitions et occurrences, Catégorie des
 * copies, métadonnées natives des médias et liens ordonnés des occurrences
 * (`session_activity_media`) — migration additive, 001..008 inchangées.
 */
/**
 * **PRE-4 (version 10, `migration010`, story 1.1)** : deux Modes et Cible
 * typée par Série — JSON v2 dans `activity_definitions` et `activities`,
 * écart dénombré des Exercices illisibles, reconstruction d'`activities`
 * (CHECK sans l'ancien troisième mode, cible scalaire NULL admise) et table
 * `migration_notices` ; 001..009 inchangées.
 */
/**
 * **PRE-6 (version 11, `migration011`, story 1.1)** : nature du Circuit
 * (`tours.nature`, `TOURS` par défaut) et présence de la récupération
 * post-exercice (`activities.post_activity_recovery_present`, reprise à 1
 * pour toute valeur > 0) — `ADD COLUMN` seulement, idempotente ; 001..010
 * inchangées.
 */
/**
 * **PRE-7 (version 12, `migration012`, story A1.2)** : schéma « Mouvement,
 * filiation et niveaux » (`movements`, phases, Zones et médias du Mouvement,
 * `activity_definitions.movement_id` intègre, `activities.source_movement_id`
 * non nul sans clé étrangère) et transition PONCTUELLE de D-440 assouplie :
 * Exercices, Séances et associations supprimés une seule fois, Profil,
 * Catégories, Zones et Étiquettes conservés, avis `EXERCISES_AND_SESSIONS_RESET`.
 * 001..011 inchangées.
 */
/**
 * **PRE-7 (version 13, `migration013`, story R-3)** : modèle D-445 C05 —
 * occurrence sans copie de contenu (`activities` sans nom, description ni
 * Catégorie, `copy_number`, clé étrangère RESTRICT vers `movements`), nom de
 * Mouvement unique (C01), `movement_aliases`, retrait de `used` (C03) ;
 * `activity_body_zones` et `session_activity_media` supprimées. Transition
 * PONCTUELLE (Q2 de Hermann, 26/10/2026) : Mouvements, Niveaux, Exercices et
 * Séances supprimés une seule fois ; Profil, Catégories, Zones et Étiquettes
 * conservés ; avis `EXERCISES_AND_SESSIONS_RESET`. 001..012 inchangées.
 */
/**
 * **PRE-8 (version 14, `migration014`, story A.3)** : structure générale de la
 * Séance (D-449 §4) — Exercices, Circuits et Cycles successifs au niveau
 * principal, sans imbrication. Conversion SANS PERTE des Séances existantes,
 * aucune donnée supprimée. 001..013 inchangées.
 */
/**
 * **PRE-8 (version 15, `migration015`, story B.8)** : archivage du Mouvement —
 * colonne additive `movements.archived_at`, aucun Mouvement archivé par la
 * migration. 001..014 inchangées.
 */
/**
 * **PRE-9 (version 16, `migration016`, story A.1)** : structure D-451 complète —
 * Exercice direct de Cycle (`activities.cycle_id`) et Point d'arrêt dans un
 * Cycle (`session_stop_points.cycle_id`), au plus un parent. Tables reconstruites,
 * lignes recopiées à l'identique, aucune donnée supprimée. 001..015 inchangées.
 */
/**
 * **PRE-9 (version 17, `migration017`, story C.1)** : Format porté par l'élément
 * (`tours.format_key`/`format_settings`, `activities.format_key`/`format_settings`)
 * et origine de création (`sessions.origin`) — colonnes additives nullables, toute
 * Séance existante reste libre. 001..016 inchangées.
 * [Correction C.1 du 30/10 (décision de Hermann, D-02) : le Format est porté par
 * l'Exercice seul. `tours.format_key` / `tours.format_settings` restent dans le
 * schéma comme vestiges inutilisés : ni lus ni écrits par le code actif ; aucune
 * migration de suppression. Leur vacuité sur l'iPhone n'est pas vérifiée.]
 */
/**
 * **PRE-9 (version 18, `migration018`, story A.2b)** : durée facultative d'une phase du
 * Mouvement (`movement_phases.duration_seconds`, 1..3535 s, `NULL` = aucune durée) — colonne
 * additive nullable, toute phase existante reste sans durée. 001..017 inchangées.
 */
/**
 * **PRE-9 (version 19, `migration019`, recette iPhone n° 2 du 31/10/2026, constat e)** : marque
 * « Paramètre à vérifier » d'un Exercice (`activities.phases_to_verify`,
 * `activity_definitions.phases_to_verify`, liste JSON d'identités de phase, `NULL` = rien à
 * vérifier) — colonnes additives nullables, tout Exercice existant reste sans marque. 001..018
 * inchangées. [Plan : A.4 → 020, A.5 → 021.]
 */
/**
 * **PRE-9 (version 20, `migration020`, recette iPhone n° 3 du 03/11/2026, autres constats, décision de
 * Hermann du 03/11)** : modèle d'origine d'un Circuit créé par la fenêtre Formats (`tours.origin_model`,
 * `CHECK` sur les dix clés de modèle figées, `NULL` = « Circuit ») — colonne additive nullable, tout
 * Circuit existant reste « Circuit ». 001..019 inchangées. [Le plan « A.4 → 020, A.5 → 021 » est
 * décalé d'un rang : A.4 et A.5 prendront les prochaines versions disponibles.]
 */
/**
 * **PRE-9 (version 21, `migration021`, story A.3, décision de Hermann du 04/11/2026 : « Hermann
 * abandonne la conversion sans perte prévue par A.4 : les anciens exercices concernés par cette
 * conversion peuvent être supprimés plutôt que migrés. »)** : suppression de toutes les anciennes
 * définitions d'Exercice du Catalogue ; la table reste, vide (sa suppression, A.5, reste non
 * autorisée et prendra la version 23, la 22 étant réservée au nom du Circuit). Mouvements, Séances,
 * historique et instantanés conservés. 001..020 inchangées.
 */
/**
 * **PRE-9 (version 22, `migration022`, reprise Formats du 04/11/2026)** : nom du Circuit (`tours.name`, `NULL` =
 * nom par défaut) — colonne additive nullable. 001..021 inchangées.
 */
/**
 * **PRE-9 (version 23, `migration023`, décisions EMOM du 07/11/2026, réponse 3 de Hermann)** : Récupération des
 * Exercices EMOM d'un Circuit alterné ou d'un Circuit porteur EMOM ramenée à 0 s — reprise de données, aucun
 * changement de schéma. 001..022 inchangées. [A.5, non autorisée, prendra la prochaine version disponible.]
 */
/**
 * **PRE-10 (version 24, `migration024`, moteur d'exécution)** : tables additives `executions` (instantané,
 * checkpoint révisé, statuts) et `execution_results` (résultats idempotents par clé). 001..023 inchangées.
 */
/**
 * **Suite PRE-10 son et voix (version 25, `migration025`)** : table additive `guidance_preferences` (singleton,
 * préférence « Annoncer les répétitions ou la durée », activée par défaut). 001..024 inchangées.
 */
/**
 * **Suite PRE-10 son et voix (version 26, `migration026`)** : colonnes additives `guidance_preferences`
 * (annonces des pauses, du début et de la fin de séance, des changements de côté). 001..025 inchangées.
 */
/**
 * **Suite PRE-10 son et voix (version 27, `migration027`)** : colonne additive `guidance_preferences.announce_phases_enabled`.
 * 001..026 inchangées.
 */
/**
 * **Fin de PRE-10 (version 28, `migration028`)** : colonnes additives nullables `sessions.guidance_*` (guidage propre
 * à une Séance). 001..027 inchangées.
 */
/**
 * **Guidage sonore par événement (version 29, `migration029`)** : `guidance_preferences.events_json` et
 * `sessions.guidance_settings`, colonnes additives nullables. 001..028 inchangées.
 */
/**
 * **Catalogue des Mouvements en grille (version 30, `migration030`)** : table singleton `catalogue_preferences` (`movement_catalogue_grid` : 0 =
 * liste, défaut ; 1 = grille), jointe au Profil ; aucune table existante modifiée. 001..029 inchangées.
 * **Planification (version 31, `migration031`)** : tables additives `routines`, `routine_entries` et
 * `routine_exclusions` (Routine multi-contenus, Calendrier Semaine). 001..030 inchangées. [Le chantier « catalogue
 * connecté » prévoyait une migration « ≥ 029 » non développée : elle prendra la prochaine version disponible.]
 */
/**
 * **Nom des planifications (version 32, `migration032`)** : colonne additive `routines.name` (D-522), vide pour les
 * planifications existantes (RM-264). 001..031 inchangées.
 */
/**
 * **Occurrences enregistrées et archivage (version 34, `migration034`)** : table additive `routine_occurrences` (occurrence
 * modifiée à la main ou commencée, D-536) et colonne `routines.archived_at` (D-537). 001..033 inchangées.
 */
/**
 * **Mode du nom des routines (version 36, `migration036`)** : colonne additive `routines.name_generated` (D-553). La version
 * 35 est réservée à la migration des Programmes (PROG-CAT-01), développée en parallèle. 001..034 inchangées.
 */
/**
 * **Créneau ajouté (version 37, `migration037`)** : colonne additive `routine_occurrences.added` (D-554, RM-273). 001..036
 * inchangées.
 */
/**
 * **Programmes (version 38, `migration038`)** : table additive `programs`, colonnes `routines.program_id`,
 * `executions.program_id` et table additive `user_privacy` (accord au suivi de la douleur) (PROG-CAT-01, D-543 à D-552).
 * Développée comme version 35 ; renumérotée 38 à l’intégration du 23/11/2026 (INTEG-PROG-2311), la version 35 restant un
 * passage sans effet. 001..037 inchangées.
 */
/**
 * **Annonce des tours (version 39, `migration039`)** : colonne additive `guidance_preferences.announce_rounds_enabled`, activée par
 * défaut (D-530, 18/11/2026). Développée comme version 31 sur la branche Formats ; renumérotée 39 à la consolidation du
 * 24/11/2026. 001..038 inchangées.
 */
/**
 * **Vue retenue d'une photo (version 40, `migration040`)** : colonnes additives nullables `media_assets.view_x`, `view_y`,
 * `view_width`, `view_height` (pourcentages de l'image), venues du marquage des photos du catalogue (D-600, 24-25/11/2026).
 * 001..039 inchangées.
 */
/**
 * **HIIT (version 41, `migration041`)** : `CHECK` de `sessions.origin` et `tours.origin_model` élargis à la clé `HIIT` (D-608,
 * 26/11/2026), colonnes remplacées sans reconstruction de table. Suit la migration 040 (marquage des photos).
 * 001..039 inchangées.
 */
/**
 * **Compte (version 42, `migration042`)** : tables additives `account_link` et `account_lifecycle` (T1 Compte, 25/11/2026 ;
 * développée comme version 40 sur `compte/lot-1`, renumérotée 41 puis 42 sur la branche de recette d'intégration du
 * 26/11/2026, après le marquage des photos (040) et HIIT (041)). 001..041 inchangées.
 */
/**
 * **Relevés de douleur (version 43, `migration043`)** : table additive `execution_pain_readings` (douleur avant la séance, D-427 /
 * D-577, réponse de Hermann du 27/11/2026). 001..042 inchangées. [Risque de collision de numéro avec une autre branche.]
 */
/**
 * **Fin de séance (version 44, `migration044`)** : table `execution_feedback` (ressenti à cinq niveaux, commentaire ; D-578 à D-581)
 * et moment `AFTER` admis par `execution_pain_readings` (reconstruite). 001..043 inchangées.
 */
/**
 * **Photo de fin de séance (version 45, `migration045`)** : colonne additive `execution_feedback.photo_path` (décision de Hermann du
 * 27/11/2026). 001..044 inchangées.
 */
/**
 * **Format objet (version 46, `migration046`)** : table `formats` (Format conteneur, identifiant stable), `activities.format_id`,
 * `tours.recovery_seconds` et journal `format_migration_issues` ; séances transformées par une copie figée des règles D-618 à D-626,
 * séances non migrables laissées intactes et listées ; copie contrôlée du fichier de base avant la migration (`backupDatabase`).
 * 001..045 inchangées.
 */
/**
 * **Format d'un modèle dans un circuit (version 47, `migration047`)** : colonne additive `tours.parent_tour_id` — carte d'un format sans
 * format d'exécution propre (Tabata, Superset, Renforcement…) posée dans un circuit groupé (D-631, 04/12/2026). 001..046 inchangées.
 */
/**
 * **Récupération entre les blocs (version 48, `migration048`)** : colonne additive `block_recovery_seconds` (`0..5999` s, `NULL` =
 * aucune) sur `tours` et `formats` — valeur propre à chaque format, jouée une fois après le bloc entier (décision de Hermann du
 * 07/12/2026, « C'est une récupération entre les blocs »). Aucune reprise de données. 001..047 inchangées.
 */
/**
 * **Distance (version 49, `migration049`)** : mode d'exécution `DISTANCE` admis par `activities` (table reconstruite, lignes
 * recopiées à l'identique), table singleton `distance_preferences` (unités de distance du Profil, ligne absente = à initialiser) et
 * `guidance_preferences.announce_distance_approach_enabled` (activée par défaut) — lot 1 Distance / GPS, D-656, RM-284, RM-285, RM-290.
 * Copie contrôlée du fichier avant la migration. 001..048 inchangées.
 */
/**
 * **Programmes, lot 1 (version 50, `migration050`, 11/12/2026)** : `programs.end_fixed` (D-673), table `program_calendar_versions`
 * (calendrier versionné, T1), `routine_occurrences.manual_date_time` (D-674 B2). Arbitrage M-1 du 11/12/2026 : après la chaîne
 * 046 à 049 des Formats, inchangée ; 001..049 inchangées.
 */
/**
 * **Programmes, lot 2b (version 51, `migration051`, 12/12/2026)** : table `routine_collision_acceptances` (« Garder les deux »,
 * B16). 001..050 inchangées.
 */
/**
 * **Programmes, lot 4 (version 52, `migration052`, 12/12/2026)** : colonne `programs.plan_view` (vue du plan mémorisée, D-672).
 * 001..051 inchangées.
 */
/**
 * **Programmes, structure (version 53, `migration053`, 12/12/2026)** : date du premier repos F dans le réglage de chaque version
 * (D-690), valeur par défaut pour les programmes existants. 001..052 inchangées.
 */
/**
 * **Programmes, phase unique (version 54, `migration054`, 12/12/2026)** : une phase sans nom dans le réglage de chaque version qui
 * n'en a pas (P-6, « Un programme a toujours au moins une phase »). 001..053 inchangées.
 */
/**
 * **Programmes, rythme des repos (version 55, `migration055`, 12/12/2026)** : rythme et N périodes dans le repos de chaque version ;
 * repos existants en personnalisé (RP-7). 001..054 inchangées.
 */
/**
 * **Programmes, vues descriptives (version 56, `migration056`, 13/12/2026)** : colonne `programs.plan_view_trial` (vues « liste » et
 * « tableau » mémorisées, D-692, essai). 001..055 inchangées.
 */
/**
 * **Programmes, couleurs des phases (version 57, `migration057`, 13/12/2026)** : colonne `programs.phase_theme` (thème de couleurs des
 * phases, « Doux » par défaut, D-694). 001..056 inchangées.
 */
/**
 * **Planification, unité du « pendant » (version 58, `migration058`, 14/12/2026)** : colonne `routines.end_unit` (recette du
 * 14/12/2026, KO « Fin » : « Pendant doit proposer l’unité jours aussi »). 001..057 inchangées.
 */
/**
 * **Planification, unité Mois du « pendant » (version 59, `migration059`, 14/12/2026)** : colonne `routines.end_count_unit` (jours,
 * semaines ou mois ; recette du 14/12/2026, 15 h 45). 001..058 inchangées.
 */
/**
 * **Routines, noms sans suffixe de copie (version 60, `migration060`, 14/12/2026)** : « (N) » retiré du nom des routines dupliquées
 * avant D-695 (Hermann : « Oui tu peux les retirer »). 001..059 inchangées.
 */
/**
 * **Paliers des routines (version 61, `migration061`, 14/12/2026)** : lot 5 des programmes, étape 5A ; tables des paliers, natures,
 * paramètres suivis, valeurs, passages et événements ; palier figé des créneaux ; `level_id` des exécutions. 001..060 inchangées.
 */
/**
 * **Échéances des routines (version 62, `migration062`, 15/12/2026)** : D-698 ; colonnes `routines.start_milestone` et
 * `end_milestone` ; début ou fin égal à celui du programme repris en échéance (D-635 remplacé). 001..061 inchangées.
 */
/**
 * **Plusieurs repos par programme (version 63, `migration063`, 15/12/2026)** : D-702 ; dans le réglage des versions du calendrier, le
 * repos unique et son placement deviennent la liste `rests` (le repos actuel en premier). 001..062 inchangées.
 */
/**
 * **Les phases font la durée (version 64, `migration064`, 15/12/2026)** : D-703 ; dans le réglage des versions du calendrier, la semaine
 * partielle du début compte dans la première phase et la durée devient la somme des phases ; fin du programme reportée seulement si les
 * phases la dépassaient. 001..063 inchangées.
 */
/**
 * **Début des routines commencées (version 65, `migration065`, 17/12/2026)** : D-706 ; une routine dont le début est postérieur à sa
 * première séance réalisée reprend la date de cette séance comme début, sans échéance de début. 001..064 inchangées.
 */
/**
 * **Séances partielles ou interrompues (version 66, 17/12/2026)** : correction D-706 ; la 065, qui ne retenait que les séances
 * complétées, est rejouée avec toute séance enregistrée (complétée, partielle ou interrompue). 001..065 inchangées.
 */
/**
 * **Paliers « Par phase » (version 67, `migration067`, 17/12/2026)** : D-705 ; `routine_levels.phase_id`, phase au début de laquelle
 * le palier commence ; les routines « Au début de chaque phase » reçoivent une phase par palier dans l'ordre. 001..066 inchangées.
 */
/**
 * **Déclenchement des paliers (version 68, `migration068`, 18/12/2026)** : D-708 ; la durée de chaque palier devient le déclenchement
 * du palier suivant, P1 à 0 (enregistré `NULL`, contrainte de la 061 conservée). 001..067 inchangées.
 */
/**
 * **Pendant en semaines de 7 jours (version 69, `migration069`, 18/12/2026)** : les routines « pendant N semaines » qui ne commencent
 * pas un lundi passent en « jusqu’au » leur fin actuelle (semaines civiles). 001..068 inchangées.
 */
/**
 * **Unité de la durée d'un programme (version 70, `migration070`, 19/12/2026)** : `programs.duration_unit`, unité choisie dans la roue
 * de la durée (« 3 mois » affiché quand le choix est en mois et tombe juste) ; `NULL` pour les programmes existants. 001..069 inchangées.
 */
/**
 * **Pendant en mois comptés depuis le début (version 71, `migration071`, 19/12/2026)** : les routines « pendant N mois » enregistrées en
 * mois civils passent en « jusqu'au » leur date de fin actuelle (fin inchangée). 001..070 inchangées.
 */
/**
 * **Semaines allégées des routines (version 72, `migration072`, 20/12/2026)** : `routines.deload_json`, réglage daté des semaines allégées
 * d'une routine d'un programme en cycles (D-711) ; `NULL` pour les routines existantes. 001..071 inchangées.
 */
/**
 * **Créneaux antérieurs à la création de leur routine (version 74, `migration074`, 23/12/2026)** : retrait ponctuel de 10 créneaux
 * nommés (Hermann : « Oui supprime. ») ; aucune table ni colonne nouvelle. 001..073 inchangées.
 */
/**
 * **Format des programmes (version 76, `migration076`, 24/12/2026)** : `programs.format`, format choisi à la création ; `NULL` pour les
 * programmes existants. 001..075 inchangées.
 */
/**
 * **Position dans le cycle (version 77, `migration077`, 26/12/2026)** : `routines.cycle_window_json`, position d'une routine dans le cycle
 * (D-719) ; `NULL` pour les routines existantes. 001..076 inchangées.
 */
/**
 * **Filtres des catalogues (version 78, `migration078`, 27/12/2026)** : `sessions.specialty_ids_json` (spécialités figées d'une séance,
 * `NULL` = calculées), zones Pectoraux, Abdos / Core et Fessier, matériel aligné sur les 14 emplacements (D-722 / D-723). 001..077 inchangées.
 */
/**
 * **Matériel en 16 valeurs (version 79, `migration079`, 27/12/2026)** : liste de Hermann du 27/12/2026 en 4 familles ; « Chaise », « Sandbag » et
 * « Traîneau » fusionnés dans leur cible, liens des mouvements conservés sans doublon ; matériels créés conservés. 001..078 inchangées.
 */
/**
 * **Spécialités des mouvements personnels (version 80, `migration080`, 27/12/2026)** : table additive `movement_specialties` (identifiants
 * des 18 spécialités), saisie manuelle dans la fiche Mouvement (Hermann : « Tu peux lancer la saisie manuelle des spécialités des
 * mouvements personnels dans la fiche mouvement. »). 001..079 inchangées.
 */
/**
 * **Séance replanifiée liée au créneau manqué (version 81, `migration081`, 28/12/2026)** : colonne additive `routines.replaces_slot_json`
 * (créneau manqué remplacé, D-721 : « si une séance est manquée, on ne peut que la replanifier, pas l'exécuter »). 001..080 inchangées.
 */
/**
 * **Mouvements rattachés à la douleur de fin de séance (version 82, `migration082`, 28/12/2026)** : table additive
 * `execution_pain_movements` (D-723 : « relier la douleur à l'exercice […] Il n'y aurait qu'un niveau par séance »), effacée par
 * « Effacer les relevés » (D-551). 001..081 inchangées.
 */
/**
 * **Séances manquées ignorées (version 83, `migration083`, 29/12/2026)** : table additive `program_missed_ignored` (D-721, Hermann,
 * 29/12/2026 : « Ignorer » « retire la séance de la liste, elle reste comptée comme manquée »). 001..082 inchangées.
 */
/**
 * **Familles gestuelles des mouvements personnels (version 84, `migration084`, 31/12/2026)** : table additive
 * `movement_gestural_families` (Hermann, 31/12/2026 : « la famille gestuelle doit être renseignée pour une fiche créée aussi » ;
 * « Choix multiple limité à 3 […] »). 001..083 inchangées.
 */
/**
 * **Suivi des arrêts et écran Complètes (version 85, `migration085`, 31/12/2026)** : tables additives `execution_stop_reasons`,
 * `execution_exercise_reasons`, `execution_efforts`, `program_completion_actions` et colonne `programs.effort_tracking` (D-733, D-729,
 * Hermann, 31/12/2026). 001..084 inchangées.
 */
/**
 * **Ressenti facultatif d'une séance arrêtée (version 86, `migration086`, 01/01/2027)** : `execution_feedback` reconstruite avec
 * `feeling` facultatif (Hermann, 01/01/2027 : ressenti retiré pour une séance arrêtée). 001..085 inchangées.
 */
export const DATABASE_VERSION = 86;
export const LOCAL_USER_SINGLETON_KEY = 1;
/** Même patron que `LOCAL_USER_SINGLETON_KEY` — le Profil reste un agrégat singleton unique (`migration007`, plan §3.2). */
export const LOCAL_PROFILE_SINGLETON_KEY = 1;

/** Pragmas appliqués à toute connexion SQLite de l'application, avant migration. */
export const STANDARD_PRAGMAS: readonly string[] = [
  "PRAGMA foreign_keys = ON",
  "PRAGMA journal_mode = WAL",
];

/**
 * Pragmas propres à chaque connexion, réappliqués sur la connexion dédiée d'une transaction exclusive
 * (`ExpoDatabase.withExclusiveTransactionAsync`). `journal_mode = WAL` est persistant dans le fichier : inutile.
 */
export const CONNECTION_PRAGMAS: readonly string[] = ["PRAGMA foreign_keys = ON"];
