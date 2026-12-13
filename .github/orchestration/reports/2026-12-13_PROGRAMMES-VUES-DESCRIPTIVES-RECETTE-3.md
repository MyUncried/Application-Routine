# 2026-12-13 — PROGRAMMES-VUES-DESCRIPTIVES-RECETTE-3

## Identifiant et objectif

Recette n° 3 du plan du programme. Demande de Hermann, recopiée dans la spec du lot :
- dans les quatre vues, une fois le suivi de la douleur passé, la ligne des boutons de vue se fige ;
- frise au jour et calendrier : le plan aussi ;
- liste : la ligne de phase aussi ;
- tableau : rien d'autre.

## Branche et commit de départ

`programmes/vues-descriptives-20261213` @ `b9a82e2a5` (recette n° 2).

## Périmètre demandé / réellement traité

Les quatre vues, conformément à la demande.

## Constats

- La zone de contexte (nom, dates) est superposée au haut de la page, qui défile dessous.
- Les en-têtes figés natifs de React Native (`stickyHeaderIndices`) ne conviennent pas, pour deux raisons :
  - ils se figent au haut de la ScrollView, donc derrière cette zone, et n'acceptent aucun décalage ;
  - ils ne figent qu'un en-tête à la fois.
- La ligne de vue est déjà le premier élément du plan, juste sous le groupe « Suivi de la douleur » : elle atteint le bas de la zone de contexte au moment où le suivi de la douleur a disparu.

## Hypothèse de cause

Sans objet (demande d'évolution).

## Hypothèses non démontrées

- « Le défilement vertical doit s'arrêter » est compris comme : ce qui est au-dessus du plan ne défile plus au-delà, et les éléments demandés restent figés. Ce qui suit continue de défiler dessous : le contenu de la liste et du tableau ; en frise au jour et en calendrier, la carte de routine, la carte de phase et la liste des routines.
- Éléments figés sur le fond de la page, opaque.

## Modifications réalisées

- `stickyScroll.ts` (nouveau) : plages de translation (blocage, fin de section, poussée d'un intertitre par le suivant).
- `ProgramSheetScreen.tsx` :
  - `Animated.ScrollView`, défilement suivi nativement (`Animated.event`, `useNativeDriver`) ;
  - plan au-dessus du contenu qui suit (`zIndex`) ;
  - positionnement à l'ouverture sans marge.
- `ProgramPlan.tsx` :
  - frise au jour et calendrier : tout le plan figé ;
  - liste et tableau : ligne de vue figée jusqu'à la fin du plan ;
  - fond opaque ;
  - position de la semaine visée corrigée de la hauteur de la ligne figée.
- `ProgramPlanDescriptive.tsx` : intertitres de la liste figés sous la ligne de vue, poussés par le suivant ; fond opaque sous l'intertitre ; carte visée placée sous l'intertitre figé.
- Tests :
  - `stickyScroll.test.ts` (nouveau) ;
  - `ProgramScreens.test.tsx` : ce qui se fige dans chaque vue ; formule du positionnement mise à jour ; événements de mise en page envoyés aux enveloppes mesurées.
- Spec du lot : recette n° 3, synchronisation.
- Patch documentaire régénéré (recettes n° 1 à 3).

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE :
  - contenu des quatre vues ;
  - défilement horizontal de la frise et du tableau ;
  - verrou de défilement des lignes glissables ;
  - position gardée au changement de vue.
  - Tous les tests des programmes passent.
- CHANGE : éléments figés.
- FORBIDDEN, respecté : aucune réimplémentation du défilement, la ScrollView native est conservée ; aucune fusion.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `npx eslint src/features/programs` : aucune erreur.
- `npx jest -w 2 src/features/programs src/shared/i18n` : 29 suites, 272 tests, tous verts.
- La fluidité et le rendu réel ne se vérifient que sur iPhone : aucune vérification n'y a été faite.

## Synchronisation code / documentation

- Classe B : nouvelle règle de défilement, décision explicite de Hermann.
- Classe D : mécanisme de translation.
- Le patch `_bmad-output/programmes-vues-descriptives/doc-d692-precisions-20261213.patch` est régénéré (recettes n° 1 à 3) et vérifié par `git apply --cached --check` sur `8cd563379`. **Préparé, non appliqué.**

## Éléments non corrigés ou hors périmètre

Les échecs de tests de sessions et de base de données déjà présents avant le lot ; non relancés ici.

## Vérifications restant à faire sur iPhone

1. Dans chaque vue, faire défiler vers le haut : la ligne des boutons de vue s'arrête juste sous la zone de contexte quand « Suivi de la douleur » disparaît.
2. Frise au jour et calendrier :
   - tout le plan reste en place ;
   - la carte de phase et les routines passent dessous ;
   - la frise défile toujours horizontalement.
3. Liste : l'intertitre de la phase reste sous la ligne de vue ; à la phase suivante, le nouvel intertitre pousse l'ancien.
4. Tableau : seule la ligne de vue reste ; les tableaux passent dessous ; le défilement horizontal fonctionne.
5. Le défilement est fluide, sans saut ni décalage entre la ligne figée et la zone de contexte.
6. Programme en cours, ouvert en liste : « Cette semaine » apparaît sous l'intertitre figé.

## Fichiers modifiés

Voir `git show --stat` du commit de livraison.

## Commit final et état Git

Commit qui contient ce rapport, sur `programmes/vues-descriptives-20261213`, poussé vers `origin`. Aucune PR et aucune fusion. Le hash est donné dans le message de clôture.
