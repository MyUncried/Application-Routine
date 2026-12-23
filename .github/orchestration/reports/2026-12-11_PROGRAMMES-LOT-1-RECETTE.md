# 2026-12-11 — PROGRAMMES-LOT-1-RECETTE : migration 050 et branche de recette du lot 1

## Identifiant et objectif

- **Mission :** `PROGRAMMES-LOT-1-RECETTE`.
- **Demande de Hermann (11/12/2026) :** « M-1 ne doit pas bloquer la recette. Renumérote dès maintenant la migration du lot 1 en 50. Pour la recette, prépare une branche dédiée contenant la chaîne 46–49 actuelle (empreintes identiques sur toutes les branches) puis le lot 1 ; aucune fusion dans main. Vérifie la version de schéma de la base de l'iPhone avant l'installation et indique-la. Si la chaîne 46–49 devait encore changer, dis-le avant de construire. »
- **Méthode :** BMAD. Spec du lot : `_bmad-output/programmes-lot-1/spec-programmes-lot-1.md`.

## Branches et commits

| Élément | Valeur |
|---|---|
| Lot 1, point de départ | `programmes/lot-1-calendrier-20261211` à `3a18eebcf` |
| Lot 1, commit de renumérotation | `84c661068` |
| Branche de recette | `recette/programmes-lot-1-20261211`, worktree `C:\Dev\kodjo-recette-lot1` |
| Base de la branche de recette | `origin/feat/formats-presentation-champs` à `ad469d1ea` |
| Fusion du lot 1 | `a1a82acd2` |
| Fusion de la pointe Formats `bc772cf4c` | `6ca5ef757`, intégrée parce que la branche Formats a avancé pendant la mission |
| Rapport | le commit qui contient ce fichier |

## Chaîne 046 à 049 : contrôle avant construction

**Empreintes Git des fichiers de migration**, sur toutes les branches distantes :

| Migration | Empreinte | Branches |
|---|---|---|
| `migration046.ts` | `aafe3478` | 8 branches. La seule autre empreinte (`d283617a`) était l'ancienne 046 provisoire du lot 1. |
| `migration047.ts` | `ee5303e0` | 6 branches |
| `migration048.ts` | `a5443da2` | 6 branches |
| `migration049.ts` | `fa7ab321` | 6 branches |

**Fichiers de câblage**, identiques sur ces 6 branches : `migrateDatabase.ts` (`ab34ce4d`) et `constants.ts` (`c14b0696`).

Les 6 branches qui portent la chaîne :
- `feat/formats-presentation-champs` ;
- `recette/agenda-axe-20261124` ;
- `diag/tiroir-parametres-avances` ;
- `diag/tiroir-suivi-surface-20261209` ;
- `docs/analyse-soubresaut-composition-20261210` ;
- `spike/e4-reanimated-deplacement`.

