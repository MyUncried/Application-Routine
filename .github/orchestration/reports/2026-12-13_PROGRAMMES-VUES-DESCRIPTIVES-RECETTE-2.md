# 2026-12-13 — PROGRAMMES-VUES-DESCRIPTIVES-RECETTE-2

## Identifiant et objectif

Recette n° 2 des vues descriptives du plan (D-692, essai). Demande de Hermann, recopiée dans la spec du lot :
1. en fin de vue liste et de vue tableau, retirer le cadre d'information sur les phases et la liste des routines ;
2. écrire le nom des phases en petites capitales, avec une grande capitale pour la première lettre, sur les quatre vues.

## Branche et commit de départ

`programmes/vues-descriptives-20261213` @ `9bbf963ae` (recette n° 1).

## Périmètre demandé / réellement traité

Les deux points, en entier.

## Constats

- Sous le plan, l'écran affichait la carte de la phase sélectionnée et la liste des routines du programme, quelle que soit la vue.
- Inter (police de l'application) n'a pas de petites capitales : aucune fonction OpenType `smcp` ni `c2sc` (vérifié avec fontTools sur Inter 400 et 700). `fontVariant: ["small-caps"]` resterait donc sans effet sur iPhone.
- Le nom des phases s'affiche à trois endroits : les cadres de la frise au jour, les bandeaux du calendrier, et les intertitres de la liste et du tableau.

## Hypothèse de cause

Sans objet (demande d'évolution).

## Hypothèses non démontrées

- « Le cadre d'information sur les phases » désigne la carte de la phase sélectionnée. La carte d'une routine sélectionnée reste affichée, puisqu'elle n'était pas demandée.
- La grande capitale s'applique à la première lettre du nom seulement, pas à chaque mot.
- Les petites capitales sont simulées par des capitales à 80 % de la taille du texte. Dans le calendrier, dont le texte fait 8 points, elles mesurent 6,4 points.

## Modifications réalisées

- `PhaseName.tsx` (nouveau) : grande capitale initiale, reste en capitales à 80 % ; libellé d'accessibilité égal au nom saisi.
- `ProgramPlan.tsx` : `PhaseName` dans les cadres de la frise au jour (largeur estimée ajustée pour le centrage) et dans les bandeaux du calendrier.
- `ProgramPlanDescriptive.tsx` : `PhaseName` dans les intertitres de la liste et du tableau, qui étaient en majuscules.
- `ProgramSheetScreen.tsx` : en liste et en tableau, plus de carte de la phase sélectionnée ni de liste des routines.
- Tests :
  - `PhaseName.test.tsx` (nouveau) ;
  - `ProgramScreens.test.tsx` : le nom de phase est lu par son libellé d'accessibilité ; petites capitales vérifiées dans la frise et l'intertitre ; nouveau test du retrait en liste et en tableau, retour en frise au jour.
- Spec du lot : demande recopiée, R2-1 et R2-2, synchronisation.
- Patch documentaire régénéré (recettes n° 1 et n° 2).

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE :
  - frise au jour et calendrier, avec la carte de phase et la liste des routines ;
  - carte de routine sélectionnée ;
  - sélection, ajout et renommage des phases. Les tests Lot 3 et Lot 4 passent.
- CHANGE : les deux points demandés.
- FORBIDDEN, respecté : aucune fusion ; aucun changement de police.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `npx eslint src/features/programs` : aucune erreur.
- `npx jest -w 2 src/features/programs src/shared/i18n` : 28 suites, 269 tests. Un test a échoué, puis a été corrigé (P-4, qui lisait le nom de phase comme texte brut). `ProgramScreens.test.tsx` a été relancé seul ensuite : 56 tests sur 56, verts.
- Aucune vérification n'a été faite sur iPhone.

## Synchronisation code / documentation

- Classe B pour les deux points.
- Classe D pour la simulation des petites capitales.
- D-692 et CE-PROG-02-C n'existent que sur la branche de documentation non fusionnée. Le patch `_bmad-output/programmes-vues-descriptives/doc-d692-precisions-20261213.patch` est régénéré et regroupe les recettes n° 1 et n° 2. Il a été vérifié par `git apply --cached --check` sur un index temporaire construit depuis `8cd563379`. **Préparé, non appliqué.**

## Éléments non corrigés ou hors périmètre

- Les échecs de tests de sessions et de base de données déjà présents avant le lot ; non relancés ici.
- La liste des phases hors plan (programme sans date de début) n'est pas une des quatre vues ; elle n'a pas été modifiée.

## Vérifications restant à faire sur iPhone

1. En liste et en tableau, plus rien sous la dernière carte : ni carte de phase, ni routines. En frise au jour et en calendrier, elles sont toujours là.
2. Le nom des phases est en petites capitales, avec la grande capitale initiale :
   - frise au jour : lisible et centré dans son cadre ;
   - calendrier : à vérifier en particulier, le texte fait 8 points ;
   - liste et tableau : intertitres.
3. VoiceOver lit le nom normalement, sans épeler.

## Fichiers modifiés

Voir `git show --stat` du commit de livraison.

## Commit final et état Git

Commit qui contient ce rapport, sur `programmes/vues-descriptives-20261213`, poussé vers `origin`. Aucune PR et aucune fusion. Le hash est donné dans le message de clôture.
