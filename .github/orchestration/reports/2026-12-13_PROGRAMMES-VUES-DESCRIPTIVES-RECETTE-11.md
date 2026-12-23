# 2026-12-13 — PROGRAMMES-VUES-DESCRIPTIVES-RECETTE-11

## Identifiant et objectif

Demande de Hermann pour la vue tableau : 4 colonnes visibles au plus, un petit triangle à droite de la dernière colonne sur la ligne d'en-tête, et un glisser fluide avec retour haptique à chaque colonne. Demande recopiée dans la spec du lot.

## Branche et commit de départ

`programmes/vues-descriptives-20261213` @ `fca6bfc43`.

## Périmètre

Traité. « 4 phases » est compris comme 4 semaines (colonnes) visibles par tableau ; à confirmer.

## Modifications réalisées

- `ProgramPlanDescriptive.tsx` :
  - `tableGeometry` limite l'affichage à 4 colonnes, avec la place du triangle au-delà ;
  - vue défilante horizontale native, aimantée sur une colonne ;
  - `WeekScrollTracker` pour le retour haptique à chaque colonne ;
  - triangle `MoreWeeks` en fondu ;
  - ouverture sur la semaine en cours.
- `ProgramPlanDescriptive.test.tsx` : deux tests.
- Spec du lot : recette n° 11.
- Patch documentaire régénéré : registre D-692, puce « Tableau par phase ».

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `npx eslint src/features/programs` : aucune erreur.
- `npx jest -w 2 src/features/programs src/shared/i18n` : 29 suites, 277 tests, tous verts.
- La fluidité du glisser et le retour haptique réel restent à contrôler sur iPhone.

## Synchronisation code / documentation

Classe B : registre D-692 annoté dans `_bmad-output/programmes-vues-descriptives/doc-d692-precisions-20261213.patch` (recettes n° 1 à 11), vérifié par `git apply --cached --check` sur `8cd563379`. **Préparé, non appliqué.**

## Vérifications restant à faire sur iPhone

1. Une phase de plus de 4 semaines affiche 4 colonnes et le triangle à droite de l'en-tête.
2. Le glisser est fluide, s'arrête sur une colonne et donne un retour haptique à chaque colonne.
3. Le triangle disparaît à la dernière semaine.
4. Une phase de 4 semaines ou moins ne défile pas.

## Commit final et état Git

Commit qui contient ce rapport, sur `programmes/vues-descriptives-20261213`, poussé vers `origin`. Aucune PR et aucune fusion.
