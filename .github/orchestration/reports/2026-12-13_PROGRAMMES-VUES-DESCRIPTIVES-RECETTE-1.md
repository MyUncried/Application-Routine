# 2026-12-13 — PROGRAMMES-VUES-DESCRIPTIVES-RECETTE-1

## Identifiant et objectif

Recette n° 1 des vues descriptives du plan (D-692, essai). Trois demandes de Hermann, recopiées dans la spec du lot :
1. remplacer les dates sous la ligne « Suivi » par « Semaines planifiées » (liste) et « Progression hebdo » (tableau) ;
2. un appui sur la photo ouvre la fiche du mouvement en modale iOS ;
3. au changement vers la liste ou le tableau, la position verticale des éléments ne change pas.

## Branche et commit de départ

`programmes/vues-descriptives-20261213` @ `311e52bb2` (livraison initiale, rapport `2026-12-13_PROGRAMMES-VUES-DESCRIPTIVES.md`).

## Périmètre demandé / réellement traité

Les trois points, en entier. Rien d'autre n'a été modifié.

## Constats

- La « ligne suivi » est la ligne « Suivi de la douleur ». Juste en dessous se trouve la ligne de titre du plan, dont les dates sont remplacées.
- La fiche du mouvement en modale iOS existe déjà : route `/movement-sheet` (`formSheet`, consultation seule). Elle est réutilisée sans modification.
- Avant cette correction, la page défilait vers la semaine en cours à chaque montage de la liste ou du tableau, donc aussi à chaque changement de vue.

## Hypothèse de cause

Sans objet (demande d'évolution).

## Hypothèses non démontrées

- Libellé de la liste : la demande contient deux versions (« exercices par semaines », puis « Semaines planifiées ») ; le dernier est retenu.
- Une occurrence sans Mouvement n'a pas de fiche : sa photo n'est pas un bouton.

## Modifications réalisées

- `ProgramPlan.tsx` : titres de la liste et du tableau ; transmission de `onOpenMovement`.
- `ProgramPlanDescriptive.tsx` : photo touchable (`Pressable`, rôle bouton, libellé « Fiche du mouvement {nom} ») quand l'exercice a un Mouvement.
- `ProgramSheetScreen.tsx` :
  - ouverture de `/movement-sheet` avec `movementId` ;
  - le défilement vers la semaine en cours est neutralisé dès le premier changement de vue au contrôle.
- `sessionExerciseVolumes.ts`, `planDescription.ts` : `movementId` sur chaque exercice.
- i18n FR/EN : `titleList`, `titleTable`, `openMovement`.
- Tests :
  - `ProgramPlanDescriptive.test.tsx` (nouveau) : photo → fiche, en liste et en tableau ; aucun bouton sans Mouvement ;
  - `ProgramScreens.test.tsx` : titres ; aucun appel à `scrollTo` en passant au tableau, à la frise au jour puis à la liste ;
  - `sessionExerciseVolumes.test.ts` : `movementId` ;
  - `planDescription.test.ts` : fixture.
- Spec du lot : demande recopiée, R1-1 à R1-3, choix 13 annoté, synchronisation.
- Patch documentaire `_bmad-output/programmes-vues-descriptives/doc-d692-precisions-20261213.patch`.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : contenu des vues, positionnement à l'ouverture de l'écran, frise au jour, calendrier, fiche du mouvement (non modifiée). Les tests existants passent.
- CHANGE : les trois points demandés.
- FORBIDDEN, respecté : aucune réimplémentation de la modale, la feuille iOS native existante est utilisée (REWORK06) ; aucune fusion.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `npx eslint` (programmes, volumes, i18n) : aucune erreur.
- `npx jest -w 2 src/features/programs`, avec `sessionExerciseVolumes`, `sessionCatalogueProjection.e1` et `src/shared/i18n` : 29 suites, 294 tests, tous verts.
- Aucune vérification sur iPhone n'a été faite par Claude.

## Synchronisation code / documentation

- Classe B pour les trois points (décision explicite de Hermann).
- Classe D pour `movementId`.
- La source normative (D-692, CE-PROG-02-C) n'existe que sur `docs/programmes-paliers-reconciliation-20261210`, non fusionnée. Un patch est préparé (registre D-692 et contrat CE-PROG-02-C annotés, texte d'origine conservé) et vérifié par `git apply --cached --check` sur un index temporaire construit depuis `origin/docs/programmes-paliers-reconciliation-20261210` (`8cd563379`) : il s'applique. **Préparé, non appliqué.**

## Éléments non corrigés ou hors périmètre

Les échecs de tests de sessions et de base de données déjà présents avant la livraison initiale (voir le rapport initial) ; aucun test de ces familles n'a été relancé ici en dehors des fichiers touchés.

## Vérifications restant à faire sur iPhone

1. Liste : le titre « Semaines planifiées » remplace les dates. Tableau : « Progression hebdo ».
2. Toucher une photo, dans la liste et dans le tableau : la fiche du mouvement monte par le bas, en consultation ; elle se ferme et l'écran du programme est retrouvé à la même position.
3. Faire défiler la page, puis toucher liste, tableau, frise au jour, calendrier : les éléments au-dessus du plan ne bougent pas.
4. Rouvrir un programme en cours dont la vue mémorisée est la liste : la page se place toujours sur « Cette semaine ».

## Fichiers modifiés

Voir `git show --stat` du commit de livraison.

## Commit final et état Git

Commit qui contient ce rapport, sur `programmes/vues-descriptives-20261213`, poussé vers `origin`. Aucune PR et aucune fusion. Le hash est donné dans le message de clôture.