**Stabilité de la chaîne :**
- La dernière modification date du 07/12/2026 (`2bcb95fa9`, migration 049 Distance).
- Aucune branche ne contient de migration 05x.
- La migration annoncée par la contre-revue Distance et GPS du 05/12 est devenue la 049.
- La pointe Formats `bc772cf4c`, poussée pendant la mission, ne touche pas `src/infrastructure/database`. Ses empreintes restent identiques.
- **Conclusion :** aucun indice de changement à venir. Point de vigilance : les Formats évoluent en parallèle (PR #473 ouverte). Une future migration Formats devra prendre le numéro 051 ou plus.

## Version de schéma de l'iPhone (avant installation)

- **Méthode :** une sonde temporaire, non committée, posée dans `onDatabaseInit`. Elle lit `PRAGMA user_version` et quelques tables, affiche le résultat, puis lève une erreur **avant** toute migration ou copie.
  - Elle a été servie par Metro (tunnel, port 8082) à l'application **Routine BMAD**, le 11/12/2026 à 13:56.
  - Elle a été retirée aussitôt (`git checkout`), et Metro a été relancé sur la branche de recette sans sonde.
- **Résultat**, lu dans le journal Metro et sur la capture iPhone de Hermann :

  > SONDE KODJO — base kodjo.db en version 49 ; tables : distance_preferences, formats, programs. Aucune migration appliquée.

- **Interprétation :** la base de Routine BMAD est en **version 49**, à la fin de la chaîne Formats. `program_calendar_versions` est absente : la migration 050 n'a jamais été appliquée. Au premier lancement de la branche de recette, la base fera une copie contrôlée `kodjo.db.bak-v49-<horodatage>`, puis passera de 49 à 50.

## Modifications réalisées

**Branche du lot 1 (`84c661068`) :**
- `migration046.ts` devient `migration050.ts`, et `applyMigration046` devient `applyMigration050`.
- `DATABASE_VERSION = 50`.
- `migrateDatabase` applique cette migration seulement depuis la version 49 (`pending(49)`).
- Seule, la branche du lot ne migre plus une base au-delà de 45 : elle s'arrête avec une erreur explicite, transaction annulée, sans sauter 46 à 49. Ses tests de base s'exécutent sur la branche de recette.
- Les tests de version passent à 50.
- La spec du lot est mise à jour : la précision de M-1 y est recopiée textuellement, la formulation d'origine annotée comme remplacée, avec le suivi.

**Branche de recette (`a1a82acd2`, `6ca5ef757`) :**
- `constants.ts` et `migrateDatabase.ts` enchaînent 046 à 049, puis 050.
- **Copie contrôlée de la base avant la migration 050**, comme avant les migrations 046 et 049. Elle permet de revenir en version 49 avec les données d'origine. Ce point est propre à la branche de recette : il est à reporter lors de l'intégration.
- Tests Formats 046, 048 et 049 : bornés à la version 49 (paramètre `targetVersion` existant), avec `DATABASE_VERSION` attendu à 50. Leurs comparaisons d'image de la base gardent ainsi leur sens.
- Autres tests de version : attentes portées à 50. Inventaire de 033 : `program_calendar_versions` ajoutée aux tables Formats.
- `ExecutionScreen.arretCompteARebours` (test Formats) : une routine réelle `r1` est créée, puisque la revalidation du lancement (T3) refuse une occurrence sans routine. C'est le même ajustement que `beforeSession.d577` sur le lot.
- Nouveau test : `programLot1.persistence`, migration 050 sur une base fichier. Il vérifie la copie en version 49, puis la version 50.
- **Documents** (registre, chapitre 07 ; architecture, chapitre 12) : les ajouts des deux côtés sont conservés, en fin de fichier. **Non réconcilié :** les numéros D-628 à D-635 existent à la fois côté Formats et côté Programmes. Cela relève de l'intégration documentaire.
- Les commits de `main` apportés par la fusion (`55131e268..a8f26feb`) sont uniquement documentaires : aucun fichier sous `src` ni `app`.

## Preuves et tests

- **Types :** `npx tsc --noEmit -p .` sans erreur, sur la branche de recette après les deux fusions.
- **Suite complète :** arrêtée par Claude Code pour mémoire insuffisante. Ce n'est pas un échec des tests, et elle n'a pas été relancée telle quelle.
- **Exécution par tranches** (`-w 2`) :

  | Tranche | Résultat |
  |---|---|
  | `src/domain`, `src/shared`, `src/infrastructure`, `app` | 3754 réussis, 15 en échec |
  | `src/features` hors séances | 1979 réussis, 3 en échec avant correction (`arretCompteARebours`) ; après correction, 6 sur 6 |
  | `src/features/sessions` | 2178 réussis, 20 en échec |
  | Tests touchés par `bc772cf4c` | 80 réussis, 0 en échec |

- **Échecs antérieurs à la fusion :** tous les échecs restants échouent aussi sur la pointe Formats (worktree de référence détaché `C:\Dev\kodjo-formats-ref`). Ce ne sont pas des régressions du lot 1.
  - `mfnPersistence.a12`, `mfnServices.a13`, `SqliteSessionRepository` (4 tests) ;
  - `formatsWindowRoute`, `pre4Story11Controls` ;
  - `CatalogueLifecycle.e7`, `CompositionMovementFlow`, `CompositionScreen` (.r7 et principal), `ExerciseRecovery`, `ExerciseScreen`, `compositionDeletion`, `compositionRail`, `movementPhaseDurations.a2b` ;
  - `CompositionScreen.recette1` : instable. Il passe avec 2 processus et échoue lancé seul, sur les deux branches.
- **Tests du lot :** migration, persistance, transaction, revalidation et deux connexions WAL : 15 sur 15.

## Hypothèses non démontrées

- Le chemin de sauvegarde avant 050 est prouvé par le test sur fichier `node:sqlite`, pas encore sur l'iPhone. Il le sera au premier lancement de la recette.
- Le verrou d'écriture et la revalidation du lancement sont prouvés sur `node:sqlite`, à confirmer pendant la recette.

## Non traité, hors périmètre

- Aucune fusion dans `main`, ni de la PR #473, ni d'une branche de documentation.
- Réconciliation des numéros D-628 à D-635 et report des arbitrages au registre : pas fait.
- Report de la copie avant 050 dans l'intégration finale.

## À vérifier sur l'iPhone (recette, Routine BMAD)

1. Premier lancement : l'application s'ouvre normalement, les données existantes sont intactes (séances, Formats, programmes, routines, historique), et la base passe en version 50.
2. Programme sans repos : Agenda inchangé.
3. Repos ajoutés par la suite. Ils n'ont pas d'écran au lot 1 : ce contrôle porte sur la non-régression de la planification et de la modification de programme (dates, raccourcissement, rattachement).
4. Séance déplacée à la main puis remise à sa date : elle reste marquée.
5. Lancement d'une séance depuis l'Agenda : normal ; lien et statut relus à la fin.

## Fichiers modifiés

- **Lot 1 :** voir `git show --stat 84c661068`.
- **Recette :** voir `git show --stat a1a82acd2 6ca5ef757`, plus ce rapport.

## Synchronisation code et documentation

- **B :** précision de M-1, recopiée dans la spec du lot.
- **D :** renumérotation, copie avant 050, ajustements de tests.

Aucune règle fonctionnelle nouvelle.

## Commit final et état Git

- La branche de recette et la branche du lot sont poussées sur `origin`, sans PR ni fusion.
- Hash du commit du rapport : communiqué dans le compte rendu de la mission.

## Complément — recette des programmes sur Routine Dev (11/12/2026)

Demande de Hermann : « Je me rends compte que je ne peux plus tester en même temps les formats et les programmes si les deux sont sur BMAD... passé les programmes sur Routine dev ».

### Répartition des applications

| Application | Base | Code servi |
|---|---|---|
| Routine BMAD | version 49, inchangée | Formats, par le Metro de `C:\Dev\KODJO-DISTANCE` (port 8081), non touché |
| Routine Dev | voir ci-dessous | branche de recette, Metro port 8082 (`APP_VARIANT=development`) |

Aucun bundle de la branche de recette n'a été chargé par Routine BMAD (journal Metro), donc sa base n'a pas été migrée.

### Compatibilité native de Routine Dev

- Dernier build `development` : 25/11/2026, commit `92393a4a0`, build EAS `b86050e2`.
- Différence native jusqu'à la recette : seulement `app.json`, `expo-image-picker`, `cameraPermission`. L'autorisation de l'appareil photo a été ajoutée pour la photo de fin de séance.
- Conséquence : dans Routine Dev, prendre une photo avec l'appareil photo ferme l'application. Choisir une photo dans la photothèque fonctionne. Un nouveau build `development` corrige ce point ; il n'a pas été lancé.

### Version de schéma de Routine Dev (avant installation)

Sonde rejouée telle quelle (patch identique, non committé, retiré aussitôt), puis lue dans le journal Metro et dans le message de Hermann :

> SONDE KODJO — base kodjo.db en version 40 ; tables : programs. Aucune migration appliquée.

Premier lancement de la recette :
1. Copie contrôlée `kodjo.db.bak-v40-<horodatage>`, avant toute migration.
2. Chaîne 041 à 045.
3. Chaîne Formats 046 à 049. La 046 transforme les séances ; les séances non migrables restent intactes et sont listées.
4. Migration 050 du lot 1.

Le passage depuis 40 avec données est couvert par `migration041.hiit.test.ts` (version finale 50, comptes et clés étrangères identiques), qui passe sur la branche de recette.

### Base vide constatée sur Routine Dev : aucune perte

Constat de Hermann après le premier lancement : « La base de données est vide ». Hypothèse de Hermann : la base avait été créée avec son compte Google, et il s'est connecté avec son compte Apple.

**Sonde 2**, en lecture seule, non committée, retirée aussitôt. Elle compte les données de la base et de ses copies (`ATTACH`, lecture seule) :

> SONDE KODJO 2 — main : v50 users=1 sessions=0 activities=0 routines=0 programs=0 executions=0 formats=0 | fichiers : kodjo.db-shm, kodjo.db-wal, kodjo.db, kodjo.db.bak-v40-20261211T134658042Z | kodjo.db.bak-v40-20261211T134658042Z : v40 users=1 sessions=0 activities=0 routines=0 programs=0 executions=0

**Conclusions :**
- La base de Routine Dev était **déjà vide en version 40, avant la recette**. La migration de 40 à 50 n'a supprimé aucune donnée. Cause probable de ce vide antérieur : les essais de suppression du compte sur l'appareil, fin novembre (rapport `2026-11-26_RECETTE-COMPTE-INTEGRATION.md`). Cette cause n'est pas démontrée.
- Le compte (Apple ou Google) n'est pas en cause. La base n'a qu'un utilisateur local (`users` singleton), et le rattachement au compte ne filtre ni ne réécrit les données métier (`migration042`).
- La copie de sauvegarde avant migration a été créée et contrôlée sur l'appareil (`kodjo.db.bak-v40-20261211T134658042Z`).

**Version 40 de Routine Dev.** C'est la version 40 de `compte/lot-1` (build du 25/11, `92393a4a0`, tables du compte), pas celle de `main` (colonnes `view_*` de `media_assets`). Ce cas est déjà réparé au démarrage par `repairMissingTables` (intégration du 26/11), avant les migrations : les colonnes sont ajoutées. Le test `repairMissingTables.test.ts` (« base en version 40 migrée par compte/lot-1 ») passe sur la branche de recette (5 sur 5). Aucune correction n'était nécessaire.

**Écran du programme inchangé.** C'est attendu : le lot 1 n'ajoute aucun écran. Les réglages des phases et des repos relèvent du lot 2.
