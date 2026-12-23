# D-708 — Paliers : chaque palier porte ce qui le déclenche

- Identifiant : D708-DECLENCHEMENT-PALIERS
- Objectif : appliquer D-708 (registre ch. 07, branche `docs/programmes-paliers-reconciliation-20261210`, commit a74884713) à l'écran « Paliers » déjà développé et à la dérivation des passages.
- Décision de Hermann (18/12/2026) : « Ce doit être simple et cohérent : référence exécutée par défaut ; critère : ce qui déclenche ce palier. »
- Branche : `programmes/lot-5-paliers-20261214`. Commit de départ : de3797b88.

## Inventaire avant code

### PRESERVE

- La fenêtre Paliers et ses deux cadres, la matrice des valeurs.
- Le mode Par phase : roulette, « Non atteint », message sous la matrice, ajout grisé.
- Le comptage des séances : seules les séances complètes comptent.
- La frise et ses étiquettes, le Journal, l'Agenda.
- D-707 : un créneau prend le palier de sa date.
- Les règles de repos (A04, Q5-3 A, § 2.7) et les primitives de saisie : clavier pour les séances, roue nombre puis unité pour la durée.

### CHANGE

- L'intitulé de la ligne : « Déclenchement ».
- La lecture de chaque cellule : ce qui déclenche ce palier.
  - Séances : « 8 séances ».
  - Durée : « 2 sem. », « 10 j ».
  - Par phase : le nom de la phase.
  - Manuellement : « Manuel », non modifiable.
- La colonne Réf. affiche « — ».
- Le dernier palier n'affiche plus « Jusqu'à la fin ».
- La valeur de P1 :
  - 0 par défaut à la création ;
  - minimum 0 pour P1, 1 pour les paliers suivants.
- Le calcul du début de chaque palier :
  - la référence s'exécute jusqu'au déclenchement de P1 ;
  - le palier k démarre quand sa propre valeur est atteinte dans le palier k−1.
- La conversion des données existantes (migration 068).

### FORBIDDEN

- Aucune autre règle.
- Aucune réécriture de composant.
- Pas de nouvelle ligne, pas de nouveau réglage.

## Périmètre

- Demandé : prompt « Paliers — chaque palier porte ce qui le déclenche (D-708) ».
- Traité : tout le périmètre demandé. Le mode Par phase est inchangé, sauf l'intitulé de la ligne.

## Constats

- Un défaut est apparu en test, puis a été corrigé. La table des passages n'admet qu'un passage par palier (clé `routine_id, level_id`). Le passage START de P1 empêchait donc d'enregistrer le déclenchement de P1, qui aurait été perdu (D-707 aurait lu la référence pour un rattrapage dans P1). Au déclenchement de P1, la ligne START devient le passage du déclenchement ; aucun autre passage n'est réécrit.
- La colonne `pass_value` a une contrainte `>= 1` (migration 061). La table n'est pas reconstruite : la reconstruire dans la transaction de migration supprimerait en cascade les valeurs et les passages. P1 à 0 est enregistré `NULL` et relu 0.

## Modifications

- Domaine (`routineLevels.ts`) :
  - le déclenchement est porté par le palier suivant ;
  - la référence est le point de départ quand P1 vaut au moins 1 (`referenceStart`, séances de la référence comptées depuis son début) ;
  - un P1 créé vaut 0 ; un palier suivant au moins 1.
- Service (`RoutineLevelService.ts`) :
  - `withReferenceStart` : en séances ou durée, avec P1 ≥ 1, le passage START marque le début de la référence ;
  - le START n'est enregistré qu'une fois, sur les passages enregistrés.
- Dépôt (`SqliteRoutineLevelRepository.ts`) : 0 enregistré `NULL` et relu 0 pour P1 ; START de P1 promu au déclenchement.
- Écran :
  - intitulé « Déclenchement », « Manuel », Réf. « — » ;
  - le dernier palier est modifiable ; le palier passé ou actif ne l'est pas ;
  - minimum 0 pour P1 (clavier et roue de 0 à 52), 1 pour les suivants.
- Migration 068, `DATABASE_VERSION` 68.
- i18n : `triggerRow`, `triggerManual`, `durationSessionNone`.
- Spec du lot : entrée D-708 dans `spec-d703.md`, classe B.

## Interprétations, à confirmer

- Le déclenchement d'un palier passé ou actif n'est pas modifiable, puisqu'il a déjà eu lieu. C'est la même règle que les phases en Par phase.
- Les séances de la référence se comptent depuis son début : le jour d'enregistrement des paliers, ou le début de la routine s'il est postérieur.
- Un palier ajouté après un P1 à 0 reçoit 1.
- Affichage de 0 : « 0 séance », « 0 sem. », « 0 j ».

## Tests

- `routineLevels.test.ts` : 25/25 PASS. Fixtures décalées ; 7 tests D-708 ajoutés :
  - P1 à 0 dans chaque mode ;
  - P1 à 2 semaines ;
  - P1 à 8 séances ;
  - P2 après N séances, puis après une durée ;
  - dernier palier jusqu'à la fin ;
  - valeur à la création.
- `routineLevels.persistence.test.ts` : 22/22 PASS. Fixtures décalées ; 3 tests ajoutés :
  - référence puis P1 et P2, START promu, aucun START en double ;
  - P1 à 0 enregistré `NULL` et relu 0 ;
  - migration 068 sans changement de comportement.
- `RoutineLevelsSheet.test.tsx` : 24/24 PASS. Ajouts :
  - « Déclenchement », « Manuel » ;
  - palier actif non modifiable ;
  - référence en cours : P1 réglable dès 0, les suivants dès 1 ;
  - P1 créé à 0.
- `levelMatrixPresentation.test.ts` : PASS (61/61 avec l'écran et le domaine).
- Assertions de version passées de 67 à 68 :
  - 9 fichiers de `src/features/programs/__tests__` et `PlanningScreen.integration`, `ProgramScreens` : 176/176 PASS ;
  - 38 fichiers de migration de `src/infrastructure/database/__tests__` et `executionParametersV3` : 189/189 PASS.
- `tsc --noEmit` : propre. `eslint` sur les fichiers modifiés : propre.

## À vérifier sur l'iPhone

- Points 147 à 150 du cahier, et le point 65 v2.
- La liste des routines converties, à relever dans le journal Metro (`[migration 068]`) au premier lancement.

## Non corrigé, hors périmètre

- Normes de la branche docs, signalé, non appliqué : annotations D-708 dans la réconciliation (ligne 96) et dans le registre ch. 07 (puce « Dernier palier » de D-705).
- Passage manuel depuis la référence (Journal) : comportement inchangé, aucune action tant qu'aucun palier n'est actif.

## Fichiers modifiés

Code, tests et spec du lot dans `d26544341` : 60 fichiers, dont 47 fichiers de test pour la seule assertion de version.

## Commits

- Code : `d26544341`.
- Cahier « Recette Programmes lot 2 » mis à jour, version 1797592791-0331 :
  - points 147 à 150 ;
  - point 65 v2 ;
  - point 133 v3, étape 3 corrigée (les phases déjà choisies restent, modifiables) ;
  - bandeau « Base en version 68 » ; en-tête `d26544341`.
