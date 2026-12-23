# 2026-12-13 — PROGRAMMES-VUES-DESCRIPTIVES-RECETTE-7

## Identifiant et objectif

Recette n° 7 de l'écran du programme : neuf retouches de rendu et de mouvement. La demande de Hermann est recopiée dans la spec du lot (R7-1 à R7-9).

## Branche et commit de départ

`programmes/vues-descriptives-20261213` @ `9b2945602` (recette n° 6).

## Périmètre demandé / réellement traité

Les neuf points sont traités. Deux interprétations sont à confirmer : R7-2 (bouton absent tant qu'il est désactivé) et R7-5 (où s'arrêtent les limites de mois).

## Modifications réalisées

- `ProgramPlan.tsx` :
  - titres de la liste et du tableau en Regular ;
  - pastille glissante du contrôle (Reanimated, `MOTION_MOVE_MS`) ;
  - symbole de la frise au jour en traits pleins ;
  - limites de mois depuis le haut du nom du mois ;
  - cadres de routine de 24, même centre.
- `ProgramSheetScreen.tsx` :
  - `SaveFade` : bouton Enregistrer invisible et hors de VoiceOver tant qu'il est désactivé, fondu lent (`MOTION_FADE_MS`) ;
  - carte de phase en `FadeView` ;
  - « Suivi de la douleur » en 15 ;
  - `automaticallyAdjustKeyboardInsets` sur la vue défilante (primitive iOS).
- Tests :
  - `ProgramScreens.test.tsx` : bouton masqué puis visible, taille de « Suivi de la douleur », réglage du clavier, pastille, graisse des titres ;
  - `dayStrip.frise-jour.test.tsx` : géométrie des cadres de routine.
- Spec du lot : recette n° 7.
- Patch documentaire régénéré (recettes n° 1 à 7).

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE :
  - activation du bouton Enregistrer (A-E1, carte ouverte) ;
  - hauteur du tableau de la frise ;
  - comportement du contrôle (choix, mémorisation) ;
  - consentement à la douleur.
- CHANGE : les neuf points ci-dessus.
- FORBIDDEN, respecté :
  - aucune réimplémentation du clavier : primitive iOS ;
  - aucune autre vue touchée ;
  - aucune fusion.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `npx eslint src/features/programs` : aucune erreur.
- `npx jest -w 2 src/features/programs src/domain/programs src/shared/i18n` : 33 suites, 342 tests, tous verts.
- Les mouvements (glissement, fondus, montée avec le clavier) ne sont pas vérifiables par Jest. Ils restent à contrôler sur iPhone.

## Hypothèses non démontrées

- R7-9 : `automaticallyAdjustKeyboardInsets` amène le champ actif au-dessus du clavier dans l'animation du clavier (comportement documenté de la vue défilante iOS). Non vérifié sur l'appareil, en particulier avec le plan figé au-dessus.
- R7-2 et R7-5 : interprétations, voir la spec.

## Synchronisation code / documentation

- Classe B : bouton Enregistrer, contrats d'écran annotés dans `_bmad-output/programmes-vues-descriptives/doc-d692-precisions-20261213.patch`, vérifié par `git apply --cached --check` sur `8cd563379`. **Préparé, non appliqué.**
- Classe A : mouvements et clavier.
- Rendu (graisse, taille, symbole, géométrie) : recopié dans la spec, sans règle métier.

## Vérifications restant à faire sur iPhone

1. « Semaines planifiées » et « Progression hebdo » ne sont plus en gras.
2. Enregistrer est absent à l'ouverture d'un programme sans modification, apparaît lentement après une modification et disparaît de même.
3. La pastille du contrôle glisse lentement d'une option à l'autre.
4. « Suivi de la douleur » a la même taille que la phrase du dessus et le titre du dessous.
5. Frise au jour :
   - les limites de mois commencent au nom du mois ;
   - le symbole est en traits pleins ;
   - les cadres de routine sont un peu plus hauts.
6. La carte de phase apparaît et disparaît en fondu lent.
7. Le champ Nom de la phase monte avec le clavier et reste au-dessus de lui.

## Éléments non corrigés ou hors périmètre

- Les questions ouvertes des recettes précédentes : flèches du calendrier, R6-3, repos insérés.

## Fichiers modifiés

Voir `git show --stat` du commit de livraison.

## Commit final et état Git

Commit qui contient ce rapport, sur `programmes/vues-descriptives-20261213`, poussé vers `origin`. Aucune PR et aucune fusion. Le hash est donné dans le message de clôture.
