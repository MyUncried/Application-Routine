# 2026-12-13 — PROGRAMMES-VUES-DESCRIPTIVES-RECETTE-9

## Identifiant et objectif

Réponses de Hermann aux trois points ouverts, et en-tête des tableaux (spec du lot, recette n° 9) :
1. flèches du calendrier conservées ;
2. réalignement des programmes existants à réexpliquer ;
3. fin avec des repos insérés modifiés après le début, à traiter ;
4. vue tableau : nom de la phase et, dessous, le nombre de semaines dans la première ligne d'en-tête de chaque tableau.

## Branche et commit de départ

`programmes/vues-descriptives-20261213` @ `2229f8638`.

## Modifications réalisées

- `programCalendar.ts` : `computeProgramStructure` recalcule, en repos insérés, la durée de la structure pour finir à la fin des séances (R2).
- `ProgramPlanDescriptive.tsx` : nom et durée de la phase dans la première cellule d'en-tête de chaque tableau ; intertitre retiré au-dessus du tableau.
- Tests :
  - `programCalendar.test.ts` : fin R2 de la structure ;
  - `ProgramPlanDescriptive.test.tsx` : en-tête du tableau.
- Spec du lot : recette n° 9.
- Patch documentaire régénéré : registre D-692, puce « Phases ».

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE :
  - flèches du calendrier ;
  - fin des séances (R2) ;
  - intertitre figé de la liste ;
  - colonnes et figement du tableau.
- CHANGE : fin de la structure en repos insérés ; en-tête du tableau.
- FORBIDDEN, respecté : aucune reprise des données ; aucune fusion.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `npx eslint src/features/programs src/domain/programs` : aucune erreur.
- `npx jest -w 2 src/domain/programs src/features/programs src/shared/i18n src/domain/planning src/infrastructure/database/repositories` : 38 suites, 401 tests, tous verts.
- Aucune vérification n'a été faite sur iPhone.

## Hypothèses non démontrées

Si la fin des séances tombe un jour de repos de la structure, la structure finit le dernier jour actif qui précède.

## Synchronisation code / documentation

- Classe B : registre D-692 annoté dans `_bmad-output/programmes-vues-descriptives/doc-d692-precisions-20261213.patch` (recettes n° 1 à 9), vérifié par `git apply --cached --check` sur `8cd563379`. **Préparé, non appliqué.**
- Classe A : fin R2 ; flèches du calendrier.

## Vérifications restant à faire sur iPhone

1. Vue tableau :
   - chaque tableau porte, en haut à gauche, le nom de la phase et, dessous, son nombre de semaines ;
   - plus d'intertitre au-dessus.
2. Calendrier : les flèches sont présentes.

## Commit final et état Git

Commit qui contient ce rapport, sur `programmes/vues-descriptives-20261213`, poussé vers `origin`. Aucune PR et aucune fusion.
