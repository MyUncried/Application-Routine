# Lot « Format objet » — étape 2 (stockage, migration 046) — 02/12/2026

## Identifiant et objectif

Étape 2 du plan `2026-12-02_FORMAT-OBJET-PLAN.md` (validé, réponses Q1 à Q8), avec les décisions D-625 et D-626 de Hermann du 02/12/2026 : migration 046 (Format conteneur en base), sauvegarde automatique avant migration et sa restauration, lecture/écriture du dépôt sur le nouveau schéma en rendant l'ancienne forme au reste de l'application, outil de simulation hors appareil, mise à jour de la conversion de l'étape 1 selon D-626. **Arrêt de validation prévu : Hermann valide sur sa copie de données avant l'étape 3 (moteur).**

## Branche et commit de départ

`feat/format-objet` @ `4343a3446` (worktree `C:\Dev\KODJO-R29`).

## Périmètre demandé

Points 1 à 9 de la mission : migration 046, sauvegarde/restauration, dépôt, script de simulation, tests, tsc/Jest, documentation (classe A), rapport, commits. Hors périmètre : moteur d'exécution (`src/domain/execution/**`, `plan.ts`, `planExpansion.ts`, pilotes) et écrans (étapes 3 et 4).

## Périmètre réellement traité

Tous les points. Ajout demandé en cours de mission par l'orchestrateur : simulation sur la base réelle de Hermann (version 45, 31 séances), rapport `2026-12-02_FORMAT-OBJET-SIMULATION-BASE-HERMANN.md` ; forme réelle non couverte par les constructeurs (Point d'arrêt dans un circuit porteur AMRAP ; For time porteur dans un cycle) ajoutée aux tests, sans committer la base.

## Liste PRESERVE / CHANGE / FORBIDDEN

| PRESERVE (inchangé, vérifié) | CHANGE (modifié) | FORBIDDEN (non touché) |
|---|---|---|
| Migrations 001 à 045 (fichiers figés) | `migrateDatabase.ts` : étape 45 → 46, sauvegarde avant la 046 | Moteur : `src/domain/execution/**`, `plan.ts`, `planExpansion.ts`, pilotes (aucun diff) |
| Lecture d'une séance sans Format persisté (chemin `assembleLegacyStructure`, code d'origine) | `SqliteSessionRepository.ts` : lecture des Formats + abaissement ; écriture en Formats | Écrans et composants validés (aucun diff sous `src/features/**` hors tests, aucun sous `src/components/**`) |
| Contrats du dépôt (`SessionRepository`, `StructuredSession`, ancienne forme rendue) | `formatObjectConversion.ts` (D-626), docs de `sessionSnapshot.ts`, `formatObjectRules.ts` | `executions.snapshot_json`, `checkpoint_json` (jamais touchés, testé) |
| Instantané écrit en v1 ; `readSessionSnapshot` rend un v1 tel quel | `constants.ts` (version 46), `repairOrphanRows.ts` (+ `formats`), `DatabaseRows.ts` | Données de recette (aucun fichier lu par un serveur de recette touché) |
| Tests existants : verts après mise à jour mécanique des numéros de version et des colonnes ignorées (pratique des migrations précédentes) | Nouveaux : `migration046.ts`, `backupDatabase.ts`, `testing/legacySession.ts`, script, tests | `git stash`, push, rebase, fusion |

Preuve « moteur et écrans intacts » : `git diff 4343a3446 --stat -- src/domain/execution src/features src/components` ne liste que des fichiers de test (aucun ici : voir « Fichiers modifiés »).

## Constats

