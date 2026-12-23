# 2026-12-13 — PROGRAMMES-VUES-DESCRIPTIVES-RECETTE-6

## Identifiant et objectif

Corriger la cause du jour isolé au début de la frise (Q-R4). Décision de Hermann, recopiée dans la spec du lot :
- le jour protégé (P8) porte sur les séances, pas sur la structure ;
- la structure s'applique immédiatement et reste alignée sur les périodes (D-632) ;
- les séances du jour sont inchangées et suivent la nouvelle structure à partir du lendemain ;
- aucune reprise des programmes existants.

Le cas d'une modification au milieu d'une période doit aussi être vérifié.

## Branche et commit de départ

`programmes/vues-descriptives-20261213` @ `471d6d859` (recette n° 5).

## Historique comparatif

- La consommation des phases passait d'une version à la suivante depuis le lot 1 (`computeProgramCalendar`, T1).
- L'effet au lendemain (P8) s'appliquait à toute la structure.
- Le défaut est apparu à la recette n° 4 (captures « Tester », « Rééducation du genou »). Il est présent depuis l'introduction des versions et n'a pas été introduit par une recette récente : attribution démontrée par reproduction.

## Constats

- Le jour de la modification gardait l'ancienne structure.
- Une phase remplacée ou modifiée commençait à la date d'effet, et non au début de la période :
  - au début d'un programme, un jour isolé ;
  - au milieu d'une période, une limite décalée (par exemple B le 11e jour au lieu du 8e).

## Modifications réalisées

- `programCalendar.ts` :
  - `structureVersions` et `computeProgramStructure` : la structure applique, pour chaque ancrage, le dernier réglage depuis la première date d'effet de cet ancrage ;
  - `computeProgramCalendar` : la consommation des phases est réalignée à chaque version qui garde l'ancrage ; les jours actifs réels sont conservés ;
  - commentaires P8 précisés.
- `ProgramSheetScreen.tsx` : le plan, les phases et leurs mutations lisent la structure ; les fins et les séances restent sur les versions.
- Tests :
  - `programCalendar.test.ts` : 5 cas, dont le début reporté le jour même ;
  - `programPlanModel.test.ts` : 1 cas.
- Spec du lot : recette n° 6, Q-R4 résolue.
- Patch documentaire régénéré : ligne « Prospectif » et P8 du document du calendrier.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE :
  - repos et séances des jours protégés (P8) ;
  - fin du programme (R2, fin fixe D-673) ;
  - nouveau début (Q3-1) pour les séances ; pour la structure, il s'applique dès le jour de la modification ;
  - stockage des versions (aucune migration) ;
  - « Terminer la phase » (P7).
- CHANGE :
  - structure affichée appliquée immédiatement ;
  - alignement des phases à chaque version.
- FORBIDDEN, respecté : aucune reprise des données ; aucune fusion.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `npx eslint src/features/programs src/domain/programs` : aucune erreur.
- `npx jest -w 2 src/domain/programs src/features/programs src/shared/i18n src/domain/planning src/infrastructure/database/repositories` : 38 suites, 399 tests, tous verts.
- Aucune vérification n'a été faite sur iPhone.

## Hypothèses non démontrées / points à confirmer

- R6-3 : l'affichage des programmes existants est réaligné dès leur ouverture, sans attendre une modification, parce que la structure est calculée et non enregistrée. C'est plus large que « la prochaine modification les réalignera ».
- Limite : si les repos insérés sont modifiés après le début, la fin de la structure peut différer de celle des séances. Non traité.

## Synchronisation code / documentation

- Classe B : document du calendrier (ligne « Prospectif » et P8) annoté dans `_bmad-output/programmes-vues-descriptives/doc-d692-precisions-20261213.patch` (recettes n° 1 à 6). Le patch est vérifié par `git apply --cached --check` sur `8cd563379`. **Préparé, non appliqué.**
- Classe C : R6-3 et la limite des repos insérés, consignés dans la spec du lot.

## Vérifications restant à faire sur iPhone

1. « Tester » : Mobilité commence le 12, sans jour vide au début ; seuls 12, 19, 26… sont numérotés.
2. « Rééducation du genou » : le plan commence le 21, sans le petit cadre du 11 (début reporté le jour même ; le 11 garde ses séances).
3. Modifier les phases au milieu d'une période : la nouvelle phase commence au début de la période dans le plan ; les séances du jour ne bougent pas.

## Fichiers modifiés

Voir `git show --stat` du commit de livraison.

## Commit final et état Git

Commit qui contient ce rapport, sur `programmes/vues-descriptives-20261213`, poussé vers `origin`. Aucune PR et aucune fusion. Le hash est donné dans le message de clôture.
