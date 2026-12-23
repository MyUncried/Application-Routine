# 2026-12-14 — PROGRAMMES-LOT-5-PALIERS — Lot 5 des programmes : paliers (paramètres d'exécution)

## Mission

- **Objectif** : développer le lot 5 du plan directeur des programmes (paliers, premier lot), selon le plan détaillé `_bmad-output/programmes-lot-5/plan-detaille-lot-5.md`.
- **Demande** : Hermann, 14/12/2026 : « Le cahier de recette est ok. Je parle des lots de la gestion de programme. »
- **Branche** : `programmes/lot-5-paliers-20261214`, créée depuis `311e6d84c` (`programmes/vues-descriptives-20261213`) ; plan détaillé repris par `cherry-pick` de `4311c4b83`.
- **Méthode** : BMAD (spec du lot `_bmad-output/programmes-lot-5/spec-programmes-lot-5.md`) ; arbitrages Q5-4 à Q5-7 demandés à Hermann et recopiés dans la spec.

## Périmètre

- **Demandé** : lot 5, étapes 5A à 5E.
- **Traité dans cette livraison** : étape 5A.

## Étape 5A — moteur des paliers

### Modifications

- `src/domain/planning/routineLevels.ts` (nouveau) :
  - modèle des paliers et natures datées ;
  - dérivation pure et chronologique des passages (durée en repos intégré ou inséré, plusieurs échéances dans un repos, après N séances, transition de phase, changement de nature, dernier palier) ;
  - opérations de la matrice.
- `src/domain/planning/RoutineLevelRepository.ts` (nouveau) : port de persistance.
- `src/infrastructure/database/migrations/migration061.ts` (nouveau), `DATABASE_VERSION` 61 :
  - tables des paliers, natures, paramètres suivis, valeurs, passages, événements, et palier figé des créneaux ;
  - `executions.level_id`.