1. **Schéma 046** : table `formats`, `activities.format_id`, `tours.recovery_seconds`, journal `format_migration_issues` ; transformation figée (copie des règles du domaine au 02/12/2026), dans la transaction de migration, idempotente.
2. **D-626 appliqué à la conversion de l'étape 1** :
   - AMRAP d'un bloc, repos nul ou 120 s → Format seul, repos supprimé ; autre repos → circuit d'un tour (conservateur) ;
   - For time « à la suite » → un Format à un tour, séries totalisées (21-15-9 → 45, une seule série Identiques), plafond et repos sur le Format, buy-in/buy-out en rôles ;
   - AMRAP de N blocs (avec ou sans buy-in) → circuit groupé de N tours contenant un AMRAP (buy-in en rôle, joué au tour 1 par le moteur à l'étape 3), récupération du circuit = repos entre blocs ;
   - Formats à un mouvement : identifiant propre et stable en base (UUID tiré par SQLite à la migration ; réutilisé à chaque enregistrement : le dépôt reprend l'identifiant persisté du premier exercice du Format). Les identifiants `<id>#format` ne subsistent qu'en mémoire (adaptateur pur des instantanés) ;
   - un Format issu d'un circuit garde l'identité du circuit.
3. **Séances non migrables** (laissées intactes, listées dans `format_migration_issues`, causes de `legacyConversionBlocks`) : For time « à la suite » à séries de charges différentes, à objectif non chiffré, au total hors bornes de saisie, ou avec repos entre les séries ; Point d'arrêt dans un circuit qui devient un Format ; circuit porteur de nature inattendue ; circuit alterné mêlant formats et exercices libres ; circuit alterné d'un seul EMOM sans nom ni modèle ; données illisibles. Le dépôt écrit aussi ces séances dans l'ancienne forme (même règle).
4. **Dépôt** : une séance en Formats est assemblée dans le modèle cible, contrôlée (clé, option, réglages, emplacement unique, Format non vide, aucun circuit porteur restant), puis abaissée (`formatToLegacy`) ; champs hérités (`structuralPosition`, `position`, zones) recalculés comme l'ancienne lecture. Les écrans et le moteur reçoivent donc l'ancienne forme.
5. **Base réelle de Hermann** (31 séances) : 12 migrées, 18 sans format, **1 non migrée** (« AMRAP Équilibre sur un pied » : Point d'arrêt dans le circuit porteur AMRAP) ; aucun For time « à la suite » (aucune perte assumée appliquée) ; **aucun EMOM ne porte de liste d'intervalles : aucune durée ne changera à l'étape 3**. Sauvegarde, restauration, exécutions intactes, idempotence : OK. 396 violations de clés étrangères **préexistantes** (zones, phases et médias de mouvements supprimés) relevées, hors tables de la migration, non corrigées (hors périmètre).
6. **Q6** : la migration ne touche pas `executions` ; la reprise relit l'instantané v1 tel quel (`readSessionSnapshot` rend le même objet) ; le plan compilé est identique (testé pour chaque séance de test, y compris For time « à la suite »). L'adaptateur v1 → v2 change le déroulé du For time « à la suite » (testé) : il n'est pas sur le chemin de reprise.

## Preuves et tests

- `npx tsc --noEmit` : voir « Résultats ».
- Nouveaux tests :
  - `src/infrastructure/database/__tests__/migration046.formatObject.test.ts` (SQLite réelle, base fichier) : chaque forme (AMRAP 1 mouvement, N blocs avec et sans buy-in, 1 bloc avec 120 s ; For time à la suite, à la suite à charges différentes, alterné ; EMOM chaque intervalle / à la suite / en alternance ; Death by chaque intervalle / alterné ; Tabata ; exercices formatés autonomes dans un cycle et dans un circuit groupé ; For time porteur dans un cycle ; Point d'arrêt dans un porteur), identifiants stables (aucun dérivé d'exercice, conservés après réenregistrement), idempotence, relecture du dépôt identique à l'ancienne lecture (pertes assumées comparées à la conversion du domaine), écriture du dépôt (ancienne forme si non convertible), Q6 (exécutions intactes, même plan), sauvegarde + restauration v45, échec de sauvegarde → aucune migration, base en mémoire.
  - `migration046.realCopy.test.ts` : facultatif (`KODJO_DB_COPY`) ; lancé sur la base de Hermann : 31 séances relues identiques, PASS.
  - `formatObject.step1.test.ts` : mis à jour pour D-626 (pertes assumées documentées, Q6, `legacyConversionBlocks`) ; 63 tests verts.
- Tests existants mis à jour mécaniquement : version courante 45 → 46 ; colonnes et tables nouvelles ignorées dans les comparaisons de schéma (comme pour les migrations 020, 022, 028, 040) ; `migration041.hiit.test.ts` écrit sa séance d'avant la 041 par `insertLegacySession` (le dépôt lit désormais le schéma 046).
- Simulation sur la base de Hermann : `.github/orchestration/reports/2026-12-02_FORMAT-OBJET-SIMULATION-BASE-HERMANN.md` ; empreinte du fichier fourni inchangée.

## Résultats

- `npx tsc --noEmit` : **aucune erreur**.
- Jest complet : 534 suites (529 vertes, 4 en échec, 1 ignorée : `migration046.realCopy` sans `KODJO_DB_COPY`) ; **7 302 tests : 7 263 verts, 6 en échec, 33 ignorés**. Les 6 échecs sont les échecs connus et préexistants : ExerciseScreen ×3 (MFN), PRE-8 E.7 (`CatalogueLifecycle.e7`), PRE4-1.1/AC25 (jetons), CompositionScreen T01-S10. Aucun nouvel échec.
- `migration046.formatObject.test.ts` : 9 verts ; `formatObject.step1.test.ts` : 63 verts ; `migration046.realCopy` sur la base de Hermann : PASS.
- Moteur et écrans : `git diff 4343a3446 --stat -- src/domain/execution src/features src/components src/domain/sessions/planExpansion.ts` : vide.

## Hypothèses non démontrées

- Comportement de `VACUUM INTO` et `ATTACH` sur l'appareil (expo-sqlite, iOS) : démontré seulement sous `node:sqlite` ; même moteur SQLite, chemin absolu fourni par `PRAGMA database_list`. **À vérifier sur iPhone** au premier démarrage en version 46.
- Durée de la sauvegarde au démarrage (base de quelques Mo : négligeable attendue, non mesurée sur l'appareil).

## Modifications réalisées

Voir « Constats » et « Fichiers modifiés ». Documentation (classe A, le code rejoint D-625/D-626) : chapitre 12 (note « Format objet — schéma 046, sauvegarde et restauration ») ; note D-618 « aucune reprise de données » annotée (texte conservé, crochets datés) dans `KODJO-Formats-entrainement-2026-11-02.md` §0 et dans le registre (ch. 07, en-tête D-618 à D-621).

## Éléments non corrigés ou hors périmètre

- Moteur (listes EMOM, buy-in joué au tour 1, récupération du circuit entre les passes) : étape 3.
- Écrans : étape 4. **Entre l'étape 2 et l'étape 4**, un For time « à la suite » enregistré depuis les écrans actuels est écrit en un seul Format (séries totalisées) et se relit en For time d'un tour : perte assumée par D-626, visible dans l'écran actuel. Recommandation : ne pas installer l'étape 2 seule sur l'iPhone de recette ; la valider sur copie (procédure ci-dessous).
- Violations de clés étrangères préexistantes de la base de Hermann (mouvements supprimés) : non traitées.
- Commande d'export de la base depuis le menu de développement : livrée séparément (pas par cette mission).
- Les fichiers de sauvegarde ne sont jamais supprimés automatiquement.

## Procédure de validation par Hermann

1. Exporter la base depuis le menu de développement de l'application (commande livrée séparément), et la copier sur le poste.
2. Lancer, depuis la racine du dépôt (Node 22.18 ou plus récent) :
   `node scripts/format-objet-dry-run.mjs <chemin\vers\kodjo.db> --out rapport-simulation.md`
   Le fichier fourni n'est jamais modifié (copie temporaire).
3. Lire le rapport : séances migrées (avant → après), séances non migrées et cause, diagnostic EMOM, contrôles (sauvegarde, restauration, exécutions, idempotence).
4. Facultatif (relecture par le dépôt de chaque séance) : PowerShell `$env:KODJO_DB_COPY = "<chemin\vers\kodjo.db>"; npx jest migration046.realCopy`.

## Procédure de restauration (retour à la version 45)

1. Au premier démarrage en version 46, l'application crée `kodjo.db.bak-v45-<horodatage>` à côté de `kodjo.db` (dossier SQLite de l'application) et la contrôle ; si la copie échoue, aucune migration n'a lieu.
2. Pour revenir en arrière : fermer l'application, remplacer `kodjo.db` par la copie (la renommer `kodjo.db`), supprimer `kodjo.db-wal` et `kodjo.db-shm`, puis réinstaller une version de l'application en version 45 (une application en version 46 rejouerait la migration).
3. Testé : `migration046.formatObject.test.ts` (« restauration = retour à la v45 avec les données d'origine ») et le script de simulation (copie rouverte en version 45, tables de séances identiques).

## Vérifications restant à effectuer sur appareil réel

- Premier démarrage en version 46 : sauvegarde créée, application ouverte, séances listées et ouvertes comme avant (12 séances migrées de la base de Hermann).
- Séance « AMRAP Équilibre sur un pied » : inchangée (non migrée).
- Aucune vérification visuelle demandée par ce lot (aucun écran modifié).

## À CLARIFIER

1. **For time « à la suite » avec repos entre les séries non nul** : joué aujourd'hui entre deux séries ; D-626 n'en parle pas. Comportement retenu : non migré, listé. (Aucun cas dans la base de Hermann.)
2. **« Unité » de D-626 (4)** : interprétée comme objectif non chiffré (à renseigner ou à l'échec) — le mode est commun aux séries d'un mouvement. Charges comparées même sous « Sans » (conservateur). Total au-delà des bornes de saisie (100 rép., 3 535 s) : non migré.
3. **Point d'arrêt dans un circuit porteur** (cas réel : « AMRAP Équilibre sur un pied ») : D-618 interdit le Point dans un Format ; séance non migrée. Choix à faire : déplacer le Point avant ou après le Format, ou le supprimer.
4. **AMRAP d'un bloc avec un repos autre que 0 ou 120 s** (jamais produit par l'application) : gardé en circuit d'un tour.
5. **Circuit alterné d'un seul exercice EMOM** sans nom ni modèle : non migré (sa conversion ne se relit pas à l'identique).

## Fichiers modifiés

Créés : `src/infrastructure/database/migrations/migration046.ts`, `src/infrastructure/database/backupDatabase.ts`, `src/infrastructure/database/testing/legacySession.ts`, `scripts/format-objet-dry-run.mjs`, `src/infrastructure/database/__tests__/migration046.formatObject.test.ts`, `src/infrastructure/database/__tests__/migration046.realCopy.test.ts`, ce rapport, `2026-12-02_FORMAT-OBJET-SIMULATION-BASE-HERMANN.md`.
Modifiés : `src/domain/sessions/formatObjectConversion.ts`, `formatObjectRules.ts` (doc), `sessionSnapshot.ts` (doc), `src/infrastructure/database/migrateDatabase.ts`, `constants.ts`, `repairOrphanRows.ts`, `types/DatabaseRows.ts`, `repositories/SqliteSessionRepository.ts`, `src/domain/sessions/__tests__/formatObject.step1.test.ts`, tests de migration 012 à 045, `migrateDatabase.test.ts`, `executionParametersV3.roundTrip.test.ts`, `repairOrphanRows.test.ts`, docs (ch. 07, ch. 12, Formats d'entraînement).

## Commit final et état Git

Un commit sur `feat/format-objet` (code, tests, documentation, ce rapport et le rapport de simulation), non poussé. Hash : voir le compte rendu de livraison (`git log -1`). État Git attendu après le commit : arbre propre pour les fichiers du lot.

## Complément — validation de Hermann et « Réponse B » (02/12/2026)

- Hermann : « Réponse B. Validé ». Étape 2 validée sur sa copie ; À CLARIFIER 1, 2, 4 et 5 acceptés tels quels.
- À CLARIFIER 3 tranché (classe B, recopié dans le registre ch. 07, précision datée de D-626) : « un point d'arrêt placé dans un circuit qui devient un Format est déplacé après le Format ». Appliqué dans la migration 046 (encore non livrée) et dans la conversion du domaine (`movedStopPoints`) : le Point va dans le conteneur du circuit, au rang qui suit ; pour un AMRAP à blocs, après le circuit qui contient le Format ; plusieurs Points au même endroit n'en font qu'un.
- Interprétation technique (à confirmer si besoin) : si « après le Format » est la fin de la séance (ou la fin d'un cycle joué une fois), l'emplacement n'est pas admis (RM-219 : un exercice doit suivre) ; le Point est retiré. Il n'était pas joué (le moteur actuel ignore les Points d'un circuit porteur) et un Point final ne l'est jamais. C'est le cas de la séance réelle « AMRAP Équilibre sur un pied » (porteur seul élément de la séance).
- Simulation relancée sur la base de Hermann : **13 séances migrées, 18 sans format, 0 non migrée**, 21 Formats ; contrôles inchangés (sauvegarde, restauration, exécutions intactes, idempotence). `migration046.realCopy` : PASS.
- Tests : `formatObject.step1` 63 verts (Point déplacé, Points multiples, Point en fin de séance retiré) ; `migration046.formatObject` 9 verts (Point déplacé après le circuit, Point en fin de séance retiré, forme réelle).
