# 2026-12-13 — PROGRAMMES-VUES-DESCRIPTIVES (D-692, essai)

## Identifiant et objectif

Mission `PROGRAMMES-VUES-DESCRIPTIVES` : développer, à titre d'essai, deux vues descriptives du plan d'un programme, **liste par semaine** (Figma PROG 20d, 14613:26230) et **tableau par phase** (PROG 20f, 14615:26381). Elles remplacent la frise à la semaine (décision D-692 de Hermann du 13/12/2026). Méthode BMAD ; aucun protocole d'orchestration V1.3 ni VNext.

## Branche et commit de départ

- Branche : `programmes/vues-descriptives-20261213`, créée depuis `bb54164f3` (`programmes/frise-jour-20261212`).
- Documentation de référence : `docs/programmes-paliers-reconciliation-20261210` @ `8cd56337` (non fusionnée ; règles recopiées dans la spec du lot).

## Périmètre demandé

- Contrôle « Vue du plan » à quatre vues : frise au jour, liste, tableau, calendrier. La frise à la semaine est retirée.
- Deux symboles SF Symbols proposés, pour la liste et le tableau.
- Vue à l'ouverture : la dernière choisie pour le programme ; sinon la frise au jour jusqu'à 6 semaines, la liste au-delà, le calendrier une fois le programme commencé.
- Règles communes, liste et tableau conformes à D-692 et à Figma 20d/20f.
- Tests ; contrôle de synchronisation ; rapport ; liste de vérifications sur iPhone.

## Périmètre réellement traité

Tout le périmètre demandé. Les paliers ne sont pas implémentés (lot 5) : le volume vient d'un résolveur par séance, qui lit aujourd'hui la composition de la séance. Un résolveur par jour est testé pour simuler un palier qui change en cours de semaine.

## Constats

- La colonne `programs.plan_view` a une contrainte CHECK (`DAY`/`WEEK`/`MONTH`), qu'on ne peut pas modifier sans reconstruire la table. Décision technique (classe D) : la migration 056 ajoute `plan_view_trial` (`DAY`/`LIST`/`TABLE`/`MONTH`). Un ancien choix « semaine » est relu comme « aucune vue », ce qui applique la vue par défaut.
- Avec la liste au-delà de 6 semaines, les cadres des phases ne sont plus visibles à l'ouverture d'un programme long. Ils restent dans la frise au jour, comme le prévoit D-672. Les tests concernés passent d'abord à la frise au jour.

## Hypothèse de cause

Sans objet : ce n'est pas un diagnostic de défaut.

## Hypothèses non démontrées (choix techniques, spec choix 1 à 14)

- Volume minimal « ≥ » pour une série à l'échec, un AMRAP ou un Death by, comptés sur un seul passage.
- Mouvement bilatéral non doublé.
- Même mouvement dans deux unités : deux lignes.
- Unité « minutes » en toutes lettres dans le tableau.
- « Période N » quand une période ne dure pas 7 jours (à confirmer).
- La page défile jusqu'à la semaine visée à l'ouverture, sauf si c'est la semaine 1 (à confirmer).

## Modifications réalisées

- `src/features/sessions/sessionExerciseVolumes.ts` (nouveau) : volume prévu de chaque exercice d'une séance (Tours, Séries, Cycles, Formats imbriqués). Exposé dans `SessionCatalogueProjection.exerciseVolumes`.
- `src/features/programs/planDescription.ts` (nouveau) : découpage en semaines (périodes et phases, aucune semaine à cheval), addition par exercice, repos, mise en évidence, textes.
- `src/features/programs/ProgramPlanDescriptive.tsx` (nouveau) :
  - liste : cartes par semaine et intertitres de phase ;
  - tableau : colonne des exercices fixe, défilement horizontal, semaine en cours sur fond bleu clair.
- `ProgramPlan.tsx` :
  - quatre vues ; symboles `list.bullet` et `tablecells` dessinés en SVG ;
  - frise à la semaine retirée ;
  - titre = période du programme, sans flèches ;
  - position transmise à l'écran.
- `ProgramSheetScreen.tsx` : construit le plan descriptif ; la page défile jusqu'à la semaine en cours ou visée.
- `programPlanModel.ts` :
  - vue par défaut LIST au-delà de 6 semaines ;
  - vues descriptives sans fenêtre ni flèches ;
  - `weekCell` retiré.