- `src/infrastructure/database/repositories/SqliteRoutineLevelRepository.ts` (nouveau) : dépôt et transaction des paliers.
- `src/features/programs/RoutineLevelService.ts` (nouveau) : lecture du palier actif, consolidation idempotente, enregistrement de la matrice, passage manuel.
- `ProgramService` :
  - consolidation avant une nouvelle version du calendrier (dans la transaction de l'édition) et avant un détachement ;
  - accès `routineLevels`.
- `ProgramTransaction`, `sqliteProgramTransaction` : dépôt des paliers dans la transaction.
- `SessionServiceProvider` : service des paliers branché.
- Tests de version 60 → 61 ; listes de tables attendues des tests 031 et 033 complétées.

### Constats, preuves et tests

- `routineLevels.test.ts` : 13 réussis (P5B-1 à P5B-6, P5B-8, Q5-5, Q5-7, matrice).
- `routineLevels.persistence.test.ts` : 6 réussis (migration 061 depuis 60, premier palier, lecture sans écriture, consolidation idempotente, P5B-5, P5B-6, P5B-7 en course simulée, palier figé et palier d'exécution).
- Suites `features/programs`, `domain/planning`, `domain/programs`, `infrastructure/database`, `features/planning` :
  - 1267 réussis, 4 ignorés ;
  - 4 échecs déjà présents avant le lot : copie des séances, `copyNumber` attendu null, reçu 1, dans `SqliteSessionRepository` P3-18, `mfnPersistence.a12` et `mfnServices.a13` (×2). Ils sont hors périmètre et sans lien avec les paliers.
- `tsc` : 0 erreur ; eslint propre sur les fichiers touchés.

### Hypothèses non démontrées

- Verrou réel de l'appareil pour deux consolidations simultanées. Il n'est pas reproductible sous Node, dont le `BEGIN IMMEDIATE` échoue au lieu d'attendre. La clé (routine, palier) et `INSERT OR IGNORE` sont prouvés par la course simulée.

### Non fait, hors périmètre

- Étapes 5B à 5E.
- Les 4 échecs de la copie des séances.

### Vérifications sur iPhone

Aucune pour 5A : aucun écran modifié. La migration 61 s'applique au lancement.

## État

- **Commit** : voir le commit de livraison de l'étape 5A sur la branche.
- **Git** : branche `programmes/lot-5-paliers-20261214`, poussée.

## Étape 5B — palier appliqué au lancement (complément)

### Modifications

- `src/domain/planning/levelApplication.ts` (nouveau) :
  - paramètres éligibles (§ 6, D-666) avec leur référence ;
  - application d'un palier : seuls les paramètres suivis changent, la structure jamais ;
  - paramètres inapplicables écartés (A-P3).
- `ExecutionService` :
  - `prepare(sessionId, contexte)` applique le palier avant le figement ;
  - la séance préparée porte son contexte : lien, palier, paramètres écartés ;
  - `launchContextKey` (empreinte) ;
  - `start` lance avec le lien du contexte.
- `ExecutionScreen` :
  - contexte résolu avant l'aperçu : lien explicite, sinon rattachement automatique avec les mêmes règles, puis palier ;
  - contexte revérifié au départ (C34, C47) ;
  - alerte native « Lancer sans ce paramètre » / « Annuler » (C35) ;
  - après le départ, palier enregistré (`recordLaunch`).
- `RoutineLevelService` :
  - `launchLevel` : palier figé du créneau, sinon palier actif au lancement, rattrapage compris ;
  - `recordLaunch` ;
  - référence d'époque relevée depuis la séance de référence.
- Textes fr et en de l'alerte.

### Tests

- `levelApplication.test.ts` : 4 réussis.
- `ExecutionService.levels.test.ts` : 4 réussis (P5A-2, P5A-5, P5A-8, P5A-9, P5A-10, P5A-11).
- `routineLevels.persistence.test.ts` : 7 réussis, dont P5A-6 et P5A-7.
- Suites `features/programs`, `domain/planning`, `features/execution`, `shared/i18n`, `features/planning` : 946 réussis, 1 ignoré.
  - 5 échecs dans `ExecutionScreen.suppressionSynthese.test.tsx`. Ils échouent aussi sur `311e6d84c`, le commit de départ du lot, vérifié par un retour temporaire à ce commit. Ils ne sont pas causés par le lot.
- `tsc` : 0 erreur. eslint : aucune nouvelle erreur (4 erreurs `react-hooks` déjà présentes dans `ExecutionScreen.tsx`, identiques sur la base).

### Hypothèses non démontrées et écarts

- C48 : l'enregistrement du palier suit la création de l'exécution dans une transaction séparée, pas dans la même (écart au plan § 2.5, signalé dans la spec).
- P5A-3 (créneaux concurrents) et P5A-4 (rappels) reposent sur `autoAttachment` inchangé, déjà testé. Le chemin du rappel n'a pas été rejoué avec des paliers.

### Vérifications sur iPhone

Aucune pour l'instant : aucune routine ne peut recevoir de paliers avant l'étape 5C (matrice).

## Étape 5C — matrice des paliers et paramètres suivis (complément)

### Sources lues

Figma en lecture seule :
- PROG 14 `13973:25338` (contexte de conception et capture) ;
- PROG 14b `13993:25406` (capture).

### Modifications

- `RoutineLevelsSheet.tsx` (nouveau) et route `app/routine-levels.tsx` (feuille native déclarée dans `_layout`).
  - En-tête ✕ / « Paliers » / coche ; zone de contexte avec le nom de la routine et « programme · palier N actif depuis le … ».
  - Carte « Passer au palier suivant », avec la règle de passage choisie par la feuille d'actions. La transition de phase n'est proposée que si le programme a des phases.
  - Matrice : libellés fixes, colonnes Réf. / P1… qui défilent, palier actif lavande « actif », passés grisés et non modifiables, ▲ ▼ ou « modifié », ligne « Passage après ».
  - « + Paramètre » et « + Ajouter un palier ».
  - Rien n'est écrit avant la coche (`saveMatrix`).
- Page « Paramètres suivis » : séances, éléments repliables, réglages éligibles, coche bleue.
- `levelMatrixDraft.ts` : opérations du brouillon. `levelMatrixPresentation.ts` : libellés, valeurs, tendances, roues.
- `RoutineLevelService.editor` : séances et paramètres éligibles, nom du programme.
- `ProgramService.currentStamp` / `nextId`.
- Textes fr et en.

### Tests

- `levelMatrixPresentation.test.ts` : 6 réussis.
- `RoutineLevelsSheet.test.tsx` : 7 réussis (brouillon et feuille).
- Suites `features/programs`, `domain/planning`, `shared/i18n`, `app` : 445 réussis, 10 échecs dans `app/__tests__/formatsWindowRoute.test.tsx`. Ces échecs sont identiques sans les modifications : vérifié par mise de côté temporaire (`git stash`).
- `tsc` : 0 erreur. eslint : propre sur les fichiers touchés.

### Hypothèses non démontrées

- Rendu, défilement horizontal, roue et feuille d'actions non exercés par Jest : à vérifier sur iPhone après 5D, qui ajoute le point d'entrée.
- Choix C51 à C58 dans la spec du lot ; C54 et C55 sont à confirmer.

## Étape 5D — points d'entrée des paliers (complément)

### Modifications

- **Planification** (`PlanningScreen`) : ligne « Paliers [Aucun | Palier N sur M] » pour une routine enregistrée et rattachée ; la toucher ouvre la matrice (`/routine-levels`). La synthèse est relue au retour.
- **Carte de routine du programme** (`ProgramSheetScreen`) : la ligne « Paliers : » donne la synthèse.
- **Journal** : dans la zone dépliée, « Palier N sur M » et « Passer au palier suivant » (`passManually`, consolidé), ou « Dernier palier ».
- **Agenda** : « Palier N » en tête de la ligne 2 des créneaux du jour et à venir, sans action.
- `RoutineLevelService.summary` ; `levelsSummaryText`.

### Tests

- `JournalScreen.integration.test.tsx` : 2 tests ajoutés.
  - Pendant son mouvement, le tiroir de Jest garde son rendu figé, et ce mouvement ne se termine jamais : le test vérifie l'appel et la relecture, pas le nouveau texte affiché.
- `PlanningScreen.integration.test.tsx` : 2 tests ajoutés.
- `levelMatrixPresentation.test.ts` : 1 test ajouté.
- Suites `features/programs`, `domain/planning`, `features/planning`, `features/execution`, `shared/i18n`, `infrastructure/database`, `app` : 1597 réussis, 4 ignorés, 19 échecs, tous antérieurs au lot :
  - 10 dans `formatsWindowRoute` ;
  - 5 dans `ExecutionScreen.suppressionSynthese` ;
  - 4 sur les copies de séance (`SqliteSessionRepository` P3-18, `mfnPersistence.a12`, `mfnServices.a13` ×2).
- `tsc` : 0 erreur. eslint : propre sur les fichiers touchés.

## Étape 5E — synchronisation et vérifications (complément)

### Correction

La ligne « Paliers » de la planification est déplacée juste au-dessus de « Rappel » : D-697 fixe l'ordre « … ; Paliers, Rappel ». Elle était d'abord sous « Programme ».

### Synchronisation code / documentation

- Classe A pour les étapes 5A à 5D. Des choix C restent à confirmer : C40, C41, C54, C55, C59, C60, C62. Ils sont dans la spec du lot.
- Registre : D-698 (Q5-4 à Q5-7) dans `_bmad-output/programmes-lot-5/registre-D-698-paliers.patch`, vérifié par `git apply --cached --check` sur un index temporaire de `docs/programmes-paliers-reconciliation-20261210`. **Préparé, non appliqué.**

### Vérifications sur iPhone

Elles sont reprises dans le cahier de recette (points 54 à 65) :
- base en version 61 ;
- ligne « Paliers » ;
- feuille des paliers ;
- paramètres suivis ;
- ajout, insertion et suppression de paliers, roue native, ▲ ▼ ;
- règle de passage ;
- enregistrement et synthèse ;
- lancement avec le palier ;
- Journal (passage manuel, dernier palier) ;
- Agenda ;
- passage après N séances.

### Cahier de recette

L'artifact « Recette Programmes lot 2 » est passé en version `1797273485-6cc0` :
- branche `programmes/lot-5-paliers-20261214` et commit `0104061da` en tête du cahier ;
- base en version 61 ;
- section « Paliers d'une routine (lot 5) » avec les points 54 à 65.

### État final

Branche `programmes/lot-5-paliers-20261214` poussée et synchronisée avec `origin`. Commits du lot :
- `1b6a09491` (plan) ;
- `56f73ddba` (5A) ;
- `bbd4a66de` (5B) ;
- `8326a9140` (5C) ;
- `abf545dce` (5D) ;
- `0104061da` (5E) ;
- ce complément documentaire.

Aucune fusion : ni dans `main`, ni de branche de documentation.

## Complément — recette du 14/12/2026 sur la feuille « Paliers »

Hermann a fait huit retours sur la feuille « Paliers ». Tous sont traités :
- **Alignement à droite** : la référence et les paliers sont toujours alignés à droite ; la colonne des libellés prend la place restante.
- **Trois paliers visibles au plus** : on voit au plus 3 paliers et la référence. La largeur des colonnes est calculée sur ce nombre (largeur du tableau moins 128, divisée par 4). Au-delà, les paliers défilent.
- **Référence** : la colonne de référence a un fond gris (`#EEF0F4`). Elle est hors du défilement, donc fixe.
- **Lignes d'exercice** : la photo et le nom de l'exercice sont sur une ligne pleine largeur, au-dessus des colonnes.
- **Photo** : le gabarit montre la première photo de l'exercice (premier média ; image d'affiche pour une vidéo), comme le plan du programme. Sans média, le gabarit reste vide. La page « Paramètres suivis » montre la même photo.
- **Valeur modifiée** : elle est reportée sur tous les paliers suivants (`setLevelValue`), et les paliers précédents ne changent pas. Classe B : la règle est ajoutée à D-698 dans le patch du registre, préparé, vérifié et **non appliqué**.
- **Ligne « Passer au palier suivant »** : elle est posée juste au-dessus de la ligne « Passage après », dans le tableau. Elle n'est plus une carte séparée en haut.

Tests :
- `RoutineLevelsSheet.test.tsx` : 10 tests, dont 3 nouveaux (report à droite ; référence hors du défilement et ligne de passage ; photo).
- Programmes, planification, paliers au lancement : 612 réussis, 1 ignoré.
- `tsc` et lint : aucune erreur.

Reste à vérifier sur iPhone : les points 56, 58 et 60 du cahier sont en v2, et le point 66 est nouveau.

## Complément — frise au jour d'un programme court (recette du 14/12/2026)

Demande de Hermann : « Écran créer un programme, but Plan : lorsque le nombre de semaines inférieur à 6, élargir les colonnes pour prendre toute la largeur. »

- **Avant** : la frise au jour montrait toujours 42 jours. Un programme plus court laissait des jours vides à droite.
- **Maintenant** : la largeur est divisée par le nombre de jours du programme. Le programme remplit toute la largeur, sans défilement.
- **Fichiers** : `dayStripLength` et `dayStripVisibleColumns` (`dayStripLayout.ts`), utilisées par `DayStrip` (`ProgramPlan.tsx`).
- **À partir de 6 semaines** : rien ne change.
- **Classe B** : précision datée de D-672 (« Fenêtre : frise au jour, 6 semaines ») dans le patch du registre, préparé, vérifié par `git apply --check` et **non appliqué**.
- **Tests** : `dayStrip.frise-jour.test.tsx` passe à 15 tests, dont 1 nouveau. Les tests des programmes passent (257 avant l'ajout). `tsc` et lint sans erreur.
- **À vérifier sur iPhone** : point 67 du cahier.

## Complément — frise au jour, contrôle du rendu (14/12/2026)

Hermann a reformulé la demande : « Il faut élargir les colonnes pour prendre toute la largeur. Les colonnes sont redimensionnées quand on ajoute des semaines, avec la limite de 6 semaines sur l'écran. » Le comportement livré dans `288d211b7` correspond à cette règle. Pour le prouver, j'ai ajouté un test de rendu de `ProgramPlan` : un programme de 3 semaines donne des colonnes de largeur/21, ses phases couvrent toute la largeur, et le défilement est coupé.

- Le Metro du tunnel (tâche `bvoav4l48`) a bien reconstruit l'app après le commit (journal : « iOS Bundled … 1 module »).
- Il n'y a aucune vérification sur iPhone. Si l'écran ne change pas après secouer › Reload, une capture est nécessaire pour comprendre.
- Tests : `dayStrip.frise-jour.test.tsx` passe, 16 tests.

## Complément — feuille « Paliers », deuxième passe de la recette du 14/12/2026

Hermann a fait cinq demandes :
- « Le texte "Passer au palier suivant" de la même taille que les autres » ;
- « Marquer une séparation avec le tableau, deux cadres distincts » ;
- « Remonter le cadre du tableau sur l'écran » ;
- « Sortir "Actif" de la cellule » ;
- « Augmenter la taille du texte de +paramètre, de l'intitulé des paliers, et du nom des mouvements ».

Ce qui est fait :
- **Ordre des cadres** : le tableau vient en premier. Dessous, un cadre distinct contient la ligne « Passer au palier suivant [règle] » et la ligne « Passage après ».
- **Défilement** : dans ce second cadre, les cellules suivent le défilement des paliers du tableau (même décalage, piloté par le défilement natif via `Animated.event`). Seul le tableau défile au doigt.
- **Mention « actif »** : elle est placée au-dessus du tableau, sur la colonne du palier actif, et suit aussi le défilement. Elle n'est plus dans l'en-tête.
- **Tailles de texte** :
  - « Passer au palier suivant » : 15 → 13, comme les autres libellés du tableau ;
  - « + Paramètre » et « P1, P2… » : 11 → 13 ;
  - noms des mouvements : 13 → 15.
- **Classe** : rendu seulement (D), aucune règle métier.

Tests : `RoutineLevelsSheet.test.tsx` passe (10 tests). Le test de disposition est réécrit : cadres distincts et dans l'ordre, « actif » hors de l'en-tête, texte en 13. Programmes et planification : 610 réussis, 1 ignoré. `tsc` et lint sans erreur.

À vérifier sur iPhone :
- le défilement synchronisé du cadre du passage et de « actif » ;
- l'action des cellules « Passage après » (roue native) après un défilement.

Ces vérifications correspondent au point 56 v3 du cahier.

## Complément — règle de passage en toutes lettres (14/12/2026)

Hermann : « Écrire en toutes lettres l'option choisi pour le passage du palier dans le tableau ».

- **Avant** : la pastille du cadre de passage montrait le libellé court : « Manuel », « Durée », « Séances », « Transition de phase ».
- **Maintenant** : elle montre le libellé complet de l'option, le même que dans la feuille d'actions : « Manuellement », « Après une durée », « Après N séances », « À la transition de phase ». L'anglais suit la même règle.
- **Classe** : D (rendu).
- **Tests** : `RoutineLevelsSheet.test.tsx` et i18n, 88 réussis ; `tsc` sans erreur.
- **À vérifier sur iPhone** : point 59 v2 du cahier.

## Complément — libellé « Après une durée définie » (14/12/2026)

Hermann : « Écrire "après une durée définie" ». Le choix DURATION de la règle de passage (pastille et feuille d’actions) devient « Après une durée définie », en anglais « After a set duration ». Classe D (texte). Tests : feuille et i18n, 88 réussis.

## Complément — valeurs des paliers au clavier (14/12/2026)

Demande de Hermann : « Utiliser le clavier plutôt que les modales pour la modification des valeurs de palier ».

**Fonctionnement :**
- Toucher une valeur modifiable ouvre un champ dans la cellule, avec le clavier iOS. Le texte de la valeur est déjà sélectionné : la frappe le remplace.
- **Type de clavier** :
  - pavé numérique pour un entier (répétitions, séries, tours…) ;
  - pavé décimal pour la charge et pour une distance en km ou en mi ;
  - clavier chiffres et ponctuation pour une durée : on saisit « m:ss » ou un nombre de secondes.
- **Application** : la valeur s'applique quand on quitte la cellule (autre cellule, toucher hors du champ, touche « OK ») et quand on touche la coche, même clavier ouvert. Elle est reportée sur les paliers suivants.
- **Saisie vide ou invalide** : la valeur ne change pas.
- La vue défilante s'adapte au clavier (`automaticallyAdjustKeyboardInsets`).
- La roue en popover reste pour « Passage après », qui n'était pas visé.

**Classe B** : C52 annotée « remplacé » dans la spec du lot et ligne de synchronisation ajoutée. Le clavier est une primitive native. La demande explicite de Hermann vaut autorisation au sens de REWORK06 § 4.

**Tests :**
- `levelMatrixPresentation.test.ts` : 2 nouveaux tests (choix du clavier, conversion texte ↔ valeur).
- `RoutineLevelsSheet.test.tsx` : 2 nouveaux tests (saisie dans la cellule, report à droite, saisie invalide sans effet ; valeur en cours enregistrée par la coche).
- Programmes et planification : 614 réussis, 1 ignoré. `tsc` et lint sans erreur.

**À vérifier sur iPhone (point 58 v3 du cahier) :**
- ouverture du bon clavier ;
- texte sélectionné à l'ouverture ;
- tableau visible au-dessus du clavier ;
- application en touchant ailleurs.

Le pavé numérique n'a pas de touche « OK ».

## Complément — niveau du mouvement comme paramètre de palier (14/12/2026)

Hermann : « Il manque le niveau comme paramètre de palier à sélectionner ». C'était le choix C46, reporté en 5B.

**Ce qui est livré :**
- **Domaine** (`levelApplication.ts`) :
  - nouveau paramètre `MOVEMENT`, proposé pour chaque exercice issu d'un Mouvement ; sa référence est ce Mouvement ;
  - au lancement, une valeur résolue (`ResolvedMovementLevel` : identifiant et contenu du Mouvement) fait lire à l'occurrence l'autre niveau. Nom, description, catégorie, zones et médias viennent du Mouvement choisi. Les phases sont transférées par rang (`transferParametersByRank`, comme `withOccurrenceMovement`). L'identité, les séries et les autres valeurs ne changent pas ;
  - une valeur non résolue est écartée et signalée (A-P3).
- **Service** (`RoutineLevelService`) :
  - nouvelles dépendances `movement` et `movementFamily`, branchées sur `SqliteMovementRepository` dans `SessionServiceProvider` ;
  - l'éditeur complète le paramètre avec les niveaux de la famille (rang 1 = le plus facile, ordre de la famille) ;
  - `launchLevel` joint le contenu du Mouvement à la valeur.
- **Matrice** :
  - la ligne « Niveau » n'apparaît que si la famille compte au moins deux niveaux ;
  - la cellule affiche « Niv. N », avec ▲ ▼ selon le rang ;
  - toucher la cellule ouvre une feuille d'actions native qui liste « Niveau N · nom ». Le choix est reporté sur les paliers suivants.
  - Page « Paramètres suivis » : nouvelle option « Niveau du mouvement ».
- **Données** : la valeur stockée est l'identifiant du Mouvement. Il n'y a pas de migration.

**Classe** : A. La réconciliation § 6 rend ce paramètre éligible ; Hermann a demandé de le livrer. C46 est annotée « livré » dans la spec.

**Tests** :
- `levelApplication.test.ts` : la liste des paramètres éligibles est mise à jour et 2 tests sont ajoutés.
- `RoutineLevelsSheet.test.tsx` : 1 test ajouté.
- `routineLevels.persistence.test.ts` : 1 test ajouté (résolution au lancement, Mouvement introuvable).
- Programmes, planification, exécution, i18n et base : 1570 réussis, 4 ignorés, 9 en échec. Ces 9 échecs existaient avant le lot : suppression depuis la synthèse ×5, P3-18, mfnPersistence.a12, mfnServices.a13 ×2.
- `tsc` et lint : aucune erreur.

**À vérifier sur iPhone** (point 68 du cahier) :
- le lancement d'une séance au niveau choisi : nom, photo et consignes du niveau ;
- l'historique de l'exécution.

## Complément — ligne du passage au clavier, intitulé selon le critère (14/12/2026)

Hermann : « Tu peux passer Passage après au clavier aussi, et changer son intitulé en fonction du critère sélectionné : Durée, Nb de séances. Retirer la ligne Passage après quand aucune valeur ne doit être renseignée. Par contre, avec l'option "à transition de phase" la valeur du critère peut être calculée, on peut mettre le nom de la phase en petit. » Hermann précise aussi qu'une autre conversation modifie déjà le clavier ; on y reviendra après son intégration.

**Ce qui est livré :**
- **Intitulé de la ligne** selon le critère : « Durée », « Nb de séances » ou « Phase ». La ligne disparaît en passage manuel ; la puce du critère reste.
- **Valeur saisie au clavier**, comme les valeurs des paramètres. La roue en popover est retirée de la feuille.
  - Pavé numérique pour un nombre de séances.
  - Clavier chiffres et ponctuation pour une durée : l'unité de la colonne est gardée, et un suffixe « j » ou « sem. » permet d'en changer.
  - Une saisie vide ou inférieure à 1 laisse la valeur inchangée.
  - La coche enregistre une saisie en cours.
- **Transition de phase** : le nom de la phase est affiché en petit (10 pt), sans saisie possible.
  - Un palier passé ou actif affiche la phase de son passage (palier actif : la phase d'aujourd'hui).
  - Un palier suivant affiche une phase de plus par palier, parce que chaque transition fait passer un palier (D-668).
  - Au-delà de la dernière phase, la cellule affiche « — ».
  - Une phase sans nom prend le nom du programme, comme dans la fiche programme.
  - Ces données sont calculées par `RoutineLevelService.editor` : `phaseNames`, `levelPhaseIndex` et `todayPhaseIndex`.

**Classe** : B (demande explicite de Hermann). La spec du lot reçoit une ligne de synchronisation. La précision du registre sera reportée dans le patch D-698 à la prochaine régénération ; elle est préparée, non appliquée.

**Tests** :
- Feuille : 3 tests ajoutés (intitulés et ligne absente en manuel, saisie au clavier et coche, phase).
- Présentation : 3 tests ajoutés.
- Service : 1 test ajouté (phases de l'éditeur).
- Programmes, planification et i18n : 703 réussis, 1 ignoré.
- `tsc` et lint : aucune erreur.

**À vérifier sur iPhone** (point 69 du cahier) :
- le clavier du passage ;
- la lisibilité du nom de phase en petit dans une colonne étroite (texte sur 2 lignes au plus).

## Complément — astérisque du palier actif ; photo du catalogue de planification (14/12/2026)

Demandes de Hermann : « Mets une astérisque à côté du titre du palier actif, et une légende » ; « Planifier un parcours, catalogue des séances : appuyer sur la photo doit faire apparaître la fiche du mouvement ».

**Ce qui est livré :**
- **Palier actif** : l'en-tête affiche « P2 * ». La légende commence par « * Palier actif ». La bande « actif » au-dessus du tableau est retirée (remplacée, annotée dans la spec).
- **Photo des cartes de séance dans le catalogue de planification** (`PlanningSelection`, la même feuille pour une séance et pour un parcours) :
  - toucher une image de la mosaïque ouvre la fiche du Mouvement correspondant en lecture seule (`/movement-sheet`, comme ailleurs dans l'app) ;
  - toucher le reste de la carte coche toujours la séance ;
  - l'image d'une ancienne occurrence sans Mouvement n'ouvre rien : la carte coche ;
  - dans `SessionCard`, nouvelle prop `onMovementPress`. Le visuel est désactivé quand il n'a pas d'`onOpen`, pour laisser passer le toucher. Le catalogue des séances ne change pas : il fournit toujours `onOpen`.

**Classe** : B pour les deux demandes. La spec du lot reçoit deux lignes. La précision de la DSF Carte de séance (variante Sélection) reste à reporter sur la branche de documentation ; elle est préparée, non appliquée.

**Tests** :
- Feuille des paliers : tests mis à jour.
- `PlanningSelection` : 1 test ajouté (fiche ouverte sans cocher, occurrence sans Mouvement, coche du reste de la carte).
- Planification, programmes et i18n : 628 réussis, 1 ignoré.
- `src/features/sessions` : 7 échecs, identiques à HEAD sans ces modifications (vérifié par stash) : CompositionScreen 0612, ExerciseScreen ×3, CompositionMovementFlow ×2, CatalogueLifecycle e7.
- `tsc` et lint : aucune erreur.

**À vérifier sur iPhone** : points 70 et 71 du cahier. Pour le point 71, vérifier que la fiche s'ouvre bien par-dessus la feuille du catalogue.

## Complément — libellé « En début de phase » (14/12/2026)

Hermann : « le terme "à la transition de phase" associé au nom de la phase pas clair, on peut comprendre "En transition vers" ou "En transition de". Remplacer par "En début de phase" ».

**Ce qui change** :
- Le choix du critère s'intitule « En début de phase ».
- Son résumé court devient « Début de phase ».
- En anglais : « At the start of a phase » et « Phase start ».
- Seuls les libellés changent : la règle D-668 et le code sont identiques.

**Classe** : B. Trois documents de la branche sont annotés (texte d'origine conservé) : la réconciliation des paliers, la DSF Programmes (D-668) et le calendrier, repos et phases. L'annotation du registre (D-668) sera reportée dans le patch D-698 ; elle est préparée, non appliquée.

**Tests** : programmes, planification et i18n : 628 réussis, 1 ignoré. `tsc` : aucune erreur.

**À vérifier sur iPhone** : point 72 du cahier.

## Complément — échéances D-698 : plan avant code (14/12/2026)

La demande de Hermann (D-698, routines et repos à une échéance) fait évoluer le modèle de données. Comme la demande le prévoit, un plan est rédigé avant tout code : `_bmad-output/programmes-echeances/spec-echeances-D698.md`. Il couvre :
- les constats sur l'existant ;
- le modèle proposé : référence `ProgramMilestone` sur la routine (migration 062) et sur le repos (JSON de la version) ;
- les règles, les écrans, les listes PRESERVE / CHANGE / FORBIDDEN et les tests ;
- deux questions.

Deux écarts ont été relevés :
- D-699 contredit le libellé livré dans `f8fd297fb` ;
- le numéro du patch de registre des paliers (D-698) est déjà pris.

Aucun fichier applicatif n'a été modifié. Aucun test n'était applicable.

## Complément — D-699 et renumérotation du registre (15/12/2026)

**D-699** :
- Le code affiche maintenant « Au début de chaque phase » pour la nature et « Au début de <phase> » sous chaque palier (ligne Phase). Classe A.
- Les annotations des trois documents de la branche citent D-699.

**Registre** : D-698, D-699 et D-700 ont été pris sur la branche de documentation. Le nouveau patch `_bmad-output/programmes-lot-5/registre-D-701-paliers-D-698-precisions.patch` contient :
- D-701 : les décisions du lot et la recette de la feuille, sans rien reprendre de D-699 ni de D-700 ;
- la précision de D-672 ;
- l'annotation de D-635 (bornes liées par égalité de dates remplacées par les échéances explicites, Hermann 15/12) ;
- la précision de D-698 (modèle validé, migration, détachement, routine sans répétition).

Il est vérifié par `git apply --cached --check` sur `9fe48f95b`. **Préparé, non appliqué.** L'ancien patch D-698 est retiré.

**Tests** : feuille et présentation des paliers, 28 réussis.

## Complément — échéances D-698 : développement (15/12/2026)

**Objectif** : début et fin d'une routine rattachée, premier et dernier repos « À une date | À une échéance » du programme (D-698), selon le modèle validé par Hermann le 15/12/2026. Branche `programmes/lot-5-paliers-20261214`, départ `9e8af31b5`.

**Réalisé** :
- domaine des échéances (référence, date calculée, choix proposés, repli d'une phase supprimée) ; dates d'une routine recalculées à l'enregistrement du programme, de la routine et à la copie ;
- repos à une échéance résolus pendant la marche du calendrier (intégrés et insérés) ;
- migration 062 : deux colonnes sur les routines ; les bornes égales à celles du programme deviennent « Début du programme » / « Fin du programme » ; dates inchangées. D-635 (suivi par égalité de dates) remplacé : seule l'échéance explicite fait suivre ;
- Planifier : segmenté natif dans les lignes Début et Fin, ligne « Échéance » (roulette native), « Heure » séparée, Pendant et Jusqu'au grisés ; nouvelle routine rattachée : fin « Fin du programme » ; hors programme : inchangé ;
- carte de structure : segmenté et roulette pour le premier (Personnalisé) et le dernier repos ; le bouton « Fin du programme » (Q-D690-1) est remplacé par l'échéance par défaut ;
- garde `legacyModeConfinement` : variable locale des paliers renommée (aucun changement de comportement).

**Interprétations à valider sur iPhone** :
- en « À une date », la date et l'heure du début sont sur une ligne « Date » sous la ligne Début (cas non dessiné) ;
- la ligne Fin est placée après Jours (ordre de la recette du 14/12, constat a), alors que les maquettes la mettent avant ;
- les choix proposés suivent les maquettes : les débuts comprennent la première phase, les fins omettent la dernière (égale à la fin du programme).

**Synchronisation** : classe B (D-698). Spec `_bmad-output/programmes-echeances/spec-echeances-D698.md` (implémentation), spec D-690 annotée (Q-D690-1), patch du registre complété (dernier repos) et vérifié par `git apply --cached --check` sur `9fe48f95b` : **préparé, non appliqué**.

**Tests** : voir le dernier paragraphe de ce complément (suite complète). Aucune vérification visuelle automatique.

**Reste sur appareil réel** : segmentés dans les lignes (alignement à droite), roulettes des échéances, lignes grisées, carte de structure (13f), libellés longs de phases.

**Tests (15/12/2026, suite complète)** : 8 348 réussis, 47 ignorés, 42 en échec dans 17 fichiers (séances, exécution, persistance des séances). Programmes, planification, domaine : tous verts. Les 10 fichiers en échec qui n'étaient pas déjà listés ont été relancés sur le commit de départ `9e8af31b5` (worktree temporaire, supprimé ensuite) : ils y échouent aussi (31 tests). Les 7 autres étaient déjà connus. Aucun échec n'est introduit par D-698. `tsc` : 0 erreur ; `eslint` sur les dossiers touchés : propre.

## Complément — synchronisation du passage avec les colonnes des paliers (15/12/2026)

**Demande** (Hermann, 15/12/2026) : « Les colonnes du tableau des critères de palier n'est plus synchronisé avec les paliers eux mêmes. Il faut les synchroniser de nouveau (nombre, déplacement de colonnes, valeur des critères) ».

**Cause** :
- La bande « Passage après » (cadre du passage, recette du 14/12) suit le défilement horizontal des paliers par une valeur animée que pilotait le moteur natif (`useNativeDriver: true`). Côté JS, cette valeur restait donc à 0.
- Avec la nouvelle architecture (RN 0.86), tout nouveau rendu de la feuille (palier ajouté ou supprimé, valeur saisie) réappliquait cette valeur 0. La bande revenait au début pendant que le tableau restait défilé : nombre de colonnes, position et valeurs décalés.
- Démontré en test : sur l'ancien code, après défilement de 120 puis un ajout de palier, la bande est à 0 au lieu de −120. La confirmation reste à faire sur iPhone.

**Correctif** (`RoutineLevelsSheet.tsx`) :
- Le décalage est suivi côté JS (`useNativeDriver: false`), avec un écouteur qui garde la dernière valeur.
- Quand la largeur des paliers change (paliers retirés), le décalage est ramené dans les bornes, pour le tableau comme pour la bande.

**Synchronisation** : classe A (rétablit l'alignement de la recette du 14/12 : cadre du passage aligné sur les colonnes des paliers). Aucune règle nouvelle, aucun document modifié.

**Tests** :
- Nouveau test : défilement, palier ajouté, passage saisi au clavier, paliers retirés.
- Feuille des paliers : 17 réussis. Programmes et planification : 557 réussis, 1 ignoré.
- `tsc` et `eslint` : propres.

**Reste sur iPhone** : défiler les paliers, ajouter ou supprimer un palier en bout de défilement, saisir un passage. La ligne « Passage après » doit rester sous ses colonnes.

## Complément — ligne Début fusionnée (15/12/2026)

**Demande** (Hermann) : « Fusionne les lignes début et Date : première valeur : "à définir", quand on clique le contrôle segmenté apparaît en haut en petit au dessus de la modale des échéance ou de la roulette, en fonction de ce qu'on a choisi. »

**Réalisé** (`PlanningScreen.tsx`) :
- Planifier n'a plus qu'une ligne « Début » : la date ou le nom de l'échéance, puis l'heure.
- La première valeur déplie un tiroir : le segmenté natif en haut, en petit, puis le calendrier ou la roulette des échéances.
- Changer le segmenté garde le tiroir ouvert, et sa hauteur suit en fondu.
- Hors programme, le tiroir n'a pas de segmenté.
- Les libellés « Date » et « Heure » ne servent plus et sont retirés.

**Interprétation à confirmer** : j'ai lu « "à définir" » comme « la première valeur, définie ainsi », et non comme un libellé « À définir » affiché par défaut.

**Synchronisation** : classe B (évolution de D-698).
- La spec D-698 est annotée.
- La précision est ajoutée au patch du registre, vérifié sur `9fe48f95b` : préparé, non appliqué.

**Tests** :
- Planifier : intégration mise à jour (ligne unique, segmenté dans le tiroir, bascule vers la roulette, hors programme).
- Programmes et planification : 557 réussis, 1 ignoré.
- `tsc` et `eslint` : propres.

## Complément — ligne Fin fusionnée (15/12/2026)

**Demande** (Hermann) : « Même chose pour les lignes Fin et Jusqu'à ».

**Réalisé** (`PlanningScreen.tsx`) :
- Pour une routine rattachée, il n'y a plus qu'une ligne « Fin », qui affiche la date ou le nom de l'échéance.
- Elle déplie un tiroir : le segmenté en haut, en petit, puis le calendrier ou la roulette des fins.
- Changer le segmenté garde le tiroir ouvert.
- « Pendant » reste en dessous, grisé et calculé quand la fin est une échéance.
- Hors programme, rien ne change.
- Le segmenté dans la ligne et les lignes « Échéance » sous Début et Fin ont disparu.

**Interprétation à confirmer** : la ligne s'appelle « Fin », pas « Jusqu'au », et elle est placée avant Pendant.

**Synchronisation** : classe B.
- La spec D-698 est annotée.
- La précision est ajoutée au patch du registre, vérifié sur `9fe48f95b` : préparé, non appliqué.

**Tests** :
- Intégration Planifier mise à jour : ligne unique, tiroir, bascule date / échéance, Pendant non modifiable, hors programme.
- Programmes et planification : 557 réussis, 1 ignoré.
- `tsc` et `eslint` : propres.

## Complément — Pendant avant Fin, Pendant actif, un seul cadre (15/12/2026)

**Demande** (Hermann) : « Remet la ligne pendant avant la ligne fin. Si une échéance est sélectionnée pour la fin, le Pendant est grisé. Il doit rester actif. Si on change pendant, Fin est recalculé avec la date exacte. Un seul cadre de Programme à Fin ».

**Réalisé** (`PlanningScreen.tsx`) :
- L'ordre est maintenant Répétition, Jours, Pendant, Fin.
- Pendant est toujours modifiable. Quand la fin est une échéance, changer le nombre ou l'unité fait passer la Fin « À une date », à la date exacte.
- Programme, Début, Répétition, Jours, Pendant et Fin sont dans un seul cadre.
- La ligne calculée grisée a été retirée.

**Synchronisation** : classe B.
- La spec D-698 est annotée.
- Le patch du registre est complété et vérifié sur `9fe48f95b` : préparé, non appliqué.

**Tests** :
- Intégration Planifier : ordre des lignes, cadre unique, Pendant actif qui recalcule la Fin, retour à l'échéance.
- Programmes et planification : 557 réussis, 1 ignoré.
- `tsc` et `eslint` : propres.

## Complément — fin compatible avec le début, « À redéfinir », « Paliers déclenchés » (15/12/2026)

**Demandes** (Hermann) :
- « il faut que la modale Fin n'affiche que les phases postérieures à celle choisie dans début si une a été choisie » ;
- « Écran palier : changer le texte "Passer au palier suivant" par "Paliers déclenchés" » ;
- « La modale Fin est mise à jour mais seulement quand on l'ouvre. Il faut mettre une valeur par défaut, par exemple "À redéfinir" si la valeur actuelle n'est plus compatible. »

**Réalisé** :
- Planifier : la roulette de Fin ne propose que les fins compatibles avec le début : jamais avant lui, et la phase du début, les phases suivantes ou la fin du programme.
- Quand le début change et rend la fin incompatible :
  - la ligne Fin affiche aussitôt « À redéfinir » ;
  - la roulette commence par « À redéfinir » ;
  - l'enregistrement reste grisé jusqu'à un nouveau choix.
- Feuille Paliers : l'en-tête de la règle de passage et le titre de la feuille d'actions deviennent « Paliers déclenchés ». Le bouton du Journal garde « Passer au palier suivant ».

**Interprétations à confirmer** :
- la fin de la phase choisie au début reste proposée ;
- seul l'en-tête de la feuille Paliers change.

**Synchronisation** : classe B.
- La spec D-698 est complétée.
- Le contrat d'écran (chapitre 13) est annoté.
- Le patch du registre (D-701) est complété et vérifié sur `9fe48f95b` : préparé, non appliqué.

**Tests** :
- Nouveau test d'intégration : fins filtrées, « À redéfinir » sans ouvrir la modale, enregistrement bloqué puis rétabli.
- Planification, programmes et i18n : 636 réussis, 1 ignoré.
- `tsc` et `eslint` : propres.

## Complément — phase déplacée : routines et repos à échéance (15/12/2026)

**Constat** (Hermann) : « Fin de routine : option Fin = Fin de phase, déplacer la date de la fin de phase ne change pas la date de fin de routine. À vérifier aussi pour le repos, et pour les dates de début. »

**Analyse** :
- L'enregistrement était correct. `commitEdit` recalcule les échéances dans le nouveau calendrier ; un test de service le démontre, pour un programme à venir comme pour un programme commencé.
- Le défaut était dans l'écran du programme. Les routines affichées n'étaient recalculées que sur la nouvelle période du programme (aperçu `followedRoutines`, lot 2), sans les phases du brouillon. Sur la frise, la barre d'une routine « Fin de phase » ou « Début de phase » ne bougeait donc pas avant la coche.
- Les repos à une échéance suivaient déjà : leurs échéances sont résolues dans la marche du calendrier.

**Correction** (`ProgramSheetScreen.tsx`) : les routines affichées sont recalculées par `resolveRoutineMilestones` dans le calendrier du brouillon, celui que la coche enregistre.

**Synchronisation** : classe A, conformité à D-698. La spec D-698 consigne la cause. Aucune règle n'est modifiée.

**Tests** :
- `ProgramScreens` (nouveau) : une phase allongée dans l'écran déplace aussitôt les barres « Fin de phase 1 » et « Début de phase 2 », et l'enregistrement écrit les nouvelles dates. Le test échoue sans la correction.
- `programMilestones.phaseMove` (nouveau) : début, fin et repos à échéance suivent la phase déplacée, programme à venir ou commencé.
- Planification, programmes et domaines associés : 738 réussis, 1 ignoré.
- `tsc` et `eslint` : propres.

## Complément — modales de la période et de la structure ouvertes lignes repliées (15/12/2026)

**Demande** (Hermann) : « Quand les modales de la durée du programme et de la structure des repos s'ouvrent, elle doivent s'ouvrir avec toutes les ligne repliées, et dans un second temps la ligne sélectionnée s'ouvre. »

**Réalisé** :
- `PlanningPopover` transmet `onShow` au `Modal` natif.
- Modale de la période : elle s'ouvre toutes lignes repliées. La ligne touchée (calendrier de Début ou de Fin, roue de la Durée) se déplie à `onShow`, une fois le fondu d'apparition terminé.
- `ProgramStructureCard` : chaque ouverture remet les lignes repliées. Sa phrase d'ouverture ne désigne aucune ligne.

**Synchronisation** : classe B. La spec D-690 est complétée. Aucun texte normatif contraire.

**Tests** :
- `ProgramScreens` : un assistant `openPeriod` vérifie, à chaque ouverture, que tous les tiroirs sont fermés avant `onShow`, puis simule `onShow`.
- Planification, programmes et domaines : 738 réussis, 1 ignoré.
- `tsc` et `eslint` : propres.

**À vérifier sur iPhone** : le moment du dépliage. `onShow` est donné par iOS à la fin de la présentation de la modale.
