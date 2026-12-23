# 2026-12-13 — PROGRAMMES-VUES-DESCRIPTIVES-RECETTE-5

## Identifiant et objectif

Recette n° 5 du plan du programme. Demande de Hermann, recopiée dans la spec du lot : « Liste Plan : retirer les deux boutons de défilements, cela se fait maintenant par glisser droit gauche de l'écran. »

## Branche et commit de départ

`programmes/vues-descriptives-20261213` @ `fc6b5e87e` (recette n° 4).

## Périmètre demandé / réellement traité

Retrait des flèches ‹ › de la frise au jour. Fait.

## Constats

- Les flèches étaient affichées dans la frise au jour et dans le calendrier ; la liste et le tableau n'en avaient pas.
- La frise au jour défile déjà par glisser : défilement continu, arrêt sur un début de semaine, retour haptique.

## Hypothèses non démontrées

- « Liste Plan » désigne la frise au jour, comme « Écran Plan » en recette n° 4.
- Le calendrier garde ses flèches : la demande ne le cite pas. Point à confirmer avec Hermann.

## Modifications réalisées

- `ProgramPlan.tsx` : les flèches ne s'affichent plus que dans le calendrier ; commentaire d'en-tête annoté.
- `ProgramScreens.test.tsx` : absence des flèches dans la frise au jour ; la navigation et l'arrêt à la fin sont vérifiés par le défilement.
- Spec du lot : recette n° 5.
- Patch documentaire régénéré (recettes n° 1 à 5).

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE :
  - défilement de la frise (élan, arrêt sur une semaine, retour haptique) ;
  - flèches et glissement du calendrier.
- CHANGE : flèches retirées de la frise au jour.
- FORBIDDEN, respecté : aucune autre vue modifiée ; aucune fusion.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `npx eslint src/features/programs` : aucune erreur.
- `npx jest -w 2 src/features/programs src/shared/i18n` : 29 suites, 273 tests, tous verts.
- Aucune vérification n'a été faite sur iPhone.

## Synchronisation code / documentation

Classe B. Deux documents dépendants sont annotés comme remplacés, texte d'origine conservé :
- registre, ligne de titre du plan ;
- contrats d'écran, ligne de titre et navigation.

Le patch `_bmad-output/programmes-vues-descriptives/doc-d692-precisions-20261213.patch` est régénéré et vérifié par `git apply --cached --check` sur `8cd563379`. **Préparé, non appliqué.**

## Éléments non corrigés ou hors périmètre

- Q-R4 (jour isolé au début d'un programme modifié le jour de son début) : toujours en attente d'une décision de Hermann.
- Flèches du calendrier : conservées, à confirmer avec Hermann.

## Vérifications restant à faire sur iPhone

1. Frise au jour : la ligne de titre affiche la période et le contrôle de vue, sans flèches.
2. Le glisser droite-gauche fait défiler la frise et met la période à jour.
3. Calendrier : flèches présentes.

## Fichiers modifiés

Voir `git show --stat` du commit de livraison.

## Commit final et état Git

Commit qui contient ce rapport, sur `programmes/vues-descriptives-20261213`, poussé vers `origin`. Aucune PR et aucune fusion. Le hash est donné dans le message de clôture.