- Migration 056, `DATABASE_VERSION = 56`, `SqliteProgramRepository`, type `ProgramPlanView`.
- i18n FR/EN.
- Tests :
  - nouveaux : `planDescription.test.ts` (agrégation, unités, palier en cours de semaine, découpage par périodes, phases et périodes calendaires, repos, mise en évidence, positionnement) et `sessionExerciseVolumes.test.ts` ;
  - migration 056 ajoutée ;
  - écrans : bloc D-692 avec quatre vues, liste, tableau, mémorisation et défilement ;
  - attentes de version 55 → 56 dans les tests de migration.
- Spec du lot : `_bmad-output/programmes-vues-descriptives/spec-programmes-vues-descriptives.md`.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE :
  - frise au jour (défilement, retour haptique, cadres des phases) ;
  - calendrier ;
  - cartes de routine et de phase ;
  - mémorisation de la vue hors brouillon.
  - Preuve : les suites Lot 3 et Lot 4 de `ProgramScreens.test.tsx` passent, et la frise au jour n'a pas changé.
- CHANGE : contrôle de vue, frise à la semaine remplacée par la liste et le tableau, vue par défaut au-delà de 6 semaines.
- FORBIDDEN, respecté :
  - aucun statut de réalisation dans les deux vues ;
  - aucun palier affiché ;
  - Figma non modifié ;
  - aucune fusion.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `npx eslint` (programmes, sessions touchées, base de données, domaine, i18n) : aucune erreur.
- `npx jest -w 2 src/features/programs src/infrastructure/database src/domain src/shared/i18n` : tous verts sauf 3 suites (4 tests), qui échouaient déjà au commit de départ :
  - `SqliteSessionRepository` P3-18 ;
  - `mfnServices.a13` ;
  - `mfnPersistence.a12`.
- `npx jest -w 2 src/features/sessions` (avec `mfnPersistence.a12`) :
  - 21 tests en échec, exactement la même liste au commit de départ `bb54164f3` (comparaison des noms : aucune différence) ;
  - ces échecs sont antérieurs et hors périmètre ;
  - `src/features/planning` passe.
- Aucune vérification visuelle n'a été faite : une suite verte ne vaut pas validation sur iPhone.

## Éléments non corrigés ou hors périmètre

- Les 21 tests de sessions et les 4 tests de base de données déjà en échec avant la mission.
- Les paliers (lot 5).
- Le volume exact des AMRAP et Death by (affiché comme minimal, « ≥ »).

## Vérifications restant à faire sur iPhone

1. Contrôle « Vue du plan » : quatre segments dans l'ordre ; les symboles liste et tableau sont lisibles.
2. Programme de plus de 6 semaines non commencé : la liste s'ouvre en haut ; le titre donne la période du programme ; aucune flèche.
3. Programme en cours, liste : la page défile jusqu'à la carte « Cette semaine », sous la zone de contexte.
4. Liste :
   - intertitre de phase en majuscules, gras, 16 pt, avec la durée à droite ;
   - photo, nom et nombre de séances par exercice ;
   - volume à droite, en bleu gras quand il change ;
   - repos en gris clair en dernière ligne.
5. Tableau :
   - une carte par phase ;
   - colonnes « S5 » avec la date de début ;
   - semaine en cours sur fond bleu clair ;
   - pieds « Séances » et « Repos » ;
   - défilement horizontal, colonne des exercices fixe, ouvert sur la semaine en cours.
6. Choisir le tableau, quitter, rouvrir : le tableau est retrouvé ; « Enregistrer » reste grisé.
7. Frise au jour et calendrier inchangés.

## Synchronisation code / documentation

- Classe B : D-692 est déjà documentée sur la branche de documentation (`8cd56337`).
- Classe D : migration et projection.
- Classe A : test du fond de sélection.
- Aucune correction préparée non appliquée.
- Détail dans la spec du lot.

## Fichiers modifiés

Voir `git show --stat` du commit final : code des programmes et des sessions, migration 056, i18n, tests, spec du lot et ce rapport.

## Commit final et état Git

Commit de livraison : celui qui contient ce rapport, sur `programmes/vues-descriptives-20261213`, poussé vers `origin`. Aucune PR et aucune fusion. Le hash est donné dans le message de clôture.
